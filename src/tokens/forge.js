// Forge! (Battle-System) unit sheets for the default D&D 5e system.
// The field list is Forge's own attribute dictionary (its "AI template"):
// each field has a bid (Z001…), a type (numb/text/list) and lives in token
// metadata as `com.battle-system.forge/<bid>`. The unit name is `…/name`.

export const FORGE_NS = "com.battle-system.forge/";
export const FORGE_NAME = `${FORGE_NS}name`;

// key: where the value lives on a battletoken (stats.* numbers, info.* text, lists.* arrays)
export const FORGE_FIELDS = [
  { key: "level", bid: "Z001", type: "numb", label: "Level" },
  { key: "size", bid: "Z002", type: "text", label: "Size" },
  { key: "alignment", bid: "Z003", type: "text", label: "Alignment" },
  { key: "species", bid: "Z004", type: "text", label: "Species / type" },
  { key: "hp", bid: "Z005", type: "numb", label: "HP" },
  { key: "maxHp", bid: "Z006", type: "numb", label: "Max HP" },
  { key: "ac", bid: "Z007", type: "numb", label: "AC" },
  { key: "speed", bid: "Z008", type: "numb", label: "Walk" },
  { key: "swim", bid: "Z009", type: "numb", label: "Swim" },
  { key: "burrow", bid: "Z010", type: "numb", label: "Burrow" },
  { key: "climb", bid: "Z011", type: "numb", label: "Climb" },
  { key: "fly", bid: "Z012", type: "numb", label: "Fly" },
  { key: "senses", bid: "Z013", type: "text", label: "Senses" },
  { key: "skills", bid: "Z014", type: "text", label: "Skills" },
  { key: "languages", bid: "Z015", type: "text", label: "Languages" },
  { key: "cr", bid: "Z016", type: "numb", label: "CR" },
  { key: "str", bid: "Z017", type: "numb", label: "STR" },
  { key: "dex", bid: "Z018", type: "numb", label: "DEX" },
  { key: "con", bid: "Z019", type: "numb", label: "CON" },
  { key: "int", bid: "Z020", type: "numb", label: "INT" },
  { key: "wis", bid: "Z021", type: "numb", label: "WIS" },
  { key: "cha", bid: "Z022", type: "numb", label: "CHA" },
  { key: "strSave", bid: "Z023", type: "numb", label: "STR save" },
  { key: "dexSave", bid: "Z024", type: "numb", label: "DEX save" },
  { key: "conSave", bid: "Z025", type: "numb", label: "CON save" },
  { key: "intSave", bid: "Z026", type: "numb", label: "INT save" },
  { key: "wisSave", bid: "Z027", type: "numb", label: "WIS save" },
  { key: "chaSave", bid: "Z028", type: "numb", label: "CHA save" },
  { key: "prof", bid: "Z029", type: "numb", label: "Proficiency" },
  { key: "vulnerable", bid: "Z030", type: "text", label: "Vulnerable" },
  { key: "resistance", bid: "Z031", type: "text", label: "Resistance" },
  { key: "immunity", bid: "Z032", type: "text", label: "Immunity" },
  { key: "conditionImmunity", bid: "Z033", type: "text", label: "Condition immunity" },
  { key: "traits", bid: "Z034", type: "list", label: "Traits" },
  { key: "actions", bid: "Z035", type: "list", label: "Actions" },
  { key: "bonusActions", bid: "Z036", type: "list", label: "Bonus actions" },
  { key: "reactions", bid: "Z037", type: "list", label: "Reactions" },
  { key: "legendary", bid: "Z038", type: "list", label: "Legendary actions" },
  { key: "spells", bid: "Z039", type: "list", label: "Spells" },
  { key: "inventory", bid: "Z040", type: "list", label: "Inventory" },
  { key: "savingThrows", bid: "Z041", type: "text", label: "Saving throws" },
  { key: "tempHp", bid: "Z042", type: "numb", label: "Temp HP" },
];
export const NUM_KEYS = FORGE_FIELDS.filter((f) => f.type === "numb").map((f) => f.key);
export const TEXT_KEYS = FORGE_FIELDS.filter((f) => f.type === "text").map((f) => f.key);
export const LIST_KEYS = FORGE_FIELDS.filter((f) => f.type === "list").map((f) => f.key);
const BY_BID = Object.fromEntries(FORGE_FIELDS.map((f) => [f.bid, f]));
const SIZE_WORDS = { tiny: "Tiny", small: "Small", medium: "Medium", large: "Large", huge: "Huge", gargantuan: "Gargantuan" };

