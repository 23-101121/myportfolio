import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitle } from '../hooks/useTitle.js';
import { useProjects } from '../hooks/useProjects.js';
import { Arrow } from '../components/ui.jsx';
import { ScrollTrigger } from '../lib/gsap.js';
import { FAQ } from '../data/faq.js';
import portrait from '../assets/about/me/cafe-laptop.jpg';
import '../styles/pages/faq.css';

/* ==========================================================================
   FAQ
   1. "I close the gap": a pinned scene. The two halves of the line slide in
      from the sides, then close over a photo that flicks through my project
      covers.
   2. The questions: a sticky side (label, portrait, "good fit?" button) and
      an accordion. Answers live in src/data/faq.js.
   ========================================================================== */

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - (1 - t) ** 3;
const FLICK_MS = 700;

function GapScene({ images }) {
  const root = useRef(null);
  const left = useRef(null);
  const right = useRef(null);
  const spacer = useRef(null);
  const photo = useRef(null);
  const copy = useRef(null);
  const [shown, setShown] = useState(0);
  const [inView, setInView] = useState(false);

  /* the photo flicks through the covers while the scene is on screen */
  useEffect(() => {
    if (!inView || images.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setShown((i) => (i + 1) % images.length), FLICK_MS);
    return () => clearInterval(id);
  }, [inView, images.length]);

  /* scroll drives the words: slide in (0–35%), then close the gap (45–85%) */
  useEffect(() => {
    const el = root.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const apply = (p) => {
      const font = parseFloat(getComputedStyle(left.current).fontSize);
      const open = photo.current.offsetWidth + font * 0.5;
      const closed = font * 0.24;
      const enter = ease(clamp01(p / 0.35));
      const close = ease(clamp01((p - 0.45) / 0.4));
      const off = (1 - enter) * window.innerWidth * 0.6;
      left.current.style.transform = `translateX(${-off}px)`;
      right.current.style.transform = `translateX(${off}px)`;
      left.current.style.opacity = String(0.2 + enter * 0.8);
      right.current.style.opacity = String(0.2 + enter * 0.8);
      spacer.current.style.width = `${open + (closed - open) * close}px`;
      photo.current.style.transform = `translate(-50%, -50%) scale(${0.72 + enter * 0.28})`;
      photo.current.style.opacity = String(enter);
      copy.current.style.opacity = String(clamp01((p - 0.6) / 0.25));
      copy.current.style.transform = `translateY(${(1 - clamp01((p - 0.6) / 0.25)) * 24}px)`;
    };
    if (reduced) { apply(1); return undefined; }
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => apply(self.progress),
      onToggle: (self) => setInView(self.isActive),
    });
    apply(st.progress);
    const onResize = () => apply(st.progress);
    window.addEventListener('resize', onResize);
    return () => { st.kill(); window.removeEventListener('resize', onResize); };
  }, []);

  return (
    <section className="fq-gap" ref={root} aria-labelledby="fq-gap-title">
      <div className="fq-gap__stage">
        <h2 className="fq-gap__line" id="fq-gap-title">
          <span className="fq-gap__word" ref={left}>I close</span>
          <span className="fq-gap__spacer" ref={spacer} aria-hidden="true" />
          <span className="fq-gap__word" ref={right}>the gap</span>
          <span className="fq-gap__photo" ref={photo} aria-hidden="true">
            {images.map((src, i) => <img key={src} src={src} alt="" className={i === shown ? 'is-on' : ''} loading={i < 3 ? 'eager' : 'lazy'} />)}
          </span>
        </h2>
        <p className="fq-gap__copy" ref={copy}>
          People decide in seconds whether a brand is worth their time. I find what makes yours different,
          then design every screen, logo and detail around it, so they feel it before they read a word.
        </p>
      </div>
    </section>
  );
}

export default function Faq() {
  useTitle('FAQ');
  const { projects } = useProjects();
  const [open, setOpen] = useState(0);
  const images = useMemo(() => projects.filter((p) => p.cover).slice(0, 10).map((p) => p.cover), [projects]);

  return (
    <div className="fq">
      <section className="container fq-intro" aria-labelledby="fq-title">
        <p className="eyebrow load-in">FAQ</p>
        <h1 className="display fq-title load-in" id="fq-title" style={{ '--i': 1 }}>
          Great work often <em className="accent">looks ordinary</em> online.
        </h1>
        <p className="lead fq-intro__lead load-in" style={{ '--i': 2 }}>
          That gap between how good you are and how you look on a screen costs more than clicks. It costs trust.
        </p>
      </section>

      <GapScene images={images} />

      <section className="container fq-main" aria-labelledby="fq-q-title">
        <aside className="fq-side">
          <p className="fq-side__label"><i aria-hidden="true" />FAQ</p>
          <div className="fq-side__card">
            <img src={portrait} alt="Ganna working on a laptop in a café" />
            <p>Wondering if we’d be a good fit?</p>
            <Link className="fq-side__btn" to="/contact">Ask me <Arrow /></Link>
          </div>
        </aside>

        <div className="fq-list">
          <h2 className="display fq-list__title" id="fq-q-title">
            Good to know <em className="accent">before we start.</em>
          </h2>
          <ul className="fq-items">
            {FAQ.map((item, i) => {
              const isOpen = open === i;
              return (
                <li key={item.q} className={`fq-item${isOpen ? ' is-open' : ''}`}>
                  <h3 className="fq-item__h">
                    <button type="button" className="fq-item__q" aria-expanded={isOpen} aria-controls={`fq-a-${i}`} id={`fq-q-${i}`} onClick={() => setOpen(isOpen ? -1 : i)}>
                      <span>{item.q}</span>
                      <i className="fq-item__icon" aria-hidden="true" />
                    </button>
                  </h3>
                  <div className="fq-item__a" id={`fq-a-${i}`} role="region" aria-labelledby={`fq-q-${i}`} inert={isOpen ? undefined : ''}>
                    <div>
                      <p>{item.a}</p>
                      {item.link && <Link className="fq-item__link" to={item.link.to}>{item.link.label} <Arrow /></Link>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
