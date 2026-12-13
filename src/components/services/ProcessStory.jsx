import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap, useGSAP, ScrollTrigger } from '../../lib/gsap.js';
import { getLenis } from '../../lib/smoothScroll.js';
import { pad, projectPath } from '../../lib/utils.js';
import desktopShot from '../../assets/services/process-desktop.jpg';
import phoneShot from '../../assets/services/process-phone.jpg';

/* "From first thought to final form": one screen that changes as you scroll —
   research notes → a direction board → wireframe filling in with the real
   design → the live site. Shown: your live Marco Polo site (screenshots in
   src/assets/services/ — swap them for any other project you like). */
const SHOWCASE = { slug: 'il-milione', title: 'Marco Polo', url: 'marcopolo.gannafares.com' };
const STEPS = [
  { title: 'Discover', text: 'Understanding the goals, the audience and the problem.', url: 'research-notes' },
  { title: 'Define', text: 'Turning insights into a clear direction and strategy.', url: 'direction-board' },
  { title: 'Design', text: 'Shaping ideas into flows, screens and visual systems.', url: 'design-v3' },
  { title: 'Deliver', text: 'Building, testing and refining until it feels right.', url: SHOWCASE.url },
];
const NOTES = [
  ['Who is it for?', 12, 18], ['What’s the goal?', 58, 12], ['What’s not working?', 8, 62],
  ['Competitors', 64, 70], ['User interviews', 36, 40], ['Must-haves', 70, 40], ['Tone of voice', 24, 82],
];
const STICKY_MQ = '(min-width: 900px) and (prefers-reduced-motion: no-preference)';

export default function ProcessStory({ projects = [] }) {
  const root = useRef(null);
  const stageRef = useRef(null);
  const [step, setStep] = useState(0);
  const [sticky, setSticky] = useState(false);

  const project = useMemo(() => projects.find((p) => p.slug === SHOWCASE.slug), [projects]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(STICKY_MQ, () => {
        setSticky(true);
        const n = STEPS.length;
        ScrollTrigger.create({
          trigger: root.current,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (s) => {
            const x = s.progress * n;
            const i = Math.min(n - 1, Math.floor(x));
            setStep(i);
            /* progress inside the current step (drives the design "filling in") */
            stageRef.current?.style.setProperty('--lp', String(Math.min(1, (x - i) * 1.6)));
          },
        });
        return () => setSticky(false);
      });
    },
    { scope: root }
  );

  const go = (i) => {
    if (!sticky) { setStep(i); return; }
    const el = root.current;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const y = top + ((el.offsetHeight - window.innerHeight) * (i + 0.45)) / STEPS.length;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  return (
    <section className="pst" ref={root} style={{ '--n': STEPS.length }} aria-labelledby="process-title">
      <div className="pst__stage" ref={stageRef} data-step={step}>
        <div className="container pst__grid">
          <div className="pst__copy">
            <p className="eyebrow">The way I work</p>
            <h2 className="display pst__title" id="process-title">From first <em className="accent">thought</em> to final form.</h2>
            <ol className="pst__steps">
              {STEPS.map((s, i) => (
                <li key={s.title} className={`pst__step${i === step ? ' is-active' : ''}${i < step ? ' is-done' : ''}`}>
                  <button type="button" onClick={() => go(i)} aria-current={i === step ? 'step' : undefined}>
                    <span className="pst__num">{pad(i + 1)}</span>
                    <span className="pst__name">{s.title}</span>
                  </button>
                  <p className="pst__text">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="pst__visual">
            <div className="pst__browser" aria-hidden="true">
              <div className="pst__bar">
                <i /><i /><i />
                <span className="pst__url" key={step}>{step === 3 && <b>●</b>}{STEPS[step].url}</span>
              </div>
              <div className="pst__screen">
                {/* 1 · Discover — questions and notes everywhere */}
                <div className="pst__layer pst__discover">
                  <span className="pst__q">?</span>
                  {NOTES.map(([t, x, y], k) => (
                    <span className="pst__note" key={t} style={{ left: `${x}%`, top: `${y}%`, '--k': k }}>{t}</span>
                  ))}
                </div>
                {/* 2 · Define — the direction board */}
                <div className="pst__layer pst__define">
                  <div className="pst__swatches">
                    {[['#F0643C', 'Clay'], ['#13110F', 'Ink'], ['#F2EADC', 'Paper']].map(([c, n]) => (
                      <span key={c} style={{ '--c': c }}><b>{n}</b>{c}</span>
                    ))}
                  </div>
                  <div className="pst__type">
                    <span className="pst__aa">Aa</span>
                    <span className="pst__aa pst__aa--serif">Aa</span>
                  </div>
                  <div className="pst__map">
                    <span className="pst__node pst__node--root">Home</span>
                    <span className="pst__node">Work</span>
                    <span className="pst__node">About</span>
                    <span className="pst__node">Contact</span>
                  </div>
                </div>
                {/* 3 · Design — wireframe, then the real design wipes in */}
                <div className="pst__layer pst__design">
                  <div className="pst__wire">
                    <span className="pst__w pst__w--nav" /><span className="pst__w pst__w--hero" />
                    <span className="pst__w pst__w--line" /><span className="pst__w pst__w--line pst__w--short" />
                    <div className="pst__w-cards"><span /><span /><span /></div>
                  </div>
                  <div className="pst__real"><img src={desktopShot} alt="" /></div>
                </div>
                {/* 4 · Deliver — live, on every screen */}
                <div className="pst__layer pst__deliver">
                  <img src={desktopShot} alt="" />
                  <div className="pst__phone"><img src={phoneShot} alt="" /></div>
                  <div className="pst__checks">
                    {['Responsive', 'Accessible', 'Fast'].map((c, k) => <span key={c} style={{ '--k': k }}>✓ {c}</span>)}
                  </div>
                </div>
              </div>
            </div>
            <p className="pst__credit">
              Shown: {project ? <Link to={projectPath(project)}>{project.title}</Link> : SHOWCASE.title}
              {' · '}<a href={`https://${SHOWCASE.url}/`} target="_blank" rel="noreferrer">visit the live site ↗</a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
