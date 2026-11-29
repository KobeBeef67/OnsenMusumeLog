import React, { useEffect, useId, useRef, useState } from "react";
import TripIcon from "../components/TripIcon";
import MapsSearchSettings from "../components/MapsSearchSettings";
import { formatTripLocations, googleMapsSearch, readMapsSettings, tripLocations, tripPurposes } from "../tripPlanner";

async function copyText(text, field, report) {
  try {
    await navigator.clipboard.writeText(text);
    report("Copied to clipboard.");
  } catch {
    field.focus();
    field.select();
    report("Text selected. Use your device’s copy command.");
  }
}

function LocationRow({ location, mapsSettings, report }) {
  const field = useRef(null);
  return (
    <li className="trip-location">
      <input ref={field} type="text" readOnly value={location} aria-label={location} lang="ja" />
      <button type="button" className="trip-location-action" title="Copy location"
        aria-label={`Copy ${location}`} onClick={() => copyText(location, field.current, report)}>
        <TripIcon kind="copy" />
      </button>
      <a className="trip-location-action" href={googleMapsSearch(location, mapsSettings)} target="_blank" rel="noopener noreferrer"
        title="Search Google Maps" aria-label={`Search Google Maps for ${location} (opens in a new tab)`}>
        <TripIcon kind="map" />
      </a>
    </li>
  );
}

function TripExport({ id, text, report }) {
  const field = useRef(null);
  useEffect(() => {
    field.current.focus();
    field.current.select();
  }, []);

  return (
    <section id={id} className="trip-export" aria-label="Plain text export">
      <textarea ref={field} readOnly value={text} rows={7} aria-label="Trip locations as plain text" />
      <button type="button" onClick={() => copyText(text, field.current, report)}>Copy all</button>
    </section>
  );
}

export default function TripPlanner({ character, catalog, onClose }) {
  const dialog = useRef(null);
  const id = useId();
  const [purposes, setPurposes] = useState([]);
  const [showExport, setShowExport] = useState(false);
  const [showMapsSettings, setShowMapsSettings] = useState(false);
  const [mapsSettings, setMapsSettings] = useState(readMapsSettings);
  const [status, setStatus] = useState("");
  const groups = tripLocations(catalog, character.source_id, purposes);
  const exportText = formatTripLocations(groups);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function togglePurpose(key) {
    setPurposes(current => current.includes(key) ? current.filter(purpose => purpose !== key) : [...current, key]);
    setStatus("");
  }

  return (
    <dialog ref={dialog} className="trip-planner" aria-labelledby={id + "-title"}
      onCancel={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="trip-heading">
        <div>
          <h2 id={id + "-title"}>Trip planner</h2>
          <span lang="ja">{character.name_ja}</span>
        </div>
        <button type="button" onClick={onClose}>Back to profile</button>
      </div>

      <button type="button" className="trip-maps-settings-button" aria-haspopup="dialog"
        onClick={() => setShowMapsSettings(true)}>Advanced search settings</button>

      <fieldset className="trip-purposes">
        <legend lang="ja">あなたの目的は何ですか？</legend>
        <div className="trip-purpose-options">
          {tripPurposes.map(({ key, label, labelJa }) => (
            <label key={key}>
              <input type="checkbox" checked={purposes.includes(key)} onChange={() => togglePurpose(key)} />
              <span>{label} <span lang="ja">{labelJa}</span></span>
            </label>
          ))}
        </div>
      </fieldset>

      {groups.length > 0 && (
        <section className="trip-results" aria-labelledby={id + "-locations"}>
          <div className="trip-results-heading">
            <h3 id={id + "-locations"}>Locations</h3>
            <button type="button" disabled={!exportText} aria-expanded={Boolean(exportText && showExport)}
              aria-controls={exportText && showExport ? id + "-export" : undefined}
              onClick={() => { setShowExport(open => !open); setStatus(""); }}>Export</button>
          </div>
          {showExport && exportText && <TripExport id={id + "-export"} text={exportText} report={setStatus} />}
          <div className="trip-copy-status" role="status">{status}</div>
          {!catalog ? <p>Upload a catalog in Data management to see locations.</p> : groups.map(group => (
            <section key={group.key} className="trip-location-group">
              <h4>{group.label} <span lang="ja">{group.labelJa}</span></h4>
              {group.locations.length ? (
                <ul className="trip-location-list">
                  {group.locations.map(location => (
                    <LocationRow key={location} location={location} mapsSettings={mapsSettings} report={setStatus} />
                  ))}
                </ul>
              ) : <p>No available locations listed for this character.</p>}
            </section>
          ))}
        </section>
      )}
      {showMapsSettings && <MapsSearchSettings settings={mapsSettings}
        onSave={setMapsSettings} onClose={() => setShowMapsSettings(false)} />}
    </dialog>
  );
}
