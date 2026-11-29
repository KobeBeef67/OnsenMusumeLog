import React, { createContext, useContext, useState } from "react";
import { readMapMotion } from "../profileNavigation";
import RadialBurst from "./RadialBurst";
import TrackingIcon from "./TrackingIcon";

export const FavoritesContext = createContext(null);

export default function FavoriteButton({ character, disabled }) {
  const { ids, toggle } = useContext(FavoritesContext);
  const [effect, setEffect] = useState(null);
  const favorited = ids.includes(character.source_id);
  const showBreak = effect === "break" && !favorited;
  const showBurst = effect === "burst" && favorited;

  function toggleFavorite() {
    if (toggle(character.source_id) !== false) setEffect(favorited ? "break" : "burst");
  }

  return (
    <button className="favorite-button" type="button"
      aria-label={`Favorite ${character.name_ja}`}
      aria-pressed={favorited}
      data-motion={readMapMotion()}
      disabled={disabled}
      onClick={toggleFavorite}>
      <TrackingIcon kind="favorites" className={showBreak ? "favorite-heart-returning" : undefined} />
      {showBreak && (
        <span className="favorite-break" aria-hidden="true" onAnimationEnd={() => setEffect(null)}>
          <TrackingIcon kind="favorites" />
          <TrackingIcon kind="favorites" />
        </span>
      )}
      {showBurst && <RadialBurst onFinish={() => setEffect(null)} />}
    </button>
  );
}
