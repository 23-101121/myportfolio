import { useEffect, useMemo, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../lib/gsap.js';

/* ==========================================================================
   Dome gallery. Inspired by the React Bits "Dome Gallery".
   Your images sit on the inside of a giant sphere and you look into it like
   a bowl. Drag sideways to spin it (it keeps spinning with inertia), the
   mouse height tilts it a little, scrolling past gives it a push, and it
   turns slowly by itself. Clicking a frame opens it in the lightbox.

   - ROWS:  latitude (degrees) of each ring of frames
   - PER:   frames per ring
   - AUTO:  idle spin speed (degrees per frame)
   The same images are listed below the dome as a grid, which is the
   keyboard / screen-reader version, so the tiles here are decorative.
   ========================================================================== */
const ROWS = [-44, -22, 0, 22, 44];
const PER = 14;
const AUTO = 0.05;
const DRAG = 0.14;
const rad = (d) => (d * Math.PI) / 180;

export default function DomeGallery({ frames, onOpen }) {
  const stage = useRef(null);
  const sphere = useRef(null);
  const caption = useRef(null);
  const [R, setR] = useState(520);

  /* Frames are spread so neighbours (left/right and above/below) differ. */
  const tiles = useMemo(() => {
    if (!frames.length) return [];
    const out = [];
    ROWS.forEach((lat, r) => {
      for (let i = 0; i < PER; i += 1) {
        const lon = (i + (r % 2) * 0.5) * (360 / PER);
        const n = (i + r * 5) % frames.length;
        out.push({ key: `${r}-${i}`, lat, lon, n, frame: frames[n] });
      }
    });
    return out;
  }, [frames]);

  /* radius follows the stage width */
  useEffect(() => {
    const el = stage.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setR(Math.round(gsap.utils.clamp(300, 820, e.contentRect.width * 0.5))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = stage.current;
    const ball = sphere.current;
    if (!el || !ball || !tiles.length) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ry = 0;
    let rx = 0;
    let tiltTo = 0;
    let vx = 0;
    let boost = 0;
    let drag = null;
    let visible = false;

    const tick = (_, dt) => {
      if (!visible) return;
      const f = Math.min(dt / 16.67, 3);
      if (!drag) {
        ry += (vx + boost + (reduce ? 0 : -AUTO)) * f;
        vx *= 0.95 ** f;
        boost *= 0.9 ** f;
      }
      rx += (tiltTo - rx) * 0.06 * f;
      ball.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    };

    function down(e) {
      if (e.button !== undefined && e.button !== 0) return;
      drag = { x: e.clientX, start: e.clientX, startY: e.clientY, tile: e.target.closest('.dm__tile') };
      vx = 0;
      el.setPointerCapture?.(e.pointerId);
      el.classList.add('is-dragging');
    }
    function move(e) {
      if (e.pointerType === 'mouse') {
        const r = el.getBoundingClientRect();
        tiltTo = ((e.clientY - r.top) / r.height - 0.5) * -14;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x;
      drag.x = e.clientX;
      ry -= dx * DRAG;
      vx = -dx * DRAG;
    }
    function up(e) {
      if (!drag) return;
      const moved = Math.hypot(e.clientX - drag.start, e.clientY - drag.startY);
      if (moved < 6 && drag.tile) onOpen(Number(drag.tile.dataset.n));
      drag = null;
      el.classList.remove('is-dragging');
    }
    function cancel() {
      drag = null;
      el.classList.remove('is-dragging');
    }
    function over(e) {
      const t = e.target.closest('.dm__tile');
      if (!t || drag || !caption.current) return;
      const f = frames[Number(t.dataset.n)];
      caption.current.textContent = f ? `${f.title}  ·  ${f.category || 'Project'}` : '';
      caption.current.classList.add('is-on');
    }
    function leave() {
      tiltTo = 0;
      caption.current?.classList.remove('is-on');
    }
    function key(e) {
      if (e.key === 'ArrowLeft') { vx += 2.5; e.preventDefault(); }
      if (e.key === 'ArrowRight') { vx -= 2.5; e.preventDefault(); }
    }

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { rootMargin: '100px' });
    io.observe(el);
    /* scrolling past the dome gives it a push */
    const st = reduce ? null : ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => { boost = gsap.utils.clamp(-5, 5, self.getVelocity() * -0.0012); },
    });

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('pointerover', over);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('keydown', key);
    gsap.ticker.add(tick);
    return () => {
      io.disconnect();
      st?.kill();
      gsap.ticker.remove(tick);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
      el.removeEventListener('pointerover', over);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('keydown', key);
    };
  }, [tiles, frames, onOpen]);

  const tw = 2 * R * Math.sin(Math.PI / PER) * 0.88;
  const th = 2 * R * Math.sin(rad(11)) * 0.9;

  return (
    <div
      className="dm"
      ref={stage}
      tabIndex={0}
      role="region"
      aria-label="3D gallery. Drag or use the left and right arrow keys to spin it. Every image is also listed in the grid below."
      style={{ '--R': `${R}px`, '--tw': `${tw}px`, '--th': `${th}px` }}
    >
      <div className="dm__sphere" ref={sphere}>
        {tiles.map((t) => (
          <div
            key={t.key}
            className="dm__tile"
            data-n={t.n}
            aria-hidden="true"
            style={{
              width: `${tw * Math.cos(rad(t.lat)) + tw * 0.12}px`,
              transform: `rotateY(${t.lon}deg) rotateX(${t.lat}deg) translateZ(${-R}px)`,
            }}
          >
            <img src={t.frame.src} alt="" draggable="false" loading="lazy" decoding="async" />
          </div>
        ))}
      </div>
      <p className="dm__caption" ref={caption} aria-hidden="true" />
    </div>
  );
}
