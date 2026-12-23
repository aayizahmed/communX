import React from 'react';

/**
 * Refined editorial empty state for founding-stage modules
 * (Events, Projects, Finance, Reports, etc.).
 */
export default function EmptyState({ eyebrow, title, description, note, action }) {
  return (
    <div className="cx-empty">
      {eyebrow && <span className="cx-portal-eyebrow type-label">{eyebrow}</span>}
      <h3 className="type-display-sm cx-empty-title">{title}</h3>
      <p className="type-body cx-empty-desc">{description}</p>
      {note && <p className="type-caption cx-empty-note">{note}</p>}
      {action && <div className="cx-empty-action">{action}</div>}
    </div>
  );
}
