import { useEffect, useRef } from 'react';
import { ScrollTrigger } from '../../lib/gsap.js';
import { pad, safeUrl } from '../../lib/utils.js';
import { Art, SmartImage, VideoEmbed, isShortVideo } from '../ui.jsx';
import { CaseEnd, CaseHeader, ChapterHead, Concept, ofKind, sectionsOf } from './CaseParts.jsx';

/* ==========================================================================
   Motion & video case study — one film / animation (or one set of shorts)
   per project.
     The film first      (case study video_url, else the project's first video)
     01 The idea         (case study: challenges)
     02 Storyboard       (gallery kind "storyboard" / "sketch")
     03 Style frames     (gallery kind "styleframe")
     04 Production       (case study sections → an edit timeline)
     05 Behind the scenes(gallery kind "bts")
     06 More cuts        (the other videos: shorts, versions, BTS clips)
   ========================================================================== */
const isVertical = (v) => v?.kind === 'short' || isShortVideo(v?.url || '');

export default function FilmStory({ p, cs }) {
  const csVideo = safeUrl(cs?.video_url);
  const items = p.videoItems;
  const main = csVideo ? { url: csVideo, title: cs?.outcome_heading } : items[0] || null;
  const more = items.filter((v) => v.url !== main?.url);
  const board = ofKind(p, 'storyboard', 'sketch');
  const frames = ofKind(p, 'styleframe');
  const bts = ofKind(p, 'bts');
  const stages = sectionsOf(cs);
  const shorts = items.filter(isVertical).length;
  let no = 0;
  const next = () => pad((no += 1));

  return (
    <article className="ct ct--film">
      <CaseHeader
        p={p}
        cs={cs}
        label={items.length > 1 ? 'Video work' : 'Film'}
        facts={[
          ['Role', p.role],
          ['Timeline', p.timeline],
          ['Pieces', items.length > 1 ? `${pad(items.length)}${shorts ? ` · ${shorts} short${shorts > 1 ? 's' : ''}` : ''}` : null],
          ['Tools', p.tools.join(' · ')],
        ]}
      />

      {/* the film first — that's what people came for */}
      <div className="container load-in" style={{ '--i': 4 }}>
        <div className={`fm-screen${isVertical(main) ? ' fm-screen--tall' : ''}`}>
          <div className="fm-screen__bar" aria-hidden="true"><span className="fm-rec" />{main?.title || p.title}<span>{isVertical(main) ? '9:16' : '16:9'}</span></div>
          <div className="fm-screen__video">
            {main ? (
              <VideoEmbed url={main.url} title={main.title || p.title} />
            ) : (
              <div className="fm-screen__empty">
                <SmartImage src={p.heroImage || p.cover} alt="" fallback={<Art seed={p.slug} />} />
                <span>The final film goes here</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <Concept text={cs?.challenges} cite="The idea" />

      {board.length > 0 && (
        <section className="container section" aria-labelledby="fm-board">
          <ChapterHead no={next()} title="The" accent="storyboard." id="fm-board" note="Frame by frame, before anything moved." />
          <ol className="fm-board">
            {board.map((g, i) => (
              <li className="fm-panel" key={`${g.src}-${i}`} data-reveal>
                <span className="fm-panel__no">SC {pad(i + 1)}</span>
                <div className="fm-panel__img"><SmartImage src={g.src} alt={g.caption || `Storyboard frame ${i + 1}`} /></div>
                {g.caption && <p>{g.caption}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {frames.length > 0 && (
        <section className="container section" aria-labelledby="fm-style">
          <ChapterHead no={next()} title="Style" accent="frames." id="fm-style" note="The look, locked before animating." />
          <div className="fm-frames">
            {frames.map((g, i) => (
              <figure className="fm-frame" key={`${g.src}-${i}`} data-reveal>
                <SmartImage src={g.src} alt={g.caption || `Style frame ${i + 1}`} />
                <figcaption><span>Frame {pad(i + 1)}</span>{g.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {stages.length > 0 && <Production no={next()} stages={stages} />}

      {bts.length > 0 && (
        <section className="container section" aria-labelledby="fm-bts">
          <ChapterHead no={next()} title="Behind the" accent="scenes." id="fm-bts" />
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

      {more.length > 0 && (
        <section className="container section" aria-labelledby="fm-more">
          <ChapterHead no={next()} title="More" accent="cuts." id="fm-more" note={`${more.length} more video${more.length > 1 ? 's' : ''} from this project.`} />
          <div className="fm-more">
            {more.map((v, i) => (
              <figure className={`fm-clip${isVertical(v) ? ' fm-clip--tall' : ''}`} key={v.url} data-reveal>
                <div className="fm-clip__video"><VideoEmbed url={v.url} title={v.title || `${p.title} video ${i + 2}`} /></div>
                <figcaption>
                  <span className="fm-clip__no">{pad(i + 2)}</span>
                  <span>{v.title || (isVertical(v) ? 'Short' : 'Video')}</span>
                  {v.note && <small>{v.note}</small>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <CaseEnd p={p} cs={cs} question={<>( Play it <em className="accent">again?</em> )</>} />
    </article>
  );
}

/* Production stages drawn as an edit timeline: one clip per stage, and a
   playhead that runs across the track as you read down the stages. */
function Production({ no, stages }) {
  const root = useRef(null);
  useEffect(() => {
    const el = root.current;
    const st = ScrollTrigger.create({
      trigger: el.querySelector('.fm-stages'),
      start: 'top 70%',
      end: 'bottom 60%',
      onUpdate: (self) => el.style.setProperty('--play', self.progress.toFixed(3)),
    });
    return () => st.kill();
  }, [stages.length]);

  return (
    <section className="container section" aria-labelledby="fm-prod" ref={root}>
      <ChapterHead no={no} title="In" accent="production." id="fm-prod" note="From the first rough cut to the final export." />
      <div className="fm-track" aria-hidden="true">
        <div className="fm-track__ruler">{stages.map((_, i) => <span key={i}>00:{pad(i * 10)}</span>)}</div>
        <div className="fm-track__clips">
          {stages.map((s, i) => <span className="fm-track__clip" key={i} style={{ '--h': i }}>{s.title}</span>)}
        </div>
        <span className="fm-track__head" />
      </div>
      <ol className="fm-stages">
        {stages.map((s, i) => (
          <li className="fm-stage" key={`${s.title}-${i}`} data-reveal style={{ '--h': i }}>
            <span className="fm-stage__no">{pad(i + 1)}</span>
            <h3 className="display fm-stage__title">{s.title}</h3>
            {s.body && <p>{s.body}</p>}
            {s.src && <SmartImage className="fm-stage__img" src={s.src} alt={s.title} />}
          </li>
        ))}
      </ol>
    </section>
  );
}
