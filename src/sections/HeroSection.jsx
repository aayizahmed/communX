import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown } from 'lucide-react';
import { HERO_CONTENT, MEDIA_SLOTS } from '../data/siteContent';
import EditorialMedia from '../components/EditorialMedia';
import SplitTextReveal from '../components/SplitTextReveal';

gsap.registerPlugin(ScrollTrigger);

/**
 * Section 01 — Immersive Opening Hero.
 * Monumental communX typography, art-directed full-bleed backdrop,
 * staggered character reveal, minimal scroll cue, and seamless parallax exit.
 */
export default function HeroSection({ ready, onNavigate }) {
  const sectionRef = useRef(null);
  const bgRef = useRef(null);
  const contentRef = useRef(null);
  const scrollLineRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      // Gentle breathing ambient scroll indicator
      gsap.fromTo(
        scrollLineRef.current,
        { scaleY: 0, transformOrigin: 'top center' },
        {
          scaleY: 1,
          duration: 1.4,
          repeat: -1,
          repeatDelay: 0.35,
          ease: 'power2.inOut',
        }
      );

      // Scroll-linked hero parallax exit (bg drifts down/scales, text drifts subtly upward)
      gsap.to(bgRef.current, {
        yPercent: 18,
        scale: 1.08,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      gsap.to(contentRef.current, {
        yPercent: -20,
        opacity: 0.35,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  useLayoutEffect(() => {
    if (!ready || !sectionRef.current) return undefined;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.cx-hero-stripe',
        { x: -34, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.1,
          delay: 0.1,
          ease: 'power3.out',
        }
      );
      gsap.fromTo(
        '.cx-hero-bar',
        { scaleX: 0, transformOrigin: 'left center' },
        {
          scaleX: 1,
          duration: 0.9,
          delay: 0.22,
          ease: 'power3.inOut',
        }
      );
      gsap.fromTo(
        '.cx-hero-wordmark-text',
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.95,
          stagger: 0.08,
          delay: 0.2,
          ease: 'power3.out',
        }
      );
      gsap.fromTo(
        '.cx-hero-fade',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.08,
          delay: 0.28,
          ease: 'power3.out',
        }
      );
      gsap.fromTo(
        bgRef.current,
        { scale: 1.08 },
        {
          scale: 1.0,
          duration: 1.6,
          ease: 'power3.out',
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [ready]);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="cx-hero"
      data-surface="dark"
      aria-label="Opening hero"
    >
      <div ref={bgRef} className="cx-hero-media">
        <EditorialMedia
          media={MEDIA_SLOTS.heroMain}
          ratio="16 / 9"
          reveal="none"
          parallax={0}
          priority
          cursorLabel="communX"
          className="cx-hero-media-frame"
        />
        <div className="cx-hero-scrim" aria-hidden="true" />
      </div>

      <div ref={contentRef} className="cx-container cx-hero-inner">
        <div className="cx-hero-top-meta cx-hero-fade" aria-hidden="true" />

        <div className="cx-hero-center">
          <h1 className="sr-only">COMMUNE X — FOR CHANGE</h1>
          <svg
            className="cx-hero-lockup"
            viewBox="0 0 880 210"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="COMMUNE X FOR CHANGE"
          >
            {/* Vibrant Pink Chevron */}
            <path
              className="cx-hero-stripe"
              d="M124 14L18 70L124 124V96L54 68L124 38V14Z"
              fill="#F72B84"
            />
            {/* Golden Orange Diagonal Stripes */}
            <path
              className="cx-hero-stripe"
              d="M36 106L124 150V172L36 128V106Z"
              fill="#FEA305"
            />
            <path
              className="cx-hero-stripe"
              d="M36 142L124 186V204L104 204L36 164V142Z"
              fill="#FEA305"
            />

            {/* Top Horizontal Bar connecting into X */}
            <rect
              className="cx-hero-bar"
              x="146"
              y="32"
              width="588"
              height="10"
              fill="#FFFFFF"
            />

            {/* COMMUNE */}
            <text
              className="cx-hero-wordmark-text"
              x="146"
              y="134"
              fill="#FFFFFF"
              fontFamily="var(--font-body)"
              fontWeight="700"
              fontSize="102"
              letterSpacing="0.04em"
            >
              COMMUNE
            </text>

            {/* Oversized X connected to the top bar */}
            <polygon
              className="cx-hero-wordmark-text"
              points="712,32 748,32 778,86 810,32 846,32 797,108 852,188 814,188 778,132 742,188 704,188 759,108"
              fill="#FFFFFF"
            />

            {/* FOR CHANGE */}
            <text
              className="cx-hero-wordmark-text"
              x="148"
              y="186"
              fill="#FFFFFF"
              fontFamily="var(--font-body)"
              fontWeight="400"
              fontSize="44"
              letterSpacing="0.16em"
            >
              FOR CHANGE
            </text>
          </svg>
          <p className="type-serif-accent cx-hero-subtitle cx-hero-fade">
            {HERO_CONTENT.subtitle}
          </p>
        </div>

        <div className="cx-hero-bottom cx-hero-fade">
          <div className="cx-hero-bottom-left" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onNavigate?.('#intro')}
            className="cx-hero-scroll-btn"
            aria-label="Scroll to introduction"
          >
            <span className="type-label">{HERO_CONTENT.scrollLabel}</span>
            <span className="cx-hero-scroll-track" aria-hidden="true">
              <span ref={scrollLineRef} className="cx-hero-scroll-line" />
            </span>
            <ArrowDown size={13} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
