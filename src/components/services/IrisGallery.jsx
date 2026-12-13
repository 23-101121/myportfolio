import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from '../../lib/gsap.js';
import { projectPath } from '../../lib/utils.js';
import { Media } from '../ui.jsx';

/* ==========================================================================
   Iris gallery — half circle (Services hero)
   Inspired by React Bits Pro "Iris Gallery" (written from scratch here).
   A ring of upright project cards travels slowly around a circle whose
   centre sits on the edge of the hero, so you see half of it. Every few
   seconds the ring closes into an "iris": each card turns into a shaded,
   angled blade around a pupil, then it opens back into the gallery.
   The change runs as a wave from the top down both sides.

   VALUES YOU CAN TWEAK
   - COUNT:          cards around the full circle (half are visible)
   - SPEED:          degrees per second the ring travels (negative = reverse)
   - INTERVAL/HOLD:  seconds as gallery / seconds as iris
   - MORPH/STAGGER:  length of the wave / how spread out it is (0 = all at once)
   - FIN:            blade angle in the iris (higher = thinner, deeper blades)
   - PUPIL:          size of the pupil (fraction of the ring)
   - CARD_ASPECT:    card width / height
   - GAP:            space between cards in the gallery
   - SHADE:          how dark blades get as they turn away from the light
   - Where the centre sits: --iris-cx / --iris-cy in services.css
   ========================================================================== */
const COUNT = 24;
const SPEED = 6;
const INTERVAL = 6;
const HOLD = 4;
const MORPH = 1.8;
const STAGGER = 0.7;
const FIN = 60;
const PUPIL = 0.52;
const CARD_ASPECT = 0.78;
const GAP = 0.1;
const SHADE = 0.6;
const LIGHT = -135; /* where the light comes from (degrees, 0 = right, -90 = top) */

const REDUCED = '(prefers-reduced-motion: reduce)';
const rad = (d) => (d * Math.PI) / 180;
const norm = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

/* `items` (optional): [{ key, title, src, to, pos }] — any image + link.
   Without it, the ring shows `projects`. */
