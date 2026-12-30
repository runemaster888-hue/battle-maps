// Owlbear Rodeo action popover: map library, import, and scene creation.

import OBR from "@owlbear-rodeo/sdk";
import * as lib from "../library.js";
import * as tlib from "../tokens/library.js";
import { normalizeToken } from "../tokens/spec.js";
import { resolveLibrary } from "../tokens/rules.js";
const importTokens = tlib.importTokens;
import * as assets from "../assets/library.js";
import { createScene, uploadMapImage, addToSelectedMap, removeMapItems, browserEnv, downloadUvtt, getFogSystem, setFogSystem, FOG_SYSTEMS, getAnimationsOn, setAnimationsOn, getAreaKeysOn, setAreaKeysOn, getAutoLight, setAutoLight, lightTorches, putOutTorches } from "./import.js";
import { lootList } from "./loot.js";
import { lootSection } from "./lootui.js";
import { renderMap } from "../render.js";
import { lintMap } from "../geometry.js";

const MODAL_ID = "io.github.runemaster888-hue.battle-maps/editor";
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

function status(msg, p = null, kind = "", actions = []) {
  const el = $("#status");
  el.className = "status " + kind;
  el.hidden = !msg;
  el.querySelector("p").textContent = msg || "";
  el.querySelector(".bar").style.width = p == null ? "0" : `${Math.round(p * 100)}%`;
  const act = el.querySelector(".act");
  act.innerHTML = "";
  for (const [label, fn, cls] of actions) act.append(h("button", { class: cls || "", onclick: fn }, label));
}

// Maps can use pictures from the GM's own asset folder (read in this browser only).
// Load them before rendering; if some aren't here, offer to connect the folder.
async function withAssets(id, label, action) {
  const map = lib.getMap(id);
  const refs = assets.refsOf(map);
  if (refs.length) {
    status("Loading pictures from your asset folder…", 0.02);
    const missing = await assets.loadForMap(refs);
    if (missing.length) {
      const st = assets.status();
      status(`${missing.length} picture(s) this map uses aren't loaded in Owlbear yet (${missing.slice(0, 2).join(", ")}${missing.length > 2 ? "…" : ""}). Point Battle Maps at your asset folder once and they're remembered here.`, null, "warn", [
        [st.canReconnect ? "Reconnect asset folder" : "Choose asset folder", async () => {
          status("Reading your folder…", 0.05);
          if (st.canReconnect) await assets.reconnect(); else await assets.chooseFolder((m) => status(m, 0.1));
          withAssets(id, label, action);
        }, "primary"],
        ["Make it without them", () => run(label, (p) => action(lib.getMap(id), p))],
      ]);
      return;
    }
  }
  run(label, (p) => action(lib.getMap(id), p));
}

async function run(label, fn) {
  if (busy) return;
  busy = true;
  document.body.classList.add("busy");
  status(label, 0.02);
  try {
    await fn((msg, p) => status(msg, p));
  } catch (e) {
    console.error(e);
    status(e?.message || String(e), 1, "err");
  } finally {
    busy = false;
    document.body.classList.remove("busy");
  }
}

function openEditor(mapId) {
  const url = new URL("editor.html", location.href);
  if (mapId) url.searchParams.set("map", mapId);
  else url.searchParams.set("new", "1");
  OBR.modal.open({ id: MODAL_ID, url: url.href, fullScreen: true });
}

function importText(text) {
  const { map, warnings } = lib.parseMapText(text);
  const existing = lib.getMap(map.id);
  if (existing && JSON.stringify(existing) !== JSON.stringify(map)) map.id = lib.uniqueId(map.id);
  lib.saveMap(map);
  makeThumb(map);
  const { added, kept } = importTokens(map.tokens);
  resolveLibrary(tlib, normalizeToken).catch(() => {});
  const issues = lintMap(map);
  const n = warnings.length + issues.length;
  const tok = added.length || kept.length ? ` ${added.length} token(s) added to Battle Tokens${kept.length ? `, ${kept.length} already there (kept yours)` : ""}.` : "";
  status(`Imported “${map.title}”${n ? ` with ${n} warning(s): ${[...warnings, ...issues].slice(0, 2).join("; ")}` : ""}.${tok}`, null, n ? "warn" : "ok");
  renderList();
}

