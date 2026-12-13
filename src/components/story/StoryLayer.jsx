import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { NAV } from '../../lib/nav.js';
import useScenes from './useScenes.js';

/* ==========================================================================
   The story layer: makes every page read like chapters of one story.

   1. HUD (bottom left): which scene you're in ("Scene 03 · What I do"),
      taken from each section's eyebrow or heading, plus a reading line.
   2. A handwritten note at the start of each page: "it's a story, keep
      scrolling". It leaves once you start.
   3. Headings are told, not shown: each section heading wipes up out of
      a mask when you reach it.
   4. The italic accent words in headings get a marker underline that
      draws itself, like a designer marking up a print.
   Nothing here changes the page content. Reduced motion: shown at once.
   Add data-no-story to any element to keep it out of 3 and 4.
   ========================================================================== */
const HEADINGS = 'main h2.display, main h2.h2, main .display.h2';
const ACCENTS = 'main h1 .accent, main h2 .accent';
const NO_NOTE = ['/resume', '/services', '/contact']; /* pages with their own button in that corner */

function sectionLabel(sec) {
  const eyebrow = sec.querySelector('.eyebrow');
  const heading = sec.querySelector('h1, h2');
  const text = (eyebrow?.innerText || heading?.innerText || '').replace(/\s+/g, ' ').trim();
  return text.length > 30 ? `${text.slice(0, 28).trim()}…` : text;
}

export default function StoryLayer() {
  const { pathname } = useLocation();
  const [scene, setScene] = useState({ n: 1, total: 1, label: '' });
  const [started, setStarted] = useState(false);
  const bar = useRef(null);
  useScenes(pathname);
  const page = NAV.find((n) => n.match(pathname))?.label || (pathname.startsWith('/project') ? 'Project' : 'Page');

  /* 1 + 2: which scene, how far, has the reader started */
  useEffect(() => {
    setStarted(false);
    let raf = 0;
    let sections = [];
    const collect = () => {
      const all = [...document.querySelectorAll('main section')]
        .filter((s) => s.offsetHeight > 220 && !s.closest('[data-no-story]'));
      /* outer sections only (a section inside another one is the same scene) */
      sections = all.filter((s) => !all.some((o) => o !== s && o.contains(s)));
    };
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      if (bar.current) bar.current.style.transform = `scaleY(${max > 0 ? Math.min(1, y / max) : 0})`;
      if (y > 60) setStarted(true);
      const line = window.innerHeight * 0.45;
      let idx = 0;
      sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) idx = i; });
      const label = sections[idx] ? sectionLabel(sections[idx]) : '';
      const total = Math.max(1, sections.length);
      setScene((old) => (old.n === idx + 1 && old.total === total && old.label === label ? old : { n: idx + 1, total, label }));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    const mo = new MutationObserver(() => { collect(); onScroll(); });
    const start = setTimeout(() => {
      collect();
      update();
      const main = document.querySelector('main');
      if (main) mo.observe(main, { childList: true, subtree: true });
    }, 120);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      clearTimeout(start);
      mo.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  /* 3 + 4: headings wipe up, accent words get their underline */
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const html = document.documentElement;
    if (reduce || !('IntersectionObserver' in window)) return undefined;
    html.classList.add('story-on');
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-told');
      io.unobserve(e.target);
    /* threshold 0: a heading starts fully clipped (zero visible area), so any
       higher threshold would never fire — isIntersecting still turns true */
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    const seen = new WeakSet();
    const scan = () => {
      document.querySelectorAll(`${HEADINGS}, ${ACCENTS}`).forEach((el) => {
        if (seen.has(el) || el.closest('[data-no-story], .ir')) return;
        seen.add(el);
        el.classList.add(el.matches(ACCENTS) ? 'story-mark' : 'story-head');
        io.observe(el);
      });
    };
    let raf = 0;
    const mo = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(scan); });
    mo.observe(document.getElementById('root'), { childList: true, subtree: true });
    scan();
    return () => { mo.disconnect(); io.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  return (
    <>
      {/* a thin rail on the left edge, outside the content */}
      <div className="story-hud" aria-hidden="true">
        <b className="story-hud__no">{String(scene.n).padStart(2, '0')}</b>
        <span className="story-hud__line"><i ref={bar} /></span>
        <span className="story-hud__of">{String(scene.total).padStart(2, '0')}</span>
        <p className="story-hud__label"><small>{page} ·</small> {scene.label}</p>
      </div>
      {!NO_NOTE.includes(pathname) && (
        <p className={`story-note${started ? ' is-gone' : ''}`} aria-hidden="true">
          it’s a story, keep scrolling <span>↓</span>
        </p>
      )}
    </>
  );
}
