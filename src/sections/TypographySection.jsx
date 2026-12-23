import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MEDIA_SLOTS, TYPOGRAPHY_CONTENT } from '../data/siteContent';
import EditorialMedia from '../components/EditorialMedia';

gsap.registerPlugin(ScrollTrigger);

/**
 * Section 04 — Large Typography Composition.
 * Opposing horizontal scroll-scrubbed typographic tracks anchored by
 * a floating vertical parallax media inset on warm stone paper.
 */
export default function TypographySection() {
  const sectionRef = useRef(null);
  const track1Ref = useRef(null);
  const track2Ref = useRef(null);
  const track3Ref = useRef(null);
  const insetRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      // Bold opposing horizontal scroll tracks across the full wide text strips
      gsap.fromTo(
        track1Ref.current,
        { xPercent: 0 },
        {
          xPercent: -26,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        }
      );

      gsap.fromTo(
        track2Ref.current,
        { xPercent: -28 },
        {
          xPercent: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        }
      );

      gsap.fromTo(
        track3Ref.current,
        { xPercent: 0 },
        {
          xPercent: -22,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        }
      );

      gsap.fromTo(
        insetRef.current,
        { yPercent: 18 },
        {
          yPercent: -22,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.65,
            invalidateOnRefresh: true,
          },
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="cx-type-band"
      data-surface="light"
      aria-label="Oversized typography composition placeholder"
    >
      <div className="cx-container cx-type-band-head">
        <p className="type-caption cx-muted-dark cx-type-band-note">
          {TYPOGRAPHY_CONTENT.note}
        </p>
      </div>

      <div className="cx-type-tracks" aria-hidden="true">
        <div className="cx-type-track" ref={track1Ref}>
          <span className="type-display-xl cx-type-solid">{TYPOGRAPHY_CONTENT.bandOne}</span>
          <span className="cx-type-sep" />
          <span className="type-display-xl cx-type-outline">{TYPOGRAPHY_CONTENT.bandOne}</span>
          <span className="cx-type-sep" />
          <span className="type-display-xl cx-type-solid">{TYPOGRAPHY_CONTENT.bandOne}</span>
          <span className="cx-type-sep" />
          <span className="type-display-xl cx-type-outline">{TYPOGRAPHY_CONTENT.bandOne}</span>
        </div>

        <div className="cx-type-track" ref={track2Ref}>
          <span className="type-display-xl cx-type-outline">{TYPOGRAPHY_CONTENT.bandTwo}</span>
          <span className="cx-type-sep" />
          <span className="type-display-xl cx-type-solid">{TYPOGRAPHY_CONTENT.bandTwo}</span>
          <span className="cx-type-sep" />
          <span className="type-display-xl cx-type-outline">{TYPOGRAPHY_CONTENT.bandTwo}</span>
          <span className="cx-type-sep" />
          <span className="type-display-xl cx-type-solid">{TYPOGRAPHY_CONTENT.bandTwo}</span>
        </div>

        <div className="cx-type-track" ref={track3Ref}>
          <span className="type-display-xl cx-type-solid">{TYPOGRAPHY_CONTENT.bandThree}</span>
          <span className="cx-type-sep" />
          <span className="type-display-xl cx-type-outline">{TYPOGRAPHY_CONTENT.bandOne}</span>
          <span className="cx-type-sep" />
          <span className="type-display-xl cx-type-solid">{TYPOGRAPHY_CONTENT.bandThree}</span>
          <span className="cx-type-sep" />
          <span className="type-display-xl cx-type-outline">{TYPOGRAPHY_CONTENT.bandOne}</span>
        </div>
      </div>

      <div ref={insetRef} className="cx-type-inset">
        <EditorialMedia
          media={MEDIA_SLOTS.typeAccent}
          ratio="4 / 5"
          reveal="center"
          parallax={12}
          cursorLabel="INSET"
        />
      </div>
    </section>
  );
}
