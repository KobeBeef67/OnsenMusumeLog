export const tripPurposes = [
  { key: "merchandise", label: "Merchandise", labelJa: "グッズ" },
  { key: "panels", label: "Panel", labelJa: "パネル" },
  { key: "collabs", label: "Collabs", labelJa: "コラボ" },
];

export function tripLocations(catalog, characterId, purposes) {
  return tripPurposes.filter(purpose => purposes.includes(purpose.key)).map(purpose => {
    const locations = new Map();
    for (const listing of catalog?.[purpose.key] ?? []) {
      // Older panel and collab catalogs list venues without an availability flag.
      if (listing.active === false || !listing.character_ids.includes(characterId) || !listing.shop) continue;
      const name = listing.shop;
      const key = name.normalize("NFKC").replace(/\s+/g, " ").trim();
      if (key && !locations.has(key)) locations.set(key, name);
    }
    return { ...purpose, locations: [...locations.values()] };
  });
}

export function formatTripLocations(groups) {
  return groups.filter(group => group.locations.length > 0)
    .map(group => [`${group.label} / ${group.labelJa}`, ...group.locations].join("\n"))
    .join("\n\n");
}

const mapsSettingsKey = "collection-log.maps-search";
const defaultMapsSettings = { parameterText: "", parameters: [] };
const reservedMapsParameters = new Set(["api", "query", "query_place_id"]);

// Google documents options for several URL actions. The planner always opens Search.
const mapsOptions = new Map([
  ["authuser", []],
  ["t", []],
  ["layer", ["none", "transit", "traffic", "bicycling"]],
  ["travelmode", ["driving", "walking", "bicycling", "two-wheeler", "transit"]],
  ["basemap", ["roadmap", "satellite", "terrain"]],
  ["zoom", []],
  ["center", []],
  ["origin", []],
  ["destination", []],
  ["waypoints", []],
  ["avoid", ["ferries", "highways", "tolls"]],
  ["dir_action", ["navigate"]],
  ["viewpoint", []],
  ["heading", []],
  ["pitch", []],
  ["fov", []],
  ["hl", []],
]);

function parseMapsSettings(parameterText) {
  const parameters = [];
  const names = new Set();
  for (const token of parameterText.split(",")) {
    const entry = token.trim().replace(/^&\s*/, "");
    if (!entry) continue;
    const equals = entry.indexOf("=");
    const name = entry.slice(0, equals).trim();
    const value = entry.slice(equals + 1).trim();
    if (equals < 1 || !/^[a-z][a-z0-9_-]*$/i.test(name) || !value) {
      throw new Error(`Enter each Maps parameter as name=value. Check “${entry}”.`);
    }
    const normalizedName = name.toLowerCase();
    if (reservedMapsParameters.has(normalizedName)) {
      throw new Error(`${name} is set by the planner for each location.`);
    }
    if (names.has(normalizedName)) throw new Error(`Enter ${name} only once.`);
    names.add(normalizedName);
    // Accept URL-encoded values such as coordinates containing a comma.
    let decoded = value;
    try { decoded = decodeURIComponent(value); } catch { /* Treat literal percent signs as text. */ }
    if (normalizedName === "authuser" && !/^\d+$/.test(decoded)) {
      throw new Error("Enter a numeric account index for authuser, such as authuser=1.");
    }
    parameters.push([normalizedName === "authuser" ? normalizedName : name, decoded]);
  }
  return { parameterText, parameters };
}

export function readMapsSettings() {
  try {
    const saved = localStorage.getItem(mapsSettingsKey);
    if (saved === null) return defaultMapsSettings;
    const { userNumber, parameterText } = JSON.parse(saved);
    const settings = parseMapsSettings(parameterText);
    // Carry over the old, separate account field unless authuser was already supplied.
    if (typeof userNumber === "string" && /^\d+$/.test(userNumber) &&
        !settings.parameters.some(([name]) => name === "authuser")) {
      const existing = parameterText.trim().replace(/,+$/, "").trim();
      return parseMapsSettings([existing, "authuser=" + userNumber].filter(Boolean).join(", "));
    }
    return settings;
  } catch {
    return defaultMapsSettings;
  }
}

export function saveMapsSettings(parameterText) {
  const settings = parseMapsSettings(parameterText.trim());
  try {
    localStorage.setItem(mapsSettingsKey, JSON.stringify({ parameterText: settings.parameterText }));
  } catch {
    throw new Error("Could not save Maps settings in this browser.");
  }
  return settings;
}

export function suggestMapsParameters(text) {
  const start = text.lastIndexOf(",") + 1;
  const segment = text.slice(start);
  // A datalist replaces the whole input. Preserve the entries before the current one.
  const leading = segment.match(/^\s*&?\s*/)[0];
  const prefix = text.slice(0, start) + leading;
  const active = segment.slice(leading.length).toLowerCase();
  const equals = active.indexOf("=");
  if (equals < 0) {
    return [...mapsOptions.keys()].filter(name => name.startsWith(active)).map(name => prefix + name + "=");
  }
  const name = active.slice(0, equals);
  const partial = active.slice(equals + 1);
  return (mapsOptions.get(name) ?? [])
    .filter(value => value.startsWith(partial)).map(value => prefix + name + "=" + value);
}

export function googleMapsSearch(location, settings = defaultMapsSettings) {
  const query = new URLSearchParams({ api: "1", query: location });
  let authUser;
  for (const [name, value] of settings.parameters) {
    if (name === "authuser") authUser = value;
    else query.append(name, value);
  }
  if (authUser !== undefined) query.append("authuser", authUser);
  return "https://www.google.com/maps/search/?" + query;
}
