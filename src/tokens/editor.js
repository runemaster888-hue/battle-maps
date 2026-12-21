// Battle Tokens editor: make enemy and NPC tokens (generated art or your own
// picture), keep them in a library, export PNGs, and drop them into Owlbear.

import OBR from "@owlbear-rodeo/sdk";
import { ALLEGIANCE, SIZES, BODIES, CHOICES, LOOK_FIELDS, PALETTES, PRESETS } from "./catalog.js";
import { normalizeToken, normalizePack, newToken, randomize } from "./spec.js";
import * as tlib from "./library.js";
import { assetPicture, drawToken, loadImage, placeAtView, uploadTokens, pickExisting, unlinked } from "./obr.js";
import { toForgeTemplate } from "./forge.js";
import { monsterToken, monsterSheet, lookFor, resolveLibrary } from "./rules.js";
import { monsterBrowser, entryBrowser, creditsDialog } from "./rulesui.js";
import * as assets from "../assets/library.js";
import { slugify } from "../spec.js";

const $ = (s, el = document) => el.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "style") el.style.cssText = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const MODAL_ID = "io.github.runemaster888-hue.battle-tokens/editor";

const LABELS = {
  skin: "Skin", hair: "Hair colour", hairStyle: "Hair", beard: "Beard", eyes: "Eyes", ears: "Ears", horns: "Horns", tusks: "Tusks",
  headgear: "Headgear", armor: "Armour", outfit: "Clothes", trim: "Trim", cloak: "Cloak", weapon: "Weapon", offhand: "Off hand", expression: "Expression",
  bone: "Bone", beastType: "Animal", fur: "Fur", pattern: "Pattern", scales: "Scales", wings: "Wings", belly: "Belly", hornColor: "Horns",
  body: "Colour", element: "Element", feathers: "Feathers", beak: "Beak", bg: "Background",
};
const COLOR_FIELDS = new Set(["skin", "hair", "eyes", "outfit", "trim", "cloak", "bone", "fur", "scales", "wings", "belly", "hornColor", "body", "feathers", "beak", "bg"]);
const nice = (s) => String(s).replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

const S = { token: null, dirty: false, inObr: false, drag: null, renderGen: 0 };

// ---------------------------------------------------------------- helpers

