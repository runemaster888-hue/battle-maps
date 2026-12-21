// Battle Tokens popover in Owlbear: token library, placing tokens, and
// placing a whole encounter at the markers a Battle Maps map put in the scene.

import OBR from "@owlbear-rodeo/sdk";
import * as tlib from "./library.js";
import * as assets from "../assets/library.js";
import { ALLEGIANCE, SIZES } from "./catalog.js";
import { toForgeTemplate } from "./forge.js";
import { normalizeToken } from "./spec.js";
import { resolveLibrary } from "./rules.js";
import { startSync } from "./sync.js";
import { drawToken, uploadTokens, pickExisting, pickMany, unlinked, placeAtView, encounterMarkers, placeEncounter, syncStats, TOKEN_KEY } from "./obr.js";

const MODAL_ID = "io.github.runemaster888-hue.battle-tokens/editor";
const HIDE_KEY = "battle-tokens:hide-enemies";
const $ = (s) => document.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};

let busy = false;

function status(msg, kind = "", action = null) {
  const el = $("#status");
  el.className = "status " + kind;
  el.hidden = !msg;
  el.querySelector("p").textContent = msg || "";
  const a = el.querySelector(".act");
  a.innerHTML = "";
  if (action) a.append(h("button", { class: "primary", onclick: action[1] }, action[0]));
}

async function run(label, fn) {
  if (busy) return;
  busy = true;
  document.body.classList.add("busy");
  if (label) status(label);
  try { await fn(); }
  catch (e) { console.error(e); status(e?.message || String(e), "err"); }
  finally { busy = false; document.body.classList.remove("busy"); }
}

const hideEnemies = () => { try { return localStorage.getItem(HIDE_KEY) !== "0"; } catch { return true; } };

// ---- linking art: every token needs an image in the GM's Owlbear library before it can be
// placed. The GM picks one they already have, or uploads this token's picture and then picks
// it. Nothing uploads by itself. What's waiting is saved, so it survives the popover closing
// while an Owlbear dialog is open.
const LINK_KEY = "battle-tokens:link-wait";
const readWait = () => { try { return JSON.parse(localStorage.getItem(LINK_KEY) || "null"); } catch { return null; } };
const saveWait = (w) => { try { if (w) localStorage.setItem(LINK_KEY, JSON.stringify(w)); else localStorage.removeItem(LINK_KEY); } catch {} renderLink(); };

// action: { kind: "encounter" } | { kind: "add", id, count }
function needArt(tokens, action) {
  const missing = unlinked(tokens);
  if (!missing.length) return false;
  saveWait({ ids: missing.map((t) => t.id), uploaded: [], action });
  status("");
  return true;
}

async function finishIfReady() {
  const w = readWait();
  if (!w) return;
  const tokens = w.ids.map((id) => tlib.getToken(id)).filter(Boolean);
  if (unlinked(tokens).length) return renderLink();
  saveWait(null);
  if (w.action?.kind === "encounter") await doPlaceAll();
  else if (w.action?.kind === "add") await doAddOne(w.action.id, w.action.count);
  else status("Art linked.", "ok");
}

async function uploadFor(tokens) {
  const w = readWait() || { ids: tokens.map((t) => t.id), uploaded: [], action: null };
  try {
    await uploadTokens(tokens, (m) => status(m));
  } catch (e) {
    if (e.code !== "assets") throw e;
    const st = assets.status();
    status(`${e.message} Point Battle Tokens at your asset folder once; the pictures are remembered here after that.`, "warn",
      [st.canReconnect ? "Reconnect asset folder" : "Choose asset folder", () => run("Reading your folder…", async () => {
        if (st.canReconnect) await assets.reconnect(); else await assets.chooseFolder((m) => status(m));
        renderLink();
      })]);
    return;
  }
  w.uploaded = [...new Set([...(w.uploaded || []), ...tokens.map((t) => t.id)])];
  saveWait(w);
  status(tokens.length > 1 ? "Once Owlbear's upload finishes, pick each picture below (the picker opens on its name)." : "Once Owlbear's upload finishes, click Pick to link it.", "ok");
}

async function pickFor(t) {
  status(`Pick the picture for ${t.name} in Owlbear's image picker.`);
  const ok = await pickExisting(t);
  if (!ok) { status(`Nothing picked for ${t.name}.`, "warn"); return renderLink(); }
  status(`${t.name} linked.`, "ok");
  renderList();
  await finishIfReady();
}