// "1/8" -> 0.125, "2" -> 2
export function crNumber(cr) {
  if (cr == null || cr === "") return null;
  if (typeof cr === "number") return cr;
  const m = String(cr).trim().match(/^(\d+)\s*\/\s*(\d+)$/);
  if (m) return +m[1] / +m[2];
  const n = parseFloat(cr);
  return Number.isFinite(n) ? n : null;
}
export function crText(n) {
  if (n == null || n === "") return "";
  const v = +n;
  return v === 0.125 ? "1/8" : v === 0.25 ? "1/4" : v === 0.5 ? "1/2" : String(n);
}

// Clean a list into [{ name, description, inUse? }]
export function normalizeList(v) {
  if (!Array.isArray(v)) return [];
  return v.map((e) => (typeof e === "string" ? { name: e, description: "" } : e && typeof e === "object" ? {
    name: String(e.name ?? e.title ?? "").trim(),
    description: String(e.description ?? e.desc ?? e.text ?? "").trim(),
    ...(typeof e.inUse === "boolean" ? { inUse: e.inUse } : {}),
  } : null)).filter((e) => e && (e.name || e.description));
}

// battletoken -> Forge unit metadata (only the fields that have values)
export function toForge(t, { name } = {}) {
  const m = { [FORGE_NAME]: name || t.name };
  const s = t.stats || {}, info = t.info || {}, lists = t.lists || {};
  for (const f of FORGE_FIELDS) {
    const k = FORGE_NS + f.bid;
    if (f.type === "numb") {
      const v = f.key === "cr" ? crNumber(s.cr) : f.key === "maxHp" ? s.maxHp ?? s.hp : s[f.key];
      if (v != null && Number.isFinite(+v)) m[k] = +v;
    } else if (f.type === "text") {
      const v = f.key === "size" ? info.size || SIZE_WORDS[t.size] || "" : info[f.key];
      if (v) m[k] = String(v);
    } else {
      const list = lists[f.key] || [];
      if (list.length) m[k] = list.map((e, i) => ({ id: `${t.id}-${f.bid.toLowerCase()}-${i + 1}`, name: e.name, description: e.description || "", ...(typeof e.inUse === "boolean" ? { inUse: e.inUse } : {}) }));
    }
  }
  return m;
}

// Forge's full template shape (every key present), for pasting into Forge's own import
export function toForgeTemplate(t) {
  const m = toForge(t);
  const out = { [FORGE_NAME]: m[FORGE_NAME] };
  for (const f of FORGE_FIELDS) out[FORGE_NS + f.bid] = m[FORGE_NS + f.bid] ?? (f.type === "numb" ? 0 : f.type === "text" ? "" : []);
  return out;
}

export function isForgeMeta(o) {
  return !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).some((k) => k.startsWith(FORGE_NS));
}

