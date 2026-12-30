/* Shared by the pinned scenes. */

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a, b, t) => a + (b - a) * t;
/** How far v is through the stretch from a to b, held at 0 and 1 outside it. */
export const seg = (v, a, b) => clamp((v - a) / (b - a));
export const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOut = (t) => 1 - (1 - t) ** 3;

/** Page position of an element that is not itself pinned. */
export const pageTop = (el) => el.getBoundingClientRect().top + scrollY;

/**
 * Runs render(progress) as the page moves through a pinned track, trailing the
 * scroll by 0.6s. A refresh (load or resize) lands on the right state at once.
 */
export function scrub(track, render, vars = {}) {
  const { gsap, ScrollTrigger } = window;
  const state = { p: 0 };
  const draw = () => render(state.p);
  const trigger = ScrollTrigger.create({
    trigger: track, start: 'top top', end: 'bottom bottom', ...vars,
    onUpdate: (self) => gsap.to(state, { p: self.progress, duration: 0.6, ease: 'power3.out', overwrite: true, onUpdate: draw }),
    onRefresh: (self) => {
      gsap.killTweensOf(state);
      state.p = self.progress;
      draw();
    },
  });
  draw();
  return { trigger, kill: () => { trigger.kill(); gsap.killTweensOf(state); } };
}

/** Same, tied directly to the scroll with no trailing. For sheets sliding into place. */
export function follow(trigger, render, vars = {}) {
  return window.ScrollTrigger.create({
    trigger, start: 'top bottom', end: 'top top', ...vars,
    onUpdate: (self) => render(self.progress),
    onRefresh: (self) => render(self.progress),
  });
}

/** Watches whether an element is on screen. Returns a function that stops watching. */
export function onScreen(el, callback, options) {
  const observer = new IntersectionObserver(([entry]) => callback(entry.isIntersecting, entry), options);
  observer.observe(el);
  return () => observer.disconnect();
}

/** The curved top edge of a sheet: a dome above the section that flattens as it reaches the top. */
export function sheet(root) {
  root.classList.add('has-dome');
  const trigger = follow(root, (p) => root.style.setProperty('--dome', 1 - p * p));
  return () => {
    trigger.kill();
    root.classList.remove('has-dome');
    root.style.removeProperty('--dome');
  };
}
