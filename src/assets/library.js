// The user's own asset folder (e.g. Forgotten Adventures), read in this browser only.
// Nothing is uploaded or published: the folder is indexed by name, and the few images
// a map actually uses are cached (downscaled) in this browser's IndexedDB so maps
// still render when the folder isn't connected.

import { assetKey, assetName, footprint, category, words, matchScore, IMAGE_EXT } from "./names.js";
import { ASSET_IMAGES } from "../props.js";

const DB = "battle-maps-assets", VER = 1;
const PPI_KEY = "battle-maps:asset-ppi";
const PPI_AUTO = "battle-maps:asset-ppi-auto"; // learned from pictures whose names give their size
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore("meta"); d.createObjectStore("images"); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function idb(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => res(req?.result);
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
}
const get = (store, key) => idb(store, "readonly", (s) => s.get(key));
const put = (store, key, val) => idb(store, "readwrite", (s) => s.put(val, key));
const del = (store, key) => idb(store, "readwrite", (s) => s.delete(key));

// ---- state

const S = {
  builtin: null,        // built-in packs shipped with the extension (public/packs/): same shape as index, entries carry .url
  index: null,          // { root, files: [{ path, key, cat, w: words }], byKey: Map }
  live: null,           // { kind: "handle", root, handles: Map } | { kind: "files", files: Map }
  stored: null,         // remembered folder handle from an earlier session (needs a click to re-allow)
  listeners: new Set(),
};
const emit = () => { for (const fn of S.listeners) try { fn(status()); } catch {} };
export function onAssetsChange(fn) { S.listeners.add(fn); return () => S.listeners.delete(fn); }

export function pixelsPerSquare() {
  try { return Math.max(20, +localStorage.getItem(PPI_KEY) || +localStorage.getItem(PPI_AUTO) || 200); } catch { return 200; }
}
function learnPixelsPerSquare(px, squares) {
  const v = px / squares;
  if (!(v >= 50 && v <= 600)) return;
  try { if (!localStorage.getItem(PPI_AUTO)) localStorage.setItem(PPI_AUTO, String(Math.round(v))); } catch {}
}
export function setPixelsPerSquare(v) {
  try { if (v > 0) localStorage.setItem(PPI_KEY, String(Math.round(v))); else localStorage.removeItem(PPI_KEY); } catch {}
  for (const [k, a] of ASSET_IMAGES) if (!footprint(a.name || k)) ASSET_IMAGES.delete(k); // re-sized on next load
  emit();
}

export function status() {
  return {
    builtin: S.builtin?.files.length || 0,
    credits: S.builtin?.credits || [],
    indexed: S.index?.files.length || 0,
    root: S.index?.root || "",
    connected: !!S.live,
    canReconnect: !S.live && !!S.stored,
    supportsPicker: typeof window !== "undefined" && "showDirectoryPicker" in window,
  };
}

function buildIndex(root, paths) {
  const byKey = new Map();
  const files = [];
  // prefer webp over png when both exist (smaller, same art)
  paths.sort((a, b) => (/\.webp$/i.test(b) ? 1 : 0) - (/\.webp$/i.test(a) ? 1 : 0));
  for (const path of paths) {
    const key = assetKey(path);
    if (byKey.has(key)) continue;
    const e = { path, key, name: assetName(path), cat: category(path), w: words(path) };
    byKey.set(key, e);
    files.push(e);
  }
  files.sort((a, b) => a.path.localeCompare(b.path));
  return { root, files, byKey };
}

// ---- built-in packs (public/packs/packs.json): free art that ships with the extension
// and works without a folder. A user's own picture with the same name wins.

function packBase() {
  let base = new URL("./", import.meta.url);
  if (/\/tokens\/$/.test(base.pathname)) base = new URL("../", base);
  return base;
}
let builtinP = null;
function loadBuiltin() {
  if (!builtinP) builtinP = (async () => {
    try {
      const base = packBase();
      const packs = await (await fetch(new URL("packs/packs.json", base))).json();
      const files = [], byKey = new Map(), credits = [];
      for (const pack of packs) {
        credits.push({ name: pack.name, credit: pack.credit, license: pack.license });
        for (const rel of pack.files) {
          const path = `${pack.name}/${rel}`;
          const key = assetKey(path);
          if (byKey.has(key)) continue;
          const e = { path, key, name: assetName(path), cat: category(path), w: words(path), url: new URL(pack.folder + rel, base).href, pack: pack.name };
          byKey.set(key, e);
          files.push(e);
        }
      }
      S.builtin = { files, byKey, credits };
    } catch (e) { S.builtin = { files: [], byKey: new Map(), credits: [] }; }
    emit();
  })();
  return builtinP;
}

