// Battle Tokens popover in Owlbear: token library, placing tokens, and
// placing a whole encounter at the markers a Battle Maps map put in the scene.

import OBR from "@owlbear-rodeo/sdk";
import * as tlib from "./library.js";
import * as assets from "../assets/library.js";
import { ALLEGIANCE, SIZES } from "./catalog.js";
import { toForgeTemplate } from "./forge.js";
import { drawToken, uploadTokens, pickUploaded, needsUpload, placeAtView, encounterMarkers, placeEncounter, syncStats, TOKEN_KEY } from "./obr.js";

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
let pending = null; // { tokens, then } waiting for the GM to finish Owlbear's upload dialog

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
  status(label);
  try { await fn(); }
  catch (e) { console.error(e); status(e?.message || String(e), "err"); }
  finally { busy = false; document.body.classList.remove("busy"); }
}

const hideEnemies = () => { try { return localStorage.getItem(HIDE_KEY) !== "0"; } catch { return true; } };

// Upload whatever isn't in Owlbear yet, have the GM pick it once, then carry on
async function withImages(tokens, then) {
  const missing = needsUpload(tokens);
  if (!missing.length) return then();
  status(`Uploading ${missing.length} token picture(s): choose a folder in Owlbear's dialog.`);
  let done;
  try { done = await uploadTokens(missing, (m) => status(m)); }
  catch (e) {
    if (e.code !== "assets") throw e;
    const st = assets.status();
    status(`${e.message} Point Battle Tokens at your asset folder once; the pictures are remembered here after that.`, "warn",
      [st.canReconnect ? "Reconnect asset folder" : "Choose asset folder", () => run("Reading your folder…", async () => {
        if (st.canReconnect) await assets.reconnect(); else await assets.chooseFolder((m) => status(m));
        await withImages(tokens, then);
      })]);
    return;
  }
  pending = { tokens: missing, then };
  if (done) return pick();
  status("When Owlbear has finished uploading, pick the new token picture(s) so they can be reused.", "warn", ["Pick uploaded tokens", () => run("Opening Owlbear's picker…", pick)]);
}
async function pick() {
  const { tokens, then } = pending || {};
  if (!tokens) return;
  const names = tokens.map((t) => t.name).join(", ");
  status(`In the picker, select: ${names}.`);
  await pickUploaded(tokens);
  const still = needsUpload(tokens);
  if (still.length) {
    status(`Still need: ${still.map((t) => t.name).join(", ")}. Open the picker again and select them (they're in your Owlbear images under those names).`, "warn", ["Pick again", () => run("Opening Owlbear's picker…", pick)]);
    return;
  }
  pending = null;
  await then();
}

async function addOne(id, count) {
  const t = tlib.getToken(id);
  await withImages([t], async () => {
    const n = await placeAtView(t, count, { hideEnemies: hideEnemies() });
    status(`Added ${n} × ${t.name} in the middle of your view${hideEnemies() && t.allegiance === "enemy" ? " (hidden)" : ""}.`, "ok");
  });
}

async function placeAll() {
  const markers = await encounterMarkers();
  const ids = [...new Set(markers.map((m) => m.token))];
  const byId = {};
  for (const id of ids) { const t = tlib.getToken(id); if (t) byId[id] = t; }
  const missing = ids.filter((id) => !byId[id]);
  const tokens = Object.values(byId);
  if (!tokens.length) throw new Error(missing.length ? `This map's markers name tokens that aren't in your library: ${missing.join(", ")}. Import the map (or its tokens) first.` : "No encounter markers with tokens in this scene.");
  await withImages(tokens, async () => {
    const n = await placeEncounter(markers, byId, { hideEnemies: hideEnemies() });
    status(`Placed ${n} token(s) at ${markers.length} marker(s).${missing.length ? ` Skipped unknown: ${missing.join(", ")}.` : ""}${hideEnemies() ? " Enemies are hidden until you reveal them." : ""}`, missing.length ? "warn" : "ok");
  });
}

function openEditor(id, preset) {
  const url = new URL("editor.html", location.href);
  if (id) url.searchParams.set("token", id);
  else url.searchParams.set("new", preset || "1");
  OBR.modal.open({ id: MODAL_ID, url: url.href, fullScreen: true });
}

function importText(text) {
  const { pack, warnings } = tlib.parseTokenText(text);
  const { added, kept } = tlib.importTokens(pack.tokens);
  for (const id of added) { const t = tlib.getToken(id); drawToken(t, { px: 96 }).then((c) => tlib.saveToken(t, c.toDataURL("image/png"))).catch(() => {}); }
  status(`Added ${added.length} token(s)${kept.length ? `; ${kept.length} already in your library (kept yours)` : ""}.${warnings.length ? ` ${warnings[0]}` : ""}`, warnings.length ? "warn" : "ok");
  renderList();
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
      return h("span", { class: t ? "" : "missing", title: t ? "" : "Not in your token library" }, `${t?.name || id} ×${n}`);
    })),
    placed ? h("p", { class: "enc-note" }, `${placed} of these are already in the scene.`) : null,
    h("div", { class: "actions" }, h("button", { class: placed ? "" : "primary", onclick: () => run("Placing encounter…", placeAll) }, `${placed ? "Place again" : "Place"} at ${markers.length} marker${markers.length > 1 ? "s" : ""}`)));
}

