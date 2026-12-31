// Lines the tracker and the card share: HP that doesn't match the sheet, and death saves.
import { act } from "./obr.js";
import { offSheet, deathSave, dsDone, signed } from "./model.js";
import { esc, toast } from "./ui.js";

const sheet = (h) => `${h.hp} HP${h.temp ? ` +${h.temp} temp` : ""}`;
export const sheetHtml = (u, s) => (s.ddbHp === "none" || !offSheet(u) ? "" : `<div class="note wide off"><span>D&amp;D Beyond says ${esc(sheet(u.sheetHp))}</span><button data-a="usesheet" data-id="${esc(u.id)}" title="Set HP here to what the sheet says">Use it</button></div>`);
const dots = (u, k, n) => `<span class="pips ds-${k}">${[0, 1, 2].map((i) => `<button data-a="ds" data-id="${esc(u.id)}" data-k="${k}" data-i="${i}" class="${i < n ? "on" : ""}" aria-label="${k === "s" ? "Success" : "Failure"} ${i + 1}, ${i < n ? "marked" : "open"}"></button>`).join("")}</span>`;
export const deathHtml = (u, s) => (!s.deathSaves || !u.party || u.hp > 0 || !u.maxHp ? "" : `<div class="note wide ds"><span>${dsDone(u.ds) || "Death saves"}</span>${dots(u, "s", u.ds?.s || 0)}${dots(u, "f", u.ds?.f || 0)}${dsDone(u.ds) ? "" : `<button data-a="dsroll" data-id="${esc(u.id)}">Roll</button>`}</div>`);

export const lineActions = (units, dice, settings) => ({
  usesheet: (d) => act((us) => { const u = us.find((x) => x.id === d.id); if (!u?.sheetHp) return; u.hp = u.sheetHp.hp; u.temp = u.sheetHp.temp; if (u.hp) u.ds = null; return { log: [`${u.name} set to ${sheet(u.sheetHp)}, as on D&D Beyond.`] }; }),
  // tapping the last filled dot empties it, any other fills up to there
  ds: (d) => act((us) => { const u = us.find((x) => x.id === d.id), i = +d.i, now = u.ds || { s: 0, f: 0 }; u.ds = { ...now, [d.k]: now[d.k] === i + 1 ? i : i + 1 }; return { log: [`${u.name} death saves: ${u.ds.s} made, ${u.ds.f} failed.`] }; }),
  async dsroll(d) {
    const u = units().find((x) => x.id === d.id), s = settings();
    const r = (await dice.roll([{ id: "x", label: `${u.name} death save`, f: signed(0), adv: 0 }], { mode: s.dice, target: s.priv ? "self" : "everyone", popup: s.popup, hidden: !u.visible, show: { who: u.name, img: u.img, what: "Death save" } })).r.x;
    await act((us) => { const log = deathSave(us.find((x) => x.id === u.id), r.total, r.nat); if (log[0]) toast(log[0]); return { log }; });
  },
});
