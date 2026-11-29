import React from "react";

export const trackingShapes = {
  favorites: <path fill="currentColor" stroke="none"
    d="M12 21 3.7 12.8a5.4 5.4 0 0 1 7.6-7.6l.7.7.7-.7a5.4 5.4 0 0 1 7.6 7.6Z" />,
  visited: <>
    <rect x="5" y="7" width="14" height="13" rx="2" />
    <path d="M9 7V4h6v3M9 10v7m6-7v7m-7 3v1m8-1v1" />
  </>,
  merchandise: <>
    <path className="shopping-bag-body" d="M5 8h14l1 12H4Z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </>,
  panels: <>
    <circle cx="14" cy="4" r="2" fill="currentColor" stroke="none" />
    <path d="m7 12 3-3 3-1 2 4 4 1M13 8l-2 6" />
    <path className="pedestrian-back-leg" d="m11 14-2 4-3 3" />
    <path className="pedestrian-front-leg" d="m11 14 4 3 2 4" />
  </>,
  collabs: <>
    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
    <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
  </>,
};

export default function TrackingIcon({ kind, children, ...props }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" {...props}>
      {children ?? trackingShapes[kind]}
    </svg>
  );
}
