import React from "react";

const paths = {
  plane: "M17 3a2 2 0 0 1 4 4l-5 5 2 7-2 2-4-5-3 3v2l-2 1-2-3-3-2 1-2h2l3-3-5-4 2-2 7 2Z",
  copy: "M8 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Zm-4 9H3a1 1 0 0 1-1-1V4a2 2 0 0 1 2-2h11a1 1 0 0 1 1 1v2",
  map: "M17 8a7 7 0 1 0-14 0c0 5 7 12 7 12s1.1-1.2 2.4-2.8M12 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm8 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm-1 2.5 3 3",
};

export default function TripIcon({ kind, ...props }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
      <path d={paths[kind]} />
    </svg>
  );
}
