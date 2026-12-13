import { useState } from 'react';
import { pad } from '../../lib/utils.js';
import { Art, SmartImage } from '../ui.jsx';
import Lightbox from '../gallery/Lightbox.jsx';
import { CaseEnd, CaseHeader, ChapterHead, Concept, ofKind, sectionsOf } from './CaseParts.jsx';

/* ==========================================================================
   Photography case study — one shoot / series per project.
     01 The idea        (case study: challenges)
     02 References      (gallery kind "moodboard" / "sketch")
     03 The plan        (case study sections, each may have an image)
     04 The series      (gallery kind "final", in order, size full/half/third)
     05 In the edit     (any photo with a "before" image → slider)
   ========================================================================== */
export default function PhotoStory({ p, cs }) {
  const refs = ofKind(p, 'moodboard', 'sketch');
  const plan = sectionsOf(cs);
  const photos = ofKind(p, 'final');
  const edits = p.gallery.filter((g) => g.src && g.before);
  const bts = ofKind(p, 'bts');
  const [open, setOpen] = useState(null);

  const lightList = photos.map((g, i) => ({ id: `ph${i}`, src: g.src, title: g.caption || `Frame ${pad(i + 1)}`, category: g.settings || p.title }));
  let no = 0;
  const next = () => pad((no += 1));

  return (
    <article className="ct ct--photo">
      <CaseHeader
        p={p}
        cs={cs}
        label="Photo series"
        facts={[
          ['Role', p.role],
          ['Timeline', p.timeline],
          ['Frames', photos.length ? pad(photos.length) : null],
          ['Gear & edit', p.tools.join(' · ')],
        ]}
      />

      {/* the opening frame, full width */}
      <div className="container load-in" style={{ '--i': 4 }}>
        <figure className="ph-open">
          <SmartImage src={photos[0]?.src || p.heroImage || p.cover} alt={photos[0]?.caption || p.title} fallback={<Art seed={p.slug} label="Opening frame" />} />
          {photos[0]?.settings && <figcaption>{photos[0].settings}</figcaption>}
        </figure>
      </div>

      <Concept text={cs?.challenges} cite="The idea" />

      {refs.length > 0 && (
        <section className="container section" aria-labelledby="ph-refs">
          <ChapterHead no={next()} title="References &" accent="mood." id="ph-refs" note="What the series was built from: references, light and colour studies." />
          <div className="ph-board" data-reveal>
            <span className="ph-board__name">moodboard</span>
            {refs.map((g, i) => (
              <figure className="ph-board__item" key={`${g.src}-${i}`} style={{ '--r': `${(i % 2 ? 1 : -1) * (1 + (i % 3))}deg` }}>
                <SmartImage src={g.src} alt={g.caption || `Reference ${i + 1}`} />
                {g.caption && <figcaption>{g.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      {plan.length > 0 && (
        <section className="container section" aria-labelledby="ph-plan">
          <ChapterHead no={next()} title="The" accent="plan." id="ph-plan" note="Shot list, light and the decisions made before the shoot." />
          <ol className="ph-plan">
            {plan.map((s, i) => (
              <li className="ph-plan__row" key={`${s.title}-${i}`} data-reveal>
                <span className="ph-plan__no">{pad(i + 1)}</span>
                <div>
                  <h3 className="display ph-plan__title">{s.title}</h3>
                  {s.body && <p>{s.body}</p>}
                </div>
                {s.src && <SmartImage className="ph-plan__img" src={s.src} alt={s.title} />}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="container section" aria-labelledby="ph-series">
        <ChapterHead no={next()} title="The" accent="series." id="ph-series" note={photos.length ? `${photos.length} frames, in the order they're meant to be seen. Tap one to see it full size.` : 'Photos appear here as soon as they are added.'} />
        <div className="ph-series">
          {(photos.length ? photos : Array.from({ length: 5 }, () => null)).map((g, i) => (
            <figure className={`ph-frame ph-frame--${g?.size || (i % 3 ? 'half' : 'full')}`} key={i} data-reveal>
              {g ? (
                <button type="button" className="ph-frame__btn" onClick={() => setOpen(i)} aria-label={`Open frame ${i + 1}${g.caption ? `: ${g.caption}` : ''}`}>
                  <SmartImage src={g.src} alt={g.caption || `${p.title}, frame ${i + 1}`} />
                </button>
              ) : (
                <div className="ph-frame__btn"><Art seed={`${p.slug}${i}`} label={`Frame ${pad(i + 1)}`} /></div>
              )}
              <figcaption>
                <span className="ph-frame__no">{pad(i + 1)}</span>
                <span>{g?.caption || ''}</span>
                {g?.settings && <span className="ph-frame__exif">{g.settings}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {edits.length > 0 && (
        <section className="container section" aria-labelledby="ph-edit">
          <ChapterHead no={next()} title="In the" accent="edit." id="ph-edit" note="Drag the handle to compare the straight-out-of-camera shot with the final." />
          <div className="ph-edits">
            {edits.map((g, i) => <BeforeAfter key={`${g.src}-${i}`} g={g} />)}
          </div>
        </section>
      )}

      {bts.length > 0 && (
        <section className="container section" aria-labelledby="ph-bts">
          <ChapterHead no={next()} title="Behind the" accent="camera." id="ph-bts" />
          <div className="ct-grid">
            {bts.map((g, i) => (
              <figure className="ct-grid__item" key={`${g.src}-${i}`} data-reveal>
                <SmartImage src={g.src} alt={g.caption || 'Behind the scenes'} />
                {g.caption && <figcaption>{g.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      <CaseEnd p={p} cs={cs} question={<>( Back to the <em className="accent">photos?</em> )</>} />

      <Lightbox list={lightList} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
    </article>
  );
}

/* Before / after: the final sits on top and is cut at the handle. */
function BeforeAfter({ g }) {
  const [at, setAt] = useState(50);
  return (
    <figure className="ph-ba" style={{ '--at': `${at}%` }} data-reveal>
      <div className="ph-ba__stage">
        <SmartImage className="ph-ba__img" src={g.before} alt={`${g.caption || 'Photo'}, before editing`} />
        <SmartImage className="ph-ba__img ph-ba__img--after" src={g.src} alt={`${g.caption || 'Photo'}, after editing`} />
        <span className="ph-ba__tag ph-ba__tag--b" aria-hidden="true">Before</span>
        <span className="ph-ba__tag ph-ba__tag--a" aria-hidden="true">After</span>
        <span className="ph-ba__line" aria-hidden="true"><span>↔</span></span>
        <input
          className="ph-ba__range"
          type="range"
          min="0"
          max="100"
          value={at}
          onChange={(e) => setAt(Number(e.target.value))}
          aria-label={`Compare before and after${g.caption ? `: ${g.caption}` : ''}`}
        />
      </div>
      {(g.caption || g.settings) && (
        <figcaption>{g.caption}{g.settings && <span className="ph-frame__exif">{g.settings}</span>}</figcaption>
      )}
    </figure>
  );
}
