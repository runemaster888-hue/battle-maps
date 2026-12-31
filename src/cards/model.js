// A unit in the fight and what can happen to it. Pure: takes token metadata, returns plain
// objects, and changes are written back by obr.js.
//
// The sheet (HP, AC, abilities, actions…) lives in Forge!'s own metadata keys, so Battle
// Tokens and the D&D Beyond bridge keep working and Forge! can run beside this. Everything
// that is ours (uses spent, conditions, concentration) lives under UNIT_KEY.
import { FORGE_NS, FORGE_NAME, fromForge } from "../tokens/forge.js";
import { ABIL, parseAbility, parseSpellcasting, slug } from "./parse.js";

export const PLUGIN = "io.github.runemaster888-hue.battle-cards";
export const UNIT_KEY = `${PLUGIN}/unit`;
export const BATTLE_KEY = `${PLUGIN}/battle`;     // scene: { on, round, turn }
export const SETTINGS_KEY = `${PLUGIN}/settings`; // room
export const TAKEN_KEY = "io.github.runemaster888-hue.battle-maps/taken"; // Battle Maps' loot list: what the party took
export const DDB_LINK = "rodeo.ddb-forge-bridge/link";
export const K = { hp: `${FORGE_NS}Z005`, maxHp: `${FORGE_NS}Z006`, temp: `${FORGE_NS}Z042`, init: `${FORGE_NS}init`, name: FORGE_NAME };

// Switches the pure rules below need to know about; obr.js keeps them in step with the settings
export const RULES = { deathSaves: true, areas: true };

export const mod = (n) => Math.floor(((n ?? 10) - 10) / 2);
export const signed = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (v, d = 0) => (Number.isFinite(+v) && v !== "" && v != null ? +v : d);
const crNum = (cr) => { const m = /^(\d+)\/(\d+)$/.exec(String(cr ?? "")); return m ? m[1] / m[2] : num(cr); };

export const hasSheet = (meta) => !!meta && (num(meta[K.maxHp]) > 0 || num(meta[K.hp]) > 0);
export const isParty = (meta) => (meta?.[UNIT_KEY]?.side ? meta[UNIT_KEY].side === "party" : !!meta?.[DDB_LINK]?.ddbId);

// HP on the D&D Beyond sheet the last time the bridge looked
const sheetHp = (link) => (link?.ddbId && Number.isFinite(link.last?.hp) ? { hp: link.last.hp, temp: num(link.last.tempHp) } : null);
export const offSheet = (u) => !!u.sheetHp && (u.sheetHp.hp !== u.hp || u.sheetHp.temp !== u.temp);

export function readUnit(item) {
  const m = item.metadata || {}, own = m[UNIT_KEY] || {}, sheet = fromForge(m);
  const s = sheet.stats, maxHp = num(m[K.maxHp], num(m[K.hp]));
  const u = {
    id: item.id, name: String(item.text?.plainText || m[K.name] || item.name || "Unnamed").trim(), img: item.image?.url || "", visible: item.visible !== false, owner: item.createdUserId,
    sheet: hasSheet(m), party: isParty(m), ddb: !!m[DDB_LINK]?.ddbId, ddbId: m[DDB_LINK]?.ddbId ?? null, sheetHp: sheetHp(m[DDB_LINK]),
    hp: num(m[K.hp], maxHp), maxHp, temp: num(m[K.temp]), init: num(m[K.init]) || null, ac: num(s.ac, 10),
    stats: s, info: sheet.info, lists: sheet.lists,
    in: !!own.in, used: { ...own.used }, conds: (own.conds || []).map((c) => ({ ...c })), conc: own.conc || null, chk: own.chk || 0, taken: m[TAKEN_KEY] || [], lair: !!own.lair, boss: !!own.boss, side: own.side || null, initBonus: own.initBonus ?? null, laMax: own.laMax || 0, grp: own.grp || "", res: !!own.res,
  };
  u.ds = u.hp <= 0 && own.ds ? { s: num(own.ds.s), f: num(own.ds.f) } : null; // death saves only mean something at 0
  u.prof = num(s.prof, 2);
  u.level = num(s.level) || Math.max(1, Math.round(crNum(s.cr)));
  return u;
}

// What obr.js should write for a unit
export function writeUnit(u) {
  const own = { in: u.in };
  const used = Object.fromEntries(Object.entries(u.used).filter(([, v]) => v > 0));
  if (Object.keys(used).length) own.used = used;
  if (u.conds.length) own.conds = u.conds.map((c) => ({ ...c })); // a copy: act() compares before and after
  for (const k of ["conc", "chk", "lair", "boss", "side", "laMax", "grp", "res"]) if (u[k]) own[k] = u[k];
  if (u.initBonus != null) own.initBonus = u.initBonus;
  if (u.ds && u.hp <= 0 && (u.ds.s || u.ds.f)) own.ds = { ...u.ds };
  return { [K.hp]: u.hp, [K.temp]: u.temp, [K.init]: u.init || 0, [UNIT_KEY]: own };
}

