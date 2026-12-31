import * as nav from './nav.js';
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
nav.init(); // before the line below, so its Menu button works too
document.querySelectorAll('[data-menu-open]').forEach((button) => button.addEventListener('click', () => menu.showModal()));
menu.addEventListener('click', (e) => {
  if (e.target.closest('[data-menu-close], a')) menu.close();
});
// Turning a phone sideways can cross the breakpoint while the menu is open.
matchMedia('(min-width: 820px)').addEventListener('change', (e) => e.matches && menu.close());

/* ---------- Contact ---------- */
const copy = document.querySelector('.contact__copy');
const said = copy.nextElementSibling;
let copied = 0;
if (navigator.clipboard) {
  copy.hidden = false;
  copy.setAttribute('aria-label', 'Copy the email address');
  copy.addEventListener('click', async () => {
    const address = document.querySelector('.contact__mail .pill__text').textContent;
    const ok = await navigator.clipboard.writeText(address).then(() => true, () => false);
    copy.textContent = ok ? 'copied' : 'not copied';
    said.textContent = ok ? 'Email address copied' : 'The address could not be copied';
    clearTimeout(copied);
    copied = setTimeout(() => { copy.textContent = 'copy'; said.textContent = ''; }, 1500);
  });
}

const clock = document.querySelector('.footer__clock');
const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const tick = () => { clock.lastElementChild.textContent = time.format(); };
tick();
clock.hidden = false;
setInterval(tick, 5000);

/* ---------- The old terminal ----------
   The backtick key opens it. Its code loads on the first press. */
addEventListener('keydown', (e) => {
  if (e.key !== '`' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target.closest?.('input, textarea') || document.querySelector('dialog[open]')) return;
  if (sessionStorage.getItem('terminal') === 'off') return;
  e.preventDefault();
  import('./terminal.js').then(({ open }) => open());
});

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
