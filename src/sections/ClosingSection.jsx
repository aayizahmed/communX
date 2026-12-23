import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, ArrowUp } from 'lucide-react';
import { CLOSING_CONTENT, MEDIA_SLOTS } from '../data/siteContent';
import SplitTextReveal from '../components/SplitTextReveal';
import EditorialMedia from '../components/EditorialMedia';

gsap.registerPlugin(ScrollTrigger);

/**
 * Section 08 — Final Immersive Closing Section.
 * Expanding central visual aperture and high-impact closing typography
 * right before the stage-curtain ShutterFooter reveals underneath.
 */
export default function ClosingSection({ onOpenContact, onNavigate }) {
  const sectionRef = useRef(null);
  const apertureRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const aperture = apertureRef.current;
    if (!section || !aperture) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        aperture,
        { clipPath: 'inset(12% 16% 12% 16%)', scale: 0.96 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            end: 'center center',
            scrub: 0.65,
          },
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="cx-closing"
      data-surface="dark"
      aria-label="Closing statement placeholder"
    >
      <div className="cx-container cx-closing-inner">
        <div ref={apertureRef} className="cx-closing-aperture">
          <EditorialMedia
            media={MEDIA_SLOTS.closingAperture}
            ratio="16 / 9"
            reveal="none"
            parallax={14}
            cursorLabel="communX"
          />
          <div className="cx-closing-aperture-overlay">
            <SplitTextReveal
              as="h2"
              text={CLOSING_CONTENT.heading}
              mode="words"
              className="type-display-xl cx-closing-heading"
              stagger={0.05}
              duration={1.0}
            />
            <p className="type-serif-accent cx-closing-tagline">
              {CLOSING_CONTENT.tagline}
            </p>
          </div>
        </div>

        <div className="cx-closing-actions">
          <button
            type="button"
            onClick={() => onOpenContact?.()}
            className="cx-closing-cta type-nav"
            data-cursor="OPEN"
          >
            <span>{CLOSING_CONTENT.ctaLabel}</span>
            <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('#hero')}
            className="cx-link-line type-nav cx-muted"
          >
            <span>{CLOSING_CONTENT.backTopLabel}</span>
            <ArrowUp size={14} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
