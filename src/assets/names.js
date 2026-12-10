// Asset names: how maps refer to images in the user's own asset folder
// (e.g. a Forgotten Adventures collection). Nothing here contains any art;
// maps only carry names, and each browser loads the images from its own folder.

export const IMAGE_EXT = /\.(png|webp|jpe?g)$/i;

// "Furniture/Tables/Table_Round_Wooden_A1_2x2.webp" -> "table_round_wooden_a1_2x2"
export function assetKey(ref) {
  const base = String(ref || "").split(/[\\/]/).pop().replace(IMAGE_EXT, "");
  return base.trim().toLowerCase();
}
export function assetName(ref) {
  return String(ref || "").split(/[\\/]/).pop().replace(IMAGE_EXT, "").trim();
}

// Footprint in squares from a name ending in _2x3 (FA's convention); null when absent
export function footprint(ref) {
  const m = assetName(ref).match(/(?:^|[_\-\s])(\d{1,2}(?:\.\d+)?)x(\d{1,2}(?:\.\d+)?)(?=$|[_\-\s])/i);
  if (!m) return null;
  const w = +m[1], h = +m[2];
  return w > 0 && h > 0 && w <= 40 && h <= 40 ? [w, h] : null;
}

// Rough category from the folder path and name
export function category(path) {
  const p = String(path).toLowerCase();
  if (/(^|\/)tokens?(\/|_|\s|$)|creatures?\/|npcs?\/|\btoken/.test(p)) return "token";
  if (/texture|(^|\/)terrain(\/|$)|ground|floor_?tiles?|tileable|seamless/.test(p)) return "texture";
  if (/(^|\/)walls?(\/|_|$)|_wall_|structures?\//.test(p)) return "structure";
  return "prop";
}

// Words for search ("Table_Round_Wooden_A1" -> "table round wooden a1")
export function words(path) {
  return String(path).replace(IMAGE_EXT, "").replace(/[\\/_\-.]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
}

// Parse an exported asset list (one relative path per line; # comments)
export function parseAssetList(text) {
  const out = new Map();
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const path = line.split("\t").pop();
    const k = assetKey(path);
    if (!out.has(k)) out.set(k, path);
  }
  return out;
}
