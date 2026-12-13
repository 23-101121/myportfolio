/* ==========================================================================
   Device frames — each kind of project is shown on the screen it was made for:
   web → browser window (long screenshots scroll inside it on hover),
   desktop → app window, wide → car display, kiosk → ATM screen, tv → TV,
   game → game screen, mobile → phone, watch → smartwatch, art → no frame.
   Images are NEVER cropped and never enlarged past their real size. Finished
   mockups and images that don't match the device are shown without a frame.

   Which frame a project gets is decided by deviceFor(project) from its
   type / category / platforms. To force one, add a `showcase` column to the
   projects table with one of: web, desktop, wide, kiosk, tv, game, mobile,
   watch, art.
   ========================================================================== */
import { useEffect, useRef, useState } from 'react';
import { SmartImage } from './ui.jsx';

export const DEVICES = ['web', 'desktop', 'wide', 'kiosk', 'tv', 'game', 'mobile', 'watch', 'art'];

export function deviceFor(p) {
  if (!p) return 'desktop';
  if (DEVICES.includes(p.showcase)) return p.showcase;
  const text = `${p.title || ''} ${p.type || ''} ${p.category || ''}`.toLowerCase();
  const plats = (p.platforms || []).join(' ').toLowerCase();
  const all = `${text} ${plats}`;
  if (/photograph|digital art|painting/.test(text)) return 'art';
  /* posters, logos, identity mockups: the artwork itself, no screen around it
     (a brand *website* like Wok & Bowl has type "Brand experience" → web) */
  if (/\bbranding\b|rebrand|poster|print|logo/.test(`${p.title || ''} ${p.type || ''}`.toLowerCase())) return 'art';
  if (/wearable|watch/.test(all)) return 'watch';
  if (/kiosk|atm/.test(all)) return 'kiosk';
  if (/automotive|hmi|cockpit/.test(text)) return 'wide';
  if (/\btv\b/.test(text)) return 'tv';
  if (/mobile app|educational game/.test(text) || (/mobile/.test(plats) && !/website|dashboard/.test(plats))) return 'mobile';
  if (/\bgame\b/.test(text)) return 'game';
  if (p.liveUrl) return 'web';
  if (/web|website|interactive|platform|marketplace|brand/.test(text)) return 'web';
  if (/3d|video/.test(text)) return 'art';
  return 'desktop';
}

/* Phones and watches sit side by side; everything else is a big screen. */
export const isSmallDevice = (device) => device === 'mobile' || device === 'watch';

function hostOf(url) {
  try { return new URL(url).host; } catch { return null; }
}

/* A screenshot that's taller than its window scrolls inside it on hover
   (mouse) or can be scrolled with a finger (touch). */
function ScrollingShot({ src, alt, fallback, onLoaded }) {
  const boxRef = useRef(null);
  const [shift, setShift] = useState(0);
  const measure = () => {
    const box = boxRef.current;
    const img = box?.querySelector('img');
    if (!box || !img) return;
    setShift(Math.max(0, img.offsetHeight - box.clientHeight));
  };
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (boxRef.current) ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      className={`dv__scroll${shift > 8 ? ' can-scroll' : ''}`}
      ref={boxRef}
      style={{ '--shift': `${shift}px`, '--dur': `${Math.min(8, 1.5 + shift / 600)}s` }}
    >
      <SmartImage src={src} alt={alt} fallback={fallback} onLoad={(e) => { measure(); onLoaded?.(e); }} />
      {shift > 8 && <span className="dv__hint" aria-hidden="true">Hover to scroll ↓</span>}
    </div>
  );
}

/* Should this image get the device frame? Only real, full-size screens do.
   Finished mockups (e.g. a phone already drawn in the image), small images and
   images whose shape doesn't match the device are shown as they are. */
function fitsFrame(device, w, h) {
  if (!w || !h) return true; /* not loaded yet: assume it fits */
  const r = w / h;
  switch (device) {
    case 'mobile': return w >= 300 && r >= 0.4 && r <= 0.5;   /* a raw phone screen, ~9:19.5 */
    case 'watch': return w >= 160 && r >= 0.75 && r <= 0.9;
    case 'web': return w >= 800 && (r >= 1.2 || r <= 0.8);    /* a desktop screen or a long full page */
    case 'wide': return w >= 800 && r >= 1.6;                 /* a wide car display */
    case 'desktop':
    case 'kiosk':
    case 'tv':
    case 'game': return w >= 600 && r >= 1.2;                 /* a landscape screen */
    default: return false;
  }
}

export function DeviceFrame({ device: projectDevice = 'desktop', src, alt = '', fallback, url, className = '' }) {
  const [size, setSize] = useState(null);
  /* a long full-page screenshot in a desktop project (e.g. a dashboard's
     landing page) gets the browser window that scrolls on hover, like websites */
  const device = projectDevice === 'desktop' && size && fitsFrame('web', size.w, size.h) && size.h / size.w > 1.25 ? 'web' : projectDevice;
  useEffect(() => setSize(null), [src]);
  const onLoad = (e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight });
  /* never enlarge an image past its real width (that's what makes it blurry) */
  const capStyle = size ? { maxWidth: `${size.w}px` } : undefined;

  const framed = device !== 'art' && fitsFrame(device, size?.w, size?.h);
  if (!framed) {
    return (
      <div className={`dv dv--art ${className}`} style={capStyle}>
        <SmartImage src={src} alt={alt} fallback={fallback} onLoad={onLoad} />
      </div>
    );
  }
  const bar = device === 'web' || device === 'desktop';
  const host = device === 'web' ? hostOf(url) : null;
  return (
    <div className={`dv dv--${device} ${className}`} style={capStyle}>
      {bar && (
        <div className="dv__bar" aria-hidden="true">
          <span className="dv__dots"><i /><i /><i /></span>
          {device === 'web' && <span className="dv__url">{host || 'website'}</span>}
        </div>
      )}
      <div className="dv__screen">
        {device === 'web'
          ? <ScrollingShot src={src} alt={alt} fallback={fallback} onLoaded={onLoad} />
          : <SmartImage src={src} alt={alt} fallback={fallback} onLoad={onLoad} />}
      </div>
    </div>
  );
}
