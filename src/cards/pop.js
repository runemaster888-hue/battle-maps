// The roll window: attacks, saves, spells and healing against chosen targets.
import { OBR, CHANNEL, act, say, tell, getSettings, setSettings } from "./obr.js";
import { RULES, signed, saveBonus, spend, canUse, hurt, heal, adjust, addCond, endConc, left, order } from "./model.js";
import { ABIL, TYPES, parseSpell, atLevel } from "./parse.js";
import { showRoll, newRoll, tone } from "./rolls.js";
import { attackEdge, saveEdge, immuneTo, edgeText } from "./edge.js";
import { areaIn, isArea, inside, feetBetween } from "./area.js";
import { SHAPE, startPlacing, areasReady, look, place, stopPlacing, removeAreas, settleArea } from "./place.js";
import { $, esc, rich, typeOptions, toast } from "./ui.js";

let P = null, ctx = null, sel = []; // sel: tokens selected on the map
let dpi = 150;
// ctx: { units(), items(), dice, gm() }
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const unit = (id) => ctx.units().find((u) => u.id === id);
export function setup(c) {
  ctx = c;
  OBR.player.onChange((p) => { // while targets are being picked, selecting tokens on the map picks them
    const now = p.selection || []; if (now.join() === sel.join()) return;
    sel = now;
    if (!P || P.stage !== "pick" || P.busy) return;
    const pool = targets(P.by).map((u) => u.id), hit = now.filter((i) => pool.includes(i));
    if (hit.length && P.a.kind !== "use") { P.t = P.a.kind === "attack" ? hit.slice(0, 1) : hit; suggest(); draw(); }
  });
  OBR.broadcast.onMessage(CHANNEL, ({ data }) => { if (data?.type === "ddb") fillSaves(data.rolls); });
  startPlacing(() => { ctx.redraw?.(); if (P && !P.busy) draw(); });
  $("pop").addEventListener("close", () => { const p = P; P = null; if (p?.area) leaveArea(p); }); }
export const isOpen = () => !!P;

// ------------------------------------------------------------ the area on the map

// What this ability covers, when Spell Effects is here to draw it
export function areaOf(a, level = 0) {
  if (!RULES.areas || !ctx?.gm() || !areasReady() || a.custom || a.kind === "attack" || a.kind === "note") return null;
  const spec = areaIn(a.text); if (!spec) return null;
  const up = /(?:radius|emanation|cube|cone)[^.]{0,30} increases by (\d+) feet for each (?:spell )?slot level above (?:level )?(\d)/i.exec(a.higher || "");
  return up && level > +up[2] ? { ...spec, size: spec.size + +up[1] * (level - +up[2]) } : spec;
}
const lasting = (a) => (a.spell ? !/^instant/i.test(a.spell.duration || "") : /\b(?:lasts|remains|for (?:1|10) (?:minutes?|hours?))\b/i.test(a.text));
const spellRounds = (a) => a.rounds || (!a.spell && lasting(a) && /\b1 minute\b/i.test(a.text) ? 10 : null);
export async function putArea() {
  const p = P, a = live(), spec = areaOf(P.a, P.level); if (!spec || p.area?.busy) return;
  const old = p.area?.item; p.area = { spec, busy: true, item: null, in: [] }; draw();
  if (old) await removeAreas([old]);
  dpi = await OBR.scene.grid.getDpi();
  const item = await place({ spec, name: p.a.base, caster: p.by, range: +(/^(\d+) f/i.exec(p.a.spell?.range || "") || [])[1] || null, type: a.dmg[0]?.t || "", art: p.s.areaArt, rounds: null, meta: { by: p.by, spell: p.a.base, pending: true } });
  if (P !== p) { if (item) await removeAreas([item]); return; } // closed while aiming
  p.area = item ? { spec, item, in: null, stay: lasting(p.a) } : null;
  syncArea(); draw();
}
// Who is standing in it. Dragging or turning the area on the map picks again.
function syncArea() {
  if (!P?.area?.item || P.stage !== "pick") return;
  const items = ctx.items(), it = items.find((i) => i.id === P.area.item);
  if (!it) { if (P.area.in) { P.area = null; } return; } // deleted on the map, or not here yet
  const own = P.area.spec.shape === "circle" || P.area.spec.shape === "square", me = unit(P.by), ids = new Set(ctx.units().filter((u) => u.sheet && (own || u.id !== P.by)).map((u) => u.id));
  const now = inside(it, items.filter((i) => ids.has(i.id)), dpi, P.s.areaRule);
  if (P.area.in && now.join() === P.area.in.join()) return;
  P.area.in = now;
  const other = P.a.kind === "heal" ? (u) => u.party === me?.party : P.area.spec.side === "foes" ? (u) => u.party !== me?.party : () => true;
  P.t = now.filter((id) => { const u = unit(id); return u && (u.hp > 0 || u.party) && other(u); });
  suggest();
}
export const refresh = () => { if (P) { syncArea(); draw(); } };
async function leaveArea(p) {
  if (p.area.busy) return stopPlacing();
  if (p.area.item && (!p.spent || (!p.area.stay && p.s.areaInst))) await removeAreas([p.area.item]);
}
async function settle(p) {
  const a = p.a, conc = !!a.conc;
  if (conc && p.s.areaConc) await removeAreas(ctx.items().filter((i) => isArea(i) && i.id !== p.area?.item && Object.entries(i.metadata).some(([k, v]) => k.endsWith("battle-cards/area") && v.by === p.by && v.conc)).map((i) => i.id)); // casting it again moves it
  if (p.area?.item) await settleArea(p.area.item, { by: p.by, spell: a.base, conc: conc && p.area.stay, rounds: p.area.stay ? spellRounds(a) : null, ...(a.kind === "save" ? { sv: { ab: a.ab, dc: +a.dc } } : {}) });
}
function areaHtml(a) {
  const spec = areaOf(P.a, P.level), ar = P.area; if (!spec && !ar) return "";
  if (!ar?.item) return `<button class="wide1 area" data-p="area">${spec.shape === "aura" ? `Put the ${SHAPE.aura(spec)} on ${esc(unit(P.by)?.name || "the caster")}` : `Place the ${SHAPE[spec.shape](spec)} on the map`}</button>`;
  const n = ar.in?.length || 0;
  return `<div class="note"><span>${n ? `${n} creature${n > 1 ? "s" : ""} inside.` : "Nobody inside."} ${ar.spec.shape === "aura" ? "It follows its token." : "Drag it on the map to adjust."}</span><button data-p="area">Place again</button><button data-p="noarea">Remove</button></div><div class="chips"><button data-p="stay" aria-pressed="${!!ar.stay}">Leave it on the map afterwards</button></div>`;
}

