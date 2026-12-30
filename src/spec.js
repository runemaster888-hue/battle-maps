// The battle map format ("battlemap/1"): parsing, defaults and validation.
// Coordinates are in grid squares from the top-left corner of the map.
// Walls, rooms and doors sit on grid lines (whole numbers); objects, areas and
// markers sit at their centre (x.5 for the middle of a square).

import { normalizePack } from "./tokens/spec.js";
import { MATERIALS, WALLS, DOORS, PROPS, LIGHTING, MARKER_COLORS } from "./catalog.js";
import { hashStr } from "./noise.js";
import { footprint } from "./assets/names.js";

export const FORMAT = "battlemap/1";
const LISTS = ["terrain", "rooms", "walls", "doors", "objects", "lights", "areas", "markers", "hazards"];
const PREFIX = { terrain: "t", rooms: "r", walls: "w", doors: "d", objects: "o", lights: "l", areas: "a", markers: "m", hazards: "h" };

export function newMap({ title = "Untitled map", width = 24, height = 18, base = "grass", lighting = "day" } = {}) {
  return normalize({ format: FORMAT, title, width, height, base, lighting, seed: Math.floor(Math.random() * 1e9) }).map;
}

const num = (v, d) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(+v) ? +v : d);
const pt = (p) => (Array.isArray(p) ? [num(p[0], 0), num(p[1], 0)] : p && typeof p === "object" ? [num(p.x, 0), num(p.y, 0)] : null);
const pts = (a) => (Array.isArray(a) ? a.map(pt).filter(Boolean) : []);

export function slugify(s) {
  return String(s || "map").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "map";
}

