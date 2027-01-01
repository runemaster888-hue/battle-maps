import { OBR, CHANNEL, answerFor, closeWin, tell, act, undo, nextTurn, unitsFrom, isToken, getSettings, getBattle, canUndo, giveSheet } from "./obr.js";
import { PLUGIN, BATTLE_KEY, ABIL, readUnit, buildCard, mod, signed, saveBonus, initBonus, maxOf, legendaryMax, left, useKey, canUse, hurt, heal, giveTemp, addCond, endConc, bloodied, order } from "./model.js";
import { CONDITIONS, slug, speedText, atLevel } from "./parse.js";
import { activeIds } from "./turns.js";
import { notesHtml, noteActions } from "./notes.js";
import { library, search, sheetFor, forget } from "./library.js";
import { Dice } from "./dice.js";
import * as pop from "./pop.js";
import { followTheme } from "./theme.js";
import { checkEdge, saveEdge, immuneTo, edgeText } from "./edge.js";
import { sheetHtml, deathHtml, lineActions } from "./lines.js";
import { $, esc, rich, typeOptions, keepFocus, toast } from "./ui.js";
import { localPics } from "./localpics.js";

let id = new URLSearchParams(location.search).get("id"), raw = [], units = [], u = null, card = null, battle = {}, S = null, role = "PLAYER", lib = null, amt = "", type = "untyped", picking = false, q = "", compact = false, condN = "", condR = "";
const dice = new Dice(OBR), cap = (s) => String(s || "").replace(/^\w/, (c) => c.toUpperCase());

