import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useTitle } from '../hooks/useTitle.js';
import portrait from '../assets/about/me/cafe-laptop.jpg';
import { EDUCATION, EXPERIENCE, INTERESTS, LANGUAGES, PERSON, PROFILE, SKILLS, TOOLS, VOLUNTEERING } from '../data/resume.js';
import '../styles/pages/resume.css';

/* ==========================================================================
   Resume — the whole page is the CV: dark, pink, Anton + Playfair, the
   photo inside a design-tool selection box, and a QR code to the portfolio.
   The downloadable PDF is the same content laid out on one A4 page (print CSS).
   Content: src/data/resume.js · Photo: the import above.
   Download: public/Ganna-Fares-CV.pdf — re-export after editing the data
   (open this page, Ctrl+P → Save as PDF; the print layout is the sheet only).
   ========================================================================== */
const PDF = '/Ganna-Fares-CV.pdf';

const hostOf = (url) => { try { const u = new URL(url); return (u.host + u.pathname).replace(/^www\./, '').replace(/\/$/, ''); } catch { return url; } };

function Label({ children }) {
  return <h2 className="cv-label"><i aria-hidden="true">✦</i>{children}</h2>;
}

function QR({ url }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0c0c0c', light: '#ffffff' } })
      .then((s) => live && setSvg(s))
      .catch(() => {});
    return () => { live = false; };
  }, [url]);
  return <span className="cv-qr__code" role="img" aria-label={`QR code to ${hostOf(url)}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Entry({ title, org, note, period, place, points, inline }) {
  return (
    <article className="cv-entry">
      <header className="cv-entry__head">
        <h3 className="cv-entry__title">{title}</h3>
        {period && <span className="cv-entry__period">{period}</span>}
      </header>
      {(org || note || place) && <p className="cv-entry__org">{[org, note, place].filter(Boolean).join(' · ')}</p>}
      {points?.length > 0 && (inline
        ? <p className="cv-entry__inline">{points.join(' ')}</p>
        : <ul className="cv-entry__points">{points.map((t) => <li key={t}>{t}</li>)}</ul>)}
    </article>
  );
}

export function CvSheet() {
  const contacts = [
    PERSON.location && { k: 'Based in', label: PERSON.location },
    PERSON.email && { k: 'Email', label: PERSON.email, href: `mailto:${PERSON.email}` },
    PERSON.phone && { k: 'Phone', label: PERSON.phone, href: `tel:${PERSON.phone.replace(/\s/g, '')}` },
    PERSON.website && { k: 'Portfolio', label: hostOf(PERSON.website), href: PERSON.website },
    PERSON.linkedin && { k: 'LinkedIn', label: hostOf(PERSON.linkedin), href: PERSON.linkedin },
    PERSON.behance && { k: 'Behance', label: hostOf(PERSON.behance), href: PERSON.behance },
    PERSON.instagram && { k: 'Instagram', label: `@${new URL(PERSON.instagram).pathname.split('/').filter(Boolean).pop()}`, href: PERSON.instagram },
  ].filter(Boolean);
  const [first, ...rest] = PERSON.name.split(' ');

  return (
    <article className="cv" aria-label={`${PERSON.name} — CV`}>
      {/* print-style crop marks in the corners */}
      <span className="cv-crop cv-crop--tl" aria-hidden="true" /><span className="cv-crop cv-crop--tr" aria-hidden="true" />
      <span className="cv-crop cv-crop--bl" aria-hidden="true" /><span className="cv-crop cv-crop--br" aria-hidden="true" />

      <header className="cv-hero">
        {/* the photo, selected like a layer in a design tool */}
        <figure className="cv-photo">
          <span className="cv-photo__tag" aria-hidden="true">ganna.jpg</span>
          <div className="cv-photo__img"><img src={portrait} alt={PERSON.name} /></div>
          <span className="cv-photo__h cv-photo__h--tl" aria-hidden="true" /><span className="cv-photo__h cv-photo__h--tr" aria-hidden="true" />
          <span className="cv-photo__h cv-photo__h--bl" aria-hidden="true" /><span className="cv-photo__h cv-photo__h--br" aria-hidden="true" />
          <span className="cv-photo__size" aria-hidden="true">W 1260 × H 1600</span>
          <svg className="cv-photo__cursor" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3l15 7.5-6.6 1.6L9.6 19z" /></svg>
        </figure>

        <div className="cv-intro">
          <p className="cv-hi">Hello, I’m</p>
          <h1 className="cv-name">{first} <em>{rest.join(' ')}</em></h1>
          <ul className="cv-roles">{PERSON.roles.map((r) => <li key={r}>{r}</li>)}</ul>
          <Label>About me</Label>
          {PROFILE.map((t) => <p className="cv-text" key={t.slice(0, 24)}>{t}</p>)}
        </div>
      </header>

      <div className="cv-body">
        <aside className="cv-side">
          <section className="cv-contact-sec">
            <Label>Contact</Label>
            <ul className="cv-contact">
              {contacts.map((c) => (
                <li key={c.k}><span>{c.k}</span>{c.href ? <a href={c.href}>{c.label}</a> : c.label}</li>
              ))}
            </ul>
            {PERSON.website && (
              <a className="cv-qr" href={PERSON.website}>
                <QR url={PERSON.website} />
                <span>Scan for my<br /><em>portfolio</em></span>
              </a>
            )}
          </section>
          <section>
            <Label>Education</Label>
            {EDUCATION.map((e) => (
              <article className="cv-edu" key={e.title}>
                <h3>{e.title}</h3>
                <p>{e.org}</p>
                {e.detail && <p className="cv-dim">{e.detail}</p>}
                {e.period && <p className="cv-pink">{e.period}</p>}
              </article>
            ))}
          </section>
          <section>
            <Label>Skills</Label>
            <div className="cv-skills">
              {SKILLS.map((g) => (
                <div key={g.group}>
                  <h3>{g.group}</h3>
                  <ul className="cv-pills cv-pills--soft">{g.items.map((s) => <li key={s}>{s}</li>)}</ul>
                </div>
              ))}
            </div>
          </section>
          <section>
            <Label>Tools</Label>
            <ul className="cv-tools">
              {TOOLS.map((t) => (
                <li key={t.name}><span className="cv-tool" style={{ '--h': t.hue }} aria-hidden="true">{t.abbr}</span>{t.name}</li>
              ))}
            </ul>
          </section>
          <section>
            <Label>Languages</Label>
            <ul className="cv-langs">{LANGUAGES.map((l) => <li key={l.name}>{l.name}{l.level && <span> · {l.level}</span>}</li>)}</ul>
          </section>
          <section>
            <Label>Interests</Label>
            <ul className="cv-pills">{INTERESTS.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
        </aside>

        <div className="cv-main">
          <section>
            <Label>Experience</Label>
            {EXPERIENCE.map((e) => <Entry key={e.role} title={e.role} org={e.org} note={e.note} period={e.period} points={e.points} />)}
          </section>
          <section>
            <Label>Volunteering</Label>
            <div className="cv-vol">
              {VOLUNTEERING.map((v) => <Entry key={v.role} title={v.role} org={v.org} place={v.place} period={v.period} points={v.points} inline />)}
            </div>
          </section>
        </div>
      </div>

      <footer className="cv-foot">
        <span>References available upon request</span>
        <span className="cv-foot__mark">GF<i>.</i></span>
      </footer>
    </article>
  );
}

export default function Resume() {
  useTitle('Resume');
  return (
    <div className="cv-page">
      <CvSheet />
      {/* the one download button: always in the corner */}
      <a className="cv-fab" href={PDF} download="Ganna-Fares-CV.pdf" aria-label="Download my CV as a PDF">
        CV <span aria-hidden="true">↓</span>
      </a>
    </div>
  );
}
