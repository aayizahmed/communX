import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Reusable typographic reveal using masked baseline word or character animation.
 * Preserves full screen-reader accessibility via aria-label on container.
 */
export default function SplitTextReveal({
  text,
  as: Tag = 'h2',
  mode = 'words', // 'words' | 'chars'
  trigger = 'scroll', // 'scroll' | 'immediate' | 'manual'
  active = true,
  className = '',
  delay = 0,
  stagger = 0.045,
  duration = 0.95,
  yPercent = 112,
  start = 'top 86%',
  scrub = false,
}) {
  const containerRef = useRef(null);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targets = el.querySelectorAll('.cx-split-unit');
    if (!targets.length) return undefined;

    if (prefersReduced) {
      gsap.set(targets, { yPercent: 0, opacity: 1, rotate: 0 });
      return undefined;
    }

    if (trigger === 'manual') {
      if (!active) {
        gsap.set(targets, { yPercent, opacity: 0 });
        return undefined;
      }
      const ctx = gsap.context(() => {
        gsap.fromTo(
          targets,
          { yPercent, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration,
            delay,
            stagger,
            ease: 'power4.out',
            clearProps: 'willChange',
          }
        );
      }, el);
      return () => ctx.revert();
    }

    const ctx = gsap.context(() => {
      if (trigger === 'immediate') {
        gsap.fromTo(
          targets,
          { yPercent, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration,
            delay,
            stagger,
            ease: 'power4.out',
            clearProps: 'willChange',
          }
        );
      } else {
        gsap.fromTo(
          targets,
          { yPercent, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration,
            delay,
            stagger,
            ease: 'power4.out',
            clearProps: 'willChange',
            scrollTrigger: {
              trigger: el,
              start,
              end: scrub ? 'top 38%' : undefined,
              scrub: scrub ? 0.6 : false,
              once: !scrub,
            },
          }
        );
      }
    }, el);

    return () => ctx.revert();
  }, [text, mode, trigger, active, delay, stagger, duration, yPercent, start, scrub]);

  const renderUnits = () => {
    if (mode === 'chars') {
      return text.split('').map((char, idx) => (
        <span className="cx-split-char-wrap" key={idx} aria-hidden="true">
          <span className="cx-split-char cx-split-unit">
            {char === ' ' ? '\u00A0' : char}
          </span>
        </span>
      ));
    }

    const words = text.split(' ');
    return words.map((word, idx) => (
      <React.Fragment key={idx}>
        <span className="cx-split-mask" aria-hidden="true">
          <span className="cx-split-inner cx-split-unit">{word}</span>
        </span>
        {idx < words.length - 1 ? ' ' : ''}
      </React.Fragment>
    ));
  };

  return (
    <Tag ref={containerRef} className={className} aria-label={text}>
      {renderUnits()}
    </Tag>
  );
}
