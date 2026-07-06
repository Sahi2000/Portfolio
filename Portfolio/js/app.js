/**
 * Portfolio Website Application Logic
 * Implements SPA Hash Routing, View Transitions, Carousels, Filters, and Form interactions.
 */

// Routes map hashes to template URLs and page-specific initializers
const routes = {
  '#/home': { template: 'pages/home.html', init: initHome },
  '#/about': { template: 'pages/about.html', init: initAbout },
  '#/projects': { template: 'pages/projects.html', init: initProjects },
  '#/case-study-aura': { template: 'pages/case-study-aura.html', init: initCaseStudy },
  '#/case-study-govsphere': { template: 'pages/case-study-govsphere.html', init: initCaseStudy },
  '#/contact': { template: 'pages/contact.html', init: initContact }
};

const appContainer = document.getElementById('app-view');
const navLinks = document.querySelectorAll('.nav-link');
const mobileMenu = document.querySelector('.nav-menu');
const hamburger = document.querySelector('.nav-hamburger');

// Active route tracking
let currentHash = '';

/**
 * Main router function
 */
async function router() {
  let hash = window.location.hash || '#/home';
  
  // Normalize routes (handle routing issues)
  if (!routes[hash]) {
    hash = '#/home';
  }

  if (currentHash === hash) return;
  currentHash = hash;

  const route = routes[hash];
  
  try {
    const response = await fetch(route.template);
    if (!response.ok) throw new Error(`Failed to load page: ${route.template}`);
    const html = await response.text();

    // DOM Update wrapped in View Transition API
    if (document.startViewTransition) {
      const transition = document.startViewTransition(() => {
        updateDOM(html, hash);
      });
      
      // Accessibility routing: Shift focus once transition finishes
      transition.finished.finally(() => {
        postRouteUpdate(route.init);
      });
    } else {
      // Fallback for browsers that don't support View Transitions
      updateDOM(html, hash);
      postRouteUpdate(route.init);
    }

  } catch (error) {
    console.error('Routing error:', error);
    appContainer.innerHTML = `
      <section class="section">
        <h1 class="section-title">Error Loading Page</h1>
        <p>Something went wrong. Please return <a href="#/home" style="text-decoration: underline;">Home</a>.</p>
      </section>
    `;
  }
}

/**
 * Updates DOM contents and active navigation highlights
 */
function updateDOM(html, hash) {
  appContainer.innerHTML = html;
  
  // Update Navbar active link highlights
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === hash) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    } else {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    }
  });

  // Close mobile navigation drawer if open
  if (mobileMenu.classList.contains('open')) {
    mobileMenu.classList.remove('open');
    hamburger.innerHTML = '&#9776;';
  }
}

/**
 * Actions performed after the DOM is updated (Focus management, initializers, animations)
 */
function postRouteUpdate(pageInitFunction) {
  // Scroll window to top
  window.scrollTo(0, 0);

  // Focus Routing for Accessibility (WCAG compliant)
  // Look for first h1 or main section container and focus it
  const focusTarget = appContainer.querySelector('h1') || appContainer.querySelector('.section');
  if (focusTarget) {
    focusTarget.setAttribute('tabindex', '-1');
    focusTarget.focus();
  }

  // Setup generic interactions (Card shines, entrance animations)
  setupCardShineEffects();
  setupEntranceAnimations();

  // Run page-specific initialization scripts
  if (pageInitFunction) {
    pageInitFunction();
  }
}

/**
 * Adds an interactive spotlight/shine effect on glass cards following mouse movement
 */
function setupCardShineEffects() {
  const cards = document.querySelectorAll('.card');
  cards.forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
    });
  });
}

/**
 * Sets up Scroll-Triggered animations using Intersection Observer
 */
function setupEntranceAnimations() {
  const animatedElements = document.querySelectorAll('.animate-fade-up');
  
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          // Once animated, we don't need to observe it anymore
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px' // Trigger slightly before element enters viewport
    });

    animatedElements.forEach(el => observer.observe(el));
  } else {
    // Fallback: immediately show elements
    animatedElements.forEach(el => el.classList.add('visible'));
  }
}

/* ==========================================
   PAGE-SPECIFIC INITIALIZATIONS
   ========================================== */

/**
 * INITIALIZER: HOME PAGE
 */
function initHome() {
  // Testimonials Carousel Logic
  const testimonialTrack = document.querySelector('.testimonials-carousel .carousel-track');
  const testimonialPrev = document.querySelector('.testimonials-carousel .carousel-prev');
  const testimonialNext = document.querySelector('.testimonials-carousel .carousel-next');

  if (testimonialTrack) {
    setupCarousel(testimonialTrack, testimonialPrev, testimonialNext);
  }

  // Featured Projects Carousel Logic
  const projectsTrack = document.querySelector('.projects-carousel .carousel-track');
  const projectsPrev = document.querySelector('.projects-carousel .carousel-prev');
  const projectsNext = document.querySelector('.projects-carousel .carousel-next');

  if (projectsTrack) {
    setupCarousel(projectsTrack, projectsPrev, projectsNext);
  }
}