// Forge unit metadata -> battletoken fields (stats, info, lists, name, size, body guess)
export function fromForge(meta) {
  const out = { stats: {}, info: {}, lists: {} };
  for (const [k, v] of Object.entries(meta || {})) {
    if (!k.startsWith(FORGE_NS)) continue;
    const bid = k.slice(FORGE_NS.length);
    if (bid === "name") { out.name = String(v || "").trim(); continue; }
    const f = BY_BID[bid];
    if (!f) continue;
    if (f.type === "numb") {
      const n = f.key === "cr" ? crNumber(v) : typeof v === "number" ? v : parseFloat(v);
      if (Number.isFinite(n) && !(n === 0 && !["cr"].includes(f.key) && /Save$|^(swim|burrow|climb|fly|tempHp|level|prof)$/.test(f.key))) out.stats[f.key] = f.key === "cr" ? crText(n) : n;
    } else if (f.type === "text") {
      if (v != null && String(v).trim()) out.info[f.key] = String(v).trim();
    } else {
      const list = normalizeList(v).filter((e) => !/^example/i.test(e.name));
      if (list.length) out.lists[f.key] = list;
    }
  }
  const size = (out.info.size || "").toLowerCase().match(/tiny|small|medium|large|huge|gargantuan/);
  if (size) { out.size = size[0]; if (out.info.size.toLowerCase() === size[0]) delete out.info.size; }
  out.body = guessBody(`${out.info.species || ""} ${out.name || ""}`);
  return out;
}

// Pick a body type from a creature type / name ("Large dragon", "Undead (skeleton)")
export function guessBody(text) {
  const s = String(text).toLowerCase();
  if (/dragon|drake|wyrm|wyvern/.test(s)) return "dragon";
  if (/skeleton|lich|undead|wight|ghoul|zombie|mummy|bone/.test(s)) return /zombie|ghoul/.test(s) ? "humanoid" : "skeleton";
  if (/spider|insect|scorpion|beetle|ant\b|centipede|swarm/.test(s)) return "spider";
  if (/ooze|slime|jelly|pudding|cube/.test(s)) return "ooze";
  if (/elemental|mephit|genie|djinn|efreet/.test(s)) return "elemental";
  if (/eagle|hawk|owl|bird|raven|crow|vulture|griffon|roc\b|harpy/.test(s)) return "bird";
  if (/snake|serpent|naga|viper|python|cobra|worm/.test(s)) return "serpent";
  if (/wolf|bear|cat|tiger|lion|panther|boar|rat|beast|hound|dog|ape|horse|pony|mule|elk|deer|goat|monstrosity/.test(s)) return "beast";
  return "humanoid";
}
export function guessBeast(text) {
  const s = String(text).toLowerCase();
  if (/bear|owlbear/.test(s)) return "bear";
  if (/\bcat\b|tiger|lion|panther|leopard|jaguar|lynx|cheetah|displacer/.test(s)) return "cat";
  if (/boar|\bpig\b|\bhog\b|warthog/.test(s)) return "boar";
  if (/\brats?\b|mouse|weasel|badger/.test(s)) return "rat";
  if (/\bape\b|baboon|gorilla|monkey|yeti|sasquatch/.test(s)) return "ape";
  if (/(?<!sea)horse|pony|mule|donkey|camel|pegasus|unicorn|nightmare|zebra/.test(s)) return "horse";
  if (/deer|elk|stag|moose|goat|antelope|\bram\b|reindeer|caribou/.test(s)) return "deer";
  return "wolf";
}
export function guessElement(text) {
  const s = String(text).toLowerCase();
  if (/water|ice|frost|steam/.test(s)) return "water";
  if (/earth|stone|rock|mud|dust|magma/.test(s)) return /magma/.test(s) ? "fire" : "earth";
  if (/air|wind|storm|smoke/.test(s)) return "air";
  return "fire";
}

// Owlbear keeps an item's metadata small; trim long descriptions if a big sheet would overflow
export function fitMetadata(meta, limit = 15000) {
  const size = () => new TextEncoder().encode(JSON.stringify(meta)).length;
  if (size() <= limit) return { meta, trimmed: false };
  const lists = Object.entries(meta).filter(([, v]) => Array.isArray(v));
  for (let cap = 600; cap >= 60 && size() > limit; cap = Math.floor(cap * 0.7)) {
    for (const [, list] of lists) for (const e of list) if (e.description.length > cap) e.description = e.description.slice(0, cap - 1).trimEnd() + "…";
  }
  return { meta, trimmed: true };
}
