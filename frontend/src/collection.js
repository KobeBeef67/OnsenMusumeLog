export const storageKey = "onsen-musume.collection.v1";

export const catalogSections = [
  { key: "merchandise", label: "Merchandise", field: "obtained" },
  { key: "panels", label: "Panels", field: "obtained_panels" },
  { key: "collabs", label: "Collabs", field: "obtained_collabs" },
];

export const collectionSections = [
  ...catalogSections,
  { key: "favorites", label: "Favorites", field: "favorites" },
  { key: "visited", label: "Visited", field: "visited" },
];

export function collectionHash(tab) {
  return "#collection/" + tab;
}

export function collectionTab(hash) {
  if (hash === "#collection") return "merchandise";
  return collectionSections.find(({ key }) => hash === collectionHash(key))?.key;
}

function isIdList(ids) {
  return Array.isArray(ids) &&
    ids.every(id => typeof id === "string" && id.trim()) &&
    new Set(ids).size === ids.length;
}

// Preserve unknown product IDs so older or newer catalogs can exchange files.
export function decode(text) {
  const data = JSON.parse(text);
  if (
    data?.schema_version !== 1 ||
    !isIdList(data.obtained)
  ) {
    throw new Error("Expected a version 1 collection with unique product IDs.");
  }
  if (data.favorites !== undefined && !isIdList(data.favorites)) {
    throw new Error("Expected favorites to contain unique character IDs.");
  }
  if (data.visited !== undefined && !isIdList(data.visited)) {
    throw new Error("Expected visited to contain unique onsen IDs.");
  }
  for (const field of ["obtained_panels", "obtained_collabs"]) {
    if (data[field] !== undefined && !isIdList(data[field])) {
      throw new Error(`Expected ${field} to contain unique listing IDs.`);
    }
  }
  return {
    obtained: data.obtained,
    obtained_panels: data.obtained_panels,
    obtained_collabs: data.obtained_collabs,
    favorites: data.favorites,
    visited: data.visited,
  };
}

export function encode({ obtained, obtained_panels, obtained_collabs, favorites, visited }) {
  return JSON.stringify(
    { schema_version: 1, exported_at: new Date().toISOString(),
      obtained, obtained_panels, obtained_collabs, favorites, visited },
    null,
    2,
  );
}

export function download(collection) {
  const date = new Date().toISOString().replace(/[:.]/g, "-");
  downloadJson("onsen-collection-" + date + ".json", encode(collection));
}

export function downloadJson(filename, text) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
