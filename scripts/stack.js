/* Scene 6. Skills as discs that drop, pile up, and can be pushed and thrown.
   The discs copy the real list, which stays in the page for assistive tech. */

import { clamp, onScreen, sheet } from './util.js';

const STEP = 1000 / 60;
const MAX_THROW = 38;
let library;
const loadMatter = () => (library ??= new Promise((resolve, reject) => {
  const script = document.createElement('script');
  script.src = 'assets/vendor/matter.min.js';
  script.onload = () => resolve(window.Matter);
  script.onerror = reject;
  document.head.append(script);
}));

export function init(root, { reduced, small }) {
  if (reduced) return () => {};

  const stage = root.querySelector('.stack__stage');
  const key = root.querySelector('.stack__key');
  const flatten = sheet(root);
  let world = null;
  let alive = true;
  let visible = false;
  let resizing = 0;
  let size = '';

  root.classList.add('is-live');
  key.hidden = false;

  const start = (Matter) => {
    if (!alive || world) return;
    size = `${stage.clientWidth}x${stage.clientHeight}`;
    world = build(Matter, stage, root, small);
    if (visible) world.wake();
  };
  const giveUp = () => { // no physics: go back to the plain list
    root.classList.remove('is-live');
    key.hidden = true;
  };
  const stopLoading = onScreen(root, (near) => near && loadMatter().then(start, giveUp), { rootMargin: '100% 0px' });
  const stopWatching = onScreen(stage, (on) => {
    visible = on;
    if (on) world?.wake();
    else world?.stop();
  });
  const onResize = () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (!world || size === `${stage.clientWidth}x${stage.clientHeight}`) return;
      world.destroy();
      world = null;
      start(window.Matter);
    }, 200);
  };
  addEventListener('resize', onResize);

  return () => {
    alive = false;
    clearTimeout(resizing);
    removeEventListener('resize', onResize);
    stopLoading();
    stopWatching();
    flatten();
    world?.destroy();
    root.classList.remove('is-live');
    key.hidden = true;
  };
}

