/* ==========================================================================
   Palette — reads the real colours out of an image, in the browser.
   Used by the Moodboard page: every project cover gives a 5-colour palette
   plus a few numbers (how saturated, light, warm, varied it is) that the
   "feelings" use to rank projects. Results are cached for the session.
   ========================================================================== */

/* Images are loaded with CORS so the canvas can read their pixels. The extra
   query keeps this copy apart from the normal (non-CORS) cached copy. */
export const corsUrl = (url) => (url ? `${url}${url.includes('?') ? '&' : '?'}cors=1` : url);

export function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = corsUrl(url);
  });
}

export const toHex = ([r, g, b]) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

export function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

/* text on top of a swatch: dark or light, whichever reads better */
export function inkOn(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#181512' : '#f2eadc';
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const CACHE_KEY = 'gf-palettes-v1';
const memo = new Map(Object.entries(JSON.parse(sessionStorage.getItem(CACHE_KEY) || '{}')));
const save = () => {
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(memo))); } catch { /* storage full: fine */ }
};

/* { colors: ['#RRGGBB' x5], stats: { sat, light, warm, cool, variety, contrast } } */
export async function analyse(url) {
  if (memo.has(url)) return memo.get(url);
  const img = await loadImage(url);
  const W = 64;
  const H = Math.max(1, Math.round((W * img.naturalHeight) / img.naturalWidth));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, W, H);
  const { data } = ctx.getImageData(0, 0, W, H);

  /* bucket the pixels (4 bits per channel) and average each bucket */
  const bins = new Map();
  let n = 0; let sat = 0; let light = 0; let warm = 0; let cool = 0; let l2 = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const rgb = [data[i], data[i + 1], data[i + 2]];
    const key = ((rgb[0] >> 4) << 8) | ((rgb[1] >> 4) << 4) | (rgb[2] >> 4);
    const bin = bins.get(key) || { r: 0, g: 0, b: 0, c: 0 };
    bin.r += rgb[0]; bin.g += rgb[1]; bin.b += rgb[2]; bin.c += 1;
    bins.set(key, bin);
    const [h, s, l] = rgbToHsl(rgb);
    n += 1; sat += s; light += l; l2 += l * l;
    if (s > 0.2 && l > 0.12 && l < 0.92) {
      if (h < 60 || h >= 330) warm += 1;
      else if (h >= 170 && h < 270) cool += 1;
    }
  }
  n = n || 1;
  const ranked = [...bins.values()]
    .map((b) => ({ rgb: [b.r / b.c, b.g / b.c, b.b / b.c].map(Math.round), c: b.c }))
    .sort((a, b) => b.c - a.c);

  /* pick 5 colours that are clearly different from each other */
  const picked = [];
  for (const min of [60, 40, 24, 0]) {
    for (const cand of ranked) {
      if (picked.length >= 5) break;
      if (picked.every((p) => dist(p.rgb, cand.rgb) > min)) picked.push(cand);
    }
    if (picked.length >= 5) break;
  }
  const hues = new Set(picked.map((p) => rgbToHsl(p.rgb)).filter(([, s, l]) => s > 0.25 && l > 0.15 && l < 0.9).map(([h]) => Math.floor(h / 40)));
  const meanL = light / n;
  const result = {
    colors: picked.map((p) => toHex(p.rgb)),
    stats: {
      sat: sat / n,
      light: meanL,
      warm: warm / n,
      cool: cool / n,
      variety: Math.min(1, hues.size / 4),
      contrast: Math.min(1, Math.sqrt(Math.max(0, l2 / n - meanL * meanL)) * 3),
    },
  };
  memo.set(url, result);
  save();
  return result;
}
