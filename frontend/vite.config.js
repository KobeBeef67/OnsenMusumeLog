import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const textFile = fileURLToPath(new URL("../characterlist.json", import.meta.url));
const artworkFile = fileURLToPath(new URL("../imgandurls.json", import.meta.url));
const boundsFile = fileURLToPath(new URL("./src/standing-art-bounds.json", import.meta.url));
const merchandiseFile = new URL("../data/exports/merchandise.json", import.meta.url);
const catalogModule = "virtual:characters";

// A fresh checkout can browse the text catalog without private artwork.
// A malformed file is a data error and should still be reported.
function readOptionalJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw error;
  }
}

function indexBySourceId(records, filename) {
  const index = new Map();
  for (const record of records) {
    const id = record.source_id;
    if (typeof id !== "string" || !id.trim() || index.has(id)) {
      throw new Error(filename + " has a missing or duplicate source_id: " + id);
    }
    index.set(id, record);
  }
  return index;
}

export default defineConfig(({ command, mode, isPreview }) => {
  // Release builds never read local artwork. Keep opt-in output out of dist.
  const privateArtwork = mode === "local-artwork";
  const includeArtwork = privateArtwork || (command === "serve" && !isPreview);
  return {
    build: { outDir: privateArtwork ? "dist-local-artwork" : "dist" },
    plugins: [{
      name: "local-merchandise-catalog",
      apply: "serve",
      configureServer(server) {
        // Serve the ignored catalog on demand in local development only.
        server.middlewares.use("/__local/merchandise.json", (_request, response) => {
          try {
            const catalog = readFileSync(merchandiseFile);
            response.setHeader("Content-Type", "application/json; charset=utf-8");
            response.setHeader("Cache-Control", "no-store");
            response.end(catalog);
          } catch (error) {
            response.statusCode = error.code === "ENOENT" ? 404 : 500;
            response.end();
          }
        });
      },
    }, {
      name: "character-catalog",
      resolveId(id) {
        if (id === catalogModule) return "\0" + id;
      },
      load(id) {
        if (id !== "\0" + catalogModule) return;
        this.addWatchFile(textFile);
        if (includeArtwork) {
          this.addWatchFile(artworkFile);
          this.addWatchFile(boundsFile);
        }

        const characters = indexBySourceId(JSON.parse(readFileSync(textFile, "utf8")), textFile);
        const artwork = includeArtwork
          ? indexBySourceId(readOptionalJson(artworkFile, []), artworkFile)
          : new Map();
        const bounds = includeArtwork ? readOptionalJson(boundsFile, {}) : {};

        // Keep the text catalog's order and bundle only fields the UI uses.
        const catalog = Array.from(characters.values(), (character) => {
          const details = artwork.get(character.source_id);
          const image = details?.main_img ?? null;
          return {
            source_id: character.source_id,
            name_ja: character.name_ja,
            name_en: character.name_en,
            name_reading: character.name_reading,
            prefecture: character.prefecture,
            onsen_names: character.onsen_names,
            coordinates: character.coordinates ?? [],
            voice_actor: character.voice_actor,
            illustrator: character.illustrator,
            main_img: image,
            source_url: details?.source_url ?? null,
            sd_img: details?.sd_img ?? null,
            standing_art_bounds: bounds[image] ?? null,
          };
        });
        return "export default " + JSON.stringify(catalog);
      },
    }],
  };
});
