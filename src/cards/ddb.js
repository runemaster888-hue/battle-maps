// Background, GM only: the players' own D&D Beyond rolls, passed on by the D&D Beyond bridge.
// A save goes to the roll window if it's waiting for one; otherwise it settles a concentration
// check, a repeat save or a death save that is due.
import { OBR, CHANNEL, act, note, getBattle, getSettings, tell, unitsFrom, isToken } from "./obr.js";
import { BATTLE_KEY, deathSave, dsDone, endConc } from "./model.js";
import { readRoll } from "./ddbroll.js";

export const DDB_ROLLS = "rodeo.ddb-forge-bridge/gm-rolls";
const FRESH = 45000, OLD = 5 * 60000, seen = new Set(), recent = [];
const waiting = () => recent.filter((r) => !r.used && r.ab && Date.now() - r.got < FRESH);

export function startDdb(isGM) {
  OBR.broadcast.onMessage(DDB_ROLLS, async ({ data }) => {
    if (!isGM() || !Array.isArray(data?.rolls)) return;
    const s = await getSettings(), rolls = data.rolls.map(readRoll).filter((r) => r && !seen.has(r.id) && !(r.at && Date.now() - r.at > OLD));
    if (!rolls.length) return;
    for (const r of rolls) { seen.add(r.id); r.got = Date.now(); recent.push(r); }
    if (recent.length > 60) recent.splice(0, recent.length - 60);
    if (s.logDdb) note(rolls.map((r) => `${r.who} on D&D Beyond: ${r.what} ${r.total}${r.dice ? ` (${r.dice})` : ""}.`));
    tell({ type: "ddb", rolls: waiting() });
    if (s.ddbChecks) setTimeout(() => rolls.forEach((r) => settle(r)), 900); // the roll window gets first pick
  });
  OBR.broadcast.onMessage(CHANNEL, ({ data }) => {
    if (data?.type === "ddb-ask" && waiting().length) tell({ type: "ddb", rolls: waiting() });
    if (data?.type === "ddb-used") for (const r of recent) if (data.ids.includes(r.id)) r.used = true;
  });
}
async function settle(r) {
  if (r.used || !(r.ab || r.death)) return;
  const units = unitsFrom(await OBR.scene.items.getItems(isToken)), u = units.find((x) => x.ddbId === r.ddbId), said = `${r.total} on D&D Beyond`;
  if (!u) return;
  if (r.death) {
    if (u.hp > 0 || dsDone(u.ds) || !(await getSettings()).deathSaves) return;
    r.used = true;
    return act((us) => ({ log: deathSave(us.find((x) => x.id === u.id), r.total, r.nat) }));
  }
  if (r.ab === "con" && u.chk) {
    r.used = true;
    const dc = u.chk, ok = r.total >= dc;
    return act((us) => { const x = us.find((y) => y.id === u.id), log = [`${x.name} concentration: ${said} against DC ${dc}, ${ok ? "holds" : "fails"}.`]; x.chk = 0; if (!ok) log.push(...endConc(x, us)); return { log }; });
  }
  const b = await getBattle(), n = (b.notes || []).find((x) => x.k === "save" && x.id === u.id && x.ab === r.ab);
  if (!n) return;
  r.used = true;
  const ok = r.total >= n.dc;
  await act((us) => { const x = us.find((y) => y.id === u.id); if (ok) x.conds = x.conds.filter((c) => c.sv?.of !== n.of); return { log: [`${x.name} against ${n.of}: ${said}, ${ok ? "saved" : "failed"}.`] }; });
  const now = await getBattle(); await OBR.scene.setMetadata({ [BATTLE_KEY]: { ...now, notes: (now.notes || []).filter((x) => !(x.k === "save" && x.id === n.id && x.of === n.of)) } });
}
