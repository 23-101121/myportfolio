import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitle } from '../hooks/useTitle.js';
import { useProjects } from '../hooks/useProjects.js';
import { Arrow } from '../components/ui.jsx';
import { projectPath } from '../lib/utils.js';
import '../styles/pages/playground.css';

/* ==========================================================================
   Playground — "Match my work", a memory game with my project covers.
   Flip two cards at a time and find the pairs. When every pair is found,
   the game shows the projects you matched, each linking to its page.
   Three sizes (6, 8, 10 pairs); best moves per size are kept in the browser.
   ========================================================================== */

const LEVELS = [
  { id: 'easy', label: 'Easy', pairs: 6, cols: 4 },
  { id: 'medium', label: 'Medium', pairs: 8, cols: 4 },
  { id: 'hard', label: 'Hard', pairs: 10, cols: 5 },
];
const BEST_KEY = 'gf-memory-best';
const FLIP_BACK_MS = 850;

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const readBest = () => { try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); } catch { return {}; } };

function deal(projects, pairs) {
  const chosen = shuffle(projects).slice(0, pairs);
  return shuffle(chosen.flatMap((p) => [0, 1].map((n) => ({ key: `${p.slug}-${n}`, slug: p.slug }))));
}

export default function Playground() {
  useTitle('Playground');
  const { projects, loading } = useProjects();
  const withCover = useMemo(() => projects.filter((p) => p.cover), [projects]);
  const bySlug = useMemo(() => Object.fromEntries(withCover.map((p) => [p.slug, p])), [withCover]);

  const [level, setLevel] = useState(LEVELS[1]);
  const [cards, setCards] = useState([]);
  const [open, setOpen] = useState([]);      /* indexes of the (max 2) cards face up */
  const [found, setFound] = useState([]);    /* slugs matched, in order */
  const [moves, setMoves] = useState(0);
  const [secs, setSecs] = useState(0);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(readBest);
  const [newBest, setNewBest] = useState(false);
  const lock = useRef(false);
  const endRef = useRef(null);

  const pairs = Math.min(level.pairs, withCover.length);
  const done = cards.length > 0 && found.length === pairs;

  const newGame = (lv = level) => {
    setLevel(lv);
    setCards(deal(withCover, Math.min(lv.pairs, withCover.length)));
    setOpen([]);
    setFound([]);
    setMoves(0);
    setSecs(0);
    setStarted(false);
    setNewBest(false);
    lock.current = false;
  };

  /* first deal once the projects are in */
  useEffect(() => {
    if (withCover.length && !cards.length) newGame(level);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [withCover.length]);

  /* preload the covers in play, so a flipped card shows its image at once */
  useEffect(() => {
    new Set(cards.map((c) => c.slug)).forEach((slug) => { const img = new Image(); img.src = bySlug[slug]?.cover; });
  }, [cards, bySlug]);

  /* timer: starts on the first flip, stops when done */
  useEffect(() => {
    if (!started || done) return undefined;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [started, done]);

  /* finished: save the best, show the results */
  useEffect(() => {
    if (!done) return;
    const prev = best[level.id];
    if (!prev || moves < prev.moves || (moves === prev.moves && secs < prev.secs)) {
      const next = { ...best, [level.id]: { moves, secs } };
      localStorage.setItem(BEST_KEY, JSON.stringify(next));
      setBest(next);
      setNewBest(true);
    }
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const flip = (i) => {
    if (lock.current || open.includes(i) || found.includes(cards[i].slug)) return;
    if (!started) setStarted(true);
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    setMoves((m) => m + 1);
    const [a, b] = next;
    if (cards[a].slug === cards[b].slug) {
      setFound((f) => [...f, cards[a].slug]);
      setOpen([]);
      return;
    }
    lock.current = true;
    setTimeout(() => { setOpen([]); lock.current = false; }, FLIP_BACK_MS);
  };

  const rows = Math.ceil(cards.length / level.cols);
  const lvBest = best[level.id];

  return (
    <div className="pg">
      <section className="container pg-intro" aria-labelledby="pg-title">
        <div>
          <p className="eyebrow load-in">Playground</p>
          <h1 className="display pg-title load-in" id="pg-title" style={{ '--i': 1 }}>
            Match my <em className="accent">work.</em>
          </h1>
        </div>
        <p className="lead pg-lead load-in" style={{ '--i': 2 }}>
          A memory game with my projects. Flip two cards at a time and find every pair.
        </p>
      </section>

      <section className="container load-in" style={{ '--i': 3 }} aria-label="Memory game">
        {/* controls + stats */}
        <div className="pg-bar">
          <div className="pg-levels" role="group" aria-label="Level">
            {LEVELS.map((lv) => (
              <button type="button" key={lv.id} className="pg-level" aria-pressed={level.id === lv.id} onClick={() => newGame(lv)}>
                {lv.label} <span>{lv.pairs} pairs</span>
              </button>
            ))}
          </div>
          <dl className="pg-stats">
            <div><dt>Pairs</dt><dd>{found.length}/{pairs || '–'}</dd></div>
            <div><dt>Moves</dt><dd>{moves}</dd></div>
            <div><dt>Time</dt><dd>{clock(secs)}</dd></div>
            {lvBest && <div className="pg-stats__best"><dt>Best</dt><dd>{lvBest.moves} moves</dd></div>}
          </dl>
          <button type="button" className="pg-restart" onClick={() => newGame()} disabled={!cards.length}>Restart</button>
        </div>

        {/* the cards */}
        {loading && !cards.length ? (
          <p className="pg-wait">Shuffling the cards…</p>
        ) : (
          <ul className="pg-grid" style={{ '--cols': level.cols, '--rows': rows }}>
            {cards.map((c, i) => {
              const p = bySlug[c.slug];
              const matched = found.includes(c.slug);
              const up = matched || open.includes(i);
              return (
                <li key={c.key}>
                  <button
                    type="button"
                    className={`pg-card${up ? ' is-up' : ''}${matched ? ' is-matched' : ''}`}
                    onClick={() => flip(i)}
                    aria-label={up ? `${p.title}${matched ? ', matched' : ''}` : `Card ${i + 1}, face down`}
                    aria-disabled={matched || undefined}
                  >
                    <span className="pg-card__inner">
                      <span className="pg-card__back" aria-hidden="true"><b>GF<i>.</i></b></span>
                      <span className="pg-card__front" aria-hidden="true">
                        <img src={p.cover} alt="" draggable="false" />
                        <span className="pg-card__name">{p.title}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* results: the projects you matched */}
      {done && (
        <section className="container pg-end" ref={endRef} aria-labelledby="pg-end-title" role="status">
          <div className="pg-end__head">
            <div>
              <p className="eyebrow">{newBest ? 'New best score' : 'All pairs found'}</p>
              <h2 className="display pg-end__title" id="pg-end-title">
                {moves} moves, <em className="accent">{clock(secs)}.</em>
              </h2>
              <p className="pg-end__text">You matched {pairs} of my projects. Here they are, if you want the full story behind them.</p>
            </div>
            <div className="pg-end__actions">
              <button type="button" className="btn btn--pink" onClick={() => { newGame(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Play again <Arrow /></button>
              {level.id !== 'hard' && (
                <button type="button" className="btn btn--ghost" onClick={() => { newGame(LEVELS[LEVELS.indexOf(level) + 1]); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                  Try {LEVELS[LEVELS.indexOf(level) + 1].label.toLowerCase()}
                </button>
              )}
            </div>
          </div>
          <ul className="pg-found">
            {found.map((slug, i) => {
              const p = bySlug[slug];
              return (
                <li key={slug} style={{ '--i': i }}>
                  <Link to={projectPath(p)} className="pg-found__item">
                    <span className="pg-found__img"><img src={p.cover} alt="" loading="lazy" /></span>
                    <span className="pg-found__meta">{p.category || p.type}</span>
                    <span className="pg-found__title">{p.title} <Arrow /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
