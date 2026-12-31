/* Scene 5. Four projects, three steps each. Every window is drawn from one
   number, t: 0 to 1 is the problem, 1 to 2 what I built, 2 to 3 the proof. */

import { anchors, goTo } from './scroll.js';
import { clamp, easeInOut, easeOut, mix, onScreen, pageTop, scrub, seg } from './util.js';

const typed = (el, full, t) => {
  const text = full.slice(0, Math.round(full.length * t));
  if (el.textContent !== text) el.textContent = text;
};
const wave = (bars, t, level) => bars.forEach((bar, i) => {
  bar.style.transform = `scaleY(${0.15 + level * (0.35 + 0.5 * Math.abs(Math.sin(t * 22 + i * 0.9)))})`;
});

/* Each returns draw(t). */
const windows = {
  dhristi(el) {
    const texts = [...el.querySelectorAll('.field q')];
    const full = texts.map((q) => q.textContent);
    const boxes = [...el.querySelectorAll('.box')];
    const bars = [...el.querySelectorAll('.bar')];
    const strip = el.querySelector('.strip-code');
    const stamp = el.querySelector('.stamp');
    return (t) => {
      texts.forEach((q, i) => typed(q, full[i], seg(t, 0.08 + i * 0.22, 0.28 + i * 0.22)));
      boxes.forEach((box, i) => {
        const p = easeOut(seg(t, 1 + i * 0.1, 1.16 + i * 0.1));
        box.style.opacity = p;
        box.style.transform = `scale(${mix(1.35, 1, p)})`;
      });
      bars.forEach((bar, i) => { bar.style.transform = `scaleX(${easeInOut(seg(t, 1.48 + i * 0.14, 1.68 + i * 0.14))})`; });
      strip.style.transform = `translateY(${(1 - easeOut(seg(t, 2, 2.22))) * 105}%)`;
      const hit = easeOut(seg(t, 2.42, 2.54));
      stamp.style.opacity = hit;
      stamp.style.transform = `rotate(-6deg) scale(${mix(1.7, 1, hit)})`;
    };
  },

  nyxa(el) {
    const bars = [...el.querySelectorAll('.wave rect')];
    const heard = el.querySelector('.heard q');
    const words = heard.textContent;
    const rungs = [...el.querySelectorAll('.ladder p')].reverse();
    const marker = el.querySelector('.ladder i');
    const ask = el.querySelector('.ask');
    const cancel = ask.querySelector('span');
    const cursor = el.querySelector('.cursor');
    const log = el.querySelector('.log');
    return (t) => {
      wave(bars, t, 1 - seg(t, 0.8, 1));
      typed(heard, words, seg(t, 0.25, 0.75));
      const climb = easeInOut(seg(t, 1.2, 1.42)) + easeInOut(seg(t, 1.5, 1.72));
      marker.style.transform = `translateY(${(2 - climb) * (rungs[0].offsetTop - rungs[1].offsetTop)}px)`;
      marker.style.opacity = seg(t, 0.95, 1.1);
      rungs.forEach((rung, i) => rung.classList.toggle('is-on', t > 1.05 && Math.round(climb) === i));
      const up = easeOut(seg(t, 2, 2.14)) * (1 - seg(t, 2.68, 2.76));
      ask.style.opacity = up;
      ask.style.transform = `translateY(${(1 - up) * 16}px)`;
      const move = 1 - easeInOut(seg(t, 2.16, 2.46));
      cursor.style.opacity = seg(t, 2.1, 2.18) * (1 - seg(t, 2.8, 2.88));
      cursor.style.transform = `translate(${move * 180}%, ${move * 260}%)`;
      cancel.classList.toggle('is-down', t > 2.52);
      log.style.opacity = seg(t, 2.74, 2.82);
    };
  },

  skryver(el) {
    const key = el.querySelector('kbd');
    const bars = [...el.querySelectorAll('.wave rect')];
    const raw = el.querySelector('.note__raw');
    const aside = raw.querySelector('s');
    const clean = el.querySelector('.note__clean');
    const parts = [...raw.childNodes].map((node) => [node, node.textContent]);
    const length = parts.reduce((n, [, text]) => n + text.length, 0);
    return (t) => {
      const down = t > 0.12 && t < 0.98;
      key.classList.toggle('is-down', down);
      key.style.transform = down ? 'translateY(.7cqw)' : '';
      wave(bars, t, seg(t, 0.12, 0.2) * (1 - seg(t, 0.9, 1)));
      let shown = Math.round(length * seg(t, 1.1, 1.6));
      parts.forEach(([node, text]) => {
        const next = text.slice(0, Math.max(0, shown));
        if (node.textContent !== next) node.textContent = next;
        shown -= text.length;
      });
      aside.style.textDecoration = t > 2.12 ? 'line-through' : '';
      aside.style.opacity = 1 - seg(t, 2.2, 2.4);
      // The leftover text fades as the clean line takes its place.
      const swap = seg(t, 2.4, 2.52);
      raw.style.opacity = 1 - swap;
      clean.style.opacity = swap;
    };
  },

  'counter-voice'(el) {
    const bars = [...el.querySelectorAll('.wave rect')];
    const heard = el.querySelector('.heard q');
    const words = heard.textContent;
    const facts = [...el.querySelectorAll('.offer p')];
    const lock = el.querySelector('.offer em');
    const post = el.querySelector('.post q');
    const copy = post.textContent;
    const price = el.querySelector('.post s');
    const stamp = el.querySelector('.post strong');
    const audit = el.querySelector('.audit');
    const pips = [...audit.querySelectorAll('i')];
    const score = audit.lastElementChild;
    return (t) => {
      wave(bars, t, 1 - seg(t, 0.45, 0.6));
      typed(heard, words, seg(t, 0.08, 0.45));
      typed(post, copy, seg(t, 0.5, 0.86));
      price.style.opacity = seg(t, 0.86, 0.9);
      facts.forEach((row, i) => {
        const p = easeOut(seg(t, 1.05 + i * 0.13, 1.2 + i * 0.13));
        row.style.opacity = p;
        row.style.transform = `translateX(${(1 - p) * -8}%)`;
      });
      const shut = easeOut(seg(t, 1.66, 1.78));
      lock.style.opacity = shut;
      lock.style.transform = `scale(${mix(1.5, 1, shut)})`;
      facts[0].classList.toggle('is-hit', t > 2.08);
      price.classList.toggle('is-hit', t > 2.08);
      const hit = easeOut(seg(t, 2.2, 2.32));
      stamp.style.opacity = hit;
      stamp.style.transform = `rotate(-5deg) scale(${mix(1.6, 1, hit)})`;
      audit.style.opacity = seg(t, 2.4, 2.46);
      pips.forEach((pip, i) => { pip.style.transform = `scale(${easeOut(seg(t, 2.46 + i * 0.03, 2.54 + i * 0.03))})`; });
      score.style.opacity = seg(t, 2.8, 2.86);
    };
  },
};

