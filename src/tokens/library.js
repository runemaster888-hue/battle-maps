// Saved tokens, kept in this browser's localStorage next to the map library.
// Battle Maps and Battle Tokens run on the same origin, so they share it.

import { normalizeToken, normalizePack } from "./spec.js";

const KEY = "battle-tokens:library:v1";
const IMG_KEY = "battle-tokens:owlbear-images:v1"; // token render hash -> uploaded Owlbear image
const listeners = new Set();
let memory = {};
let memoryImg = {};

function storage() {
  try { const ls = window.localStorage; ls.getItem(KEY); return ls; } catch { return null; }
}
function read(key = KEY) {
  const ls = storage();
  if (!ls) return JSON.parse(JSON.stringify(key === KEY ? memory : memoryImg));
  try { return JSON.parse(ls.getItem(key) || "{}"); } catch { return {}; }
}
function write(lib, key = KEY) {
  if (key === KEY) memory = lib; else memoryImg = lib;
  const ls = storage();
  if (ls) ls.setItem(key, JSON.stringify(lib));
  if (key === KEY) for (const fn of listeners) fn();
}

export function listTokens() {
  return Object.values(read()).sort((a, b) => (b.updated || 0) - (a.updated || 0));
}
export function getToken(id) {
  const e = read()[id];
  return e ? normalizeToken(e.token) : null;
}
export function hasToken(id) { return !!read()[id]; }

export function saveToken(token, thumb) {
  const lib = read();
  const prev = lib[token.id];
  lib[token.id] = { id: token.id, name: token.name, allegiance: token.allegiance, size: token.size, updated: Date.now(), thumb: thumb ?? prev?.thumb ?? null, token };
  try { write(lib); }
  catch {
    for (const v of Object.values(lib)) if (v.id !== token.id) v.thumb = null;
    write(lib);
  }
}
export function deleteToken(id) {
  const lib = read();
  delete lib[id];
  write(lib);
}
// Clear the whole token library and its Owlbear art links (in this browser). Returns what
// was there, for an undo. Pictures already uploaded stay in Owlbear's own image library.
export function clearTokens() {
  const old = { tokens: read(), images: read(IMG_KEY) };
  write({});
  write({}, IMG_KEY);
  try { const ls = storage(); ls?.removeItem("battle-tokens:last"); ls?.removeItem("battle-tokens:link-wait"); } catch {}
  return old;
}
export function restoreTokens(old) {
  write({ ...(old?.images || {}), ...read(IMG_KEY) }, IMG_KEY);
  write({ ...(old?.tokens || {}), ...read() });
}
export function uniqueTokenId(id) {
  const lib = read();
  if (!lib[id]) return id;
  let n = 2;
  while (lib[`${id}-${n}`]) n++;
  return `${id}-${n}`;
}
export function onTokensChange(fn) {
  listeners.add(fn);
  const onStorage = (e) => { if (e.key === KEY) fn(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
}

// Add tokens that came with a map or a pack. A token already in the library
// keeps the user's version unless `replace` is set.
export function importTokens(tokens, { replace = false } = {}) {
  const added = [], kept = [];
  for (const t of tokens || []) {
    if (!replace && hasToken(t.id)) { kept.push(t.id); continue; }
    saveToken(t);
    added.push(t.id);
  }
  return { added, kept };
}

// Raw JSON, JSON in ``` fences, a single token, an array, or a pack
export function parseTokenText(text) {
  let t = String(text || "").trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) t = fence[1].trim();
  const a = t.indexOf("["), o = t.indexOf("{");
  const start = a >= 0 && (o < 0 || a < o) ? a : o;
  const end = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
  if (start < 0 || end < start) throw new Error("That doesn't look like a token or token pack (no JSON found).");
  const raw = JSON.parse(t.slice(start, end + 1));
  // a whole battle map with a tokens list also works, and so does Forge unit JSON (one or many)
  return normalizePack(raw && !Array.isArray(raw) && raw.format === "battlemap/1" ? { tokens: raw.tokens || [] } : raw);
}

// ---- Owlbear image cache: once a render is uploaded and picked, reuse its URL

export function renderHash(token) {
  const { name, id, count, notes, stats, info, lists, preset, monster, book, pending, ...look } = token; // things that change the picture
  const s = JSON.stringify(look);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
// Each token remembers the Owlbear image it's linked to (uploaded or picked from the GM's
// Owlbear library). The link stays when the token's look changes; artChanged() says so.
export function getOwlbearImage(token) {
  const m = read(IMG_KEY);
  if (m[token.id]) return m[token.id];
  // links saved by older versions were keyed "id:hash"
  const old = Object.keys(m).find((k) => k.startsWith(`${token.id}:`));
  return old ? { ...m[old], hash: old.slice(token.id.length + 1) } : null;
}
export function setOwlbearImage(token, img) {
  const m = read(IMG_KEY);
  for (const k of Object.keys(m)) if (k.startsWith(`${token.id}:`)) delete m[k];
  m[token.id] = { image: img.image, grid: img.grid, name: img.name || "", hash: renderHash(token), at: Date.now() };
  write(m, IMG_KEY);
}
export function artChanged(token) {
  const l = getOwlbearImage(token);
  return !!(l && l.hash && l.hash !== renderHash(token));
}
export function forgetOwlbearImage(token) {
  const m = read(IMG_KEY);
  delete m[token.id];
  for (const k of Object.keys(m)) if (k.startsWith(`${token.id}:`)) delete m[k];
  write(m, IMG_KEY);
}
