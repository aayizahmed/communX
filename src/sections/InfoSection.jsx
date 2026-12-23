import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { INFO_CONTENT } from '../data/siteContent';
import SplitTextReveal from '../components/SplitTextReveal';

gsap.registerPlugin(ScrollTrigger);

/**
 * Section 07 — Organisational Information Placeholder.
 * Clean, architectural hairline specification rows awaiting confirmed content.
 */
export default function InfoSection() {
  const sectionRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        section.querySelectorAll('.cx-info-rule'),
        { scaleX: 0 },
        {
          scaleX: 1,
          stagger: 0.08,
          duration: 0.9,
          ease: 'power3.inOut',
          scrollTrigger: {
            trigger: '.cx-info-table',
            start: 'top 82%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        section.querySelectorAll('.cx-info-row-content'),
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.08,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.cx-info-table',
            start: 'top 80%',
            once: true,
          },
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="info"
      ref={sectionRef}
      className="cx-info"
      data-surface="light"
      aria-label="Organisational information placeholder"
    >
      <div className="cx-container">
        <div className="cx-rule cx-rule-light" aria-hidden="true" />

        <div className="cx-grid cx-info-header">
          <div className="cx-info-title-col">
            <SplitTextReveal
              as="h2"
              text={INFO_CONTENT.heading}
              mode="words"
              className="type-display-md"
              stagger={0.04}
            />
          </div>
          <div className="cx-info-lead-col">
            <p className="type-lead cx-muted-dark">{INFO_CONTENT.lead}</p>
          </div>
        </div>

        <div className="cx-info-table">
          {INFO_CONTENT.rows.map((row) => (
            <div key={row.code} className="cx-info-row">
              <div className="cx-rule cx-rule-light cx-info-rule" aria-hidden="true" />
              <div className="cx-info-row-content">
                <span className="type-label cx-muted-dark cx-info-code">{row.code}</span>
                <span className="type-display-sm cx-info-label">{row.label}</span>
                <span className="type-body cx-muted-dark cx-info-value">{row.value}</span>
              </div>
            </div>
          ))}
          <div className="cx-rule cx-rule-light cx-info-rule" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
