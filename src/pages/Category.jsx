import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTitle } from '../hooks/useTitle.js';
import { useProjects } from '../hooks/useProjects.js';
import { pad, projectPath, slugify } from '../lib/utils.js';
import { Accent, Arrow, ErrorState, Media, State } from '../components/ui.jsx';
import { CATEGORIES } from '../components/home/CategoriesScroller.jsx';
import NotFound from './NotFound.jsx';
import '../styles/pages/category.css';

/* ==========================================================================
   One category (/category/:slug) — the 10 categories from the Home
   scroller. Shows the category's picture on an artboard, its numbers
   (projects, years, tools) worked out from the projects themselves, every
   project in it, and a way to the previous / next category.
   A project belongs here when its `category` (Supabase) matches the title.
   ========================================================================== */
const toolName = (t) => (typeof t === 'string' ? t : t?.name || '');

/* "Dashboards & Systems" -> ["Dashboards &", "Systems."]: the last word is the accent */
function splitTitle(title) {
  const words = title.split(' ');
  if (words.length === 1) return ['', `${title}.`];
  return [words.slice(0, -1).join(' '), `${words[words.length - 1]}.`];
}

export default function Category() {
  const { slug } = useParams();
  const index = CATEGORIES.findIndex((c) => c.slug === slug);
  const cat = CATEGORIES[index];
  useTitle(cat ? cat.title : 'Page not found');
  const { projects, loading, error, retry } = useProjects();

  const list = useMemo(() => (cat ? projects.filter((p) => slugify(p.category) === cat.slug) : []), [projects, cat]);
  const tools = useMemo(() => {
    const count = new Map();
    list.forEach((p) => p.tools.map(toolName).filter(Boolean).forEach((t) => count.set(t, (count.get(t) || 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, [list]);
  const years = useMemo(() => list.map((p) => Number(p.year)).filter(Boolean), [list]);

  if (!cat) return <NotFound />;

  const prev = CATEGORIES[(index - 1 + CATEGORIES.length) % CATEGORIES.length];
  const next = CATEGORIES[(index + 1) % CATEGORIES.length];
  const [lead, accent] = splitTitle(cat.title);
  const span = years.length ? (Math.min(...years) === Math.max(...years) ? `${Math.min(...years)}` : `${Math.min(...years)}–${Math.max(...years)}`) : '—';

  return (
    <div className="cg">
      {/* ---------- hero ---------- */}
      <section className="container cg-hero" aria-labelledby="cg-title">
        <div className="cg-hero__copy">
          <p className="cg-crumbs load-in">
            <Link to="/projects">Projects</Link><span aria-hidden="true">/</span>Category {pad(index + 1)} of {pad(CATEGORIES.length)}
          </p>
          <h1 className="display cg-title load-in" id="cg-title" style={{ '--i': 1 }}>
            {lead && <span className="cg-title__line">{lead}</span>}
            <span className="cg-title__line"><em className="accent">{accent}</em></span>
          </h1>
          <ul className="cg-meta load-in" style={{ '--i': 2 }}>
            {cat.meta.split('·').map((m) => <li key={m}>{m.trim()}</li>)}
          </ul>
          <dl className="cg-stats load-in" style={{ '--i': 3 }}>
            <div><dt>Projects</dt><dd>{loading ? '··' : pad(list.length)}</dd></div>
            {(loading || years.length > 0) && <div><dt>Years</dt><dd>{loading ? '··' : span}</dd></div>}
            {(loading || tools.length > 1) && <div><dt>Tools</dt><dd>{loading ? '··' : pad(tools.length)}</dd></div>}
          </dl>
        </div>

        {/* the category picture as an artboard on my canvas */}
        <div className="cg-board load-in" style={{ '--i': 2 }} aria-hidden="true">
          <span className="cg-board__name">{cat.slug}.png</span>
          <div className="cg-board__img">
            <img src={cat.image} alt="" style={cat.imagePos ? { objectPosition: `center ${cat.imagePos}` } : undefined} />
          </div>
          <span className="cg-board__sel"><i /><i /><i /><i /><b>{pad(index + 1)} / {pad(CATEGORIES.length)}</b></span>
        </div>
      </section>

      {/* ---------- tools ---------- */}
      {tools.length > 0 && (
        <section className="container cg-tools" aria-label="Tools used in this category">
          <p className="eyebrow">Made with</p>
          <ul>{tools.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}

      {/* ---------- the projects ---------- */}
      <section className="container section cg-work" aria-labelledby="cg-work-title">
        <div className="cg-work__head">
          <h2 className="display h2" id="cg-work-title">The <em className="accent">work.</em></h2>
          <Link className="cg-all" to={`/projects?cat=${cat.slug}#choose`}>See them in Projects <Arrow /></Link>
        </div>

        {error && <ErrorState onRetry={retry} />}
        {loading && (
          <ul className="cg-grid" aria-busy="true">
            {[0, 1, 2].map((i) => <li key={i} className="skeleton cg-skel" aria-hidden="true" />)}
          </ul>
        )}
        {!loading && !error && !list.length && (
          <State icon="✦" title="Projects coming soon" text={`New ${cat.title.toLowerCase()} work is on its way.`} />
        )}
        {!loading && !error && list.length > 0 && (
          <ul className="cg-grid">
            {list.map((p, i) => (
              <li key={p.slug} data-reveal style={{ '--i': i % 3 }}>
                <Link className="cg-card" to={projectPath(p)}>
                  <span className="cg-card__media"><Media project={p} /></span>
                  <span className="cg-card__body">
                    <span className="cg-card__no">{pad(i + 1)}</span>
                    <span className="cg-card__title"><Accent text={p.title} word={p.titleAccent} /></span>
                    <span className="cg-card__meta">{[p.type, p.year].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="cg-card__go" aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ---------- previous / next category ---------- */}
      <nav className="container cg-next" aria-label="Other categories">
        <Link className="cg-step cg-step--prev" to={`/category/${prev.slug}`}>
          <img src={prev.image} alt="" />
          <span><small>← Previous</small>{prev.title}</span>
        </Link>
        <Link className="cg-step cg-step--next" to={`/category/${next.slug}`}>
          <img src={next.image} alt="" />
          <span><small>Next →</small>{next.title}</span>
        </Link>
        <ul className="cg-index">
          {CATEGORIES.map((c, i) => (
            <li key={c.slug}>
              <Link to={`/category/${c.slug}`} aria-current={c.slug === cat.slug ? 'page' : undefined}>
                <b>{pad(i + 1)}</b>{c.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