// ------------------------------------------------------------ conditions and D&D Beyond

const feet = (x, y) => { const l = ctx.items(), p = l.find((i) => i.id === x), q = l.find((i) => i.id === y); return p && q ? feetBetween(p, q, dpi) : null; };
const edgeOn = (id) => attackEdge(unit(P.by), id ? unit(id) : null, { feet: id ? feet(P.by, id) : null, melee: !/^\s*ranged/i.test(P.a.text) });
function setMode(v) { P.m = v; for (const d of P.a.dmg) if (d.when && /attack roll had advantage/i.test(d.when)) P.when[v > 0 ? "add" : "delete"](d.when); }
function suggest() {
  if (!P || P.a.kind !== "attack" || !P.s.condRolls) return;
  P.edge = edgeOn(P.t[0]);
  if (!P.chose) setMode(P.edge.m);
}
const savesOf = (x, a) => (P.s.condRolls ? saveEdge(x, a.ab, { magic: !!a.spell }) : { m: 0, fail: false, why: "" });
const shielded = (ids, conds) => (P.s.condImm ? ids.map(unit).filter(Boolean).flatMap((x) => conds.filter((c) => immuneTo(x, c)).map((c) => `${x.name} can’t be ${c}`)) : []);
// Players' own saves, rolled on D&D Beyond
function fillSaves(rolls) {
  if (!P || P.stage !== "done" || P.a.kind !== "save" || !P.s.ddbSaves) return;
  const a = live(), used = [];
  for (const q of rolls || []) {
    const r = P.res.find((x) => x.hit == null && unit(x.id)?.ddbId === q.ddbId); if (!r || q.ab !== a.ab) continue;
    Object.assign(r, { hit: q.total < +a.dc, total: q.total, roll: q.dice || String(q.total), s: `${q.total} on D&D Beyond` }); used.push(q.id);
  }
  if (!used.length) return;
  tell({ type: "ddb-used", ids: used }); panel(a, {}); draw();
}

