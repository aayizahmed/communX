import React, { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const LOGO_SRC = '/images/communx-logo.jpg';

/**
 * Masked slices of the official 2000x680 COMMUNE X FOR CHANGE artwork.
 * Each layer uses exact clip-path coordinates so the final assembled logo
 * is pixel-identical to the supplied brand artwork.
 */
const COMMUNE_LETTERS = [
  { key: 'C', clip: 'inset(35% 72.9% 33% 19.0%)', from: { y: 24, x: -12 } },
  { key: 'O', clip: 'inset(35% 64.4% 33% 27.1%)', from: { y: -20, x: 0 } },
  { key: 'M1', clip: 'inset(35% 55.1% 33% 35.6%)', from: { y: 26, x: 0 } },
  { key: 'M2', clip: 'inset(35% 45.6% 33% 44.9%)', from: { y: 0, x: 18 } },
  { key: 'U', clip: 'inset(35% 37.8% 33% 54.4%)', from: { y: 24, x: 0 } },
  { key: 'N', clip: 'inset(35% 29.8% 33% 62.2%)', from: { y: -18, x: 12 } },
  { key: 'E', clip: 'inset(35% 22.8% 33% 70.2%)', from: { y: 22, x: 14 } },
];

export default function Preloader({ onRevealStart, onComplete }) {
  const curtainRef = useRef(null);
  const stageRef = useRef(null);
  const pinkRef = useRef(null);
  const orange1Ref = useRef(null);
  const orange2Ref = useRef(null);
  const overlineRef = useRef(null);
  const xRef = useRef(null);
  const sloganRef = useRef(null);
  const fullLogoRef = useRef(null);
  const lettersRef = useRef([]);
  const completedRef = useRef(false);

  const [done, setDone] = useState(false);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setDone(true);
    onComplete?.();
  };

  useLayoutEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      if (fullLogoRef.current) fullLogoRef.current.style.opacity = '1';
      const timer = window.setTimeout(finishIntro, 450);
      return () => window.clearTimeout(timer);
    }

    // Safety fallback so the site can never remain blocked
    const safetyTimer = window.setTimeout(finishIntro, 5200);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: finishIntro,
      });

      // Scene 1 (0.0 - 0.4s): Pure white opening anticipation

      // Scene 2 (0.4 - 1.0s): Pink chevron sweeps in diagonally from left
      tl.fromTo(
        pinkRef.current,
        { x: -110, y: -24, scale: 0.9, opacity: 0 },
        { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'power3.out' },
        0.4
      );

      // Scene 3 (0.8 - 1.4s): Two orange stripes rise staggered from below-left
      tl.fromTo(
        [orange1Ref.current, orange2Ref.current],
        { x: -46, y: 42, opacity: 0 },
        {
          x: 0,
          y: 0,
          opacity: 1,
          duration: 0.52,
          stagger: 0.14,
          ease: 'power3.out',
        },
        0.8
      );

      // Scene 4 (1.1 - 2.2s): Purple overline draws left-to-right & COMMUNE letters assemble
      tl.fromTo(
        overlineRef.current,
        { clipPath: 'inset(26% 81% 67% 19%)', opacity: 1 },
        {
          clipPath: 'inset(26% 18% 67% 19%)',
          duration: 0.68,
          ease: 'power3.inOut',
        },
        1.1
      );

      COMMUNE_LETTERS.forEach((letter, idx) => {
        const el = lettersRef.current[idx];
        if (!el) return;
        tl.fromTo(
          el,
          { x: letter.from.x, y: letter.from.y, opacity: 0 },
          {
            x: 0,
            y: 0,
            opacity: 1,
            duration: 0.5,
            ease: 'power3.out',
          },
          1.22 + idx * 0.085
        );
      });

      // Scene 5 (1.8 - 2.4s): Signature X enters diagonally from upper-right
      tl.fromTo(
        xRef.current,
        { x: 64, y: -40, scale: 1.08, opacity: 0 },
        { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'power3.out' },
        1.8
      );

      // Scene 6 (2.2 - 2.8s): FOR CHANGE slogan rises cleanly underneath
      tl.fromTo(
        sloganRef.current,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
        2.2
      );

      // Scene 7 (2.78 - 3.40s): Seamless unclipped full-logo hold (~600ms) with subtle settle
      tl.fromTo(
        fullLogoRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.16, ease: 'none' },
        2.78
      ).to(
        stageRef.current,
        { scale: 1.015, duration: 0.62, ease: 'power1.out' },
        2.78
      );

      // Scene 8 (3.40 - 4.15s): Graceful dissolve into the live homepage
      tl.call(
        () => {
          if (curtainRef.current) {
            curtainRef.current.style.pointerEvents = 'none';
          }
          onRevealStart?.();
        },
        null,
        3.4
      )
        .to(
          stageRef.current,
          { opacity: 0, scale: 1.045, y: -10, duration: 0.55, ease: 'power2.inOut' },
          3.4
        )
        .to(
          curtainRef.current,
          { opacity: 0, duration: 0.72, ease: 'power2.inOut' },
          3.45
        );
    }, curtainRef);

    return () => {
      window.clearTimeout(safetyTimer);
      ctx.revert();
    };
  }, []);

  if (done) return null;

  return (
    <div
      ref={curtainRef}
      className="cx-preloader"
      role="status"
      aria-label="communX — FOR CHANGE."
    >
      <div ref={stageRef} className="cx-preloader-logo-stage">
        {/* Seamless full logo revealed at Scene 7 */}
        <img
          ref={fullLogoRef}
          src={LOGO_SRC}
          alt="COMMUNE X — FOR CHANGE"
          className="cx-preloader-logo-layer"
          style={{ opacity: 0 }}
          onError={finishIntro}
        />

        {/* Scene 2: Pink Chevron */}
        <img
          ref={pinkRef}
          src={LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="cx-preloader-logo-layer"
          style={{ clipPath: 'polygon(0% 0%, 18.5% 0%, 18.5% 47%, 0% 34%)' }}
        />

        {/* Scene 3: Orange Stripes */}
        <img
          ref={orange1Ref}
          src={LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="cx-preloader-logo-layer"
          style={{ clipPath: 'polygon(0% 34%, 18.5% 47%, 18.5% 67%, 0% 54%)' }}
        />
        <img
          ref={orange2Ref}
          src={LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="cx-preloader-logo-layer"
          style={{ clipPath: 'polygon(0% 54%, 18.5% 67%, 18.5% 90%, 0% 90%)' }}
        />

        {/* Scene 4: Purple Overline + COMMUNE Individual Letters */}
        <img
          ref={overlineRef}
          src={LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="cx-preloader-logo-layer"
        />
        {COMMUNE_LETTERS.map((letter, idx) => (
          <img
            key={letter.key}
            ref={(el) => {
              lettersRef.current[idx] = el;
            }}
            src={LOGO_SRC}
            alt=""
            aria-hidden="true"
            className="cx-preloader-logo-layer"
            style={{ clipPath: letter.clip }}
          />
        ))}

        {/* Scene 5: Signature X */}
        <img
          ref={xRef}
          src={LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="cx-preloader-logo-layer"
          style={{ clipPath: 'inset(26% 8% 32% 77.2%)' }}
        />

        {/* Scene 6: Slogan FOR CHANGE */}
        <img
          ref={sloganRef}
          src={LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="cx-preloader-logo-layer"
          style={{ clipPath: 'inset(68% 42% 14% 18.5%)' }}
        />
      </div>
    </div>
  );
}
