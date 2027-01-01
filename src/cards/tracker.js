import { OBR, act, undo, nextTurn, showCard, unitsFrom, isToken, getSettings, setSettings, getMine, setMine, getBattle, getLog, canUndo, CHANNEL, answerFor, closeWin, tell, turnOpts, getSession, clearSession } from "./obr.js";
import { order, initBonus, hurt, heal, giveTemp, bloodied, signed, DDB_LINK, BATTLE_KEY } from "./model.js";
import { slots, activeIds, isDown, setInit, makeGroup, groupAlike, takeOut, baseName } from "./turns.js";
import { notesHtml, noteActions } from "./notes.js";
import { listBooks, removeBook, importFile, library, forget } from "./library.js";
import { Dice } from "./dice.js";
import { SKINS } from "./skins.js";
import { ROLL_SIZES } from "./rolls.js";
import * as pop from "./pop.js";
import { listParties, saveParty, loadParty, deleteParty, partyFile, importParty } from "./party.js";
import { followTheme } from "./theme.js";
import { sheetHtml, deathHtml, lineActions } from "./lines.js";
import { SPELL_KEY, AREA_KEY, isArea, roundsLeft } from "./area.js";
import { areasReady, look, removeAreas } from "./place.js";
import { sessionText } from "./logfile.js";
import { PARTS, makeBackup, openBackup, loadBackup } from "./backup.js";
import { $, esc, typeOptions, keepFocus, toast } from "./ui.js";
import { localPics } from "./localpics.js";

let raw = [], backup = null, busy = ""; // backup: a file opened and waiting for the go-ahead
let units = [], battle = { on: false, round: 1, turn: null }, role = "PLAYER", me = "", ready = false, S = null, tab = "fight", open = null, typing = null, armed = null, picking = null, gname = "", books = [], parties = null, pname = "Party", srd = null, diceOk = null;
const dice = new Dice(OBR), amts = {}, types = {}, spread = new Set(); // by row: amounts typed, damage types, groups unfolded
let acting = new Set(), sel = new Set(), mine = null; // sel: tokens selected on the map; mine: this person's own screen settings
// A row is a creature (its id) or a group ("g:Goblin")
const rowUnits = (k, us = units) => (k.startsWith("g:") ? us.filter((u) => u.grp === k.slice(2) && !u.party) : us.filter((u) => u.id === k));
const dom = (k) => k.replace(/[^\w-]/g, "_");

