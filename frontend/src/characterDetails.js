import { createContext, useContext } from "react";

const storageKey = "onsen-musume.character-details.v1";
export const DetailsContext = createContext(new Map());
export const urlFields = {
  source_url: "Character page URL",
  main_img: "Regular image URL",
  sd_img: "SD image URL",
};

// Store one complete replacement per edited character, including explicit blanks.
export function detailRecord(character) {
  const { source_id, source_url, main_img, sd_img } = character;
  return { source_id, source_url: source_url || "", main_img: main_img || "", sd_img: sd_img || "" };
}

export function readDetails() {
  const cached = localStorage.getItem(storageKey);
  try {
    const rows = JSON.parse(cached ?? "[]");
    if (!Array.isArray(rows)) throw new Error();
    const details = new Map();
    for (const row of rows) {
      const id = row?.source_id;
      if (
        typeof id !== "string" || !id.trim() || details.has(id) ||
        Object.keys(urlFields).some(field =>
          row[field] != null && typeof row[field] !== "string",
        )
      ) throw new Error();
      details.set(id, detailRecord(row));
    }
    return details;
  } catch {
    throw new MalformedDetailsCache();
  }
}

export class MalformedDetailsCache extends Error {
  constructor() {
    super("Saved character details are unreadable. Import a valid file in Data management to recover them.");
  }
}

export function saveDetails(record) {
  return saveDetailRows([record]);
}

// Commit the whole upload with one storage write after validation.
export function saveDetailRows(records, { recoverMalformedCache = false } = {}) {
  // Read the latest list so saving one character preserves edits to others.
  let latest;
  try {
    latest = readDetails();
  } catch (error) {
    if (!recoverMalformedCache || !(error instanceof MalformedDetailsCache)) throw error;
    latest = new Map();
  }
  for (const record of records) latest.set(record.source_id, detailRecord(record));
  localStorage.setItem(storageKey, JSON.stringify([...latest.values()]));
  return latest;
}

export function decodeImages(text, characters) {
  const rows = JSON.parse(text);
  if (!Array.isArray(rows)) throw new Error("Expected a list of character image records.");
  const knownIds = new Set(characters.map(character => character.source_id));
  const seen = new Set();
  return rows.map((row, index) => {
    const id = row?.source_id;
    if (!knownIds.has(id) || seen.has(id)) {
      throw new Error(`Row ${index + 1} has an unknown or repeated source_id.`);
    }
    seen.add(id);
    for (const [field, label] of Object.entries(urlFields)) {
      if (typeof row[field] !== "string" && row[field] !== null) {
        throw new Error(`Row ${index + 1} needs a ${field} field.`);
      }
    }
    const record = detailRecord(row);
    for (const [field, label] of Object.entries(urlFields)) {
      const url = record[field].trim();
      if (url && (!URL.canParse(url) || !["https:", "http:"].includes(new URL(url).protocol))) {
        throw new Error(`Row ${index + 1}: ${label} must be an HTTP or HTTPS URL.`);
      }
      record[field] = url;
    }
    return record;
  });
}

export function useCharacterDetails(character) {
  return useContext(DetailsContext).get(character.source_id) ?? character;
}

// Export the effective local catalog, including untouched prefilled records.
export function exportRecords(characters, edits) {
  return characters.map(character => detailRecord(edits.get(character.source_id) ?? character))
    .filter(record => edits.has(record.source_id) || record.source_url || record.main_img || record.sd_img);
}
