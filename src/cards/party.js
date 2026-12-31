// Saving the party and bringing it into another scene. Saves live in this browser and, packed
// small, in the room, so the GM's other computer has them too.
import { OBR, getSettings, isToken } from "./obr.js";
import { PLUGIN, UNIT_KEY, DDB_LINK, K, isParty } from "./model.js";

const ROOM_KEY = `${PLUGIN}/parties`, LOCAL = `${PLUGIN}:parties`, BUDGET = 7000; // characters; Owlbear shares 16 kB between every extension in a room
const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const pipe = async (u8, st) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(st)).arrayBuffer());
export const pack = async (v) => b64(await pipe(new TextEncoder().encode(JSON.stringify(v)), new CompressionStream("gzip")));
export const unpack = async (s) => JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), new DecompressionStream("gzip"))));

const here = () => { try { return JSON.parse(localStorage.getItem(LOCAL) || "[]"); } catch { return []; } };
const keep = (l) => { try { localStorage.setItem(LOCAL, JSON.stringify(l)); return true; } catch { return false; } };

// What a token needs to come back exactly: its art, size, owner and sheet. Fight-only state stays behind.
export function snapshot(item) {
  const metadata = JSON.parse(JSON.stringify(item.metadata)), own = metadata[UNIT_KEY];
  if (own) { delete own.in; delete own.chk; delete own.conc; delete own.grp; delete own.res; delete own.ds; own.conds = (own.conds || []).filter((c) => !c.src); if (!own.conds.length) delete own.conds; }
  delete metadata[K.init];
  const { type, name, layer, scale, rotation, visible, locked, image, grid, text, textItemType, createdUserId, description } = item;
  return { was: item.id, type, name, layer, scale, rotation, visible, locked, image, grid, text, textItemType, createdUserId, ...(description ? { description } : {}), metadata };
}
const who = (m) => (m.metadata[DDB_LINK]?.ddbId ? `ddb${m.metadata[DDB_LINK].ddbId}` : `name:${(m.text?.plainText || m.name || "").trim().toLowerCase()}`);

// Newest first, merged from this browser and the room
export async function listParties() {
  const room = (await OBR.room.getMetadata())[ROOM_KEY] || [], by = new Map(here().map((p) => [p.name, p]));
  for (const r of room) if (!by.has(r.name) || by.get(r.name).at < r.at) { try { by.set(r.name, { name: r.name, at: r.at, tokens: await unpack(r.z) }); } catch { /* written by a newer version */ } }
  return [...by.values()].sort((a, b) => b.at - a.at);
}
async function store(list) {
  keep(list);
  const out = []; let used = 0;
  for (const p of list) { const z = await pack(p.tokens); if (used + z.length > BUDGET) continue; used += z.length + 60; out.push({ name: p.name, at: p.at, z }); }
  try { await OBR.room.setMetadata({ [ROOM_KEY]: out }); } catch { return new Set(); }
  return new Set(out.map((p) => p.name));
}
export async function saveParty(name) {
  const tokens = (await OBR.scene.items.getItems((i) => isToken(i) && isParty(i.metadata))).map(snapshot);
  if (!tokens.length) throw new Error("Nobody in this scene is marked as party yet.");
  const p = { name: name.trim().slice(0, 40) || "Party", at: Date.now(), tokens }, shared = await store([p, ...(await listParties()).filter((x) => x.name !== p.name)]);
  return { count: tokens.length, shared: shared.has(p.name) };
}
export async function deleteParty(name) { await store((await listParties()).filter((p) => p.name !== name)); }

// Bring in whoever isn't here. With `restore`, tokens already here get the saved HP and sheet back.
export async function loadParty(p, { restore = false } = {}) {
  const items = await OBR.scene.items.getItems(isToken), ids = new Map(items.map((i) => [i.id, i])), names = new Map(items.map((i) => [who(i), i])), add = [], back = new Map();
  for (const t of p.tokens) { const now = ids.get(t.was) || names.get(who(t)); if (now) back.set(now.id, t); else add.push(t); }
  if (add.length) {
    const [w, h, dpi] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight(), OBR.scene.grid.getDpi()]);
    const mid = await OBR.scene.grid.snapPosition(await OBR.viewport.inverseTransformPoint({ x: w / 2, y: h / 2 }), 1, false, true), cols = Math.ceil(Math.sqrt(add.length)), at = new Date().toISOString();
    await OBR.scene.items.addItems(add.map(({ was, ...t }, n) => ({ ...t, id: crypto.randomUUID(), zIndex: Date.now() + n, lastModified: at, lastModifiedUserId: OBR.player.id, position: { x: mid.x + ((n % cols) - Math.floor(cols / 2)) * dpi, y: mid.y + (Math.floor(n / cols) - Math.floor(cols / 2)) * dpi } })));
  }
  if (restore && back.size) await OBR.scene.items.updateItems([...back.keys()], (l) => {
    for (const d of l) { const m = back.get(d.id).metadata, old = d.metadata[UNIT_KEY]; for (const [k, v] of Object.entries(m)) if (k !== DDB_LINK) d.metadata[k] = JSON.parse(JSON.stringify(v)); d.metadata[UNIT_KEY] = { ...m[UNIT_KEY], in: !!old?.in }; }
  });
  return { added: add.length, here: back.size };
}
export const partyFile = (p) => JSON.stringify({ format: "battle-cards-party/1", ...p });
export async function importParty(text, keepDate = false) {
  let p; try { p = JSON.parse(text); } catch { throw new Error("That isn’t a saved party file."); }
  if (p?.format !== "battle-cards-party/1" || !Array.isArray(p.tokens) || !p.tokens.every((t) => t?.type === "IMAGE" && t.image?.url && t.metadata)) throw new Error("That isn’t a saved party file.");
  const clean = { name: String(p.name || "Party").slice(0, 40), at: (keepDate && +p.at) || Date.now(), tokens: p.tokens };
  await store([clean, ...(await listParties()).filter((x) => x.name !== clean.name)]);
  return clean;
}
export { getSettings };
