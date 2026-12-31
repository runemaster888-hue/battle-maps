// Saved tokens, kept in this browser's localStorage next to the map library.
// Battle Maps and Battle Tokens run on the same origin, so they share it.

import { normalizeToken, normalizePack, PACK_FORMAT } from "./spec.js";

const KEY = "battle-tokens:library:v1";
const IMG_KEY = "battle-tokens:owlbear-images:v1"; // token id -> the Owlbear image it's placed from
const DEL_KEY = "battle-tokens:deleted:v1"; // token id -> when it was deleted, so a sync doesn't bring it back
const listeners = new Set();
const memory = {}; // fallback when the browser blocks storage in iframes

function storage() {
  try { const ls = window.localStorage; ls.getItem(KEY); return ls; } catch { return null; }
}
function read(key = KEY) {
  const ls = storage();
  if (!ls) return JSON.parse(JSON.stringify(memory[key] || {}));
  try { return JSON.parse(ls.getItem(key) || "{}"); } catch { return {}; }
}
function write(lib, key = KEY, thumbId = "") {
  memory[key] = lib;
  const ls = storage();
  if (ls) ls.setItem(key, JSON.stringify(lib));
  for (const fn of listeners) fn(thumbId);
}
// storage full: drop the thumbnails (they redraw) and retry
function writeLibrary(lib, keepThumb = null, thumbId = "") {
  try { write(lib, KEY, thumbId); }
  catch {
    for (const v of Object.values(lib)) if (v.id !== keepThumb) v.thumb = null;
    write(lib);
  }
}

export function listTokens() {
  return Object.values(read()).sort((a, b) => (b.updated || 0) - (a.updated || 0));
}
export function getToken(id) {
  const e = read()[id];
  return e ? normalizeToken(e.token) : null;
}
export function hasToken(id) { return !!read()[id]; }

