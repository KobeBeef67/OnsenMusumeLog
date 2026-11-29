import React, { useRef, useState } from "react";
import { characters } from "../catalog";
import { decodeImages, exportRecords } from "../characterDetails";
import { catalogSections, decode, download, downloadJson } from "../collection";
import { decodeMerchandise, encodeMerchandise } from "../merchandise";

// Each section owns its file picker and preview, so a file is only ever
// validated and applied by the controls for its own data type.
function JsonTransfer({ title, description, onDownload, parse, preview, confirmLabel, apply }) {
  const picker = useRef(null);
  const [pending, setPending] = useState(null);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function selectFile(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setReading(true);
    setPending(null);
    setError("");
    setMessage("");
    try {
      const records = parse(await file.text());
      setPending({ name: file.name, records });
    } catch (cause) {
      setError(cause instanceof SyntaxError ? "This file is not valid JSON." : cause.message);
    } finally {
      setReading(false);
    }
  }

  function confirmImport() {
    try {
      apply(pending.records);
      setMessage("Imported " + pending.name + ".");
      setError("");
      setPending(null);
    } catch {
      setError("Could not save this import. Check browser storage and try again.");
    }
  }

  return (
    <section className="transfer" aria-label={title}>
      <h2>{title}</h2>
      <p>{description}</p>
      <div className="details-actions">
        <button disabled={!onDownload} onClick={onDownload}>Download JSON</button>
        <button disabled={reading} onClick={() => picker.current.click()}>Upload JSON</button>
      </div>
      <input hidden type="file" ref={picker} accept=".json,application/json" onChange={selectFile} />
      {pending && (
        <div>
          <p><strong>{pending.name}</strong> · {preview(pending.records)}</p>
          <div className="details-actions">
            <button onClick={confirmImport}>{confirmLabel}</button>
            <button onClick={() => { setPending(null); setError(""); }}>Cancel</button>
          </div>
        </div>
      )}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export default function SettingsPage({ collectionData, detailEdits, restoreCollection, importImages, merchandise }) {
  const catalog = merchandise.data;
  const listingCounts = data => `${data.merchandise.length.toLocaleString()} merchandise, ${data.panels.length.toLocaleString()} panels, ${data.collabs.length.toLocaleString()} collabs`;
  function downloadImages() {
    const records = exportRecords(characters, detailEdits);
    downloadJson("imgandurls.json", JSON.stringify(records, null, 2));
  }

  return (
    <div className="settings-page">
      <div className="titlebar"><h1>Data management</h1></div>
      <JsonTransfer
        title="General collection"
        description="Back up or restore your merchandise, panels, collabs, favorites, and onsen visits."
        onDownload={() => download(collectionData)}
        parse={decode}
        preview={records => {
          const selections = catalogSections.map(({ field, label }) =>
            records[field] === undefined
              ? `Your current ${label.toLowerCase()} selections are kept.`
              : `${label}: replace ${collectionData[field].length} saved with ${records[field].length}.`,
          ).join(" ");
          const favoriteAction = records.favorites === undefined
            ? " Your current favorites are kept."
            : ` Replace ${collectionData.favorites.length} favorites with ${records.favorites.length}.`;
          const visitAction = records.visited === undefined
            ? " Your current visits are kept."
            : ` Replace ${collectionData.visited.length} visits with ${records.visited.length}.`;
          return selections + favoriteAction + visitAction + " A backup downloads first.";
        }}
        confirmLabel="Back up and replace"
        apply={restoreCollection}
      />
      <JsonTransfer
        title="Character images"
        description="Transfer character page URLs and regular and SD image URLs using imgandurls.json."
        onDownload={downloadImages}
        parse={text => decodeImages(text, characters)}
        preview={records => `Update all three URL fields for ${records.length} character records by source ID. Empty fields clear saved URLs.`}
        confirmLabel="Apply image records"
        apply={importImages}
      />
      <JsonTransfer
        title="Merchandise"
        description={merchandise.error || (catalog
          ? `Loaded: ${listingCounts(catalog)}. Upload or download the catalog separately from your collection.`
          : "No catalog is available to download yet. You can upload a merchandise JSON file here.")}
        onDownload={catalog ? () => downloadJson("merchandise.json", encodeMerchandise(catalog, 2)) : undefined}
        parse={text => decodeMerchandise(text, characters)}
        preview={data => `Replace the catalog with ${listingCounts(data)}. Your obtained selections stay saved by product ID.`}
        confirmLabel="Replace catalog"
        apply={merchandise.importCatalog}
      />
    </div>
  );
}
