/* Smooth scrolling, and in-page links that know about pinned scenes. */

// id -> function returning the scroll position where that part is on show.
// Pinned scenes register here, because an element's own position means little inside one.
export const anchors = new Map();

let lenis;
/** Scrolls to a page position: smoothly if smooth scrolling is running, at once if not. */
export const goTo = (y, options) => (lenis ? lenis.scrollTo(y, { duration: 1, force: true, ...options }) : scrollTo(0, y));

const positionOf = (id) => {
  if (id === 'top') return 0;
  if (anchors.has(id)) return anchors.get(id)();
  const el = document.getElementById(id);
  return el && el.getBoundingClientRect().top + scrollY;
};

export function init(root, { reduced }) {
  if (reduced) return () => {};

  const { gsap, ScrollTrigger, Lenis } = window;
  lenis = new Lenis({ autoRaf: false });
  const tick = (time) => lenis.raf(time * 1000);
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  const onClick = (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href^="#"]');
    const id = link?.hash.slice(1);
    const target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    lenis.scrollTo(positionOf(id), { duration: 1.4, force: true });
    // Move focus as a native jump would, without a second scroll.
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  };
  document.addEventListener('click', onClick);

  const jump = () => {
    const y = positionOf(location.hash.slice(1) || 'top');
    if (y == null) return;
    lenis.resize(); // it caps the target at the page height it last measured, before the pinned scenes grew
    lenis.scrollTo(y, { immediate: true, force: true });
  };
  addEventListener('popstate', jump);
  // A link straight to a part of a pinned scene needs the scenes built and measured first.
  const arrive = () => { ScrollTrigger.refresh(); jump(); };
  if (anchors.size === 0 && location.hash) addEventListener('load', arrive, { once: true });

  return () => {
    document.removeEventListener('click', onClick);
    removeEventListener('popstate', jump);
    removeEventListener('load', arrive);
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenis = null;
  };
}
