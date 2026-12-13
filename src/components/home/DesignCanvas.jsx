import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { gsap, useGSAP } from '../../lib/gsap.js';
import { Draggable } from 'gsap/Draggable';
import { leaveTo } from '../../lib/transition.js';
import { projectPath } from '../../lib/utils.js';

gsap.registerPlugin(Draggable);

/* ==========================================================================
   Home hero — a live "design canvas" (like a Figma file).
   Three artboards draw themselves (wireframe → final design), a cursor named
   "Ganna" selects them one by one, a "Client" cursor leaves a comment, the
   artboards tilt toward the mouse and can be dragged. Clicking an artboard
   opens its project.

   REAL PROJECTS: each wireframe turns into a real project screenshot from
   Supabase. The canvas looks at every project image and gives each artboard
   the one whose shape fits it best (wide → website/dashboard, tall → phone),
   one project per artboard. The `slugs` below are only a preference.
   With no images yet, the wireframes fill in with colour instead.
   ========================================================================== */
const FRAMES = [
  { key: 'web', name: 'Desktop — Home', size: '1440 × 900', ratio: 16 / 10, slugs: ['eea-hub', 'wok-and-bowl-asian-food', 'il-milione'] },
  { key: 'dash', name: 'Dashboard', size: '1280 × 800', ratio: 16 / 10, slugs: ['eventry', 'skoda-car-dashboard', 'atyab-manager-dashboard'] },
  { key: 'phone', name: 'iPhone 15', size: '390 × 844', ratio: 9 / 19, slugs: ['sahra', 'adventure-isles', 'egyptgo-transportation'] },
];
const HOLD = 2600; /* ms each artboard stays selected */
const FINE = '(hover: hover) and (pointer: fine)';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- The three mock designs (plain blocks: they read as UI at any size) ---- */
function WebMock() {
  return (
    <div className="mk mk-web">
      <div className="mk-row mk-nav">
        <i className="ui ui-dot ui-accent" /><i className="ui ui-line w20" /><span className="mk-sp" />
        <i className="ui ui-line w10" /><i className="ui ui-line w10" /><i className="ui ui-line w10" /><i className="ui ui-pill ui-accent" />
      </div>
      <div className="mk-hero">
        <div className="mk-col">
          <i className="ui ui-title w90" /><i className="ui ui-title w70" />
          <i className="ui ui-line w80" /><i className="ui ui-line w60" />
          <i className="ui ui-btn ui-accent" />
        </div>
        <i className="ui ui-img ui-img--a" />
      </div>
      <div className="mk-cards">
        {[0, 1, 2].map((n) => (
          <div className="mk-card" key={n}><i className={`ui ui-img ui-img--${['b', 'c', 'a'][n]}`} /><i className="ui ui-line w80" /><i className="ui ui-line w50" /></div>
        ))}
      </div>
    </div>
  );
}

