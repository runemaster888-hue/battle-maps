// battletoken/1: one creature or NPC. A "pack" (battletokens/1) holds several,
// which is what Claude writes from a guide's stat blocks.

import { ALLEGIANCE, SIZES, BODIES, PRESETS, DEFAULT_LOOK, PALETTES, CHOICES } from "./catalog.js";
import { slugify } from "../spec.js";
import { mulberry32, hashStr, pick } from "../noise.js";

export const TOKEN_FORMAT = "battletoken/1";
export const PACK_FORMAT = "battletokens/1";

const num = (v, d) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(+v) ? +v : d);

export function normalizeToken(raw, warn = () => {}) {
  const src = typeof raw === "string" ? JSON.parse(raw) : raw || {};
  const preset = PRESETS[src.preset] ? src.preset : null;
  const p = preset ? PRESETS[preset] : {};
  const t = {
    format: TOKEN_FORMAT,
    id: slugify(src.id || src.name || p.label || "token"),
    name: String(src.name || p.label || "Creature"),
    preset: preset || "",
    allegiance: ALLEGIANCE[src.allegiance] ? src.allegiance : p.allegiance || "enemy",
    size: SIZES[src.size] ? src.size : p.size || "medium",
    style: src.style === "portrait" ? "portrait" : "topdown",
    art: src.art === "image" && src.image?.data ? "image" : "generated",
    body: BODIES[src.body] ? src.body : p.body || "humanoid",
    look: { ...DEFAULT_LOOK, ...(p.look || {}), ...(src.look || {}) },
    ring: ["metal", "simple", "none"].includes(src.ring) ? src.ring : "metal",
    ringColor: typeof src.ringColor === "string" ? src.ringColor : "",
    image: src.image?.data ? { data: String(src.image.data), x: num(src.image.x, 0), y: num(src.image.y, 0), zoom: Math.max(0.2, num(src.image.zoom, 1)) } : null,
    stats: {},
    count: Math.max(1, Math.min(30, Math.round(num(src.count, 1)))),
    seed: num(src.seed, hashStr(String(src.id || src.name || "t")) % 100000),
    notes: src.notes ? String(src.notes) : "",
  };
  if (src.body && !BODIES[src.body]) warn(`${t.name}: unknown body "${src.body}"`);
  if (src.preset && !preset) warn(`${t.name}: unknown preset "${src.preset}"`);
  const stats = { ...(p.stats || {}), ...(src.stats || {}) };
  for (const k of ["hp", "maxHp", "ac", "speed", "init", "str", "dex", "con", "int", "wis", "cha"]) {
    const v = num(stats[k], null);
    if (v != null) t.stats[k] = v;
  }
  if (stats.cr != null) t.stats.cr = String(stats.cr);
  if (t.stats.hp != null && t.stats.maxHp == null) t.stats.maxHp = t.stats.hp;
  return t;
}

export function normalizePack(raw) {
  const warnings = [];
  let src = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (Array.isArray(src)) src = { tokens: src };
  if (src && src.format === TOKEN_FORMAT) src = { tokens: [src] };
  const tokens = (src?.tokens || []).map((t) => normalizeToken(t, (w) => warnings.push(w)));
  const seen = new Set();
  for (const t of tokens) {
    let id = t.id, n = 2;
    while (seen.has(id)) id = `${t.id}-${n++}`;
    t.id = id;
    seen.add(id);
  }
  return { pack: { format: PACK_FORMAT, title: String(src?.title || ""), tokens }, warnings };
}

export function newToken(presetKey = "bandit") {
  const p = PRESETS[presetKey] || PRESETS.bandit;
  return normalizeToken({ preset: presetKey, name: p.label, seed: Math.floor(Math.random() * 1e5) });
}

// Vary colours and gear while keeping the preset's identity
export function randomize(token, seed = Math.floor(Math.random() * 1e9)) {
  const rng = mulberry32(seed);
  const t = JSON.parse(JSON.stringify(token));
  const p = PRESETS[t.preset];
  const keep = new Set(Object.keys(p?.look || {}));
  const L = t.look;
  const maybe = (k, list) => { if (!keep.has(k) || rng() < 0.25) L[k] = pick(rng, list); };
  if (t.body === "humanoid") {
    if (!keep.has("skin")) L.skin = pick(rng, PALETTES.skin.slice(0, 6));
    maybe("hair", PALETTES.hair);
    if (!keep.has("hairStyle")) L.hairStyle = pick(rng, CHOICES.hairStyle);
    if (!keep.has("beard")) L.beard = rng() < 0.4 ? pick(rng, CHOICES.beard) : "none";
    maybe("eyes", PALETTES.eyes.slice(0, 5));
    maybe("outfit", PALETTES.outfit);
    maybe("trim", PALETTES.trim);
    if (!keep.has("cloak")) L.cloak = rng() < 0.35 ? pick(rng, PALETTES.cloak.slice(1)) : "";
  } else if (t.body === "skeleton") {
    maybe("bone", PALETTES.bone);
    maybe("outfit", PALETTES.outfit);
  } else if (t.body === "beast") {
    maybe("fur", PALETTES.fur);
  } else if (t.body === "dragon") {
    const i = Math.floor(rng() * PALETTES.scales.length);
    if (!keep.has("scales") || rng() < 0.3) { L.scales = PALETTES.scales[i]; L.wings = PALETTES.wings[i]; }
  } else if (["spider", "ooze"].includes(t.body)) {
    maybe("body", PALETTES.body);
  } else if (t.body === "bird") {
    maybe("feathers", PALETTES.feathers);
  } else if (t.body === "serpent") {
    maybe("scales", PALETTES.scales);
  }
  L.bg = pick(rng, PALETTES.bg);
  t.seed = seed % 100000;
  return t;
}
