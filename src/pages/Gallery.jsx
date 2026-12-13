import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitle } from '../hooks/useTitle.js';
import { useProjects } from '../hooks/useProjects.js';
import { pad } from '../lib/utils.js';
import { Arrow, ErrorState, State } from '../components/ui.jsx';
import ImageTrail from '../components/gallery/ImageTrail.jsx';
import DomeGallery from '../components/gallery/DomeGallery.jsx';
import Lightbox from '../components/gallery/Lightbox.jsx';
import marcoDesktop from '../assets/services/process-desktop.jpg';
import marcoPhone from '../assets/services/process-phone.jpg';
import '../styles/pages/gallery.css';

/* ==========================================================================
   Gallery — every image from your projects in one place.
   The images come from Supabase (each project's cover, hero image and
   gallery), so a new project image appears here by itself. EXTRA adds
   local images that belong to a project (by its slug).
   Order: projects take turns, so one project's images don't bunch up.
   ========================================================================== */
const EXTRA = [
  { slug: 'il-milione', src: marcoDesktop },
  { slug: 'il-milione', src: marcoPhone },
];

function buildFrames(projects) {
  const seen = new Set();
  const groups = projects.map((p) => {
    const srcs = [p.cover, p.heroImage, ...p.gallery.filter((g) => g.kind === 'final' || g.kind === 'styleframe').map((g) => g.src), ...EXTRA.filter((e) => e.slug === p.slug).map((e) => e.src)];
    return srcs.filter((src) => src && !seen.has(src) && seen.add(src)).map((src) => ({ src, project: p }));
  }).filter((g) => g.length);
  const out = [];
  for (let round = 0; groups.some((g) => g[round]); round += 1) {
    groups.forEach((g) => g[round] && out.push(g[round]));
  }
  return out.map(({ src, project }, i) => ({
    id: `f${i}`,
    src,
    project,
    title: project.title,
    category: project.category,
  }));
}

export default function Gallery() {
  useTitle('Gallery');
  const { projects, loading, error, retry } = useProjects();
  const frames = useMemo(() => buildFrames(projects), [projects]);
  const projectCount = new Set(frames.map((f) => f.project.slug)).size;
  const [box, setBox] = useState({ list: [], index: null });
  const nowShowing = useRef(null);

  const openFromDome = useCallback((n) => setBox({ list: frames, index: n }), [frames]);
  const onShow = useCallback((f) => {
    if (nowShowing.current) nowShowing.current.textContent = `${f.title} · ${f.category || 'Project'}`;
  }, []);

  const ready = !loading && !error && frames.length > 0;

  return (
    <>
      {/* Hero: images fall out of your cursor */}
      <section className="gh" aria-labelledby="gallery-title">
        {ready && <ImageTrail frames={frames} onShow={onShow} />}
        <div className="container gh__copy">
          <p className="eyebrow load-in" style={{ '--i': 0 }}>Gallery</p>
          <h1 id="gallery-title" className="display gh__title load-in" style={{ '--i': 1 }}>
            <span className="gh__line">Look</span>
            <span className="gh__line gh__line--2"><em className="accent">closer.</em></span>
          </h1>
          <p className="lead gh__lead load-in" style={{ '--i': 2 }}>
            Screens, brands, games and worlds. Every image from my projects, in one place.
          </p>
        </div>
        <div className="container gh__meta load-in" style={{ '--i': 3 }}>
          <p className="gh__stat"><b>{pad(frames.length)}</b> frames<span aria-hidden="true">✦</span><b>{pad(projectCount)}</b> projects</p>
          <p className="gh__now" aria-hidden="true">
            <span className="gh__dot" />
            <span ref={nowShowing}>Move your cursor</span>
          </p>
          <a className="gh__cue" href="#dome">Scroll to spin <span aria-hidden="true">↓</span></a>
        </div>
      </section>

      {error && <div className="container section"><ErrorState onRetry={retry} title="Couldn’t load the gallery" /></div>}
      {!loading && !error && !frames.length && (
        <div className="container section"><State icon="✦" title="The gallery is warming up" text="Images will show here as soon as projects have them." /></div>
      )}

      {/* The dome: drag to spin, click to open */}
      {ready && (
        <section className="section gd" id="dome" aria-labelledby="dome-title">
          <div className="container gd__head">
            <h2 id="dome-title" className="display h2">Spin the <em className="accent">archive.</em></h2>
            <p className="gd__hint">Drag to spin <span aria-hidden="true">↻</span> Click a frame to open it</p>
          </div>
          <DomeGallery frames={frames} onOpen={openFromDome} />
        </section>
      )}

      {/* Closing */}
      <section className="section ge">
        <div className="container ge__in">
          <p className="eyebrow">Behind every frame</p>
          <h2 className="display ge__title">There’s a <em className="accent">story.</em></h2>
          <p className="lead">Each image comes from a real project, with its process, decisions and results.</p>
          <div className="btn-row">
            <Link className="btn btn--pink" to="/projects">Read the projects <Arrow /></Link>
            <Link className="btn btn--ghost" to="/contact">Start a project</Link>
          </div>
        </div>
      </section>

      <Lightbox
        list={box.list}
        index={box.index}
        onIndex={(i) => setBox((b) => ({ ...b, index: i }))}
        onClose={() => setBox((b) => ({ ...b, index: null }))}
      />
    </>
  );
}
