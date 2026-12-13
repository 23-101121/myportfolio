import { useEffect, useRef, useState } from 'react';
import { gsap } from '../../lib/gsap.js';
import { getProjects } from '../../lib/supabase.js';
import { setScrollLocked } from '../../lib/smoothScroll.js';
import { LOCAL_PROJECTS } from '../../data/localProjects.js';
import { CATEGORIES } from '../home/CategoriesScroller.jsx';
import marcoDesktop from '../../assets/services/process-desktop.jpg';
import interfacesImg from '../../assets/categories/interfaces-os.png';
import gameImg from '../../assets/categories/game-design.png';
import dashImg from '../../assets/categories/dashboards-systems.png';
import brandingImg from '../../assets/categories/branding-identity.png';
import uiuxImg from '../../assets/categories/ui-ux-design.png';
import webImg from '../../assets/categories/web-development.png';

/* ==========================================================================
   Intro: "Ganna's reel". Plays once per browser, on the first visit.

   PRELOADER  a thin line of tiny screenshots fills with colour as the site
              loads (viewfinder frame: REC, timecode, chapter labels).
   THE STORY  then YOU scroll, and the camera moves through the work:
     1 FLY THROUGH  the screens float in depth; scrolling flies through them
                    while the number of projects counts up
     2 RANGE        one word scrambles through every category, its image behind
     3 FOCUS        featured projects one by one; the screen reshapes to each
     4 WIDE         every screen lands on a tilted wall that flattens:
                    "Different screens. One designer."
     5 HELLO        the wall folds back into the line: "Hi, I'm Ganna."
   One more scroll lifts the curtain onto the site. Scrolling up rewinds.

   Skip: the button or Esc. Replay: "Replay intro" in the footer, or any page
   with ?intro. Reduced motion: the loader only, then the site.
   TO CHANGE: the words → SAY below; featured projects → FEATURED (slugs).
   ========================================================================== */
const KEY = 'gf-intro-seen';
export const REPLAY_EVENT = 'gf:replay-intro';

const FEATURED = ['skoda-car-dashboard', 'sahra', 'korombo', 'cairo-delights', 'wok-and-bowl-asian-food', 'eventry'];
const MAX_FEATURED = 4;
const LOCAL = [marcoDesktop, uiuxImg, gameImg, dashImg, brandingImg, interfacesImg, webImg];
const LOCAL_FEATURED = [
  { title: 'Il Milione', category: 'Web Development', src: marcoDesktop },
  { title: 'Game worlds', category: 'Game Design', src: gameImg },
  { title: 'Dashboards', category: 'Dashboards & Systems', src: dashImg },
];
const CARDS = 16;
const WHEEL_LENGTH = 7; /* screens of scrolling for the whole story */

const fillTo = (list, n) => Array.from({ length: n }, (_, i) => list[i % list.length]);
const two = (n) => String(n).padStart(2, '0');