async function makeThumb(map) {
  try {
    const ppc = Math.max(4, Math.floor(200 / Math.max(map.width, map.height)));
    await assets.loadForMap(assets.refsOf(map));
    const c = await renderMap(map, browserEnv, { ppc, placeholders: false });
    const t = document.createElement("canvas");
    const k = 168 / Math.max(c.width, c.height);
    t.width = Math.round(c.width * k); t.height = Math.round(c.height * k);
    t.getContext("2d").drawImage(c, 0, 0, t.width, t.height);
    lib.saveMap(map, t.toDataURL("image/jpeg", 0.75));
  } catch (e) { console.warn("thumbnail failed", e); }
}

// "Clear all" with a confirm step in place (no browser dialogs inside Owlbear) and an undo after
let confirmClear = false;
function clearAll() {
  const n = lib.listMaps().length;
  const old = lib.clearMaps();
  confirmClear = false;
  renderList();
  status(`Cleared ${n} saved map${n === 1 ? "" : "s"}. Scenes you already made in Owlbear are untouched.`, null, "ok", [
    ["Undo", () => { lib.restoreMaps(old); status(`Restored ${n} map${n === 1 ? "" : "s"}.`, null, "ok"); }],
  ]);
}

function renderList() {
  const box = $("#list");
  box.innerHTML = "";
  const maps = lib.listMaps();
  if (!maps.length) {
    confirmClear = false;
    box.append(h("p", { class: "empty" }, "No maps yet. Import one from Claude, or open the editor to make one."));
    return;
  }
  box.append(confirmClear
    ? h("div", { class: "libhead confirm" },
      h("span", {}, `Delete all ${maps.length} saved map${maps.length === 1 ? "" : "s"} from this browser?`),
      h("button", { class: "danger", onclick: clearAll }, "Clear all"),
      h("button", { onclick: () => { confirmClear = false; renderList(); } }, "Cancel"))
    : h("div", { class: "libhead" },
      h("span", {}, `${maps.length} saved map${maps.length === 1 ? "" : "s"}`),
      h("button", { class: "danger", title: "Delete every map saved in this browser (scenes already in Owlbear stay)", onclick: () => { confirmClear = true; renderList(); } }, "Clear all")));
  for (const e of maps) {
    const more = h("div", { class: "more", hidden: true },
      h("button", { title: "Universal VTT file for Smoke & Spectre's Import (makes real torchlights)", onclick: () => withAssets(e.id, "Building .dd2vtt…", downloadUvtt) }, "Download .dd2vtt"),
      h("button", { onclick: () => withAssets(e.id, "Uploading image…", uploadMapImage) }, "Upload image only"),
      h("button", { onclick: () => run("Removing…", async (p) => { const n = await removeMapItems(e.id); p(n ? `Removed ${n} walls, lights and notes from this scene.` : "Nothing from this map in this scene.", 1); }) }, "Remove walls from scene"),
      h("button", { onclick: () => { const m = lib.getMap(e.id); const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(m, null, 2)], { type: "application/json" })), download: `${m.id}.json` }); document.body.append(a); a.click(); a.remove(); } }, "Download JSON"),
      h("button", { class: "danger", onclick: () => { if (confirm(`Delete “${e.title}” from this browser?`)) { lib.deleteMap(e.id); renderList(); } } }, "Delete"));
    box.append(h("div", { class: "card" },
      h("div", { class: "row" },
        e.thumb ? h("img", { src: e.thumb, alt: "" }) : h("div", { class: "nothumb" }, "no preview"),
        h("div", { class: "meta" }, h("b", { title: e.title }, e.title), h("small", {}, `${e.width}×${e.height} squares`))),
      h("div", { class: "actions" },
        h("button", { class: "primary", title: "Render the map and save it as a new Owlbear scene with walls, doors and lights", onclick: () => withAssets(e.id, "Creating scene…", createScene) }, "New scene"),
        h("button", { title: "Select the map image in the current scene first", onclick: () => run("Adding walls…", (p) => addToSelectedMap(lib.getMap(e.id), p)) }, "Walls → selected map"),
        h("button", { onclick: () => openEditor(e.id) }, "Edit"),
        h("button", { class: "icon", title: "More", onclick: () => { more.hidden = !more.hidden; } }, "⋯")),
      more));
  }
}

