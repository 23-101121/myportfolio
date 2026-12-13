import { useRef } from 'react';
import { gsap, useGSAP, MOTION_OK } from '../../lib/gsap.js';
import { WORK_DEVICES } from '../../assets/work/index.js';
import { Arrow } from '../ui.jsx';

/* ==========================================================================
   Projects hero — "All my work & play" with real screens floating around it,
   each in a different device (laptop, car dashboard, TV, phone, watch).
   Load: the devices burst out from the centre. Scroll: they fly back into
   the centre and merge, leading into the one shape-changing screen below.
   Layers per device so nothing fights:
   .wh-dev (load) > __scroll (scroll merge) > __mouse (mouse) > __float (float)
   Images live in src/assets/work/index.js.
   ========================================================================== */

/* offset (px) from a device's centre to the centre of the hero */
const toCentre = (el, hero) => {
  const r = el.getBoundingClientRect();
  const h = hero.getBoundingClientRect();
  return { x: h.left + h.width / 2 - (r.left + r.width / 2), y: h.top + h.height / 2 - (r.top + r.height / 2) };
};

export default function WorkHero() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const hero = root.current;
        const devs = gsap.utils.toArray('.wh-dev');

        /* Load: title rises, devices burst out from the centre. */
        const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        tl.from('.wh-line > span', { yPercent: 115, duration: 1.1, stagger: 0.12 }, 0.15)
          .from('.wh-sub', { opacity: 0, y: 20, duration: 0.8, stagger: 0.08 }, 0.6)
          .from('.wh-glow', { scale: 0.4, opacity: 0, duration: 2, ease: 'power2.out' }, 0);
        devs.forEach((d, i) => {
          const c = toCentre(d, hero);
          tl.from(d, { x: c.x * 0.9, y: c.y * 0.9, scale: 0.3, rotation: 0, opacity: 0, duration: 1.6 }, 0.25 + i * 0.07);
        });

        /* Gentle float, each on its own rhythm. */
        gsap.utils.toArray('.wh-dev__float').forEach((el, i) => {
          gsap.to(el, { y: -10 - (i % 3) * 5, rotation: i % 2 ? 1.2 : -1.2, duration: 3.2 + i * 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.6 + i * 0.2 });
        });

        /* Scroll: every device flies back into the centre and merges. */
        const merge = gsap.timeline({
          defaults: { ease: 'power2.in' },
          scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true },
        });
        gsap.utils.toArray('.wh-dev__scroll').forEach((el) => {
          merge.to(el, {
            x: () => toCentre(el, hero).x,
            y: () => toCentre(el, hero).y + window.innerHeight * 0.35,
            scale: 0.25,
            rotation: () => -parseFloat(getComputedStyle(el.closest('.wh-dev')).rotate) || 0,
            opacity: 0,
          }, 0);
        });
        merge.to('.wh-content', { y: () => window.innerHeight * 0.18, scale: 0.92, opacity: 0, ease: 'none' }, 0)
          .to('.wh-glow', { scale: 0.5, y: () => window.innerHeight * 0.3, ease: 'none' }, 0);

        /* Mouse parallax (mouse only). */
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
          const layers = gsap.utils.toArray('.wh-dev__mouse').map((el) => ({
            x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }),
            y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3' }),
            depth: Number(el.dataset.depth) || 24,
          }));
          const onMove = (e) => {
            const nx = e.clientX / window.innerWidth - 0.5;
            const ny = e.clientY / window.innerHeight - 0.5;
            layers.forEach((l) => { l.x(nx * l.depth); l.y(ny * l.depth); });
          };
          window.addEventListener('pointermove', onMove);
          return () => window.removeEventListener('pointermove', onMove);
        }
        return undefined;
      });
    },
    { scope: root }
  );

  return (
    <section className="wh" ref={root}>
      <div className="wh-glow" aria-hidden="true" />

      {WORK_DEVICES.map((d) => (
        <div className={`wh-dev wh-dev--${d.kind}`} key={d.kind} aria-hidden="true">
          <div className="wh-dev__scroll">
            <div className="wh-dev__mouse" data-depth={d.depth}>
              <div className="wh-dev__float">
                <div className="wh-dev__frame">
                  <img src={d.src} alt="" draggable="false" style={d.pos ? { objectPosition: d.pos } : undefined} />
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="wh-content">
        <p className="eyebrow wh-sub">Portfolio</p>
        <h1 className="display wh-title">
          <span className="wh-line"><span>All my</span></span>
          <span className="wh-line wh-line--accent"><span><em className="accent">work &amp;</em></span></span>
          <span className="wh-line"><span>play</span></span>
        </h1>
        <p className="wh-sub wh-lead">Screens, systems, brands and experiments, designed for every shape of screen.</p>
        <a className="btn btn--pink wh-sub" href="#choose">Choose a category <Arrow dir="↓" /></a>
      </div>
    </section>
  );
}
