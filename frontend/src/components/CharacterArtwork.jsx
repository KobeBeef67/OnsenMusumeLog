import React, { useState } from "react";
import { useCharacterDetails } from "../characterDetails";

export function useArtwork(character, preferSd = false) {
  const { main_img, sd_img } = useCharacterDetails(character);
  const [failedUrls, setFailedUrls] = useState(() => new Set());
  const main = { kind: "main", url: main_img };
  const sd = { kind: "sd", url: sd_img };
  const order = preferSd ? [sd, main] : [main, sd];
  const artwork = order.find(({ url }) => url && !failedUrls.has(url));

  return artwork && {
    ...artwork,
    onError: () => setFailedUrls(previous => new Set([...previous, artwork.url])),
  };
}

export function HotSpringPlaceholder() {
  return (
    <span className="artwork-placeholder" aria-hidden="true">
      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.9"
        strokeLinecap="round" strokeLinejoin="round" focusable="false">
        <path d="M12 27c-3 1-5 3-5 5 0 4 8 8 17 8s17-4 17-8c0-2-2-4-5-5M17 28c5-5-4-9 0-15m7 15c6-6-5-12 0-20m7 20c5-5-4-9 0-15" />
      </svg>
    </span>
  );
}

export default function CharacterArtwork({ character, preferSd = false, decorative = false }) {
  const artwork = useArtwork(character, preferSd);
  if (!artwork) return <HotSpringPlaceholder />;

  const { kind, url, onError } = artwork;
  const description = kind === "sd" ? "SD artwork" : "full-body artwork";
  const label = character.name_ja + " · " + description;
  // Only apply standing-art bounds to the original main image they describe.
  const bounds = kind === "main" && url === character.main_img ? character.standing_art_bounds : null;
  if (!bounds) {
    return <img src={url} alt={decorative ? "" : label} data-artwork={kind}
      draggable={false} onError={onError} />;
  }

  const { x, y, width, height, imageWidth, imageHeight } = bounds;
  return (
    <svg role="img" aria-label={decorative ? undefined : label} aria-hidden={decorative || undefined}
      viewBox={[x, y, width, height].join(" ")} preserveAspectRatio="xMidYMid meet">
      <image href={url} width={imageWidth} height={imageHeight} onError={onError} />
    </svg>
  );
}
