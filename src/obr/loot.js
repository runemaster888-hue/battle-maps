// Loot in the open scene: what's in each loot marker (from the map file) and what creatures carry
// (their Forge inventory), and which of it the party has taken. GM only.
//
// Marker: metadata[LOOT_KEY] = { mid, label, items: [{ n, d?, t? }] }   t = taken
// Creature: metadata[TAKEN_KEY] = ["0:35 gp", …], one key per taken inventory entry

import { FORGE_NS } from "../tokens/forge.js";
import { isParty, K } from "../cards/model.js";
import { PLUGIN, LOOT_KEY, LOOT_LABEL_KEY, TAKEN_KEY } from "./constants.js";

export const INVENTORY = `${FORGE_NS}Z040`;
export const takenKey = (i, name) => `${i}:${name}`;
const GONE = "#8b90a0";

export const lootMeta = (m, loot, taken) => ({ mid: m.id, label: m.label || "Loot", items: loot.map(({ name, note }) => ({ n: name, ...(note ? { d: note } : {}), ...(taken?.has(name) ? { t: true } : {}) })) });
export const emptied = (l) => l.items.length > 0 && l.items.every((x) => x.t);
export const lootLabel = (l) => (emptied(l) ? `${l.label} (empty)` : l.label);
export const lootLook = (l, colour) => (emptied(l) ? { colour: GONE, fill: 0.08 } : { colour, fill: 0.3 });

// One scene item as { id, kind, name, down, items: [{ key, name, note, taken }] }, or null
export function readLoot(it) {
  const l = it.metadata?.[LOOT_KEY];
  if (l?.items?.length) return { id: it.id, kind: "spot", name: l.label, items: l.items.map((x, i) => ({ key: takenKey(i, x.n), name: x.n, note: x.d || "", taken: !!x.t })) };
  const inv = it.metadata?.[INVENTORY];
  if (it.type !== "IMAGE" || !Array.isArray(inv) || !inv.length || isParty(it.metadata)) return null;
  const gone = new Set(it.metadata[TAKEN_KEY] || []);
  const items = inv.map((x, i) => ({ key: takenKey(i, x?.name), name: String(x?.name || "").trim(), note: String(x?.description || ""), taken: gone.has(takenKey(i, x?.name)) })).filter((x) => x.name);
  return items.length ? { id: it.id, kind: "creature", name: String(it.text?.plainText || it.metadata[K.name] || it.name || "Creature").trim(), down: it.metadata[K.maxHp] != null && +it.metadata[K.hp] <= 0, items } : null;
}
export const left = (e) => e.items.filter((x) => !x.taken).length;
export function lootList(items) {
  const rank = (e) => (left(e) ? 0 : 2) + (e.kind === "spot" ? 0 : 1);
  return items.map(readLoot).filter(Boolean).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, undefined, { numeric: true }));
}

// Change drafts of the scene items: `keys` of item `id` become taken (or not). Labels follow their marker.
export function applyTaken(drafts, id, keys, on) {
  const it = drafts.find((x) => x.id === id);
  if (!it) return;
  const l = it.metadata[LOOT_KEY];
  if (!l) {
    const gone = new Set(it.metadata[TAKEN_KEY] || []);
    for (const k of keys) if (on) gone.add(k); else gone.delete(k);
    if (gone.size) it.metadata[TAKEN_KEY] = [...gone]; else delete it.metadata[TAKEN_KEY];
    return;
  }
  l.items.forEach((x, i) => { if (keys.includes(takenKey(i, x.n))) { if (on) x.t = true; else delete x.t; } });
  const look = lootLook(l, l.colour || "#ffc53d");
  if (it.style) Object.assign(it.style, { fillColor: look.colour, strokeColor: look.colour, fillOpacity: look.fill });
  for (const t of drafts) if (t.metadata?.[LOOT_LABEL_KEY] === id && t.text) t.text.plainText = lootLabel(l);
}

// What was already taken, by map marker, so replacing a map's items doesn't refill its chests
export function takenByMarker(items) {
  const out = new Map();
  for (const it of items) { const l = it.metadata?.[LOOT_KEY]; if (l) out.set(l.mid, new Set(l.items.filter((x) => x.t).map((x) => x.n))); }
  return out;
}
export const isLootOf = (id) => (it) => it.id === id || it.metadata?.[LOOT_LABEL_KEY] === id;
export { PLUGIN };
