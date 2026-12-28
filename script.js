/* ==========================================================================
   DOM ELEMENTS
   ========================================================================== */
const countEl         = document.getElementById('loader-count');
const preloader       = document.getElementById('preloader');
const loaderLogo      = document.getElementById('loader-logo');
const glitchContainer = document.getElementById('textContainer');
const siteNav         = document.getElementById('site-nav');
const scrollHint      = document.getElementById('scroll-hint');
const slideOverlay    = document.getElementById('transition-slide');
const sectionsOverlay = document.getElementById('sections-overlay');
const overlayScroll   = document.getElementById('overlay-scroll');
const pageWrapper     = document.getElementById('page-scale-wrapper');

/* ==========================================================================
   THREE.JS GLITCH HERO
   ========================================================================== */
let glScene, glCamera, glRenderer, glMesh;
let glMouse  = { x: 0.5, y: 0.5 };
let glTarget = { x: 0.5, y: 0.5 };
let glPrev   = { x: 0.5, y: 0.5 };

const vertexShader = `
  varying vec2 vUv;
  void main(){
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D u_texture;
  uniform vec2 u_mouse;
  uniform vec2 u_prev;
  varying vec2 vUv;
  void main(){
    vec2 grid = vec2(30.0, 30.0);
    vec2 gridUV = floor(vUv * grid) / grid;
    vec2 center = gridUV + (1.0 / grid);
    vec2 dir = u_mouse - u_prev;
    vec2 toMouse = center - u_mouse;
    float dist = length(toMouse);
    float strength = smoothstep(0.3, 0.0, dist);
    vec2 uv = vUv - strength * dir * 0.2;
    gl_FragColor = texture2D(u_texture, uv);
  }
`;

function createGlitchTexture(text) {
  const canvas = document.createElement('canvas');
  const ctx    = canvas.getContext('2d');
  const w = window.innerWidth  * 2;
  const h = window.innerHeight * 2;
  canvas.width  = w;
  canvas.height = h;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  let fontSize = w;
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  do {
    fontSize *= 0.9;
    ctx.font = `900 ${fontSize}px Montserrat`;
  } while (ctx.measureText(text).width > w * 0.95 || fontSize > h * 0.7);

  ctx.fillStyle = '#000000';
  ctx.fillText(text, w / 2, h / 2);
  return new THREE.CanvasTexture(canvas);
}

function initGlitch() {
  glScene  = new THREE.Scene();
  glCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  glCamera.position.z = 1;

  glRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  glRenderer.setSize(window.innerWidth, window.innerHeight);
  glRenderer.setPixelRatio(window.devicePixelRatio);
  glRenderer.setClearColor(0xffffff, 1);
  glitchContainer.appendChild(glRenderer.domElement);

  document.fonts.ready.then(() => {
    const texture  = createGlitchTexture('PrintX');
    const material = new THREE.ShaderMaterial({
      uniforms: {
        u_texture: { value: texture },
        u_mouse:   { value: new THREE.Vector2(0.5, 0.5) },
        u_prev:    { value: new THREE.Vector2(0.5, 0.5) }
      },
      vertexShader,
      fragmentShader
    });
    glMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    glScene.add(glMesh);
    glitchLoop();
  });

  window.addEventListener('mousemove', (e) => {
    glPrev   = { ...glTarget };
    glTarget.x = e.clientX / window.innerWidth;
    glTarget.y = e.clientY / window.innerHeight;
  });

  window.addEventListener('resize', () => {
    if (glRenderer) {
      glRenderer.setSize(window.innerWidth, window.innerHeight);
      if (glMesh) {
        if(glMesh.material.uniforms.u_texture.value) {
          glMesh.material.uniforms.u_texture.value.dispose();
        }
        glMesh.material.uniforms.u_texture.value = createGlitchTexture('PrintX');
      }
    }
  });
}

function glitchLoop() {
  requestAnimationFrame(glitchLoop);
  if (!glMesh) return;
  glMouse.x += (glTarget.x - glMouse.x) * 0.05;
  glMouse.y += (glTarget.y - glMouse.y) * 0.05;
  glMesh.material.uniforms.u_mouse.value.set(glMouse.x, 1 - glMouse.y);
  glMesh.material.uniforms.u_prev.value.set(glPrev.x,   1 - glPrev.y);
  glRenderer.render(glScene, glCamera);
}

