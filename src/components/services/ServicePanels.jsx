import { useState } from 'react';
import { Link } from 'react-router-dom';
import { pad } from '../../lib/utils.js';
import uiuxImage from '../../assets/categories/ui-ux-design.png';
import brandingImage from '../../assets/categories/branding-identity.png';
import webImage from '../../assets/categories/web-development.png';
import motionImage from '../../assets/categories/motion-video.png';

/* Each service = a tall panel. The open one widens and shows the details;
   `cats` are the project categories that count as proof for that service. */
export const SERVICES = [
  {
    title: 'UI/UX Design',
    text: 'I design clean, intuitive digital experiences that balance usability, clarity and visual personality. From research to high-fidelity prototypes.',
    tags: ['User research', 'Wireframes', 'User flows', 'Prototyping', 'Design systems', 'Usability testing'],
    cats: ['UI/UX Design', 'Interfaces & OS', 'Dashboards & Systems'],
    link: 'ui-ux-design',
    image: uiuxImage,
  },
  {
    title: 'Branding & Identity',
    text: 'Logos, type, colour and voice that work together, so your brand looks and feels the same everywhere it shows up.',
    tags: ['Logo design', 'Visual identity', 'Brand guidelines', 'Social kits'],
    cats: ['Branding & Identity'],
    link: 'branding-identity',
    image: brandingImage,
    pos: '22%',
  },
  {
    title: 'Web Development',
    text: 'Responsive, accessible websites built with React, HTML, CSS and JavaScript, connected to real data when you need it.',
    tags: ['React', 'Responsive layouts', 'Supabase', 'Performance'],
    cats: ['Web Development'],
    link: 'web-development',
    image: webImage,
    pos: 'top',
  },
  {
    title: 'Motion & Visual Design',
    text: 'Micro-interactions, animated graphics and visuals that add rhythm and personality without getting in the way.',
    tags: ['After Effects', 'Micro-interactions', 'Illustration', '3D & visuals'],
    cats: ['Motion & Video', '3D & Visuals', 'Digital Art'],
    link: 'motion-video',
    image: motionImage,
    pos: '25%',
  },
];

export default function ServicePanels({ projects = [] }) {
  const [active, setActive] = useState(0);
  return (
    <ul className="sp" role="list">
      {SERVICES.map((s, i) => {
        const open = i === active;
        const count = projects.filter((p) => s.cats.includes(p.category)).length;
        const bodyId = `sp-body-${i}`;
        return (
          <li
            key={s.title}
            className={`sp__panel${open ? ' is-open' : ''}`}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
          >
            <img className="sp__img" src={s.image} alt="" style={{ objectPosition: `center ${s.pos || 'center'}` }} />
            <button type="button" className="sp__head" aria-expanded={open} aria-controls={bodyId} onClick={() => setActive(i)}>
              <span className="sp__num">{pad(i + 1)}</span>
              <span className="sp__vtitle">{s.title}</span>
            </button>
            <div className="sp__body" id={bodyId} aria-hidden={!open}>
              <h3 className="display sp__title">{s.title}</h3>
              <p className="sp__text">{s.text}</p>
              <ul className="sp__tags">{s.tags.map((t) => <li key={t}>{t}</li>)}</ul>
              <div className="sp__foot">
                {count > 0 && <span className="sp__count"><b>{count}</b> {count === 1 ? 'project' : 'projects'} to show for it</span>}
                <Link className="btn btn--pink" to={`/projects?cat=${s.link}#choose`} tabIndex={open ? 0 : -1}>See the work →</Link>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
