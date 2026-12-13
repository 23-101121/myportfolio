import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTitle } from '../hooks/useTitle.js';
import { useProjects } from '../hooks/useProjects.js';
import { Arrow, Media } from '../components/ui.jsx';
import { projectPath } from '../lib/utils.js';
import { PERSON } from '../data/resume.js';
import '../styles/pages/thank-you.css';

/* ==========================================================================
   Thank you — the last page of the contact story.
   Contact navigates here with { name, subject, email } in the route state.
   Editorial layout: small info lines at the top, and one giant line at the
   bottom: THANK ✱( a fanned stack of my project covers ) YOU.
   The covers shuffle on their own (front card goes to the back), hovering
   the stack spreads it and pauses it, clicking opens the front project.
   Visiting /thank-you directly still works, with friendly defaults.
   ========================================================================== */

const CAIRO = 'Africa/Cairo';
const DAY = 24 * 60 * 60 * 1000;
const SHUFFLE_MS = 2200;
const weekdayInCairo = (d) => new Intl.DateTimeFormat('en-US', { timeZone: CAIRO, weekday: 'short' }).format(d);

/* Egypt's weekend is Friday + Saturday: the reply date is 2 working days away. */
function replyBy(from) {
  let t = from.getTime();
  let left = 2;
  while (left > 0) {
    t += DAY;
    if (!['Fri', 'Sat'].includes(weekdayInCairo(new Date(t)))) left -= 1;
  }
  return new Date(t);
}

/* covers that match what the visitor asked about come first */
const TOPIC_MATCH = {
  website: /web|website|platform|booking/i,
  'brand identity': /brand|identity/i,
  'mobile app': /mobile|app/i,
  dashboard: /dashboard|system|saas/i,
  'ui/ux design': /ui|ux/i,
};

const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const handle = (url) => (url ? `@${url.replace(/\/+$/, '').split('/').pop()}` : '');

/* the giant line: each word rises out of its own mask */
function Rise({ children, i, className = '' }) {
  return (
    <span className={`ty-rise ${className}`} style={{ '--i': i }}>
      <span>{children}</span>
    </span>
  );
}

export default function ThankYou() {
  useTitle('Thank you');
  const { state } = useLocation();
  const name = clip(state?.name, 40);
  const subject = clip(state?.subject, 40);
  const topic = subject && subject.toLowerCase() !== 'something else' ? subject.toLowerCase() : '';
  const titleRef = useRef(null);
  const navigate = useNavigate();
  const { projects } = useProjects();
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);

  const stamp = useMemo(() => {
    const now = new Date();
    const fmt = (d, o) => new Intl.DateTimeFormat('en-GB', { timeZone: CAIRO, ...o }).format(d);
    return {
      date: fmt(now, { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase(),
      replyDay: fmt(replyBy(now), { weekday: 'long' }),
    };
  }, []);

  const cards = useMemo(() => {
    const withCover = projects.filter((p) => p.cover);
    const re = TOPIC_MATCH[topic];
    const hay = (p) => [p.category, p.type, ...(p.tags || [])].join(' ');
    const matching = re ? withCover.filter((p) => re.test(hay(p))) : [];
    return [...matching, ...withCover.filter((p) => !matching.includes(p))].slice(0, 6);
  }, [projects, topic]);

  useEffect(() => {
    document.documentElement.classList.add('no-footer', 'ty-wide');
    titleRef.current?.focus(); /* screen readers land on the confirmation */
    return () => document.documentElement.classList.remove('no-footer', 'ty-wide');
  }, []);

  /* shuffle: the front card goes to the back */
  useEffect(() => {
    if (cards.length < 2 || paused) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setTurn((t) => t + 1), SHUFFLE_MS);
    return () => clearInterval(id);
  }, [cards.length, paused]);

  const n = cards.length;
  const front = n ? cards[turn % n] : null;

  return (
    <section className="ty container" aria-labelledby="ty-title">
      {/* ---------- top: three small info columns ---------- */}
      <div className="ty-top">
        <div className="ty-top__lead load-in">
          <h1 className="ty-lead" id="ty-title" ref={titleRef} tabIndex={-1} data-no-story>
            {name ? `Thank you, ${name}. ` : 'Thank you. '}
            <span>Your message is safely in my inbox,</span> and I’ll reply personally by {stamp.replyDay}.
          </h1>
          <Link className="ty-link" to="/projects">Explore my work <Arrow /></Link>
        </div>
        <p className="ty-meta load-in" style={{ '--i': 1 }}>Message / {topic || 'Sent'}</p>
        <p className="ty-meta ty-meta--end load-in" style={{ '--i': 2 }}>Date / {stamp.date}</p>
      </div>

      {/* ---------- middle: where to find me ---------- */}
      <div className="ty-mid">
        <div className="load-in" style={{ '--i': 3 }}>
          <p className="ty-label">Email</p>
          <a className="ty-contact" href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
        </div>
        <div className="ty-mid__end load-in" style={{ '--i': 4 }}>
          <p className="ty-label">Instagram \ Behance</p>
          <a className="ty-contact" href={PERSON.instagram} target="_blank" rel="noreferrer">{handle(PERSON.instagram)}</a>
          {' '}
          <a className="ty-contact" href={PERSON.behance} target="_blank" rel="noreferrer">{handle(PERSON.behance)}</a>
        </div>
      </div>

      {/* ---------- bottom: the giant line ---------- */}
      <p className="ty-giant" aria-hidden="true">
        <Rise i={0}>Thank</Rise>
        <Rise i={1} className="ty-giant__star"><span className="ty-star">*</span></Rise>
        <Rise i={2} className="ty-giant__paren">(</Rise>
        <span
          className={`ty-stack${paused ? ' is-open' : ''}`}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onClick={() => front && navigate(projectPath(front))}
        >
          {cards.map((p, i) => {
            const pos = (i - (turn % n) + n) % n; /* 0 = front */
            return (
              <span key={p.slug} className="ty-card" style={{ '--pos': pos, '--d': i, zIndex: n - pos }}>
                <Media project={p} alt="" />
              </span>
            );
          })}
        </span>
        <Rise i={3} className="ty-giant__paren">)</Rise>
        <Rise i={4}>You</Rise>
      </p>
      {front && (
        <Link className="ty-front" to={projectPath(front)}>
          <span className="ty-front__label">Now showing</span>{front.title} <span aria-hidden="true">↗</span>
        </Link>
      )}
    </section>
  );
}
