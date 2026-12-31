// Background, GM only: takes spell areas off the map when their spell ends.
import { OBR, act, say, getBattle, getSettings, isToken, unitsFrom } from "./obr.js";
import { AREA_KEY, SPELL_KEY, isArea, roundsLeft } from "./area.js";
import { endConc } from "./model.js";

const going = new Set(), kept = []; // kept: areas taken away with a concentration, in case that's undone
let job = Promise.resolve();
export const tend = () => { job = job.then(pass).catch((e) => console.warn("[battle-cards] areas", e)); return job; };
async function pass() {
  if (!(await OBR.scene.isReady())) return;
  const items = await OBR.scene.items.getItems(), areas = items.filter((i) => isArea(i) && !going.has(i.id) && !i.metadata[AREA_KEY]?.pending);
  if (!areas.length) return;
  const [s, battle] = [await getSettings(), await getBattle()], units = new Map(unitsFrom(items.filter(isToken)).map((u) => [u.id, u])), gone = [], ended = [], stamp = [], log = [];
  for (const i of areas) {
    const a = i.metadata[AREA_KEY] || {}, u = units.get(a.by), n = i.metadata[SPELL_KEY].rounds;
    if (s.areaConc && a.conc && (!u || u.conc !== a.spell)) { gone.push(i); if (u) kept.push({ by: a.by, spell: a.spell, item: i }); continue; }
    if (!s.areaRounds || !(n > 0)) continue;
    if (!battle.on) { if (a.t0) gone.push(i); continue; } // the fight is over
    if (!a.t0) stamp.push(i.id);
    else if (roundsLeft(i, battle) === 0) { gone.push(i); log.push(`${i.name} runs out.`); if (a.conc && u?.conc === a.spell) ended.push(a.by); }
  }
  if (stamp.length) await OBR.scene.items.updateItems(stamp, (l) => { for (const d of l) d.metadata[AREA_KEY] = { ...d.metadata[AREA_KEY], t0: { round: battle.round || 1, pos: battle.pos ?? null } }; });
  if (gone.length) { for (const i of gone) going.add(i.id); await OBR.scene.items.deleteItems(gone.map((i) => i.id)); }
  if (kept.length > 12) kept.splice(0, kept.length - 12);
  say(log);
  if (ended.length) await act((us) => ({ log: ended.flatMap((id) => { const u = us.find((x) => x.id === id); return u ? endConc(u, us) : []; }) }));
}
// Undo gave someone their concentration back: so does the map
export async function restore() {
  if (!kept.length) return;
  const units = unitsFrom(await OBR.scene.items.getItems(isToken)), back = kept.filter((k) => units.some((u) => u.id === k.by && u.conc === k.spell));
  if (!back.length) return;
  for (const k of back) { kept.splice(kept.indexOf(k), 1); going.delete(k.item.id); }
  await OBR.scene.items.addItems(back.map((k) => k.item));
}