async function pickAll() {
  const w = readWait();
  const waiting = unlinked((w?.uploaded || []).map((id) => tlib.getToken(id)).filter(Boolean));
  const linked = await pickMany(waiting);
  status(linked.length ? `Linked ${linked.length} of ${waiting.length}.` : "None of the picked pictures matched these tokens.", linked.length ? "ok" : "warn");
  await finishIfReady();
}

function renderLink() {
  const box = $("#link");
  if (!box) return;
  const w = readWait();
  box.innerHTML = "";
  const tokens = (w?.ids || []).map((id) => tlib.getToken(id)).filter(Boolean);
  const missing = unlinked(tokens);
  box.hidden = !missing.length;
  if (!missing.length) return;
  const up = new Set(w.uploaded || []);
  const what = w.action?.kind === "encounter" ? "place the encounter" : w.action?.kind === "add" ? "add it" : "place them";
  box.append(
    h("b", {}, `Owlbear art needed to ${what}`),
    h("p", { class: "help" }, "Pick art you already have in Owlbear, or upload this token's picture and then pick it. Each token only needs this once."),
    ...missing.map((t) => h("div", { class: "link-row" },
      h("span", { class: "link-name", title: t.name }, t.name),
      h("button", { class: up.has(t.id) ? "primary" : "", title: up.has(t.id) ? "Open Owlbear's picker on the picture you just uploaded" : "Choose any image already in your Owlbear library", onclick: () => run("", () => pickFor(t)) }, up.has(t.id) ? "Pick uploaded" : "Pick from Owlbear"),
      up.has(t.id) ? null : h("button", { title: "Upload this token's picture to your Owlbear images", onclick: () => run("Uploading…", () => uploadFor([t])) }, "Upload"))),
    h("div", { class: "actions" },
      missing.filter((t) => !up.has(t.id)).length > 1 ? h("button", { onclick: () => run("Uploading…", () => uploadFor(missing.filter((t) => !up.has(t.id)))) }, "Upload all") : null,
      missing.filter((t) => up.has(t.id)).length > 1 ? h("button", { class: "primary", title: "Tick all of them in Owlbear's picker; each is matched to its token", onclick: () => run("Tick the uploaded pictures in Owlbear's image picker.", pickAll) }, "Pick all uploaded") : null,
      h("button", { onclick: () => { saveWait(null); status(""); } }, "Cancel")));
}

async function doAddOne(id, count) {
  const t = tlib.getToken(id);
  const n = await placeAtView(t, count, { hideEnemies: hideEnemies() });
  status(`Added ${n} × ${t.name} in the middle of your view${hideEnemies() && t.allegiance === "enemy" ? " (hidden)" : ""}.`, "ok");
}
async function addOne(id, count) {
  const t = tlib.getToken(id);
  if (needArt([t], { kind: "add", id, count })) return;
  await doAddOne(id, count);
}

async function encounterTokens() {
  const markers = await encounterMarkers();
  const ids = [...new Set(markers.map((m) => m.token))];
  const byId = {};
  for (const id of ids) { const t = tlib.getToken(id); if (t) byId[id] = t; }
  return { markers, byId, missing: ids.filter((id) => !byId[id]) };
}
async function doPlaceAll() {
  const { markers, byId, missing } = await encounterTokens();
  const n = await placeEncounter(markers, byId, { hideEnemies: hideEnemies() });
  status(`Placed ${n} token(s) at ${markers.length} marker(s).${missing.length ? ` Skipped unknown: ${missing.join(", ")}.` : ""}${hideEnemies() ? " Enemies are hidden until you reveal them." : ""}`, missing.length ? "warn" : "ok");
}
async function placeAll() {
  const { byId, missing } = await encounterTokens();
  const tokens = Object.values(byId);
  if (!tokens.length) throw new Error(missing.length ? `This map's markers name tokens that aren't in your library: ${missing.join(", ")}. Import the map (or its tokens) first.` : "No encounter markers with tokens in this scene.");
  if (needArt(tokens, { kind: "encounter" })) return;
  await doPlaceAll();
}

function openEditor(id, preset) {
  const url = new URL("editor.html", location.href);
  if (id) url.searchParams.set("token", id);
  else url.searchParams.set("new", preset || "1");
  OBR.modal.open({ id: MODAL_ID, url: url.href, fullScreen: true });
}

function importText(text) {
  const { pack, warnings, images } = tlib.parseTokenText(text);
  const { added, kept } = tlib.importTokens(pack.tokens, { images });
  fillMonsters().then(renderList);
  status(`Added ${added.length} token(s)${kept.length ? `; ${kept.length} already in your library (kept yours)` : ""}.${warnings.length ? ` ${warnings[0]}` : ""}`, warnings.length ? "warn" : "ok");
  renderList();
}