async function read(items) {
  items ??= await OBR.scene.items.getItems();
  raw = items; units = unitsFrom(items.filter(isToken));
  const it = items.find((i) => i.id === id);
  u = it ? readUnit(it) : null; card = u && buildCard(u);
  draw(); if (pop.isOpen()) pop.refresh();
}
function draw() { keepFocus(paint); }
const pips = (key, max, name) => {
  const n = left(u, key, max);
  return `<span class="pips">${Array.from({ length: max }, (_, i) => `<button data-a="pip" data-k="${esc(key)}" data-i="${i}" data-m="${max}" class="${i < n ? "on" : ""}" aria-label="${esc(name)}: ${i < n ? "available" : "spent"}"></button>`).join("")}</span>`;
};
function paint() {
  $("size").textContent = compact ? "Wider" : "Compact"; $("undo").disabled = !canUndo(); $("undo").hidden = $("next").hidden = role !== "GM";
  $("where").textContent = battle.on ? `Round ${battle.round}${activeIds(units, battle, S.groupInit).has(id) ? " · their turn" : ""}` : "";
  if (!u) { $("left").innerHTML = `<p class="empty">That token isn’t in this scene any more.</p>`; $("right").innerHTML = ""; return; }
  if (!u.sheet || picking) return paintPicker();
  const pct = (100 * u.hp) / (u.maxHp || 1), s = u.stats, info = u.info, gm = role === "GM";
  const facts = [["Speed", speedText(s)], ["Skills", info.skills], ["Senses", info.senses], ["Languages", info.languages], ["Resists", info.resistance], ["Immune", info.immunity], ["Vulnerable", info.vulnerable], ["Can’t be", info.conditionImmunity], ["Gear", (u.lists.inventory || []).filter((x, i) => !u.taken.includes(`${i}:${x.name}`)).map((x) => x.name).join(", ")]].filter(([, v]) => v);
  $("left").innerHTML = `${gm ? notesHtml(battle, units) : ""}<div class="head">${u.img ? `<img src="${esc(u.img)}" alt="">` : ""}<div><h1>${esc(u.name)}</h1><p class="soft">${esc([info.species, info.alignment, s.cr != null && s.cr !== "" && !u.party ? `CR ${s.cr}` : s.level ? `Level ${s.level}` : ""].filter(Boolean).join(" · "))}</p><p><b>AC ${u.ac}</b> · ${gm ? `<label class="ini"><b>Initiative</b><input id="inib" inputmode="numeric" value="${signed(initBonus(u))}"></label>` : `<b>Initiative ${signed(initBonus(u))}</b>`}${u.init ? ` · rolled ${u.init}` : ""}</p></div></div>
   <div class="hp"><strong>${u.hp}</strong> <span class="soft">of ${u.maxHp} HP</span>${u.temp ? ` <b class="temp">+${u.temp} temp</b>` : ""}<i class="hpbar ${bloodied(u) ? "low" : ""}"><u style="width:${pct}%"></u></i>
    <div class="row"><input id="amt" inputmode="numeric" placeholder="0" aria-label="Amount" value="${esc(amt)}"><select id="type" aria-label="Damage type">${typeOptions(type)}</select></div>
    <div class="three"><button class="bad" data-a="dmg">Damage</button><button class="ok" data-a="heal">Heal</button><button data-a="temp">Temp HP</button></div>
    ${sheetHtml(u, S)}${deathHtml(u, S)}${u.chk ? `<div class="note hot"><span>${esc(u.conc)}: DC ${u.chk} Con save</span>${u.party ? `<span class="row"><button data-a="held">Held</button><button data-a="lost">Lost it</button></span>` : `<button data-a="conc">Roll ${signed(saveBonus(u, "con"))}</button>`}</div>` : u.conc ? `<div class="note"><span>Concentrating on ${esc(u.conc)}</span><button data-a="drop">End</button></div>` : ""}</div>
   <div class="stats">${ABIL.map((a) => `<div><small>${cap(a)} ${s[a] ?? 10}</small><button data-a="check" data-k="${a}" aria-label="Roll a ${cap(a)} check">${signed(mod(s[a]))}</button><button data-a="save" data-k="${a}">Save ${signed(saveBonus(u, a))}</button></div>`).join("")}</div>
   <h3>Conditions</h3><div class="conds">${CONDITIONS.map((n) => `<button data-a="flip" data-n="${n}" aria-pressed="${u.conds.some((c) => c.n === n)}">${n}</button>`).join("")}</div>${u.conds.length ? `<p class="soft hint">Active. Tap to remove.</p>` : ""}<div class="chips on">${u.conds.map((c, i) => `<button data-a="uncond" data-i="${i}" aria-label="Remove ${esc(c.n)}">${esc(c.n)}${c.r ? ` · ${c.r} rd` : ""} ×</button>`).join("")}</div>
   <div class="row fx"><input id="cond" list="conds" placeholder="Other effect" aria-label="Condition or effect" value="${esc(condN)}"><input id="condr" inputmode="numeric" placeholder="Rounds" aria-label="Rounds, blank for no limit" value="${esc(condR)}"><button data-a="addcond">Add</button></div>
   <dl>${facts.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join("")}</dl>
   ${gm ? `<div class="chips">${card.sections.some((x) => x.key === "legendary") ? `<button data-a="lair" aria-pressed="${u.lair}">In its lair</button>` : ""}${u.party ? "" : `<button data-a="boss" aria-pressed="${u.boss}">Boss bar</button>`}<button data-a="side" aria-pressed="${u.party}">In the party</button><button data-a="rest">Reset uses</button>${u.ddb ? "" : `<button data-a="pick">Change stat block</button>`}</div>` : ""}`;
  $("right").innerHTML = (card.sections.map((sec, si) => `<section><div class="sh"><h2>${sec.title}</h2>${sec.key === "legendary" ? pips("la", legendaryMax(u), "Legendary action") : ""}</div>${sec.items.map((a, i) => item(a, si, i)).join("")}</section>`).join("") + spells())
   || `<p class="empty">${u.ddb ? "Numbers here come from D&D Beyond. HP, saves and effects work now, and monsters can target this character." : "This token has numbers but no traits or actions."}</p>`;
}
// Attacks get a button for each roll. Damage stays available when the uses are spent, since the attack paid for it.
function rollBtns(a, at, why, dmgOnly = false) {
  const btn = (part, label, tip, off, cls = "") => `<button data-a="quick" data-part="${part}" ${at} class="${cls}" title="${tip} Right-click to choose targets." ${off ? "disabled" : ""}>${label}</button>`;
  const put = a.kind !== "attack" && pop.areaOf(a) ? `<button data-a="aim" ${at} title="Put its area on the map and pick whoever is inside." ${why ? "disabled" : ""}>Place</button>` : "";
  if (a.kind !== "attack") return put + btn("all", a.dmg.length ? "Damage" : "Use", a.dmg.length ? "Rolls the damage and shows the save DC." : "Shows the save DC.", why);
  const crit = pop.critDue(id, a);
  return (dmgOnly ? "" : btn("hit", "Attack", "Shift-click for advantage, Alt-click for disadvantage.", why)) + (a.dmg.length ? btn("dmg", crit ? "Crit damage" : "Damage", crit ? "Alt-click for normal damage." : "Shift-click for critical damage.", false, crit ? "critdue" : "") : "");
}
function item(a, si, i) {
  const why = canUse(u, a), roll = a.kind === "attack" || a.kind === "save", max = a.uses && maxOf(u, a.uses), casts = a.casts && findSpell(a.casts);
  const act1 = a.uses?.kind === "recharge" && why ? `<button data-a="rc" data-s="${si}" data-i="${i}">Recharge</button>${a.kind === "attack" ? rollBtns(a, `data-s="${si}" data-i="${i}"`, why, true) : ""}` : roll ? rollBtns(a, `data-s="${si}" data-i="${i}"`, why) : casts ? `<button data-a="lcast" data-s="${si}" data-i="${i}" ${why ? "disabled" : ""}>Cast</button>` : a.heal ? `<button data-a="selfheal" data-s="${si}" data-i="${i}" ${why ? "disabled" : ""}>Heal</button>` : a.la || a.perRound ? `<button data-a="use" data-s="${si}" data-i="${i}" ${why ? "disabled" : ""}>Use</button>` : "";
  return `<div class="it ${why ? "spent" : ""}"><b>${esc(a.base)}${a.uses?.kind === "recharge" ? ` <small>Recharge ${a.uses.from}${a.uses.from < 6 ? "–6" : ""}</small>` : ""}</b><span class="row">${a.uses ? pips(useKey(a), max, a.base) : ""}${act1}</span>${/\blairs?$/i.test(a.base) ? `<details ${u.lair ? "open" : ""}><summary>Lair effects</summary><p>${rich(a.text)}</p></details>` : `<p>${rich(a.text)}</p>`}${why ? `<p class="why">${why}</p>` : ""}</div>`;
}
const findSpell = (n) => { const x = lib?.spells.get(slug(n)); return x || null; };
function spells() {
  if (!card.spells.length) return "";
  const c = card.caster;
  return `<section><div class="sh"><h2>Spells</h2><span class="soft">DC ${c.dc}, ${signed(c.hit)} to hit</span></div>${card.spells.map((s, i) => { const sp = findSpell(s.name), n = s.uses && left(u, s.uses.key, s.uses.max); return `<div class="it sp"><b>${esc(sp?.name || s.name)} <small>${[sp ? (sp.level ? `Level ${s.level || sp.level}` : "Cantrip") : "", s.uses?.slot ? "slot" : s.uses ? "" : s.group].filter(Boolean).join(" · ")}</small></b><span class="row">${s.uses ? pips(s.uses.key, s.uses.max, s.name) : ""}${sp && n !== 0 && pop.areaOf(pop.spellAbility(sp, card.caster)) ? `<button data-a="spell" data-aim="1" data-i="${i}" title="Put its area on the map and pick whoever is inside.">Place</button>` : ""}<button data-a="spell" data-i="${i}">${n === 0 ? "View" : "Open"}</button></span></div>`; }).join("")}</section>`;
}
function paintPicker() {
  $("left").innerHTML = `<div class="head">${u.img ? `<img src="${esc(u.img)}" alt="">` : ""}<div><h1>${esc(u.name)}</h1><p class="soft">${u.sheet ? "Pick a different stat block. HP resets to full." : "This token has no stats yet. Pick a monster to give it some."}</p></div></div>${u.sheet ? `<div class="chips"><button data-a="unpick">Keep the current one</button></div>` : ""}`;
  const hits = lib ? search(lib, q) : [];
  $("right").innerHTML = `<label class="find">Find a monster<input id="q" value="${esc(q)}" placeholder="Try ${esc(u.name.replace(/\s*\d+$/, ""))}" autocomplete="off"></label>${!lib ? `<p class="soft">Loading monsters…</p>` : q ? hits.map((m) => `<button class="hit" data-a="give" data-k="${lib.monsters.indexOf(m)}"><b>${esc(m.name)}</b><small>CR ${esc(m.cr)} · ${esc(cap(m.size))} ${esc(m.type)} · ${m.hp} HP · ${esc((m.book === "srd-2024" ? "Free rules" : m.bookName) + (m.old ? " · 2014 rules" : ""))}</small></button>`).join("") || `<p class="soft">Nothing called that. Load a Fight Club file in the tracker’s Library tab to add more.</p>` : `<p class="soft">${lib.monsters.length} monsters to choose from.</p>`}`;
}

