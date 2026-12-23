import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';

const RouterContext = createContext({
  path: '/',
  navigate: () => {},
  isTransitioning: false,
});

function normalizePath(rawPath) {
  if (!rawPath) return '/';
  const cleaned = rawPath.split('?')[0].split('#')[0] || '/';
  if (cleaned.length > 1 && cleaned.endsWith('/')) {
    return cleaned.slice(0, -1);
  }
  return cleaned;
}

function getChapterRoot(path) {
  if (path === '/dashboard' || path.startsWith('/dashboard/')) return 'dashboard';
  if (path === '/admin' || path.startsWith('/admin/')) return 'admin';
  if (path === '/login') return 'login';
  if (path === '/signup') return 'signup';
  return 'home';
}

function getChapterMeta(path) {
  const root = getChapterRoot(path);
  switch (root) {
    case 'login':
      return { title: 'Login', eyebrow: 'communX · Member Access' };
    case 'signup':
      return { title: 'Sign Up', eyebrow: 'communX · Registration' };
    case 'dashboard':
      return { title: 'Member Portal', eyebrow: 'communX · Member Portal' };
    case 'admin':
      return { title: 'Administration', eyebrow: 'communX · Administration' };
    case 'home':
    default:
      return { title: 'communX', eyebrow: 'Connected by community. United by purpose.' };
  }
}

/**
 * Zero-dependency SPA router with a unified GSAP chapter transition curtain.
 * - Cross-chapter routes (/, /login, /signup, /dashboard, /admin) sweep smoothly
 *   through a refined Forest Ink + Champagne shutter wipe with zero flash.
 * - Same-portal tab switches (/dashboard/profile -> /dashboard/events) switch
 *   instantly so the workspace sidebar stays rock steady.
 * - Handles browser Back / Forward (popstate) and respects prefers-reduced-motion.
 */
export function RouterProvider({ children }) {
  const [path, setPath] = useState(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  );
  const [curtainMeta, setCurtainMeta] = useState(() => getChapterMeta('/'));
  const [isTransitioning, setIsTransitioning] = useState(false);

  const pathRef = useRef(path);
  const curtainRef = useRef(null);
  const lineRef = useRef(null);
  const labelRef = useRef(null);
  const tlRef = useRef(null);
  const busyRef = useRef(false);

  useEffect(() => {
    pathRef.current = path;
  }, [path]);

  // Cleanup any in-flight timeline on unmount
  useEffect(() => {
    return () => {
      tlRef.current?.kill();
    };
  }, []);

  const runTransition = useCallback((next, { historyMode = 'push', preserveScroll = false } = {}) => {
    const target = normalizePath(next);
    if (target === pathRef.current && historyMode !== 'pop') return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSameChapter = getChapterRoot(target) === getChapterRoot(pathRef.current);

    const commitRoute = () => {
      if (historyMode === 'push' && target !== normalizePath(window.location.pathname)) {
        window.history.pushState({}, '', target);
      } else if (historyMode === 'replace') {
        window.history.replaceState({}, '', target);
      }
      pathRef.current = target;
      setPath(target);
      if (!preserveScroll) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    // Instant switch for reduced motion or intra-dashboard tab navigation
    if (prefersReduced || isSameChapter || !curtainRef.current) {
      commitRoute();
      return;
    }

    // Prevent overlapping duplicate animation triggers
    if (busyRef.current) {
      tlRef.current?.kill();
    }

    busyRef.current = true;
    setIsTransitioning(true);
    setCurtainMeta(getChapterMeta(target));

    const curtain = curtainRef.current;
    const line = lineRef.current;
    const label = labelRef.current;

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(curtain, { visibility: 'hidden', pointerEvents: 'none' });
        busyRef.current = false;
        setIsTransitioning(false);
      },
    });

    tlRef.current = tl;

    tl.set(curtain, {
      visibility: 'visible',
      pointerEvents: 'auto',
      clipPath: 'inset(100% 0% 0% 0%)',
    })
      .set(label, { y: 18, opacity: 0 })
      .set(line, { scaleX: 0, transformOrigin: 'left center' })
      .to(curtain, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.42,
        ease: 'power3.inOut',
      })
      .to(
        label,
        {
          y: 0,
          opacity: 1,
          duration: 0.34,
          ease: 'power3.out',
        },
        '-=0.14'
      )
      .to(
        line,
        {
          scaleX: 1,
          duration: 0.36,
          ease: 'power2.inOut',
        },
        '-=0.28'
      )
      .add(() => {
        commitRoute();
      })
      // Tiny settle frame so incoming React view paints cleanly beneath the curtain
      .to({}, { duration: 0.08 })
      .to(label, {
        y: -14,
        opacity: 0,
        duration: 0.24,
        ease: 'power2.in',
      })
      .to(
        curtain,
        {
          clipPath: 'inset(0% 0% 100% 0%)',
          duration: 0.52,
          ease: 'power4.inOut',
        },
        '-=0.1'
      );
  }, []);

  const navigate = useCallback(
    (to, options = {}) => {
      if (!to) return;
      runTransition(to, {
        historyMode: options.replace ? 'replace' : 'push',
        preserveScroll: Boolean(options.preserveScroll),
      });
    },
    [runTransition]
  );

  // Browser Back / Forward support using the same transition system
  useEffect(() => {
    const onPopState = () => {
      const next = normalizePath(window.location.pathname);
      if (next !== pathRef.current) {
        runTransition(next, { historyMode: 'pop' });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [runTransition]);

  const value = useMemo(
    () => ({ path, navigate, isTransitioning }),
    [path, navigate, isTransitioning]
  );

  return (
    <RouterContext.Provider value={value}>
      {children}
      {/* Unified full-screen brand chapter transition curtain */}
      <div
        ref={curtainRef}
        className="cx-chapter-curtain"
        style={{ visibility: 'hidden', pointerEvents: 'none', clipPath: 'inset(100% 0% 0% 0%)' }}
        aria-hidden="true"
      >
        <div ref={labelRef} className="cx-chapter-curtain-inner">
          <span className="type-label cx-chapter-curtain-eyebrow">
            {curtainMeta.eyebrow}
          </span>
          <span className="type-display-lg cx-chapter-curtain-title">
            {curtainMeta.title}
          </span>
          <div ref={lineRef} className="cx-chapter-curtain-line" />
        </div>
      </div>
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}
