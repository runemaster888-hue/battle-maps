// The GM's turn reminders, shown in the tracker and on the card
import { OBR, act, getBattle, getSettings, showCard } from "./obr.js";
import { BATTLE_KEY, heal, saveBonus, signed } from "./model.js";
import { saveEdge, edgeText } from "./edge.js";
import { esc, toast } from "./ui.js";
const BTN = { regen: (n) => `Regain ${n.n}`, save: (n, u) => (u?.party ? "Saved" : "Roll save"), la: () => "Card" };
export const notesHtml = (battle, units) => (battle.on && battle.notes?.length ? `<div class="notes" role="status">${battle.notes.map((n, i) => `<div><span>${esc(n.t)}</span>${BTN[n.k] ? `<button data-a="note" data-i="${i}">${BTN[n.k](n, units.find((u) => u.id === n.id))}</button>` : ""}<button class="nx" data-a="unnote" data-i="${i}" aria-label="Dismiss">×</button></div>`).join("")}</div>` : "");
const drop = async (i) => { const b = await getBattle(); await OBR.scene.setMetadata({ [BATTLE_KEY]: { ...b, notes: (b.notes || []).filter((_, k) => k !== i) } }); };
export const noteActions = (battle, units, dice) => ({
  unnote: (d) => drop(+d.i),
  async note(d) {
    const n = battle().notes?.[d.i], u = units().find((x) => x.id === n?.id); if (!n || !u) return;
    if (n.k === "la") return showCard(u.id);
    if (n.k === "regen") await act((us) => ({ log: heal(us.find((x) => x.id === u.id), n.n) }));
    if (n.k === "save") {
      let ok = true, line = `${u.name} saves against ${n.of}.`;
      if (!u.party) { const s = await getSettings(), b = saveBonus(u, n.ab), e = s.condRolls ? saveEdge(u, n.ab) : { m: 0, why: "" }, r = await dice.roll([{ id: "x", label: `${u.name} save`, f: signed(b).replace("−", "-"), adv: e.m }], { mode: s.dice, target: s.priv ? "self" : "everyone", popup: s.popup, hidden: !u.visible, show: { who: u.name, img: u.img, what: `Save against ${n.of}`, foot: e.fail ? `Fails without a roll: ${e.why}.` : edgeText(e), l: `DC ${n.dc}` } }); ok = !e.fail && r.r.x.total >= n.dc; line = `${u.name} against ${n.of}: ${r.r.x.text} = ${r.r.x.total}, DC ${n.dc}, ${ok ? "it ends" : "still affected"}.`; }
      toast(line);
      await act((us) => { if (ok) { const x = us.find((y) => y.id === u.id); x.conds = x.conds.filter((c) => c.sv?.of !== n.of); } return { log: [line] }; });
    }
    await drop(+d.i);
  },
});
