// The roll panel: every roll is described once, here, and shown on whichever screens want it.
// roll: { id, who, what, img, priv, blocks: [{ l, n, s, tone }], list: [{ l, n, s, mark, tone }], foot }
import { OBR, tell, getMine } from "./obr.js";
import { PLUGIN } from "./model.js";

export const ROLLS = `${PLUGIN}/rolls`;
export const newRoll = () => crypto.randomUUID();
// Returns whether this screen shows it, so callers can fall back to a message. Rolls only the
// roller may see, or that would name a hidden creature, never leave this computer.
export async function showRoll(roll, { priv = true, hidden = false } = {}) {
  const only = priv || hidden, from = /(tracker|card)\.html/.exec(location.pathname)?.[1] || "", data = { id: newRoll(), blocks: [], list: [], ...roll, priv: only };
  tell({ type: "roll", roll: { ...data, from } });
  if (!only) OBR.broadcast.sendMessage(ROLLS, data, { destination: "REMOTE" }).catch(() => {});
  return (await getMine(await OBR.player.getRole())).myRolls;
}
export const tone = (nat) => (nat === 20 ? "crit" : nat === 1 ? "fumble" : "");
const some = (v, n) => String(v ?? "").slice(0, n);
// Whatever arrives from another player's browser is cut down to plain short text
export function cleanRoll(r) {
  if (!r || typeof r !== "object") return null;
  const row = (x) => ({ l: some(x?.l, 60), n: some(x?.n, 12), s: some(x?.s, 160), mark: some(x?.mark, 12), tone: ["crit", "fumble", "good", "bad"].includes(x?.tone) ? x.tone : "" }), l = (x) => (Array.isArray(x) ? x : []);
  return { id: some(r.id, 60), who: some(r.who, 60), what: some(r.what, 80), img: /^https:\/\//.test(r.img || "") ? some(r.img, 600) : "", priv: !!r.priv, from: some(r.from, 8), blocks: l(r.blocks).slice(0, 3).map(row), list: l(r.list).slice(0, 40).map(row), foot: some(r.foot, 160) };
}
// Size before scaling: header, the big numbers, then a line each
export const ROLL_W = 340, ROLL_SIZES = [1, 1.3, 1.7, 2.2, 2.8];
export const rollHeight = (r) => 66 + (r.blocks.length ? 104 : 0) + (r.list.length ? 6 + Math.min(8, r.list.length) * 34 : 0) + (r.foot ? 23 : 0);
