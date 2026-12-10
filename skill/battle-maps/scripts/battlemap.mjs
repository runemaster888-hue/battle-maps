// tools/cli.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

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

// src/spec.js
var FORMAT = "battlemap/1";
var LISTS = ["terrain", "rooms", "walls", "doors", "objects", "lights", "areas", "markers", "hazards"];
var PREFIX = { terrain: "t", rooms: "r", walls: "w", doors: "d", objects: "o", lights: "l", areas: "a", markers: "m", hazards: "h" };
var num = (v, d) => typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(+v) ? +v : d;
var pt = (p) => Array.isArray(p) ? [num(p[0], 0), num(p[1], 0)] : p && typeof p === "object" ? [num(p.x, 0), num(p.y, 0)] : null;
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
      el.x = num(el.x, 0);
      el.y = num(el.y, 0);
      el.w = Math.max(0.5, num(el.w ?? el.width, 1));
      el.h = Math.max(0.5, num(el.h ?? el.height, 1));
      delete el.width;
      delete el.height;
      delete el.points;
      delete el.r;
      return null;
    case "circle":
      el.x = num(el.x ?? el.cx, 0);
      el.y = num(el.y ?? el.cy, 0);
      el.r = Math.max(0.25, num(el.r ?? el.radius, 1));
      delete el.cx;
      delete el.cy;
      delete el.radius;
      return null;
    case "ellipse":
      el.x = num(el.x ?? el.cx, 0);
      el.y = num(el.y ?? el.cy, 0);
      el.rx = Math.max(0.25, num(el.rx, 1));
      el.ry = Math.max(0.25, num(el.ry, 1));
      delete el.cx;
      delete el.cy;
      return null;
    case "poly":
      el.points = pts(el.points);
      return el.points.length >= 3 ? null : "poly needs at least 3 points";
    case "path":
      el.points = pts(el.points);
      el.width = Math.max(0.25, num(el.width, 1));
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
    width: Math.round(Math.min(120, Math.max(4, num(src.width, 24)))),
    height: Math.round(Math.min(120, Math.max(4, num(src.height, 18)))),
    scale: src.scale || "5ft",
    seed: num(src.seed, hashStr(String(src.id || src.title || "map")) % 1e9),
    base: MATERIALS[src.base] ? src.base : (src.base && warn(`base: unknown material "${src.base}", using grass`), "grass"),
    lighting: LIGHTING[src.lighting] ? src.lighting : (src.lighting && warn(`lighting: unknown "${src.lighting}", using day`), "day"),
    animate: src.animate !== false
  };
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
  const inB = ([x, y]) => x >= -0.01 && y >= -0.01 && x <= map2.width + 0.01 && y <= map2.height + 0.01;
  for (const o of map2.objects) if (!inB([o.x, o.y])) warn(`objects ${o.id} (${o.type}) at ${o.x},${o.y} is outside the ${map2.width}x${map2.height} map`);
  for (const w of map2.walls) if (!w.points.every(inB)) warn(`walls ${w.id} goes outside the map`);
  for (const r of map2.rooms) if (r.shape === "rect" && !(inB([r.x, r.y]) && inB([r.x + r.w, r.y + r.h]))) warn(`rooms ${r.id} goes outside the map`);
  for (const a of map2.areas) if (!inB([a.x, a.y])) warn(`areas ${a.key} is outside the map`);
  return { map: map2, warnings: warnings2 };
}
function normalizeOne(list, el, warn, where) {
  switch (list) {
    case "terrain": {
      if (!MATERIALS[el.material]) {
        if (el.material) warn(`${where}: unknown material "${el.material}", using dirt`);
        el.material = "dirt";
      }
      if (el.edge && !["rough", "soft", "hard"].includes(el.edge)) delete el.edge;
      if (el.layer && !["over", "under"].includes(el.layer)) delete el.layer;
      return normalizeShape(el);
    }
    case "rooms": {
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
        const a = pt(el.at), w = num(el.width, 1);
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
      if (!PROPS[el.type]) return `unknown object type "${el.type}"`;
      const d = PROPS[el.type];
      el.x = num(el.x, 0);
      el.y = num(el.y, 0);
      if (el.size != null) {
        el.w = el.h = num(el.size, d.w);
        delete el.size;
      }
      el.w = Math.max(0.25, num(el.w, d.w));
      el.h = Math.max(0.25, num(el.h, d.h));
      el.rotation = num(el.rotation, 0);
      if (el.light != null && el.light !== false) el.light = num(el.light, d.light || 30);
      return null;
    }
    case "lights": {
      el.x = num(el.x, 0);
      el.y = num(el.y, 0);
      el.radius = Math.max(5, num(el.radius, 30));
      el.color = typeof el.color === "string" ? el.color : "#ffc070";
      return null;
    }
    case "areas": {
      el.key = String(el.key ?? "").trim() || "?";
      el.label = el.label ? String(el.label) : "";
      el.x = num(el.x, 0);
      el.y = num(el.y, 0);
      return null;
    }
    case "markers": {
      el.label = el.label ? String(el.label) : "";
      el.x = num(el.x, 0);
      el.y = num(el.y, 0);
      if (!MARKER_COLORS[el.color] && !/^#[0-9a-f]{3,8}$/i.test(el.color || "")) el.color = "red";
      el.size = Math.max(0.5, num(el.size, 1));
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
function roughen(poly, seedKey, { amount = 0.35, step = 0.45, weight = null } = {}) {
  const rng = rngFor(seedKey, "rough");
  const dense = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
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
function signedArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}
var roughCache = /* @__PURE__ */ new Map();
function roomPolygon(room, map2) {
  const poly = shapePolygon(room);
  if (!room.rough) return poly;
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
  const out2 = roughen(poly, `${map2.seed}|${room.id}`, { weight });
  roughCache.set(key, out2);
  if (roughCache.size > 200) roughCache.delete(roughCache.keys().next().value);
  return out2;
}
function traceShape(ctx, sh, s, ox = 0, oy = 0, poly = null) {
  ctx.beginPath();
  if (poly) return tracePoly(ctx, poly, s, ox, oy, true);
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
function pointInPoly([x, y], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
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
    const poly = roomPolygon(room, map2);
    for (let i = 0; i < poly.length; i++) segs.push({ a: poly[i], b: poly[(i + 1) % poly.length], material: room.wall, src: room.id });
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
    for (const line2 of lines) {
      const ps = line2.closed ? [...line2.points, line2.points[0]] : line2.points;
      const da = distanceAlong(ps, door.from), db = distanceAlong(ps, door.to);
      if (da == null || db == null) continue;
      (line2.doors ??= []).push({ open: door.open, start: Math.min(da, db), end: Math.max(da, db), id: door.id });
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

// src/textures.js
var cache = /* @__PURE__ */ new Map();
function getTexture(env, material, ppc2, seed) {
  const k = `${material}|${ppc2}|${seed}`;
  if (cache.has(k)) return cache.get(k);
  const cells = MATERIALS[material]?.tile || 4;
  const S = Math.max(8, Math.round(cells * ppc2));
  const canvas2 = env.createCanvas(S, S);
  const ctx = canvas2.getContext("2d");
  const rng = rngFor(seed, "tex", material);
  (BUILDERS[material] || BUILDERS.dirt)(ctx, { S, ppc: ppc2, cells, rng, env });
  cache.set(k, canvas2);
  if (cache.size > 80) cache.delete(cache.keys().next().value);
  return canvas2;
}
function fieldToCtx(ctx, S, fn) {
  const img = ctx.createImageData(S, S);
  const d = img.data;
  for (let y = 0, i = 0; y < S; y++) {
    for (let x = 0; x < S; x++, i += 4) {
      const c = fn(x, y, y * S + x);
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
      d[i + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}
function noiseRamp(ctx, { S, rng }, stops, { cells = 5, octaves = 5, persistence = 0.55, contrast = 1 } = {}) {
  const f = tileField(rng, S, cells, octaves, persistence);
  fieldToCtx(ctx, S, (x, y, i) => ramp(stops, 0.5 + (f[i] - 0.5) * contrast));
  return f;
}
function wrap(S, x, y, r, fn) {
  for (const dx of [0, -S, S]) {
    if (dx && !(dx < 0 && x + r > S || dx > 0 && x - r < 0)) continue;
    for (const dy of [0, -S, S]) {
      if (dy && !(dy < 0 && y + r > S || dy > 0 && y - r < 0)) continue;
      fn(x + dx, y + dy);
    }
  }
}
function speckle(ctx, { S, ppc: ppc2, cells, rng }, count, colors, rMin, rMax, alpha = 0.5) {
  for (let i = 0; i < count; i++) {
    const x = rng() * S, y = rng() * S, r = Math.max(0.5, rand(rng, rMin, rMax) * ppc2);
    ctx.fillStyle = pick(rng, colors);
    ctx.globalAlpha = alpha * rand(rng, 0.5, 1);
    wrap(S, x, y, r, (px, py) => {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.globalAlpha = 1;
}
function pebbles(ctx, o, count, colors, rMin, rMax) {
  const { S, ppc: ppc2, rng } = o;
  for (let i = 0; i < count; i++) {
    const x = rng() * S, y = rng() * S;
    const rx = rand(rng, rMin, rMax) * ppc2, ry = rx * rand(rng, 0.6, 1), a = rng() * Math.PI;
    const col = pick(rng, colors);
    wrap(S, x, y, rx + 2, (px, py) => {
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
  const { S, ppc: ppc2, rng } = o;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < count; i++) {
    let x = rng() * S, y = rng() * S, a = rng() * Math.PI * 2;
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
    wrap(S, cx, cy, len * ppc2, (px, py) => {
      ctx.beginPath();
      pts2.forEach(([qx, qy], j) => j ? ctx.lineTo(qx - cx + px, qy - cy + py) : ctx.moveTo(px, py));
      ctx.stroke();
    });
  }
}
function grain(ctx, o, strength = 0.25, cells = 24, octaves = 3) {
  const { S, env, rng } = o;
  const c = env.createCanvas(S, S);
  const g = c.getContext("2d");
  const f = tileField(rng, S, cells, octaves, 0.6);
  fieldToCtx(g, S, (x, y, i) => {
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
  const { S, ppc: ppc2, rng } = o;
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, S, S);
  const g = Math.max(1, gap * ppc2), j = jitter * ppc2;
  for (const [x, y, w, h] of rects) {
    const col = pick(rng, palette);
    const tint = rand(rng, -0.08, 0.08);
    const jit = () => rand(rng, -j, j);
    const pts2 = [[x + g + jit(), y + g + jit()], [x + w - g + jit(), y + g + jit()], [x + w - g + jit(), y + h - g + jit()], [x + g + jit(), y + h - g + jit()]];
    const crack = rng() < crackChance;
    const crackSeed = rng();
    wrap(S, x + w / 2, y + h / 2, Math.max(w, h) / 2 + 2, (px, py) => {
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
    const { S, ppc: ppc2, cells, rng } = o;
    const f = tileField(rng, S, 12, 5, 0.6);
    const dry = tileField(rng, S, 4, 3, 0.5);
    const stops = ["#34501f", "#3f5f27", "#4b6d2d", "#567a33", "#62863a"];
    fieldToCtx(ctx, S, (x, y, i) => {
      const c = ramp(stops, 0.5 + (f[i] - 0.5) * 0.9);
      const t = smoothstep(0.62, 0.9, dry[i]) * 0.45;
      return [c[0] + (138 - c[0]) * t, c[1] + (140 - c[1]) * t, c[2] + (70 - c[2]) * t];
    });
    const n = Math.round(cells * cells * 900 * clamp(ppc2 / 150, 0.25, 1));
    const cols = ["#243a14", "#2e4a1a", "#3f6125", "#4f7430", "#6c9242", "#86ab55", "#9ab865"];
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const x = rng() * S, y = rng() * S, a = rng() * Math.PI * 2, l = rand(rng, 0.03, 0.075) * ppc2;
      ctx.strokeStyle = pick(rng, cols);
      ctx.globalAlpha = rand(rng, 0.35, 0.7);
      ctx.lineWidth = Math.max(0.7, ppc2 * rand(rng, 8e-3, 0.016));
      wrap(S, x, y, l, (px, py) => {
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
    const { S, ppc: ppc2, cells, rng } = o;
    noiseRamp(ctx, o, ["#3a2c20", "#463526", "#523f2d", "#5e4934", "#6a533b"], { cells: 6, contrast: 1.2 });
    for (let i = 0; i < cells * cells * 0.8; i++) {
      const x = rng() * S, y = rng() * S, rx = rand(rng, 0.15, 0.45) * ppc2, ry = rx * rand(rng, 0.4, 0.8), a = rng() * Math.PI;
      wrap(S, x, y, rx, (px, py) => {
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
    const { S, ppc: ppc2, cells, rng } = o;
    noiseRamp(ctx, o, ["#b39563", "#c2a571", "#cfb37f", "#dbc08d", "#e4cb9a"], { cells: 4, contrast: 1.1 });
    ctx.lineCap = "round";
    for (let i = 0; i < cells * 5; i++) {
      const x = rng() * S, y = rng() * S, l = rand(rng, 0.6, 1.4) * ppc2, amp = ppc2 * 0.05;
      wrap(S, x, y, l, (px, py) => {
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
    const { S, ppc: ppc2, cells, rng } = o;
    const f = tileField(rng, S, 4, 5, 0.55);
    const w = tileField(rng, S, 3, 4, 0.5);
    fieldToCtx(ctx, S, (x, y, i) => {
      const water = smoothstep(0.45, 0.6, w[i]);
      const g = ramp(["#3b4a26", "#4a5a2e", "#586a37"], f[i]);
      const m = ramp(["#26301f", "#2f3b28", "#3a4832"], f[i]);
      return [g[0] + (m[0] - g[0]) * water, g[1] + (m[1] - g[1]) * water, g[2] + (m[2] - g[2]) * water];
    });
    speckle(ctx, o, cells * cells * 30, ["#6f8a3a", "#7f9a45"], 0.01, 0.03, 0.5);
    ctx.lineCap = "round";
    for (let i = 0; i < cells * cells * 3; i++) {
      const x = rng() * S, y = rng() * S, n = randInt(rng, 5, 11);
      wrap(S, x, y, ppc2 * 0.2, (px, py) => {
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
    const { S, rng, cells } = o;
    const crust = tileField(rng, S, 5, 5, 0.55);
    const veins = tileField(rng, S, 3, 4, 0.5);
    const veins2 = tileField(rng, S, 6, 3, 0.5);
    fieldToCtx(ctx, S, (x, y, i) => {
      const r1 = 1 - Math.abs(veins[i] * 2 - 1), r2 = 1 - Math.abs(veins2[i] * 2 - 1);
      const ridge = Math.max(r1, r2 * 0.92);
      const hot = smoothstep(0.8, 0.97, ridge);
      const base = ramp(["#140906", "#1f0e09", "#2c150d", "#3a1c11"], crust[i]);
      const glow = ramp(["#6b1804", "#b83506", "#f06a10", "#ffb030", "#ffe08a"], smoothstep(0.8, 1, ridge));
      const halo = smoothstep(0.6, 0.85, ridge) * 0.35;
      const t = Math.max(hot, halo);
      return [base[0] + (glow[0] - base[0]) * t, base[1] + (glow[1] - base[1]) * t, base[2] + (glow[2] - base[2]) * t];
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
    const { S, ppc: ppc2, cells, rng } = o;
    const f = tileField(rng, S, 4, 6, 0.6);
    fieldToCtx(ctx, S, (x, y, i) => {
      const r = 1 - Math.abs(f[i] * 2 - 1);
      return ramp(["#121110", "#1b1916", "#25221e", "#302c27", "#3c3731"], r * 0.9 + f[i] * 0.1);
    });
    for (let i = 0; i < cells * cells * 6; i++) {
      const x = rng() * S, y = rng() * S, r = rand(rng, 0.15, 0.5) * ppc2;
      wrap(S, x, y, r, (px, py) => {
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
    const { S, ppc: ppc2, cells, rng } = o;
    const per = Math.max(2, Math.round(cells * 4));
    const sp = S / per;
    const pts2 = [], cols = [];
    const pal = [[116, 112, 106], [124, 119, 111], [104, 101, 96], [130, 124, 114], [111, 107, 100], [97, 94, 90], [119, 112, 103]];
    for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) {
      pts2.push([(i + 0.5 + rand(rng, -0.32, 0.32)) * sp, (j + 0.5 + rand(rng, -0.32, 0.32)) * sp]);
      const off = rand(rng, -12, 12);
      cols.push(pick(rng, pal).map((c) => c + off));
    }
    const g = tileField(rng, S, 20, 3, 0.6);
    const mortar = Math.max(1, ppc2 * 0.026);
    fieldToCtx(ctx, S, (x, y, idx) => {
      const ci = Math.floor(x / sp), cj = Math.floor(y / sp);
      let d1 = 1e9, d2 = 1e9, best = 0;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
        let ii = ci + di, jj = cj + dj, ox = 0, oy = 0;
        if (ii < 0) {
          ii += per;
          ox = -S;
        } else if (ii >= per) {
          ii -= per;
          ox = S;
        }
        if (jj < 0) {
          jj += per;
          oy = -S;
        } else if (jj >= per) {
          jj -= per;
          oy = S;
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
    const { S, ppc: ppc2, rng } = o;
    const rows = Math.max(1, Math.round(S / (ppc2 * 0.62)));
    const rh = S / rows;
    const rects = [];
    for (let r = 0; r < rows; r++) {
      let x = rand(rng, 0, ppc2), total = 0;
      while (total < S - ppc2 * 0.4) {
        let w = rand(rng, 0.55, 1.35) * ppc2;
        if (S - total - w < ppc2 * 0.4) w = S - total;
        rects.push([(x + total) % S, r * rh, w, rh]);
        total += w;
      }
    }
    slabs(ctx, o, rects, ["#7d776d", "#8a8377", "#726c63", "#958c7d", "#80796c", "#6c675f", "#8f8372"], { mortar: "#2f2b26", gap: 0.03, jitter: 0.025 });
    grain(ctx, o, 0.32, 18, 4);
    cracks(ctx, o, 3, "rgba(0,0,0,0.25)", 6e-3, 0.5);
  },
  stone(ctx, o) {
    const { S, ppc: ppc2, cells } = o;
    const rects = [];
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) rects.push([i * ppc2, j * ppc2, ppc2, ppc2]);
    slabs(ctx, o, rects, ["#5e5a54", "#68635c", "#55514c", "#706a61", "#625d56", "#59544d"], { mortar: "#211e1b", gap: 0.022, jitter: 0.012, crackChance: 0.18 });
    grain(ctx, o, 0.35, 16, 4);
  },
  tile(ctx, o) {
    const { S, ppc: ppc2, cells } = o;
    const n = cells * 2, t = S / n;
    const rects = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) rects.push([i * t, j * t, t, t]);
    slabs(ctx, o, rects, ["#a8835e", "#b28d66", "#9d7a56", "#b9946c", "#a47f5a"], { mortar: "#4d3f31", gap: 0.025, jitter: 6e-3, crackChance: 0.06, bevel: 0.3 });
    grain(ctx, o, 0.25, 20, 3);
  },
  marble(ctx, o) {
    const { S, ppc: ppc2, cells, rng } = o;
    const f = makeFbm(rng, { octaves: 5, period: 4 });
    const k = 4 / S;
    fieldToCtx(ctx, S, (x, y) => {
      const n = f(x * k, y * k);
      const v = Math.abs(Math.sin(x / S * Math.PI * 2 * 2 + y / S * Math.PI * 2 + n * 9));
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
      ctx.lineTo(i * ppc2, S);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * ppc2);
      ctx.lineTo(S, i * ppc2);
      ctx.stroke();
    }
  },
  wood(ctx, o) {
    const { S, ppc: ppc2, cells, rng } = o;
    const rowsN = cells * 4;
    const ph = S / rowsN;
    const g = aniso(rng, 3, rowsN * 6, 3);
    const plankCols = [[122, 82, 50], [134, 89, 58], [110, 74, 45], [143, 100, 64], [127, 86, 54], [116, 80, 52]];
    const rowPlanks = [];
    for (let r = 0; r < rowsN; r++) {
      const starts = [];
      let x = rand(rng, 0, S), total = 0;
      while (total < S) {
        let l = rand(rng, 1.5, 3.5) * ppc2;
        if (S - total - l < ppc2 * 0.8) l = S - total;
        starts.push({ x: (x + total) % S, l, col: pick(rng, plankCols).map((c) => c + rand(rng, -8, 8)) });
        total += l;
      }
      rowPlanks.push(starts);
    }
    const gap = Math.max(1, ppc2 * 0.012);
    fieldToCtx(ctx, S, (x, y) => {
      const r = Math.min(rowsN - 1, Math.floor(y / ph));
      const planks = rowPlanks[r];
      let p = planks[0];
      for (const q of planks) {
        const rel2 = (x - q.x + S) % S;
        if (rel2 < q.l) {
          p = q;
          break;
        }
      }
      const rel = (x - p.x + S) % S;
      const yIn = y - r * ph;
      if (yIn < gap || rel < gap) return [38, 26, 18];
      const n = g(x / S, y / S);
      const lines = Math.abs(Math.sin(n * 40 + yIn / ph * 2));
      const shadeV = 0.82 + 0.18 * lines + (yIn < gap * 2.5 ? -0.12 : 0) + (yIn > ph - gap * 2 ? -0.1 : 0);
      return [p.col[0] * shadeV, p.col[1] * shadeV, p.col[2] * shadeV];
    });
    ctx.fillStyle = "rgba(30,22,16,0.7)";
    rowPlanks.forEach((planks, r) => {
      for (const q of planks) {
        for (const yy of [0.3, 0.7]) {
          const nx = (q.x + ppc2 * 0.07) % S, ny = r * ph + ph * yy;
          ctx.beginPath();
          ctx.arc(nx, ny, Math.max(0.7, ppc2 * 8e-3), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  }
};
function waterLike(ctx, o, stops, causticStrength) {
  const { S, rng, cells } = o;
  const f = tileField(rng, S, 3, 4, 0.55);
  const c1 = tileField(rng, S, 7, 3, 0.5);
  const c2 = tileField(rng, S, 5, 3, 0.5);
  fieldToCtx(ctx, S, (x, y, i) => {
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
    const a = rng() * Math.PI * 2, d = rand(rng, 0, r * 0.45), rr2 = r * rand(rng, 0.35, 0.65);
    const fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d;
    const g2 = ctx.createRadialGradient(fx, fy, 0, fx, fy, rr2);
    g2.addColorStop(0, "rgba(255,245,200,0.95)");
    g2.addColorStop(0.4, "rgba(255,180,60,0.85)");
    g2.addColorStop(1, "rgba(220,70,10,0)");
    ctx.fillStyle = g2;
    circle(ctx, fx, fy, rr2);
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
    const rot = rng() * Math.PI;
    const layers = [[1, -0.3], [0.82, -0.14], [0.62, 0], [0.42, 0.12], [0.22, 0.22]];
    for (const [sc, k] of layers) {
      const n = Math.round(18 + sc * 10), pts2 = [];
      for (let i = 0; i < n * 2; i++) {
        const a = rot + sc * 2 + i / (n * 2) * Math.PI * 2;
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
    const glow = variant === 1 || color === "glow";
    const n = randInt(rng, 4, 8);
    for (let i = 0; i < n; i++) {
      const x = rand(rng, -w, w) * 0.32, y = rand(rng, -h, h) * 0.32, r = u * rand(rng, 0.07, 0.16);
      const base = glow ? pick(rng, ["#5fd4e0", "#7fe0b0", "#9ab8ff"]) : color && color !== "glow" ? color : pick(rng, ["#b5654a", "#c9a27a", "#a8452f", "#d8c4a0"]);
      if (glow) {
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
      if (!glow && rng() < 0.6) for (let k = 0; k < 3; k++) {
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
        const rr2 = r * rand(rng, 0.92, 1.05);
        const x = Math.cos(a) * rr2, y = Math.sin(a) * rr2;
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
    const S = Math.min(w, h) * 0.42;
    shadowOn(ctx, u, 0.7);
    woodRect(ctx, -S / 2, -S / 2, S, S, u, rng, color || "#7a5232", { planks: 3, r: 0.03 });
    shadowOff(ctx);
    woodRect(ctx, -S / 2, -S / 2 - S * 0.15, S, S * 0.22, u, rng, shade(color || "#7a5232", -0.2), { planks: 1 });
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
    const S = Math.min(w, h) * 0.78;
    shadowOn(ctx, u);
    rr(ctx, -S / 2, -S / 2, S, S, u * 0.02);
    ctx.fillStyle = "#5a3d22";
    ctx.fill();
    shadowOff(ctx);
    woodRect(ctx, -S / 2, -S / 2, S, S, u, rng, color || "#9a7448", { planks: 4, r: 0.02 });
    const f = S * 0.12;
    ctx.strokeStyle = shade(color || "#9a7448", -0.35);
    ctx.lineWidth = f * 0.8;
    ctx.strokeRect(-S / 2 + f * 0.4, -S / 2 + f * 0.4, S - f * 0.8, S - f * 0.8);
    line(ctx, -S / 2 + f, -S / 2 + f, S / 2 - f, S / 2 - f);
    ctx.strokeStyle = "rgba(255,230,190,0.15)";
    ctx.lineWidth = f * 0.25;
    line(ctx, -S / 2 + f, -S / 2 + f * 0.6, S / 2 - f, -S / 2 + f * 0.6);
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
    const S = Math.min(w, h);
    const base = color || "#a29d93";
    shadowOn(ctx, u);
    ctx.fillStyle = "#6e6a63";
    ctx.fillRect(-S * 0.44, -S * 0.44, S * 0.88, S * 0.88);
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, -S * 0.44, -S * 0.44, S * 0.44, S * 0.44, [[0, "#86817a"], [1, "#5c5852"]]);
    ctx.fillRect(-S * 0.44, -S * 0.44, S * 0.88, S * 0.88);
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = u * 0.015;
    ctx.strokeRect(-S * 0.44, -S * 0.44, S * 0.88, S * 0.88);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.strokeRect(-S * 0.36, -S * 0.36, S * 0.72, S * 0.72);
    shadowOn(ctx, u, 1);
    ctx.fillStyle = base;
    rr(ctx, -S * 0.27, -S * 0.1, S * 0.54, S * 0.2, S * 0.1);
    ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, 0, -S * 0.1, 0, S * 0.1, [[0, shade(base, 0.2)], [1, shade(base, -0.25)]]);
    rr(ctx, -S * 0.27, -S * 0.1, S * 0.54, S * 0.2, S * 0.1);
    ctx.fill();
    ctx.fillStyle = shade(base, -0.1);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * S * 0.2, S * 0.1, S * 0.06, S * 0.11, sx * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#cfd2d6";
    ctx.lineWidth = Math.max(1.5, u * 0.03);
    ctx.lineCap = "round";
    line(ctx, 0, S * 0.12, 0, S * 0.38);
    ctx.strokeStyle = shade(base, -0.3);
    ctx.lineWidth = Math.max(1.5, u * 0.035);
    line(ctx, -S * 0.08, S * 0.13, S * 0.08, S * 0.13);
    ctx.fillStyle = lit(ctx, 0, -S * 0.01, S * 0.1, shade(base, 0.1), 0.35);
    circle(ctx, 0, -S * 0.01, S * 0.1);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = u * 0.012;
    circle(ctx, 0, -S * 0.01, S * 0.1);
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
  stairs(ctx, { w, h, u, rng, color, variant }) {
    const W = w * 0.96, H = h * 0.98;
    const base = color || "#7a746b";
    const n = Math.max(3, Math.round(H / (u * 0.25)));
    const down = variant !== 1;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const k = down ? 0.12 - t * 0.7 : -0.58 + t * 0.7;
      const y = -H / 2 + i * H / n;
      ctx.fillStyle = shade(base, k);
      ctx.fillRect(-W / 2, y, W, H / n + 0.5);
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.fillRect(-W / 2, y + H / n * 0.82, W, H / n * 0.18);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(-W / 2, y, W, H / n * 0.12);
    }
    const rail = W * 0.08;
    for (const x of [-W / 2, W / 2 - rail]) {
      ctx.fillStyle = linGrad(ctx, 0, -H / 2, 0, H / 2, [[0, shade(base, 0.05)], [1, shade(base, -0.5)]]);
      ctx.fillRect(x, -H / 2, rail, H);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = u * 0.03;
    ctx.strokeRect(-W / 2, -H / 2, W, H);
  },
  trapdoor(ctx, { w, h, u, rng }) {
    const S = Math.min(w, h) * 0.8;
    woodRect(ctx, -S / 2, -S / 2, S, S, u, rng, "#6e4a2c", { planks: 4 });
    ctx.strokeStyle = "#2e2a26";
    ctx.lineWidth = u * 0.04;
    ctx.strokeRect(-S / 2, -S / 2, S, S);
    ctx.strokeStyle = "#4a4540";
    ctx.lineWidth = u * 0.02;
    circle(ctx, S * 0.25, 0, S * 0.1);
    ctx.stroke();
  },
  grate(ctx, { w, h, u }) {
    const S = Math.min(w, h) * 0.8;
    ctx.fillStyle = "#0a0908";
    ctx.fillRect(-S / 2, -S / 2, S, S);
    ctx.strokeStyle = "#45464a";
    ctx.lineWidth = u * 0.04;
    for (let x = -S / 2; x <= S / 2 + 1; x += S / 5) line(ctx, x, -S / 2, x, S / 2);
    for (let y = -S / 2; y <= S / 2 + 1; y += S / 5) line(ctx, -S / 2, y, S / 2, y);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = u * 0.012;
    for (let x = -S / 2; x <= S / 2 + 1; x += S / 5) line(ctx, x - u * 0.012, -S / 2, x - u * 0.012, S / 2);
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
  }
};
function drawProp(ctx, o, u, rng) {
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
  for (const l of map2.lights) out2.push({ x: l.x, y: l.y, radius: l.radius, color: l.color, id: l.id });
  for (const o of map2.objects) {
    const def = PROPS[o.type];
    if (o.light === false) continue;
    const radius = typeof o.light === "number" ? o.light : def.light;
    if (!radius) continue;
    out2.push({ x: o.x, y: o.y, radius, color: o.lightColor || def.lightColor || "#ffc070", id: o.id });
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
  const pattern = (c, mat) => c.createPattern(getTexture(env, mat, s, seed), "repeat");
  progress("ground", 0.05);
  ctx.fillStyle = pattern(ctx, map2.base);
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
  const paintHard = (shape, mat, poly = null) => {
    ctx.save();
    if (shape.angle && shape.shape !== "path") {
      traceShape(ctx, shape, s, 0, 0, poly);
      ctx.save();
      ctx.clip();
      fillRotated(mat, shape.angle, shapeBounds(shape));
      ctx.restore();
      traceShape(ctx, shape, s, 0, 0, poly);
      ctx.strokeStyle = "rgba(20,16,12,0.35)";
      ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.stroke();
    } else if (shape.shape === "path") {
      traceShape(ctx, shape, s);
      ctx.lineWidth = shape.width * s;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = pattern(ctx, mat);
      ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,0.0)";
    } else {
      traceShape(ctx, shape, s, 0, 0, poly);
      ctx.fillStyle = pattern(ctx, mat);
      ctx.fill();
      ctx.strokeStyle = "rgba(20,16,12,0.35)";
      ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.stroke();
    }
    ctx.restore();
  };
  const paintSoft = (shape, mat, edge, key, poly = null) => {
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
      traceShape(mctx, shape, mp, 0, 0, poly);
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
    lctx.fillStyle = pattern(lctx, mat);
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
  const paintRegion = (shape, mat, edge, key, poly) => {
    edge = edge || MATERIALS[mat]?.edge || "rough";
    if (edge === "hard") paintHard(shape, mat, poly);
    else paintSoft(shape, mat, edge, key, poly);
  };
  const roomPolys = /* @__PURE__ */ new Map();
  for (const r of map2.rooms) roomPolys.set(r.id, roomPolygon(r, map2));
  const isOver = (t) => {
    if (t.layer === "over") return true;
    if (t.layer === "under") return false;
    const b = shapeBounds(t);
    const c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
    for (const poly of roomPolys.values()) if (pointInPoly(c, poly)) return true;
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
    const poly = roomPolys.get(r.id);
    const organicNoWall = (r.wall === "none" || !WALLS[r.wall]?.thickness) && MATERIALS[r.floor].edge === "rough";
    if (organicNoWall) paintSoft(r, r.floor, "rough", r.id, poly);
    else {
      ctx.save();
      ctx.beginPath();
      tracePoly(ctx, poly, s);
      if (r.angle) {
        ctx.clip();
        fillRotated(r.floor, r.angle, shapeBounds(r));
      } else {
        ctx.fillStyle = pattern(ctx, r.floor);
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
  const objs = map2.objects.map((o, i) => ({ o, i, layer: PROPS[o.type]?.layer || "object" }));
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
          const rr2 = r * rand(rng, 0.72, 1.1);
          k ? ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2) : ctx.moveTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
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
    if (m.label) textOutlined(ctx, m.label, m.x * s, m.y * s + r + s * 0.16, s * 0.2, "#fff");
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
  const canvas2 = await renderMap(map2, env, { ppc: ppc2, onProgress });
  const g = uvttGeometry(map2);
  return {
    format: 0.3,
    resolution: { map_origin: { x: 0, y: 0 }, map_size: { x: map2.width, y: map2.height }, pixels_per_grid: ppc2 },
    line_of_sight: g.lines.map((l) => l.map(pt2)),
    objects_line_of_sight: g.objects.map((l) => l.map(pt2)),
    portals: g.portals,
    environment: { baked_lighting: true, ambient_light: "ffffffff" },
    lights: collectLights(map2).map((l) => ({
      position: { x: l.x, y: l.y },
      range: l.radius / 5,
      intensity: 1,
      color: "ff" + String(l.color || "#ffc070").replace("#", "").slice(0, 6).toLowerCase(),
      shadows: true
    })),
    image: await encodePng(canvas2)
  };
}

// tools/cli.mjs
var [cmd, file, ...rest] = process.argv.slice(2);
var opt = (name, d) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] && !rest[i + 1].startsWith("--") ? rest[i + 1] : true : d;
};
if (cmd === "catalog") {
  const line2 = (o) => Object.entries(o).map(([k, v]) => `${k}${v.label ? ` (${v.label})` : ""}`).join(", ");
  console.log("MATERIALS:", line2(MATERIALS));
  console.log("WALLS:", Object.entries(WALLS).map(([k, v]) => `${k}${v.sight ? "" : " [see-through]"}`).join(", "));
  console.log("DOORS:", Object.entries(DOORS).map(([k, v]) => `${k} [${v.fog}]`).join(", "));
  console.log("PROPS:", Object.entries(PROPS).map(([k, v]) => `${k} ${v.w}x${v.h}${v.light ? ` light ${v.light}ft` : ""}${v.sight ? " blocks-sight" : ""}`).join(", "));
  console.log("LIGHTING:", Object.keys(LIGHTING).join(", "));
  process.exit(0);
}
if (!["check", "render", "uvtt"].includes(cmd) || !file) {
  console.error("usage: node battlemap.mjs check|render|uvtt map.json [--out file] [--ppc 60] [--gm] [--grid]\n       node battlemap.mjs catalog");
  process.exit(1);
}
var { map, warnings } = normalize(JSON.parse(readFileSync(file, "utf8")));
var issues = lintMap(map);
for (const w of [...warnings, ...issues]) console.log("warning:", w);
var fog = fogWalls(map);
console.log(`${map.title}: ${map.width}x${map.height} squares | ${map.terrain.length} terrain, ${map.rooms.length} rooms, ${map.walls.length} walls, ${map.doors.length} doors, ${map.objects.length} objects, ${map.lights.length} lights | ${map.areas.length} keys: ${map.areas.map((a) => a.key).join(", ")} | fog: ${fog.length} wall lines, ${fog.reduce((n, l) => n + (l.doors?.length || 0), 0)} doors`);
if (cmd === "check") process.exit(warnings.length || issues.length ? 2 : 0);
var createCanvas;
try {
  ({ createCanvas } = await import("@napi-rs/canvas"));
} catch {
  console.error("Rendering needs @napi-rs/canvas: run `npm install @napi-rs/canvas` next to this script (or use preview.py for a quick schematic).");
  process.exit(3);
}
if (cmd === "uvtt") {
  const data = await buildUvtt(map, { createCanvas }, async (c) => (await c.encode("png")).toString("base64"));
  const outU = typeof opt("out") === "string" ? opt("out") : basename(file).replace(/(\.battlemap)?\.json$/i, "") + ".dd2vtt";
  writeFileSync(outU, JSON.stringify(data));
  console.log(`wrote ${outU} (${data.line_of_sight.length} walls, ${data.portals.length} doors, ${data.lights.length} lights, ${data.resolution.pixels_per_grid}px per square)`);
  process.exit(0);
}
var ppc = +opt("ppc", 60);
var gm = !!opt("gm", false);
var grid = !!opt("grid", false);
var out = typeof opt("out") === "string" ? opt("out") : basename(file).replace(/(\.battlemap)?\.json$/i, "") + (gm ? "-gm" : "") + ".png";
var canvas = await renderMap(map, { createCanvas }, { ppc, gm, grid });
var fmt = out.endsWith(".webp") ? "webp" : out.endsWith(".jpg") ? "jpeg" : "png";
writeFileSync(out, await canvas.encode(fmt, fmt === "png" ? void 0 : 88));
console.log(`wrote ${out} (${canvas.width}x${canvas.height})`);
