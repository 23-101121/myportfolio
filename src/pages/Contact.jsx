import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { sendContactMessage } from '../lib/supabase.js';
import { useTitle } from '../hooks/useTitle.js';
import { Arrow } from '../components/ui.jsx';
import { PERSON } from '../data/resume.js';
import '../styles/pages/contact.css';

/* ==========================================================================
   Contact — on my design canvas (same language as the Home hero canvas).
   Two artboards on a dotted board: "Message" (the form) and "Find me"
   (my details from src/data/resume.js). Click into a field and the
   orange selection box jumps to it with its size, like in a design tool.
   Same validation, spam trap and Supabase sending as before; still accepts
   ?subject=…&message=… from the Services "build your brief" tool.
   ========================================================================== */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RULES = {
  name: { label: 'name', min: 2, max: 80 },
  email: { label: 'email', max: 254, email: true },
  subject: { label: 'topic', min: 3, max: 120 },
  message: { label: 'message', min: 10, max: 2000 },
};
const EMPTY = { name: '', email: '', subject: '', message: '' };
const TOPICS = ['Website', 'Brand identity', 'Mobile app', 'Dashboard', 'UI/UX design', 'Something else'];

function validate(name, raw) {
  const rule = RULES[name];
  const value = raw.trim();
  if (!value) return name === 'subject' ? 'Pick what it’s about.' : `Please enter your ${rule.label}.`;
  if (rule.email && !EMAIL_RE.test(value)) return 'Please enter a valid email address, like name@example.com.';
  if (rule.min && value.length < rule.min) return `Your ${rule.label} needs at least ${rule.min} characters (you have ${value.length}).`;
  if (value.length > rule.max) return `Your ${rule.label} can be at most ${rule.max} characters.`;
  return '';
}

/* small line icons */
const ICONS = {
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" />,
  email: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" /></>,
  linkedin: <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 014 0v4M12 10v7" /></>,
  behance: <><path d="M3 7h5a2.5 2.5 0 010 5H3zM3 12h5.5a2.5 2.5 0 010 5H3zM3 7v10" /><path d="M14 13h7a3.5 3.5 0 10-1 2.5M15 8h5" /></>,
};
function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}
const handle = (url) => { try { const u = new URL(url); const last = u.pathname.replace(/\/$/, '').split('/').filter(Boolean).pop(); return last ? `@${last}` : u.host; } catch { return url; } };

/* Empty ones only appear while previewing locally (npm start). */
const CHANNELS = [
  { key: 'email', label: 'Email', value: PERSON.email, href: PERSON.email && `mailto:${PERSON.email}`, show: PERSON.email },
  { key: 'phone', label: 'Phone', value: PERSON.phone, href: PERSON.phone && `tel:${PERSON.phone.replace(/\s/g, '')}`, show: PERSON.phone },
  { key: 'instagram', label: 'Instagram', value: PERSON.instagram, href: PERSON.instagram, show: PERSON.instagram && handle(PERSON.instagram) },
  { key: 'linkedin', label: 'LinkedIn', value: PERSON.linkedin, href: PERSON.linkedin, show: PERSON.linkedin && 'Ganna Fares' },
  { key: 'behance', label: 'Behance', value: PERSON.behance, href: PERSON.behance, show: PERSON.behance && handle(PERSON.behance) },
].filter((c) => c.value || import.meta.env.DEV);

/* live time in Cairo */
function useCairoTime() {
  const fmt = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date());
  const [t, setT] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setT(fmt()), 20000);
    return () => clearInterval(id);
  }, []);
  return t;
}

function Cursor({ who, name, style }) {
  return (
    <div className={`ws-cursor ws-cursor--${who}`} style={style} aria-hidden="true">
      <svg viewBox="0 0 16 20"><path d="M1 1l13 7.5-6 1.6L5.4 18z" /></svg>
      <span>{name}</span>
    </div>
  );
}