// Library entries carry two times, used to merge libraries from the GM's computers:
//   updated: when the GM last saved it here (what a deletion is compared against)
//   rev:     which version of the token wins. An import nobody has touched counts as 1, so
//            importing the same map on a second computer never beats edits made on the first.
// `imported` and `auto` (a stat block filled in from the rules) aren't the GM's own edits.
export function saveToken(token, thumb, { imported = false, auto = false } = {}) {
  const lib = read();
  const prev = lib[token.id];
  // a picture that only exists on another computer stays promised, not replaced by the stand-in
  if (prev?.pic && token.art === "generated" && !token.image?.data) token = { ...token, art: "image", image: prev.token.image };
  const same = prev && JSON.stringify(prev.token) === JSON.stringify(token);
  const now = Date.now();
  lib[token.id] = {
    id: token.id, name: token.name, allegiance: token.allegiance, size: token.size,
    updated: prev && (same || auto) ? prev.updated : now,
    rev: prev && (same || auto) ? revOf(prev) : imported ? 1 : now,
    thumb: thumb ?? prev?.thumb ?? null,
    ...(prev?.pic && !token.image?.data && token.art === "image" ? { pic: prev.pic } : {}),
    token,
  };
  writeLibrary(lib, token.id);
}
// Store a freshly drawn thumbnail, unless the token changed while it was being drawn
export function saveThumb(token, thumb) {
  const lib = read();
  const e = lib[token.id];
  if (!e || JSON.stringify(normalizeToken(e.token)) !== JSON.stringify(token)) return;
  e.thumb = thumb;
  writeLibrary(lib, token.id, token.id);
}
function markDeleted(ids) {
  const del = read(DEL_KEY), now = Date.now();
  for (const id of ids) del[id] = now;
  write(del, DEL_KEY);
}
export function deleteToken(id) {
  const lib = read();
  if (!lib[id]) return;
  delete lib[id];
  markDeleted([id]);
  write(lib);
}
// A renamed token gets a new id: its art link and picture note move with it
export function renameToken(from, to) {
  const lib = read(), e = lib[from];
  if (!e) return;
  const links = linksById(), now = Date.now();
  delete lib[from];
  lib[to] = { ...e, id: to, updated: now, rev: now, token: { ...e.token, id: to } };
  if (links[from]) { links[to] = { ...links[from], at: now }; delete links[from]; write(links, IMG_KEY); }
  markDeleted([from]);
  writeLibrary(lib, to);
}
// Clear the whole token library and its Owlbear art links. Returns what was there, for an
// undo. Pictures already uploaded stay in Owlbear's own image library.
export function clearTokens() {
  const old = { tokens: read(), images: read(IMG_KEY) };
  markDeleted(Object.keys(old.tokens));
  write({});
  write({}, IMG_KEY);
  try { const ls = storage(); ls?.removeItem("battle-tokens:last"); ls?.removeItem("battle-tokens:link-wait"); } catch {}
  return old;
}
export function restoreTokens(old) {
  const now = Date.now() + 1, back = {};
  for (const [id, e] of Object.entries(old?.tokens || {})) back[id] = { ...e, rev: revOf(e), updated: now };
  write({ ...(old?.images || {}), ...read(IMG_KEY) }, IMG_KEY);
  writeLibrary({ ...back, ...read() });
}
export function uniqueTokenId(id) {
  const lib = read();
  if (!lib[id]) return id;
  let n = 2;
  while (lib[`${id}-${n}`]) n++;
  return `${id}-${n}`;
}
// fn gets the token id when only its thumbnail was redrawn here
export function onTokensChange(fn) {
  listeners.add(fn);
  const onStorage = (e) => { if ([KEY, IMG_KEY, DEL_KEY].includes(e.key)) fn(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
}

// Add tokens that came with a map or a pack. A token already in the library
// keeps the user's version unless `replace` is set.
export function importTokens(tokens, { replace = false, images = null } = {}) {
  const added = [], kept = [];
  for (const t of tokens || []) {
    if (!replace && hasToken(t.id)) { kept.push(t.id); continue; }
    saveToken(t, null, { imported: !replace });
    added.push(t.id);
  }
  // an exported library also brings its Owlbear art links
  if (images) {
    const m = read(IMG_KEY);
    for (const [id, l] of Object.entries(images)) if (hasToken(id) && l?.image?.url && (!m[id] || m[id].gone)) m[id] = l;
    write(m, IMG_KEY);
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
  const out = normalizePack(raw && !Array.isArray(raw) && raw.format === "battlemap/1" ? { tokens: raw.tokens || [] } : raw);
  return { ...out, images: raw?.owlbearImages || null };
}
// The whole library as one file, art links included
export function exportLibrary() {
  const tokens = listTokens().map((e) => normalizeToken(e.token));
  const m = linksById();
  return { format: PACK_FORMAT, title: "Battle Tokens", tokens, owlbearImages: Object.fromEntries(tokens.filter((t) => m[t.id] && !m[t.id].gone).map((t) => [t.id, m[t.id]])) };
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
function linksById() {
  const m = read(IMG_KEY), out = {};
  for (const [k, l] of Object.entries(m)) if (!k.includes(":")) out[k] = l;
  // links saved by older versions were keyed "id:hash"
  for (const [k, l] of Object.entries(m)) { const i = k.indexOf(":"); if (i > 0 && !out[k.slice(0, i)]) out[k.slice(0, i)] = { ...l, hash: k.slice(i + 1) }; }
  return out;
}
export function getOwlbearImage(token) { // token or library entry
  const l = linksById()[token.id];
  return l && !l.gone ? l : null;
}
function setLink(id, link) {
  const m = linksById();
  m[id] = link;
  write(m, IMG_KEY);
}
export function setOwlbearImage(token, img) {
  setLink(token.id, { image: img.image, grid: img.grid, name: img.name || "", hash: renderHash(token), at: Date.now() });
}
export function artChanged(token) {
  if (read()[token.id]?.pic) return false; // its picture is on another computer; can't compare
  const l = getOwlbearImage(token);
  return !!(l && l.hash && l.hash !== renderHash(token));
}
export function forgetOwlbearImage(token) {
  if (getOwlbearImage(token)) setLink(token.id, { gone: true, at: Date.now() });
}

// ---- merging libraries from several computers (sync.js carries them inside Owlbear scenes)

// Entries from before syncing existed have no rev: one with art linked was prepared for play,
// so it wins over a copy that was only imported.
function revOf(e, links = null) {
  if (e.rev != null) return e.rev;
  const l = (links || linksById())[e.id];
  return l && !l.gone ? e.updated || 2 : 2;
}
const hashText = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const sortKeys = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));

// What travels: tokens without thumbnails or embedded pictures (too big; `pic` says which
// picture it was), their Owlbear art links, and deletions. Same library, same text.
export function librarySnapshot() {
  const lib = read(), links = linksById(), tokens = {}, images = {};
  for (const [id, e] of Object.entries(lib)) {
    const data = e.token.image?.data;
    const pic = data ? hashText(data) : e.pic;
    let token = e.token;
    if (data) { token = { ...token, image: { ...token.image } }; delete token.image.data; }
    tokens[id] = { rev: revOf(e, links), updated: e.updated || 0, ...(pic ? { pic } : {}), token };
    if (links[id]) images[id] = links[id];
  }
  return { v: 1, tokens: sortKeys(tokens), images: sortKeys(images), deleted: sortKeys(read(DEL_KEY)) };
}

// Newest version of each token wins; exact ties are settled the same way on every computer
function beats(a, b) {
  if (a.rev !== b.rev) return a.rev > b.rev;
  if (!a.token.pending !== !b.token.pending) return !a.token.pending;
  if (a.updated !== b.updated) return a.updated > b.updated;
  return JSON.stringify(a.token) > JSON.stringify(b.token);
}
export function mergeSnapshot(snap) {
  if (snap?.v !== 1) return { changed: 0, added: 0, removed: 0 };
  const lib = read(), links = linksById(), mine = librarySnapshot();
  const del = { ...mine.deleted };
  for (const [id, at] of Object.entries(snap.deleted || {})) del[id] = Math.max(del[id] || 0, at);
  let changed = 0, added = 0, removed = 0;
  for (const [id, inc] of Object.entries(snap.tokens || {})) {
    const old = mine.tokens[id];
    if (!inc?.token || (del[id] || 0) >= inc.updated) continue;
    if (old && !beats(inc, old)) continue;
    let token = inc.token, pic = inc.pic;
    const data = lib[id]?.token.image?.data;
    if (pic && data && old?.pic === pic) { token = { ...token, image: { ...token.image, data } }; pic = null; }
    const look = (t) => JSON.stringify({ ...t, stats: 0, info: 0, lists: 0, notes: 0, count: 0, name: 0 });
    lib[id] = { id, name: token.name, allegiance: token.allegiance, size: token.size, updated: inc.updated, rev: inc.rev, thumb: old && look(old.token) === look(inc.token) ? lib[id].thumb : null, ...(pic ? { pic } : {}), token };
    if (old) changed++; else added++;
  }
  for (const [id, e] of Object.entries(lib)) if ((del[id] || 0) >= (e.updated || 0) && del[id]) { delete lib[id]; removed++; }
  let relinked = 0;
  for (const [id, l] of Object.entries(snap.images || {})) {
    const m = links[id], d = (l.at || 0) - (m?.at || 0);
    if (!m || d > 0 || (d === 0 && JSON.stringify(l) > JSON.stringify(m))) { links[id] = l; relinked++; }
  }
  if (JSON.stringify(sortKeys(del)) !== JSON.stringify(mine.deleted)) write(del, DEL_KEY);
  if (relinked) write(links, IMG_KEY);
  if (changed || added || removed) writeLibrary(lib);
  return { changed: changed + relinked, added, removed };
}
// Pictures the GM put on tokens, for a backup file (too big for scenes, which only name them)
export function exportPictures() {
  const out = {};
  for (const [id, e] of Object.entries(read())) if (e.token.image?.data) out[id] = { pic: hashText(e.token.image.data), data: e.token.image.data };
  return out;
}
export function importPictures(pics) {
  const lib = read(); let n = 0;
  for (const [id, p] of Object.entries(pics || {})) {
    const e = lib[id];
    if (!e || e.token.image?.data || e.pic !== p?.pic || !/^data:image\//.test(p.data || "")) continue;
    e.token = { ...e.token, image: { ...e.token.image, data: p.data } }; delete e.pic; e.thumb = null; n++;
  }
  if (n) writeLibrary(lib);
  return n;
}
