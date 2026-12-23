import { useLayoutEffect } from 'react';
import gsap from 'gsap';

/**
 * Shared calm editorial entrance animation for Login & Sign Up pages.
 * Runs once on mount, respects prefers-reduced-motion, and cleans up safely.
 */
export function useAuthEntrance(rootRef) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      const bg = root.querySelector('.cx-auth-aside-bg');
      const asideItems = root.querySelectorAll('.cx-auth-aside-stagger');
      const formItems = root.querySelectorAll('.cx-auth-stagger');

      if (bg) {
        gsap.fromTo(
          bg,
          { scale: 1.07, opacity: 0.14 },
          { scale: 1, opacity: 0.26, duration: 1.25, ease: 'power3.out', delay: 0.22 }
        );
      }

      if (asideItems.length) {
        gsap.fromTo(
          asideItems,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.78,
            stagger: 0.08,
            delay: 0.28,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      if (formItems.length) {
        gsap.fromTo(
          formItems,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.045,
            delay: 0.3,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    }, root);

    return () => ctx.revert();
  }, [rootRef]);
}
