import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from '../../lib/gsap.js';
import { pad, projectPath } from '../../lib/utils.js';
import { setScrollLocked } from '../../lib/smoothScroll.js';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { Arrow } from '../ui.jsx';

/* ==========================================================================
   Lightbox: one image at a time, uncropped. Arrows / ← → keys / swipe to
   move, Esc or the backdrop to close, thumbnails along the bottom, and a
   link to the project the image belongs to.
   ========================================================================== */
export default function Lightbox({ list, index, onIndex, onClose }) {
  const box = useRef(null);
  const closeBtn = useRef(null);
  const thumbs = useRef(null);
  const open = index != null && list[index];
  const f = open ? list[index] : null;
  useFocusTrap(box, Boolean(open), closeBtn);

  const go = (d) => onIndex((index + d + list.length) % list.length);

  useEffect(() => {
    if (!open) return undefined;
    setScrollLocked(true);
    document.documentElement.classList.add('lb-open');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) gsap.fromTo(box.current, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' });
    return () => {
      setScrollLocked(false);
      document.documentElement.classList.remove('lb-open');
    };
  }, [Boolean(open)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return undefined;
    function key(e) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    }
    document.addEventListener('keydown', key);
    thumbs.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    return () => document.removeEventListener('keydown', key);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  /* swipe on touch screens */
  const swipe = useRef(null);
  const onDown = (e) => { swipe.current = e.clientX; };
  const onUp = (e) => {
    if (swipe.current == null) return;
    const dx = e.clientX - swipe.current;
    swipe.current = null;
    if (Math.abs(dx) > 50 && list.length > 1) go(dx < 0 ? 1 : -1);
  };

  if (!open) return null;
  const many = list.length > 1;

  return (
    <div className="lb" ref={box} role="dialog" aria-modal="true" aria-label={`${f.title}, image ${index + 1} of ${list.length}`} data-lenis-prevent>
      <div className="lb__top">
        <p className="lb__count"><b>{pad(index + 1)}</b> / {pad(list.length)}</p>
        <p className="lb__cat">{f.category || 'Project'}</p>
        <button type="button" className="lb__close" ref={closeBtn} onClick={onClose} aria-label="Close">
          <span aria-hidden="true">×</span>
        </button>
      </div>

      <div
        className="lb__stage"
        onPointerDown={onDown}
        onPointerUp={onUp}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        {many && <button type="button" className="lb__nav lb__nav--prev" onClick={() => go(-1)} aria-label="Previous image">←</button>}
        <img key={f.id} className="lb__img" src={f.src} alt={`${f.title}${f.category ? ` (${f.category})` : ''}`} draggable="false" />
        {many && <button type="button" className="lb__nav lb__nav--next" onClick={() => go(1)} aria-label="Next image">→</button>}
      </div>

      <div className="lb__foot">
        <h2 className="lb__title display">{f.title}</h2>
        {f.project && (
          <Link className="btn btn--pink lb__link" to={projectPath(f.project)} onClick={onClose}>
            Open the project <Arrow />
          </Link>
        )}
      </div>

      {many && (
        <div className="lb__thumbs" ref={thumbs}>
          {list.map((t, i) => (
            <button
              type="button"
              key={t.id}
              className="lb__thumb"
              aria-current={i === index}
              aria-label={`Show image ${i + 1}: ${t.title}`}
              onClick={() => onIndex(i)}
            >
              <img src={t.src} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
