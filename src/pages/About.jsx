import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap, useGSAP, ScrollTrigger, MOTION_OK } from '../lib/gsap.js';
import { getLenis } from '../lib/smoothScroll.js';
import { useTitle } from '../hooks/useTitle.js';
import { pad } from '../lib/utils.js';
import { Arrow } from '../components/ui.jsx';
import { CAMERA_ROLL, CHAPTERS, FACTS, INTRO, LOVES, OUTRO, VIDEO } from '../data/aboutMe.js';
import '../styles/pages/about.css';

/* ==========================================================================
   About — getting to know Ganna (not a CV). Every section here is its own
   layout (not reused from other pages), in the site's colours and type.
   Hero: Me, in motion (a pill-sized video that grows to full screen) ·
   01 Intro (photos inside the headline) · 02 Places (scroll-driven scenes) ·
   03 Things I love (a sentence that lights up) · 04 Camera roll (a deck you
   swipe) · 05 Facts (story-style slides) · 06 Outro
   All text and photos live in src/data/aboutMe.js.
   ========================================================================== */

/* A photo, or a quiet placeholder that shows where a photo goes. */
function Photo({ photo, className = '' }) {
  if (photo?.src) {
    return (
      <div className={`ph ${className}`}>
        <img src={photo.src} alt={photo.alt || ''} loading="lazy" draggable="false" />
      </div>
    );
  }
  return (
    <div className={`ph ph--empty ${className}`} role="img" aria-label={`Photo placeholder: ${photo?.label || 'photo'}`}>
      <span className="ph__label">{photo?.label}</span>
      <span className="ph__hint">Photo coming soon</span>
    </div>
  );
}

const scrollToY = (y) => {
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(y, { duration: 1.2 });
  else window.scrollTo({ top: y, behavior: 'smooth' });
};

/* ---------- 01 · Photos tucked inside the headline ---------- */
function Intro() {
  const root = useRef(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap
          .timeline({ defaults: { ease: 'expo.out' } })
          .from('.ab-intro__line > span', { yPercent: 110, duration: 1.1, stagger: 0.09 }, 0.1)
          .from('.ab-pill', { width: 0, duration: 1.3, stagger: 0.15, ease: 'expo.inOut' }, 0.45)
          .from('.ab-pill img', { scale: 1.6, duration: 1.6, stagger: 0.15 }, 0.45)
          .from('.ab-intro__foot > *', { y: 24, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.8);
        /* the headline drifts apart as you scroll away */
        gsap.to('.ab-intro__line--a', { xPercent: -6, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.ab-intro__line--c', { xPercent: 6, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } });
      });
    },
    { scope: root }
  );
  const [a, b] = INTRO.photos;
  return (
    <section className="ab-intro" ref={root} aria-labelledby="ab-title">
      <div className="container ab-intro__inner">
        <p className="eyebrow">{INTRO.eyebrow}</p>
        <h1 className="display ab-intro__title" id="ab-title">
          <span className="ab-intro__line ab-intro__line--a">
            <span>So, who am <span className="ab-pill"><img src={a.src} alt={a.alt} /></span></span>
          </span>
          <span className="ab-intro__line ab-intro__line--b"><span>I when I’m</span></span>
          <span className="ab-intro__line ab-intro__line--c">
            <span><span className="ab-pill ab-pill--b"><img src={b.src} alt={b.alt} /></span> <em className="accent">{INTRO.headline.accent}</em></span>
          </span>
        </h1>
        <div className="ab-intro__foot">
          <p className="lead">{INTRO.lead}</p>
          <p className="ab-intro__note">{INTRO.note}</p>
          <a className="ab-intro__cue" href="#places">
            <span>Read my story</span>
            <span className="ab-intro__cue-dot" aria-hidden="true"><Arrow dir="↓" /></span>
          </a>
        </div>
      </div>
    </section>
  );
}