const mine = (us) => us.find((x) => x.id === id);
const hp = (fn) => { const n = parseInt(amt, 10); if (!(n > 0)) return toast("Type an amount first."); amt = ""; return act((us) => ({ log: fn(mine(us), n) })); };
const ab = (d) => card.sections[d.s].items[d.i];
let told = false; // the panel already showed the last roll
const d20 = async (label, bonus, edge = { m: 0, why: "" }) => { const s = await getSettings(), on = s.condRolls && !edge.fail ? edge : { m: 0, why: "" }, r = await dice.roll([{ id: "x", label, f: signed(bonus).replace("−", "-"), adv: on.m }], { mode: s.dice, target: s.priv ? "self" : "everyone", popup: s.popup, hidden: !u.visible, show: { who: u.name, img: u.img, what: label, foot: edge.fail && s.condRolls ? `Fails without a roll: ${edge.why}.` : edgeText(on) } }); told = r.shown; if (r.note) toast(r.note); return r.r.x; };
const log1 = (line) => { if (!told) toast(line); return act(() => ({ log: [line] })); };
// Adding something it's immune to takes a second tap
let insist = { n: "", t: 0 };
const barred = (n) => {
  if (!S.condImm || !immuneTo(u, n) || u.conds.some((c) => c.n === n)) return false;
  if (insist.n === `${id}:${n}` && Date.now() - insist.t < 6000) { insist = { n: "", t: 0 }; return false; }
  insist = { n: `${id}:${n}`, t: Date.now() }; toast(`${u.name} can’t be ${n}. Tap again to add it anyway.`); return true;
};
const F = {
  ...lineActions(() => units, dice, () => S), aim: (d) => pop.openAbility(id, ab(d), { aim: true }),
  ...noteActions(() => battle, () => units, dice),
  undo, next: () => nextTurn(), close: () => closeWin("card"),
  async size() { compact = !compact; try { localStorage.setItem(`${PLUGIN}:compact`, compact ? "1" : "0"); } catch { /* fine */ } draw(); tell({ type: "arrange" }); },
  dmg: () => hp((x, n) => hurt(x, [[n, type]])), heal: () => hp(heal), temp: () => hp(giveTemp),
  async check(d) { const r = await d20(`${cap(d.k)} check`, mod(u.stats[d.k]), checkEdge(u)); return log1(`${u.name} ${cap(d.k)} check: ${r.text} = ${r.total}.`); },
  async save(d) { const r = await d20(`${cap(d.k)} save`, saveBonus(u, d.k), saveEdge(u, d.k)); return log1(`${u.name} ${cap(d.k)} save: ${r.text} = ${r.total}.`); },
  async conc() { const dc = u.chk, r = await d20("Concentration", saveBonus(u, "con")); return act((us) => { const x = mine(us), ok = r.total >= dc, l = [`${x.name} concentration: ${r.text} = ${r.total} against DC ${dc}, ${ok ? "holds" : "fails"}.`]; x.chk = 0; if (!ok) l.push(...endConc(x, us)); toast(l[0]); return { log: l }; }); },
  held: () => act((us) => { mine(us).chk = 0; }), lost: () => F.drop(), drop: () => act((us) => ({ log: endConc(mine(us), us) })),
  uncond: (d) => act((us) => { const c = mine(us).conds.splice(d.i, 1)[0]; return { log: c ? [`${u.name} is no longer ${c.n}.`] : [] }; }),
  flip: (d) => barred(d.n) || act((us) => { const x = mine(us), has = x.conds.some((c) => c.n === d.n); if (has) x.conds = x.conds.filter((c) => c.n !== d.n); else addCond(x, d.n); return { log: [`${x.name} is ${has ? "no longer " : ""}${d.n}.`] }; }),
  addcond() { const n = condN.trim(), r = parseInt(condR, 10) || null; if (!n) return toast("Type a condition or effect first."); condN = condR = ""; const nice = CONDITIONS.find((c) => c.toLowerCase() === n.toLowerCase()) || n.slice(0, 40); if (barred(nice)) { condN = nice; condR = r ? String(r) : ""; return draw(); } return act((us) => { addCond(mine(us), nice, { r }); return { log: [`${u.name}: ${nice}${r ? ` for ${r} rounds` : ""}.`] }; }); },
  pip: (d) => act((us) => { const x = mine(us), m = +d.m, i = +d.i, n = Math.max(0, m - (x.used[d.k] || 0)); x.used[d.k] = i < n ? m - i : m - i - 1; }),
  rc: (d) => act((us) => { const x = mine(us), a = ab(d), r = 1 + Math.floor(Math.random() * 6), ok = r >= a.uses.from; if (ok) delete x.used[useKey(a)]; const l = `${x.name}: ${a.base} recharge roll ${r}, ${ok ? "ready" : "not yet"}.`; toast(l); return { log: [l] }; }),
  open: (d) => pop.openAbility(id, ab(d)), quick: (d, e) => pop.quick(id, ab(d), { part: d.part, ...(d.part === "dmg" ? { crit: e?.shiftKey ? true : e?.altKey ? false : null } : { adv: e?.shiftKey ? 1 : e?.altKey ? -1 : 0 }) }), use: (d) => pop.openAbility(id, { ...ab(d), conds: [] }),
  selfheal: (d) => pop.openAbility(id, ab(d)),
  spell(d) { const s = card.spells[d.i], sp = findSpell(s.name); const a = sp ? pop.spellAbility(sp, card.caster) : { name: s.name, base: s.name, kind: "use", dmg: [], conds: [], text: s.text || "", missing: !s.text }; a.uses = s.uses || null; return pop.openAbility(id, a, { level: s.level || sp?.level, aim: !!d.aim }); },
  lcast(d) { const l = ab(d), sp = findSpell(l.casts), lv = +(/level (\d) version/i.exec(l.text) || [])[1] || sp.level; const a = pop.spellAbility(sp, card.caster); return pop.openAbility(id, { ...a, name: `${l.base}: ${sp.name}`, la: l.la, perRound: l.perRound, key: l.key }, { level: lv }); },
  lair: () => act((us) => { const x = mine(us); x.lair = !x.lair; }),
  boss: () => act((us) => { const x = mine(us); x.boss = !x.boss; }),
  side: () => act((us) => { const x = mine(us); x.side = x.party ? "foe" : "party"; if (x.side === "party") x.boss = false; }),
  rest: () => act((us) => { mine(us).used = {}; return { log: [`${u.name}: all uses reset.`] }; }),
  pick() { picking = true; q = ""; draw(); $("q")?.focus(); }, unpick() { picking = false; draw(); },
  async give(d) {
    const m = lib.monsters[d.k], sel = ((await OBR.player.getSelection()) || []).filter((x) => x !== id), all = await OBR.scene.items.getItems(isToken);
    const same = u.sheet ? [] : all.filter((i) => sel.includes(i.id) && !readUnit(i).sheet).map((i) => i.id); // other selected tokens get it too, but only blank ones
    await giveSheet([id, ...same], sheetFor(m)); picking = false; toast(`${m.name} stats added${same.length ? ` to ${same.length + 1} tokens` : ""}.`); await read();
  },
  die: (d) => pop.rollLoose(d.f, u?.name || "Roll", u),
};
document.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) Promise.resolve(F[b.dataset.a]?.(b.dataset, e)).catch((x) => toast(x?.message || "That didn’t work.")); });
// Right-click (or a long press) on Attack or Damage chooses targets first
document.addEventListener("contextmenu", (e) => { const b = e.target.closest("[data-a=quick]"); if (!b) return; e.preventDefault(); if (!b.disabled) F.open(b.dataset); });
document.addEventListener("input", (e) => { const t = e.target; if (t.id === "amt") amt = t.value.replace(/\D/g, ""); if (t.id === "cond") condN = t.value; if (t.id === "condr") condR = t.value.replace(/\D/g, ""); if (t.id === "q") { q = t.value; draw(); } });
document.addEventListener("change", (e) => {
  if (e.target.id === "type") type = e.target.value;
  if (e.target.id === "inib") { const n = parseInt(e.target.value.replace("−", "-"), 10); act((us) => { mine(us).initBonus = Number.isFinite(n) ? n : null; }); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Enter") { if (e.target.id === "amt") F.dmg(); if (e.target.id === "inib") e.target.blur(); if (e.target.id === "cond" || e.target.id === "condr") F.addcond(); } });

// Reopened when the window moves: same creature, same scroll
const KEEP = "battle-cards:card-view";
$("card").addEventListener("scroll", () => { try { sessionStorage.setItem(KEEP, JSON.stringify({ id, y: $("card").scrollTop })); } catch { /* starts at the top */ } }, { passive: true });
OBR.onReady(async () => {
  localPics();
  try { compact = localStorage.getItem(`${PLUGIN}:compact`) === "1"; } catch { /* default */ }
  $("conds").innerHTML = CONDITIONS.map((c) => `<option value="${c}">`).join("");
  role = await OBR.player.getRole(); S = await getSettings(); battle = await getBattle();
  followTheme(); answerFor("card");
  pop.setup({ units: () => units, items: () => raw, gm: () => role === "GM", dice, redraw: () => draw() });
  const go = (to) => { if (to === id) return; id = to; tell({ type: "card-id", id }); picking = false; amt = ""; $("card").scrollTop = 0; read(); };
  OBR.broadcast.onMessage(CHANNEL, async ({ data }) => {
    if (data?.type === "show") { go(data.id); }
    if (data?.type === "turn" && !pop.isOpen() && S.follow) { const x = units.find((y) => y.id === data.id); if (x) go(data.id); }
    if (data?.type === "undo") draw();
    if (data?.type === "books") { forget(); lib = await library(); draw(); }
  });
  OBR.scene.items.onChange((items) => read(items));
  OBR.scene.onMetadataChange((m) => { const was = battle?.turn; battle = m[BATTLE_KEY] || {}; if (battle.turn !== was) pop.forgetCrits(); draw(); });
  OBR.room.onMetadataChange(async () => { S = await getSettings(); draw(); });
  tell({ type: "hello", win: "card" });
  await read();
  try { const w = JSON.parse(sessionStorage.getItem(KEEP)); if (w?.id === id) $("card").scrollTop = w.y; } catch { /* fresh */ }
  dice.start();
  lib = await library(); draw();
});
export { order, atLevel };
