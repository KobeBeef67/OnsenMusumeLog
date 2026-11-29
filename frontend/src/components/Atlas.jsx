import React, { useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { characters, heavenlyRealm, regions } from "../catalog";
import CharacterLink from "./CharacterLink";
import PrefectureMap from "./PrefectureMap";
import AtlasHome from "./AtlasHome";
import { readMapMotion } from "../profileNavigation";
import { onsenVisitId, VisitsContext } from "./VisitedButtons";

// Count each catalogued onsen once, even if multiple characters represent it.
const onsenIdsByPrefecture = new Map();
for (const character of characters) {
  const { prefecture, onsen_names: onsenNames } = character;
  if (!prefecture || !onsenNames.length) continue;
  if (!onsenIdsByPrefecture.has(prefecture)) onsenIdsByPrefecture.set(prefecture, new Set());
  const onsenIds = onsenIdsByPrefecture.get(prefecture);
  for (const name of onsenNames) onsenIds.add(onsenVisitId(prefecture, name));
}

const visitProgressLabels = {
  partial: ", some onsens visited",
  complete: ", all onsens visited",
};

export default function Atlas({ region, choose, clearRegion, openProfile, profileOpen, onFindCharacter }) {
  const { visited } = useContext(VisitsContext);
  const [hover, setHover] = useState("");
  const [highlighted, setHighlighted] = useState(null);
  const [entryHighlight, setEntryHighlight] = useState("");
  const [origin, setOrigin] = useState(null);
  const [motion, setMotion] = useState(readMapMotion);
  const [returning, setReturning] = useState(false);
  const zoom = useRef([]);
  const returnFocus = useRef(null);
  const stage = useRef(null);
  const overview = useRef(null);
  const pointerLabel = useRef(null);
  const viewport = useRef(null);
  const selected = regions.find(item => item.ja === region);
  const visitProgress = new Map();
  for (const [prefecture, onsenIds] of onsenIdsByPrefecture) {
    const visitedCount = [...onsenIds].filter(id => visited.has(id)).length;
    if (visitedCount > 0) {
      visitProgress.set(prefecture, visitedCount === onsenIds.size ? "complete" : "partial");
    }
  }

  function followPointer(event) {
    if (event.pointerType === "touch") return;
    const id = event.target.closest("[data-region]")?.dataset.region;
    const item = regions.find(region => region.id === id);
    if (!item) {
      setHover("");
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const label = pointerLabel.current;
    label.style.setProperty("--pointer-x", x + "px");
    label.style.setProperty("--pointer-y", y + "px");
    label.dataset.flipX = x > bounds.width - 120;
    label.dataset.flipY = y > bounds.height - 48;
    setHover(item.ja);
  }
  function measureOrigin(element) {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height,
      map: overview.current.getBoundingClientRect(),
    };
  }

  function openRegion(item, element) {
    setReturning(false);
    setOrigin(measureOrigin(element));
    setHover("");
    setHighlighted(null);
    setEntryHighlight(motion ? item.id : "");
    choose(item);
  }

  function returnToJapan(event) {
    returnFocus.current = event.detail === 0 ? selected.id : null;
    setHover("");
    setHighlighted(null);
    setEntryHighlight("");
    if (!zoom.current.length) {
      clearRegion();
      return;
    }
    setReturning(true);
    const animations = zoom.current;
    // Reuse the running animation, including when Back is pressed mid-zoom.
    // A faster reverse avoids lingering at the end of the entry easing curve.
    for (const animation of animations) {
      animation.reverse();
      animation.updatePlaybackRate(-2.5);
    }
    Promise.all(animations.map(animation => animation.finished)).then(() => {
      clearRegion();
      setReturning(false);
    }).catch(() => {
      // Leaving the atlas or changing motion cancels the pending animation.
    });
  }

  useLayoutEffect(() => {
    if (selected || !returnFocus.current) return;
    overview.current.querySelector(`[data-region="${returnFocus.current}"]`)?.focus({ preventScroll: true });
    returnFocus.current = null;
  }, [selected]);
  // Move both map layers toward the same center within the map column.
  useLayoutEffect(() => {
    if (!selected || !motion) return;
    // A profile can return to an already-open region without an entry animation.
    // Measure the hidden overview so zoom-out still has a destination.
    const from = origin ?? measureOrigin(overview.current.querySelector(`[data-region="${selected.id}"]`));
    const destination = viewport.current.getBoundingClientRect();
    const side = Math.min(destination.width, destination.height) * 0.84;
    const scale = side / Math.max(1, from.width, from.height);
    const x = destination.width / 2 - scale * (from.x - from.map.left);
    const y = destination.height / 2 - scale * (from.y - from.map.top);
    const frame = stage.current.getBoundingClientRect();
    const dx = from.x - frame.x - frame.width / 2;
    const dy = from.y - frame.y - frame.height / 2;
    const startScale = Math.max(from.width, from.height) / (0.84 * frame.width);
    // Start both layers on the same timeline after both maps are mounted.
    const timing = { duration: 1400, easing: "cubic-bezier(.33,0,.2,1)", fill: "both" };
    const departure = overview.current.animate([
      { transform: `translate(${from.map.left - destination.left}px, ${from.map.top - destination.top}px)`, opacity: 1 },
      { opacity: 0.9, offset: 0.45 },
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 0 }
    ], timing);
    const arrival = stage.current.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${startScale})`, opacity: 0 },
      { opacity: 1, offset: 0.65 },
      { transform: "none", opacity: 1 },
    ], timing);
    const surrounding = overview.current.querySelectorAll(
      `.geography path:not([data-region="${selected.id}"]), .compass, .sea, .insets, .heavenly-realm-entry:not([data-region="${selected.id}"])`,
    );
    const fades = Array.from(surrounding, element => element.animate(
      [{ opacity: getComputedStyle(element).opacity }, { opacity: 0, offset: 0.45 }, { opacity: 0 }],
      timing,
    ));
    zoom.current = [departure, arrival, ...fades];
    if (!origin) zoom.current.forEach(animation => animation.finish());
    const animations = zoom.current;
    arrival.finished.then(() => setEntryHighlight("")).catch(() => {
      // An interrupted transition no longer owns the highlight.
    });
    return () => {
      animations.forEach(animation => animation.cancel());
      zoom.current = [];
    };
  }, [selected, origin, motion]);
  const visible = useMemo(() => characters.filter(character =>
    character.prefecture === (selected?.id === heavenlyRealm.id ? null : region),
  ), [selected, region]);
  const highlightedId = highlighted?.region === region ? highlighted?.id : null;

  function highlightCharacter(id, active) {
    setHighlighted(current => active ? { region, id } : current?.id === id ? null : current);
  }

  return (
    <div className={selected ? "atlas atlas-detail" : "atlas"} data-motion={motion}>
      {!selected && <AtlasHome motion={motion} openProfile={openProfile} profileOpen={profileOpen}
        onFindCharacter={onFindCharacter} />}
      <div className="atlas-viewport" ref={viewport}>
      {selected && (
        <PrefectureMap key={selected.id} region={selected} characters={visible} stageRef={stage}
          motion={motion} openProfile={openProfile} highlightedId={highlightedId}
          onHighlight={highlightCharacter} visitProgress={visitProgress.get(selected.ja)} />
      )}
      {selected && (
        <button className="map-back" onClick={returnToJapan} disabled={returning}>
          <span aria-hidden="true">←</span> Back to Japan
        </button>
      )}
      <section ref={overview} className={selected ? "map departing-map" : "map"}
        inert={Boolean(selected)} aria-hidden={Boolean(selected)}
        style={selected && origin ? { width: origin.map.width, height: origin.map.height } : undefined}
        onPointerMove={followPointer} onPointerLeave={() => setHover("")}
        aria-label="Interactive prefecture map">
        <span ref={pointerLabel} className="mapKey prefecture-pointer-label" lang="ja"
          hidden={!hover || Boolean(selected)} aria-hidden="true">{hover}</span>
        <button type="button" lang="ja" className="heavenly-realm-entry"
          data-region={heavenlyRealm.id}
          onClick={event => openRegion(heavenlyRealm, event.currentTarget)}>
          {heavenlyRealm.ja}
        </button>
        <span className="compass" aria-hidden="true">
          N<br />⌖
        </span>
        <svg
          className="geography"
          viewBox="85 -7 363 393"
          aria-label="Japan prefectures"
        >
          {regions
            .filter((r) => r.path && r.id !== "okinawa")
            .map((r) => (
              <path
                key={r.id}
                data-region={r.id}
                data-visit-progress={visitProgress.get(r.ja)}
                d={r.path}
                className={entryHighlight === r.id || hover === r.ja ? "selected" : undefined}
                tabIndex="0"
                role="button"
                aria-label={r.name + " " + r.ja + (visitProgressLabels[visitProgress.get(r.ja)] ?? "")}
                onClick={event => openRegion(r, event.currentTarget)}
                onKeyDown={(e) => {
                  if (["Enter", " "].includes(e.key)) {
                    e.preventDefault();
                    openRegion(r, e.currentTarget);
                  }
                }}
              />
            ))}
        </svg>
        <span className="sea" aria-hidden="true">
          Sea of Japan
        </span>
        <div className="insets">
          {["taiwan", "okinawa"].map((id) => {
            const r = regions.find((item) => item.id === id);
            const progress = visitProgress.get(r.ja);
            return (
              <button
                key={id}
                data-region={id}
                data-visit-progress={progress}
                aria-label={progress ? r.ja + " " + r.name + visitProgressLabels[progress] : undefined}
                className={entryHighlight === r.id || hover === r.ja ? "active" : undefined}
                onClick={event => openRegion(r, event.currentTarget)}
              >
                <b>{r.ja}</b>
                <small>{r.name}</small>
              </button>
            );
          })}
        </div>
      </section>
      <button className="motion-control" aria-pressed={motion} disabled={returning} onClick={() => {
        const next = !motion;
        setMotion(next);
        try { localStorage.setItem("atlas.motion", next ? "on" : "off"); } catch { /* Session only. */ }
      }}>Map motion {motion ? "on" : "off"}</button>
      </div>
      {selected ? <aside className="matches">
        <div className="matches-heading">
          <h2>{region}</h2>
          <span>{visible.length} {visible.length === 1 ? "character" : "characters"}</span>
        </div>
        {visible.map((c) => (
          <CharacterLink key={c.source_id} character={c} openProfile={openProfile}
            highlighted={highlightedId === c.source_id} onHighlight={highlightCharacter} />
        ))}
        {!visible.length && <p>No matching characters.</p>}
      </aside> : null}
    </div>
  );
}
