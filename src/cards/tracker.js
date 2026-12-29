import { OBR, act, undo, nextTurn, showCard, unitsFrom, isToken, getSettings, setSettings, getBattle, getLog, canUndo, CHANNEL, answerFor, closeWin, tell } from "./obr.js";
import { order, initBonus, hurt, heal, giveTemp, bloodied, signed, DDB_LINK, BATTLE_KEY } from "./model.js";
import { listBooks, removeBook, importFile, library, forget } from "./library.js";
import { Dice } from "./dice.js";
import * as pop from "./pop.js";
import { listParties, saveParty, loadParty, deleteParty, partyFile, importParty } from "./party.js";
import { followTheme } from "./theme.js";
import { $, esc, typeOptions, keepFocus, toast } from "./ui.js";

let units = [], battle = { on: false, round: 1, turn: null }, role = "PLAYER", me = "", ready = false, S = null, tab = "fight", open = null, amt = "", type = "untyped", books = [], parties = null, pname = "Party", srd = null, diceOk = null;
const dice = new Dice(OBR);

const hpText = (u) => role === "GM" || u.party || S.enemyHp === "numbers" ? `${u.hp}/${u.maxHp}${u.temp ? ` +${u.temp}` : ""}` : S.enemyHp === "words" ? (!u.hp ? "Down" : bloodied(u) ? "Bloodied" : u.hp < u.maxHp ? "Hurt" : "Unhurt") : "";
const barFor = (u) => role === "GM" || u.party || S.enemyHp === "numbers";
function draw() { keepFocus(paint); }
function paint() {
  const gm = role === "GM", list = order(units).filter((u) => gm || u.visible);
  document.body.classList.toggle("player", !gm);
  $("tabs").hidden = !gm;
  for (const b of $("tabs").children) b.setAttribute("aria-pressed", b.dataset.v === tab);
  for (const t of ["fight", "party", "library", "settings"]) $(t).hidden = tab !== t;
  if (!ready) { $("fight").innerHTML = `<p class="empty">Open a scene to run a fight.</p>`; return; }
  if (!gm && !S.playerTracker) { $("fight").innerHTML = `<p class="empty">Your GM is keeping the turn order hidden.</p>`; return; }
  const others = units.filter((u) => !u.in && u.sheet), noInit = list.filter((u) => u.init == null);
  $("fight").innerHTML = `${gm ? `<div class="bar2"><b>${battle.on ? `Round ${battle.round}` : "Not started"}</b><button data-a="undo" ${canUndo() ? "" : "disabled"}>Undo</button><button class="go" data-a="next" ${list.length ? "" : "disabled"}>${battle.on ? "Next turn" : "Start"}</button></div>` : battle.on ? `<div class="bar2"><b>Round ${battle.round}</b></div>` : ""}
   ${gm && noInit.length ? `<div class="note"><span>${noInit.length} without initiative</span><button data-a="rollinit">Roll for ${noInit.some((u) => !u.party) ? "monsters" : "them"}</button></div>` : ""}
   ${list.map((u) => row(u, gm)).join("") || `<p class="empty">${gm ? "Nobody is in the fight yet. Right-click tokens and choose Add to battle, or add everyone below." : "No fight right now."}</p>`}
   ${gm ? `<div class="chips tools">${others.length ? `<button data-a="addall">Add all ${others.length} tokens with stats</button>` : ""}<button data-a="group" ${units.length ? "" : "disabled"}>Player spell or save</button>${list.length ? `<button data-a="end">End battle</button>` : ""}</div>
   <h3>Log</h3><ol class="log">${getLog().slice(0, 12).map((l) => `<li>${esc(l)}</li>`).join("") || "<li>Rolls and damage show up here.</li>"}</ol>` : ""}`;
  if (tab === "party") paintParty();
  if (tab === "library") paintLibrary();
  if (tab === "settings") paintSettings();
}
function row(u, gm) {
  const turn = battle.on && battle.turn === u.id, pct = u.maxHp ? (100 * u.hp) / u.maxHp : 0, tags = [u.conc && `Concentrating: ${u.conc}`, ...u.conds.map((c) => c.n + (c.r ? ` (${c.r})` : ""))].filter(Boolean), mine = gm || (u.party && u.owner === me);
  return `<article class="u ${turn ? "turn" : ""} ${u.hp ? "" : "down"} ${u.visible ? "" : "hid"}">
    ${gm ? `<input id="i-${u.id}" class="init" data-init="${u.id}" inputmode="numeric" aria-label="Initiative for ${esc(u.name)}" value="${u.init ?? ""}" placeholder="–">` : `<b class="init">${u.init ?? "–"}</b>`}
    <button class="who" data-a="${gm ? "toggle" : mine ? "card" : "none"}" data-id="${u.id}" ${gm ? `aria-expanded="${open === u.id}"` : mine ? "" : "disabled"}>${u.img ? `<img src="${esc(u.img)}" alt="" loading="lazy">` : ""}<span><b>${esc(u.name)}</b><small>${[hpText(u), gm && `AC ${u.ac}`, ...tags, !u.visible && "Hidden"].filter(Boolean).map(esc).join(" · ")}</small></span></button>
    ${gm ? `<button data-a="card" data-id="${u.id}">Card</button>` : ""}
    ${barFor(u) ? `<i class="hpbar ${bloodied(u) ? "low" : ""}"><u style="width:${pct}%"></u></i>` : ""}
    ${gm && u.chk ? `<div class="note wide"><span>Concentration: DC ${u.chk} Con save</span><button data-a="card" data-id="${u.id}">Resolve</button></div>` : ""}
    ${gm && open === u.id ? `<div class="quick"><input id="amt" inputmode="numeric" placeholder="0" aria-label="Amount" value="${esc(amt)}"><select id="type" aria-label="Damage type">${typeOptions(type)}</select><button class="bad" data-a="dmg" data-id="${u.id}">Damage</button><button class="ok" data-a="heal" data-id="${u.id}">Heal</button><button data-a="temp" data-id="${u.id}">Temp</button><button data-a="turn" data-id="${u.id}">${turn ? "Restart turn" : "Take turn now"}</button><button data-a="find" data-id="${u.id}">Find on map</button><button data-a="leave" data-id="${u.id}">Remove</button></div>` : ""}
  </article>`;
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
function paintSettings() {
  const yn = [[true, "Yes"], [false, "No"]];
  $("settings").innerHTML = `<h3>Dice</h3><div class="note"><span>${diceOk == null ? "Looking for Dice+…" : diceOk ? "Dice+ is connected." : "Dice+ isn’t answering in this room."}</span><button data-a="dicecheck">Check</button></div>
   ${pick("dice", "Roll with", [["auto", "Dice+ when it’s here"], ["here", "Built-in dice"]])}${pick("priv", "Who sees my rolls", [[true, "Only me"], [false, "Everyone"]])}${pick("popup", "Show the Dice+ result pop-up", yn)}
   <h3>Tokens</h3>${pick("bars", "HP bars on tokens", yn)}${pick("barsPlayers", "Bars players can see", [["party", "Party only"], ["all", "Everyone’s"], ["none", "None"]])}${pick("anim", "Moving effects for conditions", yn)}${pick("death", "Death effect at 0 HP", yn)}
   <h3>On screen</h3>${pick("partyHud", "Party shields", [["all", "Everyone sees it"], ["gm", "Only me"], ["off", "Off"]])}${pick("partySide", "Shields along the", [["TOP", "Top"], ["BOTTOM", "Bottom"], ["LEFT", "Left"], ["RIGHT", "Right"]])}${pick("hudSize", "Shield size", [["S", "Small"], ["M", "Medium"], ["L", "Large"]])}<div class="note"><span>Windows covering Owlbear’s bars?</span><button data-a="fit">Fit to my screen</button></div><p class="soft">Boss bars show for any creature marked Boss on its card once the battle starts.</p>
   <h3>Players</h3>${pick("playerTracker", "Players see the turn order", yn)}${pick("enemyHp", "Enemy health they see", [["words", "Words, like Bloodied"], ["numbers", "Numbers"], ["none", "Nothing"]])}
   <h3>Card</h3>${pick("follow", "Card follows the turn", yn)}`;
}

const loadParties = async () => { parties = await listParties(); draw(); };
const bring = async (d, restore) => { const p = parties[d.i], r = await loadParty(p, { restore }); toast(restore ? `${p.name} restored${r.added ? `, ${r.added} added` : ""}.` : r.added ? `${r.added} added${r.here ? `, ${r.here} already here` : ""}.` : "Everyone is already here."); };
const F = {
  async psave() { const r = await saveParty(pname); toast(r.shared ? `Saved ${r.count}. Your other computer will have it in this room too.` : `Saved ${r.count} in this browser. It’s too big to share with your other computer, so use Save as file.`); await loadParties(); },
  pload: (d) => bring(d, false), prestore: (d) => bring(d, true), pdel: async (d) => { const p = parties[d.i]; if (sure !== p.name) { sure = p.name; return toast(`Tap Delete again to remove ${p.name}.`); } sure = ""; await deleteParty(p.name); await loadParties(); },
  pfile(d) { const p = parties[d.i], a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([partyFile(p)], { type: "application/json" })); a.download = `${p.name.replace(/[^\w -]+/g, "") || "party"}.party.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  fit: () => tell({ type: "fit" }), shut: () => closeWin("tracker"),
  none() {}, undo, next: () => nextTurn(), turn: (d) => nextTurn(d.id), card: (d) => showCard(d.id),
  toggle(d) { open = open === d.id ? null : d.id; keepTab(); amt = ""; draw(); if (open) $("amt")?.focus(); },
  tab(d) { tab = d.v; keepTab(); draw(); if (tab === "settings") F.dicecheck(); if (tab === "library") loadLib(); if (tab === "party") loadParties(); },
  dmg: (d) => hp(d.id, (u, n) => hurt(u, [[n, type]])), heal: (d) => hp(d.id, heal), temp: (d) => hp(d.id, giveTemp),
  leave: (d) => act((us, b) => { const u = us.find((x) => x.id === d.id); u.in = false; u.init = null; if (b.turn === d.id) { const l = order(units), i = l.findIndex((x) => x.id === d.id); return { battle: { ...b, turn: l[(i + 1) % l.length]?.id === d.id ? null : l[(i + 1) % l.length]?.id || null } }; } }),
  addall: () => act((us) => { for (const u of us) if (u.sheet) u.in = true; }),
  rollinit: () => act((us) => {
    const none = order(us).filter((u) => u.init == null), who = none.some((u) => !u.party) ? none.filter((u) => !u.party) : none, log = [];
    for (const u of who) { const r = 1 + Math.floor(Math.random() * 20); u.init = Math.max(1, r + initBonus(u)); log.push(`${u.name} initiative: ${r} ${signed(initBonus(u))} = ${u.init}.`); }
    return { log };
  }),
  end: () => act((us) => { for (const u of us) { u.in = false; u.init = null; u.chk = 0; delete u.used.la; for (const k of Object.keys(u.used)) if (k.startsWith("ro:")) delete u.used[k]; } return { battle: { on: false, round: 1, turn: null }, log: ["The battle ends."] }; }),
  group: () => pop.openGroup(),
  async find(d) { const b = await OBR.scene.items.getItemBounds([d.id]), w = Math.max(b.width, b.height) * 5; await OBR.player.select([d.id], true); await OBR.viewport.animateToBounds({ ...b, min: { x: b.center.x - w / 2, y: b.center.y - w / 2 }, max: { x: b.center.x + w / 2, y: b.center.y + w / 2 }, width: w, height: w }); },
  async dicecheck() { diceOk = null; draw(); diceOk = await dice.check(); draw(); },
  async rmbook(d) { await removeBook(d.k); forget(); await loadLib(); },
};
const hp = (id, fn) => { const n = parseInt(amt, 10); if (!(n > 0)) return toast("Type an amount first."); amt = ""; return act((us) => ({ log: fn(us.find((u) => u.id === id), n) })); };
async function loadLib() { books = await listBooks(); draw(); srd = await library(); draw(); }

document.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) Promise.resolve(F[b.dataset.a]?.(b.dataset)).catch((x) => toast(x?.message || "That didn’t work.")); });
let sure = "";
// Windows are reopened when they have to move, so come back to the same tab, row and scroll
const KEEP = "battle-cards:tracker-view", main = document.querySelector("main");
function keepTab() { try { sessionStorage.setItem(KEEP, JSON.stringify({ tab, open, y: main.scrollTop })); } catch { /* starts on Fight */ } }
main.addEventListener("scroll", keepTab, { passive: true });
document.addEventListener("input", (e) => { if (e.target.id === "pname") pname = e.target.value; if (e.target.id === "amt") amt = e.target.value.replace(/\D/g, ""); });
document.addEventListener("keydown", (e) => { if (e.key !== "Enter") return; if (e.target.id === "amt") F.dmg({ id: open }); if (e.target.dataset?.init) e.target.blur(); });
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.id === "type") type = t.value;
  if (t.dataset.init) { const n = parseInt(t.value, 10); await act((us) => { us.find((u) => u.id === t.dataset.init).init = Number.isFinite(n) && n > 0 ? n : null; }); }
  if (t.dataset.s) { const v = t.value === "true" ? true : t.value === "false" ? false : t.value; S[t.dataset.s] = v; await setSettings({ [t.dataset.s]: v }); }
  if (t.id === "pfile" && t.files[0]) { try { const p = await importParty(await t.files[0].text()); toast(`${p.name} is ready to load.`); } catch (x) { toast(x.message); } await loadParties(); }
  if (t.id === "file") {
    for (const f of [...t.files]) { toast(`Reading ${f.name}…`); try { const r = await importFile(f); toast(`${r.name}: ${r.monsters} monsters, ${r.spells} spells and ${r.items} items loaded.`); OBR.broadcast.sendMessage(CHANNEL, { type: "books" }, { destination: "LOCAL" }); } catch (x) { toast(x.message); break; } }
    await loadLib();
  }
});

OBR.onReady(async () => {
  role = await OBR.player.getRole(); me = OBR.player.id; S = await getSettings();
  followTheme(); answerFor("tracker");
  pop.setup({ units: () => units, dice });
  const read = async () => { ready = await OBR.scene.isReady(); if (ready) { units = unitsFrom(await OBR.scene.items.getItems(isToken)); battle = await getBattle(); } draw(); if (pop.isOpen()) pop.draw(); };
  OBR.scene.onReadyChange(read);
  OBR.scene.items.onChange((items) => { units = unitsFrom(items); draw(); if (pop.isOpen()) pop.draw(); });
  OBR.scene.onMetadataChange((m) => { battle = m[BATTLE_KEY] || { on: false, round: 1, turn: null }; draw(); });
  OBR.room.onMetadataChange(async () => { S = await getSettings(); draw(); });
  OBR.player.onChange((p) => { if (p.role !== role) { role = p.role; draw(); } });
  OBR.broadcast.onMessage(CHANNEL, ({ data }) => { if (data?.type === "log" || data?.type === "undo") draw(); });
  let was = null; try { was = JSON.parse(sessionStorage.getItem(KEEP)); } catch { /* fresh */ }
  if (was && role === "GM") { open = was.open; F.tab({ v: was.tab }); }
  await read();
  if (was) main.scrollTop = was.y;
  if (role === "GM") library().then(draw);
  await dice.start(); diceOk = dice.ready;
});
export { DDB_LINK };
