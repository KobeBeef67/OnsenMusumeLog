export const merchandiseKey = "onsen-musume.merchandise.v1";

function optionalUrl(value) {
  if (value == null || value === "") return null;
  if (typeof value === "string" && URL.canParse(value) &&
      ["https:", "http:"].includes(new URL(value).protocol)) return value;
  throw new Error("expected an HTTP or HTTPS URL");
}

// Imports accept the scraped export and the versioned format the app downloads.
export function decodeMerchandise(text, characters) {
  const data = JSON.parse(text);
  if (!Array.isArray(data?.merchandise) ||
      (data.schema_version !== undefined && data.schema_version !== 1)) {
    throw new Error("Expected a version 1 merchandise catalog.");
  }
  const knownCharacters = new Set(characters.map(character => character.source_id));
  return {
    merchandise: decodeListings(data.merchandise, "merchandise", knownCharacters),
    panels: decodeListings(data.panels === undefined ? [] : data.panels, "panels", knownCharacters),
    collabs: decodeListings(data.collabs === undefined ? [] : data.collabs, "collabs", knownCharacters),
  };
}

function decodeListings(rows, section, knownCharacters) {
  if (!Array.isArray(rows)) throw new Error(`Expected ${section} to be an array.`);
  const isMerchandise = section === "merchandise";
  // Listing IDs are unique within a section. Different sections can reuse them.
  const seen = new Set();
  return rows.map((row, index) => {
    try {
      const id = row?.product_id;
      if (typeof id !== "string" || !id.trim() || seen.has(id)) {
        throw new Error("expected a unique product_id");
      }
      if (typeof row.prod_type !== "string" || !row.prod_type.trim() ||
          (isMerchandise && typeof row.active !== "boolean")) {
        throw new Error(isMerchandise ? "expected a product type and availability" : "expected a product type");
      }
      if (row.active !== undefined && typeof row.active !== "boolean") {
        throw new Error("expected availability to be true or false");
      }
      if (!Array.isArray(row.character_ids) ||
          new Set(row.character_ids).size !== row.character_ids.length ||
          !row.character_ids.every(id => knownCharacters.has(id))) {
        throw new Error("expected unique, known character IDs");
      }
      for (const field of isMerchandise ? ["prod_name", "shop", "price"] : ["prod_name", "shop"]) {
        if (row[field] != null && typeof row[field] !== "string") {
          throw new Error(field + " must be text or null");
        }
      }
      seen.add(id);
      return {
        product_id: id,
        prod_name: row.prod_name?.trim() || null,
        prod_type: row.prod_type.trim(),
        shop: row.shop?.trim() || null,
        character_ids: row.character_ids,
        image_url: optionalUrl(row.image_url),
        source_url: optionalUrl(row.source_url),
        ...(isMerchandise ? { price: row.price?.trim() || null } : {}),
        ...(row.active === undefined ? {} : { active: row.active }),
      };
    } catch (error) {
      throw new Error(`${section} row ${index + 1}: ${error.message}.`);
    }
  });
}

export function encodeMerchandise(data, indentation) {
  return JSON.stringify({ schema_version: 1, ...data }, null, indentation);
}
