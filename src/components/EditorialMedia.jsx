import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const CLIP_FROM = {
  bottom: 'inset(100% 0% 0% 0%)',
  left: 'inset(0% 100% 0% 0%)',
  right: 'inset(0% 0% 0% 100%)',
  top: 'inset(0% 0% 100% 0%)',
};

/**
 * EditorialMedia — Responsive image frame with GSAP clip-path reveal and parallax.
 * Preserves aspect ratio, object-position, and hover zoom from sections.css.
 */
export default function EditorialMedia({
  media,
  ratio,
  reveal = 'bottom',
  parallax = 0,
  priority = false,
  cursorLabel,
  className = '',
}) {
  const frameRef = useRef(null);
  const innerRef = useRef(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const inner = innerRef.current;
    if (!frame || !inner) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      if (reveal && reveal !== 'none' && CLIP_FROM[reveal]) {
        gsap.fromTo(
          frame,
          { clipPath: CLIP_FROM[reveal] },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 1.15,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: frame,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }

      if (parallax) {
        gsap.fromTo(
          inner,
          { yPercent: -parallax / 2 },
          {
            yPercent: parallax / 2,
            ease: 'none',
            scrollTrigger: {
              trigger: frame,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
              invalidateOnRefresh: true,
            },
          }
        );
      }
    }, frame);

    return () => ctx.revert();
  }, [reveal, parallax]);

  const aspectRatio = ratio || media?.ratio || '16 / 9';

  return (
    <div
      ref={frameRef}
      className={`cx-media ${className}`.trim()}
      style={{ aspectRatio }}
      data-cursor={cursorLabel || undefined}
    >
      <div ref={innerRef} className="cx-media-inner">
        {media?.src ? (
          <img
            src={media.src}
            alt={media.alt || ''}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            className="cx-media-img"
            style={{ objectPosition: media.objectPosition || '50% 50%' }}
          />
        ) : null}
      </div>
    </div>
  );
}
