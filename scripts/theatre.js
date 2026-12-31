/* Scene 4. A row of screens on a glossy floor, moved sideways by the scroll. */

import { clamp, follow, onScreen, pageTop, scrub } from './util.js';
import { anchors, goTo } from './scroll.js';

export function init(root, { reduced, small, short }) {
  if (reduced) return () => {};

  const pinned = !small && !short;
  const track = root.querySelector('.work__track');
  const row = root.querySelector('.shows');
  const shows = [...root.querySelectorAll('.show')];
  const status = root.querySelector('.work__status');
  const count = root.querySelector('.work__count');
  const off = new AbortController();
  const { signal } = off;
  const last = shows.length - 1;
  const undo = [];
  root.classList.add(pinned ? 'is-live' : 'is-row');
  status.hidden = false;
  count.hidden = !pinned;

  /* ---------- Reflections, lights and videos ---------- */
  const add = (parent, tag, className, before) => {
    const el = document.createElement(tag);
    el.className = className;
    el.setAttribute('aria-hidden', 'true');
    parent.insertBefore(el, before || null);
    undo.push(() => el.remove());
    return el;
  };
  const parts = shows.map((show) => {
    const screen = show.querySelector('.show__screen');
    const poster = screen.querySelector('img');
    const mirror = add(screen, 'img', 'show__mirror');
    Object.assign(mirror, { alt: '', loading: 'lazy', src: poster.src });
    const light = add(show, 'i', 'show__light', screen);
    light.style.setProperty('--tint', show.dataset.tint);
    let video;
    if (screen.dataset.loop) {
      video = add(screen, 'video', '');
      Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'none', tabIndex: -1 });
      ['webm', 'mp4'].forEach((type) => {
        const source = video.appendChild(document.createElement('source'));
        Object.assign(source, { src: `assets/loops/${screen.dataset.loop}.${type}`, type: `video/${type}` });
      });
      video.addEventListener('playing', () => video.classList.add('is-playing'), { signal });
    }
    return { show, screen, light, video, dim: add(screen, 'i', 'show__dim') };
  });

  /* ---------- What is on show ---------- */
  let current = -1;
  let visible = false;
  let paused = false;
  let settled = !pinned; // a loop waits until the row has come to rest, which keeps the movement smooth
  const playVideos = () => parts.forEach(({ video }, i) => {
    if (!video) return;
    if (visible && Math.abs(i - current) === 1) video.preload = 'auto';
    if (visible && settled && !paused && i === current) video.play().catch(() => {});
    else video.pause();
  });
  const setCurrent = (i) => {
    if (i === current) return;
    current = i;
    shows.forEach((show, k) => show.classList.toggle('is-current', k === i));
    count.textContent = `0${i + 1} / 0${shows.length}`;
    status.classList.toggle('is-idle', !parts[i].video); // nothing is running on a still picture
    playVideos();
  };
  undo.push(onScreen(track, (on) => { visible = on; playVideos(); }));
  status.addEventListener('click', () => {
    paused = !paused;
    status.classList.toggle('is-paused', paused);
    status.lastElementChild.textContent = paused ? 'paused' : 'now running';
    status.setAttribute('aria-label', paused ? 'Paused. Play the product videos' : 'Now running. Pause the product videos');
    playVideos();
  }, { signal });

  if (pinned) {
    let rise = 0;
    let at = 0;
    let resting = 0;
    // Measured on refresh only: reading it while drawing forces a layout every frame.
    let w = 0;
    const measure = () => { w = parts[0].screen.offsetWidth; };
    measure();
    const draw = () => {
      parts.forEach(({ screen, light, dim }, i) => {
        const d = i - at;
        const near = clamp(Math.abs(d));
        const lift = i === 0 ? rise * innerHeight * 0.55 : 0;
        screen.style.visibility = Math.abs(d) < 1.7 ? '' : 'hidden';
        screen.style.transform = `translate(${d * w * 0.92}px, ${lift}px) perspective(1400px) rotateY(${clamp(-d, -1, 1) * 32}deg) scale(${1 - near * 0.14})`;
        screen.style.zIndex = near < 0.5 ? 1 : 0;
        dim.style.opacity = near * 0.5;
        light.style.opacity = (1 - near) * 0.42 * (1 - rise);
      });
    };
    const row3d = scrub(track, (p) => {
      at = p * last;
      setCurrent(Math.round(at));
      draw();
      if (settled && Math.abs(at - current) > 0.02) {
        settled = false;
        playVideos();
      }
      clearTimeout(resting);
      if (!settled) {
        resting = setTimeout(() => {
          settled = Math.abs(at - current) <= 0.02;
          playVideos();
        }, 180);
      }
    }, { snap: { snapTo: 1 / last, directional: false, duration: 0.35, delay: 0.08, ease: 'power2.inOut' } });
    // The first screen comes up out of the floor as the scene arrives.
    const arrive = follow(root, (p) => { rise = (1 - p) ** 2; draw(); });
    window.ScrollTrigger.addEventListener('refreshInit', measure);
    undo.push(() => clearTimeout(resting), row3d.kill, () => arrive.kill(), () => window.ScrollTrigger.removeEventListener('refreshInit', measure));

    const spot = (i) => pageTop(track) + (i / last) * (track.offsetHeight - innerHeight);
    shows.forEach((show, i) => anchors.set(show.id, () => spot(i)));
    undo.push(() => shows.forEach((show) => anchors.delete(show.id)));

    // Tabbing to a project's link brings that project to the front.
    row.addEventListener('focusin', (e) => {
      const i = shows.indexOf(e.target.closest('.show'));
      if (i >= 0 && i !== current) goTo(spot(i));
    }, { signal });
  } else {
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) setCurrent(shows.indexOf(e.target));
    }), { root: row, threshold: 0.6 });
    shows.forEach((show) => seen.observe(show));
    undo.push(() => seen.disconnect());
  }

  return () => {
    off.abort();
    undo.forEach((fn) => fn());
    root.classList.remove('is-live', 'is-row');
    shows.forEach((show) => show.classList.remove('is-current'));
    parts.forEach(({ screen }) => screen.removeAttribute('style'));
    status.hidden = true;
    status.classList.remove('is-paused', 'is-idle');
    status.lastElementChild.textContent = 'now running';
    count.hidden = true;
  };
}
