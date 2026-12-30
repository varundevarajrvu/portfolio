import * as scroll from './scroll.js';
import * as hero from './hero.js';
import * as chip from './chip.js';
import * as theatre from './theatre.js';
import * as projects from './projects.js';
import * as stack from './stack.js';
import * as journey from './journey.js';
import * as measured from './measured.js';

const gsap = window.gsap;

/* ---------- Phone menu ---------- */
const menu = document.getElementById('menu');
document.querySelector('[data-menu-open]').addEventListener('click', () => menu.showModal());
menu.addEventListener('click', (e) => {
  if (e.target.closest('[data-menu-close], a')) menu.close();
});
// Turning a phone sideways can cross the breakpoint while the menu is open.
matchMedia('(min-width: 820px)').addEventListener('change', (e) => e.matches && menu.close());

/* ---------- Scenes ----------
   Each scene exports init(root, { reduced, fine, small }) and returns destroy().
   matchMedia re-runs this whenever a condition changes, so scenes always
   rebuild from a clean state. The page is complete without any of it. */
const scenes = [
  [scroll, 'html'],
  [hero, '.hero'],
  [chip, '#chip'],
  [theatre, '#work'],
  [projects, '#projects'],
  [stack, '#stack'],
  [journey, '#journey'],
  [measured, '#measured'],
];

if (gsap) gsap.registerPlugin(window.ScrollTrigger);
gsap?.matchMedia().add(
  {
    reduced: '(prefers-reduced-motion: reduce)',
    fine: '(hover: hover) and (pointer: fine)',
    small: '(max-width: 819px)',
    short: '(max-height: 599px)', // too low to pin a full scene: phones held sideways
    any: 'all',
  },
  ({ conditions }) => {
    const running = scenes.map(([scene, root]) => scene.init(document.querySelector(root), conditions));
    return () => running.forEach((destroy) => destroy());
  },
);