export async function openAbility(casterId, a, extra = {}) {
  sel = (await OBR.player.getSelection().catch(() => [])) || [];
  if (extra.targets) sel = [...extra.targets];
  const pool = targets(casterId).map((u) => u.id);
  const s = await getSettings();
  P = { by: casterId, a, t: sel.filter((i) => pool.includes(i)), m: 0, stage: "pick", res: null, busy: false, priv: s.priv, s, level: extra.level || a.spell?.level || 0, on: null, spent: false, note: "" };
  P.on = new Set(a.conds?.filter((c) => c.sure).map((c) => c.n));
  P.when = new Set();
  if (P.a.kind === "attack") P.t = P.t.slice(0, 1);
  if (extra.targets) P.t = extra.targets.filter((i) => pool.includes(i));
  dpi = await OBR.scene.grid.getDpi().catch(() => dpi);
  look(); suggest(); draw();
  if (!$("pop").open) $("pop").showModal();
  if (extra.aim) await putArea();
}
// A save the players force: the GM types in the DC and their damage total
export const openGroup = (ids, sv = null) => openAbility(null, { name: sv?.name ? `Save against ${sv.name}` : "Group save", base: sv?.name || "the group save", kind: "save", custom: true, ab: sv?.ab || "dex", dc: sv?.dc || 15, half: true, amount: "", type: "fire", dmg: [], conds: [], text: "" }, ids ? { targets: ids } : {});

function targets(by) {
  const hit = P?.area?.in || [], all = ctx.units().filter((u) => (u.id !== by || hit.includes(u.id)) && u.sheet), list = order(all);
  return list.length ? [...list, ...all.filter((u) => !u.in && (sel.includes(u.id) || hit.includes(u.id)))] : all;
}
const live = () => {
  const a = P.a;
  if (a.custom) return { ...a, dmg: +a.amount > 0 ? [{ f: String(+a.amount), t: a.type }] : [] };
  const b = P.level ? atLevel(a, P.level) : a;
  return { ...b, dmg: b.dmg.filter((d) => !d.when || P.when.has(d.when)) };
};
const parts = (a, r) => (r.dmg || []).map(([n, t]) => [r.hit ? n : a.half ? Math.floor(n / 2) : 0, t]);
const summary = (a) => {
  const d = a.dmg.map((x) => `${x.f.replace(/([+-])/g, " $1 ")} ${x.t}`).join(" + ");
  const head = a.kind === "attack" ? `${signed(a.hit)} to hit` : a.kind === "save" ? `DC ${a.dc} ${cap(a.ab)} save` : a.kind === "heal" ? `Heals ${a.heal}` : a.kind === "auto" ? "Hits automatically" : "";
  return [head, d, a.half && a.dmg.length ? "half on a success" : ""].filter(Boolean).join(" · ");
};

