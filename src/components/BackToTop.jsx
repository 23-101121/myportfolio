import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getLenis } from '../lib/smoothScroll.js';

/* "Back to top" — on every page. Shows once you have scrolled down a bit;
   the ring around it fills as you read further. On the Resume page it sits
   above the round "download CV" button. */
const RAISED = ['/resume'];

export default function BackToTop() {
  const { pathname } = useLocation();
  const [shown, setShown] = useState(false);
  const ring = useRef(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setShown(y > window.innerHeight * 0.8);
      if (ring.current) ring.current.style.strokeDashoffset = String(100 - (max > 0 ? Math.min(1, y / max) : 0) * 100);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  const toTop = () => {
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { duration: 1.4 });
    else window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    /* move keyboard focus back to the top of the page too */
    document.getElementById('main')?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      className={`totop${shown ? ' is-shown' : ''}${RAISED.includes(pathname) ? ' is-raised' : ''}`}
      onClick={toTop}
      aria-label="Back to top"
      tabIndex={shown ? 0 : -1}
    >
      <svg className="totop__ring" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="18" pathLength="100" />
        <circle ref={ring} cx="20" cy="20" r="18" pathLength="100" className="totop__fill" />
      </svg>
      <svg className="totop__arrow" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="totop__label" aria-hidden="true">back to top</span>
    </button>
  );
}