const thumbing = new Set();
function queueThumb(t) {
  if (thumbing.has(t.id)) return;
  thumbing.add(t.id);
  drawToken(t, { px: 96 }).then((c) => tlib.saveToken(t, c.toDataURL("image/png"))).catch(() => {});
}

function renderList() {
  const box = $("#list");
  box.innerHTML = "";
  const q = ($("#search")?.value || "").toLowerCase();
  const list = tlib.listTokens().filter((e) => !q || e.name.toLowerCase().includes(q));
  if (!list.length) {
    box.append(h("p", { class: "empty" }, q ? "No tokens match." : "No tokens yet. Make one, or import the tokens Claude wrote with your guide."));
    return;
  }
  for (const e of list) {
    const t = tlib.getToken(e.id);
    if (!t) continue;
    const countIn = h("input", { type: "number", min: 1, max: 30, value: t.count, class: "count", title: "How many" });
    const more = h("div", { class: "more", hidden: true },
      h("button", { onclick: async () => { const c = await drawToken(t, { px: 512 }); const a = h("a", { href: c.toDataURL("image/png"), download: `${t.id}.png` }); document.body.append(a); a.click(); a.remove(); } }, "Download PNG"),
      h("button", { title: "Upload the picture to Owlbear again (after editing it outside the editor, or if it was deleted)", onclick: () => { tlib.forgetOwlbearImage(t); status(`${t.name} will be uploaded again next time you add it.`, "ok"); } }, "Re-upload picture"),
      h("button", { title: "Put this token's current Forge sheet onto copies already in the scene (their current HP stays)", onclick: () => run("Updating…", async () => { const n = await syncStats(t); status(n ? `Updated the sheet on ${n} ${t.name} token(s) in this scene; current HP kept.` : `No ${t.name} tokens in this scene.`, "ok"); }) }, "Update sheets in scene"),
      h("button", { title: "Forge unit JSON (Forge's import format)", onclick: async () => { const text = JSON.stringify(toForgeTemplate(t), null, 2); try { await navigator.clipboard.writeText(text); status(`Forge JSON for ${t.name} copied.`, "ok"); } catch { const a = h("a", { href: URL.createObjectURL(new Blob([text], { type: "application/json" })), download: `${t.id}.forge.json` }); document.body.append(a); a.click(); a.remove(); status(`Saved ${t.id}.forge.json (the clipboard was blocked).`, "ok"); } } }, "Copy Forge JSON"),
      h("button", { class: "danger", onclick: () => { if (confirm(`Delete “${t.name}” from your token library?`)) { tlib.deleteToken(t.id); renderList(); } } }, "Delete"));
    const s = t.stats;
    box.append(h("div", { class: "card" },
      h("div", { class: "row" },
        e.thumb ? h("img", { src: e.thumb, alt: "" }) : (queueThumb(t), h("div", { class: "nothumb" })),
        h("div", { class: "meta" },
          h("b", { title: t.name }, t.name),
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
    h("div", { id: "enc", class: "enc", hidden: true }),
    h("label", { class: "toggle", title: "Enemies arrive invisible to players; reveal them from Owlbear's context menu" },
      h("input", { type: "checkbox", checked: hideEnemies(), onchange: (e) => { try { localStorage.setItem(HIDE_KEY, e.target.checked ? "1" : "0"); } catch {} } }), "Place enemies hidden"),
    h("input", { id: "search", placeholder: "Search tokens", oninput: renderList }),
    h("div", { id: "list" }),
    h("footer", {}, "Each token's picture is uploaded to your Owlbear images the first time you add it; Owlbear asks for a folder, then you pick it once. After that it's instant. Every token arrives as a Forge! unit with its full sheet: stats, senses, traits and actions."));
}

OBR.onReady(async () => {
  buildUi();
  if ((await OBR.player.getRole()) !== "GM") {
    document.body.innerHTML = "";
    document.body.append(h("p", { class: "empty" }, "Battle Tokens is for the GM."));
    return;
  }
  renderList();
  tlib.onTokensChange(() => { renderList(); renderEncounter(); });
  renderEncounter();
  let t = 0;
  OBR.scene.items.onChange(() => { clearTimeout(t); t = setTimeout(renderEncounter, 300); });
  OBR.scene.onReadyChange(() => renderEncounter());
});
