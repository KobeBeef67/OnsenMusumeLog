import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import CharacterPage from "./CharacterPage";
import ProfileArtworkTransition from "../components/ProfileArtworkTransition";

// Matches the stylesheet breakpoint that moves the portrait above the profile.
const compactProfile = "(max-width: 780px)";

export default function CharacterModal({ flight, onClose, ...profile }) {
  const dialog = useRef(null);
  const artwork = useRef(null);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState(flight ? "opening" : "open");
  const [compact, setCompact] = useState(() => matchMedia(compactProfile).matches);

  useLayoutEffect(() => {
    const media = matchMedia(compactProfile);
    const updateLayout = () => setCompact(media.matches);
    updateLayout();
    media.addEventListener("change", updateLayout);
    return () => media.removeEventListener("change", updateLayout);
  }, []);

  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    setReady(true);
    return () => element.close();
  }, []);

  function close() {
    if (phase === "closing") return;
    if (flight && phase === "open") {
      setPhase("closing");
    } else {
      onClose();
    }
  }

  const animationFinished = useCallback(() => {
    if (phase === "closing") onClose();
    else setPhase("open");
  }, [phase, onClose]);

  return (
    <dialog className="character-modal" ref={dialog} aria-label={profile.character.name_ja}
      data-closing={phase === "closing"}
      onCancel={event => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        close();
      }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className="character-modal-panel">
        <CharacterPage {...profile} artworkRef={artwork} artworkInTransit={phase !== "open"} compact={compact}
          onClose={close} />
      </div>
      {ready && flight && phase !== "open" && (
        <ProfileArtworkTransition flight={flight} destination={artwork} host={dialog.current} compact={compact}
          character={profile.character}
          closing={phase === "closing"} onFinish={animationFinished} />
      )}
    </dialog>
  );
}
