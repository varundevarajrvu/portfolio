# Varun Devaraj, portfolio

A one-page, scroll-driven portfolio. Plain HTML, CSS and native ES modules: no framework, no build step, no `package.json`.

## Run it

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The scripts are ES modules, so opening `index.html` straight from the disk shows the plain page without motion.

## How it is put together

All content is in `index.html`, in reading order. Every section is styled to work with no scripts first. Each scene script then adds `.is-live` to its section and takes it off again when it is torn down.

| Section | Script | What it does |
| --- | --- | --- |
| Hero | `scripts/hero.js` | Pointer and scroll depth, the project strip |
| Chip and About | `scripts/chip.js` | The lid opens and the layout draws itself |
| Selected work | `scripts/theatre.js` | Pinned 3D row, one screen running at a time |
| Core projects | `scripts/projects.js` | Four windows, each drawn from one number |
| Stack | `scripts/stack.js` | Discs with Matter.js, loaded only when close |
| Journey | `scripts/journey.js` | The dial |
| Measured | `scripts/measured.js` | Rolling numbers and the register |

The old terminal is still here: press the backtick key. `scripts/terminal.js` loads on the first press.

`scripts/main.js` starts and stops the scenes with `gsap.matchMedia()`, and runs the phone menu, the copy button and the clock. `scripts/nav.js` brings the nav back when you scroll up. `scripts/scroll.js` owns smooth scrolling and in-page links. `scripts/util.js` holds the shared helpers.

Colours, type and spacing are in `styles/tokens.css`. The recreated app windows are in `styles/windows.css`.

## Change something

- **A number in Measured**: change it in `index.html` and check that the linked file still says the same thing.
- **A project in the theatre**: copy an `<li class="show">` and give it its own `id`. The terminal's `ls` picks it up. An optional `data-loop="name"` plays `assets/loops/name.webm` or `.mp4`. Keep loops short, silent and under about 350 KB.
- **A skill**: add an `<li>` to its group. The disc is made from it.
- **The portrait**: `assets/me/hero-*` and `about-*` are cut-outs with a transparent background, each in two widths as AVIF and WebP. Replace all of them together, keep the names, and update `width` and `height` in `index.html` if the shape changes. Then make `assets/og.png` again (1200x630).

The resume linked in Contact is `assets/Varun-Devaraj-Resume.pdf`. Replace it under the same name, and never with a version that has a phone number: this repo is public.

Raw photos never go in this repo. `assets/me/*-raw.*` is ignored, because phone photos can carry a location. Strip the metadata from anything you export.

## Motion and access

With reduced motion on, nothing pins, scrubs, autoplays or falls, and every section shows its finished state. With JavaScript off, the page is still complete. Phones get their own layouts, not a smaller desktop.

## Vendored

GSAP and ScrollTrigger 3.15.1, Lenis 1.3.26 (MIT) and Matter.js 0.20.0 (MIT), with their licences in `assets/vendor`. Fonts are self-hosted in `assets/fonts`. No trackers, no keys, no third-party requests.
