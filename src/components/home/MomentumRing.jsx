import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { leaveTo } from '../../lib/transition.js';
import { projectPath } from '../../lib/utils.js';
import { Media } from '../ui.jsx';

/* ==========================================================================
   Momentum ring (Home → Discover)
   Inspired by React Bits Pro "Momentum Ring" (written from scratch here).
   Project images sit around a 3D ring seen slightly from above. It steps to
   the next card every few seconds and clicks into place; drag/flick it and it
   coasts with momentum, then snaps to the nearest card. Cards blur while the
   ring moves fast and dim as they turn away. The front card's name shows
   underneath when the ring is still.

   VALUES YOU CAN TWEAK
   - INTERVAL:  seconds between automatic steps
   - FRICTION:  how quickly a flicked ring slows (0–1, higher = stops sooner)
   - BLUR:      motion-blur strength (0 = off)
   - DIM:       how dark the cards turning away get (0–1)
   - TILT:      camera angle from above, in degrees
   - MIN_CARDS: the ring repeats images until it has at least this many cards
   - card size / ring height: .mring in home.css
   ========================================================================== */
const INTERVAL = 3.5;
const FRICTION = 0.5;
const BLUR = 0.6;
const DIM = 0.45;
const TILT = 6;
const MIN_CARDS = 10;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const norm = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