const hpText = (u) => role === "GM" || u.party || S.enemyHp === "numbers" ? `${u.hp}/${u.maxHp}${u.temp ? ` +${u.temp}` : ""}` : S.enemyHp === "words" ? (!u.hp ? "Down" : bloodied(u) ? "Bloodied" : u.hp < u.maxHp ? "Hurt" : "Unhurt") : "";
const barFor = (u) => role === "GM" || u.party || S.enemyHp === "numbers";
// A redraw replaces the box being typed in, which must not count as leaving it or lose the digits
let drawing = false; const typed = {};
function draw() { drawing = true; try { keepFocus(paint); } finally { drawing = false; } }
function paint() {
  const gm = role === "GM", seen = units.filter((u) => gm || u.visible), list = slots(seen, S.groupInit);
  acting = activeIds(units, battle, S.groupInit);
  document.body.classList.toggle("player", !gm);
  $("tabs").hidden = false;
  if (!gm && tab !== "settings") tab = "fight";
  $("tabs").children[0].textContent = gm ? "Fight" : "Turns"; $("tabs").querySelector("[data-v=settings]").textContent = gm ? "Settings" : "My screen";
  for (const b of $("tabs").children) b.setAttribute("aria-pressed", b.dataset.v === tab);
  for (const t of ["fight", "party", "library", "settings"]) $(t).hidden = tab !== t;
  if (tab === "settings") paintSettings();
  if (!ready) { $("fight").innerHTML = `<p class="empty">Open a scene to run a fight.</p>`; return; }
  if (!gm && !S.playerTracker) { $("fight").innerHTML = `<p class="empty">Your GM is keeping the turn order hidden.</p>`; return; }
  const party = units.filter((u) => u.party && u.sheet && !u.in), others = units.filter((u) => !u.party && !u.in && !u.res && u.sheet), noInit = list.filter((x) => x.init == null), foes = noInit.some((x) => !x.units[0].party), picked = units.filter((u) => sel.has(u.id) && u.sheet);
  // with shared initiative off, groups get their own section so the whole group can still be hit at once
  const loose = S.groupInit || !gm ? [] : [...new Set(units.filter((u) => u.in && u.grp && !u.party).map((u) => u.grp))], held = new Map();
  if (gm) for (const u of units) if (u.res) { const k = u.grp ? `g:${u.grp}` : u.id; held.set(k, [...(held.get(k) || []), u]); }
  $("fight").innerHTML = `${gm ? `<div class="bar2"><b>${battle.on ? `Round ${battle.round}` : "Not started"}</b><button data-a="undo" ${canUndo() ? "" : "disabled"}>Undo</button><button class="go" data-a="next" ${list.length ? "" : "disabled"}>${battle.on ? "Next turn" : "Start"}</button></div>${notesHtml(battle, units)}` : battle.on ? `<div class="bar2"><b>Round ${battle.round}</b></div>` : ""}
   ${gm && party.length ? `<button class="wide1 ${battle.on ? "" : "go"}" data-a="addparty">Add party to battle (${party.length})</button>` : ""}
   ${gm && noInit.length ? `<div class="note"><span>${noInit.length} without initiative</span><button data-a="rollinit">Roll for ${foes ? "monsters" : "them"}</button></div>` : ""}
   ${gm && picked.length > 1 ? `<div class="note selbar"><span>${picked.length} selected on the map</span><button class="go" data-a="savesel">Group save</button></div>` : ""}
   ${picking ? pickPanel() : ""}
   ${list.map((x) => (x.grp ? groupRow(x.grp, x.units, gm, x) : row(x.units[0], gm))).join("") || `<p class="empty">${gm ? "Nobody is in the fight yet. Right-click tokens and choose Add to battle, or add them here." : "No fight right now."}</p>`}
   ${loose.length ? `<h3>Groups</h3>${loose.map((g) => groupRow(g, units.filter((u) => u.in && u.grp === g && !u.party), gm, null)).join("")}` : ""}
   ${held.size ? `<h3>In reserve</h3>${[...held].map(([k, l]) => `<div class="book"><span><b>${esc(l[0].grp || l[0].name)}${l.length > 1 ? ` ×${l.length}` : ""}</b><small>Hidden and out of the turn order</small></span><span class="row"><button data-a="unhold" data-k="${esc(k)}">Cancel</button><button class="go" data-a="bringin" data-k="${esc(k)}">Bring in</button></span></div>`).join("")}` : ""}
   ${gm ? areaList() : ""}
   ${gm ? `<div class="chips tools">${others.length ? `<button data-a="addall">Add ${others.length} other${others.length > 1 ? "s" : ""}</button>` : ""}${units.filter((u) => !u.party && u.sheet).length > 1 ? `<button data-a="gstart" aria-pressed="${!!picking}">Group enemies</button>` : ""}<button data-a="group" ${units.length ? "" : "disabled"}>Group save</button>${list.length ? `<button data-a="end">End battle</button>` : ""}</div>
   <h3>Log</h3><ol class="log">${getLog().slice(0, 12).map((l) => `<li>${esc(l)}</li>`).join("") || "<li>Rolls and damage show up here.</li>"}</ol>` : ""}`;
  const t = typing && $(`i-${dom(typing)}`); if (t && document.activeElement !== t && !t.dataset.on) { t.dataset.on = 1; t.focus(); if (typed[typing] == null) t.select(); else t.setSelectionRange(t.value.length, t.value.length); }
  if (tab === "party") paintParty();
  if (tab === "library") paintLibrary();
}
// Spell areas on the map, with what's left of them
function areaList() {
  const l = raw.filter((i) => isArea(i) && !i.metadata[AREA_KEY]?.pending); if (!l.length) return "";
  return `<h3>Areas on the map</h3>${l.map((i) => { const n = S.areaRounds ? roundsLeft(i, battle) : null, a = i.metadata[AREA_KEY] || {}, by = units.find((u) => u.id === a.by); return `<div class="book"><span><b>${esc(i.name)}</b><small>${[by && esc(by.name), n != null && `${n} round${n === 1 ? "" : "s"} left`, a.conc && "concentration"].filter(Boolean).join(" · ") || "Until you remove it"}</small></span><span class="row"><button data-a="areasave" data-id="${esc(i.id)}">Save</button><button data-a="areagone" data-id="${esc(i.id)}">Remove</button></span></div>`; }).join("")}`;
}
// Heroes type theirs in; for monsters a click rolls and a right-click types
function initBox(k, u, v, gm, name) {
  if (!gm) return `<b class="init">${v ?? "–"}</b>`;
  if (u.party || typing === k) return `<input id="i-${dom(k)}" class="init" data-init="${esc(k)}" inputmode="numeric" aria-label="Initiative for ${esc(name)}" value="${esc(typed[k] ?? v ?? "")}" placeholder="–">`;
  return `<button id="i-${dom(k)}" class="init" data-a="roll1" data-k="${esc(k)}" title="Click to roll, right-click to type" aria-label="Initiative for ${esc(name)}: ${v ?? "not rolled"}. Click to roll, right-click to type.">${v ?? "Roll"}</button>`;
}
const controls = (k, all) => `<div class="hit4"><input id="a-${dom(k)}" class="amt" data-amt="${esc(k)}" inputmode="numeric" placeholder="0" aria-label="Amount" value="${esc(amts[k] || "")}"><select id="t-${dom(k)}" data-type="${esc(k)}" aria-label="Damage type">${typeOptions(types[k] || "untyped")}</select><button class="bad" data-a="dmg" data-k="${esc(k)}">Damage${all ? " all" : ""}</button><button class="ok" data-a="heal" data-k="${esc(k)}">Heal${all ? " all" : ""}</button></div>`;
const tagsOf = (u) => [u.conc && `Concentrating: ${u.conc}`, ...u.conds.map((c) => c.n + (c.r ? ` (${c.r})` : ""))].filter(Boolean);
function row(u, gm, inGroup = false) {
  const turn = acting.has(u.id), pct = u.maxHp ? (100 * u.hp) / u.maxHp : 0, mine = gm || (u.party && u.owner === me), k = u.id;
  return `<article class="u ${turn && !inGroup ? "turn" : ""} ${u.hp ? "" : "down"} ${u.visible ? "" : "hid"} ${inGroup ? "sub" : ""} ${sel.has(k) ? "sel" : ""}">
    ${inGroup ? "" : initBox(k, u, u.init, gm, u.name)}
    <button class="who" data-a="${gm ? "toggle" : mine ? "card" : "none"}" data-id="${k}" data-k="${k}" ${gm ? `aria-expanded="${open === k}"` : mine ? "" : "disabled"}>${u.img ? `<img src="${esc(u.img)}" alt="" loading="lazy">` : ""}<span><b>${esc(u.name)}</b><small>${[hpText(u), gm && `AC ${u.ac}`, !inGroup && u.grp, ...tagsOf(u), !u.visible && "Hidden"].filter(Boolean).map(esc).join(" · ")}</small></span></button>
    ${gm ? `<button data-a="card" data-id="${k}">Card</button>` : ""}
    ${barFor(u) ? `<i class="hpbar ${bloodied(u) ? "low" : ""}"><u style="width:${pct}%"></u></i>` : ""}
    ${gm ? controls(k) : ""}
    ${gm && u.chk ? `<div class="note wide"><span>Concentration: DC ${u.chk} Con save</span><button data-a="card" data-id="${k}">Resolve</button></div>` : ""}
    ${gm ? sheetHtml(u, S) + deathHtml(u, S) : ""}
    ${gm && open === k ? `<div class="quick"><button data-a="temp" data-k="${k}">Temp HP</button><button data-a="find" data-id="${k}">Find on map</button><button data-a="leave" data-k="${k}">Remove</button>${inGroup ? `<button data-a="ungroup1" data-id="${k}">Leave group</button>` : `<button data-a="turn" data-id="${k}">${turn ? "Restart turn" : "Take turn now"}</button>${u.party ? "" : `<button data-a="hold" data-k="${k}">Hold in reserve</button>`}`}</div>` : ""}
  </article>`;
}
function groupRow(g, list, gm, slot) {
  const k = `g:${g}`, up = list.filter((u) => !isDown(u)), turn = slot && list.some((u) => acting.has(u.id)), hp = list.reduce((n, u) => n + u.hp, 0), max = list.reduce((n, u) => n + u.maxHp, 0), chosen = list.filter((u) => sel.has(u.id)).length, show = spread.has(k) || (gm && chosen > 0 && chosen < list.length), low = max && hp <= max / 2, tags = [...new Set(list.flatMap((u) => u.conds.map((c) => c.n)))];
  return `<article class="u grp ${turn ? "turn" : ""} ${up.length ? "" : "down"} ${slot ? "" : "noinit"} ${chosen && chosen === list.length ? "sel" : ""}">
    ${slot ? initBox(k, list[0], slot.init, gm, g) : ""}
    <button class="who" data-a="${gm ? "spread" : "none"}" data-k="${esc(k)}" ${gm ? `aria-expanded="${show}"` : "disabled"}><span class="faces">${list.slice(0, 3).map((u) => (u.img ? `<img src="${esc(u.img)}" alt="" loading="lazy">` : "")).join("")}</span><span><b>${gm ? `${show ? "▾" : "▸"} ` : ""}${esc(g)} ×${list.length}</b><small>${[`${up.length} of ${list.length} up`, barFor(list[0]) && `${hp}/${max} HP`, ...tags].filter(Boolean).map(esc).join(" · ")}</small></span></button>
    ${gm ? `<button data-a="toggle" data-k="${esc(k)}" aria-expanded="${open === k}">Group</button>` : ""}
    ${barFor(list[0]) ? `<i class="hpbar ${low ? "low" : ""}"><u style="width:${max ? (100 * hp) / max : 0}%"></u></i>` : ""}
    ${gm ? controls(k, true) : ""}
    ${gm && open === k ? `<div class="quick"><input id="gn" data-rename="${esc(g)}" aria-label="Group name" value="${esc(g)}"><button data-a="gsave" data-k="${esc(k)}">Group save</button>${slot ? `<button data-a="turn" data-id="${(up[0] || list[0]).id}">${turn ? "Restart turn" : "Take turn now"}</button>` : ""}<button data-a="hold" data-k="${esc(k)}">Hold in reserve</button><button data-a="ungroup" data-k="${esc(k)}">Ungroup</button><button data-a="leave" data-k="${esc(k)}">Remove</button></div>` : ""}
    ${gm && show ? `<div class="subs">${list.map((u) => row(u, gm, true)).join("")}</div>` : ""}
  </article>`;
}
function pickPanel() {
  const can = units.filter((u) => !u.party && u.sheet).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })), names = {}; for (const u of can) if (!u.grp) names[baseName(u.name)] = (names[baseName(u.name)] || 0) + 1;
  const alike = Object.values(names).filter((n) => n > 1).length;
  return `<div class="picker"><h3>Group enemies</h3>${alike ? `<button class="wide1" data-a="galike">Group all look-alikes (${alike} group${alike > 1 ? "s" : ""})</button>` : ""}<div class="chips">${can.map((u) => `<button data-a="gpick" data-id="${u.id}" aria-pressed="${picking.has(u.id)}">${esc(u.name)}${u.grp ? ` <small>${esc(u.grp)}</small>` : ""}</button>`).join("")}</div>
   <div class="row" style="margin-top:8px"><input id="gname" placeholder="Name (optional)" aria-label="Group name" value="${esc(gname)}" style="flex:1"><button data-a="gstart">Cancel</button><button class="go" data-a="gmake" ${picking.size > 1 ? "" : "disabled"}>Group ${picking.size || ""}</button></div></div>`;
}
const when = (t) => new Date(t).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
function paintParty() {
  const list = units.filter((u) => u.party);
  $("party").innerHTML = `<h3>In this scene</h3>${list.map((u) => `<div class="book"><span><b>${esc(u.name)}</b><small>${u.hp}/${u.maxHp} HP · AC ${u.ac}${u.ddb ? " · D&amp;D Beyond" : ""}</small></span><button data-a="card" data-id="${u.id}">Card</button></div>`).join("") || `<p class="soft">Nobody yet. Characters linked to D&amp;D Beyond join by themselves. For anyone else, open their card and tap In the party.</p>`}
   <div class="row" style="margin-top:10px"><input id="pname" aria-label="Name for this save" value="${esc(pname)}" style="flex:1"><button class="go" data-a="psave" ${list.length ? "" : "disabled"}>Save party</button></div>
   <p class="soft" style="margin-top:6px">Saves tokens, HP, lasting effects and spent uses. The same name replaces the old save.</p>
   <h3>Saved parties</h3>${parties == null ? `<p class="soft">Loading…</p>` : parties.map((p, i) => `<div class="saved"><b>${esc(p.name)}</b><small>${when(p.at)} · ${p.tokens.map((t) => esc(t.text?.plainText || t.name)).join(", ")}</small><div class="chips"><button class="go" data-a="pload" data-i="${i}">Load</button><button data-a="prestore" data-i="${i}">Restore HP</button><button data-a="pfile" data-i="${i}">Save as file</button><button data-a="pdel" data-i="${i}">Delete</button></div></div>`).join("") || `<p class="soft">No saves yet.</p>`}
   <p class="soft" style="margin-top:10px">Load adds anyone missing to the middle of your view. Restore HP also puts everyone back to how they were when you saved.</p>
   <label class="file">Load from a file<input id="pfile" type="file" accept=".json,application/json"></label>`;
}
function paintLibrary() {
  $("library").innerHTML = `<h3>Free 5.5e rules</h3><p class="soft">${srd ? (srd.failed ? "Couldn’t load the free monsters and spells. Check your connection and reopen this." : `${srd.srd.monsters} monsters and ${srd.srd.spells} spells, always here.`) : "Loading…"}</p>
   <h3>Your Fight Club files</h3><p class="soft">Load a finished compendium (.xml), or single source files, for books you own. They stay in this browser, so load them once on each computer. Battle Tokens uses them too.</p>
   <label class="file go">Choose files<input id="file" type="file" accept=".xml,text/xml,application/xml" multiple></label>
   ${books.map((b) => `<div class="book"><span><b>${esc(b.name)}</b><small>${b.monsters.length} monsters, ${b.spells.length} spells, ${b.items?.length || 0} items</small></span><button data-a="rmbook" data-k="${esc(b.key)}">Remove</button></div>`).join("")}
   <p class="soft">To use a monster, right-click a token and choose Battle card, then search for it.</p>
   <p><a href="${new URL("compendium.html", location.href)}" target="_blank" rel="noopener">Make a guide index for Claude</a></p>
   <p class="legal">This work includes material from the System Reference Document 5.2 (“SRD 5.2”) by Wizards of the Coast LLC, available at dndbeyond.com/srd, licensed under the Creative Commons Attribution 4.0 International License.</p>`;
}
const pick = (k, label, opts) => `<label class="set"><span>${label}</span><select id="s-${k}" data-s="${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(S[k]) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
const pickMine = (k, label, opts) => pick(k, label, opts).replace("data-s=", "data-m=").replace(/ selected/g, "").replace(`value="${mine[k]}" `, `value="${mine[k]}" selected`);
function myScreen(gm) {
  const yn = [[true, "Yes"], [false, "No"]], sizes = [["S", "Small"], ["M", "Medium"], ["L", "Large"]];
  return `<h3>My screen</h3><p class="soft">Only changes what this screen shows. ${gm ? "Each player picks their own under My screen, and starts with everything here off, in steel." : "Nobody else is affected."}</p>
   <div class="skins" role="group" aria-label="Theme">${Object.entries(SKINS).map(([k, v]) => `<button data-a="skin" data-v="${k}" aria-pressed="${mine.myTheme === k}"><i class="sw ${k}"></i>${v.name}</button>`).join("")}</div>
   ${pickMine("myShields", "Party shields", yn)}${mine.myShields ? pickMine("mySide", "Shields along the", [["TOP", "Top"], ["BOTTOM", "Bottom"], ["LEFT", "Left"], ["RIGHT", "Right"]]) + pickMine("myShieldSize", "Shield size", sizes) : ""}
   ${pickMine("myNext", "Up next bar", yn)}${mine.myNext ? pickMine("myNextSize", "Up next size", sizes) + pickMine("myNextNames", "Up next names", [["BOTTOM", "Under the picture"], ["TOP", "Above the picture"]]) : ""}
   ${pickMine("myRolls", "Roll panel", yn)}${mine.myRolls ? pickMine("myRollSize", "Roll panel size", ROLL_SIZES.map((v, i) => [v, ["Small", "Medium", "Large", "Extra large", "Huge"][i]])) + pickMine("myRollSpot", "Roll panel spot", [["AUTO", "Out of the way"], ["TOP_LEFT", "Top left"], ["TOP", "Top"], ["TOP_RIGHT", "Top right"], ["MIDDLE", "Middle"], ["BOTTOM_LEFT", "Bottom left"], ["BOTTOM", "Bottom"], ["BOTTOM_RIGHT", "Bottom right"]]) + pickMine("myRollTime", "Roll panel stays", [[6, "6 seconds"], [15, "15 seconds"], [45, "45 seconds"], [0, "Until I close it"]]) : ""}<div class="note"><span>Windows covering Owlbear’s bars?</span><button data-a="fit">Fit to my screen</button></div>`;
}
function paintSettings() {
  const yn = [[true, "Yes"], [false, "No"]], gm = role === "GM";
  if (!mine) return;
  if (!gm) { $("settings").innerHTML = myScreen(false); return; }
  $("settings").innerHTML = `${myScreen(true)}<h3>Dice</h3><div class="note"><span>${diceOk == null ? "Looking for Dice+…" : diceOk ? "Dice+ is connected." : "Dice+ isn’t answering in this room."}</span><button data-a="dicecheck">Check</button></div>
   ${pick("dice", "Roll with", [["auto", "Dice+ when it’s here"], ["here", "Built-in dice"]])}${pick("priv", "Who sees my rolls", [[true, "Only me"], [false, "Everyone"]])}${pick("popup", "Show the Dice+ result pop-up", yn)}
   <h3>Turns</h3>${pick("groupInit", "Groups share one initiative", yn)}${pick("reminders", "Turn reminders", yn)}
   <h3>Tokens</h3>${pick("bars", "HP bars on tokens", yn)}${pick("barsPlayers", "Bars players can see", [["party", "Party only"], ["all", "Everyone’s"], ["none", "None"]])}${pick("anim", "Moving effects for conditions", yn)}${pick("death", "Death effect at 0 HP", yn)}
   <h3>Boss bars</h3>${pick("bossNums", "Show", [[true, "Bar and HP numbers"], [false, "Bar only"]])}<p class="soft">Boss bars show for any creature marked Boss on its card once the battle starts.</p>
   <h3>Players</h3>${pick("playerTracker", "Players see the turn order", yn)}${pick("enemyHp", "Enemy health they see", [["words", "Words, like Bloodied"], ["numbers", "Numbers"], ["none", "Nothing"]])}
   <h3>Card</h3>${pick("follow", "Card follows the turn", yn)}
   <h3>Spell areas</h3><div class="note"><span>${areasReady() ? "Spell Effects is connected." : "Spell Effects isn’t answering in this room. It draws the areas."}</span><button data-a="look">Check</button></div>
   ${pick("areas", "Place spell areas from cards", yn)}${S.areas ? pick("areaArt", "Animated art when there is some", yn) : ""}${pick("areaRule", "Caught in an area", [["half", "Half a square or more"], ["touch", "Any part touched"]])}${pick("areaInst", "One-time spells clear afterwards", yn)}${pick("areaConc", "Areas end with concentration", yn)}${pick("areaRounds", "Areas end when their rounds are up", yn)}
   <h3>Conditions</h3>${pick("condRolls", "Conditions change rolls", yn)}${pick("condImm", "Respect condition immunities", yn)}${pick("deathSaves", "Track death saves", yn)}
   <h3>D&amp;D Beyond</h3><p class="soft">Needs the D&amp;D Beyond bridge running on this computer.</p>${pick("ddbSaves", "Fill in players’ saves", yn)}${pick("ddbChecks", "Settle concentration and death saves", yn)}${pick("ddbHp", "Point out HP that differs", [["cards", "In the tracker and cards"], ["all", "On party shields too"], ["none", "No"]])}
   <h3>Session log</h3>${pick("logOn", "Keep a log of the session", yn)}${S.logOn ? pick("logDdb", "Include D&amp;D Beyond rolls", yn) : ""}${logHtml()}
   <h3>Backup</h3>${backupHtml()}`;
}
function logHtml() {
  const l = getSession(); if (!l.length) return `<p class="soft">Nothing logged yet.</p>`;
  return `<p class="soft">${l.length} lines since ${when(l[0][0])}.</p><div class="chips"><button class="go" data-a="logsave">Save as file</button><button data-a="logclear">Start a new log</button></div>`;
}
function backupHtml() {
  if (busy) return `<p class="soft">${esc(busy)}</p>`;
  if (!backup) return `<p class="soft">Maps, tokens, map pictures, Fight Club files, saved parties and screen settings in one file. Save it on one computer, load it on the other.</p><div class="chips"><button class="go" data-a="bsave">Save everything</button><label class="file">Load everything<input id="bfile" type="file" accept=".gz,.json,application/gzip,application/json"></label></div>`;
  return `<p class="soft">Backup from ${when(backup.at)}. Newer maps, tokens and parties replace older ones here. Nothing is deleted.</p>${PARTS.map(([k, name]) => `<label class="set"><span>${name}${k === "prefs" ? "" : ` (${backup.n[k]})`}</span><input type="checkbox" data-part="${k}" ${backup.n[k] ? "" : "disabled"} ${backup.want.has(k) ? "checked" : ""}></label>`).join("")}<div class="chips" style="margin-top:8px"><button data-a="bcancel">Cancel</button><button class="go" data-a="bload" ${backup.want.size ? "" : "disabled"}>Load</button></div>`;
}
const saveFile = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

const loadParties = async () => { parties = await listParties(); draw(); };
const bring = async (d, restore) => { const p = parties[d.i], r = await loadParty(p, { restore }); toast(restore ? `${p.name} restored${r.added ? `, ${r.added} added` : ""}.` : r.added ? `${r.added} added${r.here ? `, ${r.here} already here` : ""}.` : "Everyone is already here."); };
const F = {
  ...lineActions(() => units, dice, () => S),
  look() { look(); setTimeout(draw, 400); }, areasave: (d) => tell({ type: "area-save", id: d.id }), areagone: (d) => removeAreas([d.id]),
  logsave() { saveFile(new Blob([sessionText(getSession())], { type: "text/markdown" }), `session-log-${new Date().toLocaleDateString("en-CA")}.md`); },
  logclear() { if (sure !== "log") { sure = "log"; return toast("Tap again to clear the log and start a new one."); } sure = ""; clearSession(); draw(); },
  async bsave() { busy = "Packing everything up…"; draw(); try { const b = await makeBackup(); saveFile(b.blob, b.name); toast(`Saved ${b.name}. Load it on your other computer from this same page.`); } finally { busy = ""; draw(); } },
  bcancel() { backup = null; draw(); },
  async bload() {
    const b = backup; backup = null; busy = "Loading…"; draw();
    try { const r = await loadBackup(b, b.want); forget(); tell({ type: "books" }); tell({ type: "mine" }); toast(`Loaded ${r.said.join(", ") || "nothing new"}.${r.miss.length ? ` Couldn’t fit ${r.miss.join(" or ")} in this browser.` : ""}`); } finally { busy = ""; draw(); }
  },
  async psave() { const r = await saveParty(pname); toast(r.shared ? `Saved ${r.count}. Your other computer will have it in this room too.` : `Saved ${r.count} in this browser. It’s too big to share with your other computer, so use Save as file.`); await loadParties(); },
  pload: (d) => bring(d, false), prestore: (d) => bring(d, true), pdel: async (d) => { const p = parties[d.i]; if (sure !== p.name) { sure = p.name; return toast(`Tap Delete again to remove ${p.name}.`); } sure = ""; await deleteParty(p.name); await loadParties(); },
  pfile(d) { const p = parties[d.i]; saveFile(new Blob([partyFile(p)], { type: "application/json" }), `${p.name.replace(/[^\w -]+/g, "") || "party"}.party.json`); },
  skin(d) { mine.myTheme = d.v; setMine(role, { myTheme: d.v }); draw(); },
  fit: () => tell({ type: "fit" }), shut: () => closeWin("tracker"),
  none() {}, undo, next: () => nextTurn(), turn: (d) => nextTurn(d.id), card: (d) => showCard(d.id),
  ...noteActions(() => battle, () => units, dice),
  toggle(d) { open = open === d.k ? null : d.k; keepTab(); draw(); },
  spread(d) { spread.has(d.k) ? spread.delete(d.k) : spread.add(d.k); keepTab(); draw(); },
  tab(d) { tab = d.v; keepTab(); draw(); if (tab === "settings" && role === "GM") { F.dicecheck(); look(); } if (tab === "library") loadLib(); if (tab === "party") loadParties(); },
  dmg: (d) => hp(d.k, (u, n) => hurt(u, [[n, types[d.k] || "untyped"]]), true), heal: (d) => hp(d.k, heal), temp: (d) => hp(d.k, giveTemp),
  leave: (d) => act((us, b) => takeOut(us, b, rowUnits(d.k, us).map((u) => u.id), turnOpts(S))),
  addparty: () => act((us) => { const l = us.filter((u) => u.party && u.sheet && !u.in); for (const u of l) u.in = true; return { log: [`${l.map((u) => u.name).join(", ")} join${l.length > 1 ? "" : "s"} the battle.`] }; }),
  addall: () => act((us) => { for (const u of us) if (u.sheet && !u.party && !u.res) u.in = true; }),
  rollinit: () => act((us) => {
    const none = slots(us, S.groupInit).filter((x) => x.init == null), foes = none.filter((x) => !x.units[0].party);
    return { log: (foes.length ? foes : none).map((x) => rollSlot(us, x)) };
  }),
  // one at a time, through Dice+ like any other roll; rolling over a number takes a second click
  async roll1(d) {
    const l = rowUnits(d.k).filter((u) => u.in), u = l[0]; if (!u) return;
    if (l.some((x) => x.init != null) && !(armed?.k === d.k && Date.now() - armed.t < 4000)) { armed = { k: d.k, t: Date.now() }; return toast("Click again to reroll, or right-click to type a number."); }
    armed = null;
    const name = d.k.startsWith("g:") ? u.grp : u.name, b = initBonus(u), r = await dice.roll([{ id: "x", label: `${name} initiative`, f: signed(b).replace("−", "-"), adv: 0 }], { mode: S.dice, target: S.priv ? "self" : "everyone", popup: S.popup, hidden: !u.visible, show: { who: name, img: u.img, what: "Initiative" } }), n = Math.max(1, r.r.x.total);
    if (r.note) toast(r.note);
    await act((us) => { setInit(us, us.find((x) => x.id === u.id), n, S.groupInit); return { log: [`${name} initiative: ${r.r.x.text} = ${n}.`] }; });
  },
  gstart() { picking = picking ? null : new Set(); gname = ""; draw(); }, gpick(d) { picking.has(d.id) ? picking.delete(d.id) : picking.add(d.id); draw(); },
  async gmake() { const ids = [...picking], name = gname; picking = null; gname = ""; await act((us) => { const g = makeGroup(us, ids, { name, shared: S.groupInit }); return { log: g ? [`Grouped as ${g}.`] : [] }; }); draw(); },
  async galike() { picking = null; await act((us) => ({ log: groupAlike(us, S.groupInit).map((g) => `Grouped as ${g}.`) })); draw(); },
  ungroup: (d) => act((us) => { const l = rowUnits(d.k, us); for (const u of l) u.grp = ""; return { log: [`${d.k.slice(2)} ungrouped.`] }; }), ungroup1: (d) => act((us) => { us.find((u) => u.id === d.id).grp = ""; }),
  gsave: (d) => pop.openGroup(rowUnits(d.k).filter((u) => u.hp > 0).map((u) => u.id)),
  hold: (d) => act((us, b) => { const l = rowUnits(d.k, us), r = takeOut(us, b, l.map((u) => u.id), turnOpts(S)); for (const u of l) { u.res = true; u.visible = false; } return { ...r, log: [`${d.k.startsWith("g:") ? d.k.slice(2) : l[0].name} held in reserve.`, ...(r.log || [])] }; }),
  unhold: (d) => act((us) => { for (const u of rowUnits(d.k, us)) u.res = false; }),
  bringin: (d) => act((us) => {
    const l = rowUnits(d.k, us).filter((u) => u.res), log = [`${l[0].grp || l[0].name}${l.length > 1 ? ` ×${l.length}` : ""} enter${l.length > 1 ? "" : "s"} the fight.`];
    for (const u of l) { u.res = false; u.visible = true; u.in = true; u.init = null; }
    const ids = new Set(l.map((u) => u.id));
    for (const x of slots(us, S.groupInit)) if (x.init == null && x.units.some((u) => ids.has(u.id))) log.push(rollSlot(us, x));
    return { log };
  }),
  end: () => act((us) => { for (const u of us) { u.in = false; u.init = null; u.chk = 0; delete u.used.la; for (const k of Object.keys(u.used)) if (k.startsWith("ro:")) delete u.used[k]; } return { battle: { on: false, round: 1, turn: null }, log: ["The battle ends."] }; }),
  group: () => pop.openGroup(), savesel: () => pop.openGroup(units.filter((u) => sel.has(u.id) && u.sheet && u.hp > 0).map((u) => u.id)),
  async find(d) { const b = await OBR.scene.items.getItemBounds([d.id]), w = Math.max(b.width, b.height) * 5; await OBR.player.select([d.id], true); await OBR.viewport.animateToBounds({ ...b, min: { x: b.center.x - w / 2, y: b.center.y - w / 2 }, max: { x: b.center.x + w / 2, y: b.center.y + w / 2 }, width: w, height: w }); },
  async dicecheck() { diceOk = null; draw(); diceOk = await dice.check(); draw(); },
  async rmbook(d) { await removeBook(d.k); forget(); await loadLib(); },
};
function rollSlot(us, x) { const r = 1 + Math.floor(Math.random() * 20), u = x.units[0], b = initBonus(u), n = Math.max(1, r + b); setInit(us, u, n, S.groupInit); return `${x.name} initiative: ${r} ${signed(b)} = ${n}.`; }
// On a group row this lands on every member; damage skips the ones already down
const hp = (k, fn, hit = false) => { const n = parseInt(amts[k], 10); if (!(n > 0)) { $(`a-${dom(k)}`)?.focus(); return toast("Type an amount first."); } delete amts[k]; const grp = k.startsWith("g:"); return act((us) => ({ log: rowUnits(k, us).filter((u) => !grp || (u.in && (!hit || u.hp > 0))).flatMap((u) => fn(u, n)) })); };
async function loadLib() { books = await listBooks(); draw(); srd = await library(); draw(); }

document.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) Promise.resolve(F[b.dataset.a]?.(b.dataset)).catch((x) => toast(x?.message || "That didn’t work.")); });
let sure = "";
// Windows are reopened when they have to move, so come back to the same tab, row and scroll
const KEEP = "battle-cards:tracker-view", main = document.querySelector("main");
function keepTab() { try { sessionStorage.setItem(KEEP, JSON.stringify({ tab, open, spread: [...spread], y: main.scrollTop })); } catch { /* starts on Fight */ } }
main.addEventListener("scroll", keepTab, { passive: true });
document.addEventListener("input", (e) => { if (e.target.id === "pname") pname = e.target.value; if (e.target.id === "gname") gname = e.target.value; if (e.target.dataset.init) typed[e.target.dataset.init] = e.target.value; if (e.target.dataset.amt) amts[e.target.dataset.amt] = e.target.value.replace(/\D/g, ""); });
// Right-click (or a long press) on a monster's initiative types it in
document.addEventListener("contextmenu", (e) => { const b = e.target.closest("button.init"); if (!b) return; e.preventDefault(); typing = b.dataset.k; draw(); });
document.addEventListener("focusout", (e) => { if (drawing) return; delete typed[e.target.dataset?.init]; if (typing && e.target.dataset?.init === typing && e.target.isConnected) { typing = null; setTimeout(draw, 0); } });
document.addEventListener("keydown", (e) => { if (e.key !== "Enter") return; if (e.target.dataset?.amt) F.dmg({ k: e.target.dataset.amt }); if (e.target.dataset?.init || e.target.dataset?.rename) e.target.blur(); if (e.target.id === "gname" && picking?.size > 1) F.gmake(); });
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (drawing) return; // the browser reports a half-typed box as changed when a redraw replaces it
  if (t.dataset.type) types[t.dataset.type] = t.value;
  if (t.dataset.rename) { const was = t.dataset.rename, name = t.value.trim().slice(0, 30); if (name && name !== was) { if (units.some((u) => u.grp === name)) toast("Another group has that name."); else { open = `g:${name}`; if (spread.delete(`g:${was}`)) spread.add(`g:${name}`); await act((us) => { for (const u of us) if (u.grp === was) u.grp = name; }); } } draw(); }
  if (t.dataset.init) { const n = parseInt(t.value, 10); const k = t.dataset.init; typing = null; delete typed[k]; await act((us) => { const u = rowUnits(k, us).find((x) => x.in); if (u) setInit(us, u, Number.isFinite(n) && n > 0 ? n : null, S.groupInit && k.startsWith("g:")); }); draw(); }
  if (t.dataset.m) { const v = t.value === "true" ? true : t.value === "false" ? false : t.value; mine[t.dataset.m] = v; setMine(role, { [t.dataset.m]: v }); draw(); }
  if (t.dataset.s) { const v = t.value === "true" ? true : t.value === "false" ? false : t.value; S[t.dataset.s] = v; await setSettings({ [t.dataset.s]: v }); }
  if (t.dataset.part && backup) { backup.want[t.checked ? "add" : "delete"](t.dataset.part); draw(); }
  if (t.id === "bfile" && t.files[0]) { const f = t.files[0]; busy = "Reading the backup…"; draw(); try { const b = await openBackup(f); backup = { ...b, want: new Set(PARTS.map((p) => p[0]).filter((k) => b.n[k])) }; } catch (x) { toast(x.message); } busy = ""; draw(); }
  if (t.id === "pfile" && t.files[0]) { try { const p = await importParty(await t.files[0].text()); toast(`${p.name} is ready to load.`); } catch (x) { toast(x.message); } await loadParties(); }
  if (t.id === "file") {
    for (const f of [...t.files]) { toast(`Reading ${f.name}…`); try { const r = await importFile(f); toast(`${r.name}: ${r.monsters} monsters, ${r.spells} spells and ${r.items} items loaded.`); OBR.broadcast.sendMessage(CHANNEL, { type: "books" }, { destination: "LOCAL" }); } catch (x) { toast(x.message); break; } }
    await loadLib();
  }
});

OBR.onReady(async () => {
  localPics();
  role = await OBR.player.getRole(); me = OBR.player.id; S = await getSettings(); mine = await getMine(role); sel = new Set((await OBR.player.getSelection().catch(() => [])) || []);
  followTheme(); answerFor("tracker");
  pop.setup({ units: () => units, items: () => raw, gm: () => role === "GM", dice, redraw: () => { if (tab === "settings") draw(); } });
  const read = async () => { ready = await OBR.scene.isReady(); if (ready) { raw = await OBR.scene.items.getItems(); units = unitsFrom(raw.filter(isToken)); battle = await getBattle(); } draw(); if (pop.isOpen()) pop.refresh(); };
  OBR.scene.onReadyChange(read);
  OBR.scene.items.onChange((items) => { raw = items; units = unitsFrom(items); draw(); if (pop.isOpen()) pop.refresh(); });
  OBR.scene.onMetadataChange((m) => { battle = m[BATTLE_KEY] || { on: false, round: 1, turn: null }; draw(); });
  OBR.room.onMetadataChange(async () => { S = await getSettings(); draw(); });
  OBR.player.onChange(async (p) => {
    if (p.role !== role) { role = p.role; mine = await getMine(role); draw(); }
    const now = p.selection || []; if (now.length === sel.size && now.every((i) => sel.has(i))) return;
    sel = new Set(now); draw();
    if (now.length && tab === "fight") document.querySelector("#fight .sel")?.scrollIntoView({ block: "nearest" });
  });
  OBR.broadcast.onMessage(CHANNEL, async ({ data }) => { if (data?.type === "mine") { mine = await getMine(role); if (tab === "settings") draw(); } if (data?.type === "log" || data?.type === "undo") draw(); if (data?.type === "group-save" && role === "GM") { tell({ type: "save-open" }); if (tab !== "fight") F.tab({ v: "fight" }); pop.openGroup(data.ids, data.sv || null); } });
  let was = null; try { was = JSON.parse(sessionStorage.getItem(KEEP)); } catch { /* fresh */ }
  if (was && role !== "GM") tab = was.tab;
  if (was && role === "GM") { open = was.open; for (const k of was.spread || []) spread.add(k); F.tab({ v: was.tab }); }
  await read();
  if (was) main.scrollTop = was.y;
  tell({ type: "hello", win: "tracker" });
  if (role === "GM") library().then(draw);
  await dice.start(); diceOk = dice.ready;
});
export { DDB_LINK };
