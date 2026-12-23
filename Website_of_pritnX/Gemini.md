# PrintX Website Refactor Log

## Actions Performed (Phase 1: Foundation & Preloader)
1. **Analyzed User Requests & References**:
   - Assessed `preloder_printx.pdf` and `glich.pdf` constraints.
   - Identified correct source structures in the `Prelodar` and `glich` directories.
   
2. **Preloader Sync**:
   - Replaced the mismatched preloader structure with the **exact** HTML and CSS format from `Prelodar/index.html` (the circle SVG, the logo centering, and text styling).
   - GSAP timing logic kept to ensure the preloader behaves perfectly frame-by-frame.

3. **Hero Section Integration**:
   - Pulled `id="textContainer"` and the WebGL canvas initialization from the `glich` template into `script.js`.

## Actions Performed (Phase 2: Product Landing Page Polish)
4. **Shifted to Product Showcase format**:
   - Discarded all "Dashboard UI" elements (internal metrics, graphs, print log tables).
   - Designed a minimalistic premium product website style.
   - Files: `webpage/index.html`, `styles.css`, `script.js`.

5. **Top Navigation**:
   - Brand (`PrintX®`) on the left. All nav links on the **right side** of the nav bar.
   - Links: *About Us, What We Do, Features, Downloads, Careers, Contact*.

6. **Canvas Scaling Fix**: `createGlitchTexture` dynamically accounts for both canvas width and height (`fontSize > h * 0.7`).

7. **Scroll Indicator**: "Scroll To Explore" fades out after 10px of scroll.

8. **Section Content Built**:
   - **About Us**: Mission blockquote, 3-column values grid, dark stats strip, founder's note, CTA row.
   - **What We Do**: 2×2 uniform card grid — Automatic Detection, Accurate Billing, Service Management, Insightful Reports.
   - **Features (PrintX Advantage)**: Typographic numbered list (01–04) with staggered GSAP reveals.
   - **Downloads**: Two cards — Windows 10/11 (primary blue CTA) and Windows 7 legacy (outline CTA).
   - **Careers + Contact**: Combined on one scrollable page — Careers content above, Contact form/footer below.

## Actions Performed (Phase 3: Interactive Navigation Architecture)
9. **Two-Zone Page Architecture**:
   - **Main Page** (freely scrollable): Hero glitch canvas + About section.
   - **Sections Overlay** (click-to-reveal): All other sections isolated inside `#sections-overlay`.

10. **Per-Section Isolation** (each section is its own "page"):
    - Clicking a nav link shows **only that section** — not a scrollable list of all sections.
    - **Careers + Contact exception**: Both shown together on the same scrollable overlay page.
    - JS uses `SECTION_COMBOS` map: `{ '#careers': ['#careers','#contact'], '#contact': ['#careers','#contact'] }`.

11. **Identical Cinematic Transition for Every Section Switch**:
    - ALL transitions (main→overlay AND overlay→overlay) use the same 3-phase GSAP animation:
      1. White `transition-slide` wipe slides **UP** from the bottom (covers current content)
      2. Target section swapped/revealed under the wipe
      3. White wipe exits **UPWARD** — new section stagger-animates in
    - `openOverlay(targetId)` — from main page to any overlay section
    - `cinematicSwitch(targetId)` — between overlay sections with the same wipe
    - `closeOverlay()` — returns to About page with reverse wipe

12. **Nav Bar Behaviour**:
    - **Always visible** on every page (main and all overlay sections) — z-index: 500 (above overlay at 400)
    - **`.overlay-mode`** class: activated when overlay opens → solid white background (`rgba(255,255,255,0.97)`) with blur
    - **Hide-on-scroll-down / show-on-scroll-up**: Works on both the main page (`window` scroll) and overlay sections (`overlayScroll.scrollTop`)
    - `hideNav()` / `showNav()` helpers use GSAP to slide nav up (`y: -12, opacity: 0`) and restore it
    - Nav resets to fully visible whenever a new section is revealed (new section load always calls `showNav()`)
    - **About Us** link always closes overlay and returns to main page

13. **Back Button Removed** — navigation handled entirely via the nav bar links and ESC key.

14. **Images**:
    - `printing.jpg` — right side of About section (280×330px, rounded, hover lift+zoom)
    - (laptop.png row removed from What We Do — replaced with uniform 2×2 card grid)

## Actions Performed (Phase 4: Scrolling & Responsiveness)
15. **Global Smooth Scrolling Control**:
    - Wrapped all overlay sections in a `<div class="lenis-scroll-content">` inside `#overlay-scroll`.
    - Allowed Lenis (smooth scrolling engine) to measure total dynamic height accurately and prevented dual scrollbars by setting `document.body.style.overflow = 'hidden'` when the overlay is active.
    - Adjusted friction (lerp to `0.08`) for native-feeling scroll resistance.

16. **Glitch Canvas Resize Stretch Fix**:
    - Disposed and recreated the Three.js canvas texture specifically on `window.resize` to ensure the OrthographicCamera bounds never stretch the typo vertically outwards on an ultra-wide monitor.

