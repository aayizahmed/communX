import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, X } from 'lucide-react';
import { BRAND, NAV_LINKS } from '../data/siteContent';
import { useRouter } from '../platform/router/RouterContext';
import { usePlatform } from '../platform/context/PlatformContext';

gsap.registerPlugin(ScrollTrigger);

/**
 * Minimal fixed header with automatic surface contrast adaptation
 * and a full-screen shutter navigation overlay.
 */
export default function Navigation({ onNavigate, onOpenContact, onMenuChange, ready }) {
  const { navigate } = useRouter();
  const { isAuthenticated } = usePlatform();
  const navRef = useRef(null);
  const menuRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [surface, setSurface] = useState('dark'); // 'dark' | 'light'
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    onMenuChange?.(menuOpen);
    if (menuOpen) setHidden(false);
  }, [menuOpen, onMenuChange]);

  // Detect underlying section theme and scroll direction (hide on scroll down)
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('[data-surface]'));
    if (!sections.length) return undefined;

    lastScrollYRef.current = window.scrollY;

    const updateSurface = () => {
      const currentY = Math.max(0, window.scrollY);
      setScrolled(currentY > 40);

      const delta = currentY - lastScrollYRef.current;
      if (currentY <= 80 || menuOpen) {
        setHidden(false);
        lastScrollYRef.current = currentY;
      } else if (delta > 6) {
        setHidden(true);
        lastScrollYRef.current = currentY;
      } else if (delta < -6) {
        setHidden(false);
        lastScrollYRef.current = currentY;
      }

      const probeY = 42;
      let activeSurface = 'dark';
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          activeSurface = sec.getAttribute('data-surface') || 'dark';
          break;
        }
      }
      setSurface(activeSurface);
    };

    updateSurface();
    window.addEventListener('scroll', updateSurface, { passive: true });
    window.addEventListener('resize', updateSurface, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateSurface);
      window.removeEventListener('resize', updateSurface);
    };
  }, [menuOpen]);

  // Entrance after preloader completes
  useLayoutEffect(() => {
    if (!ready || !navRef.current) return undefined;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.cx-nav-anim',
        { y: -16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.05,
          ease: 'power3.out',
          delay: 0.05,
        }
      );
    }, navRef);

    return () => ctx.revert();
  }, [ready]);

  // Menu shutter open/close animation
  useEffect(() => {
    const menuEl = menuRef.current;
    if (!menuEl) return undefined;

    const handleKey = (e) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);

    if (menuOpen) {
      document.body.style.overflow = 'hidden';
      gsap.set(menuEl, { pointerEvents: 'auto', visibility: 'visible' });
      gsap.fromTo(
        menuEl,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.8,
          ease: 'power4.inOut',
        }
      );
      gsap.fromTo(
        menuEl.querySelectorAll('.cx-menu-link-inner'),
        { yPercent: 112, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.06,
          delay: 0.25,
          ease: 'power4.out',
        }
      );
      gsap.fromTo(
        menuEl.querySelectorAll('.cx-menu-meta-anim'),
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.05,
          delay: 0.38,
          ease: 'power3.out',
        }
      );
    } else {
      document.body.style.overflow = '';
      gsap.to(menuEl, {
        clipPath: 'inset(0% 0% 100% 0%)',
        duration: 0.6,
        ease: 'power4.inOut',
        onComplete: () => {
          gsap.set(menuEl, { pointerEvents: 'none', visibility: 'hidden' });
        },
      });
    }

    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const handleLinkClick = (e, href) => {
    e.preventDefault();
    setMenuOpen(false);
    setTimeout(() => onNavigate?.(href), menuOpen ? 320 : 0);
  };

  return (
    <>
      <header
        ref={navRef}
        className={`cx-nav ${surface === 'light' ? 'is-light' : 'is-dark'} ${
          scrolled ? 'is-scrolled' : ''
        } ${hidden ? 'is-hidden' : ''} ${menuOpen ? 'is-menu-open' : ''}`}
        aria-label="Primary navigation"
      >
        <div className="cx-nav-inner">
          <a
            href="#hero"
            onClick={(e) => handleLinkClick(e, '#hero')}
            className="cx-nav-brand cx-nav-anim"
            aria-label="communX home"
          >
            <svg
              width="20"
              height="18"
              viewBox="0 0 24 22"
              fill="none"
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            >
              <path d="M18 1.5L4 8.2L18 14.2V11.2L8.8 8.2L18 4.4V1.5Z" fill="#F72B84" />
              <path d="M6 12.6L18 17.8V20.2L6 15V12.6Z" fill="#FEA305" />
              <path d="M6 16.6L18 21.6V22H12.5L6 19.1V16.6Z" fill="#FEA305" />
            </svg>
            <span>{BRAND.name}</span>
          </a>

          <nav className="cx-nav-links" aria-label="Main sections">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="cx-nav-link type-nav cx-link-line cx-nav-anim"
              >
                <span className="cx-nav-link-idx">{link.index}</span>
                <span>{link.label}</span>
              </a>
            ))}
          </nav>

          <div className="cx-nav-actions cx-nav-anim">
            <div className="cx-nav-auth-group">
              {isAuthenticated ? (
                <a
                  href="/dashboard"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/dashboard');
                  }}
                  className="cx-nav-link type-nav cx-link-line"
                >
                  Dashboard
                </a>
              ) : (
                <>
                  <a
                    href="/login"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/login');
                    }}
                    className="cx-nav-link cx-nav-login type-nav cx-link-line"
                  >
                    Login
                  </a>
                  <a
                    href="/signup"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/signup');
                    }}
                    className="cx-nav-signup type-nav"
                  >
                    Sign Up
                  </a>
                </>
              )}
            </div>

            <button
              type="button"
              className="cx-nav-menu-btn type-nav"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="cx-menu-overlay"
            >
              <span className="cx-menu-btn-lines" aria-hidden="true">
                <i />
                <i />
              </span>
              <span>{menuOpen ? 'Close' : 'Menu'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen shutter menu overlay */}
      <div
        id="cx-menu-overlay"
        ref={menuRef}
        className="cx-menu"
        aria-hidden={!menuOpen}
        style={{ visibility: 'hidden', pointerEvents: 'none', clipPath: 'inset(0% 0% 100% 0%)' }}
      >
        <div className="cx-menu-top">
          <span className="type-label cx-menu-meta-anim">{BRAND.phaseLabel}</span>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="cx-menu-close type-nav cx-menu-meta-anim"
            aria-label="Close navigation menu"
          >
            <span>Close</span>
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <nav className="cx-menu-list" aria-label="Full screen navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={link.href}
              onClick={(e) => handleLinkClick(e, link.href)}
              className="cx-menu-item"
              data-cursor="OPEN"
            >
              <span className="cx-menu-item-idx type-label">{link.index}</span>
              <span className="cx-split-mask">
                <span className="cx-split-inner cx-menu-link-inner type-display-lg">
                  {link.label}
                </span>
              </span>
              <ArrowUpRight className="cx-menu-item-arrow" size={28} strokeWidth={1.25} aria-hidden="true" />
            </a>
          ))}
        </nav>

        <div className="cx-menu-footer cx-menu-meta-anim">
          <div className="cx-menu-footer-col">
            <span className="type-label cx-muted">Contact</span>
            <button
              type="button"
              className="cx-link-line type-body"
              onClick={() => {
                setMenuOpen(false);
                setTimeout(() => onOpenContact?.(), 360);
              }}
            >
              {BRAND.contactEmailPlaceholder}
            </button>
          </div>
          <div className="cx-menu-footer-col">
            <span className="type-label cx-muted">School / Location</span>
            <span className="type-body">{BRAND.locationPlaceholder}</span>
          </div>
          <div className="cx-menu-footer-col">
            <span className="type-label cx-muted">Membership</span>
            <div className="cx-menu-auth-row">
              {isAuthenticated ? (
                <a
                  href="/dashboard"
                  className="cx-menu-signup-cta"
                  onClick={(e) => {
                    e.preventDefault();
                    setMenuOpen(false);
                    navigate('/dashboard');
                  }}
                >
                  Open Dashboard
                </a>
              ) : (
                <>
                  <a
                    href="/signup"
                    className="cx-menu-signup-cta"
                    onClick={(e) => {
                      e.preventDefault();
                      setMenuOpen(false);
                      navigate('/signup');
                    }}
                  >
                    Sign Up
                  </a>
                  <a
                    href="/login"
                    className="cx-link-line type-nav cx-menu-login-link"
                    onClick={(e) => {
                      e.preventDefault();
                      setMenuOpen(false);
                      navigate('/login');
                    }}
                  >
                    Login
                  </a>
                </>
              )}
              <a
                href="/admin"
                className="cx-link-line type-caption cx-muted"
                onClick={(e) => {
                  e.preventDefault();
                  setMenuOpen(false);
                  navigate('/admin');
                }}
              >
                Admin Demo
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