export function draw() {
  if (!P) return;
  document.body.classList.toggle("placing", !!P.area?.busy);
  if (P.area?.busy) { const sp = P.area.spec; $("pop").innerHTML = `<header><div><h2 id="popname">Click the map</h2><p class="soft">${esc(P.a.base)}, ${SHAPE[sp.shape](sp)}. Esc stops.</p></div><button data-p="stopaim">Cancel</button></header>`; return; }
  const a = live(), raw = P.a, u = P.by && unit(P.by), sp = raw.spell, aim = ["attack", "save", "auto", "heal"].includes(a.kind), list = targets(P.by);
  const block = u && !P.spent ? canUse(u, raw) : "", picked = P.t.filter((id) => list.some((x) => x.id === id));
  const meta = sp ? [sp.level ? `Level ${sp.level}` : "Cantrip", cap(sp.school || "spell"), cap(sp.time || ""), sp.range, sp.components, sp.duration && (sp.concentration ? `Concentration, up to ${sp.duration}` : cap(sp.duration))].filter(Boolean).join(" · ") : "";
  let body = "";
  if (P.stage === "pick") {
    if (raw.custom) body += `<div class="grid4"><label>Save<select id="g-ab" data-g="ab">${ABIL.map((x) => `<option value="${x}" ${x === raw.ab ? "selected" : ""}>${cap(x)}</option>`).join("")}</select></label><label>DC<input id="g-dc" data-g="dc" inputmode="numeric" value="${raw.dc}"></label><label>Damage<input id="g-amt" data-g="amount" inputmode="numeric" placeholder="Total" value="${raw.amount}"></label><label>Type<select id="g-type" data-g="type">${typeOptions(raw.type)}</select></label></div>
      <div class="chips"><button data-p="half" aria-pressed="${!!raw.half}">Half on a success</button></div>`;
    if (raw.up && sp.level) body += `<h3>Cast at level</h3><div class="chips">${Array.from({ length: 10 - sp.level }, (_, i) => sp.level + i).map((l) => `<button data-p="level" data-v="${l}" aria-pressed="${l === P.level}">${l}</button>`).join("")}</div>`;
    if (u) body += areaHtml(a);
    if (aim) body += `<h3>Targets</h3><p class="soft hint">Tap names, or select tokens on the map.${raw.custom ? "" : " With none, it just rolls the dice."}</p><div class="chips">${a.kind === "attack" ? "" : [...new Set(list.map((x) => x.grp).filter(Boolean))].map((g) => { const m = list.filter((x) => x.grp === g && x.hp > 0); return m.length > 1 ? `<button data-p="grp" data-v="${esc(g)}" aria-pressed="${m.every((x) => picked.includes(x.id))}">All ${esc(g)} ×${m.length}</button>` : ""; }).join("")}${list.map((x) => `<button data-p="tgt" data-v="${x.id}" aria-pressed="${picked.includes(x.id)}">${esc(x.name)}</button>`).join("") || `<p class="soft">No other tokens with stats in this scene.</p>`}</div>`;
    if (a.kind === "attack") body += `<h3>Attack roll</h3><div class="chips">${[["Disadvantage", -1], ["Normal", 0], ["Advantage", 1]].map(([n, m]) => `<button data-p="mode" data-v="${m}" aria-pressed="${P.m === m}">${n}</button>`).join("")}</div>${P.s.condRolls && P.edge?.why ? `<p class="soft hint edge">${esc(edgeText(P.edge))}</p>` : ""}${P.s.condRolls && P.edge?.crit ? `<p class="soft hint edge">A hit is critical: ${esc(P.edge.crit)}.</p>` : ""}`;
  } else body += results(a);
  const whens = [...new Set(raw.dmg.map((d) => d.when).filter(Boolean))];
  if (whens.length && P.stage !== "done") body += `<h3>Extra damage</h3><div class="chips">${whens.map((w) => `<button data-p="when" data-v="${esc(w)}" aria-pressed="${P.when.has(w)}">${esc(cap(w))}</button>`).join("")}</div>`;
  if (raw.conds?.length && aim) body += `<h3>Also apply</h3><div class="chips">${raw.conds.map((c) => `<button data-p="cond" data-v="${c.n}" aria-pressed="${P.on.has(c.n)}">${c.n}</button>`).join("")}</div>`;
  const cant = raw.conds?.length && aim ? shielded(picked, [...P.on]) : [];
  if (cant.length) body += `<p class="soft hint edge">${esc(cant.join(", "))}.</p>`;
  const foot = P.busy ? `<button disabled>Rolling${P.s.dice === "here" ? "" : " in Dice+"}…</button><button data-p="skip">Skip</button>`
    : P.stage === "pick" && a.kind === "attack" && !picked.length ? `<button class="go" data-p="loose" data-v="hit" ${block ? "disabled" : ""}>${block || "Attack"}</button>${a.dmg.length ? `<button data-p="loose" data-v="dmg">${critDue(P.by, a) ? "Critical damage" : "Damage"}</button>` : ""}`
    : P.stage === "pick" ? `<button class="go" data-p="go" ${block || (raw.custom && !picked.length) ? "disabled" : ""}>${block || (aim && !picked.length && !raw.custom ? "Roll without a target" : a.kind === "attack" ? "Roll to hit" : aim ? "Roll" : sp ? "Cast" : "Use")}</button>`
    : P.stage === "hit" && a.dmg.length && P.res.some((r) => r.hit) ? `<button class="go" data-p="dmg">Roll damage</button><button data-p="apply">Done</button>`
    : `<button class="go" data-p="apply" ${P.res.some((r) => r.hit == null) ? "disabled" : ""}>${a.kind === "heal" ? "Apply healing" : a.dmg.length && P.stage === "done" ? "Apply damage" : "Done"}</button>`;
  const at = $("pop").scrollTop, focus = document.activeElement?.id;
  $("pop").innerHTML = `<header><div><h2 id="popname">${esc(raw.name)}</h2>${meta ? `<p class="soft">${esc(meta)}</p>` : ""}</div><button data-p="close">Close</button></header>
    ${raw.missing ? `<p class="soft">This spell isn’t in the free rules. Load a Fight Club file that has it to see the text and roll it here.</p>` : ""}
    ${a.text ? `<p class="txt">${rich(a.text)}</p>` : ""}${raw.higher ? `<p class="txt soft">${rich(raw.higher)}</p>` : ""}
    ${!raw.custom && summary(a) ? `<p class="sum">${esc(summary(a))}</p>` : ""}${body}${P.note ? `<p class="soft">${esc(P.note)}</p>` : ""}
    ${aim ? `<button class="quiet" data-p="priv">${P.priv ? "Only you see these rolls" : "Everyone sees these rolls"} · change</button>` : ""}<footer>${foot}</footer>`;
  $("pop").scrollTop = at;
  if (focus) $(focus)?.focus();
}
function results(a) {
  return `<h3>${P.stage === "hit" ? "To hit" : "Result"}</h3>` + P.res.map((r, i) => {
    const x = unit(r.id); if (!x) return "";
    const lr = a.kind === "save" && r.hit && !x.party ? resist(x) : null, shown = a.kind === "heal" ? r.heal : P.stage === "done" && (r.hit || a.half) ? adjust(x, parts(a, r)) : "";
    const mark = a.kind === "save" ? `<span class="seg"><button data-p="set" data-i="${i}" data-v="1" aria-pressed="${r.hit === true}">Failed</button><button data-p="set" data-i="${i}" data-v="0" aria-pressed="${r.hit === false}">Saved</button></span>`
      : a.kind === "attack" ? `<span class="seg"><button data-p="set" data-i="${i}" data-v="1" aria-pressed="${!!r.hit}">${r.crit ? "Critical" : "Hit"}</button><button data-p="set" data-i="${i}" data-v="0" aria-pressed="${!r.hit}">Miss</button></span>` : "";
    return `<div class="res"><span><b>${esc(x.name)}</b><small>${esc(r.s || "")}${r.d ? `${r.s ? " · " : ""}${esc(r.d)}` : ""}</small></span><strong>${shown}</strong>${mark}${lr ? `<button data-p="lr" data-i="${i}">Use Legendary Resistance (${lr.n} left)</button>` : ""}${r.crit && r.auto && P.stage === "hit" ? `<button data-p="nocrit" data-i="${i}">Make it a normal hit</button>` : ""}</div>`;
  }).join("");
}
function resist(x) {
  const e = (x.lists.traits || []).find((t) => /^legendary resistance/i.test(t.name)), m = e && /(\d+)\s*\/\s*day(?:.*?(\d+)\s*\/\s*day in lair)?/i.exec(e.name);
  if (!m) return null;
  const n = left(x, "traits:legendary-resistance", x.lair && m[2] ? +m[2] : +m[1]);
  return n > 0 ? { n } : null;
}

