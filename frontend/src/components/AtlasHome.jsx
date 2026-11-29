import React, { useContext, useId, useMemo, useState } from "react";
import { characters } from "../catalog";
import { FavoritesContext } from "./FavoriteButton";
import FavoritesHome from "./FavoritesHome";
import Portrait from "./Portrait";
import TrackingIcon from "./TrackingIcon";
import { onsenVisitId, VisitsContext } from "./VisitedButtons";

function randomSuggestionOrder() {
  const candidates = characters.filter(character => character.onsen_names.length > 0);
  // Shuffle actual catalog entries so every ID gets one draw and gaps in IDs are harmless.
  for (let index = candidates.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [candidates[index], candidates[randomIndex]] = [candidates[randomIndex], candidates[index]];
  }
  return candidates;
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      aria-hidden="true" focusable="false">
      <circle cx="10.5" cy="10.5" r="5.5" />
      <path d="m15 15 4 4" />
    </svg>
  );
}

const tabs = [
  { key: "favorites", label: "Favorites", icon: <TrackingIcon kind="favorites" /> },
  { key: "find", label: "Find a character", icon: <SearchIcon /> },
];

function CharacterFinder({ onFindCharacter, suggestions, showEmptyHint = false }) {
  return (
    <section className="character-finder" aria-label="Find a character">
      <button className="character-finder-action" type="button" onClick={onFindCharacter}>
        <SearchIcon /> Find a character
      </button>
      {suggestions.length > 0 && <ul className="character-suggestions" aria-label="Suggested characters">
        {suggestions.map(character => (
          <li key={character.source_id}>
            <a href={"#character/" + character.source_id}>
              <Portrait character={character} />
              <span>
                <strong lang="ja">{character.name_ja}</strong>
                <small lang="ja">{character.prefecture}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>}
      {showEmptyHint && <p className="character-finder-hint">Favorite a character to start your carousel.</p>}
    </section>
  );
}

export default function AtlasHome({ onFindCharacter, ...carousel }) {
  const { ids } = useContext(FavoritesContext);
  const { visited } = useContext(VisitsContext);
  const favorites = useMemo(() => characters.filter(character => ids.includes(character.source_id)), [ids]);
  const [suggestionOrder] = useState(randomSuggestionOrder);
  const suggestions = useMemo(() => suggestionOrder
    .filter(character => !character.onsen_names.some(name => visited.has(onsenVisitId(character.prefecture, name))))
    .slice(0, 3), [suggestionOrder, visited]);
  const [selected, setSelected] = useState("favorites");
  const id = useId();

  if (!favorites.length) {
    return (
      <div className="atlas-home atlas-home-empty">
        <CharacterFinder onFindCharacter={onFindCharacter} suggestions={suggestions} showEmptyHint />
      </div>
    );
  }

  function selectByKey(event, index) {
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : 1 - index;
    setSelected(tabs[next].key);
    event.currentTarget.parentElement.children[next].focus();
  }

  return (
    <div className="atlas-home atlas-home-tabbed">
      <div className="atlas-home-tabs" role="tablist" aria-label="Map home" aria-orientation="vertical">
        {tabs.map(({ key, label, icon }, index) => (
          <button key={key} id={id + "-" + key} type="button" role="tab" aria-label={label} title={label}
            aria-selected={selected === key} aria-controls={id + "-panel-" + key}
            tabIndex={selected === key ? 0 : -1}
            onClick={() => setSelected(key)} onKeyDown={event => selectByKey(event, index)}>
            {icon}
          </button>
        ))}
      </div>
      {tabs.map(({ key }) => (
        <div key={key} className="atlas-home-panel" role="tabpanel" id={id + "-panel-" + key}
          aria-labelledby={id + "-" + key} hidden={selected !== key}>
          {selected === key && (key === "favorites"
            ? <FavoritesHome {...carousel} favorites={favorites} />
            : <CharacterFinder onFindCharacter={onFindCharacter} suggestions={suggestions} />)}
        </div>
      ))}
    </div>
  );
}
