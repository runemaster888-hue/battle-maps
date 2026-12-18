// Saved maps, kept in this browser's localStorage. The Owlbear popover and the
// editor run on the same origin, so they share it.

import { normalize } from "./spec.js";

const KEY = "battle-maps:library:v1";
const listeners = new Set();
let memory = {}; // fallback when the browser blocks storage in iframes

function storage() {
  try { const ls = window.localStorage; ls.getItem(KEY); return ls; } catch { return null; }
}
function read() {
  const ls = storage();
  if (!ls) return JSON.parse(JSON.stringify(memory));
  try { return JSON.parse(ls.getItem(KEY) || "{}"); } catch { return {}; }
}
function write(lib) {
  memory = lib;
  const ls = storage();
  if (ls) ls.setItem(KEY, JSON.stringify(lib));
  for (const fn of listeners) fn();
}
export function storageAvailable() { return !!storage(); }

export function listMaps() {
  return Object.values(read()).sort((a, b) => (b.updated || 0) - (a.updated || 0));
}

export function getMap(id) {
  const e = read()[id];
  return e ? normalize(e.map).map : null;
}

export function saveMap(map, thumb) {
  const lib = read();
  const prev = lib[map.id];
  lib[map.id] = { id: map.id, title: map.title, width: map.width, height: map.height, updated: Date.now(), thumb: thumb ?? prev?.thumb ?? null, map };
  try { write(lib); }
  catch (e) {
    // storage full: drop thumbnails and retry
    for (const v of Object.values(lib)) if (v.id !== map.id) v.thumb = null;
    write(lib);
  }
}

export function deleteMap(id) {
  const lib = read();
  delete lib[id];
  write(lib);
}

// Clear the whole library (in this browser). Returns what was there, for an undo.
export function clearMaps() {
  const old = read();
  write({});
  try { storage()?.removeItem("battle-maps:last"); } catch {}
  return old;
}
// Put cleared maps back; anything saved since the clear wins
export function restoreMaps(old) {
  write({ ...(old || {}), ...read() });
}

// Avoid clobbering a different map that happens to share an id
export function uniqueId(id) {
  const lib = read();
  if (!lib[id]) return id;
  let n = 2;
  while (lib[`${id}-${n}`]) n++;
  return `${id}-${n}`;
}

export function onLibraryChange(fn) {
  listeners.add(fn);
  const onStorage = (e) => { if (e.key === KEY) fn(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
}

// Accepts raw JSON, JSON inside ``` fences, or a file's text
export function parseMapText(text) {
  let t = String(text || "").trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) t = fence[1].trim();
  const start = t.indexOf("{"), end = t.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("That doesn't look like a battle map (no JSON found).");
  const raw = JSON.parse(t.slice(start, end + 1));
  return normalize(raw);
}
