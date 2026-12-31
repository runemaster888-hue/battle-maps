// Talking to the Spell Effects extension, which draws the areas: it follows the pointer, and
// answers with the shape it put down. Messages stay on this computer.
import { OBR, tell } from "./obr.js";
import { AREA_KEY, SPELL_KEY, isArea, inside } from "./area.js";

const ID = "com.runemaster888-hue.spell-effects", go = (ch, data) => OBR.broadcast.sendMessage(`${ID}/${ch}`, data, { destination: "LOCAL" }).catch(() => {});
let here = false, waiting = null; // waiting: { req, done }
export const areasReady = () => here;
export function startPlacing(changed = () => {}) {
  OBR.broadcast.onMessage(`${ID}/here`, () => { if (!here) { here = true; changed(); } });
  OBR.broadcast.onMessage(`${ID}/placed`, ({ data }) => { if (waiting && data?.req === waiting.req) { const w = waiting; waiting = null; w.done(data.item || null); } });
  return look();
}
export const look = () => go("hello", {});
// Resolves with the new shape's id, or null when it was called off
export function place({ spec, name, caster, range, type, art, rounds, meta }) {
  stopPlacing();
  const req = crypto.randomUUID();
  if (spec.shape !== "aura") tell({ type: "placing", on: true });
  return new Promise((done) => {
    waiting = { req, done };
    go("cast", { req, name, shape: spec.shape, size: spec.size, width: spec.width, range, caster, type, art, rounds, meta: { [AREA_KEY]: meta } });
    if (spec.shape === "aura") setTimeout(() => { if (waiting?.req === req) { waiting = null; done(null); } }, 5000);
  }).finally(() => { if (!waiting) tell({ type: "placing", on: false }); });
}
export function stopPlacing() { if (!waiting) return; const w = waiting; waiting = null; go("cast", { req: w.req, cancel: true }); w.done(null); }

export const SHAPE = { circle: (a) => `${a.size}-foot radius`, square: (a) => `${a.size}-foot square`, cone: (a) => `${a.size}-foot cone`, line: (a) => `${a.size}-foot line`, aura: (a) => `${a.size}-foot emanation` };
export const removeAreas = async (ids) => { const l = (await OBR.scene.items.getItems((i) => ids.includes(i.id))).map((i) => i.id); if (l.length) await OBR.scene.items.deleteItems(l); };
// The spell has been cast: from here on the area lives as long as the spell does
export const settleArea = (id, { rounds = null, ...meta }) => OBR.scene.items.updateItems([id], (l) => { for (const d of l) { d.metadata[AREA_KEY] = meta; d.metadata[SPELL_KEY] = { ...d.metadata[SPELL_KEY], rounds }; } });
export { AREA_KEY, isArea, inside };
