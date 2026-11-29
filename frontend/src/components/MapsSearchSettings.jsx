import React, { useEffect, useId, useRef, useState } from "react";
import { saveMapsSettings, suggestMapsParameters } from "../tripPlanner";

export default function MapsSearchSettings({ settings, onSave, onClose }) {
  const dialog = useRef(null);
  const id = useId();
  const [parameterText, setParameterText] = useState(settings.parameterText);
  const [error, setError] = useState("");
  const suggestions = suggestMapsParameters(parameterText);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function submit(event) {
    event.preventDefault();
    try {
      onSave(saveMapsSettings(parameterText));
      onClose();
    } catch (cause) {
      setError(cause.message);
    }
  }

  return (
    <dialog ref={dialog} className="details-dialog maps-settings" aria-labelledby={id + "-title"} onCancel={onClose}>
      <form onSubmit={submit}>
        <h2 id={id + "-title"}>Advanced search settings</h2>
        <label>
          Map parameters
          <input type="text" list={id + "-parameters"} placeholder="layer=traffic, authuser=1"
            autoComplete="off" spellCheck={false} aria-describedby={id + "-help"} value={parameterText}
            onChange={event => setParameterText(event.target.value)} />
        </label>
        <datalist id={id + "-parameters"}>
          {suggestions.map(value => <option key={value} value={value} />)}
        </datalist>
        <p id={id + "-help"}>
          Separate entries with commas. Use authuser=1 to choose a Google account or %2C for a comma
          inside a value. Google Maps may ignore options that apply to directions or other map views.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="details-actions">
          <button type="submit">Save settings</button>
          <button type="button" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </dialog>
  );
}
