import React, { useContext, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Portrait, { mapPortraitCrop } from "./Portrait";
import { makePrefectureMap } from "../prefectureMap";
import { animateProfileLink } from "../profileNavigation";
import { heavenlyRealm, surnameFirst } from "../catalog";
import { onsenVisitId, VisitsContext } from "./VisitedButtons";

export default function PrefectureMap({ region, characters, stageRef, motion, openProfile,
  highlightedId, onHighlight, visitProgress }) {
  const { visited } = useContext(VisitsContext);
  const isHeavenlyRealm = region.id === heavenlyRealm.id;
  const { path, pins } = useMemo(() => {
    if (!isHeavenlyRealm) return makePrefectureMap(region.id, characters);
    return {
      path: null,
      pins: characters.map((character, index) => ({
        key: character.source_id,
        x: 100 * (index + 1) / (characters.length + 1),
        y: 54,
        names: new Set(),
        characters: [character],
      })),
    };
  }, [region.id, characters, isHeavenlyRealm]);
  const [active, setActive] = useState(null);
  const focusTargets = useRef(new Map());
  function followPin(event, pin, character) {
    if (!motion) return;
    animateProfileLink(event, character, mapPortraitCrop, () => {
      // Touch activation may arrive before the hover preview has been rendered.
      if (active?.key !== pin.key) flushSync(() => setActive(pin));
      return stageRef.current.querySelector(".pin-preview .face-strip");
    }, openProfile);
  }

  return (
    <section className="map regional-map" aria-label={isHeavenlyRealm ? region.ja : region.name + " onsen map"}
      onMouseLeave={() => setActive(null)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setActive(null); }}
      onKeyDown={event => {
        if (event.key === "Escape" && active) {
          focusTargets.current.get(active.key)?.focus();
          setActive(null);
        }
      }}>
      <div ref={stageRef} className="regional-stage">
        {path && <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d={path} data-visit-progress={visitProgress} />
        </svg>}
        {/* Characters sharing an onsen get adjacent targets at the same map location. */}
        {pins.flatMap(site => site.characters.map((character, index) => {
          const pin = { ...site, key: site.key + "/" + character.source_id, characters: [character] };
          const offset = (index - (site.characters.length - 1) / 2) * 24;
          const wasVisited = character.onsen_names.some(name =>
            site.names.has(name) && visited.has(onsenVisitId(character.prefecture, name)),
          );
          return <a key={pin.key} className="onsen-pin" href={"#character/" + character.source_id}
            data-visited={wasVisited}
            data-highlighted={highlightedId === character.source_id}
            style={{ left: `calc(${pin.x}% + ${offset}px)`, top: pin.y + "%" }}
            aria-label={[...pin.names, character.name_ja, ...(wasVisited ? ["Visited"] : [])].join(" · ")}
            ref={element => { if (element) focusTargets.current.set(pin.key, element); }}
            onMouseEnter={() => { setActive(pin); onHighlight(character.source_id, true); }}
            onMouseLeave={() => { setActive(null); onHighlight(character.source_id, false); }}
            onFocus={() => { setActive(pin); onHighlight(character.source_id, true); }}
            onBlur={() => { setActive(null); onHighlight(character.source_id, false); }}
            onClick={event => followPin(event, pin, character)}
          ><span className="pin-ring" aria-hidden="true" /></a>;
        }))}
        {active && (
          <div className={"pin-preview" + (active.y < 22 ? " below" : "")}
            style={{ left: `clamp(6.1rem, ${active.x}%, calc(100% - 6.1rem))`, top: active.y + "%" }}>
            {active.characters.map(character => (
              <React.Fragment key={character.source_id}>
                <strong>{surnameFirst(character)}</strong>
                <Portrait character={character} faceStrip />
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
      <div className="mapKey">{region.ja} · {region.name}</div>
    </section>
  );
}
