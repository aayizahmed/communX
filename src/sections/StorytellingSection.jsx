import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MEDIA_SLOTS, STORYTELLING_CONTENT } from '../data/siteContent';
import EditorialMedia from '../components/EditorialMedia';

gsap.registerPlugin(ScrollTrigger);

/**
 * Section 03 — Full-Width Visual Storytelling.
 * Pinned scroll-linked sequence: an inset editorial frame expands to 100vw
 * via animated clip-path, crossfading from Frame 01 to Frame 02 with captions.
 */
export default function StorytellingSection() {
  const sectionRef = useRef(null);
  const pinRef = useRef(null);
  const frameWrapRef = useRef(null);
  const secondFrameRef = useRef(null);
  const caption1Ref = useRef(null);
  const caption2Ref = useRef(null);
  const progressRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    if (!section || !pin) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 769px)', () => {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: '+=190%',
            pin: pin,
            scrub: 0.75,
            anticipatePin: 1,
          },
        });

        tl.fromTo(
          frameWrapRef.current,
          { clipPath: 'inset(14% 12% 14% 12% round 0px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 0.45, ease: 'none' },
          0
        )
          .fromTo(
            progressRef.current,
            { scaleX: 0 },
            { scaleX: 1, duration: 1, ease: 'none' },
            0
          )
          .to(
            caption1Ref.current,
            { y: -28, opacity: 0, duration: 0.22, ease: 'power2.in' },
            0.38
          )
          .fromTo(
            secondFrameRef.current,
            { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.08 },
            { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.42, ease: 'none' },
            0.46
          )
          .fromTo(
            caption2Ref.current,
            { y: 34, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out' },
            0.58
          );
      }, section);

      return () => ctx.revert();
    });

    // Simplified unpinned scroll choreography on mobile for smooth touch UX
    mm.add('(max-width: 768px)', () => {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 72%',
            end: 'bottom 28%',
            scrub: 0.6,
          },
        });
        tl.fromTo(
          frameWrapRef.current,
          { clipPath: 'inset(6% 4% 6% 4%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.4, ease: 'none' },
          0
        )
          .fromTo(progressRef.current, { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'none' }, 0)
          .to(caption1Ref.current, { y: -20, opacity: 0, duration: 0.25 }, 0.4)
          .fromTo(
            secondFrameRef.current,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.4, ease: 'none' },
            0.45
          )
          .fromTo(
            caption2Ref.current,
            { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.3 },
            0.55
          );
      }, section);
      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      id="visual"
      ref={sectionRef}
      className="cx-story"
      data-surface="dark"
      aria-label="Full-width visual storytelling placeholder"
    >
      <div ref={pinRef} className="cx-story-pin">
        <div className="cx-story-hud">
          <span aria-hidden="true" />
          <span className="type-label cx-muted">{STORYTELLING_CONTENT.captionRight}</span>
        </div>

        <div ref={frameWrapRef} className="cx-story-stage">
          <div className="cx-story-layer">
            <EditorialMedia
              media={MEDIA_SLOTS.storyWide}
              ratio="16 / 9"
              reveal="none"
              parallax={0}
              className="cx-story-media"
              cursorLabel="FRAME 01"
            />
          </div>

          <div ref={secondFrameRef} className="cx-story-layer cx-story-layer-second">
            <EditorialMedia
              media={MEDIA_SLOTS.storySecondary}
              ratio="16 / 9"
              reveal="none"
              parallax={0}
              className="cx-story-media"
              cursorLabel="FRAME 02"
            />
            <div className="cx-story-scrim-light" aria-hidden="true" />
          </div>

          <div className="cx-story-overlay-scrim" aria-hidden="true" />

          <div className="cx-story-captions">
            <div ref={caption1Ref} className="cx-story-caption">
              <span className="type-label cx-muted">{STORYTELLING_CONTENT.frames[0].tag}</span>
              <h3 className="type-display-md">{STORYTELLING_CONTENT.frames[0].title}</h3>
              <p className="type-caption cx-muted">{STORYTELLING_CONTENT.frames[0].note}</p>
            </div>

            <div ref={caption2Ref} className="cx-story-caption cx-story-caption-second">
              <span className="type-label">{STORYTELLING_CONTENT.frames[1].tag}</span>
              <h3 className="type-display-md">{STORYTELLING_CONTENT.frames[1].title}</h3>
              <p className="type-caption">{STORYTELLING_CONTENT.frames[1].note}</p>
            </div>
          </div>
        </div>

        <div className="cx-story-progress-bar" aria-hidden="true">
          <div ref={progressRef} className="cx-story-progress-fill" />
        </div>
      </div>
    </section>
  );
}
