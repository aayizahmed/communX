import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { INTRO_CONTENT } from '../data/siteContent';
import SplitTextReveal from '../components/SplitTextReveal';

gsap.registerPlugin(ScrollTrigger);

/**
 * Section 02 — Editorial Introduction Placeholder.
 * Rises seamlessly over the hero edge with an asymmetric 12-column editorial rhythm.
 */
export default function IntroSection() {
  const sectionRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        section.querySelectorAll('.cx-intro-logo-wrap'),
        { y: 26, opacity: 0, scale: 0.96 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 1.05,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 78%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        section.querySelectorAll('.cx-intro-rule'),
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 1.05,
          stagger: 0.12,
          ease: 'power3.inOut',
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        section.querySelectorAll('.cx-intro-stagger'),
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.cx-intro-body',
            start: 'top 84%',
            once: true,
          },
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="intro"
      ref={sectionRef}
      className="cx-intro"
      data-surface="light"
      aria-label="Introduction placeholder"
    >
      <div className="cx-container">
        <div className="cx-intro-brand-row">
          <div className="cx-intro-logo-wrap">
            <img
              src="/images/communx-logo.jpg"
              alt="COMMUNE X — FOR CHANGE official logo"
              className="cx-intro-logo"
            />
          </div>
          <p className="type-serif-accent cx-intro-opening cx-intro-stagger">
            {INTRO_CONTENT.openingPhrase}
          </p>
        </div>

        <div className="cx-rule cx-rule-light cx-intro-rule" aria-hidden="true" />

        <div className="cx-grid cx-intro-grid">
          <div className="cx-intro-col-label">
            <p className="type-label cx-muted-dark">
              {INTRO_CONTENT.headline}
            </p>
            <p className="type-serif-accent cx-intro-tagline cx-intro-stagger">
              {INTRO_CONTENT.tagline}
            </p>
          </div>

          <div className="cx-intro-col-main">
            <SplitTextReveal
              as="h2"
              text={INTRO_CONTENT.statementLead}
              mode="words"
              className="type-display-md cx-intro-lead"
              stagger={0.025}
              duration={0.95}
              start="top 82%"
            />

            <p className="type-lead cx-intro-support cx-intro-stagger">
              {INTRO_CONTENT.supportingCopy}
            </p>

            <div className="cx-intro-body">
              {INTRO_CONTENT.bodyColumns.map((col) => (
                <div key={col.label} className="cx-intro-copy-block cx-intro-stagger">
                  <span className="type-label cx-muted-dark">{col.label}</span>
                  <p className="type-body">{col.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="cx-rule cx-rule-light cx-intro-rule" aria-hidden="true" />

        <div className="cx-intro-meta-strip">
          {INTRO_CONTENT.metaStrip.map((item) => (
            <div key={item.key} className="cx-intro-meta-cell cx-intro-stagger">
              <span className="type-label cx-muted-dark">{item.key}</span>
              <span className="type-display-sm">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