// Restore the last index (names only) and any remembered folder handle
export async function init() {
  if (typeof window !== "undefined") await loadBuiltin();
  if (S.index) return status();
  try {
    const saved = await get("meta", "index");
    if (saved?.paths?.length) S.index = buildIndex(saved.root, saved.paths);
    const h = await get("meta", "handle");
    if (h) {
      S.stored = h;
      try { if ((await h.queryPermission({ mode: "read" })) === "granted") S.live = { kind: "handle", root: h, handles: new Map() }; } catch {}
    }
  } catch (e) { console.warn("asset library unavailable", e); }
  emit();
  return status();
}

async function saveIndex(root, paths) {
  S.index = buildIndex(root, paths);
  try { await put("meta", "index", { root, paths: S.index.files.map((f) => f.path), updated: Date.now() }); } catch (e) { console.warn(e); }
}

// Pick the folder. Uses the folder picker where the browser allows it (remembered for
// next time); otherwise a folder <input>, which the browser asks to confirm.
export async function chooseFolder(onProgress = () => {}) {
  let handle = null;
  const topLevel = (() => { try { return window.self === window.top; } catch { return false; } })();
  if ("showDirectoryPicker" in window && topLevel) {
    try { handle = await window.showDirectoryPicker({ id: "battle-maps-assets", mode: "read" }); }
    catch (e) { if (e?.name === "AbortError") return status(); /* blocked in this frame: fall back */ }
  }
  if (handle) {
    const handles = new Map(), paths = [];
    let n = 0;
    const walk = async (dir, prefix) => {
      for await (const [name, entry] of dir.entries()) {
        if (name.startsWith(".")) continue;
        const p = prefix ? `${prefix}/${name}` : name;
        if (entry.kind === "directory") await walk(entry, p);
        else if (IMAGE_EXT.test(name)) { paths.push(p); handles.set(assetKey(p), entry); if (++n % 500 === 0) onProgress(`Reading folder… ${n.toLocaleString()} images`); }
      }
    };
    await walk(handle, "");
    S.live = { kind: "handle", root: handle, handles };
    S.stored = handle;
    try { await put("meta", "handle", handle); } catch {}
    await saveIndex(handle.name, paths);
    emit();
    return status();
  }
  // fallback: <input webkitdirectory>
  const files = await new Promise((res) => {
    const inp = document.createElement("input");
    inp.type = "file"; inp.webkitdirectory = true; inp.multiple = true; inp.style.display = "none";
    inp.onchange = () => { res([...inp.files]); inp.remove(); };
    inp.addEventListener("cancel", () => { res(null); inp.remove(); });
    document.body.append(inp);
    inp.click();
  });
  if (!files) return status();
  const map = new Map(), paths = [];
  for (const f of files) {
    if (!IMAGE_EXT.test(f.name)) continue;
    const rel = (f.webkitRelativePath || f.name).split("/").slice(1).join("/") || f.name;
    paths.push(rel);
    map.set(assetKey(rel), f);
  }
  const root = (files[0]?.webkitRelativePath || "").split("/")[0] || "folder";
  S.live = { kind: "files", files: map };
  await saveIndex(root, paths);
  emit();
  return status();
}

// Re-allow a folder remembered from an earlier session (needs a click)
export async function reconnect() {
  if (!S.stored) return status();
  try {
    if ((await S.stored.requestPermission({ mode: "read" })) === "granted") S.live = { kind: "handle", root: S.stored, handles: new Map() };
  } catch {}
  emit();
  return status();
}

export async function forgetFolder() {
  S.index = null; S.live = null; S.stored = null;
  try { await del("meta", "index"); await del("meta", "handle"); } catch {}
  emit();
}

async function fileFor(key) {
  const own = await ownFileFor(key);
  if (own) return own;
  const b = S.builtin?.byKey.get(key);
  if (!b) return null;
  try {
    const r = await fetch(b.url);
    if (!r.ok) return null;
    return new File([await r.blob()], b.path.split("/").pop(), { type: r.headers.get("content-type") || "image/png" });
  } catch { return null; }
}

