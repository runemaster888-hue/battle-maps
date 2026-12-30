// tools/cli.mjs
import { readFileSync as readFileSync2, writeFileSync, existsSync as existsSync2 } from "node:fs";
import { basename, dirname as dirname2, join as join2 } from "node:path";

// src/tokens/catalog.js
var ALLEGIANCE = {
  enemy: { label: "Enemy", ring: "#c0392b" },
  npc: { label: "NPC", ring: "#c9a227" },
  ally: { label: "Ally", ring: "#2e7dd1" },
  neutral: { label: "Neutral", ring: "#7f8c8d" }
};
var SIZES = {
  tiny: { label: "Tiny", squares: 0.5 },
  small: { label: "Small", squares: 1 },
  medium: { label: "Medium", squares: 1 },
  large: { label: "Large", squares: 2 },
  huge: { label: "Huge", squares: 3 },
  gargantuan: { label: "Gargantuan", squares: 4 }
};
var BODIES = {
  humanoid: "Humanoid",
  skeleton: "Skeleton / undead",
  beast: "Beast",
  dragon: "Dragon",
  spider: "Spider / insect",
  ooze: "Ooze",
  elemental: "Elemental",
  bird: "Bird",
  serpent: "Serpent"
};
var CHOICES = {
  hairStyle: ["none", "short", "long", "ponytail", "braids", "mohawk", "topknot"],
  beard: ["none", "stubble", "short", "long", "braided"],
  ears: ["round", "pointed", "long"],
  horns: ["none", "small", "curled", "ram", "antlers"],
  headgear: ["none", "hood", "helmet", "crown", "hat", "circlet", "bandana"],
  armor: ["cloth", "leather", "chain", "plate", "robe"],
  weapon: ["none", "sword", "axe", "spear", "bow", "staff", "dagger", "mace", "crossbow", "greatsword"],
  offhand: ["none", "shield", "torch", "book", "dagger", "orb"],
  beastType: ["wolf", "bear", "cat", "boar", "rat", "ape", "horse", "deer"],
  pattern: ["plain", "stripes", "spots", "mane"],
  element: ["fire", "water", "earth", "air"],
  expression: ["neutral", "angry", "smile", "grim"]
};
var LOOK_FIELDS = {
  humanoid: ["skin", "hair", "hairStyle", "beard", "eyes", "ears", "horns", "tusks", "headgear", "armor", "outfit", "trim", "cloak", "weapon", "offhand", "expression", "bg"],
  skeleton: ["bone", "eyes", "headgear", "armor", "outfit", "trim", "cloak", "weapon", "offhand", "bg"],
  beast: ["beastType", "fur", "pattern", "eyes", "bg"],
  dragon: ["scales", "wings", "belly", "hornColor", "eyes", "bg"],
  spider: ["body", "pattern", "eyes", "bg"],
  ooze: ["body", "eyes", "bg"],
  elemental: ["element", "eyes", "bg"],
  bird: ["feathers", "beak", "eyes", "bg"],
  serpent: ["scales", "pattern", "eyes", "bg"]
};
var PRESETS = {
  guard: { label: "Guard", body: "humanoid", allegiance: "npc", look: { armor: "chain", headgear: "helmet", weapon: "spear", offhand: "shield", outfit: "#2f4f7a", trim: "#c0c0c8" }, stats: { hp: 11, ac: 16, speed: 30 } },
  bandit: { label: "Bandit", body: "humanoid", allegiance: "enemy", look: { armor: "leather", headgear: "bandana", weapon: "sword", offhand: "dagger", outfit: "#5a4a3a", cloak: "#3a2a2a" }, stats: { hp: 11, ac: 12, speed: 30 } },
  cultist: { label: "Cultist", body: "humanoid", allegiance: "enemy", look: { armor: "robe", headgear: "hood", weapon: "dagger", offhand: "book", outfit: "#6a1f1f", trim: "#c9a24a", expression: "grim" }, stats: { hp: 9, ac: 12, speed: 30 } },
  mage: { label: "Mage", body: "humanoid", allegiance: "enemy", look: { armor: "robe", headgear: "hat", weapon: "staff", offhand: "orb", outfit: "#2f2f6a", trim: "#c9a24a", beard: "long", hair: "#e8e0d0" }, stats: { hp: 40, ac: 15, speed: 30 } },
  priest: { label: "Priest", body: "humanoid", allegiance: "npc", look: { armor: "robe", headgear: "circlet", weapon: "mace", offhand: "book", outfit: "#e8e0d0", trim: "#c9a24a" }, stats: { hp: 27, ac: 13, speed: 30 } },
  knight: { label: "Knight", body: "humanoid", allegiance: "ally", look: { armor: "plate", headgear: "helmet", weapon: "greatsword", offhand: "none", outfit: "#7a2a2a", trim: "#c9a24a", cloak: "#6a1f1f" }, stats: { hp: 52, ac: 18, speed: 30 } },
  elf_archer: { label: "Elf archer", body: "humanoid", allegiance: "neutral", look: { ears: "long", armor: "leather", weapon: "bow", offhand: "none", outfit: "#3f5f2f", hairStyle: "long", hair: "#d9b46a", cloak: "#3a4a2a" }, stats: { hp: 16, ac: 14, speed: 35 } },
  dwarf: { label: "Dwarf warrior", body: "humanoid", allegiance: "neutral", look: { armor: "chain", headgear: "helmet", weapon: "axe", offhand: "shield", beard: "braided", hair: "#a1302a", skin: "#e0ac8a" }, stats: { hp: 30, ac: 16, speed: 25 } },
  orc: { label: "Orc", body: "humanoid", allegiance: "enemy", look: { skin: "#6f8f4e", tusks: true, armor: "leather", weapon: "axe", offhand: "none", hairStyle: "mohawk", hair: "#1f1a17", expression: "angry" }, stats: { hp: 15, ac: 13, speed: 30 } },
  goblin: { label: "Goblin", body: "humanoid", size: "small", allegiance: "enemy", look: { skin: "#8fae6a", ears: "long", armor: "leather", weapon: "dagger", offhand: "none", hairStyle: "none", expression: "angry" }, stats: { hp: 7, ac: 15, speed: 30 } },
  tiefling: { label: "Tiefling", body: "humanoid", allegiance: "npc", look: { skin: "#b5544a", horns: "curled", eyes: "#c79a2a", armor: "cloth", weapon: "none", outfit: "#4a2a4a", hairStyle: "long", hair: "#1f1a17" }, stats: { hp: 22, ac: 12, speed: 30 } },
  noble: { label: "Noble", body: "humanoid", allegiance: "npc", look: { armor: "cloth", headgear: "circlet", weapon: "none", outfit: "#6a4a7a", trim: "#c9a24a", cloak: "#4a2a4a", expression: "smile" }, stats: { hp: 9, ac: 15, speed: 30 } },
  merchant: { label: "Merchant", body: "humanoid", allegiance: "npc", look: { armor: "cloth", headgear: "hat", weapon: "none", offhand: "book", outfit: "#8a6a2a", beard: "short", expression: "smile" }, stats: { hp: 4, ac: 10, speed: 30 } },
  skeleton: { label: "Skeleton", body: "skeleton", allegiance: "enemy", look: { armor: "chain", weapon: "sword", offhand: "shield", outfit: "#3a3a3a" }, stats: { hp: 13, ac: 13, speed: 30 } },
  zombie: { label: "Zombie", body: "humanoid", allegiance: "enemy", look: { skin: "#9aa4b0", eyes: "#b03030", armor: "cloth", outfit: "#5a4a3a", hairStyle: "short", hair: "#4a3222", weapon: "none", expression: "grim" }, stats: { hp: 22, ac: 8, speed: 20 } },
  wolf: { label: "Wolf", body: "beast", allegiance: "enemy", look: { beastType: "wolf", fur: "#6b6158" }, stats: { hp: 11, ac: 13, speed: 40 } },
  bear: { label: "Bear", body: "beast", size: "large", allegiance: "enemy", look: { beastType: "bear", fur: "#4a3a2a" }, stats: { hp: 34, ac: 11, speed: 40 } },
  tiger: { label: "Tiger", body: "beast", size: "large", allegiance: "enemy", look: { beastType: "cat", fur: "#c98a3a", pattern: "stripes" }, stats: { hp: 37, ac: 12, speed: 40 } },
  ape: { label: "Ape", body: "beast", allegiance: "enemy", look: { beastType: "ape", fur: "#3e3632" }, stats: { hp: 19, ac: 12, speed: 30 } },
  horse: { label: "Warhorse", body: "beast", size: "large", allegiance: "ally", look: { beastType: "horse", fur: "#7a4a2a" }, stats: { hp: 19, ac: 11, speed: 60 } },
  elk: { label: "Elk", body: "beast", size: "large", allegiance: "neutral", look: { beastType: "deer", fur: "#8a6a4a" }, stats: { hp: 11, ac: 10, speed: 50 } },
  giant_rat: { label: "Giant rat", body: "beast", size: "small", allegiance: "enemy", look: { beastType: "rat", fur: "#6b6158" }, stats: { hp: 7, ac: 12, speed: 30 } },
  young_dragon: { label: "Young dragon", body: "dragon", size: "large", allegiance: "enemy", look: { scales: "#a1302a", wings: "#6a1f1f", belly: "#d9b46a", hornColor: "#e8e0d0", eyes: "#c79a2a" }, stats: { hp: 178, ac: 18, speed: 40 } },
  bonded_dragon: { label: "Bonded dragon", body: "dragon", size: "medium", allegiance: "ally", look: { scales: "#2f4f8a", wings: "#1f2f5a", belly: "#c9c1a0", hornColor: "#e8e0d0", eyes: "#7fd6ff" }, stats: { hp: 60, ac: 16, speed: 30 } },
  giant_spider: { label: "Giant spider", body: "spider", size: "large", allegiance: "enemy", look: { body: "#2a2a2a", pattern: "spots", eyes: "#b03030" }, stats: { hp: 26, ac: 14, speed: 30 } },
  ooze: { label: "Ooze", body: "ooze", size: "large", allegiance: "enemy", look: { body: "#5aa84a" }, stats: { hp: 45, ac: 8, speed: 10 } },
  fire_elemental: { label: "Fire elemental", body: "elemental", size: "large", allegiance: "enemy", look: { element: "fire" }, stats: { hp: 102, ac: 13, speed: 50 } },
  mephit: { label: "Magma mephit", body: "elemental", size: "small", allegiance: "enemy", look: { element: "fire", eyes: "#ffd060" }, stats: { hp: 22, ac: 11, speed: 30 } },
  giant_eagle: { label: "Giant eagle", body: "bird", size: "large", allegiance: "ally", look: { feathers: "#6a4a2a", beak: "#e0a030" }, stats: { hp: 26, ac: 13, speed: 10 } },
  snake: { label: "Giant snake", body: "serpent", size: "large", allegiance: "enemy", look: { scales: "#2f6a3a", pattern: "stripes" }, stats: { hp: 22, ac: 12, speed: 30 } }
};
var DEFAULT_LOOK = {
  skin: "#e0ac8a",
  hair: "#4a3222",
  hairStyle: "short",
  beard: "none",
  eyes: "#4a7bb7",
  ears: "round",
  horns: "none",
  tusks: false,
  headgear: "none",
  armor: "cloth",
  outfit: "#5a4a3a",
  trim: "#c9a24a",
  cloak: "",
  weapon: "sword",
  offhand: "none",
  expression: "neutral",
  bone: "#e3dccb",
  beastType: "wolf",
  fur: "#6b6158",
  pattern: "plain",
  scales: "#a1302a",
  wings: "#6a1f1f",
  belly: "#d9b46a",
  hornColor: "#e8e0d0",
  body: "#5aa84a",
  element: "fire",
  feathers: "#6a4a2a",
  beak: "#e0a030",
  bg: "#3b4a5c"
};

// src/noise.js
function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(a) {
  return function() {
    a |= 0;
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function rngFor(...parts) {
  return mulberry32(hashStr(parts.join("|")));
}
var rand = (rng, a, b) => a + (b - a) * rng();
var randInt = (rng, a, b) => Math.floor(a + (b - a + 1) * rng());
var pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];
var fade = (t) => t * t * (3 - 2 * t);
function lattice(rng, period) {
  const n = period > 0 ? period : 256;
  const g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = rng();
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const x0 = (xi % n + n) % n, y0 = (yi % n + n) % n;
    const x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
    const a = g[y0 * n + x0], b = g[y0 * n + x1], c = g[y1 * n + x0], d = g[y1 * n + x1];
    const u = fade(xf), v = fade(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
function makeFbm(rng, { octaves = 4, persistence = 0.5, period = 0 } = {}) {
  const layers = [];
  for (let o = 0; o < octaves; o++) layers.push(lattice(rng, period > 0 ? period * 2 ** o : 0));
  let norm = 0;
  for (let o = 0; o < octaves; o++) norm += persistence ** o;
  return (x, y) => {
    let v = 0, amp = 1, f = 1;
    for (let o = 0; o < octaves; o++) {
      v += layers[o](x * f, y * f) * amp;
      amp *= persistence;
      f *= 2;
    }
    return v / norm;
  };
}
function tileField(rng, size, cells, octaves = 4, persistence = 0.5) {
  const fbm = makeFbm(rng, { octaves, persistence, period: cells });
  const out2 = new Float32Array(size * size);
  const k = cells / size;
  let min = Infinity, max = -Infinity;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = fbm(x * k, y * k);
      out2[y * size + x] = v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  const span = max - min || 1;
  for (let i = 0; i < out2.length; i++) out2[i] = (out2[i] - min) / span;
  return out2;
}
function blurField(a, w, h, r, passes = 2) {
  if (r < 1) return a;
  r = Math.round(r);
  const tmp = new Float32Array(a.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      let acc = 0;
      const row = y * w;
      for (let x = -r; x <= r; x++) acc += a[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc / (2 * r + 1);
        acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / (2 * r + 1);
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}
var clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
var smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function hexToRgb(hex) {
  const m = /^rgba?\(([^)]+)\)/.exec(hex);
  if (m) return m[1].split(",").slice(0, 3).map((v) => parseFloat(v));
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function rgbStr([r, g, b], a = 1) {
  return a >= 1 ? `rgb(${r | 0},${g | 0},${b | 0})` : `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}
function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const f = (c) => amt >= 0 ? c + (255 - c) * amt : c * (1 + amt);
  return rgbStr([f(r), f(g), f(b)]);
}
function ramp(stops, t) {
  const rgb = stops.map(hexToRgb);
  const x = clamp(t) * (rgb.length - 1);
  const i = Math.min(rgb.length - 2, Math.floor(x));
  const f = x - i;
  const a = rgb[i], b = rgb[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

// src/tokens/forge.js
var FORGE_NS = "com.battle-system.forge/";
var FORGE_NAME = `${FORGE_NS}name`;
var FORGE_FIELDS = [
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
  { key: "tempHp", bid: "Z042", type: "numb", label: "Temp HP" }
];
var NUM_KEYS = FORGE_FIELDS.filter((f) => f.type === "numb").map((f) => f.key);
var TEXT_KEYS = FORGE_FIELDS.filter((f) => f.type === "text").map((f) => f.key);
var LIST_KEYS = FORGE_FIELDS.filter((f) => f.type === "list").map((f) => f.key);
var BY_BID = Object.fromEntries(FORGE_FIELDS.map((f) => [f.bid, f]));
var SIZE_WORDS = { tiny: "Tiny", small: "Small", medium: "Medium", large: "Large", huge: "Huge", gargantuan: "Gargantuan" };
function crNumber(cr) {
  if (cr == null || cr === "") return null;
  if (typeof cr === "number") return cr;
  const m = String(cr).trim().match(/^(\d+)\s*\/\s*(\d+)$/);
  if (m) return +m[1] / +m[2];
  const n = parseFloat(cr);
  return Number.isFinite(n) ? n : null;
}
function crText(n) {
  if (n == null || n === "") return "";
  const v = +n;
  return v === 0.125 ? "1/8" : v === 0.25 ? "1/4" : v === 0.5 ? "1/2" : String(n);
}
function normalizeList(v) {
  if (!Array.isArray(v)) return [];
  return v.map((e) => typeof e === "string" ? { name: e, description: "" } : e && typeof e === "object" ? {
    name: String(e.name ?? e.title ?? "").trim(),
    description: String(e.description ?? e.desc ?? e.text ?? "").trim(),
    ...typeof e.inUse === "boolean" ? { inUse: e.inUse } : {}
  } : null).filter((e) => e && (e.name || e.description));
}
function toForge(t, { name } = {}) {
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
      if (list.length) m[k] = list.map((e, i) => ({ id: `${t.id}-${f.bid.toLowerCase()}-${i + 1}`, name: e.name, description: e.description || "", ...typeof e.inUse === "boolean" ? { inUse: e.inUse } : {} }));
    }
  }
  return m;
}
function toForgeTemplate(t) {
  const m = toForge(t);
  const out2 = { [FORGE_NAME]: m[FORGE_NAME] };
  for (const f of FORGE_FIELDS) out2[FORGE_NS + f.bid] = m[FORGE_NS + f.bid] ?? (f.type === "numb" ? 0 : f.type === "text" ? "" : []);
  return out2;
}
function isForgeMeta(o) {
  return !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).some((k) => k.startsWith(FORGE_NS));
}
function fromForge(meta) {
  const out2 = { stats: {}, info: {}, lists: {} };
  for (const [k, v] of Object.entries(meta || {})) {
    if (!k.startsWith(FORGE_NS)) continue;
    const bid = k.slice(FORGE_NS.length);
    if (bid === "name") {
      out2.name = String(v || "").trim();
      continue;
    }
    const f = BY_BID[bid];
    if (!f) continue;
    if (f.type === "numb") {
      const n = f.key === "cr" ? crNumber(v) : typeof v === "number" ? v : parseFloat(v);
      if (Number.isFinite(n) && !(n === 0 && !["cr"].includes(f.key) && /Save$|^(swim|burrow|climb|fly|tempHp|level|prof)$/.test(f.key))) out2.stats[f.key] = f.key === "cr" ? crText(n) : n;
    } else if (f.type === "text") {
      if (v != null && String(v).trim()) out2.info[f.key] = String(v).trim();
    } else {
      const list = normalizeList(v).filter((e) => !/^example/i.test(e.name));
      if (list.length) out2.lists[f.key] = list;
    }
  }
  const size = (out2.info.size || "").toLowerCase().match(/tiny|small|medium|large|huge|gargantuan/);
  if (size) {
    out2.size = size[0];
    if (out2.info.size.toLowerCase() === size[0]) delete out2.info.size;
  }
  out2.body = guessBody(`${out2.info.species || ""} ${out2.name || ""}`);
  return out2;
}
function guessBody(text) {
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
function guessBeast(text) {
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
function guessElement(text) {
  const s = String(text).toLowerCase();
  if (/water|ice|frost|steam/.test(s)) return "water";
  if (/earth|stone|rock|mud|dust|magma/.test(s)) return /magma/.test(s) ? "fire" : "earth";
  if (/air|wind|storm|smoke/.test(s)) return "air";
  return "fire";
}
function fitMetadata(meta, limit = 15e3) {
  const size = () => new TextEncoder().encode(JSON.stringify(meta)).length;
  if (size() <= limit) return { meta, trimmed: false };
  const lists = Object.entries(meta).filter(([, v]) => Array.isArray(v));
  for (let cap = 600; cap >= 60 && size() > limit; cap = Math.floor(cap * 0.7)) {
    for (const [, list] of lists) for (const e of list) if (e.description.length > cap) e.description = e.description.slice(0, cap - 1).trimEnd() + "\u2026";
  }
  return { meta, trimmed: true };
}

// src/tokens/spec.js
var TOKEN_FORMAT = "battletoken/1";
var PACK_FORMAT = "battletokens/1";
var num = (v, d) => typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(+v) ? +v : d;
function mergeForge(src) {
  const meta = isForgeMeta(src) ? src : isForgeMeta(src.forge) ? src.forge : null;
  if (!meta) return src;
  const f = fromForge(meta);
  const base = meta === src ? {} : { ...src };
  delete base.forge;
  const out2 = { ...base, name: base.name || f.name, stats: { ...f.stats, ...base.stats || {} }, info: { ...f.info, ...base.info || {} }, lists: { ...f.lists, ...base.lists || {} } };
  if (!base.size && f.size) out2.size = f.size;
  if (!base.body && !base.preset) {
    out2.body = f.body;
    const hint = `${f.info.species || ""} ${f.name || ""}`;
    if (f.body === "beast") out2.look = { beastType: guessBeast(hint), ...base.look || {} };
    if (f.body === "elemental") out2.look = { element: guessElement(hint), ...base.look || {} };
    if (f.body === "dragon") out2.look = { eyes: "#c79a2a", ...base.look || {} };
  }
  return out2;
}
function normalizeToken(raw, warn = () => {
}) {
  const src = mergeForge(typeof raw === "string" ? JSON.parse(raw) : raw || {});
  const preset = PRESETS[src.preset] ? src.preset : null;
  const p = preset ? PRESETS[preset] : {};
  const monster = src.monster ? String(src.monster).trim() : "";
  const pending = !monster ? null : "pending" in src ? src.pending || null : { size: !SIZES[src.size], look: !preset && !BODIES[src.body] && !src.look };
  const t = {
    format: TOKEN_FORMAT,
    id: slugify(src.id || src.name || monster || p.label || "token"),
    name: String(src.name || monster || p.label || "Creature"),
    preset: preset || "",
    allegiance: ALLEGIANCE[src.allegiance] ? src.allegiance : p.allegiance || "enemy",
    size: SIZES[src.size] ? src.size : p.size || "medium",
    style: src.style === "portrait" ? "portrait" : "topdown",
    art: src.art === "image" && src.image?.data ? "image" : (src.art === "asset" || src.asset && src.art !== "generated") && src.asset ? "asset" : "generated",
    asset: src.asset ? String(src.asset).trim() : "",
    body: BODIES[src.body] ? src.body : p.body || "humanoid",
    look: { ...DEFAULT_LOOK, ...p.look || {}, ...src.look || {} },
    // default: a bare cut-out (no ring, no backdrop); both are options
    ring: ["metal", "simple", "none"].includes(src.ring) ? src.ring : "none",
    background: src.background === true,
    ringColor: typeof src.ringColor === "string" ? src.ringColor : "",
    image: src.image?.data ? { data: String(src.image.data), x: num(src.image.x, 0), y: num(src.image.y, 0), zoom: Math.max(0.2, num(src.image.zoom, 1)) } : src.image && (src.image.x != null || src.image.zoom != null) ? { x: num(src.image.x, 0), y: num(src.image.y, 0), zoom: Math.max(0.2, num(src.image.zoom, 1)) } : null,
    stats: {},
    info: {},
    lists: {},
    count: Math.max(1, Math.min(30, Math.round(num(src.count, 1)))),
    seed: num(src.seed, hashStr(String(src.id || src.name || "t")) % 1e5),
    notes: src.notes ? String(src.notes) : ""
  };
  if (monster) {
    t.monster = monster;
    t.book = src.book ? String(src.book) : "";
    t.pending = pending;
  }
  if (src.body && !BODIES[src.body]) warn(`${t.name}: unknown body "${src.body}"`);
  if (src.preset && !preset) warn(`${t.name}: unknown preset "${src.preset}"`);
  const stats = { ...pending ? {} : p.stats || {}, ...src.stats || {} };
  if (stats.walk != null && stats.speed == null) stats.speed = stats.walk;
  for (const k of [...NUM_KEYS, "init"]) {
    if (k === "cr") continue;
    const v = num(stats[k], null);
    if (v != null) t.stats[k] = v;
  }
  if (stats.cr != null && stats.cr !== "") t.stats.cr = typeof stats.cr === "number" ? crText(stats.cr) : String(stats.cr);
  if (t.stats.hp != null && t.stats.maxHp == null) t.stats.maxHp = t.stats.hp;
  const info = { ...p.info || {}, ...src.info || {} };
  for (const k of TEXT_KEYS) if (info[k] != null && String(info[k]).trim()) t.info[k] = String(info[k]).trim();
  const lists = { ...src.lists || {} };
  for (const k of LIST_KEYS) {
    const l = normalizeList(lists[k] ?? src[k]);
    if (l.length) t.lists[k] = l;
  }
  return t;
}
function normalizePack(raw) {
  const warnings2 = [];
  let src = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (Array.isArray(src)) src = { tokens: src };
  if (src && !Array.isArray(src.tokens) && (src.format === TOKEN_FORMAT || isForgeMeta(src) || src.preset || src.body || src.name)) src = { tokens: [src] };
  const tokens = (src?.tokens || []).map((t) => normalizeToken(t, (w) => warnings2.push(w)));
  const seen = /* @__PURE__ */ new Set();
  for (const t of tokens) {
    let id = t.id, n = 2;
    while (seen.has(id)) id = `${t.id}-${n++}`;
    t.id = id;
    seen.add(id);
  }
  return { pack: { format: PACK_FORMAT, title: String(src?.title || ""), tokens }, warnings: warnings2 };
}

// src/catalog.js
var MATERIALS = {
  grass: { label: "Grass", edge: "rough", tile: 6, group: "Outdoor" },
  dirt: { label: "Dirt", edge: "rough", tile: 6, group: "Outdoor" },
  mud: { label: "Mud", edge: "rough", tile: 6, group: "Outdoor" },
  sand: { label: "Sand", edge: "rough", tile: 6, group: "Outdoor" },
  snow: { label: "Snow", edge: "rough", tile: 6, group: "Outdoor" },
  gravel: { label: "Gravel", edge: "rough", tile: 3, group: "Outdoor" },
  ash: { label: "Ash", edge: "rough", tile: 6, group: "Outdoor" },
  marsh: { label: "Marsh", edge: "rough", tile: 6, group: "Water" },
  water: { label: "Shallow water", edge: "rough", tile: 6, group: "Water" },
  deepwater: { label: "Deep water", edge: "rough", tile: 6, group: "Water" },
  ice: { label: "Ice", edge: "rough", tile: 4, group: "Water" },
  lava: { label: "Lava", edge: "rough", tile: 4, group: "Water" },
  cave: { label: "Cave floor", edge: "rough", tile: 6, group: "Underground" },
  rock: { label: "Solid rock", edge: "rough", tile: 6, group: "Underground" },
  cobble: { label: "Cobblestone", edge: "hard", tile: 3, group: "Built" },
  flagstone: { label: "Flagstone", edge: "hard", tile: 4, group: "Built" },
  stone: { label: "Stone slabs", edge: "hard", tile: 4, group: "Built" },
  tile: { label: "Tile", edge: "hard", tile: 2, group: "Built" },
  marble: { label: "Marble", edge: "hard", tile: 4, group: "Built" },
  wood: { label: "Wood planks", edge: "hard", tile: 4, group: "Built" }
};
var WALLS = {
  stone: { label: "Stone", thickness: 0.32, sight: true },
  brick: { label: "Brick", thickness: 0.26, sight: true },
  wood: { label: "Wood", thickness: 0.2, sight: true },
  rock: { label: "Cave rock", thickness: 0.42, sight: true },
  palisade: { label: "Palisade", thickness: 0.36, sight: true },
  hedge: { label: "Hedge", thickness: 0.55, sight: true },
  ruin: { label: "Ruined stone", thickness: 0.32, sight: true },
  fence: { label: "Wood fence", thickness: 0.16, sight: false },
  iron: { label: "Iron fence", thickness: 0.08, sight: false },
  cliff: { label: "Cliff edge", thickness: 0.4, sight: false },
  none: { label: "No walls", thickness: 0, sight: false }
};
var DOORS = {
  door: { label: "Door", fog: "door" },
  double: { label: "Double door", fog: "door" },
  secret: { label: "Secret door", fog: "door" },
  gate: { label: "Gate", fog: "door" },
  archway: { label: "Archway", fog: "gap" },
  window: { label: "Window", fog: "gap" },
  portcullis: { label: "Portcullis", fog: "gap" },
  bars: { label: "Bars", fog: "gap" }
};
var PROPS = {
  // nature
  tree: { label: "Tree", w: 2, h: 2, layer: "canopy", group: "Nature" },
  pine: { label: "Pine tree", w: 2, h: 2, layer: "canopy", group: "Nature" },
  dead_tree: { label: "Dead tree", w: 2, h: 2, layer: "canopy", group: "Nature" },
  bush: { label: "Bush", w: 1, h: 1, layer: "object", group: "Nature" },
  boulder: { label: "Boulder", w: 1, h: 1, layer: "object", group: "Nature", sightAt: 2 },
  rocks: { label: "Small rocks", w: 1, h: 1, layer: "object", group: "Nature" },
  stump: { label: "Stump", w: 1, h: 1, layer: "object", group: "Nature" },
  log: { label: "Fallen log", w: 3, h: 1, layer: "object", group: "Nature" },
  mushrooms: { label: "Mushrooms", w: 1, h: 1, layer: "object", group: "Nature" },
  reeds: { label: "Reeds", w: 1, h: 1, layer: "object", group: "Nature" },
  crystals: { label: "Crystals", w: 1, h: 1, layer: "object", group: "Nature", light: 10, lightColor: "#6fe3ff" },
  web: { label: "Spider web", w: 2, h: 2, layer: "canopy", group: "Nature" },
  bones: { label: "Bones", w: 1, h: 1, layer: "floor", group: "Nature" },
  rubble: { label: "Rubble", w: 1, h: 1, layer: "object", group: "Nature" },
  pit: { label: "Pit", w: 1, h: 1, layer: "floor", group: "Nature" },
  // furniture
  table: { label: "Table", w: 2, h: 1, layer: "object", group: "Furniture" },
  round_table: { label: "Round table", w: 2, h: 2, layer: "object", group: "Furniture" },
  chair: { label: "Chair", w: 1, h: 1, layer: "object", group: "Furniture" },
  bench: { label: "Bench", w: 2, h: 1, layer: "object", group: "Furniture" },
  bed: { label: "Bed", w: 1, h: 2, layer: "object", group: "Furniture" },
  bookshelf: { label: "Bookshelf", w: 2, h: 1, layer: "object", group: "Furniture" },
  chest: { label: "Chest", w: 1, h: 1, layer: "object", group: "Furniture" },
  rug: { label: "Rug", w: 2, h: 3, layer: "floor", group: "Furniture" },
  stands: { label: "Arena stands", w: 6, h: 2, layer: "object", group: "Furniture" },
  // storage & work
  asset: { label: "Asset picture", w: 1, h: 1, layer: "object", group: "Assets", hidden: true },
  crate: { label: "Crate", w: 1, h: 1, layer: "object", group: "Storage" },
  barrel: { label: "Barrel", w: 1, h: 1, layer: "object", group: "Storage" },
  sack: { label: "Sacks", w: 1, h: 1, layer: "object", group: "Storage" },
  hay: { label: "Hay bale", w: 1, h: 1, layer: "object", group: "Storage" },
  cart: { label: "Cart", w: 2, h: 3, layer: "object", group: "Storage" },
  anvil: { label: "Anvil", w: 1, h: 1, layer: "object", group: "Storage" },
  forge: { label: "Forge", w: 2, h: 2, layer: "object", group: "Storage", light: 20, lightColor: "#ff8a3a" },
  weapon_rack: { label: "Weapon rack", w: 2, h: 1, layer: "object", group: "Storage" },
  cage: { label: "Cage", w: 2, h: 2, layer: "object", group: "Storage" },
  tent: { label: "Tent", w: 3, h: 3, layer: "canopy", group: "Storage" },
  // structures
  pillar: { label: "Pillar", w: 1, h: 1, layer: "object", group: "Structure", sight: true },
  statue: { label: "Statue", w: 1, h: 1, layer: "object", group: "Structure", sight: true },
  altar: { label: "Altar", w: 2, h: 1, layer: "object", group: "Structure" },
  coffin: { label: "Sarcophagus", w: 1, h: 2, layer: "object", group: "Structure" },
  well: { label: "Well", w: 2, h: 2, layer: "object", group: "Structure" },
  fountain: { label: "Fountain", w: 3, h: 3, layer: "object", group: "Structure" },
  stairs: { label: "Stairs", w: 2, h: 3, layer: "floor", group: "Structure" },
  trapdoor: { label: "Trapdoor", w: 1, h: 1, layer: "floor", group: "Structure" },
  grate: { label: "Grate / hatch", w: 1, h: 1, layer: "floor", group: "Structure" },
  banner: { label: "Banner", w: 1, h: 1, layer: "object", group: "Structure" },
  // lights
  torch: { label: "Wall torch", w: 1, h: 1, layer: "object", group: "Light", light: 40, lightColor: "#ffb347" },
  brazier: { label: "Brazier", w: 1, h: 1, layer: "object", group: "Light", light: 30, lightColor: "#ff9a3c" },
  campfire: { label: "Campfire", w: 1, h: 1, layer: "object", group: "Light", light: 30, lightColor: "#ffa040" },
  lantern: { label: "Lantern post", w: 1, h: 1, layer: "object", group: "Light", light: 30, lightColor: "#ffd27a" },
  candles: { label: "Candles", w: 1, h: 1, layer: "object", group: "Light", light: 10, lightColor: "#ffd27a" },
  // ships & docks
  mast: { label: "Mast", w: 1, h: 1, layer: "object", group: "Ship", sight: true },
  ship_wheel: { label: "Ship's wheel", w: 1, h: 1, layer: "object", group: "Ship" },
  rope: { label: "Rope coil", w: 1, h: 1, layer: "object", group: "Ship" },
  rowboat: { label: "Rowboat", w: 1, h: 3, layer: "object", group: "Ship" }
};
var LIGHTING = {
  day: { label: "Daylight" },
  dusk: { label: "Dusk" },
  night: { label: "Night" },
  dark: { label: "Underground / dark" }
};
var MARKER_COLORS = {
  red: "#e5484d",
  orange: "#f76b15",
  yellow: "#ffc53d",
  green: "#46a758",
  blue: "#3e8ef7",
  purple: "#8e4ec6",
  white: "#f0f0f0",
  black: "#222222"
};

// src/assets/names.js
var IMAGE_EXT = /\.(png|webp|jpe?g)$/i;
function assetKey(ref) {
  const base = String(ref || "").split(/[\\/]/).pop().replace(IMAGE_EXT, "");
  return base.trim().toLowerCase();
}
function assetName(ref) {
  return String(ref || "").split(/[\\/]/).pop().replace(IMAGE_EXT, "").trim();
}
function footprint(ref) {
  const m = assetName(ref).match(/(?:^|[_\-\s])(\d{1,2}(?:\.\d+)?)x(\d{1,2}(?:\.\d+)?)(?=$|[_\-\s])/i);
  if (!m) return null;
  const w = +m[1], h = +m[2];
  return w > 0 && h > 0 && w <= 40 && h <= 40 ? [w, h] : null;
}
function category(path) {
  const p = String(path).toLowerCase().replace(IMAGE_EXT, "");
  if (/(^|\/)token[ _]?assets?\/|(^|\/)tokens?\//.test(p)) return "token";
  if (/(^|\/|_)paths?\/|_path(_|$)/.test(p)) return "path";
  if (/(^|\/)textures?\/|texture/.test(p)) return "texture";
  if (/(^|\/)structures?\/|(^|\/)walls\//.test(p)) return "structure";
  return "prop";
}
function words(path) {
  return String(path).replace(IMAGE_EXT, "").replace(/[\\/_\-.]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
}
function matchScore(name, path, terms) {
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
  if (terms.length && nameWords[0] && terms.some((t) => nameWords[0] === t || nameWords[0].startsWith(t))) score += 3;
  return score;
}

// src/spec.js
var FORMAT = "battlemap/1";
var LISTS = ["terrain", "rooms", "walls", "doors", "objects", "lights", "areas", "markers", "hazards"];
var PREFIX = { terrain: "t", rooms: "r", walls: "w", doors: "d", objects: "o", lights: "l", areas: "a", markers: "m", hazards: "h" };
var num2 = (v, d) => typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(+v) ? +v : d;
var pt = (p) => Array.isArray(p) ? [num2(p[0], 0), num2(p[1], 0)] : p && typeof p === "object" ? [num2(p.x, 0), num2(p.y, 0)] : null;
var pts = (a) => Array.isArray(a) ? a.map(pt).filter(Boolean) : [];
function slugify(s) {
  return String(s || "map").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "map";
}
function normalizeShape(el) {
  let shape = el.shape;
  if (!shape) {
    if (Array.isArray(el.points) && el.width != null) shape = "path";
    else if (Array.isArray(el.points)) shape = "poly";
    else if (el.r != null) shape = "circle";
    else if (el.rx != null) shape = "ellipse";
    else shape = "rect";
  }
  if (shape === "polygon") shape = "poly";
  if (shape === "line" || shape === "stroke") shape = "path";
  el.shape = shape;
  switch (shape) {
    case "rect":
      el.x = num2(el.x, 0);
      el.y = num2(el.y, 0);
      el.w = Math.max(0.5, num2(el.w ?? el.width, 1));
      el.h = Math.max(0.5, num2(el.h ?? el.height, 1));
      delete el.width;
      delete el.height;
      delete el.points;
      delete el.r;
      return null;
    case "circle":
      el.x = num2(el.x ?? el.cx, 0);
      el.y = num2(el.y ?? el.cy, 0);
      el.r = Math.max(0.25, num2(el.r ?? el.radius, 1));
      delete el.cx;
      delete el.cy;
      delete el.radius;
      return null;
    case "ellipse":
      el.x = num2(el.x ?? el.cx, 0);
      el.y = num2(el.y ?? el.cy, 0);
      el.rx = Math.max(0.25, num2(el.rx, 1));
      el.ry = Math.max(0.25, num2(el.ry, 1));
      delete el.cx;
      delete el.cy;
      return null;
    case "poly":
      el.points = pts(el.points);
      return el.points.length >= 3 ? null : "poly needs at least 3 points";
    case "path":
      el.points = pts(el.points);
      el.width = Math.max(0.25, num2(el.width, 1));
      return el.points.length >= 2 ? null : "path needs at least 2 points";
    default:
      return `unknown shape "${shape}"`;
  }
}
function normalize(raw) {
  const warnings2 = [];
  const warn = (m) => warnings2.push(m);
  if (typeof raw === "string") raw = JSON.parse(raw);
  const src = JSON.parse(JSON.stringify(raw || {}));
  const map2 = {
    format: FORMAT,
    id: slugify(src.id || src.title),
    title: String(src.title || "Untitled map"),
    guide: src.guide ? String(src.guide) : "",
    notes: src.notes ? String(src.notes) : "",
    width: Math.round(Math.min(120, Math.max(4, num2(src.width, 24)))),
    height: Math.round(Math.min(120, Math.max(4, num2(src.height, 18)))),
    scale: src.scale || "5ft",
    seed: num2(src.seed, hashStr(String(src.id || src.title || "map")) % 1e9),
    base: MATERIALS[src.base] ? src.base : (src.base && warn(`base: unknown material "${src.base}", using grass`), "grass"),
    lighting: LIGHTING[src.lighting] ? src.lighting : (src.lighting && warn(`lighting: unknown "${src.lighting}", using day`), "day"),
    animate: src.animate !== false
  };
  if (src.textures === "painted") map2.textures = "painted";
  else if (src.textures != null && src.textures !== "photo") warn(`textures: expected "photo" or "painted", got "${src.textures}"`);
  if (src.baseTexture) {
    map2.baseTexture = String(src.baseTexture).trim();
    const sc = num2(src.baseTextureScale, null);
    if (sc > 0) map2.baseTextureScale = sc;
  }
  if (src.format && src.format !== FORMAT) warn(`format: expected "${FORMAT}", got "${src.format}"`);
  const used = /* @__PURE__ */ new Set();
  const counters = {};
  const giveId = (list, el) => {
    let id = el.id != null ? String(el.id) : "";
    if (!id || used.has(id)) {
      do
        id = PREFIX[list] + (counters[list] = (counters[list] || 0) + 1);
      while (used.has(id));
    }
    used.add(id);
    el.id = id;
  };
  for (const list of LISTS) {
    const arr = Array.isArray(src[list]) ? src[list] : [];
    map2[list] = [];
    arr.forEach((el, i) => {
      if (!el || typeof el !== "object") return;
      const where = `${list}[${i}]`;
      const out2 = { ...el };
      const bad = normalizeOne(list, out2, warn, where);
      if (bad) return warn(`${where}: ${bad} \u2014 skipped`);
      giveId(list, out2);
      map2[list].push(out2);
    });
  }
  if (src.tokens) {
    const { pack, warnings: tw } = normalizePack(src.tokens);
    map2.tokens = pack.tokens;
    tw.forEach((w) => warn(`tokens: ${w}`));
  }
  const ids = new Set((map2.tokens || []).map((t) => t.id));
  for (const m of map2.markers) if (m.token && map2.tokens && !ids.has(m.token)) warn(`markers ${m.id}: token "${m.token}" isn't in this map's tokens list (it has to be in Battle Tokens already)`);
  const inB = ([x, y]) => x >= -0.01 && y >= -0.01 && x <= map2.width + 0.01 && y <= map2.height + 0.01;
  for (const o of map2.objects) if (!inB([o.x, o.y])) warn(`objects ${o.id} (${o.type}) at ${o.x},${o.y} is outside the ${map2.width}x${map2.height} map`);
  for (const w of map2.walls) if (!w.points.every(inB)) warn(`walls ${w.id} goes outside the map`);
  for (const r of map2.rooms) if (r.shape === "rect" && !(inB([r.x, r.y]) && inB([r.x + r.w, r.y + r.h]))) warn(`rooms ${r.id} goes outside the map`);
  for (const a of map2.areas) if (!inB([a.x, a.y])) warn(`areas ${a.key} is outside the map`);
  return { map: map2, warnings: warnings2 };
}
function texture(el) {
  if (el.texture) {
    el.texture = String(el.texture).trim();
    const sc = num2(el.textureScale, null);
    if (sc != null && sc > 0) el.textureScale = sc;
    else delete el.textureScale;
  } else {
    delete el.texture;
    delete el.textureScale;
  }
}
function normalizeOne(list, el, warn, where) {
  switch (list) {
    case "terrain": {
      texture(el);
      if (!MATERIALS[el.material]) {
        if (el.material) warn(`${where}: unknown material "${el.material}", using dirt`);
        el.material = "dirt";
      }
      if (el.edge && !["rough", "soft", "hard"].includes(el.edge)) delete el.edge;
      if (el.layer && !["over", "under"].includes(el.layer)) delete el.layer;
      return normalizeShape(el);
    }
    case "rooms": {
      texture(el);
      if (!MATERIALS[el.floor]) {
        if (el.floor) warn(`${where}: unknown floor "${el.floor}", using stone`);
        el.floor = "stone";
      }
      if (el.wall === false || el.wall === null) el.wall = "none";
      if (!WALLS[el.wall]) {
        if (el.wall) warn(`${where}: unknown wall "${el.wall}", using stone`);
        el.wall = "stone";
      }
      el.rough = !!el.rough;
      if (el.shape === "path") return "rooms can't use the path shape";
      return normalizeShape(el);
    }
    case "walls": {
      if (!WALLS[el.material]) {
        if (el.material) warn(`${where}: unknown wall material "${el.material}", using stone`);
        el.material = "stone";
      }
      el.points = pts(el.points);
      el.closed = !!el.closed;
      return el.points.length >= 2 ? null : "a wall needs at least 2 points";
    }
    case "doors": {
      if (!DOORS[el.type]) {
        if (el.type) warn(`${where}: unknown door type "${el.type}", using door`);
        el.type = "door";
      }
      if (el.at && !el.from) {
        const a = pt(el.at), w = num2(el.width, 1);
        el.from = a;
        el.to = el.dir === "v" || el.dir === "vertical" ? [a[0], a[1] + w] : [a[0] + w, a[1]];
        delete el.at;
        delete el.dir;
        delete el.width;
      }
      el.from = pt(el.from);
      el.to = pt(el.to);
      el.open = !!el.open;
      if (!el.from || !el.to) return "a door needs from and to points";
      if (Math.hypot(el.to[0] - el.from[0], el.to[1] - el.from[1]) < 0.2) return "door is too short";
      return null;
    }
    case "objects": {
      if (el.asset) {
        el.asset = String(el.asset).trim();
        if (el.type && !PROPS[el.type]) {
          warn(`${where}: unknown object type "${el.type}" for asset ${el.asset}; no stand-in`);
          el.type = "asset";
        }
        if (!el.type) el.type = "asset";
        const fp = footprint(el.asset);
        if (el.w == null && el.h == null && el.size == null && fp) {
          el.w = fp[0];
          el.h = fp[1];
        }
        if (el.flip !== true) delete el.flip;
        if (["floor", "object", "canopy"].includes(el.layer) === false) delete el.layer;
      } else delete el.layer;
      if (!PROPS[el.type]) return `unknown object type "${el.type}"`;
      const d = PROPS[el.type];
      el.x = num2(el.x, 0);
      el.y = num2(el.y, 0);
      if (el.size != null) {
        el.w = el.h = num2(el.size, d.w);
        delete el.size;
      }
      el.w = Math.max(0.25, num2(el.w, d.w));
      el.h = Math.max(0.25, num2(el.h, d.h));
      el.rotation = num2(el.rotation, 0);
      if (el.light != null && el.light !== false) el.light = num2(el.light, d.light || 30);
      if (el.fogLight !== false) delete el.fogLight;
      return null;
    }
    case "lights": {
      el.x = num2(el.x, 0);
      el.y = num2(el.y, 0);
      el.radius = Math.max(5, num2(el.radius, 30));
      el.color = typeof el.color === "string" ? el.color : "#ffc070";
      if (el.fogLight !== false) delete el.fogLight;
      return null;
    }
    case "areas": {
      el.key = String(el.key ?? "").trim() || "?";
      el.label = el.label ? String(el.label) : "";
      el.x = num2(el.x, 0);
      el.y = num2(el.y, 0);
      return null;
    }
    case "markers": {
      el.label = el.label ? String(el.label) : "";
      if (el.loot != null) {
        el.loot = (Array.isArray(el.loot) ? el.loot : [el.loot]).map(lootEntry).filter(Boolean);
        if (!el.loot.length) delete el.loot;
        else {
          if (!el.color) el.color = "yellow";
          if (el.size == null) el.size = 0.8;
          if (el.token) {
            warn(`${where}: a marker with loot can't also place a token; put carried loot in the token's inventory`);
            delete el.token;
          }
        }
      }
      el.x = num2(el.x, 0);
      el.y = num2(el.y, 0);
      if (!MARKER_COLORS[el.color] && !/^#[0-9a-f]{3,8}$/i.test(el.color || "")) el.color = "red";
      el.size = Math.max(0.5, num2(el.size, 1));
      if (el.token) {
        el.token = slugify(el.token);
        el.count = Math.max(1, Math.min(30, Math.round(num2(el.count, 1))));
      } else {
        delete el.token;
        delete el.count;
      }
      return null;
    }
    case "hazards": {
      el.label = el.label ? String(el.label) : "";
      el.kind = ["difficult", "hazard", "cover", "elevation"].includes(el.kind) ? el.kind : "hazard";
      return normalizeShape(el);
    }
  }
  return null;
}
function lootEntry(x) {
  if (typeof x === "string") {
    const [name2, ...note2] = x.split("|");
    x = { name: name2, note: note2.join("|") };
  }
  const name = String(x?.name ?? "").trim(), note = String(x?.note ?? x?.description ?? "").trim();
  return name ? { name, ...note ? { note } : {} } : null;
}
function markerLoot(m) {
  if (m.loot?.length) return m.loot;
  const t = /^loot:\s*(.+)$/i.exec(m.label || "");
  return t && !m.token && !/see guide/i.test(t[1]) ? t[1].split(/,\s+/).map(lootEntry).filter(Boolean) : [];
}
function markerColor(c) {
  return MARKER_COLORS[c] || c || MARKER_COLORS.red;
}

// src/geometry.js
var EPS = 1e-4;
function shapePolygon(sh) {
  switch (sh.shape) {
    case "rect":
      return [[sh.x, sh.y], [sh.x + sh.w, sh.y], [sh.x + sh.w, sh.y + sh.h], [sh.x, sh.y + sh.h]];
    case "circle":
    case "ellipse": {
      const rx = sh.shape === "circle" ? sh.r : sh.rx, ry = sh.shape === "circle" ? sh.r : sh.ry;
      const n = Math.max(16, Math.round((rx + ry) * 6));
      const out2 = [];
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2;
        out2.push([sh.x + Math.cos(a) * rx, sh.y + Math.sin(a) * ry]);
      }
      return out2;
    }
    case "poly":
      return sh.points.map((p) => [p[0], p[1]]);
    default:
      return null;
  }
}
function shapeBounds(sh) {
  switch (sh.shape) {
    case "rect":
      return { x0: sh.x, y0: sh.y, x1: sh.x + sh.w, y1: sh.y + sh.h };
    case "circle":
      return { x0: sh.x - sh.r, y0: sh.y - sh.r, x1: sh.x + sh.r, y1: sh.y + sh.r };
    case "ellipse":
      return { x0: sh.x - sh.rx, y0: sh.y - sh.ry, x1: sh.x + sh.rx, y1: sh.y + sh.ry };
    default: {
      const ps = sh.points || [];
      const pad = sh.shape === "path" ? (sh.width || 1) / 2 : 0;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of ps) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
      return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
    }
  }
}
function roughen(poly2, seedKey, { amount = 0.35, step = 0.45, weight = null } = {}) {
  const rng = rngFor(seedKey, "rough");
  const dense = [];
  for (let i = 0; i < poly2.length; i++) {
    const a = poly2[i], b = poly2[(i + 1) % poly2.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 0; k < n; k++) dense.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  const N = dense.length;
  const oct = [Math.max(3, Math.round(N / 6)), Math.max(5, Math.round(N / 2.5))];
  const tables = oct.map((m) => Array.from({ length: m }, () => rng() * 2 - 1));
  const sample = (t, m, tab) => {
    const x = t * m, i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return tab[i % m] * (1 - u) + tab[(i + 1) % m] * u;
  };
  const area = signedArea(dense);
  const out2 = [];
  for (let i = 0; i < N; i++) {
    const p = dense[i], prev = dense[(i - 1 + N) % N], next = dense[(i + 1) % N];
    let nx = next[1] - prev[1], ny = -(next[0] - prev[0]);
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    if (area < 0) {
      nx = -nx;
      ny = -ny;
    }
    const t = i / N;
    const d = (sample(t, oct[0], tables[0]) * 0.7 + sample(t, oct[1], tables[1]) * 0.3) * amount * (weight ? weight(p) : 1);
    out2.push([+(p[0] + nx * d).toFixed(3), +(p[1] + ny * d).toFixed(3)]);
  }
  return out2;
}
function signedArea(poly2) {
  let a = 0;
  for (let i = 0; i < poly2.length; i++) {
    const p = poly2[i], q = poly2[(i + 1) % poly2.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}
var roughCache = /* @__PURE__ */ new Map();
function roomPolygon(room, map2) {
  const poly2 = shapePolygon(room);
  if (!room.rough) return poly2;
  const anchors = [];
  for (const r of map2.rooms || []) {
    if (r === room || r.id === room.id || r.rough) continue;
    const p = shapePolygon(r);
    for (let i = 0; i < p.length; i++) anchors.push([p[i], p[(i + 1) % p.length]]);
  }
  for (const d of map2.doors || []) anchors.push([d.from, d.to]);
  const key = JSON.stringify([map2.seed, room, anchors]);
  if (roughCache.has(key)) return roughCache.get(key);
  const weight = (p) => {
    let d = Infinity;
    for (const [a, b] of anchors) d = Math.min(d, distToSeg(p, a, b));
    return d < 0.02 ? 0 : Math.min(1, Math.max(0, (d - 0.02) / 1.2));
  };
  const out2 = roughen(poly2, `${map2.seed}|${room.id}`, { weight });
  roughCache.set(key, out2);
  if (roughCache.size > 200) roughCache.delete(roughCache.keys().next().value);
  return out2;
}
function traceShape(ctx, sh, s, ox = 0, oy = 0, poly2 = null) {
  ctx.beginPath();
  if (poly2) return tracePoly(ctx, poly2, s, ox, oy, true);
  switch (sh.shape) {
    case "rect":
      ctx.rect((sh.x - ox) * s, (sh.y - oy) * s, sh.w * s, sh.h * s);
      return;
    case "circle":
      ctx.arc((sh.x - ox) * s, (sh.y - oy) * s, sh.r * s, 0, Math.PI * 2);
      return;
    case "ellipse":
      ctx.ellipse((sh.x - ox) * s, (sh.y - oy) * s, sh.rx * s, sh.ry * s, 0, 0, Math.PI * 2);
      return;
    case "poly":
      return tracePoly(ctx, sh.points, s, ox, oy, true);
    case "path":
      return tracePoly(ctx, sh.points, s, ox, oy, false);
  }
}
function tracePoly(ctx, ps, s, ox = 0, oy = 0, close = true) {
  ps.forEach(([x, y], i) => i ? ctx.lineTo((x - ox) * s, (y - oy) * s) : ctx.moveTo((x - ox) * s, (y - oy) * s));
  if (close) ctx.closePath();
}
function pointInPoly([x, y], poly2) {
  let inside = false;
  for (let i = 0, j = poly2.length - 1; i < poly2.length; j = i++) {
    const [xi, yi] = poly2[i], [xj, yj] = poly2[j];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function distToSeg([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
var pkey = ([x, y]) => `${Math.round(x * 1e3)},${Math.round(y * 1e3)}`;
function rawSegments(map2) {
  const segs = [];
  const rooms = [...map2.rooms.filter((r) => !r.rough), ...map2.rooms.filter((r) => r.rough)];
  for (const room of rooms) {
    if (!room.wall || room.wall === "none") continue;
    const poly2 = roomPolygon(room, map2);
    for (let i = 0; i < poly2.length; i++) segs.push({ a: poly2[i], b: poly2[(i + 1) % poly2.length], material: room.wall, src: room.id });
  }
  for (const w of map2.walls) {
    const ps = w.points;
    for (let i = 0; i < ps.length - 1; i++) segs.push({ a: ps[i], b: ps[i + 1], material: w.material, src: w.id });
    if (w.closed && ps.length > 2) segs.push({ a: ps[ps.length - 1], b: ps[0], material: w.material, src: w.id });
  }
  return segs.filter((s) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) > EPS);
}
function paramOn(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
  const qx = a[0] + t * dx, qy = a[1] + t * dy;
  return { t, d: Math.hypot(p[0] - qx, p[1] - qy) };
}
function splitAndDedupe(segs) {
  const pointsList = [];
  const seen = /* @__PURE__ */ new Set();
  for (const s of segs) for (const p of [s.a, s.b]) {
    const k = pkey(p);
    if (!seen.has(k)) {
      seen.add(k);
      pointsList.push(p);
    }
  }
  const out2 = [];
  for (const s of segs) {
    const ts = [];
    for (const p of pointsList) {
      const { t, d } = paramOn(p, s.a, s.b);
      if (d < 0.01 && t > 1e-3 && t < 0.999) ts.push(t);
    }
    ts.sort((x, y) => x - y);
    let prev = 0;
    for (const t of [...ts, 1]) {
      if (t - prev > 1e-4) out2.push({ ...s, a: lerp(s.a, s.b, prev), b: lerp(s.a, s.b, t) });
      prev = t;
    }
  }
  const dd = /* @__PURE__ */ new Map();
  for (const s of out2) {
    const k1 = pkey(s.a), k2 = pkey(s.b);
    const k = k1 < k2 ? k1 + "|" + k2 : k2 + "|" + k1;
    if (!dd.has(k)) dd.set(k, s);
  }
  return [...dd.values()];
}
var lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function cutGaps(segs, gaps) {
  let cur = segs;
  for (const g of gaps) {
    const next = [];
    for (const s of cur) {
      const pa = paramOn(g.from, s.a, s.b), pb = paramOn(g.to, s.a, s.b);
      if (pa.d > 0.06 || pb.d > 0.06) {
        next.push(s);
        continue;
      }
      let t0 = Math.min(pa.t, pb.t), t1 = Math.max(pa.t, pb.t);
      if (t1 <= 1e-4 || t0 >= 0.9999) {
        next.push(s);
        continue;
      }
      t0 = Math.max(0, t0);
      t1 = Math.min(1, t1);
      if (t0 > 1e-4) next.push({ ...s, a: s.a, b: lerp(s.a, s.b, t0) });
      if (t1 < 0.9999) next.push({ ...s, a: lerp(s.a, s.b, t1), b: s.b });
    }
    cur = next;
  }
  return cur;
}
function chain(segs) {
  const byMat = {};
  for (const s of segs) (byMat[s.material] ??= []).push(s);
  const lines = [];
  for (const [material, list] of Object.entries(byMat)) {
    const adj = /* @__PURE__ */ new Map();
    list.forEach((s, i) => {
      for (const k of [pkey(s.a), pkey(s.b)]) {
        if (!adj.has(k)) adj.set(k, []);
        adj.get(k).push(i);
      }
    });
    const used = new Array(list.length).fill(false);
    const walk = (startKey, startPoint) => {
      const ps = [startPoint];
      let k = startKey;
      for (; ; ) {
        const nexts = (adj.get(k) || []).filter((i2) => !used[i2]);
        if (!nexts.length) break;
        const i = nexts[0];
        used[i] = true;
        const s = list[i];
        const far = pkey(s.a) === k ? s.b : s.a;
        ps.push(far);
        k = pkey(far);
        if ((adj.get(k) || []).length !== 2) break;
      }
      return ps;
    };
    for (const [k, ids] of adj) {
      if (ids.length === 2) continue;
      for (const _ of ids) {
        const i = ids.find((j) => !used[j]);
        if (i == null) break;
        const s = list[i];
        const start = pkey(s.a) === k ? s.a : s.b;
        lines.push({ material, points: walk(k, start), closed: false });
      }
    }
    for (let i = 0; i < list.length; i++) {
      if (used[i]) continue;
      const s = list[i];
      const ps = walk(pkey(s.a), s.a);
      const closed = ps.length > 3 && pkey(ps[0]) === pkey(ps[ps.length - 1]);
      lines.push({ material, points: closed ? ps.slice(0, -1) : ps, closed });
    }
  }
  return lines.map((l) => ({ ...l, points: simplify(l.points, l.closed) }));
}
function simplify(ps, closed) {
  if (ps.length < 3) return ps;
  const out2 = [];
  const n = ps.length;
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) {
      out2.push(ps[i]);
      continue;
    }
    const a = ps[(i - 1 + n) % n], b = ps[i], c = ps[(i + 1) % n];
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    const dot = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]);
    if (Math.abs(cross) > 1e-6 || dot < 0) out2.push(b);
  }
  return out2;
}
function renderWalls(map2) {
  const segs = splitAndDedupe(rawSegments(map2));
  const gaps = map2.doors.filter((d) => d.type !== "secret");
  return chain(cutGaps(segs, gaps));
}
function doorHost(map2, door, segs = null) {
  segs = segs || rawSegments(map2);
  for (const s of segs) {
    const pa = paramOn(door.from, s.a, s.b), pb = paramOn(door.to, s.a, s.b);
    if (pa.d < 0.06 && pb.d < 0.06 && Math.max(pa.t, pb.t) > -0.01 && Math.min(pa.t, pb.t) < 1.01) return s.material;
  }
  return null;
}
function fogWalls(map2) {
  const segs = splitAndDedupe(rawSegments(map2)).filter((s) => WALLS[s.material]?.sight);
  const gaps = map2.doors.filter((d) => DOORS[d.type].fog === "gap");
  const lines = chain(cutGaps(segs, gaps));
  const doors = map2.doors.filter((d) => DOORS[d.type].fog === "door");
  const loose = [];
  for (const door of doors) {
    let placed = false;
    for (const line3 of lines) {
      const ps = line3.closed ? [...line3.points, line3.points[0]] : line3.points;
      const da = distanceAlong(ps, door.from), db = distanceAlong(ps, door.to);
      if (da == null || db == null) continue;
      (line3.doors ??= []).push({ open: door.open, start: Math.min(da, db), end: Math.max(da, db), id: door.id });
      placed = true;
      break;
    }
    if (!placed) loose.push(door);
  }
  for (const door of loose) {
    const len = Math.hypot(door.to[0] - door.from[0], door.to[1] - door.from[1]);
    lines.push({ material: "door", points: [door.from, door.to], closed: false, doors: [{ open: door.open, start: 0, end: len, id: door.id }] });
  }
  for (const o of map2.objects) {
    const def = PROPS[o.type];
    const blocks = o.sight ?? (def.sight || def.sightAt && Math.max(o.w, o.h) >= def.sightAt);
    if (!blocks) continue;
    const r = Math.min(o.w, o.h) * (o.type === "mast" ? 0.22 : 0.38);
    const pts2 = [];
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      pts2.push([o.x + Math.cos(a) * r * (o.w / Math.min(o.w, o.h)), o.y + Math.sin(a) * r * (o.h / Math.min(o.w, o.h))]);
    }
    lines.push({ material: "prop", points: pts2, closed: true, prop: o.id });
  }
  return lines;
}
function uvttGeometry(map2) {
  const segs = splitAndDedupe(rawSegments(map2)).filter((s) => WALLS[s.material]?.sight);
  const realDoors = map2.doors.filter((d) => DOORS[d.type].fog === "door");
  const gaps = map2.doors.filter((d) => DOORS[d.type].fog === "gap");
  const lines = chain(cutGaps(cutGaps(segs, gaps), realDoors)).map((l) => l.closed ? [...l.points, l.points[0]] : l.points);
  const objects = fogWalls(map2).filter((l) => l.prop).map((l) => [...l.points, l.points[0]]);
  const portals = realDoors.map((d) => ({
    position: { x: (d.from[0] + d.to[0]) / 2, y: (d.from[1] + d.to[1]) / 2 },
    bounds: [{ x: d.from[0], y: d.from[1] }, { x: d.to[0], y: d.to[1] }],
    rotation: Math.atan2(d.to[1] - d.from[1], d.to[0] - d.from[0]),
    closed: !d.open,
    freestanding: false
  }));
  return { lines, objects, portals };
}
function distanceAlong(ps, p) {
  let acc = 0;
  for (let i = 0; i < ps.length - 1; i++) {
    const a = ps[i], b = ps[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const { t, d } = paramOn(p, a, b);
    if (d < 0.06 && t >= -0.01 && t <= 1.01) return acc + Math.max(0, Math.min(1, t)) * len;
    acc += len;
  }
  return null;
}
function lintMap(map2) {
  const issues2 = [];
  const segs = rawSegments(map2);
  for (const d of map2.doors) {
    if (!doorHost(map2, d, segs)) issues2.push(`door ${d.id} (${d.type}) from ${d.from} to ${d.to} isn't on any wall`);
  }
  return issues2;
}

// src/photos.js
var PHOTOS = /* @__PURE__ */ new Map();
var loading = null;
function loadPhotos(env) {
  if (!env?.loadTexturePack) return Promise.resolve(PHOTOS);
  if (!loading) {
    loading = Promise.resolve().then(() => env.loadTexturePack()).then((m) => {
      for (const [k, v] of m || []) PHOTOS.set(k, v);
      return PHOTOS;
    }).catch(() => PHOTOS);
  }
  return loading;
}

// src/textures.js
var cache = /* @__PURE__ */ new Map();
function getTexture(env, material, ppc2, seed, photo = true) {
  const p = photo ? PHOTOS.get(material) : null;
  const k = `${material}|${ppc2}|${seed}|${p ? "photo" : "paint"}`;
  if (cache.has(k)) return cache.get(k);
  if (p) {
    const canvas3 = photoTile(env, p, ppc2, rngFor(seed, "photo", material));
    cache.set(k, canvas3);
    if (cache.size > 80) cache.delete(cache.keys().next().value);
    return canvas3;
  }
  const cells = MATERIALS[material]?.tile || 4;
  const S4 = Math.max(8, Math.round(cells * ppc2));
  const canvas2 = env.createCanvas(S4, S4);
  const ctx = canvas2.getContext("2d");
  const rng = rngFor(seed, "tex", material);
  (BUILDERS[material] || BUILDERS.dirt)(ctx, { S: S4, ppc: ppc2, cells, rng, env });
  cache.set(k, canvas2);
  if (cache.size > 80) cache.delete(cache.keys().next().value);
  return canvas2;
}
function photoScaled(env, p, ppc2) {
  const P = Math.max(8, Math.round(p.cells * ppc2));
  const c = env.createCanvas(P, P);
  const x = c.getContext("2d");
  x.imageSmoothingEnabled = true;
  try {
    x.imageSmoothingQuality = "high";
  } catch {
  }
  x.drawImage(p.img, 0, 0, P, P);
  return c;
}
function wrappedWindow(env, src, sx, sy, size) {
  const P = src.width;
  const c = env.createCanvas(size, size);
  const x = c.getContext("2d");
  sx = (Math.floor(sx) % P + P) % P;
  sy = (Math.floor(sy) % P + P) % P;
  for (let oy = -sy; oy < size; oy += P) for (let ox = -sx; ox < size; ox += P) x.drawImage(src, ox, oy);
  return c;
}
function photoTile(env, p, ppc2, rng) {
  const src = photoScaled(env, p, ppc2);
  const P = src.width;
  if (p.mode === "slabs") {
    const slab = Math.max(0.5, +p.slab || 1);
    const n = Math.max(2, Math.round(4 / slab));
    const L = Math.round(slab * ppc2), S5 = L * n;
    const canvas3 = env.createCanvas(S5, S5);
    const ctx2 = canvas3.getContext("2d");
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      ctx2.drawImage(wrappedWindow(env, src, rng() * P, rng() * P, L), i * L, j * L);
      const v = rand(rng, -0.07, 0.07);
      ctx2.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
      ctx2.fillRect(i * L, j * L, L, L);
    }
    const lw = Math.max(1, ppc2 * 0.02);
    ctx2.fillStyle = "rgba(25,22,20,0.45)";
    for (let i = 0; i < n; i++) {
      ctx2.fillRect(i * L, 0, lw, S5);
      ctx2.fillRect(0, i * L, S5, lw);
    }
    ctx2.fillStyle = "rgba(255,255,255,0.12)";
    for (let i = 0; i < n; i++) {
      ctx2.fillRect(i * L + lw, 0, lw * 0.6, S5);
      ctx2.fillRect(0, i * L + lw, S5, lw * 0.6);
    }
    return canvas3;
  }
  if (p.mode !== "scatter") return src;
  const k = Math.max(2, Math.min(4, Math.ceil(5 / p.cells)));
  const S4 = P * k;
  if (S4 > 2600) return src;
  const canvas2 = env.createCanvas(S4, S4);
  const ctx = canvas2.getContext("2d");
  ctx.fillStyle = ctx.createPattern(src, "repeat");
  ctx.fillRect(0, 0, S4, S4);
  const r = Math.round(P * 0.42), D = r * 2;
  const mask = env.createCanvas(D, D);
  const mctx = mask.getContext("2d");
  const g = mctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.55, "rgba(0,0,0,0.9)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  mctx.fillStyle = g;
  mctx.fillRect(0, 0, D, D);
  const count = Math.round(k * k * 4.5);
  for (let i = 0; i < count; i++) {
    const patch = wrappedWindow(env, src, rng() * P, rng() * P, D);
    const pc = patch.getContext("2d");
    pc.globalCompositeOperation = "destination-in";
    pc.drawImage(mask, 0, 0);
    const x = rng() * S4 - r, y = rng() * S4 - r;
    for (const dx of [0, -S4, S4]) for (const dy of [0, -S4, S4]) {
      if (x + dx > S4 || x + dx + D < 0 || y + dy > S4 || y + dy + D < 0) continue;
      ctx.drawImage(patch, x + dx, y + dy);
    }
  }
  return canvas2;
}
function fieldToCtx(ctx, S4, fn) {
  const img = ctx.createImageData(S4, S4);
  const d = img.data;
  for (let y = 0, i = 0; y < S4; y++) {
    for (let x = 0; x < S4; x++, i += 4) {
      const c = fn(x, y, y * S4 + x);
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}
function noiseRamp(ctx, { S: S4, rng }, stops, { cells = 5, octaves = 5, persistence = 0.55, contrast = 1 } = {}) {
  const f = tileField(rng, S4, cells, octaves, persistence);
  fieldToCtx(ctx, S4, (x, y, i) => ramp(stops, 0.5 + (f[i] - 0.5) * contrast));
  return f;
}
function wrap(S4, x, y, r, fn) {
  for (const dx of [0, -S4, S4]) {
    if (dx && !(dx < 0 && x + r > S4 || dx > 0 && x - r < 0)) continue;
    for (const dy of [0, -S4, S4]) {
      if (dy && !(dy < 0 && y + r > S4 || dy > 0 && y - r < 0)) continue;
      fn(x + dx, y + dy);
    }
  }
}
function speckle(ctx, { S: S4, ppc: ppc2, cells, rng }, count, colors, rMin, rMax, alpha = 0.5) {
  for (let i = 0; i < count; i++) {
    const x = rng() * S4, y = rng() * S4, r = Math.max(0.5, rand(rng, rMin, rMax) * ppc2);
    ctx.fillStyle = pick(rng, colors);
    ctx.globalAlpha = alpha * rand(rng, 0.5, 1);
    wrap(S4, x, y, r, (px, py) => {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.globalAlpha = 1;
}
function pebbles(ctx, o, count, colors, rMin, rMax) {
  const { S: S4, ppc: ppc2, rng } = o;
  for (let i = 0; i < count; i++) {
    const x = rng() * S4, y = rng() * S4;
    const rx = rand(rng, rMin, rMax) * ppc2, ry = rx * rand(rng, 0.6, 1), a = rng() * Math.PI;
    const col = pick(rng, colors);
    wrap(S4, x, y, rx + 2, (px, py) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(rx * 0.18, ry * 0.25, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.ellipse(-rx * 0.25, -ry * 0.3, rx * 0.5, ry * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }
}
function cracks(ctx, o, count, color, width, len) {
  const { S: S4, ppc: ppc2, rng } = o;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < count; i++) {
    let x = rng() * S4, y = rng() * S4, a = rng() * Math.PI * 2;
    const steps = randInt(rng, 3, 7);
    const pts2 = [[x, y]];
    for (let k = 0; k < steps; k++) {
      a += rand(rng, -0.8, 0.8);
      const l = rand(rng, 0.3, 1) * len * ppc2 / steps;
      x += Math.cos(a) * l;
      y += Math.sin(a) * l;
      pts2.push([x, y]);
    }
    ctx.lineWidth = Math.max(0.6, width * ppc2);
    const cx = pts2[0][0], cy = pts2[0][1];
    wrap(S4, cx, cy, len * ppc2, (px, py) => {
      ctx.beginPath();
      pts2.forEach(([qx, qy], j) => j ? ctx.lineTo(qx - cx + px, qy - cy + py) : ctx.moveTo(px, py));
      ctx.stroke();
    });
  }
}
function grain(ctx, o, strength = 0.25, cells = 24, octaves = 3) {
  const { S: S4, env, rng } = o;
  const c = env.createCanvas(S4, S4);
  const g = c.getContext("2d");
  const f = tileField(rng, S4, cells, octaves, 0.6);
  fieldToCtx(g, S4, (x, y, i) => {
    const v = 128 + (f[i] - 0.5) * 255;
    return [v, v, v];
  });
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = strength;
  ctx.drawImage(c, 0, 0);
  ctx.restore();
}
function aniso(rng, px, py, octaves = 3) {
  const layers = [];
  for (let o = 0; o < octaves; o++) {
    const nx = px * 2 ** o, ny = py * 2 ** o;
    const g = new Float32Array(nx * ny);
    for (let i = 0; i < g.length; i++) g[i] = rng();
    layers.push({ g, nx, ny });
  }
  const f = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    let s = 0, amp = 1, norm = 0;
    for (const { g, nx, ny } of layers) {
      const x = u * nx, y = v * ny;
      const xi = Math.floor(x), yi = Math.floor(y), xf = f(x - xi), yf = f(y - yi);
      const x0 = (xi % nx + nx) % nx, y0 = (yi % ny + ny) % ny, x1 = (x0 + 1) % nx, y1 = (y0 + 1) % ny;
      const a = g[y0 * nx + x0], b = g[y0 * nx + x1], c = g[y1 * nx + x0], d = g[y1 * nx + x1];
      s += (a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf) * amp;
      norm += amp;
      amp *= 0.5;
    }
    return s / norm;
  };
}
function polyPath(ctx, pts2) {
  ctx.beginPath();
  pts2.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
}
function slabs(ctx, o, rects, palette, { mortar = "#2a2622", gap = 0.03, jitter = 0.02, bevel = 0.35, crackChance = 0.12 } = {}) {
  const { S: S4, ppc: ppc2, rng } = o;
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, S4, S4);
  const g = Math.max(1, gap * ppc2), j = jitter * ppc2;
  for (const [x, y, w, h] of rects) {
    const col = pick(rng, palette);
    const tint = rand(rng, -0.08, 0.08);
    const jit = () => rand(rng, -j, j);
    const pts2 = [[x + g + jit(), y + g + jit()], [x + w - g + jit(), y + g + jit()], [x + w - g + jit(), y + h - g + jit()], [x + g + jit(), y + h - g + jit()]];
    const crack = rng() < crackChance;
    const crackSeed = rng();
    wrap(S4, x + w / 2, y + h / 2, Math.max(w, h) / 2 + 2, (px, py) => {
      const dx = px - (x + w / 2), dy = py - (y + h / 2);
      const p = pts2.map(([a, b]) => [a + dx, b + dy]);
      polyPath(ctx, p);
      ctx.fillStyle = col;
      ctx.fill();
      if (tint) {
        ctx.fillStyle = tint > 0 ? `rgba(255,255,255,${tint})` : `rgba(0,0,0,${-tint})`;
        ctx.fill();
      }
      ctx.lineWidth = Math.max(1, ppc2 * 0.018);
      ctx.strokeStyle = `rgba(255,255,255,${0.12 * bevel / 0.35})`;
      ctx.beginPath();
      ctx.moveTo(p[3][0], p[3][1]);
      ctx.lineTo(p[0][0], p[0][1]);
      ctx.lineTo(p[1][0], p[1][1]);
      ctx.stroke();
      ctx.strokeStyle = `rgba(0,0,0,${0.3 * bevel / 0.35})`;
      ctx.beginPath();
      ctx.moveTo(p[1][0], p[1][1]);
      ctx.lineTo(p[2][0], p[2][1]);
      ctx.lineTo(p[3][0], p[3][1]);
      ctx.stroke();
      if (crack) {
        const r2 = rngFor(crackSeed);
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.lineWidth = Math.max(0.6, ppc2 * 8e-3);
        ctx.beginPath();
        let cx = p[0][0] + w * rand(r2, 0.2, 0.8), cy = p[0][1];
        ctx.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) {
          cx += rand(r2, -0.15, 0.15) * w;
          cy += h * rand(r2, 0.15, 0.3);
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
    });
  }
}
var BUILDERS = {
  grass(ctx, o) {
    const { S: S4, ppc: ppc2, cells, rng } = o;
    const f = tileField(rng, S4, 12, 5, 0.6);
    const dry = tileField(rng, S4, 4, 3, 0.5);
    const stops = ["#34501f", "#3f5f27", "#4b6d2d", "#567a33", "#62863a"];
    fieldToCtx(ctx, S4, (x, y, i) => {
      const c = ramp(stops, 0.5 + (f[i] - 0.5) * 0.9);
      const t = smoothstep(0.62, 0.9, dry[i]) * 0.45;
      return [c[0] + (138 - c[0]) * t, c[1] + (140 - c[1]) * t, c[2] + (70 - c[2]) * t];
    });
    const n = Math.round(cells * cells * 900 * clamp(ppc2 / 150, 0.25, 1));
    const cols = ["#243a14", "#2e4a1a", "#3f6125", "#4f7430", "#6c9242", "#86ab55", "#9ab865"];
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const x = rng() * S4, y = rng() * S4, a = rng() * Math.PI * 2, l = rand(rng, 0.03, 0.075) * ppc2;
      ctx.strokeStyle = pick(rng, cols);
      ctx.globalAlpha = rand(rng, 0.35, 0.7);
      ctx.lineWidth = Math.max(0.7, ppc2 * rand(rng, 8e-3, 0.016));
      wrap(S4, x, y, l, (px, py) => {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
        ctx.stroke();
      });
    }
    ctx.globalAlpha = 1;
    speckle(ctx, o, cells * cells * 1.5, ["#e8e2a0", "#f2f0e6", "#d9c25a"], 8e-3, 0.016, 0.8);
  },
  dirt(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#4a3625", "#5a4330", "#6b523a", "#7c6145", "#8b6e50"], { cells: 5, contrast: 1.2 });
    speckle(ctx, o, cells * cells * 260, ["#3b2b1d", "#9a7f60", "#5b4632"], 4e-3, 0.012, 0.5);
    pebbles(ctx, o, cells * cells * 4, ["#7d7466", "#8a7d68", "#6b6153", "#9a8f7c"], 0.02, 0.055);
    grain(ctx, o, 0.2);
  },
  mud(ctx, o) {
    const { S: S4, ppc: ppc2, cells, rng } = o;
    noiseRamp(ctx, o, ["#3a2c20", "#463526", "#523f2d", "#5e4934", "#6a533b"], { cells: 6, contrast: 1.2 });
    for (let i = 0; i < cells * cells * 0.8; i++) {
      const x = rng() * S4, y = rng() * S4, rx = rand(rng, 0.15, 0.45) * ppc2, ry = rx * rand(rng, 0.4, 0.8), a = rng() * Math.PI;
      wrap(S4, x, y, rx, (px, py) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a);
        ctx.fillStyle = "rgba(20,14,9,0.45)";
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(200,190,170,0.12)";
        ctx.lineWidth = Math.max(1, ppc2 * 0.012);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.92, ry * 0.85, 0, Math.PI * 1.1, Math.PI * 1.7);
        ctx.stroke();
        ctx.restore();
      });
    }
    speckle(ctx, o, cells * cells * 120, ["#1f1710", "#6a563f"], 4e-3, 0.01, 0.4);
    grain(ctx, o, 0.25);
  },
  sand(ctx, o) {
    const { S: S4, ppc: ppc2, cells, rng } = o;
    noiseRamp(ctx, o, ["#b39563", "#c2a571", "#cfb37f", "#dbc08d", "#e4cb9a"], { cells: 4, contrast: 1.1 });
    ctx.lineCap = "round";
    for (let i = 0; i < cells * 5; i++) {
      const x = rng() * S4, y = rng() * S4, l = rand(rng, 0.6, 1.4) * ppc2, amp = ppc2 * 0.05;
      wrap(S4, x, y, l, (px, py) => {
        for (const [col, off] of [["rgba(120,95,60,0.13)", 0], ["rgba(255,245,220,0.13)", ppc2 * 0.02]]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = Math.max(1, ppc2 * 0.018);
          ctx.beginPath();
          for (let k = 0; k <= 12; k++) {
            const t = k / 12, qx = px + (t - 0.5) * l, qy = py + off + Math.sin(t * Math.PI) * amp;
            k ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy);
          }
          ctx.stroke();
        }
      });
    }
    speckle(ctx, o, cells * cells * 400, ["#8f7449", "#f1e0b8", "#a88a5a"], 3e-3, 7e-3, 0.5);
  },
  snow(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#b9c7d6", "#cdd8e3", "#dee6ee", "#ecf1f6", "#f8fbfd"], { cells: 4, contrast: 1.2 });
    speckle(ctx, o, cells * cells * 40, ["#a9b9cc"], 0.03, 0.09, 0.12);
    speckle(ctx, o, cells * cells * 120, ["#ffffff"], 4e-3, 9e-3, 0.9);
    grain(ctx, o, 0.12);
  },
  gravel(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#4b463f", "#575149", "#635c53", "#6f675d"], { cells: 6 });
    pebbles(ctx, o, cells * cells * 170, ["#7a746b", "#8c857a", "#6a645c", "#9a9285", "#837865", "#5d5851"], 0.025, 0.065);
    grain(ctx, o, 0.2);
  },
  ash(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#2f2c29", "#3b3834", "#48443f", "#55514b", "#625d57"], { cells: 5, contrast: 1.3 });
    speckle(ctx, o, cells * cells * 200, ["#1d1b19", "#77726b"], 4e-3, 0.01, 0.5);
    speckle(ctx, o, cells * cells * 6, ["#ff7a1a", "#ffb03a"], 6e-3, 0.012, 0.9);
    cracks(ctx, o, cells * 2, "rgba(15,12,10,0.5)", 0.01, 0.9);
  },
  marsh(ctx, o) {
    const { S: S4, ppc: ppc2, cells, rng } = o;
    const f = tileField(rng, S4, 4, 5, 0.55);
    const w = tileField(rng, S4, 3, 4, 0.5);
    fieldToCtx(ctx, S4, (x, y, i) => {
      const water = smoothstep(0.45, 0.6, w[i]);
      const g = ramp(["#3b4a26", "#4a5a2e", "#586a37"], f[i]);
      const m = ramp(["#26301f", "#2f3b28", "#3a4832"], f[i]);
      return [g[0] + (m[0] - g[0]) * water, g[1] + (m[1] - g[1]) * water, g[2] + (m[2] - g[2]) * water];
    });
    speckle(ctx, o, cells * cells * 30, ["#6f8a3a", "#7f9a45"], 0.01, 0.03, 0.5);
    ctx.lineCap = "round";
    for (let i = 0; i < cells * cells * 3; i++) {
      const x = rng() * S4, y = rng() * S4, n = randInt(rng, 5, 11);
      wrap(S4, x, y, ppc2 * 0.2, (px, py) => {
        for (let k = 0; k < n; k++) {
          const a = rng() * Math.PI * 2, l = rand(rng, 0.06, 0.16) * ppc2;
          ctx.strokeStyle = pick(rng, ["#2c3a17", "#556b2b", "#7c8d3c"]);
          ctx.lineWidth = Math.max(0.8, ppc2 * 0.012);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
          ctx.stroke();
        }
      });
    }
  },
  water(ctx, o) {
    waterLike(ctx, o, ["#24505a", "#295b64", "#2f666e", "#357079", "#3c7a82"], 0.12);
  },
  deepwater(ctx, o) {
    waterLike(ctx, o, ["#0b2333", "#0f2c3f", "#13354a", "#183e55", "#1d4760"], 0.08);
  },
  ice(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#8fbcd0", "#a6cee0", "#bcdeec", "#d2ebf5", "#e6f5fb"], { cells: 3, contrast: 1.2 });
    cracks(ctx, o, cells * 3, "rgba(255,255,255,0.55)", 8e-3, 1.4);
    cracks(ctx, o, cells * 2, "rgba(40,90,120,0.35)", 6e-3, 1);
    speckle(ctx, o, cells * cells * 60, ["#ffffff"], 4e-3, 0.01, 0.6);
    grain(ctx, o, 0.1);
  },
  lava(ctx, o) {
    const { S: S4, rng, cells } = o;
    const crust = tileField(rng, S4, 5, 5, 0.55);
    const veins = tileField(rng, S4, 3, 4, 0.5);
    const veins2 = tileField(rng, S4, 6, 3, 0.5);
    fieldToCtx(ctx, S4, (x, y, i) => {
      const r1 = 1 - Math.abs(veins[i] * 2 - 1), r2 = 1 - Math.abs(veins2[i] * 2 - 1);
      const ridge = Math.max(r1, r2 * 0.92);
      const hot = smoothstep(0.8, 0.97, ridge);
      const base = ramp(["#140906", "#1f0e09", "#2c150d", "#3a1c11"], crust[i]);
      const glow2 = ramp(["#6b1804", "#b83506", "#f06a10", "#ffb030", "#ffe08a"], smoothstep(0.8, 1, ridge));
      const halo = smoothstep(0.6, 0.85, ridge) * 0.35;
      const t = Math.max(hot, halo);
      return [base[0] + (glow2[0] - base[0]) * t, base[1] + (glow2[1] - base[1]) * t, base[2] + (glow2[2] - base[2]) * t];
    });
    speckle(ctx, o, cells * cells * 10, ["#ffcf60"], 4e-3, 0.01, 0.8);
  },
  cave(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#2a2622", "#35302b", "#403a34", "#4b443d", "#564e45"], { cells: 5, contrast: 1.25 });
    cracks(ctx, o, cells * 3, "rgba(10,8,6,0.5)", 0.01, 0.8);
    speckle(ctx, o, cells * cells * 180, ["#1a1714", "#6b6258"], 4e-3, 0.01, 0.45);
    pebbles(ctx, o, cells * cells * 5, ["#5a5249", "#655c51", "#4d463f"], 0.02, 0.06);
    grain(ctx, o, 0.22);
  },
  rock(ctx, o) {
    const { S: S4, ppc: ppc2, cells, rng } = o;
    const f = tileField(rng, S4, 4, 6, 0.6);
    fieldToCtx(ctx, S4, (x, y, i) => {
      const r = 1 - Math.abs(f[i] * 2 - 1);
      return ramp(["#121110", "#1b1916", "#25221e", "#302c27", "#3c3731"], r * 0.9 + f[i] * 0.1);
    });
    for (let i = 0; i < cells * cells * 6; i++) {
      const x = rng() * S4, y = rng() * S4, r = rand(rng, 0.15, 0.5) * ppc2;
      wrap(S4, x, y, r, (px, py) => {
        const g = ctx.createRadialGradient(px - r * 0.35, py - r * 0.35, r * 0.05, px, py, r);
        g.addColorStop(0, "rgba(120,110,98,0.28)");
        g.addColorStop(0.6, "rgba(60,55,48,0.08)");
        g.addColorStop(1, "rgba(0,0,0,0.25)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    cracks(ctx, o, cells * 4, "rgba(0,0,0,0.55)", 0.012, 0.9);
    grain(ctx, o, 0.3);
  },
  cobble(ctx, o) {
    const { S: S4, ppc: ppc2, cells, rng } = o;
    const per = Math.max(2, Math.round(cells * 4));
    const sp = S4 / per;
    const pts2 = [], cols = [];
    const pal = [[116, 112, 106], [124, 119, 111], [104, 101, 96], [130, 124, 114], [111, 107, 100], [97, 94, 90], [119, 112, 103]];
    for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) {
      pts2.push([(i + 0.5 + rand(rng, -0.32, 0.32)) * sp, (j + 0.5 + rand(rng, -0.32, 0.32)) * sp]);
      const off = rand(rng, -12, 12);
      cols.push(pick(rng, pal).map((c) => c + off));
    }
    const g = tileField(rng, S4, 20, 3, 0.6);
    const mortar = Math.max(1, ppc2 * 0.026);
    fieldToCtx(ctx, S4, (x, y, idx) => {
      const ci = Math.floor(x / sp), cj = Math.floor(y / sp);
      let d1 = 1e9, d2 = 1e9, best = 0;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
        let ii = ci + di, jj = cj + dj, ox = 0, oy = 0;
        if (ii < 0) {
          ii += per;
          ox = -S4;
        } else if (ii >= per) {
          ii -= per;
          ox = S4;
        }
        if (jj < 0) {
          jj += per;
          oy = -S4;
        } else if (jj >= per) {
          jj -= per;
          oy = S4;
        }
        const k = jj * per + ii;
        const d = Math.hypot(x - (pts2[k][0] + ox), y - (pts2[k][1] + oy));
        if (d < d1) {
          d2 = d1;
          d1 = d;
          best = k;
        } else if (d < d2) d2 = d;
      }
      const edge = (d2 - d1) / 2;
      const gr = (g[idx] - 0.5) * 26;
      if (edge < mortar) {
        const t = edge / mortar;
        return [52 + gr * 0.4 + t * 10, 47 + gr * 0.4 + t * 8, 41 + gr * 0.4 + t * 6];
      }
      const c = cols[best];
      const dome = 1 - Math.min(1, d1 / (sp * 0.75)) * 0.35;
      const rim = smoothstep(mortar, mortar * 2.2, edge);
      const shade2 = (0.72 + 0.28 * rim) * (0.85 + 0.25 * dome);
      return [c[0] * shade2 + gr, c[1] * shade2 + gr, c[2] * shade2 + gr];
    });
  },
  flagstone(ctx, o) {
    const { S: S4, ppc: ppc2, rng } = o;
    const rows = Math.max(1, Math.round(S4 / (ppc2 * 0.62)));
    const rh = S4 / rows;
    const rects = [];
    for (let r = 0; r < rows; r++) {
      let x = rand(rng, 0, ppc2), total = 0;
      while (total < S4 - ppc2 * 0.4) {
        let w = rand(rng, 0.55, 1.35) * ppc2;
        if (S4 - total - w < ppc2 * 0.4) w = S4 - total;
        rects.push([(x + total) % S4, r * rh, w, rh]);
        total += w;
      }
    }
    slabs(ctx, o, rects, ["#7d776d", "#8a8377", "#726c63", "#958c7d", "#80796c", "#6c675f", "#8f8372"], { mortar: "#2f2b26", gap: 0.03, jitter: 0.025 });
    grain(ctx, o, 0.32, 18, 4);
    cracks(ctx, o, 3, "rgba(0,0,0,0.25)", 6e-3, 0.5);
  },
  stone(ctx, o) {
    const { S: S4, ppc: ppc2, cells } = o;
    const rects = [];
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) rects.push([i * ppc2, j * ppc2, ppc2, ppc2]);
    slabs(ctx, o, rects, ["#5e5a54", "#68635c", "#55514c", "#706a61", "#625d56", "#59544d"], { mortar: "#211e1b", gap: 0.022, jitter: 0.012, crackChance: 0.18 });
    grain(ctx, o, 0.35, 16, 4);
  },
  tile(ctx, o) {
    const { S: S4, ppc: ppc2, cells } = o;
    const n = cells * 2, t = S4 / n;
    const rects = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) rects.push([i * t, j * t, t, t]);
    slabs(ctx, o, rects, ["#a8835e", "#b28d66", "#9d7a56", "#b9946c", "#a47f5a"], { mortar: "#4d3f31", gap: 0.025, jitter: 6e-3, crackChance: 0.06, bevel: 0.3 });
    grain(ctx, o, 0.25, 20, 3);
  },
  marble(ctx, o) {
    const { S: S4, ppc: ppc2, cells, rng } = o;
    const f = makeFbm(rng, { octaves: 5, period: 4 });
    const k = 4 / S4;
    fieldToCtx(ctx, S4, (x, y) => {
      const n = f(x * k, y * k);
      const v = Math.abs(Math.sin(x / S4 * Math.PI * 2 * 2 + y / S4 * Math.PI * 2 + n * 9));
      const vein = 1 - smoothstep(0, 0.09, v);
      const base = ramp(["#aaa59c", "#b7b2a9", "#c3bfb7", "#cecac2"], n);
      const dark = [138, 132, 124];
      return [base[0] + (dark[0] - base[0]) * vein * 0.7, base[1] + (dark[1] - base[1]) * vein * 0.7, base[2] + (dark[2] - base[2]) * vein * 0.7];
    });
    ctx.strokeStyle = "rgba(70,64,58,0.55)";
    ctx.lineWidth = Math.max(1, ppc2 * 0.014);
    for (let i = 0; i <= cells; i++) {
      ctx.beginPath();
      ctx.moveTo(i * ppc2, 0);
      ctx.lineTo(i * ppc2, S4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * ppc2);
      ctx.lineTo(S4, i * ppc2);
      ctx.stroke();
    }
  },
  wood(ctx, o) {
    const { S: S4, ppc: ppc2, cells, rng } = o;
    const rowsN = cells * 4;
    const ph = S4 / rowsN;
    const g = aniso(rng, 3, rowsN * 6, 3);
    const plankCols = [[122, 82, 50], [134, 89, 58], [110, 74, 45], [143, 100, 64], [127, 86, 54], [116, 80, 52]];
    const rowPlanks = [];
    for (let r = 0; r < rowsN; r++) {
      const starts = [];
      let x = rand(rng, 0, S4), total = 0;
      while (total < S4) {
        let l = rand(rng, 1.5, 3.5) * ppc2;
        if (S4 - total - l < ppc2 * 0.8) l = S4 - total;
        starts.push({ x: (x + total) % S4, l, col: pick(rng, plankCols).map((c) => c + rand(rng, -8, 8)) });
        total += l;
      }
      rowPlanks.push(starts);
    }
    const gap = Math.max(1, ppc2 * 0.012);
    fieldToCtx(ctx, S4, (x, y) => {
      const r = Math.min(rowsN - 1, Math.floor(y / ph));
      const planks = rowPlanks[r];
      let p = planks[0];
      for (const q of planks) {
        const rel2 = (x - q.x + S4) % S4;
        if (rel2 < q.l) {
          p = q;
          break;
        }
      }
      const rel = (x - p.x + S4) % S4;
      const yIn = y - r * ph;
      if (yIn < gap || rel < gap) return [38, 26, 18];
      const n = g(x / S4, y / S4);
      const lines = Math.abs(Math.sin(n * 40 + yIn / ph * 2));
      const shadeV = 0.82 + 0.18 * lines + (yIn < gap * 2.5 ? -0.12 : 0) + (yIn > ph - gap * 2 ? -0.1 : 0);
      return [p.col[0] * shadeV, p.col[1] * shadeV, p.col[2] * shadeV];
    });
    ctx.fillStyle = "rgba(30,22,16,0.7)";
    rowPlanks.forEach((planks, r) => {
      for (const q of planks) {
        for (const yy of [0.3, 0.7]) {
          const nx = (q.x + ppc2 * 0.07) % S4, ny = r * ph + ph * yy;
          ctx.beginPath();
          ctx.arc(nx, ny, Math.max(0.7, ppc2 * 8e-3), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  }
};
function waterLike(ctx, o, stops, causticStrength) {
  const { S: S4, rng, cells } = o;
  const f = tileField(rng, S4, 3, 4, 0.55);
  const c1 = tileField(rng, S4, 7, 3, 0.5);
  const c2 = tileField(rng, S4, 5, 3, 0.5);
  fieldToCtx(ctx, S4, (x, y, i) => {
    const base = ramp(stops, f[i]);
    const r1 = 1 - Math.abs(c1[i] * 2 - 1), r2 = 1 - Math.abs(c2[i] * 2 - 1);
    const c = Math.pow(Math.max(r1, r2), 16) * causticStrength * 200;
    return [base[0] + c * 0.7, base[1] + c * 0.9, base[2] + c];
  });
  speckle(ctx, o, cells * cells * 6, ["#cfe9f2"], 4e-3, 0.01, 0.5);
}

// src/props.js
function shadowOn(ctx, u, k = 1) {
  ctx.shadowColor = `rgba(0,0,0,${0.45 * Math.min(1, k)})`;
  ctx.shadowBlur = u * 0.12 * k;
  ctx.shadowOffsetX = u * 0.06 * k;
  ctx.shadowOffsetY = u * 0.09 * k;
}
function shadowOff(ctx) {
  ctx.shadowColor = "rgba(0,0,0,0)";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}
function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
}
function lit(ctx, x, y, r, base, k = 0.35) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.05, x, y, r * 1.05);
  g.addColorStop(0, shade(base, k));
  g.addColorStop(0.55, base);
  g.addColorStop(1, shade(base, -0.35));
  return g;
}
function linGrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
function woodRect(ctx, x, y, w, h, u, rng, base = "#7a5232", { planks = 0, r = 0.02 } = {}) {
  rr(ctx, x, y, w, h, u * r);
  ctx.fillStyle = linGrad(ctx, x, y, x + w * 0.3, y + h, [[0, shade(base, 0.12)], [1, shade(base, -0.12)]]);
  ctx.fill();
  const along = w >= h;
  const n = planks || Math.max(2, Math.round((along ? h : w) / (u * 0.22)));
  ctx.save();
  rr(ctx, x, y, w, h, u * r);
  ctx.clip();
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    ctx.fillStyle = shade(base, rand(rng, -0.12, 0.1));
    ctx.globalAlpha = 0.5;
    if (along) ctx.fillRect(x, y + t0 * h, w, h / n);
    else ctx.fillRect(x + t0 * w, y, w / n, h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(30,18,10,0.55)";
    ctx.lineWidth = Math.max(0.8, u * 0.012);
    if (i) along ? line(ctx, x, y + t0 * h, x + w, y + t0 * h) : line(ctx, x + t0 * w, y, x + t0 * w, y + h);
    ctx.strokeStyle = "rgba(40,24,12,0.18)";
    ctx.lineWidth = Math.max(0.5, u * 6e-3);
    for (let k = 0; k < 3; k++) {
      const off = rand(rng, 0.2, 0.8) / n;
      if (along) line(ctx, x + rand(rng, 0, w * 0.3), y + (t0 + off) * h, x + w - rand(rng, 0, w * 0.3), y + (t0 + off) * h);
      else line(ctx, x + (t0 + off) * w, y + rand(rng, 0, h * 0.3), x + (t0 + off) * w, y + h - rand(rng, 0, h * 0.3));
    }
  }
  ctx.restore();
  rr(ctx, x, y, w, h, u * r);
  ctx.strokeStyle = "rgba(25,15,8,0.8)";
  ctx.lineWidth = Math.max(1, u * 0.02);
  ctx.stroke();
}
function flame(ctx, x, y, r, rng) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  g.addColorStop(0, "rgba(255,190,90,0.55)");
  g.addColorStop(1, "rgba(255,120,30,0)");
  ctx.fillStyle = g;
  circle(ctx, x, y, r * 2.4);
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2, d = rand(rng, 0, r * 0.45), rr22 = r * rand(rng, 0.35, 0.65);
    const fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d;
    const g2 = ctx.createRadialGradient(fx, fy, 0, fx, fy, rr22);
    g2.addColorStop(0, "rgba(255,245,200,0.95)");
    g2.addColorStop(0.4, "rgba(255,180,60,0.85)");
    g2.addColorStop(1, "rgba(220,70,10,0)");
    ctx.fillStyle = g2;
    circle(ctx, fx, fy, rr22);
    ctx.fill();
  }
}
function blob(rng, r, n = 9, jit = 0.25) {
  const pts2 = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rand(rng, -0.2, 0.2);
    const rad = r * (1 + rand(rng, -jit, jit));
    pts2.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  return pts2;
}
function smoothBlob(ctx, pts2) {
  ctx.beginPath();
  const n = pts2.length;
  for (let i = 0; i < n; i++) {
    const p = pts2[i], q = pts2[(i + 1) % n];
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    if (i === 0) {
      const l = pts2[n - 1];
      ctx.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2);
    }
    ctx.quadraticCurveTo(p[0], p[1], mx, my);
  }
  ctx.closePath();
}
function polyFill(ctx, pts2) {
  ctx.beginPath();
  pts2.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
}
function canopy(ctx, R, u, rng, base, light) {
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = R * 0.35;
  circle(ctx, R * 0.28, R * 0.34, R * 0.9);
  ctx.fill();
  ctx.restore();
  const lobes = [];
  const n = randInt(rng, 7, 10);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rand(rng, -0.25, 0.25);
    lobes.push([Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, R * rand(rng, 0.42, 0.55)]);
  }
  lobes.push([0, 0, R * 0.6]);
  ctx.fillStyle = shade(base, -0.35);
  for (const [x, y, r] of lobes) {
    circle(ctx, x, y, r);
    ctx.fill();
  }
  for (const [x, y, r] of lobes) {
    ctx.fillStyle = lit(ctx, x, y, r, base, 0.25);
    circle(ctx, x, y, r * 0.92);
    ctx.fill();
  }
  const leaves = Math.round(40 + R / u * (R / u) * 90);
  for (let i = 0; i < leaves; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * R * 0.95, r = R * rand(rng, 0.05, 0.12);
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    const up = (-x - y) / (R * 1.4);
    ctx.fillStyle = shade(base, Math.max(-0.4, Math.min(0.4, up * 0.45 + rand(rng, -0.12, 0.12))));
    ctx.globalAlpha = 0.75;
    circle(ctx, x, y, r);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (light) {
    ctx.fillStyle = light;
    circle(ctx, -R * 0.3, -R * 0.3, R * 0.25);
    ctx.globalAlpha = 0.15;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
var PROP_DRAW = {
  tree(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2 * 0.95;
    canopy(ctx, R, u, rng, color || pick(rng, ["#3f6b2a", "#47722e", "#3a6127", "#4d7a33"]), "#d8f0a0");
  },
  pine(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2 * 0.95;
    const base = color || pick(rng, ["#2a4a2c", "#2f5231", "#264429"]);
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = R * 0.3;
    circle(ctx, R * 0.28, R * 0.34, R * 0.85);
    ctx.fill();
    ctx.restore();
    const rot2 = rng() * Math.PI;
    const layers = [[1, -0.3], [0.82, -0.14], [0.62, 0], [0.42, 0.12], [0.22, 0.22]];
    for (const [sc, k] of layers) {
      const n = Math.round(18 + sc * 10), pts2 = [];
      for (let i = 0; i < n * 2; i++) {
        const a = rot2 + sc * 2 + i / (n * 2) * Math.PI * 2;
        const r = R * sc * (i % 2 ? rand(rng, 0.62, 0.75) : rand(rng, 0.88, 1.04));
        pts2.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      polyFill(ctx, pts2);
      ctx.fillStyle = lit(ctx, 0, 0, R * sc, shade(base, k), 0.18);
      ctx.fill();
      ctx.lineCap = "round";
      for (let i = 0; i < n * 3; i++) {
        const a = rng() * Math.PI * 2, d = R * sc * rand(rng, 0.3, 0.95);
        const x = Math.cos(a) * d, y = Math.sin(a) * d, l = R * 0.12;
        ctx.strokeStyle = shade(base, k + rand(rng, -0.15, 0.25));
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = Math.max(0.6, u * 0.01);
        line(ctx, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#4a3523";
    circle(ctx, 0, 0, R * 0.05);
    ctx.fill();
  },
  dead_tree(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2;
    const base = color || "#5a4a3c";
    ctx.lineCap = "round";
    const branch = (x, y, a, len, wdt, depth) => {
      if (depth <= 0 || len < u * 0.05) return;
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      ctx.strokeStyle = shade(base, -0.1 * (4 - depth));
      ctx.lineWidth = wdt;
      line(ctx, x, y, x2, y2);
      const k = randInt(rng, 2, 3);
      for (let i = 0; i < k; i++) branch(x2, y2, a + rand(rng, -0.7, 0.7), len * rand(rng, 0.5, 0.75), wdt * 0.6, depth - 1);
    };
    shadowOn(ctx, u, 0.8);
    const n = randInt(rng, 4, 6);
    for (let i = 0; i < n; i++) branch(0, 0, i / n * Math.PI * 2 + rand(rng, -0.3, 0.3), R * rand(rng, 0.35, 0.5), u * 0.09, 4);
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R * 0.18, base);
    circle(ctx, 0, 0, R * 0.18);
    ctx.fill();
  },
  bush(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2 * 0.85;
    const base = color || pick(rng, ["#456f2c", "#3d6628", "#527a34"]);
    shadowOn(ctx, u, 0.8);
    const pts2 = blob(rng, R, 8, 0.18);
    smoothBlob(ctx, pts2);
    ctx.fillStyle = shade(base, -0.3);
    ctx.fill();
    shadowOff(ctx);
    for (let i = 0; i < 30 + R / u * 40; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * R * 0.85, r = R * rand(rng, 0.12, 0.25);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      ctx.fillStyle = shade(base, Math.max(-0.35, Math.min(0.35, (-x - y) / (R * 2.5) + rand(rng, -0.1, 0.1))));
      circle(ctx, x, y, r);
      ctx.fill();
    }
    if (rng() < 0.3) for (let i = 0; i < 8; i++) {
      ctx.fillStyle = "#b8303a";
      circle(ctx, rand(rng, -R, R) * 0.6, rand(rng, -R, R) * 0.6, u * 0.02);
      ctx.fill();
    }
  },
  boulder(ctx, { w, h, u, rng, color }) {
    const base = color || pick(rng, ["#76716a", "#807a71", "#6c675f", "#7b746a"]);
    ctx.save();
    ctx.scale(w / Math.max(w, h), h / Math.max(w, h));
    const R = Math.max(w, h) / 2 * 0.88;
    const pts2 = blob(rng, R, 11, 0.16);
    shadowOn(ctx, u, 1.2);
    smoothBlob(ctx, pts2);
    ctx.fillStyle = base;
    ctx.fill();
    shadowOff(ctx);
    const g = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.05, 0, 0, R * 1.05);
    g.addColorStop(0, shade(base, 0.32));
    g.addColorStop(0.45, shade(base, 0.05));
    g.addColorStop(0.85, shade(base, -0.3));
    g.addColorStop(1, shade(base, -0.5));
    smoothBlob(ctx, pts2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    smoothBlob(ctx, pts2);
    ctx.clip();
    for (let i = 0; i < 3; i++) {
      const a = rng() * Math.PI * 2, d = R * rand(rng, 0.25, 0.6), r = R * rand(rng, 0.25, 0.45);
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
      polyFill(ctx, blob(rng, r, 5, 0.3).map(([x, y]) => [x + Math.cos(a) * d, y + Math.sin(a) * d]));
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(20,18,15,0.35)";
    ctx.lineWidth = Math.max(0.8, u * 0.012);
    ctx.lineCap = "round";
    for (let i = 0; i < 2; i++) {
      let x = rand(rng, -R, R) * 0.5, y = rand(rng, -R, R) * 0.5, a = rng() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        a += rand(rng, -0.6, 0.6);
        x += Math.cos(a) * R * 0.25;
        y += Math.sin(a) * R * 0.25;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    if (rng() < 0.4) {
      ctx.fillStyle = "rgba(96,124,58,0.42)";
      smoothBlob(ctx, blob(rng, R * 0.4, 7, 0.3).map(([x, y]) => [x - R * 0.25, y - R * 0.35]));
      ctx.fill();
    }
    ctx.restore();
    smoothBlob(ctx, pts2);
    ctx.strokeStyle = "rgba(20,18,15,0.55)";
    ctx.lineWidth = Math.max(1, u * 0.018);
    ctx.stroke();
    ctx.restore();
  },
  rocks(ctx, { w, h, u, rng, color }) {
    const n = randInt(rng, 3, 5);
    for (let i = 0; i < n; i++) {
      const s2 = Math.min(w, h) * rand(rng, 0.28, 0.48);
      ctx.save();
      ctx.translate(rand(rng, -w, w) * 0.25, rand(rng, -h, h) * 0.25);
      PROP_DRAW.boulder(ctx, { w: s2, h: s2 * rand(rng, 0.7, 1), u: u * 0.7, rng, color });
      ctx.restore();
    }
  },
  stump(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2 * 0.55;
    shadowOn(ctx, u);
    const pts2 = blob(rng, R * 1.08, 9, 0.1);
    smoothBlob(ctx, pts2);
    ctx.fillStyle = "#4a3424";
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = "#a07a52";
    circle(ctx, 0, 0, R * 0.85);
    ctx.fill();
    ctx.strokeStyle = "rgba(90,60,35,0.6)";
    ctx.lineWidth = Math.max(0.6, u * 0.01);
    for (let r = R * 0.15; r < R * 0.8; r += R * 0.13) {
      circle(ctx, rand(rng, -1, 1), rand(rng, -1, 1), r);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(40,25,15,0.6)";
    line(ctx, 0, 0, R * 0.7, R * 0.3);
  },
  log(ctx, { w, h, u, rng }) {
    const L = w * 0.95, T = Math.min(h * 0.7, u * 0.6);
    shadowOn(ctx, u);
    rr(ctx, -L / 2, -T / 2, L, T, T / 2);
    ctx.fillStyle = "#4f3a28";
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, 0, -T / 2, 0, T / 2, [[0, "#7a5c40"], [0.5, "#5c4330"], [1, "#3a2a1c"]]);
    rr(ctx, -L / 2, -T / 2, L, T, T / 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(25,15,8,0.5)";
    ctx.lineWidth = Math.max(0.7, u * 0.012);
    for (let i = 0; i < L / (u * 0.12); i++) {
      const x = -L / 2 + T / 2 + rng() * (L - T), y = rand(rng, -T, T) * 0.35;
      line(ctx, x, y, x + rand(rng, 0.1, 0.3) * u, y);
    }
    ctx.fillStyle = "#a88158";
    ctx.beginPath();
    ctx.ellipse(L / 2 - T * 0.2, 0, T * 0.22, T * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(90,60,35,0.7)";
    ctx.beginPath();
    ctx.ellipse(L / 2 - T * 0.2, 0, T * 0.12, T * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
  },
  mushrooms(ctx, { w, h, u, rng, color, variant }) {
    const glow2 = variant === 1 || color === "glow";
    const n = randInt(rng, 4, 8);
    for (let i = 0; i < n; i++) {
      const x = rand(rng, -w, w) * 0.32, y = rand(rng, -h, h) * 0.32, r = u * rand(rng, 0.07, 0.16);
      const base = glow2 ? pick(rng, ["#5fd4e0", "#7fe0b0", "#9ab8ff"]) : color && color !== "glow" ? color : pick(rng, ["#b5654a", "#c9a27a", "#a8452f", "#d8c4a0"]);
      if (glow2) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
        g.addColorStop(0, "rgba(120,230,255,0.35)");
        g.addColorStop(1, "rgba(120,230,255,0)");
        ctx.fillStyle = g;
        circle(ctx, x, y, r * 3);
        ctx.fill();
        ctx.restore();
      }
      shadowOn(ctx, u, 0.5);
      ctx.fillStyle = lit(ctx, x, y, r, base, 0.4);
      circle(ctx, x, y, r);
      ctx.fill();
      shadowOff(ctx);
      if (!glow2 && rng() < 0.6) for (let k = 0; k < 3; k++) {
        ctx.fillStyle = "rgba(255,250,235,0.8)";
        circle(ctx, x + rand(rng, -r, r) * 0.5, y + rand(rng, -r, r) * 0.5, r * 0.15);
        ctx.fill();
      }
    }
  },
  reeds(ctx, { w, h, u, rng }) {
    ctx.lineCap = "round";
    const n = randInt(rng, 14, 24);
    for (let i = 0; i < n; i++) {
      const x = rand(rng, -w, w) * 0.3, y = rand(rng, -h, h) * 0.3, a = rng() * Math.PI * 2, l = u * rand(rng, 0.15, 0.35);
      ctx.strokeStyle = pick(rng, ["#5b6b2a", "#7a8a3a", "#45531f", "#8f9a4a"]);
      ctx.lineWidth = Math.max(0.8, u * 0.02);
      line(ctx, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
      if (rng() < 0.3) {
        ctx.fillStyle = "#5a3a22";
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * l, y + Math.sin(a) * l, u * 0.05, u * 0.025, a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  crystals(ctx, { w, h, u, rng, color }) {
    const base = color || pick(rng, ["#4fd1e8", "#58c7f0", "#7fe6d8"]);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const R = Math.min(w, h) * 0.6;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    const [r, gg, b] = hexToRgb(base.startsWith("#") ? base : "#4fd1e8");
    g.addColorStop(0, `rgba(${r},${gg},${b},0.45)`);
    g.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    ctx.fillStyle = g;
    circle(ctx, 0, 0, R);
    ctx.fill();
    ctx.restore();
    const n = randInt(rng, 5, 8);
    const shards = [];
    for (let i = 0; i < n; i++) shards.push({ a: rng() * Math.PI * 2, l: Math.min(w, h) * rand(rng, 0.22, 0.45), t: u * rand(rng, 0.07, 0.13), d: rand(rng, 0, 0.12) * u });
    shards.sort((p, q) => p.l - q.l);
    for (const s of shards) {
      ctx.save();
      ctx.rotate(s.a);
      ctx.translate(s.d, 0);
      const pts2 = [[0, -s.t], [s.l * 0.8, -s.t * 0.8], [s.l, 0], [s.l * 0.8, s.t * 0.8], [0, s.t]];
      shadowOn(ctx, u, 0.6);
      polyFill(ctx, pts2);
      ctx.fillStyle = shade(base, -0.25);
      ctx.fill();
      shadowOff(ctx);
      polyFill(ctx, [[0, -s.t], [s.l * 0.8, -s.t * 0.8], [s.l, 0], [0, 0]]);
      ctx.fillStyle = shade(base, 0.35);
      ctx.fill();
      polyFill(ctx, pts2);
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = Math.max(0.6, u * 8e-3);
      ctx.stroke();
      ctx.restore();
    }
  },
  web(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2;
    ctx.strokeStyle = "rgba(235,235,240,0.55)";
    ctx.lineWidth = Math.max(0.6, u * 8e-3);
    const spokes = randInt(rng, 8, 11), angles = [];
    for (let i = 0; i < spokes; i++) {
      const a = i / spokes * Math.PI * 2 + rand(rng, -0.15, 0.15);
      angles.push(a);
      line(ctx, 0, 0, Math.cos(a) * R, Math.sin(a) * R);
    }
    for (let r = R * 0.12; r < R; r += R * 0.1) {
      ctx.beginPath();
      angles.forEach((a, i) => {
        const rr22 = r * rand(rng, 0.92, 1.05);
        const x = Math.cos(a) * rr22, y = Math.sin(a) * rr22;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.closePath();
      ctx.stroke();
    }
  },
  bones(ctx, { w, h, u, rng }) {
    const bone = "#ddd3bd";
    for (let i = 0; i < randInt(rng, 3, 5); i++) {
      ctx.save();
      ctx.translate(rand(rng, -w, w) * 0.3, rand(rng, -h, h) * 0.3);
      ctx.rotate(rng() * Math.PI);
      const l = u * rand(rng, 0.15, 0.3), t = u * 0.035;
      shadowOn(ctx, u, 0.4);
      ctx.fillStyle = bone;
      rr(ctx, -l / 2, -t / 2, l, t, t / 2);
      ctx.fill();
      for (const sx2 of [-1, 1]) for (const sy2 of [-1, 1]) {
        circle(ctx, sx2 * l / 2, sy2 * t / 2, t * 0.6);
        ctx.fill();
      }
      shadowOff(ctx);
      ctx.restore();
    }
    const sx = rand(rng, -w, w) * 0.15, sy = rand(rng, -h, h) * 0.15, r = u * 0.11;
    shadowOn(ctx, u, 0.5);
    ctx.fillStyle = lit(ctx, sx, sy, r, bone, 0.2);
    circle(ctx, sx, sy, r);
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = "#2a241c";
    circle(ctx, sx - r * 0.35, sy + r * 0.1, r * 0.22);
    ctx.fill();
    circle(ctx, sx + r * 0.35, sy + r * 0.1, r * 0.22);
    ctx.fill();
  },
  rubble(ctx, { w, h, u, rng, color }) {
    const base = color || "#7a746a";
    ctx.fillStyle = "rgba(90,85,78,0.35)";
    smoothBlob(ctx, blob(rng, Math.min(w, h) * 0.45, 9, 0.3));
    ctx.fill();
    for (let i = 0; i < randInt(rng, 10, 18); i++) {
      const x = rand(rng, -w, w) * 0.38, y = rand(rng, -h, h) * 0.38, s = u * rand(rng, 0.05, 0.16);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rng() * Math.PI);
      shadowOn(ctx, u, 0.5);
      const pts2 = blob(rng, s, 5, 0.35);
      polyFill(ctx, pts2);
      ctx.fillStyle = shade(base, rand(rng, -0.2, 0.15));
      ctx.fill();
      shadowOff(ctx);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      polyFill(ctx, [pts2[0], pts2[1], [0, 0]]);
      ctx.fill();
      ctx.restore();
    }
  },
  pit(ctx, { w, h, u, rng }) {
    const rx = w / 2 * 0.85, ry = h / 2 * 0.85;
    const pts2 = blob(rng, 1, 12, 0.08).map(([x, y]) => [x * rx, y * ry]);
    smoothBlob(ctx, pts2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(rx, ry));
    g.addColorStop(0, "#000000");
    g.addColorStop(0.65, "#0b0907");
    g.addColorStop(1, "#2a241e");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = u * 0.05;
    ctx.stroke();
    ctx.strokeStyle = "rgba(160,150,135,0.3)";
    ctx.lineWidth = u * 0.02;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.02, ry * 1.02, 0, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  },
  // ---- furniture
  table(ctx, { w, h, u, rng, color }) {
    const W = w * 0.92, H = h * 0.8;
    shadowOn(ctx, u);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.04);
    ctx.fillStyle = "#5a3d26";
    ctx.fill();
    shadowOff(ctx);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, color || "#86603e", { r: 0.04 });
    if (rng() < 0.6) {
      ctx.fillStyle = "#c9c1ae";
      circle(ctx, rand(rng, -W, W) * 0.25, rand(rng, -H, H) * 0.2, u * 0.07);
      ctx.fill();
      ctx.fillStyle = "#6b4a2c";
      circle(ctx, rand(rng, -W, W) * 0.25, rand(rng, -H, H) * 0.2, u * 0.05);
      ctx.fill();
    }
  },
  round_table(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2 * 0.8;
    const base = color || "#86603e";
    shadowOn(ctx, u);
    circle(ctx, 0, 0, R);
    ctx.fillStyle = base;
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R, base, 0.15);
    ctx.fill();
    ctx.save();
    circle(ctx, 0, 0, R);
    ctx.clip();
    ctx.strokeStyle = "rgba(40,24,12,0.45)";
    ctx.lineWidth = Math.max(0.8, u * 0.012);
    for (let x = -R; x < R; x += u * 0.2) line(ctx, x, -R, x, R);
    ctx.restore();
    circle(ctx, 0, 0, R);
    ctx.strokeStyle = "rgba(25,15,8,0.8)";
    ctx.lineWidth = u * 0.03;
    ctx.stroke();
  },
  chair(ctx, { w, h, u, rng, color }) {
    const S4 = Math.min(w, h) * 0.42;
    shadowOn(ctx, u, 0.7);
    woodRect(ctx, -S4 / 2, -S4 / 2, S4, S4, u, rng, color || "#7a5232", { planks: 3, r: 0.03 });
    shadowOff(ctx);
    woodRect(ctx, -S4 / 2, -S4 / 2 - S4 * 0.15, S4, S4 * 0.22, u, rng, shade(color || "#7a5232", -0.2), { planks: 1 });
  },
  bench(ctx, { w, h, u, rng, color }) {
    const W = w * 0.92, H = Math.min(h * 0.4, u * 0.38);
    shadowOn(ctx, u, 0.8);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.03);
    ctx.fillStyle = "#4a3220";
    ctx.fill();
    shadowOff(ctx);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, color || "#7f5736", { planks: 2 });
  },
  bed(ctx, { w, h, u, rng, color }) {
    const W = w * 0.86, H = h * 0.92;
    shadowOn(ctx, u);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, "#6a4529", { planks: 1, r: 0.04 });
    shadowOff(ctx);
    const blanket = color || pick(rng, ["#7a2e2e", "#2f4f7a", "#5a6b3a", "#6b4f7a"]);
    const inset = u * 0.06;
    rr(ctx, -W / 2 + inset, -H / 2 + H * 0.28, W - inset * 2, H * 0.68, u * 0.06);
    ctx.fillStyle = linGrad(ctx, 0, -H / 2, W * 0.2, H / 2, [[0, shade(blanket, 0.15)], [1, shade(blanket, -0.15)]]);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = u * 0.012;
    line(ctx, -W / 2 + inset, -H / 2 + H * 0.36, W / 2 - inset, -H / 2 + H * 0.36);
    rr(ctx, -W / 2 + inset * 1.5, -H / 2 + inset, W - inset * 3, H * 0.2, u * 0.08);
    ctx.fillStyle = lit(ctx, 0, -H / 2 + H * 0.1, W * 0.5, "#e8e2d4", 0.1);
    ctx.fill();
  },
  bookshelf(ctx, { w, h, u, rng, color }) {
    const W = w * 0.95, H = Math.min(h * 0.6, u * 0.55);
    shadowOn(ctx, u);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, color || "#5a3a22", { planks: 1 });
    shadowOff(ctx);
    let x = -W / 2 + u * 0.05;
    while (x < W / 2 - u * 0.08) {
      const bw = u * rand(rng, 0.05, 0.11);
      ctx.fillStyle = pick(rng, ["#7a2a22", "#2a4a6a", "#3a5a2a", "#6a5a2a", "#4a2a5a", "#8a6a3a", "#2a2a2a"]);
      ctx.fillRect(x, -H / 2 + u * 0.05, bw - 1, H - u * 0.1);
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.fillRect(x, -H / 2 + u * 0.05, bw * 0.3, H - u * 0.1);
      x += bw;
    }
  },
  chest(ctx, { w, h, u, rng, color }) {
    const W = Math.min(w * 0.7, u * 0.7), H = Math.min(h * 0.5, u * 0.45);
    shadowOn(ctx, u);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, color || "#7a4e2a", { planks: 3, r: 0.04 });
    shadowOff(ctx);
    ctx.fillStyle = "#3a3632";
    for (const x of [-W * 0.32, W * 0.32]) ctx.fillRect(x - u * 0.025, -H / 2, u * 0.05, H);
    ctx.fillStyle = "#c9a24a";
    rr(ctx, -u * 0.04, H / 2 - u * 0.09, u * 0.08, u * 0.08, u * 0.01);
    ctx.fill();
  },
  rug(ctx, { w, h, u, rng, color }) {
    const W = w * 0.95, H = h * 0.95;
    const base = color || pick(rng, ["#7a2a2a", "#2a3f6a", "#6a4a2a", "#4a2a5a"]);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.02);
    ctx.fillStyle = base;
    ctx.fill();
    const b = u * 0.12;
    ctx.strokeStyle = shade(base, 0.35);
    ctx.lineWidth = u * 0.04;
    rr(ctx, -W / 2 + b, -H / 2 + b, W - b * 2, H - b * 2, u * 0.02);
    ctx.stroke();
    ctx.strokeStyle = shade(base, -0.3);
    ctx.lineWidth = u * 0.025;
    rr(ctx, -W / 2 + b * 1.8, -H / 2 + b * 1.8, W - b * 3.6, H - b * 3.6, u * 0.02);
    ctx.stroke();
    ctx.fillStyle = shade(base, 0.25);
    ctx.beginPath();
    ctx.moveTo(0, -H * 0.25);
    ctx.lineTo(W * 0.22, 0);
    ctx.lineTo(0, H * 0.25);
    ctx.lineTo(-W * 0.22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = shade(base, 0.4);
    ctx.lineWidth = Math.max(0.6, u * 0.01);
    for (let x = -W / 2 + u * 0.04; x < W / 2; x += u * 0.06) {
      line(ctx, x, -H / 2, x, -H / 2 - u * 0.06);
      line(ctx, x, H / 2, x, H / 2 + u * 0.06);
    }
  },
  stands(ctx, { w, h, u, rng, color }) {
    const W = w, H = h;
    const rows = Math.max(2, Math.round(H / (u * 0.5)));
    shadowOn(ctx, u, 1.4);
    ctx.fillStyle = "#3a2818";
    ctx.fillRect(-W / 2, -H / 2, W, H);
    shadowOff(ctx);
    for (let i = 0; i < rows; i++) {
      const y = -H / 2 + i * H / rows;
      const k = 0.15 - i / rows * 0.3;
      woodRect(ctx, -W / 2, y, W, H / rows, u, rng, shade(color || "#7f5a38", k), { planks: 2 });
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(-W / 2, y + H / rows * 0.82, W, H / rows * 0.18);
    }
    ctx.strokeStyle = "#2a1c10";
    ctx.lineWidth = u * 0.04;
    ctx.strokeRect(-W / 2, -H / 2, W, H);
  },
  // ---- storage & work
  crate(ctx, { w, h, u, rng, color }) {
    const S4 = Math.min(w, h) * 0.78;
    shadowOn(ctx, u);
    rr(ctx, -S4 / 2, -S4 / 2, S4, S4, u * 0.02);
    ctx.fillStyle = "#5a3d22";
    ctx.fill();
    shadowOff(ctx);
    woodRect(ctx, -S4 / 2, -S4 / 2, S4, S4, u, rng, color || "#9a7448", { planks: 4, r: 0.02 });
    const f = S4 * 0.12;
    ctx.strokeStyle = shade(color || "#9a7448", -0.35);
    ctx.lineWidth = f * 0.8;
    ctx.strokeRect(-S4 / 2 + f * 0.4, -S4 / 2 + f * 0.4, S4 - f * 0.8, S4 - f * 0.8);
    line(ctx, -S4 / 2 + f, -S4 / 2 + f, S4 / 2 - f, S4 / 2 - f);
    ctx.strokeStyle = "rgba(255,230,190,0.15)";
    ctx.lineWidth = f * 0.25;
    line(ctx, -S4 / 2 + f, -S4 / 2 + f * 0.6, S4 / 2 - f, -S4 / 2 + f * 0.6);
  },
  barrel(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2 * 0.78;
    const base = color || "#8a5e36";
    shadowOn(ctx, u);
    circle(ctx, 0, 0, R);
    ctx.fillStyle = base;
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R, base, 0.2);
    ctx.fill();
    ctx.strokeStyle = "rgba(40,24,12,0.5)";
    ctx.lineWidth = Math.max(0.6, u * 0.01);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI;
      line(ctx, Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72, -Math.cos(a) * R * 0.72, -Math.sin(a) * R * 0.72);
    }
    ctx.strokeStyle = "#3b3530";
    ctx.lineWidth = u * 0.05;
    circle(ctx, 0, 0, R * 0.92);
    ctx.stroke();
    ctx.strokeStyle = "#5a524a";
    ctx.lineWidth = u * 0.03;
    circle(ctx, 0, 0, R * 0.72);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    circle(ctx, -R * 0.3, -R * 0.3, R * 0.25);
    ctx.fill();
  },
  sack(ctx, { w, h, u, rng, color }) {
    const n = randInt(rng, 1, 3);
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.translate(rand(rng, -w, w) * 0.18, rand(rng, -h, h) * 0.18);
      ctx.rotate(rng() * 6);
      const R = Math.min(w, h) * rand(rng, 0.22, 0.3);
      const base = color || pick(rng, ["#b49a6a", "#a68b5c", "#c2a878"]);
      shadowOn(ctx, u, 0.8);
      smoothBlob(ctx, blob(rng, R, 7, 0.15));
      ctx.fillStyle = base;
      ctx.fill();
      shadowOff(ctx);
      ctx.fillStyle = lit(ctx, 0, 0, R, base, 0.2);
      ctx.fill();
      ctx.fillStyle = shade(base, -0.3);
      circle(ctx, R * 0.55, 0, R * 0.18);
      ctx.fill();
      ctx.restore();
    }
  },
  hay(ctx, { w, h, u, rng }) {
    const W = w * 0.85, H = h * 0.62;
    shadowOn(ctx, u);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.06);
    ctx.fillStyle = "#c9a54a";
    ctx.fill();
    shadowOff(ctx);
    ctx.save();
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.06);
    ctx.clip();
    for (let i = 0; i < 120; i++) {
      ctx.strokeStyle = pick(rng, ["#a8852f", "#e2c46a", "#b8953c"]);
      ctx.lineWidth = Math.max(0.6, u * 8e-3);
      const x = rand(rng, -W, W) / 2, y = rand(rng, -H, H) / 2, a = rand(rng, -0.4, 0.4);
      line(ctx, x, y, x + Math.cos(a) * u * 0.15, y + Math.sin(a) * u * 0.15);
    }
    ctx.restore();
    ctx.strokeStyle = "#6a4a22";
    ctx.lineWidth = u * 0.025;
    line(ctx, -W * 0.22, -H / 2, -W * 0.22, H / 2);
    line(ctx, W * 0.22, -H / 2, W * 0.22, H / 2);
  },
  cart(ctx, { w, h, u, rng, color }) {
    const W = w * 0.62, H = h * 0.62;
    shadowOn(ctx, u);
    ctx.fillStyle = "#3a2a1a";
    for (const sx of [-1, 1]) {
      rr(ctx, sx * (W / 2 + u * 0.04) - u * 0.08, -u * 0.35, u * 0.16, u * 0.7, u * 0.05);
      ctx.fill();
    }
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, color || "#86603e", { planks: 4 });
    shadowOff(ctx);
    ctx.strokeStyle = "#4a3220";
    ctx.lineWidth = u * 0.06;
    ctx.strokeRect(-W / 2, -H / 2, W, H);
    ctx.lineWidth = u * 0.06;
    ctx.lineCap = "round";
    line(ctx, -W * 0.3, -H / 2, -W * 0.2, -h / 2 + u * 0.05);
    line(ctx, W * 0.3, -H / 2, W * 0.2, -h / 2 + u * 0.05);
  },
  anvil(ctx, { w, h, u }) {
    const s = Math.min(w, h);
    shadowOn(ctx, u);
    ctx.fillStyle = "#2c2d30";
    ctx.beginPath();
    ctx.moveTo(-s * 0.35, -s * 0.12);
    ctx.lineTo(s * 0.15, -s * 0.12);
    ctx.quadraticCurveTo(s * 0.42, -s * 0.08, s * 0.42, 0);
    ctx.quadraticCurveTo(s * 0.42, s * 0.08, s * 0.15, s * 0.12);
    ctx.lineTo(-s * 0.35, s * 0.12);
    ctx.closePath();
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(-s * 0.3, -s * 0.09, s * 0.42, s * 0.05);
    ctx.fillStyle = "#4a3220";
    ctx.fillRect(-s * 0.25, -s * 0.2, s * 0.35, s * 0.06);
  },
  forge(ctx, { w, h, u, rng }) {
    const W = w * 0.85, H = h * 0.85;
    shadowOn(ctx, u, 1.2);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.08);
    ctx.fillStyle = "#5a5550";
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, Math.max(W, H) / 2, "#6a645d", 0.15);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = u * 0.015;
    for (let y = -H / 2 + u * 0.2; y < H / 2; y += u * 0.2) line(ctx, -W / 2, y, W / 2, y);
    const r = Math.min(W, H) * 0.3;
    ctx.fillStyle = "#1a1210";
    circle(ctx, 0, 0, r);
    ctx.fill();
    for (let i = 0; i < 25; i++) {
      ctx.fillStyle = pick(rng, ["#ff6a10", "#ffa030", "#c03008", "#ffd060"]);
      circle(ctx, rand(rng, -r, r) * 0.7, rand(rng, -r, r) * 0.7, u * rand(rng, 0.03, 0.07));
      ctx.fill();
    }
    flame(ctx, 0, 0, r * 0.5, rng);
  },
  weapon_rack(ctx, { w, h, u, rng }) {
    const W = w * 0.9, H = Math.min(h * 0.35, u * 0.3);
    shadowOn(ctx, u);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, "#6a4529", { planks: 1 });
    shadowOff(ctx);
    const n = Math.max(2, Math.round(W / (u * 0.28)));
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + (i + 0.5) * W / n;
      ctx.save();
      ctx.translate(x, 0);
      ctx.rotate(rand(rng, -0.15, 0.15));
      const kind = randInt(rng, 0, 2);
      shadowOn(ctx, u, 0.5);
      ctx.fillStyle = "#4a3220";
      ctx.fillRect(-u * 0.015, -h * 0.42, u * 0.03, h * 0.84);
      shadowOff(ctx);
      ctx.fillStyle = "#b8bcc4";
      if (kind === 0) {
        polyFill(ctx, [[-u * 0.03, -h * 0.42], [u * 0.03, -h * 0.42], [0, -h * 0.5]]);
        ctx.fill();
        ctx.fillRect(-u * 0.025, -h * 0.42, u * 0.05, h * 0.3);
      } else if (kind === 1) {
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.4);
        ctx.quadraticCurveTo(u * 0.14, -h * 0.35, 0, -h * 0.22);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.5);
        ctx.lineTo(u * 0.04, -h * 0.4);
        ctx.lineTo(-u * 0.04, -h * 0.4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  },
  cage(ctx, { w, h, u }) {
    const W = w * 0.9, H = h * 0.9;
    shadowOn(ctx, u, 0.6);
    ctx.strokeStyle = "#2a2a2e";
    ctx.lineWidth = u * 0.06;
    ctx.strokeRect(-W / 2, -H / 2, W, H);
    shadowOff(ctx);
    ctx.lineWidth = u * 0.025;
    ctx.strokeStyle = "#3e3f44";
    for (let x = -W / 2; x <= W / 2 + 1; x += u * 0.18) line(ctx, x, -H / 2, x, H / 2);
    for (let y = -H / 2; y <= H / 2 + 1; y += H / 2) line(ctx, -W / 2, y, W / 2, y);
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = u * 0.01;
    for (let x = -W / 2; x <= W / 2 + 1; x += u * 0.18) line(ctx, x - u * 8e-3, -H / 2, x - u * 8e-3, H / 2);
  },
  tent(ctx, { w, h, u, rng, color }) {
    const W = w * 0.85, H = h * 0.85;
    const base = color || pick(rng, ["#c2ad84", "#8a6a4a", "#6a7a5a", "#9a5a4a"]);
    shadowOn(ctx, u, 1.6);
    ctx.fillStyle = base;
    ctx.fillRect(-W / 2, -H / 2, W, H);
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, -W / 2, 0, 0, 0, [[0, shade(base, 0.05)], [1, shade(base, 0.22)]]);
    ctx.fillRect(-W / 2, -H / 2, W / 2, H);
    ctx.fillStyle = linGrad(ctx, 0, 0, W / 2, 0, [[0, shade(base, -0.12)], [1, shade(base, -0.28)]]);
    ctx.fillRect(0, -H / 2, W / 2, H);
    ctx.strokeStyle = shade(base, -0.45);
    ctx.lineWidth = u * 0.03;
    line(ctx, 0, -H / 2, 0, H / 2);
    ctx.lineWidth = u * 0.012;
    ctx.strokeStyle = "rgba(0,0,0,0.2)";
    for (let y = -H / 2 + H / 5; y < H / 2; y += H / 5) {
      line(ctx, -W / 2, y, -u * 0.02, y);
      line(ctx, u * 0.02, y, W / 2, y);
    }
    ctx.strokeStyle = "rgba(220,210,190,0.6)";
    ctx.lineWidth = Math.max(0.6, u * 0.01);
    for (const [x, y] of [[-W / 2, -H / 2], [W / 2, -H / 2], [-W / 2, H / 2], [W / 2, H / 2]]) line(ctx, x, y, x * 1.15, y * 1.15);
  },
  // ---- structures
  pillar(ctx, { w, h, u, color }) {
    const s = Math.min(w, h);
    const base = color || "#8d867b";
    shadowOn(ctx, u, 1.2);
    ctx.fillStyle = shade(base, -0.15);
    ctx.fillRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.84);
    shadowOff(ctx);
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = u * 0.015;
    ctx.strokeRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.84);
    shadowOn(ctx, u, 0.6);
    circle(ctx, 0, 0, s * 0.33);
    ctx.fillStyle = base;
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, s * 0.33, base, 0.3);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = Math.max(0.6, u * 0.01);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      line(ctx, Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2, Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.32);
    }
    circle(ctx, 0, 0, s * 0.33);
    ctx.strokeStyle = "rgba(20,18,15,0.6)";
    ctx.lineWidth = u * 0.02;
    ctx.stroke();
  },
  statue(ctx, { w, h, u, rng, color }) {
    const S4 = Math.min(w, h);
    const base = color || "#a29d93";
    shadowOn(ctx, u);
    ctx.fillStyle = "#6e6a63";
    ctx.fillRect(-S4 * 0.44, -S4 * 0.44, S4 * 0.88, S4 * 0.88);
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, -S4 * 0.44, -S4 * 0.44, S4 * 0.44, S4 * 0.44, [[0, "#86817a"], [1, "#5c5852"]]);
    ctx.fillRect(-S4 * 0.44, -S4 * 0.44, S4 * 0.88, S4 * 0.88);
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = u * 0.015;
    ctx.strokeRect(-S4 * 0.44, -S4 * 0.44, S4 * 0.88, S4 * 0.88);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.strokeRect(-S4 * 0.36, -S4 * 0.36, S4 * 0.72, S4 * 0.72);
    shadowOn(ctx, u, 1);
    ctx.fillStyle = base;
    rr(ctx, -S4 * 0.27, -S4 * 0.1, S4 * 0.54, S4 * 0.2, S4 * 0.1);
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, 0, -S4 * 0.1, 0, S4 * 0.1, [[0, shade(base, 0.2)], [1, shade(base, -0.25)]]);
    rr(ctx, -S4 * 0.27, -S4 * 0.1, S4 * 0.54, S4 * 0.2, S4 * 0.1);
    ctx.fill();
    ctx.fillStyle = shade(base, -0.1);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * S4 * 0.2, S4 * 0.1, S4 * 0.06, S4 * 0.11, sx * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#cfd2d6";
    ctx.lineWidth = Math.max(1.5, u * 0.03);
    ctx.lineCap = "round";
    line(ctx, 0, S4 * 0.12, 0, S4 * 0.38);
    ctx.strokeStyle = shade(base, -0.3);
    ctx.lineWidth = Math.max(1.5, u * 0.035);
    line(ctx, -S4 * 0.08, S4 * 0.13, S4 * 0.08, S4 * 0.13);
    ctx.fillStyle = lit(ctx, 0, -S4 * 0.01, S4 * 0.1, shade(base, 0.1), 0.35);
    circle(ctx, 0, -S4 * 0.01, S4 * 0.1);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = u * 0.012;
    circle(ctx, 0, -S4 * 0.01, S4 * 0.1);
    ctx.stroke();
  },
  altar(ctx, { w, h, u, rng, color }) {
    const W = w * 0.9, H = h * 0.72;
    shadowOn(ctx, u);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.03);
    ctx.fillStyle = "#77716a";
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, -W / 2, -H / 2, W / 2, H / 2, [[0, "#9a948b"], [1, "#6e6962"]]);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = u * 0.02;
    ctx.stroke();
    const cloth = color || "#7a1f2a";
    ctx.fillStyle = cloth;
    ctx.fillRect(-W * 0.18, -H / 2 - u * 0.03, W * 0.36, H + u * 0.06);
    ctx.fillStyle = "rgba(230,190,90,0.8)";
    ctx.fillRect(-W * 0.18, -H / 2 - u * 0.03, W * 0.36, u * 0.025);
    ctx.fillRect(-W * 0.18, H / 2, W * 0.36, u * 0.025);
    for (const x of [-W * 0.36, W * 0.36]) {
      ctx.fillStyle = "#e8dfc8";
      circle(ctx, x, 0, u * 0.045);
      ctx.fill();
      flame(ctx, x, 0, u * 0.03, rng);
    }
  },
  coffin(ctx, { w, h, u, color }) {
    const W = w * 0.75, H = h * 0.9;
    const base = color || "#7d776e";
    const pts2 = [[-W * 0.4, -H / 2], [W * 0.4, -H / 2], [W / 2, -H * 0.2], [W * 0.38, H / 2], [-W * 0.38, H / 2], [-W / 2, -H * 0.2]];
    shadowOn(ctx, u);
    polyFill(ctx, pts2);
    ctx.fillStyle = base;
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, -W / 2, -H / 2, W / 2, H / 2, [[0, shade(base, 0.18)], [1, shade(base, -0.18)]]);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = u * 0.02;
    ctx.stroke();
    const inner = pts2.map(([x, y]) => [x * 0.78, y * 0.86]);
    polyFill(ctx, inner);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = u * 0.015;
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    line(ctx, 0, -H * 0.3, 0, H * 0.25);
    line(ctx, -W * 0.15, -H * 0.12, W * 0.15, -H * 0.12);
  },
  well(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2 * 0.72;
    shadowOn(ctx, u);
    circle(ctx, 0, 0, R);
    ctx.fillStyle = "#6d675f";
    ctx.fill();
    shadowOff(ctx);
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(0, 0, R, a0 + 0.03, a1 - 0.03);
      ctx.arc(0, 0, R * 0.68, a1 - 0.04, a0 + 0.04, true);
      ctx.closePath();
      ctx.fillStyle = shade("#8a8378", rand(rng, -0.15, 0.12));
      ctx.fill();
    }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.68);
    g.addColorStop(0, "#04080a");
    g.addColorStop(0.7, "#0f1a20");
    g.addColorStop(1, "#1d2a30");
    ctx.fillStyle = g;
    circle(ctx, 0, 0, R * 0.66);
    ctx.fill();
    shadowOn(ctx, u, 0.8);
    woodRect(ctx, -R * 1.15, -u * 0.06, R * 2.3, u * 0.12, u, rng, "#6a4529", { planks: 1 });
    shadowOff(ctx);
    ctx.fillStyle = "#5a3e26";
    circle(ctx, R * 0.25, 0, u * 0.09);
    ctx.fill();
    ctx.strokeStyle = "#3a3632";
    ctx.lineWidth = u * 0.015;
    ctx.stroke();
  },
  fountain(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2 * 0.9;
    shadowOn(ctx, u);
    circle(ctx, 0, 0, R);
    ctx.fillStyle = "#8a8378";
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R, "#9a9386", 0.2);
    ctx.fill();
    const g = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 0.85);
    g.addColorStop(0, "#4b8fa6");
    g.addColorStop(1, "#245668");
    ctx.fillStyle = g;
    circle(ctx, 0, 0, R * 0.84);
    ctx.fill();
    ctx.strokeStyle = "rgba(200,240,255,0.35)";
    ctx.lineWidth = u * 0.012;
    for (let r = R * 0.35; r < R * 0.8; r += R * 0.12) {
      circle(ctx, 0, 0, r + rand(rng, -2, 2));
      ctx.stroke();
    }
    shadowOn(ctx, u, 0.6);
    circle(ctx, 0, 0, R * 0.22);
    ctx.fillStyle = "#9a9386";
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R * 0.22, "#a8a194", 0.3);
    ctx.fill();
    ctx.fillStyle = "rgba(220,245,255,0.7)";
    circle(ctx, 0, 0, R * 0.08);
    ctx.fill();
  },
  // Steps seen from above, descending towards +y (variant 1: rising towards +y).
  // Each tread is a row of stone blocks with staggered joints; the front edge of every
  // step catches the light, the step below sits in its shadow, and the flight darkens
  // as it goes down. Stone cheek walls on both sides.
  stairs(ctx, { w, h, u, rng, color, variant }) {
    const W = w * 0.98, H = h * 0.98;
    const base = color || "#8c857b";
    const n = Math.max(3, Math.round(H / (u * 0.5)));
    const stepH = H / n;
    const cheek = Math.min(W * 0.1, u * 0.14);
    const sw = W - cheek * 2;
    ctx.save();
    if (variant === 1) ctx.scale(1, -1);
    for (let i = 0; i < n; i++) {
      const depth = i / Math.max(1, n - 1);
      const y = -H / 2 + i * stepH;
      const blocks = sw > u * 1.5 ? 3 : 2;
      const cuts = [];
      let acc = 0;
      for (let b = 0; b < blocks; b++) {
        const wb = sw / blocks * (0.75 + rng() * 0.5);
        cuts.push(wb);
        acc += wb;
      }
      let x = -sw / 2;
      cuts.forEach((wb, b) => {
        const bw = wb / acc * sw;
        ctx.fillStyle = shade(base, 0.1 - depth * 0.28 + (rng() - 0.5) * 0.06);
        ctx.fillRect(x, y, bw + 0.5, stepH + 0.5);
        for (let k = 0; k < 5; k++) {
          const bx = x + rng() * bw, by = y + rng() * stepH, br = u * (0.05 + rng() * 0.1);
          const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
          const dark2 = rng() < 0.5;
          g.addColorStop(0, dark2 ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.08)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(bx - br, by - br, br * 2, br * 2);
        }
        for (let k = 0; k < 18; k++) {
          ctx.fillStyle = rng() < 0.6 ? `rgba(0,0,0,${0.06 + rng() * 0.1})` : `rgba(255,255,255,${0.04 + rng() * 0.08})`;
          ctx.fillRect(x + rng() * bw, y + rng() * stepH, u * (0.01 + rng() * 0.02), u * (0.01 + rng() * 0.02));
        }
        if (rng() < 0.3) {
          ctx.strokeStyle = "rgba(0,0,0,0.25)";
          ctx.lineWidth = Math.max(0.6, u * 8e-3);
          ctx.beginPath();
          let cx = x + bw * (0.2 + rng() * 0.6), cy = y + stepH * 0.15;
          ctx.moveTo(cx, cy);
          for (let k = 0; k < 3; k++) {
            cx += (rng() - 0.5) * u * 0.1;
            cy += stepH * 0.22;
            ctx.lineTo(cx, cy);
          }
          ctx.stroke();
        }
        if (b < blocks - 1) {
          ctx.fillStyle = "rgba(0,0,0,0.35)";
          ctx.fillRect(x + bw - u * 0.012, y, u * 0.024, stepH);
        }
        x += bw;
      });
      const wear = ctx.createRadialGradient(0, y + stepH * 0.55, 0, 0, y + stepH * 0.55, sw * 0.4);
      wear.addColorStop(0, "rgba(255,255,255,0.08)");
      wear.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = wear;
      ctx.fillRect(-sw / 2, y, sw, stepH);
      if (i > 0) {
        const g = ctx.createLinearGradient(0, y, 0, y + stepH * 0.6);
        g.addColorStop(0, "rgba(0,0,0,0.38)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(-sw / 2, y, sw, stepH * 0.6);
      }
      const ng = ctx.createLinearGradient(0, y + stepH * 0.72, 0, y + stepH);
      ng.addColorStop(0, "rgba(255,255,255,0)");
      ng.addColorStop(0.75, "rgba(255,255,255,0.2)");
      ng.addColorStop(1, "rgba(255,255,255,0.05)");
      ctx.fillStyle = ng;
      ctx.fillRect(-sw / 2, y + stepH * 0.72, sw, stepH * 0.28);
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.fillRect(-sw / 2, y + stepH - u * 0.018, sw, u * 0.018);
    }
    const dark = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
    dark.addColorStop(0, "rgba(255,255,255,0.05)");
    dark.addColorStop(1, "rgba(0,0,0,0.42)");
    ctx.fillStyle = dark;
    ctx.fillRect(-sw / 2, -H / 2, sw, H);
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? -W / 2 : W / 2 - cheek;
      ctx.fillStyle = shade(base, -0.02);
      ctx.fillRect(x0, -H / 2, cheek, H);
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      for (let y = -H / 2 + u * (0.45 + rng() * 0.2); y < H / 2; y += u * (0.6 + rng() * 0.3)) ctx.fillRect(x0, y, cheek, u * 0.018);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(x0, -H / 2, cheek * 0.25, H);
      const sx = side < 0 ? -W / 2 + cheek : W / 2 - cheek;
      const g = ctx.createLinearGradient(sx, 0, sx - side * cheek * 0.9, 0);
      g.addColorStop(0, "rgba(0,0,0,0.4)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(side < 0 ? sx : sx - cheek * 0.9, -H / 2, cheek * 0.9, H);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = u * 0.02;
    ctx.strokeRect(-W / 2, -H / 2, W, H);
    ctx.restore();
  },
  trapdoor(ctx, { w, h, u, rng }) {
    const S4 = Math.min(w, h) * 0.8;
    woodRect(ctx, -S4 / 2, -S4 / 2, S4, S4, u, rng, "#6e4a2c", { planks: 4 });
    ctx.strokeStyle = "#2e2a26";
    ctx.lineWidth = u * 0.04;
    ctx.strokeRect(-S4 / 2, -S4 / 2, S4, S4);
    ctx.strokeStyle = "#4a4540";
    ctx.lineWidth = u * 0.02;
    circle(ctx, S4 * 0.25, 0, S4 * 0.1);
    ctx.stroke();
  },
  grate(ctx, { w, h, u }) {
    const S4 = Math.min(w, h) * 0.8;
    ctx.fillStyle = "#0a0908";
    ctx.fillRect(-S4 / 2, -S4 / 2, S4, S4);
    ctx.strokeStyle = "#45464a";
    ctx.lineWidth = u * 0.04;
    for (let x = -S4 / 2; x <= S4 / 2 + 1; x += S4 / 5) line(ctx, x, -S4 / 2, x, S4 / 2);
    for (let y = -S4 / 2; y <= S4 / 2 + 1; y += S4 / 5) line(ctx, -S4 / 2, y, S4 / 2, y);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = u * 0.012;
    for (let x = -S4 / 2; x <= S4 / 2 + 1; x += S4 / 5) line(ctx, x - u * 0.012, -S4 / 2, x - u * 0.012, S4 / 2);
  },
  banner(ctx, { w, h, u, rng, color }) {
    const base = color || "#8a1f24";
    shadowOn(ctx, u, 0.8);
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.moveTo(-w * 0.32, -h * 0.05);
    ctx.lineTo(w * 0.32, -h * 0.05);
    ctx.lineTo(w * 0.32, h * 0.38);
    ctx.lineTo(0, h * 0.28);
    ctx.lineTo(-w * 0.32, h * 0.38);
    ctx.closePath();
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = "rgba(230,190,90,0.85)";
    circle(ctx, 0, h * 0.14, u * 0.08);
    ctx.fill();
    ctx.fillStyle = "#4a3220";
    rr(ctx, -w * 0.4, -h * 0.1, w * 0.8, u * 0.06, u * 0.03);
    ctx.fill();
    ctx.fillStyle = "#3a3632";
    circle(ctx, 0, -h * 0.07, u * 0.06);
    ctx.fill();
  },
  // ---- lights
  torch(ctx, { w, h, u, rng }) {
    ctx.fillStyle = "#2e2c2a";
    rr(ctx, -u * 0.06, -u * 0.18, u * 0.12, u * 0.3, u * 0.02);
    ctx.fill();
    ctx.fillStyle = "#5a3c22";
    circle(ctx, 0, -u * 0.02, u * 0.06);
    ctx.fill();
    flame(ctx, 0, -u * 0.04, u * 0.1, rng);
  },
  brazier(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2 * 0.6;
    shadowOn(ctx, u);
    ctx.fillStyle = "#2a2826";
    circle(ctx, 0, 0, R);
    ctx.fill();
    shadowOff(ctx);
    ctx.strokeStyle = "#4a4642";
    ctx.lineWidth = u * 0.04;
    circle(ctx, 0, 0, R * 0.9);
    ctx.stroke();
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = pick(rng, ["#ff6a10", "#ffa030", "#a02a08", "#ffd060"]);
      circle(ctx, rand(rng, -R, R) * 0.55, rand(rng, -R, R) * 0.55, u * rand(rng, 0.03, 0.06));
      ctx.fill();
    }
    flame(ctx, 0, 0, R * 0.55, rng);
  },
  campfire(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2 * 0.62;
    ctx.fillStyle = "rgba(20,15,10,0.6)";
    circle(ctx, 0, 0, R * 0.95);
    ctx.fill();
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rand(rng, -0.1, 0.1);
      ctx.save();
      ctx.translate(Math.cos(a) * R, Math.sin(a) * R);
      PROP_DRAW.boulder(ctx, { w: u * 0.2, h: u * 0.17, u: u * 0.5, rng, color: "#77716a" });
      ctx.restore();
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI + rand(rng, -0.2, 0.2);
      ctx.strokeStyle = "#3a2516";
      ctx.lineWidth = u * 0.07;
      line(ctx, Math.cos(a) * R * 0.65, Math.sin(a) * R * 0.65, -Math.cos(a) * R * 0.65, -Math.sin(a) * R * 0.65);
    }
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = pick(rng, ["#ff6a10", "#ffb030", "#c03008"]);
      circle(ctx, rand(rng, -R, R) * 0.4, rand(rng, -R, R) * 0.4, u * rand(rng, 0.02, 0.05));
      ctx.fill();
    }
    flame(ctx, 0, 0, R * 0.5, rng);
  },
  lantern(ctx, { w, h, u, rng }) {
    shadowOn(ctx, u, 0.8);
    ctx.fillStyle = "#2c2a28";
    circle(ctx, 0, 0, u * 0.1);
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = "#3a3632";
    rr(ctx, -u * 0.09, -u * 0.09, u * 0.18, u * 0.18, u * 0.03);
    ctx.fill();
    ctx.fillStyle = "#ffd27a";
    rr(ctx, -u * 0.055, -u * 0.055, u * 0.11, u * 0.11, u * 0.02);
    ctx.fill();
    flame(ctx, 0, 0, u * 0.06, rng);
  },
  candles(ctx, { w, h, u, rng }) {
    const n = randInt(rng, 3, 6);
    for (let i = 0; i < n; i++) {
      const x = rand(rng, -w, w) * 0.22, y = rand(rng, -h, h) * 0.22, r = u * rand(rng, 0.03, 0.05);
      shadowOn(ctx, u, 0.4);
      ctx.fillStyle = "#e8dfc8";
      circle(ctx, x, y, r);
      ctx.fill();
      shadowOff(ctx);
      flame(ctx, x, y, r * 0.6, rng);
    }
  },
  // ---- ships
  mast(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) * 0.22;
    ctx.strokeStyle = "rgba(60,45,30,0.7)";
    ctx.lineWidth = Math.max(0.8, u * 0.015);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.3;
      line(ctx, 0, 0, Math.cos(a) * w * 0.48, Math.sin(a) * h * 0.48);
    }
    shadowOn(ctx, u, 1.4);
    circle(ctx, 0, 0, R);
    ctx.fillStyle = "#6a4529";
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R, "#8a6040", 0.25);
    ctx.fill();
    ctx.strokeStyle = "#3a3632";
    ctx.lineWidth = u * 0.03;
    circle(ctx, 0, 0, R * 0.95);
    ctx.stroke();
  },
  ship_wheel(ctx, { w, h, u }) {
    const R = Math.min(w, h) * 0.36;
    shadowOn(ctx, u, 0.8);
    ctx.strokeStyle = "#6a4529";
    ctx.lineWidth = u * 0.05;
    circle(ctx, 0, 0, R * 0.75);
    ctx.stroke();
    shadowOff(ctx);
    ctx.lineCap = "round";
    ctx.lineWidth = u * 0.035;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      line(ctx, 0, 0, Math.cos(a) * R, Math.sin(a) * R);
    }
    ctx.fillStyle = "#8a6040";
    circle(ctx, 0, 0, R * 0.2);
    ctx.fill();
  },
  rope(ctx, { w, h, u }) {
    const R = Math.min(w, h) * 0.32;
    shadowOn(ctx, u, 0.6);
    ctx.fillStyle = "#a98a5a";
    circle(ctx, 0, 0, R);
    ctx.fill();
    shadowOff(ctx);
    ctx.strokeStyle = "#7a6038";
    ctx.lineWidth = Math.max(0.8, u * 0.014);
    ctx.beginPath();
    for (let t = 0; t < Math.PI * 10; t += 0.1) {
      const r = t / (Math.PI * 10) * R;
      const x = Math.cos(t) * r, y = Math.sin(t) * r;
      t ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  },
  rowboat(ctx, { w, h, u, rng, color }) {
    const W = w * 0.8, H = h * 0.95;
    const hull = (k) => {
      ctx.beginPath();
      ctx.moveTo(0, -H / 2 * k);
      ctx.quadraticCurveTo(W / 2 * k, -H * 0.2 * k, W / 2 * k, H * 0.2 * k);
      ctx.quadraticCurveTo(W * 0.4 * k, H / 2 * k, 0, H / 2 * k);
      ctx.quadraticCurveTo(-W * 0.4 * k, H / 2 * k, -W / 2 * k, H * 0.2 * k);
      ctx.quadraticCurveTo(-W / 2 * k, -H * 0.2 * k, 0, -H / 2 * k);
      ctx.closePath();
    };
    shadowOn(ctx, u, 1.2);
    hull(1);
    ctx.fillStyle = "#4a3220";
    ctx.fill();
    shadowOff(ctx);
    hull(0.86);
    ctx.fillStyle = color || "#8a6040";
    ctx.fill();
    ctx.save();
    hull(0.86);
    ctx.clip();
    ctx.strokeStyle = "rgba(40,24,12,0.5)";
    ctx.lineWidth = u * 0.012;
    for (let x = -W / 2; x < W / 2; x += u * 0.12) line(ctx, x, -H / 2, x, H / 2);
    ctx.restore();
    for (const y of [-H * 0.12, H * 0.18]) woodRect(ctx, -W * 0.4, y, W * 0.8, u * 0.12, u, rng, "#6a4529", { planks: 1 });
  },
  // an asset whose picture isn't available here (another browser, or the command line)
  asset(ctx, { w, h, u, o }) {
    ctx.save();
    ctx.fillStyle = "rgba(120,90,200,0.18)";
    ctx.strokeStyle = "rgba(200,180,255,0.9)";
    ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.setLineDash([u * 0.12, u * 0.08]);
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    const name = String(o?.asset || "asset").split(/[\\/]/).pop().replace(/\.(png|webp|jpe?g)$/i, "");
    const size = Math.max(7, Math.min(u * 0.22, w * 1.6 / Math.max(4, name.length)));
    ctx.font = `${size}px sans-serif`;
    ctx.fillStyle = "#efe8ff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name.length > 28 ? name.slice(0, 27) + "\u2026" : name, 0, 0, w * 0.95);
    ctx.restore();
  }
};
var ASSET_IMAGES = /* @__PURE__ */ new Map();
var keyOf = (ref) => String(ref || "").split(/[\\/]/).pop().replace(/\.(png|webp|jpe?g)$/i, "").trim().toLowerCase();
function assetImage(ref) {
  return ref ? ASSET_IMAGES.get(keyOf(ref)) || null : null;
}
function drawAssetImage(ctx, o, u, a) {
  ctx.save();
  ctx.translate(o.x * u, o.y * u);
  if (o.rotation) ctx.rotate(o.rotation * Math.PI / 180);
  if (o.flip) ctx.scale(-1, 1);
  const w = o.w * u, h = o.h * u;
  ctx.imageSmoothingEnabled = true;
  try {
    ctx.imageSmoothingQuality = "high";
  } catch {
  }
  if (o.opacity != null) ctx.globalAlpha = o.opacity;
  ctx.drawImage(a.img, -w / 2, -h / 2, w, h);
  ctx.restore();
}
function drawProp(ctx, o, u, rng) {
  const a = o.asset ? assetImage(o.asset) : null;
  if (a) return drawAssetImage(ctx, o, u, a);
  const fn = PROP_DRAW[o.type];
  if (!fn) return;
  ctx.save();
  ctx.translate(o.x * u, o.y * u);
  if (o.rotation) ctx.rotate(o.rotation * Math.PI / 180);
  fn(ctx, { w: o.w * u, h: o.h * u, u, rng, color: o.color, variant: o.variant, o });
  ctx.restore();
}

// src/render.js
var FONT = '"DejaVu Sans", "Segoe UI", Roboto, system-ui, sans-serif';
var WATERY = /* @__PURE__ */ new Set(["water", "deepwater", "marsh"]);
function collectLights(map2) {
  const out2 = [];
  for (const l of map2.lights) out2.push({ x: l.x, y: l.y, radius: l.radius, color: l.color, id: l.id, fogLight: l.fogLight });
  for (const o of map2.objects) {
    const def = PROPS[o.type];
    if (o.light === false) continue;
    const radius = typeof o.light === "number" ? o.light : def.light;
    if (!radius) continue;
    out2.push({ x: o.x, y: o.y, radius, color: o.lightColor || def.lightColor || "#ffc070", id: o.id, fogLight: o.fogLight });
  }
  return out2;
}
async function renderMap(input, env, opts = {}) {
  const map2 = normalize(input).map;
  const s = Math.max(4, Math.round(opts.ppc || 150));
  const gm2 = !!opts.gm, grid2 = !!opts.grid;
  const tick = env.yield || (() => Promise.resolve());
  const progress = opts.onProgress || (() => {
  });
  const W = map2.width * s, H = map2.height * s;
  const main = env.createCanvas(W, H);
  const ctx = main.getContext("2d");
  const layer = env.createCanvas(W, H);
  const lctx = layer.getContext("2d");
  const mp = Math.min(10, s);
  const MW = map2.width * mp, MH = map2.height * mp;
  const mask = env.createCanvas(MW, MH);
  const mctx = mask.getContext("2d");
  const fx = env.createCanvas(MW, MH);
  const fctx = fx.getContext("2d");
  const k = s / mp;
  const seed = map2.seed;
  const texCache = /* @__PURE__ */ new Map();
  const texPattern = (c, f) => {
    const a = assetImage(f.tex);
    const sq = f.scale || a.fw || 4;
    const key = `${f.tex}|${sq}`;
    let t = texCache.get(key);
    if (!t) {
      const tw = Math.max(2, Math.round(sq * s)), th = Math.max(2, Math.round(sq * s * (a.img.height / a.img.width)));
      t = env.createCanvas(tw, th);
      const tc = t.getContext("2d");
      tc.imageSmoothingEnabled = true;
      try {
        tc.imageSmoothingQuality = "high";
      } catch {
      }
      tc.drawImage(a.img, 0, 0, tw, th);
      texCache.set(key, t);
    }
    return c.createPattern(t, "repeat");
  };
  const photo = map2.textures !== "painted";
  if (photo) await loadPhotos(env);
  const pattern = (c, mat) => typeof mat === "object" ? texPattern(c, mat) : c.createPattern(getTexture(env, mat, s, seed, photo), "repeat");
  const fillFor = (el, mat, tex = el.texture, scale = el.textureScale) => tex && assetImage(tex) ? { tex, scale } : mat;
  progress("ground", 0.05);
  ctx.fillStyle = pattern(ctx, fillFor(map2, map2.base, map2.baseTexture, map2.baseTextureScale));
  ctx.fillRect(0, 0, W, H);
  await tick();
  const fillRotated = (mat, angle, b) => {
    const cx = (b.x0 + b.x1) / 2 * s, cy = (b.y0 + b.y1) / 2 * s;
    const R = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) * s;
    ctx.translate(cx, cy);
    ctx.rotate(angle * Math.PI / 180);
    ctx.fillStyle = pattern(ctx, mat);
    ctx.fillRect(-R, -R, R * 2, R * 2);
  };
  const paintHard = (shape, mat, poly2 = null, fill = mat) => {
    ctx.save();
    if (shape.angle && shape.shape !== "path") {
      traceShape(ctx, shape, s, 0, 0, poly2);
      ctx.save();
      ctx.clip();
      fillRotated(fill, shape.angle, shapeBounds(shape));
      ctx.restore();
      traceShape(ctx, shape, s, 0, 0, poly2);
      ctx.strokeStyle = "rgba(20,16,12,0.35)";
      ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.stroke();
    } else if (shape.shape === "path") {
      traceShape(ctx, shape, s);
      ctx.lineWidth = shape.width * s;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = pattern(ctx, fill);
      ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,0.0)";
    } else {
      traceShape(ctx, shape, s, 0, 0, poly2);
      ctx.fillStyle = pattern(ctx, fill);
      ctx.fill();
      ctx.strokeStyle = "rgba(20,16,12,0.35)";
      ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.stroke();
    }
    ctx.restore();
  };
  const paintSoft = (shape, mat, edge, key, poly2 = null, fill = mat) => {
    const b = shapeBounds(shape);
    const pad = 1.6;
    const x0 = Math.max(0, Math.floor((b.x0 - pad) * mp)), y0 = Math.max(0, Math.floor((b.y0 - pad) * mp));
    const x1 = Math.min(MW, Math.ceil((b.x1 + pad) * mp)), y1 = Math.min(MH, Math.ceil((b.y1 + pad) * mp));
    const mw = x1 - x0, mh = y1 - y0;
    if (mw <= 0 || mh <= 0) return;
    mctx.clearRect(0, 0, MW, MH);
    mctx.save();
    mctx.fillStyle = "#fff";
    mctx.strokeStyle = "#fff";
    if (shape.shape === "path") {
      traceShape(mctx, shape, mp);
      mctx.lineWidth = shape.width * mp;
      mctx.lineCap = "round";
      mctx.lineJoin = "round";
      mctx.stroke();
    } else {
      traceShape(mctx, shape, mp, 0, 0, poly2);
      mctx.fill();
    }
    mctx.restore();
    const img = mctx.getImageData(x0, y0, mw, mh);
    const A = new Float32Array(mw * mh);
    for (let i = 0; i < A.length; i++) A[i] = img.data[i * 4 + 3] / 255;
    blurField(A, mw, mh, Math.max(1, mp * 0.28), 2);
    const rough = edge === "rough";
    const n = makeFbm(rngFor(seed, key, "edge"), { octaves: 3 });
    const freq = 1.6 / mp;
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
      const i = y * mw + x;
      const v = A[i] + (rough ? (n((x + x0) * freq, (y + y0) * freq) - 0.5) * 0.75 : 0);
      A[i] = rough ? smoothstep(0.42, 0.58, v) : smoothstep(0.15, 0.85, v);
    }
    for (let i = 0; i < A.length; i++) {
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255;
      img.data[i * 4 + 3] = A[i] * 255;
    }
    mctx.putImageData(img, x0, y0);
    const bx = x0 * k, by = y0 * k, bw = mw * k, bh = mh * k;
    lctx.save();
    lctx.clearRect(bx, by, bw, bh);
    lctx.fillStyle = pattern(lctx, fill);
    lctx.fillRect(bx, by, bw, bh);
    lctx.globalCompositeOperation = "destination-in";
    lctx.imageSmoothingEnabled = true;
    try {
      lctx.imageSmoothingQuality = "high";
    } catch {
    }
    lctx.drawImage(mask, x0, y0, mw, mh, bx, by, bw, bh);
    lctx.restore();
    const B = Float32Array.from(A);
    blurField(B, mw, mh, Math.max(1, mp * 0.55), 2);
    const field = (fn, rgb, alpha, gco = "source-over") => {
      const im = fctx.createImageData(mw, mh);
      for (let i = 0; i < A.length; i++) {
        const v = clamp(fn(A[i], B[i])) * alpha;
        im.data[i * 4] = rgb[0];
        im.data[i * 4 + 1] = rgb[1];
        im.data[i * 4 + 2] = rgb[2];
        im.data[i * 4 + 3] = v * 255;
      }
      fctx.clearRect(0, 0, MW, MH);
      fctx.putImageData(im, x0, y0);
      ctx.save();
      ctx.globalCompositeOperation = gco;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fx, x0, y0, mw, mh, bx, by, bw, bh);
      ctx.restore();
    };
    if (WATERY.has(mat) || mat === "ice") field((a, b2) => (b2 - a) * 3, [28, 22, 15], 0.5);
    if (mat === "lava") field((a, b2) => (b2 - a) * 3, [255, 110, 25], 0.55, "lighter");
    if (mat === "rock") field((a, b2) => (b2 - a) * 3, [0, 0, 0], 0.55);
    ctx.drawImage(layer, bx, by, bw, bh, bx, by, bw, bh);
    if (mat === "water" || mat === "marsh") {
      field((a, b2) => a * smoothstep(0.55, 1, b2), [10, 40, 60], 0.3);
      field((a, b2) => (a - b2) * 3.2 * a, [225, 240, 245], 0.45);
    }
    if (mat === "deepwater") {
      field((a, b2) => a * smoothstep(0.4, 1, b2), [3, 15, 25], 0.45);
      field((a, b2) => (a - b2) * 3 * a, [190, 220, 235], 0.3);
    }
    if (mat === "lava") field((a, b2) => (a - b2) * 3 * a, [20, 8, 4], 0.55);
    if (mat === "rock") field((a, b2) => (a - b2) * 3 * a, [150, 140, 125], 0.3);
  };
  const paintRegion = (shape, mat, edge, key, poly2) => {
    edge = edge || MATERIALS[mat]?.edge || "rough";
    const fill = fillFor(shape, mat);
    if (edge === "hard") paintHard(shape, mat, poly2, fill);
    else paintSoft(shape, mat, edge, key, poly2, fill);
  };
  const roomPolys = /* @__PURE__ */ new Map();
  for (const r of map2.rooms) roomPolys.set(r.id, roomPolygon(r, map2));
  const isOver = (t) => {
    if (t.layer === "over") return true;
    if (t.layer === "under") return false;
    const b = shapeBounds(t);
    const c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
    for (const poly2 of roomPolys.values()) if (pointInPoly(c, poly2)) return true;
    return false;
  };
  const under = map2.terrain.filter((t) => !isOver(t)), over = map2.terrain.filter(isOver);
  for (let i = 0; i < under.length; i++) {
    const t = under[i];
    paintRegion(t, t.material, t.edge, t.id);
    if (i % 3 === 2) {
      progress("terrain", 0.05 + 0.25 * (i / map2.terrain.length));
      await tick();
    }
  }
  for (const r of map2.rooms) {
    const poly2 = roomPolys.get(r.id);
    const organicNoWall = (r.wall === "none" || !WALLS[r.wall]?.thickness) && MATERIALS[r.floor].edge === "rough";
    const rfill = fillFor(r, r.floor);
    if (organicNoWall) paintSoft(r, r.floor, "rough", r.id, poly2, rfill);
    else {
      ctx.save();
      ctx.beginPath();
      tracePoly(ctx, poly2, s);
      if (r.angle) {
        ctx.clip();
        fillRotated(rfill, r.angle, shapeBounds(r));
      } else {
        ctx.fillStyle = pattern(ctx, rfill);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  for (const t of over) paintRegion(t, t.material, t.edge, t.id);
  progress("floors", 0.4);
  await tick();
  {
    const vp = 4, vw = map2.width * vp, vh = map2.height * vp;
    const vc = env.createCanvas(vw, vh);
    const vctx = vc.getContext("2d");
    const img = vctx.createImageData(vw, vh);
    const n1 = makeFbm(rngFor(seed, "var1"), { octaves: 4 });
    const n2 = makeFbm(rngFor(seed, "var2"), { octaves: 3 });
    for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) {
      const i = (y * vw + x) * 4;
      const v = 128 + (n1(x / vp / 6, y / vp / 6) - 0.5) * 150 + (n2(x / vp / 1.8, y / vp / 1.8) - 0.5) * 60;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    vctx.putImageData(img, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = 0.55;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(vc, 0, 0, W, H);
    ctx.restore();
  }
  const placeholders = opts.placeholders !== false;
  const objs = map2.objects.filter((o) => placeholders || o.type !== "asset" || assetImage(o.asset)).map((o, i) => ({ o, i, layer: o.layer || PROPS[o.type]?.layer || "object" }));
  const drawObjs = (layerName) => {
    const list = objs.filter((e) => e.layer === layerName).sort((a, b) => a.o.y - b.o.y || a.i - b.i);
    for (const { o } of list) drawProp(ctx, o, s, rngFor(seed, "prop", o.id, o.type, o.variant ?? 0));
  };
  drawObjs("floor");
  progress("walls", 0.55);
  await tick();
  const walls = renderWalls(map2);
  drawWallShadows(ctx, walls, s, W, H);
  for (const w of walls) drawWall(ctx, w, s, rngFor(seed, "wall", w.material, w.points[0].join(",")));
  for (const d of map2.doors) drawDoor(ctx, d, doorHost(map2, d) || "stone", s, rngFor(seed, "door", d.id));
  progress("objects", 0.7);
  await tick();
  drawObjs("object");
  drawObjs("canopy");
  progress("lighting", 0.85);
  await tick();
  drawLighting(ctx, layer, map2, s, W, H);
  {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (grid2) {
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.lineWidth = Math.max(1, s * 0.01);
    ctx.beginPath();
    for (let x = 0; x <= map2.width; x++) {
      ctx.moveTo(x * s, 0);
      ctx.lineTo(x * s, H);
    }
    for (let y = 0; y <= map2.height; y++) {
      ctx.moveTo(0, y * s);
      ctx.lineTo(W, y * s);
    }
    ctx.stroke();
    ctx.restore();
  }
  if (gm2) drawGmOverlay(ctx, map2, s);
  progress("done", 1);
  return main;
}
function wallTrace(ctx, w, s, dx = 0) {
  ctx.beginPath();
  w.points.forEach(([x, y], i) => i ? ctx.lineTo(x * s + dx, y * s) : ctx.moveTo(x * s + dx, y * s));
  if (w.closed) ctx.closePath();
}
function drawWallShadows(ctx, walls, s, W, H) {
  const BIG = W + H + 2e3;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const w of walls) {
    const def = WALLS[w.material];
    if (!def || !def.thickness) continue;
    const light = w.material === "fence" || w.material === "iron";
    ctx.shadowColor = light ? "rgba(0,0,0,0.35)" : "rgba(0,0,0,0.75)";
    ctx.shadowBlur = s * (light ? 0.1 : 0.32);
    ctx.shadowOffsetX = BIG + s * 0.05;
    ctx.shadowOffsetY = s * 0.08;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = def.thickness * s * (light ? 1 : 1.25);
    wallTrace(ctx, w, s, -BIG);
    ctx.stroke();
  }
  ctx.restore();
}
var WALL_STYLE = {
  stone: { base: "#6c675f", edge: "#1b1916", blocks: ["#77716a", "#6a655d", "#817a70", "#5f5a53", "#736d64"], len: [0.32, 0.6], rows: 1 },
  brick: { base: "#7a3f2c", edge: "#22130d", blocks: ["#8a4a34", "#7c412d", "#934f37", "#713a28"], len: [0.18, 0.26], rows: 2 },
  ruin: { base: "#67625a", edge: "#1b1916", blocks: ["#726c64", "#655f58", "#7b746a", "#5c5750"], len: [0.25, 0.55], rows: 1, broken: true },
  wood: { base: "#6e4a2c", edge: "#20140b" }
};
function drawWall(ctx, w, s, rng) {
  const def = WALLS[w.material];
  if (!def || !def.thickness) return;
  const t = def.thickness * s;
  const ps = w.closed ? [...w.points, w.points[0]] : w.points;
  ctx.save();
  ctx.lineJoin = "miter";
  ctx.miterLimit = 3;
  ctx.lineCap = w.closed ? "butt" : "square";
  switch (w.material) {
    case "stone":
    case "brick":
    case "ruin": {
      const st = WALL_STYLE[w.material];
      wallTrace(ctx, w, s);
      ctx.strokeStyle = st.edge;
      ctx.lineWidth = t + Math.max(2, s * 0.035);
      ctx.stroke();
      wallTrace(ctx, w, s);
      ctx.strokeStyle = st.base;
      ctx.lineWidth = t;
      ctx.stroke();
      for (let i = 0; i < ps.length - 1; i++) masonry(ctx, ps[i], ps[i + 1], t, s, st, rng);
      for (let i = w.closed ? 0 : 1; i < ps.length - (w.closed ? 1 : 1); i++) {
        const p = ps[i];
        ctx.fillStyle = shade(pick(rng, st.blocks), 0.05);
        ctx.fillRect(p[0] * s - t / 2, p[1] * s - t / 2, t, t);
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = Math.max(1, s * 0.012);
        ctx.strokeRect(p[0] * s - t / 2 + 1, p[1] * s - t / 2 + 1, t - 2, t - 2);
      }
      break;
    }
    case "wood": {
      wallTrace(ctx, w, s);
      ctx.strokeStyle = "#1e130a";
      ctx.lineWidth = t + Math.max(2, s * 0.03);
      ctx.stroke();
      wallTrace(ctx, w, s);
      ctx.strokeStyle = "#6e4a2c";
      ctx.lineWidth = t;
      ctx.stroke();
      for (let i = 0; i < ps.length - 1; i++) planksAlong(ctx, ps[i], ps[i + 1], t, s, rng);
      for (const p of w.points) {
        ctx.fillStyle = "#3e2a18";
        ctx.fillRect(p[0] * s - t * 0.65, p[1] * s - t * 0.65, t * 1.3, t * 1.3);
        ctx.strokeStyle = "#1e130a";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p[0] * s - t * 0.65, p[1] * s - t * 0.65, t * 1.3, t * 1.3);
      }
      break;
    }
    case "rock":
    case "cliff": {
      wallTrace(ctx, w, s);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0d0c0a";
      ctx.lineWidth = t * 1.5;
      ctx.stroke();
      const pal = w.material === "cliff" ? ["#6d665c", "#5f594f", "#7a7266", "#575148"] : ["#4d473f", "#433e37", "#575046", "#3b3731", "#5e574c"];
      const rock = (x, y, r) => {
        const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.08, x, y, r);
        const base = pick(rng, pal);
        g.addColorStop(0, shade(base, 0.3));
        g.addColorStop(0.6, base);
        g.addColorStop(1, shade(base, -0.5));
        ctx.fillStyle = g;
        ctx.beginPath();
        const n = 7;
        for (let k = 0; k < n; k++) {
          const a = k / n * Math.PI * 2;
          const rr3 = r * rand(rng, 0.72, 1.1);
          k ? ctx.lineTo(x + Math.cos(a) * rr3, y + Math.sin(a) * rr3) : ctx.moveTo(x + Math.cos(a) * rr3, y + Math.sin(a) * rr3);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = Math.max(1, s * 0.01);
        ctx.stroke();
      };
      alongLine(ps, s, t * 0.55, (x, y) => rock(x + rand(rng, -t, t) * 0.25, y + rand(rng, -t, t) * 0.25, t * rand(rng, 0.55, 0.95)));
      alongLine(ps, s, t * 1.1, (x, y) => rock(x + rand(rng, -t, t) * 0.2, y + rand(rng, -t, t) * 0.2, t * rand(rng, 0.3, 0.5)));
      break;
    }
    case "palisade": {
      wallTrace(ctx, w, s);
      ctx.strokeStyle = "#1e130a";
      ctx.lineWidth = t * 0.9;
      ctx.stroke();
      alongLine(ps, s, t * 0.85, (x, y) => {
        const r = t * rand(rng, 0.42, 0.52);
        ctx.fillStyle = "#3a2616";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r * 0.85);
        g.addColorStop(0, "#b08a5c");
        g.addColorStop(1, "#7a5634");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(80,50,25,0.6)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
        ctx.stroke();
      });
      break;
    }
    case "hedge": {
      wallTrace(ctx, w, s);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1f3314";
      ctx.lineWidth = t;
      ctx.stroke();
      alongLine(ps, s, t * 0.3, (x, y) => {
        for (let k = 0; k < 3; k++) {
          const r = t * rand(rng, 0.18, 0.32), ox = rand(rng, -t, t) * 0.3, oy = rand(rng, -t, t) * 0.3;
          ctx.fillStyle = pick(rng, ["#355a24", "#40692b", "#4b7832", "#2d4f1f"]);
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      break;
    }
    case "fence": {
      ctx.lineCap = "butt";
      for (const off of [-t * 0.3, t * 0.3]) {
        for (let i = 0; i < ps.length - 1; i++) offsetLine(ctx, ps[i], ps[i + 1], s, off, "#6e4a2c", Math.max(1.5, t * 0.35));
      }
      alongLine(ps, s, s, (x, y) => {
        ctx.fillStyle = "#3e2a18";
        ctx.fillRect(x - t * 0.6, y - t * 0.6, t * 1.2, t * 1.2);
      }, true);
      break;
    }
    case "iron": {
      wallTrace(ctx, w, s);
      ctx.strokeStyle = "#202124";
      ctx.lineWidth = Math.max(2, t * 0.6);
      ctx.stroke();
      alongLine(ps, s, s * 0.12, (x, y) => {
        ctx.fillStyle = "#2c2d31";
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.5, t * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }, true);
      break;
    }
  }
  ctx.restore();
}
function segFrame(a, b, s) {
  const ax = a[0] * s, ay = a[1] * s, bx = b[0] * s, by = b[1] * s;
  return { ax, ay, len: Math.hypot(bx - ax, by - ay), ang: Math.atan2(by - ay, bx - ax) };
}
function masonry(ctx, a, b, t, s, st, rng) {
  const { ax, ay, len, ang } = segFrame(a, b, s);
  if (len < 1) return;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  const rowH = t / st.rows;
  const mortar = Math.max(1, s * 0.012);
  for (let r = 0; r < st.rows; r++) {
    let x = r % 2 ? -rand(rng, 0.1, 0.25) * s : 0;
    while (x < len) {
      const bl = rand(rng, st.len[0], st.len[1]) * s;
      const x0 = Math.max(0, x), x1 = Math.min(len, x + bl);
      if (x1 - x0 > mortar * 2 && !(st.broken && rng() < 0.12)) {
        const y0 = -t / 2 + r * rowH;
        ctx.fillStyle = pick(rng, st.blocks);
        ctx.fillRect(x0 + mortar / 2, y0 + mortar / 2, x1 - x0 - mortar, rowH - mortar);
        ctx.fillStyle = "rgba(255,255,255,0.10)";
        ctx.fillRect(x0 + mortar / 2, y0 + mortar / 2, x1 - x0 - mortar, Math.max(1, rowH * 0.18));
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.fillRect(x0 + mortar / 2, y0 + rowH - mortar / 2 - Math.max(1, rowH * 0.15), x1 - x0 - mortar, Math.max(1, rowH * 0.15));
      } else if (st.broken) {
        ctx.fillStyle = "rgba(30,28,25,0.6)";
        ctx.fillRect(x0, -t / 2 + r * rowH, x1 - x0, rowH);
      }
      x += bl;
    }
  }
  ctx.restore();
}
function planksAlong(ctx, a, b, t, s, rng) {
  const { ax, ay, len, ang } = segFrame(a, b, s);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  const n = 2;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = pick(rng, ["#7a5232", "#86593a", "#6e4a2d", "#8f6440"]);
    ctx.fillRect(0, -t / 2 + i * t / n + 0.5, len, t / n - 1);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    for (let x = rand(rng, 0, s); x < len; x += rand(rng, 1.5, 3) * s) ctx.fillRect(x, -t / 2 + i * t / n, Math.max(1, s * 0.01), t / n);
  }
  ctx.restore();
}
function offsetLine(ctx, a, b, s, off, color, width) {
  const { ax, ay, len, ang } = segFrame(a, b, s);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.fillRect(0, off - width / 2, len, width);
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(0, off - width / 2, len, Math.max(0.5, width * 0.3));
  ctx.restore();
}
function alongLine(ps, s, step, fn, includeEnds = false) {
  for (let i = 0; i < ps.length - 1; i++) {
    const ax = ps[i][0] * s, ay = ps[i][1] * s, bx = ps[i + 1][0] * s, by = ps[i + 1][1] * s;
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.round(len / step));
    for (let k = 0; k < n + (includeEnds && i === ps.length - 2 ? 1 : 0); k++) {
      const t = k / n;
      fn(ax + (bx - ax) * t, ay + (by - ay) * t);
    }
  }
}
function drawDoor(ctx, d, host, s, rng) {
  if (d.type === "secret") return;
  const { ax, ay, len, ang } = segFrame(d.from, d.to, s);
  const ht = Math.max(0.2, WALLS[host]?.thickness || 0.3) * s;
  const st = WALL_STYLE[host] || WALL_STYLE.stone;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  const jamb = (x) => {
    const jw = ht * 0.7, jh = ht * 1.2;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = s * 0.08;
    ctx.shadowOffsetX = s * 0.03;
    ctx.shadowOffsetY = s * 0.05;
    ctx.fillStyle = host === "wood" || host === "palisade" || host === "fence" ? "#4a3220" : st.blocks ? st.blocks[0] : "#6c675f";
    ctx.fillRect(x - jw / 2, -jh / 2, jw, jh);
    ctx.restore();
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = Math.max(1, s * 0.012);
    ctx.strokeRect(x - jw / 2, -jh / 2, jw, jh);
  };
  const leaf = (x0, x1, hinge, open) => {
    const lt = Math.max(3, ht * 0.4);
    const L = Math.abs(x1 - x0);
    ctx.save();
    ctx.translate(hinge, 0);
    const dir = x1 > x0 ? 1 : -1;
    if (open) ctx.rotate(dir * Math.PI / 2 * 0.92);
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = s * 0.06;
    ctx.shadowOffsetX = s * 0.03;
    ctx.shadowOffsetY = s * 0.04;
    ctx.fillStyle = "#6a4529";
    ctx.fillRect(dir > 0 ? 0 : -L, -lt / 2, L, lt);
    ctx.shadowColor = "rgba(0,0,0,0)";
    const gx = dir > 0 ? 0 : -L;
    const g = ctx.createLinearGradient(0, -lt / 2, 0, lt / 2);
    g.addColorStop(0, "#9a6d45");
    g.addColorStop(1, "#5e3e24");
    ctx.fillStyle = g;
    ctx.fillRect(gx, -lt / 2, L, lt);
    ctx.strokeStyle = "rgba(30,18,8,0.6)";
    ctx.lineWidth = 1;
    for (let x = gx + L / 4; x < gx + L - 1; x += L / 4) {
      ctx.beginPath();
      ctx.moveTo(x, -lt / 2);
      ctx.lineTo(x, lt / 2);
      ctx.stroke();
    }
    ctx.strokeStyle = "#20140a";
    ctx.lineWidth = Math.max(1, s * 0.012);
    ctx.strokeRect(gx, -lt / 2, L, lt);
    ctx.fillStyle = "#2b2a28";
    ctx.fillRect(dir > 0 ? L * 0.08 : -L * 0.08 - s * 0.05, -lt / 2, s * 0.05, lt);
    ctx.fillStyle = "#c9a24a";
    ctx.beginPath();
    ctx.arc(dir > 0 ? L * 0.85 : -L * 0.85, 0, Math.max(1.5, s * 0.025), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  const inset = ht * 0.35;
  switch (d.type) {
    case "door":
      leaf(inset, len - inset, inset, d.open);
      jamb(0);
      jamb(len);
      break;
    case "double":
    case "gate":
      leaf(inset, len / 2, inset, d.open);
      leaf(len - inset, len / 2, len - inset, d.open);
      jamb(0);
      jamb(len);
      break;
    case "archway": {
      ctx.fillStyle = "rgba(160,150,135,0.35)";
      ctx.fillRect(0, -ht * 0.5, len, ht);
      const jw = ht * 0.9;
      for (const x of [0, len]) {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = s * 0.08;
        ctx.shadowOffsetX = s * 0.03;
        ctx.shadowOffsetY = s * 0.05;
        ctx.fillStyle = st.blocks ? st.blocks[2] : "#7d776d";
        ctx.fillRect(x - jw / 2, -ht * 0.7, jw, ht * 1.4);
        ctx.restore();
        ctx.strokeStyle = "rgba(0,0,0,0.6)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x - jw / 2, -ht * 0.7, jw, ht * 1.4);
      }
      break;
    }
    case "window": {
      ctx.fillStyle = st.blocks ? shade(st.blocks[0], 0.15) : "#8a8378";
      ctx.fillRect(0, -ht * 0.5, len, ht);
      ctx.fillStyle = "rgba(170,215,235,0.85)";
      ctx.fillRect(ht * 0.2, -ht * 0.12, len - ht * 0.4, ht * 0.24);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.fillRect(ht * 0.2, -ht * 0.12, len - ht * 0.4, Math.max(1, ht * 0.06));
      ctx.strokeStyle = "rgba(0,0,0,0.6)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(0, -ht * 0.5, len, ht);
      jamb(0);
      jamb(len);
      break;
    }
    case "portcullis":
    case "bars": {
      ctx.strokeStyle = "#1d1e21";
      ctx.lineWidth = Math.max(2, s * 0.03);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      const n = Math.max(3, Math.round(len / (s * 0.14)));
      for (let i = 1; i < n; i++) {
        ctx.fillStyle = "#2c2d31";
        ctx.beginPath();
        ctx.arc(i * len / n, 0, Math.max(2, s * 0.035), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.2)";
        ctx.beginPath();
        ctx.arc(i * len / n - s * 0.01, -s * 0.01, Math.max(1, s * 0.012), 0, Math.PI * 2);
        ctx.fill();
      }
      jamb(0);
      jamb(len);
      break;
    }
  }
  ctx.restore();
}
var DARKNESS = {
  day: null,
  dusk: { color: [60, 35, 70], alpha: 0.28, glow: 0.35 },
  night: { color: [12, 20, 42], alpha: 0.5, glow: 0.55 },
  dark: { color: [6, 6, 10], alpha: 0.58, glow: 0.6 }
};
function drawLighting(ctx, layer, map2, s, W, H) {
  const lctx = layer.getContext("2d");
  const lights = collectLights(map2);
  const dk = DARKNESS[map2.lighting];
  if (dk) {
    lctx.save();
    lctx.clearRect(0, 0, W, H);
    lctx.fillStyle = `rgba(${dk.color[0]},${dk.color[1]},${dk.color[2]},${dk.alpha})`;
    lctx.fillRect(0, 0, W, H);
    lctx.globalCompositeOperation = "destination-out";
    for (const l of lights) {
      const R = l.radius / 5 * s * 0.85;
      const g = lctx.createRadialGradient(l.x * s, l.y * s, 0, l.x * s, l.y * s, R);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.5, "rgba(0,0,0,0.7)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = g;
      lctx.fillRect(l.x * s - R, l.y * s - R, R * 2, R * 2);
    }
    lctx.restore();
    ctx.drawImage(layer, 0, 0);
  }
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const gk = dk ? dk.glow : 0.18;
  for (const l of lights) {
    const R = l.radius / 5 * s * 0.45;
    const [r, g2, b] = hexToRgb(l.color || "#ffc070");
    const g = ctx.createRadialGradient(l.x * s, l.y * s, 0, l.x * s, l.y * s, R);
    g.addColorStop(0, `rgba(${r},${g2},${b},${0.5 * gk})`);
    g.addColorStop(1, `rgba(${r},${g2},${b},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(l.x * s - R, l.y * s - R, R * 2, R * 2);
  }
  ctx.restore();
}
var HAZARD_COLORS = { difficult: "#ffc53d", hazard: "#e5484d", cover: "#3e8ef7", elevation: "#8e4ec6" };
function textOutlined(ctx, str, x, y, size, color = "#fff", weight = "bold", align = "center") {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0,0,0,0.85)";
  ctx.lineWidth = Math.max(2, size * 0.28);
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function drawGmOverlay(ctx, map2, s) {
  ctx.save();
  for (const hz of map2.hazards) {
    const col = HAZARD_COLORS[hz.kind] || HAZARD_COLORS.hazard;
    ctx.save();
    traceShape(ctx, hz, s);
    if (hz.shape === "path") {
      ctx.lineWidth = hz.width * s;
      ctx.lineCap = "round";
      ctx.strokeStyle = col + "40";
      ctx.stroke();
    } else {
      ctx.fillStyle = col + "22";
      ctx.fill();
      ctx.save();
      ctx.clip();
      const b = shapeBounds(hz);
      ctx.strokeStyle = col + "70";
      ctx.lineWidth = Math.max(1, s * 0.02);
      for (let x = b.x0 * s - (b.y1 - b.y0) * s; x < b.x1 * s; x += s * 0.3) {
        ctx.beginPath();
        ctx.moveTo(x, b.y1 * s);
        ctx.lineTo(x + (b.y1 - b.y0) * s, b.y0 * s);
        ctx.stroke();
      }
      ctx.restore();
      traceShape(ctx, hz, s);
      ctx.setLineDash([s * 0.15, s * 0.1]);
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.5, s * 0.03);
      ctx.stroke();
    }
    ctx.restore();
    if (hz.label) {
      const b = shapeBounds(hz);
      textOutlined(ctx, hz.label, (b.x0 + b.x1) / 2 * s, (b.y0 + b.y1) / 2 * s, s * 0.2, col);
    }
  }
  for (const d of map2.doors.filter((x) => x.type === "secret")) {
    const mx = (d.from[0] + d.to[0]) / 2 * s, my = (d.from[1] + d.to[1]) / 2 * s;
    ctx.setLineDash([s * 0.08, s * 0.06]);
    ctx.strokeStyle = "#c58cff";
    ctx.lineWidth = Math.max(2, s * 0.04);
    ctx.beginPath();
    ctx.moveTo(d.from[0] * s, d.from[1] * s);
    ctx.lineTo(d.to[0] * s, d.to[1] * s);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#3b1d5c";
    ctx.beginPath();
    ctx.arc(mx, my, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c58cff";
    ctx.lineWidth = Math.max(1.5, s * 0.025);
    ctx.stroke();
    textOutlined(ctx, "S", mx, my + s * 0.01, s * 0.24, "#f2e3ff");
  }
  ctx.setLineDash([]);
  for (const m of map2.markers) {
    const col = markerColor(m.color);
    const r = m.size * s * 0.36;
    ctx.fillStyle = col + "55";
    ctx.beginPath();
    ctx.arc(m.x * s, m.y * s, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2, s * 0.035);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(m.x * s - r * 0.45, m.y * s);
    ctx.lineTo(m.x * s + r * 0.45, m.y * s);
    ctx.moveTo(m.x * s, m.y * s - r * 0.45);
    ctx.lineTo(m.x * s, m.y * s + r * 0.45);
    ctx.stroke();
    if (m.label || m.loot?.length) textOutlined(ctx, m.label || "Loot", m.x * s, m.y * s + r + s * 0.16, s * 0.2, m.loot?.length ? "#ffe08a" : "#fff");
  }
  for (const a of map2.areas) {
    const r = s * 0.32;
    ctx.fillStyle = "#1c1a17";
    ctx.beginPath();
    ctx.arc(a.x * s, a.y * s, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d4a84a";
    ctx.lineWidth = Math.max(2, s * 0.035);
    ctx.stroke();
    textOutlined(ctx, a.key, a.x * s, a.y * s + s * 0.01, s * (a.key.length > 2 ? 0.2 : 0.26), "#f5e6c4");
    if (a.label) textOutlined(ctx, a.label, a.x * s, a.y * s + r + s * 0.17, s * 0.19, "#f5e6c4");
  }
  ctx.restore();
}

// src/uvtt.js
var pt2 = ([x, y]) => ({ x: +x.toFixed(4), y: +y.toFixed(4) });
function uvttPpc(map2) {
  return Math.max(50, Math.min(140, Math.floor(Math.sqrt(5e6 / (map2.width * map2.height)))));
}
async function buildUvtt(map2, env, encodePng, { ppc: ppc2 = uvttPpc(map2), onProgress } = {}) {
  const canvas2 = await renderMap(map2, env, { ppc: ppc2, onProgress, placeholders: false });
  const g = uvttGeometry(map2);
  return {
    format: 0.3,
    resolution: { map_origin: { x: 0, y: 0 }, map_size: { x: map2.width, y: map2.height }, pixels_per_grid: ppc2 },
    line_of_sight: g.lines.map((l) => l.map(pt2)),
    objects_line_of_sight: g.objects.map((l) => l.map(pt2)),
    portals: g.portals,
    environment: { baked_lighting: true, ambient_light: "ffffffff" },
    lights: collectLights(map2).filter((l) => l.fogLight !== false).map((l) => ({
      position: { x: l.x, y: l.y },
      range: l.radius / 5,
      intensity: 1,
      color: "ff" + String(l.color || "#ffc070").replace("#", "").slice(0, 6).toLowerCase(),
      shadows: true
    })),
    image: await encodePng(canvas2)
  };
}

// src/tokens/draw.js
var TAU = Math.PI * 2;
function circle2(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
}
function ell(ctx, x, y, rx, ry, a = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, TAU);
}
function poly(ctx, pts2, close = true) {
  ctx.beginPath();
  pts2.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  if (close) ctx.closePath();
}
function line2(ctx, x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
function rr2(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function lit2(ctx, x, y, r, base, k = 0.3) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05);
  g.addColorStop(0, shade(base, k));
  g.addColorStop(0.6, base);
  g.addColorStop(1, shade(base, -0.35));
  return g;
}
function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function fillStroke(ctx, fill, stroke = "rgba(0,0,0,0.55)", w = 1) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}
function shadowOn2(ctx, k, s = 1) {
  ctx.shadowColor = `rgba(0,0,0,${0.5 * Math.min(1, s)})`;
  ctx.shadowBlur = k * 0.08 * s;
  ctx.shadowOffsetX = k * 0.03 * s;
  ctx.shadowOffsetY = k * 0.05 * s;
}
function shadowOff2(ctx) {
  ctx.shadowColor = "rgba(0,0,0,0)";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}
function capsule(ctx, x0, y0, x1, y1, r) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.arc(x0, y0, r, a + Math.PI / 2, a - Math.PI / 2);
  ctx.arc(x1, y1, r, a - Math.PI / 2, a + Math.PI / 2);
  ctx.closePath();
}
function taper(ctx, p0, p1, p2, p3, w0, w1 = 0, n = 18) {
  const pts2 = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    pts2.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  const L = [], R = [];
  pts2.forEach((p, i) => {
    const a = pts2[Math.max(0, i - 1)], b = pts2[Math.min(n, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * (i / n)) / 2;
    L.push([p[0] - dy / d * w, p[1] + dx / d * w]);
    R.push([p[0] + dy / d * w, p[1] - dx / d * w]);
  });
  poly(ctx, [...L, ...R.reverse()]);
}
function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}
function glow(ctx, x, y, r, hex, a = 0.6) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(hex, a));
  g.addColorStop(1, rgba(hex, 0));
  ctx.fillStyle = g;
  circle2(ctx, x, y, r);
  ctx.fill();
}
var METAL = "#a9afb8";
var DARKMETAL = "#5d636c";
var WOOD = "#6a4529";
var OUT = (k) => Math.max(1, k * 0.012);
function spline(pts2, n = 8) {
  if (pts2.length < 3) return pts2.slice();
  const out2 = [];
  for (let i = 0; i < pts2.length - 1; i++) {
    const p0 = pts2[Math.max(0, i - 1)], p1 = pts2[i], p2 = pts2[i + 1], p3 = pts2[Math.min(pts2.length - 1, i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out2.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  out2.push(pts2[pts2.length - 1].slice());
  return out2;
}
function smooth(ctx, pts2, closed = true) {
  const n = pts2.length;
  ctx.beginPath();
  if (!closed) {
    ctx.moveTo(pts2[0][0], pts2[0][1]);
    for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(pts2[i][0], pts2[i][1], (pts2[i][0] + pts2[i + 1][0]) / 2, (pts2[i][1] + pts2[i + 1][1]) / 2);
    ctx.lineTo(pts2[n - 1][0], pts2[n - 1][1]);
    return;
  }
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s = m(pts2[n - 1], pts2[0]);
  ctx.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) {
    const q = m(pts2[i], pts2[(i + 1) % n]);
    ctx.quadraticCurveTo(pts2[i][0], pts2[i][1], q[0], q[1]);
  }
  ctx.closePath();
}
function ribbon(keys, n = 10) {
  const pts2 = spline(keys.map((p) => [p[0], p[1]]), n);
  const ws = [];
  for (let i = 0; i < keys.length - 1; i++) for (let j = 0; j < n; j++) {
    const t = j / n;
    const s = t * t * (3 - 2 * t);
    ws.push(keys[i][2] * (1 - s) + keys[i + 1][2] * s);
  }
  ws.push(keys[keys.length - 1][2]);
  const S4 = pts2.map((p, i) => {
    const a = pts2[Math.max(0, i - 1)], b = pts2[Math.min(pts2.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    return { x: p[0], y: p[1], w: ws[i], tx: dx / d, ty: dy / d, nx: -dy / d, ny: dx / d };
  });
  const left = S4.map((s) => [s.x + s.nx * s.w, s.y + s.ny * s.w]);
  const right = S4.map((s) => [s.x - s.nx * s.w, s.y - s.ny * s.w]);
  return { S: S4, outline: [...left, ...right.reverse()] };
}
function innerShade(ctx, pathFn, k, dark = 0.5, passes = 7, maxW = 0.16) {
  ctx.save();
  pathFn();
  ctx.clip();
  ctx.lineJoin = "round";
  for (let i = 0; i < passes; i++) {
    pathFn();
    ctx.strokeStyle = `rgba(0,0,0,${(dark / passes).toFixed(3)})`;
    ctx.lineWidth = k * maxW * (1 - i / passes);
    ctx.stroke();
  }
  ctx.restore();
}
var lerp2 = (a, b, t) => a + (b - a) * t;
function mix(hexA, hexB, t) {
  const a = hexToRgb(hexA), b = hexToRgb(hexB);
  const c = a.map((v, i) => Math.round(lerp2(v, b[i], t)));
  return `#${c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("")}`;
}

// src/tokens/art.js
var INK = "rgba(18,12,8,0.62)";
var BEASTS = {
  wolf: {
    keys: [[0, -0.93, 0.024], [0, -0.83, 0.06], [0, -0.7, 0.128], [0, -0.61, 0.145], [0, -0.49, 0.1], [0, -0.32, 0.19], [0, -0.14, 0.19], [0, 0.06, 0.135], [0, 0.24, 0.17], [0, 0.38, 0.125], [0, 0.45, 0.055]],
    head: 3,
    neck: 4,
    tailFrom: 9,
    legs: [[[-0.12, -0.3], [-0.27, -0.5]], [[0.12, -0.3], [0.28, -0.19]], [[-0.12, 0.25], [-0.25, 0.5]], [[0.12, 0.25], [0.27, 0.13]]],
    legW: [0.1, 0.055],
    paw: 0.052,
    tail: [[0, 0.43, 0.055], [0.03, 0.58, 0.085], [0.1, 0.73, 0.08], [0.12, 0.88, 0.032]],
    bushy: true,
    ears: "pointed",
    earSize: 1.6,
    nose: "dark",
    muzzleLight: 0.35
  },
  cat: {
    keys: [[0, -0.87, 0.032], [0, -0.81, 0.078], [0, -0.7, 0.158], [0, -0.61, 0.16], [0, -0.5, 0.115], [0, -0.34, 0.2], [0, -0.15, 0.195], [0, 0.05, 0.14], [0, 0.23, 0.175], [0, 0.37, 0.12], [0, 0.43, 0.05]],
    head: 3,
    neck: 4,
    tailFrom: 9,
    legs: [[[-0.12, -0.32], [-0.28, -0.53]], [[0.12, -0.32], [0.29, -0.2]], [[-0.12, 0.23], [-0.26, 0.5]], [[0.12, 0.23], [0.28, 0.1]]],
    legW: [0.11, 0.066],
    paw: 0.066,
    tail: [[0, 0.42, 0.04], [0.1, 0.56, 0.036], [0.25, 0.6, 0.034], [0.37, 0.7, 0.032], [0.4, 0.85, 0.029]],
    ears: "round-tri",
    earSize: 1.6,
    nose: "pink",
    muzzleLight: 0.55,
    whiskers: true
  },
  bear: {
    keys: [[0, -0.87, 0.04], [0, -0.79, 0.085], [0, -0.66, 0.165], [0, -0.57, 0.185], [0, -0.45, 0.17], [0, -0.27, 0.275], [0, -0.06, 0.285], [0, 0.14, 0.25], [0, 0.32, 0.255], [0, 0.46, 0.185], [0, 0.53, 0.07]],
    head: 3,
    neck: 4,
    tailFrom: 10,
    legs: [[[-0.16, -0.26], [-0.32, -0.46]], [[0.16, -0.26], [0.34, -0.14]], [[-0.16, 0.32], [-0.31, 0.55]], [[0.16, 0.32], [0.33, 0.2]]],
    legW: [0.14, 0.105],
    paw: 0.085,
    claws: true,
    tail: null,
    stub: true,
    ears: "round",
    earSize: 1.35,
    nose: "dark",
    muzzleLight: 0.25
  },
  boar: {
    keys: [[0, -0.85, 0.056], [0, -0.77, 0.085], [0, -0.62, 0.135], [0, -0.53, 0.165], [0, -0.42, 0.18], [0, -0.25, 0.24], [0, -0.06, 0.235], [0, 0.14, 0.2], [0, 0.31, 0.2], [0, 0.44, 0.14], [0, 0.5, 0.05]],
    head: 3,
    neck: 4,
    tailFrom: 9,
    legs: [[[-0.13, -0.24], [-0.26, -0.42]], [[0.13, -0.24], [0.28, -0.13]], [[-0.13, 0.3], [-0.25, 0.5]], [[0.13, 0.3], [0.27, 0.17]]],
    legW: [0.095, 0.052],
    paw: 0.05,
    hooves: true,
    tail: [[0, 0.48, 0.022], [0.04, 0.6, 0.018], [0.02, 0.7, 0.015]],
    tuft: true,
    ears: "flop",
    earSize: 1.3,
    nose: "snout",
    muzzleLight: 0,
    bristles: true,
    tusks: true
  },
  rat: {
    keys: [[0, -0.9, 0.018], [0, -0.81, 0.052], [0, -0.66, 0.108], [0, -0.58, 0.115], [0, -0.49, 0.092], [0, -0.34, 0.155], [0, -0.12, 0.2], [0, 0.1, 0.19], [0, 0.26, 0.14], [0, 0.34, 0.04]],
    head: 3,
    neck: 4,
    tailFrom: 8,
    legs: [[[-0.1, -0.33], [-0.21, -0.47]], [[0.1, -0.33], [0.22, -0.25]], [[-0.11, 0.18], [-0.25, 0.33]], [[0.11, 0.18], [0.26, 0.05]]],
    legW: [0.07, 0.04],
    paw: 0.042,
    pinkPaws: true,
    tail: [[0, 0.32, 0.032], [0.16, 0.46, 0.027], [0.32, 0.62, 0.021], [0.28, 0.8, 0.015], [0.12, 0.9, 9e-3]],
    naked: true,
    ears: "big-round",
    earSize: 1.25,
    nose: "pink",
    muzzleLight: 0.15,
    whiskers: true
  },
  ape: {
    keys: [[0, -0.74, 0.07], [0, -0.66, 0.11], [0, -0.55, 0.14], [0, -0.44, 0.14], [0, -0.3, 0.3], [0, -0.12, 0.26], [0, 0.07, 0.19], [0, 0.22, 0.2], [0, 0.34, 0.12]],
    head: 2,
    neck: 3,
    tailFrom: 99,
    legs: [[[-0.2, -0.32], [-0.37, -0.6]], [[0.2, -0.32], [0.35, -0.58]], [[-0.11, 0.22], [-0.28, 0.4]], [[0.11, 0.22], [0.27, 0.36]]],
    arms: true,
    legW: [0.12, 0.085],
    paw: 0.07,
    fists: true,
    tail: null,
    ears: "side",
    earSize: 1.3,
    nose: "ape",
    muzzleLight: 0
  },
  horse: {
    keys: [[0, -0.95, 0.045], [0, -0.88, 0.062], [0, -0.77, 0.07], [0, -0.67, 0.09], [0, -0.55, 0.082], [0, -0.42, 0.11], [0, -0.27, 0.18], [0, -0.1, 0.19], [0, 0.08, 0.175], [0, 0.25, 0.195], [0, 0.39, 0.165], [0, 0.45, 0.07]],
    head: 3,
    neck: 5,
    tailFrom: 10,
    legs: [[[-0.11, -0.25], [-0.23, -0.42]], [[0.11, -0.25], [0.24, -0.15]], [[-0.11, 0.28], [-0.23, 0.48]], [[0.11, 0.28], [0.245, 0.18]]],
    legW: [0.08, 0.046],
    paw: 0.048,
    hooves: true,
    tail: [[0, 0.43, 0.055], [0.02, 0.6, 0.075], [0.06, 0.78, 0.075], [0.04, 0.92, 0.04]],
    hairTail: true,
    ears: "small",
    earSize: 1.4,
    nose: "horse",
    muzzleLight: 0,
    mane: true
  },
  deer: {
    keys: [[0, -0.9, 0.03], [0, -0.83, 0.05], [0, -0.72, 0.075], [0, -0.64, 0.092], [0, -0.53, 0.072], [0, -0.42, 0.09], [0, -0.27, 0.155], [0, -0.1, 0.165], [0, 0.08, 0.15], [0, 0.24, 0.17], [0, 0.37, 0.14], [0, 0.42, 0.06]],
    head: 3,
    neck: 5,
    tailFrom: 10,
    legs: [[[-0.1, -0.25], [-0.21, -0.41]], [[0.1, -0.25], [0.22, -0.14]], [[-0.1, 0.27], [-0.21, 0.46]], [[0.1, 0.27], [0.22, 0.18]]],
    legW: [0.068, 0.036],
    paw: 0.038,
    hooves: true,
    tail: [[0, 0.41, 0.04], [0, 0.5, 0.045], [0, 0.56, 0.022]],
    whiteTail: true,
    ears: "deer",
    earSize: 1.3,
    nose: "dark",
    muzzleLight: 0.3,
    antlers: true
  }
};
function rot(p, c, a) {
  const s = Math.sin(a), co = Math.cos(a), dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * co - dy * s, c[1] + dx * s + dy * co, p[2]];
}
var scaleKeys = (keys, k) => keys.map(([x, y, w]) => [x * k, y * k, w * k]);
function pose(spec, rng) {
  const turn = rand(rng, 0.12, 0.3) * (rng() < 0.5 ? -1 : 1), bend = rand(rng, -0.07, 0.07);
  let keys = spec.keys.map(([x, y, w]) => [x + bend * Math.cos((y + 0.1) * 2.2), y, w]);
  const pivot = keys[spec.neck];
  keys = keys.map((p, i) => i < spec.neck ? rot(p, pivot, turn) : p);
  const flip = rng() < 0.5 ? -1 : 1;
  const tail = spec.tail ? spec.tail.map(([x, y, w], i) => [flip * x + keys[keys.length - 1][0] * (i === 0 ? 1 : 0.6), y, w]) : null;
  return { keys, tail, turn, flip, bend };
}
function furDir(s, side, t) {
  return [s.tx + s.nx * side * t, s.ty + s.ny * side * t];
}
function furStrokes(ctx, k, S4, col, rng, n, from = 0, to = S4.length, len = 0.032, spread = 0.75) {
  ctx.lineCap = "round";
  const lw = Math.max(0.6, k * 65e-4);
  const light = shade(col, 0.35), dark = shade(col, -0.45);
  for (let i = 0; i < n; i++) {
    const s = S4[Math.floor(rand(rng, from, to - 1e-3))];
    const side = rand(rng, -1, 1);
    const x = s.x + s.nx * side * s.w * 0.96, y = s.y + s.ny * side * s.w * 0.96;
    const [dx, dy] = furDir(s, side, spread * Math.abs(side) * Math.sign(side) * 1.2);
    const d = Math.hypot(dx, dy) || 1, L = k * len * rand(rng, 0.6, 1.2);
    ctx.strokeStyle = rng() < 0.45 ? rgba(light, 0.22) : rgba(dark, 0.22);
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx / d * L * 0.5 + s.nx * side * L * 0.15, y + dy / d * L * 0.5 + s.ny * side * L * 0.15, x + dx / d * L, y + dy / d * L);
    ctx.stroke();
  }
}
function stripes(ctx, k, S4, from, to, rng, col = "rgba(22,14,8,0.85)", every = 0.065) {
  ctx.fillStyle = col;
  let acc = 0;
  for (let i = from; i < to - 3; i++) {
    acc += Math.hypot(S4[i + 1].x - S4[i].x, S4[i + 1].y - S4[i].y);
    if (acc < k * every * rand(rng, 0.8, 1.25)) continue;
    acc = 0;
    for (const side of [-1, 1]) {
      if (rng() < 0.12) continue;
      const a = S4[i], b = S4[Math.min(to - 1, i + 1)], c = S4[Math.min(to - 1, i + 3)];
      const p0 = [a.x + a.nx * side * a.w * rand(rng, 0.05, 0.3), a.y + a.ny * side * a.w * rand(rng, 0.05, 0.3)];
      const p1 = [b.x + b.nx * side * b.w * 0.5, b.y + b.ny * side * b.w * 0.5];
      const p2 = [c.x + c.nx * side * c.w * 0.85, c.y + c.ny * side * c.w * 0.85];
      const p3 = [c.x + c.nx * side * c.w * 1.15 + c.tx * k * 0.02, c.y + c.ny * side * c.w * 1.15 + c.ty * k * 0.02];
      taper(ctx, p0, p1, p2, p3, k * rand(rng, 0.012, 0.024), k * rand(rng, 0.016, 0.03), 12);
      ctx.fill();
      if (rng() < 0.3) {
        const q = [c.x + c.nx * side * c.w * 1.1 - c.tx * k * 0.03, c.y + c.ny * side * c.w * 1.1 - c.ty * k * 0.03];
        taper(ctx, p1, p1, q, q, k * 0.012, k * 4e-3, 6);
        ctx.fill();
      }
    }
  }
}
function rosettes(ctx, k, S4, from, to, rng, col, n = 40) {
  for (let i = 0; i < n; i++) {
    const s = S4[Math.floor(rand(rng, from, to - 1e-3))];
    const side = rand(rng, -0.9, 0.9);
    const x = s.x + s.nx * side * s.w, y = s.y + s.ny * side * s.w, r = k * rand(rng, 0.014, 0.024);
    ctx.fillStyle = rgba(shade(col, -0.18), 0.5);
    circle2(ctx, x, y, r);
    ctx.fill();
    ctx.fillStyle = "rgba(25,16,10,0.75)";
    const m = 4 + Math.floor(rng() * 2);
    for (let j = 0; j < m; j++) {
      if (rng() < 0.2) continue;
      const a = j / m * TAU + rand(rng, -0.3, 0.3);
      ell(ctx, x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25, r * 0.42, r * 0.28, a + Math.PI / 2);
      ctx.fill();
    }
  }
}
function sampleAt(S4, keys, idx, n = 10) {
  return S4[Math.min(S4.length - 1, idx * n)];
}
function legGeom(j, p, side) {
  const mx = (j[0] + p[0]) / 2, my = (j[1] + p[1]) / 2;
  const dx = p[0] - j[0], dy = p[1] - j[1], d = Math.hypot(dx, dy) || 1;
  const out2 = 0.12 * d;
  return [j, [mx + side * Math.abs(dy / d) * out2, my - Math.sign(dy) * Math.abs(dx / d) * out2 * 0.3], p];
}
function drawLeg(ctx, k, g, w0, w1, col, spec, rng, front) {
  const [j, kn, p] = g;
  const R = ribbon([[j[0], j[1], w0 / 2], [kn[0], kn[1], (w0 + w1) / 2.6], [p[0], p[1], w1 / 2]], 8);
  const path = () => smooth(ctx, R.outline);
  path();
  ctx.fillStyle = lin(ctx, j[0], j[1], p[0], p[1], [[0, shade(col, -0.35)], [0.55, col], [1, shade(col, 0.12)]]);
  ctx.fill();
  innerShade(ctx, path, k, 0.35, 4, 0.05);
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  const a = Math.atan2(p[1] - kn[1], p[0] - kn[0]);
  const pr = k * spec.paw;
  if (spec.hooves) {
    ell(ctx, p[0], p[1], pr * 0.8, pr * 0.95, a + Math.PI / 2);
    fillStroke(ctx, lit2(ctx, p[0], p[1], pr, "#2e2622", 0.3), INK, OUT(k));
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = OUT(k);
    if (!spec.mane) line2(ctx, p[0], p[1], p[0] + Math.cos(a) * pr * 0.9, p[1] + Math.sin(a) * pr * 0.9);
    return;
  }
  const pc = spec.pinkPaws ? "#d9a3a0" : spec.fists ? shade(col, -0.25) : shade(col, -0.05);
  ell(ctx, p[0], p[1], pr * 0.85, pr, a + Math.PI / 2);
  fillStroke(ctx, lit2(ctx, p[0], p[1], pr, pc, 0.25), INK, OUT(k));
  if (!spec.fists) for (const t of [-0.55, -0.18, 0.18, 0.55]) {
    const b = a + t;
    circle2(ctx, p[0] + Math.cos(b) * pr * 0.72, p[1] + Math.sin(b) * pr * 0.72, pr * 0.3);
    ctx.fillStyle = lit2(ctx, p[0] + Math.cos(b) * pr * 0.72, p[1] + Math.sin(b) * pr * 0.72, pr * 0.3, pc, 0.3);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = Math.max(0.6, k * 6e-3);
  for (const t of [-0.45, 0, 0.45]) {
    const b = a + t;
    line2(ctx, p[0] + Math.cos(b) * pr * 0.25, p[1] + Math.sin(b) * pr * 0.25, p[0] + Math.cos(b) * pr * 0.95, p[1] + Math.sin(b) * pr * 0.95);
  }
  if (spec.claws) {
    ctx.strokeStyle = "#e8e0cf";
    ctx.lineWidth = Math.max(0.8, k * 0.01);
    ctx.lineCap = "round";
    for (const t of [-0.5, -0.17, 0.17, 0.5]) {
      const b = a + t;
      line2(ctx, p[0] + Math.cos(b) * pr * 0.95, p[1] + Math.sin(b) * pr * 0.95, p[0] + Math.cos(b) * pr * 1.3, p[1] + Math.sin(b) * pr * 1.3);
    }
  }
}
function ears(ctx, k, spec, S4, keys, fur, rng) {
  const sk = sampleAt(S4, keys, spec.head);
  for (const side of [-1, 1]) {
    const bx = sk.x + sk.nx * side * sk.w * 0.72 + sk.tx * k * 0.035, by = sk.y + sk.ny * side * sk.w * 0.72 + sk.ty * k * 0.035;
    const ang = Math.atan2(sk.ty, sk.tx);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang - Math.PI / 2);
    ctx.scale(-side * (spec.earSize || 1), spec.earSize || 1);
    const inner = spec.ears === "big-round" ? "#d9a3a0" : shade(fur, -0.4);
    switch (spec.ears) {
      case "pointed": {
        ctx.beginPath();
        ctx.moveTo(-k * 0.012, -k * 0.03);
        ctx.quadraticCurveTo(k * 0.03, -k * 0.035, k * 0.045, -k * 0.012);
        ctx.lineTo(k * 0.04, k * 0.06);
        ctx.closePath();
        fillStroke(ctx, lin(ctx, 0, -k * 0.03, 0, k * 0.06, [[0, shade(fur, 0.05)], [1, shade(fur, -0.35)]]), INK, OUT(k));
        poly(ctx, [[k * 0, -k * 0.018], [k * 0.03, -k * 0.016], [k * 0.033, k * 0.035]]);
        ctx.fillStyle = rgba(inner, 0.75);
        ctx.fill();
        break;
      }
      case "round-tri": {
        ctx.beginPath();
        ctx.moveTo(-k * 0.035, -k * 0.03);
        ctx.quadraticCurveTo(k * 0.06, -k * 0.06, k * 0.065, k * 0.04);
        ctx.quadraticCurveTo(k * 0.02, k * 0.02, -k * 0.035, -k * 0.03);
        ctx.closePath();
        fillStroke(ctx, shade(fur, -0.55), INK, OUT(k));
        circle2(ctx, k * 0.03, -k * 5e-3, k * 0.012);
        ctx.fillStyle = "rgba(240,235,225,0.85)";
        ctx.fill();
        break;
      }
      case "round": {
        circle2(ctx, k * 0.02, k * 5e-3, k * 0.045);
        fillStroke(ctx, lit2(ctx, k * 0.02, 0, k * 0.045, fur, 0.2), INK, OUT(k));
        circle2(ctx, k * 0.02, k * 5e-3, k * 0.022);
        ctx.fillStyle = rgba(inner, 0.6);
        ctx.fill();
        break;
      }
      case "big-round": {
        ell(ctx, k * 0.035, k * 0, k * 0.06, k * 0.05);
        fillStroke(ctx, lit2(ctx, k * 0.03, 0, k * 0.06, "#c99a98", 0.2), INK, OUT(k));
        ell(ctx, k * 0.035, k * 0, k * 0.035, k * 0.03);
        ctx.fillStyle = "rgba(150,90,90,0.5)";
        ctx.fill();
        break;
      }
      case "flop": {
        ctx.beginPath();
        ctx.moveTo(-k * 0.02, -k * 0.02);
        ctx.quadraticCurveTo(k * 0.09, -k * 0.06, k * 0.11, k * 0.02);
        ctx.quadraticCurveTo(k * 0.05, k * 0.04, -k * 0.02, k * 0.02);
        ctx.closePath();
        fillStroke(ctx, lit2(ctx, k * 0.04, 0, k * 0.08, shade(fur, -0.1), 0.2), INK, OUT(k));
        break;
      }
      case "small":
      case "deer": {
        const L = spec.ears === "deer" ? 0.085 : 0.055, W = spec.ears === "deer" ? 0.032 : 0.022;
        ctx.beginPath();
        ctx.moveTo(-k * 0.01, -k * 0.01);
        ctx.quadraticCurveTo(k * L * 0.7, -k * W * 1.2, k * L, k * 0.02);
        ctx.quadraticCurveTo(k * L * 0.5, k * W * 1.2, -k * 0.01, k * 0.015);
        ctx.closePath();
        fillStroke(ctx, lit2(ctx, k * 0.03, 0, k * 0.06, shade(fur, -0.05), 0.2), INK, OUT(k));
        ctx.strokeStyle = rgba(inner, 0.6);
        ctx.lineWidth = k * 8e-3;
        line2(ctx, k * 8e-3, 0, k * L * 0.75, k * 0.015);
        break;
      }
      case "side": {
        ell(ctx, k * 0, k * 0.02, k * 0.025, k * 0.032);
        fillStroke(ctx, "#4a3a32", INK, OUT(k));
        break;
      }
    }
    ctx.restore();
  }
}
function eyes(ctx, k, spec, S4, keys, col, slit) {
  const c = S4[Math.min(S4.length - 1, (spec.head - 1) * 10 + 4)];
  for (const side of [-1, 1]) {
    const x = c.x + c.nx * side * c.w * 0.6, y = c.y + c.ny * side * c.w * 0.6;
    const a = Math.atan2(c.ty, c.tx) + side * 0.5;
    ell(ctx, x, y, k * 0.024, k * 0.014, a);
    ctx.fillStyle = "#14100c";
    ctx.fill();
    ell(ctx, x, y, k * 0.019, k * 0.0105, a);
    ctx.fillStyle = col;
    ctx.fill();
    if (slit) {
      ell(ctx, x, y, k * 4e-3, k * 9e-3, a);
    } else circle2(ctx, x, y, k * 6e-3);
    ctx.fillStyle = "#0a0806";
    ctx.fill();
    circle2(ctx, x - k * 6e-3, y - k * 5e-3, k * 35e-4);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fill();
  }
}
function noseAndMouth(ctx, k, spec, S4, fur) {
  const tip = S4[0], m = S4[Math.min(S4.length - 1, 6)];
  const ang = Math.atan2(tip.ty, tip.tx);
  const x = tip.x + tip.tx * k * 0.012, y = tip.y + tip.ty * k * 0.012;
  switch (spec.nose) {
    case "dark":
    case "pink": {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang - Math.PI / 2);
      const c = spec.nose === "pink" && spec.ears !== "big-round" ? "#8a4a48" : spec.nose === "pink" ? "#d99a98" : "#17110e";
      ctx.beginPath();
      ctx.moveTo(-k * 0.026, -k * 4e-3);
      ctx.quadraticCurveTo(0, -k * 0.016, k * 0.026, -k * 4e-3);
      ctx.quadraticCurveTo(k * 0.012, k * 0.024, 0, k * 0.026);
      ctx.quadraticCurveTo(-k * 0.012, k * 0.024, -k * 0.026, -k * 4e-3);
      ctx.closePath();
      fillStroke(ctx, lit2(ctx, 0, 0, k * 0.03, c, 0.35), "rgba(0,0,0,0.5)", OUT(k) * 0.8);
      ctx.restore();
      break;
    }
    case "snout": {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang - Math.PI / 2);
      ell(ctx, 0, -k * 5e-3, k * 0.05, k * 0.03);
      fillStroke(ctx, lit2(ctx, 0, 0, k * 0.05, "#b07a72", 0.25), INK, OUT(k));
      for (const s of [-1, 1]) {
        ell(ctx, s * k * 0.018, -k * 5e-3, k * 8e-3, k * 0.012);
        ctx.fillStyle = "#3a1c18";
        ctx.fill();
      }
      ctx.restore();
      break;
    }
    case "horse": {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang - Math.PI / 2);
      ell(ctx, 0, k * 0.02, k * 0.038, k * 0.035);
      ctx.fillStyle = rgba(shade(fur, -0.5), 0.55);
      ctx.fill();
      for (const s of [-1, 1]) {
        ell(ctx, s * k * 0.02, k * 0.012, k * 7e-3, k * 0.012, s * 0.4);
        ctx.fillStyle = "#1a1210";
        ctx.fill();
      }
      ctx.restore();
      break;
    }
    case "ape": {
      const f = S4[Math.min(S4.length - 1, 8)];
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(ang - Math.PI / 2);
      ell(ctx, 0, k * 0.035, k * 0.09, k * 0.075);
      fillStroke(ctx, lit2(ctx, 0, 0, k * 0.08, "#6e5c52", 0.3), INK, OUT(k));
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = k * 0.016;
      ctx.beginPath();
      ctx.moveTo(-k * 0.08, k * 0.075);
      ctx.quadraticCurveTo(0, k * 0.1, k * 0.08, k * 0.075);
      ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.lineWidth = k * 0.012;
      ctx.beginPath();
      ctx.moveTo(-k * 0.06, k * 0.06);
      ctx.quadraticCurveTo(0, k * 0.08, k * 0.06, k * 0.06);
      ctx.stroke();
      for (const s of [-1, 1]) {
        ell(ctx, s * k * 0.015, -k * 0.012, k * 8e-3, k * 6e-3);
        ctx.fillStyle = "#120c0a";
        ctx.fill();
      }
      ctx.restore();
      break;
    }
  }
}
function whiskers(ctx, k, S4) {
  const m = S4[Math.min(S4.length - 1, 7)];
  ctx.strokeStyle = "rgba(245,240,230,0.75)";
  ctx.lineWidth = Math.max(0.5, k * 45e-4);
  ctx.lineCap = "round";
  for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
    const x = m.x + m.nx * side * m.w * 0.7, y = m.y + m.ny * side * m.w * 0.7;
    const ex = x + m.nx * side * k * 0.13 + m.tx * k * (0.02 + i * 0.035), ey = y + m.ny * side * k * 0.13 + m.ty * k * (0.02 + i * 0.035);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + ex) / 2 - m.tx * k * 0.02, (y + ey) / 2 - m.ty * k * 0.02, ex, ey);
    ctx.stroke();
  }
}
function antlers(ctx, k, S4, keys, spec, col = "#7a5a3a") {
  const sk = sampleAt(S4, keys, spec.head);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const side of [-1, 1]) {
    const bx = sk.x + sk.nx * side * sk.w * 0.5, by = sk.y + sk.ny * side * sk.w * 0.5;
    const o = [sk.nx * side, sk.ny * side], b = [sk.tx, sk.ty], f = [-sk.tx, -sk.ty];
    const P = (u, v) => [bx + o[0] * k * u + b[0] * k * v, by + o[1] * k * u + b[1] * k * v];
    const beam = [P(0, 0), P(0.08, 0.02), P(0.17, -0.02), P(0.24, -0.1), P(0.27, -0.2)];
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? lin(ctx, bx, by, beam[4][0], beam[4][1], [[0, shade(col, -0.1)], [1, shade(col, 0.35)]]) : INK;
      ctx.lineWidth = k * (pass ? 0.024 : 0.024 + 0.012);
      smooth(ctx, beam, false);
      ctx.stroke();
      ctx.lineWidth = k * (pass ? 0.015 : 0.027);
      for (const [a, c] of [[1, P(0.06, -0.08)], [2, P(0.16, -0.13)], [3, P(0.31, -0.08)], [3, P(0.2, -0.22)]]) {
        line2(ctx, beam[a][0], beam[a][1], c[0], c[1]);
      }
    }
  }
}
function mane(ctx, k, S4, from, to, col, rng) {
  const side = rng() < 0.5 ? -1 : 1;
  const pts2 = S4.slice(from, to);
  const crest = pts2.map((s) => [s.x - s.nx * side * s.w * 0.2, s.y - s.ny * side * s.w * 0.2]);
  const fall = pts2.map((s, i) => {
    const t = i / (pts2.length - 1);
    const w = s.w * (0.45 + 0.5 * Math.sin(t * Math.PI));
    return [s.x + s.nx * side * w + s.tx * k * 0.02, s.y + s.ny * side * w + s.ty * k * 0.02];
  });
  const shape = [...crest, ...fall.slice().reverse()];
  const path = () => smooth(ctx, shape);
  shadowOn2(ctx, k, 0.4);
  path();
  ctx.fillStyle = col;
  ctx.fill();
  shadowOff2(ctx);
  ctx.save();
  path();
  ctx.clip();
  ctx.lineCap = "round";
  for (let i = 0; i < pts2.length * 4; i++) {
    const j = Math.floor(rand(rng, 0, pts2.length - 0.01)), s = pts2[j];
    const x = crest[j][0], y = crest[j][1];
    const L = k * rand(rng, 0.06, 0.12);
    ctx.strokeStyle = rng() < 0.35 ? rgba(shade(col, 0.45), 0.6) : rgba(shade(col, -0.4), 0.6);
    ctx.lineWidth = Math.max(0.6, k * rand(rng, 4e-3, 9e-3));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + s.nx * side * L * 0.5 + s.tx * L * 0.2, y + s.ny * side * L * 0.5 + s.ty * L * 0.2, x + s.nx * side * L + s.tx * L * 0.5, y + s.ny * side * L + s.ty * L * 0.5);
    ctx.stroke();
  }
  ctx.restore();
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUT(k) * 0.8;
  ctx.stroke();
  const f = pts2[0];
  for (let i = 0; i < 9; i++) {
    const o = rand(rng, -0.5, 0.5) * f.w;
    ctx.strokeStyle = i % 3 ? col : rgba(shade(col, 0.4), 0.7);
    ctx.lineWidth = k * 0.01;
    line2(ctx, f.x + f.nx * o, f.y + f.ny * o, f.x + f.nx * o * 1.3 - f.tx * k * 0.06, f.y + f.ny * o * 1.3 - f.ty * k * 0.06);
  }
}
function lionMane(ctx, k, S4, spec, keys, col, rng) {
  const c = sampleAt(S4, keys, spec.neck);
  const cx = c.x - c.tx * k * 0.03, cy = c.y - c.ty * k * 0.03;
  const pts2 = [];
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * TAU;
    const r = k * (i % 2 ? 0.2 : 0.25) * rand(rng, 0.9, 1.08);
    pts2.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.05]);
  }
  shadowOn2(ctx, k, 0.6);
  smooth(ctx, pts2);
  ctx.fillStyle = col;
  ctx.fill();
  shadowOff2(ctx);
  smooth(ctx, pts2);
  fillStroke(ctx, lit2(ctx, cx, cy, k * 0.25, col, 0.25), INK, OUT(k));
  ctx.save();
  smooth(ctx, pts2);
  ctx.clip();
  ctx.lineCap = "round";
  for (let i = 0; i < 160; i++) {
    const a = rand(rng, 0, TAU), r0 = k * rand(rng, 0.05, 0.2);
    const x = cx + Math.cos(a) * r0, y = cy + Math.sin(a) * r0;
    ctx.strokeStyle = rng() < 0.5 ? "rgba(255,235,200,0.18)" : "rgba(40,20,5,0.25)";
    ctx.lineWidth = Math.max(0.6, k * 8e-3);
    line2(ctx, x, y, x + Math.cos(a + 0.3) * k * 0.05, y + Math.sin(a + 0.3) * k * 0.05);
  }
  ctx.restore();
}
function topQuadruped(ctx, k, L, rng) {
  const type = BEASTS[L.beastType] ? L.beastType : "wolf";
  const spec = BEASTS[type];
  const fur = L.fur;
  const legCol = shade(fur, -0.12);
  const P = pose(spec, rng);
  const keys = scaleKeys(P.keys.map(([x, y, w], i) => [x, y, w * (i <= spec.head ? 1.12 : 1.22)]), k);
  const body = ribbon(keys, 10);
  const S4 = body.S;
  const bodyPath = () => smooth(ctx, body.outline);
  const tailR = P.tail ? ribbon(scaleKeys(P.tail, k), 8) : null;
  const tailPath = tailR ? () => smooth(ctx, tailR.outline) : null;
  const bxF = P.keys[spec.neck + 1][0], bxH = P.keys[Math.min(P.keys.length - 2, spec.tailFrom - 1)][0];
  const legs = spec.legs.map(([j, p], i) => {
    const bx = i < 2 ? bxF : bxH;
    const px = j[0] + (p[0] - j[0]) * 1.25, py = j[1] + (p[1] - j[1]) * 1.3;
    return { g: legGeom([(j[0] * 1.15 + bx) * k, j[1] * k], [(px + bx) * k, py * k], Math.sign(j[0])), front: i < 2, i };
  });
  const LW = spec.legW.map((v) => v * k);
  shadowOn2(ctx, k, 1.1);
  ctx.fillStyle = fur;
  bodyPath();
  ctx.fill();
  if (tailPath) {
    tailPath();
    ctx.fill();
  }
  for (const l of legs) {
    capsule(ctx, l.g[0][0], l.g[0][1], l.g[2][0], l.g[2][1], LW[0] * 0.45);
    ctx.fill();
  }
  shadowOff2(ctx);
  if (tailR) {
    const tc = spec.naked ? "#c9928e" : spec.hairTail ? shade(fur, -0.5) : spec.whiteTail ? "#efe9df" : fur;
    if (spec.hairTail) {
      ctx.lineCap = "round";
      for (let i = 0; i < 70; i++) {
        const side = rand(rng, -1, 1), j = Math.floor(rand(rng, 0, tailR.S.length * 0.3));
        const pts2 = tailR.S.slice(j).filter((_, n) => n % 3 === 0).map((s, n, arr) => [s.x + s.nx * side * s.w * (0.6 + n / arr.length * 0.5), s.y + s.ny * side * s.w * (0.6 + n / arr.length * 0.5)]);
        if (pts2.length < 2) continue;
        ctx.strokeStyle = rng() < 0.3 ? rgba(shade(tc, 0.35), 0.8) : tc;
        ctx.lineWidth = k * rand(rng, 6e-3, 0.014);
        smooth(ctx, pts2, false);
        ctx.stroke();
      }
    } else {
      tailPath();
      ctx.fillStyle = lit2(ctx, tailR.S[4].x, tailR.S[4].y, k * 0.3, tc, 0.2);
      ctx.fill();
      ctx.save();
      tailPath();
      ctx.clip();
      if (spec.bushy) furStrokes(ctx, k, tailR.S, tc, rng, 70, 0, tailR.S.length, 0.04, 1.2);
      if (spec.naked) {
        ctx.strokeStyle = "rgba(90,40,40,0.35)";
        ctx.lineWidth = Math.max(0.5, k * 4e-3);
        for (let i = 2; i < tailR.S.length; i += 2) {
          const s = tailR.S[i];
          line2(ctx, s.x + s.nx * s.w, s.y + s.ny * s.w, s.x - s.nx * s.w, s.y - s.ny * s.w);
        }
      }
      if (L.pattern === "stripes") {
        ctx.fillStyle = "rgba(22,14,8,0.85)";
        for (let i = 3; i < tailR.S.length - 2; i += 5) {
          const s = tailR.S[i];
          ell(ctx, s.x, s.y, s.w * 1.25, k * 0.014, Math.atan2(s.ny, s.nx));
          ctx.fill();
        }
      }
      if (type === "cat" || type === "wolf") {
        const t = tailR.S[tailR.S.length - 1];
        circle2(ctx, t.x, t.y, k * 0.045);
        ctx.fillStyle = type === "cat" ? "rgba(20,14,10,0.9)" : rgba(shade(fur, -0.5), 0.7);
        ctx.fill();
      }
      innerShade(ctx, tailPath, k, 0.4, 4, 0.04);
      ctx.restore();
      if (spec.tuft) {
        const t = tailR.S[tailR.S.length - 1];
        ctx.strokeStyle = shade(fur, -0.4);
        ctx.lineWidth = k * 8e-3;
        for (let i = -2; i <= 2; i++) line2(ctx, t.x, t.y, t.x + t.tx * k * 0.05 + t.nx * i * k * 0.01, t.y + t.ty * k * 0.05 + t.ny * i * k * 0.01);
      }
      tailPath();
      ctx.strokeStyle = INK;
      ctx.lineWidth = OUT(k);
      ctx.stroke();
    }
  }
  if (spec.stub) {
    const e = S4[S4.length - 1];
    ell(ctx, e.x, e.y + k * 0.015, k * 0.04, k * 0.035);
    fillStroke(ctx, lit2(ctx, e.x, e.y, k * 0.04, shade(fur, -0.1), 0.2), INK, OUT(k));
  }
  for (const l of legs) drawLeg(ctx, k, l.g, LW[0], LW[1], legCol, spec, rng, l.front);
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = k * 0.05;
  ctx.shadowOffsetX = k * 8e-3;
  ctx.shadowOffsetY = k * 0.015;
  bodyPath();
  ctx.fillStyle = fur;
  ctx.fill();
  shadowOff2(ctx);
  ctx.save();
  bodyPath();
  ctx.clip();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const spinePts = S4.map((s) => [s.x, s.y]);
  for (let i = 0; i < 4; i++) {
    smooth(ctx, spinePts, false);
    ctx.strokeStyle = rgba(shade(fur, 0.35), 0.07);
    ctx.lineWidth = k * (0.16 - i * 0.035);
    ctx.stroke();
  }
  if (type === "wolf") {
    const sp = spinePts.slice(S4.length * 0.42 | 0, S4.length * 0.85 | 0);
    for (let i = 0; i < 4; i++) {
      smooth(ctx, sp, false);
      ctx.strokeStyle = rgba(shade(fur, -0.55), 0.12);
      ctx.lineWidth = k * (0.14 - i * 0.03);
      ctx.stroke();
    }
  }
  if (spec.muzzleLight) {
    const light = type === "cat" ? "#f4efe6" : mix(fur, "#efe6d6", spec.muzzleLight);
    for (const idx of [4, 9, 15, 20]) {
      const s = S4[Math.min(S4.length - 1, idx)];
      if (idx > 12 && type !== "cat") continue;
      for (const side of idx > 12 ? [-1, 1] : [0]) {
        const x = s.x + s.nx * side * s.w * 0.55, y = s.y + s.ny * side * s.w * 0.55;
        const g = ctx.createRadialGradient(x, y, 0, x, y, k * (idx > 12 ? 0.07 : 0.06));
        g.addColorStop(0, rgba(light, 0.95));
        g.addColorStop(1, rgba(light, 0));
        ctx.fillStyle = g;
        circle2(ctx, x, y, k * 0.08);
        ctx.fill();
      }
    }
  }
  for (const [idx, a] of [[spec.neck + 1, 0.22], [Math.min(keys.length - 2, spec.tailFrom - 1), 0.2]]) {
    const s0 = S4[Math.min(S4.length - 1, idx * 10)];
    for (const side of [-1, 1]) {
      const x = s0.x + s0.nx * side * s0.w * 0.45, y = s0.y + s0.ny * side * s0.w * 0.45;
      const g = ctx.createRadialGradient(x - k * 0.02, y - k * 0.02, 0, x, y, s0.w * 0.8);
      g.addColorStop(0, rgba(shade(fur, 0.4), a));
      g.addColorStop(1, rgba(shade(fur, 0.4), 0));
      ctx.fillStyle = g;
      circle2(ctx, x, y, s0.w * 0.8);
      ctx.fill();
    }
  }
  if (L.pattern === "stripes") {
    stripes(ctx, k, S4, spec.neck * 10 - 4, S4.length - 4, rng);
    const sk = sampleAt(S4, keys, spec.head);
    ctx.fillStyle = "rgba(22,14,8,0.85)";
    for (const side of [-1, 1]) {
      taper(ctx, [sk.x + sk.nx * side * k * 0.01 - sk.tx * k * 0.06, sk.y + sk.ny * side * k * 0.01 - sk.ty * k * 0.06], [sk.x + sk.nx * side * k * 0.02 - sk.tx * k * 0.03, sk.y + sk.ny * side * k * 0.02 - sk.ty * k * 0.03], [sk.x + sk.nx * side * k * 0.03, sk.y + sk.ny * side * k * 0.03], [sk.x + sk.nx * side * k * 0.03 + sk.tx * k * 0.03, sk.y + sk.ny * side * k * 0.03 + sk.ty * k * 0.03], k * 8e-3, k * 0.016, 8);
      ctx.fill();
    }
    const ch = sampleAt(S4, keys, spec.head - 1);
    for (const side of [-1, 1]) for (const o of [0, 0.03]) {
      taper(ctx, [ch.x + ch.nx * side * ch.w * 1.05 + ch.tx * k * o, ch.y + ch.ny * side * ch.w * 1.05 + ch.ty * k * o], [ch.x + ch.nx * side * ch.w * 0.85 + ch.tx * k * (o + 0.01), ch.y + ch.ny * side * ch.w * 0.85 + ch.ty * k * (o + 0.01)], [ch.x + ch.nx * side * ch.w * 0.7 + ch.tx * k * (o + 0.015), ch.y + ch.ny * side * ch.w * 0.7 + ch.ty * k * (o + 0.015)], [ch.x + ch.nx * side * ch.w * 0.6 + ch.tx * k * (o + 0.02), ch.y + ch.ny * side * ch.w * 0.6 + ch.ty * k * (o + 0.02)], k * 0.014, k * 3e-3, 6);
      ctx.fill();
    }
  }
  if (L.pattern === "spots") rosettes(ctx, k, S4, spec.neck * 10, S4.length - 3, rng, fur, type === "deer" ? 18 : 48);
  if (spec.bristles) {
    ctx.strokeStyle = rgba(shade(fur, -0.6), 0.8);
    ctx.lineWidth = Math.max(0.7, k * 8e-3);
    for (let i = spec.head * 10; i < S4.length * 0.6; i++) {
      const s = S4[i];
      for (const side of [-1, 1]) line2(ctx, s.x + s.nx * side * k * 5e-3, s.y + s.ny * side * k * 5e-3, s.x + s.nx * side * k * 0.035 + s.tx * k * 0.03, s.y + s.ny * side * k * 0.035 + s.ty * k * 0.03);
    }
  }
  furStrokes(ctx, k, S4, fur, rng, spec.naked ? 160 : 420, 6, S4.length, type === "horse" || type === "deer" ? 0.022 : 0.034);
  innerShade(ctx, bodyPath, k, 0.6, 8, 0.12);
  ctx.restore();
  bodyPath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUT(k) * 1.1;
  ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.lineWidth = Math.max(0.6, k * 7e-3);
  for (const side of [-1, 1]) {
    const a = S4[(spec.neck + 1) * 10 - 3], b = S4[(spec.neck + 1) * 10 + 3];
    if (a && b) {
      ctx.beginPath();
      ctx.moveTo(a.x + a.nx * side * a.w * 0.45, a.y + a.ny * side * a.w * 0.45);
      ctx.quadraticCurveTo(b.x + b.nx * side * b.w * 0.7, b.y + b.ny * side * b.w * 0.7, b.x + b.nx * side * b.w * 0.4 + b.tx * k * 0.05, b.y + b.ny * side * b.w * 0.4 + b.ty * k * 0.05);
      ctx.stroke();
    }
  }
  if (spec.mane) mane(ctx, k, S4, spec.head * 10 - 2, (spec.neck + 1) * 10 + 2, shade(fur, -0.55), rng);
  if (type === "cat" && L.pattern === "mane") {
    lionMane(ctx, k, S4, spec, keys, shade(fur, -0.3), rng);
    const face = ribbon(keys.slice(0, spec.head + 1), 10);
    const fp = () => smooth(ctx, face.outline);
    fp();
    ctx.fillStyle = lit2(ctx, face.S[10].x, face.S[10].y, k * 0.15, fur, 0.2);
    ctx.fill();
    ctx.save();
    fp();
    ctx.clip();
    furStrokes(ctx, k, face.S, fur, rng, 60, 0, face.S.length, 0.025);
    innerShade(ctx, fp, k, 0.4, 4, 0.06);
    ctx.restore();
    fp();
    ctx.strokeStyle = INK;
    ctx.lineWidth = OUT(k);
    ctx.stroke();
  }
  ears(ctx, k, spec, S4, keys, fur, rng);
  if (spec.antlers) antlers(ctx, k, S4, keys, spec);
  eyes(ctx, k, spec, S4, keys, !L.eyes || L.eyes === "#4a7bb7" ? type === "ape" ? "#6a4a2a" : "#d4a22a" : L.eyes, type === "cat");
  noseAndMouth(ctx, k, spec, S4, fur);
  if (spec.whiskers) whiskers(ctx, k, S4);
  if (spec.tusks) {
    const m = S4[12];
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      const x = m.x + m.nx * side * m.w * 0.9, y = m.y + m.ny * side * m.w * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + m.nx * side * k * 0.05, y + m.ny * side * k * 0.05, x + m.nx * side * k * 0.04 - m.tx * k * 0.05, y + m.ny * side * k * 0.04 - m.ty * k * 0.05);
      ctx.strokeStyle = INK;
      ctx.lineWidth = k * 0.024;
      ctx.stroke();
      ctx.strokeStyle = "#f2ead8";
      ctx.lineWidth = k * 0.014;
      ctx.stroke();
    }
  }
}
var STEEL_L = "#eef1f5";
var STEEL = "#b4bbc5";
var STEEL_D = "#6c737d";
function atHand(ctx, hand, tip, fn) {
  ctx.save();
  ctx.translate(hand[0], hand[1]);
  ctx.rotate(Math.atan2(tip[0] - hand[0], -(tip[1] - hand[1])));
  fn(Math.hypot(tip[0] - hand[0], tip[1] - hand[1]));
  ctx.restore();
}
function bladeLocal(ctx, k, y0, y1, w, { point = 0.16, fuller = true, taperTo = 0.8 } = {}) {
  const len = y0 - y1, yp = y1 + len * point;
  const L = [[-w, y0], [-w * taperTo, yp], [0, y1]], R = [[w, y0], [w * taperTo, yp], [0, y1]];
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(-w, y0);
    ctx.lineTo(-w * taperTo, yp);
    ctx.quadraticCurveTo(-w * taperTo * 0.6, y1 + len * 0.05, 0, y1);
    ctx.quadraticCurveTo(w * taperTo * 0.6, y1 + len * 0.05, w * taperTo, yp);
    ctx.lineTo(w, y0);
    ctx.closePath();
  };
  shadowOn2(ctx, k, 0.55);
  outline();
  ctx.fillStyle = STEEL;
  ctx.fill();
  shadowOff2(ctx);
  ctx.save();
  outline();
  ctx.clip();
  ctx.fillStyle = lin(ctx, 0, y0, 0, y1, [[0, "#d9dee6"], [1, STEEL_L]]);
  ctx.fillRect(-w * 1.1, y1, w * 1.1, len);
  ctx.fillStyle = lin(ctx, 0, y0, 0, y1, [[0, STEEL_D], [1, "#9aa2ad"]]);
  ctx.fillRect(0, y1, w * 1.1, len);
  if (fuller) {
    ctx.strokeStyle = "rgba(60,66,76,0.55)";
    ctx.lineWidth = Math.max(0.8, w * 0.35);
    line2(ctx, 0, y0 - len * 0.02, 0, y1 + len * 0.32);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = Math.max(0.5, w * 0.12);
    line2(ctx, -w * 0.22, y0 - len * 0.02, -w * 0.22, y1 + len * 0.32);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = Math.max(0.5, k * 5e-3);
  line2(ctx, -w * 0.92, y0, -w * taperTo * 0.95, yp);
  ctx.restore();
  outline();
  ctx.strokeStyle = "rgba(20,22,26,0.7)";
  ctx.lineWidth = OUT(k) * 0.9;
  ctx.stroke();
}
function guardLocal(ctx, k, y, half, col, curve = 0.02) {
  ctx.beginPath();
  ctx.moveTo(-half, y + k * curve);
  ctx.quadraticCurveTo(-half * 0.5, y - k * 0.012, 0, y - k * 0.014);
  ctx.quadraticCurveTo(half * 0.5, y - k * 0.012, half, y + k * curve);
  ctx.lineTo(half, y + k * curve + k * 0.02);
  ctx.quadraticCurveTo(half * 0.5, y + k * 0.012, 0, y + k * 0.016);
  ctx.quadraticCurveTo(-half * 0.5, y + k * 0.012, -half, y + k * curve + k * 0.02);
  ctx.closePath();
  shadowOn2(ctx, k, 0.4);
  fillStroke(ctx, lin(ctx, 0, y - k * 0.02, 0, y + k * 0.03, [[0, shade(col, 0.35)], [1, shade(col, -0.35)]]), INK, OUT(k) * 0.8);
  shadowOff2(ctx);
  for (const s of [-1, 1]) {
    circle2(ctx, s * half, y + k * curve + k * 0.01, k * 0.016);
    fillStroke(ctx, lit2(ctx, s * half, y + k * curve, k * 0.016, col, 0.45), INK, OUT(k) * 0.7);
  }
  rr2(ctx, -k * 0.02, y - k * 0.022, k * 0.04, k * 0.044, k * 0.01);
  fillStroke(ctx, lit2(ctx, 0, y, k * 0.03, col, 0.4), INK, OUT(k) * 0.7);
}
function gripLocal(ctx, k, y0, y1, w, col = "#4a2e1c") {
  rr2(ctx, -w, y1, w * 2, y0 - y1, w * 0.6);
  fillStroke(ctx, lin(ctx, -w, 0, w, 0, [[0, shade(col, 0.2)], [1, shade(col, -0.3)]]), INK, OUT(k) * 0.8);
  ctx.strokeStyle = "rgba(0,0,0,0.4)";
  ctx.lineWidth = Math.max(0.5, k * 5e-3);
  for (let y = y1 + w * 0.8; y < y0 - w * 0.4; y += w * 1.1) line2(ctx, -w, y + w * 0.4, w, y - w * 0.4);
}
function pommelLocal(ctx, k, y, r, col) {
  circle2(ctx, 0, y, r);
  fillStroke(ctx, lit2(ctx, 0, y, r, col, 0.5), INK, OUT(k) * 0.8);
}
function haftLocal(ctx, k, y0, y1, w, rng, wrapAt = []) {
  rr2(ctx, -w, y1, w * 2, y0 - y1, w);
  shadowOn2(ctx, k, 0.45);
  ctx.fillStyle = WOOD;
  ctx.fill();
  shadowOff2(ctx);
  ctx.fillStyle = lin(ctx, -w, 0, w, 0, [[0, "#9a6a40"], [0.45, "#7a4f2e"], [1, "#4a2e1a"]]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUT(k) * 0.8;
  ctx.stroke();
  ctx.save();
  rr2(ctx, -w, y1, w * 2, y0 - y1, w);
  ctx.clip();
  ctx.strokeStyle = "rgba(40,22,10,0.35)";
  ctx.lineWidth = Math.max(0.5, k * 4e-3);
  for (let i = 0; i < 3; i++) {
    const x = rand(rng, -w * 0.6, w * 0.6);
    line2(ctx, x, y0, x + rand(rng, -w * 0.3, w * 0.3), y1);
  }
  ctx.restore();
  for (const [a, b] of wrapAt) {
    rr2(ctx, -w * 1.15, b, w * 2.3, a - b, w * 0.4);
    fillStroke(ctx, lin(ctx, -w, 0, w, 0, [[0, "#6a4a32"], [1, "#2e1e14"]]), INK, OUT(k) * 0.7);
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = Math.max(0.5, k * 4e-3);
    for (let y = b + w * 0.5; y < a; y += w * 0.9) line2(ctx, -w * 1.15, y + w * 0.35, w * 1.15, y - w * 0.35);
  }
}
function sword(ctx, k, L, len, size = 1) {
  const trim = L.trim || "#c9a24a";
  pommelLocal(ctx, k, k * 0.1 * size, k * 0.026 * size, trim);
  gripLocal(ctx, k, k * 0.085 * size, -k * 0.035 * size, k * 0.017 * size);
  bladeLocal(ctx, k, -k * 0.05 * size, -len, k * 0.033 * size, { point: 0.14 });
  guardLocal(ctx, k, -k * 0.045 * size, k * 0.11 * size, trim);
}
function weaponTop(ctx, k, L, hands, rng = mulberry32(3)) {
  const [lh, rh] = hands;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  switch (L.weapon) {
    case "sword":
      atHand(ctx, rh, [rh[0] + k * 0.12, rh[1] - k * 0.62], (len) => sword(ctx, k, L, len));
      break;
    case "dagger":
      atHand(ctx, rh, [rh[0] + k * 0.06, rh[1] - k * 0.3], (len) => {
        pommelLocal(ctx, k, k * 0.07, k * 0.02, DARKMETAL);
        gripLocal(ctx, k, k * 0.06, -k * 0.025, k * 0.014, "#3a2a20");
        bladeLocal(ctx, k, -k * 0.035, -len, k * 0.026, { point: 0.35, fuller: false, taperTo: 0.9 });
        guardLocal(ctx, k, -k * 0.032, k * 0.05, METAL, 8e-3);
      });
      break;
    case "greatsword": {
      const mid = [(lh[0] + rh[0]) / 2, (lh[1] + rh[1]) / 2 + k * 0.02];
      atHand(ctx, mid, [0, -k * 1], (len) => {
        pommelLocal(ctx, k, k * 0.17, k * 0.034, L.trim || "#c9a24a");
        gripLocal(ctx, k, k * 0.15, -k * 0.06, k * 0.02);
        bladeLocal(ctx, k, -k * 0.08, -len, k * 0.048, { point: 0.12 });
        rr2(ctx, -k * 0.03, -k * 0.16, k * 0.06, k * 0.08, k * 5e-3);
        ctx.fillStyle = "rgba(60,66,76,0.4)";
        ctx.fill();
        guardLocal(ctx, k, -k * 0.075, k * 0.17, L.trim || "#c9a24a", 0.03);
      });
      break;
    }
    case "axe":
      atHand(ctx, rh, [rh[0] + k * 0.1, rh[1] - k * 0.55], (len) => {
        haftLocal(ctx, k, k * 0.1, -len - k * 0.03, k * 0.022, rng, [[k * 0.05, -k * 0.04], [-len + k * 0.1, -len + k * 0.06]]);
        const y = -len;
        const blade = () => {
          ctx.beginPath();
          ctx.moveTo(k * 0.015, y - k * 0.045);
          ctx.lineTo(k * 0.08, y - k * 0.06);
          ctx.quadraticCurveTo(k * 0.15, y - k * 0.11, k * 0.2, y - k * 0.13);
          ctx.quadraticCurveTo(k * 0.245, y - k * 0.02, k * 0.2, y + k * 0.13);
          ctx.quadraticCurveTo(k * 0.13, y + k * 0.1, k * 0.08, y + k * 0.03);
          ctx.lineTo(k * 0.015, y + k * 0.035);
          ctx.closePath();
        };
        shadowOn2(ctx, k, 0.55);
        blade();
        ctx.fillStyle = STEEL;
        ctx.fill();
        shadowOff2(ctx);
        blade();
        ctx.fillStyle = lin(ctx, k * 0.02, 0, k * 0.24, 0, [[0, "#5d646e"], [0.6, "#a3aab4"], [0.85, "#d6dbe2"], [1, "#f4f6f9"]]);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = OUT(k) * 0.9;
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.8)";
        ctx.lineWidth = Math.max(0.6, k * 7e-3);
        ctx.beginPath();
        ctx.moveTo(k * 0.205, y - k * 0.12);
        ctx.quadraticCurveTo(k * 0.238, y - k * 0.02, k * 0.198, y + k * 0.12);
        ctx.stroke();
        poly(ctx, [[-k * 0.015, y - k * 0.03], [-k * 0.085, y - k * 5e-3], [-k * 0.015, y + k * 0.025]]);
        fillStroke(ctx, lin(ctx, 0, y - k * 0.03, 0, y + k * 0.03, [[0, "#c2c8d0"], [1, "#5d646e"]]), INK, OUT(k) * 0.8);
        rr2(ctx, -k * 0.026, y - k * 0.05, k * 0.052, k * 0.09, k * 0.01);
        fillStroke(ctx, lin(ctx, -k * 0.026, 0, k * 0.026, 0, [[0, "#8d949e"], [1, "#4a5058"]]), INK, OUT(k) * 0.7);
        ctx.fillStyle = "#d8dde4";
        for (const yy of [-0.03, 0.02]) {
          circle2(ctx, 0, y + k * yy, k * 7e-3);
          ctx.fill();
        }
      });
      break;
    case "spear":
      atHand(ctx, rh, [rh[0], -k * 1], (len) => {
        haftLocal(ctx, k, k * 0.5, -len + k * 0.08, k * 0.019, rng, [[k * 0.04, -k * 0.05]]);
        const y = -len;
        rr2(ctx, -k * 0.022, y + k * 0.06, k * 0.044, k * 0.06, k * 0.012);
        fillStroke(ctx, lin(ctx, -k * 0.02, 0, k * 0.02, 0, [[0, "#9aa1ab"], [1, "#4a5058"]]), INK, OUT(k) * 0.7);
        ctx.strokeStyle = "#3a2618";
        ctx.lineWidth = k * 6e-3;
        for (let i = 0; i < 3; i++) line2(ctx, -k * 0.022, y + k * (0.075 + i * 0.015), k * 0.022, y + k * (0.07 + i * 0.015));
        const leaf = () => {
          ctx.beginPath();
          ctx.moveTo(0, y - k * 0.1);
          ctx.quadraticCurveTo(k * 0.06, y - k * 0.01, k * 0.012, y + k * 0.065);
          ctx.lineTo(-k * 0.012, y + k * 0.065);
          ctx.quadraticCurveTo(-k * 0.06, y - k * 0.01, 0, y - k * 0.1);
          ctx.closePath();
        };
        shadowOn2(ctx, k, 0.5);
        leaf();
        ctx.fillStyle = STEEL;
        ctx.fill();
        shadowOff2(ctx);
        ctx.save();
        leaf();
        ctx.clip();
        ctx.fillStyle = STEEL_L;
        ctx.fillRect(-k * 0.07, y - k * 0.11, k * 0.07, k * 0.18);
        ctx.fillStyle = STEEL_D;
        ctx.fillRect(0, y - k * 0.11, k * 0.07, k * 0.18);
        ctx.restore();
        leaf();
        ctx.strokeStyle = INK;
        ctx.lineWidth = OUT(k) * 0.8;
        ctx.stroke();
        ctx.strokeStyle = "rgba(40,44,50,0.6)";
        ctx.lineWidth = Math.max(0.6, k * 6e-3);
        line2(ctx, 0, y - k * 0.09, 0, y + k * 0.06);
      });
      break;
    case "mace":
      atHand(ctx, rh, [rh[0] + k * 0.06, rh[1] - k * 0.44], (len) => {
        haftLocal(ctx, k, k * 0.07, -len + k * 0.02, k * 0.018, rng, [[k * 0.05, -k * 0.05]]);
        pommelLocal(ctx, k, k * 0.08, k * 0.02, DARKMETAL);
        const y = -len;
        const n = 7, ro = k * 0.085, ri = k * 0.05;
        const pts2 = [];
        for (let i = 0; i < n * 2; i++) {
          const a = i / (n * 2) * TAU - Math.PI / 2;
          const r = i % 2 ? ri : ro;
          pts2.push([Math.cos(a) * r, y + Math.sin(a) * r]);
        }
        shadowOn2(ctx, k, 0.6);
        poly(ctx, pts2);
        ctx.fillStyle = STEEL;
        ctx.fill();
        shadowOff2(ctx);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU - Math.PI / 2, b = a + Math.PI / n, c = a - Math.PI / n;
          poly(ctx, [[0, y], [Math.cos(c) * ri, y + Math.sin(c) * ri], [Math.cos(a) * ro, y + Math.sin(a) * ro], [Math.cos(b) * ri, y + Math.sin(b) * ri]]);
          const l = 0.5 + 0.5 * Math.cos(a + Math.PI * 0.75);
          ctx.fillStyle = shade(STEEL, -0.45 + l * 0.75);
          ctx.fill();
        }
        poly(ctx, pts2);
        ctx.strokeStyle = INK;
        ctx.lineWidth = OUT(k) * 0.9;
        ctx.stroke();
        circle2(ctx, 0, y, k * 0.03);
        fillStroke(ctx, lit2(ctx, 0, y, k * 0.03, "#c8ced6", 0.6), INK, OUT(k) * 0.7);
      });
      break;
    case "staff": {
      const x = (lh[0] + rh[0]) / 2 + k * 0.04;
      atHand(ctx, [x, k * 0], [x, -k * 0.86], (len) => {
        const pts2 = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          pts2.push([Math.sin(t * 9 + 1) * k * 0.01, k * 0.45 - (k * 0.45 + len) * t, k * (0.028 - t * 8e-3) * (1 + 0.15 * Math.sin(t * 23))]);
        }
        const R = ribbon(pts2, 4);
        const sp = () => smooth(ctx, R.outline);
        shadowOn2(ctx, k, 0.5);
        sp();
        ctx.fillStyle = WOOD;
        ctx.fill();
        shadowOff2(ctx);
        sp();
        ctx.fillStyle = lin(ctx, -k * 0.03, 0, k * 0.03, 0, [[0, "#a0744a"], [0.5, "#74492a"], [1, "#3e2616"]]);
        ctx.fill();
        ctx.save();
        sp();
        ctx.clip();
        ctx.strokeStyle = "rgba(30,15,5,0.35)";
        ctx.lineWidth = Math.max(0.5, k * 4e-3);
        for (let i = 0; i < 4; i++) {
          const ox = rand(rng, -0.012, 0.012) * k;
          ctx.beginPath();
          ctx.moveTo(ox, k * 0.45);
          ctx.bezierCurveTo(ox + k * 0.02, 0, ox - k * 0.02, -len * 0.5, ox, -len);
          ctx.stroke();
        }
        for (let i = 0; i < 3; i++) {
          const yy = rand(rng, -len * 0.8, k * 0.3);
          ell(ctx, rand(rng, -8e-3, 8e-3) * k, yy, k * 0.012, k * 8e-3);
          ctx.fillStyle = "rgba(40,20,8,0.55)";
          ctx.fill();
        }
        ctx.restore();
        sp();
        ctx.strokeStyle = INK;
        ctx.lineWidth = OUT(k) * 0.8;
        ctx.stroke();
        const y = -len - k * 0.03;
        ctx.strokeStyle = "#5a3a22";
        ctx.lineWidth = k * 0.016;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * k * 0.01, y + k * 0.06);
          ctx.quadraticCurveTo(s * k * 0.075, y + k * 0.02, s * k * 0.035, y - k * 0.06);
          ctx.stroke();
        }
        glow(ctx, 0, y, k * 0.24, "#8fd0ff", 0.65);
        const cr = [[0, y - k * 0.075], [k * 0.042, y - k * 0.01], [0, y + k * 0.05], [-k * 0.042, y - k * 0.01]];
        const facets = [[cr[0], cr[1], [0, y]], [cr[1], cr[2], [0, y]], [cr[2], cr[3], [0, y]], [cr[3], cr[0], [0, y]]];
        const fc = ["#e6f7ff", "#7cc4f0", "#3d86c4", "#a8dcff"];
        facets.forEach((f, i) => {
          poly(ctx, f);
          ctx.fillStyle = fc[i];
          ctx.fill();
        });
        poly(ctx, cr);
        ctx.strokeStyle = "rgba(20,40,70,0.7)";
        ctx.lineWidth = OUT(k) * 0.8;
        ctx.stroke();
      });
      break;
    }
    case "bow": {
      const cx = lh[0], cy = lh[1];
      ctx.save();
      const tipL = [cx - k * 0.44, cy + k * 0.15], tipR = [cx + k * 0.44, cy + k * 0.15];
      const limb = (s) => {
        const pts2 = [[cx, cy], [cx + s * k * 0.15, cy - k * 0.07], [cx + s * k * 0.32, cy - k * 0.03], [cx + s * k * 0.42, cy + k * 0.08], [cx + s * k * 0.47, cy + k * 0.1]];
        return pts2;
      };
      for (const pass of [0, 1]) for (const s of [-1, 1]) {
        const pts2 = limb(s);
        ctx.strokeStyle = pass ? lin(ctx, cx, cy - k * 0.08, cx, cy + k * 0.1, [[0, "#9a6a40"], [1, "#4a2e1a"]]) : INK;
        ctx.lineWidth = k * (pass ? 0.03 : 0.042);
        if (!pass) shadowOn2(ctx, k, 0.45);
        smooth(ctx, pts2, false);
        ctx.stroke();
        shadowOff2(ctx);
      }
      rr2(ctx, cx - k * 0.035, cy - k * 0.03, k * 0.07, k * 0.04, k * 0.012);
      fillStroke(ctx, "#3a2418", INK, OUT(k) * 0.7);
      ctx.strokeStyle = "rgba(235,230,215,0.95)";
      ctx.lineWidth = Math.max(0.8, k * 8e-3);
      line2(ctx, tipL[0] - k * 0.025, tipL[1] - k * 0.04, rh[0], rh[1]);
      line2(ctx, rh[0], rh[1], tipR[0] + k * 0.025, tipR[1] - k * 0.04);
      const ay = cy - k * 0.36;
      ctx.strokeStyle = "#8a6a4a";
      ctx.lineWidth = k * 0.012;
      line2(ctx, rh[0], rh[1], cx, ay + k * 0.04);
      poly(ctx, [[cx, ay - k * 0.03], [cx + k * 0.022, ay + k * 0.04], [cx - k * 0.022, ay + k * 0.04]]);
      fillStroke(ctx, lin(ctx, cx - k * 0.02, 0, cx + k * 0.02, 0, [[0, STEEL_L], [1, STEEL_D]]), INK, OUT(k) * 0.7);
      const fa = Math.atan2(ay - rh[1], cx - rh[0]);
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(rh[0] + Math.cos(fa) * k * 0.03, rh[1] + Math.sin(fa) * k * 0.03);
        ctx.rotate(fa);
        poly(ctx, [[0, 0], [k * 0.07, 0], [k * 0.05, s * k * 0.025], [-k * 5e-3, s * k * 0.022]]);
        fillStroke(ctx, s < 0 ? "#c8b8a0" : "#a03a2a", "rgba(0,0,0,0.45)", OUT(k) * 0.6);
        ctx.restore();
      }
      ctx.restore();
      break;
    }
    case "crossbow": {
      const x = (lh[0] + rh[0]) / 2, y = Math.min(lh[1], rh[1]) + k * 0.06;
      atHand(ctx, [x, y], [x, y - k * 0.6], (len) => {
        ctx.beginPath();
        ctx.moveTo(-k * 0.045, k * 0.06);
        ctx.lineTo(k * 0.045, k * 0.06);
        ctx.lineTo(k * 0.03, -len * 0.75);
        ctx.lineTo(k * 0.022, -len);
        ctx.lineTo(-k * 0.022, -len);
        ctx.lineTo(-k * 0.03, -len * 0.75);
        ctx.closePath();
        shadowOn2(ctx, k, 0.5);
        ctx.fillStyle = WOOD;
        ctx.fill();
        shadowOff2(ctx);
        ctx.fillStyle = lin(ctx, -k * 0.045, 0, k * 0.045, 0, [[0, "#9a6a40"], [0.5, "#6e4528"], [1, "#3e2616"]]);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = OUT(k) * 0.8;
        ctx.stroke();
        ctx.strokeStyle = "rgba(20,10,4,0.6)";
        ctx.lineWidth = k * 8e-3;
        line2(ctx, 0, -k * 0.05, 0, -len + k * 0.02);
        const py = -len * 0.82;
        for (const pass of [0, 1]) {
          ctx.strokeStyle = pass ? lin(ctx, 0, py - k * 0.1, 0, py + k * 0.05, [[0, "#c8ced6"], [1, "#4f565f"]]) : INK;
          ctx.lineWidth = k * (pass ? 0.026 : 0.038);
          ctx.beginPath();
          ctx.moveTo(-k * 0.3, py + k * 0.07);
          ctx.quadraticCurveTo(-k * 0.16, py - k * 0.06, 0, py - k * 0.035);
          ctx.quadraticCurveTo(k * 0.16, py - k * 0.06, k * 0.3, py + k * 0.07);
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(235,230,215,0.95)";
        ctx.lineWidth = Math.max(0.8, k * 7e-3);
        line2(ctx, -k * 0.3, py + k * 0.07, 0, -len * 0.35);
        line2(ctx, 0, -len * 0.35, k * 0.3, py + k * 0.07);
        ctx.strokeStyle = "#5a3e28";
        ctx.lineWidth = k * 0.012;
        line2(ctx, 0, -len * 0.35, 0, -len - k * 0.03);
        poly(ctx, [[0, -len - k * 0.07], [k * 0.016, -len - k * 0.025], [-k * 0.016, -len - k * 0.025]]);
        fillStroke(ctx, STEEL, INK, OUT(k) * 0.6);
        ctx.strokeStyle = DARKMETAL;
        ctx.lineWidth = k * 0.012;
        ctx.beginPath();
        ctx.arc(0, -len - k * 0.01, k * 0.035, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      });
      break;
    }
  }
}
function offhandTop(ctx, k, L, hand, rng = mulberry32(5)) {
  const [x, y] = hand;
  switch (L.offhand) {
    case "shield": {
      const r = k * 0.3, cx = x - k * 0.05, cy = y + k * 0.05;
      const face = L.outfit || "#7a2a2a", trim = L.trim || METAL;
      shadowOn2(ctx, k, 0.9);
      circle2(ctx, cx, cy, r);
      ctx.fillStyle = "#6a4a2e";
      ctx.fill();
      shadowOff2(ctx);
      ctx.save();
      circle2(ctx, cx, cy, r);
      ctx.clip();
      const planks = 5;
      for (let i = 0; i < planks; i++) {
        const x0 = cx - r + i * 2 * r / planks;
        ctx.fillStyle = shade("#7a5636", rand(rng, -0.12, 0.1));
        ctx.fillRect(x0, cy - r, 2 * r / planks + 1, r * 2);
      }
      ctx.strokeStyle = "rgba(30,18,8,0.5)";
      ctx.lineWidth = Math.max(0.6, k * 5e-3);
      for (let i = 1; i < planks; i++) {
        const x0 = cx - r + i * 2 * r / planks;
        line2(ctx, x0, cy - r, x0, cy + r);
      }
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, -Math.PI / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, Math.PI / 2, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = `rgba(${rng() < 0.5 ? "255,240,220" : "20,10,4"},${rand(rng, 0.05, 0.12)})`;
        circle2(ctx, cx + rand(rng, -r, r), cy + rand(rng, -r, r), k * rand(rng, 6e-3, 0.02));
        ctx.fill();
      }
      const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
      g.addColorStop(0, "rgba(255,255,255,0.18)");
      g.addColorStop(0.7, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.35)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      ctx.strokeStyle = lin(ctx, cx - r, cy - r, cx + r, cy + r, [[0, "#d8dde4"], [0.5, "#8d949e"], [1, "#4a5058"]]);
      ctx.lineWidth = k * 0.032;
      circle2(ctx, cx, cy, r - k * 0.014);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = OUT(k);
      circle2(ctx, cx, cy, r);
      ctx.stroke();
      ctx.fillStyle = "#e8ecf0";
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU;
        circle2(ctx, cx + Math.cos(a) * (r - k * 0.014), cy + Math.sin(a) * (r - k * 0.014), k * 6e-3);
        ctx.fill();
      }
      circle2(ctx, cx, cy, r * 0.27);
      fillStroke(ctx, lit2(ctx, cx, cy, r * 0.27, trim === METAL ? "#9aa1ab" : trim, 0.55), INK, OUT(k));
      circle2(ctx, cx - r * 0.08, cy - r * 0.09, r * 0.07);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fill();
      break;
    }
    case "torch": {
      atHand(ctx, [x, y + k * 0.05], [x - k * 0.05, y - k * 0.3], (len) => {
        haftLocal(ctx, k, 0, -len, k * 0.018, rng);
        rr2(ctx, -k * 0.03, -len - k * 0.03, k * 0.06, k * 0.06, k * 0.015);
        fillStroke(ctx, "#3a2a1e", INK, OUT(k) * 0.7);
        ctx.strokeStyle = "rgba(200,170,120,0.5)";
        ctx.lineWidth = k * 5e-3;
        for (let i = 0; i < 3; i++) line2(ctx, -k * 0.03, -len - k * 0.02 + i * k * 0.018, k * 0.03, -len - k * 0.01 + i * k * 0.018);
      });
      const fx = x - k * 0.06, fy = y - k * 0.38;
      glow(ctx, fx, fy, k * 0.34, "#ffb347", 0.6);
      const layers = [["#c8300a", 0.11], ["#ff6a12", 0.088], ["#ffaa30", 0.065], ["#ffe08a", 0.042], ["#fff8dc", 0.022]];
      for (const [c, r] of layers) {
        ctx.beginPath();
        ctx.moveTo(fx, fy - k * r * 1.9);
        ctx.bezierCurveTo(fx + k * r * 0.9, fy - k * r * 0.6, fx + k * r * 1.1, fy + k * r * 0.6, fx, fy + k * r);
        ctx.bezierCurveTo(fx - k * r * 1.1, fy + k * r * 0.6, fx - k * r * 0.9, fy - k * r * 0.6, fx, fy - k * r * 1.9);
        ctx.fillStyle = c;
        ctx.fill();
      }
      for (let i = 0; i < 5; i++) {
        circle2(ctx, fx + rand(rng, -0.08, 0.08) * k, fy - rand(rng, 0.12, 0.3) * k, k * 7e-3);
        ctx.fillStyle = "#ffd060";
        ctx.fill();
      }
      break;
    }
    case "book": {
      const cx = x, cy = y - k * 0.12, w = k * 0.13, h = k * 0.17;
      shadowOn2(ctx, k, 0.6);
      rr2(ctx, cx - w - k * 0.012, cy - h / 2 - k * 0.01, (w + k * 0.012) * 2, h + k * 0.02, k * 0.012);
      ctx.fillStyle = "#5a2418";
      ctx.fill();
      shadowOff2(ctx);
      rr2(ctx, cx - w - k * 0.012, cy - h / 2 - k * 0.01, (w + k * 0.012) * 2, h + k * 0.02, k * 0.012);
      fillStroke(ctx, lin(ctx, 0, cy - h, 0, cy + h, [[0, "#7a3424"], [1, "#3e140c"]]), INK, OUT(k) * 0.8);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy - h / 2 + k * 8e-3);
        ctx.quadraticCurveTo(cx + s * w * 0.5, cy - h / 2 - k * 0.012, cx + s * w, cy - h / 2 + k * 4e-3);
        ctx.lineTo(cx + s * w, cy + h / 2 - k * 4e-3);
        ctx.quadraticCurveTo(cx + s * w * 0.5, cy + h / 2 - k * 0.02, cx, cy + h / 2 - k * 4e-3);
        ctx.closePath();
        fillStroke(ctx, lin(ctx, cx, 0, cx + s * w, 0, [[0, "#cfc5a8"], [0.25, "#f2ead6"], [1, "#e6dcc2"]]), "rgba(60,40,20,0.5)", OUT(k) * 0.6);
        ctx.strokeStyle = "rgba(60,40,30,0.45)";
        ctx.lineWidth = Math.max(0.5, k * 5e-3);
        for (let i = 0; i < 6; i++) {
          const yy = cy - h / 2 + k * 0.03 + i * h * 0.13;
          line2(ctx, cx + s * w * 0.18, yy, cx + s * w * rand(rng, 0.6, 0.85), yy);
        }
      }
      ctx.strokeStyle = "#8a1a1a";
      ctx.lineWidth = k * 0.01;
      line2(ctx, cx + k * 0.01, cy + h / 2, cx + k * 0.02, cy + h / 2 + k * 0.06);
      break;
    }
    case "dagger":
      atHand(ctx, hand, [x - k * 0.06, y - k * 0.28], (len) => {
        gripLocal(ctx, k, k * 0.05, -k * 0.02, k * 0.012, "#3a2a20");
        bladeLocal(ctx, k, -k * 0.03, -len, k * 0.022, { point: 0.35, fuller: false, taperTo: 0.9 });
        guardLocal(ctx, k, -k * 0.028, k * 0.04, METAL, 6e-3);
      });
      break;
    case "orb": {
      const oy = y - k * 0.08, r = k * 0.075;
      glow(ctx, x, oy, k * 0.26, "#c070ff", 0.65);
      circle2(ctx, x, oy, r);
      ctx.fillStyle = lit2(ctx, x, oy, r, "#7a3ad0", 0.5);
      ctx.fill();
      ctx.save();
      circle2(ctx, x, oy, r);
      ctx.clip();
      ctx.strokeStyle = "rgba(240,210,255,0.6)";
      ctx.lineWidth = k * 8e-3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(x + Math.cos(i * 2.1) * r * 0.3, oy + Math.sin(i * 2.1) * r * 0.3, r * 0.55, i * 2, i * 2 + 2.2);
        ctx.stroke();
      }
      ctx.restore();
      circle2(ctx, x, oy, r);
      ctx.strokeStyle = "rgba(40,10,70,0.7)";
      ctx.lineWidth = OUT(k) * 0.8;
      ctx.stroke();
      ell(ctx, x - r * 0.35, oy - r * 0.4, r * 0.3, r * 0.18, -0.6);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.fill();
      break;
    }
  }
}
function backGear(ctx, k, L, rng = mulberry32(9)) {
  if (L.weapon !== "bow" && L.weapon !== "crossbow") return;
  ctx.save();
  ctx.translate(k * 0.16, k * 0.22);
  ctx.rotate(0.5);
  shadowOn2(ctx, k, 0.6);
  rr2(ctx, -k * 0.05, -k * 0.25, k * 0.1, k * 0.42, k * 0.03);
  ctx.fillStyle = "#5a3a22";
  ctx.fill();
  shadowOff2(ctx);
  rr2(ctx, -k * 0.05, -k * 0.25, k * 0.1, k * 0.42, k * 0.03);
  fillStroke(ctx, lin(ctx, -k * 0.05, 0, k * 0.05, 0, [[0, "#7a5232"], [1, "#3e2616"]]), INK, OUT(k) * 0.8);
  ctx.strokeStyle = "#c9a24a";
  ctx.lineWidth = k * 0.01;
  line2(ctx, -k * 0.05, -k * 0.2, k * 0.05, -k * 0.2);
  line2(ctx, -k * 0.05, k * 0.1, k * 0.05, k * 0.1);
  for (let i = 0; i < 5; i++) {
    const fx = -k * 0.03 + i * k * 0.015, fy = -k * 0.26 - i % 2 * k * 0.02;
    for (const s of [-1, 1]) {
      poly(ctx, [[fx, fy], [fx + s * k * 0.014, fy - k * 0.01], [fx + s * k * 0.012, fy - k * 0.06], [fx, fy - k * 0.055]]);
      ctx.fillStyle = i % 2 ? "#e8e0d0" : "#a03a2a";
      ctx.fill();
    }
  }
  ctx.restore();
}
function catHead(ctx, k, L, rng) {
  portraitCat(ctx, k, L, rng, true);
}
function portraitCat(ctx, k, L, rng, headOnly = false) {
  const fur = L.fur, hy = -k * 0.02;
  const cream = "#f3ece0", stripe = "rgba(22,14,8,0.88)";
  const eyeCol = !L.eyes || L.eyes === "#4a7bb7" ? "#d9a22a" : L.eyes;
  if (!headOnly) {
    ell(ctx, 0, k * 0.82, k * 0.72, k * 0.45);
    fillStroke(ctx, lin(ctx, 0, k * 0.4, 0, k, [[0, fur], [1, shade(fur, -0.4)]]), INK, OUT(k));
    ctx.save();
    ell(ctx, 0, k * 0.82, k * 0.72, k * 0.45);
    ctx.clip();
    const g = ctx.createRadialGradient(0, k * 0.55, 0, 0, k * 0.6, k * 0.32);
    g.addColorStop(0, rgba(cream, 0.95));
    g.addColorStop(1, rgba(cream, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-k, k * 0.3, k * 2, k);
    if (L.pattern === "stripes") {
      ctx.fillStyle = stripe;
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
        taper(ctx, [sd * k * (0.7 - i * 0.04), k * (0.5 + i * 0.1)], [sd * k * (0.55 - i * 0.03), k * (0.52 + i * 0.1)], [sd * k * (0.45 - i * 0.03), k * (0.56 + i * 0.1)], [sd * k * (0.38 - i * 0.02), k * (0.6 + i * 0.1)], k * 0.03, k * 4e-3, 8);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(0, hy);
  ctx.scale(1.12, 1.12);
  ctx.translate(0, -hy);
  if (L.pattern === "mane") {
    const pts2 = [];
    for (let i = 0; i < 36; i++) {
      const a = i / 36 * TAU;
      const r = k * (i % 2 ? 0.52 : 0.6) * rand(rng, 0.92, 1.06);
      pts2.push([Math.cos(a) * r, hy + k * 0.05 + Math.sin(a) * r * 0.95]);
    }
    smooth(ctx, pts2);
    fillStroke(ctx, lit2(ctx, 0, hy, k * 0.6, shade(fur, -0.3), 0.25), INK, OUT(k));
    ctx.save();
    smooth(ctx, pts2);
    ctx.clip();
    ctx.lineCap = "round";
    for (let i = 0; i < 260; i++) {
      const a = rand(rng, 0, TAU), r = k * rand(rng, 0.2, 0.58);
      const x = Math.cos(a) * r, y = hy + k * 0.05 + Math.sin(a) * r;
      ctx.strokeStyle = rng() < 0.5 ? "rgba(255,230,190,0.2)" : "rgba(40,20,5,0.28)";
      ctx.lineWidth = Math.max(0.7, k * 9e-3);
      line2(ctx, x, y, x + Math.cos(a) * k * 0.07, y + Math.sin(a) * k * 0.07);
    }
    ctx.restore();
  }
  for (const sd of [-1, 1]) {
    const ex = sd * k * 0.3, ey = hy - k * 0.36;
    circle2(ctx, ex, ey, k * 0.105);
    fillStroke(ctx, lit2(ctx, ex, ey, k * 0.1, shade(fur, -0.1), 0.2), INK, OUT(k));
    ctx.beginPath();
    ctx.arc(ex, ey, k * 0.105, Math.PI * 1.05, Math.PI * 1.95);
    ctx.strokeStyle = "rgba(20,14,10,0.85)";
    ctx.lineWidth = k * 0.025;
    ctx.stroke();
    circle2(ctx, ex + sd * k * 5e-3, ey + k * 0.015, k * 0.06);
    ctx.fillStyle = rgba(cream, 0.9);
    ctx.fill();
    ctx.strokeStyle = "rgba(120,90,70,0.5)";
    ctx.lineWidth = k * 6e-3;
    for (let i = -2; i <= 2; i++) line2(ctx, ex + i * k * 0.012, ey + k * 0.06, ex + i * k * 0.02, ey - k * 0.02);
  }
  const head = [];
  const ruff = (sd) => {
    const out2 = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      out2.push([sd * k * (0.38 + Math.sin(t * Math.PI) * 0.07 + i % 2 * 0.035), hy + k * (-0.12 + t * 0.4)]);
    }
    return out2;
  };
  head.push([0, hy - k * 0.44], [k * 0.26, hy - k * 0.41], [k * 0.36, hy - k * 0.25], ...ruff(1), [k * 0.2, hy + k * 0.37], [0, hy + k * 0.42], [-k * 0.2, hy + k * 0.37], ...ruff(-1).reverse(), [-k * 0.36, hy - k * 0.25], [-k * 0.26, hy - k * 0.41]);
  const hp = () => smooth(ctx, head);
  shadowOn2(ctx, k, 0.8);
  hp();
  ctx.fillStyle = fur;
  ctx.fill();
  shadowOff2(ctx);
  hp();
  ctx.fillStyle = lit2(ctx, 0, hy - k * 0.15, k * 0.5, fur, 0.22);
  ctx.fill();
  ctx.save();
  hp();
  ctx.clip();
  for (const [x, y, r] of [[-0.24, 0.12, 0.17], [0.24, 0.12, 0.17], [-0.12, -0.17, 0.06], [0.12, -0.17, 0.06], [0, 0.2, 0.16]]) {
    const gg = ctx.createRadialGradient(x * k, hy + y * k, 0, x * k, hy + y * k, r * k);
    gg.addColorStop(0, rgba(cream, 0.95));
    gg.addColorStop(0.6, rgba(cream, 0.6));
    gg.addColorStop(1, rgba(cream, 0));
    ctx.fillStyle = gg;
    circle2(ctx, x * k, hy + y * k, r * k);
    ctx.fill();
  }
  if (L.pattern === "stripes") {
    ctx.fillStyle = stripe;
    for (let i = 0; i < 4; i++) {
      const y = hy - k * (0.36 - i * 0.055), w = k * (0.05 + i * 0.012);
      taper(ctx, [-w, y], [-w * 0.4, y - k * 0.01], [w * 0.4, y - k * 0.01], [w, y], k * 0.016, k * 8e-3, 8);
      ctx.fill();
    }
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const y = hy - k * (0.2 - i * 0.1);
        taper(ctx, [sd * k * 0.42, y], [sd * k * 0.34, y + k * 0.01], [sd * k * 0.27, y + k * 0.03], [sd * k * (0.2 + i * 0.02), y + k * 0.05], k * 0.03, k * 4e-3, 8);
        ctx.fill();
      }
      taper(ctx, [sd * k * 0.2, hy - k * 0.4], [sd * k * 0.18, hy - k * 0.33], [sd * k * 0.2, hy - k * 0.27], [sd * k * 0.24, hy - k * 0.22], k * 0.02, k * 4e-3, 8);
      ctx.fill();
    }
  }
  if (L.pattern === "spots") {
    ctx.fillStyle = "rgba(25,16,10,0.75)";
    for (let i = 0; i < 40; i++) {
      const x = rand(rng, -0.36, 0.36) * k, y = hy + rand(rng, -0.4, 0.1) * k;
      if (Math.abs(x) < k * 0.14 && y > hy - k * 0.25) continue;
      circle2(ctx, x, y, k * rand(rng, 8e-3, 0.016));
      ctx.fill();
    }
  }
  ctx.lineCap = "round";
  for (let i = 0; i < 180; i++) {
    const x = rand(rng, -0.45, 0.45) * k, y = hy + rand(rng, -0.45, 0.42) * k;
    ctx.strokeStyle = rng() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.14)";
    ctx.lineWidth = Math.max(0.6, k * 6e-3);
    line2(ctx, x, y, x + Math.sign(x) * k * 0.025, y + k * 0.02);
  }
  innerShade(ctx, hp, k, 0.35, 5, 0.07);
  ctx.restore();
  hp();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUT(k) * 1.1;
  ctx.stroke();
  for (const sd of [-1, 1]) {
    const ex = sd * k * 0.13, ey = hy - k * 0.09;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(sd * -0.22);
    ctx.beginPath();
    ctx.moveTo(-k * 0.065, k * 5e-3);
    ctx.quadraticCurveTo(0, -k * 0.055, k * 0.065, -k * 5e-3);
    ctx.quadraticCurveTo(0, k * 0.045, -k * 0.065, k * 5e-3);
    ctx.closePath();
    ctx.fillStyle = "#15100c";
    ctx.fill();
    ctx.save();
    ctx.clip();
    circle2(ctx, 0, 0, k * 0.045);
    ctx.fillStyle = lit2(ctx, 0, 0, k * 0.045, eyeCol, 0.35);
    ctx.fill();
    circle2(ctx, 0, 0, k * 0.018);
    ctx.fillStyle = "#0a0806";
    ctx.fill();
    ctx.restore();
    circle2(ctx, -k * 0.015, -k * 0.015, k * 8e-3);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fill();
    ctx.restore();
  }
  for (const sd of [-1, 1]) {
    ell(ctx, sd * k * 0.075, hy + k * 0.15, k * 0.085, k * 0.07);
    ctx.fillStyle = lit2(ctx, sd * k * 0.075, hy + k * 0.15, k * 0.085, cream, 0.2);
    ctx.fill();
    ctx.fillStyle = "rgba(40,25,15,0.55)";
    for (let i = 0; i < 6; i++) {
      circle2(ctx, sd * k * (0.04 + i % 3 * 0.025), hy + k * (0.13 + Math.floor(i / 3) * 0.03), k * 5e-3);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.moveTo(-k * 0.06, hy + k * 0.04);
  ctx.quadraticCurveTo(0, hy + k * 0.025, k * 0.06, hy + k * 0.04);
  ctx.quadraticCurveTo(k * 0.03, hy + k * 0.1, 0, hy + k * 0.11);
  ctx.quadraticCurveTo(-k * 0.03, hy + k * 0.1, -k * 0.06, hy + k * 0.04);
  ctx.closePath();
  fillStroke(ctx, lit2(ctx, 0, hy + k * 0.06, k * 0.06, "#b06a62", 0.3), "rgba(30,15,10,0.8)", OUT(k));
  ctx.strokeStyle = "rgba(30,15,10,0.8)";
  ctx.lineWidth = Math.max(1, k * 0.01);
  line2(ctx, 0, hy + k * 0.11, 0, hy + k * 0.17);
  ctx.beginPath();
  ctx.moveTo(-k * 0.08, hy + k * 0.2);
  ctx.quadraticCurveTo(-k * 0.03, hy + k * 0.2, 0, hy + k * 0.17);
  ctx.quadraticCurveTo(k * 0.03, hy + k * 0.2, k * 0.08, hy + k * 0.2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(250,246,238,0.85)";
  ctx.lineWidth = Math.max(0.7, k * 6e-3);
  for (const sd of [-1, 1]) for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(sd * k * 0.1, hy + k * 0.15);
    ctx.quadraticCurveTo(sd * k * 0.3, hy + k * (0.13 + i * 0.04), sd * k * 0.5, hy + k * (0.1 + i * 0.07));
    ctx.stroke();
  }
  ctx.restore();
}
var TORSO = [[-0.43, 0.04], [-0.39, -0.06], [-0.21, -0.12], [0, -0.13], [0.21, -0.12], [0.39, -0.06], [0.43, 0.04], [0.41, 0.17], [0.23, 0.27], [0, 0.29], [-0.23, 0.27], [-0.41, 0.17]];
var LEATHER = "#6b4a2e";
function armPath(ctx, k, sh, hand, side, w0, w1) {
  const mx = (sh[0] + hand[0]) / 2, my = (sh[1] + hand[1]) / 2;
  const el = [mx + side * k * 0.07, my + k * 0.05];
  const R = ribbon([[sh[0], sh[1], w0], [el[0], el[1], (w0 + w1) / 2], [hand[0], hand[1], w1]], 8);
  return { R, el, path: () => smooth(ctx, R.outline) };
}
function fist(ctx, k, x, y, col, r, side) {
  ell(ctx, x, y, r, r * 0.9);
  fillStroke(ctx, lit2(ctx, x, y, r, col, 0.3), INK, OUT(k) * 0.8);
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = Math.max(0.5, k * 5e-3);
  for (const o of [-0.4, 0, 0.4]) line2(ctx, x + o * r, y - r * 0.85, x + o * r * 0.9, y - r * 0.35);
  ell(ctx, x - side * r * 0.7, y - r * 0.1, r * 0.35, r * 0.45, side * 0.5);
  ctx.fillStyle = lit2(ctx, x - side * r * 0.7, y, r * 0.4, col, 0.2);
  ctx.fill();
}
function topPerson(ctx, k, L, rng, skeleton, drawHead) {
  const skin = skeleton ? L.bone : L.skin;
  const twoHanded = ["greatsword", "staff", "crossbow"].includes(L.weapon);
  const bow = L.weapon === "bow";
  const lh = bow ? [-k * 0.12, -k * 0.55] : twoHanded ? [-k * 0.1, -k * 0.34] : [-k * 0.42, -k * 0.28];
  const rh = bow ? [k * 0.12, -k * 0.18] : twoHanded ? [k * 0.1, -k * 0.4] : [k * 0.42, -k * 0.3];
  const robe = L.armor === "robe";
  const torsoPts = TORSO.map(([x, y]) => [x * k * (robe ? 1.1 : 1), (y + (robe && y > 0.1 ? 0.04 : 0)) * k + k * 0.04]);
  const torso = () => smooth(ctx, torsoPts);
  const g1 = mulberry32(rng() * 1e9 | 0);
  if (L.cloak) {
    const hem = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      hem.push([k * (-0.56 + t * 1.12), k * (0.76 + Math.sin(t * Math.PI * 5) * 0.025 + rand(g1, -0.015, 0.015))]);
    }
    const pts2 = [[-k * 0.46, -k * 0.02], [-k * 0.6, k * 0.35], ...hem, [k * 0.6, k * 0.35], [k * 0.46, -k * 0.02], [0, k * 0.08]];
    const cp = () => smooth(ctx, pts2);
    shadowOn2(ctx, k, 1.1);
    cp();
    ctx.fillStyle = L.cloak;
    ctx.fill();
    shadowOff2(ctx);
    ctx.save();
    cp();
    ctx.clip();
    ctx.fillStyle = lin(ctx, 0, 0, 0, k * 0.8, [[0, shade(L.cloak, 0.12)], [1, shade(L.cloak, -0.3)]]);
    ctx.fillRect(-k, -k * 0.1, k * 2, k);
    for (let i = 0; i < 7; i++) {
      const x0 = k * (-0.36 + i * 0.12), x1 = x0 * 1.35 + k * rand(g1, -0.03, 0.03);
      ctx.strokeStyle = i % 2 ? rgba(shade(L.cloak, 0.35), 0.18) : "rgba(0,0,0,0.22)";
      ctx.lineWidth = k * rand(g1, 0.03, 0.06);
      ctx.beginPath();
      ctx.moveTo(x0 * 0.6, k * 0.15);
      ctx.quadraticCurveTo(x0, k * 0.45, x1, k * 0.8);
      ctx.stroke();
    }
    innerShade(ctx, cp, k, 0.35, 5, 0.08);
    ctx.restore();
    cp();
    ctx.strokeStyle = INK;
    ctx.lineWidth = OUT(k);
    ctx.stroke();
  }
  backGear(ctx, k, L);
  const metal2 = L.armor === "plate", mail = L.armor === "chain";
  const sleeve = metal2 ? "#9aa1ab" : mail ? "#868c95" : skeleton && !robe ? skin : L.outfit;
  const arms = [[lh, -1], [rh, 1]].map(([hand, side]) => ({ hand, side, ...armPath(ctx, k, [side * k * 0.36, k * 0.04], hand, side, k * (skeleton ? 0.03 : 0.072), k * (skeleton ? 0.024 : 0.058)) }));
  for (const a of arms) {
    shadowOn2(ctx, k, 0.6);
    a.path();
    ctx.fillStyle = sleeve;
    ctx.fill();
    shadowOff2(ctx);
    a.path();
    ctx.fillStyle = lin(ctx, a.R.S[0].x, a.R.S[0].y, a.hand[0], a.hand[1], [[0, shade(sleeve, -0.25)], [0.5, sleeve], [1, shade(sleeve, 0.1)]]);
    ctx.fill();
    ctx.save();
    a.path();
    ctx.clip();
    if (mail) {
      ctx.strokeStyle = "rgba(210,215,222,0.4)";
      ctx.lineWidth = Math.max(0.5, k * 5e-3);
      for (const s of a.R.S) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, k * 0.012, 0, Math.PI);
        ctx.stroke();
      }
    }
    if (metal2) {
      ctx.strokeStyle = "rgba(40,44,50,0.45)";
      ctx.lineWidth = Math.max(0.6, k * 6e-3);
      for (let i = 3; i < a.R.S.length - 2; i += 3) {
        const s = a.R.S[i];
        line2(ctx, s.x + s.nx * s.w, s.y + s.ny * s.w, s.x - s.nx * s.w, s.y - s.ny * s.w);
      }
    }
    innerShade(ctx, a.path, k, 0.4, 4, 0.04);
    ctx.restore();
    a.path();
    ctx.strokeStyle = INK;
    ctx.lineWidth = OUT(k) * 0.9;
    ctx.stroke();
    const f = a.R.S[a.R.S.length - 5];
    if (robe) {
      const cuff = a.R.S[a.R.S.length - 3];
      ctx.beginPath();
      ctx.moveTo(a.el[0], a.el[1]);
      ctx.lineTo(cuff.x + cuff.nx * cuff.w * 2.1, cuff.y + cuff.ny * cuff.w * 2.1);
      ctx.quadraticCurveTo(cuff.x + cuff.tx * k * 0.03, cuff.y + cuff.ty * k * 0.03, cuff.x - cuff.nx * cuff.w * 2.1, cuff.y - cuff.ny * cuff.w * 2.1);
      ctx.closePath();
      fillStroke(ctx, lin(ctx, a.el[0], a.el[1], cuff.x, cuff.y, [[0, shade(L.outfit, -0.2)], [1, shade(L.outfit, 0.12)]]), INK, OUT(k) * 0.8);
      ctx.strokeStyle = L.trim;
      ctx.lineWidth = k * 0.014;
      line2(ctx, cuff.x + cuff.nx * cuff.w * 1.95, cuff.y + cuff.ny * cuff.w * 1.95, cuff.x - cuff.nx * cuff.w * 1.95, cuff.y - cuff.ny * cuff.w * 1.95);
    } else if (!skeleton || metal2 || mail) {
      const bc = metal2 ? "#c2c8d0" : LEATHER;
      const b0 = a.R.S[a.R.S.length - 2], b1 = a.R.S[a.R.S.length - 7];
      const band = [[b0.x + b0.nx * b0.w * 1.12, b0.y + b0.ny * b0.w * 1.12], [b1.x + b1.nx * b1.w * 1.12, b1.y + b1.ny * b1.w * 1.12], [b1.x - b1.nx * b1.w * 1.12, b1.y - b1.ny * b1.w * 1.12], [b0.x - b0.nx * b0.w * 1.12, b0.y - b0.ny * b0.w * 1.12]];
      if (L.armor !== "cloth" || L.weapon !== "none") {
        poly(ctx, band);
        fillStroke(ctx, lin(ctx, band[0][0], band[0][1], band[3][0], band[3][1], [[0, shade(bc, 0.25)], [1, shade(bc, -0.3)]]), INK, OUT(k) * 0.7);
      }
    }
    if (skeleton) {
      circle2(ctx, a.el[0], a.el[1], k * 0.03);
      fillStroke(ctx, lit2(ctx, a.el[0], a.el[1], k * 0.03, skin, 0.3), INK, OUT(k) * 0.7);
    }
  }
  shadowOn2(ctx, k, 1);
  torso();
  ctx.fillStyle = L.outfit;
  ctx.fill();
  shadowOff2(ctx);
  const base = metal2 ? "#a3aab4" : mail ? "#7d838c" : skeleton && !robe && L.armor === "cloth" ? "#2a2420" : L.outfit;
  torso();
  ctx.fillStyle = lit2(ctx, -k * 0.05, k * 0.02, k * 0.48, base, 0.22);
  ctx.fill();
  ctx.save();
  torso();
  ctx.clip();
  if (mail) {
    ctx.strokeStyle = "rgba(215,220,228,0.45)";
    ctx.lineWidth = Math.max(0.6, k * 55e-4);
    for (let y = -k * 0.15; y < k * 0.38; y += k * 0.03) for (let x = -k * 0.5 + Math.round(y / (k * 0.03)) % 2 * k * 0.018; x < k * 0.5; x += k * 0.036) {
      ctx.beginPath();
      ctx.arc(x, y, k * 0.016, 0, Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = L.outfit;
    ctx.fillRect(-k * 0.14, -k * 0.2, k * 0.28, k * 0.6);
    ctx.strokeStyle = L.trim;
    ctx.lineWidth = k * 0.016;
    line2(ctx, -k * 0.14, -k * 0.2, -k * 0.14, k * 0.4);
    line2(ctx, k * 0.14, -k * 0.2, k * 0.14, k * 0.4);
  }
  if (metal2) {
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = Math.max(0.6, k * 8e-3);
    line2(ctx, -k * 5e-3, -k * 0.1, -k * 5e-3, k * 0.33);
    ctx.strokeStyle = "rgba(40,44,50,0.45)";
    line2(ctx, k * 8e-3, -k * 0.1, k * 8e-3, k * 0.33);
    for (const y of [0.17, 0.24]) {
      ctx.beginPath();
      ctx.moveTo(-k * 0.38, k * y);
      ctx.quadraticCurveTo(0, k * (y + 0.08), k * 0.38, k * y);
      ctx.stroke();
    }
  }
  if (L.armor === "leather") {
    ctx.fillStyle = rgba(LEATHER, 0.85);
    for (const s of [-1, 1]) {
      ell(ctx, s * k * 0.3, k * 0.04, k * 0.16, k * 0.12, s * 0.2);
      ctx.fill();
    }
    ctx.setLineDash([k * 0.012, k * 0.01]);
    ctx.strokeStyle = "rgba(230,210,170,0.45)";
    ctx.lineWidth = Math.max(0.5, k * 4e-3);
    for (const s of [-1, 1]) {
      ell(ctx, s * k * 0.3, k * 0.04, k * 0.13, k * 0.095, s * 0.2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = "#3a2616";
    ctx.lineWidth = k * 0.04;
    line2(ctx, -k * 0.36, -k * 0.08, k * 0.36, k * 0.32);
    ctx.strokeStyle = "rgba(255,230,190,0.2)";
    ctx.lineWidth = k * 8e-3;
    line2(ctx, -k * 0.36, -k * 0.095, k * 0.36, k * 0.305);
    rr2(ctx, k * 0.08, k * 0.12, k * 0.06, k * 0.05, k * 0.01);
    ctx.strokeStyle = L.trim === "#c9a24a" ? "#c9a24a" : "#b8b0a0";
    ctx.lineWidth = k * 0.01;
    ctx.stroke();
  }
  if (L.armor === "cloth" || robe) {
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 0.95 + i / 8 * Math.PI * 0.9 + rand(g1, -0.08, 0.08), r0 = k * 0.16, r1 = k * rand(g1, 0.3, 0.42);
      ctx.strokeStyle = i % 2 ? "rgba(0,0,0,0.16)" : rgba(shade(base, 0.4), 0.14);
      ctx.lineWidth = k * rand(g1, 0.012, 0.024);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, k * 0.06 + Math.sin(a) * r0 * 0.5 + k * 0.1);
      ctx.quadraticCurveTo(Math.cos(a) * (r0 + r1) / 2 * 1.05, k * 0.1 + Math.sin(a) * r1 * 0.25, Math.cos(a) * r1 * 1.1, k * 0.12 + Math.sin(a) * r1 * 0.15);
      ctx.stroke();
    }
    ctx.strokeStyle = robe ? L.trim : "rgba(0,0,0,0.22)";
    ctx.lineWidth = k * (robe ? 0.028 : 0.01);
    line2(ctx, 0, k * 0.12, 0, k * 0.4);
    if (skeleton && !robe) {
      ctx.strokeStyle = rgba(L.bone, 0.85);
      ctx.lineWidth = k * 0.02;
      line2(ctx, 0, -k * 0.05, 0, k * 0.32);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(0, k * (0.04 + i * 0.065), k * (0.3 - i * 0.03), k * 0.06, 0, Math.PI * 0.05, Math.PI * 0.95);
        ctx.stroke();
      }
    }
  }
  innerShade(ctx, torso, k, 0.45, 6, 0.1);
  ctx.restore();
  torso();
  ctx.strokeStyle = INK;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  if (metal2) {
    for (const s of [-1, 1]) {
      for (let i = 2; i >= 0; i--) {
        const cx = s * k * (0.34 - i * 0.015), cy = k * (0.05 + i * 0.045), r = k * (0.15 - i * 0.012);
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * 0.8, 0, Math.PI, TAU);
        ctx.ellipse(cx, cy + r * 0.25, r, r * 0.4, 0, 0, Math.PI);
        ctx.closePath();
        fillStroke(ctx, lit2(ctx, cx, cy - r * 0.2, r, i ? "#8e959f" : "#b9c0ca", 0.5), INK, OUT(k) * 0.8);
      }
      ctx.fillStyle = "#e6eaef";
      for (const o of [-0.08, 0, 0.08]) {
        circle2(ctx, s * k * 0.34 + o * k, k * 0.02 + Math.abs(o) * k * 0.4, k * 7e-3);
        ctx.fill();
      }
    }
    ell(ctx, 0, k * 0.1, k * 0.2, k * 0.13);
    fillStroke(ctx, lit2(ctx, 0, k * 0.08, k * 0.2, "#9aa1ab", 0.4), INK, OUT(k) * 0.8);
  } else if (!skeleton) {
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = Math.max(0.6, k * 7e-3);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * k * 0.27, -k * 0.06);
      ctx.quadraticCurveTo(s * k * 0.3, k * 0.08, s * k * 0.26, k * 0.22);
      ctx.stroke();
    }
  }
  if (!["hood", "helmet"].includes(L.headgear) && (robe || L.cloak)) {
    const hc = L.cloak || L.outfit;
    ctx.beginPath();
    ctx.moveTo(-k * 0.2, k * 0.08);
    ctx.quadraticCurveTo(-k * 0.24, k * 0.3, 0, k * 0.32);
    ctx.quadraticCurveTo(k * 0.24, k * 0.3, k * 0.2, k * 0.08);
    ctx.quadraticCurveTo(0, k * 0.18, -k * 0.2, k * 0.08);
    ctx.closePath();
    fillStroke(ctx, lin(ctx, 0, k * 0.08, 0, k * 0.32, [[0, shade(hc, -0.35)], [1, shade(hc, 0.1)]]), INK, OUT(k) * 0.8);
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = k * 0.01;
    ctx.beginPath();
    ctx.moveTo(-k * 0.08, k * 0.17);
    ctx.quadraticCurveTo(0, k * 0.27, k * 0.08, k * 0.17);
    ctx.stroke();
  }
  if (L.cloak) for (const s of [-1, 1]) {
    circle2(ctx, s * k * 0.2, -k * 0.05, k * 0.03);
    fillStroke(ctx, lit2(ctx, s * k * 0.2, -k * 0.05, k * 0.03, L.trim || "#c9a24a", 0.5), INK, OUT(k) * 0.7);
  }
  offhandTop(ctx, k, L, lh, mulberry32(rng() * 1e9 | 0));
  const glove = metal2 ? "#b0b7c1" : mail ? LEATHER : skin;
  for (const a of arms) {
    if (a.side < 0 && L.offhand === "shield") continue;
    if (skeleton) {
      circle2(ctx, a.hand[0], a.hand[1], k * 0.04);
      fillStroke(ctx, lit2(ctx, a.hand[0], a.hand[1], k * 0.04, skin, 0.3), INK, OUT(k) * 0.8);
      ctx.strokeStyle = rgba(skin, 0.9);
      ctx.lineWidth = k * 0.01;
      for (const o of [-0.025, 0, 0.025]) line2(ctx, a.hand[0] + o * k, a.hand[1] - k * 0.03, a.hand[0] + o * k * 1.3, a.hand[1] - k * 0.065);
      continue;
    }
    fist(ctx, k, a.hand[0], a.hand[1], glove, k * 0.058, a.side);
  }
  weaponTop(ctx, k, L, [lh, rh], mulberry32(rng() * 1e9 | 0));
  drawHead();
}

// src/tokens/portrait.js
var INK2 = "rgba(26,16,12,0.72)";
var LEATHER2 = "#6b4a2e";
function spot(ctx, x, y, rx, ry, col, a, rot2 = 0) {
  if (rx <= 0 || ry <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot2);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(col, a));
  g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}
var sym = (top, right, bottom) => [top, ...right, bottom, ...right.slice().reverse().map(([x, y]) => [-x, y])];
var S = (k, pts2) => pts2.map(([x, y]) => [x * k, y * k]);
function lock(ctx, k, p0, p1, p2, p3, w, col, rng) {
  taper(ctx, p0, p1, p2, p3, w, w * 0.08, 10);
  ctx.fillStyle = lin(ctx, p0[0], p0[1], p3[0], p3[1], [[0, mix(col, "#000000", 0.15)], [0.5, col], [1, mix(col, "#ffffff", 0.12)]]);
  ctx.fill();
  ctx.strokeStyle = rgba(mix(col, "#000000", 0.55), 0.55);
  ctx.lineWidth = Math.max(0.5, k * 3e-3);
  ctx.stroke();
  ctx.strokeStyle = rgba(mix(col, "#ffffff", 0.5), 0.35);
  ctx.lineWidth = Math.max(0.5, k * 4e-3);
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], (p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2);
  ctx.stroke();
}
function hairMass(ctx, k, pts2, col, rng, origin, { sheen = true, n = 90, len = 0.6 } = {}) {
  const path = () => smooth(ctx, pts2);
  path();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  const ys = pts2.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  ctx.fillStyle = lin(ctx, -k * 0.3, y0, k * 0.35, y1, [[0, mix(col, "#ffffff", 0.1)], [0.6, col], [1, mix(col, "#000000", 0.45)]]);
  ctx.fillRect(-k * 2, y0 - k, k * 4, y1 - y0 + 2 * k);
  ctx.lineCap = "round";
  const dark = mix(col, "#000000", 0.55), light = mix(col, "#ffffff", 0.5);
  for (let i = 0; i < n; i++) {
    const tgt = pts2[Math.floor(rng() * pts2.length)];
    const ox = origin[0] + (rng() - 0.5) * k * 0.06, oy = origin[1] + (rng() - 0.5) * k * 0.03;
    const ex = ox + (tgt[0] - ox) * rand(rng, 0.5, 1.05), ey = oy + (tgt[1] - oy) * rand(rng, 0.5, 1.05);
    const cx = (ox + ex) / 2 + (ex - ox) * 0.15 + (rng() - 0.5) * k * 0.04, cy = (oy + ey) / 2 - Math.abs(ex - ox) * 0.25;
    ctx.strokeStyle = rng() < 0.35 ? rgba(light, 0.22) : rgba(dark, 0.3);
    ctx.lineWidth = k * rand(rng, 3e-3, 9e-3);
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();
  }
  if (sheen) {
    ctx.globalCompositeOperation = "source-atop";
    spot(ctx, -k * 0.1, y0 + (y1 - y0) * 0.25, k * 0.22, k * 0.07, mix(col, "#ffffff", 0.6), 0.35, -0.25);
    ctx.globalCompositeOperation = "source-over";
  }
  innerShade(ctx, path, k, 0.35, 5, 0.06);
  ctx.restore();
  path();
  ctx.strokeStyle = rgba(mix(col, "#000000", 0.7), 0.75);
  ctx.lineWidth = OUT(k) * 0.9;
  ctx.stroke();
}
function eye(ctx, k, cx, cy, side, L, skin, rng) {
  const expr = L.expression, sh = mix(skin, "#2a1208", 0.45);
  const elf = L.ears === "long" || L.ears === "pointed";
  const W = k * (elf ? 0.052 : 0.048), tilt = elf ? -0.012 * k : 0;
  const inner = [cx - side * W * 0.95, cy + k * 4e-3], outer = [cx + side * W, cy - k * 3e-3 + tilt];
  const lidTop = expr === "angry" ? -0.018 : expr === "grim" ? -0.022 : -0.03;
  const lidBot = expr === "smile" ? 0.012 : 0.019;
  const up = [cx + side * W * 0.1, cy + k * lidTop], dn = [cx - side * W * 0.05, cy + k * lidBot];
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(...inner);
    ctx.quadraticCurveTo(up[0] - side * W * 0.2, up[1] - k * 6e-3, up[0], up[1]);
    ctx.quadraticCurveTo(outer[0] - side * W * 0.15, up[1] + k * 4e-3, ...outer);
    ctx.quadraticCurveTo(dn[0] + side * W * 0.4, dn[1] + k * 2e-3, dn[0], dn[1]);
    ctx.quadraticCurveTo(inner[0] + side * W * 0.25, dn[1] - k * 2e-3, ...inner);
    ctx.closePath();
  };
  spot(ctx, cx, cy - k * 0.012, k * 0.075, k * 0.042, sh, 0.32);
  ctx.strokeStyle = rgba(sh, 0.45);
  ctx.lineWidth = Math.max(0.6, k * 4e-3);
  ctx.beginPath();
  ctx.moveTo(inner[0] + side * W * 0.2, cy - k * 0.022);
  ctx.quadraticCurveTo(cx + side * W * 0.15, cy + k * (lidTop - 0.016), outer[0] - side * W * 0.05, cy - k * 0.018 + tilt);
  ctx.stroke();
  shape();
  ctx.fillStyle = "#efe7dc";
  ctx.fill();
  ctx.save();
  shape();
  ctx.clip();
  ctx.fillStyle = lin(ctx, 0, cy - k * 0.03, 0, cy + k * 0.02, [[0, "rgba(90,60,50,0.55)"], [0.5, "rgba(0,0,0,0)"]]);
  ctx.fillRect(cx - k * 0.08, cy - k * 0.05, k * 0.16, k * 0.08);
  const ir = k * 0.0215, ix = cx + side * k * 2e-3, iy = cy + k * 1e-3;
  const g = ctx.createRadialGradient(ix - ir * 0.2, iy - ir * 0.2, ir * 0.1, ix, iy, ir);
  g.addColorStop(0, mix(L.eyes, "#ffffff", 0.35));
  g.addColorStop(0.55, L.eyes);
  g.addColorStop(1, mix(L.eyes, "#000000", 0.55));
  circle2(ctx, ix, iy, ir);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = rgba(mix(L.eyes, "#000000", 0.4), 0.5);
  ctx.lineWidth = Math.max(0.4, k * 2e-3);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU;
    line2(ctx, ix + Math.cos(a) * ir * 0.45, iy + Math.sin(a) * ir * 0.45, ix + Math.cos(a) * ir * 0.9, iy + Math.sin(a) * ir * 0.9);
  }
  circle2(ctx, ix, iy, k * 9e-3);
  ctx.fillStyle = "#0b0706";
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(cx - k * 0.06, cy + k * lidTop - k * 0.01, k * 0.12, k * 0.012);
  ctx.restore();
  circle2(ctx, ix - k * 8e-3, iy - k * 8e-3, k * 55e-4);
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.fill();
  ctx.strokeStyle = "rgba(25,12,8,0.92)";
  ctx.lineWidth = k * 75e-4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(inner[0] + side * W * 0.15, inner[1] - k * 4e-3);
  ctx.quadraticCurveTo(up[0] - side * W * 0.2, up[1] - k * 6e-3, up[0], up[1]);
  ctx.quadraticCurveTo(outer[0] - side * W * 0.15, up[1] + k * 4e-3, outer[0] + side * k * 6e-3, outer[1] - k * 2e-3);
  ctx.stroke();
  ctx.strokeStyle = rgba(sh, 0.5);
  ctx.lineWidth = Math.max(0.5, k * 3e-3);
  ctx.beginPath();
  ctx.moveTo(...outer);
  ctx.quadraticCurveTo(dn[0] + side * W * 0.4, dn[1] + k * 2e-3, dn[0], dn[1]);
  ctx.stroke();
  spot(ctx, inner[0] + side * k * 4e-3, inner[1], k * 6e-3, k * 4e-3, "#d07a70", 0.8);
}
function brow(ctx, k, cx, cy, side, L, col, heavy) {
  const e = L.expression;
  const inY = e === "angry" ? 0.012 : e === "smile" ? -0.01 : e === "grim" ? 6e-3 : 0;
  const p0 = [cx - side * k * 0.055, cy + k * inY], p3 = [cx + side * k * 0.065, cy + k * 4e-3];
  const p1 = [cx - side * k * 0.015, cy - k * (0.012 - inY * 0.5)], p2 = [cx + side * k * 0.035, cy - k * 0.016];
  taper(ctx, p0, p1, p2, p3, k * (heavy ? 0.024 : 0.016), k * 5e-3, 12);
  ctx.fillStyle = rgba(col, 0.92);
  ctx.fill();
  ctx.strokeStyle = rgba(mix(col, "#ffffff", 0.3), 0.35);
  ctx.lineWidth = Math.max(0.4, k * 25e-4);
  for (let i = 0; i < 9; i++) {
    const t = i / 9;
    const x = p0[0] + (p3[0] - p0[0]) * t, y = p0[1] + (p3[1] - p0[1]) * t - k * 8e-3 * Math.sin(t * Math.PI);
    line2(ctx, x, y + k * 4e-3, x + side * k * 0.012, y - k * 4e-3);
  }
}
function ear(ctx, k, side, L, skin, x0 = 0.292) {
  const sh = mix(skin, "#2a1208", 0.4);
  const pt3 = L.ears === "long" ? [0.5, -0.27] : L.ears === "pointed" ? [0.4, -0.17] : null;
  ctx.save();
  ctx.scale(side, 1);
  const pts2 = pt3 ? [[x0 - 0.01, -0.05], [x0 + 0.03, -0.08], [pt3[0] * 0.7 + x0 * 0.3, (pt3[1] - 0.08) * 0.6], pt3, [x0 + 0.075, -0.02], [x0 + 0.06, 0.06], [x0 + 0.03, 0.1], [x0 - 5e-3, 0.085]] : [[x0 - 0.01, -0.06], [x0 + 0.04, -0.085], [x0 + 0.068, -0.03], [x0 + 0.062, 0.04], [x0 + 0.035, 0.1], [x0 - 5e-3, 0.085]];
  const P = S(k, pts2);
  ctx.beginPath();
  ctx.moveTo(...P[0]);
  for (let i = 1; i < P.length; i++) {
    const m = [(P[i - 1][0] + P[i][0]) / 2, (P[i - 1][1] + P[i][1]) / 2];
    ctx.quadraticCurveTo(P[i - 1][0], P[i - 1][1], m[0], m[1]);
  }
  ctx.lineTo(...P[P.length - 1]);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, x0 * k, 0, (x0 + 0.07) * k, 0, [[0, mix(skin, "#2a1208", 0.3)], [0.6, skin], [1, mix(skin, "#ff9a80", 0.12)]]);
  ctx.fill();
  ctx.strokeStyle = INK2;
  ctx.lineWidth = OUT(k) * 0.8;
  ctx.stroke();
  ctx.strokeStyle = rgba(sh, 0.55);
  ctx.lineWidth = Math.max(0.6, k * 5e-3);
  ctx.beginPath();
  ctx.moveTo((x0 + 0.012) * k, -0.05 * k);
  ctx.quadraticCurveTo((x0 + 0.05) * k, -0.065 * k, (x0 + 0.05) * k, -0.01 * k);
  ctx.quadraticCurveTo((x0 + 0.048) * k, 0.045 * k, (x0 + 0.02) * k, 0.07 * k);
  ctx.stroke();
  spot(ctx, (x0 + 0.022) * k, 5e-3 * k, k * 0.018, k * 0.03, sh, 0.55);
  if (pt3) {
    ctx.beginPath();
    ctx.moveTo((x0 + 0.03) * k, -0.05 * k);
    ctx.quadraticCurveTo(pt3[0] * 0.7 * k + x0 * 0.3 * k, pt3[1] * 0.55 * k, pt3[0] * 0.92 * k, pt3[1] * 0.9 * k);
    ctx.stroke();
  }
  ctx.restore();
}
function torsoPath(ctx, k, robe) {
  const w = robe ? 1.06 : 1;
  const pts2 = [[0.13, 0.43], [0.24, 0.48], [0.44 * w, 0.53], [0.6 * w, 0.6], [0.72 * w, 0.72], [0.8 * w, 0.92], [0.86 * w, 1.15], [-0.86 * w, 1.15], [-0.8 * w, 0.92], [-0.72 * w, 0.72], [-0.6 * w, 0.6], [-0.44 * w, 0.53], [-0.24, 0.48], [-0.13, 0.43]];
  return () => smooth(ctx, S(k, pts2));
}
function metalFill(ctx, x0, y0, x1, y1, base = "#a9b0ba") {
  return lin(ctx, x0, y0, x1, y1, [[0, mix(base, "#ffffff", 0.55)], [0.18, base], [0.32, mix(base, "#000000", 0.35)], [0.5, mix(base, "#ffffff", 0.25)], [0.7, base], [1, mix(base, "#000000", 0.5)]]);
}
function clothing(ctx, k, L, rng, skin, skeleton) {
  const robe = L.armor === "robe", A = L.armor;
  const tp = torsoPath(ctx, k, robe);
  const base = A === "plate" ? "#9ea6b0" : A === "chain" ? "#7a8089" : A === "leather" ? L.outfit : L.outfit;
  shadowOn2(ctx, k, 0.8);
  tp();
  ctx.fillStyle = base;
  ctx.fill();
  shadowOff2(ctx);
  ctx.save();
  tp();
  ctx.clip();
  ctx.fillStyle = lin(ctx, -k * 0.6, k * 0.45, k * 0.7, k * 1.1, [[0, mix(base, "#ffffff", 0.18)], [0.5, base], [1, mix(base, "#000000", 0.45)]]);
  ctx.fillRect(-k, k * 0.3, k * 2, k);
  if (A === "chain") {
    ctx.strokeStyle = "rgba(225,230,236,0.5)";
    ctx.lineWidth = Math.max(0.5, k * 45e-4);
    for (let y = k * 0.4; y < k * 1.15; y += k * 0.024) for (let x = -k * 0.9 + Math.round(y / (k * 0.024)) % 2 * k * 0.014; x < k * 0.9; x += k * 0.028) {
      ctx.beginPath();
      ctx.arc(x, y, k * 0.013, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-k * 0.3, k * 0.62);
    ctx.quadraticCurveTo(0, k * 0.68, k * 0.3, k * 0.62);
    ctx.lineTo(k * 0.34, k * 1.2);
    ctx.lineTo(-k * 0.34, k * 1.2);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, k * 0.6, 0, k * 1.1, [[0, mix(L.outfit, "#ffffff", 0.1)], [1, mix(L.outfit, "#000000", 0.3)]]);
    ctx.fill();
    ctx.strokeStyle = L.trim;
    ctx.lineWidth = k * 0.02;
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.2)";
    ctx.lineWidth = k * 0.012;
    for (const x of [-0.12, 0.1]) {
      ctx.beginPath();
      ctx.moveTo(x * k, k * 0.7);
      ctx.quadraticCurveTo(x * k * 1.2, k * 0.9, x * k * 0.9, k * 1.15);
      ctx.stroke();
    }
  }
  if (A === "leather") {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * k * 0.05, k * 0.56);
      ctx.lineTo(s * k * 0.28, k * 0.5);
      ctx.quadraticCurveTo(s * k * 0.6, k * 0.56, s * k * 0.72, k * 0.74);
      ctx.lineTo(s * k * 0.8, k * 1.2);
      ctx.lineTo(s * k * 0.06, k * 1.2);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, s * k * 0.1, k * 0.5, s * k * 0.7, k * 1.1, [[0, mix(LEATHER2, "#ffffff", 0.12)], [1, mix(LEATHER2, "#000000", 0.35)]]);
      ctx.fill();
      ctx.setLineDash([k * 0.012, k * 9e-3]);
      ctx.strokeStyle = "rgba(230,205,160,0.5)";
      ctx.lineWidth = Math.max(0.5, k * 4e-3);
      ctx.beginPath();
      ctx.moveTo(s * k * 0.08, k * 0.58);
      ctx.lineTo(s * k * 0.09, k * 1.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * k * 0.3, k * 0.53);
      ctx.quadraticCurveTo(s * k * 0.58, k * 0.6, s * k * 0.68, k * 0.76);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = "#d8c8a0";
    ctx.lineWidth = k * 8e-3;
    for (let i = 0; i < 6; i++) {
      const y = k * (0.62 + i * 0.08);
      line2(ctx, -k * 0.055, y, k * 0.055, y + k * 0.05);
      line2(ctx, k * 0.055, y, -k * 0.055, y + k * 0.05);
    }
    ctx.fillStyle = "#2a1a10";
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
      circle2(ctx, s * k * 0.058, k * (0.62 + i * 0.08), k * 6e-3);
      ctx.fill();
    }
  }
  if (A === "cloth" || robe || skeleton && A === "cloth") {
    ctx.lineCap = "round";
    for (let i = 0; i < 10; i++) {
      const s = i % 2 ? 1 : -1, x0 = s * k * rand(rng, 0.12, 0.3), x1 = s * k * rand(rng, 0.35, 0.75);
      ctx.strokeStyle = rng() < 0.5 ? "rgba(0,0,0,0.18)" : rgba(mix(base, "#ffffff", 0.5), 0.16);
      ctx.lineWidth = k * rand(rng, 0.012, 0.03);
      ctx.beginPath();
      ctx.moveTo(x0, k * 0.52);
      ctx.quadraticCurveTo((x0 + x1) / 2, k * 0.75, x1, k * 1.15);
      ctx.stroke();
    }
  }
  if (A === "plate") {
    ctx.fillStyle = metalFill(ctx, -k * 0.6, k * 0.5, k * 0.6, k * 1.1);
    ctx.fillRect(-k, k * 0.3, k * 2, k);
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = k * 8e-3;
    line2(ctx, -k * 5e-3, k * 0.6, -k * 0.01, k * 1.15);
    ctx.strokeStyle = "rgba(30,34,40,0.55)";
    line2(ctx, k * 0.01, k * 0.6, k * 0.012, k * 1.15);
  }
  innerShade(ctx, tp, k, 0.4, 6, 0.12);
  ctx.restore();
  tp();
  ctx.strokeStyle = INK2;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  if (A === "cloth" && !skeleton) {
    ctx.beginPath();
    ctx.moveTo(-k * 0.17, k * 0.47);
    ctx.quadraticCurveTo(0, k * 0.66, k * 0.17, k * 0.47);
    ctx.quadraticCurveTo(0, k * 0.58, -k * 0.17, k * 0.47);
    ctx.closePath();
    ctx.fillStyle = mix(skin, "#2a1208", 0.12);
    ctx.fill();
    ctx.strokeStyle = L.trim;
    ctx.lineWidth = k * 0.018;
    ctx.beginPath();
    ctx.moveTo(-k * 0.18, k * 0.465);
    ctx.quadraticCurveTo(0, k * 0.665, k * 0.18, k * 0.465);
    ctx.stroke();
  }
  if (robe) {
    for (const s of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(s * k * 0.2, k * 0.46);
      ctx.quadraticCurveTo(s * k * 0.1, k * 0.65, -s * k * 0.08, k * 0.85);
      ctx.lineTo(-s * k * 0.02, k * 0.92);
      ctx.quadraticCurveTo(s * k * 0.2, k * 0.68, s * k * 0.32, k * 0.5);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, k * 0.46, 0, k * 0.9, [[0, mix(L.trim, "#ffffff", 0.25)], [1, mix(L.trim, "#000000", 0.3)]]);
      ctx.fill();
      ctx.strokeStyle = INK2;
      ctx.lineWidth = OUT(k) * 0.7;
      ctx.stroke();
    }
  }
  if (A === "chain") {
    ctx.beginPath();
    ctx.ellipse(0, k * 0.47, k * 0.2, k * 0.07, 0, 0, TAU);
    ctx.fillStyle = lin(ctx, 0, k * 0.4, 0, k * 0.54, [[0, "#d8cfb8"], [1, "#8a7f68"]]);
    ctx.fill();
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k) * 0.7;
    ctx.stroke();
    ctx.strokeStyle = "rgba(60,50,30,0.4)";
    for (let i = -3; i <= 3; i++) line2(ctx, i * k * 0.05, k * 0.41, i * k * 0.055, k * 0.53);
  }
  if (A === "plate") {
    for (let i = 2; i >= 0; i--) {
      ctx.beginPath();
      ctx.ellipse(0, k * (0.44 + i * 0.035), k * (0.2 + i * 0.03), k * 0.06, 0, 0, TAU);
      ctx.fillStyle = metalFill(ctx, -k * 0.25, 0, k * 0.25, 0);
      ctx.fill();
      ctx.strokeStyle = INK2;
      ctx.lineWidth = OUT(k) * 0.7;
      ctx.stroke();
    }
    for (const s of [-1, 1]) for (let i = 2; i >= 0; i--) {
      const cx = s * k * (0.58 + i * 0.03), cy = k * (0.6 + i * 0.07), rx = k * (0.27 - i * 0.02), ry = k * (0.16 - i * 0.01);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, s * 0.35, Math.PI, TAU);
      ctx.ellipse(cx, cy, rx, ry * 0.35, s * 0.35, 0, Math.PI);
      ctx.closePath();
      ctx.fillStyle = metalFill(ctx, cx - rx, cy - ry, cx + rx, cy + ry);
      ctx.fill();
      ctx.strokeStyle = INK2;
      ctx.lineWidth = OUT(k) * 0.8;
      ctx.stroke();
      if (i === 0) {
        ctx.fillStyle = "#eef1f4";
        for (const o of [-0.5, 0, 0.5]) {
          circle2(ctx, cx + o * rx * 0.8, cy - ry * 0.75 + Math.abs(o) * ry * 0.35, k * 8e-3);
          ctx.fill();
        }
      }
    }
  }
  if (A === "leather") {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * k * 0.62, k * 0.66, k * 0.2, k * 0.12, s * 0.5, Math.PI, TAU);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, k * 0.55, 0, k * 0.72, [[0, mix(LEATHER2, "#ffffff", 0.2)], [1, mix(LEATHER2, "#000000", 0.4)]]);
      ctx.fill();
      ctx.strokeStyle = INK2;
      ctx.lineWidth = OUT(k) * 0.7;
      ctx.stroke();
    }
    ctx.strokeStyle = "#3a2616";
    ctx.lineWidth = k * 0.05;
    line2(ctx, -k * 0.45, k * 0.55, k * 0.45, k * 1.15);
    ctx.strokeStyle = "rgba(255,230,190,0.18)";
    ctx.lineWidth = k * 0.01;
    line2(ctx, -k * 0.46, k * 0.53, k * 0.44, k * 1.13);
    ctx.strokeStyle = L.trim;
    ctx.lineWidth = k * 0.012;
    ctx.strokeRect(-k * 0.05, k * 0.76, k * 0.07, k * 0.06);
  }
  if (L.cloak) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * k * 0.16, k * 0.47);
      ctx.quadraticCurveTo(s * k * 0.55, k * 0.47, s * k * 0.74, k * 0.68);
      ctx.quadraticCurveTo(s * k * 0.86, k * 0.9, s * k * 0.9, k * 1.2);
      ctx.lineTo(s * k * 0.62, k * 1.2);
      ctx.quadraticCurveTo(s * k * 0.55, k * 0.85, s * k * 0.2, k * 0.6);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, k * 0.45, s * k * 0.8, k * 1.1, [[0, mix(L.cloak, "#ffffff", 0.15)], [1, mix(L.cloak, "#000000", 0.45)]]);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.lineCap = "round";
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = i % 2 ? "rgba(0,0,0,0.25)" : rgba(mix(L.cloak, "#ffffff", 0.4), 0.2);
        ctx.lineWidth = k * 0.03;
        ctx.beginPath();
        ctx.moveTo(s * k * (0.35 + i * 0.08), k * 0.55);
        ctx.quadraticCurveTo(s * k * (0.5 + i * 0.08), k * 0.85, s * k * (0.6 + i * 0.07), k * 1.2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = INK2;
      ctx.lineWidth = OUT(k);
      ctx.stroke();
      ctx.strokeStyle = rgba(mix(L.cloak, "#ffffff", 0.3), 0.5);
      ctx.lineWidth = k * 0.01;
      ctx.beginPath();
      ctx.moveTo(s * k * 0.2, k * 0.6);
      ctx.quadraticCurveTo(s * k * 0.55, k * 0.85, s * k * 0.62, k * 1.2);
      ctx.stroke();
    }
    ctx.strokeStyle = "#b8902a";
    ctx.lineWidth = k * 8e-3;
    line2(ctx, -k * 0.18, k * 0.56, k * 0.18, k * 0.56);
    for (const s of [-1, 1]) {
      circle2(ctx, s * k * 0.18, k * 0.56, k * 0.035);
      fillStroke(ctx, lit2(ctx, s * k * 0.18, k * 0.56, k * 0.035, "#d9b44a", 0.6), INK2, OUT(k) * 0.7);
      circle2(ctx, s * k * 0.18, k * 0.56, k * 0.013);
      ctx.fillStyle = "#8a2020";
      ctx.fill();
    }
  }
}
function neck(ctx, k, skin, skeleton, bone) {
  if (skeleton) {
    for (let i = 0; i < 4; i++) {
      const y = k * (0.3 + i * 0.05);
      ell(ctx, 0, y, k * 0.045, k * 0.022);
      fillStroke(ctx, lit2(ctx, 0, y, k * 0.045, bone, 0.3), INK2, OUT(k) * 0.6);
    }
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * k * 0.04, k * 0.47);
      ctx.quadraticCurveTo(s * k * 0.25, k * 0.44, s * k * 0.42, k * 0.5);
      ctx.strokeStyle = INK2;
      ctx.lineWidth = k * 0.04;
      ctx.stroke();
      ctx.strokeStyle = bone;
      ctx.lineWidth = k * 0.028;
      ctx.stroke();
    }
    return;
  }
  const pts2 = S(k, [[-0.125, 0.18], [0.125, 0.18], [0.14, 0.4], [0.2, 0.5], [-0.2, 0.5], [-0.14, 0.4]]);
  smooth(ctx, pts2);
  ctx.fillStyle = lin(ctx, -k * 0.14, 0, k * 0.14, 0, [[0, mix(skin, "#2a1208", 0.22)], [0.4, skin], [1, mix(skin, "#2a1208", 0.4)]]);
  ctx.fill();
  ctx.save();
  smooth(ctx, pts2);
  ctx.clip();
  spot(ctx, 0, k * 0.24, k * 0.16, k * 0.07, mix(skin, "#2a1208", 0.55), 0.55);
  ctx.strokeStyle = rgba(mix(skin, "#2a1208", 0.5), 0.35);
  ctx.lineWidth = k * 0.01;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * k * 0.09, k * 0.27);
    ctx.quadraticCurveTo(s * k * 0.05, k * 0.4, s * k * 0.02, k * 0.47);
    ctx.stroke();
  }
  ctx.restore();
  smooth(ctx, pts2);
  ctx.strokeStyle = INK2;
  ctx.lineWidth = OUT(k) * 0.8;
  ctx.stroke();
}
function shoulderGear(ctx, k, L) {
  ctx.lineCap = "round";
  if (L.weapon === "staff") {
    ctx.strokeStyle = INK2;
    ctx.lineWidth = k * 0.05;
    line2(ctx, k * 0.6, k * 1.2, k * 0.56, -k * 0.38);
    ctx.strokeStyle = lin(ctx, k * 0.55, 0, k * 0.62, 0, [[0, "#9a6a40"], [1, "#4a2e1a"]]);
    ctx.lineWidth = k * 0.036;
    line2(ctx, k * 0.6, k * 1.2, k * 0.56, -k * 0.38);
    glow(ctx, k * 0.56, -k * 0.45, k * 0.18, "#8fd0ff", 0.6);
    poly(ctx, [[k * 0.56, -k * 0.53], [k * 0.6, -k * 0.45], [k * 0.56, -k * 0.38], [k * 0.52, -k * 0.45]]);
    fillStroke(ctx, lin(ctx, k * 0.52, 0, k * 0.6, 0, [[0, "#e6f7ff"], [0.5, "#7cc4f0"], [1, "#2d6aa4"]]), "rgba(20,40,70,0.7)", OUT(k) * 0.7);
  }
  if (L.weapon === "bow" || L.weapon === "crossbow") {
    ctx.strokeStyle = INK2;
    ctx.lineWidth = k * 0.045;
    ctx.beginPath();
    ctx.moveTo(-k * 0.75, k * 0.3);
    ctx.quadraticCurveTo(-k * 0.35, -k * 0.2, -k * 0.05, -k * 0.62);
    ctx.stroke();
    ctx.strokeStyle = lin(ctx, -k * 0.7, k * 0.3, 0, -k * 0.6, [[0, "#4a2e1a"], [0.5, "#9a6a40"], [1, "#4a2e1a"]]);
    ctx.lineWidth = k * 0.03;
    ctx.stroke();
    ctx.strokeStyle = "rgba(235,230,215,0.8)";
    ctx.lineWidth = k * 6e-3;
    line2(ctx, -k * 0.75, k * 0.3, -k * 0.05, -k * 0.62);
  }
  if (L.weapon === "greatsword" || L.weapon === "sword") {
    const trim = L.trim || "#c9a24a", big = L.weapon === "greatsword";
    const gl = k * (big ? 0.34 : 0.25), gw = k * (big ? 0.034 : 0.03), gh = k * (big ? 0.19 : 0.16), th = 0.42, G = [k * 0.39, k * 0.455];
    ctx.save();
    ctx.translate(G[0] + gl * Math.sin(th), G[1] - gl * Math.cos(th));
    ctx.rotate(th);
    ctx.beginPath();
    ctx.rect(-gw, 0, gw * 2, gl);
    ctx.fillStyle = lin(ctx, -gw, 0, gw, 0, [[0, "#7a5638"], [0.45, "#4a2e1c"], [1, "#24160c"]]);
    ctx.fill();
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k) * 0.8;
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.lineWidth = k * 6e-3;
    for (let y = k * 0.02; y < gl - k * 0.01; y += k * 0.026) line2(ctx, -gw, y + k * 0.012, gw, y - k * 6e-3);
    ctx.strokeStyle = "rgba(255,230,200,0.2)";
    ctx.lineWidth = k * 4e-3;
    for (let y = k * 0.02; y < gl - k * 0.01; y += k * 0.026) line2(ctx, -gw, y + k * 0.016, gw, y - k * 2e-3);
    for (const y of [k * 4e-3, gl - k * 0.012]) {
      ctx.beginPath();
      ctx.rect(-gw * 1.15, y, gw * 2.3, k * 0.014);
      ctx.fillStyle = lin(ctx, -gw, 0, gw, 0, [[0, mix(trim, "#ffffff", 0.4)], [1, mix(trim, "#000000", 0.4)]]);
      ctx.fill();
      ctx.strokeStyle = INK2;
      ctx.lineWidth = OUT(k) * 0.6;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, -k * 0.03, gw * 1.75, gw * 1.45, 0, 0, TAU);
    fillStroke(ctx, lit2(ctx, -gw * 0.5, -k * 0.04, gw * 1.8, trim, 0.55), INK2, OUT(k) * 0.8);
    ctx.beginPath();
    ctx.ellipse(0, -k * 0.03, gw * 0.8, gw * 0.65, 0, 0, TAU);
    ctx.fillStyle = mix(trim, "#000000", 0.25);
    ctx.fill();
    circle2(ctx, -gw * 0.6, -k * 0.045, gw * 0.35);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-gh, gl + k * 0.012);
    ctx.quadraticCurveTo(0, gl - k * 0.022, gh, gl + k * 0.012);
    ctx.lineTo(gh, gl + k * 0.042);
    ctx.quadraticCurveTo(0, gl + k * 0.01, -gh, gl + k * 0.042);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, gl - k * 0.025, 0, gl + k * 0.05, [[0, mix(trim, "#ffffff", 0.45)], [0.5, trim], [1, mix(trim, "#000000", 0.45)]]);
    ctx.fill();
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k) * 0.8;
    ctx.stroke();
    for (const sd of [-1, 1]) {
      circle2(ctx, sd * gh, gl + k * 0.027, k * 0.022);
      fillStroke(ctx, lit2(ctx, sd * gh - k * 6e-3, gl + k * 0.02, k * 0.022, trim, 0.55), INK2, OUT(k) * 0.7);
    }
    ctx.beginPath();
    ctx.rect(-gw * 1.3, gl - k * 6e-3, gw * 2.6, k * 0.05);
    ctx.fillStyle = lin(ctx, -gw, 0, gw, 0, [[0, mix(trim, "#ffffff", 0.35)], [1, mix(trim, "#000000", 0.45)]]);
    ctx.fill();
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k) * 0.7;
    ctx.stroke();
    ctx.restore();
  }
}
function hairline(k) {
  return S(k, [[0.3, -0.02], [0.29, -0.12], [0.22, -0.24], [0.1, -0.28], [0, -0.265], [-0.1, -0.28], [-0.22, -0.24], [-0.29, -0.12], [-0.3, -0.02]]);
}
function capPts(k, puff = 0.03) {
  const top = S(k, [[-0.31 - puff, 0], [-0.33 - puff, -0.2], [-0.27 - puff, -0.38], [-0.15, -0.47 - puff], [0, -0.48 - puff], [0.15, -0.47 - puff], [0.27 + puff, -0.38], [0.33 + puff, -0.2], [0.31 + puff, 0]]);
  return [...top, ...hairline(k)];
}
function backHair(ctx, k, L, rng) {
  const col = L.hair;
  if (L.hairStyle === "long") {
    const pts2 = S(k, [[-0.36, -0.15], [-0.34, -0.38], [-0.2, -0.5], [0, -0.53], [0.2, -0.5], [0.34, -0.38], [0.36, -0.15], [0.42, 0.2], [0.46, 0.55], [0.38, 0.75], [0.25, 0.7], [0.15, 0.6], [-0.15, 0.6], [-0.25, 0.7], [-0.38, 0.75], [-0.46, 0.55], [-0.42, 0.2]]);
    hairMass(ctx, k, pts2, mix(col, "#000000", 0.18), rng, [0, -0.5 * k], { sheen: false, n: 110 });
  }
  if (L.hairStyle === "ponytail") {
    const pts2 = S(k, [[0.2, -0.3], [0.36, -0.2], [0.44, 0.1], [0.5, 0.4], [0.46, 0.68], [0.4, 0.5], [0.34, 0.2], [0.24, -0.08]]);
    hairMass(ctx, k, pts2, mix(col, "#000000", 0.08), rng, [0.24 * k, -0.25 * k], { sheen: false, n: 50 });
  }
}
function frontHair(ctx, k, L, rng, covered) {
  const col = L.hair, st = L.hairStyle;
  if (st === "none") return;
  if (covered) {
    if (["long", "braids"].includes(st)) for (const s of [-1, 1]) lock(ctx, k, [s * k * 0.26, -k * 0.12], [s * k * 0.3, k * 0.05], [s * k * 0.32, k * 0.2], [s * k * 0.3, k * 0.38], k * 0.07, col, rng);
    return;
  }
  if (st === "mohawk") {
    ctx.save();
    smooth(ctx, capPts(k, 0));
    ctx.clip();
    for (let i = 0; i < 260; i++) {
      const x = rand(rng, -0.32, 0.32) * k, y = rand(rng, -0.48, 0) * k;
      circle2(ctx, x, y, k * 3e-3);
      ctx.fillStyle = rgba(mix(col, "#000000", 0.3), 0.4);
      ctx.fill();
    }
    ctx.restore();
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = k * (-0.06 + t * 0.12), base = -k * (0.3 + Math.sin(t * Math.PI) * 0.17);
      lock(ctx, k, [x, base + k * 0.08], [x * 1.2, base - k * 0.05], [x * 1.6 + (rng() - 0.5) * k * 0.04, base - k * 0.15], [x * 2.2 + (rng() - 0.5) * k * 0.05, base - k * (0.2 + Math.sin(t * Math.PI) * 0.1)], k * 0.07, col, rng);
    }
    return;
  }
  const sleek = st === "ponytail" || st === "topknot";
  const cap = capPts(k, sleek ? 0.012 : 0.035);
  const part = [-k * 0.09, -k * 0.47];
  hairMass(ctx, k, cap, col, rng, sleek ? [0, -k * 0.5] : part, { n: 120 });
  const hl = hairline(k);
  const nLocks = sleek ? 6 : st === "braids" ? 8 : 12;
  for (let i = 0; i < nLocks; i++) {
    const t = (i + 0.5) / nLocks, j = Math.min(hl.length - 2, Math.floor(t * (hl.length - 1)));
    const a = hl[j], b = hl[j + 1], f = t * (hl.length - 1) - j;
    const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const sideSign = p[0] < part[0] ? -1 : 1;
    const len = k * (sleek ? 0.05 : rand(rng, 0.07, 0.12));
    lock(ctx, k, [p[0] - sideSign * k * 0.03, p[1] - k * 0.07], [p[0], p[1] - k * 0.03], [p[0] + sideSign * len * 0.2, p[1] + len * 0.4], [p[0] + sideSign * len * 0.35, p[1] + len * 0.75], k * rand(rng, 0.045, 0.07), col, rng);
  }
  if (st === "long") {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const x0 = s * k * (0.22 + i * 0.03), y0 = -k * (0.3 - i * 0.05);
      lock(ctx, k, [x0, y0], [s * k * (0.34 + i * 0.01), k * (0.05 + i * 0.03)], [s * k * (0.36 + i * 0.03), k * (0.35 + i * 0.03)], [s * k * (0.33 + i * 0.05 + rand(rng, -0.02, 0.02)), k * (0.62 + i * 0.04)], k * 0.09, mix(col, i % 2 ? "#ffffff" : "#000000", 0.06), rng);
    }
  }
  if (st === "braids") {
    for (const s of [-1, 1]) {
      const x0 = s * k * 0.3, y0 = -k * 0.02;
      for (let i = 0; i < 9; i++) {
        const y = y0 + i * k * 0.075, x = x0 + s * k * 0.012 * i, w = k * (0.05 - i * 2e-3);
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(x + side * w * 0.35, y + side * k * 0.012, w * 0.6, k * 0.042, side * 0.6, 0, TAU);
          ctx.fillStyle = lin(ctx, x - w, y, x + w, y, [[0, mix(col, "#ffffff", 0.15)], [1, mix(col, "#000000", 0.35)]]);
          ctx.fill();
          ctx.strokeStyle = rgba(mix(col, "#000000", 0.6), 0.7);
          ctx.lineWidth = OUT(k) * 0.6;
          ctx.stroke();
        }
      }
      const by = y0 + k * 0.7;
      ctx.fillStyle = L.trim || "#c9a24a";
      ctx.fillRect(x0 + s * k * 0.1 - k * 0.03, by - k * 0.02, k * 0.06, k * 0.025);
      lock(ctx, k, [x0 + s * k * 0.1, by], [x0 + s * k * 0.1, by + k * 0.03], [x0 + s * k * 0.12, by + k * 0.06], [x0 + s * k * 0.12, by + k * 0.1], k * 0.05, col, rng);
    }
  }
  if (st === "ponytail") {
    ctx.fillStyle = L.trim || "#7a5232";
    ctx.save();
    ctx.translate(k * 0.3, -k * 0.24);
    ctx.rotate(0.5);
    ctx.fillRect(-k * 0.03, -k * 0.015, k * 0.06, k * 0.03);
    ctx.restore();
  }
  if (st === "topknot") {
    const bx = 0, by = -k * 0.55;
    ell(ctx, bx, by, k * 0.1, k * 0.085);
    ctx.fillStyle = lit2(ctx, bx, by, k * 0.1, col, 0.3);
    ctx.fill();
    ctx.save();
    ell(ctx, bx, by, k * 0.1, k * 0.085);
    ctx.clip();
    ctx.strokeStyle = rgba(mix(col, "#000000", 0.5), 0.5);
    ctx.lineWidth = k * 6e-3;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.ellipse(bx, by, k * (0.1 - i * 0.01), k * 0.03, 0.4, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ell(ctx, bx, by, k * 0.1, k * 0.085);
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k) * 0.8;
    ctx.stroke();
    ctx.fillStyle = L.trim || "#c9a24a";
    ctx.fillRect(bx - k * 0.06, by + k * 0.06, k * 0.12, k * 0.025);
  }
}
function beard(ctx, k, L, rng, jawW) {
  const col = L.hair, b = L.beard;
  if (b === "none") return;
  if (b === "stubble") {
    ctx.save();
    smooth(ctx, S(k, [[-0.29, 0], [-0.27, 0.15], [-jawW, 0.23], [-0.12, 0.34], [0, 0.39], [0.12, 0.34], [jawW, 0.23], [0.27, 0.15], [0.29, 0], [0.2, 0.12], [0.08, 0.16], [0, 0.15], [-0.08, 0.16], [-0.2, 0.12]]));
    ctx.clip();
    for (let i = 0; i < 700; i++) {
      circle2(ctx, rand(rng, -0.3, 0.3) * k, rand(rng, 0, 0.4) * k, k * 28e-4);
      ctx.fillStyle = rgba(mix(col, "#000000", 0.3), 0.32);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const long = b === "long" || b === "braided";
  const bottom = long ? 0.74 : 0.46, wide = long ? 0.06 : 0.02;
  const pts2 = S(k, [[0.3, -0.04], [0.31, 0.12], [jawW + wide, 0.26], [0.2 + wide, long ? 0.48 : 0.38], [0.1, bottom - 0.04], [0, bottom], [-0.1, bottom - 0.04], [-0.2 - wide, long ? 0.48 : 0.38], [-jawW - wide, 0.26], [-0.31, 0.12], [-0.3, -0.04], [-0.24, 0.06], [-0.16, 0.13], [-0.085, 0.215], [-0.06, 0.26], [0, 0.268], [0.06, 0.26], [0.085, 0.215], [0.16, 0.13], [0.24, 0.06]]);
  hairMass(ctx, k, pts2, col, rng, [0, 0.1 * k], { sheen: false, n: 140 });
  for (let i = 0; i < (long ? 9 : 6); i++) {
    const x = k * (-0.16 + i / (long ? 8 : 5) * 0.32), y = k * (bottom - 0.06 - Math.abs(x / k) * 0.3);
    lock(ctx, k, [x, y - k * 0.06], [x, y], [x * 0.95, y + k * 0.04], [x * 0.85, y + k * 0.08], k * 0.06, mix(col, i % 2 ? "#ffffff" : "#000000", 0.08), rng);
  }
  for (const s of [-1, 1]) lock(ctx, k, [s * k * 0.01, k * 0.165], [s * k * 0.05, k * 0.16], [s * k * 0.09, k * 0.19], [s * k * 0.12, k * 0.245], k * 0.05, col, rng);
  if (b === "braided") {
    for (let i = 0; i < 4; i++) {
      const y = k * (0.5 + i * 0.07);
      ell(ctx, 0, y, k * 0.045, k * 0.035);
      ctx.fillStyle = lit2(ctx, 0, y, k * 0.045, col, 0.2);
      ctx.fill();
      ctx.strokeStyle = rgba(mix(col, "#000000", 0.6), 0.7);
      ctx.lineWidth = OUT(k) * 0.6;
      ctx.stroke();
    }
    for (const y of [0.535, 0.675]) {
      ctx.fillStyle = lin(ctx, -k * 0.05, 0, k * 0.05, 0, [[0, "#ffe08a"], [1, "#9a7420"]]);
      ctx.fillRect(-k * 0.05, y * k, k * 0.1, k * 0.025);
    }
  }
}
function hood(ctx, k, L, back) {
  const c = L.cloak || L.outfit;
  const outer = S(k, [[0, -0.6], [0.3, -0.52], [0.44, -0.25], [0.46, 0.1], [0.5, 0.4], [0.62, 0.62], [0.3, 0.6], [0, 0.62], [-0.3, 0.6], [-0.62, 0.62], [-0.5, 0.4], [-0.46, 0.1], [-0.44, -0.25], [-0.3, -0.52]]);
  if (back) {
    smooth(ctx, outer);
    ctx.fillStyle = mix(c, "#000000", 0.55);
    ctx.fill();
    return;
  }
  ctx.save();
  smooth(ctx, outer);
  ctx.ellipse(0, -k * 0.01, k * 0.33, k * 0.45, 0, 0, TAU, true);
  ctx.fillStyle = lit2(ctx, -k * 0.1, -k * 0.3, k * 0.7, c, 0.2);
  ctx.fill("evenodd");
  ctx.clip("evenodd");
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const s = i % 2 ? 1 : -1, a = 0.3 + i * 0.1;
    ctx.strokeStyle = i % 3 ? "rgba(0,0,0,0.25)" : rgba(mix(c, "#ffffff", 0.4), 0.2);
    ctx.lineWidth = k * 0.025;
    ctx.beginPath();
    ctx.moveTo(s * k * 0.35, -k * a * 0.8);
    ctx.quadraticCurveTo(s * k * (0.44 + i * 0.01), k * 0.1, s * k * (0.5 + i * 0.015), k * 0.6);
    ctx.stroke();
  }
  innerShade(ctx, () => smooth(ctx, outer), k, 0.4, 5, 0.08);
  ctx.restore();
  smooth(ctx, outer);
  ctx.strokeStyle = INK2;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  ctx.save();
  ell(ctx, 0, -k * 0.01, k * 0.33, k * 0.45);
  ctx.clip();
  ctx.fillStyle = lin(ctx, 0, -k * 0.46, 0, k * 0.05, [[0, "rgba(10,6,4,0.9)"], [0.45, "rgba(10,6,4,0.45)"], [1, "rgba(10,6,4,0)"]]);
  ctx.fillRect(-k * 0.4, -k * 0.5, k * 0.8, k * 0.6);
  for (const s of [-1, 1]) {
    ctx.fillStyle = lin(ctx, s * k * 0.33, 0, s * k * 0.18, 0, [[0, "rgba(10,6,4,0.7)"], [1, "rgba(10,6,4,0)"]]);
    ctx.fillRect(s > 0 ? k * 0.18 : -k * 0.33, -k * 0.5, k * 0.15, k * 1);
  }
  ctx.restore();
  ctx.strokeStyle = rgba(mix(c, "#ffffff", 0.22), 0.85);
  ctx.lineWidth = k * 0.02;
  ell(ctx, 0, -k * 0.01, k * 0.335, k * 0.455);
  ctx.stroke();
  ctx.strokeStyle = rgba(mix(c, "#000000", 0.6), 0.8);
  ctx.lineWidth = k * 6e-3;
  ell(ctx, 0, -k * 0.01, k * 0.325, k * 0.445);
  ctx.stroke();
}
function helmet(ctx, k, L, mail, back = false) {
  if (back) {
    if (!mail) return;
    const pts2 = S(k, [[-0.34, -0.12], [-0.36, 0.2], [-0.3, 0.45], [-0.15, 0.55], [0.15, 0.55], [0.3, 0.45], [0.36, 0.2], [0.34, -0.12]]);
    ctx.save();
    smooth(ctx, pts2);
    ctx.fillStyle = "#6e747d";
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = "rgba(225,230,236,0.5)";
    ctx.lineWidth = Math.max(0.5, k * 4e-3);
    for (let y = -k * 0.15; y < k * 0.6; y += k * 0.022) for (let x = -k * 0.4 + Math.round(y / (k * 0.022)) % 2 * k * 0.012; x < k * 0.4; x += k * 0.025) {
      ctx.beginPath();
      ctx.arc(x, y, k * 0.012, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }
    ctx.restore();
    smooth(ctx, pts2);
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k) * 0.8;
    ctx.stroke();
    return;
  }
  const dome = S(k, [[-0.335, -0.08], [-0.34, -0.3], [-0.22, -0.5], [0, -0.56], [0.22, -0.5], [0.34, -0.3], [0.335, -0.08], [0.2, -0.13], [0, -0.15], [-0.2, -0.13]]);
  shadowOn2(ctx, k, 0.5);
  smooth(ctx, dome);
  ctx.fillStyle = "#9aa1ab";
  ctx.fill();
  shadowOff2(ctx);
  smooth(ctx, dome);
  ctx.fillStyle = metalFill(ctx, -k * 0.34, -k * 0.5, k * 0.34, -k * 0.1);
  ctx.fill();
  ctx.save();
  smooth(ctx, dome);
  ctx.clip();
  spot(ctx, -k * 0.12, -k * 0.4, k * 0.12, k * 0.06, "#ffffff", 0.55, -0.5);
  ctx.strokeStyle = "rgba(30,34,40,0.5)";
  ctx.lineWidth = k * 0.012;
  line2(ctx, k * 8e-3, -k * 0.56, k * 8e-3, -k * 0.14);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = k * 6e-3;
  line2(ctx, -k * 8e-3, -k * 0.56, -k * 8e-3, -k * 0.14);
  innerShade(ctx, () => smooth(ctx, dome), k, 0.35, 4, 0.06);
  ctx.restore();
  smooth(ctx, dome);
  ctx.strokeStyle = INK2;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-k * 0.335, -k * 0.08);
  ctx.quadraticCurveTo(0, -k * 0.2, k * 0.335, -k * 0.08);
  ctx.lineTo(k * 0.335, -k * 0.13);
  ctx.quadraticCurveTo(0, -k * 0.25, -k * 0.335, -k * 0.13);
  ctx.closePath();
  ctx.fillStyle = metalFill(ctx, -k * 0.3, -k * 0.2, k * 0.3, -k * 0.1, "#868d97");
  ctx.fill();
  ctx.strokeStyle = INK2;
  ctx.lineWidth = OUT(k) * 0.8;
  ctx.stroke();
  ctx.fillStyle = "#e6eaef";
  for (let i = -3; i <= 3; i++) {
    const x = i * k * 0.09;
    circle2(ctx, x, -k * 0.155 + Math.abs(i) * k * 0.012 * Math.abs(i) * 0.5, k * 8e-3);
    ctx.fill();
  }
  poly(ctx, S(k, [[-0.022, -0.17], [0.022, -0.17], [0.016, 0.08], [0, 0.1], [-0.016, 0.08]]));
  ctx.fillStyle = metalFill(ctx, -k * 0.02, 0, k * 0.02, 0, "#9aa1ab");
  ctx.fill();
  ctx.strokeStyle = INK2;
  ctx.lineWidth = OUT(k) * 0.8;
  ctx.stroke();
  if (L.horns !== "none") for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * k * 0.3, -k * 0.3);
    ctx.scale(s, 1);
    taper(ctx, [0, 0], [k * 0.14, -k * 0.02], [k * 0.22, -k * 0.15], [k * 0.2, -k * 0.34], k * 0.07, k * 0.01, 14);
    ctx.fillStyle = lin(ctx, 0, 0, k * 0.2, -k * 0.34, [[0, "#cdbf9e"], [1, "#f6f0e0"]]);
    ctx.fill();
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k) * 0.8;
    ctx.stroke();
    ctx.strokeStyle = "rgba(90,70,40,0.4)";
    ctx.lineWidth = k * 4e-3;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      line2(ctx, k * 0.17 * t, -k * 0.06 * t * t * 3, k * 0.17 * t + k * 0.03, -k * 0.06 * t * t * 3 + k * 0.025);
    }
    ctx.restore();
  }
}
function hat(ctx, k, L, rng) {
  const c = L.outfit, wizard = L.armor === "robe";
  if (wizard) {
    ctx.beginPath();
    ctx.moveTo(-k * 0.3, -k * 0.34);
    ctx.quadraticCurveTo(-k * 0.18, -k * 0.6, -k * 0.02, -k * 0.75);
    ctx.quadraticCurveTo(k * 0.15, -k * 0.88, k * 0.34, -k * 0.8);
    ctx.quadraticCurveTo(k * 0.18, -k * 0.74, k * 0.14, -k * 0.62);
    ctx.quadraticCurveTo(k * 0.22, -k * 0.48, k * 0.3, -k * 0.34);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, -k * 0.3, 0, k * 0.3, 0, [[0, mix(c, "#ffffff", 0.18)], [0.6, c], [1, mix(c, "#000000", 0.45)]]);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = k * 0.012;
    for (const x of [-0.12, 0.05]) {
      ctx.beginPath();
      ctx.moveTo(x * k, -k * 0.36);
      ctx.quadraticCurveTo(x * k * 0.5, -k * 0.55, k * 0.05, -k * 0.72);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-k * 0.3, -k * 0.37);
    ctx.quadraticCurveTo(0, -k * 0.43, k * 0.3, -k * 0.37);
    ctx.lineTo(k * 0.3, -k * 0.31);
    ctx.quadraticCurveTo(0, -k * 0.37, -k * 0.3, -k * 0.31);
    ctx.closePath();
    ctx.fillStyle = L.trim;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-k * 0.27, -k * 0.34);
    ctx.quadraticCurveTo(-k * 0.3, -k * 0.58, -k * 0.12, -k * 0.62);
    ctx.quadraticCurveTo(0, -k * 0.56, k * 0.12, -k * 0.62);
    ctx.quadraticCurveTo(k * 0.3, -k * 0.58, k * 0.27, -k * 0.34);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, -k * 0.27, 0, k * 0.27, 0, [[0, mix(c, "#ffffff", 0.15)], [0.6, c], [1, mix(c, "#000000", 0.45)]]);
    ctx.fill();
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = k * 0.012;
    ctx.beginPath();
    ctx.moveTo(0, -k * 0.57);
    ctx.quadraticCurveTo(-k * 0.02, -k * 0.48, 0, -k * 0.42);
    ctx.stroke();
    ctx.fillStyle = L.trim;
    ctx.fillRect(-k * 0.27, -k * 0.4, k * 0.54, k * 0.05);
  }
  ctx.save();
  smooth(ctx, capPts(k, 0));
  ctx.clip();
  spot(ctx, 0, -k * 0.2, k * 0.4, k * 0.12, "#000000", 0.45);
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, -k * 0.33, k * (wizard ? 0.6 : 0.55), k * 0.11, 0, 0, TAU);
  ctx.fillStyle = lin(ctx, 0, -k * 0.44, 0, -k * 0.22, [[0, mix(c, "#ffffff", 0.12)], [1, mix(c, "#000000", 0.5)]]);
  ctx.fill();
  ctx.strokeStyle = INK2;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -k * 0.345, k * 0.27, k * 0.05, 0, 0, Math.PI, true);
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = k * 0.01;
  ctx.stroke();
}
function bandana(ctx, k, L) {
  const c = L.trim === "#c9a24a" ? "#a1302a" : L.trim;
  const pts2 = S(k, [[-0.32, -0.12], [-0.33, -0.3], [-0.2, -0.48], [0, -0.52], [0.2, -0.48], [0.33, -0.3], [0.32, -0.12], [0.15, -0.22], [0, -0.24], [-0.15, -0.22]]);
  smooth(ctx, pts2);
  ctx.fillStyle = lit2(ctx, -k * 0.1, -k * 0.4, k * 0.4, c, 0.25);
  ctx.fill();
  ctx.save();
  smooth(ctx, pts2);
  ctx.clip();
  ctx.strokeStyle = "rgba(0,0,0,0.22)";
  ctx.lineWidth = k * 0.012;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(-k * 0.3 + i * k * 0.12, -k * 0.2);
    ctx.quadraticCurveTo(-k * 0.2 + i * k * 0.12, -k * 0.4, k * 0.32, -k * 0.3);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 14; i++) {
    circle2(ctx, (-0.25 + i % 7 * 0.08) * k, (-0.4 + Math.floor(i / 7) * 0.12) * k, k * 8e-3);
    ctx.fill();
  }
  ctx.restore();
  smooth(ctx, pts2);
  ctx.strokeStyle = INK2;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  ell(ctx, k * 0.33, -k * 0.2, k * 0.045, k * 0.035);
  fillStroke(ctx, lit2(ctx, k * 0.33, -k * 0.2, k * 0.04, c, 0.2), INK2, OUT(k) * 0.8);
  for (const [dx, dy] of [[0.12, 0.12], [0.05, 0.18]]) {
    taper(ctx, [k * 0.34, -k * 0.18], [k * (0.36 + dx * 0.4), -k * 0.12], [k * (0.34 + dx), -k * (0.18 - dy)], [k * (0.36 + dx), -k * (0.15 - dy * 1.2)], k * 0.05, k * 0.02, 8);
    ctx.fillStyle = lin(ctx, k * 0.34, -k * 0.2, k * 0.45, 0, [[0, c], [1, mix(c, "#000000", 0.35)]]);
    ctx.fill();
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k) * 0.7;
    ctx.stroke();
  }
}
function crown(ctx, k, L, circlet) {
  const gold = (x0, x1) => lin(ctx, x0, 0, x1, 0, [[0, "#fff0b0"], [0.3, "#d9b44a"], [0.6, "#8a6a1a"], [1, "#e8c860"]]);
  if (circlet) {
    ctx.beginPath();
    ctx.moveTo(-k * 0.31, -k * 0.2);
    ctx.quadraticCurveTo(0, -k * 0.33, k * 0.31, -k * 0.2);
    ctx.strokeStyle = INK2;
    ctx.lineWidth = k * 0.026;
    ctx.stroke();
    ctx.strokeStyle = gold(-k * 0.3, k * 0.3);
    ctx.lineWidth = k * 0.016;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -k * 0.31);
    ctx.lineTo(k * 0.03, -k * 0.27);
    ctx.lineTo(0, -k * 0.23);
    ctx.lineTo(-k * 0.03, -k * 0.27);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, -k * 0.03, -k * 0.3, k * 0.03, -k * 0.24, [[0, "#d0f4ff"], [0.5, "#38a8e0"], [1, "#104878"]]);
    ctx.fill();
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k) * 0.6;
    ctx.stroke();
    return;
  }
  const pts2 = [];
  const n = 5;
  for (let i = 0; i <= n * 2; i++) {
    const t = i / (n * 2), x = -0.33 + t * 0.66, base = -0.33 - Math.cos((t - 0.5) * Math.PI) * 0.03;
    pts2.push([x * k, (base - (i % 2 ? 0 : 0.12 - Math.abs(t - 0.5) * 0.08)) * k]);
  }
  const outline = [...pts2, [0.33 * k, -0.24 * k], [0, -0.28 * k], [-0.33 * k, -0.24 * k]];
  poly(ctx, outline);
  ctx.fillStyle = gold(-k * 0.33, k * 0.33);
  ctx.fill();
  ctx.strokeStyle = INK2;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  for (let i = 0; i <= n; i++) {
    const p = pts2[i * 2];
    circle2(ctx, p[0], p[1], k * 0.016);
    fillStroke(ctx, lit2(ctx, p[0], p[1], k * 0.016, "#f4e08a", 0.6), INK2, OUT(k) * 0.6);
  }
  for (const [x, c] of [[0, "#c0303a"], [-0.18, "#2a7ad0"], [0.18, "#2aa060"]]) {
    ell(ctx, x * k, -k * 0.28 - Math.abs(x) * k * 0.05, k * 0.022, k * 0.016);
    fillStroke(ctx, lit2(ctx, x * k, -k * 0.29, k * 0.022, c, 0.6), INK2, OUT(k) * 0.6);
  }
}
function horns(ctx, k, kind) {
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * k * 0.17, -k * 0.38);
    ctx.scale(s, 1);
    let p;
    if (kind === "small") p = [[0, 0], [k * 0.02, -k * 0.05], [k * 0.05, -k * 0.09], [k * 0.08, -k * 0.12], k * 0.06];
    else if (kind === "ram") p = [[0, 0], [k * 0.28, -k * 0.16], [k * 0.36, k * 0.16], [k * 0.18, k * 0.22], k * 0.11];
    else if (kind === "antlers") p = null;
    else p = [[0, 0], [k * 0.05, -k * 0.2], [k * 0.24, -k * 0.28], [k * 0.3, -k * 0.12], k * 0.1];
    if (p) {
      taper(ctx, p[0], p[1], p[2], p[3], p[4], k * 8e-3, 16);
      ctx.fillStyle = lin(ctx, 0, 0, p[3][0], p[3][1], [[0, "#2a241e"], [0.6, "#5a4a3c"], [1, "#a8977e"]]);
      ctx.fill();
      ctx.strokeStyle = INK2;
      ctx.lineWidth = OUT(k) * 0.8;
      ctx.stroke();
      ctx.save();
      taper(ctx, p[0], p[1], p[2], p[3], p[4], k * 8e-3, 16);
      ctx.clip();
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = k * 5e-3;
      for (let i = 1; i < 9; i++) {
        const t = i / 9, u = 1 - t;
        const x = u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0], y = u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1];
        circle2(ctx, x, y, p[4] * (1 - t * 0.9) * 0.5);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.lineCap = "round";
      for (const pass of [0, 1]) {
        ctx.strokeStyle = pass ? "#8a6a4a" : INK2;
        ctx.lineWidth = k * (pass ? 0.024 : 0.036);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(k * 0.12, -k * 0.12, k * 0.22, -k * 0.34);
        ctx.stroke();
        line2(ctx, k * 0.1, -k * 0.1, k * 0.05, -k * 0.24);
        line2(ctx, k * 0.18, -k * 0.24, k * 0.32, -k * 0.28);
      }
    }
    ctx.restore();
  }
}
function skull(ctx, k, L) {
  const bone = L.bone, dk = mix(bone, "#2a1a0a", 0.55);
  const cr = S(k, [[0, -0.46], [0.2, -0.43], [0.3, -0.3], [0.31, -0.12], [0.28, 0], [0.3, 0.05], [0.27, 0.12], [0.18, 0.14], [0.16, 0.22], [0.1, 0.24], [0, 0.245], [-0.1, 0.24], [-0.16, 0.22], [-0.18, 0.14], [-0.27, 0.12], [-0.3, 0.05], [-0.28, 0], [-0.31, -0.12], [-0.3, -0.3], [-0.2, -0.43]]);
  const jaw = S(k, [[-0.2, 0.17], [-0.21, 0.28], [-0.12, 0.37], [0, 0.39], [0.12, 0.37], [0.21, 0.28], [0.2, 0.17], [0.15, 0.26], [0, 0.275], [-0.15, 0.26]]);
  for (const [pts2, a] of [[jaw, 0.1], [cr, 0.22]]) {
    shadowOn2(ctx, k, 0.5);
    smooth(ctx, pts2);
    ctx.fillStyle = bone;
    ctx.fill();
    shadowOff2(ctx);
    smooth(ctx, pts2);
    ctx.fillStyle = lit2(ctx, -k * 0.08, -k * 0.2, k * 0.55, bone, a);
    ctx.fill();
    ctx.save();
    smooth(ctx, pts2);
    ctx.clip();
    innerShade(ctx, () => smooth(ctx, pts2), k, 0.5, 5, 0.06);
    ctx.restore();
    smooth(ctx, pts2);
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k);
    ctx.stroke();
  }
  ctx.save();
  smooth(ctx, cr);
  ctx.clip();
  for (const s of [-1, 1]) spot(ctx, s * k * 0.27, -k * 0.13, k * 0.06, k * 0.1, dk, 0.5);
  for (const s of [-1, 1]) {
    const o = S(k, [[s * 0.03, -0.1], [s * 0.1, -0.14], [s * 0.18, -0.11], [s * 0.2, -0.02], [s * 0.16, 0.04], [s * 0.08, 0.04], [s * 0.035, -0.02]]);
    smooth(ctx, o);
    ctx.fillStyle = lin(ctx, 0, -k * 0.14, 0, k * 0.04, [[0, "#050302"], [1, "#2a1a10"]]);
    ctx.fill();
    ctx.strokeStyle = rgba(dk, 0.9);
    ctx.lineWidth = OUT(k);
    ctx.stroke();
    glow(ctx, s * k * 0.11, -k * 0.04, k * 0.07, L.eyes, 0.75);
    circle2(ctx, s * k * 0.11, -k * 0.04, k * 0.014);
    ctx.fillStyle = mix(L.eyes, "#ffffff", 0.6);
    ctx.fill();
    ctx.strokeStyle = rgba(mix(bone, "#ffffff", 0.5), 0.6);
    ctx.lineWidth = k * 8e-3;
    ctx.beginPath();
    ctx.moveTo(s * k * 0.04, -k * 0.13);
    ctx.quadraticCurveTo(s * k * 0.12, -k * 0.17, s * k * 0.2, -k * 0.12);
    ctx.stroke();
    spot(ctx, s * k * 0.2, k * 0.08, k * 0.06, k * 0.03, "#ffffff", 0.3);
  }
  ctx.beginPath();
  ctx.moveTo(0, k * 0.03);
  ctx.quadraticCurveTo(-k * 0.045, k * 0.06, -k * 0.035, k * 0.13);
  ctx.quadraticCurveTo(-k * 0.01, k * 0.12, 0, k * 0.135);
  ctx.quadraticCurveTo(k * 0.01, k * 0.12, k * 0.035, k * 0.13);
  ctx.quadraticCurveTo(k * 0.045, k * 0.06, 0, k * 0.03);
  ctx.closePath();
  ctx.fillStyle = "#0c0705";
  ctx.fill();
  ctx.strokeStyle = rgba(dk, 0.7);
  ctx.lineWidth = k * 5e-3;
  ctx.beginPath();
  ctx.moveTo(-k * 0.05, -k * 0.46);
  ctx.lineTo(-k * 0.02, -k * 0.38);
  ctx.lineTo(-k * 0.06, -k * 0.32);
  ctx.lineTo(-k * 0.03, -k * 0.24);
  ctx.stroke();
  ctx.restore();
  for (const [y, n, h] of [[0.18, 8, 0.055], [0.27, 8, -0.045]]) for (let i = 0; i < n; i++) {
    const x = (-0.14 + (i + 0.5) * (0.28 / n)) * k, w = k * 0.028, hh = h * k * (1 - Math.abs(i - (n - 1) / 2) * 0.06);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y * k);
    ctx.lineTo(x + w / 2, y * k);
    ctx.quadraticCurveTo(x + w / 2, y * k + hh, x, y * k + hh);
    ctx.quadraticCurveTo(x - w / 2, y * k + hh, x - w / 2, y * k);
    ctx.closePath();
    ctx.fillStyle = lit2(ctx, x, y * k, w, "#f2ecdc", 0.3);
    ctx.fill();
    ctx.strokeStyle = "rgba(40,25,10,0.7)";
    ctx.lineWidth = OUT(k) * 0.5;
    ctx.stroke();
  }
}
function portraitPerson(ctx, k, L, rng, skeleton = false) {
  const skin = skeleton ? L.bone : L.skin;
  const orc = !!L.tusks, elf = L.ears === "long" || L.ears === "pointed";
  const jawW = orc ? 0.275 : elf ? 0.205 : 0.235;
  const g = mulberry32(rng() * 1e9 | 0);
  const covered = ["hood", "helmet"].includes(L.headgear);
  const hy = -k * 0.1;
  ctx.save();
  ctx.translate(0, hy);
  if (L.headgear === "hood") hood(ctx, k, L, true);
  shoulderGear(ctx, k, L);
  if (!skeleton && !covered) backHair(ctx, k, L, g);
  neck(ctx, k, skin, skeleton, L.bone);
  clothing(ctx, k, L, g, skin, skeleton);
  const mailHood = L.headgear === "helmet" && (L.armor === "chain" || L.armor === "plate");
  if (mailHood) helmet(ctx, k, L, true, true);
  if (skeleton) {
    skull(ctx, k, L);
  } else {
    const sh = mix(skin, "#2a1208", 0.45), hi = mix(skin, "#fff4e8", 0.45);
    if (!covered || L.headgear === "helmet" && !mailHood) for (const s of [-1, 1]) ear(ctx, k, s, L, skin);
    const head = S(k, sym([0, -0.445], [[0.17, -0.428], [0.262, -0.355], [0.298, -0.225], [0.306, -0.085], [0.302, 0.02], [0.282, 0.12], [jawW, 0.225], [jawW * 0.62, 0.315], [orc ? 0.1 : 0.068, 0.368]], [0, 0.382]));
    const hp = () => smooth(ctx, head);
    shadowOn2(ctx, k, 0.6);
    hp();
    ctx.fillStyle = skin;
    ctx.fill();
    shadowOff2(ctx);
    hp();
    ctx.fillStyle = lit2(ctx, -k * 0.06, -k * 0.12, k * 0.55, skin, 0.12);
    ctx.fill();
    ctx.save();
    hp();
    ctx.clip();
    ctx.fillStyle = lin(ctx, k * 0.05, 0, k * 0.32, 0, [[0, rgba(sh, 0)], [1, rgba(sh, 0.5)]]);
    ctx.fillRect(0, -k * 0.5, k * 0.4, k);
    ctx.fillStyle = lin(ctx, -k * 0.2, 0, -k * 0.32, 0, [[0, rgba(sh, 0)], [1, rgba(sh, 0.25)]]);
    ctx.fillRect(-k * 0.4, -k * 0.5, k * 0.2, k);
    spot(ctx, -k * 0.06, -k * 0.27, k * 0.16, k * 0.08, hi, 0.45);
    spot(ctx, -k * 0.17, k * 0.045, k * 0.08, k * 0.04, hi, 0.4, -0.3);
    spot(ctx, k * 0.17, k * 0.045, k * 0.06, k * 0.03, hi, 0.18, 0.3);
    for (const s of [-1, 1]) spot(ctx, s * k * 0.2, k * 0.15, k * 0.07, k * 0.05, sh, 0.18);
    for (const s of [-1, 1]) spot(ctx, s * k * 0.16, k * 0.09, k * 0.06, k * 0.035, "#d05040", 0.13);
    spot(ctx, 0, k * 0.315, k * 0.06, k * 0.035, hi, 0.4);
    spot(ctx, 0, k * 0.4, k * 0.25, k * 0.06, sh, 0.5);
    if (orc) for (const s of [-1, 1]) spot(ctx, s * k * 0.24, k * 0.2, k * 0.06, k * 0.06, sh, 0.25);
    ctx.lineCap = "round";
    ctx.strokeStyle = rgba(hi, 0.55);
    ctx.lineWidth = k * 0.012;
    ctx.beginPath();
    ctx.moveTo(-k * 0.012, -k * 0.07);
    ctx.quadraticCurveTo(-k * 0.016, k * 0.02, -k * 0.01, k * 0.085);
    ctx.stroke();
    ctx.strokeStyle = rgba(sh, 0.35);
    ctx.lineWidth = k * 0.028;
    ctx.beginPath();
    ctx.moveTo(k * 0.035, -k * 0.05);
    ctx.quadraticCurveTo(k * 0.04, k * 0.03, k * 0.05, k * 0.09);
    ctx.stroke();
    spot(ctx, 0, k * 0.1, k * (orc ? 0.05 : 0.038), k * 0.03, hi, 0.5);
    for (const s of [-1, 1]) {
      ctx.strokeStyle = rgba(sh, 0.7);
      ctx.lineWidth = k * 7e-3;
      ctx.beginPath();
      ctx.moveTo(s * k * 0.022, k * 0.085);
      ctx.quadraticCurveTo(s * k * (orc ? 0.07 : 0.055), k * 0.1, s * k * 0.035, k * 0.13);
      ctx.stroke();
    }
    for (const s of [-1, 1]) {
      ell(ctx, s * k * 0.02, k * 0.128, k * (orc ? 0.016 : 0.011), k * 6e-3, s * 0.4);
      ctx.fillStyle = "rgba(40,15,10,0.85)";
      ctx.fill();
    }
    spot(ctx, k * 0.01, k * 0.15, k * 0.05, k * 0.014, sh, 0.55);
    ctx.strokeStyle = rgba(sh, 0.3);
    ctx.lineWidth = k * 4e-3;
    for (const s of [-1, 1]) line2(ctx, s * k * 0.012, k * 0.15, s * k * 0.016, k * 0.185);
    const e = L.expression, my = k * 0.205;
    const cy = e === "smile" ? -0.016 : e === "angry" ? 0.012 : e === "grim" ? 6e-3 : 2e-3;
    const mw = k * (e === "smile" ? 0.075 : e === "grim" ? 0.06 : 0.066);
    const lipCol = mix(skin, "#9a3a34", 0.32);
    ctx.beginPath();
    ctx.moveTo(-mw, my + k * cy);
    ctx.quadraticCurveTo(-mw * 0.5, my - k * 0.017, -k * 0.012, my - k * 0.015);
    ctx.lineTo(0, my - k * 0.01);
    ctx.lineTo(k * 0.012, my - k * 0.015);
    ctx.quadraticCurveTo(mw * 0.5, my - k * 0.017, mw, my + k * cy);
    ctx.quadraticCurveTo(0, my + k * (cy * 0.3), -mw, my + k * cy);
    ctx.closePath();
    ctx.fillStyle = mix(lipCol, "#000000", 0.12);
    ctx.fill();
    const lo = e === "grim" ? 0.022 : 0.03;
    ctx.beginPath();
    ctx.moveTo(-mw * 0.92, my + k * cy);
    ctx.quadraticCurveTo(0, my + k * (cy * 0.3), mw * 0.92, my + k * cy);
    ctx.quadraticCurveTo(mw * 0.5, my + k * lo, 0, my + k * (lo + 4e-3));
    ctx.quadraticCurveTo(-mw * 0.5, my + k * lo, -mw * 0.92, my + k * cy);
    ctx.closePath();
    ctx.fillStyle = lipCol;
    ctx.fill();
    spot(ctx, -k * 0.012, my + k * 0.018, k * 0.025, k * 7e-3, "#ffffff", 0.35);
    ctx.strokeStyle = "rgba(60,18,14,0.85)";
    ctx.lineWidth = k * 6e-3;
    ctx.beginPath();
    ctx.moveTo(-mw, my + k * cy);
    ctx.quadraticCurveTo(0, my + k * (cy * 0.3) + k * 2e-3, mw, my + k * cy);
    ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.strokeStyle = rgba(sh, 0.4);
      ctx.lineWidth = k * 5e-3;
      ctx.beginPath();
      ctx.moveTo(s * mw, my + k * cy);
      ctx.quadraticCurveTo(s * (mw + k * 0.012), my + k * (cy - 0.01), s * (mw + k * 6e-3), my + k * (cy - 0.03));
      ctx.stroke();
    }
    if (e === "smile") for (const s of [-1, 1]) {
      ctx.strokeStyle = rgba(sh, 0.35);
      ctx.lineWidth = k * 6e-3;
      ctx.beginPath();
      ctx.moveTo(s * k * 0.075, k * 0.12);
      ctx.quadraticCurveTo(s * k * 0.105, k * 0.17, s * k * 0.09, k * 0.215);
      ctx.stroke();
    }
    spot(ctx, 0, my + k * 0.048, k * 0.04, k * 0.012, sh, 0.4);
    for (const s of [-1, 1]) eye(ctx, k, s * k * 0.105, -k * 0.03, s, L, skin, g);
    const browCol = mix(L.hair, "#000000", 0.15);
    for (const s of [-1, 1]) brow(ctx, k, s * k * 0.105, -k * 0.085, s, L, browCol, orc || L.beard === "braided" || L.beard === "long");
    if (L.skin && /zomb/i.test(L.preset || "")) {
    }
    ctx.restore();
    hp();
    ctx.strokeStyle = INK2;
    ctx.lineWidth = OUT(k) * 1.1;
    ctx.stroke();
    if (L.tusks) for (const s of [-1, 1]) {
      taper(ctx, [s * k * 0.05, my + k * 0.035], [s * k * 0.058, my + k * 0], [s * k * 0.07, my - k * 0.03], [s * k * 0.085, my - k * 0.065], k * 0.024, k * 4e-3, 8);
      ctx.fillStyle = lin(ctx, 0, my, 0, my - k * 0.07, [[0, "#cfc3a4"], [1, "#fbf6ea"]]);
      ctx.fill();
      ctx.strokeStyle = INK2;
      ctx.lineWidth = OUT(k) * 0.6;
      ctx.stroke();
    }
    beard(ctx, k, L, g, jawW);
    frontHair(ctx, k, L, g, covered);
  }
  switch (L.headgear) {
    case "hood":
      hood(ctx, k, L, false);
      break;
    case "helmet":
      helmet(ctx, k, L, L.armor === "chain" || L.armor === "plate");
      break;
    case "hat":
      hat(ctx, k, L, g);
      break;
    case "crown":
      crown(ctx, k, L, false);
      break;
    case "circlet":
      crown(ctx, k, L, true);
      break;
    case "bandana":
      bandana(ctx, k, L);
      break;
  }
  if (!skeleton && L.horns !== "none" && !covered) horns(ctx, k, L.horns);
  ctx.restore();
}

// src/tokens/topdown.js
var INK3 = "rgba(20,13,9,0.7)";
var S2 = (k, pts2) => pts2.map(([x, y]) => [x * k, y * k]);
function metal(ctx, x0, y0, x1, y1, base = "#a9b0ba") {
  return lin(ctx, x0, y0, x1, y1, [[0, mix(base, "#ffffff", 0.55)], [0.2, base], [0.4, mix(base, "#000000", 0.3)], [0.6, mix(base, "#ffffff", 0.2)], [1, mix(base, "#000000", 0.5)]]);
}
function topHead(ctx, k, L, skin, skeleton, rng0) {
  const rng = mulberry32(rng0() * 1e9 | 0);
  const cx = 0, cy = -k * 0.06, rx = k * 0.185, ry = k * 0.21;
  const covers = ["hood", "helmet", "hat"].includes(L.headgear);
  const egg = () => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  };
  const hair = L.hair, st = L.hairStyle;
  if (!skeleton && !covers) {
    if (st === "long") {
      const pts2 = S2(k, [[-0.17, -0.02], [-0.2, 0.18], [-0.17, 0.42], [-0.06, 0.52], [0.06, 0.52], [0.17, 0.42], [0.2, 0.18], [0.17, -0.02]]);
      shadowOn2(ctx, k, 0.5);
      smooth(ctx, pts2);
      ctx.fillStyle = hair;
      ctx.fill();
      shadowOff2(ctx);
      for (let i = 0; i < 12; i++) {
        const x = (-0.15 + i * 0.027) * k;
        lock(ctx, k, [x * 0.8, k * 0.02], [x, k * 0.2], [x * 1.05, k * 0.35], [x * 0.85 + rand(rng, -0.02, 0.02) * k, k * rand(rng, 0.44, 0.52)], k * 0.05, mix(hair, i % 2 ? "#ffffff" : "#000000", 0.06), rng);
      }
    }
    if (st === "ponytail") {
      lock(ctx, k, [0, k * 0.1], [k * 0.03, k * 0.25], [-k * 0.02, k * 0.38], [k * 0.04, k * 0.5], k * 0.08, hair, rng);
    }
    if (st === "braids") for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const y = k * (0.08 + i * 0.065), x = s * k * (0.09 + i * 4e-3);
      for (const sd of [-1, 1]) {
        ell(ctx, x + sd * k * 0.012, y + sd * k * 0.01, k * 0.022, k * 0.035, sd * 0.6);
        ctx.fillStyle = lin(ctx, x - k * 0.03, y, x + k * 0.03, y, [[0, mix(hair, "#ffffff", 0.15)], [1, mix(hair, "#000000", 0.35)]]);
        ctx.fill();
        ctx.strokeStyle = rgba(mix(hair, "#000000", 0.6), 0.6);
        ctx.lineWidth = OUT(k) * 0.5;
        ctx.stroke();
      }
    }
  }
  if (!skeleton && !["hood", "helmet"].includes(L.headgear)) for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * rx * 0.95, cy + k * 0.01);
    ctx.scale(s, 1);
    if (L.ears === "round") {
      ell(ctx, k * 0.012, 0, k * 0.028, k * 0.045);
    } else {
      const len = L.ears === "long" ? 0.17 : 0.1;
      ctx.beginPath();
      ctx.moveTo(0, -k * 0.035);
      ctx.quadraticCurveTo(k * len * 0.6, -k * 0.03, k * len, k * 0.04);
      ctx.quadraticCurveTo(k * len * 0.4, k * 0.045, 0, k * 0.04);
      ctx.closePath();
    }
    fillStroke(ctx, lin(ctx, 0, 0, k * 0.08, 0, [[0, mix(skin, "#2a1208", 0.3)], [1, skin]]), INK3, OUT(k) * 0.8);
    ctx.restore();
  }
  if (!skeleton && L.headgear !== "hood") {
    ell(ctx, cx, cy - ry * 0.98, k * 0.028, k * 0.035);
    fillStroke(ctx, lit2(ctx, cx - k * 0.01, cy - ry, k * 0.035, skin, 0.3), INK3, OUT(k) * 0.7);
  }
  shadowOn2(ctx, k, 0.8);
  egg();
  ctx.fillStyle = skin;
  ctx.fill();
  shadowOff2(ctx);
  egg();
  ctx.fillStyle = lit2(ctx, cx - rx * 0.2, cy - ry * 0.3, ry * 1.2, skin, 0.25);
  ctx.fill();
  ctx.save();
  egg();
  ctx.clip();
  innerShade(ctx, egg, k, 0.45, 5, 0.05);
  if (skeleton) {
    ctx.strokeStyle = rgba(mix(skin, "#2a1a0a", 0.6), 0.7);
    ctx.lineWidth = Math.max(0.6, k * 5e-3);
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const y = cy - ry * 0.6 + i / 12 * ry * 1.5;
      ctx.lineTo(cx + (i % 2 ? k * 8e-3 : -k * 8e-3), y);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const x = cx - rx * 0.85 + i / 12 * rx * 1.7;
      ctx.lineTo(x, cy - ry * 0.25 + (i % 2 ? k * 8e-3 : -k * 8e-3) - Math.sin(i / 12 * Math.PI) * k * 0.03);
    }
    ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * rx * 0.42, cy - ry * 0.92, rx * 0.3, ry * 0.15, s * 0.3, 0, TAU);
      ctx.fillStyle = "rgba(15,10,6,0.85)";
      ctx.fill();
      glow(ctx, s * rx * 0.42, cy - ry * 0.95, k * 0.04, L.eyes, 0.8);
    }
  } else spot(ctx, cx, cy - ry * 0.75, rx * 0.8, ry * 0.2, mix(skin, "#2a1208", 0.5), 0.35);
  ctx.restore();
  egg();
  ctx.strokeStyle = INK3;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  if (!skeleton && ["long", "braided", "short"].includes(L.beard) && L.headgear !== "hood") {
    const len = L.beard === "short" ? 0.05 : 0.1;
    for (let i = 0; i < 7; i++) {
      const x = (-0.07 + i * 0.023) * k;
      lock(ctx, k, [x, cy - ry * 0.75], [x * 1.1, cy - ry - k * len * 0.3], [x * 0.9, cy - ry - k * len * 0.7], [x * 0.6, cy - ry - k * len], k * 0.04, mix(hair, i % 2 ? "#ffffff" : "#000000", 0.07), rng);
    }
    if (L.beard === "braided") {
      ctx.fillStyle = "#d9b44a";
      ctx.fillRect(-k * 0.03, cy - ry - k * 0.06, k * 0.06, k * 0.015);
    }
  }
  if (!skeleton && !covers && st !== "none") {
    const whorl = [k * 0.02, cy + ry * 0.35];
    if (st === "mohawk") {
      ctx.save();
      egg();
      ctx.clip();
      for (let i = 0; i < 200; i++) {
        circle2(ctx, rand(rng, -1, 1) * rx, cy + rand(rng, -0.65, 1) * ry, k * 28e-4);
        ctx.fillStyle = rgba(mix(hair, "#000000", 0.3), 0.45);
        ctx.fill();
      }
      ctx.restore();
      for (let i = 0; i < 9; i++) {
        const y = cy - ry * 0.7 + i / 8 * ry * 1.6;
        lock(ctx, k, [rand(rng, -0.01, 0.01) * k, y - k * 0.02], [0, y + k * 0.02], [rand(rng, -0.02, 0.02) * k, y + k * 0.05], [rand(rng, -0.03, 0.03) * k, y + k * 0.09], k * 0.06, hair, rng);
      }
    } else {
      const front = cy - ry * 0.55;
      const capPts2 = [];
      for (let i = 0; i <= 20; i++) {
        const a = -Math.PI * 0.08 + i / 20 * Math.PI * 1.16;
        capPts2.push([cx + Math.cos(a) * rx * 1.05, cy + Math.sin(a) * ry * 1.05]);
      }
      capPts2.push([cx - rx * 0.85, front + k * 0.02], [cx - rx * 0.4, front - k * 0.015], [cx, front - k * 0.02], [cx + rx * 0.4, front - k * 0.015], [cx + rx * 0.85, front + k * 0.02]);
      const cp = () => smooth(ctx, capPts2);
      cp();
      ctx.fillStyle = hair;
      ctx.fill();
      ctx.save();
      cp();
      ctx.clip();
      ctx.fillStyle = lit2(ctx, cx - rx * 0.3, cy - ry * 0.1, ry * 1.3, hair, 0.2);
      ctx.fillRect(-k, -k, 2 * k, 2 * k);
      ctx.lineCap = "round";
      for (let i = 0; i < 110; i++) {
        const a = rng() * TAU, r = rand(rng, 0.6, 1.15);
        const ex = cx + Math.cos(a) * rx * r, ey = cy + Math.sin(a) * ry * r;
        const sw = rand(rng, -0.4, 0.4);
        ctx.strokeStyle = rng() < 0.35 ? rgba(mix(hair, "#ffffff", 0.5), 0.25) : rgba(mix(hair, "#000000", 0.55), 0.35);
        ctx.lineWidth = k * rand(rng, 3e-3, 8e-3);
        ctx.beginPath();
        ctx.moveTo(whorl[0], whorl[1]);
        ctx.quadraticCurveTo((whorl[0] + ex) / 2 + Math.cos(a + 1.57) * k * 0.04 * sw, (whorl[1] + ey) / 2 + Math.sin(a + 1.57) * k * 0.04 * sw, ex, ey);
        ctx.stroke();
      }
      spot(ctx, cx - rx * 0.3, cy - ry * 0.2, rx * 0.5, ry * 0.25, mix(hair, "#ffffff", 0.6), 0.3, -0.5);
      innerShade(ctx, cp, k, 0.35, 4, 0.04);
      ctx.restore();
      cp();
      ctx.strokeStyle = rgba(mix(hair, "#000000", 0.7), 0.75);
      ctx.lineWidth = OUT(k) * 0.8;
      ctx.stroke();
      if (st !== "ponytail" && st !== "topknot") for (let i = 0; i < 6; i++) {
        const x = cx + (-0.75 + i * 0.3) * rx;
        lock(ctx, k, [x, front + k * 0.04], [x, front + k * 0], [x - k * 5e-3, front - k * 0.02], [x + rand(rng, -0.01, 0.01) * k, front - k * 0.035], k * 0.05, hair, rng);
      }
      if (st === "topknot") {
        ell(ctx, cx, cy + ry * 0.2, k * 0.06, k * 0.055);
        fillStroke(ctx, lit2(ctx, cx - k * 0.02, cy + ry * 0.15, k * 0.06, hair, 0.3), INK3, OUT(k) * 0.8);
        ctx.strokeStyle = rgba(mix(hair, "#000000", 0.5), 0.6);
        ctx.lineWidth = k * 5e-3;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(cx, cy + ry * 0.2, k * (0.015 + i * 0.012), 0, TAU * 0.8);
          ctx.stroke();
        }
      }
      if (st === "ponytail" || st === "braids") {
        ctx.fillStyle = L.trim || "#7a5232";
        ctx.fillRect(cx - k * 0.025, cy + ry * 0.85, k * 0.05, k * 0.02);
      }
    }
  }
  switch (L.headgear) {
    case "hood": {
      const c = L.cloak || L.outfit;
      const pts2 = S2(k, [[0, -0.31], [0.17, -0.27], [0.24, -0.1], [0.23, 0.08], [0.15, 0.22], [0, 0.3], [-0.15, 0.22], [-0.23, 0.08], [-0.24, -0.1], [-0.17, -0.27]]);
      shadowOn2(ctx, k, 0.6);
      smooth(ctx, pts2);
      ctx.fillStyle = c;
      ctx.fill();
      shadowOff2(ctx);
      smooth(ctx, pts2);
      ctx.fillStyle = lit2(ctx, -k * 0.05, -k * 0.1, k * 0.35, c, 0.22);
      ctx.fill();
      ctx.save();
      smooth(ctx, pts2);
      ctx.clip();
      ctx.lineCap = "round";
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * 0.9 + i * Math.PI * 0.22;
        ctx.strokeStyle = i % 2 ? "rgba(0,0,0,0.28)" : rgba(mix(c, "#ffffff", 0.4), 0.2);
        ctx.lineWidth = k * 0.018;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * k * 0.08, -k * 0.2 + Math.sin(a) * k * 0.05);
        ctx.quadraticCurveTo(Math.cos(a) * k * 0.2, -k * 0.05, Math.cos(a) * k * 0.12, k * 0.28);
        ctx.stroke();
      }
      innerShade(ctx, () => smooth(ctx, pts2), k, 0.4, 4, 0.06);
      ctx.restore();
      smooth(ctx, pts2);
      ctx.strokeStyle = INK3;
      ctx.lineWidth = OUT(k);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -k * 0.27, k * 0.12, k * 0.04, 0, 0, TAU);
      ctx.fillStyle = "rgba(8,5,3,0.9)";
      ctx.fill();
      ctx.strokeStyle = rgba(mix(c, "#ffffff", 0.3), 0.7);
      ctx.lineWidth = k * 8e-3;
      ctx.stroke();
      break;
    }
    case "helmet": {
      const R = 1.1;
      const dome = () => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * R, ry * R, 0, 0, TAU);
      };
      shadowOn2(ctx, k, 0.6);
      dome();
      ctx.fillStyle = "#9aa1ab";
      ctx.fill();
      shadowOff2(ctx);
      dome();
      ctx.fillStyle = metal(ctx, cx - rx, cy - ry, cx + rx, cy + ry);
      ctx.fill();
      ctx.save();
      dome();
      ctx.clip();
      spot(ctx, cx - rx * 0.35, cy - ry * 0.35, rx * 0.45, ry * 0.2, "#ffffff", 0.6, -0.6);
      ctx.strokeStyle = "rgba(30,34,40,0.5)";
      ctx.lineWidth = k * 0.014;
      line2(ctx, cx + k * 6e-3, cy - ry * R, cx + k * 6e-3, cy + ry * R);
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = k * 6e-3;
      line2(ctx, cx - k * 6e-3, cy - ry * R, cx - k * 6e-3, cy + ry * R);
      innerShade(ctx, dome, k, 0.4, 4, 0.04);
      ctx.restore();
      dome();
      ctx.strokeStyle = INK3;
      ctx.lineWidth = OUT(k);
      ctx.stroke();
      ctx.strokeStyle = "#6e757f";
      ctx.lineWidth = k * 0.018;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * R * 0.93, ry * R * 0.93, 0, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = "#e6eaef";
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU;
        circle2(ctx, cx + Math.cos(a) * rx * R * 0.93, cy + Math.sin(a) * ry * R * 0.93, k * 6e-3);
        ctx.fill();
      }
      poly(ctx, [[cx - k * 0.02, cy - ry * R * 0.95], [cx + k * 0.02, cy - ry * R * 0.95], [cx + k * 0.014, cy - ry * R - k * 0.05], [cx - k * 0.014, cy - ry * R - k * 0.05]]);
      fillStroke(ctx, metal(ctx, cx - k * 0.02, 0, cx + k * 0.02, 0), INK3, OUT(k) * 0.7);
      if (L.horns !== "none") for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(s * rx * 0.85, cy - ry * 0.2);
        ctx.scale(s, 1);
        taper(ctx, [0, 0], [k * 0.1, -k * 0.02], [k * 0.15, -k * 0.1], [k * 0.13, -k * 0.2], k * 0.05, k * 8e-3, 12);
        ctx.fillStyle = lin(ctx, 0, 0, k * 0.13, -k * 0.2, [[0, "#cdbf9e"], [1, "#f6f0e0"]]);
        ctx.fill();
        ctx.strokeStyle = INK3;
        ctx.lineWidth = OUT(k) * 0.7;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case "hat": {
      const c = L.outfit, robe = L.armor === "robe";
      const brim = () => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, k * (robe ? 0.31 : 0.29), k * (robe ? 0.31 : 0.28), 0, 0, TAU);
      };
      shadowOn2(ctx, k, 0.9);
      brim();
      ctx.fillStyle = c;
      ctx.fill();
      shadowOff2(ctx);
      brim();
      ctx.fillStyle = lit2(ctx, cx - k * 0.1, cy - k * 0.1, k * 0.35, c, 0.2);
      ctx.fill();
      ctx.save();
      brim();
      ctx.clip();
      ctx.strokeStyle = "rgba(0,0,0,0.18)";
      ctx.lineWidth = k * 0.012;
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU;
        line2(ctx, cx + Math.cos(a) * k * 0.2, cy + Math.sin(a) * k * 0.2, cx + Math.cos(a + 0.15) * k * 0.31, cy + Math.sin(a + 0.15) * k * 0.31);
      }
      innerShade(ctx, brim, k, 0.4, 4, 0.05);
      ctx.restore();
      brim();
      ctx.strokeStyle = INK3;
      ctx.lineWidth = OUT(k);
      ctx.stroke();
      if (robe) {
        const tip = [cx + k * 0.06, cy + k * 0.12];
        for (let i = 0; i < 5; i++) {
          const t = i / 5, r = k * 0.19 * (1 - t);
          const ox = cx + (tip[0] - cx) * t, oy = cy + (tip[1] - cy) * t;
          circle2(ctx, ox, oy, r);
          fillStroke(ctx, lit2(ctx, ox - r * 0.3, oy - r * 0.3, r * 1.3, shade(c, -0.05 + t * 0.1), 0.25), "rgba(0,0,0,0.35)", OUT(k) * 0.7);
        }
        ctx.strokeStyle = L.trim;
        ctx.lineWidth = k * 0.016;
        circle2(ctx, cx, cy, k * 0.19);
        ctx.stroke();
        poly(ctx, [[tip[0], tip[1] - k * 0.02], [tip[0] + k * 0.1, tip[1] + k * 0.08], [tip[0] - k * 0.01, tip[1] + k * 0.03]]);
        fillStroke(ctx, shade(c, 0.05), INK3, OUT(k) * 0.7);
      } else {
        const crown2 = () => {
          ctx.beginPath();
          ctx.ellipse(cx, cy, k * 0.16, k * 0.17, 0, 0, TAU);
        };
        crown2();
        ctx.fillStyle = lit2(ctx, cx - k * 0.05, cy - k * 0.06, k * 0.18, shade(c, -0.05), 0.3);
        ctx.fill();
        ctx.strokeStyle = INK3;
        ctx.lineWidth = OUT(k);
        ctx.stroke();
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.lineWidth = k * 0.012;
        line2(ctx, cx, cy - k * 0.1, cx, cy + k * 0.1);
        ctx.strokeStyle = L.trim;
        ctx.lineWidth = k * 0.02;
        ctx.beginPath();
        ctx.ellipse(cx, cy, k * 0.165, k * 0.175, 0, 0, TAU);
        ctx.stroke();
      }
      break;
    }
    case "crown":
    case "circlet": {
      const big = L.headgear === "crown";
      ctx.strokeStyle = INK3;
      ctx.lineWidth = k * (big ? 0.05 : 0.028);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.88, ry * 0.88, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = lin(ctx, cx - rx, cy - ry, cx + rx, cy + ry, [[0, "#fff0b0"], [0.4, "#d9b44a"], [0.7, "#8a6a1a"], [1, "#e8c860"]]);
      ctx.lineWidth = k * (big ? 0.038 : 0.018);
      ctx.stroke();
      if (big) for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        const x = cx + Math.cos(a) * rx * 0.88, y = cy + Math.sin(a) * ry * 0.88;
        poly(ctx, [[x - Math.sin(a) * k * 0.02, y + Math.cos(a) * k * 0.02], [x + Math.cos(a) * k * 0.035, y + Math.sin(a) * k * 0.035], [x + Math.sin(a) * k * 0.02, y - Math.cos(a) * k * 0.02]]);
        fillStroke(ctx, "#e8c860", INK3, OUT(k) * 0.6);
      }
      ell(ctx, cx, cy - ry * 0.88, k * 0.02, k * 0.014);
      fillStroke(ctx, lit2(ctx, cx, cy - ry * 0.9, k * 0.02, big ? "#c0303a" : "#38a8e0", 0.6), INK3, OUT(k) * 0.6);
      break;
    }
    case "bandana": {
      const c = L.trim === "#c9a24a" ? "#a1302a" : L.trim;
      const pts2 = S2(k, [[-0.17, -0.17], [0, -0.21], [0.17, -0.17], [0.2, 0], [0.15, 0.13], [0, 0.17], [-0.15, 0.13], [-0.2, 0]]).map(([x, y]) => [x, y + cy + k * 0.04]);
      smooth(ctx, pts2);
      ctx.fillStyle = lit2(ctx, -k * 0.05, cy - k * 0.05, k * 0.25, c, 0.25);
      ctx.fill();
      ctx.strokeStyle = INK3;
      ctx.lineWidth = OUT(k);
      ctx.stroke();
      ctx.save();
      smooth(ctx, pts2);
      ctx.clip();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      for (let i = 0; i < 16; i++) {
        circle2(ctx, rand(rng, -0.17, 0.17) * k, cy + rand(rng, -0.15, 0.2) * k, k * 7e-3);
        ctx.fill();
      }
      ctx.restore();
      ell(ctx, cx, cy + k * 0.2, k * 0.035, k * 0.028);
      fillStroke(ctx, c, INK3, OUT(k) * 0.7);
      for (const s of [-1, 1]) {
        taper(ctx, [cx, cy + k * 0.21], [cx + s * k * 0.03, cy + k * 0.26], [cx + s * k * 0.05, cy + k * 0.3], [cx + s * k * 0.06, cy + k * 0.35], k * 0.035, k * 0.015, 8);
        ctx.fillStyle = shade(c, -0.15);
        ctx.fill();
        ctx.strokeStyle = INK3;
        ctx.lineWidth = OUT(k) * 0.6;
        ctx.stroke();
      }
      break;
    }
  }
  if (!skeleton && L.horns !== "none" && L.headgear !== "hood" && L.headgear !== "helmet") {
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * rx * 0.55, cy - ry * 0.45);
      ctx.scale(s, 1);
      let p;
      if (L.horns === "small") p = [[0, 0], [k * 0.02, -k * 0.03], [k * 0.04, -k * 0.05], [k * 0.06, -k * 0.06], k * 0.04];
      else if (L.horns === "ram") p = [[0, 0], [k * 0.2, -k * 0.06], [k * 0.24, k * 0.14], [k * 0.12, k * 0.16], k * 0.07];
      else if (L.horns === "antlers") p = null;
      else p = [[0, 0], [k * 0.06, -k * 0.08], [k * 0.16, -k * 0.06], [k * 0.2, k * 0.06], k * 0.06];
      if (p) {
        taper(ctx, p[0], p[1], p[2], p[3], p[4], k * 6e-3, 14);
        ctx.fillStyle = lin(ctx, 0, 0, p[3][0], p[3][1], [[0, "#2a241e"], [0.6, "#5a4a3c"], [1, "#a8977e"]]);
        ctx.fill();
        ctx.strokeStyle = INK3;
        ctx.lineWidth = OUT(k) * 0.7;
        ctx.stroke();
      } else {
        ctx.lineCap = "round";
        for (const pass of [0, 1]) {
          ctx.strokeStyle = pass ? "#8a6a4a" : INK3;
          ctx.lineWidth = k * (pass ? 0.02 : 0.03);
          line2(ctx, 0, 0, k * 0.2, -k * 0.08);
          line2(ctx, k * 0.1, -k * 0.04, k * 0.14, -k * 0.16);
          line2(ctx, k * 0.16, -k * 0.06, k * 0.26, -k * 0.02);
        }
      }
      ctx.restore();
    }
  }
}
function scales(ctx, k, box, a = 0.22, step = 0.035) {
  ctx.strokeStyle = `rgba(0,0,0,${a})`;
  ctx.lineWidth = Math.max(0.5, k * 45e-4);
  for (let y = box[1]; y < box[3]; y += step) for (let x = box[0]; x < box[2]; x += step * 1.2) {
    ctx.beginPath();
    ctx.arc((x + Math.round(y / step) % 2 * step * 0.6) * k, y * k, k * step * 0.62, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
}
function topDragon(ctx, k, L, rng0) {
  const rng = mulberry32(rng0() * 1e9 | 0);
  const Sc = L.scales, W = L.wings, horn2 = L.hornColor;
  const turn = rand(rng, -0.2, 0.2);
  let keys = [[0, -0.92, 0.028], [0, -0.85, 0.05], [0, -0.75, 0.075], [0, -0.66, 0.09], [0, -0.55, 0.06], [0, -0.42, 0.07], [0, -0.26, 0.1], [0, -0.08, 0.15], [0, 0.12, 0.15], [0, 0.3, 0.12], [0, 0.42, 0.07]];
  const piv = keys[5];
  keys = keys.map((p, i) => i < 5 ? [piv[0] + (p[0] - piv[0]) * Math.cos(turn) - (p[1] - piv[1]) * Math.sin(turn), piv[1] + (p[0] - piv[0]) * Math.sin(turn) + (p[1] - piv[1]) * Math.cos(turn), p[2]] : p);
  const body = ribbon(keys.map(([x, y, w]) => [x * k, y * k, w * k]), 10);
  const flip = rng() < 0.5 ? -1 : 1;
  const tail = ribbon([[0, 0.4, 0.065], [0.06 * flip, 0.55, 0.05], [0.16 * flip, 0.68, 0.038], [0.12 * flip, 0.82, 0.026], [-0.02 * flip, 0.92, 0.012]].map(([x, y, w]) => [x * k, y * k, w * k]), 8);
  const bp = () => smooth(ctx, body.outline), tp = () => smooth(ctx, tail.outline);
  const legs = [[[-0.1, -0.14], [-0.26, -0.3]], [[0.1, -0.14], [0.27, -0.06]], [[-0.1, 0.24], [-0.25, 0.4]], [[0.1, 0.24], [0.26, 0.18]]];
  for (const [j, p] of legs) {
    const R = ribbon([[j[0] * k, j[1] * k, k * 0.05], [(j[0] + p[0]) / 2 * k + Math.sign(j[0]) * k * 0.03, (j[1] + p[1]) / 2 * k, k * 0.04], [p[0] * k, p[1] * k, k * 0.03]], 8);
    smooth(ctx, R.outline);
    ctx.fillStyle = lin(ctx, j[0] * k, j[1] * k, p[0] * k, p[1] * k, [[0, mix(Sc, "#000000", 0.4)], [1, Sc]]);
    ctx.fill();
    ctx.strokeStyle = INK3;
    ctx.lineWidth = OUT(k);
    ctx.stroke();
    const a = Math.atan2(p[1] - j[1], p[0] - j[0]);
    for (const t of [-0.5, 0, 0.5]) {
      const b = a + t;
      const x0 = p[0] * k + Math.cos(b) * k * 0.025, y0 = p[1] * k + Math.sin(b) * k * 0.025;
      taper(ctx, [x0, y0], [x0 + Math.cos(b) * k * 0.02, y0 + Math.sin(b) * k * 0.02], [x0 + Math.cos(b + 0.3) * k * 0.035, y0 + Math.sin(b + 0.3) * k * 0.035], [x0 + Math.cos(b + 0.5) * k * 0.05, y0 + Math.sin(b + 0.5) * k * 0.05], k * 0.016, k * 2e-3, 6);
      fillStroke(ctx, horn2, INK3, OUT(k) * 0.5);
    }
  }
  for (const s of [-1, 1]) {
    const P = (x, y) => [s * k * x, k * y];
    const sh = P(0.1, -0.2), el = P(0.3, -0.1), wr = P(0.52, -0.46);
    const tips = [P(0.96, -0.6), P(1, -0.2), P(0.92, 0.2), P(0.68, 0.46)];
    const bends = [P(0.76, -0.6), P(0.8, -0.3), P(0.75, 0), P(0.6, 0.2)];
    const root = P(0.13, 0.26);
    const panels = [];
    for (let i = 0; i < tips.length; i++) {
      const a0 = tips[i], a1 = i + 1 < tips.length ? tips[i + 1] : root;
      const mid = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2];
      const sag = [mid[0] + (wr[0] - mid[0]) * (i + 1 < tips.length ? 0.22 : 0.15), mid[1] + (wr[1] - mid[1]) * (i + 1 < tips.length ? 0.22 : 0.15)];
      panels.push(() => {
        ctx.beginPath();
        ctx.moveTo(...i + 1 < tips.length ? wr : el);
        if (i + 1 >= tips.length) ctx.lineTo(...wr);
        ctx.quadraticCurveTo(...bends[i], ...a0);
        ctx.quadraticCurveTo(...sag, ...a1);
        if (i + 1 < tips.length) ctx.quadraticCurveTo(...bends[i + 1], ...wr);
        else ctx.lineTo(...el);
        ctx.closePath();
      });
    }
    const front = () => {
      ctx.beginPath();
      ctx.moveTo(...sh);
      ctx.quadraticCurveTo(...P(0.3, -0.42), ...wr);
      ctx.lineTo(...el);
      ctx.closePath();
    };
    const all = [...panels, front];
    shadowOn2(ctx, k, 1.3);
    ctx.fillStyle = W;
    for (const f of all) {
      f();
      ctx.fill();
    }
    shadowOff2(ctx);
    all.forEach((f, i) => {
      f();
      const c = i === all.length - 1 ? mix(W, "#000000", 0.15) : W;
      const g = ctx.createRadialGradient(wr[0], wr[1], k * 0.05, wr[0], wr[1], k * 0.6);
      g.addColorStop(0, mix(c, "#000000", 0.35));
      g.addColorStop(0.55, c);
      g.addColorStop(1, mix(c, "#ffffff", 0.18));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      f();
      ctx.clip();
      ctx.strokeStyle = rgba(mix(W, "#000000", 0.55), 0.3);
      ctx.lineWidth = Math.max(0.5, k * 4e-3);
      for (let j = 0; j < 5; j++) {
        const t = 0.25 + j * 0.15;
        const tg = tips[Math.min(i, tips.length - 1)];
        ctx.beginPath();
        ctx.moveTo(wr[0] + (tg[0] - wr[0]) * t, wr[1] + (tg[1] - wr[1]) * t);
        ctx.quadraticCurveTo(wr[0] + (tg[0] - wr[0]) * t + s * k * 0.06, wr[1] + (tg[1] - wr[1]) * t + k * 0.1, wr[0] + (tg[0] - wr[0]) * t + s * k * 0.02, wr[1] + (tg[1] - wr[1]) * t + k * 0.22);
        ctx.stroke();
      }
      innerShade(ctx, f, k, 0.25, 3, 0.04);
      ctx.restore();
      f();
      ctx.strokeStyle = INK3;
      ctx.lineWidth = OUT(k) * 0.9;
      ctx.stroke();
    });
    const bone = (p0, c, p1, w0, w1) => {
      const R = ribbon([[p0[0], p0[1], w0], [(p0[0] + 2 * c[0] + p1[0]) / 4, (p0[1] + 2 * c[1] + p1[1]) / 4, (w0 + w1) / 2], [p1[0], p1[1], w1]], 8);
      smooth(ctx, R.outline);
      ctx.fillStyle = lin(ctx, p0[0], p0[1], p1[0], p1[1], [[0, Sc], [1, mix(Sc, "#000000", 0.3)]]);
      ctx.fill();
      ctx.strokeStyle = INK3;
      ctx.lineWidth = OUT(k) * 0.8;
      ctx.stroke();
    };
    bone(sh, [(sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2], el, k * 0.035, k * 0.026);
    bone(el, [(el[0] + wr[0]) / 2, (el[1] + wr[1]) / 2], wr, k * 0.026, k * 0.02);
    tips.forEach((t, i) => bone(wr, bends[i], t, k * 0.016, k * 5e-3));
    for (const q of [el, wr]) {
      circle2(ctx, q[0], q[1], k * 0.02);
      fillStroke(ctx, lit2(ctx, q[0], q[1], k * 0.02, Sc, 0.4), INK3, OUT(k) * 0.6);
    }
    taper(ctx, wr, P(0.56, -0.5), P(0.57, -0.55), P(0.54, -0.6), k * 0.022, k * 3e-3, 8);
    fillStroke(ctx, horn2, INK3, OUT(k) * 0.6);
  }
  shadowOn2(ctx, k, 0.8);
  tp();
  ctx.fillStyle = Sc;
  ctx.fill();
  shadowOff2(ctx);
  tp();
  ctx.fillStyle = lit2(ctx, 0, k * 0.6, k * 0.4, Sc, 0.2);
  ctx.fill();
  ctx.save();
  tp();
  ctx.clip();
  scales(ctx, k, [-0.3, 0.35, 0.3, 1]);
  innerShade(ctx, tp, k, 0.45, 4, 0.04);
  ctx.restore();
  tp();
  ctx.strokeStyle = INK3;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  const tt = tail.S[tail.S.length - 1], tang = Math.atan2(tt.ty, tt.tx);
  ctx.save();
  ctx.translate(tt.x, tt.y);
  ctx.rotate(tang - Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(0, -k * 0.01);
  ctx.quadraticCurveTo(k * 0.06, k * 0.02, 0, k * 0.08);
  ctx.quadraticCurveTo(-k * 0.06, k * 0.02, 0, -k * 0.01);
  ctx.closePath();
  fillStroke(ctx, lit2(ctx, 0, k * 0.03, k * 0.06, W, 0.2), INK3, OUT(k) * 0.8);
  ctx.restore();
  shadowOn2(ctx, k, 1);
  bp();
  ctx.fillStyle = Sc;
  ctx.fill();
  shadowOff2(ctx);
  bp();
  ctx.fillStyle = lit2(ctx, -k * 0.05, -k * 0.1, k * 0.5, Sc, 0.25);
  ctx.fill();
  ctx.save();
  bp();
  ctx.clip();
  scales(ctx, k, [-0.3, -0.95, 0.3, 0.5]);
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    smooth(ctx, body.S.map((s) => [s.x, s.y]), false);
    ctx.strokeStyle = rgba(mix(Sc, "#ffffff", 0.4), 0.07);
    ctx.lineWidth = k * (0.12 - i * 0.025);
    ctx.stroke();
  }
  innerShade(ctx, bp, k, 0.55, 6, 0.09);
  ctx.restore();
  bp();
  ctx.strokeStyle = INK3;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  for (let i = 40; i < body.S.length - 2; i += 6) {
    const s = body.S[i];
    poly(ctx, [[s.x - s.nx * k * 0.018, s.y - s.ny * k * 0.018], [s.x + s.tx * k * 0.05, s.y + s.ty * k * 0.05], [s.x + s.nx * k * 0.018, s.y + s.ny * k * 0.018]]);
    fillStroke(ctx, lin(ctx, s.x, s.y, s.x + s.tx * k * 0.05, s.y + s.ty * k * 0.05, [[0, mix(horn2, "#000000", 0.3)], [1, horn2]]), INK3, OUT(k) * 0.5);
  }
  for (let i = 0; i < tail.S.length - 3; i += 5) {
    const s = tail.S[i];
    poly(ctx, [[s.x - s.nx * k * 0.012, s.y - s.ny * k * 0.012], [s.x + s.tx * k * 0.035, s.y + s.ty * k * 0.035], [s.x + s.nx * k * 0.012, s.y + s.ny * k * 0.012]]);
    fillStroke(ctx, horn2, INK3, OUT(k) * 0.5);
  }
  const sk = body.S[33], br = body.S[22], tip = body.S[2];
  for (const s of [-1, 1]) {
    const x = sk.x + sk.nx * s * sk.w * 0.55, y = sk.y + sk.ny * s * sk.w * 0.55;
    taper(ctx, [x, y], [x + sk.nx * s * k * 0.035 + sk.tx * k * 0.06, y + sk.ny * s * k * 0.035 + sk.ty * k * 0.06], [x + sk.nx * s * k * 0.06 + sk.tx * k * 0.14, y + sk.ny * s * k * 0.06 + sk.ty * k * 0.14], [x + sk.nx * s * k * 0.05 + sk.tx * k * 0.25, y + sk.ny * s * k * 0.05 + sk.ty * k * 0.25], k * 0.034, k * 4e-3, 12);
    ctx.fillStyle = lin(ctx, x, y, x + sk.tx * k * 0.22, y + sk.ty * k * 0.22, [[0, mix(horn2, "#000000", 0.35)], [1, mix(horn2, "#ffffff", 0.3)]]);
    ctx.fill();
    ctx.strokeStyle = INK3;
    ctx.lineWidth = OUT(k) * 0.7;
    ctx.stroke();
    const ex = br.x + br.nx * s * br.w * 0.72, ey = br.y + br.ny * s * br.w * 0.72;
    glow(ctx, ex, ey, k * 0.05, L.eyes, 0.8);
    ell(ctx, ex, ey, k * 0.02, k * 0.011, Math.atan2(br.ty, br.tx) + s * 0.3);
    ctx.fillStyle = L.eyes;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.lineWidth = OUT(k) * 0.6;
    ctx.stroke();
    ell(ctx, tip.x + tip.nx * s * k * 0.015, tip.y + tip.ny * s * k * 0.015, k * 8e-3, k * 5e-3);
    ctx.fillStyle = "#0c0806";
    ctx.fill();
  }
}
function topSerpent(ctx, k, L, rng0) {
  const rng = mulberry32(rng0() * 1e9 | 0);
  const Sc = L.scales;
  const pts2 = [];
  const a0 = rand(rng, 0, TAU), n = 40;
  for (let i = 0; i <= n; i++) {
    const t = i / n, a2 = a0 + t * TAU * 1.55, r = 0.14 + t * 0.48;
    pts2.push([Math.cos(a2) * r, Math.sin(a2) * r + 0.06, 0.018 + Math.min(1, t * 1.6) * 0.085]);
  }
  const last = pts2[n], prev = pts2[n - 2];
  const dx = last[0] - prev[0], dy = last[1] - prev[1], d = Math.hypot(dx, dy);
  pts2.push([last[0] + dx / d * 0.1, last[1] + dy / d * 0.1, 0.07], [last[0] + dx / d * 0.22, last[1] + dy / d * 0.22, 0.115], [last[0] + dx / d * 0.32, last[1] + dy / d * 0.32, 0.075], [last[0] + dx / d * 0.36, last[1] + dy / d * 0.36, 0.03]);
  const R = ribbon(pts2.map(([x, y, w]) => [x * k, y * k, w * k]), 4);
  const p = () => smooth(ctx, R.outline);
  shadowOn2(ctx, k, 1);
  p();
  ctx.fillStyle = Sc;
  ctx.fill();
  shadowOff2(ctx);
  p();
  ctx.fillStyle = lit2(ctx, -k * 0.1, -k * 0.1, k * 0.8, Sc, 0.2);
  ctx.fill();
  ctx.save();
  p();
  ctx.clip();
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = Math.max(0.5, k * 4e-3);
  for (let i = 0; i < R.S.length; i += 1) {
    const s = R.S[i];
    for (const o of [-0.6, 0, 0.6]) {
      const x = s.x + s.nx * s.w * o, y = s.y + s.ny * s.w * o;
      ctx.beginPath();
      ctx.arc(x, y, s.w * 0.28, Math.atan2(s.ty, s.tx) - 1.2, Math.atan2(s.ty, s.tx) + 1.2);
      ctx.stroke();
    }
  }
  if (L.pattern === "stripes") {
    ctx.fillStyle = "rgba(20,15,10,0.6)";
    for (let i = 6; i < R.S.length - 8; i += 7) {
      const s = R.S[i];
      ell(ctx, s.x, s.y, s.w * 1.05, k * 0.018, Math.atan2(s.ny, s.nx));
      ctx.fill();
    }
  } else if (L.pattern === "spots") {
    for (let i = 6; i < R.S.length - 8; i += 6) {
      const s = R.S[i];
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.atan2(s.ty, s.tx));
      poly(ctx, [[-s.w * 0.7, 0], [0, -s.w * 0.5], [s.w * 0.7, 0], [0, s.w * 0.5]]);
      ctx.fillStyle = "rgba(20,15,10,0.55)";
      ctx.fill();
      poly(ctx, [[-s.w * 0.35, 0], [0, -s.w * 0.25], [s.w * 0.35, 0], [0, s.w * 0.25]]);
      ctx.fillStyle = rgba(mix(Sc, "#ffffff", 0.4), 0.6);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.lineCap = "round";
  smooth(ctx, R.S.map((s) => [s.x, s.y]), false);
  ctx.strokeStyle = rgba(mix(Sc, "#ffffff", 0.5), 0.18);
  ctx.lineWidth = k * 0.03;
  ctx.stroke();
  innerShade(ctx, p, k, 0.55, 6, 0.06);
  ctx.restore();
  p();
  ctx.strokeStyle = INK3;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  const h = R.S[R.S.length - 6], tip = R.S[R.S.length - 1];
  for (const s of [-1, 1]) {
    const ex = h.x + h.nx * s * h.w * 0.75, ey = h.y + h.ny * s * h.w * 0.75;
    ell(ctx, ex, ey, k * 0.018, k * 0.012, Math.atan2(h.ty, h.tx));
    ctx.fillStyle = L.eyes === "#4a7bb7" ? "#d0c030" : L.eyes;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.8)";
    ctx.lineWidth = OUT(k) * 0.6;
    ctx.stroke();
    ell(ctx, ex, ey, k * 3e-3, k * 0.01, Math.atan2(h.ty, h.tx));
    ctx.fillStyle = "#0c0806";
    ctx.fill();
  }
  const a = Math.atan2(tip.ty, tip.tx);
  ctx.strokeStyle = "#c0303a";
  ctx.lineWidth = k * 0.01;
  ctx.lineCap = "round";
  const tx = tip.x + Math.cos(a) * k * 0.07, ty = tip.y + Math.sin(a) * k * 0.07;
  line2(ctx, tip.x, tip.y, tx, ty);
  line2(ctx, tx, ty, tx + Math.cos(a + 0.5) * k * 0.025, ty + Math.sin(a + 0.5) * k * 0.025);
  line2(ctx, tx, ty, tx + Math.cos(a - 0.5) * k * 0.025, ty + Math.sin(a - 0.5) * k * 0.025);
}
function plume(ctx, k, x0, y0, x1, y1, hw, col, { notch = 0, bend = 0, lightSide = -1, edge = 0.45 } = {}) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(a);
  const w2 = hw * (1 - notch);
  ctx.beginPath();
  ctx.moveTo(0, -hw * 0.55);
  ctx.bezierCurveTo(L * 0.3, -hw * 1.05 + bend * L, L * 0.55, -w2 + bend * L, L * 0.86, -w2 * 0.9 + bend * L * 1.2);
  ctx.quadraticCurveTo(L * 1.01, bend * L * 1.3, L * 0.86, w2 * 0.9 + bend * L * 1.2);
  ctx.bezierCurveTo(L * 0.55, w2 + bend * L, L * 0.3, hw * 1.05 + bend * L, 0, hw * 0.55);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -hw * lightSide, 0, hw * lightSide, [[0, mix(col, "#ffffff", 0.14)], [0.55, col], [1, mix(col, "#000000", 0.35)]]);
  ctx.fill();
  ctx.strokeStyle = `rgba(12,8,5,${edge})`;
  ctx.lineWidth = Math.max(0.5, k * 45e-4);
  ctx.stroke();
  ctx.strokeStyle = rgba(mix(col, "#ffffff", 0.45), 0.45);
  ctx.lineWidth = Math.max(0.5, k * 4e-3);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(L * 0.5, bend * L * 0.9, L * 0.92, bend * L * 1.25);
  ctx.stroke();
  ctx.restore();
}
function topBird(ctx, k, L, rng0) {
  const rng = mulberry32(rng0() * 1e9 | 0);
  const F = L.feathers;
  const bald = F === "#6a4a2a" || F === "#2a2a2f" || F === "#3a2a1e";
  const cov = mix(F, "#a07850", bald ? 0.18 : 0.1);
  const flight = mix(F, "#000000", 0.42);
  const white = "#f2efe8";
  const headCol = bald ? white : mix(F, "#ffffff", 0.15), tailCol = bald ? white : mix(F, "#000000", 0.2);
  const P = (s, x, y) => [s * k * x, k * y];
  const wingOutline = (s) => [P(s, 0.06, -0.15), P(s, 0.2, -0.2), P(s, 0.34, -0.235), P(s, 0.46, -0.262), P(s, 0.56, -0.255), P(s, 0.63, -0.225), P(s, 0.665, -0.16), P(s, 0.67, -0.08), P(s, 0.655, 0), P(s, 0.62, 0.07), P(s, 0.56, 0.1), P(s, 0.46, 0.118), P(s, 0.34, 0.128), P(s, 0.22, 0.135), P(s, 0.12, 0.128), P(s, 0.07, 0.1)];
  shadowOn2(ctx, k, 1.4);
  ctx.fillStyle = "rgba(0,0,0,0.01)";
  for (const s of [-1, 1]) {
    smooth(ctx, wingOutline(s));
    ctx.fill();
  }
  shadowOff2(ctx);
  shadowOn2(ctx, k, 0.8);
  for (const i of [-5, 5, -4, 4, -3, 3, -2, 2, -1, 1, 0]) {
    const t = i / 5, a = Math.PI / 2 - t * 0.42;
    const x0 = t * k * 0.035, y0 = k * 0.18, len = k * (0.33 - Math.abs(t) * 0.03);
    plume(ctx, k, x0, y0, x0 + Math.cos(a) * len, y0 + Math.sin(a) * len, k * 0.055, mix(tailCol, i % 2 ? "#ffffff" : "#000000", 0.05), { lightSide: t < 0 ? -1 : 1, edge: 0.3 });
  }
  shadowOff2(ctx);
  for (const s of [-1, 1]) {
    const wo = wingOutline(s);
    const wp = () => smooth(ctx, wo);
    wp();
    ctx.fillStyle = flight;
    ctx.fill();
    ctx.save();
    wp();
    ctx.clip();
    for (let i = 0; i < 11; i++) {
      const t = i / 10, x = 0.09 + t * 0.6;
      const yTip = 0.135 - t * 0.03 - (t > 0.8 ? (t - 0.8) * 0.5 : 0);
      plume(ctx, k, s * k * (x - 0.012), -k * 0.06, s * k * (x + 0.02 * t), k * (yTip + 0.015), k * 0.044, mix(flight, i % 2 ? "#ffffff" : "#000000", 0.025), { lightSide: -s, edge: 0.16 });
    }
    for (let i = 0; i < 10; i++) {
      const t = i / 9, x = 0.1 + t * 0.56, y0 = -0.13 - Math.sin(t * Math.PI) * 0.02;
      plume(ctx, k, s * k * x, k * y0, s * k * (x + 0.012), k * (y0 + 0.15), k * 0.038, mix(cov, i % 2 ? "#ffffff" : "#000000", 0.03), { lightSide: -s, edge: 0.15 });
    }
    for (let r = 0; r < 4; r++) {
      const n = 14 - r;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), x = 0.09 + t * (0.55 - r * 0.04), y = -0.15 - Math.sin(t * Math.PI) * 0.05 - r * 0.026 + r % 2 * 8e-3;
        const rr3 = k * (0.034 - r * 5e-3);
        const fx = s * k * (x + r % 2 * 0.015), fy = k * y;
        ctx.beginPath();
        ctx.ellipse(fx, fy, rr3, rr3 * 1.35, 0, 0, TAU);
        ctx.fillStyle = lin(ctx, fx, fy - rr3, fx, fy + rr3 * 1.3, [[0, mix(cov, "#000000", 0.15)], [0.7, cov], [1, mix(cov, "#ffffff", 0.22)]]);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(fx, fy, rr3, rr3 * 1.35, 0, 0.25, Math.PI - 0.25);
        ctx.strokeStyle = rgba(mix(cov, "#ffffff", 0.45), 0.35);
        ctx.lineWidth = Math.max(0.5, k * 4e-3);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(fx, fy + k * 3e-3, rr3, rr3 * 1.35, 0, 0.3, Math.PI - 0.3);
        ctx.strokeStyle = "rgba(10,6,4,0.2)";
        ctx.stroke();
      }
    }
    ctx.fillStyle = lin(ctx, 0, -k * 0.28, 0, k * 0.22, [[0, "rgba(255,240,220,0.12)"], [0.5, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.18)"]]);
    ctx.fillRect(-k, -k * 0.3, 2 * k, k * 0.55);
    innerShade(ctx, wp, k, 0.3, 4, 0.04);
    ctx.restore();
    wp();
    ctx.strokeStyle = INK3;
    ctx.lineWidth = OUT(k);
    ctx.stroke();
    for (let i = 6; i >= 0; i--) {
      const t = i / 6;
      const base = P(s, 0.58 + t * 0.05, -0.2 + t * 0.23);
      const ang = -0.16 + t * 0.85;
      const len = 0.3 + Math.sin(Math.min(1, (1 - t) * 1.4) * Math.PI * 0.9) * 0.07 - t * 0.07;
      shadowOn2(ctx, k, 0.5);
      plume(ctx, k, base[0], base[1], base[0] + s * Math.cos(ang) * k * len, base[1] + Math.sin(ang) * k * len, k * 0.05, mix(flight, i % 2 ? "#ffffff" : "#000000", 0.06), { notch: 0.22, bend: s * 0.02, lightSide: -s, edge: 0.55 });
      shadowOff2(ctx);
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6, bx = 0.5 + t * 0.07, by = -0.21 + t * 0.21, a = -0.2 + t * 0.7;
      plume(ctx, k, s * k * bx, k * by, s * k * (bx + Math.cos(a) * 0.19), k * (by + Math.sin(a) * 0.19), k * 0.04, mix(flight, cov, 0.3 - t * 0.2), { lightSide: -s, edge: 0.25 });
    }
    const wr = P(s, 0.5, -0.27);
    plume(ctx, k, wr[0], wr[1] + k * 0.01, wr[0] + s * k * 0.1, wr[1] + k * 0, k * 0.02, flight, { lightSide: -s, edge: 0.5 });
  }
  const body = [[0, -k * 0.3], [k * 0.065, -k * 0.27], [k * 0.095, -k * 0.15], [k * 0.1, k * 0], [k * 0.08, k * 0.13], [k * 0.045, k * 0.22], [0, k * 0.24], [-k * 0.045, k * 0.22], [-k * 0.08, k * 0.13], [-k * 0.1, k * 0], [-k * 0.095, -k * 0.15], [-k * 0.065, -k * 0.27]];
  const bp = () => smooth(ctx, body);
  shadowOn2(ctx, k, 0.6);
  bp();
  ctx.fillStyle = F;
  ctx.fill();
  shadowOff2(ctx);
  bp();
  ctx.fillStyle = lit2(ctx, -k * 0.03, -k * 0.08, k * 0.22, F, 0.18);
  ctx.fill();
  ctx.save();
  bp();
  ctx.clip();
  for (let r = 0; r < 9; r++) for (let i = -2; i <= 2; i++) {
    const x = (i + r % 2 * 0.5) * k * 0.042, y = -k * 0.25 + r * k * 0.055, rr3 = k * 0.028;
    ctx.beginPath();
    ctx.ellipse(x, y, rr3, rr3 * 1.3, 0, 0, TAU);
    ctx.fillStyle = lin(ctx, x, y - rr3, x, y + rr3, [[0, mix(F, "#000000", 0.18)], [1, mix(F, "#ffffff", 0.12)]]);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y, rr3, rr3 * 1.3, 0, 0.3, Math.PI - 0.3);
    ctx.strokeStyle = rgba(mix(F, "#ffffff", 0.4), 0.45);
    ctx.lineWidth = Math.max(0.5, k * 4e-3);
    ctx.stroke();
  }
  innerShade(ctx, bp, k, 0.45, 4, 0.05);
  ctx.restore();
  bp();
  ctx.strokeStyle = INK3;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  const head = [[0, -k * 0.42], [k * 0.05, -k * 0.405], [k * 0.07, -k * 0.36], [k * 0.068, -k * 0.3], [k * 0.075, -k * 0.25], [k * 0.04, -k * 0.27], [k * 0.02, -k * 0.24], [0, -k * 0.265], [-k * 0.02, -k * 0.24], [-k * 0.04, -k * 0.27], [-k * 0.075, -k * 0.25], [-k * 0.068, -k * 0.3], [-k * 0.07, -k * 0.36], [-k * 0.05, -k * 0.405]];
  const hp = () => smooth(ctx, head);
  shadowOn2(ctx, k, 0.5);
  hp();
  ctx.fillStyle = headCol;
  ctx.fill();
  shadowOff2(ctx);
  hp();
  ctx.fillStyle = lit2(ctx, -k * 0.02, -k * 0.37, k * 0.09, headCol, 0.2);
  ctx.fill();
  ctx.save();
  hp();
  ctx.clip();
  ctx.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x = rand(rng, -0.07, 0.07) * k, y = rand(rng, -0.42, -0.25) * k;
    ctx.strokeStyle = rng() < 0.5 ? "rgba(255,255,255,0.4)" : "rgba(90,80,70,0.25)";
    ctx.lineWidth = Math.max(0.5, k * 4e-3);
    line2(ctx, x, y, x + x * 0.08, y + k * 0.02);
  }
  innerShade(ctx, hp, k, 0.35, 4, 0.03);
  ctx.restore();
  hp();
  ctx.strokeStyle = INK3;
  ctx.lineWidth = OUT(k) * 0.9;
  ctx.stroke();
  for (const s of [-1, 1]) {
    const ex = s * k * 0.05, ey = -k * 0.375;
    spot(ctx, ex, ey - k * 6e-3, k * 0.025, k * 0.012, "#000000", 0.35);
    ell(ctx, ex, ey, k * 0.013, k * 9e-3, s * 0.5);
    ctx.fillStyle = "#e8c040";
    ctx.fill();
    ctx.strokeStyle = "rgba(10,6,4,0.8)";
    ctx.lineWidth = OUT(k) * 0.5;
    ctx.stroke();
    circle2(ctx, ex, ey, k * 5e-3);
    ctx.fillStyle = "#0a0604";
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-k * 0.026, -k * 0.405);
  ctx.quadraticCurveTo(-k * 0.028, -k * 0.45, -k * 0.012, -k * 0.475);
  ctx.quadraticCurveTo(0, -k * 0.492, k * 0.012, -k * 0.475);
  ctx.quadraticCurveTo(k * 0.028, -k * 0.45, k * 0.026, -k * 0.405);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, -k * 0.026, 0, k * 0.026, 0, [[0, mix(L.beak, "#ffffff", 0.35)], [0.5, L.beak], [1, mix(L.beak, "#000000", 0.3)]]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = lin(ctx, 0, -k * 0.45, 0, -k * 0.49, [[0, "rgba(0,0,0,0)"], [1, "rgba(60,40,10,0.55)"]]);
  ctx.fillRect(-k * 0.03, -k * 0.5, k * 0.06, k * 0.06);
  ctx.restore();
  ctx.strokeStyle = INK3;
  ctx.lineWidth = OUT(k) * 0.8;
  ctx.stroke();
  ctx.fillStyle = mix(L.beak, "#ffffff", 0.25);
  ctx.fillRect(-k * 0.026, -k * 0.415, k * 0.052, k * 0.014);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = Math.max(0.5, k * 4e-3);
  line2(ctx, -k * 4e-3, -k * 0.42, -k * 4e-3, -k * 0.47);
  for (const s of [-1, 1]) {
    ell(ctx, s * k * 0.012, -k * 0.418, k * 5e-3, k * 3e-3, s * 0.4);
    ctx.fillStyle = "#2a1a08";
    ctx.fill();
  }
}
function topSpider(ctx, k, L, rng0) {
  const rng = mulberry32(rng0() * 1e9 | 0);
  const col = L.body, dark = mix(col, "#000000", 0.4), light = mix(col, "#ffffff", 0.25);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const angles = [-1, -0.45, 0.25, 0.85];
  for (const s of [-1, 1]) angles.forEach((a0, i) => {
    const hip = [s * k * 0.08, -k * (0.24 - i * 0.045)];
    const dir = a0 + rand(rng, -0.08, 0.08);
    const knee = [hip[0] + s * Math.cos(dir) * k * 0.36, hip[1] + Math.sin(dir) * k * 0.36 - k * 0.06];
    const foot = [knee[0] + s * Math.cos(dir + (i < 2 ? -0.35 : 0.35)) * k * 0.42, knee[1] + Math.sin(dir + (i < 2 ? -0.35 : 0.35)) * k * 0.42 + (i < 2 ? -k * 0.02 : k * 0.04)];
    const seg = (p, q, w0, w1) => {
      const R = ribbon([[p[0], p[1], w0], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (w0 + w1) / 2 * 1.08], [q[0], q[1], w1]], 6);
      shadowOn2(ctx, k, 0.5);
      smooth(ctx, R.outline);
      ctx.fillStyle = col;
      ctx.fill();
      shadowOff2(ctx);
      smooth(ctx, R.outline);
      ctx.fillStyle = lin(ctx, p[0], p[1] - w0, p[0], p[1] + w0, [[0, light], [1, dark]]);
      ctx.fill();
      ctx.strokeStyle = INK3;
      ctx.lineWidth = OUT(k) * 0.7;
      ctx.stroke();
      ctx.strokeStyle = rgba(light, 0.5);
      ctx.lineWidth = Math.max(0.5, k * 3e-3);
      for (let j = 1; j < 6; j++) {
        const t = j / 6, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
        const nx = -(q[1] - p[1]), ny = q[0] - p[0], nd = Math.hypot(nx, ny) || 1;
        line2(ctx, x + nx / nd * w0, y + ny / nd * w0, x + nx / nd * w0 * 2 + (q[0] - p[0]) * 0.03, y + ny / nd * w0 * 2 + (q[1] - p[1]) * 0.03);
      }
    };
    seg(hip, knee, k * 0.03, k * 0.024);
    seg(knee, foot, k * 0.02, k * 8e-3);
    circle2(ctx, knee[0], knee[1], k * 0.024);
    fillStroke(ctx, lit2(ctx, knee[0] - k * 5e-3, knee[1] - k * 5e-3, k * 0.024, col, 0.4), INK3, OUT(k) * 0.6);
  });
  const ab = () => {
    ctx.beginPath();
    ctx.ellipse(0, k * 0.27, k * 0.27, k * 0.36, 0, 0, TAU);
  };
  shadowOn2(ctx, k, 1);
  ab();
  ctx.fillStyle = col;
  ctx.fill();
  shadowOff2(ctx);
  ab();
  ctx.fillStyle = lit2(ctx, -k * 0.08, k * 0.12, k * 0.4, col, 0.3);
  ctx.fill();
  ctx.save();
  ab();
  ctx.clip();
  if (L.pattern === "spots" || L.pattern === "plain") {
    ctx.fillStyle = "#b02020";
    poly(ctx, [[0, k * 0.08], [k * 0.07, k * 0.2], [0, k * 0.28], [k * 0.07, k * 0.4], [0, k * 0.52], [-k * 0.07, k * 0.4], [0, k * 0.28], [-k * 0.07, k * 0.2]]);
    if (L.pattern === "spots") ctx.fill();
  }
  if (L.pattern === "stripes") {
    ctx.fillStyle = rgba(light, 0.55);
    for (let i = 0; i < 5; i++) {
      ell(ctx, 0, k * (0.05 + i * 0.1), k * (0.2 - Math.abs(i - 2) * 0.03), k * 0.025);
      ctx.fill();
    }
  }
  for (let i = 0; i < 380; i++) {
    const a = rng() * TAU, r = Math.sqrt(rng());
    const x = Math.cos(a) * k * 0.27 * r, y = k * 0.27 + Math.sin(a) * k * 0.36 * r;
    ctx.strokeStyle = rng() < 0.4 ? rgba(light, 0.3) : rgba(dark, 0.35);
    ctx.lineWidth = Math.max(0.5, k * 4e-3);
    line2(ctx, x, y, x + Math.cos(a) * k * 0.02, y + Math.sin(a) * k * 0.02);
  }
  spot(ctx, -k * 0.08, k * 0.12, k * 0.1, k * 0.06, "#ffffff", 0.25, -0.6);
  innerShade(ctx, ab, k, 0.5, 5, 0.07);
  ctx.restore();
  ab();
  ctx.strokeStyle = INK3;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  ell(ctx, 0, k * 0.63, k * 0.025, k * 0.02);
  fillStroke(ctx, dark, INK3, OUT(k) * 0.6);
  const ce = () => {
    ctx.beginPath();
    ctx.ellipse(0, -k * 0.2, k * 0.15, k * 0.16, 0, 0, TAU);
  };
  shadowOn2(ctx, k, 0.6);
  ce();
  ctx.fillStyle = col;
  ctx.fill();
  shadowOff2(ctx);
  ce();
  ctx.fillStyle = lit2(ctx, -k * 0.04, -k * 0.25, k * 0.17, shade(col, 0.05), 0.35);
  ctx.fill();
  ctx.save();
  ce();
  ctx.clip();
  ctx.strokeStyle = rgba(dark, 0.6);
  ctx.lineWidth = k * 6e-3;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU;
    line2(ctx, 0, -k * 0.18, Math.cos(a) * k * 0.15, -k * 0.2 + Math.sin(a) * k * 0.16);
  }
  innerShade(ctx, ce, k, 0.4, 4, 0.04);
  ctx.restore();
  ce();
  ctx.strokeStyle = INK3;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  for (const s of [-1, 1]) {
    taper(ctx, [s * k * 0.035, -k * 0.34], [s * k * 0.05, -k * 0.38], [s * k * 0.04, -k * 0.42], [s * k * 0.015, -k * 0.45], k * 0.04, k * 8e-3, 8);
    fillStroke(ctx, lin(ctx, 0, -k * 0.34, 0, -k * 0.45, [[0, dark], [1, "#000000"]]), INK3, OUT(k) * 0.6);
  }
  for (const [x, y, r] of [[-0.035, -0.32, 0.022], [0.035, -0.32, 0.022], [-0.075, -0.3, 0.014], [0.075, -0.3, 0.014], [-0.02, -0.285, 0.011], [0.02, -0.285, 0.011], [-0.1, -0.27, 0.01], [0.1, -0.27, 0.01]]) {
    glow(ctx, x * k, y * k, r * k * 2.4, L.eyes, 0.45);
    circle2(ctx, x * k, y * k, r * k);
    ctx.fillStyle = lit2(ctx, x * k - r * k * 0.3, y * k - r * k * 0.3, r * k, "#1a0a0a", 0.7);
    ctx.fill();
    circle2(ctx, x * k - r * k * 0.35, y * k - r * k * 0.35, r * k * 0.3);
    ctx.fillStyle = rgba(mix(L.eyes, "#ffffff", 0.4), 0.9);
    ctx.fill();
  }
}

// src/tokens/portrait_animals.js
var INK4 = "rgba(20,13,9,0.72)";
var S3 = (k, pts2) => pts2.map(([x, y]) => [x * k, y * k]);
var sym2 = (top, right, bottom) => [top, ...right, bottom, ...right.slice().reverse().map(([x, y]) => [-x, y])];
var amber = (L, d = "#d4a22a") => !L.eyes || L.eyes === "#4a7bb7" ? d : L.eyes;
function furTex(ctx, k, rng, n, box, dir, col, len = 0.03, a = 0.22) {
  ctx.lineCap = "round";
  const light = mix(col, "#ffffff", 0.45), dark = mix(col, "#000000", 0.55);
  for (let i = 0; i < n; i++) {
    const x = rand(rng, box[0], box[2]) * k, y = rand(rng, box[1], box[3]) * k;
    const [dx, dy] = dir(x / k, y / k);
    const d = Math.hypot(dx, dy) || 1, L = k * len * rand(rng, 0.6, 1.3);
    ctx.strokeStyle = rng() < 0.45 ? rgba(light, a) : rgba(dark, a * 1.1);
    ctx.lineWidth = Math.max(0.6, k * rand(rng, 4e-3, 8e-3));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx / d * L * 0.5 - dy / d * L * 0.12, y + dy / d * L * 0.5 + dx / d * L * 0.12, x + dx / d * L, y + dy / d * L);
    ctx.stroke();
  }
}
function furShape(ctx, k, rng, pts2, col, { box, dir, n = 120, len = 0.03, light = [-0.2, -0.3], dark = 0.45, shadow = false } = {}) {
  const p = () => smooth(ctx, pts2);
  if (shadow) {
    shadowOn2(ctx, k, 0.6);
    p();
    ctx.fillStyle = col;
    ctx.fill();
    shadowOff2(ctx);
  }
  p();
  ctx.fillStyle = lit2(ctx, light[0] * k, light[1] * k, k * 0.8, col, 0.18);
  ctx.fill();
  ctx.save();
  p();
  ctx.clip();
  if (box) furTex(ctx, k, rng, n, box, dir || (() => [0, 1]), col, len);
  innerShade(ctx, p, k, dark, 6, 0.1);
  ctx.restore();
  p();
  ctx.strokeStyle = INK4;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  return p;
}
function paw(ctx, k, x, y, r, col, { claws = false, pink = false, hoof = false } = {}) {
  if (hoof) {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y - r * 0.4);
    ctx.lineTo(x + r * 0.8, y - r * 0.4);
    ctx.lineTo(x + r, y + r * 0.6);
    ctx.quadraticCurveTo(x, y + r * 0.8, x - r, y + r * 0.6);
    ctx.closePath();
    fillStroke(ctx, lin(ctx, x, y - r, x, y + r, [[0, "#4a3c32"], [1, "#16110d"]]), INK4, OUT(k));
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    line2(ctx, x, y - r * 0.2, x, y + r * 0.7);
    return;
  }
  const c = pink ? "#d9a3a0" : col;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.68, 0, 0, TAU);
  fillStroke(ctx, lit2(ctx, x - r * 0.3, y - r * 0.4, r * 1.2, c, 0.25), INK4, OUT(k));
  for (let i = 0; i < 4; i++) {
    const tx = x + (i - 1.5) * r * 0.46, ty = y + r * 0.32;
    ell(ctx, tx, ty, r * 0.24, r * 0.3);
    ctx.fillStyle = lit2(ctx, tx - r * 0.05, ty - r * 0.1, r * 0.3, c, 0.3);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = Math.max(0.6, k * 5e-3);
    ctx.beginPath();
    ctx.arc(tx, ty, r * 0.27, 0.2, Math.PI - 0.2);
    ctx.stroke();
    if (claws) {
      ctx.fillStyle = "#e8e0cf";
      ctx.strokeStyle = INK4;
      ctx.lineWidth = OUT(k) * 0.5;
      poly(ctx, [[tx - r * 0.07, ty + r * 0.25], [tx + r * 0.07, ty + r * 0.25], [tx, ty + r * 0.48]]);
      ctx.fill();
      ctx.stroke();
    }
  }
}
function lyingBody(ctx, k, rng, o) {
  const fur = o.fur, chest = o.chest || mix(fur, "#f0e6d8", 0.35), far = mix(fur, "#000000", 0.22);
  for (const s of [-1, 1]) {
    const th = S3(k, [[s * 0.2, 0.3], [s * 0.5, 0.28], [s * 0.72, 0.48], [s * 0.74, 0.75], [s * 0.6, 0.92], [s * 0.3, 0.9], [s * 0.2, 0.6]]);
    furShape(ctx, k, rng, th, far, { box: [s > 0 ? 0.2 : -0.75, 0.28, s > 0 ? 0.75 : -0.2, 0.95], dir: (x, y) => [s * 0.4, 1], n: 110, dark: 0.5, shadow: true });
    paw(ctx, k, s * k * 0.56, k * 0.9, k * o.paw * 0.85, mix(far, "#000000", 0.05), o);
  }
  const torso = S3(k, [[-0.24, -0.12], [0.24, -0.12], [0.36, 0.08], [0.42, 0.3], [0.36, 0.6], [0.2, 0.82], [-0.2, 0.82], [-0.36, 0.6], [-0.42, 0.3], [-0.36, 0.08]]);
  furShape(ctx, k, rng, torso, fur, { box: [-0.42, -0.12, 0.42, 0.82], dir: (x, y) => [x * 0.6, 1], n: 220, len: 0.035, shadow: true });
  ctx.save();
  smooth(ctx, torso);
  ctx.clip();
  const chestPts = S3(k, [[-0.16, -0.05], [0.16, -0.05], [0.22, 0.2], [0.17, 0.5], [0.08, 0.78], [-0.08, 0.78], [-0.17, 0.5], [-0.22, 0.2]]);
  smooth(ctx, chestPts);
  ctx.fillStyle = lin(ctx, 0, 0, 0, k * 0.8, [[0, rgba(chest, 0.95)], [1, rgba(mix(chest, "#000000", 0.25), 0.9)]]);
  ctx.fill();
  furTex(ctx, k, rng, 110, [-0.22, -0.05, 0.22, 0.8], (x) => [x * 0.8, 1], chest, 0.035);
  if (o.stripes) {
    ctx.fillStyle = "rgba(22,14,8,0.82)";
    for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) {
      const y = k * (0.05 + i * 0.13);
      taper(ctx, [sd * k * 0.42, y], [sd * k * 0.34, y + k * 0.01], [sd * k * 0.26, y + k * 0.03], [sd * k * 0.2, y + k * 0.05], k * 0.035, k * 3e-3, 8);
      ctx.fill();
    }
  }
  if (o.spots) {
    ctx.fillStyle = "rgba(25,16,10,0.75)";
    for (let i = 0; i < 30; i++) {
      const x = rand(rng, -0.4, 0.4), y = rand(rng, -0.1, 0.7);
      if (Math.abs(x) < 0.17) continue;
      circle2(ctx, x * k, y * k, k * 0.012);
      ctx.fill();
    }
  }
  innerShade(ctx, () => smooth(ctx, torso), k, 0.35, 5, 0.08);
  ctx.restore();
  for (const s of [-1, 1]) {
    const R = ribbon([[s * k * 0.27, k * 0.22, k * o.legW * 0.62], [s * k * 0.29, k * 0.45, k * o.legW * 0.5], [s * k * 0.27, k * 0.68, k * o.legW * 0.36], [s * k * 0.27, k * 0.8, k * o.legW * 0.42]], 8);
    const lp = () => smooth(ctx, R.outline);
    lp();
    ctx.fillStyle = lin(ctx, s * k * 0.12, 0, s * k * 0.42, 0, [[0, mix(fur, "#ffffff", 0.12)], [0.5, fur], [1, mix(fur, "#000000", 0.42)]]);
    ctx.fill();
    ctx.save();
    lp();
    ctx.clip();
    furTex(ctx, k, rng, 80, [s > 0 ? 0.12 : -0.42, 0.18, s > 0 ? 0.42 : -0.12, 0.85], () => [0, 1], fur, 0.03);
    if (o.stripes) {
      ctx.fillStyle = "rgba(22,14,8,0.85)";
      for (let i = 0; i < 4; i++) {
        const y = k * (0.32 + i * 0.12);
        taper(ctx, [s * k * 0.39, y], [s * k * 0.34, y + k * 5e-3], [s * k * 0.3, y + k * 0.015], [s * k * 0.24, y + k * 0.02], k * 0.026, k * 4e-3, 8);
        ctx.fill();
      }
    }
    if (o.spots) {
      ctx.fillStyle = "rgba(25,16,10,0.75)";
      for (let i = 0; i < 9; i++) {
        circle2(ctx, s * k * rand(rng, 0.2, 0.38), k * rand(rng, 0.25, 0.72), k * 0.011);
        ctx.fill();
      }
    }
    spot(ctx, s * k * 0.26, k * 0.3, k * 0.07, k * 0.1, "#ffffff", 0.12);
    innerShade(ctx, lp, k, 0.4, 4, 0.05);
    ctx.restore();
    lp();
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k);
    ctx.stroke();
    paw(ctx, k, s * k * 0.27, k * 0.84, k * o.paw, mix(fur, "#ffffff", 0.05), o);
  }
}
function almondEye(ctx, k, x, y, side, col, { w = 0.045, tilt = 0.25, slit = false, round = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-side * tilt);
  const W = k * w, H = round ? W * 0.75 : W * 0.55;
  ctx.beginPath();
  ctx.moveTo(-W, 0);
  ctx.quadraticCurveTo(0, -H * 1.6, W, 0);
  ctx.quadraticCurveTo(0, H * 1.4, -W, 0);
  ctx.closePath();
  ctx.fillStyle = "#120c08";
  ctx.fill();
  ctx.save();
  ctx.clip();
  const ir = H * 1.15;
  const g = ctx.createRadialGradient(-ir * 0.2, -ir * 0.2, ir * 0.1, 0, 0, ir);
  g.addColorStop(0, mix(col, "#ffffff", 0.35));
  g.addColorStop(0.6, col);
  g.addColorStop(1, mix(col, "#000000", 0.6));
  circle2(ctx, 0, 0, ir);
  ctx.fillStyle = g;
  ctx.fill();
  if (slit) ell(ctx, 0, 0, ir * 0.22, ir * 0.85);
  else circle2(ctx, 0, 0, ir * 0.42);
  ctx.fillStyle = "#080504";
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(-W, -H * 1.6, W * 2, H * 0.9);
  ctx.restore();
  ctx.strokeStyle = "rgba(10,6,4,0.9)";
  ctx.lineWidth = Math.max(0.8, k * 7e-3);
  ctx.beginPath();
  ctx.moveTo(-W * 1.1, H * 0.1);
  ctx.quadraticCurveTo(0, -H * 1.65, W * 1.15, -H * 0.1);
  ctx.stroke();
  circle2(ctx, -ir * 0.35, -ir * 0.35, ir * 0.22);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fill();
  ctx.restore();
}
function nose(ctx, k, x, y, w, col = "#17110e") {
  ctx.beginPath();
  ctx.moveTo(x - w, y - w * 0.35);
  ctx.quadraticCurveTo(x, y - w * 0.65, x + w, y - w * 0.35);
  ctx.quadraticCurveTo(x + w * 0.9, y + w * 0.3, x, y + w * 0.6);
  ctx.quadraticCurveTo(x - w * 0.9, y + w * 0.3, x - w, y - w * 0.35);
  ctx.closePath();
  fillStroke(ctx, lit2(ctx, x - w * 0.3, y - w * 0.3, w * 1.2, col, 0.3), "rgba(0,0,0,0.7)", OUT(k) * 0.8);
  for (const s of [-1, 1]) {
    ell(ctx, x + s * w * 0.42, y + w * 0.05, w * 0.2, w * 0.13, s * 0.6);
    ctx.fillStyle = "#050302";
    ctx.fill();
  }
  spot(ctx, x - w * 0.3, y - w * 0.3, w * 0.35, w * 0.15, "#ffffff", 0.5);
}
function earTri(ctx, k, x, y, side, len, wid, fur, inner, tilt = 0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(side * tilt);
  ctx.scale(side, 1);
  ctx.beginPath();
  ctx.moveTo(-wid * 0.5, 0);
  ctx.quadraticCurveTo(-wid * 0.3, -len * 0.6, wid * 0.08, -len);
  ctx.quadraticCurveTo(wid * 0.45, -len * 0.5, wid * 0.55, 0);
  ctx.closePath();
  fillStroke(ctx, lin(ctx, 0, -len, 0, 0, [[0, mix(fur, "#000000", 0.3)], [1, fur]]), INK4, OUT(k));
  ctx.beginPath();
  ctx.moveTo(-wid * 0.28, -wid * 0.05);
  ctx.quadraticCurveTo(-wid * 0.15, -len * 0.55, wid * 0.06, -len * 0.82);
  ctx.quadraticCurveTo(wid * 0.3, -len * 0.45, wid * 0.32, -wid * 0.05);
  ctx.closePath();
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = Math.max(0.5, k * 4e-3);
  for (let i = 0; i < 6; i++) line2(ctx, -wid * 0.1 + i * wid * 0.06, -wid * 0.05, wid * 0 + i * wid * 0.03, -len * (0.4 + i * 0.05));
  ctx.restore();
}
function wolfHead(ctx, k, L, rng) {
  const fur = L.fur, cream = mix(fur, "#f4ede2", 0.75), dark = mix(fur, "#000000", 0.35);
  for (const s of [-1, 1]) earTri(ctx, k, s * k * 0.2, -k * 0.5, s, k * 0.3, k * 0.17, fur, mix(cream, "#c0a090", 0.3), 0.3);
  const ruff = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    ruff.push([0.25 + Math.sin(t * Math.PI) * 0.12 + i % 2 * 0.03, -0.42 + t * 0.48]);
  }
  const head = S3(k, sym2([0, -0.56], [[0.15, -0.54], ...ruff, [0.22, 0.1], [0.12, 0.12]], [0, 0.14]));
  furShape(ctx, k, rng, head, fur, { box: [-0.4, -0.56, 0.4, 0.14], dir: (x, y) => [x * 2, 0.6 + y], n: 260, len: 0.035, shadow: true });
  ctx.save();
  smooth(ctx, head);
  ctx.clip();
  spot(ctx, 0, -k * 0.42, k * 0.05, k * 0.14, dark, 0.45);
  for (const s of [-1, 1]) {
    spot(ctx, s * k * 0.12, -k * 0.34, k * 0.05, k * 0.025, cream, 0.8);
    spot(ctx, s * k * 0.24, -k * 0.08, k * 0.13, k * 0.12, cream, 0.75);
  }
  spot(ctx, 0, k * 0.08, k * 0.2, k * 0.08, cream, 0.9);
  ctx.restore();
  const muz = S3(k, [[-0.05, -0.3], [0.05, -0.3], [0.1, -0.15], [0.13, -0.02], [0.1, 0.07], [0, 0.1], [-0.1, 0.07], [-0.13, -0.02], [-0.1, -0.15]]);
  furShape(ctx, k, rng, muz, mix(fur, cream, 0.55), { box: [-0.13, -0.3, 0.13, 0.1], dir: () => [0, 1], n: 60, len: 0.02, dark: 0.3 });
  for (const s of [-1, 1]) almondEye(ctx, k, s * k * 0.12, -k * 0.27, s, amber(L), { w: 0.042, tilt: 0.3 });
  nose(ctx, k, 0, -k * 0.035, k * 0.055);
  ctx.strokeStyle = "rgba(15,8,6,0.85)";
  ctx.lineWidth = k * 8e-3;
  ctx.beginPath();
  ctx.moveTo(0, k * 0);
  ctx.lineTo(0, k * 0.04);
  ctx.quadraticCurveTo(-k * 0.05, k * 0.07, -k * 0.09, k * 0.05);
  ctx.moveTo(0, k * 0.04);
  ctx.quadraticCurveTo(k * 0.05, k * 0.07, k * 0.09, k * 0.05);
  ctx.stroke();
}
function bearHead(ctx, k, L, rng) {
  const fur = L.fur, muzzleCol = mix(fur, "#c8a07a", 0.45);
  for (const s of [-1, 1]) {
    const x = s * k * 0.25, y = -k * 0.47;
    circle2(ctx, x, y, k * 0.09);
    fillStroke(ctx, lit2(ctx, x, y, k * 0.09, fur, 0.2), INK4, OUT(k));
    circle2(ctx, x + s * k * 5e-3, y + k * 0.01, k * 0.05);
    ctx.fillStyle = mix(fur, "#000000", 0.45);
    ctx.fill();
  }
  const head = S3(k, sym2([0, -0.55], [[0.2, -0.52], [0.3, -0.4], [0.34, -0.22], [0.32, -0.05], [0.22, 0.06]], [0, 0.1]));
  furShape(ctx, k, rng, head, fur, { box: [-0.35, -0.55, 0.35, 0.1], dir: (x, y) => [x * 1.5, 0.8], n: 260, shadow: true });
  const muz = S3(k, [[0, -0.25], [0.1, -0.24], [0.16, -0.14], [0.15, -0.02], [0.08, 0.05], [0, 0.06], [-0.08, 0.05], [-0.15, -0.02], [-0.16, -0.14], [-0.1, -0.24]]);
  furShape(ctx, k, rng, muz, muzzleCol, { box: [-0.16, -0.25, 0.16, 0.06], dir: () => [0, 1], n: 70, len: 0.02, dark: 0.35 });
  for (const s of [-1, 1]) {
    spot(ctx, s * k * 0.12, -k * 0.31, k * 0.05, k * 0.035, "#000000", 0.35);
    almondEye(ctx, k, s * k * 0.12, -k * 0.3, s, amber(L, "#5a3a1a"), { w: 0.026, tilt: 0.1, round: true });
  }
  nose(ctx, k, 0, -k * 0.16, k * 0.065);
  ctx.strokeStyle = "rgba(15,8,6,0.85)";
  ctx.lineWidth = k * 9e-3;
  ctx.beginPath();
  ctx.moveTo(0, -k * 0.11);
  ctx.lineTo(0, -k * 0.05);
  ctx.quadraticCurveTo(-k * 0.06, -k * 0.01, -k * 0.1, -k * 0.03);
  ctx.moveTo(0, -k * 0.05);
  ctx.quadraticCurveTo(k * 0.06, -k * 0.01, k * 0.1, -k * 0.03);
  ctx.stroke();
}
function ratHead(ctx, k, L, rng) {
  const fur = L.fur;
  for (const s of [-1, 1]) {
    const x = s * k * 0.28, y = -k * 0.44;
    ell(ctx, x, y, k * 0.14, k * 0.13);
    fillStroke(ctx, lit2(ctx, x, y, k * 0.14, "#c9a09c", 0.2), INK4, OUT(k));
    ell(ctx, x + s * k * 0.01, y + k * 0.01, k * 0.09, k * 0.085);
    ctx.fillStyle = lin(ctx, x, y - k * 0.08, x, y + k * 0.08, [[0, "#b07a78"], [1, "#e8b0ac"]]);
    ctx.fill();
  }
  const head = S3(k, sym2([0, -0.5], [[0.16, -0.47], [0.24, -0.34], [0.25, -0.2], [0.17, -0.05], [0.07, 0.04]], [0, 0.07]));
  furShape(ctx, k, rng, head, fur, { box: [-0.25, -0.5, 0.25, 0.07], dir: (x) => [x * 1.4, 1], n: 200, len: 0.025, shadow: true });
  ctx.save();
  smooth(ctx, head);
  ctx.clip();
  spot(ctx, 0, -k * 0.02, k * 0.1, k * 0.08, mix(fur, "#e8e0d8", 0.6), 0.7);
  ctx.restore();
  for (const s of [-1, 1]) {
    circle2(ctx, s * k * 0.11, -k * 0.27, k * 0.03);
    fillStroke(ctx, lit2(ctx, s * k * 0.105, -k * 0.28, k * 0.03, "#1a0a0a", 0.4), "rgba(0,0,0,0.8)", OUT(k) * 0.6);
    circle2(ctx, s * k * 0.1, -k * 0.285, k * 9e-3);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-k * 0.03, k * 0.03);
  ctx.lineTo(k * 0.03, k * 0.03);
  ctx.lineTo(0, k * 0.065);
  ctx.closePath();
  fillStroke(ctx, "#d98a88", INK4, OUT(k) * 0.6);
  for (const s of [-1, 1]) {
    ctx.fillStyle = "#e8d080";
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k) * 0.5;
    ctx.beginPath();
    ctx.rect(s * k * 0.012 - k * 0.011, k * 0.075, k * 0.022, k * 0.04);
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(250,245,235,0.8)";
  ctx.lineWidth = Math.max(0.6, k * 4e-3);
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(s * k * 0.05, k * 0.02);
    ctx.quadraticCurveTo(s * k * 0.25, k * (0 + i * 0.04), s * k * 0.45, k * (-0.02 + i * 0.08));
    ctx.stroke();
  }
}
function boarHead(ctx, k, L, rng) {
  const fur = L.fur;
  for (const s of [-1, 1]) earTri(ctx, k, s * k * 0.21, -k * 0.47, s, k * 0.16, k * 0.13, fur, mix(fur, "#c08080", 0.4), 0.7);
  const head = S3(k, sym2([0, -0.52], [[0.2, -0.5], [0.29, -0.36], [0.3, -0.18], [0.22, -0.02], [0.14, 0.06]], [0, 0.08]));
  furShape(ctx, k, rng, head, fur, { box: [-0.3, -0.52, 0.3, 0.08], dir: (x) => [x, 1], n: 260, len: 0.03, shadow: true });
  ctx.lineCap = "round";
  for (let i = 0; i < 30; i++) {
    const x = rand(rng, -0.1, 0.1) * k;
    ctx.strokeStyle = rgba(mix(fur, "#000000", 0.6), 0.9);
    ctx.lineWidth = k * 8e-3;
    line2(ctx, x, -k * 0.48, x * 1.3 + rand(rng, -0.02, 0.02) * k, -k * rand(rng, 0.58, 0.64));
  }
  for (const s of [-1, 1]) almondEye(ctx, k, s * k * 0.13, -k * 0.27, s, amber(L, "#4a2a1a"), { w: 0.025, tilt: 0.2 });
  ell(ctx, 0, k * 0.02, k * 0.13, k * 0.085);
  fillStroke(ctx, lit2(ctx, -k * 0.03, 0, k * 0.13, "#c08a82", 0.25), INK4, OUT(k));
  for (const s of [-1, 1]) {
    ell(ctx, s * k * 0.045, k * 0.025, k * 0.022, k * 0.032, s * 0.3);
    ctx.fillStyle = "#3a1814";
    ctx.fill();
  }
  for (const s of [-1, 1]) {
    taper(ctx, [s * k * 0.12, k * 0.08], [s * k * 0.2, k * 0.07], [s * k * 0.24, -k * 0], [s * k * 0.22, -k * 0.1], k * 0.035, k * 5e-3, 10);
    ctx.fillStyle = lin(ctx, 0, k * 0.08, 0, -k * 0.1, [[0, "#c8bc9e"], [1, "#fbf6ea"]]);
    ctx.fill();
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k) * 0.7;
    ctx.stroke();
  }
}
function apePortrait(ctx, k, L, rng) {
  const fur = L.fur, skin = "#3e3430";
  const body = S3(k, [[-0.18, -0.08], [0.18, -0.08], [0.5, 0], [0.72, 0.2], [0.8, 0.6], [0.75, 1], [-0.75, 1], [-0.8, 0.6], [-0.72, 0.2], [-0.5, 0]]);
  furShape(ctx, k, rng, body, mix(fur, "#000000", 0.15), { box: [-0.8, -0.1, 0.8, 1], dir: (x, y) => [x * 0.5, 1], n: 300, len: 0.04, shadow: true });
  ctx.save();
  smooth(ctx, body);
  ctx.clip();
  const cp = S3(k, [[-0.25, 0.2], [0.25, 0.2], [0.3, 0.55], [0.15, 0.85], [-0.15, 0.85], [-0.3, 0.55]]);
  smooth(ctx, cp);
  ctx.fillStyle = lit2(ctx, 0, k * 0.4, k * 0.4, skin, 0.15);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = k * 0.01;
  line2(ctx, 0, k * 0.3, 0, k * 0.7);
  ctx.restore();
  for (const s of [-1, 1]) {
    const R = ribbon([[s * k * 0.55, k * 0.15, k * 0.13], [s * k * 0.6, k * 0.5, k * 0.11], [s * k * 0.55, k * 0.8, k * 0.09]], 8);
    furShape(ctx, k, rng, R.outline, fur, { box: [s > 0 ? 0.4 : -0.75, 0.1, s > 0 ? 0.75 : -0.4, 0.85], dir: () => [0, 1], n: 90, len: 0.04 });
    ell(ctx, s * k * 0.55, k * 0.86, k * 0.1, k * 0.065);
    fillStroke(ctx, lit2(ctx, s * k * 0.53, k * 0.84, k * 0.1, skin, 0.25), INK4, OUT(k));
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = k * 6e-3;
      ctx.beginPath();
      ctx.arc(s * k * 0.55 + (i - 1.5) * k * 0.045, k * 0.88, k * 0.022, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  }
  for (const s of [-1, 1]) {
    ell(ctx, s * k * 0.22, -k * 0.28, k * 0.035, k * 0.05);
    fillStroke(ctx, skin, INK4, OUT(k));
  }
  const head = S3(k, sym2([0, -0.64], [[0.12, -0.6], [0.2, -0.48], [0.23, -0.32], [0.22, -0.18], [0.14, -0.05]], [0, 0]));
  furShape(ctx, k, rng, head, fur, { box: [-0.23, -0.64, 0.23, 0], dir: (x, y) => [x, 1], n: 160, len: 0.03, shadow: true });
  const face = S3(k, sym2([0, -0.4], [[0.16, -0.4], [0.18, -0.3], [0.17, -0.15], [0.12, -0.02]], [0, 0.03]));
  smooth(ctx, face);
  ctx.fillStyle = lit2(ctx, -k * 0.03, -k * 0.25, k * 0.25, skin, 0.25);
  ctx.fill();
  ctx.strokeStyle = INK4;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  ctx.save();
  smooth(ctx, face);
  ctx.clip();
  ctx.fillStyle = lin(ctx, 0, -k * 0.4, 0, -k * 0.3, [[0, mix(skin, "#000000", 0.4)], [1, skin]]);
  ctx.fillRect(-k * 0.2, -k * 0.42, k * 0.4, k * 0.1);
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = k * 5e-3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-k * 0.1, -k * (0.2 - i * 0.03));
    ctx.quadraticCurveTo(0, -k * (0.18 - i * 0.03), k * 0.1, -k * (0.2 - i * 0.03));
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = mix(skin, "#000000", 0.4);
  ctx.lineWidth = k * 0.03;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-k * 0.16, -k * 0.34);
  ctx.quadraticCurveTo(0, -k * 0.38, k * 0.16, -k * 0.34);
  ctx.stroke();
  for (const s of [-1, 1]) almondEye(ctx, k, s * k * 0.075, -k * 0.3, s, amber(L, "#5a3a20"), { w: 0.026, tilt: 0, round: true });
  for (const s of [-1, 1]) {
    ell(ctx, s * k * 0.03, -k * 0.14, k * 0.025, k * 0.018, s * 0.4);
    ctx.fillStyle = "#0c0806";
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(0,0,0,0.6)";
  ctx.lineWidth = k * 8e-3;
  ctx.beginPath();
  ctx.moveTo(-k * 0.08, -k * 0.06);
  ctx.quadraticCurveTo(0, -k * 0.04, k * 0.08, -k * 0.06);
  ctx.stroke();
}
function hoofedPortrait(ctx, k, L, rng, deer) {
  const fur = L.fur, dark = mix(fur, "#000000", 0.5);
  const neck2 = S3(k, [[-0.05, -0.55], [0.25, -0.5], [0.52, -0.2], [0.75, 0.2], [0.95, 0.55], [0.95, 1], [0.1, 1], [0.08, 0.55], [-0.02, 0.2], [-0.12, 0]]);
  furShape(ctx, k, rng, neck2, fur, { box: [-0.1, -0.55, 0.95, 1], dir: () => [0.4, 1], n: 220, len: 0.03, shadow: true, light: [0.1, -0.3] });
  ctx.save();
  smooth(ctx, neck2);
  ctx.clip();
  spot(ctx, k * 0.45, k * 0.75, k * 0.35, k * 0.25, "#ffffff", 0.12);
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = k * 0.012;
  ctx.beginPath();
  ctx.moveTo(k * 0.1, k * 0);
  ctx.quadraticCurveTo(k * 0.25, k * 0.35, k * 0.3, k * 0.75);
  ctx.stroke();
  if (deer) spot(ctx, k * 0, k * 0.1, k * 0.14, k * 0.1, "#f4efe6", 0.85);
  ctx.restore();
  if (!deer) {
    const crest = S3(k, [[-0.04, -0.6], [0.12, -0.56], [0.3, -0.42], [0.48, -0.2], [0.62, 0.02], [0.7, 0.1], [0.62, 0.12], [0.45, -0.02], [0.32, -0.2], [0.18, -0.38], [0.04, -0.5]]);
    smooth(ctx, crest);
    ctx.fillStyle = lin(ctx, 0, -k * 0.6, k * 0.6, k * 0.1, [[0, mix(dark, "#ffffff", 0.12)], [1, mix(dark, "#000000", 0.3)]]);
    ctx.fill();
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k) * 0.8;
    ctx.stroke();
    ctx.lineCap = "round";
    for (let i = 0; i < 70; i++) {
      const t = rng(), x = -0.02 + t * 0.6, y = -0.56 + t * 0.62 - t * t * 0.1;
      const L1 = rand(rng, 0.08, 0.16);
      ctx.strokeStyle = rng() < 0.3 ? rgba(mix(dark, "#ffffff", 0.3), 0.85) : dark;
      ctx.lineWidth = k * rand(rng, 8e-3, 0.016);
      ctx.beginPath();
      ctx.moveTo(x * k, y * k);
      ctx.quadraticCurveTo((x + L1 * 0.6) * k, (y + L1 * 0.2) * k, (x + L1 * 0.9) * k, (y + L1 * 0.8) * k);
      ctx.stroke();
    }
  }
  const head = deer ? S3(k, [[0, -0.58], [-0.14, -0.55], [-0.32, -0.42], [-0.5, -0.25], [-0.58, -0.17], [-0.6, -0.1], [-0.55, -0.05], [-0.45, -0.04], [-0.3, -0.06], [-0.1, -0.02], [0.05, -0.15], [0.08, -0.4]]) : S3(k, [[0.02, -0.62], [-0.15, -0.56], [-0.32, -0.42], [-0.5, -0.2], [-0.6, -0.06], [-0.62, 0.04], [-0.56, 0.1], [-0.45, 0.1], [-0.32, 0.04], [-0.14, 0.04], [0.04, -0.12], [0.1, -0.42]]);
  shadowOn2(ctx, k, 0.5);
  smooth(ctx, head);
  ctx.fillStyle = fur;
  ctx.fill();
  shadowOff2(ctx);
  smooth(ctx, head);
  ctx.fillStyle = lit2(ctx, -k * 0.2, -k * 0.45, k * 0.6, fur, 0.2);
  ctx.fill();
  ctx.save();
  smooth(ctx, head);
  ctx.clip();
  furTex(ctx, k, rng, 160, [-0.62, -0.62, 0.1, 0.1], (x, y) => [-1, 0.5], fur, 0.02);
  spot(ctx, -k * 0.05, -k * 0.2, k * 0.13, k * 0.11, "#ffffff", 0.16);
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = k * 0.01;
  ctx.beginPath();
  ctx.arc(-k * 0.05, -k * 0.2, k * 0.12, Math.PI * 0.2, Math.PI * 1.1);
  ctx.stroke();
  if (!deer && L.fur !== "#e8e8ec") {
    ctx.fillStyle = "rgba(245,240,232,0.92)";
    ctx.beginPath();
    ctx.moveTo(-k * 0.2, -k * 0.5);
    ctx.quadraticCurveTo(-k * 0.4, -k * 0.35, -k * 0.56, -k * 0.08);
    ctx.lineTo(-k * 0.5, -k * 0.1);
    ctx.quadraticCurveTo(-k * 0.36, -k * 0.33, -k * 0.15, -k * 0.47);
    ctx.closePath();
    ctx.fill();
  }
  spot(ctx, -k * 0.56, deer ? -k * 0.12 : 0, k * 0.09, k * 0.07, deer ? "#1a1410" : mix(fur, "#000000", 0.5), deer ? 0.9 : 0.6);
  innerShade(ctx, () => smooth(ctx, head), k, 0.4, 5, 0.07);
  ctx.restore();
  smooth(ctx, head);
  ctx.strokeStyle = INK4;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  ell(ctx, -k * 0.55, deer ? -k * 0.13 : -k * 0.02, k * 0.025, k * 0.015, -0.6);
  ctx.fillStyle = "#0c0806";
  ctx.fill();
  ctx.strokeStyle = "rgba(10,6,4,0.7)";
  ctx.lineWidth = k * 7e-3;
  ctx.beginPath();
  ctx.moveTo(-k * 0.6, deer ? -k * 0.07 : k * 0.05);
  ctx.quadraticCurveTo(-k * 0.52, deer ? -k * 0.06 : k * 0.07, -k * 0.47, deer ? -k * 0.07 : k * 0.06);
  ctx.stroke();
  const ex = deer ? -k * 0.16 : -k * 0.15, ey = deer ? -k * 0.4 : -k * 0.4;
  spot(ctx, ex, ey - k * 0.02, k * 0.06, k * 0.04, "#000000", 0.25);
  ell(ctx, ex, ey, k * 0.035, k * 0.026, -0.3);
  ctx.fillStyle = "#0c0806";
  ctx.fill();
  circle2(ctx, ex - k * 0.012, ey - k * 8e-3, k * 8e-3);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.4)";
  ctx.lineWidth = k * 7e-3;
  ctx.beginPath();
  ctx.moveTo(ex - k * 0.05, ey - k * 0.04);
  ctx.quadraticCurveTo(ex, ey - k * 0.065, ex + k * 0.05, ey - k * 0.035);
  ctx.stroke();
  for (const [dx, back] of [[0.02, true], [-0.05, false]]) {
    ctx.save();
    ctx.translate(k * dx, -k * 0.58);
    ctx.rotate(deer ? back ? 0.9 : 0.5 : back ? 0.35 : 0.1);
    const len = k * (deer ? 0.2 : 0.17), wid = k * (deer ? 0.1 : 0.06);
    ctx.beginPath();
    ctx.moveTo(-wid * 0.5, 0);
    ctx.quadraticCurveTo(-wid * 0.6, -len * 0.6, 0, -len);
    ctx.quadraticCurveTo(wid * 0.7, -len * 0.5, wid * 0.5, 0);
    ctx.closePath();
    fillStroke(ctx, lin(ctx, 0, -len, 0, 0, [[0, mix(fur, back ? "#000000" : "#ffffff", 0.15)], [1, fur]]), INK4, OUT(k));
    ctx.beginPath();
    ctx.moveTo(-wid * 0.2, -len * 0.1);
    ctx.quadraticCurveTo(-wid * 0.25, -len * 0.55, 0, -len * 0.82);
    ctx.quadraticCurveTo(wid * 0.3, -len * 0.5, wid * 0.22, -len * 0.1);
    ctx.closePath();
    ctx.fillStyle = rgba(mix(fur, "#000000", 0.45), 0.6);
    ctx.fill();
    ctx.restore();
  }
  if (deer) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [bx, dir, sc] of [[0.04, 1, 1], [-0.06, -1, 0.92]]) for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? lin(ctx, 0, -k * 0.6, 0, -k * 1, [[0, "#6a4a2e"], [1, "#d8c4a0"]]) : INK4;
      ctx.lineWidth = k * (pass ? 0.026 : 0.04);
      const P = (x, y) => [(bx + x * dir * sc) * k, (-0.6 - y * sc) * k];
      const beam = [P(0, 0), P(0.06, 0.12), P(0.08, 0.26), P(0.16, 0.36), P(0.26, 0.4)];
      smooth(ctx, beam, false);
      ctx.stroke();
      ctx.lineWidth = k * (pass ? 0.018 : 0.03);
      for (const [i, q] of [[1, P(-0.06, 0.2)], [2, P(-0.02, 0.38)], [3, P(0.12, 0.5)], [3, P(0.24, 0.52)]]) line2(ctx, beam[i][0], beam[i][1], q[0], q[1]);
    }
  } else {
    ctx.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      ctx.strokeStyle = i % 3 ? dark : rgba(mix(dark, "#ffffff", 0.3), 0.85);
      ctx.lineWidth = k * 0.012;
      ctx.beginPath();
      ctx.moveTo(-k * 0.02 + i * k * 4e-3, -k * 0.6);
      ctx.quadraticCurveTo(-k * 0.1, -k * 0.55, -k * (0.12 + rand(rng, 0, 0.06)), -k * rand(rng, 0.44, 0.5));
      ctx.stroke();
    }
  }
}
function catPortrait(ctx, k, L, rng) {
  lyingBody(ctx, k, rng, { fur: L.fur, chest: "#f1e9dc", legW: 0.2, paw: 0.12, stripes: L.pattern === "stripes", spots: L.pattern === "spots" });
  ctx.save();
  ctx.translate(0, -k * 0.22);
  ctx.scale(0.82, 0.82);
  ctx.translate(0, k * 0.02);
  catHead(ctx, k, L, rng);
  ctx.restore();
}
function portraitAnimal(ctx, k, L, rng) {
  const t = L.beastType, g = mulberry32(rng() * 1e9 | 0);
  switch (t) {
    case "cat":
      return catPortrait(ctx, k, L, g);
    case "ape":
      return apePortrait(ctx, k, L, g);
    case "horse":
      return hoofedPortrait(ctx, k, L, g, false);
    case "deer":
      return hoofedPortrait(ctx, k, L, g, true);
    case "bear":
      lyingBody(ctx, k, g, { fur: L.fur, chest: mix(L.fur, "#000000", 0.08), legW: 0.24, paw: 0.14, claws: true });
      return bearHead(ctx, k, L, g);
    case "rat":
      lyingBody(ctx, k, g, { fur: L.fur, chest: mix(L.fur, "#e0d8d0", 0.45), legW: 0.13, paw: 0.08, pink: true });
      return ratHead(ctx, k, L, g);
    case "boar":
      lyingBody(ctx, k, g, { fur: L.fur, legW: 0.15, paw: 0.08, hoof: true });
      return boarHead(ctx, k, L, g);
    default:
      lyingBody(ctx, k, g, { fur: L.fur, chest: mix(L.fur, "#f4ede2", 0.7), legW: 0.18, paw: 0.11 });
      return wolfHead(ctx, k, L, g);
  }
}
function portraitBird(ctx, k, L, rng0) {
  const rng = mulberry32(rng0() * 1e9 | 0);
  const F = L.feathers, headCol = F === "#6a4a2a" || F === "#2a2a2f" ? "#f0ebe0" : mix(F, "#ffffff", 0.2);
  ctx.save();
  ctx.rotate(-0.08);
  ctx.beginPath();
  ctx.rect(-k * 1.1, k * 0.7, k * 2.2, k * 0.12);
  ctx.fillStyle = lin(ctx, 0, k * 0.7, 0, k * 0.82, [[0, "#8a6a48"], [1, "#3e2a1a"]]);
  ctx.fill();
  ctx.strokeStyle = INK4;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  ctx.restore();
  const body = S3(k, [[0, -0.2], [0.26, -0.12], [0.36, 0.15], [0.32, 0.5], [0.18, 0.8], [0, 0.85], [-0.18, 0.8], [-0.32, 0.5], [-0.36, 0.15], [-0.26, -0.12]]);
  shadowOn2(ctx, k, 0.8);
  smooth(ctx, body);
  ctx.fillStyle = F;
  ctx.fill();
  shadowOff2(ctx);
  smooth(ctx, body);
  ctx.fillStyle = lit2(ctx, -k * 0.1, 0, k * 0.6, F, 0.2);
  ctx.fill();
  ctx.save();
  smooth(ctx, body);
  ctx.clip();
  for (let row = 0; row < 9; row++) for (let i = -4; i <= 4; i++) {
    const x = (i + row % 2 * 0.5) * k * 0.08, y = -k * 0.08 + row * k * 0.08;
    ctx.beginPath();
    ctx.arc(x, y, k * 0.05, 0.15, Math.PI - 0.15);
    ctx.strokeStyle = rgba(mix(F, "#000000", 0.5), 0.45);
    ctx.lineWidth = k * 6e-3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y - k * 8e-3, k * 0.045, 0.4, Math.PI - 0.4);
    ctx.strokeStyle = rgba(mix(F, "#ffffff", 0.5), 0.2);
    ctx.stroke();
  }
  innerShade(ctx, () => smooth(ctx, body), k, 0.4, 5, 0.08);
  ctx.restore();
  for (const s of [-1, 1]) {
    const wing = S3(k, [[s * 0.2, -0.12], [s * 0.4, -0.05], [s * 0.46, 0.3], [s * 0.4, 0.7], [s * 0.3, 1], [s * 0.24, 0.6], [s * 0.2, 0.2]]);
    smooth(ctx, wing);
    ctx.fillStyle = lin(ctx, s * k * 0.2, 0, s * k * 0.46, 0, [[0, mix(F, "#000000", 0.1)], [1, mix(F, "#000000", 0.45)]]);
    ctx.fill();
    ctx.save();
    smooth(ctx, wing);
    ctx.clip();
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {
      const y = k * (0 + i * 0.15 + r * 0.06), x = s * k * (0.25 + r * 0.05);
      ctx.beginPath();
      ctx.ellipse(x, y, k * 0.05, k * 0.11, s * 0.15, 0, TAU);
      ctx.fillStyle = shade(F, -0.1 - r * 0.06 + i % 2 * 0.05);
      ctx.fill();
      ctx.strokeStyle = rgba(mix(F, "#000000", 0.6), 0.5);
      ctx.lineWidth = k * 5e-3;
      ctx.stroke();
    }
    ctx.restore();
    smooth(ctx, wing);
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k);
    ctx.stroke();
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = s * k * 0.12 + (i - 1) * k * 0.045, y = k * 0.72;
    ctx.strokeStyle = INK4;
    ctx.lineWidth = k * 0.03;
    ctx.lineCap = "round";
    line2(ctx, s * k * 0.12, k * 0.62, x, y);
    ctx.strokeStyle = "#e0b040";
    ctx.lineWidth = k * 0.02;
    line2(ctx, s * k * 0.12, k * 0.62, x, y);
    ctx.fillStyle = "#1a1612";
    ctx.beginPath();
    ctx.moveTo(x - k * 0.012, y);
    ctx.quadraticCurveTo(x, y + k * 0.05, x + k * 0.015, y + k * 0.06);
    ctx.lineTo(x + k * 0.012, y);
    ctx.fill();
  }
  const head = S3(k, [[0.02, -0.66], [0.18, -0.6], [0.24, -0.42], [0.2, -0.22], [0.1, -0.12], [-0.08, -0.12], [-0.2, -0.22], [-0.24, -0.42], [-0.16, -0.6]]);
  furShape(ctx, k, rng, head, headCol, { box: [-0.24, -0.66, 0.24, -0.12], dir: (x, y) => [x, 1], n: 120, len: 0.02, shadow: true });
  ctx.save();
  ctx.translate(-k * 0.03, -k * 0.36);
  ctx.beginPath();
  ctx.moveTo(-k * 0.1, -k * 0.02);
  ctx.quadraticCurveTo(-k * 0.02, -k * 0.08, k * 0.08, -k * 0.03);
  ctx.quadraticCurveTo(k * 0.07, k * 0.08, -k * 0.02, k * 0.16);
  ctx.quadraticCurveTo(-k * 0.05, k * 0.1, -k * 0.06, k * 0.06);
  ctx.quadraticCurveTo(-k * 0.1, k * 0.04, -k * 0.1, -k * 0.02);
  ctx.closePath();
  fillStroke(ctx, lin(ctx, -k * 0.1, -k * 0.05, k * 0.08, k * 0.12, [[0, mix(L.beak, "#ffffff", 0.3)], [1, mix(L.beak, "#000000", 0.35)]]), INK4, OUT(k));
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.lineWidth = k * 6e-3;
  ctx.beginPath();
  ctx.moveTo(-k * 0.06, k * 0.05);
  ctx.quadraticCurveTo(k * 0, k * 0.06, k * 0.06, k * 0.03);
  ctx.stroke();
  ctx.restore();
  for (const s of [-1, 1]) {
    const x = s * k * 0.13, y = -k * 0.45;
    spot(ctx, x, y - k * 0.02, k * 0.06, k * 0.03, "#000000", 0.35);
    almondEye(ctx, k, x, y, s, L.eyes === "#4a7bb7" ? "#e0a030" : L.eyes, { w: 0.032, tilt: -0.1, round: true });
  }
}
function portraitSerpent(ctx, k, L, rng0) {
  const rng = mulberry32(rng0() * 1e9 | 0);
  const Sc = L.scales, belly = mix(Sc, "#e8dcb0", 0.55);
  const coil = (cx, cy, rx, ry, w) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + w / 2, ry + w / 2, 0, 0, TAU);
    ctx.ellipse(cx, cy, Math.max(1, rx - w / 2), Math.max(1, ry - w / 2), 0, 0, TAU, true);
    ctx.fillStyle = lin(ctx, 0, cy - ry - w, 0, cy + ry + w, [[0, mix(Sc, "#ffffff", 0.15)], [0.5, Sc], [1, mix(Sc, "#000000", 0.45)]]);
    ctx.fill("evenodd");
    ctx.save();
    ctx.clip("evenodd");
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = Math.max(0.5, k * 4e-3);
    for (let a = 0; a < TAU; a += 0.09) {
      const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      ctx.beginPath();
      ctx.arc(x, y, w * 0.18, 0, TAU);
      ctx.stroke();
    }
    if (L.pattern !== "plain") {
      ctx.fillStyle = "rgba(20,15,10,0.45)";
      for (let a = 0; a < TAU; a += 0.45) {
        ell(ctx, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, w * 0.35, w * 0.25, a);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + w / 2, ry + w / 2, 0, 0, TAU);
    ctx.stroke();
  };
  shadowOn2(ctx, k, 1);
  coil(0, k * 0.72, k * 0.62, k * 0.2, k * 0.2);
  shadowOff2(ctx);
  coil(0, k * 0.55, k * 0.46, k * 0.15, k * 0.18);
  const R = ribbon([[k * 0.3, k * 0.5, k * 0.1], [k * 0.28, k * 0.2, k * 0.095], [k * 0.05, k * 0, k * 0.09], [-k * 0.08, -k * 0.2, k * 0.085], [-k * 0.02, -k * 0.38, k * 0.08]], 8);
  const np = () => smooth(ctx, R.outline);
  shadowOn2(ctx, k, 0.6);
  np();
  ctx.fillStyle = Sc;
  ctx.fill();
  shadowOff2(ctx);
  np();
  ctx.fillStyle = lit2(ctx, 0, 0, k * 0.5, Sc, 0.2);
  ctx.fill();
  ctx.save();
  np();
  ctx.clip();
  for (let i = 2; i < R.S.length - 1; i += 2) {
    const s = R.S[i];
    ell(ctx, s.x + s.nx * s.w * 0.25, s.y + s.ny * s.w * 0.25, s.w * 0.6, k * 0.02, Math.atan2(s.ny, s.nx));
    ctx.fillStyle = belly;
    ctx.fill();
    ctx.strokeStyle = rgba(mix(belly, "#000000", 0.5), 0.6);
    ctx.lineWidth = k * 4e-3;
    ctx.stroke();
  }
  innerShade(ctx, np, k, 0.45, 5, 0.06);
  ctx.restore();
  np();
  ctx.strokeStyle = INK4;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  const head = S3(k, sym2([0, -0.62], [[0.12, -0.6], [0.2, -0.5], [0.21, -0.38], [0.14, -0.28], [0.06, -0.24]], [0, -0.23]));
  shadowOn2(ctx, k, 0.5);
  smooth(ctx, head);
  ctx.fillStyle = Sc;
  ctx.fill();
  shadowOff2(ctx);
  smooth(ctx, head);
  ctx.fillStyle = lit2(ctx, -k * 0.05, -k * 0.5, k * 0.3, Sc, 0.25);
  ctx.fill();
  ctx.save();
  smooth(ctx, head);
  ctx.clip();
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = k * 5e-3;
  for (const [x, y, w, h] of [[0, -0.55, 0.06, 0.05], [-0.08, -0.53, 0.05, 0.05], [0.08, -0.53, 0.05, 0.05], [0, -0.48, 0.05, 0.04], [-0.06, -0.45, 0.04, 0.04], [0.06, -0.45, 0.04, 0.04]]) {
    ell(ctx, x * k, y * k, w * k, h * k);
    ctx.stroke();
  }
  innerShade(ctx, () => smooth(ctx, head), k, 0.4, 4, 0.05);
  ctx.restore();
  smooth(ctx, head);
  ctx.strokeStyle = INK4;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  for (const s of [-1, 1]) almondEye(ctx, k, s * k * 0.15, -k * 0.45, s, L.eyes === "#4a7bb7" ? "#d0c030" : L.eyes, { w: 0.035, tilt: 0.4, slit: true, round: true });
  for (const s of [-1, 1]) {
    circle2(ctx, s * k * 0.035, -k * 0.27, k * 8e-3);
    ctx.fillStyle = "#0c0806";
    ctx.fill();
  }
  ctx.strokeStyle = "#c0303a";
  ctx.lineWidth = k * 0.012;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -k * 0.235);
  ctx.quadraticCurveTo(k * 0.01, -k * 0.18, 0, -k * 0.13);
  ctx.stroke();
  line2(ctx, 0, -k * 0.13, -k * 0.025, -k * 0.09);
  line2(ctx, 0, -k * 0.13, k * 0.025, -k * 0.09);
}
function portraitDragon(ctx, k, L, rng0) {
  const rng = mulberry32(rng0() * 1e9 | 0);
  const Sc = L.scales, W = L.wings, belly = L.belly, horn2 = L.hornColor;
  const dk = mix(Sc, "#000000", 0.4);
  const scaleTex = (pathFn, box, a = 0.22, st = 0.04) => {
    ctx.save();
    pathFn();
    ctx.clip();
    ctx.strokeStyle = `rgba(0,0,0,${a})`;
    ctx.lineWidth = Math.max(0.5, k * 45e-4);
    for (let y = box[1]; y < box[3]; y += st) for (let x = box[0]; x < box[2]; x += st * 1.25) {
      ctx.beginPath();
      ctx.arc((x + Math.round(y / st) % 2 * st * 0.62) * k, y * k, k * st * 0.62, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.restore();
  };
  const shaded = (pts2, col, light, box, st) => {
    const p = () => smooth(ctx, pts2);
    shadowOn2(ctx, k, 0.7);
    p();
    ctx.fillStyle = col;
    ctx.fill();
    shadowOff2(ctx);
    p();
    ctx.fillStyle = lit2(ctx, light[0] * k, light[1] * k, k * 0.6, col, 0.22);
    ctx.fill();
    if (box) scaleTex(p, box, 0.22, st);
    ctx.save();
    p();
    ctx.clip();
    innerShade(ctx, p, k, 0.5, 5, 0.08);
    ctx.restore();
    p();
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k);
    ctx.stroke();
    return p;
  };
  const bone = (p0, c, p1, w0, w1) => {
    const R = ribbon([[p0[0], p0[1], w0], [(p0[0] + 2 * c[0] + p1[0]) / 4, (p0[1] + 2 * c[1] + p1[1]) / 4, (w0 + w1) / 2], [p1[0], p1[1], w1]], 8);
    smooth(ctx, R.outline);
    ctx.fillStyle = lin(ctx, p0[0], p0[1], p1[0], p1[1], [[0, Sc], [1, dk]]);
    ctx.fill();
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k) * 0.8;
    ctx.stroke();
  };
  for (const s of [-1, 1]) {
    const P = (x, y) => [s * k * x, k * y];
    const sh = P(0.3, 0.12), wr = P(0.6, -0.58);
    const tips = [P(0.66, -0.98), P(0.98, -0.62), P(1.02, -0.15), P(0.92, 0.3)];
    const bends = [P(0.62, -0.8), P(0.82, -0.68), P(0.86, -0.38), P(0.8, -0.05)];
    const root = P(0.42, 0.42);
    const panels = [];
    for (let i = 0; i < tips.length; i++) {
      const a0 = tips[i], a1 = i + 1 < tips.length ? tips[i + 1] : root, last = i + 1 >= tips.length;
      const sag = [(a0[0] + a1[0]) / 2 + (wr[0] - (a0[0] + a1[0]) / 2) * 0.2, (a0[1] + a1[1]) / 2 + (wr[1] - (a0[1] + a1[1]) / 2) * 0.2];
      panels.push(() => {
        ctx.beginPath();
        ctx.moveTo(...wr);
        ctx.quadraticCurveTo(...bends[i], ...a0);
        ctx.quadraticCurveTo(...sag, ...a1);
        if (last) {
          ctx.lineTo(...sh);
          ctx.closePath();
        } else {
          ctx.quadraticCurveTo(...bends[i + 1], ...wr);
          ctx.closePath();
        }
      });
    }
    shadowOn2(ctx, k, 1);
    ctx.fillStyle = W;
    for (const f of panels) {
      f();
      ctx.fill();
    }
    shadowOff2(ctx);
    panels.forEach((f) => {
      f();
      const g = ctx.createRadialGradient(wr[0], wr[1], k * 0.05, wr[0], wr[1], k * 0.75);
      g.addColorStop(0, mix(W, "#000000", 0.4));
      g.addColorStop(0.5, W);
      g.addColorStop(1, mix(W, "#ffffff", 0.15));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      f();
      ctx.clip();
      innerShade(ctx, f, k, 0.3, 3, 0.05);
      ctx.restore();
      f();
      ctx.strokeStyle = INK4;
      ctx.lineWidth = OUT(k) * 0.9;
      ctx.stroke();
    });
    bone(sh, [(sh[0] + wr[0]) / 2 + s * k * 0.08, (sh[1] + wr[1]) / 2], wr, k * 0.05, k * 0.03);
    tips.forEach((t, i) => bone(wr, bends[i], t, k * 0.022, k * 6e-3));
    circle2(ctx, wr[0], wr[1], k * 0.03);
    fillStroke(ctx, lit2(ctx, wr[0], wr[1], k * 0.03, Sc, 0.4), INK4, OUT(k) * 0.7);
    taper(ctx, wr, P(0.57, -0.66), P(0.55, -0.72), P(0.5, -0.76), k * 0.03, k * 4e-3, 8);
    fillStroke(ctx, horn2, INK4, OUT(k) * 0.6);
  }
  const body = S3(k, [[-0.2, -0.05], [0.2, -0.05], [0.4, 0.15], [0.5, 0.45], [0.52, 1.05], [-0.52, 1.05], [-0.5, 0.45], [-0.4, 0.15]]);
  shaded(body, Sc, [-0.1, 0.2], [-0.55, -0.05, 0.55, 1.05], 0.04);
  ctx.save();
  smooth(ctx, body);
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    const y = k * (0.05 + i * 0.1), w = k * (0.17 - Math.abs(i - 3) * 6e-3);
    ctx.beginPath();
    ctx.moveTo(-w, y);
    ctx.quadraticCurveTo(0, y + k * 0.035, w, y);
    ctx.lineTo(w * 0.95, y + k * 0.085);
    ctx.quadraticCurveTo(0, y + k * 0.12, -w * 0.95, y + k * 0.085);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, y, 0, y + k * 0.1, [[0, mix(belly, "#ffffff", 0.2)], [1, mix(belly, "#000000", 0.3)]]);
    ctx.fill();
    ctx.strokeStyle = rgba(mix(belly, "#000000", 0.6), 0.7);
    ctx.lineWidth = OUT(k) * 0.6;
    ctx.stroke();
  }
  ctx.restore();
  for (const s of [-1, 1]) {
    const leg = S3(k, [[s * 0.28, 0.2], [s * 0.5, 0.25], [s * 0.54, 0.45], [s * 0.48, 0.66], [s * 0.46, 0.82], [s * 0.3, 0.82], [s * 0.32, 0.62], [s * 0.26, 0.42]]);
    shaded(leg, Sc, [s * 0.38, 0.3], [s > 0 ? 0.25 : -0.56, 0.2, s > 0 ? 0.56 : -0.25, 0.85], 0.035);
    for (let i = 0; i < 4; i++) {
      const x = s * k * (0.3 + i * 0.055), y = k * 0.83;
      ell(ctx, x, y, k * 0.032, k * 0.028);
      fillStroke(ctx, lit2(ctx, x, y, k * 0.03, Sc, 0.3), INK4, OUT(k) * 0.6);
      taper(ctx, [x - k * 0.012, y + k * 0.015], [x - k * 6e-3, y + k * 0.05], [x + k * 4e-3, y + k * 0.075], [x + k * 0.018, y + k * 0.085], k * 0.026, k * 3e-3, 8);
      fillStroke(ctx, lin(ctx, x, y, x, y + k * 0.09, [[0, horn2], [1, mix(horn2, "#000000", 0.45)]]), INK4, OUT(k) * 0.5);
    }
  }
  const neck2 = S3(k, [[-0.11, -0.42], [0.11, -0.42], [0.15, -0.2], [0.21, 0.02], [0.26, 0.2], [-0.26, 0.2], [-0.21, 0.02], [-0.15, -0.2]]);
  shaded(neck2, Sc, [-0.05, -0.2], [-0.3, -0.45, 0.3, 0.2], 0.035);
  ctx.save();
  smooth(ctx, neck2);
  ctx.clip();
  for (let i = 0; i < 6; i++) {
    const y = k * (-0.36 + i * 0.09), w = k * (0.07 + i * 0.012);
    ctx.beginPath();
    ctx.moveTo(-w, y);
    ctx.quadraticCurveTo(0, y + k * 0.03, w, y);
    ctx.lineTo(w, y + k * 0.075);
    ctx.quadraticCurveTo(0, y + k * 0.105, -w, y + k * 0.075);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, y, 0, y + k * 0.09, [[0, mix(belly, "#ffffff", 0.2)], [1, mix(belly, "#000000", 0.3)]]);
    ctx.fill();
    ctx.strokeStyle = rgba(mix(belly, "#000000", 0.6), 0.7);
    ctx.lineWidth = OUT(k) * 0.6;
    ctx.stroke();
  }
  ctx.restore();
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const y = k * (-0.3 + i * 0.12), x = s * k * (0.14 + i * 0.03);
    poly(ctx, [[x, y - k * 0.03], [x + s * k * 0.07, y - k * 0.01], [x, y + k * 0.03]]);
    fillStroke(ctx, lin(ctx, x, y, x + s * k * 0.07, y, [[0, mix(horn2, "#000000", 0.3)], [1, horn2]]), INK4, OUT(k) * 0.6);
  }
  ctx.save();
  ctx.translate(0, -k * 0.47);
  ctx.scale(1.15, 1.15);
  for (const s of [-1, 1]) {
    const hp2 = [[s * k * 0.12, -k * 0.12], [s * k * 0.22, -k * 0.3], [s * k * 0.32, -k * 0.38], [s * k * 0.4, -k * 0.5]];
    taper(ctx, ...hp2, k * 0.075, k * 6e-3, 16);
    ctx.fillStyle = lin(ctx, hp2[0][0], hp2[0][1], hp2[3][0], hp2[3][1], [[0, mix(horn2, "#000000", 0.4)], [0.6, horn2], [1, mix(horn2, "#ffffff", 0.35)]]);
    ctx.fill();
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k) * 0.8;
    ctx.stroke();
    const fr = [[s * 0.17, -0.02], [s * 0.32, -0.12], [s * 0.36, 0], [s * 0.34, 0.1], [s * 0.18, 0.12]];
    ctx.beginPath();
    ctx.moveTo(fr[0][0] * k, fr[0][1] * k);
    for (const q of fr.slice(1)) ctx.lineTo(q[0] * k, q[1] * k);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, s * k * 0.17, 0, s * k * 0.36, 0, [[0, mix(W, "#000000", 0.35)], [1, mix(W, "#ffffff", 0.1)]]);
    ctx.fill();
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k) * 0.7;
    ctx.stroke();
    ctx.strokeStyle = horn2;
    ctx.lineWidth = k * 0.012;
    ctx.lineCap = "round";
    for (const q of fr.slice(1, 4)) line2(ctx, s * k * 0.18, k * 0.02, q[0] * k, q[1] * k);
  }
  const head = S3(k, sym2([0, -0.2], [[0.12, -0.19], [0.2, -0.12], [0.22, -0.02], [0.2, 0.08], [0.14, 0.17], [0.1, 0.28], [0.08, 0.36]], [0, 0.38]));
  const hp = shaded(head, Sc, [-0.05, -0.1], [-0.25, -0.2, 0.25, 0.4], 0.03);
  ctx.save();
  hp();
  ctx.clip();
  ctx.fillStyle = lin(ctx, 0, k * 0.1, 0, k * 0.38, [[0, rgba(belly, 0)], [1, rgba(belly, 0.45)]]);
  ctx.fillRect(-k * 0.12, k * 0.12, k * 0.24, k * 0.3);
  spot(ctx, -k * 0.02, k * 0.15, k * 0.03, k * 0.12, "#ffffff", 0.25);
  ctx.restore();
  for (const s of [-1, 1]) {
    glow(ctx, s * k * 0.12, -k * 0.02, k * 0.1, L.eyes, 0.55);
    almondEye(ctx, k, s * k * 0.115, -k * 0.015, s, L.eyes, { w: 0.05, tilt: 0.38, slit: true });
    ctx.beginPath();
    ctx.moveTo(s * k * 0.03, -k * 0.06);
    ctx.quadraticCurveTo(s * k * 0.13, -k * 0.12, s * k * 0.23, -k * 0.06);
    ctx.lineTo(s * k * 0.2, -k * 0.03);
    ctx.quadraticCurveTo(s * k * 0.12, -k * 0.075, s * k * 0.05, -k * 0.035);
    ctx.closePath();
    fillStroke(ctx, lin(ctx, 0, -k * 0.12, 0, -k * 0.03, [[0, mix(Sc, "#ffffff", 0.15)], [1, dk]]), INK4, OUT(k) * 0.7);
    ell(ctx, s * k * 0.04, k * 0.335, k * 0.022, k * 0.012, s * 0.5);
    ctx.fillStyle = "#0a0604";
    ctx.fill();
    glow(ctx, s * k * 0.04, k * 0.34, k * 0.03, "#ff9a40", 0.25);
  }
  ctx.strokeStyle = "rgba(12,6,4,0.9)";
  ctx.lineWidth = k * 0.01;
  ctx.beginPath();
  ctx.moveTo(-k * 0.16, k * 0.13);
  ctx.quadraticCurveTo(-k * 0.1, k * 0.3, 0, k * 0.37);
  ctx.quadraticCurveTo(k * 0.1, k * 0.3, k * 0.16, k * 0.13);
  ctx.stroke();
  for (const s of [-1, 1]) for (const [x, y, l] of [[0.15, 0.15, 0.06], [0.12, 0.22, 0.045], [0.08, 0.29, 0.035]]) {
    poly(ctx, [[s * k * x, k * y], [s * k * (x - 0.025), k * (y + 8e-3)], [s * k * (x - 8e-3), k * (y + l)]]);
    fillStroke(ctx, "#f6f1e4", INK4, OUT(k) * 0.5);
  }
  ctx.restore();
}
function portraitSpider(ctx, k, L, rng0) {
  const rng = mulberry32(rng0() * 1e9 | 0);
  const col = L.body, dark = mix(col, "#000000", 0.45), light = mix(col, "#ffffff", 0.3);
  ctx.lineCap = "round";
  const ab = () => {
    ctx.beginPath();
    ctx.ellipse(0, -k * 0.28, k * 0.48, k * 0.38, 0, 0, TAU);
  };
  shadowOn2(ctx, k, 0.8);
  ab();
  ctx.fillStyle = col;
  ctx.fill();
  shadowOff2(ctx);
  ab();
  ctx.fillStyle = lit2(ctx, -k * 0.15, -k * 0.45, k * 0.6, col, 0.25);
  ctx.fill();
  ctx.save();
  ab();
  ctx.clip();
  furTex(ctx, k, rng, 380, [-0.5, -0.66, 0.5, 0.1], (x, y) => [x, y + 0.3], col, 0.03, 0.3);
  if (L.pattern === "spots") {
    ctx.fillStyle = "#b02020";
    for (const [x, y] of [[-0.18, -0.4], [0.18, -0.4], [0, -0.5], [-0.28, -0.22], [0.28, -0.22]]) {
      circle2(ctx, x * k, y * k, k * 0.035);
      ctx.fill();
    }
  }
  innerShade(ctx, ab, k, 0.5, 5, 0.09);
  ctx.restore();
  ab();
  ctx.strokeStyle = INK4;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  const seg = (p, q, w0, w1) => {
    const R = ribbon([[p[0], p[1], w0], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (w0 + w1) / 2 * 1.1], [q[0], q[1], w1]], 6);
    smooth(ctx, R.outline);
    ctx.fillStyle = lin(ctx, p[0], p[1], q[0], q[1], [[0, light], [1, dark]]);
    ctx.fill();
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k) * 0.8;
    ctx.stroke();
    ctx.strokeStyle = rgba(light, 0.45);
    ctx.lineWidth = Math.max(0.5, k * 4e-3);
    for (let j = 1; j < 7; j++) {
      const t = j / 7, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
      line2(ctx, x, y, x + (rng() - 0.5) * k * 0.04, y - k * 0.025);
    }
  };
  for (const s of [-1, 1]) for (let i = 3; i >= 0; i--) {
    const hip = [s * k * (0.12 + i * 0.02), k * (0.02 + i * 0.05)];
    const knee = [s * k * (0.3 + i * 0.15), -k * (0.44 - i * 0.07)];
    const foot = [s * k * (0.46 + i * 0.16), k * (0.66 - i * 0.07)];
    seg(hip, knee, k * 0.05, k * 0.04);
    seg(knee, foot, k * 0.035, k * 0.012);
    circle2(ctx, knee[0], knee[1], k * 0.04);
    fillStroke(ctx, lit2(ctx, knee[0] - k * 0.01, knee[1] - k * 0.01, k * 0.04, col, 0.4), INK4, OUT(k) * 0.7);
  }
  const head = () => {
    ctx.beginPath();
    ctx.ellipse(0, k * 0.08, k * 0.26, k * 0.24, 0, 0, TAU);
  };
  shadowOn2(ctx, k, 0.6);
  head();
  ctx.fillStyle = col;
  ctx.fill();
  shadowOff2(ctx);
  head();
  ctx.fillStyle = lit2(ctx, -k * 0.08, -k * 0.02, k * 0.3, col, 0.3);
  ctx.fill();
  ctx.save();
  head();
  ctx.clip();
  furTex(ctx, k, rng, 160, [-0.26, -0.16, 0.26, 0.32], (x, y) => [x, y + 0.2], col, 0.02, 0.3);
  innerShade(ctx, head, k, 0.45, 4, 0.06);
  ctx.restore();
  head();
  ctx.strokeStyle = INK4;
  ctx.lineWidth = OUT(k);
  ctx.stroke();
  for (const [x, y, r] of [[-0.07, 0.02, 0.05], [0.07, 0.02, 0.05], [-0.17, -0.02, 0.028], [0.17, -0.02, 0.028], [-0.035, -0.08, 0.025], [0.035, -0.08, 0.025], [-0.13, -0.09, 0.02], [0.13, -0.09, 0.02]]) {
    glow(ctx, x * k, y * k, r * k * 2.2, L.eyes, 0.5);
    circle2(ctx, x * k, y * k, r * k);
    ctx.fillStyle = lit2(ctx, x * k - r * k * 0.3, y * k - r * k * 0.3, r * k, "#1a0a0a", 0.6);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.8)";
    ctx.lineWidth = OUT(k) * 0.5;
    ctx.stroke();
    circle2(ctx, x * k - r * k * 0.35, y * k - r * k * 0.35, r * k * 0.28);
    ctx.fillStyle = rgba(mix(L.eyes, "#ffffff", 0.5), 0.9);
    ctx.fill();
  }
  for (const s of [-1, 1]) {
    const ch = S3(k, [[s * 0.02, 0.18], [s * 0.11, 0.17], [s * 0.12, 0.3], [s * 0.06, 0.38], [s * 0.02, 0.34]]);
    smooth(ctx, ch);
    ctx.fillStyle = lin(ctx, 0, k * 0.17, 0, k * 0.38, [[0, col], [1, dark]]);
    ctx.fill();
    ctx.strokeStyle = INK4;
    ctx.lineWidth = OUT(k) * 0.8;
    ctx.stroke();
    taper(ctx, [s * k * 0.06, k * 0.37], [s * k * 0.07, k * 0.42], [s * k * 0.05, k * 0.46], [s * k * 0.02, k * 0.48], k * 0.03, k * 4e-3, 8);
    fillStroke(ctx, "#0c0a08", INK4, OUT(k) * 0.5);
    seg([s * k * 0.17, k * 0.2], [s * k * 0.22, k * 0.36], k * 0.03, k * 0.02);
  }
}

// src/tokens/render.js
function topHumanoid(ctx, k, L, rng, skeleton = false) {
  topPerson(ctx, k, L, rng, skeleton, () => topHead(ctx, k, L, skeleton ? L.bone : L.skin, skeleton, rng));
}
function eyesPair(ctx, k, cx, cy, spread, color, expr, glowing = false) {
  for (const s of [-1, 1]) {
    const x = cx + s * spread, y = cy;
    if (glowing) {
      glow(ctx, x, y, k * 0.08, color, 0.7);
      ell(ctx, x, y, k * 0.045, k * 0.025);
      ctx.fillStyle = color;
      ctx.fill();
      continue;
    }
    ell(ctx, x, y, k * 0.065, k * 0.035);
    ctx.fillStyle = "#f4f0ea";
    ctx.fill();
    ctx.save();
    ell(ctx, x, y, k * 0.065, k * 0.035);
    ctx.clip();
    circle2(ctx, x, y, k * 0.03);
    ctx.fillStyle = color;
    ctx.fill();
    circle2(ctx, x, y, k * 0.014);
    ctx.fillStyle = "#111";
    ctx.fill();
    circle2(ctx, x - k * 0.01, y - k * 0.012, k * 7e-3);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(30,20,15,0.8)";
    ctx.lineWidth = Math.max(1, k * 0.012);
    ctx.beginPath();
    ctx.ellipse(x, y, k * 0.065, k * 0.035, 0, Math.PI, TAU);
    ctx.stroke();
  }
}
function topOoze(ctx, k, L, rng, portrait = false) {
  const col = L.body;
  const pts2 = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU;
    const r = k * (0.72 + rand(rng, -0.08, 0.08));
    pts2.push([Math.cos(a) * r, Math.sin(a) * r * (portrait ? 0.85 : 1) + (portrait ? k * 0.12 : 0)]);
  }
  const path = () => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p = pts2[i], q = pts2[(i + 1) % n];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      if (!i) {
        const l = pts2[n - 1];
        ctx.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2);
      }
      ctx.quadraticCurveTo(p[0], p[1], mx, my);
    }
    ctx.closePath();
  };
  shadowOn2(ctx, k, 1);
  path();
  ctx.fillStyle = rgba(col, 0.85);
  ctx.fill();
  shadowOff2(ctx);
  path();
  ctx.fillStyle = lit2(ctx, 0, 0, k * 0.75, col, 0.35);
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = rgba(shade(col, -0.4).startsWith("rgb") ? "#000000" : col, 0.35);
  ctx.lineWidth = OUT(k) * 1.5;
  path();
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const x = rand(rng, -0.45, 0.45) * k, y = rand(rng, -0.45, 0.45) * k, r = rand(rng, 0.03, 0.09) * k;
    circle2(ctx, x, y, r);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = OUT(k);
    ctx.stroke();
    circle2(ctx, x - r * 0.3, y - r * 0.3, r * 0.25);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fill();
  }
  ell(ctx, -k * 0.25, -k * 0.3, k * 0.2, k * 0.08, -0.6);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fill();
  if (portrait) eyesPair(ctx, k, 0, -k * 0.05, k * 0.11, L.eyes || "#f0f0f0", "neutral");
}
var ELEM_PAL = {
  fire: ["#5a1204", "#b8300a", "#ff6a12", "#ffb43a", "#fff2b8"],
  water: ["#0b2740", "#1a4f7e", "#2f7fb8", "#78bce6", "#e4f6ff"],
  earth: ["#2a2420", "#4a3f36", "#6a5c4e", "#8a7a68", "#ffb030"],
  air: ["#4f5966", "#7f8b99", "#aeb9c5", "#d8e0e8", "#ffffff"]
};
var polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
function tongueRing(ctx, rng, n, rv, rt, swirl, col, alpha = 1) {
  const step = TAU / n, off = rng() * TAU;
  const tips = Array.from({ length: n }, () => rand(rng, 0.75, 1.15));
  ctx.beginPath();
  for (let j = 0; j < n; j++) {
    const a = off + j * step, rtj = rv + (rt - rv) * tips[j];
    const v0 = polar(a, rv), c1 = polar(a + step * 0.2 + swirl * 0.4, rv + (rtj - rv) * 0.6), tip = polar(a + step * 0.5 + swirl, rtj);
    const c2 = polar(a + step * 0.8 + swirl * 0.3, rv + (rtj - rv) * 0.35), v1 = polar(a + step, rv);
    if (!j) ctx.moveTo(v0[0], v0[1]);
    ctx.quadraticCurveTo(c1[0], c1[1], tip[0], tip[1]);
    ctx.quadraticCurveTo(c2[0], c2[1], v1[0], v1[1]);
  }
  ctx.closePath();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = col;
  ctx.fill();
  ctx.globalAlpha = 1;
}
function flameSil(ctx, rng, cx, cy, w, h, n, col, round = false) {
  const tips = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return h * (0.55 + 0.45 * Math.sin(Math.PI * t)) * rand(rng, 0.8, 1.1);
  });
  ctx.beginPath();
  ctx.moveTo(cx - w, cy);
  ctx.bezierCurveTo(cx - w * 1.05, cy + h * 0.55, cx + w * 1.05, cy + h * 0.55, cx + w, cy);
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1), x = cx - w + 2 * w * t, tip = cy - tips[i];
    const lean = round ? w * 0.18 : w * 0.08 * (t - 0.5);
    const prevX = cx - w + 2 * w * ((i + 0.5) / (n - 1));
    ctx.quadraticCurveTo(Math.min(cx + w, prevX) + lean, cy - tips[i] * (round ? 0.75 : 0.45), x + lean * 2, tip);
    const nx = cx - w + 2 * w * Math.max(0, (i - 0.5) / (n - 1));
    ctx.quadraticCurveTo(x - lean * (round ? 3 : 0.5), cy - tips[i] * (round ? 0.55 : 0.5), nx, cy - h * 0.2 * (i ? 1 : 0));
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}
function topElemental(ctx, k, L, rng, portrait = false) {
  const e = L.element, pal = ELEM_PAL[e] || ELEM_PAL.fire;
  const eyeCol = L.eyes && L.eyes !== "#4a7bb7" ? L.eyes : e === "fire" ? "#fff6c0" : e === "earth" ? "#ffb030" : e === "water" ? "#e8fbff" : "#ffffff";
  if (e === "earth") {
    if (portrait) {
      glow(ctx, 0, k * 0.1, k * 0.9, pal[4], 0.18);
      for (let i = 0; i < 9; i++) {
        const x = rand(rng, -0.85, 0.85) * k, y = k * rand(rng, 0.55, 0.95), r = k * rand(rng, 0.18, 0.3);
        poly(ctx, Array.from({ length: 7 }, (_, j) => {
          const b = j / 7 * TAU;
          return [x + Math.cos(b) * r * rand(rng, 0.75, 1.1), y + Math.sin(b) * r * rand(rng, 0.75, 1.1)];
        }));
        fillStroke(ctx, lit2(ctx, x, y, r, pick(rng, pal.slice(1, 4)), 0.25), "rgba(0,0,0,0.55)", OUT(k));
      }
      const head = Array.from({ length: 9 }, (_, j) => {
        const b = j / 9 * TAU;
        return [Math.cos(b) * k * 0.42 * rand(rng, 0.88, 1.05), -k * 0.1 + Math.sin(b) * k * 0.46 * rand(rng, 0.88, 1.05)];
      });
      shadowOn2(ctx, k, 1);
      poly(ctx, head);
      ctx.fillStyle = pal[2];
      ctx.fill();
      shadowOff2(ctx);
      poly(ctx, head);
      fillStroke(ctx, lit2(ctx, 0, -k * 0.15, k * 0.5, pal[3], 0.2), "rgba(0,0,0,0.6)", OUT(k) * 1.3);
      ctx.strokeStyle = pal[4];
      ctx.lineWidth = k * 0.014;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-k * 0.3, -k * 0.4);
      ctx.lineTo(-k * 0.12, -k * 0.3);
      ctx.lineTo(-k * 0.16, -k * 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(k * 0.34, k * 0.05);
      ctx.lineTo(k * 0.18, k * 0.12);
      ctx.lineTo(k * 0.2, k * 0.28);
      ctx.stroke();
      eyesPair(ctx, k, 0, -k * 0.12, k * 0.15, eyeCol, "angry", true);
      ctx.strokeStyle = rgba(pal[4], 0.8);
      ctx.lineWidth = k * 0.02;
      line2(ctx, -k * 0.12, k * 0.12, k * 0.12, k * 0.12);
      return;
    }
    for (let i = 0; i < 13; i++) {
      const a = rng() * TAU, d = Math.sqrt(rng()) * k * 0.55, r = k * rand(rng, 0.12, 0.24);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      shadowOn2(ctx, k, 0.7);
      poly(ctx, Array.from({ length: 6 }, (_, j) => {
        const b = j / 6 * TAU + rng() * 0.4;
        return [x + Math.cos(b) * r * rand(rng, 0.7, 1.1), y + Math.sin(b) * r * rand(rng, 0.7, 1.1)];
      }));
      ctx.fillStyle = pick(rng, pal.slice(1, 4));
      ctx.fill();
      shadowOff2(ctx);
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = OUT(k);
      ctx.stroke();
    }
    ctx.strokeStyle = pal[4];
    ctx.lineWidth = k * 0.015;
    for (let i = 0; i < 6; i++) {
      const a = rng() * TAU;
      line2(ctx, 0, 0, Math.cos(a) * k * 0.5, Math.sin(a) * k * 0.5);
    }
    return;
  }
  if (e === "air") {
    glow(ctx, 0, 0, k * 0.9, pal[2], 0.35);
    ctx.lineCap = "round";
    for (let arm = 0; arm < 5; arm++) {
      const a0 = arm / 5 * TAU + rng() * 0.3;
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = rgba(pal[2 + i], 0.55 + i * 0.12);
        ctx.lineWidth = k * (0.09 - i * 0.025);
        ctx.beginPath();
        for (let t = 0; t <= 1.001; t += 0.04) {
          const r = k * (0.08 + t * 0.78), a = a0 + t * 2.6 + i * 0.08;
          const [x, y] = polar(a, r);
          t ? ctx.lineTo(x, y * (portrait ? 0.9 : 1)) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    }
    glow(ctx, 0, 0, k * 0.35, "#ffffff", 0.7);
    if (portrait) eyesPair(ctx, k, 0, -k * 0.08, k * 0.13, eyeCol, "angry", true);
    return;
  }
  const water = e === "water";
  if (!portrait) {
    glow(ctx, 0, 0, k * 0.98, pal[2], 0.45);
    tongueRing(ctx, rng, water ? 7 : 11, k * 0.5, k * 0.95, water ? 0.9 : 0.35, pal[1], 0.95);
    tongueRing(ctx, rng, water ? 7 : 10, k * 0.4, k * 0.78, water ? 0.9 : 0.4, pal[2]);
    tongueRing(ctx, rng, water ? 6 : 9, k * 0.3, k * 0.58, water ? 1 : 0.45, pal[3]);
    tongueRing(ctx, rng, 7, k * 0.16, k * 0.36, water ? 1 : 0.5, pal[4], 0.95);
    if (water) {
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = k * 0.02;
      for (let i = 0; i < 4; i++) {
        const a = rng() * TAU;
        ctx.beginPath();
        ctx.arc(0, 0, k * rand(rng, 0.35, 0.75), a, a + 0.9);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#ffe08a";
      for (let i = 0; i < 14; i++) {
        const [x, y] = polar(rng() * TAU, k * rand(rng, 0.6, 0.95));
        circle2(ctx, x, y, k * rand(rng, 8e-3, 0.02));
        ctx.fill();
      }
    }
    glow(ctx, 0, 0, k * 0.3, pal[4], 0.9);
    return;
  }
  glow(ctx, 0, 0, k, pal[2], 0.45);
  const layers = [[0.95, 1.05, pal[1]], [0.78, 0.92, pal[2]], [0.58, 0.75, pal[3]], [0.34, 0.5, pal[4]]];
  layers.forEach(([w, h, c], i) => flameSil(ctx, rng, 0, k * (0.75 - i * 0.04), k * w, k * (1.55 * h), water ? 6 : 5 + i % 2, c, water));
  if (!water) {
    ctx.fillStyle = "#ffe08a";
    for (let i = 0; i < 12; i++) {
      circle2(ctx, rand(rng, -0.8, 0.8) * k, rand(rng, -0.9, 0.2) * k, k * rand(rng, 8e-3, 0.02));
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = k * 0.018;
    for (let i = 0; i < 4; i++) {
      const x = rand(rng, -0.5, 0.5) * k, y = rand(rng, -0.4, 0.5) * k;
      ctx.beginPath();
      ctx.arc(x, y, k * 0.1, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  }
  for (const s of [-1, 1]) {
    ell(ctx, s * k * 0.14, -k * 0.05, k * 0.09, k * 0.05, s * 0.3);
    ctx.fillStyle = rgba(pal[0], 0.85);
    ctx.fill();
  }
  eyesPair(ctx, k, 0, -k * 0.05, k * 0.14, eyeCol, "angry", true);
  ctx.beginPath();
  ctx.moveTo(-k * 0.1, k * 0.16);
  ctx.quadraticCurveTo(0, k * 0.24, k * 0.1, k * 0.16);
  ctx.quadraticCurveTo(0, k * 0.2, -k * 0.1, k * 0.16);
  ctx.fillStyle = rgba(pal[0], 0.85);
  ctx.fill();
}
var TOP = { humanoid: (c, k, L, r) => topHumanoid(c, k, L, r), skeleton: (c, k, L, r) => topHumanoid(c, k, L, r, true), beast: topQuadruped, dragon: topDragon, spider: topSpider, ooze: topOoze, elemental: topElemental, bird: topBird, serpent: topSerpent };
var PORTRAIT = { humanoid: (c, k, L, r) => portraitPerson(c, k, L, r), skeleton: (c, k, L, r) => portraitPerson(c, k, L, r, true), beast: portraitAnimal, dragon: portraitDragon, spider: portraitSpider, ooze: (c, k, L, r) => topOoze(c, k, L, r, true), elemental: (c, k, L, r) => topElemental(c, k, L, r, true), bird: portraitBird, serpent: portraitSerpent };
function tokenPixels(token, base = 512) {
  const sq = SIZES[token.size]?.squares || 1;
  return sq >= 2 ? base * 2 : base;
}
function renderToken(token, env, { px = 512, number = 0, image = null } = {}) {
  const S4 = tokenPixels(token, px);
  const canvas2 = env.createCanvas(S4, S4);
  const ctx = canvas2.getContext("2d");
  const R = S4 / 2;
  const ringW = token.ring === "none" ? 0 : token.ring === "simple" ? R * 0.06 : R * 0.1;
  const inner = R - ringW - (token.ring === "none" ? R * 0.02 : 0);
  const ringCol = token.ringColor || ALLEGIANCE[token.allegiance]?.ring || "#7f8c8d";
  const L = token.look;
  const rng = mulberry32(token.seed || 1);
  ctx.save();
  ctx.translate(R, R);
  const portrait = token.style === "portrait";
  const round = token.ring !== "none" || token.background || portrait && token.art !== "image";
  if (token.background) {
    circle2(ctx, 0, 0, inner);
    const g = ctx.createRadialGradient(0, -inner * 0.3, inner * 0.1, 0, 0, inner);
    g.addColorStop(0, shade(L.bg, portrait ? 0.25 : 0.12));
    g.addColorStop(1, shade(L.bg, portrait ? -0.35 : -0.2));
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.save();
  if (round) {
    circle2(ctx, 0, 0, inner);
    ctx.clip();
  }
  if (token.art === "image" && image) {
    const iw = image.width, ih = image.height;
    const box = round ? inner * 2 : R * 2;
    const fit = (round ? Math.max(box / iw, box / ih) : Math.min(box / iw, box / ih)) * (token.image?.zoom || 1);
    const dx = (token.image?.x || 0) * box, dy = (token.image?.y || 0) * box;
    ctx.drawImage(image, -iw * fit / 2 + dx, -ih * fit / 2 + dy, iw * fit, ih * fit);
  } else {
    const person = token.body === "humanoid" || token.body === "skeleton";
    const k = inner * (person ? portrait || round ? 1.2 : 1.02 : portrait ? 1 : token.body === "beast" ? 1 : 0.95);
    const fn = (portrait ? PORTRAIT : TOP)[token.body] || TOP.humanoid;
    ctx.save();
    if (person) ctx.translate(0, portrait ? inner * 0.1 : round ? inner * 0.06 : inner * 0.12);
    fn(ctx, k, L, rng);
    ctx.restore();
  }
  if (token.background) {
    const vg = ctx.createRadialGradient(0, 0, inner * 0.7, 0, 0, inner);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, `rgba(0,0,0,${portrait || token.art === "image" ? 0.35 : 0.18})`);
    ctx.fillStyle = vg;
    circle2(ctx, 0, 0, inner);
    ctx.fill();
  }
  ctx.restore();
  if (ringW > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, R - 1, 0, TAU);
    ctx.arc(0, 0, inner, 0, TAU, true);
    if (token.ring === "metal") {
      const g = ctx.createLinearGradient(-R, -R, R, R);
      g.addColorStop(0, shade(ringCol, 0.45));
      g.addColorStop(0.3, ringCol);
      g.addColorStop(0.55, shade(ringCol, -0.35));
      g.addColorStop(0.8, shade(ringCol, 0.15));
      g.addColorStop(1, shade(ringCol, -0.45));
      ctx.fillStyle = g;
    } else ctx.fillStyle = ringCol;
    ctx.fill("evenodd");
    ctx.strokeStyle = "rgba(0,0,0,0.65)";
    ctx.lineWidth = Math.max(1, R * 0.012);
    circle2(ctx, 0, 0, R - 1.5);
    ctx.stroke();
    circle2(ctx, 0, 0, inner);
    ctx.stroke();
    if (token.ring === "metal") {
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = Math.max(1, R * 0.01);
      ctx.beginPath();
      ctx.arc(0, 0, R - ringW * 0.5, Math.PI * 1.1, Math.PI * 1.6);
      ctx.stroke();
    }
  }
  if (number) {
    const bx = R * 0.66, by = R * 0.66, br = R * 0.2;
    circle2(ctx, bx, by, br);
    ctx.fillStyle = "#15171f";
    ctx.fill();
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = Math.max(2, R * 0.035);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${Math.round(br * (number > 9 ? 1 : 1.25))}px "DejaVu Sans", "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(number), bx, by + br * 0.06);
  }
  ctx.restore();
  return canvas2;
}

// tools/cli.mjs
import { gunzipSync } from "node:zlib";

// src/tokens/rules.js
var BUNDLED = [
  { key: "srd-2024", name: "SRD 5.2 (2024 rules)", short: "SRD 5.2", file: "srd-2024.json" },
  { key: "srd-2014", name: "SRD 5.1 (2014 rules)", short: "SRD 5.1", file: "srd-2014.json" }
];
var signed = (n) => n >= 0 ? `+${n}` : `\u2212${Math.abs(n)}`;
var title = (s) => String(s || "").replace(/(^|[\s(\/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
function chips(text, { bare = false } = {}) {
  let s = String(text || "").replace(/[_*]+/g, "").replace(/−/g, "-").replace(/\s+\n/g, "\n").trim();
  s = s.replace(/\(\s*(\d+d\d+)\s*(?:([+-])\s*(\d+))?\s*\)/gi, (m, d, sign, n) => `[${d.toLowerCase()}${sign ? sign + n : ""}]`);
  s = s.replace(/(Attack(?: Roll)?:)\s*([+-]\d+)/g, (m, a, b) => `${a} [1d20${b}]`);
  s = s.replace(/(^|[\s,(])([+-]\d+) to hit/g, (m, pre, b) => `${pre}[1d20${b}] to hit`);
  if (bare) s = s.replace(/(^|[^\[\w+])(\d+d\d+(?:\s*[+-]\s*\d+)?)(?![\]\w])/gi, (m, pre, d) => `${pre}[${d.replace(/\s+/g, "").toLowerCase()}]`);
  return s;
}
var PRESET_WORDS = [
  // creatures first ("Goblin Warrior" is a goblin, "Giant Spider" a spider)
  [/goblin|hobgoblin|bugbear|kobold/, "goblin"],
  [/\borcs?\b|ogre|troll|gnoll/, "orc"],
  [/dragon|wyrmling|drake|wyvern/, "young_dragon"],
  [/spider|scorpion|beetle|insect|centipede|\bants?\b|wasp/, "giant_spider"],
  [/ooze|jelly|pudding|cube|slime|blob/, "ooze"],
  [/mephit/, "mephit"],
  [/elemental|genie|djinni|efreeti|salamander/, "fire_elemental"],
  [/skeleton|lich|bone|wight|wraith|specter|spectre|ghost|banshee|mummy|vampire/, "skeleton"],
  [/zombie|ghoul|ghast/, "zombie"],
  [/wolf|hound|dog|jackal|worg|hyena/, "wolf"],
  [/bear\b|owlbear/, "bear"],
  [/tiger|lion|panther|leopard|jaguar|cheetah|lynx|\bcat\b|sabre|saber|smilodon|displacer/, "tiger"],
  [/boar|\bpig\b|\bhog\b|rat\b|mouse|weasel|badger/, "giant_rat"],
  [/(?<!sea)horse|pony|mule|donkey|camel|pegasus|unicorn|nightmare/, "horse"],
  [/\bapes?\b|baboon|gorilla|yeti/, "ape"],
  [/deer|\belk\b|stag|moose|goat|antelope|\bram\b/, "elk"],
  [/eagle|hawk|owl\b|raven|vulture|griffon|harpy|\broc\b|bird|\bbat\b/, "giant_eagle"],
  [/snake|serpent|naga|viper|python|crocodile|lizard/, "snake"],
  [/devil|demon|\bimp\b|fiend|tiefling|cambion|succubus|incubus/, "tiefling"],
  [/\belf\b|\belves\b|drow/, "elf_archer"],
  [/dwarf|duergar/, "dwarf"],
  // then people by trade
  [/cultist|fanatic|acolyte/, "cultist"],
  [/priest|cleric|druid/, "priest"],
  [/mage|wizard|sorcerer|warlock|apprentice/, "mage"],
  [/guard|watch/, "guard"],
  [/knight|paladin|champion|gladiator|veteran|warrior|soldier|captain|sentinel/, "knight"],
  [/bandit|thug|pirate|brigand|spy|assassin|scout|tough|archer/, "bandit"],
  [/noble|aristocrat/, "noble"],
  [/merchant|commoner|peasant/, "merchant"]
];
var TYPE_PRESET = {
  humanoid: "bandit",
  beast: "wolf",
  dragon: "young_dragon",
  undead: "skeleton",
  elemental: "fire_elemental",
  monstrosity: "bear",
  fiend: "tiefling",
  celestial: "priest",
  construct: "knight",
  giant: "orc",
  fey: "elf_archer",
  ooze: "ooze",
  plant: "ooze",
  aberration: "ooze"
};
var DRAGON_COLOURS = { red: "#a1261d", blue: "#2a5aa8", green: "#2f7a3a", black: "#2a2a2e", white: "#d8dde4", gold: "#c9a227", silver: "#aab4bf", bronze: "#9a6a2a", brass: "#b8903a", copper: "#b0643a" };
function lookFor(m) {
  const n = String(m.name).toLowerCase();
  let preset = null;
  for (const [re, p] of PRESET_WORDS) if (re.test(n)) {
    preset = p;
    break;
  }
  if (!preset) preset = TYPE_PRESET[m.type] || "bandit";
  const look = {};
  if (preset === "young_dragon") {
    for (const [c, hex] of Object.entries(DRAGON_COLOURS)) if (n.includes(c)) {
      look.scales = hex;
      look.wings = hex;
    }
  }
  if (preset === "fire_elemental") look.element = guessElement(n);
  if (preset === "tiger") {
    if (/lion/.test(n)) Object.assign(look, { pattern: "mane", fur: "#c99a52" });
    else if (/leopard|jaguar|cheetah/.test(n)) Object.assign(look, { pattern: "spots", fur: "#d0a050" });
    else if (/panther|displacer/.test(n)) Object.assign(look, { pattern: "plain", fur: "#26232a" });
    else if (/\bcat\b|lynx/.test(n)) Object.assign(look, { pattern: "stripes", fur: "#9a8a76" });
  }
  if (/polar|winter|white|arctic|frost/.test(n) && ["wolf", "bear", "tiger"].includes(preset)) look.fur = "#e6e6ea";
  if (/black bear|shadow|dire/.test(n) && ["wolf", "bear"].includes(preset)) look.fur = preset === "bear" ? "#221c1a" : "#3a3634";
  if (m.type === "construct") Object.assign(look, { skin: "#8d939b", armor: "plate", headgear: "helmet" });
  if (m.type === "celestial") Object.assign(look, { skin: "#f2d8b0", headgear: "circlet", outfit: "#e8e0c8", trim: "#d9b44a" });
  if (m.type === "plant") look.body = "#4f7a35";
  if (m.type === "aberration") look.body = "#6a3a8a";
  if (["wolf", "bear", "tiger", "giant_rat", "ape", "horse", "elk"].includes(preset)) {
    const g = guessBeast(n);
    look.beastType = g !== "wolf" ? g : { bear: "bear", tiger: "cat", giant_rat: "rat", ape: "ape", horse: "horse", elk: "deer" }[preset] || "wolf";
  }
  return { preset, look, body: guessBody(`${m.type} ${n}`) };
}
var SIZES2 = /* @__PURE__ */ new Set(["tiny", "small", "medium", "large", "huge", "gargantuan"]);
function monsterSheet(m) {
  const stats = { hp: m.hp, maxHp: m.hp, ac: m.ac, cr: m.cr, speed: m.speed.walk || 0, ...m.abilities };
  for (const k of ["fly", "swim", "climb", "burrow"]) if (m.speed[k]) stats[k] = m.speed[k];
  for (const [a, v] of Object.entries(m.saves || {})) stats[`${a}Save`] = v;
  const crN = crNumber(m.cr);
  if (Number.isFinite(crN)) stats.prof = crN < 5 ? 2 : crN < 9 ? 3 : crN < 13 ? 4 : crN < 17 ? 5 : crN < 21 ? 6 : crN < 25 ? 7 : crN < 29 ? 8 : 9;
  const info = {
    species: `${title(m.type)}${m.size ? ` (${title(m.size)})` : ""}`,
    alignment: title(m.alignment),
    senses: m.senses,
    languages: m.languages,
    skills: m.skills,
    resistance: m.resist,
    immunity: m.immune,
    vulnerable: m.vuln,
    conditionImmunity: m.condImmune,
    savingThrows: Object.entries(m.saves || {}).map(([a, v]) => `${title(a)} ${signed(v)}`).join(", ")
  };
  for (const k of Object.keys(info)) if (!info[k]) delete info[k];
  const L = (arr) => (arr || []).map(([name, desc]) => ({ name, description: chips(desc) }));
  const lists = { traits: L(m.traits), actions: L(m.actions), bonusActions: L(m.bonus), reactions: L(m.reactions), legendary: L(m.legendary) };
  for (const k of Object.keys(lists)) if (!lists[k].length) delete lists[k];
  const notes = [m.acNote && `AC ${m.ac} (${m.acNote})`, m.hitDice && `HP ${m.hp} (${m.hitDice})`, m.speed.hover && "Hovers", `From ${m.bookName || m.book}`].filter(Boolean).join(" \xB7 ");
  return { name: m.name, size: SIZES2.has(m.size) ? m.size : "medium", stats, info, lists, notes };
}
function monsterToken(m) {
  const { preset, look } = lookFor(m);
  return { ...monsterSheet(m), preset, look, allegiance: "enemy", monster: m.name, book: m.book, pending: null };
}
var squash = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
function findMonster(monsters, name) {
  const want = squash(name);
  return monsters.find((m) => squash(m.name) === want) || monsters.find((m) => squash(m.name).startsWith(want)) || monsters.find((m) => squash(m.name).includes(want)) || null;
}
function applyMonster(token, m, { look = true, size = true } = {}) {
  const sh = monsterSheet(m);
  const out2 = { ...token, stats: { ...sh.stats, ...token.stats }, info: { ...sh.info, ...token.info }, lists: { ...sh.lists, ...token.lists } };
  if (size) out2.size = sh.size;
  if (look) {
    const l = lookFor(m);
    out2.preset = l.preset;
    out2.body = "";
    out2.look = { ...l.look };
  }
  if (!token.notes) out2.notes = sh.notes;
  out2.monster = m.name;
  out2.book = m.book;
  out2.pending = null;
  return out2;
}

// tools/cli.mjs
import { fileURLToPath as fileURLToPath2 } from "node:url";

// tools/photos-node.mjs
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
var REMOTE = "https://raw.githubusercontent.com/runemaster888-hue/battle-maps/main/public/textures/";
function nodeTexturePack(loadImage2) {
  return async () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const dirs = [process.env.BATTLEMAP_TEXTURES, join(here, "../textures"), join(here, "../public/textures"), join(here, "../../public/textures"), "public/textures"].filter(Boolean);
    const out2 = /* @__PURE__ */ new Map();
    const dir = dirs.find((d) => existsSync(join(d, "textures.json")));
    if (dir) {
      const man = JSON.parse(readFileSync(join(dir, "textures.json"), "utf8"));
      for (const [mat, e] of Object.entries(man)) {
        try {
          out2.set(mat, { ...e, img: await loadImage2(readFileSync(join(dir, e.file))), cells: +e.cells || 2 });
        } catch {
        }
      }
      return out2;
    }
    if (process.env.BATTLEMAP_TEXTURES === "none") return out2;
    try {
      const man = await (await fetch(REMOTE + "textures.json", { signal: AbortSignal.timeout(15e3) })).json();
      await Promise.all(Object.entries(man).map(async ([mat, e]) => {
        try {
          const buf = Buffer.from(await (await fetch(REMOTE + e.file, { signal: AbortSignal.timeout(3e4) })).arrayBuffer());
          out2.set(mat, { ...e, img: await loadImage2(buf), cells: +e.cells || 2 });
        } catch {
        }
      }));
    } catch {
    }
    return out2;
  };
}

// tools/cli.mjs
function defaultAssetList() {
  const here = dirname2(fileURLToPath2(import.meta.url));
  for (const p of [join2(here, "../references/asset-list.txt.gz"), join2(here, "../references/asset-list.txt"), join2(here, "../skill/battle-maps/references/asset-list.txt.gz"), "asset-list.txt"]) if (existsSync2(p)) return p;
  return null;
}
var rulesCache = {};
function loadRules(book) {
  if (rulesCache[book]) return rulesCache[book];
  const here = dirname2(fileURLToPath2(import.meta.url));
  for (const p of [join2(here, `../references/${book}.json.gz`), join2(here, `../public/content/${book}.json`), join2(here, `../skill/battle-maps/references/${book}.json.gz`)]) {
    if (!existsSync2(p)) continue;
    const buf = readFileSync2(p);
    return rulesCache[book] = JSON.parse(/\.gz$/.test(p) ? gunzipSync(buf).toString("utf8") : buf.toString("utf8"));
  }
  return null;
}
function resolveMonsters(tokens) {
  const notes = [];
  const out2 = tokens.map((t) => {
    if (!t.pending) return t;
    for (const b of t.book ? [t.book] : BUNDLED.map((x) => x.key)) {
      const data = loadRules(b);
      if (!data) {
        if (t.book) notes.push(`warning: ${t.id}: book "${t.book}" isn't included (only ${BUNDLED.map((x) => x.key).join(", ")}); Battle Tokens loads other books online`);
        continue;
      }
      const m = findMonster(data.monsters, t.monster);
      if (m) {
        notes.push(`${t.id}: sheet from ${m.name} (${b})`);
        return normalizeToken(applyMonster(t, m, t.pending));
      }
    }
    if (!t.book || BUNDLED.some((x) => x.key === t.book)) notes.push(`warning: ${t.id}: no monster called "${t.monster}" in ${t.book || "the SRD books"} (node battlemap.mjs monsters ${t.monster.split(/\s+/)[0].toLowerCase()})`);
    return t;
  });
  return { tokens: out2, notes };
}
function builtinRows() {
  const here = dirname2(fileURLToPath2(import.meta.url));
  for (const p of [join2(here, "../references/packs.json"), join2(here, "../public/packs/packs.json"), join2(here, "../skill/battle-maps/references/packs.json")]) {
    if (!existsSync2(p)) continue;
    const rows = [];
    for (const pack of JSON.parse(readFileSync2(p, "utf8"))) for (const rel of pack.files) {
      const path = `${pack.name}/${rel}`;
      rows.push({ path, cat: category(path), key: assetKey(path), name: assetName(path), w: words(path) });
    }
    return rows;
  }
  return [];
}
function readAssetList(path) {
  if (!path) return builtinRows();
  const buf = readFileSync2(path);
  const text = /\.gz$/i.test(path) ? gunzipSync(buf).toString("utf8") : buf.toString("utf8");
  const rows = [];
  for (const raw of text.split(/\r?\n/)) {
    const line3 = raw.trim();
    if (!line3 || line3.startsWith("#")) continue;
    const p = line3.split("	").pop();
    rows.push({ path: p, cat: category(p), key: assetKey(p), name: assetName(p), w: words(p) });
  }
  const own = new Set(rows.map((r) => r.key));
  return [...rows, ...builtinRows().filter((r) => !own.has(r.key))];
}
function nearest(rows, ref, n = 3) {
  const terms = words(assetName(ref)).split(" ").filter((t) => t.length > 1);
  return rows.map((r) => ({ r, score: terms.filter((t) => r.w.includes(t)).length })).filter((x) => x.score).sort((a, b) => b.score - a.score).slice(0, n).map((x) => x.r.name);
}
var [cmd, file, ...rest] = process.argv.slice(2);
var argAll = process.argv.slice(3);
var opt = (name, d) => {
  const i = argAll.indexOf(`--${name}`);
  return i >= 0 ? argAll[i + 1] && !argAll[i + 1].startsWith("--") ? argAll[i + 1] : true : d;
};
if (cmd === "catalog") {
  const line3 = (o) => Object.entries(o).map(([k, v]) => `${k}${v.label ? ` (${v.label})` : ""}`).join(", ");
  console.log("MATERIALS:", line3(MATERIALS));
  console.log("WALLS:", Object.entries(WALLS).map(([k, v]) => `${k}${v.sight ? "" : " [see-through]"}`).join(", "));
  console.log("DOORS:", Object.entries(DOORS).map(([k, v]) => `${k} [${v.fog}]`).join(", "));
  console.log("PROPS:", Object.entries(PROPS).map(([k, v]) => `${k} ${v.w}x${v.h}${v.light ? ` light ${v.light}ft` : ""}${v.sight ? " blocks-sight" : ""}`).join(", "));
  console.log("LIGHTING:", Object.keys(LIGHTING).join(", "));
  process.exit(0);
}
if (cmd === "token-catalog") {
  console.log("PRESETS:", Object.entries(PRESETS).map(([k, p]) => `${k} (${p.body}${p.size ? `, ${p.size}` : ""})`).join(", "));
  console.log("BODIES:", Object.keys(BODIES).join(", "));
  console.log("SIZES:", Object.keys(SIZES).join(", "), "| ALLEGIANCE:", Object.keys(ALLEGIANCE).join(", "), "| style: topdown, portrait | ring: metal, simple, none");
  for (const [b, fields] of Object.entries(LOOK_FIELDS)) console.log(`LOOK ${b}:`, fields.map((f) => CHOICES[f] ? `${f}=${CHOICES[f].join("/")}` : f === "tusks" ? "tusks=true/false" : `${f}=#hex`).join(" "));
  process.exit(0);
}
if (cmd === "assets") {
  const explicit = file && /\.(txt|gz)$/i.test(file) && existsSync2(file);
  const listFile = explicit ? file : defaultAssetList();
  if (!listFile) console.error("(no asset list: searching only the built-in packs; Matt exports asset-list.txt from the editor)");
  const rows = readAssetList(listFile);
  const args = explicit ? rest : [file, ...rest].filter(Boolean);
  const terms = args.filter((r, i) => !r.startsWith("--") && !(args[i - 1] || "").startsWith("--")).map((t) => t.toLowerCase());
  const cat = typeof opt("cat") === "string" ? opt("cat") : "";
  const limit = +opt("limit", 40);
  const hits = rows.filter((r) => (cat ? r.cat === cat : r.cat !== "path") && terms.every((t) => r.w.includes(t))).map((r) => [matchScore(r.name, r.path, terms), r]).sort((a, b) => b[0] - a[0] || a[1].name.length - b[1].name.length || a[1].path.localeCompare(b[1].path)).map((x) => x[1]);
  for (const r of hits.slice(0, limit)) {
    const fp = footprint(r.name);
    console.log(`${r.cat || "?"}	${fp ? `${fp[0]}x${fp[1]}` : "?"}	${r.name}	(${r.path})`);
  }
  console.log(`${hits.length} match${hits.length === 1 ? "" : "es"} of ${rows.length}${hits.length > limit ? ` (showing ${limit}; add words or --limit)` : ""}`);
  process.exit(0);
}
if (cmd === "monsters" || cmd === "monster") {
  const book = typeof opt("book") === "string" ? opt("book") : null;
  const books = book ? [book] : BUNDLED.map((b) => b.key);
  const args = [file, ...rest].filter((r, i, a) => r && !r.startsWith("--") && !(a[i - 1] || "").startsWith("--"));
  if (cmd === "monster") {
    const name = args.join(" ");
    for (const b of books) {
      const data = loadRules(b);
      const m = data && findMonster(data.monsters, name);
      if (m) {
        console.log(JSON.stringify(normalizeToken(monsterToken(m)), null, 2));
        process.exit(0);
      }
    }
    console.error(`No monster "${name}" in ${books.join(", ")}.`);
    process.exit(1);
  }
  const words2 = args.map((w) => w.toLowerCase());
  const type = typeof opt("type") === "string" ? opt("type").toLowerCase() : "";
  const [lo, hi] = typeof opt("cr") === "string" ? opt("cr").split("-").map((v) => crNumber(v)) : [null, null];
  let n = 0;
  for (const b of books) {
    const data = loadRules(b);
    if (!data) {
      console.log(`${b}: not included here`);
      continue;
    }
    const hits = data.monsters.filter((m) => (!type || m.type === type) && (lo == null || crNumber(m.cr) >= lo && crNumber(m.cr) <= (hi ?? lo)) && words2.every((w) => `${m.name} ${m.type}`.toLowerCase().includes(w)));
    console.log(`${b} (${data.name}): ${hits.length}`);
    for (const m of hits.slice(0, 80)) console.log(`  ${m.name} | CR ${m.cr} | ${m.size} ${m.type} | AC ${m.ac} HP ${m.hp}`);
    if (hits.length > 80) console.log(`  \u2026 ${hits.length - 80} more`);
    n += hits.length;
  }
  process.exit(n ? 0 : 1);
}
if (cmd === "forge" && file) {
  const raw = JSON.parse(readFileSync2(file, "utf8"));
  const { pack } = normalizePack(raw?.format === "battlemap/1" ? raw.tokens || [] : raw);
  pack.tokens = resolveMonsters(pack.tokens).tokens;
  const want = rest.find((r) => !r.startsWith("--"));
  const t = want ? pack.tokens.find((x) => x.id === want) : pack.tokens[0];
  if (!t) {
    console.error(`no token${want ? ` "${want}"` : ""}; ids: ${pack.tokens.map((x) => x.id).join(", ")}`);
    process.exit(1);
  }
  console.log(JSON.stringify(toForgeTemplate(t), null, 2));
  process.exit(0);
}
if (cmd === "tokens" && file) {
  const raw = JSON.parse(readFileSync2(file, "utf8"));
  const src = raw?.format === "battlemap/1" ? raw.tokens || [] : raw;
  const { pack, warnings: tw } = normalizePack(src);
  for (const w of tw) console.log("warning:", w);
  const rm = resolveMonsters(pack.tokens);
  pack.tokens = rm.tokens;
  for (const note of rm.notes) {
    console.log(note);
    if (note.startsWith("warning")) tw.push(note);
  }
  if (raw?.format === "battlemap/1") {
    const { map: map2, warnings: warnings2 } = normalize(raw);
    for (const w of warnings2.filter((x) => /token/.test(x))) console.log("warning:", w);
    const ids = new Set(pack.tokens.map((t) => t.id));
    for (const m of map2.markers) console.log(`marker ${m.id} "${m.label}": ${m.token ? `${m.token} x${m.count}${ids.has(m.token) ? "" : " (NOT IN TOKENS)"}` : "no token"}`);
  }
  for (const t of pack.tokens) {
    const lists = Object.entries(t.lists).map(([k, l]) => `${l.length} ${k}`).join(", ");
    const sheet2 = fitMetadata(toForge(t));
    console.log(`${t.id}: ${t.name} | ${t.allegiance} ${t.size} ${t.body} ${t.style}${t.preset ? ` (preset ${t.preset})` : ""} | CR ${t.stats.cr ?? "-"} HP ${t.stats.hp ?? "-"} AC ${t.stats.ac ?? "-"} speed ${t.stats.speed ?? "-"}${["str", "dex", "con", "int", "wis", "cha"].every((a) => t.stats[a] != null) ? "" : " | missing ability scores"} | ${lists || "no actions"}${sheet2.trimmed ? " | WARNING: sheet too big for one Owlbear item, descriptions get shortened" : ""}`);
  }
  let cc;
  try {
    ({ createCanvas: cc } = await import("@napi-rs/canvas"));
  } catch {
    console.error("Rendering needs @napi-rs/canvas.");
    process.exit(3);
  }
  const n = pack.tokens.length, cell = 220, cols = Math.min(n, 6) || 1;
  const sheet = cc(cols * cell, Math.ceil(n / cols) * (cell + 20) || 10);
  const ctx = sheet.getContext("2d");
  ctx.fillStyle = "#2a2d3a";
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  const dir = typeof opt("png-dir") === "string" ? opt("png-dir") : null;
  for (const [i, t] of pack.tokens.entries()) {
    const c = renderToken(t, { createCanvas: cc }, { px: 512 });
    ctx.drawImage(c, i % cols * cell + 10, Math.floor(i / cols) * (cell + 20) + 6, cell - 20, cell - 20);
    ctx.fillStyle = "#fff";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(t.name, i % cols * cell + cell / 2, Math.floor(i / cols) * (cell + 20) + cell + 4);
    if (dir) writeFileSync(`${dir}/${t.id}.png`, await c.encode("png"));
  }
  const outT = typeof opt("out") === "string" ? opt("out") : basename(file).replace(/\.json$/i, "") + "-tokens.png";
  writeFileSync(outT, await sheet.encode("png"));
  console.log(`wrote ${outT}${dir ? ` and ${n} PNGs in ${dir}` : ""}`);
  process.exit(tw.length ? 2 : 0);
}
if (!["check", "render", "uvtt"].includes(cmd) || !file) {
  console.error("usage: node battlemap.mjs check|render|uvtt map.json [--out file] [--ppc 60] [--gm] [--grid]\n       node battlemap.mjs tokens map-or-pack.json [--out sheet.png] [--png-dir dir]\n       node battlemap.mjs catalog | token-catalog");
  process.exit(1);
}
var { map, warnings } = normalize(JSON.parse(readFileSync2(file, "utf8")));
var issues = lintMap(map);
var listPath = typeof opt("assets") === "string" ? opt("assets") : opt("assets") === true ? defaultAssetList() : null;
var refs = [...map.objects.filter((o) => o.asset).map((o) => o.asset), ...[...map.terrain, ...map.rooms].filter((r) => r.texture).map((r) => r.texture), ...map.baseTexture ? [map.baseTexture] : [], ...(map.tokens || []).filter((t) => t.art === "asset").map((t) => t.asset)];
if (refs.length) {
  if (listPath) {
    const rows = readAssetList(listPath);
    const keys = new Set(rows.map((r) => r.key));
    for (const ref of new Set(refs)) if (!keys.has(assetKey(ref))) issues.push(`asset "${ref}" isn't in ${basename(listPath)}${nearest(rows, ref).length ? ` (close: ${nearest(rows, ref).join(", ")})` : ""}`);
  }
  const noSize = map.objects.filter((o) => o.asset && !footprint(o.asset) && o.type === "asset");
  console.log(`assets: ${new Set(refs).size} used${listPath ? "" : " (pass --assets asset-list.txt to check names)"}; previews draw them as labelled boxes${noSize.length ? `; ${noSize.length} without a size in the name use their w/h` : ""}`);
}
for (const w of [...warnings, ...issues]) console.log("warning:", w);
var fog = fogWalls(map);
console.log(`${map.title}: ${map.width}x${map.height} squares | ${map.terrain.length} terrain, ${map.rooms.length} rooms, ${map.walls.length} walls, ${map.doors.length} doors, ${map.objects.length} objects, ${map.lights.length} lights | ${map.areas.length} keys: ${map.areas.map((a) => a.key).join(", ")} | fog: ${fog.length} wall lines, ${fog.reduce((n, l) => n + (l.doors?.length || 0), 0)} doors`);
for (const m of map.markers) {
  const l = markerLoot(m);
  if (l.length) console.log(`loot at ${m.x},${m.y} "${m.label || "Loot"}": ${l.map((x) => x.name).join("; ")}`);
}
for (const t of map.tokens || []) if (t.lists?.inventory?.length) console.log(`loot on ${t.id} (x${map.markers.filter((m) => m.token === t.id).reduce((n, m) => n + m.count, 0)} placed): ${t.lists.inventory.map((x) => x.name).join("; ")}`);
if (cmd === "check") process.exit(warnings.length || issues.length ? 2 : 0);
var createCanvas;
var loadImage;
try {
  ({ createCanvas, loadImage } = await import("@napi-rs/canvas"));
} catch {
  console.error("Rendering needs @napi-rs/canvas: run `npm install @napi-rs/canvas` next to this script (or use preview.py for a quick schematic).");
  process.exit(3);
}
if (cmd === "uvtt") {
  const data = await buildUvtt(map, { createCanvas, loadTexturePack: nodeTexturePack(loadImage) }, async (c) => (await c.encode("png")).toString("base64"));
  const outU = typeof opt("out") === "string" ? opt("out") : basename(file).replace(/(\.battlemap)?\.json$/i, "") + ".dd2vtt";
  writeFileSync(outU, JSON.stringify(data));
  console.log(`wrote ${outU} (${data.line_of_sight.length} walls, ${data.portals.length} doors, ${data.lights.length} lights, ${data.resolution.pixels_per_grid}px per square)`);
  process.exit(0);
}
var ppc = +opt("ppc", 60);
var gm = !!opt("gm", false);
var grid = !!opt("grid", false);
var out = typeof opt("out") === "string" ? opt("out") : basename(file).replace(/(\.battlemap)?\.json$/i, "") + (gm ? "-gm" : "") + ".png";
var canvas = await renderMap(map, { createCanvas, loadTexturePack: nodeTexturePack(loadImage) }, { ppc, gm, grid });
var fmt = out.endsWith(".webp") ? "webp" : out.endsWith(".jpg") ? "jpeg" : "png";
writeFileSync(out, await canvas.encode(fmt, fmt === "png" ? void 0 : 88));
console.log(`wrote ${out} (${canvas.width}x${canvas.height})`);
