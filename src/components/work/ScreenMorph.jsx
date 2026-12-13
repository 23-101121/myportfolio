import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useGSAP, ScrollTrigger } from '../../lib/gsap.js';
import { filterProjects, pad, projectHue, projectPath } from '../../lib/utils.js';
import { getLenis } from '../../lib/smoothScroll.js';
import { deviceFor } from '../DeviceFrame.jsx';
import { Accent, Arrow, Art, ErrorState, SmartImage, State } from '../ui.jsx';

/* ==========================================================================
   "One screen, every shape" — the Projects page showcase.
   One device frame stays in the middle of the screen and changes shape as you
   scroll: a phone for an app, a browser for a website, a watch, a TV, a car
   dashboard, an ATM… Each project appears on the kind of screen it was made
   for (decided by deviceFor() — set a `showcase` column to force one).
   ========================================================================== */

/* aspect = width / height · fill = how much of the stage height it may use */
const SHAPES = {
  web: { label: 'Website', aspect: 16 / 10, fill: 0.92, radius: 14 },
  desktop: { label: 'Desktop app', aspect: 16 / 10, fill: 0.92, radius: 12 },
  wide: { label: 'Car dashboard', aspect: 2.7, fill: 0.8, radius: 46 },
  kiosk: { label: 'Kiosk & ATM', aspect: 0.8, fill: 0.95, radius: 22 },
  tv: { label: 'TV', aspect: 16 / 9, fill: 0.86, radius: 8 },
  game: { label: 'Game', aspect: 16 / 9, fill: 0.92, radius: 20 },
  mobile: { label: 'Mobile app', aspect: 0.47, fill: 0.98, radius: 44 },
  watch: { label: 'Smartwatch', aspect: 0.84, fill: 0.5, radius: 58 },
  art: { label: 'Art & visuals', aspect: 0.8, fill: 0.95, radius: 4 },
};
const ORDER = ['web', 'mobile', 'desktop', 'wide', 'kiosk', 'tv', 'game', 'watch', 'art'];

/* Small line icons for the device rail */
function DeviceIcon({ d }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const shapes = {
    web: <><rect x="3" y="5" width="18" height="14" rx="2" {...p} /><path d="M3 9h18" {...p} /><circle cx="6" cy="7" r=".4" {...p} /></>,
    desktop: <><rect x="3" y="4" width="18" height="12" rx="1.5" {...p} /><path d="M9 20h6M12 16v4" {...p} /></>,
    wide: <><rect x="2" y="8" width="20" height="8" rx="4" {...p} /><circle cx="7" cy="12" r="2" {...p} /><path d="M12 12h6" {...p} /></>,
    kiosk: <><rect x="6" y="3" width="12" height="18" rx="2" {...p} /><rect x="8" y="5" width="8" height="7" rx="1" {...p} /><path d="M9 16h6" {...p} /></>,
    tv: <><rect x="2" y="4" width="20" height="13" rx="1.5" {...p} /><path d="M8 21l4-4 4 4" {...p} /></>,
    game: <><path d="M6 8h12a4 4 0 014 4v1a4 4 0 01-7 2.6L14 14h-4l-1 1.6A4 4 0 012 13v-1a4 4 0 014-4z" {...p} /><path d="M7 11v3M5.5 12.5h3" {...p} /></>,
    mobile: <><rect x="7" y="2" width="10" height="20" rx="2.5" {...p} /><path d="M11 5h2" {...p} /></>,
    watch: <><rect x="6" y="6" width="12" height="12" rx="4" {...p} /><path d="M9 6V2h6v4M9 18v4h6v-4" {...p} /></>,
    art: <><rect x="3" y="3" width="18" height="18" rx="1" {...p} /><path d="M3 16l5-5 4 4 3-3 6 6" {...p} /></>,
  };
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">{shapes[d]}</svg>;
}