17. **Navigation Resilience**:
    - Modified `#contact` programmatic scrolling (within the `#careers` shared page) to utilize `lenis.scrollTo(HTMLElement)` directly, circumventing exceptions from hardcoded `.offsetTop` evaluation that blocked further navigation if `isAnimating` was trapped `true`.

## Current Architecture Overview

```
index.html structure:
  ├── #preloader
  ├── .transition-slide            (cinematic wipe — slides up/down between pages)
  ├── #sections-overlay            (fixed, hidden — all non-About sections)
  │   └── .overlay-scroll          (scrollable container — shows ONE section at a time)
  │       ├── #what-we-do          (isolated page)
  │       ├── #features            (isolated page)
  │       ├── #downloads           (isolated page)
  │       ├── #careers             (combined page — careers scrolls into contact)
  │       └── #contact (footer)    (visible below careers on same page)
  ├── #textContainer               (Three.js glitch hero canvas, fixed, z-index 1)
  ├── nav.site-nav                 (fixed, z-index 500 — always on top)
  └── .page-scale-wrapper          (main scrollable page)
      ├── header.hero-spacer
      └── main#main-content
          └── section#about        (fully expanded, freely scrollable)
```

## JS Key Functions (`script.js`)

| Function | Purpose |
|---|---|
| `openOverlay(targetId)` | From About → overlay section. Full cinematic entrance. Applies `overlay-mode` to nav. |
| `cinematicSwitch(targetId)` | Between overlay sections. Identical wipe transition. |
| `closeOverlay()` | Returns to About page. Removes `overlay-mode` from nav. |
| `revealSection(sectionId)` | Hides all overlay sections, shows target (or combo), runs stagger animations. |
| `hideAllOverlaySections()` | Sets `display:none` on all overlay section elements. |
| `showNav()` / `hideNav()` | GSAP slide-up/fade for hide-on-scroll behaviour. Tracked by `navHidden` flag. |
| `initScrollAnimations()` | Registers ScrollTrigger for `.fade-up` elements; handles main-page scroll events. |
| `initNavTransitions()` | Wires nav link clicks, ESC key, and overlay scroll listener. |

## CSS Key Rules (`styles.css`)

| Rule | Purpose |
|---|---|
| `.site-nav` z-index: 500 | Always above overlay (z-index 400) |
| `.site-nav.overlay-mode` | Solid white bg + blur when overlay is open |
| `.site-nav.scrolled` | White bg when scrolled past 50px on the main page |
| `.features-grid-2col` | Forces 2-equal-column layout for What We Do cards |
| `.overlay-reveal` | No default hiding — JS sets `opacity:0 / y:36` before animating in per section |
| `#sections-overlay` | `position:fixed; inset:0; z-index:400; display:none` by default |

## Page Flow
1. Preloader counts 0→100 → cinematic wipe exit
2. Hero (glitch canvas) appears → nav fades in → scroll hint appears
3. Scroll down to explore the **About** section (freely scrollable)
4. Click any nav link → white wipe → that **isolated section** appears
5. Click another nav link while in overlay → white wipe → new section
6. Scroll down within overlay → nav fades out; scroll up → nav reappears
7. Click **About Us** nav link or press **ESC** → reverse wipe → back to About

## Known Constraints / Notes
- `#careers` and `#contact` are always shown together (`SECTION_COMBOS` map in script.js)
- Clicking either "Careers" or "Contact" in the nav shows the same combined page
- The back button has been permanently removed — "About Us" nav link serves as the return path
- `.overlay-reveal` CSS class is now inert (no default opacity:0) — all animation is JS-driven per section

## Actions Performed (Phase 5: Final Layout & Polish)
18. **Image Integration & Positioning**:
    - Embedded `laptop.png` into the About section's Call-To-Action area.
    - Embedded `Godzilla.png` into the Features ("PrintX Advantage") section.
    - Restructured the DOM for both areas to use responsive CSS Flexbox (`display: flex`) layouts, placing images alongside the text.

19. **Transparent Image Shadowing**:
    - `laptop.png` is a transparent image. Replaced generic container `box-shadow` with CSS `filter: drop-shadow(0 20px 40px rgba(0, 0, 0, 0.15))` applied directly to the `img` tag. This ensures the shadow traces the actual laptop pixels instead of throwing a solid rectangle block.

20. **Typographic Alignments & Spacing Constraints**:
    - Significantly reduced vertical gaps: Reduced `margin-top` of the CTA layout unit to tighten page spacing. 
    - Placed Founder's Note and the CTA buttons into a singular unified text block on the left side of the screen.
    - Decreased laptop image width from `flex: 1` (50%) to `flex: 0 0 40%` with a strict `max-width: 400px`.
    - Removed excessive empty scrolling space at the bottom of the About section by overriding `#about` padding.
    - Added `text-align: justify` to the Founder's paragraph to ensure neat block structure.