async function ownFileFor(key) {
  const L = S.live;
  if (!L) return null;
  if (L.kind === "files") return L.files.get(key) || null;
  let h = L.handles.get(key);
  if (!h) {
    const e = S.index?.byKey.get(key);
    if (!e) return null;
    try {
      let dir = L.root;
      const parts = e.path.split("/");
      for (const p of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(p);
      h = await dir.getFileHandle(parts[parts.length - 1]);
      L.handles.set(key, h);
    } catch { return null; }
  }
  try { return await h.getFile(); } catch { return null; }
}

// ---- search & thumbnails

function allFiles() {
  const own = S.index?.files || [];
  const b = S.builtin?.files || [];
  if (!b.length) return own;
  return [...own, ...b.filter((f) => !S.index?.byKey.has(f.key))];
}

export function search(q = "", cat = "", limit = 240) {
  const files = allFiles();
  if (!files.length) return [];
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) {
    const out = [];
    for (const f of files) { if (cat ? f.cat === cat : f.cat !== "path") out.push(f); if (out.length >= limit) break; }
    return out;
  }
  const hits = [];
  for (const f of files) {
    if (cat ? f.cat !== cat : f.cat === "path") continue;
    if (!terms.every((t) => f.w.includes(t))) continue;
    hits.push([matchScore(f.name, f.path, terms), f]);
  }
  hits.sort((a, b) => b[0] - a[0] || a[1].name.length - b[1].name.length || a[1].path.localeCompare(b[1].path));
  return hits.slice(0, limit).map((x) => x[1]);
}
export const has = (ref) => !!(S.index?.byKey.has(assetKey(ref)) || S.builtin?.byKey.has(assetKey(ref)));
export const entry = (ref) => S.index?.byKey.get(assetKey(ref)) || S.builtin?.byKey.get(assetKey(ref)) || null;

const thumbs = new Map();
export async function thumbnail(ref, size = 96) {
  const key = assetKey(ref);
  if (thumbs.has(key)) return thumbs.get(key);
  const p = (async () => {
    const cached = ASSET_IMAGES.get(key);
    if (cached) return cached.img;
    const f = await fileFor(key) || (await get("images", key))?.blob;
    if (!f) return null;
    try { return await createImageBitmap(f, { resizeWidth: size, resizeQuality: "medium" }); } catch { return null; }
  })();
  thumbs.set(key, p);
  if (thumbs.size > 600) thumbs.delete(thumbs.keys().next().value);
  return p;
}

// ---- images for rendering

// Footprint in squares: from the name (_2x3), else from the picture's pixel size
export function sizeOf(ref, w, h) {
  const fp = footprint(ref);
  if (fp) return fp;
  const ppi = pixelsPerSquare();
  return [Math.max(0.25, Math.round((w / ppi) * 4) / 4), Math.max(0.25, Math.round((h / ppi) * 4) / 4)];
}

async function shrink(bitmap, maxSide) {
  const k = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * k)), h = Math.max(1, Math.round(bitmap.height * k));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, w, h);
  let blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.9));
  if (!blob || blob.type !== "image/webp") blob = await new Promise((r) => c.toBlob(r, "image/png"));
  return blob;
}

// Load the given asset names (from the cache or the folder) and register them for drawing.
// Returns the names that couldn't be found.
export async function loadForMap(refs, { perSquare = 160, tag = "", maxSide = 0 } = {}) {
  await init();
  const missing = [];
  for (const ref of new Set(refs.filter(Boolean))) {
    const base = assetKey(ref);
    const key = tag ? `${base}@${tag}` : base;
    if (ASSET_IMAGES.has(key)) continue;
    try {
      let rec = await get("images", key);
      if (!rec) {
        const f = await fileFor(base);
        if (!f) { missing.push(ref); continue; }
        const full = await createImageBitmap(f);
        const fp = footprint(f.name || ref);
        if (fp) learnPixelsPerSquare(full.width, fp[0]);
        const [fw, fh] = sizeOf(f.name || ref, full.width, full.height);
        const blob = await shrink(full, maxSide || Math.min(2048, perSquare * Math.max(fw, fh, 1)));
        rec = { blob, ow: full.width, oh: full.height, name: assetName(ref) };
        full.close?.();
        try { await put("images", key, rec); } catch {}
      }
      const img = await createImageBitmap(rec.blob);
      // size in squares is worked out now, so a changed "pixels per square" applies to cached pictures too
      const [fw, fh] = rec.ow ? sizeOf(rec.name || ref, rec.ow, rec.oh) : [rec.fw, rec.fh];
      ASSET_IMAGES.set(key, { img, fw, fh, name: rec.name });
    } catch (e) { console.warn("asset", ref, e); missing.push(ref); }
  }
  return missing;
}

// Every asset name a map uses (objects, textured terrain and rooms)
export function refsOf(map) {
  const out = [];
  for (const o of map.objects || []) if (o.asset) out.push(o.asset);
  for (const t of map.terrain || []) if (t.texture) out.push(t.texture);
  for (const r of map.rooms || []) if (r.texture) out.push(r.texture);
  if (map.baseTexture) out.push(map.baseTexture);
  return out;
}

// The list Claude reads: one path per line (no images, just names)
export function exportList() {
  if (!S.index) return "";
  const lines = [`# Battle Maps asset list: ${S.index.files.length} images in "${S.index.root}". Names only, no art.`, "# category\tpath"];
  for (const f of S.index.files) lines.push(`${f.cat}\t${f.path.replace(IMAGE_EXT, "")}`);
  return lines.join("\n") + "\n";
}