async function roll(rows) {
  P.busy = true; draw();
  const mine = P;
  const out = await ctx.dice.roll(rows, { mode: P.s.dice, target: P.priv ? "self" : "everyone", popup: P.s.popup });
  if (P !== mine) return null; // closed while the dice were in the air
  P.busy = false; if (out.note) P.note = out.note;
  return out.r;
}
async function pay() {
  if (P.spent || !P.by) return;
  P.spent = true;
  const p = P;
  await payFor(p.a, p.by);
  await settle(p);
}
async function payFor(a, by) {
  await act((units) => {
    const u = units.find((x) => x.id === by), log = [];
    if (!u) return;
    if (a.conc) log.push(...endConc(u, units));
    spend(u, a);
    if (a.conc) u.conc = a.base;
    log.push(`${u.name} ${a.spell ? "casts" : "uses"} ${a.base}.`);
    return { log };
  });
}

const byType = (l) => l.map(([n, t]) => (l.length > 1 ? `${n} ${t}` : t)).join(" + ");
// What the roll panel shows while the window works through its targets
function panel(a, r) {
  const u = P.by && unit(P.by), xs = P.res.map((q) => ({ ...q, u: unit(q.id) })).filter((q) => q.u), one = P.res.length === 1 ? P.res[0] : null, blocks = [], sum = (l) => (l || []).reduce((n, x) => n + x[0], 0);
  if (a.kind === "attack" && one) blocks.push({ l: "To hit", n: one.total, s: one.roll, tone: one.crit ? "crit" : one.nat === 1 ? "fumble" : "" });
  if (a.kind === "heal") blocks.push({ l: "Healing", n: r.heal.total, s: r.heal.text });
  else if (a.kind !== "attack" && a.dmg.length) blocks.push({ l: "Damage", n: sum(P.res[0]?.dmg), s: a.custom ? a.type : P.res[0]?.d || "" });
  else if (one?.dmg) blocks.push({ l: one.crit ? "Critical damage" : "Damage", n: sum(one.dmg), s: byType(one.dmg) });
  P.rid ||= newRoll();
  showRoll({ id: P.rid, who: u?.name || "", img: u?.img, what: P.a.name, blocks, foot: a.kind === "save" ? `DC ${a.dc} ${cap(a.ab)} save${a.half && a.dmg.length ? ", half on a success" : ""}` : "",
    list: a.kind === "heal" || a.kind === "auto" ? xs.map((q) => ({ l: q.u.name, n: "", s: "" })) : xs.map((q) => ({ l: q.u.name, n: a.kind === "attack" ? (one ? "" : q.dmg ? sum(q.dmg) : q.total) : q.total ?? "", s: a.kind === "save" ? (q.hit == null ? "rolls their own" : q.roll || "") : "", mark: q.hit == null ? "" : a.kind === "save" ? (q.hit ? "Failed" : "Saved") : q.crit ? "Critical" : q.hit ? "Hit" : "Miss", tone: q.hit == null ? "" : q.hit ? "bad" : "good" })) },
  { priv: P.priv, hidden: (u && !u.visible) || xs.some((q) => !q.u.visible) });
}

