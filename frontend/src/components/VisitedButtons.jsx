import React, { createContext, useContext, useState } from "react";
import { readMapMotion } from "../profileNavigation";
import RadialBurst from "./RadialBurst";
import TrackingIcon from "./TrackingIcon";

export const VisitsContext = createContext(null);

export function onsenVisitId(prefecture, onsen) {
  return prefecture + "/" + onsen;
}

function VisitedButton({ id, onsen, showNames }) {
  const { visited, toggle } = useContext(VisitsContext);
  const [effect, setEffect] = useState(null);
  const isVisited = visited.has(id);
  const settling = effect === "settle" && !isVisited;

  return (
    <button className={showNames ? "visited-button with-name" : "visited-button"}
      type="button" aria-label={`Visited ${onsen}`} title={`Visited ${onsen}`}
      aria-pressed={isVisited} data-motion={readMapMotion()}
      onClick={() => {
        if (toggle(id) !== false) setEffect(isVisited ? "settle" : "burst");
      }}>
      <span className="visit-icon" aria-hidden="true">
        <TrackingIcon kind="visited" className={settling ? "tracking-icon-settling" : undefined}
          onAnimationEnd={() => setEffect(null)} />
        {effect === "burst" && isVisited && <RadialBurst onFinish={() => setEffect(null)} />}
      </span>
      {showNames && <span lang="ja">{onsen}</span>}
    </button>
  );
}

export default function VisitedButtons({ character, showNames = false }) {
  return character.onsen_names.map(onsen => {
    const id = onsenVisitId(character.prefecture, onsen);
    return <VisitedButton key={id} id={id} onsen={onsen} showNames={showNames} />;
  });
}
