/* Scene 7. A gauge that fills as the page moves through six stops. */

import { clamp, scrub, sheet } from './util.js';

const R = 200;
const SWEEP = 270; // degrees, open at the bottom
const point = (turn, r) => {
  const a = ((turn * SWEEP - SWEEP / 2 - 90) * Math.PI) / 180;
  return [Math.cos(a) * r, Math.sin(a) * r];
};
const arc = `M${point(0, R)}A${R} ${R} 0 1 1 ${point(1, R)}`;

export function init(root, { reduced, short }) {
  if (reduced || short) return () => {};

  const stage = root.querySelector('.journey__stage');
  const stops = [...root.querySelectorAll('.stops li')];
  const n = stops.length;
  const dates = stops.map((li) => li.dataset.dial);
  root.classList.add('is-live');
  const flatten = sheet(root);

  const ticks = Array.from({ length: 101 }, (_, i) => {
    const long = i % 20 === 0;
    return `M${point(i / 100, R + 15)}L${point(i / 100, R + (long ? 30 : 22))}`;
  }).join('');
  const labels = dates.map((date, i) => {
    const [x, y] = point(i / (n - 1), R + 52);
    return `<text x="${x}" y="${y}">${date}</text>`;
  }).join('');
  const dial = document.createElement('div');
  dial.className = 'dial';
  dial.setAttribute('aria-hidden', 'true');
  dial.innerHTML = `
    <svg viewBox="-270 -270 540 540">
      <path class="dial__ticks" d="${ticks}"/>${labels}
      <path class="dial__track" d="${arc}"/>
      <path class="dial__fill" d="${arc}" pathLength="1" stroke-dasharray="1"/>
      <g class="dial__lead"><path class="dial__hand" d="M0 -118V${-R}"/><circle class="dial__dot" cy="${-R}" r="14"/></g>
    </svg>
    <div class="dial__now"><strong></strong><span class="mono"></span></div>`;
  stage.prepend(dial);
  const fill = dial.querySelector('.dial__fill');
  const lead = dial.querySelector('.dial__lead');
  const now = dial.querySelector('strong');
  const count = dial.querySelector('span');

  let shown = -1;
  const track = scrub(root, (p) => {
    // A little stillness at each end, and the last stop settles before the next sheet covers it.
    const turn = clamp((p - 0.03) / 0.8);
    fill.style.strokeDashoffset = 1 - turn;
    lead.setAttribute('transform', `rotate(${turn * SWEEP - SWEEP / 2})`);
    const current = Math.round(turn * (n - 1));
    if (current === shown) return;
    shown = current;
    now.textContent = dates[current];
    count.textContent = `0${current + 1} / 0${n}`;
    stops.forEach((li, i) => li.classList.toggle('is-current', i === current));
  });

  return () => {
    track.kill();
    flatten();
    dial.remove();
    root.classList.remove('is-live');
    stops.forEach((li) => li.classList.remove('is-current'));
  };
}
