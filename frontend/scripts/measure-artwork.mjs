// Run from frontend with: node scripts/measure-artwork.mjs
import { readFile, writeFile, rename } from "node:fs/promises";
import { PNG } from "pngjs";

const artworkFile = new URL("../../imgandurls.json", import.meta.url);
const output = new URL("../src/standing-art-bounds.json", import.meta.url);
const padding = 10;

// PNGJS normalizes palette, grayscale and RGBA inputs to RGBA. Keep native
// sample depth so even alpha = 1 in a 16-bit PNG counts as visible.
function measure(buffer) {
  const { width, height, data } = PNG.sync.read(buffer, { skipRescale: true });
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha === 0) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  if (right < 0) throw new Error("Image is entirely transparent");

  // Convert inclusive pixel indices to a rectangle with exclusive far edges.
  const x = Math.max(0, left - padding);
  const y = Math.max(0, top - padding);
  return {
    imageWidth: width,
    imageHeight: height,
    x, y,
    width: Math.min(width, right + 1 + padding) - x,
    height: Math.min(height, bottom + 1 + padding) - y,
  };
}

const records = JSON.parse(await readFile(artworkFile, "utf8"));
const urls = new Set(records.map((record) => record.main_img).filter(Boolean));
if (!urls.size) throw new Error("No standing artwork URLs in imgandurls.json.");

// Limit concurrent downloads and decoded image buffers. Publish the manifest
// only after all images have been measured successfully.
const entries = [];
const pending = urls.values();
async function measureNextImages() {
  for (const url of pending) {
    const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!response.ok) throw new Error(url + ": HTTP " + response.status);
    const bounds = measure(Buffer.from(await response.arrayBuffer()));
    entries.push([url, bounds]);
  }
}
await Promise.all(Array.from({ length: 4 }, measureNextImages));
entries.sort(([a], [b]) => a.localeCompare(b, "en"));
const temporary = new URL(output.href + ".tmp");
await writeFile(temporary, JSON.stringify(Object.fromEntries(entries), null, 2) + "\n");
await rename(temporary, output);
console.log("Measured " + entries.length + " standing illustrations.");
