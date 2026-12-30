/* Scene 1. The entrance is pure CSS; this adds the endless strip and pointer depth. */

export function init(root, { reduced, fine }) {
  if (reduced) return () => {};

  const gsap = window.gsap;
  const strip = root.querySelector('.strip');
  const track = root.querySelector('.strip__track');
  const toggle = root.querySelector('.strip__toggle');
  const off = new AbortController();
  const { signal } = off;

  /* ---------- Loop ----------
     The drift moves by exactly one set of cards, so one extra set covers the
     seam, plus as many more as the screen is wide. */
  const originals = [...track.children];
  const clones = [];
  const fill = () => {
    const set = originals.length * (originals[1].offsetLeft - originals[0].offsetLeft);
    const sets = Math.ceil(root.clientWidth / set);
    while (clones.length < sets * originals.length) {
      const copy = originals[clones.length % originals.length].cloneNode(true);
      clones.push(copy);
      track.append(copy);
    }
  };
  const measure = () => {
    fill();
    // On a small screen the hero can be taller than the window: let its end come into view before it holds.
    root.style.setProperty('--hero-stick', `${Math.min(0, innerHeight - root.offsetHeight)}px`);
  };
  measure();
  addEventListener('resize', measure, { signal });

  let stopped = false;
  let visible = true;
  const update = () => strip.classList.toggle('is-paused', stopped || !visible || document.hidden);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  seen.observe(root);
  document.addEventListener('visibilitychange', update, { signal });

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    stopped = !stopped;
    toggle.textContent = stopped ? 'Play' : 'Pause';
    toggle.setAttribute('aria-label', `${toggle.textContent} the moving background`);
    update();
  }, { signal });
  strip.classList.add('is-looping');

  /* ---------- Depth ---------- */
  const portrait = root.querySelector('.hero__portrait img');
  const shift = root.querySelector('.strip__shift');
  if (fine) {
    const to = (el, axis) => gsap.quickTo(el, axis, { duration: 0.8, ease: 'power3' });
    const px = to(portrait, 'x');
    const py = to(portrait, 'y');
    const sx = to(shift, 'x');
    const sy = to(shift, 'y');
    const move = (x, y) => { px(x * 8); py(y * 8); sx(x * -14); sy(y * -14); };
    root.addEventListener('pointermove', (e) => {
      move((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    }, { signal });
    root.addEventListener('pointerleave', () => move(0, 0), { signal });
  }

  return () => {
    off.abort();
    seen.disconnect();
    clones.forEach((copy) => copy.remove());
    strip.classList.remove('is-looping', 'is-paused');
    root.style.removeProperty('--hero-stick');
    toggle.hidden = true;
    toggle.textContent = 'Pause';
    toggle.setAttribute('aria-label', 'Pause the moving background');
    gsap.killTweensOf([portrait, shift]);
    gsap.set([portrait, shift], { clearProps: 'transform' });
  };
}
