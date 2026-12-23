import React, { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { SHOWCASE_CONTENT } from '../data/siteContent';
import SplitTextReveal from '../components/SplitTextReveal';
import EditorialMedia from '../components/EditorialMedia';

gsap.registerPlugin(ScrollTrigger);

/**
 * Section 06 — Flexible Content Showcase.
 * Interactive editorial index: hovering or selecting an entry smoothly updates
 * the pinned visual preview plate on desktop and expands inline details on mobile.
 */
export default function ShowcaseSection({ onOpenContact }) {
  const sectionRef = useRef(null);
  const previewRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const activeItem = SHOWCASE_CONTENT.items[activeIndex];

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        section.querySelectorAll('.cx-showcase-row'),
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.cx-showcase-list',
            start: 'top 82%',
            once: true,
          },
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  // Animate preview plate swap on entry change
  useLayoutEffect(() => {
    if (!previewRef.current) return undefined;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        previewRef.current,
        { opacity: 0.25, scale: 1.04 },
        { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' }
      );
    }, previewRef);

    return () => ctx.revert();
  }, [activeIndex]);

  return (
    <section
      id="showcase"
      ref={sectionRef}
      className="cx-showcase"
      data-surface="dark"
      aria-label="Flexible content showcase placeholder"
    >
      <div className="cx-container">
        <div className="cx-section-head">
          <span aria-hidden="true" />
          <span className="type-label cx-muted">{SHOWCASE_CONTENT.hint}</span>
        </div>

        <div className="cx-rule cx-rule-dark" aria-hidden="true" />

        <div className="cx-showcase-header">
          <SplitTextReveal
            as="h2"
            text={SHOWCASE_CONTENT.heading}
            mode="words"
            className="type-display-lg"
            stagger={0.04}
          />
        </div>

        <div className="cx-showcase-layout">
          <div className="cx-showcase-list" role="tablist" aria-label="Showcase entries">
            {SHOWCASE_CONTENT.items.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <div
                  key={item.id}
                  className={`cx-showcase-row ${isActive ? 'is-active' : ''}`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className="cx-showcase-trigger"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onFocus={() => setActiveIndex(idx)}
                    onClick={() => setActiveIndex(idx)}
                    data-cursor="PREVIEW"
                  >
                    <span className="cx-showcase-num type-label">{item.num}</span>
                    <span className="cx-showcase-title type-display-sm">
                      {item.title}
                    </span>
                    <span className="cx-showcase-cat type-label cx-muted">
                      {item.category}
                    </span>
                    <ArrowUpRight
                      className="cx-showcase-arrow"
                      size={20}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </button>

                  {isActive && (
                    <div className="cx-showcase-expand">
                      <p className="type-body cx-muted">{item.summary}</p>
                      <div className="cx-showcase-mobile-media">
                        <EditorialMedia
                          media={item.media}
                          ratio="16 / 10"
                          reveal="none"
                          parallax={0}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenContact?.()}
                        className="cx-link-line type-label cx-showcase-action"
                      >
                        <span>View Contact Placeholder</span>
                        <ArrowUpRight size={12} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="cx-showcase-preview" aria-live="polite">
            <div className="cx-showcase-preview-sticky">
              <div ref={previewRef} className="cx-showcase-plate-wrap">
                <EditorialMedia
                  key={activeItem.id}
                  media={activeItem.media}
                  ratio="4 / 5"
                  reveal="none"
                  parallax={8}
                  cursorLabel={activeItem.num}
                />
              </div>
              <div className="cx-showcase-preview-meta">
                <span className="type-label cx-muted">{activeItem.year}</span>
                <span className="type-label">{activeItem.title}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
