/* Scenes 2 and 3. A bright panel closes in to become a chip, measured numbers
   branch off it, the lid opens, and About grows out of it to fill the screen.

   The timeline only changes the plain numbers in `state`; render() turns them into
   styles using the current size. So a resize at any point is just layout() + render(). */

import { anchors } from './scroll.js';

const NS = 'http://www.w3.org/2000/svg';
const FULL = 0.57; // progress at which About fills the screen
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.min(1, Math.max(0, v));

export function init(root, { reduced, small }) {
  if (reduced) return () => {};

  const { gsap, ScrollTrigger } = window;
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const [stage, scene, face, faceText, mark, svg, hint, spill, about, portrait] = [
    '.open__stage', '.open__scene', '.face', '.face__text', '.face__mark', '.board__traces',
    '.board__hint', '.board__spill', '.about', '.about__portrait'].map($);
  const halves = $$('.lid__half');
  const pins = $$('.board__pins');
  const items = $$('.chip__numbers li');
  const more = [$('.about__more'), ...$$('.facts li')];
  root.classList.add('is-live');

  /* ---------- Split text and counters ---------- */
  const sentence = $('.about__sentence');
  const sentenceHTML = sentence.innerHTML;
  const words = [];
  // Whole words only, with real spaces between them, so this still reads as one sentence.
  const split = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType !== 3) return split(child);
      child.replaceWith(...child.data.split(/(\s+)/).filter(Boolean).map((part) => {
        if (!part.trim()) return part;
        const span = document.createElement('span');
        span.textContent = part;
        words.push(span);
        return span;
      }));
    });
  };
  split(sentence);

  const counters = items.map((li) => {
    const el = li.querySelector('strong');
    const final = el.textContent;
    el.innerHTML = '<span class="sr-only"></span><span aria-hidden="true"></span>';
    el.firstChild.textContent = final;
    const show = el.lastChild;
    return {
      el, final,
      set: (t) => {
        const text = t >= 1 ? final : final.replace(/[\d.]+/g, (n) => (n * t).toFixed((n.split('.')[1] || '').length));
        if (show.textContent !== text) show.textContent = text;
      },
    };
  });

  const traces = items.map(() => {
    const line = svg.appendChild(document.createElementNS(NS, 'path'));
    const node = svg.appendChild(document.createElementNS(NS, 'circle'));
    line.setAttribute('pathLength', 1);
    line.style.strokeDasharray = 1;
    node.setAttribute('r', 4);
    return { line, node };
  });

  /* ---------- State and timeline ---------- */
  const state = { shrink: 0, pins: 0, t0: 0, t1: 0, t2: 0, t3: 0, board: 1, hint: 0, text: 1, lid: 0, grow: 0, ink: 0, more: 0 };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: () => render() });
  const at = (start, end, vars) => tl.to(state, { ...vars, duration: end - start }, start);
  at(0.05, 0.19, { shrink: 1, ease: 'power2.inOut' });
  at(0.12, 0.20, { pins: 1, ease: 'power2.out' });
  [0, 1, 2, 3].forEach((i) => at(0.17 + i * 0.02, 0.23 + i * 0.02, { [`t${i}`]: 1, ease: 'power1.inOut' }));
  at(0.29, 0.31, { hint: 1 });
  at(0.36, 0.38, { hint: 0 });
  at(0.37, 0.40, { text: 0 });
  at(0.40, 0.46, { lid: 1, ease: 'power1.inOut' });
  at(0.45, 0.49, { board: 0 });
  at(0.45, FULL, { grow: 1, ease: 'power2.inOut' });
  at(0.50, 0.68, { ink: 1 });
  at(0.66, 0.74, { more: 1 });
  at(0.84, 0.93, { grow: 0, ease: 'power2.inOut' });
  at(0.93, 0.985, { lid: 0, ease: 'power1.inOut' });
  at(0.985, 1, { text: 1 });

  /* ---------- Layout ---------- */
  let W, H, cw, ch, aboutH, offX, offY;
  let tall = false; // About is taller than the screen: open it, let go, and scroll it normally

  const layout = () => {
    W = stage.clientWidth;
    H = stage.clientHeight;
    const seen = Math.min(H, innerHeight);
    // Even widths, so the two halves of the lid meet on a whole pixel.
    const even = (n) => 2 * Math.round(n / 2);
    cw = even(small ? W * 0.64 : gsap.utils.clamp(280, 380, W * 0.25)) + (W % 2);
    ch = even(small ? Math.max(270, seen * 0.46) : Math.max(340, H * 0.62)) + (H % 2);
    root.style.setProperty('--chip-w', `${cw}px`);
    root.style.setProperty('--chip-h', `${ch}px`);

    aboutH = about.offsetHeight;
    tall = aboutH > H + 1;
    const travel = seen * 4.6 * (tall ? FULL : 1);
    root.style.height = `${travel + aboutH}px`;
    root.style.paddingBottom = `${aboutH - H}px`; // sticky lets go before the padding

    // While the chip is closed, his portrait sits right behind the lid.
    offX = W / 2 - (portrait.offsetLeft + portrait.offsetWidth / 2);
    offY = Math.min((H - ch) / 2, H / 2 - (portrait.offsetTop + portrait.offsetHeight / 2));

    const left = (W - cw) / 2;
    const top = (H - ch) / 2;
    const gutter = parseFloat(getComputedStyle(about).paddingLeft);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    items.forEach((li, i) => {
      const right = i > 1;
      const lower = i % 2;
      const side = right ? 1 : -1;
      const outer = right ? W - gutter : gutter;
      let x, y, d, box;
      if (small) {
        x = W / 2 + side * cw * 0.3;
        y = lower ? top + ch : top;
        const end = lower ? y + 40 : y - 28;
        d = `M${x} ${y}V${end}`;
        box = lower ? { top: end + 8 } : { bottom: H - end + 8 };
      } else {
        x = right ? left + cw + 22 : left - 22;
        y = top + ch * (0.07 + 0.86 * (lower ? 5.5 : 2.5) / 9); // the middle of the sixth and third pins
        const bend = Math.min(ch * 0.24, (left - gutter) * 0.32);
        const flat = y + (lower ? bend : -bend);
        d = `M${x} ${y}L${x + side * bend} ${flat}H${outer}`;
        box = { top: flat + 16 };
        li.lastElementChild.style.maxWidth = `${Math.abs(x + side * bend - outer)}px`; // clear of the diagonal
      }
      traces[i].line.setAttribute('d', d);
      traces[i].node.setAttribute('cx', x);
      traces[i].node.setAttribute('cy', y);
      li.classList.toggle('is-right', right);
      Object.assign(li.style, { top: 'auto', bottom: 'auto', left: 'auto', right: 'auto', width: small ? `${(W - gutter * 2) / 2 - 6}px` : '' });
      li.style[right ? 'right' : 'left'] = `${gutter}px`;
      Object.entries(box).forEach(([k, v]) => { li.style[k] = `${v}px`; });
    });
  };

  /* ---------- Render ---------- */
  let lastInk = -1;
  const inkIn = (ink) => {
    if (ink === lastInk) return;
    lastInk = ink;
    words.forEach((word, i) => {
      word.style.opacity = mix(0.12, 1, clamp(ink * (words.length + 4) / 4 - i / 4));
    });
  };

  const render = () => {
    const s = state;
    const x = (W - cw) / 2;
    const y = (H - ch) / 2;
    const chipOpen = s.lid > 0;

    face.style.clipPath = `inset(${y * s.shrink}px ${x * s.shrink}px round ${14 * s.shrink}px)`;
    face.style.opacity = chipOpen ? 0 : 1;
    faceText.style.opacity = s.text;
    mark.style.opacity = s.text * clamp(s.shrink * 5 - 4);

    pins.forEach((el) => { el.style.transform = `scaleX(${s.pins})`; });
    spill.style.opacity = s.lid * (1 - s.grow);
    hint.style.opacity = s.hint;
    traces.forEach(({ line, node }, i) => {
      const t = s[`t${i}`];
      line.style.strokeDashoffset = 1 - t;
      line.style.opacity = t ? s.board : 0;
      node.style.opacity = clamp(t * 8) * s.board;
      const arrive = clamp(t * 2 - 1);
      counters[i].set(arrive);
      items[i].style.opacity = clamp(arrive * 3) * s.board;
    });

    const dx = offX * (1 - s.grow);
    const dy = offY * (1 - s.grow);
    const left = x * (1 - s.grow);
    const top = y * (1 - s.grow);
    about.style.opacity = chipOpen ? 1 : 0;
    about.style.transform = `translate(${dx}px, ${dy}px)`;
    // In About's own coordinates, so its travel is taken back out.
    about.style.clipPath = s.grow === 1 ? 'none'
      : `inset(${top - dy}px ${left + dx}px ${mix(aboutH - H + y, 0, s.grow) + dy}px ${left - dx}px round ${14 * (1 - s.grow)}px)`;
    if (!tall) inkIn(s.ink);
    more.forEach((el, i) => {
      const t = tall ? 1 : clamp(s.more * 2.2 - i * 0.3);
      el.style.opacity = t;
      el.style.transform = t === 1 ? '' : `translateY(${(1 - t) * 18}px)`;
    });

    halves.forEach((half, i) => {
      const side = i ? 1 : -1;
      half.style.opacity = chipOpen && s.grow < 1 ? 1 : 0;
      half.style.transform = `translateX(${side * x * s.grow}px) scaleY(${mix(1, H / ch, s.grow)}) rotateY(${side * 105 * s.lid}deg)`;
      half.style.setProperty('--shade', s.lid * 0.35);
    });
  };

  /* ---------- Scroll ---------- */
  layout();
  render();
  const scrub = (progress, now) => {
    const target = progress * (tall ? FULL : 1);
    if (now) { gsap.killTweensOf(tl); tl.progress(target); } // the timeline is exactly 1 long
    else gsap.to(tl, { progress: target, duration: 0.6, ease: 'power3.out', overwrite: true });
  };
  const top = () => root.getBoundingClientRect().top + scrollY;
  const travel = () => root.offsetHeight - aboutH;
  const main = ScrollTrigger.create({
    start: () => top(), end: () => top() + travel(),
    onUpdate: (self) => scrub(self.progress),
    onRefresh: (self) => scrub(self.progress, true),
  });
  // Rounded top corners while the panel slides over the hero, square once it fills the screen.
  const arrive = ScrollTrigger.create({
    trigger: root, start: 'top bottom', end: 'top top',
    onUpdate: corners, onRefresh: corners,
  });
  function corners({ progress }) {
    const r = 28 * clamp((1 - progress) * 5);
    scene.style.clipPath = r ? `inset(0 round ${r}px ${r}px 0 0)` : '';
  }
  // The closed chip dims and sinks as the next scene arrives.
  const leave = ScrollTrigger.create({
    start: () => top() + travel(), end: () => top() + travel() + innerHeight,
    onUpdate: sink, onRefresh: sink,
  });
  function sink({ progress }) {
    const p = tall ? 0 : progress;
    scene.style.transform = p ? `translateY(${p * 6}svh)` : '';
    scene.style.opacity = 1 - p * 0.65;
  }
  const inAbout = (edge) => sentence.getBoundingClientRect()[edge] - about.getBoundingClientRect().top;
  const inkScroll = ScrollTrigger.create({
    // Measured inside About: the sentence's place on the page is meaningless while pinned.
    start: () => top() + travel() + Math.max(0, inAbout('top') - innerHeight * 0.85),
    end: () => top() + travel() + inAbout('bottom') - innerHeight * 0.5,
    onUpdate: (self) => tall && inkIn(self.progress),
    onRefresh: (self) => tall && inkIn(self.progress),
  });

  const relayout = () => { layout(); render(); };
  ScrollTrigger.addEventListener('refreshInit', relayout);
  document.fonts.ready.then(() => alive && ScrollTrigger.refresh());
  let alive = true;
  anchors.set('about', () => top() + travel() * (tall ? 1 : 0.78));

  return () => {
    alive = false;
    ScrollTrigger.removeEventListener('refreshInit', relayout);
    [main, arrive, leave, inkScroll].forEach((t) => t.kill());
    gsap.killTweensOf(tl);
    tl.kill();
    anchors.delete('about');
    root.classList.remove('is-live');
    svg.replaceChildren();
    sentence.innerHTML = sentenceHTML;
    counters.forEach(({ el, final }) => { el.textContent = final; });
    items.forEach((li) => {
      li.classList.remove('is-right');
      li.lastElementChild.removeAttribute('style');
    });
    [root, scene, face, faceText, mark, hint, spill, about, ...halves, ...pins, ...items, ...more]
      .forEach((el) => el.removeAttribute('style'));
  };
}
