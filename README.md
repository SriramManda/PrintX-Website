# PrintX Website

Open-source product landing page for **PrintX** — a print shop and cyber cafe print management tool featuring automatic print detection, accurate billing, and real-time monitoring.

## Features

- **Preloader & Cinematic Transitions** — Animated counter preloader and smooth GSAP wipe transitions between sections.
- **Interactive WebGL Hero** — Real-time glitch typography canvas powered by Three.js.
- **Smooth Scrolling** — Native-feeling smooth scroll powered by Lenis and GSAP ScrollTrigger.
- **Isolated Section Views** — Clean navigation across *About Us*, *What We Do*, *Features*, *Downloads*, *Careers*, and *Contact*.
- **Zero Build Step** — Pure HTML, CSS, and JavaScript, ready to deploy directly as a static site.

## Tech Stack

- HTML5 / CSS3 / Vanilla JavaScript
- [Three.js](https://threejs.org/) (`0.155.0`)
- [GSAP](https://greensock.com/gsap/) (`3.12.2`) + ScrollTrigger
- [Lenis](https://lenis.studiofreight.com/) (`1.0.19`)

## Run Locally

Open `index.html` directly in your browser, or serve it with any static server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy on Vercel

This repository is structured for zero-configuration static hosting on Vercel:

1. Go to [vercel.com/new](https://vercel.com/new) and import `SriramManda/PrintX-Website`.
2. Keep the **Framework Preset** as `Other` and **Root Directory** as `./`.
3. Click **Deploy**.

## License

This project is open source and available under the [MIT License](LICENSE).

Created by **Sriram** ([@SriramManda](https://github.com/SriramManda)).
