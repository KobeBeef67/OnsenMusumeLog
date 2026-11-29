import React, { useState } from "react";
import { readMapMotion } from "../profileNavigation";
import RadialBurst from "./RadialBurst";
import TrackingIcon, { trackingShapes } from "./TrackingIcon";

const icons = {
  merchandise: {
    label: "Obtained", mark: "Mark obtained", unmark: "Unmark obtained",
  },
  panels: {
    label: "Panel visited", mark: "Mark panel visited", unmark: "Unmark panel visited",
  },
  collabs: {
    label: "Collab seen", mark: "Mark collab seen", unmark: "Unmark collab seen",
  },
};

export default function ObtainedButton({ name, kind, obtained, onToggle, onUnmarkEnd }) {
  const [effect, setEffect] = useState(null);
  const motion = readMapMotion();
  const icon = icons[kind];
  const shape = trackingShapes[kind];
  const unmarking = effect === "unmark" && !obtained;
  const showExit = unmarking && motion;

  function toggleObtained() {
    if (onToggle() !== false) setEffect(obtained ? "unmark" : "burst");
  }

  function clearEffect() {
    setEffect(null);
  }

  function finishUnmark(event) {
    if (event.target !== event.currentTarget) return;
    clearEffect();
    onUnmarkEnd?.();
  }

  return (
    <button className="obtained-button" type="button" data-kind={kind}
      aria-label={`${icon.label}: ${name}`} aria-pressed={obtained}
      title={obtained ? icon.unmark : icon.mark} data-motion={motion} onClick={toggleObtained}>
      <TrackingIcon className={unmarking && !motion ? "tracking-icon-settling" : undefined}
        onAnimationEnd={unmarking && !motion ? finishUnmark : undefined}>
        <g className={showExit ? "obtained-icon-returning" : undefined}>{shape}</g>
        {showExit && (
          <g className="obtained-icon-exiting" onAnimationEnd={finishUnmark}>
            <g className="obtained-icon-shape">{shape}</g>
            {kind === "collabs" && <path className="closed-eye" d="M3 12q9 9 18 0" />}
          </g>
        )}
      </TrackingIcon>
      {effect === "burst" && obtained && <RadialBurst onFinish={clearEffect} />}
    </button>
  );
}
