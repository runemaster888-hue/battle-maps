// What conditions do to a d20, by the 2024 rules. Pure. m: 1 advantage, -1 disadvantage, 0 neither.
const has = (u, n) => u.conds.some((c) => c.n === n);
const first = (u, l) => l.find((n) => has(u, n));
const sum = (l) => { const up = l.some((x) => x[0] > 0), down = l.some((x) => x[0] < 0); return { m: up === down ? 0 : up ? 1 : -1, why: l.map((x) => x[1]).join(", ") }; };

// feet: how far apart they are, when both are on the map
export function attackEdge(u, x, { feet = null, melee = true } = {}) {
  const l = [], near = feet == null ? melee : feet <= 5;
  if (u) {
    for (const n of ["Blinded", "Frightened", "Poisoned", "Prone", "Restrained"]) if (has(u, n)) l.push([-1, `${u.name} is ${n}`]);
    if (has(u, "Invisible")) l.push([1, `${u.name} is Invisible`]);
  }
  if (x) {
    const open = first(x, ["Unconscious", "Paralyzed", "Petrified", "Stunned", "Restrained", "Blinded"]);
    if (open) l.push([1, `${x.name} is ${open}`]);
    if (has(x, "Prone") && open !== "Unconscious") l.push([near ? 1 : -1, `${x.name} is Prone${near ? "" : " and not within 5 ft"}`]);
    if (has(x, "Invisible")) l.push([-1, `${x.name} is Invisible`]);
  }
  const out = x && near ? first(x, ["Unconscious", "Paralyzed"]) : "";
  return { ...sum(l), crit: out ? `${x.name} is ${out}, within 5 ft` : "" };
}
export function saveEdge(x, ab, { magic = false } = {}) {
  const stuck = (ab === "str" || ab === "dex") && first(x, ["Unconscious", "Paralyzed", "Petrified", "Stunned"]);
  if (stuck) return { m: 0, fail: true, why: stuck };
  const l = [];
  if (ab === "dex" && has(x, "Restrained")) l.push([-1, "Restrained"]);
  if (magic && (x.lists?.traits || []).some((t) => /^magic resistance/i.test(t.name))) l.push([1, "Magic Resistance"]);
  return { ...sum(l), fail: false };
}
export function checkEdge(u) { return sum(["Poisoned", "Frightened"].filter((n) => has(u, n)).map((n) => [-1, `${u.name} is ${n}`])); }
export const immuneTo = (u, cond) => new RegExp(`\\b${String(cond).replace(/[^\w ]/g, "")}\\b`, "i").test(u.info?.conditionImmunity || "") && !!cond;
export const edgeText = (e) => (!e.why ? "" : e.m > 0 ? `Advantage: ${e.why}.` : e.m < 0 ? `Disadvantage: ${e.why}.` : `Evens out: ${e.why}.`);