function toast(msg, kind = "", action = null) {
  const t = h("div", { class: "toast " + kind }, msg);
  if (action) t.append(" ", h("button", { class: "toast-act", onclick: () => { action[1](); t.remove(); } }, action[0]));
  $("#toasts").append(t);
  if (action) { setTimeout(() => t.classList.add("out"), 10000); setTimeout(() => t.remove(), 10600); return; }
  setTimeout(() => t.classList.add("out"), kind === "error" ? 6000 : 3200);
  setTimeout(() => t.remove(), kind === "error" ? 6600 : 3800);
}
function dialog(title, body, buttons) {
  const bg = h("div", { class: "dlg-bg" });
  const close = () => bg.remove();
  bg.append(h("div", { class: "dlg" }, h("h2", {}, title), body,
    h("div", { class: "dlg-btns" }, buttons.map(([label, fn, cls]) => h("button", { class: cls || "", onclick: async () => { if ((await fn?.()) !== false) close(); } }, label)))));
  bg.addEventListener("mousedown", (e) => { if (e.target === bg) close(); });
  document.body.append(bg);
  return close;
}
const field = (label, input, hint) => h("label", { class: "field" }, h("span", {}, label), input, hint ? h("small", {}, hint) : null);
const seg = (options, value, onPick) => h("div", { class: "seg" }, options.map(([v, l]) => h("button", { class: v === value ? "on" : "", onclick: () => onPick(v) }, l)));
function selectEl(options, value, onChange) {
  const s = h("select", { onchange: (e) => onChange(e.target.value) });
  for (const [v, l] of options) s.append(h("option", { value: v, selected: v === value }, l));
  return s;
}
function download(blobOrUrl, name) {
  const url = typeof blobOrUrl === "string" ? blobOrUrl : URL.createObjectURL(blobOrUrl);
  const a = h("a", { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  if (typeof blobOrUrl !== "string") setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------------------------------------------------------------- editing

function edit(fn, { panels = false } = {}) {
  fn(S.token);
  S.token = normalizeToken(S.token);
  S.dirty = true;
  S.placeholder = false;
  if (panels) renderInspector();
  refreshTop();
  schedulePreview();
  scheduleSave();
}

let saveTimer = 0;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 400);
}
async function save() {
  clearTimeout(saveTimer);
  const t = S.token;
  if (!t || S.placeholder) return; // the blank token shown after "Clear all" isn't saved until you change it
  let thumb = null;
  // without the asset folder here, keep the thumbnail we have rather than the stand-in look
  try { if (t.art !== "asset" || (await assetPicture(t).catch(() => null))) thumb = (await drawToken(t, { px: 96 })).toDataURL("image/png"); } catch {}
  tlib.saveToken(t, thumb);
  try { localStorage.setItem("battle-tokens:last", t.id); } catch {}
  S.dirty = false;
}

function load(token, { placeholder = false } = {}) {
  S.token = normalizeToken(token);
  S.placeholder = placeholder;
  renderInspector();
  refreshTop();
  renderLibrary();
  schedulePreview(0);
}

function rename(name) {
  const old = S.token.id;
  const fresh = slugify(name || "token");
  edit((t) => { t.name = name || "Creature"; });
  // keep ids readable for new, untouched tokens; once placed on a map the id stays put
  if (fresh !== old && !S.token.placed) {
    const id = tlib.uniqueTokenId(fresh);
    tlib.renameToken(old, id);
    S.token.id = id;
    scheduleSave();
  }
}

// ---------------------------------------------------------------- preview

let previewTimer = 0;
function schedulePreview(ms = 60) {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(drawPreview, ms);
}
async function drawPreview() {
  const gen = ++S.renderGen;
  const t = S.token;
  if (!t) return;
  let c;
  try { c = await drawToken(t, { px: 512 }); } catch (e) { toast(e.message, "error"); return; }
  if (gen !== S.renderGen) return;
  const big = $("#big"), bx = big.getContext("2d");
  bx.clearRect(0, 0, big.width, big.height);
  bx.drawImage(c, 0, 0, big.width, big.height);
  // at the table: on a grid, at the token's size
  const tab = $("#table"), tx = tab.getContext("2d"), cell = 40;
  tx.fillStyle = "#57514b"; tx.fillRect(0, 0, tab.width, tab.height);
  tx.strokeStyle = "rgba(0,0,0,0.35)"; tx.lineWidth = 1;
  for (let x = 0.5; x < tab.width; x += cell) { tx.beginPath(); tx.moveTo(x, 0); tx.lineTo(x, tab.height); tx.stroke(); }
  for (let y = 0.5; y < tab.height; y += cell) { tx.beginPath(); tx.moveTo(0, y); tx.lineTo(tab.width, y); tx.stroke(); }
  const sq = SIZES[t.size].squares, s = sq * cell;
  const n = Math.min(t.count, 6);
  for (let i = 0; i < n; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.5 + cell + col * Math.max(s, cell), y = 0.5 + cell + row * Math.max(s, cell);
    if (n > 1) {
      const nc = await drawToken(t, { px: 256, number: i + 1 });
      if (gen !== S.renderGen) return;
      tx.drawImage(nc, x, y, s, s);
    } else tx.drawImage(c, x, y, s, s);
  }
  $("#tablecap").textContent = `${SIZES[t.size].label}: ${sq < 1 ? "half a square" : `${sq}×${sq} square${sq > 1 ? "s" : ""}`}${t.count > 1 ? ` · ${t.count} in a group` : ""}`;
}

// own picture: drag to move, wheel to zoom
function bindPan() {
  const big = $("#big");
  big.addEventListener("pointerdown", (e) => {
    if (S.token?.art !== "image") return;
    big.setPointerCapture(e.pointerId);
    S.drag = { x: e.clientX, y: e.clientY, ix: S.token.image.x, iy: S.token.image.y };
  });
  big.addEventListener("pointermove", (e) => {
    if (!S.drag) return;
    const r = big.getBoundingClientRect();
    const dx = (e.clientX - S.drag.x) / r.width, dy = (e.clientY - S.drag.y) / r.height;
    S.token.image.x = Math.max(-1, Math.min(1, S.drag.ix + dx));
    S.token.image.y = Math.max(-1, Math.min(1, S.drag.iy + dy));
    schedulePreview(0);
  });
  const end = () => { if (S.drag) { S.drag = null; edit(() => {}, { panels: true }); } };
  big.addEventListener("pointerup", end);
  big.addEventListener("pointercancel", end);
  big.addEventListener("wheel", (e) => {
    if (S.token?.art !== "image") return;
    e.preventDefault();
    edit((t) => { t.image.zoom = Math.max(0.2, Math.min(5, t.image.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); });
  }, { passive: false });
}

async function choosePicture(file) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, 768 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    let data = c.toDataURL("image/webp", 0.9);
    if (!data.startsWith("data:image/webp")) data = c.toDataURL("image/png");
    edit((t) => { t.art = "image"; t.image = { data, x: 0, y: 0, zoom: 1 }; }, { panels: true });
  } catch (e) { toast(e.message, "error"); }
  finally { URL.revokeObjectURL(url); }
}

// ---------------------------------------------------------------- panels

const thumbOf = (e) => e.thumb || ((e.pic || e.token.art === "asset") && tlib.getOwlbearImage(e)?.image.url) || "";
function renderLibrary() {
  const box = $("#lib");
  box.innerHTML = "";
  const q = ($("#libsearch")?.value || "").toLowerCase();
  const list = tlib.listTokens().filter((e) => !q || e.name.toLowerCase().includes(q));
  if (!list.length) box.append(h("p", { class: "help" }, q ? "No tokens match." : "No tokens yet."));
  for (const e of list) {
    box.append(h("button", { class: "tok" + (S.token?.id === e.id ? " on" : ""), title: e.name, onclick: async () => { await save(); load(tlib.getToken(e.id)); } },
      thumbOf(e) ? h("img", { src: thumbOf(e), alt: "" }) : h("span", { class: "nothumb" }),
      h("span", { class: "tok-name" }, e.name),
      h("small", { style: `color:${ALLEGIANCE[e.allegiance]?.ring || "#999"}` }, ALLEGIANCE[e.allegiance]?.label || "")));
  }
}