// Just the dice, nobody targeted. Attacks are two separate rolls: part "hit" and part "dmg".
// A natural 20 is kept until its damage is rolled, since a 20 always hits.
let job = null;
const due = new Map(); // "token:attack" -> { crit, adv }
const dueKey = (by, a) => `${by}:${a.base}`;
export const critDue = (by, a) => !!due.get(dueKey(by, a))?.crit;
export const forgetCrits = () => due.clear();
export async function quick(by, a, opts = {}) {
  const part = a.kind === "attack" ? opts.part || "hit" : "all";
  if (job && part === "dmg" && job.part === "hit") await job.done; // Damage pressed while the attack is still rolling
  if (job) { if (Date.now() - job.t > 3000) ctx.dice.cancel?.(); return; } // a second click while Dice+ is slow stops waiting for it
  const mine = { part, t: Date.now() }; let free;
  mine.done = new Promise((r) => { free = r; }); job = mine;
  try { await quickRoll(by, a, { ...opts, part }); } finally { job = null; free(); ctx.redraw?.(); }
}
async function quickRoll(by, a, { part, adv: asked = 0, plain = false, crit = null, priv = null, paid = false }) {
  const u = unit(by), s = await getSettings(), pays = u && !paid && part !== "dmg", why = pays ? canUse(u, a) : "";
  if (why) return toast(why);
  // no target here, so only the attacker's own conditions count; Shift or Alt decides instead
  const own = part === "hit" && !asked && !plain && s.condRolls && u ? attackEdge(u, null) : { m: 0, why: "" }, adv = asked || own.m;
  const was = part === "dmg" ? due.get(dueKey(by, a)) : null, big = part === "dmg" && (crit ?? !!was?.crit);
  const only = priv ?? s.priv, isAdv = (w) => /attack roll had advantage/i.test(w), dmg = part === "hit" || a.kind === "heal" ? [] : (a.dmg || []).map((d, i) => ({ ...d, id: `d${i}`, extra: d.when && !(isAdv(d.when) && was?.adv > 0) ? d.when : "" }));
  const rows = part === "hit" ? [{ id: "hit", label: a.base, f: signed(a.hit).replace("−", "-"), adv }] : a.kind === "heal" ? [{ id: "heal", label: "Healing", f: a.heal }] : dmg.map((d) => ({ id: d.id, label: d.t, f: d.f, crit: big }));
  if (pays && (a.uses || a.la || a.perRound || a.conc)) await payFor(a, by);
  const out = await ctx.dice.roll(rows, { mode: s.dice, target: only ? "self" : "everyone", popup: s.popup }), r = out.r;
  if (part === "hit") { const k = dueKey(by, a), had = due.get(k); if (r.hit.nat === 20 || had?.crit || adv > 0) due.set(k, { crit: r.hit.nat === 20 || !!had?.crit, adv }); else due.delete(k); }
  if (part === "dmg") due.delete(dueKey(by, a));
  const sure = dmg.filter((d) => !d.extra), blocks = [], said = [], total = sure.reduce((n, d) => n + r[d.id].total, 0), maths = sure.map((d) => r[d.id].text).join(" · ");
  if (r.hit) { const t = tone(r.hit.nat); blocks.push({ l: adv > 0 ? "To hit, advantage" : adv < 0 ? "To hit, disadvantage" : "To hit", n: r.hit.total, s: r.hit.text, tone: t }); said.push(`${r.hit.total} to hit (${r.hit.text})${t === "crit" ? ", critical" : t === "fumble" ? ", natural 1" : ""}`); }
  if (a.kind === "save") { blocks.push({ l: `${cap(a.ab)} save`, n: `DC ${a.dc}`, s: a.half && dmg.length ? "half on a success" : "" }); said.push(`DC ${a.dc} ${cap(a.ab)} save`); }
  if (r.heal) { blocks.push({ l: "Healing", n: r.heal.total, s: r.heal.text }); said.push(`heals ${r.heal.total}`); }
  if (sure.length) { blocks.push({ l: big ? "Critical damage" : "Damage", n: total, s: byType(sure.map((d) => [r[d.id].total, d.t])), tone: big ? "crit" : "" }); said.push(`${total} ${big ? "critical " : ""}damage, ${byType(sure.map((d) => [r[d.id].total, d.t]))} (${maths})`); }
  const list = dmg.filter((d) => d.extra).map((d) => ({ l: `+${r[d.id].total} ${d.t}`, n: "", s: d.extra })), line = `${u ? `${u.name}, ` : ""}${a.base}: ${said.join(", ")}.`;
  say([line]);
  const shown = await showRoll({ who: u?.name || "", img: u?.img, what: a.name, blocks, list, foot: [edgeText(own), maths && `Dice: ${maths}`, part !== "hit" && a.conds?.length && a.kind !== "heal" ? `Can cause ${a.conds.map((c) => c.n).join(", ")}` : ""].filter(Boolean).join(" · ") }, { priv: only, hidden: u && !u.visible });
  if (out.note || !shown) toast([shown ? "" : line, out.note].filter(Boolean).join(" "));
}

