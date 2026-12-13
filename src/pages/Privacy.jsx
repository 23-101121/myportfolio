import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitle } from '../hooks/useTitle.js';
import { Arrow } from '../components/ui.jsx';
import { PERSON } from '../data/resume.js';
import '../styles/pages/privacy.css';

/* ==========================================================================
   Privacy policy — written from what this site really does (checked in the
   code): a contact form saved in Supabase, a few things kept in the
   visitor's own browser, and no analytics, ads or tracking cookies.
   UPDATE THIS PAGE (and UPDATED) if you add analytics, a newsletter, etc.
   ========================================================================== */

const UPDATED = '13 December 2026';
const KEEP = '12 months';

const SECTIONS = [
  { id: 'who', title: 'Who I am' },
  { id: 'collect', title: 'What I collect' },
  { id: 'browser', title: 'What stays in your browser' },
  { id: 'services', title: 'Services this site uses' },
  { id: 'keep', title: 'How long I keep it' },
  { id: 'rights', title: 'Your rights' },
  { id: 'children', title: 'Children' },
  { id: 'changes', title: 'Changes to this policy' },
];

export default function Privacy() {
  useTitle('Privacy policy');
  const [active, setActive] = useState(SECTIONS[0].id);
  const mail = `mailto:${PERSON.email}?subject=${encodeURIComponent('Privacy request')}`;

  /* highlight the section you are reading in the side list */
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    const io = new IntersectionObserver((entries) => {
      const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (seen) setActive(seen.target.id);
    }, { rootMargin: '-20% 0px -65% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="pv">
      <section className="container pv-intro" aria-labelledby="pv-title">
        <p className="eyebrow load-in">Privacy policy</p>
        <h1 className="display pv-title load-in" id="pv-title" style={{ '--i': 1 }}>
          Privacy, <em className="accent">in plain words.</em>
        </h1>
        <p className="pv-updated load-in" style={{ '--i': 2 }}>Last updated {UPDATED}</p>
      </section>

      {/* the short version */}
      <section className="container pv-short load-in" style={{ '--i': 3 }} aria-label="The short version">
        <article className="pv-card">
          <p className="pv-card__no">01</p>
          <h2>What I collect</h2>
          <p>Only what you choose to send me through the contact form: your name, email, topic and message.</p>
        </article>
        <article className="pv-card">
          <p className="pv-card__no">02</p>
          <h2>What I don’t do</h2>
          <p>No analytics, no ads, no tracking cookies. I never sell or share your details for marketing.</p>
        </article>
        <article className="pv-card">
          <p className="pv-card__no">03</p>
          <h2>Your choice</h2>
          <p>Ask me at any time to see, correct or delete what you sent. One email is enough.</p>
        </article>
      </section>

      {/* the full version */}
      <section className="container pv-main" aria-labelledby="pv-full-title">
        <nav className="pv-toc" aria-label="Sections">
          <p className="pv-toc__label"><i aria-hidden="true" />The full version</p>
          <ol>
            {SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className={active === s.id ? 'is-active' : ''} aria-current={active === s.id ? 'true' : undefined}>
                  <span>{String(i + 1).padStart(2, '0')}</span>{s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="pv-body">
          <h2 className="sr-only" id="pv-full-title">The full version</h2>

          <section id="who" className="pv-sec">
            <h3><span>01</span>Who I am</h3>
            <p>
              This is the portfolio of {PERSON.name}, a UI/UX designer based in {PERSON.location}. I am responsible for any
              personal information you share through this site. You can reach me at{' '}
              <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a>.
            </p>
          </section>

          <section id="collect" className="pv-sec">
            <h3><span>02</span>What I collect, and why</h3>
            <p>When you send a message through the <Link to="/contact">contact form</Link>, I receive:</p>
            <ul>
              <li>your name and email address, so I can reply to you;</li>
              <li>the topic and your message, so I understand what you need.</li>
            </ul>
            <p>
              Nothing is sent until you press <b>Send</b>. The Moodboard and Services tools only fill in the contact form for you;
              they send nothing on their own. I use your details only to answer you and, if we work together, to run the project.
              I don’t add you to mailing lists.
            </p>
          </section>

          <section id="browser" className="pv-sec">
            <h3><span>03</span>What stays in your browser</h3>
            <p>
              A few small settings are saved in your own browser (local and session storage) to make the site work nicely.
              They never leave your device and are not used to track you:
            </p>
            <ul>
              <li>whether you have already seen the intro animation, so it doesn’t play every time;</li>
              <li>your best score in the <Link to="/playground">Playground</Link> game;</li>
              <li>your <Link to="/moodboard">Moodboard</Link> while you build it, cleared when you close the tab.</li>
            </ul>
            <p>You can clear them any time in your browser settings.</p>
          </section>

          <section id="services" className="pv-sec">
            <h3><span>04</span>Services this site uses</h3>
            <p>Like most websites, this one relies on a few trusted services. When a page loads them, they may receive basic technical data such as your IP address and browser type:</p>
            <dl className="pv-services">
              <div><dt>Supabase</dt><dd>stores my projects, images and the messages you send through the contact form.</dd></div>
              <div><dt>Namecheap</dt><dd>hosts the website and keeps standard server logs for security.</dd></div>
              <div><dt>Google Fonts</dt><dd>serves the typefaces used on the site.</dd></div>
              <div><dt>YouTube</dt><dd>plays the project videos, in its privacy-enhanced (no-cookie) mode. YouTube’s own policy applies once you play a video.</dd></div>
            </dl>
            <p>Each of these services handles data under its own privacy policy.</p>
          </section>

          <section id="keep" className="pv-sec">
            <h3><span>05</span>How long I keep it</h3>
            <p>
              I keep messages for as long as we are talking or working together, and for up to {KEEP} after our last contact,
              so I can follow up on past conversations. After that, I delete them. If we sign a project together, I keep the
              records I need for it for as long as the law requires.
            </p>
          </section>

          <section id="rights" className="pv-sec">
            <h3><span>06</span>Your rights</h3>
            <p>You can ask me at any time to:</p>
            <ul>
              <li>tell you what information I have about you;</li>
              <li>correct it if something is wrong;</li>
              <li>delete it.</li>
            </ul>
            <p>Email me at <a href={mail}>{PERSON.email}</a> and I will reply within two working days.</p>
          </section>

          <section id="children" className="pv-sec">
            <h3><span>07</span>Children</h3>
            <p>This site is meant for businesses and adults. I don’t knowingly collect information from children under 13. If you think a child has sent me their details, let me know and I will delete them.</p>
          </section>

          <section id="changes" className="pv-sec">
            <h3><span>08</span>Changes to this policy</h3>
            <p>If the way this site handles information changes, for example if I add analytics, I will update this page and the date at the top.</p>
          </section>

          <div className="pv-end">
            <p>Questions about your data?</p>
            <a className="btn btn--pink" href={mail}>Email me <Arrow /></a>
          </div>
        </div>
      </section>
    </div>
  );
}