function shouldPlay() {
  try {
    if (new URLSearchParams(window.location.search).has('intro')) return true;
    return !window.localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

/* resolves with the image's width / height (1.6 if it fails) */
const preload = (src) => new Promise((done) => {
  const img = new Image();
  img.onload = () => done(img.naturalWidth / img.naturalHeight || 1.6);
  img.onerror = () => done(1.6);
  img.src = src;
});

/* Every image of every project, projects taking turns. */
function projectImages(list) {
  const seen = new Set();
  const groups = list.map((p) => [p.cover, p.heroImage, ...p.gallery.map((g) => g.src)]
    .filter((src) => src && !seen.has(src) && seen.add(src)));
  const out = [];
  for (let r = 0; groups.some((g) => g[r]); r += 1) groups.forEach((g) => g[r] && out.push(g[r]));
  return out;
}

/* Everything the story needs: counts, screens, featured projects (with the
   shape of each image). Gives up waiting after 6 s. */
async function loadStory() {
  let list = [];
  try { list = await getProjects(); } catch { list = []; }
  const total = list.length || LOCAL_PROJECTS.length;
  const own = projectImages(list);
  const screens = own.length >= 6 ? [...own, marcoDesktop].slice(0, CARDS) : fillTo(LOCAL, CARDS);
  let featured = FEATURED
    .map((slug) => list.find((p) => p.slug === slug))
    .filter((p) => p && (p.cover || p.gallery.length))
    .slice(0, MAX_FEATURED)
    .map((p) => ({ title: p.title, category: p.category, src: p.gallery.find((g) => g.size === 'full')?.src || p.cover }));
  if (featured.length < 2) featured = LOCAL_FEATURED;
  const ratios = await Promise.all(featured.map((f) => preload(f.src)));
  featured = featured.map((f, i) => ({ ...f, ratio: ratios[i] }));
  await Promise.all([document.fonts?.ready, ...screens.map(preload), ...CATEGORIES.map((c) => preload(c.image))]);
  return { total, screens, featured };
}
function loadSite() {
  const story = loadStory();
  return Promise.race([story, new Promise((r) => setTimeout(() => r(null), 6000))]).then((d) => d || story);
}

/* letters flicker through random characters before settling */
const GLYPHS = 'abcdefghijklmnopqrstuvwxyz#%&*+=?';
const scrambling = new WeakMap();
function scramble(el, text, duration = 0.6) {
  const state = scrambling.get(el) || { p: 0 };
  scrambling.set(el, state);
  gsap.killTweensOf(state);
  state.p = 0;
  return gsap.to(state, {
    p: 1,
    duration,
    ease: 'none',
    onUpdate: () => {
      const shown = Math.floor(state.p * text.length);
      el.textContent = text.split('').map((ch, i) => (i < shown || ch === ' ' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
    },
    onComplete: () => { el.textContent = text; },
  });
}

const timecode = (ms) => {
  const s = Math.floor(ms / 1000);
  return ['00', two(Math.floor(s / 60)), two(s % 60), two(Math.floor((ms % 1000) / (1000 / 60)))].join(':');
};

const HUD = [
  { label: 'Loading', note: 'Loading the work' },
  { label: 'Fly through', note: 'Scroll to move the camera' },
  { label: 'Range', note: 'Every kind of screen' },
  { label: 'Focus', note: 'Selected projects' },
  { label: 'Wide', note: 'All of it together' },
  { label: 'Hello', note: 'Keep scrolling to enter' },
];

export default function Intro() {
  const [on, setOn] = useState(shouldPlay);
  const [data, setData] = useState({ total: 0, screens: fillTo(LOCAL, CARDS), featured: LOCAL_FEATURED.map((f) => ({ ...f, ratio: 1.6 })) });
  const [ready, setReady] = useState(false);
  const root = useRef(null);

  useEffect(() => {
    const replay = () => { window.scrollTo(0, 0); setReady(false); setOn(true); };
    window.addEventListener(REPLAY_EVENT, replay);
    return () => window.removeEventListener(REPLAY_EVENT, replay);
  }, []);

  /* ---------- the preloader ---------- */
  useEffect(() => {
    if (!on) return undefined;
    const el = root.current;
    const html = document.documentElement;
    const one = (s) => el.querySelector(s);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let alive = true;

    html.classList.add('intro-on');
    setScrollLocked(true);
    el.focus({ preventScroll: true });
    gsap.set(el, { autoAlpha: 1, yPercent: 0 });

    const tc = one('.ir__tc');
    const tickTc = () => { tc.textContent = timecode(performance.now() - start); };
    gsap.ticker.add(tickTc);

    const thumbs = [...el.querySelectorAll('.ir__thumb')];
    const belt = one('.ir__belt');
    const line = one('.ir__line');
    const drift = reduce ? null : gsap.fromTo(belt, { xPercent: 0 }, { xPercent: -50, duration: 50, ease: 'none', repeat: -1 });
    gsap.fromTo(line, { scaleX: 0, autoAlpha: 1 }, { scaleX: 1, duration: 1.2, ease: 'expo.out' });
    const pct = one('.ir__pct');
    const prog = { v: 0 };
    const draw = () => {
      pct.textContent = `${two(Math.round(prog.v))}%`;
      const lit = Math.round((prog.v / 100) * thumbs.length);
      thumbs.forEach((t, i) => t.classList.toggle('is-lit', i < lit));
    };
    const creep = gsap.to(prog, { v: 86, duration: 2.6, ease: 'power2.out', onUpdate: draw });
    const minTime = new Promise((r) => setTimeout(r, reduce ? 700 : 1700));

    Promise.all([loadSite(), minTime]).then(([d]) => {
      if (!alive) return;
      if (d) setData(d);
      creep.kill();
      gsap.to(prog, {
        v: 100,
        duration: 0.45,
        ease: 'power2.inOut',
        onUpdate: draw,
        onComplete: () => alive && setReady(true),
      });
    });

    return () => {
      alive = false;
      creep.kill();
      drift?.kill();
      gsap.ticker.remove(tickTc);
      gsap.killTweensOf([line, prog]);
      html.classList.remove('intro-on');
      setScrollLocked(false);
    };
  }, [on]);

  /* ---------- the scroll story ---------- */
  useEffect(() => {
    if (!on || !ready) return undefined;
    const el = root.current;
    const html = document.documentElement;
    const q = (s) => [...el.querySelectorAll(s)];
    const one = (s) => el.querySelector(s);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alive = true;
    let ending = false;
    let story = null;
    let target = 0;
    let cur = 0;

    function finish() {
      if (!alive) return;
      try { window.localStorage.setItem(KEY, '1'); } catch { /* private mode */ }
      setScrollLocked(false);
      setOn(false);
      setReady(false);
    }
    /* the curtain lifts, like scrolling on into the site */
    function leave(fast) {
      if (ending) return;
      ending = true;
      html.classList.remove('intro-on');
      gsap.to(el, { yPercent: -100, duration: reduce ? 0.01 : fast ? 0.8 : 1, ease: 'expo.inOut', onComplete: finish });
    }
    one('.ir__skip').onclick = () => leave(true);
    const onEsc = (e) => { if (e.key === 'Escape') leave(true); };
    document.addEventListener('keydown', onEsc);
    if (reduce) { leave(false); return () => document.removeEventListener('keydown', onEsc); }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cards = q('.ir__card');
    const space = one('.ir__space');
    const line = one('.ir__line');
    const screen = one('.ir__screen');
    const shots = q('.ir__shot');
    const catImgs = q('.ir__cat');
    const catWord = one('.ir__catword');
    const featTitle = one('.ir__ftitle');
    const featCat = one('.ir__fcat');
    const featNo = one('.ir__fno');
    const featBig = one('.ir__fbig');
    const nameEl = one('.ir__name .accent');
    const count = one('.ir__count');
    const bar = one('.ir__progress i');
    const hint = one('.ir__hint');
    const F = data.featured.length;
    const sizeFor = (ratio) => {
      const h = Math.min(vh * 0.5, (vw * 0.78) / ratio);
      return { width: h * ratio, height: h };
    };

    /* timeline positions (in "scroll units") */
    const T1 = 0;
    const T2 = 2.2;
    const T3 = 4.4;
    const T4 = T3 + F;
    const T5 = T4 + 1.5;
    const END = T5 + 1.6;
    const CH = [T1, T2, T3, T4, T5];

    /* ---- the screens leave the line and float in depth ---- */
    const depth = gsap.utils.shuffle(cards.map((_, i) => -260 - (i / cards.length) * 2300));
    const spots = cards.map((_, i) => ({
      x: gsap.utils.random(-vw * 0.55, vw * 0.55),
      y: gsap.utils.random(-vh * 0.42, vh * 0.42),
      z: depth[i],
      rotation: gsap.utils.random(-6, 6),
    }));
    gsap.set(cards, { xPercent: -50, yPercent: -50 });
    gsap.set([screen, one('.ir__cats'), shots[0], shots[1]], { xPercent: -50, yPercent: -50 });
    gsap.set([shots[3], shots[4]], { xPercent: -50 });
    cards.forEach((c) => gsap.set(c, { x: gsap.utils.random(-vw * 0.45, vw * 0.45), y: 0, z: 0, scale: 0.1, autoAlpha: 0 }));
    gsap.to(one('.ir__pct'), { autoAlpha: 0, duration: 0.3 });
    gsap.to(line, { autoAlpha: 0.3, duration: 0.6, delay: 0.2 });
    const intro = gsap.timeline({ onComplete: build });
    cards.forEach((c, i) => intro.to(c, { ...spots[i], scale: 1, autoAlpha: 1, duration: 1.3, ease: 'expo.out' }, i * 0.03));
    intro.fromTo(shots[0], { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 0.4);
    intro.fromTo(hint, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0.9);
    const counter = { n: 0 };
    intro.to(counter, { n: data.total, duration: 1.4, ease: 'power2.out', onUpdate: () => { count.textContent = String(Math.round(counter.n)); } }, 0.4);

    function build() {
      if (!alive) return;
      story = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      story.set({}, {}, END); /* total length */

      /* 1 FLY THROUGH: every screen comes at the camera and passes it */
      const far = Math.min(...depth);
      const speed = (600 - far) / (T2 - 0.1);
      cards.forEach((c, i) => {
        const dur = (600 - spots[i].z) / speed;
        story.to(c, { z: 600, duration: dur }, T1);
        story.to(c, { autoAlpha: 0, duration: dur * 0.22 }, T1 + dur * 0.78);
      });
      story.to(shots[0], { autoAlpha: 0, y: -30, duration: 0.3 }, T2 - 0.35);

      /* 2 RANGE: the categories, one word at a time */
      story.fromTo(shots[1], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.25, immediateRender: false }, T2);
      story.fromTo(one('.ir__cats'), { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1.05, duration: T3 - T2, immediateRender: false }, T2);
      const slot = (T3 - T2 - 0.3) / catImgs.length;
      catImgs.forEach((img, i) => {
        story.fromTo(img, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04, immediateRender: false }, T2 + 0.1 + i * slot);
        if (i < catImgs.length - 1) story.to(img, { autoAlpha: 0, duration: 0.04 }, T2 + 0.1 + (i + 1) * slot + 0.02);
      });
      story.to([shots[1], one('.ir__cats')], { autoAlpha: 0, duration: 0.25 }, T3 - 0.25);

      /* 3 FOCUS: featured projects; the screen reshapes to each one */
      story.fromTo(screen, { autoAlpha: 0, scale: 0.8, ...sizeFor(data.featured[0].ratio) }, { autoAlpha: 1, scale: 1, duration: 0.3, immediateRender: false }, T3);
      story.fromTo([shots[2], featBig], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, immediateRender: false }, T3);
      q('.ir__screen img').forEach((img, j) => {
        const at = T3 + j;
        if (j > 0) {
          story.to(screen, { ...sizeFor(data.featured[j].ratio), duration: 0.35, ease: 'power2.inOut' }, at - 0.15);
          story.fromTo(img, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, immediateRender: false }, at - 0.05);
        } else {
          story.set(img, { autoAlpha: 1 }, T3);
        }
        story.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1, immediateRender: false }, at);
      });
      story.to(featBig, { yPercent: -20, duration: F }, T3);
      story.to([screen, shots[2], featBig], { autoAlpha: 0, scale: 0.9, duration: 0.3 }, T4 - 0.3);

      /* 4 WIDE: everything on one wall, tilted, then flat */
      const cols = 4;
      const w = cards[0].offsetWidth;
      const gapX = w * 1.1;
      const gapY = w * 0.72;
      cards.forEach((c, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        story.to(c, {
          x: (col - (cols - 1) / 2) * gapX,
          y: (row - (Math.ceil(cards.length / cols) - 1) / 2) * gapY,
          z: 0,
          rotation: 0,
          scale: 1,
          autoAlpha: 1,
          duration: 0.55,
          ease: 'power3.out',
        }, T4 + (i % 5) * 0.03);
      });
      story.fromTo(space, { rotationX: 58, rotationZ: -22, scale: 1.35, y: vh * 0.08 }, { rotationX: 0, rotationZ: 0, scale: 0.82, y: 0, duration: 1.4, ease: 'power2.inOut', immediateRender: false }, T4);
      story.fromTo(q('.ir__wide p')[0], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.3, immediateRender: false }, T4 + 0.1);
      story.fromTo(q('.ir__wide p')[1], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.3, immediateRender: false }, T4 + 0.7);
      story.set(shots[3], { autoAlpha: 1 }, T4);
      story.to(shots[3], { autoAlpha: 0, y: -30, duration: 0.25 }, T5 - 0.25);

      /* 5 HELLO: the wall folds back into the line */
      cards.forEach((c, i) => {
        story.to(c, { x: (i - cards.length / 2) * (vw / cards.length), y: 0, scale: 0.14, duration: 0.6, ease: 'power3.in' }, T5 + (i % 4) * 0.03);
        story.to(c, { autoAlpha: 0, duration: 0.15 }, T5 + 0.55);
      });
      story.to(line, { autoAlpha: 1, duration: 0.3 }, T5 + 0.5);
      story.fromTo(shots[4], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.35, immediateRender: false }, T5 + 0.55);

      /* text that changes as you scroll (not tied to one tween) */
      let lastCat = -1;
      let lastFeat = -1;
      let lastCh = -1;
      const onFrame = (t) => {
        const ch = CH.reduce((n, at, i) => (t >= at ? i : n), 0);
        if (ch !== lastCh) {
          lastCh = ch;
          one('.ir__ch b').textContent = `${two(ch + 2)} — ${HUD[ch + 1].label}`;
          one('.ir__ch small').textContent = HUD[ch + 1].note;
          q('.ir__bars i').forEach((b, k) => b.classList.toggle('is-on', k <= ch + 1));
          if (ch === 4) scramble(nameEl, 'Ganna.', 0.7);
        }
        const c = gsap.utils.clamp(0, CATEGORIES.length - 1, Math.floor((t - T2 - 0.1) / slot));
        if (t >= T2 && t < T3 && c !== lastCat) { lastCat = c; scramble(catWord, CATEGORIES[c].title, 0.35); }
        const f = gsap.utils.clamp(0, F - 1, Math.floor(t - T3 + 0.05));
        if (t >= T3 - 0.2 && t < T4 && f !== lastFeat) {
          lastFeat = f;
          featNo.textContent = `${two(f + 1)} / ${two(F)}`;
          featBig.textContent = two(f + 1);
          featCat.textContent = data.featured[f].category || 'Project';
          scramble(featTitle, data.featured[f].title, 0.5);
        }
      };

      /* ---- input: wheel, touch, keys ---- */
      const total = vh * WHEEL_LENGTH;
      const nudge = (d) => {
        if (d > 0 && target >= 0.999 && cur > 0.99) { leave(false); return; }
        target = gsap.utils.clamp(0, 1, target + d);
      };
      const onWheel = (e) => { e.preventDefault(); nudge((e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY) / total); };
      let ty = null;
      const onTouchStart = (e) => { ty = e.touches[0].clientY; };
      const onTouchMove = (e) => {
        if (ty == null) return;
        e.preventDefault();
        const y = e.touches[0].clientY;
        nudge(((ty - y) * 2.2) / total);
        ty = y;
      };
      const onKey = (e) => {
        if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); nudge(0.07); }
        if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); nudge(-0.07); }
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      el.addEventListener('touchstart', onTouchStart, { passive: true });
      el.addEventListener('touchmove', onTouchMove, { passive: false });
      document.addEventListener('keydown', onKey);

      const tick = (_, dt) => {
        const k = 1 - 0.9 ** (dt / 16.67);
        cur += (target - cur) * k;
        if (Math.abs(target - cur) < 0.0002) cur = target;
        story.progress(cur);
        onFrame(cur * END);
        bar.style.transform = `scaleY(${cur})`;
        hint.style.opacity = cur > 0.02 && cur < 0.9 ? '0' : '1';
        if (cur > 0.997 && target >= 0.999) leave(false);
      };
      gsap.ticker.add(tick);
      cleanupStory = () => {
        gsap.ticker.remove(tick);
        el.removeEventListener('wheel', onWheel);
        el.removeEventListener('touchstart', onTouchStart);
        el.removeEventListener('touchmove', onTouchMove);
        document.removeEventListener('keydown', onKey);
        story.kill();
      };
    }

    let cleanupStory = () => {};
    return () => {
      alive = false;
      intro.kill();
      cleanupStory();
      document.removeEventListener('keydown', onEsc);
      gsap.killTweensOf(el);
    };
  }, [on, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!on) return null;

  const beltItems = Array.from({ length: 48 }, (_, i) => data.screens[(i * 5) % data.screens.length]);

  return (
    <div className={`ir${ready ? ' is-story' : ''}`} ref={root} role="dialog" aria-modal="true" aria-label="Intro" tabIndex={-1} data-lenis-prevent>
      {/* the viewfinder */}
      <div className="ir__hud" aria-hidden="true">
        <i className="ir__corner ir__corner--tl" /><i className="ir__corner ir__corner--tr" />
        <i className="ir__corner ir__corner--bl" /><i className="ir__corner ir__corner--br" />
        <p className="ir__id"><b>Ganna Fares</b><small>Portfolio reel · {new Date().getFullYear()}</small></p>
        <p className="ir__rec"><b><span className="ir__dot" />Rec <span className="ir__tc">00:00:00:00</span></b><small>Selected work</small></p>
        <p className="ir__ch"><b>01 — {HUD[0].label}</b><small>{HUD[0].note}</small></p>
        <div className="ir__bars">{HUD.map((c) => <i key={c.label} className={c.label === 'Loading' ? 'is-on' : ''} />)}</div>
        <div className="ir__progress"><i /></div>
      </div>
      <button type="button" className="ir__skip">Skip intro <span aria-hidden="true">→</span></button>
      <p className="ir__hint" aria-hidden="true"><span className="ir__mouse" />Scroll</p>

      {/* the line of tiny screenshots (the loader) */}
      <div className="ir__line" aria-hidden="true">
        <div className="ir__belt">
          {[...beltItems, ...beltItems].map((src, i) => <span className="ir__thumb" key={i}><img src={src} alt="" /></span>)}
        </div>
      </div>
      <p className="ir__pct" aria-hidden="true">00%</p>

      {/* the screens, in 3D */}
      <div className="ir__cloud" aria-hidden="true">
        <div className="ir__space">
          {data.screens.map((src, i) => <figure className={`ir__card${i % 3 === 0 ? ' ir__card--big' : ''}`} key={i}><img src={src} alt="" /></figure>)}
        </div>
      </div>

      {/* 2: category images */}
      <div className="ir__cats" aria-hidden="true">
        {CATEGORIES.map((c) => <img className="ir__cat" key={c.slug} src={c.image} alt="" style={{ objectPosition: c.imagePos || 'center' }} />)}
      </div>

      {/* 3: the featured screen */}
      <p className="ir__fbig" aria-hidden="true">01</p>
      <div className="ir__screen" aria-hidden="true">
        {data.featured.map((f, i) => <img key={i} src={f.src} alt="" />)}
      </div>

      {/* the words for each shot */}
      <div className="ir__shot ir__shot--count" aria-hidden="true">
        <p className="ir__count display">0</p>
        <p className="ir__label">projects. <em className="accent">Come closer.</em></p>
      </div>
      <div className="ir__shot ir__shot--range" aria-hidden="true">
        <p className="ir__label">{CATEGORIES.length} kinds of work</p>
        <p className="ir__catword accent">{CATEGORIES[0].title}</p>
      </div>
      <div className="ir__shot ir__shot--focus" aria-hidden="true">
        <p className="ir__fno">01 / 04</p>
        <p className="ir__ftitle display">{data.featured[0].title}</p>
        <p className="ir__fcat">{data.featured[0].category}</p>
      </div>
      <div className="ir__shot ir__wide" aria-hidden="true">
        <p className="display">Different screens.</p>
        <p className="display">One <em className="accent">designer.</em></p>
      </div>
      <div className="ir__shot ir__name" aria-hidden="true">
        <p className="ir__label">Hi, I’m</p>
        <p className="display ir__nameword"><span className="accent">Ganna.</span></p>
        <p className="ir__sub">Digital creator &amp; UI/UX designer</p>
      </div>

      <p className="sr-only" aria-live="polite">Intro. Scroll to play it, or press Escape or the Skip button to go straight to the site.</p>
    </div>
  );
}
