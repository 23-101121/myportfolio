import { useEffect, useRef } from 'react';
import { gsap } from '../../lib/gsap.js';

/* ==========================================================================
   Image trail (Gallery hero). Inspired by the React Bits "Image Trail".
   Moving the cursor drops your project images behind it: each one pops in,
   tilts, then falls and fades. When nobody is moving the mouse (and on
   phones) an invisible "ghost cursor" draws a slow loop, so the hero is
   never empty. Reduced motion: no trail.

   - GAP:  pixels the cursor travels before the next image drops
   - POOL: how many images can be on screen at once
   - IDLE: ms without mouse movement before the ghost cursor takes over
   `onShow(frame)` is called with each image that appears (for the caption).
   ========================================================================== */
const GAP = 85;
const POOL = 14;
const IDLE = 1800;

export default function ImageTrail({ frames, onShow }) {
  const root = useRef(null);
  const show = useRef(onShow);
  show.current = onShow;
  const pool = frames.slice(0, POOL);

  useEffect(() => {
    const el = root.current;
    if (!el || !pool.length) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const imgs = [...el.querySelectorAll('.gt__img')];
    const host = el.parentElement; /* the hero listens for the cursor */
    let next = 0;
    let z = 1;
    let last = null;
    let lastMove = -Infinity;
    let visible = true;
    let t = Math.random() * 10;

    function drop(x, y, dx, dy) {
      const i = next % imgs.length;
      const img = imgs[i];
      next += 1;
      const rot = gsap.utils.random(-14, 14);
      gsap.killTweensOf(img);
      gsap.set(img, { x, y, xPercent: -50, yPercent: -50, zIndex: (z += 1), autoAlpha: 0, scale: 0.35, rotation: rot * 0.3 });
      gsap.timeline()
        .to(img, { autoAlpha: 1, scale: 1, rotation: rot, x: x + dx * 0.5, y: y + dy * 0.5, duration: 0.5, ease: 'power3.out' })
        .to(img, { autoAlpha: 0, scale: 0.25, y: `+=${gsap.utils.random(50, 110)}`, rotation: rot * 2, duration: 0.95, ease: 'power3.in' }, 0.7);
      show.current?.(pool[i]);
    }

    function track(x, y) {
      if (!last) { last = { x, y }; return; }
      const dx = x - last.x;
      const dy = y - last.y;
      if (Math.hypot(dx, dy) < GAP) return;
      drop(x, y, dx, dy);
      last = { x, y };
    }

    function onMove(e) {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      lastMove = performance.now();
      track(e.clientX - r.left, e.clientY - r.top);
    }

    /* the ghost cursor: a slow figure-eight across the hero */
    function tick(_, dt) {
      if (!visible || performance.now() - lastMove < IDLE) return;
      t += dt / 1000;
      const w = el.clientWidth;
      const h = el.clientHeight;
      track(w / 2 + Math.sin(t * 0.7) * w * 0.36, h / 2 + Math.sin(t * 1.4) * h * 0.26);
    }

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    io.observe(el);
    host.addEventListener('pointermove', onMove);
    gsap.ticker.add(tick);
    return () => {
      io.disconnect();
      host.removeEventListener('pointermove', onMove);
      gsap.ticker.remove(tick);
      gsap.killTweensOf(imgs);
    };
  }, [pool.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="gt" ref={root} aria-hidden="true">
      {pool.map((f) => <img className="gt__img" key={f.id} src={f.src} alt="" draggable="false" decoding="async" />)}
    </div>
  );
}
