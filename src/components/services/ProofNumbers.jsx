import { useRef } from 'react';
import { gsap, useGSAP, MOTION_OK } from '../../lib/gsap.js';
import { deviceFor } from '../DeviceFrame.jsx';

/* "Not just good looks." — real numbers counted from the projects in the
   database (they update by themselves as projects are added). */
const WHY = [
  'Purpose behind every detail',
  'Creativity balanced with function',
  'A fresh perspective for every project',
  'Care from concept to completion',
];

export default function ProofNumbers({ projects = [] }) {
  const root = useRef(null);
  const distinct = (list) => new Set(list.filter(Boolean).map((x) => String(x).trim().toLowerCase())).size;
  const stats = [
    { value: projects.length, label: 'projects in my portfolio' },
    { value: distinct(projects.map((p) => p.category)), label: 'creative fields' },
    { value: projects.filter((p) => p.liveUrl).length, label: 'websites live online' },
    { value: distinct(projects.map(deviceFor)), label: 'kinds of screens designed for' },
  ].filter((s) => s.value > 0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.utils.toArray('.pn__value').forEach((el) => {
          const end = Number(el.dataset.value);
          const counter = { v: 0 };
          gsap.to(counter, {
            v: end,
            duration: 1.6,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 85%' },
            onUpdate: () => { el.textContent = Math.round(counter.v); },
          });
        });
        gsap.from('.pn__stat', { y: 40, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.pn__stats', start: 'top 85%' } });
      });
    },
    { scope: root, dependencies: [projects.length] }
  );

  return (
    <section className="section pn" ref={root} aria-labelledby="why-title">
      <div className="container">
        <div className="pn__head">
          <p className="eyebrow">Why work with me</p>
          <h2 className="display pn__title" id="why-title">Not just <em className="accent">good</em> looks.</h2>
        </div>
        {stats.length > 0 && (
          <ul className="pn__stats">
            {stats.map((s) => (
              <li className="pn__stat" key={s.label}>
                <span className="pn__value" data-value={s.value}>{s.value}</span>
                <span className="pn__label">{s.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="pn__ticker" aria-label={WHY.join('. ')}>
        {[0, 1].map((k) => (
          <div className="pn__track" key={k} aria-hidden="true">
            {WHY.map((w) => (
              <span key={w}>{w}<i>✦</i></span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
