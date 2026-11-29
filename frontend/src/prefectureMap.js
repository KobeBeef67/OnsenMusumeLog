import boundaries from "./prefecture-boundaries.json";

// Simplified Natural Earth Admin 1 (1:10m) and Taiwan Admin 0 (1:50m)
// coastlines. Pins and outlines share the same local geographic projection.
export function makePrefectureMap(regionId, characters) {
  const rings = boundaries[regionId];
  const sites = new Map();
  for (const character of characters) {
    character.onsen_names.forEach((name, index) => {
      const pair = character.coordinates[index]?.split(",").map(value => Number(value.trim()));
      if (pair?.length !== 2 || !pair.every(Number.isFinite)) return;
      const [lat, lon] = pair;
      const key = [lon, lat].join(",");
      if (!sites.has(key)) sites.set(key, { key, lon, lat, names: new Set(), characters: [] });
      const site = sites.get(key);
      site.names.add(name);
      if (!site.characters.includes(character)) site.characters.push(character);
    });
  }

  // Frame the main landmass, nearby islands and every pin. Distant uninhabited
  // islands would otherwise shrink prefectures such as Tokyo to a few pixels.
  const boxes = rings.map(ring => {
    const xs = ring.map(([x]) => x);
    const ys = ring.map(([, y]) => y);
    return { west: Math.min(...xs), east: Math.max(...xs), south: Math.min(...ys), north: Math.max(...ys) };
  });
  const area = box => (box.east - box.west) * (box.north - box.south);
  const main = boxes.reduce((largest, box) => area(box) > area(largest) ? box : largest);
  const nearby = boxes.filter(box => box.east >= main.west - 0.6 && box.west <= main.east + 0.6 &&
    box.north >= main.south - 0.5 && box.south <= main.north + 0.5);
  for (const { lon, lat } of sites.values()) {
    nearby.push({ west: lon, east: lon, north: lat, south: lat });
  }
  const west = Math.min(...nearby.map(box => box.west));
  const east = Math.max(...nearby.map(box => box.east));
  const north = Math.max(...nearby.map(box => box.north));
  const south = Math.min(...nearby.map(box => box.south));
  const longitudeScale = Math.cos((north + south) * Math.PI / 360);
  const scale = 84 / Math.max((east - west) * longitudeScale, north - south);
  function project(lon, lat) {
    return {
      x: 50 + (lon - (west + east) / 2) * longitudeScale * scale,
      y: 50 - (lat - (north + south) / 2) * scale,
    };
  }
  const path = rings.map(ring => "M" + ring.map(([lon, lat]) => {
    const { x, y } = project(lon, lat);
    return x.toFixed(2) + "," + y.toFixed(2);
  }).join("L") + "Z").join("");
  return { path, pins: Array.from(sites.values(), site => ({ ...site, ...project(site.lon, site.lat) })) };
}
