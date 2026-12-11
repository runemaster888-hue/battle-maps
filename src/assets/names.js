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
  const p = String(path).toLowerCase().replace(IMAGE_EXT, "");
  if (/(^|\/)token[ _]?assets?\/|(^|\/)tokens?\//.test(p)) return "token";
  // strips meant to be drawn along a line (Dungeondraft-style paths), not single pictures
  if (/(^|\/|_)paths?\/|_path(_|$)/.test(p)) return "path";
  if (/(^|\/)textures?\/|texture/.test(p)) return "texture";
  if (/(^|\/)structures?\/|(^|\/)walls\//.test(p)) return "structure";
  return "prop";
}

// Words for search ("Table_Round_Wooden_A1" -> "table round wooden a1")
export function words(path) {
  return String(path).replace(IMAGE_EXT, "").replace(/[\\/_\-.]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
}

// Rank a picture for search terms: whole words in its own name count most, then
// words that start with a term, then anything in its folder path. 0 = no match.
export function matchScore(name, path, terms) {
  const nameWords = words(name).split(" ");
  const pathText = words(path);
  let score = 0;
  for (const t of terms) {
    if (nameWords.includes(t)) score += 6;
    else if (nameWords.some((w) => w.startsWith(t))) score += 4;
    else if (nameWords.some((w) => w.includes(t))) score += 2;
    else if (pathText.includes(t)) score += 1;
    else return 0;
  }
  if (terms.length && nameWords[0] && terms.some((t) => nameWords[0] === t || nameWords[0].startsWith(t))) score += 3; // "chest" → Chest_…, not Armor_Chest_…
  return score;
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