export default function Contact() {
  useTitle('Contact');
  const time = useCairoTime();
  const [params] = useSearchParams();
  const [values, setValues] = useState(() => ({
    ...EMPTY,
    subject: (params.get('subject') || '').slice(0, RULES.subject.max),
    message: (params.get('message') || '').slice(0, RULES.message.max),
  }));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | success
  const [alert, setAlert] = useState('');
  const [sentName, setSentName] = useState('');
  const honeypot = useRef(null);
  const formRef = useRef(null);
  const successRef = useRef(null);
  const board = useRef(null);
  const sel = useRef(null);       /* the element the selection box is on */
  const [box, setBox] = useState(null);
  const [customTopic] = useState(() => {
    const s = (params.get('subject') || '').trim();
    return s && !TOPICS.includes(s) ? s.slice(0, RULES.subject.max) : null;
  });

  /* ---- the selection box follows the field you are in ---- */
  const measure = useCallback(() => {
    const el = sel.current;
    const b = board.current;
    if (!el || !b || !el.isConnected) { setBox(null); return; }
    const r = el.getBoundingClientRect();
    const o = b.getBoundingClientRect();
    setBox({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
  }, []);
  const selectEl = (el) => { sel.current = el; measure(); };
  useLayoutEffect(() => {
    const first = formRef.current?.querySelector('.ws-field');
    if (first && !sel.current) selectEl(first);
    /* again once the load-in animation and fonts have settled */
    const t1 = setTimeout(measure, 700);
    const t2 = setTimeout(measure, 1600);
    const ro = new ResizeObserver(measure);
    if (board.current) ro.observe(board.current);
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t1); clearTimeout(t2); ro.disconnect(); window.removeEventListener('resize', measure); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure]);
  /* errors and the success state change the layout: measure again */
  useLayoutEffect(() => { measure(); }, [errors, status, alert, measure]);
  const onFocusIn = (e) => {
    const target = e.target.closest('.ws-field, .ws-topics, .ws-send');
    if (target) selectEl(target);
  };

  const setField = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (touched[name]) setErrors((e) => ({ ...e, [name]: validate(name, value) }));
    if (alert) setAlert('');
  };
  const onBlur = (name) => {
    if (!values[name].trim() && !touched[name]) return;
    setTouched((t) => ({ ...t, [name]: true }));
    setErrors((e) => ({ ...e, [name]: validate(name, values[name]) }));
  };
  const pickTopic = (t) => {
    setTouched((x) => ({ ...x, subject: true }));
    setField('subject', t);
    setErrors((e) => ({ ...e, subject: '' }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    setAlert('');
    const nextErrors = {};
    Object.keys(RULES).forEach((n) => { nextErrors[n] = validate(n, values[n]); });
    setErrors(nextErrors);
    setTouched({ name: true, email: true, subject: true, message: true });
    const firstInvalid = Object.keys(RULES).find((n) => nextErrors[n]);
    if (firstInvalid) {
      const el = firstInvalid === 'subject' ? formRef.current?.querySelector('.ws-topic') : formRef.current?.elements[firstInvalid];
      el?.focus();
      return;
    }
    const data = { name: values.name.trim(), email: values.email.trim(), subject: values.subject.trim(), message: values.message.trim() };
    const succeed = () => {
      setSentName(data.name.split(' ')[0]);
      setStatus('success');
      setValues(EMPTY);
      setErrors({});
      setTouched({});
      requestAnimationFrame(() => { successRef.current?.focus(); selectEl(successRef.current); });
    };
    if (honeypot.current?.value) { succeed(); return; } /* bot: pretend it worked */
    if (!navigator.onLine) { setAlert('offline'); return; }
    setStatus('sending');
    try {
      await sendContactMessage(data);
      succeed();
    } catch (err) {
      console.error('Contact form error:', err);
      setStatus('idle');
      setAlert('failed');
    }
  }

  const sending = status === 'sending';
  const field = (name) => ({
    id: name,
    name,
    value: values[name],
    onChange: (e) => setField(name, e.target.value),
    onBlur: () => onBlur(name),
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': `${name}-error`,
    required: true,
    maxLength: RULES[name].max,
  });
  const fieldClass = (name) => `ws-field${errors[name] ? ' has-error' : ''}${values[name].trim() && !errors[name] ? ' is-filled' : ''}`;
  const topics = customTopic ? [customTopic, ...TOPICS] : TOPICS;
  const done = ['name', 'email', 'subject', 'message'].filter((n) => values[n].trim() && !validate(n, values[n])).length;

  return (
    <div className="ct">
      <section className="container ct-intro" aria-labelledby="ct-title">
        <div>
          <p className="eyebrow load-in">Contact</p>
          <h1 className="display ct-title load-in" id="ct-title" style={{ '--i': 1 }}>
            Let’s work <em className="accent">together.</em>
          </h1>
        </div>
        <div className="ct-intro__side load-in" style={{ '--i': 2 }}>
          <p className="lead">Have a project, a question or an idea you can’t stop thinking about? Drop it on my canvas.</p>
          <ul className="ct-chips">
            <li><i className="ct-dot" aria-hidden="true" />Available for freelance</li>
            <li>Cairo · <b>{time}</b></li>
          </ul>
        </div>
      </section>

      {/* ---------- the canvas ---------- */}
      <section className="container" aria-label="Send me a message">
        <div className="ws load-in" style={{ '--i': 3 }} ref={board}>
          <div className="ws-toolbar" aria-hidden="true">
            <span className="ws-tool is-on">▷</span><span className="ws-tool">#</span><span className="ws-tool">▭</span><span className="ws-tool">T</span><span className="ws-tool">✋</span>
          </div>
          <span className="ws-zoom" aria-hidden="true">100%</span>

          <div className="ws-boards">
            {/* artboard 1: the message */}
            <div className="ws-board ws-board--msg">
              <span className="ws-board__name" aria-hidden="true">Message · Desktop</span>
              {status === 'success' ? (
                <div className="ws-done" ref={successRef} tabIndex={-1} role="status">
                  <span className="ws-done__icon" aria-hidden="true">✓</span>
                  <h2 className="display ws-done__title">Message <em className="accent">sent.</em></h2>
                  <p>Thanks, {sentName}! It’s in my inbox. I’ll get back to you within two working days.</p>
                  <div className="btn-row">
                    <button className="btn btn--ghost" type="button" onClick={() => setStatus('idle')}>Send another</button>
                    <Link className="btn btn--pink" to="/projects">See my work <Arrow /></Link>
                  </div>
                </div>
              ) : (
                <form className="ws-form" ref={formRef} onSubmit={onSubmit} onFocus={onFocusIn} noValidate>
                  <fieldset disabled={sending}>
                    <legend className="sr-only">Your message</legend>
                    <div className="ws-form__head">
                      <h2 className="ws-form__title">Tell me about <em className="accent">your idea.</em></h2>
                      <span className="ws-progress" aria-hidden="true"><i style={{ '--p': done / 4 }} />{done}/4</span>
                    </div>

                    <div className="ws-form__row">
                      <div className={fieldClass('name')}>
                        <label htmlFor="name">Your name</label>
                        <input {...field('name')} type="text" autoComplete="name" placeholder="Sara Ahmed" />
                        <p className="ws-error" id="name-error" aria-live="polite">{errors.name}</p>
                      </div>
                      <div className={fieldClass('email')}>
                        <label htmlFor="email">Your email</label>
                        <input {...field('email')} type="email" autoComplete="email" inputMode="email" placeholder="sara@email.com" />
                        <p className="ws-error" id="email-error" aria-live="polite">{errors.email}</p>
                      </div>
                    </div>

                    <div className={`ws-topics${errors.subject ? ' has-error' : ''}`} role="radiogroup" aria-labelledby="subject-label" aria-describedby="subject-error">
                      <span className="ws-label" id="subject-label">What’s it about?</span>
                      <div className="ws-topics__list">
                        {topics.map((t) => (
                          <button type="button" role="radio" aria-checked={values.subject === t} className="ws-topic" key={t} onClick={() => pickTopic(t)}>{t}</button>
                        ))}
                      </div>
                      <p className="ws-error" id="subject-error" aria-live="polite">{errors.subject}</p>
                    </div>

                    <div className={fieldClass('message')}>
                      <label htmlFor="message">Your message</label>
                      <textarea {...field('message')} rows={5} placeholder="Tell me about your idea, your timeline and anything I should know…" />
                      <div className="ws-meta">
                        <p className="ws-error" id="message-error" aria-live="polite">{errors.message}</p>
                        <span className="ws-count">{values.message.length} / {RULES.message.max}</span>
                      </div>
                    </div>

                    {/* spam trap: hidden from people, bots fill it in */}
                    <div className="ct-form__trap" aria-hidden="true">
                      <label htmlFor="website">Leave this empty</label>
                      <input ref={honeypot} id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                    </div>

                    {alert && (
                      <div className="ws-alert" role="alert">
                        {alert === 'offline'
                          ? <p><strong>You seem to be offline.</strong> Check your connection and try again. Your message is still here.</p>
                          : <p><strong>Sorry, your message couldn’t be sent right now.</strong> That’s on my side, not yours. Please try again in a moment. Everything you typed is still here.</p>}
                      </div>
                    )}

                    <button className="btn btn--pink ws-send" type="submit" aria-busy={sending}>
                      {sending && <span className="spinner" aria-hidden="true" />}
                      <span>{sending ? 'Sending…' : 'Send message'}</span>
                      {!sending && <Arrow />}
                    </button>
                  </fieldset>
                </form>
              )}
            </div>

            {/* artboard 2: where to find me */}
            <div className="ws-board ws-board--me">
              <span className="ws-board__name" aria-hidden="true">Find me · Mobile</span>
              <p className="ws-me__kicker"><i className="ct-dot" aria-hidden="true" />Online · Cairo</p>
              <p className="ws-me__name">{PERSON.name || 'Ganna Fares'}</p>
              <p className="ws-me__role">UI/UX designer &amp; digital creator</p>
              <ul className="ws-me__list">
                {CHANNELS.map((c) => (
                  <li key={c.key}>
                    {c.value ? (
                      <a href={c.href} target={c.href?.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                        <span className="ws-me__icon"><Icon name={c.key} /></span>
                        <span className="ws-me__text"><small>{c.label}</small>{c.show}</span>
                        <span className="ws-me__go" aria-hidden="true">↗</span>
                      </a>
                    ) : (
                      <span className="ws-me__row is-empty" title="Only visible while previewing: add it in src/data/resume.js">
                        <span className="ws-me__icon"><Icon name={c.key} /></span>
                        <span className="ws-me__text"><small>{c.label}</small>add it in resume.js</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <div className="ws-comment" aria-hidden="true">
                <span className="ws-comment__avatar">G</span>I reply within 2 working days ✦
              </div>
            </div>
          </div>

          {/* design-tool overlay: the selection box + cursors */}
          {box && (
            <div className="ws-select" aria-hidden="true" style={{ transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h }}>
              <i /><i /><i /><i />
              <span className="ws-select__size">{Math.round(box.w)} × {Math.round(box.h)}</span>
            </div>
          )}
          {box && <Cursor who="you" name="You" style={{ transform: `translate(${box.x + box.w - 18}px, ${box.y + box.h - 10}px)` }} />}
          <Cursor who="me" name="Ganna" style={{}} />

          <div className="ws-props" aria-hidden="true">
            <span>▭ Auto layout</span><span>Aa Anton</span><span>● {done}/4 filled</span>
          </div>
        </div>

        <p className="ct-after">
          Not ready to write yet? <Link to="/projects">Look around my work <Arrow /></Link> <Link to="/resume">or read my CV <Arrow /></Link>
        </p>
      </section>
    </div>
  );
}