function buildUi() {
  const file = h("input", { type: "file", accept: ".json,application/json,text/plain", hidden: true, onchange: async (ev) => {
    const f = ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    try { importText(await f.text()); } catch (err) { status(err.message, 1, "err"); }
  } });
  const ta = h("textarea", { rows: 5, placeholder: "Paste the map JSON from Claude here…" });
  const paste = h("div", { class: "paste", hidden: true }, ta,
    h("div", { class: "actions" },
      h("button", { class: "primary", onclick: () => { try { importText(ta.value); ta.value = ""; paste.hidden = true; } catch (err) { status(err.message, 1, "err"); } } }, "Import"),
      h("button", { onclick: () => { paste.hidden = true; } }, "Cancel")));
  document.body.append(
    h("header", {}, h("h1", {}, "Battle Maps"),
      h("div", { class: "actions" },
        h("button", { class: "primary", onclick: () => openEditor(null) }, "New map"),
        h("button", { onclick: () => { paste.hidden = !paste.hidden; if (!paste.hidden) ta.focus(); } }, "Paste JSON"),
        h("button", { onclick: () => file.click() }, "Import file"))),
    file, paste,
    h("div", { class: "fogsys" }, h("span", {}, "Fog extension"),
      ...Object.entries(FOG_SYSTEMS).map(([k, label]) => h("button", { "data-fog": k, class: getFogSystem() === k ? "on" : "", onclick: () => { setFogSystem(k); updateFog(); } }, label))),
    h("div", { class: "fogsys torches", id: "torches" }, h("span", {}, "Torches"),
      h("button", { title: "Copies one torchlight you made by hand to every light marker in this scene, each with its own range. Select several markers first to light only those. Markers with “decorative” in their name are skipped.", onclick: () => run("Lighting torches…", lightTorches) }, "Light all torches"),
      h("button", { title: "Turns the light markers back into plain markers. Select several first to put out only those.", onclick: () => run("Putting out torches…", putOutTorches) }, "Put out"),
      h("label", { title: "Once one torchlight has been copied, maps you add later arrive with their torches lit" },
        h("input", { type: "checkbox", id: "autoLight", checked: getAutoLight(), onchange: (e) => setAutoLight(e.target.checked) }), "Light new maps")),
    h("label", { class: "animtoggle", title: "Flickering flames, shimmering water, crawling lava and pulsing crystals for everyone in the room" },
      h("input", { type: "checkbox", id: "animOn", onchange: (e) => setAnimationsOn(e.target.checked) }), "Animated overlays"),
    h("label", { class: "animtoggle", title: "Off: the guide's area keys (A1, A2…) stay in the map file and editor but don't come into Owlbear" },
      h("input", { type: "checkbox", checked: getAreaKeysOn(), onchange: (e) => setAreaKeysOn(e.target.checked) }), "Area key labels in scenes"),
    h("div", { id: "status", class: "status", hidden: true }, h("div", { class: "bar" }), h("p", {}), h("div", { class: "act" })),
    h("div", { id: "loot" }),
    h("div", { id: "list" }),
    h("footer", { id: "foot" }));
  updateFog();
}

function updateFog() {
  const fog = getFogSystem();
  document.querySelectorAll(".fogsys button").forEach((b) => b.classList.toggle("on", b.dataset.fog === fog));
  $("#torches").hidden = fog !== "smoke";
  const foot = $("#foot");
  foot.innerHTML = "";
  if (fog === "smoke") foot.append("Walls, doors and windows come in as ", h("b", {}, "Smoke & Spectre"), " vision lines. Lights come in as hidden markers. The first time, right-click one and choose Create Torchlight, then press Light all torches; after that, new maps arrive lit. Markers and hazards are hidden, so only the GM sees them; area keys stay out of the scene unless switched on above.");
  else foot.append("Walls, doors and lights need Owlbear's ", h("b", {}, "Dynamic Fog"), " extension. Markers and hazards come in hidden, so only the GM sees them; area keys stay out of the scene unless switched on above.");
}

// Loot in the open scene, kept up to date as things are ticked off or creatures move and fall
let lootWas = "";
function renderLoot(items) {
  const list = lootList(items), now = JSON.stringify(list);
  if (now === lootWas) return;
  lootWas = now;
  $("#loot").replaceChildren(...(list.length ? [lootSection(list, { fail: (e) => status(e?.message || String(e), 1, "err") })] : []));
}
async function watchLoot() {
  const read = async (ready) => renderLoot(ready ? await OBR.scene.items.getItems() : []);
  OBR.scene.onReadyChange(read);
  OBR.scene.items.onChange(renderLoot);
  await read(await OBR.scene.isReady());
}

OBR.onReady(async () => {
  buildUi();
  const role = await OBR.player.getRole();
  if (role !== "GM") {
    document.body.innerHTML = "";
    document.body.append(h("p", { class: "empty" }, "Battle Maps is for the GM."));
    return;
  }
  renderList();
  lib.onLibraryChange(renderList);
  watchLoot().catch((e) => console.error("[battle-maps] loot", e));
  $("#animOn").checked = await getAnimationsOn();
});