/* ---------- 02 · The places that made me — one scene per chapter ---------- */
const STICKY_MQ = '(min-width: 900px) and (prefers-reduced-motion: no-preference)';
function Places() {
  const root = useRef(null);
  const [active, setActive] = useState(0);
  const n = CHAPTERS.length;
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(STICKY_MQ, () => {
        ScrollTrigger.create({
          trigger: root.current,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (s) => setActive(Math.min(n - 1, Math.floor(s.progress * n))),
        });
      });
    },
    { scope: root }
  );
  const go = (i) => {
    const el = root.current;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(top + ((el.offsetHeight - window.innerHeight) * (i + 0.5)) / n);
  };
  return (
    <section className="ab-places" id="places" ref={root} style={{ '--n': n }} aria-labelledby="places-title">
      <div className="ab-places__stage">
        <div className="container ab-places__head">
          <p className="eyebrow">Chapter by chapter</p>
          <h2 className="display ab-places__title" id="places-title">The places that <em className="accent">made me.</em></h2>
        </div>
        <div className="ab-scenes">
          {CHAPTERS.map((c, i) => (
            <article className={`ab-scene${i === active ? ' is-active' : ''}`} key={c.title}>
              <span className="ab-scene__word" aria-hidden="true">{c.word}</span>
              <div className="container ab-scene__grid">
                <div className="ab-scene__copy">
                  <span className="ab-scene__count">Chapter {pad(i + 1)} <i>/ {pad(n)}</i></span>
                  <span className="ab-scene__tag">{c.tag}</span>
                  <h3 className="display ab-scene__title">{c.title}</h3>
                  <p className="ab-scene__text">{c.text}</p>
                </div>
                <div className={`ab-scene__photos ab-scene__photos--${c.photos.length}`}>
                  {c.photos.map((ph, j) => <Photo photo={ph} className="ab-scene__shot" key={j} />)}
                </div>
              </div>
            </article>
          ))}
        </div>
        <nav className="container ab-places__rail" aria-label="Chapters">
          {CHAPTERS.map((c, i) => (
            <button type="button" key={c.title} className={`ab-rail__item${i === active ? ' is-active' : ''}${i < active ? ' is-done' : ''}`} onClick={() => go(i)}>
              <span className="ab-rail__bar" aria-hidden="true" />
              <span className="ab-rail__label">{pad(i + 1)} · {c.tag}</span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}

/* ---------- 03 · Things I love — one long sentence that lights up as you read ---------- */
function Loves() {
  const root = useRef(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const st = { trigger: '.ab-lovetext', start: 'top 75%', end: 'bottom 55%', scrub: 0.6 };
        gsap.fromTo('.ab-lovetext__item', { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: 1, scrollTrigger: st });
        gsap.from('.ab-lovetext__sep', { rotate: -180, scale: 0, ease: 'none', stagger: 1, scrollTrigger: { ...st } });
      });
    },
    { scope: root }
  );
  return (
    <section className="section ab-section ab-lovesec" ref={root} aria-labelledby="loves-title">
      <div className="container">
        <div className="ab-lovesec__head">
          <p className="eyebrow">Things I love</p>
          <h2 className="ab-lovesec__title" id="loves-title">A collection of random things that make me <em className="accent">happy</em></h2>
        </div>
        <p className="display ab-lovetext">
          {LOVES.map((text, i) => (
            <span key={text}>
              <span className="ab-lovetext__item">{text}</span>
              {i < LOVES.length - 1 && <span className="ab-lovetext__sep" aria-hidden="true">✦</span>}{' '}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

/* ---------- Me, in motion — a pill-sized video that grows to fill the screen ---------- */
function MeInMotion() {
  const root = useRef(null);
  const frameRef = useRef(null);
  const videoRef = useRef(null);
  const [missing, setMissing] = useState(false);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(STICKY_MQ, () => {
        const frame = frameRef.current;
        const start = { w: frame.offsetWidth, h: frame.offsetHeight };
        const end = () => {
          const pad = 24;
          if (VIDEO.portrait) {
            const h = window.innerHeight - pad * 2;
            return { w: Math.min(h * (9 / 16), window.innerWidth - pad * 2), h };
          }
          return { w: window.innerWidth - pad * 2, h: window.innerHeight - pad * 2 };
        };
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true },
        });
        tl.fromTo(frame,
          { width: start.w, height: start.h, borderRadius: start.h / 2 },
          { width: () => end().w, height: () => end().h, borderRadius: 18, duration: 1 }, 0)
          .to('.ab-motion__half--l', { x: () => -(end().w - start.w) / 2, duration: 1 }, 0)
          .to('.ab-motion__half--r', { x: () => (end().w - start.w) / 2, duration: 1 }, 0)
          .to('.ab-motion__ui', { opacity: 1, y: 0, duration: 0.25 }, 0.8)
          .to('.ab-motion__cue', { opacity: 0, duration: 0.12 }, 0);
        /* hero entrance: the words rise, then the pill opens up */
        gsap.timeline({ delay: 0.15 })
          .from('.ab-motion__half', { yPercent: 110, opacity: 0, duration: 1.1, stagger: 0.1, ease: 'expo.out' }, 0)
          .fromTo(frame, { clipPath: 'inset(0% 50% 0% 50% round 999px)' }, { clipPath: 'inset(0% 0% 0% 0% round 999px)', duration: 1.2, ease: 'expo.inOut', clearProps: 'clipPath' }, 0.35)
          .from('.ab-motion__cue', { opacity: 0, y: 12, duration: 0.8 }, 1);
        if (!VIDEO.portrait) tl.to('.ab-motion__half', { opacity: 0, duration: 0.4 }, 0.5);
      });
    },
    { scope: root }
  );

  /* One small "player" for both sources: a YouTube embed or your own mp4. */
  const yt = VIDEO.youtube;
  /* desktop: the cinematic version with our own buttons. Phones block muted
     YouTube autoplay, so there they get YouTube's normal tap-to-play player. */
  const [cinematic] = useState(() => window.matchMedia(STICKY_MQ).matches);
  const ytNative = yt && !cinematic;
  const iframeRef = useRef(null);
  const [near, setNear] = useState(false); /* load YouTube only when the section is close */
  const [ready, setReady] = useState(false); /* hide YouTube's loading screen behind the poster */
  const command = (func) => {
    if (yt) iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');
    else {
      const v = videoRef.current;
      if (!v) return;
      if (func === 'playVideo') v.play().catch(() => {});
      if (func === 'pauseVideo') v.pause();
      if (func === 'mute') v.muted = true;
      if (func === 'unMute') v.muted = false;
    }
  };

  /* play only while the section is on screen (muted autoplay is allowed by browsers) */
  useEffect(() => {
    if (missing || ytNative) { if (ytNative) setNear(true); return undefined; }
    const reduce = !window.matchMedia(MOTION_OK).matches;
    const loader = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: '400px 0px' });
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !reduce) { command('playVideo'); if (yt) setPlaying(true); }
      else if (!e.isIntersecting) { command('pauseVideo'); if (yt) setPlaying(false); }
    }, { threshold: 0.2 });
    loader.observe(root.current);
    io.observe(root.current);
    return () => { loader.disconnect(); io.disconnect(); };
  }, [missing]); // eslint-disable-line react-hooks/exhaustive-deps

  /* YouTube reports its state by postMessage: reveal the video only once it has
     been playing a moment, so its start-up title and buttons never show. */
  useEffect(() => {
    if (!yt || ytNative) return undefined;
    let t;
    const onMsg = (e) => {
      if (!/youtube(-nocookie)?\.com$/.test(new URL(e.origin).hostname)) return;
      let data;
      try { data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      const state = data?.info?.playerState ?? (data?.event === 'onStateChange' ? data.info : undefined);
      if (state === 1 && !t) t = setTimeout(() => setReady(true), 2800);
    };
    window.addEventListener('message', onMsg);
    return () => { window.removeEventListener('message', onMsg); clearTimeout(t); };
  }, [yt, ytNative]);

  const toggleSound = () => {
    const next = !muted;
    command(next ? 'mute' : 'unMute');
    if (!next) { command('playVideo'); setPlaying(true); }
    setMuted(next);
  };
  const togglePlay = () => {
    command(playing ? 'pauseVideo' : 'playVideo');
    if (yt) setPlaying(!playing);
  };

  const ytSrc = yt
    ? `https://www.youtube-nocookie.com/embed/${yt}${ytNative ? '?autoplay=0&controls=1' : '?autoplay=1&mute=1&controls=0'}&loop=1&playlist=${yt}&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&enablejsapi=1`
    : null;

  return (
    <section className={`ab-motion${VIDEO.portrait ? ' ab-motion--portrait' : ''}${ytNative ? ' ab-motion--native' : ''}`} ref={root} aria-labelledby="motion-title">
      <div className="ab-motion__stage">
        <h2 className="display ab-motion__title" id="motion-title">
          <span className="ab-motion__half ab-motion__half--l">{VIDEO.title.left}</span>
          <span className="ab-motion__gap" aria-hidden="true" />
          <span className="ab-motion__half ab-motion__half--r"><em className="accent">{VIDEO.title.right}</em></span>
        </h2>
        <a className="ab-motion__cue" href="#ab-title" aria-hidden="true" tabIndex={-1}>Scroll to press play on me</a>
        <div className="ab-motion__frame" ref={frameRef}>
          {yt ? (
            <>
              {near && (
                <iframe
                  ref={iframeRef}
                  className="ab-motion__yt"
                  src={ytSrc}
                  title={`Video: ${VIDEO.title.left} ${VIDEO.title.right}`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  tabIndex={ytNative ? 0 : -1}
                  onLoad={(e) => e.currentTarget.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'about-video', channel: 'widget' }), '*')}
                />
              )}
              {!ytNative && <img className={`ab-motion__poster${ready ? ' is-hidden' : ''}`} src={VIDEO.poster} alt="" aria-hidden="true" />}
            </>
          ) : missing ? (
            <div className="ph ph--empty ab-motion__empty" role="img" aria-label="Video placeholder">
              <span className="ph__label">Video</span>
              <span className="ph__hint">Coming soon</span>
            </div>
          ) : (
            <video
              ref={videoRef}
              src={VIDEO.src}
              poster={VIDEO.poster}
              muted
              loop
              playsInline
              preload="metadata"
              onError={() => setMissing(true)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
            />
          )}
          {!missing && !ytNative && (
            <div className="ab-motion__ui">
              <p className="ab-motion__caption">{VIDEO.caption}</p>
              <div className="ab-motion__btns">
                <button type="button" className="ab-motion__btn" onClick={togglePlay} aria-label={playing ? 'Pause video' : 'Play video'}>
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button type="button" className="ab-motion__btn ab-motion__btn--sound" onClick={toggleSound} aria-pressed={!muted}>
                  <span className={`ab-motion__eq${!muted && playing ? ' is-on' : ''}`} aria-hidden="true"><i /><i /><i /></span>
                  {muted ? 'Sound on' : 'Sound off'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- 04 · My camera roll — a deck of photos you swipe through ---------- */
function CameraRoll() {
  const [order, setOrder] = useState(() => CAMERA_ROLL.map((_, i) => i));
  const [leaving, setLeaving] = useState(0); /* -1 left, 1 right, 0 none */
  const drag = useRef(null);
  const topRef = useRef(null);
  const total = CAMERA_ROLL.length;
  const current = CAMERA_ROLL[order[0]];

  const next = (dir = 1) => { if (!leaving) setLeaving(dir); };
  const prev = () => { if (!leaving) setOrder((o) => [o[o.length - 1], ...o.slice(0, -1)]); };
  const finishLeave = () => {
    topRef.current?.style.removeProperty('--from');
    setOrder((o) => [...o.slice(1), o[0]]);
    setLeaving(0);
  };

  /* autoplay: the front photo flies off every few seconds while the deck is on
     screen; hovering, dragging or using the arrows pauses it for a moment */
  const deckRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [hold, setHold] = useState(false);
  const [lastTouch, setLastTouch] = useState(0);
  useEffect(() => {
    const el = deckRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!inView || hold || leaving || !window.matchMedia(MOTION_OK).matches) return undefined;
    const wait = Date.now() - lastTouch < 6000 ? 6000 : 2800;
    const t = setTimeout(() => setLeaving(1), wait);
    return () => clearTimeout(t);
  }, [inView, hold, leaving, order, lastTouch]);
  const touched = () => setLastTouch(Date.now());

  const onDown = (e) => {
    if (leaving) return;
    touched();
    drag.current = { x: e.clientX, dx: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add('is-dragging');
  };
  const onMove = (e) => {
    if (!drag.current) return;
    drag.current.dx = e.clientX - drag.current.x;
    const el = topRef.current;
    if (el) el.style.transform = `translateX(${drag.current.dx}px) rotate(${drag.current.dx / 18}deg)`;
  };
  const onUp = () => {
    if (!drag.current) return;
    const { dx } = drag.current;
    drag.current = null;
    const el = topRef.current;
    if (!el) return;
    el.classList.remove('is-dragging');
    el.style.transform = '';
    if (Math.abs(dx) > 90) {
      el.style.setProperty('--from', `${dx}px`);
      next(dx > 0 ? 1 : -1);
    }
  };

  return (
    <section className="section ab-section ab-rollsec" id="camera-roll" aria-labelledby="roll-title">
      <div className="container ab-rollsec__grid">
        <div className="ab-rollsec__copy">
          <p className="eyebrow">My camera roll</p>
          <h2 className="display ab-h2" id="roll-title">Swipe through <em className="accent">my camera roll.</em></h2>
          <p className="ab-rollsec__text">Not a photography portfolio. Just the little things I didn’t want to forget.</p>
          <div className="ab-rollsec__now" aria-live="polite">
            <span className="ab-rollsec__num">{pad(order[0] + 1)}</span>
            <span className="ab-rollsec__of">/ {pad(total)}</span>
            <span className="ab-rollsec__label">{current.alt || current.label}</span>
          </div>
          <div className="ab-rollsec__ctrl">
            <button type="button" className="icon-btn" onClick={() => { touched(); prev(); }} aria-label="Previous photo">←</button>
            <button type="button" className="icon-btn" onClick={() => { touched(); next(1); }} aria-label="Next photo">→</button>
            <span className="ab-rollsec__hint">Plays by itself · hover to pause · drag or use the arrows</span>
          </div>
        </div>
        <div
          className="ab-deck"
          ref={deckRef}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHold(true)}
          onPointerLeave={() => setHold(false)}
          onFocus={() => setHold(true)}
          onBlur={() => setHold(false)}
          tabIndex={0}
          role="group"
          aria-roledescription="photo deck"
          aria-label="Camera roll"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') { e.preventDefault(); touched(); next(1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); touched(); prev(); }
          }}
        >
          {CAMERA_ROLL.map((ph, idx) => {
            const depth = order.indexOf(idx);
            const isTop = depth === 0;
            return (
              <div
                key={idx}
                ref={isTop ? topRef : undefined}
                className={`ab-deck__card${isTop ? ' is-top' : ''}${isTop && leaving ? ' is-leaving' : ''}`}
                style={{ '--d': depth, '--dir': leaving || 1, zIndex: total - depth }}
                aria-hidden={!isTop}
                onPointerDown={isTop ? onDown : undefined}
                onPointerMove={isTop ? onMove : undefined}
                onPointerUp={isTop ? onUp : undefined}
                onPointerCancel={isTop ? onUp : undefined}
                onAnimationEnd={isTop && leaving ? finishLeave : undefined}
              >
                <Photo photo={ph} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- 05 · A few things about me — story-style slides ---------- */
const STORY_MS = 4800;
function Facts() {
  const root = useRef(null);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [inView, setInView] = useState(false);
  const n = FACTS.length;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.5 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  const go = (k) => setI(((k % n) + n) % n);
  const running = inView && !paused && !hover;

  return (
    <section className="section ab-section ab-story" ref={root} aria-labelledby="facts-title" style={{ '--story-ms': `${STORY_MS}ms` }}>
      <div className="container">
        <div className="ab-story__head">
          <p className="eyebrow" id="facts-title">A few things about me</p>
          <button type="button" className="ab-story__pause" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
            {paused ? 'Play' : 'Pause'}
          </button>
        </div>
        <div className="ab-story__bars" aria-hidden="true">
          {FACTS.map((f, k) => (
            <span className={`ab-story__bar${k < i ? ' is-done' : ''}`} key={f}>
              {k === i && (
                <i
                  key={i}
                  style={{ animationPlayState: running ? 'running' : 'paused' }}
                  onAnimationEnd={() => go(i + 1)}
                />
              )}
            </span>
          ))}
        </div>
        <div className="ab-story__stage" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
          <span className="ab-story__num" aria-hidden="true">{pad(i + 1)}</span>
          <p className="ab-story__text" key={i} aria-live="polite">{FACTS[i]}</p>
          <button type="button" className="ab-story__tap ab-story__tap--prev" onClick={() => go(i - 1)} aria-label="Previous fact" />
          <button type="button" className="ab-story__tap ab-story__tap--next" onClick={() => go(i + 1)} aria-label="Next fact" />
        </div>
      </div>
    </section>
  );
}

/* ---------- 06 · Still figuring it out ---------- */
function Outro() {
  const root = useRef(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo('.ab-outro__title', { scale: 0.72, opacity: 0.2 }, {
          scale: 1, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'top 25%', scrub: 0.6 },
        });
        gsap.fromTo('.ab-outro__line', { scaleX: 0 }, {
          scaleX: 1, ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top 70%', end: 'top 20%', scrub: 0.6 },
        });
      });
    },
    { scope: root }
  );
  return (
    <section className="section ab-section ab-outro" ref={root} aria-labelledby="outro-title">
      <div className="container ab-outro__inner">
        <h2 className="display ab-outro__title" id="outro-title">
          {OUTRO.headline.before} <em className="accent">{OUTRO.headline.accent}</em>
        </h2>
        <span className="ab-outro__line" aria-hidden="true" />
        <div className="ab-outro__foot">
          <p className="ab-outro__text">{OUTRO.text}</p>
          <div className="btn-row">
            <Link className="btn btn--pink" to="/contact">Say hi <Arrow /></Link>
            <Link className="btn btn--ghost" to="/projects">See my work</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function About() {
  useTitle('About');
  /* images change the page height as they load: re-measure scroll triggers */
  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 600);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <MeInMotion />
      <Intro />
      <Places />
      <Loves />
      <CameraRoll />
      <Facts />
      <Outro />
    </>
  );
}