export function init(root, { reduced, small, short }) {
  if (reduced) return () => {};

  const { gsap } = window;
  const cores = [...root.querySelectorAll('.core')];
  const wins = cores.map((core) => core.querySelector('.window'));
  const original = wins.map((win) => win.innerHTML);
  const draws = cores.map((core, i) => windows[core.id](wins[i]));
  const off = new AbortController();
  const { signal } = off;
  const undo = [];
  const button = (label, className) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className || '';
    if (label) el.setAttribute('aria-label', label);
    undo.push(() => el.remove());
    return el;
  };

  if (small || short) {
    /* ---------- Phones: each window plays on a timer while it is in view ---------- */
    cores.forEach((core, i) => {
      const state = { t: 0 };
      const toggle = button('', 'window__play mono');
      wins[i].after(toggle);
      const label = () => {
        toggle.textContent = tween.progress() === 1 ? 'Replay' : tween.paused() ? 'Play' : 'Pause';
        toggle.setAttribute('aria-label', `${toggle.textContent} the ${core.querySelector('h3').textContent} demo`);
      };
      const tween = gsap.to(state, { t: 3, duration: 11, ease: 'none', paused: true, onUpdate: () => draws[i](state.t), onComplete: () => label() });
      let held = false; // paused by hand
      draws[i](0);
      label();
      toggle.addEventListener('click', () => {
        if (tween.progress() === 1) tween.restart();
        else tween.paused(!tween.paused());
        held = tween.paused();
        label();
      }, { signal });
      undo.push(onScreen(wins[i], (on) => {
        if (!held && tween.progress() < 1) tween.paused(!on);
        label();
      }, { threshold: 0.6 }), () => tween.kill());
    });
  } else {
    /* ---------- Desktop: one pinned stage ---------- */
    const names = root.querySelector('.projects__names');
    const tabs = [...names.children];
    const n = cores.length;
    const HOLD = 0.86; // the share of each project's scroll that plays its steps; the rest changes windows
    const travel = () => root.offsetHeight - innerHeight;
    const jump = (project, step = 0) => goTo(pageTop(root) + ((project + (HOLD * (step + 0.8)) / 3) / n) * travel());
    root.classList.add('is-live');
    names.hidden = false;
    undo.push(() => { names.hidden = true; root.classList.remove('is-live'); });

    const steps = cores.map((core) => [...core.querySelectorAll('.core__steps li')]);
    const fills = cores.map((core, i) => {
      const dashes = document.createElement('div');
      dashes.className = 'core__dashes';
      undo.push(() => dashes.remove());
      const made = steps[i].map((li, k) => {
        const el = button(`${core.querySelector('h3').textContent}: ${li.querySelector('h4').textContent}`);
        el.addEventListener('click', () => jump(i, k), { signal });
        dashes.append(el);
        return el.appendChild(document.createElement('i'));
      });
      core.querySelector('.core__steps').after(dashes);
      return made;
    });
    tabs.forEach((tab, i) => tab.addEventListener('click', () => jump(i), { signal }));

    let shown = -1;
    const render = (p) => {
      const at = p * n;
      const current = Math.min(n - 1, Math.floor(at + 0.07));
      if (current !== shown) {
        shown = current;
        cores.forEach((core, i) => core.classList.toggle('is-current', i === current));
        tabs.forEach((tab, i) => (i === current ? tab.setAttribute('aria-current', 'true') : tab.removeAttribute('aria-current')));
      }
      cores.forEach((core, i) => {
        const q = at - i;
        // The next window sets off just before the last one, so their edges overlap as they pass.
        const leave = i === n - 1 ? 0 : easeInOut(seg(q, HOLD + 0.01, 1.02));
        const enter = i === 0 ? 1 : easeInOut(seg(q, HOLD - 1.02, -0.01));
        const near = enter > 0 && leave < 1;
        wins[i].style.visibility = near ? '' : 'hidden';
        if (!near) return;
        wins[i].style.transform = `translateY(${(1 - enter) * 85 - leave * 85}svh) perspective(1400px) rotateY(-6deg) rotateX(2deg)`;
        const t = clamp(q / (i === n - 1 ? 0.82 : HOLD)) * 3;
        draws[i](t);
        const step = Math.min(2, Math.floor(t));
        steps[i].forEach((li, k) => li.classList.toggle('is-current', k === step));
        fills[i].forEach((fill, k) => { fill.style.transform = `scaleX(${clamp(t - k)})`; });
      });
    };
    undo.push(scrub(root, render).kill);

    // Tabbing into a project that is not on stage brings it on.
    root.addEventListener('focusin', (e) => {
      const i = cores.indexOf(e.target.closest('.core'));
      if (i >= 0 && i !== shown) jump(i);
    }, { signal });
    cores.forEach((core, i) => anchors.set(core.id, () => pageTop(root) + ((i + 0.04) / n) * travel()));
    undo.push(() => cores.forEach((core) => anchors.delete(core.id)));
  }

  return () => {
    off.abort();
    undo.forEach((fn) => fn());
    cores.forEach((core, i) => {
      core.classList.remove('is-current');
      core.querySelectorAll('.core__steps li').forEach((li) => li.classList.remove('is-current'));
      wins[i].removeAttribute('style');
      wins[i].innerHTML = original[i];
    });
  };
}
