import { useEffect } from 'react';

/* ==========================================================================
   The carried piece of work (shared element). Where a section is marked
   data-carry, the main work image of the section before it lifts off the
   page, floats to the middle of the screen as the marked section arrives,
   then lands on that section's front image and becomes it.
   Sections scroll normally; nothing is stacked, dimmed or made see-through.
   Reduced motion: off. Used on Home (Featured files -> Discover).
   ========================================================================== */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

function srcOf(img) {
  return img.currentSrc || img.src || '';
}

export default function useScenes(pathname) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    /* ---- the carried card ---- */
    const card = document.createElement('div');
    card.className = 'carry';
    card.setAttribute('aria-hidden', 'true');
    card.innerHTML = '<img alt="" class="carry__a"><img alt="" class="carry__b">';
    document.body.appendChild(card);
    const [imgA, imgB] = card.querySelectorAll('img');

    let scenes = [];        /* { el, carry } */
    let hand = null;        /* the handover in progress: { k, a, b } */
    let hidden = [];
    let raf = 0;

    function collect() {
      const found = [...document.querySelectorAll('main section')]
        .filter((s) => s.offsetHeight > 220 && !s.closest('[data-no-story]'));
      const outer = found.filter((s) => !found.some((o) => o !== s && o.contains(s)));
      scenes = outer.map((el) => ({ el, carry: el.hasAttribute('data-carry') }));
      hand = null;
    }

    /* the work image a scene hands over (leaving: the biggest one on screen)
       or receives (arriving: its first big one) */
    function pick(sec, leaving, vw, vh) {
      let best = null;
      let score = 0;
      sec.querySelectorAll('img').forEach((m) => {
        if (!m.complete || !m.naturalWidth) return;
        const r = m.getBoundingClientRect();
        if (r.width < 160 || r.height < 110 || r.left < -2 || r.right > vw + 2) return;
        if ((!hidden.includes(m) && getComputedStyle(m).visibility === 'hidden') || Number(getComputedStyle(m).opacity) < 0.3) return;
        if (leaving) {
          if (r.bottom < 0 || r.top > vh) return;
          const s = r.width * r.height;
          if (s > score) { score = s; best = m; }
        } else {
          /* arriving: the biggest image facing you (on a spinning ring
             that is the front card), top-most first if they tie */
          const s = r.width * r.height - r.top;
          if (r.width * r.height > 40000 && s > score) { score = s; best = m; }
        }
      });
      return best;
    }

    /* the part of an image you can actually see (its tile may crop it) */
    function clipOf(img) {
      let el = img.parentElement;
      for (let i = 0; i < 4 && el && el !== document.body; i += 1, el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (cs.overflow !== 'visible' || cs.overflowX !== 'visible' || cs.overflowY !== 'visible') return el;
      }
      return null;
    }
    function seen(img, clip) {
      const r = img.getBoundingClientRect();
      if (!clip) return r;
      const c = clip.getBoundingClientRect();
      const left = Math.max(r.left, c.left); const top = Math.max(r.top, c.top);
      const right = Math.min(r.right, c.right); const bottom = Math.min(r.bottom, c.bottom);
      return { left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
    }

    function hide(list) {
      hidden.forEach((m) => { if (!list.includes(m)) m.style.visibility = ''; });
      list.forEach((m) => { if (m) m.style.visibility = 'hidden'; });
      hidden = list.filter(Boolean);
    }

    function tick() {
      raf = requestAnimationFrame(tick);
      if (!scenes.length) return;
      const vh = window.innerHeight;
      const vw = document.documentElement.clientWidth;

      /* is a marked section arriving right now? */
      let k = -1;
      let t = 0;
      for (let i = 1; i < scenes.length; i += 1) {
        const top = scenes[i].el.getBoundingClientRect().top;
        const p = clamp((vh * 1.02 - top) / (vh * 0.9));
        if (p > 0 && p < 1) { if (scenes[i].carry) { k = i; t = p; } break; }
      }
      if (k < 0) {
        if (hand) { hand = null; hide([]); }
        card.style.opacity = '0';
        return;
      }
      if (!hand || hand.k !== k) {
        const a = pick(scenes[k - 1].el, true, vw, vh);
        const b = pick(scenes[k].el, false, vw, vh * 3);
        hand = { k, a, b, ca: a && clipOf(a), cb: b && clipOf(b) };
        if (a) imgA.src = srcOf(a);
        if (b) imgB.src = srcOf(b);
      }
      /* the arriving scene may move its pictures (a ring that spins):
         keep landing on whichever one is in front */
      if (t < 0.9) {
        const nb = pick(scenes[k].el, false, vw, vh * 3);
        if (nb && nb !== hand.b) {
          hand.b = nb;
          hand.cb = clipOf(nb);
          imgB.src = srcOf(nb);
        }
      }
      const { a, b } = hand;
      if (!a && !b) { card.style.opacity = '0'; return; }

      /* where it is: on A -> the middle -> on B */
      const ra = a && seen(a, hand.ca);
      const rb = b && seen(b, hand.cb);
      const cw = Math.min(300, vw * 0.42);
      const aspect = mix(ra ? ra.height / ra.width : 0.66, rb ? rb.height / rb.width : 0.66, smooth(clamp((t - 0.35) / 0.3)));
      const mid = { left: vw / 2 - cw / 2, top: vh * 0.42 - (cw * aspect) / 2, width: cw, height: cw * aspect };
      let box; let rot; let o = 1;
      if (t < 0.45) {
        const u = smooth(clamp(t / 0.45));
        const from = ra || mid;
        box = { left: mix(from.left, mid.left, u), top: mix(from.top, mid.top, u), width: mix(from.width, mid.width, u), height: mix(from.height, mid.height, u) };
        rot = -5 * u;
        if (!ra) o = u;
      } else if (t < 0.58) {
        box = mid;
        rot = -5;
      } else {
        const u = smooth(clamp((t - 0.58) / 0.42));
        const to = rb || mid;
        box = { left: mix(mid.left, to.left, u), top: mix(mid.top, to.top, u), width: mix(mid.width, to.width, u), height: mix(mid.height, to.height, u) };
        rot = -5 * (1 - u);
        if (!rb) o = 1 - u;
      }
      /* the picture turns from A's into B's while it floats */
      const swap = !a ? 1 : !b ? 0 : smooth(clamp((t - 0.42) / 0.2));
      imgB.style.opacity = swap.toFixed(3);
      const radius = mix(8, 18, Math.sin(Math.PI * t));
      card.style.borderRadius = `${radius.toFixed(1)}px`;
      card.style.width = `${box.width.toFixed(1)}px`;
      card.style.height = `${box.height.toFixed(1)}px`;
      card.style.transform = `translate3d(${box.left.toFixed(1)}px, ${box.top.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      card.style.setProperty('--lift', Math.sin(Math.PI * t).toFixed(3));
      card.style.opacity = o.toFixed(3);
      /* the real images make room for the one in flight */
      hide(t > 0.01 && t < 0.99 ? [a, b] : []);
    }

    let pending = 0;
    const mo = new MutationObserver(() => { clearTimeout(pending); pending = setTimeout(collect, 200); });
    const start = setTimeout(() => {
      collect();
      const main = document.querySelector('main');
      if (main) mo.observe(main, { childList: true, subtree: true });
      raf = requestAnimationFrame(tick);
    }, 250);

    return () => {
      clearTimeout(start);
      clearTimeout(pending);
      cancelAnimationFrame(raf);
      mo.disconnect();
      hide([]);
      card.remove();
    };
  }, [pathname]);
}