function DashMock() {
  return (
    <div className="mk mk-dash">
      <div className="mk-side">
        <i className="ui ui-dot ui-accent" />
        {[0, 1, 2, 3, 4].map((n) => <i className={`ui ui-line ${n === 1 ? 'ui-accent' : ''}`} key={n} />)}
      </div>
      <div className="mk-main">
        <div className="mk-kpis">
          {[0, 1, 2].map((n) => (
            <div className="mk-kpi ui" key={n}><i className="ui ui-num" /><i className="ui ui-line w60" /></div>
          ))}
        </div>
        <div className="mk-charts">
          <div className="mk-chart ui">
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
              <path className="mk-line" d="M0,32 L12,26 L24,29 L36,18 L48,22 L60,11 L72,15 L84,6 L100,9" />
            </svg>
          </div>
          <div className="mk-bars ui">
            {[45, 70, 38, 85, 60, 92, 55].map((h, n) => <i className="ui ui-bar" style={{ '--h': `${h}%` }} key={n} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

function PhoneMock() {
  return (
    <div className="mk mk-phone">
      <div className="mk-row mk-status"><i className="ui ui-line w20" /><span className="mk-sp" /><i className="ui ui-line w10" /></div>
      <i className="ui ui-title w60" />
      <i className="ui ui-img ui-img--c mk-phone__card" />
      {[0, 1, 2].map((n) => (
        <div className="mk-row mk-item" key={n}><i className="ui ui-dot" /><div className="mk-col"><i className="ui ui-line w70" /><i className="ui ui-line w40" /></div></div>
      ))}
      <div className="mk-row mk-tabs">{[0, 1, 2, 3].map((n) => <i className={`ui ui-dot ${n === 0 ? 'ui-accent' : ''}`} key={n} />)}</div>
    </div>
  );
}
const MOCKS = { web: WebMock, dash: DashMock, phone: PhoneMock };

/* Load every project image, then give each artboard the best-fitting one
   (closest shape, a bit of preference for its listed projects, small images
   lose points). Phone first: it's the hardest shape to fill. */
function loadSize(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ src, w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
async function pickShots(projects) {
  const items = [];
  projects.forEach((p) => {
    const srcs = [...new Set([p.cover, p.heroImage, ...(p.gallery || []).map((g) => g.src)].filter(Boolean))];
    srcs.slice(0, 4).forEach((src) => items.push({ p, src }));
  });
  const sized = (await Promise.all(items.slice(0, 48).map(async (it) => ({ ...it, size: await loadSize(it.src) })))).filter((it) => it.size?.w);
  const used = new Set();
  const shots = [null, null, null];
  [2, 0, 1].forEach((i) => {
    const f = FRAMES[i];
    let best = null;
    sized.forEach((it) => {
      if (used.has(it.p.slug)) return;
      const r = it.size.w / it.size.h;
      let score = Math.abs(Math.log(r / f.ratio));
      if (!f.slugs.includes(it.p.slug)) score += 0.2;
      if (it.size.w < 300) score += 0.25;
      if (!best || score < best.score) best = { ...it, score };
    });
    if (best && best.score < 1.2) {
      used.add(best.p.slug);
      shots[i] = { project: best.p, src: best.src, w: best.size.w, h: best.size.h };
    }
  });
  return shots;
}

export default function DesignCanvas({ projects = [] }) {
  const root = useRef(null);
  const navigate = useNavigate();
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState(null);
  const [comment, setComment] = useState(false);
  const leaveTimer = useRef(0); /* tilting can fire quick leave/enter pairs: wait a moment before un-hovering */
  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  /* Real screenshots for the artboards (null = keep the coloured wireframe) */
  const [shots, setShots] = useState([null, null, null]);
  const projectsKey = projects.map((p) => p.slug).join('|');
  useEffect(() => {
    let alive = true;
    if (projects.length) pickShots(projects).then((s) => alive && setShots(s));
    return () => { alive = false; };
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [projectsKey]);

  /* Which project each artboard opens: its screenshot's project, else the first listed slug that exists */
  const linked = FRAMES.map((f, i) => shots[i]?.project || f.slugs.map((s) => projects.find((p) => p.slug === s)).find(Boolean) || projects[i] || null);
  const linkedRef = useRef(linked);
  linkedRef.current = linked;
  const sizeLabel = (i) => (shots[i] ? `${shots[i].w} × ${shots[i].h}` : FRAMES[i].size);

  /* Build-in animation: artboards appear, blocks draw as wireframes, then fill. */
  useGSAP(
    () => {
      const el = root.current;
      if (reduced()) {
        el.classList.add('is-filled');
        setComment(true);
        return;
      }
      gsap
        .timeline({ delay: 0.5 })
        .from('.dc-frame', { opacity: 0, y: 40, scale: 0.94, duration: 0.9, ease: 'expo.out', stagger: 0.15 })
        .from('.dc-frame .ui', { scale: 0, opacity: 0, transformOrigin: 'left center', duration: 0.45, ease: 'power3.out', stagger: { each: 0.018, from: 'start' } }, '-=0.5')
        .call(() => el.classList.add('is-filled'), null, '+=0.15')
        .from('.dc-chrome', { opacity: 0, duration: 0.6 }, '<');
    },
    { scope: root }
  );

  /* Cursor + selection follow the selected artboard every frame (so they also
     follow it while it's being dragged). The "Client" cursor wanders. */
  useEffect(() => {
    if (reduced()) return undefined;
    const el = root.current;
    const sel = el.querySelector('.dc-select');
    const me = el.querySelector('.dc-cursor--me');
    const client = el.querySelector('.dc-cursor--client');
    const frames = [...el.querySelectorAll('.dc-frame')];
    const box = { x: 0, y: 0, w: 0, h: 0 };
    const cur = { x: 0, y: 0 };
    const cli = { x: 0, y: 0, tx: 0, ty: 0, next: 0 };
    let index = 0;
    let first = true;

    const rectOf = (f) => ({
      x: f.offsetLeft + (gsap.getProperty(f, 'x') || 0),
      y: f.offsetTop + (gsap.getProperty(f, 'y') || 0),
      w: f.offsetWidth,
      h: f.offsetHeight,
    });

    const tick = () => {
      index = Number(el.dataset.selected || 0);
      const r = rectOf(frames[index]);
      const k = first ? 1 : 0.14;
      first = false;
      box.x += (r.x - box.x) * k; box.y += (r.y - box.y) * k;
      box.w += (r.w - box.w) * k; box.h += (r.h - box.h) * k;
      gsap.set(sel, { x: box.x, y: box.y, width: box.w, height: box.h });
      /* my cursor rests on the bottom-right handle */
      cur.x += (r.x + r.w - 6 - cur.x) * 0.1; cur.y += (r.y + r.h - 6 - cur.y) * 0.1;
      gsap.set(me, { x: cur.x, y: cur.y });
      /* the client cursor drifts to a new spot now and then */
      const now = performance.now();
      if (now > cli.next) {
        cli.tx = gsap.utils.random(0.08, 0.85) * el.clientWidth;
        cli.ty = gsap.utils.random(0.1, 0.85) * el.clientHeight;
        cli.next = now + gsap.utils.random(1800, 3200);
      }
      cli.x += (cli.tx - cli.x) * 0.03; cli.y += (cli.ty - cli.y) * 0.03;
      gsap.set(client, { x: cli.x, y: cli.y });
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  /* Select the next artboard every few seconds (paused while hovering one). */
  useEffect(() => {
    root.current.dataset.selected = String(selected);
    if (selected === 2) setComment(true);
    if (reduced() || hovered != null) return undefined;
    const t = setTimeout(() => setSelected((s) => (s + 1) % FRAMES.length), HOLD);
    return () => clearTimeout(t);
  }, [selected, hovered]);

  /* Mouse: artboards tilt a little toward the pointer, and can be dragged. */
  useEffect(() => {
    if (reduced() || !window.matchMedia(FINE).matches) return undefined;
    const el = root.current;
    const stage = el.querySelector('.dc-stage');
    const rx = gsap.quickTo(stage, 'rotationX', { duration: 0.8, ease: 'power3' });
    const ry = gsap.quickTo(stage, 'rotationY', { duration: 0.8, ease: 'power3' });
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 8);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 6);
    };
    const onLeave = () => { rx(0); ry(0); };
    window.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);

    const drags = Draggable.create(el.querySelectorAll('.dc-frame'), {
      bounds: el,
      zIndexBoost: false, /* keep cursors + selection on top */
      onPress() { setSelected(Number(this.target.dataset.i)); },
      onClick() {
        const p = linkedRef.current[Number(this.target.dataset.i)];
        if (p) leaveTo(navigate, projectPath(p));
      },
    });
    return () => {
      window.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      drags.forEach((d) => d.kill());
    };
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [projects.length]);

  return (
    <div className="dcanvas" ref={root} data-own-transition>
      {/* top toolbar + zoom, like a design tool */}
      <div className="dc-chrome dc-toolbar" aria-hidden="true">
        <span className="dc-tool is-on">▷</span><span className="dc-tool">#</span><span className="dc-tool">▭</span><span className="dc-tool">T</span><span className="dc-tool">✋</span>
      </div>
      <div className="dc-chrome dc-zoom" aria-hidden="true">100%</div>

      <div className="dc-stage">
        {FRAMES.map((f, i) => {
          const Mock = MOCKS[f.key];
          const p = linked[i];
          return (
            <div
              key={f.key}
              className={`dc-frame dc-frame--${f.key}${selected === i ? ' is-selected' : ''}${shots[i] ? ' has-shot' : ''}`}
              data-i={i}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') { clearTimeout(leaveTimer.current); setHovered(i); setSelected(i); } }}
              onPointerLeave={() => { clearTimeout(leaveTimer.current); leaveTimer.current = setTimeout(() => setHovered(null), 150); }}
            >
              <span className="dc-frame__name">
                {hovered === i && p ? <>Open {p.title} →</> : shots[i] ? shots[i].project.title : f.name}
              </span>
              <Mock />
              {shots[i] && <img className="dc-shot" src={shots[i].src} alt="" draggable="false" />}
            </div>
          );
        })}

        {/* selection box with handles + size */}
        <div className="dc-select" aria-hidden="true">
          <i /><i /><i /><i />
          <span className="dc-select__size">{sizeLabel(selected)}</span>
        </div>

        {/* comment from the "client" */}
        <div className={`dc-comment${comment ? ' is-on' : ''}`} aria-hidden="true">
          <span className="dc-comment__avatar">C</span>Love it ✦
        </div>

        {/* cursors */}
        <div className="dc-cursor dc-cursor--me" aria-hidden="true">
          <svg viewBox="0 0 16 20"><path d="M1 1 L1 15 L5 11 L8 18 L10.5 17 L7.6 10.2 L13 10 Z" /></svg>
          <span>Ganna</span>
        </div>
        <div className="dc-cursor dc-cursor--client" aria-hidden="true">
          <svg viewBox="0 0 16 20"><path d="M1 1 L1 15 L5 11 L8 18 L10.5 17 L7.6 10.2 L13 10 Z" /></svg>
          <span>Client</span>
        </div>
      </div>

      {/* bottom "properties" chips */}
      <div className="dc-chrome dc-props" aria-hidden="true">
        <span>⬚ {sizeLabel(selected)}</span><span>✦ Auto layout</span><span>Aa Anton</span>
      </div>

      {/* keyboard / screen-reader links to the same projects */}
      <ul className="sr-only">
        {linked.map((p, i) => p && <li key={FRAMES[i].key}><Link to={projectPath(p)}>{p.title}</Link></li>)}
      </ul>
    </div>
  );
}