export function saveBonus(u, ab) {
  const v = u.stats[`${ab}Save`];
  if (v != null) return v;
  const m = new RegExp(`\\b${ab}\\w*\\s*([+\\-−]\\s*\\d+)`, "i").exec(u.info.savingThrows || "");
  return m ? +m[1].replace("−", "-").replace(/\s/g, "") : mod(u.stats[ab]);
}
// Initiative isn't in Forge's sheet. When a token carries an unedited stat block, its scores and
// CR say which monster it is, whatever the token is called.
let inits = new Map();
const print = (a, cr) => [...ABIL.map((x) => a[x] ?? 10), crNum(cr)].join("|");
export function setInitTable(monsters) {
  inits = new Map();
  for (const x of monsters) { if (x.init == null) continue; const k = print(x.abilities, x.cr); inits.set(k, inits.has(k) && inits.get(k) !== x.init ? null : x.init); }
}
export const initBonus = (u) => u.initBonus ?? (u.party ? null : inits.get(print(u.stats, u.stats.cr))) ?? mod(u.stats.dex);

// ------------------------------------------------------------ the card's sections

const SECTIONS = [["traits", "Traits"], ["actions", "Actions"], ["bonusActions", "Bonus actions"], ["reactions", "Reactions"], ["legendary", "Legendary actions"]];
export function buildCard(u) {
  const out = { sections: [], spells: [], caster: { dc: null, hit: null, mod: 0, level: u.level } };
  const best = Math.max(...["int", "wis", "cha"].map((a) => mod(u.stats[a])));
  for (const [key, title] of SECTIONS) {
    const items = [];
    for (const e of u.lists[key] || []) {
      if (/^spellcasting|innate spellcasting/i.test(e.name)) {
        const c = parseSpellcasting(e);
        out.caster.dc ??= c.dc; out.caster.hit ??= c.hit;
        out.spells.push(...c.spells);
        if (c.spells.length) continue;
      }
      const a = parseAbility(e);
      a.key = `${key}:${slug(a.base)}`;
      if (key === "legendary") {
        a.la = +(/costs? (\d+) actions?/i.exec(e.name) || [])[1] || 1;
        // "The dragon uses Spellcasting to cast Command": open that spell
        const cast = /\bcasts? ([A-Z][A-Za-z'’/ -]+?)(?=[,.(]| using| in response|$)/.exec(a.text);
        if (cast && a.kind === "use") a.casts = cast[1].trim();
      }
      if (a.kind === "attack" || a.kind === "save") a.src = key;
      items.push(a);
    }
    if (items.length) out.sections.push({ key, title, items });
  }
  for (const e of u.lists.spells || []) {
    const name = e.name.replace(/\s*\(.*\)\s*$/, "").trim();
    if (!out.spells.some((s) => slug(s.name) === slug(name))) out.spells.push({ name, group: "", text: e.description });
  }
  const c = out.caster;
  c.dc ??= 8 + u.prof + best; c.hit ??= c.dc - 8; c.mod = c.dc - 8 - u.prof;
  return out;
}
export const maxOf = (u, uses) => (u.lair && uses.lair ? uses.lair : uses.max);
export const legendaryMax = (u) => (u.laMax || 3) + (u.lair ? 1 : 0);
export const left = (u, key, max) => Math.max(0, max - (u.used[key] || 0));
export const useKey = (a) => a.uses?.key || a.key;

export function canUse(u, a) {
  if (a.uses && left(u, useKey(a), maxOf(u, a.uses)) < 1) return a.uses.kind === "recharge" ? "Needs to recharge" : "No uses left";
  if (a.la && left(u, "la", legendaryMax(u)) < a.la) return "No legendary actions left";
  if (a.perRound && u.used[`ro:${a.key}`]) return "Used this round";
  return "";
}
export function spend(u, a) {
  const add = (k, n = 1) => { u.used[k] = (u.used[k] || 0) + n; };
  if (a.uses) add(useKey(a));
  if (a.la) add("la", a.la);
  if (a.perRound) add(`ro:${a.key}`);
}

// ------------------------------------------------------------ damage, healing, effects

// Damage types named in "Cold, Lightning; Slashing from nonmagical attacks". Anything with a
// condition on it is left for the GM to judge.
export function typesIn(text) {
  const out = new Set();
  for (const part of String(text || "").toLowerCase().split(";")) {
    if (/nonmagical|except|while|from /.test(part)) continue;
    for (const w of part.split(/[^a-z]+/)) if (w) out.add(w);
  }
  return out;
}
export function adjust(u, parts) {
  const res = typesIn(u.info.resistance), imm = typesIn(u.info.immunity), vul = typesIn(u.info.vulnerable);
  return parts.reduce((sum, [n, t]) => {
    if (imm.has(t)) return sum;
    let v = Math.max(0, n);
    if (res.has(t)) v = Math.floor(v / 2);
    if (vul.has(t)) v *= 2;
    return sum + v;
  }, 0);
}
export const bloodied = (u) => u.maxHp > 0 && u.hp > 0 && u.hp <= u.maxHp / 2;

// parts: [[amount, type]]. Returns log lines.
export function hurt(u, parts, { crit = false } = {}) {
  const out = u.hp <= 0;
  const raw = parts.reduce((s, p) => s + Math.max(0, p[0]), 0), n = adjust(u, parts), soak = Math.min(u.temp, n), was = bloodied(u);
  u.temp -= soak;
  u.hp = Math.max(0, u.hp - (n - soak));
  const log = [`${u.name} takes ${n} damage${n !== raw ? ` (${raw} before resistances)` : ""}.`];
  if (out && u.party && n > 0 && RULES.deathSaves) log.push(...failDeath(u, crit ? 2 : 1));
  else if (!u.hp) { log.push(`${u.name} is at 0 HP.`); u.chk = 0; u.ds = null; }
  else {
    if (!was && bloodied(u)) log.push(`${u.name} is Bloodied.`);
    if (u.conc && n > 0) u.chk = Math.max(u.chk, Math.min(30, Math.max(10, Math.floor(n / 2))));
  }
  return log;
}
export function heal(u, n) { const b = u.hp; u.hp = Math.min(u.maxHp || Infinity, u.hp + Math.max(0, n)); if (u.hp) u.ds = null; return [`${u.name} regains ${u.hp - b} HP.`]; }
// Death saves: three of either settles it
function failDeath(u, n) { u.ds = { s: u.ds?.s || 0, f: Math.min(3, (u.ds?.f || 0) + n) }; return [u.ds.f >= 3 ? `${u.name} has failed three death saves.` : `${u.name} fails ${n > 1 ? "two death saves" : "a death save"} (${u.ds.f} of 3).`]; }
export const dsDone = (ds) => (ds?.f >= 3 ? "Dead" : ds?.s >= 3 ? "Stable" : "");
export function deathSave(u, total, nat) {
  if (u.hp > 0 || dsDone(u.ds)) return [];
  if (nat === 20) { u.hp = 1; u.ds = null; return [`${u.name} rolls a 20 on the death save and is back up with 1 HP.`]; }
  if (nat === 1) return failDeath(u, 2);
  if (total < 10) return failDeath(u, 1);
  u.ds = { f: u.ds?.f || 0, s: Math.min(3, (u.ds?.s || 0) + 1) };
  return [u.ds.s >= 3 ? `${u.name} is stable.` : `${u.name} makes a death save (${u.ds.s} of 3).`];
}
export function giveTemp(u, n) { u.temp = Math.max(u.temp, n); return [`${u.name} has ${u.temp} temporary HP.`]; }
export function addCond(u, n, { r = null, src = null, sv = null } = {}) {
  const c = u.conds.find((x) => x.n === n);
  if (c) { c.r = r == null || c.r == null ? null : Math.max(c.r, r); if (src) c.src = src; if (sv) c.sv = sv; } else u.conds.push({ n, ...(r ? { r } : {}), ...(src ? { src } : {}), ...(sv ? { sv } : {}) });
}
// Stop concentrating; effects that came from it end on everyone
export function endConc(u, units) {
  if (!u.conc) return [];
  const src = `${u.id}:${u.conc}`, log = [`${u.name} stops concentrating on ${u.conc}.`];
  for (const x of units) {
    const gone = x.conds.filter((c) => c.src === src);
    if (gone.length) { x.conds = x.conds.filter((c) => c.src !== src); log.push(`${x.name}: ${gone.map((c) => c.n).join(", ")} ends.`); }
  }
  u.conc = null; u.chk = 0;
  return log;
}

// ------------------------------------------------------------ turns

export const order = (units) => units.filter((u) => u.in).sort((a, b) => (b.init ?? -99) - (a.init ?? -99) || num(b.stats.dex) - num(a.stats.dex) || a.name.localeCompare(b.name, undefined, { numeric: true }) || (a.id < b.id ? -1 : 1));

// Start of a turn: legendary actions and once-a-round actions come back, recharge rolls are made
export function startTurn(u, rnd = (n) => 1 + Math.floor(Math.random() * n)) {
  const log = [];
  delete u.used.la;
  for (const k of Object.keys(u.used)) if (k.startsWith("ro:")) delete u.used[k];
  for (const s of buildCard(u).sections) for (const a of s.items) {
    if (a.uses?.kind !== "recharge" || !u.used[useKey(a)]) continue;
    const r = rnd(6), ok = r >= a.uses.from;
    if (ok) delete u.used[useKey(a)];
    log.push(`${u.name}: ${a.base} recharge roll ${r}, ${ok ? "ready" : "not yet"}.`);
  }
  return log;
}
// End of a turn: this unit's timed effects count down
export function endTurn(u, units) {
  const log = [];
  for (const c of u.conds) if (c.r) c.r -= 1;
  const gone = u.conds.filter((c) => c.r === 0);
  if (gone.length) { u.conds = u.conds.filter((c) => c.r !== 0); log.push(`${u.name}: ${gone.map((c) => c.n).join(", ")} ends.`); }
  return log;
}
export { ABIL };
