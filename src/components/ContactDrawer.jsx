import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { X, ArrowUpRight } from 'lucide-react';
import { BRAND } from '../data/siteContent';

/**
 * Functional contact/phase-2 placeholder slide-over drawer.
 * Keeps every contact trigger interactive without inventing real addresses or forms that fake submission.
 */
export default function ContactDrawer({ open, onClose }) {
  const backdropRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    if (!backdrop || !panel) return undefined;

    const handleKey = (e) => {
      if (e.key === 'Escape' && open) onClose?.();
    };
    window.addEventListener('keydown', handleKey);

    if (open) {
      document.body.style.overflow = 'hidden';
      gsap.set(backdrop, { pointerEvents: 'auto', visibility: 'visible' });
      gsap.to(backdrop, { opacity: 1, duration: 0.4, ease: 'power2.out' });
      gsap.fromTo(
        panel,
        { xPercent: 100 },
        { xPercent: 0, duration: 0.65, ease: 'power4.out' }
      );
      gsap.fromTo(
        panel.querySelectorAll('.cx-drawer-anim'),
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, stagger: 0.05, delay: 0.18, ease: 'power3.out' }
      );
    } else {
      document.body.style.overflow = '';
      gsap.to(panel, { xPercent: 100, duration: 0.45, ease: 'power3.in' });
      gsap.to(backdrop, {
        opacity: 0,
        duration: 0.35,
        ease: 'power2.in',
        onComplete: () => {
          gsap.set(backdrop, { pointerEvents: 'none', visibility: 'hidden' });
        },
      });
    }

    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <div
      ref={backdropRef}
      className="cx-drawer-backdrop"
      style={{ visibility: 'hidden', opacity: 0, pointerEvents: 'none' }}
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose?.();
      }}
      aria-hidden={!open}
    >
      <aside
        ref={panelRef}
        className="cx-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Contact placeholder drawer"
      >
        <div className="cx-drawer-head cx-drawer-anim">
          <span className="cx-placeholder-tag">
            <span className="cx-placeholder-dot" aria-hidden="true" />
            <span>Contact Details — Pending</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cx-drawer-close type-nav"
            aria-label="Close contact drawer"
          >
            <span>Close</span>
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <div className="cx-drawer-body">
          <h2 className="type-display-md cx-drawer-anim">{BRAND.name}</h2>
          <p className="type-lead cx-drawer-lead cx-drawer-anim">
            communX is currently in its founding stage. Official contact details, school affiliation information, and channels will be added here once confirmed.
          </p>

          <div className="cx-drawer-specs cx-drawer-anim">
            <div className="cx-drawer-row">
              <span className="type-label cx-muted-dark">Email</span>
              <span className="type-body">{BRAND.contactEmailPlaceholder}</span>
            </div>
            <div className="cx-drawer-row">
              <span className="type-label cx-muted-dark">School / Location</span>
              <span className="type-body">{BRAND.locationPlaceholder}</span>
            </div>
            <div className="cx-drawer-row">
              <span className="type-label cx-muted-dark">Channels</span>
              <span className="type-body">[SOCIAL PROFILES TO BE PROVIDED]</span>
            </div>
            <div className="cx-drawer-row">
              <span className="type-label cx-muted-dark">Status</span>
              <span className="type-body">Founding stage</span>
            </div>
          </div>
        </div>

        <div className="cx-drawer-foot cx-drawer-anim">
          <span className="type-label cx-muted-dark">
            No live messages are submitted from this placeholder panel.
          </span>
          <button type="button" onClick={onClose} className="cx-link-line type-nav">
            <span>Return to page</span>
            <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </aside>
    </div>
  );
}