function build(Matter, stage, root, small) {
  const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = Matter;
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const off = new AbortController();
  const { signal } = off;
  const engine = Engine.create({ enableSleeping: true });
  engine.gravity.y = 1.1;

  /* ---------- Discs ---------- */
  const groups = [...root.querySelectorAll('.skills__group')];
  const share = small ? [6, 5, 5] : [99, 99, 99];
  const names = groups.flatMap((group, g) => [...group.querySelectorAll('li')].slice(0, share[g])
    .map((li, i) => ({ name: li.textContent, kind: group.dataset.kind, order: i + g / 3 })))
    .sort((a, b) => a.order - b.order);
  const [min, max, font] = small ? [26, 40, 11] : [37, 52, 14.5];
  const pen = document.createElement('canvas').getContext('2d');
  pen.font = `500 ${font}px "Hanken Grotesk", sans-serif`;
  const discs = names.map(({ name, kind }, i) => {
    // Two short words stack, so only the longest one has to fit across.
    const widest = Math.max(...name.split(' ').map((word) => pen.measureText(word).width));
    let r = widest / 2 + (name.includes(' ') ? 12 : 11);
    const type = r > max ? font * ((max - 6) / (widest / 2)) : font;
    r = clamp(r, min, max);
    const el = document.createElement('div');
    el.className = 'disc';
    el.dataset.kind = kind;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = name.split(' ').map((word) => `<span>${word}</span>`).join('');
    Object.assign(el.style, { width: `${r * 2}px`, height: `${r * 2}px`, fontSize: `${type}px`, alignContent: 'center' });
    stage.append(el);
    const lane = max * 1.2 + ((i * 0.618) % 1) * (W - max * 2.4);
    const body = Bodies.circle(lane, -max - i * (H * 0.09), r, { restitution: 0.35, friction: 0.25, frictionAir: 0.008, density: 0.001 });
    Body.setAngle(body, (((i * 7) % 11) - 5) * 0.06);
    return { el, body, r };
  });
  const T = 400;
  const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true, restitution: 0.2, friction: 0.4 });
  const tallest = H * 6;
  Composite.add(engine.world, [
    wall(W / 2, H + T / 2, W + T * 2, T),
    wall(-T / 2, H - tallest / 2, T, tallest),
    wall(W + T / 2, H - tallest / 2, T, tallest),
    ...discs.map((disc) => disc.body),
  ]);
  let lid = false; // closed once every disc is in, so none can be thrown out of the top

  /* ---------- Loop ---------- */
  let frame = 0;
  let last = 0;
  let owed = 0;
  const draw = () => discs.forEach(({ el, body, r }) => {
    el.style.transform = `translate(${body.position.x - r}px, ${body.position.y - r}px) rotate(${body.angle}rad)`;
  });
  const step = () => {
    Engine.update(engine, STEP);
    if (!lid && discs.every(({ body, r }) => body.position.y > r + 2)) {
      lid = true;
      Composite.add(engine.world, wall(W / 2, -T / 2, W + T * 2, T));
    }
    // A last resort: a hard throw can still tunnel through a wall.
    discs.forEach(({ body, r }) => {
      const x = clamp(body.position.x, r, W - r);
      const y = clamp(body.position.y, lid ? r : -Infinity, H - r);
      if (Math.abs(x - body.position.x) > 2 || Math.abs(y - body.position.y) > 2) {
        Body.setPosition(body, { x, y });
        Body.setVelocity(body, { x: body.velocity.x * -0.3, y: body.velocity.y * -0.3 });
      }
    });
  };
  const loop = (now) => {
    owed = Math.min(owed + now - last, STEP * 3);
    last = now;
    while (owed >= STEP) { step(); owed -= STEP; }
    draw();
    frame = !held && discs.every(({ body }) => body.isSleeping) ? 0 : requestAnimationFrame(loop);
    stage.dataset.physics = frame ? 'running' : 'asleep';
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    stage.dataset.physics = 'stopped';
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };

  /* ---------- Pointer ---------- */
  let held = null;
  let hold = 0;
  let pointer = null;
  const local = (e) => {
    const box = stage.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const nudge = (body) => { Sleeping.set(body, false); };
  const grab = (disc, at) => {
    nudge(disc.body);
    const link = Constraint.create({ pointA: at, bodyB: disc.body, pointB: { x: 0, y: 0 }, length: 0, stiffness: 0.16, damping: 0.12 });
    Composite.add(engine.world, link);
    held = { disc, link };
    disc.el.classList.add('is-held');
    wake();
  };
  const release = () => {
    clearTimeout(hold);
    if (!held) return;
    const { disc, link } = held;
    held = null;
    Composite.remove(engine.world, link);
    disc.el.classList.remove('is-held');
    const { x, y } = disc.body.velocity;
    const speed = Math.hypot(x, y);
    if (speed > MAX_THROW) Body.setVelocity(disc.body, { x: (x / speed) * MAX_THROW, y: (y / speed) * MAX_THROW });
    wake();
  };
  stage.addEventListener('pointerdown', (e) => {
    const disc = discs.find(({ el }) => el.contains(e.target));
    if (!disc || e.button) return;
    const at = local(e);
    if (e.pointerType !== 'touch') {
      e.preventDefault();
      grab(disc, at);
      return;
    }
    // On touch a swipe is a scroll. Only a finger that rests on a disc picks it up.
    pointer = { ...at, start: at, t: performance.now() };
    clearTimeout(hold);
    hold = setTimeout(() => grab(disc, { x: pointer.x, y: pointer.y }), 150);
  }, { signal });
  addEventListener('pointermove', (e) => {
    const at = local(e);
    if (held) {
      const { r } = held.disc;
      held.link.pointA = { x: clamp(at.x, r, W - r), y: clamp(at.y, r, H - r) };
      nudge(held.disc.body);
    } else if (e.pointerType === 'touch') {
      if (pointer?.start && Math.hypot(at.x - pointer.start.x, at.y - pointer.start.y) > 8) clearTimeout(hold);
    } else if (pointer) {
      // A fast pointer shoves whatever it passes.
      const gap = Math.max(8, performance.now() - pointer.t);
      const v = { x: ((at.x - pointer.x) / gap) * STEP, y: ((at.y - pointer.y) / gap) * STEP };
      if (Math.hypot(v.x, v.y) > 6) {
        discs.forEach(({ body, r }) => {
          if (Math.hypot(body.position.x - at.x, body.position.y - at.y) > r + 18) return;
          nudge(body);
          Body.setVelocity(body, { x: clamp(body.velocity.x + v.x * 0.35, -22, 22), y: clamp(body.velocity.y + v.y * 0.35, -22, 22) });
          wake();
        });
      }
    }
    pointer = { ...at, start: pointer?.start, t: performance.now() };
  }, { signal });
  addEventListener('pointerup', release, { signal });
  addEventListener('pointercancel', release, { signal });
  // Once a disc is in hand, the finger moves the disc and not the page.
  stage.addEventListener('touchmove', (e) => { if (held) e.preventDefault(); }, { passive: false, signal });
  stage.addEventListener('contextmenu', (e) => { if (held) e.preventDefault(); }, { signal });

  draw();
  return {
    wake,
    stop,
    destroy: () => {
      stop();
      release();
      stop();
      off.abort();
      Engine.clear(engine);
      discs.forEach(({ el }) => el.remove());
      delete stage.dataset.physics;
    },
  };
}
