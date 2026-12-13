import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitle } from '../hooks/useTitle.js';
import { projectPath } from '../lib/utils.js';
import { MOTION_OK } from '../lib/gsap.js';
import { CATEGORIES } from '../components/home/CategoriesScroller.jsx';
import { useProjects } from '../hooks/useProjects.js';
import IrisGallery from '../components/services/IrisGallery.jsx';
import ServicePanels from '../components/services/ServicePanels.jsx';
import ProcessStory from '../components/services/ProcessStory.jsx';
import ProofNumbers from '../components/services/ProofNumbers.jsx';
import BriefBuilder from '../components/services/BriefBuilder.jsx';
import '../styles/pages/services.css';

const PROMISES = ['Built to be remembered', 'Built to perform', 'Made to move', 'Consistent on every screen'];
/* the last word of the headline cycles through these */
const WORDS = ['website', 'brand', 'app', 'dashboard', 'next idea'];

function CyclingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!window.matchMedia(MOTION_OK).matches) return undefined;
    const t = setInterval(() => setI((k) => (k + 1) % WORDS.length), 2200);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="sh-word" aria-hidden="true">
      <em className="accent sh-word__in" key={i}>{WORDS[i]}.</em>
    </span>
  );
}

export default function Services() {
  useTitle('Services');
  const { projects } = useProjects();
  const irisItems = useMemo(() => {
    const cats = CATEGORIES.map((c) => ({ key: c.slug, title: c.title, src: c.image, pos: c.imagePos, to: `/projects?cat=${c.slug}#choose` }));
    const work = projects.filter((p) => p.cover).map((p) => ({ key: p.slug, title: p.title, src: p.cover, to: projectPath(p) }));
    const out = [];
    for (let k = 0; k < Math.max(cats.length, work.length); k += 1) out.push(cats[k], work[k]);
    return out.filter(Boolean);
  }, [projects]);

  return (
    <>
      <section className="services-hero">
        <div className="container services-hero__grid">
          <div className="services-hero__copy">
            <p className="eyebrow load-in" style={{ '--i': 0 }}>Services</p>
            <h1 className="display services-hero__title load-in" style={{ '--i': 1 }} aria-label="What I can do for you">
              <span aria-hidden="true">What I can<br />do for your<br /></span>
              <CyclingWord />
            </h1>
            <p className="lead load-in" style={{ '--i': 2 }}>A mix of design, branding and development services to bring your vision to life.</p>
            <div className="btn-row load-in" style={{ '--i': 3 }}>
              <a className="btn btn--pink" href="#brief">Build your brief ↓</a>
              <Link className="btn btn--ghost" to="/projects">See my work</Link>
            </div>
            <ul className="sh-promises load-in" style={{ '--i': 4 }}>
              {PROMISES.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </div>
          {/* Half-circle iris gallery: your categories + projects that have images */}
          <div className="services-hero__visual load-in" style={{ '--i': 2 }}>
            <IrisGallery items={irisItems} />
            <p className="sh-hint" aria-hidden="true">Drag the ring ↻</p>
          </div>
        </div>
      </section>

      {/* The four services as panels; the open one widens, with real project counts */}
      <section className="section sp-sec" aria-labelledby="services-title">
        <div className="container">
          <div className="sp-sec__head">
            <p className="eyebrow">What I do</p>
            <h2 className="display sp-sec__title" id="services-title">Four ways I can <em className="accent">help.</em></h2>
          </div>
          <ServicePanels projects={projects} />
        </div>
      </section>

      <ProcessStory projects={projects} />
      <ProofNumbers projects={projects} />
      <BriefBuilder />
    </>
  );
}
