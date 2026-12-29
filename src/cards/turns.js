// Turn order with enemy groups, what happens as turns change, and the GM's reminders. Pure.
import { order, startTurn, endTurn, buildCard, legendaryMax, left } from "./model.js";

const num = (v) => (Number.isFinite(+v) ? +v : 0);
export const isDown = (u) => !u.party && u.maxHp > 0 && u.hp <= 0; // heroes at 0 still get turns, for death saves
const byInit = (a, b) => (b.init ?? -99) - (a.init ?? -99) || b.dex - a.dex || a.name.localeCompare(b.name, undefined, { numeric: true });

// One entry per turn: a creature, or a whole group when groups share initiative
export function slots(units, shared = true) {
  const out = [], by = new Map();
  for (const u of order(units)) {
    if (shared && u.grp && !u.party) {
      let s = by.get(u.grp);
      if (!s) { s = { key: `g:${u.grp}`, grp: u.grp, name: u.grp, units: [], init: null, dex: 0 }; by.set(u.grp, s); out.push(s); }
      s.units.push(u); if (u.init != null) s.init = Math.max(s.init ?? -99, u.init); s.dex = Math.max(s.dex, num(u.stats.dex));
    } else out.push({ key: u.id, name: u.name, units: [u], init: u.init, dex: num(u.stats.dex) });
  }
  for (const s of out) if (s.grp) s.units.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return out.sort(byInit);
}
export const slotOf = (list, id) => list.findIndex((s) => s.units.some((u) => u.id === id));
export function activeIds(units, battle, shared) {
  if (!battle?.on) return new Set();
  const list = slots(units, shared), s = list[slotOf(list, battle.turn)];
  return new Set(s ? s.units.filter((u) => !isDown(u)).map((u) => u.id) : []);
}

export function advance(units, battle, { to = null, shared = true, reminders = true, rnd } = {}) {
  const list = slots(units, shared), log = [], n = list.length, i = slotOf(list, battle.turn);
  let next = null, round = battle.round || 1;
  if (to) next = list[slotOf(list, to)];
  else {
    // if whoever's turn it was has gone from the map, carry on from their place in the order
    const after = battle.on && battle.pos != null ? list.findIndex((s) => (s.init ?? -99) < battle.pos) : 0;
    const start = i >= 0 ? i + 1 : after < 0 ? n : after;
    for (let k = start; k < start + n; k++) if (!list[k % n].units.every(isDown)) { next = list[k % n]; if (k >= n) round++; break; }
  }
  if (!next) return { battle, log };
  const prev = i >= 0 && !(to && list[i] === next) ? list[i] : null, notes = [];
  if (prev) for (const u of prev.units) log.push(...endTurn(u, units));
  const up = next.units.filter((u) => !isDown(u)), acting = up.length ? up : next.units;
  for (const u of acting) { const l = startTurn(u, rnd); log.push(...l); for (const t of l) notes.push({ id: u.id, k: "info", t }); }
  log.unshift(`Round ${round}: ${next.name}.`);
  if (reminders) notes.push(...remind(units, acting, prev)); else notes.length = 0;
  return { battle: { on: true, round, turn: acting[0].id, pos: next.init ?? null, ...(notes.length ? { notes: notes.slice(0, 10) } : {}) }, log };
}

const SAVE = { str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma" };
export function regenOf(u) {
  for (const t of u.lists.traits || []) {
    const s = String(t.description).replace(/[[\]*_]/g, "");
    if (!/start of (?:each of )?(?:its|their|his|her) (?:next )?turns?/i.test(s)) continue;
    const m = /regains?\s+(\d+)\s*(?:\([^)]*\)\s*)?(?:hit points|hp)\b/i.exec(s);
    if (m) return { n: +m[1], name: t.name.replace(/\s*\(.*\)$/, ""), unless: (/(?:if|unless) [^.]*(?:takes?|damage)[^.]*\./i.exec(s) || [])[0] || "" };
  }
  return null;
}
export function remind(units, acting, prev) {
  const out = [];
  for (const u of acting) {
    if (u.party && u.maxHp > 0 && u.hp <= 0) out.push({ id: u.id, k: "info", t: `${u.name} is at 0 HP: death saving throw.` });
    const r = regenOf(u);
    if (r && u.hp > 0 && u.hp < u.maxHp) out.push({ id: u.id, k: "regen", n: r.n, t: `${u.name}: ${r.name}, ${r.n} HP.${r.unless ? ` ${r.unless[0].toUpperCase()}${r.unless.slice(1)}` : ""}` });
    const seen = new Set();
    for (const c of u.conds) {
      if (c.sv && !seen.has(c.sv.of)) { seen.add(c.sv.of); out.push({ id: u.id, k: "save", ab: c.sv.ab, dc: c.sv.dc, of: c.sv.of, t: `End of turn: ${u.name} repeats the ${SAVE[c.sv.ab]} save against ${c.sv.of}, DC ${c.sv.dc}.` }); }
      if (c.r === 1) out.push({ id: u.id, k: "info", t: `${c.n} on ${u.name} ends after this turn.` });
    }
  }
  // legendary actions come right after someone else's turn
  if (prev) for (const u of order(units)) {
    if (isDown(u) || u.party || acting.includes(u) || prev.units.includes(u) || !(u.lists.legendary || []).length) continue;
    const n = left(u, "la", legendaryMax(u));
    if (n && buildCard(u).sections.some((s) => s.key === "legendary")) out.unshift({ id: u.id, k: "la", t: `${u.name} can act now: ${n} legendary action${n > 1 ? "s" : ""} left.` });
  }
  return out;
}

