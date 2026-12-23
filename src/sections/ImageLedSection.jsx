import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { IMAGE_LED_CONTENT, MEDIA_SLOTS } from '../data/siteContent';
import SplitTextReveal from '../components/SplitTextReveal';
import EditorialMedia from '../components/EditorialMedia';

gsap.registerPlugin(ScrollTrigger);

/**
 * Section 05 — Image-Led Asymmetric Composition.
 * Three staggered editorial plates entering via distinct directional clip-path reveals
 * with differential parallax drift.
 */
export default function ImageLedSection() {
  const sectionRef = useRef(null);
  const secondaryWrapRef = useRef(null);
  const detailWrapRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 769px)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          secondaryWrapRef.current,
          { yPercent: 14 },
          {
            yPercent: -10,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );

        gsap.fromTo(
          detailWrapRef.current,
          { yPercent: 26 },
          {
            yPercent: -18,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="cx-image-led"
      data-surface="light"
      aria-label="Image-led asymmetric section placeholder"
    >
      <div className="cx-container">
        <div className="cx-rule cx-rule-light" aria-hidden="true" />

        <div className="cx-grid cx-image-led-header">
          <div className="cx-image-led-title">
            <SplitTextReveal
              as="h2"
              text={IMAGE_LED_CONTENT.heading}
              mode="words"
              className="type-display-lg"
              stagger={0.04}
              duration={0.95}
            />
          </div>
          <div className="cx-image-led-copy">
            <p className="type-body cx-muted-dark">{IMAGE_LED_CONTENT.body}</p>
          </div>
        </div>

        <div className="cx-image-led-stage">
          {/* Plate A — Dominant vertical anchor */}
          <figure className="cx-plate-slot-a">
            <EditorialMedia
              media={MEDIA_SLOTS.imageLedPrimary}
              ratio="3 / 4"
              reveal="bottom"
              parallax={14}
              cursorLabel="PLATE A"
            />
            <figcaption className="type-label cx-muted-dark cx-figcaption">
              {IMAGE_LED_CONTENT.captions.primary}
            </figcaption>
          </figure>

          {/* Plate B — Offset wide frame */}
          <figure ref={secondaryWrapRef} className="cx-plate-slot-b">
            <EditorialMedia
              media={MEDIA_SLOTS.imageLedSecondary}
              ratio="16 / 10"
              reveal="left"
              parallax={12}
              cursorLabel="PLATE B"
            />
            <figcaption className="type-label cx-muted-dark cx-figcaption">
              {IMAGE_LED_CONTENT.captions.secondary}
            </figcaption>
          </figure>

          {/* Plate C — Overlapping inset detail */}
          <figure ref={detailWrapRef} className="cx-plate-slot-c">
            <EditorialMedia
              media={MEDIA_SLOTS.imageLedDetail}
              ratio="4 / 5"
              reveal="right"
              parallax={16}
              cursorLabel="PLATE C"
            />
            <figcaption className="type-label cx-muted-dark cx-figcaption">
              {IMAGE_LED_CONTENT.captions.detail}
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