/**
 * INITIALIZER: ABOUT PAGE
 */
function initAbout() {
  // Setup UX Process Accordion / Timeline toggles if any are added, otherwise default active
  const timelineItems = document.querySelectorAll('.timeline-item');
  timelineItems.forEach((item, index) => {
    // Add delays for timeline items entrance
    item.style.transitionDelay = `${index * 0.1}s`;
  });
}

/**
 * INITIALIZER: PROJECTS PAGE
 */
function initProjects() {
  const categoryFilters = document.querySelectorAll('.filter-tab');
  const tagFilters = document.querySelectorAll('.tag-filter');
  const projectCards = document.querySelectorAll('.project-card');

  let activeCategory = 'all';
  let activeTag = 'all';

  function filterProjects() {
    projectCards.forEach(card => {
      const category = card.dataset.category;
      const tags = card.dataset.tags.split(' ');

      const matchesCategory = activeCategory === 'all' || category === activeCategory;
      const matchesTag = activeTag === 'all' || tags.includes(activeTag);

      if (matchesCategory && matchesTag) {
        card.style.display = 'block';
        // Re-trigger visual entry transitions
        setTimeout(() => card.classList.add('visible'), 50);
      } else {
        card.style.display = 'none';
        card.classList.remove('visible');
      }
    });
  }

  // Category Tabs click
  categoryFilters.forEach(button => {
    button.addEventListener('click', () => {
      categoryFilters.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      activeCategory = button.dataset.filter;
      filterProjects();
    });
  });

  // Tag filters click
  tagFilters.forEach(button => {
    button.addEventListener('click', () => {
      tagFilters.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      activeTag = button.dataset.filter;
      filterProjects();
    });
  });
}

/**
 * INITIALIZER: CASE STUDIES
 */
function initCaseStudy() {
  // Initialize simple image gallery transitions if present
  const galleryItems = document.querySelectorAll('.gallery-item');
  galleryItems.forEach(item => {
    item.addEventListener('click', () => {
      // Basic modal reveal or expand micro-interaction
      item.classList.toggle('expanded');
    });
  });
}

/**
 * INITIALIZER: CONTACT PAGE
 */
function initContact() {
  const slider = document.getElementById('budget');
  const budgetValue = document.getElementById('budget-value');
  const contactForm = document.getElementById('portfolio-contact-form');
  const formSuccess = document.getElementById('form-success-msg');

  // Slider budget update display
  if (slider && budgetValue) {
    slider.addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      if (value === 50) {
        budgetValue.textContent = '$50,000+';
      } else {
        budgetValue.textContent = `$${value},000 - $${value + 5},000`;
      }
    });
  }

  // Form submission handler with polite validation and feedback
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      // Perform final check
      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }

      // Simulate sending animation
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'Sending... <span class="badge-pulse"></span>';

      setTimeout(() => {
        // Hide form and show success message
        contactForm.style.display = 'none';
        if (formSuccess) {
          formSuccess.style.display = 'block';
          formSuccess.classList.add('animate-fade-up', 'visible');
          formSuccess.focus();
        }
      }, 1500);
    });
  }
}

/**
 * Generic Carousel Slider controller
 */
function setupCarousel(track, prevBtn, nextBtn) {
  let index = 0;
  
  function updateCarousel() {
    const slide = track.querySelector('.carousel-slide');
    if (!slide) return;
    
    const slideWidth = slide.getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(track).gap) || 0;
    const moveDistance = (slideWidth + gap) * index;
    track.style.transform = `translateX(-${moveDistance}px)`;

    // Enable/disable buttons based on bounds
    const maxIndex = track.children.length - (window.innerWidth > 1024 ? 2 : 1);
    
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index >= maxIndex;
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (index > 0) {
        index--;
        updateCarousel();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      const maxIndex = track.children.length - (window.innerWidth > 1024 ? 2 : 1);
      if (index < maxIndex) {
        index++;
        updateCarousel();
      }
    });
  }

  // Initialize and attach resize listener
  updateCarousel();
  window.addEventListener('resize', updateCarousel);
}

/* ==========================================
   GLOBAL LISTENERS & INITIALIZATION
   ========================================== */

// Mobile Hamburger Menu toggle
if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', () => {
    mobileMenu.classList.toggle('open');
    if (mobileMenu.classList.contains('open')) {
      hamburger.innerHTML = '&times;'; // Close symbol
    } else {
      hamburger.innerHTML = '&#9776;'; // Hamburger symbol
    }
  });
}

// Router Event Listeners
window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', () => {
  router();
  // Double-check active section highlighting for standard links
  setupEntranceAnimations();
});