// What the big screen shows: whoever is acting, then who follows. Hidden creatures are left out entirely.
export function upcoming(units, battle, shared, count = 3) {
  if (!battle?.on) return null;
  const list = slots(units, shared), i = slotOf(list, battle.turn), seen = (s) => s.units.filter((u) => u.visible && !isDown(u));
  const show = (s) => { const l = seen(s); return { name: s.grp && l.length > 1 ? `${s.grp} ×${l.length}` : s.grp && l.length ? l[0].name : s.name, img: l[0]?.img || "", party: !!l[0]?.party }; };
  const now = i >= 0 && seen(list[i]).length ? show(list[i]) : null, then = [];
  for (let k = 1; k < list.length && then.length < count; k++) { const s = list[(Math.max(i, 0) + k) % list.length]; if (seen(s).length) then.push(show(s)); }
  return now || then.length ? { round: battle.round || 1, now, then } : null;
}

// ------------------------------------------------------------ groups

export const baseName = (n) => String(n).replace(/\s*(?:#?\d+|\(\d+\)|\b[A-Z])\s*$/, "").trim() || String(n);
function freeName(units, want) { const used = new Set(units.map((u) => u.grp).filter(Boolean)); let n = want, k = 2; while (used.has(n)) n = `${want} ${k++}`; return n; }
export function setInit(units, u, v, shared) { for (const x of shared && u.grp ? units.filter((y) => y.grp === u.grp && y.in) : [u]) x.init = v; }
export function makeGroup(units, ids, { name = "", shared = true } = {}) {
  const who = units.filter((u) => ids.includes(u.id) && !u.party && u.sheet);
  if (who.length < 2) return null;
  for (const u of who) u.grp = "";
  const bases = new Set(who.map((u) => baseName(u.name)));
  const g = freeName(units, name.trim().slice(0, 30) || (bases.size === 1 ? [...bases][0] : "Group")), inits = who.filter((u) => u.in && u.init != null).map((u) => u.init);
  for (const u of who) { u.grp = g; if (shared && u.in && inits.length) u.init = Math.max(...inits); }
  return g;
}
export function groupAlike(units, shared) {
  const by = new Map(), made = [];
  for (const u of units) if (!u.party && u.sheet && !u.grp) { const b = baseName(u.name); by.set(b, [...(by.get(b) || []), u.id]); }
  for (const [name, ids] of by) if (ids.length > 1) made.push(makeGroup(units, ids, { name, shared }));
  return made;
}
// Take creatures out of the fight. If that empties the current turn, play moves on.
export function takeOut(units, battle, ids, opts = {}) {
  const list = slots(units, opts.shared), i = slotOf(list, battle.turn), gone = new Set(ids), stays = (s) => s.units.some((u) => !gone.has(u.id) && !isDown(u));
  let to = null, round = battle.round || 1;
  if (battle.on && i >= 0 && !list[i].units.some((u) => !gone.has(u.id))) for (let k = i + 1; k < i + list.length; k++) if (stays(list[k % list.length])) { to = list[k % list.length].units.find((u) => !gone.has(u.id) && !isDown(u)).id; if (k >= list.length) round++; break; }
  for (const u of units) if (gone.has(u.id)) { u.in = false; u.init = null; }
  if (to) return advance(units, { ...battle, round }, { ...opts, to });
  if (battle.on && i >= 0 && gone.has(battle.turn)) { const s = list[i].units.find((u) => !gone.has(u.id)); return { battle: { ...battle, turn: s?.id || null }, log: [] }; }
  return { log: [] };
}
