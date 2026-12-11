// battletoken/1: one creature or NPC. A "pack" (battletokens/1) holds several,
// which is what Claude writes from a guide's stat blocks.

import { ALLEGIANCE, SIZES, BODIES, PRESETS, DEFAULT_LOOK, PALETTES, CHOICES } from "./catalog.js";
import { slugify } from "../spec.js";
import { mulberry32, hashStr, pick } from "../noise.js";
import { NUM_KEYS, TEXT_KEYS, LIST_KEYS, normalizeList, isForgeMeta, fromForge, guessBeast, guessElement, crText } from "./forge.js";

export const TOKEN_FORMAT = "battletoken/1";
export const PACK_FORMAT = "battletokens/1";

const num = (v, d) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(+v) ? +v : d);

// A Forge unit (its metadata keys), alone or as `forge` on a token, becomes token fields
function mergeForge(src) {
  const meta = isForgeMeta(src) ? src : isForgeMeta(src.forge) ? src.forge : null;
  if (!meta) return src;
  const f = fromForge(meta);
  const base = meta === src ? {} : { ...src };
  delete base.forge;
  const out = { ...base, name: base.name || f.name, stats: { ...f.stats, ...(base.stats || {}) }, info: { ...f.info, ...(base.info || {}) }, lists: { ...f.lists, ...(base.lists || {}) } };
  if (!base.size && f.size) out.size = f.size;
  if (!base.body && !base.preset) {
    out.body = f.body;
    const hint = `${f.info.species || ""} ${f.name || ""}`;
    if (f.body === "beast") out.look = { beastType: guessBeast(hint), ...(base.look || {}) };
    if (f.body === "elemental") out.look = { element: guessElement(hint), ...(base.look || {}) };
    if (f.body === "dragon") out.look = { eyes: "#c79a2a", ...(base.look || {}) };
  }
  return out;
}

export function normalizeToken(raw, warn = () => {}) {
  const src = mergeForge(typeof raw === "string" ? JSON.parse(raw) : raw || {});
  const preset = PRESETS[src.preset] ? src.preset : null;
  const p = preset ? PRESETS[preset] : {};
  // "monster": an open-rules stat block (SRD etc.) to fill the sheet from; the editor and
  // popover fill it in on import (rules.js resolvePending). What the token states itself wins.
  const monster = src.monster ? String(src.monster).trim() : "";
  const pending = !monster ? null : "pending" in src ? src.pending || null
    : { size: !SIZES[src.size], look: !preset && !BODIES[src.body] && !src.look };
  const t = {
    format: TOKEN_FORMAT,
    id: slugify(src.id || src.name || monster || p.label || "token"),
    name: String(src.name || monster || p.label || "Creature"),
    preset: preset || "",
    allegiance: ALLEGIANCE[src.allegiance] ? src.allegiance : p.allegiance || "enemy",
    size: SIZES[src.size] ? src.size : p.size || "medium",
    style: src.style === "portrait" ? "portrait" : "topdown",
    art: src.art === "image" && src.image?.data ? "image" : (src.art === "asset" || (src.asset && src.art !== "generated")) && src.asset ? "asset" : "generated",
    asset: src.asset ? String(src.asset).trim() : "",
    body: BODIES[src.body] ? src.body : p.body || "humanoid",
    look: { ...DEFAULT_LOOK, ...(p.look || {}), ...(src.look || {}) },
    // default: a bare cut-out (no ring, no backdrop); both are options
    ring: ["metal", "simple", "none"].includes(src.ring) ? src.ring : "none",
    background: src.background === true,
    ringColor: typeof src.ringColor === "string" ? src.ringColor : "",
    image: src.image?.data ? { data: String(src.image.data), x: num(src.image.x, 0), y: num(src.image.y, 0), zoom: Math.max(0.2, num(src.image.zoom, 1)) }
      : src.image && (src.image.x != null || src.image.zoom != null) ? { x: num(src.image.x, 0), y: num(src.image.y, 0), zoom: Math.max(0.2, num(src.image.zoom, 1)) } : null,
    stats: {},
    info: {},
    lists: {},
    count: Math.max(1, Math.min(30, Math.round(num(src.count, 1)))),
    seed: num(src.seed, hashStr(String(src.id || src.name || "t")) % 100000),
    notes: src.notes ? String(src.notes) : "",
  };
  if (monster) { t.monster = monster; t.book = src.book ? String(src.book) : ""; t.pending = pending; }
  if (src.body && !BODIES[src.body]) warn(`${t.name}: unknown body "${src.body}"`);
  if (src.preset && !preset) warn(`${t.name}: unknown preset "${src.preset}"`);
  const stats = { ...(pending ? {} : p.stats || {}), ...(src.stats || {}) };
  if (stats.walk != null && stats.speed == null) stats.speed = stats.walk;
  for (const k of [...NUM_KEYS, "init"]) {
    if (k === "cr") continue;
    const v = num(stats[k], null);
    if (v != null) t.stats[k] = v;
  }
  if (stats.cr != null && stats.cr !== "") t.stats.cr = typeof stats.cr === "number" ? crText(stats.cr) : String(stats.cr);
  if (t.stats.hp != null && t.stats.maxHp == null) t.stats.maxHp = t.stats.hp;
  const info = { ...(p.info || {}), ...(src.info || {}) };
  for (const k of TEXT_KEYS) if (info[k] != null && String(info[k]).trim()) t.info[k] = String(info[k]).trim();
  const lists = { ...(src.lists || {}) };
  for (const k of LIST_KEYS) { const l = normalizeList(lists[k] ?? src[k]); if (l.length) t.lists[k] = l; }
  return t;
}

export function normalizePack(raw) {
  const warnings = [];
  let src = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (Array.isArray(src)) src = { tokens: src };
  if (src && !Array.isArray(src.tokens) && (src.format === TOKEN_FORMAT || isForgeMeta(src) || src.preset || src.body || src.name)) src = { tokens: [src] };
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
