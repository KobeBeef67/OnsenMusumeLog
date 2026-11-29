import React, { useState } from "react";
import CharacterCatalog from "../components/CharacterCatalog";
import CharacterArtwork from "../components/CharacterArtwork";
import DetailsDialog from "../components/DetailsDialog";
import FavoriteButton from "../components/FavoriteButton";
import VisitedButtons from "../components/VisitedButtons";
import { useCharacterDetails } from "../characterDetails";

export default function CharacterPage({
  character,
  catalog,
  collectionData,
  onToggle,
  onSaveDetails,
  artworkRef,
  artworkInTransit,
  compact,
  onClose,
}) {
  const [editing, setEditing] = useState(false);
  const details = useCharacterDetails(character);
  const profileUrl = /^https?:\/\//i.test(details.source_url ?? "") ? details.source_url : null;
  const locations = [character.prefecture, ...character.onsen_names].filter(
    Boolean,
  );
  return (
    <section className={artworkInTransit ? "character-profile artwork-in-transit" : "character-profile"}>
      <div className="profile-artwork">
        <h1 lang="ja">{character.name_ja}</h1>
        <div className="profile-portrait">
          <div className="full-body" ref={artworkRef}>
            <CharacterArtwork character={character} preferSd={compact} />
          </div>
          <FavoriteButton character={character} disabled={artworkInTransit} />
        </div>
      </div>
      <button className="profile-close" type="button" autoFocus onClick={onClose} aria-label="Close profile">
        <span className="profile-close-icon" aria-hidden="true" />
      </button>
      <div className="profile-content" role="region" aria-label="Profile and catalog"
        tabIndex={0} inert={artworkInTransit}>
        <section className="profile-details">
          <h2>{character.name_en}</h2>
          <p>{locations.join(" · ") || "特別キャラクター"}</p>
          {character.onsen_names.length > 0 && (
            <div className="profile-visits">
              <VisitedButtons character={character} showNames />
            </div>
          )}
          <p>Voice actor · {character.voice_actor || "—"}</p>
          <p>Illustrator · {character.illustrator || "—"}</p>
          <div className="profile-links">
            {profileUrl && (
              <a href={profileUrl} target="_blank" rel="noopener noreferrer">Official profile</a>
            )}
            <button onClick={() => setEditing(true)}>Add details</button>
          </div>
          {editing && (
            <DetailsDialog
              character={{ ...character, ...details }}
              onSave={onSaveDetails}
              onClose={() => setEditing(false)}
            />
          )}
        </section>
        <CharacterCatalog catalog={catalog} characterId={character.source_id}
          collectionData={collectionData} onToggle={onToggle} />
      </div>
    </section>
  );
}
