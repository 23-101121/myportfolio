import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Arrow } from '../ui.jsx';

/* "Build your brief": tap what you need, the sentence writes itself, and the
   button opens the Contact page with the subject + message already filled in. */
const NEEDS = [
  ['website', 'a website'],
  ['app', 'a mobile app'],
  ['dashboard', 'a dashboard'],
  ['brand', 'a brand identity'],
  ['uiux', 'UI/UX design'],
  ['motion', 'motion & visuals'],
  ['other', 'something a bit different'],
];
const NEED_LABELS = { website: 'Website', app: 'Mobile app', dashboard: 'Dashboard', brand: 'Brand identity', uiux: 'UI/UX design', motion: 'Motion & visuals', other: 'Something else' };
const WHEN = [
  ['asap', 'As soon as possible', 'as soon as possible'],
  ['month', 'Within a month', 'within a month'],
  ['quarter', 'In 2–3 months', 'in the next 2–3 months'],
  ['norush', 'No rush', 'whenever it’s ready'],
];

const joinAnd = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

export default function BriefBuilder() {
  const navigate = useNavigate();
  const [needs, setNeeds] = useState([]);
  const [when, setWhen] = useState(null);
  const [about, setAbout] = useState('');

  const toggle = (key) => setNeeds((n) => (n.includes(key) ? n.filter((k) => k !== key) : [...n, key]));
  const needWords = NEEDS.filter(([k]) => needs.includes(k)).map(([, w]) => w);
  const whenWords = WHEN.find(([k]) => k === when)?.[2];
  const aboutText = about.trim().replace(/[.!\s]+$/, '');

  const message = `Hi Ganna, I need ${joinAnd(needWords)}${whenWords ? `, ${whenWords}` : ''}.${aboutText ? ` It’s for ${aboutText}.` : ''}`;
  const send = () => {
    const subject = `Project: ${needs.map((k) => NEED_LABELS[k]).join(' + ')}`.slice(0, 120);
    navigate(`/contact?${new URLSearchParams({ subject, message: message.slice(0, 2000) })}`);
  };

  return (
    <section className="section bb" id="brief" aria-labelledby="brief-title">
      <div className="container">
        <div className="bb__head">
          <p className="eyebrow">Start a project</p>
          <h2 className="display bb__title" id="brief-title">Build your <em className="accent">brief</em> in ten seconds.</h2>
        </div>

        <div className="bb__grid">
          <div className="bb__controls">
            <fieldset className="bb__group">
              <legend><span>01</span> What are we making?</legend>
              <div className="bb__chips">
                {NEEDS.map(([k]) => (
                  <button type="button" key={k} className="bb__chip" aria-pressed={needs.includes(k)} onClick={() => toggle(k)}>
                    {NEED_LABELS[k]}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="bb__group">
              <legend><span>02</span> When do you need it?</legend>
              <div className="bb__chips">
                {WHEN.map(([k, label]) => (
                  <button type="button" key={k} className="bb__chip" aria-pressed={when === k} onClick={() => setWhen(when === k ? null : k)}>
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="bb__group">
              <legend><span>03</span> What’s it for? <em>(optional)</em></legend>
              <input
                className="bb__input"
                type="text"
                maxLength={140}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="e.g. a new café in Cairo"
                aria-label="What is the project for?"
              />
            </fieldset>
          </div>

          <div className="bb__card">
            <p className="bb__label">Your brief</p>
            <p className="bb__sentence" aria-live="polite">
              Hi Ganna, I need{' '}
              {needWords.length ? <mark>{joinAnd(needWords)}</mark> : <span className="bb__blank">something</span>}
              {whenWords ? <>, <mark>{whenWords}</mark></> : <>, <span className="bb__blank">sometime</span></>}.
              {aboutText && <> It’s for <mark>{aboutText}</mark>.</>}
            </p>
            <button type="button" className="btn btn--pink bb__send" onClick={send} disabled={!needs.length}>
              Send this to Ganna <Arrow />
            </button>
            <p className="bb__hint">{needs.length ? 'Opens the contact form with this already written. You can edit it there.' : 'Pick at least one thing above to start.'}</p>
            <p className="mood-link">Want to show me the feeling too? <Link to="/moodboard">Build a moodboard <Arrow /></Link></p>
          </div>
        </div>
      </div>
    </section>
  );
}
