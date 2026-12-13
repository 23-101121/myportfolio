import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTitle } from '../hooks/useTitle.js';
import { useProjects } from '../hooks/useProjects.js';
import { Arrow } from '../components/ui.jsx';
import { analyse, corsUrl, inkOn, loadImage } from '../lib/palette.js';
import '../styles/pages/moodboard.css';

/* ==========================================================================
   Moodboard — "Moodboard your project".
   A client picks what we're making, a feeling, a palette, a type pairing and
   references; a paper moodboard builds itself on the right. It can be sent
   to the Contact form (subject + message filled in, like the Services brief
   builder) or downloaded as a PNG.
   Palettes are real: every project cover is read in the browser (lib/palette.js)
   and its colours + mood numbers rank the projects for each feeling.
   The board is kept in sessionStorage, so it survives a trip to Contact and back.
   ========================================================================== */

const KINDS = ['Website', 'Brand identity', 'Mobile app', 'Dashboard', 'UI/UX design', 'Something else'];

/* each feeling scores a cover from its colour numbers (0–1 each) */
const FEELINGS = [
  { id: 'bold', label: 'Bold', score: (s) => s.sat * 0.7 + s.contrast * 0.8 },
  { id: 'calm', label: 'Calm', score: (s) => (1 - s.sat) * 0.5 + s.cool * 1.2 + (1 - s.contrast) * 0.4 },
  { id: 'playful', label: 'Playful', score: (s) => s.variety * 0.9 + s.sat * 0.5 + s.light * 0.2 },
  { id: 'luxury', label: 'Luxury', score: (s) => (1 - s.light) * 0.8 + (1 - s.sat) * 0.3 + s.contrast * 0.2 },
  { id: 'warm', label: 'Warm', score: (s) => s.warm * 1.4 + s.sat * 0.2 },
  { id: 'minimal', label: 'Minimal', score: (s) => s.light * 0.7 + (1 - s.sat) * 0.5 + (1 - s.variety) * 0.4 },
];

/* type pairings: heading + body. `css` = Google Fonts families not already on the site */
const TYPES = [
  { id: 'poster', name: 'Poster', head: 'Anton', headWeight: 400, upper: true, body: 'Inter', fits: ['bold', 'playful'] },
  { id: 'editorial', name: 'Editorial', head: 'Playfair Display', headWeight: 500, italic: true, body: 'Inter', fits: ['luxury', 'calm', 'warm'] },
  { id: 'modern', name: 'Modern', head: 'Space Grotesk', headWeight: 600, body: 'Inter', fits: ['minimal', 'bold'], css: 'Space+Grotesk:wght@600' },
  { id: 'elegant', name: 'Elegant', head: 'Cormorant Garamond', headWeight: 600, body: 'Montserrat', fits: ['luxury', 'minimal', 'calm'], css: 'Cormorant+Garamond:wght@600&family=Montserrat:wght@400' },
  { id: 'friendly', name: 'Friendly', head: 'Fredoka', headWeight: 600, body: 'Nunito', fits: ['playful', 'warm'], css: 'Fredoka:wght@600&family=Nunito:wght@400' },
  { id: 'handmade', name: 'Handmade', head: 'Caveat', headWeight: 600, body: 'Inter', fits: ['warm', 'playful', 'calm'] },
];
const FONTS_ID = 'mb-fonts';
const FONTS_HREF = `https://fonts.googleapis.com/css2?${TYPES.filter((t) => t.css).map((t) => `family=${t.css}`).join('&')}&display=swap`;

const MAX_REFS = 4;
const STORE = 'gf-moodboard-v1';
const EMPTY = { name: '', kind: '', feelings: [], palette: '', type: '', refs: [] };
const fontStack = (f) => `"${f}", system-ui, sans-serif`;
const joinAnd = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);

function readStore() {
  try { return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(STORE) || '{}') }; } catch { return EMPTY; }
}

