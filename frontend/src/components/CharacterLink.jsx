import React from "react";
import Portrait, { squareCrop } from "./Portrait";
import FavoriteButton from "./FavoriteButton";
import VisitedButtons from "./VisitedButtons";
import { animateProfileLink, readMapMotion } from "../profileNavigation";

export default function CharacterLink({ character, detailed, openProfile, highlighted, onHighlight }) {
  function followCharacter(event) {
    if (!openProfile || !readMapMotion()) return;
    animateProfileLink(event, character, squareCrop,
      () => event.currentTarget.querySelector(".portrait"), openProfile);
  }

  return (
    <div className="character" data-highlighted={highlighted}
      onMouseEnter={() => onHighlight?.(character.source_id, true)}
      onMouseLeave={() => onHighlight?.(character.source_id, false)}
      onFocus={() => onHighlight?.(character.source_id, true)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          onHighlight?.(character.source_id, false);
        }
      }}>
      <a className="character-link" href={"#character/" + character.source_id} onClick={followCharacter}>
        <Portrait character={character} />
        <span>
          <strong lang="ja">{character.name_ja}</strong>
          <small>{character.prefecture || "特別キャラクター"}</small>
          {detailed && (
            <small>
              {character.onsen_names.join(" · ")}
              {character.voice_actor && "　CV " + character.voice_actor}
            </small>
          )}
        </span>
      </a>
      <div className="character-actions">
        <VisitedButtons character={character} />
        <FavoriteButton character={character} />
      </div>
    </div>
  );
}