// Tokens that name an SRD/open-book monster get their sheet filled on first sight
async function fillMonsters() {
  const r = await resolveLibrary(tlib, normalizeToken);
  if (r.resolved || r.missing.length) renderList();
  if (r.missing.length) status(`Couldn't find these monsters in the rules: ${r.missing.join(", ")}.`, "warn");
  return r;
}

let encGen = 0;
async function renderEncounter() {
  const box = $("#enc");
  if (!box) return;
  const gen = ++encGen;
  let markers = [], placed = 0;
  const counts = {};
  try {
    if (await OBR.scene.isReady()) {
      markers = await encounterMarkers();
      for (const m of markers) counts[m.token] = (counts[m.token] || 0) + (m.count || 1);
      if (markers.length) placed = (await OBR.scene.items.getItems((it) => counts[it.metadata?.[TOKEN_KEY]?.id] != null)).length;
    }
  } catch {}
  if (gen !== encGen) return; // a newer refresh is on its way
  box.innerHTML = "";
  box.hidden = !markers.length;
  if (!markers.length) return;
  box.append(h("b", {}, "Encounter on this map"),
    h("div", { class: "enc-list" }, Object.entries(counts).map(([id, n]) => {
      const t = tlib.getToken(id);
      const linked = t && tlib.getOwlbearImage(t);
      return h("span", { class: t ? (linked ? "" : "nolink") : "missing", title: t ? (linked ? "Owlbear art linked" : "No Owlbear art linked yet") : "Not in your token library" }, `${t?.name || id} ×${n}${t && !linked ? " ·" : ""}`);
    })),
    ...(placed ? [h("p", { class: "enc-note" }, `${placed} of these are already in the scene.`)] : []),
    h("div", { class: "actions" }, h("button", { class: placed ? "" : "primary", onclick: () => run("Placing encounter…", placeAll) }, `${placed ? "Place again" : "Place"} at ${markers.length} marker${markers.length > 1 ? "s" : ""}`)));
}

// On a computer without the asset folder (or the GM's own picture), show the linked Owlbear art
const picOf = (e) => e.thumb || ((e.pic || e.token.art === "asset") && tlib.getOwlbearImage(e)?.image.url) || "";

const thumbing = new Set();
let thumbLine = Promise.resolve();
function queueThumb(t) {
  const key = `${t.id}:${tlib.renderHash(t)}`;
  if (thumbing.has(key)) return;
  thumbing.add(key);
  // one at a time, with a breath between, so a whole library arriving doesn't freeze Owlbear
  thumbLine = thumbLine.then(() => new Promise((r) => setTimeout(r, 10))).then(() => drawToken(t, { px: 96 })).then((c) => tlib.saveThumb(t, c.toDataURL("image/png"))).catch(() => {});
}

function saveFile() {
  const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(tlib.exportLibrary(), null, 2)], { type: "application/json" })), download: "battle-tokens.json" });
  document.body.append(a); a.click(); a.remove();
}

// What the sync is doing, and which tokens another computer couldn't place yet
let synced = null, syncError = null;
function renderSync() {
  const box = $("#sync");
  if (!box) return;
  box.innerHTML = "";
  const missing = unlinked(tlib.listTokens().map((e) => normalizeToken(e.token)));
  box.classList.toggle("bad", !!syncError);
  box.append(h("p", {}, syncError ? `Couldn't store the library in this scene (${syncError.message || syncError}). Use Save file here and Import file on the other computer.`
    : synced ? `Library stored in this scene ✓ Open the scene on your other computer to get all ${synced.tokens} token${synced.tokens === 1 ? "" : "s"} there.`
    : "Open a scene to share your library with your other computers."));
  if (missing.length) box.append(h("p", { class: "todo" }, `${missing.length} token${missing.length === 1 ? " has" : "s have"} no Owlbear art yet. Link art on the computer you prep on.`),
    h("button", { onclick: () => { needArt(missing, null); $("#link").scrollIntoView(); } }, "Link art now"));
  box.hidden = !tlib.listTokens().length && !syncError;
}

// "Clear all" with a confirm step in place (no browser dialogs inside Owlbear) and an undo after
let confirmClear = false;
function clearAll() {
  const n = tlib.listTokens().length;
  const old = tlib.clearTokens();
  confirmClear = false;
  renderList(); renderEncounter(); renderLink();
  status(`Cleared ${n} token${n === 1 ? "" : "s"}. Tokens already in your scenes stay, and so do pictures in Owlbear's image library.`, "ok", ["Undo", () => { tlib.restoreTokens(old); status(`Restored ${n} token${n === 1 ? "" : "s"}.`, "ok"); }]);
}