export default function Moodboard() {
  useTitle('Moodboard your project');
  const navigate = useNavigate();
  const { projects, loading } = useProjects();
  const [board, setBoard] = useState(readStore);
  const [moods, setMoods] = useState({}); /* slug -> { colors, stats } */
  const [allPalettes, setAllPalettes] = useState(false);
  const [allRefs, setAllRefs] = useState(false);
  const [saving, setSaving] = useState(false);
  const boardRef = useRef(null);

  useEffect(() => { sessionStorage.setItem(STORE, JSON.stringify(board)); }, [board]);
  const set = (patch) => setBoard((b) => ({ ...b, ...patch }));

  /* the extra fonts for the type pairings, only on this page */
  useEffect(() => {
    if (document.getElementById(FONTS_ID)) return;
    const link = document.createElement('link');
    link.id = FONTS_ID;
    link.rel = 'stylesheet';
    link.href = FONTS_HREF;
    document.head.appendChild(link);
  }, []);

  /* read every cover's colours, a few at a time */
  const withCover = useMemo(() => projects.filter((p) => p.cover), [projects]);
  useEffect(() => {
    let alive = true;
    const queue = [...withCover];
    const worker = async () => {
      while (alive && queue.length) {
        const p = queue.shift();
        try {
          const m = await analyse(p.cover);
          if (alive) setMoods((all) => ({ ...all, [p.slug]: m }));
        } catch { /* image can't be read: just skip it */ }
      }
    };
    Promise.all([worker(), worker(), worker()]);
    return () => { alive = false; };
  }, [withCover]);

  /* projects ranked by the chosen feelings (original order when none) */
  const ranked = useMemo(() => {
    const list = withCover.filter((p) => moods[p.slug]);
    if (!board.feelings.length) return list;
    const score = (p) => board.feelings.reduce((sum, id) => sum + (FEELINGS.find((f) => f.id === id)?.score(moods[p.slug].stats) || 0), 0);
    return [...list].sort((a, b) => score(b) - score(a));
  }, [withCover, moods, board.feelings]);

  const bySlug = useMemo(() => Object.fromEntries(projects.map((p) => [p.slug, p])), [projects]);
  const palProject = bySlug[board.palette];
  const colors = moods[board.palette]?.colors || [];
  const type = TYPES.find((t) => t.id === board.type);
  const refs = board.refs.map((s) => bySlug[s]).filter(Boolean);
  const feelingLabels = board.feelings.map((id) => FEELINGS.find((f) => f.id === id)?.label).filter(Boolean);
  const steps = [board.kind, board.feelings.length, board.palette, board.type, board.refs.length].filter(Boolean).length;

  const toggleFeeling = (id) => setBoard((b) => ({
    ...b,
    feelings: b.feelings.includes(id) ? b.feelings.filter((f) => f !== id) : [...b.feelings, id].slice(-2),
  }));
  const toggleRef = (slug) => setBoard((b) => ({
    ...b,
    refs: b.refs.includes(slug) ? b.refs.filter((s) => s !== slug) : b.refs.length < MAX_REFS ? [...b.refs, slug] : b.refs,
  }));

  /* "Surprise me": a random feeling, then the best palette, type and references for it */
  const surprise = () => {
    const f = FEELINGS[Math.floor(Math.random() * FEELINGS.length)];
    const list = withCover.filter((p) => moods[p.slug]).sort((a, b) => f.score(moods[b.slug].stats) - f.score(moods[a.slug].stats));
    const fits = TYPES.filter((t) => t.fits.includes(f.id));
    setBoard((b) => ({
      ...b,
      kind: b.kind || KINDS[Math.floor(Math.random() * (KINDS.length - 1))],
      feelings: [f.id],
      palette: list[0]?.slug || '',
      type: fits[Math.floor(Math.random() * fits.length)]?.id || 'poster',
      refs: list.slice(0, MAX_REFS).map((p) => p.slug),
    }));
  };

  /* ---- send to Contact ---- */
  const send = () => {
    const lines = [
      `Hi Ganna, I made a moodboard for ${board.name.trim() ? `my project “${board.name.trim()}”` : 'my project'}${board.kind && board.kind !== 'Something else' ? ` (${board.kind.toLowerCase()})` : ''}.`,
      feelingLabels.length ? `Feeling: ${feelingLabels.join(' + ')}` : '',
      colors.length ? `Colours: ${colors.join(' ')} (from the ${palProject?.title} palette)` : '',
      type ? `Type: ${type.head} + ${type.body} (${type.name})` : '',
      refs.length ? `References: ${joinAnd(refs.map((p) => p.title))}` : '',
      '',
      'A bit more about it: ',
    ].filter((l, i, a) => l || (i > 0 && a[i - 1]));
    const subject = board.kind || 'Something else';
    navigate(`/contact?${new URLSearchParams({ subject, message: lines.join('\n').slice(0, 2000) })}`);
  };

  /* ---- download as PNG (drawn on a canvas, same layout as the board) ---- */
  const download = async () => {
    setSaving(true);
    try {
      const blob = await drawBoard({ board, colors, type, refs, feelingLabels, palProject });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `moodboard-${(board.name.trim() || 'my-project').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (err) {
      console.error('Moodboard download failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const palettes = allPalettes ? ranked : ranked.slice(0, 6);
  const refList = allRefs ? ranked : ranked.slice(0, 9);
  const reading = loading || (withCover.length > 0 && Object.keys(moods).length < Math.min(withCover.length, 6));

  return (
    <div className="mb">
      <section className="container mb-intro" aria-labelledby="mb-title">
        <div>
          <p className="eyebrow load-in">Moodboard</p>
          <h1 className="display mb-title load-in" id="mb-title" style={{ '--i': 1 }}>
            Moodboard your <em className="accent">project.</em>
          </h1>
        </div>
        <div className="mb-intro__side load-in" style={{ '--i': 2 }}>
          <p className="lead">Not sure how to describe the look you want? Pick a feeling, a palette, a typeface and a few references. The board builds itself, and you can send it straight to me.</p>
          <p className="mb-note">Every palette here is read from the real colours of one of my projects.</p>
        </div>
      </section>

      <section className="container mb-ws load-in" style={{ '--i': 3 }} aria-label="Moodboard builder">
        {/* ---------- the choices ---------- */}
        <div className="mb-panel">
          <div className="mb-panel__head">
            <span className="mb-progress" aria-label={`${steps} of 5 steps done`}><i style={{ '--p': steps / 5 }} />{steps}/5</span>
            <button type="button" className="mb-text-btn" onClick={surprise} disabled={!ranked.length}>✦ Surprise me</button>
          </div>

          <fieldset className="mb-step">
            <legend><span>01</span> What are we making?</legend>
            <div className="mb-chips">
              {KINDS.map((k) => (
                <button type="button" key={k} className="mb-chip" aria-pressed={board.kind === k} onClick={() => set({ kind: board.kind === k ? '' : k })}>{k}</button>
              ))}
            </div>
            <label className="mb-field">
              <span>Project name <em>(optional)</em></span>
              <input type="text" maxLength={40} value={board.name} onChange={(e) => set({ name: e.target.value.normalize('NFC') })} placeholder="e.g. Nile Café" />
            </label>
          </fieldset>

          <fieldset className="mb-step">
            <legend><span>02</span> How should it feel? <em>(up to 2)</em></legend>
            <div className="mb-chips">
              {FEELINGS.map((f) => (
                <button type="button" key={f.id} className="mb-chip" aria-pressed={board.feelings.includes(f.id)} onClick={() => toggleFeeling(f.id)}>{f.label}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mb-step">
            <legend><span>03</span> Pick a palette</legend>
            {reading && !ranked.length ? <p className="mb-wait">Reading the colours of my projects…</p> : (
              <>
                <div className="mb-palettes">
                  {palettes.map((p) => (
                    <button type="button" key={p.slug} className="mb-pal" aria-pressed={board.palette === p.slug} onClick={() => set({ palette: board.palette === p.slug ? '' : p.slug })}>
                      <span className="mb-pal__sw" aria-hidden="true">{moods[p.slug].colors.map((c) => <i key={c} style={{ background: c }} />)}</span>
                      <span className="mb-pal__name">{p.title}</span>
                    </button>
                  ))}
                </div>
                {ranked.length > 6 && (
                  <button type="button" className="mb-text-btn" onClick={() => setAllPalettes((v) => !v)}>{allPalettes ? 'Show fewer' : `Show all ${ranked.length}`}</button>
                )}
              </>
            )}
          </fieldset>

          <fieldset className="mb-step">
            <legend><span>04</span> Pick a type pairing</legend>
            <div className="mb-types">
              {TYPES.map((t) => {
                const fits = board.feelings.some((f) => t.fits.includes(f));
                return (
                  <button type="button" key={t.id} className="mb-type" aria-pressed={board.type === t.id} onClick={() => set({ type: board.type === t.id ? '' : t.id })}>
                    <span className="mb-type__aa" style={{ fontFamily: fontStack(t.head), fontWeight: t.headWeight, fontStyle: t.italic ? 'italic' : 'normal' }} aria-hidden="true">Aa</span>
                    <span className="mb-type__name">{t.name}{fits && <b className="mb-fit">Fits</b>}</span>
                    <span className="mb-type__fonts">{t.head} + {t.body}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="mb-step">
            <legend><span>05</span> Pick references <em>({board.refs.length}/{MAX_REFS})</em></legend>
            {reading && !ranked.length ? <p className="mb-wait">Loading my projects…</p> : (
              <>
                <div className="mb-refs">
                  {refList.map((p) => {
                    const i = board.refs.indexOf(p.slug);
                    return (
                      <button type="button" key={p.slug} className="mb-ref" aria-pressed={i > -1} aria-label={p.title} onClick={() => toggleRef(p.slug)} disabled={i < 0 && board.refs.length >= MAX_REFS}>
                        <img src={corsUrl(p.cover)} crossOrigin="anonymous" alt="" loading="lazy" />
                        {i > -1 && <b aria-hidden="true">{i + 1}</b>}
                      </button>
                    );
                  })}
                </div>
                {ranked.length > 9 && (
                  <button type="button" className="mb-text-btn" onClick={() => setAllRefs((v) => !v)}>{allRefs ? 'Show fewer' : `Show all ${ranked.length}`}</button>
                )}
              </>
            )}
          </fieldset>
        </div>

        {/* ---------- the board ---------- */}
        <div className="mb-stage">
          <div className="mb-board-wrap">
            <span className="mb-board__name" aria-hidden="true">Moodboard · {board.name.trim() || 'Your project'}</span>
            <div className="mb-board" ref={boardRef} aria-live="polite" aria-label="Your moodboard">
              <header className="mb-b-head">
                <div>
                  <p className="mb-b-kicker">{[board.kind && board.kind !== 'Something else' ? board.kind : 'Project', 'Moodboard'].join(' · ')}</p>
                  <h2
                    className="mb-b-title"
                    style={type ? { fontFamily: fontStack(type.head), fontWeight: type.headWeight, fontStyle: type.italic ? 'italic' : 'normal', textTransform: type.upper ? 'uppercase' : 'none' } : undefined}
                  >
                    {board.name.trim() || 'Your project'}
                  </h2>
                </div>
                <p className="mb-b-words">
                  {feelingLabels.length ? feelingLabels.join(' · ') : <span className="mb-empty-text">Pick a feeling</span>}
                </p>
              </header>

              <div className={`mb-b-refs mb-b-refs--${Math.max(1, refs.length)}`}>
                {refs.length ? refs.map((p) => (
                  <figure key={p.slug} className="mb-b-img">
                    <img src={corsUrl(p.cover)} crossOrigin="anonymous" alt={p.title} />
                    <figcaption>{p.title}</figcaption>
                  </figure>
                )) : <div className="mb-empty">Your references go here</div>}
              </div>

              <div className="mb-b-bottom">
                <div className="mb-b-palette">
                  {colors.length ? colors.map((c) => (
                    <span key={c} className="mb-b-sw" style={{ background: c, color: inkOn(c) }}><small>{c}</small></span>
                  )) : <div className="mb-empty">Your palette goes here</div>}
                </div>
                <div className="mb-b-type">
                  {type ? (
                    <>
                      <span className="mb-b-aa" style={{ fontFamily: fontStack(type.head), fontWeight: type.headWeight, fontStyle: type.italic ? 'italic' : 'normal' }}>Aa</span>
                      <div>
                        <p className="mb-b-fonts">{type.head} <span>/ headings</span></p>
                        <p className="mb-b-fonts">{type.body} <span>/ text</span></p>
                        <p className="mb-b-sample" style={{ fontFamily: fontStack(type.body) }}>This is how your words will read.</p>
                      </div>
                    </>
                  ) : <div className="mb-empty">Your type goes here</div>}
                </div>
              </div>
            </div>
          </div>

          <div className="mb-actions">
            <button type="button" className="btn btn--pink" onClick={send} disabled={steps < 2}>Send this board to Ganna <Arrow /></button>
            <button type="button" className="btn btn--ghost" onClick={download} disabled={steps < 2 || saving}>{saving ? 'Saving…' : 'Download PNG'}</button>
            <button type="button" className="mb-text-btn" onClick={() => setBoard(EMPTY)} disabled={!steps && !board.name}>Start over</button>
          </div>
          <p className="mb-hint">
            {steps < 2 ? 'Make at least two choices to send or download your board.' : 'Sending opens the contact form with your board already written in. You can edit it there.'}
          </p>
        </div>
      </section>

      <section className="container mb-foot">
        <p>Prefer to just talk? <Link to="/contact">Write to me directly <Arrow /></Link></p>
      </section>
    </div>
  );
}

/* ==========================================================================
   PNG export — draws the same board on a 1600 × 1200 canvas.
   ========================================================================== */
const PAPER = '#f2eadc';
const INK = '#181512';
const INK_SOFT = 'rgba(24, 21, 18, 0.55)';
const LINE = 'rgba(24, 21, 18, 0.16)';

function coverDraw(ctx, img, x, y, w, h) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function refBoxes(n, x, y, w, h, g) {
  if (n === 1) return [[x, y, w, h]];
  if (n === 2) return [[x, y, (w - g) / 2, h], [x + (w + g) / 2, y, (w - g) / 2, h]];
  const big = (w - g) * 0.6;
  const side = w - g - big;
  if (n === 3) return [[x, y, big, h], [x + big + g, y, side, (h - g) / 2], [x + big + g, y + (h + g) / 2, side, (h - g) / 2]];
  const sh = (h - 2 * g) / 3;
  return [[x, y, big, h], [x + big + g, y, side, sh], [x + big + g, y + sh + g, side, sh], [x + big + g, y + 2 * (sh + g), side, sh]];
}

async function drawBoard({ board, colors, type, refs, feelingLabels, palProject }) {
  const W = 1600;
  const H = 1200;
  const P = 70;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const head = type?.head || 'Anton';
  const headW = type?.headWeight || 400;
  const headI = type?.italic ? 'italic ' : '';
  const body = type?.body || 'Inter';
  await Promise.all([
    document.fonts.load(`${headI}${headW} 80px "${head}"`),
    document.fonts.load(`400 24px "${body}"`),
    document.fonts.load('600 20px "Inter"'),
  ]);
  const imgs = await Promise.all(refs.map((p) => loadImage(p.cover).catch(() => null)));

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  /* header */
  ctx.fillStyle = INK_SOFT;
  ctx.font = '600 20px "Inter", sans-serif';
  ctx.fillText([board.kind && board.kind !== 'Something else' ? board.kind : 'Project', 'Moodboard'].join(' · ').toUpperCase(), P, P + 18);
  ctx.fillStyle = INK;
  ctx.font = `${headI}${headW} 84px "${head}", sans-serif`;
  const title = board.name.trim().normalize('NFC') || 'Your project'; /* NFC: accents typed as separate marks land on the wrong letter in canvas */
  ctx.fillText(type?.upper ? title.toUpperCase() : title, P, P + 112);
  ctx.textAlign = 'right';
  ctx.font = `${headI}${headW} 40px "${head}", sans-serif`;
  ctx.fillText(feelingLabels.join(' · '), W - P, P + 108);
  ctx.textAlign = 'left';
  ctx.fillStyle = LINE;
  ctx.fillRect(P, P + 140, W - 2 * P, 2);

  /* references */
  const top = P + 170;
  const refH = 560;
  refBoxes(Math.max(1, imgs.length), P, top, W - 2 * P, refH, 16).forEach(([x, y, w, h], i) => {
    ctx.save();
    roundRect(ctx, x, y, w, h, 10);
    ctx.clip();
    if (imgs[i]) coverDraw(ctx, imgs[i], x, y, w, h);
    else { ctx.fillStyle = 'rgba(24,21,18,0.06)'; ctx.fillRect(x, y, w, h); }
    ctx.restore();
  });

  /* palette */
  const by = top + refH + 40;
  const bh = H - by - P - 40;
  const palW = (W - 2 * P) * 0.55;
  const sw = colors.length ? (palW - 10 * (colors.length - 1)) / colors.length : 0;
  colors.forEach((c, i) => {
    const x = P + i * (sw + 10);
    ctx.fillStyle = c;
    roundRect(ctx, x, by, sw, bh, 10);
    ctx.fill();
    ctx.fillStyle = inkOn(c);
    ctx.font = '600 18px "Inter", sans-serif';
    ctx.fillText(c, x + 16, by + bh - 18);
  });

  /* type */
  const tx = P + palW + 50;
  ctx.fillStyle = INK;
  if (type) {
    ctx.font = `${headI}${headW} 150px "${head}", sans-serif`;
    ctx.fillText('Aa', tx, by + 140);
    const ix = tx + ctx.measureText('Aa').width + 36;
    ctx.font = '600 24px "Inter", sans-serif';
    ctx.fillText(`${head} / headings`, ix, by + 50);
    ctx.fillText(`${body} / text`, ix, by + 88);
    ctx.fillStyle = INK_SOFT;
    ctx.font = `400 20px "${body}", sans-serif`;
    ctx.fillText('This is how your words will read.', ix, by + 130);
  }

  /* footer */
  ctx.fillStyle = INK_SOFT;
  ctx.font = '600 16px "Inter", sans-serif';
  ctx.fillText(palProject ? `Palette from “${palProject.title}”` : '', P, H - P + 10);
  ctx.textAlign = 'right';
  ctx.fillText('Made on gannafares.com/moodboard', W - P, H - P + 10);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('empty canvas'))), 'image/png'));
}