export default function IrisGallery({ projects = [], items: given, count = COUNT }) {
  const wrapRef = useRef(null);
  const cardsRef = useRef([]);
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED).matches);

  useEffect(() => {
    const mq = window.matchMedia(REDUCED);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const n = count;
  const list = given?.length
    ? given
    : projects.map((p) => ({ key: p.slug, title: p.title, project: p, to: projectPath(p) }));
  const items = Array.from({ length: n }, (_, i) => (list.length ? list[i % list.length] : null));

  useEffect(() => {
    const wrap = wrapRef.current;
    const cards = cardsRef.current.slice(0, n);
    const morph = cards.map(() => ({ m: 0 })); /* 0 = gallery, 1 = iris, per card */
    let geo = { cx: 0, cy: 0, R: 300, w: 60, h: 77 };
    let rotation = 0;
    let velocity = SPEED;
    let paused = false;
    let dragging = false;
    let running = false;
    let raf = 0;
    let last = performance.now();
    let timer = 0;

    /* Size: centre from CSS (--iris-cx / --iris-cy), radius fits the box. */
    const measure = () => {
      const r = wrap.getBoundingClientRect();
      const cs = getComputedStyle(wrap);
      const cx = (parseFloat(cs.getPropertyValue('--iris-cx')) / 100) * r.width;
      const cy = (parseFloat(cs.getPropertyValue('--iris-cy')) / 100) * r.height;
      const scale = parseFloat(cs.getPropertyValue('--iris-size')) || 0.46;
      const R = Math.min(r.height, r.width * 1.6) * scale;
      const arc = (2 * Math.PI * R) / n;
      const w = arc * (1 - GAP);
      const h = w / CARD_ASPECT;
      geo = { cx, cy, R, w, h };
      cards.forEach((c) => { c.style.width = `${w}px`; c.style.height = `${h}px`; });
    };

    const render = () => {
      const { cx, cy, R, w, h } = geo;
      const Rp = R * PUPIL;
      const bladeLen = (R - Rp) * 1.25;
      cards.forEach((el, i) => {
        const m = morph[i].m;
        const theta = rotation + (i * 360) / n; /* world angle of this card */
        const r = R + ((Rp + R) / 2 - R) * m;
        const phi = norm(theta - 90) * m;               /* upright (m=0) → pointing out from the centre (m=1) */
        const fin = FIN * m;                            /* blade twist */
        const sy = 1 + (bladeLen / h - 1) * m;          /* longer blades */
        const sx = 1 + (0.55 - 1) * m;                  /* narrower blades */
        const x = cx + Math.cos(rad(theta)) * r - w / 2;
        const y = cy + Math.sin(rad(theta)) * r - h / 2;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${phi}deg) perspective(600px) rotateY(${fin}deg) scale(${sx}, ${sy})`;
        const lit = 0.5 + 0.5 * Math.cos(rad(theta - LIGHT));
        el.style.setProperty('--shade', (1 - SHADE * m * (1 - lit)).toFixed(3));
        el.style.zIndex = m > 0.5 ? String(Math.round(lit * 100)) : '';
      });
    };

    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!dragging) {
        const target = paused ? 0 : SPEED;
        velocity += (target - velocity) * Math.min(1, dt * (paused ? 8 : 2));
        rotation += velocity * dt;
      }
      render();
      raf = requestAnimationFrame(frame);
    };

    /* The wave: cards nearest the top change first, then down both sides. */
    const setState = (to) => {
      cards.forEach((_, i) => {
        const theta = rotation + (i * 360) / n;
        const fromTop = Math.abs(norm(theta + 90)) / 180; /* 0 at top, 1 at bottom */
        gsap.to(morph[i], {
          m: to,
          duration: MORPH * (1 - STAGGER * 0.5),
          delay: fromTop * MORPH * STAGGER,
          ease: 'power3.inOut',
          overwrite: true,
        });
      });
    };
    const cycle = (state) => {
      setState(state === 'iris' ? 1 : 0);
      timer = setTimeout(() => cycle(state === 'iris' ? 'gallery' : 'iris'), ((state === 'iris' ? HOLD : INTERVAL) + MORPH) * 1000);
    };

    measure();
    render();
    const ro = new ResizeObserver(() => { measure(); render(); });
    ro.observe(wrap);

    if (reduced) {
      /* Still gallery, no travel and no iris. */
      return () => ro.disconnect();
    }

    /* Hover a card: the ring stops so it can be clicked. */
    const onOver = (e) => { if (e.pointerType === 'mouse' && e.target.closest('.iris__card')) paused = true; };
    const onOut = (e) => { if (e.pointerType === 'mouse' && !e.relatedTarget?.closest?.('.iris__card')) paused = false; };

    /* Drag around the ring with inertia. */
    let startAngle = 0;
    let startRot = 0;
    let lastAngle = 0;
    let lastT = 0;
    let moved = false;
    const angleAt = (e) => {
      const r = wrap.getBoundingClientRect();
      return (Math.atan2(e.clientY - r.top - geo.cy, e.clientX - r.left - geo.cx) * 180) / Math.PI;
    };
    const onDown = (e) => {
      if (e.button !== 0) return;
      dragging = true;
      moved = false;
      startAngle = lastAngle = angleAt(e);
      startRot = rotation;
      lastT = performance.now();
    };
    const onMove = (e) => {
      if (!dragging) return;
      const a = angleAt(e);
      const d = norm(a - startAngle);
      if (Math.abs(d) > 2) moved = true;
      rotation = startRot + d;
      const t = performance.now();
      velocity = (norm(a - lastAngle) / Math.max(t - lastT, 1)) * 1000;
      lastAngle = a;
      lastT = t;
    };
    const onUp = () => { dragging = false; };
    /* A drag shouldn't also open a project. */
    const onClick = (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };

    wrap.addEventListener('pointerover', onOver);
    wrap.addEventListener('pointerout', onOut);
    wrap.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    wrap.addEventListener('click', onClick, true);

    /* Only run while on screen. */
    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
      timer = setTimeout(() => cycle('iris'), INTERVAL * 1000);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
    io.observe(wrap);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      gsap.killTweensOf(morph);
      wrap.removeEventListener('pointerover', onOver);
      wrap.removeEventListener('pointerout', onOut);
      wrap.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      wrap.removeEventListener('click', onClick, true);
    };
  }, [n, reduced, list.length]);

  return (
    <div className="iris" ref={wrapRef} role="region" aria-label="Selected projects">
      {items.map((p, i) => {
        const copy = !p || i >= list.length; /* repeats are hidden from keyboard / screen readers */
        const inner = (
          <span className="iris__inner">
            {p?.src
              ? <img src={p.src} alt="" draggable="false" style={p.pos ? { objectPosition: `center ${p.pos}` } : undefined} />
              : <Media project={p?.project || { slug: `iris-${i}` }} alt="" />}
            {p && <span className="iris__name">{p.title}</span>}
          </span>
        );
        return p ? (
          <Link
            key={i}
            ref={(el) => { cardsRef.current[i] = el; }}
            className="iris__card"
            to={p.to}
            draggable="false"
            tabIndex={copy ? -1 : undefined}
            aria-hidden={copy || undefined}
            aria-label={copy ? undefined : `Open ${p.title}`}
          >
            {inner}
          </Link>
        ) : (
          <span key={i} ref={(el) => { cardsRef.current[i] = el; }} className="iris__card" aria-hidden="true">{inner}</span>
        );
      })}
    </div>
  );
}
