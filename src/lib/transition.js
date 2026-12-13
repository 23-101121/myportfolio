/* ==========================================================================
   Page changes as chapter cards.
   Leaving a page: a paper-coloured card wipes up over the screen with the
   next chapter's name ("Chapter 03 — Projects"), the route changes behind
   it, then the card lifts off the new page. Reduced motion: instant.
   ========================================================================== */
import gsap from 'gsap';
import { NAV } from './nav.js';

export const LEAVE_MS = 560;

/* "Chapter 03 · Projects" for a path */
function chapterFor(to) {
  const path = to.split(/[?#]/)[0];
  const i = NAV.findIndex((n) => n.match(path));
  if (path.startsWith('/project/')) return { no: 'Case file', name: 'A project' };
  if (path.startsWith('/case-study/')) return { no: 'Case file', name: 'Case study' };
  if (path.startsWith('/category/')) return { no: 'Category', name: 'The work' };
  if (path.startsWith('/privacy')) return { no: 'The small print', name: 'Privacy' };
  if (path.startsWith('/faq')) return { no: 'Questions', name: 'FAQ' };
  if (path.startsWith('/moodboard')) return { no: 'Studio', name: 'Moodboard' };
  if (path.startsWith('/thank-you')) return { no: 'The end', name: 'Thank you' };
  if (path.startsWith('/projects/list')) return { no: 'Index', name: 'All projects' };
  if (i === -1) return { no: 'Detour', name: 'This way' };
  return { no: `Chapter ${String(i + 1).padStart(2, '0')}`, name: NAV[i].label };
}

let card = null;
function getCard() {
  if (card && document.body.contains(card)) return card;
  card = document.createElement('div');
  card.className = 'cut';
  card.setAttribute('aria-hidden', 'true');
  card.innerHTML = '<p class="cut__note">next chapter →</p><p class="cut__no"></p><p class="cut__name"></p><span class="cut__line"></span>';
  document.body.appendChild(card);
  return card;
}

export function leaveTo(navigate, to) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    navigate(to);
    return;
  }
  const el = getCard();
  const { no, name } = chapterFor(to);
  el.querySelector('.cut__no').textContent = no;
  el.querySelector('.cut__name').textContent = name;
  document.documentElement.classList.add('is-leaving');
  gsap.killTweensOf(el);
  gsap.set(el, { display: 'grid', yPercent: 100, borderRadius: '40% 40% 0 0 / 12% 12% 0 0' });
  gsap.timeline()
    .to(el, { yPercent: 0, borderRadius: '0% 0% 0 0 / 0% 0% 0 0', duration: 0.5, ease: 'expo.inOut' })
    .fromTo(el.querySelectorAll('.cut__no, .cut__name, .cut__note'), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'expo.out', stagger: 0.05 }, 0.25)
    .fromTo(el.querySelector('.cut__line'), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'expo.out' }, 0.3);
  setTimeout(() => navigate(to), LEAVE_MS);
}

/* Called once the new page is in place: the card lifts off. */
export function arrive() {
  if (!card || getComputedStyle(card).display === 'none') return;
  gsap.killTweensOf(card);
  gsap.to(card, {
    yPercent: -100,
    borderRadius: '0 0 40% 40% / 0 0 12% 12%',
    duration: 0.75,
    delay: 0.15,
    ease: 'expo.inOut',
    onComplete: () => gsap.set(card, { display: 'none' }),
  });
}