function renderList() {
  const box = $("#list");
  box.innerHTML = "";
  const q = ($("#search")?.value || "").toLowerCase();
  const all = tlib.listTokens();
  const list = all.filter((e) => !q || e.name.toLowerCase().includes(q));
  if (all.length) box.append(confirmClear
    ? h("div", { class: "libhead confirm" },
      h("span", {}, `Delete all ${all.length} token${all.length === 1 ? "" : "s"} from your library, on all your computers?`),
      h("button", { class: "danger", onclick: clearAll }, "Clear all"),
      h("button", { onclick: () => { confirmClear = false; renderList(); } }, "Cancel"))
    : h("div", { class: "libhead" },
      h("span", {}, `${all.length} token${all.length === 1 ? "" : "s"}`),
      h("button", { title: "Save the whole library, with its Owlbear art links, as one file (Import file reads it back)", onclick: saveFile }, "Save file"),
      h("button", { class: "danger", title: "Delete every token in your library (tokens already in scenes stay)", onclick: () => { confirmClear = true; renderList(); } }, "Clear all")));
  else confirmClear = false;
  if (!list.length) {
    box.append(h("p", { class: "empty" }, q ? "No tokens match." : "No tokens yet. Make one, or import the tokens Claude wrote with your guide."));
    return;
  }
  for (const e of list) {
    const t = normalizeToken(e.token);
    const countIn = h("input", { type: "number", min: 1, max: 30, value: t.count, class: "count", title: "How many" });
    const more = h("div", { class: "more", hidden: true },
      h("button", { onclick: async () => { const c = await drawToken(t, { px: 512 }); const a = h("a", { href: c.toDataURL("image/png"), download: `${t.id}.png` }); document.body.append(a); a.click(); a.remove(); } }, "Download PNG"),
      h("button", { title: "Link this token to a different image from your Owlbear library", onclick: () => run("", () => pickFor(t)) }, "Pick Owlbear art"),
      h("button", { title: "Upload this token's current picture, then pick it", onclick: () => run("Uploading…", async () => { saveWait({ ids: [t.id], uploaded: [], action: null }); tlib.forgetOwlbearImage(t); await uploadFor([t]); }) }, "Upload picture again"),
      tlib.getOwlbearImage(t) ? h("button", { title: "Forget the linked Owlbear image", onclick: () => { tlib.forgetOwlbearImage(t); renderList(); renderEncounter(); status(`${t.name} unlinked.`, "ok"); } }, "Unlink art") : null,
      h("button", { title: "Put this token's current Forge sheet onto copies already in the scene (their current HP stays)", onclick: () => run("Updating…", async () => { const n = await syncStats(t); status(n ? `Updated the sheet on ${n} ${t.name} token(s) in this scene; current HP kept.` : `No ${t.name} tokens in this scene.`, "ok"); }) }, "Update sheets in scene"),
      h("button", { title: "Forge unit JSON (Forge's import format)", onclick: async () => { const text = JSON.stringify(toForgeTemplate(t), null, 2); try { await navigator.clipboard.writeText(text); status(`Forge JSON for ${t.name} copied.`, "ok"); } catch { const a = h("a", { href: URL.createObjectURL(new Blob([text], { type: "application/json" })), download: `${t.id}.forge.json` }); document.body.append(a); a.click(); a.remove(); status(`Saved ${t.id}.forge.json (the clipboard was blocked).`, "ok"); } } }, "Copy Forge JSON"),
      h("button", { class: "danger", onclick: () => { if (confirm(`Delete “${t.name}” from your token library?`)) { tlib.deleteToken(t.id); renderList(); } } }, "Delete"));
    const s = t.stats;
    box.append(h("div", { class: "card", "data-id": t.id },
      h("div", { class: "row" },
        picOf(e) ? h("img", { src: picOf(e), alt: "" }) : (queueThumb(t), h("div", { class: "nothumb" })),
        h("div", { class: "meta" },
          h("b", { title: t.name }, t.name),
          h("small", { class: "art" }, !tlib.getOwlbearImage(t) ? "No Owlbear art linked yet" : tlib.artChanged(t) ? "Owlbear art linked · look changed since (⋯ to upload again)" : "Owlbear art linked ✓"),
          h("small", {}, h("span", { style: `color:${ALLEGIANCE[t.allegiance].ring}` }, ALLEGIANCE[t.allegiance].label), ` · ${SIZES[t.size].label}${s.cr != null ? ` · CR ${s.cr}` : ""}${s.hp != null ? ` · HP ${s.hp}` : ""}${s.ac != null ? ` · AC ${s.ac}` : ""}${Object.values(t.lists).reduce((n, l) => n + l.length, 0) ? ` · ${Object.values(t.lists).reduce((n, l) => n + l.length, 0)} actions/traits` : ""}`))),
      h("div", { class: "actions" },
        h("button", { class: "primary", title: "Place in the middle of your view", onclick: () => run("Adding…", () => addOne(t.id, Math.max(1, Math.min(30, +countIn.value || 1)))) }, "Add"),
        countIn,
        h("button", { onclick: () => openEditor(t.id) }, "Edit"),
        h("button", { class: "icon", title: "More", onclick: () => { more.hidden = !more.hidden; } }, "⋯")),
      more));
  }
}

