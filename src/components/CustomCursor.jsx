import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

/**
 * Minimal immersive communX custom cursor.
 * - Active only on fine-pointer desktop devices; disabled on touch and reduced-motion.
 * - Dual-layer tracking: crisp Royal Purple center dot + trailing Vibrant Pink glow ring.
 * - Zero React re-renders during pointer movement.
 */
export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const mqPointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mqPointer.matches || mqReduced.matches) return undefined;
    setEnabled(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return undefined;

    document.documentElement.classList.add('cx-has-custom-cursor');

    const dotX = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power2.out' });
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power2.out' });
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.24, ease: 'power3.out' });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.24, ease: 'power3.out' });

    const clearHoverStates = () => {
      ring.classList.remove('is-hover-btn', 'is-hover-link', 'is-hover-media');
      dot.classList.remove('is-hover-btn', 'is-hover-link', 'is-hover-media');
    };

    const onMove = (e) => {
      dot.classList.remove('is-hidden');
      ring.classList.remove('is-hidden');
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);

      const target = e.target;
      if (!target?.closest) return;

      const isButton = Boolean(
        target.closest('button, [role="button"], .cx-btn-primary, .cx-btn-outline')
      );
      const isLink = !isButton && Boolean(target.closest('a'));
      const isMedia =
        !isButton &&
        !isLink &&
        Boolean(target.closest('[data-cursor], .cx-media, .cx-card'));

      clearHoverStates();
      if (isButton) {
        ring.classList.add('is-hover-btn');
        dot.classList.add('is-hover-btn');
      } else if (isLink) {
        ring.classList.add('is-hover-link');
        dot.classList.add('is-hover-link');
      } else if (isMedia) {
        ring.classList.add('is-hover-media');
        dot.classList.add('is-hover-media');
      }
    };

    const onDown = () => {
      dot.classList.add('is-pressed');
      ring.classList.add('is-pressed');
    };

    const onUp = () => {
      dot.classList.remove('is-pressed');
      ring.classList.remove('is-pressed');
    };

    const onLeave = () => {
      dot.classList.add('is-hidden');
      ring.classList.add('is-hidden');
    };

    const onEnter = () => {
      dot.classList.remove('is-hidden');
      ring.classList.remove('is-hidden');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);

    return () => {
      document.documentElement.classList.remove('cx-has-custom-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div ref={ringRef} className="cx-cursor-ring is-hidden" aria-hidden="true" />
      <div ref={dotRef} className="cx-cursor-dot is-hidden" aria-hidden="true" />
    </>
  );
}
