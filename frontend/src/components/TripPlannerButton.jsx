import React, { useEffect, useRef } from "react";
import TripIcon from "./TripIcon";

export default function TripPlannerButton({ compact, plannerOpen, onOpen }) {
  const plane = useRef(null);
  const flight = useRef(null);

  useEffect(() => () => flight.current?.cancel(), []);

  // Keep the plane out of view behind the planner, then reset it when returning.
  useEffect(() => {
    if (!plannerOpen && flight.current?.playState === "finished") {
      flight.current.cancel();
      flight.current = null;
    }
  }, [plannerOpen]);

  function openPlanner() {
    if (flight.current) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const keyframes = reduced ? [
      { transform: "translate(0, 0)", opacity: 1 },
      { transform: "translate(16px, -13px)", opacity: 0 },
    ] : [
      { transform: "translate(0, 0)", opacity: 1 },
      { transform: "translate(16px, -13px)", opacity: 1, offset: 0.45 },
      { transform: "translate(52px, -42px)", opacity: 0 },
    ];
    const animation = plane.current.animate(keyframes, {
      duration: reduced ? 240 : 520,
      easing: reduced ? "ease-out" : "ease-in",
      fill: "forwards",
    });
    flight.current = animation;
    animation.finished.then(onOpen, () => { flight.current = null; });
  }

  return (
    <button type="button" className="trip-planner-button" aria-label="Trip planner"
      title={compact ? "Trip planner" : undefined} onClick={openPlanner}>
      <span ref={plane} className="trip-plane"><TripIcon kind="plane" /></span>
      {!compact && "Trip planner"}
    </button>
  );
}