// Normalise the geometric part of an element in place. Returns an error string or null.
export function normalizeShape(el) {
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
      el.x = num(el.x, 0); el.y = num(el.y, 0);
      el.w = Math.max(0.5, num(el.w ?? el.width, 1)); el.h = Math.max(0.5, num(el.h ?? el.height, 1));
      delete el.width; delete el.height; delete el.points; delete el.r;
      return null;
    case "circle":
      el.x = num(el.x ?? el.cx, 0); el.y = num(el.y ?? el.cy, 0); el.r = Math.max(0.25, num(el.r ?? el.radius, 1));
      delete el.cx; delete el.cy; delete el.radius;
      return null;
    case "ellipse":
      el.x = num(el.x ?? el.cx, 0); el.y = num(el.y ?? el.cy, 0);
      el.rx = Math.max(0.25, num(el.rx, 1)); el.ry = Math.max(0.25, num(el.ry, 1));
      delete el.cx; delete el.cy;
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

export function normalize(raw) {
  const warnings = [];
  const warn = (m) => warnings.push(m);
  if (typeof raw === "string") raw = JSON.parse(raw);
  const src = JSON.parse(JSON.stringify(raw || {}));
  const map = {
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
    animate: src.animate !== false,
  };
  // ground look: "photo" (CC0 photo pack, the default) or "painted" (procedural)
  if (src.textures === "painted") map.textures = "painted";
  else if (src.textures != null && src.textures !== "photo") warn(`textures: expected "photo" or "painted", got "${src.textures}"`);
  if (src.baseTexture) { map.baseTexture = String(src.baseTexture).trim(); const sc = num(src.baseTextureScale, null); if (sc > 0) map.baseTextureScale = sc; }
  if (src.format && src.format !== FORMAT) warn(`format: expected "${FORMAT}", got "${src.format}"`);

  const used = new Set();
  const counters = {};
  const giveId = (list, el) => {
    let id = el.id != null ? String(el.id) : "";
    if (!id || used.has(id)) {
      do id = PREFIX[list] + (counters[list] = (counters[list] || 0) + 1); while (used.has(id));
    }
    used.add(id);
    el.id = id;
  };

  for (const list of LISTS) {
    const arr = Array.isArray(src[list]) ? src[list] : [];
    map[list] = [];
    arr.forEach((el, i) => {
      if (!el || typeof el !== "object") return;
      const where = `${list}[${i}]`;
      const out = { ...el };
      const bad = normalizeOne(list, out, warn, where);
      if (bad) return warn(`${where}: ${bad} — skipped`);
      giveId(list, out);
      map[list].push(out);
    });
  }

  // Tokens (battletoken/1) that travel with the map; markers point at them by id
  if (src.tokens) {
    const { pack, warnings: tw } = normalizePack(src.tokens);
    map.tokens = pack.tokens;
    tw.forEach((w) => warn(`tokens: ${w}`));
  }
  const ids = new Set((map.tokens || []).map((t) => t.id));
  for (const m of map.markers) if (m.token && map.tokens && !ids.has(m.token)) warn(`markers ${m.id}: token "${m.token}" isn't in this map's tokens list (it has to be in Battle Tokens already)`);

  // bounds check (soft)
  const inB = ([x, y]) => x >= -0.01 && y >= -0.01 && x <= map.width + 0.01 && y <= map.height + 0.01;
  for (const o of map.objects) if (!inB([o.x, o.y])) warn(`objects ${o.id} (${o.type}) at ${o.x},${o.y} is outside the ${map.width}x${map.height} map`);
  for (const w of map.walls) if (!w.points.every(inB)) warn(`walls ${w.id} goes outside the map`);
  for (const r of map.rooms) if (r.shape === "rect" && !(inB([r.x, r.y]) && inB([r.x + r.w, r.y + r.h]))) warn(`rooms ${r.id} goes outside the map`);
  for (const a of map.areas) if (!inB([a.x, a.y])) warn(`areas ${a.key} is outside the map`);
  return { map, warnings };
}

// `texture`: an asset-folder picture tiled over the area instead of the material's
// texture (the material still decides edges, walls and animation); `textureScale`:
// squares one copy of the picture covers (default: from its name or pixel size)
function texture(el) {
  if (el.texture) {
    el.texture = String(el.texture).trim();
    const sc = num(el.textureScale, null);
    if (sc != null && sc > 0) el.textureScale = sc; else delete el.textureScale;
  } else { delete el.texture; delete el.textureScale; }
}

function normalizeOne(list, el, warn, where) {
  switch (list) {
    case "terrain": {
      texture(el);
      if (!MATERIALS[el.material]) { if (el.material) warn(`${where}: unknown material "${el.material}", using dirt`); el.material = "dirt"; }
      if (el.edge && !["rough", "soft", "hard"].includes(el.edge)) delete el.edge;
      if (el.layer && !["over", "under"].includes(el.layer)) delete el.layer;
      return normalizeShape(el);
    }
    case "rooms": {
      texture(el);
      if (!MATERIALS[el.floor]) { if (el.floor) warn(`${where}: unknown floor "${el.floor}", using stone`); el.floor = "stone"; }
      if (el.wall === false || el.wall === null) el.wall = "none";
      if (!WALLS[el.wall]) { if (el.wall) warn(`${where}: unknown wall "${el.wall}", using stone`); el.wall = "stone"; }
      el.rough = !!el.rough;
      if (el.shape === "path") return "rooms can't use the path shape";
      return normalizeShape(el);
    }
    case "walls": {
      if (!WALLS[el.material]) { if (el.material) warn(`${where}: unknown wall material "${el.material}", using stone`); el.material = "stone"; }
      el.points = pts(el.points);
      el.closed = !!el.closed;
      return el.points.length >= 2 ? null : "a wall needs at least 2 points";
    }
    case "doors": {
      if (!DOORS[el.type]) { if (el.type) warn(`${where}: unknown door type "${el.type}", using door`); el.type = "door"; }
      if (el.at && !el.from) {
        const a = pt(el.at), w = num(el.width, 1);
        el.from = a;
        el.to = el.dir === "v" || el.dir === "vertical" ? [a[0], a[1] + w] : [a[0] + w, a[1]];
        delete el.at; delete el.dir; delete el.width;
      }
      el.from = pt(el.from); el.to = pt(el.to);
      el.open = !!el.open;
      if (!el.from || !el.to) return "a door needs from and to points";
      if (Math.hypot(el.to[0] - el.from[0], el.to[1] - el.from[1]) < 0.2) return "door is too short";
      return null;
    }
    case "objects": {
      if (el.asset) {
        // a picture from the user's asset folder; `type` (optional) keeps a built-in
        // stand-in and its behaviour (light, blocking sight, animation)
        el.asset = String(el.asset).trim();
        if (el.type && !PROPS[el.type]) { warn(`${where}: unknown object type "${el.type}" for asset ${el.asset}; no stand-in`); el.type = "asset"; }
        if (!el.type) el.type = "asset";
        const fp = footprint(el.asset);
        if (el.w == null && el.h == null && el.size == null && fp) { el.w = fp[0]; el.h = fp[1]; }
        if (el.flip !== true) delete el.flip;
        if (["floor", "object", "canopy"].includes(el.layer) === false) delete el.layer;
      } else delete el.layer;
      if (!PROPS[el.type]) return `unknown object type "${el.type}"`;
      const d = PROPS[el.type];
      el.x = num(el.x, 0); el.y = num(el.y, 0);
      if (el.size != null) { el.w = el.h = num(el.size, d.w); delete el.size; }
      el.w = Math.max(0.25, num(el.w, d.w)); el.h = Math.max(0.25, num(el.h, d.h));
      el.rotation = num(el.rotation, 0);
      if (el.light != null && el.light !== false) el.light = num(el.light, d.light || 30);
      if (el.fogLight !== false) delete el.fogLight; // false: decorative, no light in the fog extension
      return null;
    }
    case "lights": {
      el.x = num(el.x, 0); el.y = num(el.y, 0); el.radius = Math.max(5, num(el.radius, 30));
      el.color = typeof el.color === "string" ? el.color : "#ffc070";
      if (el.fogLight !== false) delete el.fogLight;
      return null;
    }
    case "areas": {
      el.key = String(el.key ?? "").trim() || "?";
      el.label = el.label ? String(el.label) : "";
      el.x = num(el.x, 0); el.y = num(el.y, 0);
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
          if (el.token) { warn(`${where}: a marker with loot can't also place a token; put carried loot in the token's inventory`); delete el.token; }
        }
      }
      el.x = num(el.x, 0); el.y = num(el.y, 0);
      if (!MARKER_COLORS[el.color] && !/^#[0-9a-f]{3,8}$/i.test(el.color || "")) el.color = "red";
      el.size = Math.max(0.5, num(el.size, 1));
      if (el.token) { el.token = slugify(el.token); el.count = Math.max(1, Math.min(30, Math.round(num(el.count, 1)))); }
      else { delete el.token; delete el.count; }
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

// Loot on a marker: strings ("85 gp", "Potion of Healing | behind the loose brick") or { name, note }
export function lootEntry(x) {
  if (typeof x === "string") { const [name, ...note] = x.split("|"); x = { name, note: note.join("|") }; }
  const name = String(x?.name ?? "").trim(), note = String(x?.note ?? x?.description ?? "").trim();
  return name ? { name, ...(note ? { note } : {}) } : null;
}
// What a marker holds. Labels like "Loot: 85 gp, Potion of Healing" (before markers had a loot list) count too.
export function markerLoot(m) {
  if (m.loot?.length) return m.loot;
  const t = /^loot:\s*(.+)$/i.exec(m.label || "");
  return t && !m.token && !/see guide/i.test(t[1]) ? t[1].split(/,\s+/).map(lootEntry).filter(Boolean) : [];
}

export function markerColor(c) {
  return MARKER_COLORS[c] || c || MARKER_COLORS.red;
}

// Strip editor-only noise for saving (keeps ids so edits stay stable)
export function serialize(map) {
  return JSON.stringify(map, null, 2);
}