const F = {
  close() { $("pop").close(); },
  skip() { ctx.dice.cancel?.(); },
  tgt(v) { P.t = P.a.kind === "attack" ? (P.t.includes(v) ? [] : [v]) : P.t.includes(v) ? P.t.filter((i) => i !== v) : [...P.t, v]; suggest(); draw(); },
  area: () => putArea(), stopaim: () => stopPlacing(), stay() { P.area.stay = !P.area.stay; draw(); },
  async noarea() { const id = P.area?.item; P.area = null; P.t = []; draw(); if (id) await removeAreas([id]); },
  nocrit(v, b) { const r = P.res[b.i]; r.crit = r.auto = false; draw(); },
  grp(v) { const m = targets(P.by).filter((x) => x.grp === v && x.hp > 0).map((x) => x.id), on = m.every((i) => P.t.includes(i)); P.t = on ? P.t.filter((i) => !m.includes(i)) : [...new Set([...P.t, ...m])]; draw(); },
  mode(v) { P.chose = true; setMode(+v); draw(); },
  level(v) { P.level = +v; draw(); },
  half() { P.a.half = !P.a.half; draw(); },
  when(v) { P.when.has(v) ? P.when.delete(v) : P.when.add(v); draw(); },
  cond(v) { P.on.has(v) ? P.on.delete(v) : P.on.add(v); draw(); },
  priv() { P.priv = !P.priv; setSettings({ priv: P.priv }).catch(() => {}); draw(); },
  set(v, b) { const r = P.res[b.i]; r.hit = v === "1"; if (!r.hit) r.crit = false; draw(); },
  async lr(v, b) {
    const r = P.res[b.i]; r.hit = false;
    await act((units) => { const x = units.find((y) => y.id === r.id); x.used["traits:legendary-resistance"] = (x.used["traits:legendary-resistance"] || 0) + 1; return { log: [`${x.name} uses Legendary Resistance.`] }; });
    draw();
  },
  // An attack with nobody picked: the window stays open for the other half
  async loose(part) {
    const a = live(), p = P; if (part === "hit") await pay();
    await quick(p.by, { ...a, dmg: a.dmg.map((d) => ({ ...d, when: "" })) }, { part, adv: p.m, plain: true, priv: p.priv, paid: true });
    if (P === p) draw();
  },
  async go() {
    const a = live();
    if (P.a.custom && !(+P.a.dc > 0)) return toast("Type the save DC first.");
    P.busy = true; draw();
    await pay();
    if (!P) return;
    if (a.kind === "use" || a.kind === "note") return $("pop").close();
    const list = P.t.map(unit).filter(Boolean);
    if (!list.length && !P.a.custom) { const p = P; $("pop").close(); return quick(p.by, { ...a, dmg: a.dmg.map((d) => ({ ...d, when: "" })) }, { adv: p.m, plain: true, priv: p.priv, paid: true }); }
    if (a.kind === "attack") {
      const r = await roll(list.map((x) => ({ id: x.id, label: a.base, f: signed(a.hit).replace("−", "-"), adv: P.m })));
      if (!r) return;
      P.res = list.map((x) => { const q = r[x.id], nat = q.nat === 20, hit = nat || (q.nat !== 1 && q.total >= x.ac), auto = hit && !nat && P.s.condRolls ? edgeOn(x.id).crit : "", crit = nat || !!auto; return { id: x.id, crit, auto: !!auto, nat: q.nat, total: q.total, roll: q.text, hit, s: `${q.text} = ${q.total} against AC ${x.ac}${auto ? `. Critical: ${auto}` : ""}` }; });
      P.stage = "hit"; panel(a);
    } else {
      const rows = a.kind === "heal" ? [{ id: "heal", label: a.base, f: a.heal }] : a.dmg.map((x, i) => ({ id: `d${i}`, label: a.custom ? "Damage" : x.t, f: x.f }));
      if (a.kind === "save") for (const x of list) { const e = savesOf(x, a); if (!x.party && !e.fail) rows.push({ id: x.id, label: x.name, f: signed(saveBonus(x, a.ab)).replace("−", "-"), adv: e.m }); }
      const r = await roll(rows);
      if (!r) return;
      P.res = list.map((x) => {
        if (a.kind === "heal") return { id: x.id, hit: true, heal: r.heal.total, d: r.heal.text };
        const dmg = a.dmg.map((y, i) => [r[`d${i}`].total, y.t]), d = a.custom ? "" : a.dmg.map((y, i) => `${r[`d${i}`].text} ${y.t}`).join(", ");
        if (a.kind === "auto") return { id: x.id, hit: true, dmg, d };
        const q = r[x.id], e = savesOf(x, a), tag = e.why && e.m ? `, ${edgeText(e).replace(/\.$/, "").toLowerCase()}` : "";
        if (e.fail) return { id: x.id, hit: true, roll: "can’t save", s: `Fails without a roll: ${e.why}`, dmg, d };
        return q ? { id: x.id, total: q.total, roll: q.text, hit: q.total < +a.dc, s: `${q.text} = ${q.total}${tag}`, dmg, d } : { id: x.id, hit: null, s: `${x.name} rolls: ${cap(a.ab)} ${signed(saveBonus(x, a.ab))}, needs ${a.dc}${tag}`, dmg, d };
      });
      P.stage = "done"; panel(a, r);
      if (a.kind === "save" && P.s.ddbSaves) tell({ type: "ddb-ask" }); // someone may have rolled already
    }
    draw();
  },
  async dmg() {
    const a = live(), hits = P.res.filter((r) => r.hit);
    const r = await roll(hits.flatMap((h) => a.dmg.map((x, i) => ({ id: `${h.id}:${i}`, label: x.t, f: x.f, crit: h.crit }))));
    if (!r) return;
    for (const h of hits) { h.dmg = a.dmg.map((x, i) => [r[`${h.id}:${i}`].total, x.t]); h.d = a.dmg.map((x, i) => `${r[`${h.id}:${i}`].text} ${x.t}`).join(", "); }
    P.stage = "done"; panel(a, r); draw();
  },
  async apply() {
    const a = live(), { res, by, on, stage, s } = P, raw = P.a;
    $("pop").close();
    const again = a.kind === "save" && /(?:repeats? the sav(?:e|ing throw)|make another \w+ saving throw)/i.test(raw.text || "") && /end of (?:each of )?(?:its|their|the target.s)(?: next)? turns?/i.test(raw.text) ? { ab: a.ab, dc: +a.dc, of: raw.base } : null;
    await act((units) => {
      const log = [];
      for (const r of res) {
        const x = units.find((y) => y.id === r.id); if (!x) continue;
        if (a.kind === "heal") { log.push(...heal(x, r.heal)); continue; }
        log.push(`${x.name}: ${a.kind === "save" ? (r.hit ? "failed against" : "saved against") : a.kind === "auto" ? "hit by" : r.hit ? (r.crit ? "critically hit by" : "hit by") : "missed by"} ${a.base}${r.s && a.kind !== "auto" && !/rolls:/.test(r.s) ? ` (${r.s})` : ""}.`);
        if (stage === "done" && a.dmg.length && (r.hit || a.half)) log.push(...hurt(x, parts(a, r), { crit: !!r.crit }));
        if (r.hit) for (const c of on) { if (s.condImm && immuneTo(x, c)) { log.push(`${x.name} is immune to being ${c}.`); continue; } addCond(x, c, { r: raw.rounds || null, src: raw.conc ? `${by}:${raw.base}` : null, sv: again }); log.push(`${x.name} is ${c}${raw.rounds ? ` for up to ${raw.rounds} rounds` : ""}.`); }
      }
      return { log };
    });
  },
};
document.addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (b && P && !b.disabled) Promise.resolve(F[b.dataset.p](b.dataset.v, b.dataset)).catch((x) => { if (P) { P.busy = false; draw(); } toast(x?.message || "That didn’t work."); }); });
for (const ev of ["input", "change"]) document.addEventListener(ev, (e) => { const g = e.target.dataset?.g; if (P && g) { P.a[g] = g === "dc" || g === "amount" ? e.target.value.replace(/\D/g, "") : e.target.value; if (ev === "change" && e.target.tagName === "SELECT") draw(); } });

// One dice expression tapped in the text
export async function rollLoose(f, label, u) {
  const s = await getSettings();
  const out = await ctx.dice.roll([{ id: "x", label, f }], { mode: s.dice, target: s.priv ? "self" : "everyone", popup: s.popup, hidden: u && !u.visible, show: { who: label, img: u?.img, what: f } });
  const line = `${label}: ${out.r.x.text} = ${out.r.x.total}`;
  say([line]); if (!out.shown) toast(line);
}
export function spellAbility(sp, caster) { return parseSpell(sp, caster); }
export { TYPES };
