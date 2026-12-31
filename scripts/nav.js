/* The returning nav. Once the hero is out of view, a slim copy of its nav shows
   while the visitor scrolls up, or when keyboard focus enters it. */

export function init() {
  const bar = document.querySelector('.nav').cloneNode(true);
  bar.classList.add('nav--slim', 'on-dark');
  bar.setAttribute('aria-label', 'Quick');
  bar.inert = true;
  const main = document.getElementById('main');
  main.before(bar);

  let away = false; // the hero is out of view
  let last = scrollY;
  // Section links, focus moves and the theatre's snap can also move the page up.
  // They are not the visitor scrolling up, so they hold the bar back for a moment.
  let heldUntil = 0;
  const show = (on) => bar.classList.toggle('is-shown', on);
  const hold = () => { heldUntil = performance.now() + 2000; };
  const steer = (up) => (up ? (heldUntil = 0) : hold());

  new IntersectionObserver(([entry]) => {
    away = entry.isIntersecting;
    bar.inert = !away;
    if (!away) show(false);
  }, { rootMargin: '0px 0px -100% 0px' }).observe(main);

  addEventListener('scroll', () => {
    const moved = scrollY - last;
    if (Math.abs(moved) < 4) return;
    last = scrollY;
    if (moved > 0) show(false);
    // Past the end is a phone's rubber band springing back.
    else if (away && performance.now() > heldUntil && scrollY < document.documentElement.scrollHeight - innerHeight - 4) show(true);
  }, { passive: true });

  addEventListener('wheel', (e) => e.deltaY && steer(e.deltaY < 0), { passive: true });
  let finger = 0;
  addEventListener('touchstart', (e) => { finger = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', (e) => {
    const y = e.touches[0].clientY;
    if (Math.abs(y - finger) < 4) return;
    steer(y > finger);
    finger = y;
  }, { passive: true });
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) steer(true);
    else if (['ArrowDown', 'PageDown', 'End'].includes(e.key)) steer(false);
    else if (e.key === ' ') steer(e.shiftKey);
  });

  const stepAside = () => { hold(); show(false); };
  addEventListener('popstate', stepAside);
  document.addEventListener('focusin', (e) => bar.contains(e.target) || stepAside());
  document.addEventListener('click', (e) => {
    if (!e.target.closest('a[href^="#"]')) return;
    stepAside();
    // Focus left on the bar would keep it open over the section the link leads to.
    requestAnimationFrame(() => bar.contains(document.activeElement) && document.activeElement.blur());
  });
}