export default function ScreenMorph({ projects, categories, loading, error, retry }) {
  const root = useRef(null);
  const boxRef = useRef(null);
  const [params, setParams] = useSearchParams();
  const { hash } = useLocation();
  const [active, setActive] = useState(0);
  const [box, setBox] = useState({ w: 800, h: 500 });

  const requested = params.get('cat') || 'all';
  const activeCat = requested === 'all' || categories.some((c) => c.slug === requested) ? requested : 'all';
  const activeName = categories.find((c) => c.slug === activeCat)?.name;
  const list = useMemo(() => filterProjects(projects, '', activeCat).map((p) => ({ p, d: deviceFor(p) })), [projects, activeCat]);
  const n = list.length;
  const listKey = list.map((x) => x.p.slug).join('|');
  const cur = list[Math.min(active, n - 1)];

  /* which kinds of screens are in this list, and where each first appears */
  const rail = useMemo(() => ORDER
    .map((d) => ({ d, first: list.findIndex((x) => x.d === d), count: list.filter((x) => x.d === d).length }))
    .filter((r) => r.count), [list]);

  /* the stage size decides how big each shape can be */
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [n]);

  /* scrolling through the section moves through the projects */
  useGSAP(
    () => {
      setActive(0);
      if (!n) return;
      const st = ScrollTrigger.create({
        trigger: root.current.querySelector('.sm__track'),
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (s) => setActive(Math.min(n - 1, Math.floor(s.progress * n))),
      });
      ScrollTrigger.refresh();
      return () => st.kill();
    },
    { scope: root, dependencies: [listKey] }
  );

  /* keep the current kind of screen visible in the rail (phones scroll it sideways) */
  const curDevice = cur?.d;
  useEffect(() => {
    const railEl = root.current?.querySelector('.sm__rail');
    const btn = railEl?.querySelector('.sm__railbtn.is-on');
    if (!railEl || !btn) return;
    const left = btn.offsetLeft - (railEl.clientWidth - btn.offsetWidth) / 2;
    railEl.scrollTo({ left, behavior: 'smooth' });
  }, [curDevice]);

  /* arriving with #choose (from a category card on Home / Services) */
  useEffect(() => {
    if (loading || hash !== '#choose') return;
    const el = document.getElementById('choose');
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(el, { offset: -20 });
    else el?.scrollIntoView({ behavior: 'smooth' });
  }, [loading, hash]);

  const scrollTo = (y, duration = 1.1) => {
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };
  const goTo = (i) => {
    const track = root.current.querySelector('.sm__track');
    const top = track.getBoundingClientRect().top + window.scrollY;
    scrollTo(top + ((track.offsetHeight - window.innerHeight) * (i + 0.5)) / n);
  };
  const setCategory = (slug) => {
    const next = new URLSearchParams(params);
    if (slug === 'all') next.delete('cat'); else next.set('cat', slug);
    setParams(next, { replace: true, preventScrollReset: true });
    const el = document.getElementById('choose');
    if (el && el.getBoundingClientRect().top < -10) scrollTo(el.getBoundingClientRect().top + window.scrollY - 20, 0.8);
  };

  /* the frame's size for the current shape */
  const shape = SHAPES[cur?.d] || SHAPES.web;
  const h = Math.min(box.h * shape.fill, box.w / shape.aspect);
  const w = h * shape.aspect;

  return (
    <section className="sm" id="choose" ref={root} aria-labelledby="choose-title">
      <div className="container sm__head">
        <div>
          <p className="eyebrow">One screen, every shape</p>
          <h2 className="display sm__title" id="choose-title">Made for <em className="accent">every screen.</em></h2>
        </div>
        <div className="chip-group" role="group" aria-label="Filter by category">
          {[{ slug: 'all', name: 'All' }, ...categories].map((c) => (
            <button key={c.slug} className="chip" type="button" aria-pressed={c.slug === activeCat} onClick={() => setCategory(c.slug)}>
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {!loading && !error ? `${n} project${n === 1 ? '' : 's'}${activeName ? ` in ${activeName}` : ''}` : ''}
      </p>
      {loading && <div className="container"><div className="skeleton sm-skeleton" aria-hidden="true" /></div>}
      {error && <div className="container"><ErrorState onRetry={retry} /></div>}
      {!loading && !error && !n && (
        <div className="container">
          <State icon="∅" title="Nothing in this category yet" text="Try another category, or see everything at once.">
            <button className="btn btn--ghost btn--sm" type="button" onClick={() => setCategory('all')}>Show all projects</button>
          </State>
        </div>
      )}

      {n > 0 && (
        <div className="sm__track" style={{ '--n': n }}>
          <div className="sm__stage" style={{ '--hue': projectHue(cur.p) }}>
            <div className="sm__glow" aria-hidden="true" />
            <div className="container sm__grid">
              {/* project details */}
              <div className="sm__copy" key={cur.p.slug}>
                <span className="sm__num" aria-hidden="true">{pad(active + 1)}</span>
                <span className="sm__device"><DeviceIcon d={cur.d} /> {SHAPES[cur.d].label}</span>
                <h3 className="display sm__name"><Accent text={cur.p.title} word={cur.p.titleAccent} /></h3>
                <p className="sm__meta">{[cur.p.category, cur.p.year].filter(Boolean).join(' · ')}</p>
                <Link className="btn btn--pink" to={projectPath(cur.p)}>View project <Arrow /></Link>
              </div>

              {/* the one screen that changes shape */}
              <div className="sm__box" ref={boxRef}>
                <Link
                  to={projectPath(cur.p)}
                  className="sm__frame"
                  data-device={cur.d}
                  style={{ width: `${w}px`, height: `${h}px`, borderRadius: `${shape.radius}px` }}
                  aria-label={`Open ${cur.p.title}`}
                >
                  <span className="sm__bar" aria-hidden="true"><i /><i /><i /></span>
                  <span className="sm__screen">
                    {list.map(({ p }, i) => (
                      Math.abs(i - active) <= 2 && (
                        <span className={`sm__shot${i === active ? ' is-on' : ''}`} key={p.slug} aria-hidden={i !== active}>
                          <SmartImage src={p.cover} alt="" fallback={<Art hue={projectHue(p)} seed={p.slug} label={p.title} />} />
                        </span>
                      )
                    ))}
                  </span>
                </Link>
              </div>
            </div>

            {/* kinds of screens — tap to jump */}
            <div className="container sm__foot">
              <div className="sm__progress" aria-hidden="true">
                <span>{pad(active + 1)}</span>
                <i style={{ '--p': n > 1 ? active / (n - 1) : 1 }} />
                <span>{pad(n)}</span>
              </div>
              <nav className="sm__rail" aria-label="Jump to a kind of screen">
                {rail.map((r) => (
                  <button type="button" key={r.d} className={`sm__railbtn${r.d === cur.d ? ' is-on' : ''}`} onClick={() => goTo(r.first)}>
                    <DeviceIcon d={r.d} />
                    <span className="sm__raillabel">{SHAPES[r.d].label}</span>
                    <b>{r.count}</b>
                  </button>
                ))}
              </nav>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