/* ==========================================================================
   NAV HIDE-ON-SCROLL HELPERS
   Nav slides up & fades when scrolling DOWN, reappears when scrolling UP.
   Works on both the main page and inside overlay sections.
   ========================================================================== */
let mainLastScroll    = 0;
let overlayLastScroll = 0;
let navHidden         = false;

function showNav() {
  if (navHidden) {
    gsap.to(siteNav, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' });
    siteNav.style.pointerEvents = 'auto';
    navHidden = false;
  }
}

function hideNav() {
  if (!navHidden) {
    gsap.to(siteNav, { opacity: 0, y: -12, duration: 0.28, ease: 'power2.in' });
    siteNav.style.pointerEvents = 'none';
    navHidden = true;
  }
}

/* ==========================================================================
   SCROLL ANIMATIONS  (main page — About section)
   ========================================================================== */
function initScrollAnimations() {
  gsap.registerPlugin(ScrollTrigger);

  // Main page scroll — toggle background
  window.addEventListener('scroll', () => {
    if (overlayIsOpen) return;   // overlay has its own scroll listener

    const currentScroll = window.scrollY;
    siteNav.classList.toggle('scrolled', currentScroll > 50);
    if (scrollHint) scrollHint.style.opacity = currentScroll > 10 ? '0' : '1';

    mainLastScroll = currentScroll <= 0 ? 0 : currentScroll;
  });

  // Fade-up entrance for .fade-up elements on the main (About) page
  document.querySelectorAll('.page-scale-wrapper .fade-up').forEach((el) => {
    gsap.fromTo(el,
      { y: 50, opacity: 0 },
      {
        y: 0, opacity: 1,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      }
    );
  });
}

/* ==========================================================================
   PER-SECTION OVERLAY
   – Each nav link shows ONE isolated section (or a group for Careers+Contact)
   – Every section-to-section switch uses the identical cinematic white-wipe
   – Nav is always visible on overlay pages; hides as you scroll down
   – No back button — "About Us" nav link returns to main page
   ========================================================================== */

// All overlay section IDs
const OVERLAY_SECTION_IDS = ['#what-we-do', '#features', '#qr-drop', '#downloads', '#careers', '#contact'];

// Sections shown together on the same scrollable page
const SECTION_COMBOS = {
  '#careers': ['#careers', '#contact'],
  '#contact': ['#careers', '#contact'],
};

const EASE_CUBIC = [0.76, 0, 0.24, 1];
let overlayIsOpen    = false;
let isAnimating      = false;
let currentSectionId = null;

/* ── Hide every overlay section ── */
function hideAllOverlaySections() {
  OVERLAY_SECTION_IDS.forEach(id => {
    const el = overlayScroll.querySelector(id);
    if (el) { el.style.display = 'none'; el.style.opacity = ''; }
  });
}

/* ── Show (and stagger-animate) one or more overlay sections ── */
function revealSection(sectionId) {
  const sectionIds = SECTION_COMBOS[sectionId] || [sectionId];

  hideAllOverlaySections();
  sectionIds.forEach(id => {
    const el = overlayScroll.querySelector(id);
    if (el) el.style.display = '';
  });
  
  if (typeof overlayLenis !== 'undefined') overlayLenis.resize();

  // Handle exact scroll position (important for #contact within combo)
  if (sectionId === '#contact') {
    const contactEl = overlayScroll.querySelector('#contact');
    if (contactEl) {
      if (typeof overlayLenis !== 'undefined') overlayLenis.scrollTo(contactEl, { immediate: true });
      else overlayScroll.scrollTop = contactEl.offsetTop;
    }
  } else {
    if (typeof overlayLenis !== 'undefined') overlayLenis.scrollTo(0, { immediate: true });
    else overlayScroll.scrollTop = 0;
  }

  overlayLastScroll = 0;

  // Reset nav: always visible when a new section loads
  navHidden = true;   // trick showNav() into running
  showNav();

  // Stagger animate all .overlay-reveal in the visible section(s)
  sectionIds.forEach((id, sIdx) => {
    const el = overlayScroll.querySelector(id);
    if (!el) return;

    const reveals = el.querySelectorAll('.overlay-reveal');
    reveals.forEach(r => gsap.set(r, { opacity: 0, y: 36 }));
    reveals.forEach((r, i) => {
      gsap.to(r, {
        opacity: 1, y: 0,
        duration: 0.75,
        ease: 'power4.out',
        delay: 0.05 + i * 0.06 + sIdx * 0.1
      });
    });

    const items = el.querySelectorAll('.advantage-item');
    items.forEach(r => gsap.set(r, { opacity: 0, y: 40 }));
    items.forEach((r, i) => {
      gsap.to(r, {
        opacity: 1, y: 0,
        duration: 0.85,
        ease: 'power4.out',
        delay: 0.15 + i * 0.12 + sIdx * 0.1
      });
    });
  });

  currentSectionId = sectionId;
}

/* ── Cinematic white-wipe transition used for EVERY section switch ── */
function cinematicSwitch(sectionId) {
  if (isAnimating) return;
  isAnimating = true;

  const tl = gsap.timeline({
    onComplete: () => { isAnimating = false; }
  });

  // 1. White wipe slides UP from bottom — covers current section
  tl.to(slideOverlay, {
    y: '0%',
    duration: 0.6,
    ease: EASE_CUBIC,
    pointerEvents: 'auto'
  }, 0);

  // 2. While hidden — swap content
  tl.call(() => {
    revealSection(sectionId);
  }, [], 0.55);

  // 3. White wipe exits UPWARD — reveals new section
  tl.to(slideOverlay, {
    y: '-100%',
    duration: 0.65,
    ease: EASE_CUBIC,
    onComplete: () => {
      gsap.set(slideOverlay, { y: '100%', pointerEvents: 'none' });
    }
  }, 0.62);
}

/* ── Open the overlay with a cinematic entrance ── */
function openOverlay(targetId) {
  if (isAnimating) return;
  isAnimating = true;

  const tl = gsap.timeline({
    onComplete: () => {
      isAnimating   = false;
      overlayIsOpen = true;
    }
  });

  // Nav switches to overlay-mode (solid white) and stays visible
  tl.call(() => {
    siteNav.classList.add('overlay-mode');
  }, [], 0);

  // 1. Shrink + push back main page
  tl.to(pageWrapper, {
    scale: 0.88, y: -100, opacity: 0.4,
    duration: 0.85, ease: EASE_CUBIC, transformOrigin: 'top center'
  }, 0);

  // 2. White wipe slides up from the bottom
  tl.to(slideOverlay, {
    y: '0%', duration: 0.75, ease: EASE_CUBIC, pointerEvents: 'auto'
  }, 0.1);

  // 3. Show overlay, reveal target section under the wipe
  tl.call(() => {
    document.body.style.overflow = 'hidden'; // Prevents double scrollbar
    if (typeof mainLenis !== 'undefined') mainLenis.stop();
    if (typeof overlayLenis !== 'undefined') overlayLenis.start();
    sectionsOverlay.style.display = 'block';
    gsap.set(sectionsOverlay, { opacity: 1 });
    sectionsOverlay.classList.add('is-open');
    sectionsOverlay.setAttribute('aria-hidden', 'false');
    revealSection(targetId);
  }, [], 0.85);

  // 4. White wipe exits UPWARD
  tl.to(slideOverlay, {
    y: '-100%', duration: 0.85, ease: EASE_CUBIC,
    onComplete: () => { gsap.set(slideOverlay, { y: '100%', pointerEvents: 'none' }); }
  }, 0.95);
}

/* ── Close overlay and return to the About / main page ── */
function closeOverlay() {
  if (isAnimating) return;
  isAnimating = true;

  const tl = gsap.timeline({
    onComplete: () => {
      isAnimating      = false;
      overlayIsOpen    = false;
      currentSectionId = null;
    }
  });

  // 1. White wipe comes DOWN from top — covers overlay section
  tl.to(slideOverlay, {
    y: '0%', duration: 0.75, ease: EASE_CUBIC, pointerEvents: 'auto'
  }, 0);

  // 2. While hidden — close overlay, reset main page + nav
  tl.call(() => {
    document.body.style.overflow = 'auto'; // Restores native scrollbar
    if (typeof overlayLenis !== 'undefined') overlayLenis.stop();
    if (typeof mainLenis !== 'undefined') {
      mainLenis.start();
      mainLenis.resize();
    }
    sectionsOverlay.classList.remove('is-open');
    sectionsOverlay.style.display = 'none';
    sectionsOverlay.setAttribute('aria-hidden', 'true');
    gsap.set(pageWrapper, { scale: 0.88, y: -100, opacity: 0.4 });

    // Restore nav to main-page mode
    siteNav.classList.remove('overlay-mode');
    navHidden = true;   // force showNav() to fire
    showNav();
  }, [], 0.7);

  // 3. Main page animates back in
  tl.to(pageWrapper, {
    scale: 1, y: 0, opacity: 1,
    duration: 0.85, ease: EASE_CUBIC, transformOrigin: 'top center'
  }, 0.75);

  // 4. White wipe exits DOWNWARD
  tl.to(slideOverlay, {
    y: '100%', duration: 0.85, ease: EASE_CUBIC,
    onComplete: () => { gsap.set(slideOverlay, { y: '100%', pointerEvents: 'none' }); }
  }, 0.75);
}

/* ── Wire up nav links + overlay scroll listener ── */
function initNavTransitions() {

  // Mobile hamburger menu toggle
  const navToggle = document.getElementById('nav-toggle');
  const navLinksEl = document.getElementById('nav-links');
  function closeMobileMenu() {
    if (navToggle) {
      navToggle.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
    if (navLinksEl) navLinksEl.classList.remove('open');
  }
  if (navToggle && navLinksEl) {
    navToggle.addEventListener('click', () => {
      const willOpen = !navLinksEl.classList.contains('open');
      navLinksEl.classList.toggle('open', willOpen);
      navToggle.classList.toggle('open', willOpen);
      navToggle.setAttribute('aria-expanded', String(willOpen));
    });
  }

  // PrintX brand logo → always return to top of main page
  const navBrand = document.getElementById('nav-brand');
  if (navBrand) {
    navBrand.addEventListener('click', (e) => {
      e.preventDefault();
      closeMobileMenu();
      if (overlayIsOpen) {
        closeOverlay();
        if (typeof mainLenis !== 'undefined') mainLenis.scrollTo(0, { immediate: true });
        else window.scrollTo(0, 0);
      } else {
        if (typeof mainLenis !== 'undefined') mainLenis.scrollTo(0);
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  // Nav link clicks
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      closeMobileMenu();
      const targetId = link.getAttribute('href');

      if (targetId === '#about') {
        // About Us → always returns to main page
        if (overlayIsOpen) closeOverlay();
        else {
          const aboutEl = document.querySelector('#about');
          if (aboutEl) {
            if (typeof mainLenis !== 'undefined') mainLenis.scrollTo(aboutEl);
            else aboutEl.scrollIntoView({ behavior: 'smooth' });
          }
        }
        return;
      }

      if (!overlayIsOpen) {
        // Main page → overlay (full cinematic entrance)
        openOverlay(targetId);
      } else {
        // Overlay already open → switch sections (same cinematic wipe)
        if (targetId !== currentSectionId) {
          cinematicSwitch(targetId);
        }
      }
    });
  });

  // ESC key — close overlay
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlayIsOpen) closeOverlay();
  });

  // Keep navbar always visible and clickable inside overlay sections (fixes PrintX logo on Contact/Careers)
  overlayScroll.addEventListener('scroll', () => {
    showNav();
    overlayLastScroll = overlayScroll.scrollTop <= 0 ? 0 : overlayScroll.scrollTop;
  });
}

