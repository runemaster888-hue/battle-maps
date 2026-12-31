// What a D&D Beyond roll is for. Pure. Text is cut short, since it comes from another extension.
const AB = ["str", "dex", "con", "int", "wis", "cha"], cut = (v, n) => String(v ?? "").slice(0, n);
export function readRoll(r) {
  if (!r || r.id == null || !Number.isFinite(+r.total) || !Number.isFinite(+r.ddbId)) return null;
  const action = cut(r.action, 60).trim(), kind = cut(r.kind, 20).toLowerCase(), death = /\bdeath\b/i.test(action) && kind !== "damage" && kind !== "to hit";
  const ab = !death && kind === "save" ? AB.find((a) => action.toLowerCase().startsWith(a)) || "" : "";
  return { id: cut(r.id, 80), at: +r.at || null, ddbId: +r.ddbId, who: cut(r.who, 40) || "Someone", total: +r.total, nat: r.nat === 20 || r.nat === 1 ? r.nat : null, dice: cut(r.dice, 40), ab, death, what: death ? "death save" : ab ? `${ab[0].toUpperCase()}${ab.slice(1)} save` : cut([action, kind && !action.toLowerCase().includes(kind) ? kind : ""].filter(Boolean).join(" "), 60) || "roll" };
}
