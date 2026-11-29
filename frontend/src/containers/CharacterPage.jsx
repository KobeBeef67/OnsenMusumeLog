import React, { useState } from "react";
import CharacterCatalog from "../components/CharacterCatalog";
import CharacterArtwork from "../components/CharacterArtwork";
import CropDialog from "../components/CropDialog";
import DetailsDialog from "../components/DetailsDialog";
import FavoriteButton from "../components/FavoriteButton";
import TripPlannerButton from "../components/TripPlannerButton";
import VisitedButtons from "../components/VisitedButtons";
import { standingBoundsFor, useCharacterDetails } from "../characterDetails";
import TripPlanner from "./TripPlanner";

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
  const [cropping, setCropping] = useState(false);
  const [planningTrip, setPlanningTrip] = useState(false);
  const details = useCharacterDetails(character);
  const standingBounds = standingBoundsFor(character, details);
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
      <div className="profile-controls">
        <details className="profile-options"
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}
          onKeyDown={event => {
            const menu = event.currentTarget;
            if (event.key !== "Escape" || !menu.open) return;
            event.preventDefault();
            menu.open = false;
            menu.querySelector("summary").focus();
          }}>
          <summary aria-label="Profile options" title="Profile options">⋯</summary>
          <button type="button" onClick={event => {
            const menu = event.currentTarget.closest("details");
            menu.open = false;
            menu.querySelector("summary").focus();
            setCropping(true);
          }}>Configure crop</button>
        </details>
        <button className="profile-close" type="button" autoFocus onClick={onClose} aria-label="Close profile">
          <span className="profile-close-icon" aria-hidden="true" />
        </button>
      </div>
      <div className="profile-content" role="region" aria-label="Profile and catalog"
        tabIndex={0} inert={artworkInTransit}>
        <section className="profile-details">
          <div className="profile-name-row">
            <h2>{character.name_en}</h2>
            {!compact && <TripPlannerButton plannerOpen={planningTrip} onOpen={() => setPlanningTrip(true)} />}
          </div>
          <div className="profile-location-row">
            <p>{locations.join(" · ") || "特別キャラクター"}</p>
            {compact && <TripPlannerButton compact plannerOpen={planningTrip} onOpen={() => setPlanningTrip(true)} />}
          </div>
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
              character={{ ...character, ...details, standing_art_bounds: standingBounds }}
              onSave={onSaveDetails}
              onClose={() => setEditing(false)}
            />
          )}
        </section>
        <CharacterCatalog catalog={catalog} characterId={character.source_id}
          collectionData={collectionData} onToggle={onToggle} />
      </div>
      {cropping && <CropDialog details={details} initialBounds={standingBounds}
        onSave={onSaveDetails} onClose={() => setCropping(false)} />}
      {planningTrip && <TripPlanner character={character} catalog={catalog} onClose={() => setPlanningTrip(false)} />}
    </section>
  );
}
