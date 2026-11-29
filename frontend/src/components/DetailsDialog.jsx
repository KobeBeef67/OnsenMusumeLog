import React, { useEffect, useRef, useState } from "react";
import { detailRecord, MalformedDetailsCache, urlFields } from "../characterDetails";

export default function DetailsDialog({ character, onSave, onClose }) {
  const dialog = useRef(null);
  const [draft, setDraft] = useState(() => detailRecord(character));
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    const original = detailRecord(character);
    if (!Object.keys(urlFields).some(key => draft[key] !== original[key])) return;
    function warn(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [character, draft]);

  function submit(event) {
    event.preventDefault();
    const record = detailRecord(draft);
    for (const [field, label] of Object.entries(urlFields)) {
      record[field] = record[field].trim();
      if (record[field] && !URL.canParse(record[field])) {
        setError(label + " must be a complete URL.");
        return;
      }
      if (record[field] && !["http:", "https:"].includes(new URL(record[field]).protocol)) {
        setError(label + " must use HTTP or HTTPS.");
        return;
      }
    }
    if (record.main_img !== (character.main_img ?? "").trim()) delete record.standing_art_bounds;
    try {
      onSave(record, event.nativeEvent.submitter?.value === "download");
      onClose();
    } catch (cause) {
      setError(cause instanceof MalformedDetailsCache
        ? cause.message
        : "Could not save details. Check this browser’s local storage and try again.");
    }
  }

  return (
    <dialog className="details-dialog" ref={dialog} aria-labelledby="details-heading"
      onCancel={onClose}>
      <form onSubmit={submit}>
        <h2 id="details-heading">Add details · {character.name_ja}</h2>
        {Object.entries(urlFields).map(([field, label]) => (
          <label key={field}>{label}
            <input type="url" value={draft[field]} placeholder="https://"
              onChange={event => setDraft({ ...draft, [field]: event.target.value })} />
          </label>
        ))}
        {error && <p role="alert">{error}</p>}
        <div className="details-actions">
          <button type="submit">Save details</button>
          <button type="submit" value="download">Save and export all details</button>
          <button type="button" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </dialog>
  );
}