function buildUi() {
  const file = h("input", { type: "file", accept: ".json,application/json,text/plain", hidden: true, onchange: async (ev) => {
    const f = ev.target.files[0];
    ev.target.value = "";
    if (f) try { importText(await f.text()); } catch (err) { status(err.message, "err"); }
  } });
  const ta = h("textarea", { rows: 5, placeholder: "Paste tokens from Claude, a battle map with tokens, or Forge unit JSON…" });
  const paste = h("div", { class: "paste", hidden: true }, ta,
    h("div", { class: "actions" },
      h("button", { class: "primary", onclick: () => { try { importText(ta.value); ta.value = ""; paste.hidden = true; } catch (err) { status(err.message, "err"); } } }, "Import"),
      h("button", { onclick: () => { paste.hidden = true; } }, "Cancel")));
  document.body.append(
    h("header", {}, h("h1", {}, "Battle Tokens"),
      h("div", { class: "actions" },
        h("button", { class: "primary", onclick: () => openEditor(null) }, "New token"),
        h("button", { onclick: () => { paste.hidden = !paste.hidden; if (!paste.hidden) ta.focus(); } }, "Paste JSON"),
        h("button", { onclick: () => file.click() }, "Import file"))),
    file, paste,
    h("div", { id: "status", class: "status", hidden: true }, h("p", {}), h("div", { class: "act" })),
    h("div", { id: "link", class: "link", hidden: true }),
    h("div", { id: "enc", class: "enc", hidden: true }),
    h("label", { class: "toggle", title: "Enemies arrive invisible to players; reveal them from Owlbear's context menu" },
      h("input", { type: "checkbox", checked: hideEnemies(), onchange: (e) => { try { localStorage.setItem(HIDE_KEY, e.target.checked ? "1" : "0"); } catch {} } }), "Place enemies hidden"),
    h("div", { id: "sync", class: "sync", hidden: true }),
    h("input", { id: "search", placeholder: "Search tokens", oninput: renderList }),
    h("div", { id: "list" }),
    h("footer", {}, "Each token needs Owlbear art once: pick an image you already have in Owlbear, or upload the token's picture and then pick it. After that, placing is instant. Every token arrives as a Forge! unit with its full sheet: stats, senses, traits and actions."));
}

OBR.onReady(async () => {
  buildUi();
  if ((await OBR.player.getRole()) !== "GM") {
    document.body.innerHTML = "";
    document.body.append(h("p", { class: "empty" }, "Battle Tokens is for the GM."));
    return;
  }
  renderList();
  fillMonsters();
  let refresh = 0;
  tlib.onTokensChange((thumbId) => {
    if (thumbId) { // just this card's picture
      const e = tlib.listTokens().find((x) => x.id === thumbId), slot = document.querySelector(`.card[data-id="${thumbId}"] .nothumb`);
      if (e?.thumb && slot) slot.replaceWith(h("img", { src: e.thumb, alt: "" }));
      return;
    }
    clearTimeout(refresh);
    refresh = setTimeout(() => { renderList(); renderEncounter(); renderLink(); renderSync(); }, 80);
  });
  renderSync();
  startSync((r, e) => {
    synced = r; syncError = e;
    renderSync();
    if (r?.added) { status(`Added ${r.added} token${r.added === 1 ? "" : "s"} from your other computer.`, "ok"); fillMonsters(); }
  });
  renderLink();
  renderEncounter();
  let t = 0;
  OBR.scene.items.onChange(() => { clearTimeout(t); t = setTimeout(renderEncounter, 300); });
  OBR.scene.onReadyChange(() => renderEncounter());
});