/* ==========================================================================
   PRELOADER EXIT
   ========================================================================== */
function exitPreloader() {
  const tl = gsap.timeline();

  tl.to(loaderLogo, { scale: 1.15, duration: 0.4, ease: 'power2.out' });

  tl.to(preloader, {
    clipPath: 'polygon(0 0, 100% 0, 100% 0, 0 0)',
    duration: 1.0,
    ease: 'power2.inOut',
    onComplete: () => {
      preloader.style.display = 'none';
      document.body.style.overflow = 'auto';

      initGlitch();

      gsap.to(siteNav, { opacity: 1, y: 0, duration: 0.8, delay: 0.2 });
      siteNav.classList.add('visible');
      siteNav.style.pointerEvents = 'auto';
      setTimeout(() => { if (scrollHint) scrollHint.style.opacity = '1'; }, 1000);

      initSmoothScroll();
      initScrollAnimations();
      initNavTransitions();
    }
  }, '-=0.1');

  tl.to(glitchContainer, { opacity: 1, duration: 0.9, ease: 'power2.out' }, '-=0.85');
}

/* ==========================================================================
   CAREERS — EXPANDABLE OPEN POSITIONS & ONE-CLICK APPLY PREFILL
   ========================================================================== */
function initCareersPositions() {
  const toggleBtn = document.getElementById('toggle-positions-btn');
  const panel = document.getElementById('open-positions');
  if (!toggleBtn || !panel) return;

  const refreshScroll = () => {
    if (typeof overlayLenis !== 'undefined' && overlayIsOpen) {
      overlayLenis.resize();
    }
    if (typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.refresh();
    }
  };

  toggleBtn.addEventListener('click', () => {
    const isOpen = !panel.hidden;
    if (isOpen) {
      panel.classList.remove('is-open');
      panel.setAttribute('aria-hidden', 'true');
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.textContent = 'View Open Positions';
      setTimeout(() => {
        if (!panel.classList.contains('is-open')) {
          panel.hidden = true;
          refreshScroll();
        }
      }, 320);
    } else {
      panel.hidden = false;
      panel.setAttribute('aria-hidden', 'false');
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.textContent = 'Hide Open Positions';
      requestAnimationFrame(() => {
        panel.classList.add('is-open');
        refreshScroll();
        if (typeof overlayLenis !== 'undefined' && overlayIsOpen) {
          overlayLenis.scrollTo(panel, { offset: -90, duration: 0.7 });
        } else {
          panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  });

  panel.querySelectorAll('.role-apply-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = btn.getAttribute('data-role') || 'Open Position';
      const contactSection = document.getElementById('contact');
      const form = document.querySelector('.contact-form');
      if (form) {
        const msgInput = form.querySelector('textarea');
        const nameInput = form.querySelector('input[type="text"]');
        if (msgInput) {
          msgInput.value = `Hi PrintX team,\n\nI would like to apply for the ${role} position.\n\nPortfolio / GitHub / Experience: `;
        }
        setTimeout(() => {
          if (nameInput) nameInput.focus({ preventScroll: true });
        }, 650);
      }
      if (contactSection) {
        if (typeof overlayLenis !== 'undefined' && overlayIsOpen) {
          overlayLenis.scrollTo(contactSection, { offset: -60, duration: 0.85 });
        } else {
          contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  });

  const copyCvBtn = document.getElementById('copy-cv-email-btn');
  if (copyCvBtn) {
    copyCvBtn.addEventListener('click', async () => {
      const email = 'printxmb@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const tmp = document.createElement('input');
        tmp.value = email;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      copyCvBtn.textContent = 'Copied!';
      setTimeout(() => { copyCvBtn.textContent = 'Copy Email'; }, 2000);
    });
  }
}

/* ==========================================================================
   PRELOADER COUNTER  (0 → 100, then triggers exit)
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  initCareersPositions();
  let count = 0;
  const loader = setInterval(() => {
    count++;
    countEl.textContent = count;
    if (count >= 100) {
      clearInterval(loader);
      setTimeout(exitPreloader, 400);
    }
  }, 20);
});

/* ==========================================================================
   SMOOTH SCROLL FRICTION (Lenis)
   ========================================================================== */
let mainLenis;
let overlayLenis;

function initSmoothScroll() {
  if (typeof Lenis === 'undefined') return;

  // Main page smooth scroll (no CSS scroll-behavior fighting Lenis)
  mainLenis = new Lenis({
    lerp: 0.12,
    wheelMultiplier: 1.0,
    smoothWheel: true,
    syncTouch: false,
  });

  // Overlay smooth scroll
  overlayLenis = new Lenis({
    wrapper: overlayScroll,
    content: overlayScroll.firstElementChild,
    lerp: 0.12,
    wheelMultiplier: 1.0,
    smoothWheel: true,
    syncTouch: false,
  });

  overlayLenis.stop();

  if (typeof ScrollTrigger !== 'undefined') {
    mainLenis.on('scroll', ScrollTrigger.update);
  }

  function raf(time) {
    if (overlayIsOpen) {
      overlayLenis.raf(time);
    } else {
      mainLenis.raf(time);
    }
    requestAnimationFrame(raf);
  }

  requestAnimationFrame(raf);
}
