import React, { useCallback, useState } from 'react';
import { useLenisGsap } from '../hooks/useLenisGsap';
import Preloader from '../components/Preloader';
import CustomCursor from '../components/CustomCursor';
import Navigation from '../components/Navigation';
import ContactDrawer from '../components/ContactDrawer';
import ShutterFooter from '../components/ShutterFooter';
import HeroSection from '../sections/HeroSection';
import IntroSection from '../sections/IntroSection';
import StorytellingSection from '../sections/StorytellingSection';
import TypographySection from '../sections/TypographySection';
import ImageLedSection from '../sections/ImageLedSection';
import ShowcaseSection from '../sections/ShowcaseSection';
import InfoSection from '../sections/InfoSection';
import ClosingSection from '../sections/ClosingSection';

const INTRO_SESSION_KEY = 'communx_intro_played';

function hasSessionPlayed() {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

let hasPlayedPreloader = hasSessionPlayed();

/**
 * Exact existing communX public homepage, preserved verbatim.
 * Plays the opening preloader once per browser session so returning from /login,
 * /dashboard, or refreshing in the same session feels instantaneous.
 */
export default function PublicHomePage() {
  const [ready, setReady] = useState(hasPlayedPreloader);
  const [contactOpen, setContactOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const lenisRef = useLenisGsap(ready && !contactOpen && !menuOpen);

  const handleRevealStart = useCallback(() => {
    setReady(true);
  }, []);

  const handlePreloaderDone = useCallback(() => {
    hasPlayedPreloader = true;
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage access errors
    }
    setReady(true);
  }, []);

  const handleNavigate = useCallback(
    (href) => {
      if (!href) return;
      if (href === '#hero' || href === '#top') {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(0, { duration: 1.25 });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      const target = document.querySelector(href);
      if (!target) return;

      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { offset: -24, duration: 1.2 });
      } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [lenisRef]
  );

  return (
    <>
      <div className="cx-grain" aria-hidden="true" />
      <CustomCursor />
      {!hasPlayedPreloader && (
        <Preloader
          onRevealStart={handleRevealStart}
          onComplete={handlePreloaderDone}
        />
      )}

      <Navigation
        ready={ready}
        onNavigate={handleNavigate}
        onOpenContact={() => setContactOpen(true)}
        onMenuChange={setMenuOpen}
      />

      <main className="cx-main">
        <HeroSection ready={ready} onNavigate={handleNavigate} />
        <IntroSection />
        <StorytellingSection />
        <TypographySection />
        <ImageLedSection />
        <ShowcaseSection onOpenContact={() => setContactOpen(true)} />
        <InfoSection />
        <ClosingSection
          onOpenContact={() => setContactOpen(true)}
          onNavigate={handleNavigate}
        />
      </main>

      <ShutterFooter
        onNavigate={handleNavigate}
        onOpenContact={() => setContactOpen(true)}
      />

      <ContactDrawer
        open={contactOpen}
        onClose={() => setContactOpen(false)}
      />
    </>
  );
}
