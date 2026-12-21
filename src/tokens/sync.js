// Carries the GM's token library between their computers. The library lives in each browser,
// but scenes belong to the GM's Owlbear account, so every scene the GM opens holds a packed
// copy: hidden, locked, invisible items with the data in their metadata. Opening a scene
// merges its copy into this browser's library, then the scene's copy is refreshed if needed.

import OBR, { buildShape } from "@owlbear-rodeo/sdk";
import { librarySnapshot, mergeSnapshot, onTokensChange } from "./library.js";

export const SYNC_KEY = "io.github.runemaster888-hue.battle-tokens/library";
const PART = 11000; // characters per item; Owlbear keeps an item's metadata under 16 kB
const HALF_WRITTEN = 2 * 60 * 1000;

const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const pipe = async (u8, stream) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer());

async function pack(text) {
  const u8 = new TextEncoder().encode(text);
  return typeof CompressionStream === "undefined" ? `r${b64(u8)}` : `z${b64(await pipe(u8, new CompressionStream("gzip")))}`;
}
async function unpack(s) {
  const u8 = unb64(s.slice(1));
  return new TextDecoder().decode(s[0] === "z" ? await pipe(u8, new DecompressionStream("gzip")) : u8);
}
function digest(s) { // 53-bit hash: enough to tell whether a scene's copy is current
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

const empty = (snap) => !Object.keys(snap.tokens).length && !Object.keys(snap.deleted).length;

// Items holding the current library (also put into scenes Battle Maps creates)
export async function libraryItems(position = { x: 0, y: 0 }) {
  const snap = librarySnapshot();
  if (empty(snap)) return [];
  const text = JSON.stringify(snap);
  const data = await pack(text);
  const n = Math.ceil(data.length / PART), hash = digest(text), at = Date.now();
  const set = `${hash}-${Math.random().toString(36).slice(2, 8)}`;
  return Array.from({ length: n }, (_, i) =>
    buildShape().shapeType("RECTANGLE").width(1).height(1).fillOpacity(0).strokeOpacity(0).strokeWidth(0)
      .layer("POINTER").position(position).visible(false).locked(true).disableHit(true)
      .name("Battle Tokens library (shared between your computers)")
      .metadata({ [SYNC_KEY]: { set, hash, i, n, at, data: data.slice(i * PART, (i + 1) * PART) } })
      .build());
}

// The copies in a scene's items: complete sets, and ids of leftovers from an interrupted save
function readSets(items) {
  const by = new Map();
  for (const it of items) {
    const m = it.metadata?.[SYNC_KEY];
    if (!m) continue;
    if (!by.has(m.set)) by.set(m.set, { set: m.set, hash: m.hash, n: m.n, at: m.at, parts: [], ids: [] });
    const s = by.get(m.set);
    s.ids.push(it.id);
    s.parts[m.i] = m.data;
  }
  const all = [...by.values()].sort((a, b) => (a.set < b.set ? -1 : 1)); // same order on every computer
  const whole = (s) => Array.from({ length: s.n }, (_, i) => s.parts[i]).every((p) => typeof p === "string");
  return { sets: all.filter(whole), broken: all.filter((s) => !whole(s) && Math.abs(Date.now() - s.at) > HALF_WRITTEN) };
}

const merged = new Set(); // sets already merged by this page

async function syncOnce() {
  if ((await OBR.player.getRole()) !== "GM" || !(await OBR.scene.isReady())) return null;
  const { sets, broken } = readSets(await OBR.scene.items.getItems((it) => !!it.metadata?.[SYNC_KEY]));
  let added = 0, changed = 0, removed = 0;
  for (const s of sets) {
    if (merged.has(s.set)) continue;
    let snap = null;
    try { snap = JSON.parse(await unpack(s.parts.join(""))); } catch (e) { console.warn("[battle-tokens] unreadable library copy", e); }
    if (snap) { const r = mergeSnapshot(snap); added += r.added; changed += r.changed; removed += r.removed; }
    merged.add(s.set);
  }
  const snap = librarySnapshot();
  const hash = digest(JSON.stringify(snap));
  const current = sets.find((s) => s.hash === hash);
  const old = [...sets.filter((s) => s !== current), ...broken].flatMap((s) => s.ids);
  if (!current && !empty(snap)) {
    const map = (await OBR.scene.items.getItems((it) => it.layer === "MAP"))[0];
    const items = await libraryItems(map?.position);
    const done = [];
    try {
      for (const it of items) { await OBR.scene.items.addItems([it]); done.push(it.id); }
    } catch (e) {
      if (done.length) await OBR.scene.items.deleteItems(done).catch(() => {});
      throw e;
    }
    merged.add(items[0].metadata[SYNC_KEY].set);
  }
  // the old copy goes only once the new one is in
  if (old.length) await OBR.scene.items.deleteItems(old);
  return { tokens: Object.keys(snap.tokens).length, added, changed, removed };
}

// One page of this browser at a time (the popover and the background both sync)
export const syncLibrary = () => (navigator.locks ? navigator.locks.request("battle-tokens:sync", syncOnce) : syncOnce());

// Keep syncing: when a scene opens, when the library changes here, and when another of the
// GM's computers updates the scene's copy
export function startSync(onResult = () => {}) {
  let timer = 0, latest = 0, known = "", failed = 0;
  const go = async () => {
    latest = 0;
    try { const r = await syncLibrary(); failed = 0; onResult(r, null); }
    catch (e) {
      console.warn("[battle-tokens] library sync", e);
      onResult(null, e);
      if (++failed < 4) soon(5000 * failed);
    }
  };
  // waits for a quiet moment, but never more than a few seconds after the first request
  const soon = (ms) => {
    const now = Date.now();
    if (!latest) latest = now + Math.max(ms, 4000);
    clearTimeout(timer);
    timer = setTimeout(go, Math.max(0, Math.min(ms, latest - now)));
  };
  onTokensChange((thumbId) => { if (!thumbId) soon(1500); });
  OBR.scene.onReadyChange((ready) => { if (ready) soon(300); else onResult(null, null); });
  OBR.scene.items.onChange((items) => {
    const sets = [...new Set(items.map((i) => i.metadata?.[SYNC_KEY]?.set).filter(Boolean))].sort().join();
    if (sets === known) return;
    known = sets;
    if (sets) soon(600);
  });
  go();
}
