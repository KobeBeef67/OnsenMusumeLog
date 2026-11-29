import React from "react";
import { findCharacters, groupByPrefecture } from "../catalog";
import Atlas from "../components/Atlas";
import CharacterLink from "../components/CharacterLink";
import { onsenVisitId } from "../components/VisitedButtons";

function groupMatches(matches, sortBy, favorites, visited) {
  if (sortBy === "prefecture") return groupByPrefecture(matches);

  const favoriteIds = new Set(favorites);
  const isPriority = sortBy === "favorites"
    ? character => favoriteIds.has(character.source_id)
    : character => character.onsen_names.some(name => visited.has(onsenVisitId(character.prefecture, name)));
  const priority = [];
  const remaining = [];
  for (const character of matches) {
    (isPriority(character) ? priority : remaining).push(character);
  }
  return [[sortBy === "favorites" ? "Favorites" : "Visited", priority], ["", remaining]];
}

export default function BrowsePage({
  view,
  region,
  query,
  choose,
  clearRegion,
  openProfile,
  onFindCharacter,
  profileOpen,
  sortBy,
  favorites,
  visited,
}) {
  const matches = view === "Map" ? [] : findCharacters(query);
  const groups = view === "Map" ? [] : groupMatches(matches, sortBy, favorites, visited);
  return (
    <>
      {view === "Map" ? (
        <Atlas {...{ region, choose, clearRegion, openProfile, profileOpen, onFindCharacter }} />
      ) : (
        <div className="browse-groups">
          {groups.filter(([, members]) => members.length > 0).map(([title, members]) => (
            <section key={title}>
              {title && <h2 className="browse-group-heading">{title}</h2>}
              {!title && groups[0][1].length > 0 && <hr className="browse-group-divider" />}
              <div className={view === "List" ? "list" : "tiles"}>
                {members.map(character => (
                  <CharacterLink key={character.source_id} character={character}
                    detailed={view === "List"} openProfile={openProfile} />
                ))}
              </div>
            </section>
          ))}
          {!matches.length && <p>No matching characters.</p>}
        </div>
      )}
    </>
  );
}
