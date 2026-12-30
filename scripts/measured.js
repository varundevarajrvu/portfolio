/* Scene 8. One huge number at a time, rolling to the next, beside the register
   of every number and the file it came from. */

import { goTo } from './scroll.js';
import { clamp, easeInOut, pageTop, scrub, seg, sheet } from './util.js';

export function init(root, { reduced, small, short }) {
  if (reduced) return () => {};
  const flatten = sheet(root);
  if (small || short) return flatten; // the plain list of large numbers

  const stage = root.querySelector('.measured__stage');
  const rows = [...root.querySelectorAll('.register li')];
  const n = rows.length;
  const off = new AbortController();
  root.classList.add('is-live');
  rows.forEach((row, i) => { row.dataset.index = `0${i + 1}`; });

  const counter = document.createElement('div');
  counter.className = 'counter';
  counter.setAttribute('aria-hidden', 'true');
  counter.innerHTML = '<div class="counter__roll"></div><div class="counter__means"></div><div class="counter__line"><i></i></div>';
  const [roll, means, line] = counter.children;
  root.querySelector('.headline').after(counter);

  // Digits roll one by one. Words such as "to" and "ms" are set small.
  const build = (row, ghost) => {
    const el = document.createElement('div');
    if (ghost) el.className = 'counter__ghost';
    row.querySelector('.register__number').textContent.split(/(\s*(?:to|ms)\s*|)/).filter(Boolean).forEach((part) => {
      const span = document.createElement('span');
      const word = part.trim();
      span.textContent = word;
      if (/^(to|ms)$/.test(word)) span.className = 'is-word';
      el.append(span);
    });
    roll.append(el);
    return { el, chars: [...el.children], scale: 1 };
  };
  const ghosts = rows.map((row) => build(row, true));
  const numbers = rows.map((row) => build(row));
  const notes = rows.map((row) => {
    const p = document.createElement('p');
    p.append(...row.children[1].cloneNode(true).childNodes);
    means.append(p);
    return p;
  });

  // The longest number shrinks to fit its column.
  const fit = () => [...ghosts, ...numbers].forEach((set) => {
    set.scale = Math.min(1, (roll.clientWidth * 0.985) / set.el.offsetWidth);
    set.el.style.transform = `scale(${set.scale})`;
  });
  fit();
  addEventListener('resize', fit, { signal: off.signal });

  const place = (sets, at) => sets.forEach(({ el, chars, scale }, i) => {
    const d = at - i; // below 0 still to come, 0 on show, above 0 gone
    el.style.visibility = Math.abs(d) < 1 ? '' : 'hidden';
    if (Math.abs(d) >= 1) return;
    chars.forEach((char, k) => {
      const delay = Math.min(k * 0.05, 0.35);
      const t = d < 0 ? easeInOut(seg(1 + d, delay, delay + 0.65)) - 1 : easeInOut(seg(d, delay, delay + 0.65));
      // Percentages are of each glyph's own box, and small words need to travel further.
      char.style.transform = `translateY(${-t * (char.className ? 460 : 112) / scale}%)`;
    });
  });

  let shown = -1;
  // Each number rests for most of its share of the scroll, then rolls.
  const settle = (v) => Math.floor(v) + seg(v % 1, 0.45, 1);
  const track = scrub(root, (p) => {
    const v = Math.min(p * (n - 0.45), n - 1);
    const at = settle(v);
    place(numbers, at);
    place(ghosts, settle(Math.max(0, v - 0.09)));
    line.firstChild.style.transform = `scaleX(${p})`;
    const current = Math.round(at);
    if (current === shown) return;
    shown = current;
    rows.forEach((row, i) => {
      row.classList.toggle('is-current', i === current);
      row.classList.toggle('is-in', i <= current);
    });
    notes.forEach((note, i) => note.classList.toggle('is-current', i === current));
  });

  // Tabbing to a source link brings its number up.
  stage.addEventListener('focusin', (e) => {
    const i = rows.indexOf(e.target.closest('li'));
    if (i >= 0 && i !== shown) goTo(pageTop(root) + clamp((i + 0.2) / (n - 0.45)) * (root.offsetHeight - innerHeight));
  }, { signal: off.signal });

  return () => {
    off.abort();
    track.kill();
    flatten();
    counter.remove();
    root.classList.remove('is-live');
    rows.forEach((row) => row.classList.remove('is-current', 'is-in'));
  };
}
