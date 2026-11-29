import React, { useEffect, useId, useRef, useState } from "react";
import { detailRecord, MalformedDetailsCache } from "../characterDetails";

const edges = ["top", "right", "bottom", "left"];
const fullImage = { top: "0", right: "0", bottom: "0", left: "0" };

function cropMargins(bounds, imageWidth, imageHeight) {
  if (bounds?.imageWidth !== imageWidth || bounds.imageHeight !== imageHeight) return fullImage;
  return {
    top: String(bounds.y),
    right: String(imageWidth - bounds.x - bounds.width),
    bottom: String(imageHeight - bounds.y - bounds.height),
    left: String(bounds.x),
  };
}

// Convert the four edge trims into the source rectangle used by the artwork renderer.
function cropRectangle(size, draft) {
  if (!size) return null;
  const values = edges.map(edge => Number(draft[edge]));
  if (!edges.every(edge => draft[edge] !== "") || !values.every(value => Number.isSafeInteger(value) && value >= 0)) {
    return null;
  }
  const [y, right, bottom, x] = values;
  const width = size.imageWidth - right - x;
  const height = size.imageHeight - bottom - y;
  return width > 0 && height > 0 ? { ...size, x, y, width, height } : null;
}

export default function CropDialog({ details, initialBounds, onSave, onClose }) {
  const dialog = useRef(null);
  const titleId = useId();
  const [size, setSize] = useState(null);
  const [draft, setDraft] = useState(fullImage);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState("");
  const url = details.main_img;
  const crop = cropRectangle(size, draft);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function readSize(event) {
    const { naturalWidth: imageWidth, naturalHeight: imageHeight } = event.currentTarget;
    setDraft(cropMargins(initialBounds, imageWidth, imageHeight));
    setSize({ imageWidth, imageHeight });
  }

  function saveCrop(event) {
    event.preventDefault();
    if (!crop || loadFailed) return;
    try {
      onSave(detailRecord({ ...details, standing_art_bounds: crop }));
      onClose();
    } catch (cause) {
      setError(cause instanceof MalformedDetailsCache
        ? cause.message
        : "Could not save the crop. Check this browser’s local storage and try again.");
    }
  }

  return (
    <dialog className="details-dialog crop-dialog" ref={dialog} aria-labelledby={titleId} onCancel={onClose}>
      <form onSubmit={saveCrop}>
        <h2 id={titleId}>Configure crop</h2>
        {!url && <p>Add a regular image in Add details to configure a crop.</p>}
        {url && !loadFailed && (
          <>
            <div className="crop-preview">
              {size ? (
                <svg role="img" aria-label="Crop preview"
                  viewBox={crop ? [crop.x, crop.y, crop.width, crop.height].join(" ") : `0 0 ${size.imageWidth} ${size.imageHeight}`}>
                  <image href={url} width={size.imageWidth} height={size.imageHeight}
                    onError={() => setLoadFailed(true)} />
                </svg>
              ) : <img src={url} alt="" onLoad={readSize} onError={() => setLoadFailed(true)} />}
            </div>
            {size && (
              <fieldset className="crop-fields">
                <legend>Trim from each edge (pixels)</legend>
                {edges.map(edge => (
                  <label key={edge}>{edge}
                    <input type="number" min="0" step="1" required value={draft[edge]}
                      onChange={event => setDraft({ ...draft, [edge]: event.target.value })} />
                  </label>
                ))}
              </fieldset>
            )}
          </>
        )}
        {size && !crop && !loadFailed && <p role="status">Leave at least one pixel of width and height.</p>}
        {loadFailed && <p role="alert">The regular image couldn’t load. Check its URL in Add details.</p>}
        {error && <p role="alert">{error}</p>}
        <div className="details-actions">
          {url && !loadFailed && (
            <>
              <button type="submit" disabled={!crop}>Save crop</button>
              <button type="button" disabled={!size} onClick={() => setDraft(fullImage)}>Use full image</button>
            </>
          )}
          <button type="button" onClick={onClose}>Close</button>
        </div>
      </form>
    </dialog>
  );
}
