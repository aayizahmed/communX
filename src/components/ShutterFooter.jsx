import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp } from 'lucide-react';
import { BRAND, FOOTER_CONTENT } from '../data/siteContent';

gsap.registerPlugin(ScrollTrigger);

/**
 * Section 09 — Animated Shutter Reveal Footer.
 * Uses a sticky/fixed stage-curtain reveal beneath the scrolling main wrapper,
 * anchored by an oversized edge-to-edge communX wordmark with staggered character entrance.
 */
export default function ShutterFooter({ onNavigate, onOpenContact }) {
  const footerRef = useRef(null);
  const wordmarkRef = useRef(null);

  useLayoutEffect(() => {
    const footer = footerRef.current;
    const wordmark = wordmarkRef.current;
    if (!footer || !wordmark) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      // Classic stage-curtain shutter parallax reveal
      gsap.fromTo(
        footer.querySelector('.cx-footer-inner'),
        { yPercent: -26, opacity: 0.5 },
        {
          yPercent: 0,
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.cx-footer-sentinel',
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: true,
          },
        }
      );

      const chars = wordmark.querySelectorAll('.cx-footer-char');
      gsap.fromTo(
        chars,
        { yPercent: 52, opacity: 0.2 },
        {
          yPercent: 0,
          opacity: 1,
          stagger: 0.04,
          ease: 'none',
          scrollTrigger: {
            trigger: '.cx-footer-sentinel',
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: 0.5,
          },
        }
      );

      gsap.fromTo(
        footer.querySelectorAll('.cx-footer-reveal'),
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.06,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.cx-footer-sentinel',
            start: 'top 78%',
            once: true,
          },
        }
      );
    }, footer);

    return () => ctx.revert();
  }, []);

  return (
    <div className="cx-footer-sentinel" data-surface="dark">
      <footer ref={footerRef} className="cx-footer" aria-label="Footer">
        <div className="cx-container cx-footer-inner">
          <div className="cx-footer-top">
            <div className="cx-footer-meta cx-footer-reveal">
              <span className="cx-placeholder-tag">
                <span className="cx-placeholder-dot" aria-hidden="true" />
                <span>{BRAND.phaseLabel}</span>
              </span>
              <p className="type-caption cx-footer-note">{FOOTER_CONTENT.bottomNote}</p>
            </div>

            <div className="cx-footer-cols">
              {FOOTER_CONTENT.columns.map((col) => (
                <div key={col.title} className="cx-footer-col cx-footer-reveal">
                  <span className="type-label cx-muted">{col.title}</span>
                  <ul>
                    {col.links.map((link) => (
                      <li key={link.label}>
                        {link.href ? (
                          <a
                            href={link.href}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate?.(link.href);
                            }}
                            className="cx-link-line type-body"
                          >
                            {link.label}
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenContact?.()}
                            className="cx-link-line type-body"
                          >
                            {link.label}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="cx-rule cx-rule-dark" aria-hidden="true" />

          <div className="cx-footer-mark-wrap">
            <div ref={wordmarkRef} className="cx-footer-mark type-footer-mark" aria-hidden="true">
              {FOOTER_CONTENT.wordmark.split('').map((char, idx) => (
                <span key={idx} className="cx-footer-char-clip">
                  <span className="cx-footer-char">{char}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="cx-footer-bottom">
            <span className="type-label cx-muted">
              © {BRAND.year} {BRAND.name} · {BRAND.slogan}
            </span>
            <button
              type="button"
              onClick={() => onNavigate?.('#hero')}
              className="cx-footer-top-btn type-nav cx-link-line"
              data-cursor="TOP"
            >
              <span>Back to top</span>
              <ArrowUp size={13} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