// Clear the whole library: confirm, then start a fresh unsaved token; undo from the toast
function clearAllDialog() {
  const n = tlib.listTokens().length;
  if (!n) { toast("Your token library is already empty."); return; }
  dialog("Clear all tokens", h("p", {}, `Delete all ${n} token${n === 1 ? "" : "s"} from your library, on all your computers? Tokens already in your Owlbear scenes stay, and pictures you uploaded stay in Owlbear's image library.`), [
    ["Cancel"],
    ["Clear all", () => {
      const prev = S.placeholder ? null : S.token?.id;
      const old = tlib.clearTokens();
      clearTimeout(saveTimer);
      load(newToken("cultist"), { placeholder: true });
      S.dirty = false;
      renderLibrary();
      toast(`Cleared ${n} token${n === 1 ? "" : "s"}.`, "", ["Undo", () => { tlib.restoreTokens(old); renderLibrary(); if (S.placeholder) { const back = (prev && tlib.getToken(prev)) || (tlib.listTokens()[0] && tlib.getToken(tlib.listTokens()[0].id)); if (back) load(back); } toast(`Restored ${n} token${n === 1 ? "" : "s"}.`); }]);
    }, "danger"],
  ]);
}

function lookFields(t) {
  const L = t.look;
  const out = [];
  for (const k of LOOK_FIELDS[t.body] || []) {
    if (k === "bg" && !t.background) continue;
    if (k === "tusks") { out.push(h("label", { class: "check" }, h("input", { type: "checkbox", checked: !!L.tusks, onchange: (e) => edit((x) => { x.look.tusks = e.target.checked; }) }), "Tusks")); continue; }
    if (COLOR_FIELDS.has(k)) {
      const pal = PALETTES[k] || [];
      out.push(h("div", { class: "field" }, h("span", {}, LABELS[k] || nice(k)),
        h("div", { class: "pal" },
          ...pal.map((c) => c
            ? h("button", { class: "sw" + (L[k] === c ? " on" : ""), style: `background:${c}`, title: c, onclick: () => edit((x) => { x.look[k] = c; }, { panels: true }) })
            : h("button", { class: "sw none" + (!L[k] ? " on" : ""), title: "None", onclick: () => edit((x) => { x.look[k] = ""; }, { panels: true }) }, "∅")),
          h("input", { type: "color", value: /^#[0-9a-f]{6}$/i.test(L[k]) ? L[k] : "#000000", title: "Any colour", onchange: (e) => edit((x) => { x.look[k] = e.target.value; }, { panels: true }) }))));
      continue;
    }
    if (CHOICES[k]) out.push(field(LABELS[k] || nice(k), selectEl(CHOICES[k].map((c) => [c, nice(c)]), L[k], (v) => edit((x) => { x.look[k] = v; }))));
  }
  return out;
}


function numIn(key, label, attrs = {}) {
  return field(label, h("input", { type: "number", value: S.token.stats[key] ?? "", ...attrs, onchange: (e) => edit((t) => { const v = e.target.value.trim(); if (v === "") delete t.stats[key]; else t.stats[key] = +v; }) }));
}
function textIn(key, label, placeholder = "") {
  return field(label, h("input", { value: S.token.info[key] ?? "", placeholder, onchange: (e) => edit((t) => { const v = e.target.value.trim(); if (v) t.info[key] = v; else delete t.info[key]; }) }));
}
const LIST_LABELS = { traits: "Traits", actions: "Actions", bonusActions: "Bonus actions", reactions: "Reactions", legendary: "Legendary actions", spells: "Spells", inventory: "Inventory" };
function listEditor(key) {
  const list = S.token.lists[key] || [];
  const set = (fn) => edit((t) => { const l = t.lists[key] ? [...t.lists[key]] : []; fn(l); if (l.length) t.lists[key] = l; else delete t.lists[key]; }, { panels: true });
  return h("div", { class: "list-ed" },
    h("div", { class: "list-head" }, h("b", {}, LIST_LABELS[key]), h("small", {}, list.length ? `${list.length}` : ""), h("span", { class: "spacer" }),
      h("button", { class: "mini", title: `Pick ${LIST_LABELS[key].toLowerCase()} from the SRD and other open books`, onclick: () => entryBrowser({ list: key, onAdd: (entries) => { set((l) => l.push(...entries)); toast(`Added ${entries.length} to ${LIST_LABELS[key]}.`); } }) }, "+ From rules"),
      h("button", { class: "mini", onclick: () => set((l) => l.push({ name: "New entry", description: "" })) }, "+ Add")),
    list.map((e, i) => h("div", { class: "entry" },
      h("div", { class: "entry-top" },
        h("input", { value: e.name, placeholder: "Name", onchange: (ev) => set((l) => { l[i] = { ...l[i], name: ev.target.value }; }) }),
        key === "inventory" ? h("label", { class: "check mini", title: "In use" }, h("input", { type: "checkbox", checked: !!e.inUse, onchange: (ev) => set((l) => { l[i] = { ...l[i], inUse: ev.target.checked }; }) }), "in use") : null,
        h("button", { class: "mini danger", title: "Remove", onclick: () => set((l) => l.splice(i, 1)) }, "✕")),
      h("textarea", { rows: 2, placeholder: "e.g. Melee Attack: [1d20+5] to hit, reach 5 ft. Hit: [2d6+3] slashing.", onchange: (ev) => set((l) => { l[i] = { ...l[i], description: ev.target.value }; }) }, e.description || ""))));
}
function sheetFields(t) {
  const filled = (keys, src) => keys.filter((k) => src[k] != null && src[k] !== "").length;
  const nLists = Object.values(t.lists).reduce((n, l) => n + l.length, 0);
  return h("div", { class: "sheet" },
    h("div", { class: "row4" }, numIn("hp", "HP", { min: 0 }), numIn("maxHp", "Max HP", { min: 0 }), numIn("ac", "AC", { min: 0 }),
      field("CR", h("input", { value: t.stats.cr ?? "", placeholder: "1/2", onchange: (e) => edit((x) => { const v = e.target.value.trim(); if (v) x.stats.cr = v; else delete x.stats.cr; }) }))),
    h("div", { class: "row6" }, ...["str", "dex", "con", "int", "wis", "cha"].map((a) => numIn(a, a.toUpperCase(), { min: 1, max: 30 }))),
    h("div", { class: "row5" }, numIn("speed", "Walk", { min: 0, step: 5 }), numIn("fly", "Fly", { min: 0, step: 5 }), numIn("swim", "Swim", { min: 0, step: 5 }), numIn("climb", "Climb", { min: 0, step: 5 }), numIn("burrow", "Burrow", { min: 0, step: 5 })),
    h("details", {}, h("summary", {}, `Saves, level, proficiency, temp HP${filled(["strSave", "dexSave", "conSave", "intSave", "wisSave", "chaSave", "level", "prof", "tempHp"], t.stats) ? " ●" : ""}`),
      h("div", { class: "row6" }, ...["str", "dex", "con", "int", "wis", "cha"].map((a) => numIn(`${a}Save`, `${a.toUpperCase()} sv`))),
      h("div", { class: "row3" }, numIn("level", "Level", { min: 0 }), numIn("prof", "Prof.", { min: 0 }), numIn("tempHp", "Temp HP", { min: 0 })),
      textIn("savingThrows", "Saving throws (text)", "Dex +4, Wis +2")),
    h("details", {}, h("summary", {}, `Type, senses, languages, defences${filled(Object.keys(t.info), t.info) ? " ●" : ""}`),
      h("div", { class: "row2" }, textIn("species", "Type", "Humanoid (cultist)"), textIn("alignment", "Alignment", "Neutral Evil")),
      textIn("size", "Size (if not the token size)", SIZES[t.size].label),
      textIn("senses", "Senses", "Darkvision 60 ft., Passive Perception 12"),
      textIn("languages", "Languages", "Common, Abyssal"),
      textIn("skills", "Skills", "Deception +4, Religion +2"),
      textIn("resistance", "Resistant to"), textIn("immunity", "Immune to"), textIn("vulnerable", "Vulnerable to"), textIn("conditionImmunity", "Condition immunities")),
    h("details", { open: nLists > 0 }, h("summary", {}, `Traits, actions, reactions, spells${nLists ? ` (${nLists})` : ""}`),
      ...Object.keys(LIST_LABELS).map(listEditor)));
}

function pasteForgeDialog() {
  const ta = h("textarea", { rows: 12, class: "paste", placeholder: "Paste Forge unit JSON (the object with com.battle-system.forge/… keys)" });
  dialog("Fill sheet from Forge JSON", h("div", {}, h("p", { class: "help" }, "Replaces this token's stats, details and actions. The look stays as it is."), ta), [
    ["Cancel"],
    ["Fill sheet", () => {
      try {
        const { pack } = tlib.parseTokenText(ta.value);
        const f = pack.tokens[0];
        if (!f) throw new Error("No Forge unit found in that text.");
        edit((t) => { t.stats = f.stats; t.info = f.info; t.lists = f.lists; if (f.size) t.size = f.size; }, { panels: true });
        if (f.name && f.name !== "Creature" && f.name !== S.token.name) { rename(f.name); renderInspector(); }
        toast("Sheet filled from Forge JSON.");
      } catch (e) { toast(e.message, "error"); return false; }
    }, "primary"],
  ]);
  setTimeout(() => ta.focus(), 30);
}

async function copyForge() {
  const text = JSON.stringify(toForgeTemplate(S.token), null, 2);
  try { await navigator.clipboard.writeText(text); toast("Forge JSON copied."); }
  catch {
    const ta = h("textarea", { rows: 14, class: "paste", readonly: true }, text);
    dialog("Forge unit JSON", ta, [["Done"]]);
    setTimeout(() => ta.select(), 30);
  }
}

function renderInspector() {
  const box = $("#insp");
  box.innerHTML = "";
  const t = S.token;
  if (!t) return;
  const gen = t.art !== "image";
  const parts = [
    h("h3", {}, "Token"),
    field("Name", h("input", { value: t.name, onchange: (e) => rename(e.target.value.trim()) })),
    field("Starting point", selectEl([["", "Custom"], ...Object.entries(PRESETS).map(([k, p]) => [k, p.label])], t.preset, (v) => {
      if (!v) return edit((x) => { x.preset = ""; }, { panels: true });
      const p = PRESETS[v];
      edit((x) => { x.preset = v; x.body = p.body; x.size = p.size || "medium"; x.allegiance = p.allegiance; x.look = { ...normalizeToken({ preset: v }).look, bg: x.look.bg }; x.stats = { ...p.stats, maxHp: p.stats.hp }; }, { panels: true });
      if (/^creature$|^token$/i.test(t.name) || Object.values(PRESETS).some((q) => q.label === t.name)) { rename(p.label); renderInspector(); }
    }), "Sets the look and stats; tweak anything after."),
    field("Side", seg(Object.entries(ALLEGIANCE).map(([k, a]) => [k, a.label]), t.allegiance, (v) => edit((x) => { x.allegiance = v; }, { panels: true })), "Colours the ring, when it has one."),
    h("div", { class: "row2" },
      field("Size", selectEl(Object.entries(SIZES).map(([k, s]) => [k, s.label]), t.size, (v) => edit((x) => { x.size = v; }))),
      field("How many", h("input", { type: "number", min: 1, max: 30, value: t.count, onchange: (e) => edit((x) => { x.count = +e.target.value || 1; }) }))),

    h("h3", {}, "Art"),
    field("Picture", seg([["generated", "Generated"], ["image", "My picture"], ["asset", "My assets"]], t.art, (v) => {
      if (v === "image" && !t.image?.data) return $("#pic").click();
      if (v === "asset" && !t.asset) return assetDialog();
      edit((x) => { x.art = v; }, { panels: true });
    })),
    t.art === "asset" ? h("div", { class: "asset-row" },
      h("span", { class: "asset-name", title: t.asset }, t.asset),
      h("button", { onclick: assetDialog }, "Change…"),
      h("p", { class: "help" }, assets.entry(t.asset)?.url
        ? `Built-in picture: ${(assets.status().credits.find((c) => c.name === assets.entry(t.asset).pack) || {}).credit || assets.entry(t.asset).pack}. Works without a folder.`
        : "From your asset folder (read on this computer only). Where the folder isn't connected, the generated look below stands in.")) : null,
    t.art === "generated" ? field("Style", seg([["topdown", "Top-down"], ["portrait", "Portrait"]], t.style, (v) => edit((x) => { x.style = v; }, { panels: true }))) : null,
    t.art === "image" ? h("div", {},
      h("div", { class: "btns" }, h("button", { onclick: () => $("#pic").click() }, "Choose another picture"), h("button", { onclick: () => edit((x) => { x.image.x = 0; x.image.y = 0; x.image.zoom = 1; }, { panels: true }) }, "Reset framing")),
      field("Zoom", h("input", { type: "range", min: 0.2, max: 5, step: 0.01, value: t.image.zoom, oninput: (e) => edit((x) => { x.image.zoom = +e.target.value; }) })),
      h("p", { class: "help" }, "Drag the big preview to move the picture; scroll on it to zoom.")) : null,
    field("Ring", seg([["none", "None"], ["metal", "Metal"], ["simple", "Flat"]], t.ring, (v) => edit((x) => { x.ring = v; }, { panels: true }))),
    h("label", { class: "check" }, h("input", { type: "checkbox", checked: t.background, onchange: (e) => edit((x) => { x.background = e.target.checked; }, { panels: true }) }), "Background disc"),
    h("button", { class: "linkish", title: "Give every token in your library this ring and background setting", onclick: () => {
      const all = tlib.listTokens();
      if (!confirm(`Set ring “${t.ring}” and background ${t.background ? "on" : "off"} on all ${all.length} tokens?`)) return;
      for (const e of all) { const x = tlib.getToken(e.id); if (!x) continue; x.ring = t.ring; x.background = t.background; tlib.saveToken(normalizeToken(x), null); }
      for (const e of tlib.listTokens()) { const x = tlib.getToken(e.id); drawToken(x, { px: 96 }).then((c) => tlib.saveThumb(x, c.toDataURL("image/png"))).catch(() => {}); }
      toast(`Updated ${all.length} tokens.`); renderLibrary();
    } }, "Apply ring and background to all tokens"),
    t.ring !== "none" ? h("div", { class: "row-color" },
      field("Ring colour", h("input", { type: "color", value: t.ringColor || ALLEGIANCE[t.allegiance].ring, onchange: (e) => edit((x) => { x.ringColor = e.target.value; }, { panels: true }) })),
      t.ringColor ? h("button", { onclick: () => edit((x) => { x.ringColor = ""; }, { panels: true }) }, "Use side colour") : null) : null,

    t.art !== "image" ? h("div", {},
      h("div", { class: "insp-head" }, h("h3", {}, t.art === "asset" ? "Stand-in look" : "Look"), h("button", { title: "New colours and details, same kind of creature", onclick: () => { S.token = randomize(S.token); edit(() => {}, { panels: true }); } }, "🎲 Randomise")),
      field("Body", selectEl(Object.entries(BODIES), t.body, (v) => edit((x) => { x.body = v; }, { panels: true }))),
      ...lookFields(t)) : null,

    h("div", { class: "insp-head" }, h("h3", {}, "Forge! sheet"),
      h("div", { class: "btns" },
        h("button", { title: "Fill this sheet from an SRD or open-book monster", onclick: () => openMonsters({ fill: true }) }, "Monster…"),
        h("button", { title: "Fill this token's sheet from Forge unit JSON (e.g. from Forge's AI template)", onclick: pasteForgeDialog }, "Paste"),
        h("button", { title: "Forge unit JSON for this token (Forge's import format)", onclick: copyForge }, "Copy"))),
    h("p", { class: "help" }, "Goes onto every copy placed in Owlbear, in Forge's own fields, so each token arrives as a ready unit. Dice like [1d20+5] or [2d6+3] in descriptions become rolls in Forge."),
    t.monster ? h("p", { class: "help from-monster" }, `Stat block: ${t.monster}${t.book ? ` (${t.book})` : ""} · `, h("a", { href: "#", onclick: (e) => { e.preventDefault(); creditsDialog(); } }, "credits")) : null,
    sheetFields(t),
    field("Notes", h("textarea", { rows: 3, placeholder: "Attacks, tactics, where it comes from in the guide…", onchange: (e) => edit((x) => { x.notes = e.target.value; }) }, t.notes || "")),

    h("div", { class: "btns danger-zone" },
      h("button", { onclick: () => { const c = clone(S.token); c.id = tlib.uniqueTokenId(c.id); c.name = `${c.name} copy`; load(c); save().then(renderLibrary); } }, "Duplicate"),
      h("button", { class: "danger", onclick: () => { if (!confirm(`Delete “${t.name}”?`)) return; tlib.deleteToken(t.id); const next = tlib.listTokens()[0]; load(next ? tlib.getToken(next.id) : newToken("bandit")); } }, "Delete"))];
  for (const p of parts) if (p) box.append(p);
}

function refreshTop() {
  $("#title").textContent = S.token?.name || "";
}

// ---------------------------------------------------------------- dialogs

const STYLE_KEY = "battle-tokens:new-style";
const newStyle = () => { try { return localStorage.getItem(STYLE_KEY) === "portrait" ? "portrait" : "topdown"; } catch { return "topdown"; } };
function newDialog() {
  const grid = h("div", { class: "presets" });
  let close;
  const fill = () => {
    grid.innerHTML = "";
    for (const [k, p] of Object.entries(PRESETS)) {
      const b = h("button", { class: "preset", onclick: async () => { await save(); const t = normalizeToken({ ...newToken(k), style: newStyle() }); t.id = tlib.uniqueTokenId(t.id); load(t); await save(); renderLibrary(); close(); } },
        h("canvas", { width: 72, height: 72 }), h("span", {}, p.label));
      grid.append(b);
      drawToken(normalizeToken({ preset: k, seed: 7, style: newStyle() }), { px: 128 }).then((c) => b.querySelector("canvas").getContext("2d").drawImage(c, 0, 0, 72, 72));
    }
  };
  const styleBox = h("div", { class: "field" });
  const drawStyle = () => { styleBox.innerHTML = ""; styleBox.append(h("span", {}, "Style"), seg([["topdown", "Top-down"], ["portrait", "Portrait"]], newStyle(), (v) => { try { localStorage.setItem(STYLE_KEY, v); } catch {} drawStyle(); fill(); })); };
  drawStyle(); fill();
  close = dialog("New token", h("div", {},
    h("div", { class: "from-monster-row" }, h("button", { class: "primary", onclick: () => { close(); openMonsters({ fill: false }); } }, "From a monster…"),
      h("span", { class: "help" }, "SRD 5.2, SRD 5.1 and open books like Tome of Beasts: stats, actions and a matching look.")),
    h("p", { class: "help" }, "Or pick something close; you can change everything after."), styleBox, grid), [["Cancel"]]);
}

// Start a token from a monster, or fill the current token's sheet from one
function openMonsters({ fill }) {
  monsterBrowser({
    fill,
    drawThumb: async (m) => { const c = await drawToken(normalizeToken({ ...monsterToken(m), style: newStyle(), seed: 7 }), { px: 192 }); c.className = "rules-thumb"; return c; },
    onNew: async (m) => {
      await save();
      const t = normalizeToken({ ...monsterToken(m), style: newStyle(), seed: Math.floor(Math.random() * 1e5) });
      t.id = tlib.uniqueTokenId(t.id);
      load(t);
      await save();
      renderLibrary();
      toast(`Made ${m.name} from ${m.bookName || m.book}.`);
    },
    onFill: (m, { look }) => {
      const generic = /^(creature|token)$/i.test(S.token.name) || Object.values(PRESETS).some((q) => q.label === S.token.name);
      edit((x) => {
        const sh = monsterSheet(m);
        x.stats = sh.stats; x.info = sh.info; x.lists = sh.lists;
        if (!x.notes) x.notes = sh.notes;
        x.monster = m.name; x.book = m.book; x.pending = null;
        if (look) { const l = lookFor(m); x.size = sh.size; x.preset = l.preset; x.body = ""; x.look = { ...l.look }; }
      }, { panels: true });
      if (generic) { rename(m.name); renderInspector(); }
      toast(`Sheet filled from ${m.name}.`);
    },
  });
}

function importDialog() {
  const ta = h("textarea", { rows: 10, class: "paste", placeholder: "Paste a token or token pack (battletokens/1) from Claude, a whole battle map that has tokens, or Forge unit JSON (one unit or a list)…" });
  const file = h("input", { type: "file", accept: ".json,application/json,text/plain", style: "display:none", onchange: async (e) => { const f = e.target.files[0]; if (f) { ta.value = await f.text(); } } });
  dialog("Import tokens", h("div", {}, ta, file, h("label", { class: "check" }, h("input", { type: "checkbox", id: "replace" }), "Replace tokens that already exist with the same id")), [
    ["Choose file…", () => { file.click(); return false; }],
    ["Cancel"],
    ["Import", () => {
      try {
        const { pack, warnings, images } = tlib.parseTokenText(ta.value);
        const { added, kept } = tlib.importTokens(pack.tokens, { replace: $("#replace").checked, images });
        renderLibrary();
        if (added.length) load(tlib.getToken(added[0]));
        toast(`Added ${added.length} token(s)${kept.length ? `, kept your ${kept.length} existing` : ""}${warnings.length ? ` · ${warnings[0]}` : ""}`, warnings.length ? "warn" : "");
        fillMonsters().then(() => {
          for (const id of added) { const x = tlib.getToken(id); if (x) drawToken(x, { px: 96 }).then((c) => tlib.saveThumb(x, c.toDataURL("image/png"))).catch(() => {}); }
        });
      } catch (e) { toast(e.message, "error"); return false; }
    }, "primary"],
  ]);
}

// Pick a token picture from the asset folder (names searched locally; nothing uploaded)
async function assetDialog() {
  await assets.init();
  const body = h("div", { class: "asset-pick" });
  let close;
  const draw = () => {
    body.innerHTML = "";
    const st = assets.status();
    if (!st.indexed || !st.connected) {
      body.append(h("p", { class: "help" }, st.indexed ? `“${st.root}” (${st.indexed.toLocaleString()} images) is remembered; ${st.canReconnect ? "reconnect" : "choose"} it to browse.` : `Point Battle Tokens at your own asset folder (e.g. your Forgotten Adventures tokens). The pictures stay on this computer.${st.builtin ? ` The ${st.builtin} built-in tokens below work without a folder.` : ""}`),
        h("div", { class: "btns" },
          st.canReconnect ? h("button", { class: "primary", onclick: async () => { await assets.reconnect(); draw(); } }, "Reconnect folder") : null,
          h("button", { class: st.canReconnect ? "" : "primary", onclick: async () => { toast("Reading your folder…"); await assets.chooseFolder(); draw(); } }, "Choose asset folder…")));
      if (!st.indexed && !st.builtin) return;
    }
    const q = h("input", { placeholder: "Search (e.g. cultist, wolf)", value: S.assetQ ?? S.token.name });
    const cat = h("select", {}, ...[["token", "Tokens"], ["", "All"]].map(([v, l]) => h("option", { value: v, selected: v === (S.assetCat ?? "token") }, l)));
    const grid = h("div", { class: "asset-grid" });
    const fill = () => {
      S.assetQ = q.value; S.assetCat = cat.value;
      grid.innerHTML = "";
      for (const e of assets.search(q.value, cat.value, 160)) {
        const cv = h("canvas", { width: 96, height: 96 });
        grid.append(h("button", { class: "asset", title: e.path, onclick: () => { edit((x) => { x.art = "asset"; x.asset = e.name; if (!x.image?.data) x.image = null; }, { panels: true }); close(); } }, cv, h("span", {}, e.name)));
        assets.thumbnail(e.name, 96).then((bm) => { if (bm) { const c = cv.getContext("2d"), k = Math.min(96 / bm.width, 96 / bm.height); c.drawImage(bm, (96 - bm.width * k) / 2, (96 - bm.height * k) / 2, bm.width * k, bm.height * k); } });
      }
      if (!grid.children.length) grid.append(h("p", { class: "help" }, "No matches. Try fewer words, or All."));
    };
    let tm = 0;
    q.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(fill, 180); });
    cat.addEventListener("change", fill);
    body.append(h("div", { class: "row-search" }, q, cat), grid);
    for (const c of st.credits || []) body.append(h("p", { class: "help credit" }, `Built-in: ${c.credit}, ${c.license}.`));
    fill();
  };
  draw();
  close = dialog("Token picture from my assets", body, [["Cancel"]]);
}

function exportPack() {
  download(new Blob([JSON.stringify(tlib.exportLibrary(), null, 2)], { type: "application/json" }), "battle-tokens.json");
}

async function downloadPngs() {
  const t = S.token;
  if (t.count <= 1) return download(await (await drawToken(t, { px: 512 })).toDataURL("image/png"), `${t.id}.png`);
  for (let i = 1; i <= t.count; i++) {
    download((await drawToken(t, { px: 512, number: i })).toDataURL("image/png"), `${t.id}-${i}.png`);
    await new Promise((r) => setTimeout(r, 250));
  }
}

// Placing needs the token linked to an image in the GM's Owlbear library: pick one they
// already have, or upload this token's picture and then pick it. Nothing uploads by itself.
async function addToScene() {
  await save();
  const t = S.token;
  try {
    if (unlinked([t]).length) {
      const choice = await new Promise((res) => dialog(`Owlbear art for ${t.name}`,
        h("p", { class: "help" }, "Tokens are placed from an image in your Owlbear library. Pick one you already have, or upload this token's picture first (Owlbear asks for a folder), then pick it."),
        [["Cancel", () => res(null)], ["Upload this picture", () => res("upload")], ["Pick from Owlbear", () => res("pick"), "primary"]]));
      if (!choice) return;
      if (choice === "upload") {
        await uploadTokens([t], () => {});
        toast("When Owlbear's upload finishes, click Add to scene again and pick the picture.");
        return;
      }
      if (!(await pickExisting(t))) return toast("Nothing picked.", "warn");
    }
    const n = await placeAtView(t, t.count, { hideEnemies: false });
    toast(`Added ${n} × ${t.name} to the middle of the view.`);
  } catch (e) { toast(e.message, "error"); }
}

// ---------------------------------------------------------------- layout

function buildUi() {
  document.body.append(
    h("div", { id: "top" },
      h("span", { class: "brand" }, "Battle Tokens"),
      h("span", { class: "doc-title", id: "title" }),
      h("span", { class: "spacer" }),
      h("button", { class: "primary", onclick: newDialog }, "New token"),
      h("button", { onclick: importDialog }, "Import"),
      h("button", { onclick: exportPack, title: "All tokens as one JSON file" }, "Export all"),
      h("span", { class: "sep" }),
      h("button", { onclick: downloadPngs, title: "PNG for any VTT; a group downloads numbered copies" }, "Download PNG"),
      h("button", { class: "obr-only", onclick: addToScene, title: "Upload once, then place copies in the middle of the view" }, "Add to scene"),
      h("button", { class: "obr-only", onclick: async () => { await save(); OBR.modal.close(MODAL_ID); } }, "Close")),
    h("main", {},
      h("aside", { id: "left" },
        h("input", { id: "libsearch", placeholder: "Search tokens", oninput: renderLibrary }),
        h("div", { id: "lib" }),
        h("div", { class: "lib-tools" }, h("button", { class: "danger", title: "Delete every token in your library", onclick: clearAllDialog }, "Clear all…"))),
      h("section", { id: "stage" },
        h("canvas", { id: "big", width: 512, height: 512 }),
        h("div", { class: "tablewrap" }, h("canvas", { id: "table", width: 361, height: 241 }), h("p", { id: "tablecap", class: "help" }))),
      h("aside", { id: "right" }, h("div", { id: "insp" }))),
    h("input", { type: "file", id: "pic", accept: "image/*", style: "display:none", onchange: (e) => { choosePicture(e.target.files[0]); e.target.value = ""; } }),
    h("div", { id: "toasts" }));
  bindPan();
  let refresh = 0;
  tlib.onTokensChange(() => { clearTimeout(refresh); refresh = setTimeout(renderLibrary, 80); });
}

// Tokens that name an SRD/open-book monster get their sheet filled the first time we see them
async function fillMonsters() {
  const r = await resolveLibrary(tlib, normalizeToken, async (t) => (await drawToken(t, { px: 96 })).toDataURL("image/png"));
  if (r.resolved && S.token && tlib.getToken(S.token.id)?.monster && !S.dirty) load(tlib.getToken(S.token.id));
  if (r.resolved || r.missing.length) renderLibrary();
  if (r.missing.length) toast(`Couldn't find these monsters in the rules: ${r.missing.join(", ")}`, "warn");
  return r;
}

async function start() {
  buildUi();
  const params = new URLSearchParams(location.search);
  let t = null, blank = false;
  const want = params.get("token") || (() => { try { return localStorage.getItem("battle-tokens:last"); } catch { return null; } })();
  if (params.get("new")) { t = newToken(params.get("new") === "1" ? "bandit" : params.get("new")); t.id = tlib.uniqueTokenId(t.id); }
  else if (want && tlib.getToken(want)) t = tlib.getToken(want);
  else if (tlib.listTokens().length) t = tlib.getToken(tlib.listTokens()[0].id);
  else blank = true;
  // an empty library gets an unsaved token to start from (saved once you change it)
  load(t || newToken("cultist"), { placeholder: blank });
  save().then(renderLibrary).then(fillMonsters);
}

start();
if (OBR.isAvailable) OBR.onReady(() => { S.inObr = true; document.body.classList.add("in-obr"); });
