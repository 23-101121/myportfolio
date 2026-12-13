import { Link } from 'react-router-dom';
import { getImageUrl } from '../../lib/supabase.js';
import { projectPath } from '../../lib/utils.js';
import { Accent, Arrow } from '../ui.jsx';

/* Pieces shared by the photo and film case studies (CaseStudy.jsx keeps the
   interface layout). Every block hides itself when there's nothing to show. */

/* Case-study sections may carry an image: { title, body, order, image } */
export const sectionsOf = (cs) =>
  (cs?.sections || [])
    .filter((s) => s && (s.title || s.body))
    .map((s) => ({ ...s, src: getImageUrl(s.image) }));

export const ofKind = (p, ...kinds) => p.gallery.filter((g) => kinds.includes(g.kind) && g.src);

export function CaseHeader({ p, cs, label, facts }) {
  const shown = facts.filter(([, v]) => v);
  return (
    <header className="container">
      <div className="detail-hero__top" style={{ paddingTop: 'clamp(1.5rem,5vw,3rem)' }}>
        <Link className="back-link load-in" to={projectPath(p)}>← Project details</Link>
        <Link className="back-link load-in" style={{ '--i': 1 }} to="/projects/list">All projects →</Link>
      </div>
      <div className="cs-hero">
        <div>
          <p className="eyebrow load-in" style={{ '--i': 1 }}>Case study · {label}</p>
          <h1 className="display cs-hero__title load-in" style={{ '--i': 2 }}><Accent text={cs?.problem_statement || p.title} /></h1>
        </div>
        <div className="cs-hero__brief load-in" style={{ '--i': 3 }}>
          {(cs?.brief || p.overview) && <p className="lead">{cs?.brief || p.overview}</p>}
          {shown.length > 0 && (
            <dl className="facts">
              {shown.map(([k, v]) => <div className="fact" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          )}
        </div>
      </div>
    </header>
  );
}

/* A short heading row used by every chapter: "02 — The series." */
export function ChapterHead({ no, title, accent, note, id }) {
  return (
    <div className="ct-head" data-reveal>
      <span className="ct-head__no">{no}</span>
      <h2 className="display ct-head__title" id={id}>{title} <em className="accent">{accent}</em></h2>
      {note && <p className="ct-head__note">{note}</p>}
    </div>
  );
}

export function Concept({ text, cite }) {
  if (!text) return null;
  return (
    <section className="container section">
      <blockquote className="cs-quote" data-reveal>
        <p>{text}</p>
        <cite>{cite}</cite>
      </blockquote>
    </section>
  );
}

export function CaseEnd({ p, cs, question }) {
  const blocks = [
    cs?.solution && ['The key decision', cs.solution],
    cs?.walkthrough && ['Walkthrough', cs.walkthrough],
    p.result && ['Result', p.result],
  ].filter(Boolean);
  return (
    <>
      {blocks.length > 0 && (
        <section className="container section">
          <div className="cs-outcome">
            {blocks.map(([t, body]) => (
              <article className="detail-block" data-reveal key={t}><h3 className="detail-block__title">{t}</h3><p>{body}</p></article>
            ))}
          </div>
        </section>
      )}
      <section className="container story-cta">
        <h2 className="display story-cta__title" data-reveal>{question}</h2>
        <div className="btn-row" data-reveal style={{ justifyContent: 'center' }}>
          <Link className="btn btn--pink" to={projectPath(p)}>Project details <Arrow /></Link>
          <Link className="btn btn--ghost" to="/projects/list">All projects</Link>
        </div>
      </section>
    </>
  );
}
