import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTitle } from '../hooks/useTitle.js';
import { Arrow } from '../components/ui.jsx';
import { NAV } from '../lib/nav.js';
import '../styles/pages/not-found.css';

/* ==========================================================================
   404 — a missing frame on my design canvas (same language as the Home
   hero canvas). The "Pages" panel on the left is the way back: every page
   of the site, like the pages list in a design file.
   No footer on this page (the html.no-footer class hides it).
   ========================================================================== */
export default function NotFound() {
  useTitle('Page not found');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  /* "Go back" returns to the previous page if there is one, otherwise home. */
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));

  useEffect(() => {
    document.documentElement.classList.add('no-footer');
    return () => document.documentElement.classList.remove('no-footer');
  }, []);

  return (
    <section className="nf container" aria-labelledby="nf-title">
      <div className="nf-ws load-in">
        <div className="nf-toolbar" aria-hidden="true">
          <span className="is-on">▷</span><span>#</span><span>▭</span><span>T</span><span>✋</span>
        </div>
        <span className="nf-zoom" aria-hidden="true">100%</span>

        {/* the pages list = the way back */}
        <nav className="nf-pages" aria-label="Pages">
          <p className="nf-pages__title">Pages</p>
          <ul>
            {NAV.map((n) => (
              <li key={n.to}><Link to={n.to}><span aria-hidden="true">#</span>{n.label}</Link></li>
            ))}
            <li className="is-missing" aria-hidden="true"><span>#</span>{pathname.length > 18 ? `${pathname.slice(0, 16)}…` : pathname}</li>
          </ul>
        </nav>

        {/* the missing frame */}
        <div className="nf-stage">
          <div className="nf-frame">
            <span className="nf-frame__name" aria-hidden="true">{pathname} · Frame not found</span>
            <h1 className="nf-title" id="nf-title" data-no-story>
              <span className="nf-404">404</span>
              <span className="nf-title__text">This frame <em className="accent">doesn’t exist.</em></span>
            </h1>
            <p className="nf-text">The link may be broken, or the page may have moved. Pick a page from the list, or go back to where you were.</p>
            <div className="nf-actions">
              <button className="btn btn--pink" type="button" onClick={goBack}>Go back <Arrow /></button>
              <Link className="btn btn--ghost" to="/">Home</Link>
            </div>
            <span className="nf-select" aria-hidden="true"><i /><i /><i /><i /><b>0 × 0</b></span>
          </div>
          <div className="nf-comment" aria-hidden="true">
            <span>G</span>Hmm, this one got deleted. Try another page ✦
          </div>
          <div className="nf-cursor" aria-hidden="true">
            <svg viewBox="0 0 16 20"><path d="M1 1l13 7.5-6 1.6L5.4 18z" /></svg>
            <span>Ganna</span>
          </div>
        </div>

        <div className="nf-props" aria-hidden="true"><span>⚠ Missing frame</span><span>Aa Anton</span></div>
      </div>
    </section>
  );
}