export default function MomentumRing({ projects = [] }) {
  const navigate = useNavigate();
  const stageRef = useRef(null);
  const ringRef = useRef(null);
  const api = useRef({});
  const [front, setFront] = useState(0);
  const [moving, setMoving] = useState(false);

  /* Fill the ring: repeat the projects until there are enough cards. */
  const base = projects.length ? projects : [];
  const count = base.length ? Math.max(MIN_CARDS, base.length) : 0;
  const cards = Array.from({ length: count }, (_, i) => base[i % base.length]);
  const step = count ? 360 / count : 0;

  useEffect(() => {
    if (!count) return undefined;
    const stage = stageRef.current;
    const ring = ringRef.current;
    const els = [...ring.children];
    const s = {
      angle: 0, vel: 0, target: 0, mode: 'rest', /* rest | spring | coast | drag */
      dragging: false, lastX: 0, lastT: 0, moved: 0, hover: false, inView: true,
      radius: 400, lastStep: performance.now(), raf: 0, last: performance.now(), frontIdx: -1, movingFlag: false,
    };

    /* Radius so neighbouring cards just touch with a small gap. */
    const measure = () => {
      const w = els[0]?.offsetWidth || 300;
      s.radius = (w + 22) / (2 * Math.tan(Math.PI / count));
      ring.style.setProperty('--r', `${s.radius}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);

    const goTo = (idx) => {
      const current = Math.round(s.angle / step);
      const delta = norm((idx - (((current % count) + count) % count)) * step) / step;
      s.target = (current + Math.round(delta)) * step;
      s.mode = 'spring';
      s.lastStep = performance.now();
    };
    const next = (dir = 1) => {
      s.target = (Math.round(s.angle / step) + dir) * step;
      s.mode = 'spring';
      s.lastStep = performance.now();
    };
    api.current = { goTo, next, state: s };

    const render = () => {
      /* the tilt pushes the front card down by r·sin(tilt): lift it back to the centre */
      const lift = s.radius * Math.sin((TILT * Math.PI) / 180);
      ring.style.transform = `translateY(${-lift}px) translateZ(calc(var(--r) * -1)) rotateX(${-TILT}deg) rotateY(${-s.angle}deg)`;
      const speed = Math.abs(s.vel); /* deg / s */
      const blur = reduced() ? 0 : Math.min(8, (speed / 120) * BLUR * 6);
      els.forEach((el, i) => {
        const diff = Math.abs(norm(i * step - s.angle));
        const facing = diff < 100;
        el.style.visibility = facing ? 'visible' : 'hidden';
        const dim = 1 - DIM * Math.min(1, diff / 75);
        el.style.filter = `brightness(${dim.toFixed(3)})${blur > 0.2 ? ` blur(${blur.toFixed(2)}px)` : ''}`;
        el.style.zIndex = String(200 - Math.round(diff));
      });
      const idx = ((Math.round(s.angle / step) % count) + count) % count;
      if (idx !== s.frontIdx) { s.frontIdx = idx; setFront(idx); }
      const isMoving = speed > 15 || s.dragging;
      if (isMoving !== s.movingFlag) { s.movingFlag = isMoving; setMoving(isMoving); }
    };

    const frame = (now) => {
      const dt = Math.min((now - s.last) / 1000, 0.05);
      s.last = now;
      if (s.mode === 'coast') {
        s.angle += s.vel * dt;
        s.vel *= Math.pow(0.02 + (1 - FRICTION) * 0.3, dt * 2);
        if (Math.abs(s.vel) < 60) { s.target = Math.round(s.angle / step) * step; s.mode = 'spring'; }
      } else if (s.mode === 'spring') {
        const k = 90; const c = 18; /* stiffness / damping: a quick "click" into place */
        s.vel += ((s.target - s.angle) * k - s.vel * c) * dt;
        s.angle += s.vel * dt;
        if (Math.abs(s.target - s.angle) < 0.05 && Math.abs(s.vel) < 1) { s.angle = s.target; s.vel = 0; s.mode = 'rest'; }
      }
      /* autoplay: one card every INTERVAL seconds (not while hovered or dragged) */
      if (!reduced() && s.mode === 'rest' && !s.hover && !s.dragging && s.inView && now - s.lastStep > INTERVAL * 1000) next(1);
      render();
      s.raf = requestAnimationFrame(frame);
    };
    s.raf = requestAnimationFrame(frame);

    /* drag / flick */
    const onDown = (e) => {
      if (e.button !== 0) return;
      s.dragging = true; s.mode = 'drag'; s.moved = 0; s.vel = 0;
      s.lastX = e.clientX; s.lastT = performance.now();
    };
    const onMove = (e) => {
      if (!s.dragging) return;
      const dx = e.clientX - s.lastX;
      const now = performance.now();
      const degPerPx = step / ((els[0]?.offsetWidth || 300) + 22);
      s.angle -= dx * degPerPx;
      s.vel = (-dx * degPerPx) / Math.max((now - s.lastT) / 1000, 0.008);
      s.moved += Math.abs(dx);
      s.lastX = e.clientX; s.lastT = now;
    };
    const onUp = () => {
      if (!s.dragging) return;
      s.dragging = false;
      s.mode = 'coast';
      s.lastStep = performance.now();
    };
    const onEnter = (e) => { if (e.pointerType === 'mouse') s.hover = true; };
    const onLeave = () => { s.hover = false; s.lastStep = performance.now(); };
    stage.addEventListener('pointerdown', onDown);
    /* move/up on window: no pointer capture, so a simple click still reaches the card link */
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    stage.addEventListener('pointerenter', onEnter);
    stage.addEventListener('pointerleave', onLeave);
    const io = new IntersectionObserver(([en]) => { s.inView = en.isIntersecting; });
    io.observe(stage);

    return () => {
      cancelAnimationFrame(s.raf);
      ro.disconnect();
      io.disconnect();
      stage.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      stage.removeEventListener('pointerenter', onEnter);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, [count, step]);

  if (!count) return null;
  const fp = cards[front];

  const onCardClick = (e, i) => {
    e.preventDefault();
    const s = api.current.state;
    if (!s || s.moved > 6) return; /* it was a drag, not a click */
    if (i === front) leaveTo(navigate, projectPath(cards[i]));
    else api.current.goTo(i);
  };

  return (
    <div className="mring">
      <div
        className="mring__stage"
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Selected projects"
        tabIndex={0}
        data-own-transition
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); api.current.next?.(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); api.current.next?.(-1); }
          if (e.key === 'Enter' && fp) leaveTo(navigate, projectPath(fp));
        }}
      >
        <div className="mring__ring" ref={ringRef}>
          {cards.map((p, i) => (
            <a
              key={`${p.slug}-${i}`}
              className={`mring__card${i === front ? ' is-front' : ''}`}
              href={projectPath(p)}
              style={{ transform: `rotateY(${i * step}deg) translateZ(var(--r))` }}
              onClick={(e) => onCardClick(e, i)}
              tabIndex={-1}
              aria-hidden={i !== front || undefined}
              draggable="false"
            >
              <Media project={p} alt={i === front ? `${p.title} preview` : ''} />
            </a>
          ))}
        </div>
      </div>
      <div className={`mring__caption${moving ? ' is-moving' : ''}`} aria-live="polite">
        <span className="mring__title">{fp?.title}</span>
        <span className="mring__meta">{fp?.category || fp?.type}</span>
      </div>
    </div>
  );
}
