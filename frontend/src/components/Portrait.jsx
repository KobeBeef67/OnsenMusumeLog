import React from "react";
import { HotSpringPlaceholder, useArtwork } from "./CharacterArtwork";

// Reference artwork is 1500 × 2000. The marked square starts at (555, 224)
// and is 390 pixels wide. Scale the source canvas and crop together at any icon size.
export const portraitCanvas = { width: 1500, height: 2000 };
export const squareCrop = { x: 555, y: 224, width: 390, height: 390 };
// The inner rectangle in the map reference spans about two thirds of the strip.
export const mapPortraitCrop = { x: 620, y: 326, width: 260, height: 107 };

export default function Portrait({ character, faceStrip = false }) {
  const artwork = useArtwork(character);
  const crop = faceStrip ? mapPortraitCrop : squareCrop;
  const cropStyle = artwork?.kind === "main" ? {
    width: (100 * portraitCanvas.width) / crop.width + "%",
    height: (100 * portraitCanvas.height) / crop.height + "%",
    left: (-100 * crop.x) / crop.width + "%",
    top: (-100 * crop.y) / crop.height + "%",
  } : undefined;

  return (
    <span className={faceStrip ? "portrait face-strip" : "portrait"} aria-hidden="true">
      {artwork ? (
        <img
          src={artwork.url}
          alt=""
          loading="lazy"
          data-artwork={artwork.kind}
          data-standing-bounds={artwork.bounds ? JSON.stringify(artwork.bounds) : undefined}
          onError={artwork.onError}
          style={cropStyle}
        />
      ) : (
        <HotSpringPlaceholder />
      )}
    </span>
  );
}
