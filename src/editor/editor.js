// Battle map editor. Works standalone in a browser tab and inside Owlbear Rodeo
// (as a full-screen modal), where it can also create scenes directly.

import OBR from "@owlbear-rodeo/sdk";
import { normalize, newMap, slugify, lootEntry } from "../spec.js";
import { MATERIALS, WALLS, DOORS, PROPS, LIGHTING, MARKER_COLORS, materialGroups, propGroups } from "../catalog.js";
import { renderMap, drawGmOverlay } from "../render.js";
import { drawProp } from "../props.js";
import { getTexture } from "../textures.js";
import { loadPhotos } from "../photos.js";
import { shapeBounds, shapeContains, roomPolygon, distToPolyline, distToSeg, rawSegments, lintMap, tracePoly, traceShape, shapePolygon } from "../geometry.js";
import { rngFor } from "../noise.js";
import * as lib from "../library.js";
import * as tlib from "../tokens/library.js";
import { normalizeToken } from "../tokens/spec.js";
import { resolveLibrary } from "../tokens/rules.js";
import * as assets from "../assets/library.js";
import { assetName, footprint } from "../assets/names.js";
import { assetImage } from "../props.js";
import { createScene, uploadMapImage, browserEnv, downloadUvtt } from "../obr/import.js";

const $ = (sel, el = document) => el.querySelector(sel);
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "style") el.style.cssText = v;
    else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const add = (box, ...kids) => { for (const k of kids.flat()) if (k != null && k !== false) box.append(k); };
const round = (v, step) => (step ? Math.round(v / step) * step : v);
const r3 = (v) => Math.round(v * 1000) / 1000;
const MODAL_ID = "io.github.runemaster888-hue.battle-maps/editor";

// ---------------------------------------------------------------- state

const S = {
  map: null,
  sel: null, // { list, id }
  tool: "select",
  opts: {
    terrain: { material: "dirt", mode: "brush", width: 2, edge: "auto" },
    room: { floor: "stone", wall: "stone", mode: "rect", rough: false },
    wall: { material: "stone" },
    door: { type: "door", width: 1 },
    object: { type: "crate", rotation: 0, search: "", source: "builtin", asset: null, w: 1, h: 1 },
    light: { radius: 30, color: "#ffc070" },
    area: { prefix: "A" },
    marker: { color: "red", label: "" },
    hazard: { kind: "difficult", mode: "rect", label: "" },
  },
  view: { zoom: 32, ox: 40, oy: 40 },
  showGrid: true,
  showGm: true,
  draft: null,
  drag: null,
  hover: null,
  cursor: null,
  alt: false,
  space: false,
  history: [],
  future: [],
  preview: { canvas: null, ppc: 0, gen: 0 },
  inOBR: false,
};

const LISTS = ["areas", "markers", "lights", "objects", "doors", "walls", "hazards", "rooms", "terrain"];
const LABEL = { terrain: "Terrain", rooms: "Room", walls: "Wall", doors: "Door", objects: "Object", lights: "Light", areas: "Area key", markers: "Marker", hazards: "Hazard" };

function find(sel = S.sel) {
  if (!sel) return null;
  return S.map[sel.list]?.find((e) => e.id === sel.id) || null;
}

// ---------------------------------------------------------------- history & changes

function snapshot() { return JSON.stringify(S.map); }
function pushHistory() {
  S.history.push(snapshot());
  if (S.history.length > 150) S.history.shift();
  S.future = [];
}
function undo() {
  if (!S.history.length) return;
  S.future.push(snapshot());
  S.map = normalize(JSON.parse(S.history.pop())).map;
  if (!find()) S.sel = null;
  changed();
}
function redo() {
  if (!S.future.length) return;
  S.history.push(snapshot());
  S.map = normalize(JSON.parse(S.future.pop())).map;
  if (!find()) S.sel = null;
  changed();
}

function commit(fn) {
  pushHistory();
  fn(S.map);
  S.map = normalize(S.map).map;
  if (S.sel && !find()) S.sel = null;
  changed();
}

let saveTimer = 0;
function changed({ render = true, panels = true } = {}) {
  S.placeholder = false; // the blank map shown after "Clear all" is saved once you change it
  if (render) schedulePreview();
  if (panels) refreshPanels();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { lib.saveMap(S.map); localStorage.setItem("battle-maps:last", S.map.id); } catch {}
  }, 500);
  paint();
}

// ---------------------------------------------------------------- preview rendering

const CANCEL = Symbol("cancel");
let previewTimer = 0, fineTimer = 0;
const fastPpc = () => Math.max(10, Math.min(36, Math.round(1300 / Math.max(S.map.width, S.map.height))));
const finePpc = () => Math.max(16, Math.min(72, Math.round(2600 / Math.max(S.map.width, S.map.height))));

function schedulePreview(delay = 120) {
  clearTimeout(previewTimer); clearTimeout(fineTimer);
  S.preview.gen++;
  previewTimer = setTimeout(() => runPreview(fastPpc()), delay);
}

async function runPreview(ppc) {
  const gen = ++S.preview.gen;
  const map = clone(S.map);
  setBusy(true);
  try {
    const env = { ...browserEnv, yield: async () => { await new Promise((r) => setTimeout(r, 0)); if (gen !== S.preview.gen) throw CANCEL; } };
    const refs = assets.refsOf(map);
    if (refs.length) {
      const missing = await assets.loadForMap(refs);
      if (gen !== S.preview.gen) return;
      if (String(missing) !== String(S.missingAssets || [])) { S.missingAssets = missing; refreshPanels(); }
    } else S.missingAssets = [];
    const canvas = await renderMap(map, env, { ppc });
    if (gen !== S.preview.gen) return;
    S.preview = { canvas, ppc, gen };
    paint();
    if (ppc < finePpc()) fineTimer = setTimeout(() => runPreview(finePpc()), 700);
    else {
      setBusy(false);
      saveThumb(canvas);
    }
  } catch (e) {
    if (e !== CANCEL) { console.error(e); toast("Preview failed: " + e.message, "error"); setBusy(false); }
  }
}

function saveThumb(canvas) {
  const t = document.createElement("canvas");
  const k = 200 / Math.max(canvas.width, canvas.height);
  t.width = Math.round(canvas.width * k); t.height = Math.round(canvas.height * k);
  t.getContext("2d").drawImage(canvas, 0, 0, t.width, t.height);
  if (S.placeholder) return;
  try { lib.saveMap(S.map, t.toDataURL("image/jpeg", 0.7)); } catch {}
}

function setBusy(b) { $("#busy")?.classList.toggle("on", b); }

// ---------------------------------------------------------------- view

let view, vctx, dpr = 1;
const toWorld = (sx, sy) => [(sx - S.view.ox) / S.view.zoom, (sy - S.view.oy) / S.view.zoom];
const toScreen = (x, y) => [S.view.ox + x * S.view.zoom, S.view.oy + y * S.view.zoom];

function fit() {
  const r = view.getBoundingClientRect();
  const z = Math.min((r.width - 60) / S.map.width, (r.height - 60) / S.map.height);
  S.view.zoom = Math.max(6, z);
  S.view.ox = (r.width - S.map.width * S.view.zoom) / 2;
  S.view.oy = (r.height - S.map.height * S.view.zoom) / 2;
  paint();
}

function resize() {
  const r = view.getBoundingClientRect();
  dpr = window.devicePixelRatio || 1;
  view.width = Math.round(r.width * dpr);
  view.height = Math.round(r.height * dpr);
  paint();
}

let painting = false;
function paint() {
  if (painting) return;
  painting = true;
  requestAnimationFrame(() => { painting = false; paintNow(); });
}

const ACCENT = "#bb99ff";

function paintNow() {
  if (!view || !S.map) return;
  const ctx = vctx;
  const { zoom: z, ox, oy } = S.view;
  const W = S.map.width, H = S.map.height;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, view.width, view.height);
  ctx.fillStyle = "#14161f";
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 20;
  ctx.fillStyle = "#2a2d38"; ctx.fillRect(ox, oy, W * z, H * z);
  ctx.restore();
  if (S.preview.canvas) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(S.preview.canvas, ox, oy, W * z, H * z);
  }
  if (S.showGrid && z >= 6) {
    ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x++) { ctx.moveTo(Math.round(ox + x * z) + 0.5, oy); ctx.lineTo(Math.round(ox + x * z) + 0.5, oy + H * z); }
    for (let y = 0; y <= H; y++) { ctx.moveTo(ox, Math.round(oy + y * z) + 0.5); ctx.lineTo(ox + W * z, Math.round(oy + y * z) + 0.5); }
    ctx.stroke();
  }
  if (S.showGm) {
    ctx.save(); ctx.translate(ox, oy);
    drawGmOverlay(ctx, S.map, z);
    // light radii for lights
    ctx.restore();
  }
  // selection
  const el = find();
  if (el) drawSelection(ctx, S.sel.list, el);
  // tool previews
  drawToolGhost(ctx);
  // map border
  ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 1;
  ctx.strokeRect(ox - 0.5, oy - 0.5, W * z + 1, H * z + 1);
}

function screenPath(ctx, pts, close) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => { const [sx, sy] = toScreen(x, y); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); });
  if (close) ctx.closePath();
}

function handleDot(ctx, x, y, kind = "vertex") {
  const [sx, sy] = toScreen(x, y);
  ctx.beginPath();
  if (kind === "add") { ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fillStyle = "rgba(187,153,255,0.5)"; ctx.fill(); return; }
  if (kind === "rotate") { ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fillStyle = "#14161f"; ctx.fill(); ctx.strokeStyle = ACCENT; ctx.lineWidth = 2; ctx.stroke(); return; }
  ctx.rect(sx - 5, sy - 5, 10, 10);
  ctx.fillStyle = "#fff"; ctx.fill();
  ctx.strokeStyle = ACCENT; ctx.lineWidth = 2; ctx.stroke();
}

function elementOutline(list, el) {
  switch (list) {
    case "terrain": case "hazards":
      if (el.shape === "path") return { pts: el.points, close: false, width: el.width };
      return { pts: shapePolygon(el), close: true };
    case "rooms": return { pts: roomPolygon(el, S.map), close: true };
    case "walls": return { pts: el.points, close: el.closed };
    case "doors": return { pts: [el.from, el.to], close: false };
    case "objects": return { pts: objectCorners(el), close: true };
    default: {
      const r = list === "markers" ? el.size * 0.4 : 0.4;
      const pts = [];
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push([el.x + Math.cos(a) * r, el.y + Math.sin(a) * r]); }
      return { pts, close: true };
    }
  }
}

function objectCorners(o) {
  const a = (o.rotation * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy]) => {
    const x = (dx * o.w) / 2, y = (dy * o.h) / 2;
    return [o.x + x * c - y * s, o.y + x * s + y * c];
  });
}

function handlesFor(list, el) {
  const hs = [];
  if ((list === "terrain" || list === "hazards" || list === "rooms") && el.shape === "rect") {
    hs.push({ id: "nw", p: [el.x, el.y] }, { id: "ne", p: [el.x + el.w, el.y] }, { id: "se", p: [el.x + el.w, el.y + el.h] }, { id: "sw", p: [el.x, el.y + el.h] });
  } else if ((list === "terrain" || list === "hazards" || list === "rooms") && el.shape === "circle") {
    hs.push({ id: "r", p: [el.x + el.r, el.y] });
  } else if ((list === "terrain" || list === "hazards" || list === "rooms") && el.shape === "ellipse") {
    hs.push({ id: "rx", p: [el.x + el.rx, el.y] }, { id: "ry", p: [el.x, el.y + el.ry] });
  } else if (el.points && (list !== "rooms" || el.shape === "poly")) {
    const pts = el.points;
    pts.forEach((p, i) => hs.push({ id: `v${i}`, p }));
    const closed = el.shape === "poly" || el.closed;
    for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      hs.push({ id: `a${i}`, p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], kind: "add" });
    }
  } else if (list === "doors") {
    hs.push({ id: "from", p: el.from }, { id: "to", p: el.to });
  } else if (list === "objects") {
    const c = objectCorners(el);
    hs.push({ id: "scale", p: c[2] });
    const a = (el.rotation * Math.PI) / 180;
    hs.push({ id: "rot", p: [el.x + Math.sin(a) * (el.h / 2 + 0.6), el.y - Math.cos(a) * (el.h / 2 + 0.6)], kind: "rotate" });
  }
  return hs;
}

function drawSelection(ctx, list, el) {
  const o = elementOutline(list, el);
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = ACCENT; ctx.lineWidth = 2;
  screenPath(ctx, o.pts, o.close);
  ctx.stroke();
  ctx.setLineDash([]);
  if (list === "lights" || (list === "objects" && (el.light || PROPS[el.type]?.light) && el.light !== false)) {
    const rad = (list === "lights" ? el.radius : typeof el.light === "number" ? el.light : PROPS[el.type].light) / 5;
    const [sx, sy] = toScreen(el.x, el.y);
    ctx.beginPath(); ctx.arc(sx, sy, rad * S.view.zoom, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,200,110,0.7)"; ctx.setLineDash([3, 5]); ctx.stroke(); ctx.setLineDash([]);
  }
  if (S.drag?.kind === "move" && list === "objects") {
    ctx.save(); ctx.globalAlpha = 0.85; ctx.translate(S.view.ox, S.view.oy);
    drawProp(ctx, el, S.view.zoom, rngFor(S.map.seed, "prop", el.id, el.type, el.variant ?? 0));
    ctx.restore();
  }
  for (const hd of handlesFor(list, el)) handleDot(ctx, hd.p[0], hd.p[1], hd.kind);
  ctx.restore();
}

function drawToolGhost(ctx) {
  const d = S.draft;
  const c = S.cursor;
  ctx.save();
  ctx.strokeStyle = ACCENT; ctx.lineWidth = 2; ctx.fillStyle = "rgba(187,153,255,0.18)";
  if (d) {
    if (d.type === "brush") {
      screenPath(ctx, d.points, false);
      ctx.lineWidth = Math.max(2, S.opts.terrain.width * S.view.zoom); ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(187,153,255,0.35)"; ctx.stroke();
    } else if (d.type === "rect" || d.type === "ellipse") {
      const [x0, y0, x1, y1] = [Math.min(d.a[0], d.b[0]), Math.min(d.a[1], d.b[1]), Math.max(d.a[0], d.b[0]), Math.max(d.a[1], d.b[1])];
      const [sx0, sy0] = toScreen(x0, y0), [sx1, sy1] = toScreen(x1, y1);
      ctx.beginPath();
      if (d.type === "rect") ctx.rect(sx0, sy0, sx1 - sx0, sy1 - sy0);
      else ctx.ellipse((sx0 + sx1) / 2, (sy0 + sy1) / 2, (sx1 - sx0) / 2, (sy1 - sy0) / 2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      label(ctx, `${r3(x1 - x0)} × ${r3(y1 - y0)}`, sx1 + 8, sy1 + 14);
    } else if (d.type === "poly" || d.type === "wall") {
      const pts = c ? [...d.points, snapFor(d.snap, c)] : d.points;
      screenPath(ctx, pts, false);
      if (d.type === "poly") { ctx.fill(); }
      ctx.stroke();
      d.points.forEach((p) => handleDot(ctx, p[0], p[1]));
    }
  } else if (c && S.tool === "object") {
    const o = ghostObject(c);
    ctx.globalAlpha = 0.7;
    ctx.translate(S.view.ox, S.view.oy);
    drawProp(ctx, o, S.view.zoom, rngFor(S.map.seed, "ghost", o.type));
  } else if (c && S.tool === "door") {
    const dd = doorCandidate(c);
    if (dd) {
      screenPath(ctx, [dd.from, dd.to], false);
      ctx.strokeStyle = "#ffd27a"; ctx.lineWidth = 6; ctx.stroke();
    }
  } else if (c && ["light", "area", "marker"].includes(S.tool)) {
    const p = snapFor(S.tool === "light" ? 0.25 : 0.5, c);
    const [sx, sy] = toScreen(p[0], p[1]);
    ctx.beginPath(); ctx.arc(sx, sy, 0.35 * S.view.zoom, 0, Math.PI * 2); ctx.stroke();
  } else if (c && ["room", "wall", "terrain", "hazard"].includes(S.tool)) {
    const step = S.tool === "terrain" && S.opts.terrain.mode === "brush" ? 0 : 1;
    const p = snapFor(step, c);
    const [sx, sy] = toScreen(p[0], p[1]);
    ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fillStyle = ACCENT; ctx.fill();
    if (step === 0) { ctx.beginPath(); ctx.arc(sx, sy, (S.opts.terrain.width / 2) * S.view.zoom, 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.restore();
}

function label(ctx, text, x, y) {
  ctx.font = "12px system-ui, sans-serif";
  const w = ctx.measureText(text).width;
  ctx.fillStyle = "rgba(20,22,31,0.85)"; ctx.fillRect(x - 4, y - 12, w + 8, 18);
  ctx.fillStyle = "#fff"; ctx.fillText(text, x, y + 1);
}

// ---------------------------------------------------------------- snapping & hit testing

function snapFor(step, p) {
  if (S.alt) step = 0.05;
  return step ? [r3(round(p[0], step)), r3(round(p[1], step))] : [r3(p[0]), r3(p[1])];
}

function objectSnap(p, w, h) {
  if (S.alt) return [r3(p[0]), r3(p[1])];
  const sx = Math.round(w) % 2 === 1 ? Math.floor(p[0]) + 0.5 : Math.round(p[0]);
  const sy = Math.round(h) % 2 === 1 ? Math.floor(p[1]) + 0.5 : Math.round(p[1]);
  return [sx, sy];
}

function ghostObject(c) {
  const ob = S.opts.object;
  if (ob.source === "assets" && ob.asset) {
    const swap = Math.abs(ob.rotation % 180) === 90;
    const [x, y] = objectSnap(c, swap ? ob.h : ob.w, swap ? ob.w : ob.h);
    return { id: "ghost", type: "asset", asset: ob.asset, x, y, w: ob.w, h: ob.h, rotation: ob.rotation };
  }
  const def = PROPS[S.opts.object.type];
  const rot = S.opts.object.rotation;
  const swap = Math.abs(rot % 180) === 90;
  const [x, y] = objectSnap(c, swap ? def.h : def.w, swap ? def.w : def.h);
  return { id: "ghost", type: S.opts.object.type, x, y, w: def.w, h: def.h, rotation: rot };
}

function hitTest(p) {
  const tol = 6 / S.view.zoom;
  for (const list of LISTS) {
    const arr = S.map[list];
    for (let i = arr.length - 1; i >= 0; i--) {
      const el = arr[i];
      if (hitsEl(list, el, p, tol)) return { list, id: el.id };
    }
  }
  return null;
}

function hitsEl(list, el, p, tol) {
  switch (list) {
    case "areas": case "lights": return Math.hypot(p[0] - el.x, p[1] - el.y) < 0.42 + tol;
    case "markers": return Math.hypot(p[0] - el.x, p[1] - el.y) < el.size * 0.4 + tol;
    case "objects": {
      const a = (-el.rotation * Math.PI) / 180;
      const dx = p[0] - el.x, dy = p[1] - el.y;
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      return Math.abs(lx) <= el.w / 2 + tol && Math.abs(ly) <= el.h / 2 + tol;
    }
    case "doors": return distToSeg(p, el.from, el.to) < 0.3 + tol;
    case "walls": return distToPolyline(p, el.points, el.closed) < 0.3 + tol;
    case "rooms": return shapeContains(el, p, roomPolygon(el, S.map));
    case "hazards": case "terrain": return shapeContains(el, p);
  }
  return false;
}

function hitHandle(p) {
  const el = find();
  if (!el) return null;
  const tol = 8 / S.view.zoom;
  for (const hd of handlesFor(S.sel.list, el)) if (Math.hypot(p[0] - hd.p[0], p[1] - hd.p[1]) < tol) return hd;
  return null;
}

function doorCandidate(p) {
  const segs = rawSegments(S.map);
  let best = null;
  for (const sg of segs) {
    const d = distToSeg(p, sg.a, sg.b);
    if (d < 0.7 && (!best || d < best.d)) best = { d, sg };
  }
  if (!best) return null;
  const { a, b } = best.sg;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const W = Math.min(S.opts.door.width, L);
  const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
  const t = (p[0] - a[0]) * ux + (p[1] - a[1]) * uy;
  let s0 = t - W / 2;
  const axis = Math.abs(ux) < 1e-6 || Math.abs(uy) < 1e-6;
  if (axis && !S.alt) s0 = Math.round(s0 + (axis && Math.abs(ux) > 0.5 ? a[0] % 1 : a[1] % 1)) - (Math.abs(ux) > 0.5 ? a[0] % 1 : a[1] % 1);
  s0 = Math.max(0, Math.min(L - W, s0));
  const from = [r3(a[0] + ux * s0), r3(a[1] + uy * s0)];
  return { from, to: [r3(from[0] + ux * W), r3(from[1] + uy * W)] };
}

// ---------------------------------------------------------------- moving / editing elements

function translateEl(list, el, orig, dx, dy) {
  const mv = (p) => [r3(p[0] + dx), r3(p[1] + dy)];
  if (el.points) el.points = orig.points.map(mv);
  if (el.from) { el.from = mv(orig.from); el.to = mv(orig.to); }
  if ("x" in orig) { el.x = r3(orig.x + dx); el.y = r3(orig.y + dy); }
}

function moveDelta(list, orig, raw) {
  // snap the element's anchor to the grid it naturally lives on
  if (S.alt) return raw;
  let anchor, step = 1;
  if (list === "objects") {
    const t = objectSnap([orig.x + raw[0], orig.y + raw[1]], orig.w, orig.h);
    return [t[0] - orig.x, t[1] - orig.y];
  }
  if (["areas", "markers"].includes(list)) step = 0.5;
  if (list === "lights") step = 0.25;
  if (orig.points) anchor = orig.points[0];
  else if (orig.from) anchor = orig.from;
  else anchor = [orig.x, orig.y];
  if ((list === "terrain" || list === "hazards") && orig.shape === "path") step = 0.5;
  return [round(anchor[0] + raw[0], step) - anchor[0], round(anchor[1] + raw[1], step) - anchor[1]];
}

function dragHandle(el, orig, hd, p) {
  const list = S.sel.list;
  const step = S.alt ? 0 : list === "terrain" || list === "hazards" ? 0.5 : 1;
  const q = step ? [round(p[0], step), round(p[1], step)] : p;
  if (hd.id.startsWith("v")) {
    const i = +hd.id.slice(1);
    el.points = orig.points.map((pt, j) => (j === i ? [r3(q[0]), r3(q[1])] : pt));
    return;
  }
  switch (hd.id) {
    case "nw": case "ne": case "se": case "sw": {
      let x0 = orig.x, y0 = orig.y, x1 = orig.x + orig.w, y1 = orig.y + orig.h;
      if (hd.id.includes("n")) y0 = q[1]; else y1 = q[1];
      if (hd.id.includes("w")) x0 = q[0]; else x1 = q[0];
      el.x = r3(Math.min(x0, x1)); el.y = r3(Math.min(y0, y1));
      el.w = r3(Math.max(0.5, Math.abs(x1 - x0))); el.h = r3(Math.max(0.5, Math.abs(y1 - y0)));
      return;
    }
    case "r": el.r = r3(Math.max(0.5, Math.hypot(q[0] - el.x, q[1] - el.y))); return;
    case "rx": el.rx = r3(Math.max(0.5, Math.abs(q[0] - el.x))); return;
    case "ry": el.ry = r3(Math.max(0.5, Math.abs(q[1] - el.y))); return;
    case "from": el.from = [r3(q[0]), r3(q[1])]; return;
    case "to": el.to = [r3(q[0]), r3(q[1])]; return;
    case "scale": {
      const a = (-el.rotation * Math.PI) / 180;
      const dx = p[0] - el.x, dy = p[1] - el.y;
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      const st = S.alt ? 0.05 : 0.25;
      el.w = r3(Math.max(0.25, round(Math.abs(lx) * 2, st)));
      el.h = r3(Math.max(0.25, round(Math.abs(ly) * 2, st)));
      return;
    }
    case "rot": {
      const ang = (Math.atan2(p[0] - el.x, -(p[1] - el.y)) * 180) / Math.PI;
      el.rotation = S.alt ? Math.round(ang) : Math.round(ang / 15) * 15;
      return;
    }
  }
}

// ---------------------------------------------------------------- pointer input

function onPointerDown(e) {
  e.preventDefault();
  document.activeElement?.blur?.();
  view.setPointerCapture(e.pointerId);
  const r = view.getBoundingClientRect();
  const sp = [e.clientX - r.left, e.clientY - r.top];
  const p = toWorld(...sp);
  S.alt = e.altKey;
  if (e.button === 1 || e.button === 2 || S.space || S.tool === "pan") {
    S.drag = { kind: "pan", sp, ox: S.view.ox, oy: S.view.oy };
    return;
  }
  const t = S.tool;
  const inMap = p[0] >= -0.25 && p[1] >= -0.25 && p[0] <= S.map.width + 0.25 && p[1] <= S.map.height + 0.25;
  if (t !== "select" && !inMap) { S.drag = { kind: "pan", sp, ox: S.view.ox, oy: S.view.oy }; return; }
  if (t === "select") {
    const hd = hitHandle(p);
    if (hd) {
      const el = find();
      if (hd.kind === "add") {
        const i = +hd.id.slice(1);
        pushHistory();
        el.points.splice(i + 1, 0, [r3(hd.p[0]), r3(hd.p[1])]);
        S.drag = { kind: "handle", hd: { id: `v${i + 1}` }, orig: clone(el), pushed: true };
      } else {
        pushHistory();
        S.drag = { kind: "handle", hd, orig: clone(el), pushed: true };
      }
      return;
    }
    const hit = hitTest(p);
    if (hit) {
      S.sel = hit;
      pushHistory();
      S.drag = { kind: "move", start: p, orig: clone(find()), moved: false };
      refreshPanels();
    } else {
      S.sel = null;
      S.drag = { kind: "pan", sp, ox: S.view.ox, oy: S.view.oy };
      refreshPanels();
    }
    paint();
    return;
  }
  if (t === "terrain" || t === "hazard") {
    const o = t === "terrain" ? S.opts.terrain : S.opts.hazard;
    if (o.mode === "brush") { S.draft = { type: "brush", points: [[r3(p[0]), r3(p[1])]] }; return; }
    if (o.mode === "rect" || o.mode === "ellipse") { const a = snapFor(o.mode === "rect" ? 1 : 0.5, p); S.draft = { type: o.mode, a, b: a }; return; }
    if (o.mode === "poly") return polyClick(p, 0.5, e.detail >= 2);
  }
  if (t === "room") {
    if (S.opts.room.mode === "rect") { const a = snapFor(1, p); S.draft = { type: "rect", a, b: a }; return; }
    return polyClick(p, 1, e.detail >= 2);
  }
  if (t === "wall") return polyClick(p, 1, e.detail >= 2, "wall");
  if (t === "door") {
    const dd = doorCandidate(p);
    if (!dd) return toast("Click on a wall to add a door.");
    commit((m) => m.doors.push({ type: S.opts.door.type, from: dd.from, to: dd.to }));
    return;
  }
  if (t === "object") {
    const o = ghostObject(p);
    delete o.id;
    commit((m) => m.objects.push(o));
    return;
  }
  if (t === "light") {
    const q = snapFor(0.25, p);
    commit((m) => m.lights.push({ x: q[0], y: q[1], radius: S.opts.light.radius, color: S.opts.light.color }));
    return;
  }
  if (t === "area") {
    const q = snapFor(0.5, p);
    const key = nextKey();
    commit((m) => m.areas.push({ key, label: "", x: q[0], y: q[1] }));
    selectLast("areas");
    S.focusField = "label";
    return;
  }
  if (t === "marker") {
    const q = snapFor(0.5, p);
    commit((m) => m.markers.push({ label: S.opts.marker.label, color: S.opts.marker.color, x: q[0], y: q[1] }));
    selectLast("markers");
    if (!S.opts.marker.label) S.focusField = "label";
  }
}

function selectLast(list) {
  const arr = S.map[list];
  if (arr.length) { S.sel = { list, id: arr[arr.length - 1].id }; refreshPanels(); paint(); }
}

function nextKey() {
  const prefix = S.opts.area.prefix ?? "";
  let n = 0;
  for (const a of S.map.areas) {
    if (prefix && !a.key.startsWith(prefix)) continue;
    const m = a.key.slice(prefix.length).match(/^\d+/);
    if (m) n = Math.max(n, +m[0]);
  }
  return `${prefix}${n + 1}`;
}

function polyClick(p, step, dbl, kind = "poly") {
  const q = snapFor(step, p);
  if (!S.draft || S.draft.type !== (kind === "wall" ? "wall" : "poly")) S.draft = { type: kind === "wall" ? "wall" : "poly", points: [], snap: step };
  const d = S.draft;
  const first = d.points[0];
  if (d.type === "poly" && first && d.points.length >= 3 && Math.hypot(q[0] - first[0], q[1] - first[1]) < 0.3) return finishDraft();
  const last = d.points[d.points.length - 1];
  if (!last || last[0] !== q[0] || last[1] !== q[1]) d.points.push(q);
  if (dbl) finishDraft();
  paint();
}

function finishDraft() {
  const d = S.draft;
  S.draft = null;
  if (!d) return;
  const t = S.tool;
  if (d.type === "brush") {
    const pts = simplify(d.points, 0.12);
    if (pts.length < 2) pts.push([pts[0][0] + 0.01, pts[0][1]]);
    if (t === "terrain") commit((m) => m.terrain.push({ material: S.opts.terrain.material, shape: "path", points: pts, width: S.opts.terrain.width, ...(S.opts.terrain.edge !== "auto" ? { edge: S.opts.terrain.edge } : {}) }));
    else commit((m) => m.hazards.push({ kind: S.opts.hazard.kind, label: S.opts.hazard.label, shape: "path", points: pts, width: 1 }));
    return;
  }
  if (d.type === "rect" || d.type === "ellipse") {
    const x0 = Math.min(d.a[0], d.b[0]), y0 = Math.min(d.a[1], d.b[1]), x1 = Math.max(d.a[0], d.b[0]), y1 = Math.max(d.a[1], d.b[1]);
    if (x1 - x0 < 0.5 || y1 - y0 < 0.5) { paint(); return; }
    const shape = d.type === "rect" ? { shape: "rect", x: x0, y: y0, w: r3(x1 - x0), h: r3(y1 - y0) } : { shape: "ellipse", x: r3((x0 + x1) / 2), y: r3((y0 + y1) / 2), rx: r3((x1 - x0) / 2), ry: r3((y1 - y0) / 2) };
    addShaped(shape);
    return;
  }
  if (d.type === "poly") {
    if (d.points.length < 3) { paint(); return; }
    addShaped({ shape: "poly", points: d.points });
    return;
  }
  if (d.type === "wall") {
    if (d.points.length < 2) { paint(); return; }
    commit((m) => m.walls.push({ material: S.opts.wall.material, points: d.points }));
  }
}

function addShaped(shape) {
  const t = S.tool;
  if (t === "terrain") commit((m) => m.terrain.push({ material: S.opts.terrain.material, ...shape, ...(S.opts.terrain.edge !== "auto" ? { edge: S.opts.terrain.edge } : {}) }));
  else if (t === "room") commit((m) => m.rooms.push({ floor: S.opts.room.floor, wall: S.opts.room.wall, rough: S.opts.room.rough, ...shape }));
  else if (t === "hazard") commit((m) => m.hazards.push({ kind: S.opts.hazard.kind, label: S.opts.hazard.label, ...shape }));
}

function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop();
    let md = 0, mi = -1;
    for (let k = i + 1; k < j; k++) { const d = distToSeg(pts[k], pts[i], pts[j]); if (d > md) { md = d; mi = k; } }
    if (md > eps) { keep[mi] = true; stack.push([i, mi], [mi, j]); }
  }
  return pts.filter((_, i) => keep[i]);
}

function onPointerMove(e) {
  const r = view.getBoundingClientRect();
  const sp = [e.clientX - r.left, e.clientY - r.top];
  const p = toWorld(...sp);
  S.cursor = p;
  S.alt = e.altKey;
  const d = S.drag;
  if (d?.kind === "pan") {
    S.view.ox = d.ox + sp[0] - d.sp[0];
    S.view.oy = d.oy + sp[1] - d.sp[1];
  } else if (d?.kind === "move") {
    const el = find();
    if (el) {
      const raw = [p[0] - d.start[0], p[1] - d.start[1]];
      if (Math.hypot(raw[0], raw[1]) > 2 / S.view.zoom) d.moved = true;
      const [dx, dy] = moveDelta(S.sel.list, d.orig, raw);
      translateEl(S.sel.list, el, d.orig, dx, dy);
    }
  } else if (d?.kind === "handle") {
    const el = find();
    if (el) { dragHandle(el, d.orig, d.hd, p); d.moved = true; }
  } else if (S.draft?.type === "brush") {
    const last = S.draft.points[S.draft.points.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.15) S.draft.points.push([r3(p[0]), r3(p[1])]);
  } else if (S.draft?.type === "rect") {
    S.draft.b = snapFor(1, p);
  } else if (S.draft?.type === "ellipse") {
    S.draft.b = snapFor(0.5, p);
  }
  const cur = $("#cursor");
  if (cur) cur.textContent = `${Math.floor(p[0])}, ${Math.floor(p[1])}`;
  paint();
}

function onPointerUp(e) {
  const d = S.drag;
  S.drag = null;
  if (d?.kind === "move" || d?.kind === "handle") {
    if (d.moved) {
      S.map = normalize(S.map).map;
      changed();
    } else if (d.kind === "move") {
      S.history.pop(); // nothing changed
    }
  }
  if (S.draft && (S.draft.type === "brush" || S.draft.type === "rect" || S.draft.type === "ellipse")) finishDraft();
  if (S.focusField) {
    const f = S.focusField;
    S.focusField = null;
    setTimeout(() => { const el = $(`#insp [data-field=${f}]`); el?.focus(); el?.select?.(); }, 0);
  }
  paint();
}

function onWheel(e) {
  e.preventDefault();
  const r = view.getBoundingClientRect();
  const sx = e.clientX - r.left, sy = e.clientY - r.top;
  if (e.shiftKey && !e.ctrlKey) { S.view.ox -= e.deltaY; S.view.oy -= e.deltaX; paint(); return; }
  const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
  const [wx, wy] = toWorld(sx, sy);
  S.view.zoom = Math.max(4, Math.min(240, S.view.zoom * k));
  S.view.ox = sx - wx * S.view.zoom;
  S.view.oy = sy - wy * S.view.zoom;
  paint();
}

function onKey(e) {
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); return; }
  if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); duplicate(); return; }
  if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); downloadJson(); return; }
  if (mod) return;
  if (e.key === " ") { S.space = true; view.style.cursor = "grab"; e.preventDefault(); return; }
  if (e.key === "Escape") { if (S.draft) S.draft = null; else S.sel = null; refreshPanels(); paint(); return; }
  if (e.key === "Enter") { finishDraft(); return; }
  if (e.key === "Delete" || (e.key === "Backspace" && !S.draft)) { deleteSel(); return; }
  if (e.key === "Backspace" && S.draft?.points) { S.draft.points.pop(); paint(); return; }
  if (e.key.startsWith("Arrow") && S.sel) {
    e.preventDefault();
    const st = e.altKey ? 0.1 : e.shiftKey ? 0.5 : 1;
    const dx = e.key === "ArrowLeft" ? -st : e.key === "ArrowRight" ? st : 0;
    const dy = e.key === "ArrowUp" ? -st : e.key === "ArrowDown" ? st : 0;
    commit(() => { const el = find(); translateEl(S.sel.list, el, clone(el), dx, dy); });
    return;
  }
  const k = e.key.toLowerCase();
  if (k === "q" || k === "e") {
    const step = (e.shiftKey ? 15 : 90) * (k === "q" ? -1 : 1);
    if (S.tool === "object") { S.opts.object.rotation = (S.opts.object.rotation + step + 360) % 360; paint(); return; }
    if (S.sel?.list === "objects") { commit(() => { const el = find(); el.rotation = ((el.rotation + step) % 360 + 360) % 360; }); return; }
  }
  const tools = { v: "select", t: "terrain", r: "room", w: "wall", d: "door", o: "object", l: "light", k: "area", m: "marker", h: "hazard" };
  if (tools[k]) { setTool(tools[k]); return; }
  if (k === "g") { S.showGrid = !S.showGrid; refreshTop(); paint(); }
  if (k === "0") fit();
  if (k === "=" || k === "+") { S.view.zoom *= 1.2; paint(); }
  if (k === "-") { S.view.zoom /= 1.2; paint(); }
}

function onKeyUp(e) {
  if (e.key === " ") { S.space = false; view.style.cursor = ""; }
  S.alt = e.altKey;
}

function deleteSel() {
  if (!S.sel) return;
  const sel = S.sel;
  S.sel = null;
  commit((m) => { m[sel.list] = m[sel.list].filter((x) => x.id !== sel.id); });
}

function duplicate() {
  const el = find();
  if (!el) return;
  const list = S.sel.list;
  const copy = clone(el);
  delete copy.id;
  translateEl(list, copy, clone(copy), 1, 1);
  if (list === "areas") copy.key = nextKey();
  commit((m) => m[list].push(copy));
  selectLast(list);
}

function reorder(dir) {
  const sel = S.sel;
  if (!sel) return;
  commit((m) => {
    const arr = m[sel.list];
    const i = arr.findIndex((x) => x.id === sel.id);
    const j = dir === "front" ? arr.length - 1 : dir === "back" ? 0 : i + (dir === "up" ? 1 : -1);
    if (i < 0 || j < 0 || j >= arr.length) return;
    const [el] = arr.splice(i, 1);
    arr.splice(j, 0, el);
  });
}

// ---------------------------------------------------------------- UI: panels

const TOOLS = [
  ["select", "Select", "V", "M4 3l7 17 2-7 7-2z"],
  ["terrain", "Terrain", "T", "M3 17c3-6 6-6 9 0s6 6 9 0M3 11c3-6 6-6 9 0s6 6 9 0"],
  ["room", "Room", "R", "M4 4h16v16H4zM4 12h7M15 12h5M12 4v6"],
  ["wall", "Wall", "W", "M4 20V8l8-4 8 4v12M8 20v-6h8v6"],
  ["door", "Door", "D", "M6 3h12v18H6zM14 12h1"],
  ["object", "Object", "O", "M4 8l8-4 8 4-8 4zM4 8v8l8 4 8-4V8M12 12v8"],
  ["light", "Light", "L", "M12 3a6 6 0 0 0-3 11v3h6v-3a6 6 0 0 0-3-11zM9 21h6"],
  ["area", "Area key", "K", "M12 3a9 9 0 1 0 .01 0zM9 15V9l3 4 3-4v6"],
  ["marker", "Marker", "M", "M12 21s-7-7-7-12a7 7 0 0 1 14 0c0 5-7 12-7 12zM12 9h.01"],
  ["hazard", "Hazard", "H", "M12 3l10 18H2zM12 10v5M12 18h.01"],
];

function icon(path) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", path);
  svg.append(p);
  return svg;
}

function setTool(t) {
  if (S.draft) finishDraft();
  S.tool = t;
  for (const b of document.querySelectorAll("#tools button")) b.classList.toggle("on", b.dataset.tool === t);
  view.style.cursor = t === "select" ? "default" : "crosshair";
  renderToolOptions();
  paint();
}

const iconCache = new Map();
function propIcon(type, size = 44) {
  const k = `${type}|${size}`;
  if (iconCache.has(k)) return iconCache.get(k);
  const def = PROPS[type];
  const c = document.createElement("canvas");
  c.width = c.height = size * 2;
  const ctx = c.getContext("2d");
  const u = (size * 2 * 0.86) / Math.max(def.w, def.h);
  drawProp(ctx, { type, x: (size * 2) / 2 / u, y: (size * 2) / 2 / u, w: def.w, h: def.h, rotation: 0 }, u, rngFor("icon", type));
  const url = c.toDataURL();
  iconCache.set(k, url);
  return url;
}

function swatch(mat, size = 40) {
  const k = `sw|${mat}|${size}`;
  if (iconCache.has(k)) return iconCache.get(k);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = ctx.createPattern(getTexture(browserEnv, mat, 26, 7), "repeat");
  ctx.fillRect(0, 0, size, size);
  const url = c.toDataURL();
  iconCache.set(k, url);
  return url;
}

function materialPicker(value, onPick) {
  const wrap = h("div", { class: "swatches" });
  for (const [group, mats] of Object.entries(materialGroups())) {
    wrap.append(h("div", { class: "group-label" }, group));
    const row = h("div", { class: "swatch-row" });
    for (const m of mats) {
      row.append(h("button", { class: "swatch" + (m === value ? " on" : ""), title: MATERIALS[m].label, onclick: () => onPick(m) },
        h("img", { src: swatch(m), alt: "" }), h("span", {}, MATERIALS[m].label)));
    }
    wrap.append(row);
  }
  return wrap;
}

function seg(options, value, onPick) {
  return h("div", { class: "seg" }, options.map(([v, l]) => h("button", { class: v === value ? "on" : "", onclick: () => onPick(v) }, l)));
}

function selectEl(options, value, onChange, attrs = {}) {
  const s = h("select", { ...attrs, onchange: (e) => onChange(e.target.value) });
  for (const o of options) {
    if (o.group) {
      const g = h("optgroup", { label: o.group });
      for (const [v, l] of o.items) g.append(h("option", { value: v, selected: v === value }, l));
      s.append(g);
    } else s.append(h("option", { value: o[0], selected: o[0] === value }, o[1]));
  }
  return s;
}

const matOptions = () => Object.entries(materialGroups()).map(([g, ms]) => ({ group: g, items: ms.map((m) => [m, MATERIALS[m].label]) }));
const wallOptions = () => Object.entries(WALLS).map(([k, v]) => [k, v.label]);
const doorOptions = () => Object.entries(DOORS).map(([k, v]) => [k, v.label]);
const propOptions = () => Object.entries(propGroups()).map(([g, ps]) => ({ group: g, items: ps.map((p) => [p, PROPS[p].label]) }));

function field(labelText, input, hint) {
  return h("label", { class: "field" }, h("span", {}, labelText), input, hint ? h("small", {}, hint) : null);
}

function renderToolOptions() {
  const box = $("#toolopts");
  box.innerHTML = "";
  const t = S.tool;
  const o = S.opts;
  const title = (s, help) => [h("h3", {}, s), help ? h("p", { class: "help" }, help) : null];
  const rerender = () => renderToolOptions();
  switch (t) {
    case "select":
      add(box, ...title("Select", "Click to select. Drag to move. Drag empty space or right-drag to pan. Scroll to zoom. Hold Alt to turn snapping off."),
        h("div", { class: "keys" }, ["Del delete", "Ctrl+D duplicate", "Q / E rotate", "Arrows nudge", "Ctrl+Z undo", "0 fit"].map((k) => h("span", {}, k))));
      break;
    case "terrain":
      add(box, ...title("Terrain", "Paint ground: roads, rivers, grass, lava. Later layers paint over earlier ones."),
        field("Shape", seg([["brush", "Brush"], ["rect", "Rect"], ["ellipse", "Ellipse"], ["poly", "Polygon"]], o.terrain.mode, (v) => { o.terrain.mode = v; rerender(); })),
        o.terrain.mode === "brush" ? field(`Brush width: ${o.terrain.width} sq`, h("input", { type: "range", min: 0.5, max: 8, step: 0.5, value: o.terrain.width, oninput: (e) => { o.terrain.width = +e.target.value; e.target.previousSibling.textContent = `Brush width: ${o.terrain.width} sq`; } })) : null,
        o.terrain.mode === "poly" ? h("p", { class: "help" }, "Click points; click the first point, double-click or press Enter to finish.") : null,
        field("Edge", seg([["auto", "Auto"], ["rough", "Rough"], ["soft", "Soft"], ["hard", "Hard"]], o.terrain.edge, (v) => { o.terrain.edge = v; rerender(); })),
        materialPicker(o.terrain.material, (m) => { o.terrain.material = m; rerender(); }));
      break;
    case "room":
      add(box, ...title("Room", "Floor plus walls around the edge. Rooms that share a wall merge it, so drag rooms right up against each other."),
        field("Shape", seg([["rect", "Rectangle"], ["poly", "Polygon"]], o.room.mode, (v) => { o.room.mode = v; rerender(); })),
        field("Walls", selectEl(wallOptions(), o.room.wall, (v) => { o.room.wall = v; })),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: o.room.rough, onchange: (e) => { o.room.rough = e.target.checked; } }), "Rough cave edge"),
        h("div", { class: "sub" }, "Floor"),
        materialPicker(o.room.floor, (m) => { o.room.floor = m; rerender(); }));
      break;
    case "wall":
      add(box, ...title("Wall", "Click grid corners to draw a wall. Double-click or Enter to finish, Backspace removes the last point."),
        field("Material", selectEl(wallOptions(), o.wall.material, (v) => { o.wall.material = v; })));
      break;
    case "door":
      add(box, ...title("Door", "Hover over a wall and click to place. Doors become Dynamic Fog doors you can open in Owlbear."),
        field("Type", selectEl(doorOptions(), o.door.type, (v) => { o.door.type = v; })),
        field("Width", seg([[1, "1 sq"], [2, "2 sq"], [3, "3 sq"]], o.door.width, (v) => { o.door.width = v; rerender(); })));
      break;
    case "object": {
      const tabs = seg([["builtin", "Built-in"], ["assets", "My assets"]], o.object.source, (v) => { o.object.source = v; rerender(); paint(); });
      if (o.object.source === "assets") {
        add(box, ...title("Object", "Pictures from your own asset folder. Click one, then click the map to place it. Q / E rotate."), tabs,
          assetBrowser({ picked: o.object.asset, onPick: async (e) => {
            await assets.loadForMap([e.name]);
            const a = assetImage(e.name);
            const [w, h] = footprint(e.name) || (a ? [a.fw, a.fh] : [1, 1]);
            Object.assign(o.object, { asset: e.name, w, h });
            rerender(); paint();
          } }));
        break;
      }
      const grid = h("div", { class: "props" });
      const fill = () => {
        grid.innerHTML = "";
        const q = o.object.search.toLowerCase();
        for (const [group, types] of Object.entries(propGroups())) {
          const items = types.filter((tp) => !q || tp.includes(q) || PROPS[tp].label.toLowerCase().includes(q));
          if (!items.length) continue;
          grid.append(h("div", { class: "group-label" }, group));
          const row = h("div", { class: "prop-row" });
          for (const tp of items) row.append(h("button", { class: "prop" + (tp === o.object.type ? " on" : ""), title: PROPS[tp].label, onclick: () => { o.object.type = tp; fill(); } }, h("img", { src: propIcon(tp), alt: "" }), h("span", {}, PROPS[tp].label)));
          grid.append(row);
        }
      };
      fill();
      add(box, ...title("Object", "Click to place. Q / E rotate before placing (Shift for 15°)."), tabs,
        h("input", { class: "search", placeholder: "Search objects…", value: o.object.search, oninput: (e) => { o.object.search = e.target.value; fill(); } }),
        grid);
      break;
    }
    case "light":
      add(box, ...title("Light", "A light source. In Owlbear it becomes a secondary Dynamic Fog light, so players see it once they have line of sight. Torches, braziers and campfires already carry their own light."),
        field("Radius (ft)", h("input", { type: "number", min: 5, step: 5, value: o.light.radius, onchange: (e) => { o.light.radius = +e.target.value || 30; } })),
        field("Colour", h("input", { type: "color", value: o.light.color, onchange: (e) => { o.light.color = e.target.value; } })));
      break;
    case "area":
      add(box, ...title("Area key", "Numbered keys that match your guide (A1, A2…). GM-only: shown here and on GM exports, left off the player image, and not brought into Owlbear (unless you switch that on in the Battle Maps popover)."),
        field("Prefix", h("input", { value: o.area.prefix, oninput: (e) => { o.area.prefix = e.target.value; $("#nextkey").textContent = nextKey(); } })),
        h("p", { class: "help" }, "Next key: ", h("b", { id: "nextkey" }, nextKey())));
      break;
    case "marker":
      add(box, ...title("Marker", "Where enemies or NPCs start. GM-only."),
        field("Label", h("input", { value: o.marker.label, placeholder: "e.g. Cultists x3", oninput: (e) => { o.marker.label = e.target.value; } })),
        field("Colour", selectEl(Object.keys(MARKER_COLORS).map((c) => [c, c]), o.marker.color, (v) => { o.marker.color = v; })));
      break;
    case "hazard":
      add(box, ...title("Hazard", "Difficult terrain, traps, cover or elevation. GM-only outline."),
        field("Kind", selectEl([["difficult", "Difficult terrain"], ["hazard", "Hazard / trap"], ["cover", "Cover"], ["elevation", "Elevation"]], o.hazard.kind, (v) => { o.hazard.kind = v; })),
        field("Label", h("input", { value: o.hazard.label, oninput: (e) => { o.hazard.label = e.target.value; } })),
        field("Shape", seg([["rect", "Rect"], ["ellipse", "Ellipse"], ["poly", "Polygon"], ["brush", "Brush"]], o.hazard.mode, (v) => { o.hazard.mode = v; rerender(); })));
      break;
  }
}

function numInput(el, key, { step = 0.5, min, max } = {}) {
  return h("input", {
    type: "number", step, min, max, value: el[key], "data-field": key,
    onchange: (e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) commit(() => { find()[key] = v; }); },
  });
}
function textInput(el, key, attrs = {}) {
  return h("input", { value: el[key] ?? "", "data-field": key, ...attrs, onchange: (e) => commit(() => { find()[key] = e.target.value; }) });
}
function setField(key, v) { commit(() => { const el = find(); if (v === undefined) delete el[key]; else el[key] = v; }); }

function renderInspector() {
  const box = $("#insp");
  box.innerHTML = "";
  const el = find();
  if (!el) return renderMapSettings(box);
  const list = S.sel.list;
  const head = h("div", { class: "insp-head" },
    h("h3", {}, list === "objects" ? (el.asset ? "Asset picture" : PROPS[el.type].label) : LABEL[list]),
    h("div", { class: "btns" },
      h("button", { title: "Duplicate (Ctrl+D)", onclick: duplicate }, "Duplicate"),
      h("button", { class: "danger", title: "Delete (Del)", onclick: deleteSel }, "Delete")));
  add(box, head);
  const shapeFields = () => {
    const f = [];
    if (el.shape === "rect") f.push(h("div", { class: "row4" }, field("X", numInput(el, "x")), field("Y", numInput(el, "y")), field("W", numInput(el, "w")), field("H", numInput(el, "h"))));
    if (el.shape === "circle") f.push(h("div", { class: "row4" }, field("X", numInput(el, "x")), field("Y", numInput(el, "y")), field("Radius", numInput(el, "r"))));
    if (el.shape === "ellipse") f.push(h("div", { class: "row4" }, field("X", numInput(el, "x")), field("Y", numInput(el, "y")), field("RX", numInput(el, "rx")), field("RY", numInput(el, "ry"))));
    if (el.shape === "path") f.push(field("Width (squares)", numInput(el, "width", { step: 0.25, min: 0.25 })));
    if (el.points) f.push(h("p", { class: "help" }, `${el.points.length} points. Drag the white handles; the small dots add a point.`));
    return f;
  };
  const order = h("div", { class: "btns order" },
    h("button", { onclick: () => reorder("back") }, "To back"), h("button", { onclick: () => reorder("down") }, "Back"),
    h("button", { onclick: () => reorder("up") }, "Forward"), h("button", { onclick: () => reorder("front") }, "To front"));
  switch (list) {
    case "terrain":
      add(box, field("Material", selectEl(matOptions(), el.material, (v) => setField("material", v))),
        field("Edge", selectEl([["", "Auto"], ["rough", "Rough"], ["soft", "Soft"], ["hard", "Hard"]], el.edge || "", (v) => setField("edge", v || undefined))),
        ...shapeFields(),
        (el.edge || MATERIALS[el.material].edge) === "hard" && el.shape !== "path" ? field("Pattern angle°", numInput(el, "angle", { step: 15 })) : null,
        textureFields(el), order);
      break;
    case "rooms":
      add(box, field("Floor", selectEl(matOptions(), el.floor, (v) => setField("floor", v))),
        field("Walls", selectEl(wallOptions(), el.wall, (v) => setField("wall", v))),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: el.rough, onchange: (e) => setField("rough", e.target.checked) }), "Rough cave edge"),
        field("Floor pattern angle°", numInput(el, "angle", { step: 15 })),
        textureFields(el), ...shapeFields(), order);
      break;
    case "walls":
      add(box, field("Material", selectEl(wallOptions(), el.material, (v) => setField("material", v))),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: el.closed, onchange: (e) => setField("closed", e.target.checked) }), "Closed loop"),
        h("p", { class: "help" }, `${el.points.length} points.`));
      break;
    case "doors":
      add(box, field("Type", selectEl(doorOptions(), el.type, (v) => setField("type", v))),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: el.open, onchange: (e) => setField("open", e.target.checked) }), "Starts open"),
        h("p", { class: "help" }, DOORS[el.type].fog === "door" ? "Becomes a Dynamic Fog door (blocks sight until opened)." : "See-through opening in fog."));
      break;
    case "objects": {
      const def = PROPS[el.type];
      const lightOn = el.light !== false && (typeof el.light === "number" || def.light);
      if (el.asset) {
        add(box, assetCard(el.asset, () => pickAssetDialog("Change picture", (e) => commit((m) => { const x = m.objects.find((q) => q.id === el.id); x.asset = e.name; const fp = footprint(e.name); if (fp) { x.w = fp[0]; x.h = fp[1]; } }))),
          h("div", { class: "row4" }, field("X", numInput(el, "x")), field("Y", numInput(el, "y")), field("W", numInput(el, "w", { step: 0.25 })), field("H", numInput(el, "h", { step: 0.25 }))),
          h("div", { class: "row4" }, field("Rotation°", numInput(el, "rotation", { step: 15 })),
            field("Layer", selectEl([["", "Auto"], ["floor", "Floor"], ["object", "Object"], ["canopy", "Over all"]], el.layer || "", (v) => setField("layer", v || undefined)))),
          h("label", { class: "check" }, h("input", { type: "checkbox", checked: !!el.flip, onchange: (e) => setField("flip", e.target.checked || undefined) }), "Mirror"),
          field("Acts like", selectEl([["asset", "Nothing (just a picture)"], ...propOptions()], el.type, (v) => setField("type", v)), "A built-in object it stands for: gives its light, fog blocking and animation, and is drawn where the picture isn't available."),
          h("label", { class: "check" }, h("input", { type: "checkbox", checked: !!lightOn, onchange: (e) => setField("light", e.target.checked ? def.light || 20 : false) }), "Gives off light"),
          lightOn ? field("Light radius (ft)", h("input", { type: "number", step: 5, min: 5, value: typeof el.light === "number" ? el.light : def.light, onchange: (e) => setField("light", +e.target.value) })) : null,
          lightOn ? h("label", { class: "check", title: "Off: painted glow and flicker only, no light marker in Owlbear (saves fog performance)" }, h("input", { type: "checkbox", checked: el.fogLight !== false, onchange: (e) => setField("fogLight", e.target.checked ? undefined : false) }), "Reveals fog in Owlbear") : null,
          field("Blocks sight in fog", selectEl([["", "Default"], ["yes", "Yes"], ["no", "No"]], el.sight === true ? "yes" : el.sight === false ? "no" : "", (v) => setField("sight", v === "" ? undefined : v === "yes"))),
          order);
        break;
      }
      add(box, field("Type", selectEl(propOptions(), el.type, (v) => setField("type", v))),
        h("div", { class: "row4" }, field("X", numInput(el, "x")), field("Y", numInput(el, "y")), field("W", numInput(el, "w", { step: 0.25 })), field("H", numInput(el, "h", { step: 0.25 }))),
        h("div", { class: "row4" }, field("Rotation°", numInput(el, "rotation", { step: 15 })), field("Variant", numInput(el, "variant", { step: 1, min: 0 }))),
        h("div", { class: "row-color" }, field("Colour", h("input", { type: "color", value: el.color && el.color.startsWith("#") && el.color.length === 7 ? el.color : "#888888", onchange: (e) => setField("color", e.target.value) })),
          el.color ? h("button", { onclick: () => setField("color", undefined) }, "Default colour") : null),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: !!lightOn, onchange: (e) => setField("light", e.target.checked ? def.light || 20 : false) }), "Gives off light"),
        lightOn ? field("Light radius (ft)", h("input", { type: "number", step: 5, min: 5, value: typeof el.light === "number" ? el.light : def.light, onchange: (e) => setField("light", +e.target.value) })) : null,
          lightOn ? h("label", { class: "check", title: "Off: painted glow and flicker only, no light marker in Owlbear (saves fog performance)" }, h("input", { type: "checkbox", checked: el.fogLight !== false, onchange: (e) => setField("fogLight", e.target.checked ? undefined : false) }), "Reveals fog in Owlbear") : null,
        field("Blocks sight in fog", selectEl([["", "Default"], ["yes", "Yes"], ["no", "No"]], el.sight === true ? "yes" : el.sight === false ? "no" : "", (v) => setField("sight", v === "" ? undefined : v === "yes"))),
        order);
      break;
    }
    case "lights":
      add(box, h("div", { class: "row4" }, field("X", numInput(el, "x", { step: 0.25 })), field("Y", numInput(el, "y", { step: 0.25 })), field("Radius ft", numInput(el, "radius", { step: 5, min: 5 }))),
        field("Colour", h("input", { type: "color", value: el.color, onchange: (e) => setField("color", e.target.value) })),
        h("label", { class: "check", title: "Off: painted glow only, no light marker in Owlbear (saves fog performance)" }, h("input", { type: "checkbox", checked: el.fogLight !== false, onchange: (e) => setField("fogLight", e.target.checked ? undefined : false) }), "Reveals fog in Owlbear"));
      break;
    case "areas":
      add(box, h("div", { class: "row4" }, field("Key", textInput(el, "key")), field("X", numInput(el, "x")), field("Y", numInput(el, "y"))),
        field("Label", textInput(el, "label", { placeholder: "e.g. Guard room" })),
        field("Notes (GM)", h("textarea", { rows: 4, "data-field": "notes", onchange: (e) => setField("notes", e.target.value) }, el.notes || "")));
      break;
    case "markers":
      add(box, field("Label", textInput(el, "label", { placeholder: "e.g. Cultists x3" })),
        h("div", { class: "row4" }, field("X", numInput(el, "x")), field("Y", numInput(el, "y")), field("Size", numInput(el, "size", { step: 0.5, min: 0.5 }))),
        field("Colour", selectEl(Object.keys(MARKER_COLORS).map((c) => [c, c]), el.color, (v) => setField("color", v))),
        h("div", { class: "row4" },
          field("Token", selectEl(tokenOptions(el.token), el.token || "", (v) => { commit((m) => { const x = m.markers.find((q) => q.id === el.id); if (v) { x.token = v; x.count = x.count || 1; } else { delete x.token; delete x.count; } }); refreshPanels(); })),
          el.token ? field("Count", numInput(el, "count", { step: 1, min: 1, max: 30 })) : null),
        el.token ? null : field("Loot here (one per line)", h("textarea", { rows: 4, "data-field": "loot", placeholder: "85 gp\nPotion of Healing | behind the loose brick", onchange: (e) => {
          const loot = e.target.value.split("\n").map(lootEntry).filter(Boolean);
          commit((m) => { const x = m.markers.find((q) => q.id === el.id); if (loot.length) { x.loot = loot; x.color = "yellow"; } else delete x.loot; }); refreshPanels();
        } }, (el.loot || []).map((x) => x.name + (x.note ? ` | ${x.note}` : "")).join("\n"))),
        h("p", { class: "help" }, el.loot?.length ? "In Owlbear: right-click this marker and pick Loot, or open the Loot list in Battle Maps." : "Battle Tokens places this many of the token here when you click Place encounter. Or list loot, and tick it off in Owlbear as the party takes it."));
      break;
    case "hazards":
      add(box, field("Kind", selectEl([["difficult", "Difficult terrain"], ["hazard", "Hazard / trap"], ["cover", "Cover"], ["elevation", "Elevation"]], el.kind, (v) => setField("kind", v))),
        field("Label", textInput(el, "label")), ...shapeFields(), order);
      break;
  }
}

function renderMapSettings(box) {
  const m = S.map;
  const setMap = (k, v) => commit((mm) => { mm[k] = v; });
  const issues = lintMap(m);
  add(box, h("h3", {}, "Map settings"),
    field("Title", h("input", { value: m.title, onchange: (e) => setMap("title", e.target.value) })),
    field("Guide / scene", h("input", { value: m.guide, placeholder: "e.g. Arc 3 Part 2, Scene 4", onchange: (e) => setMap("guide", e.target.value) })),
    h("div", { class: "row4" },
      field("Width", h("input", { type: "number", min: 4, max: 120, value: m.width, onchange: (e) => { setMap("width", +e.target.value); fit(); } })),
      field("Height", h("input", { type: "number", min: 4, max: 120, value: m.height, onchange: (e) => { setMap("height", +e.target.value); fit(); } })),
      field("Scale", h("input", { value: m.scale, onchange: (e) => setMap("scale", e.target.value) }))),
    field("Base ground", selectEl(matOptions(), m.base, (v) => setMap("base", v))),
    textureFields(m, { key: "baseTexture", scaleKey: "baseTextureScale", label: "Base ground picture" }),
    field("Lighting", selectEl(Object.entries(LIGHTING).map(([k, v]) => [k, v.label]), m.lighting, (v) => setMap("lighting", v))),
    field("Ground look", selectEl([["photo", "Photo textures"], ["painted", "Painted"]], m.textures === "painted" ? "painted" : "photo", (v) => setMap("textures", v)),
      "Photo: free CC0 photo textures for floors and ground. Painted: the original drawn look."),
    h("label", { class: "check", title: "Flames, water, lava, crystals and glowing mushrooms animate in Owlbear" }, h("input", { type: "checkbox", checked: m.animate !== false, onchange: (e) => setMap("animate", e.target.checked) }), "Animated overlays in Owlbear"),
    h("div", { class: "row-color" }, field("Seed", h("input", { type: "number", value: m.seed, onchange: (e) => setMap("seed", +e.target.value) })),
      h("button", { title: "New random look for textures and props", onclick: () => setMap("seed", Math.floor(Math.random() * 1e9)) }, "Reroll")),
    field("Notes", h("textarea", { rows: 3, onchange: (e) => setMap("notes", e.target.value) }, m.notes || "")),
    issues.length ? h("div", { class: "issues" }, h("b", {}, "Checks"), ...issues.map((i) => h("div", {}, i))) : null,
    h("p", { class: "help" }, `${m.width}×${m.height} squares · ${m.rooms.length} rooms · ${m.doors.length} doors · ${m.objects.length} objects · ${m.areas.length} keys`),
    S.missingAssets?.length ? h("div", { class: "issues" }, h("b", {}, `${S.missingAssets.length} picture(s) not found`),
      h("div", {}, "Shown as labelled boxes here and left out of exports. Connect your asset folder (Object tool → My assets) to load them."),
      ...S.missingAssets.slice(0, 6).map((n) => h("div", {}, `· ${n}`))) : null,
    h("h3", { class: "gap" }, "My assets"),
    folderBox());
}

// ---------------------------------------------------------------- asset folder UI

function folderBox() {
  const st = assets.status();
  const box = h("div", { class: "folder" });
  const choose = async () => {
    toast("Reading your folder… this can take a moment for big collections.");
    const r = await assets.chooseFolder((m) => setBusyLabel(m));
    setBusyLabel("");
    if (r.indexed) toast(`Found ${r.indexed.toLocaleString()} images in “${r.root}”.`);
    refreshPanels(); renderToolOptions(); schedulePreview(10);
  };
  if (!st.indexed) {
    box.append(h("p", { class: "help" }, "Point the editor at your own asset folder (for example your Forgotten Adventures collection) to use its pictures for objects and floors. The images stay on this computer: nothing is uploaded or published."),
      h("button", { class: "primary", onclick: choose }, "Choose asset folder…"));
    return box;
  }
  box.append(h("p", { class: "help" }, st.connected ? `“${st.root}”: ${st.indexed.toLocaleString()} images.` : `“${st.root}”: ${st.indexed.toLocaleString()} names remembered. Pictures already used on maps still load; to add new ones, ${st.canReconnect ? "reconnect" : "choose"} the folder.`),
    h("div", { class: "btns" },
      st.canReconnect ? h("button", { class: "primary", onclick: async () => { await assets.reconnect(); refreshPanels(); renderToolOptions(); schedulePreview(10); } }, "Reconnect folder") : null,
      h("button", { onclick: choose }, st.connected ? "Change folder" : "Choose folder"),
      h("button", { title: "A text file of the picture names (no images) for Claude, so maps it writes can use your assets", onclick: () => {
        const a = h("a", { href: URL.createObjectURL(new Blob([assets.exportList()], { type: "text/plain" })), download: "asset-list.txt" });
        document.body.append(a); a.click(); a.remove();
      } }, "Export name list for Claude")),
    field("Pixels per square", h("input", { type: "number", min: 20, step: 10, value: assets.pixelsPerSquare(), onchange: (e) => assets.setPixelsPerSquare(+e.target.value) }), "Only for pictures whose names don't give a size (textures, mostly); names ending in _2x3 size themselves. Learned automatically from the first sized picture you use."));
  return box;
}

function setBusyLabel(m) { const b = $("#busy"); if (!b) return; b.textContent = m || "Rendering…"; b.classList.toggle("on", !!m); }

const ASSET_CATS = [["", "All"], ["prop", "Objects"], ["texture", "Textures"], ["structure", "Structures"], ["token", "Tokens"]];
function assetBrowser({ picked, onPick, cat = "", ctx = "object" }) {
  const wrap = h("div", { class: "assets" });
  const st = assets.status();
  if (!st.indexed) { wrap.append(folderBox()); return wrap; }
  S.assetUis ??= {};
  const ui = (S.assetUis[ctx] ??= { q: "", cat });
  const grid = h("div", { class: "asset-grid" });
  const note = h("p", { class: "help" });
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) if (en.isIntersecting) {
      io.unobserve(en.target);
      const cv = en.target.querySelector("canvas");
      assets.thumbnail(en.target.dataset.name, 112).then((bm) => {
        if (!bm) { en.target.classList.add("nothumb"); return; }
        const cx = cv.getContext("2d"), k = Math.min(cv.width / bm.width, cv.height / bm.height);
        cx.drawImage(bm, (cv.width - bm.width * k) / 2, (cv.height - bm.height * k) / 2, bm.width * k, bm.height * k);
      });
    }
  }, { root: null, rootMargin: "200px" });
  const fill = () => {
    grid.innerHTML = "";
    const res = assets.search(ui.q, ui.cat, 240);
    note.textContent = res.length >= 240 ? "First 240 matches: search to narrow it down." : `${res.length} match${res.length === 1 ? "" : "es"}.`;
    for (const e of res) {
      const fp = footprint(e.name);
      const b = h("button", { class: "asset" + (picked && assetName(picked).toLowerCase() === e.key ? " on" : ""), title: e.path, "data-name": e.name, onclick: () => onPick(e) },
        h("canvas", { width: 112, height: 112 }), h("span", {}, e.name), fp ? h("small", {}, `${fp[0]}×${fp[1]}`) : null);
      grid.append(b);
      io.observe(b);
    }
  };
  let t = 0;
  wrap.append(
    st.connected ? null : h("div", { class: "issues" }, folderBox()),
    h("div", { class: "row-search" },
      h("input", { class: "search", placeholder: "Search your assets (e.g. table round)", value: ui.q, oninput: (e) => { ui.q = e.target.value; clearTimeout(t); t = setTimeout(fill, 180); } }),
      selectEl(ASSET_CATS, ui.cat, (v) => { ui.cat = v; fill(); })),
    note, grid);
  fill();
  return wrap;
}

function assetCard(ref, onChange) {
  const cv = h("canvas", { width: 72, height: 72 });
  assets.thumbnail(ref, 96).then((bm) => { if (bm) { const cx = cv.getContext("2d"), k = Math.min(72 / bm.width, 72 / bm.height); cx.drawImage(bm, (72 - bm.width * k) / 2, (72 - bm.height * k) / 2, bm.width * k, bm.height * k); } });
  const missing = !assetImage(ref);
  return h("div", { class: "asset-card" + (missing ? " missing" : "") }, cv,
    h("div", {}, h("b", { title: ref }, assetName(ref)), missing ? h("small", {}, "Picture not loaded here") : null, h("button", { onclick: onChange }, "Change…")));
}

function pickAssetDialog(title, onPick, cat = "") {
  let close;
  const body = assetBrowser({ cat, ctx: cat || "dialog", onPick: async (e) => { await assets.loadForMap([e.name]); onPick(e); close(); schedulePreview(10); } });
  close = dialog(title, body, [["Cancel"]]);
}

function textureFields(el, { key = "texture", scaleKey = "textureScale", label = "Picture texture" } = {}) {
  const set = (fn) => commit((m) => { const x = el === S.map ? m : findIn(m, el.id); fn(x); });
  if (!el[key]) return h("div", { class: "field" }, h("span", {}, label),
    h("button", { onclick: () => pickAssetDialog("Pick a texture", (e) => set((x) => { x[key] = e.name; }), "texture") }, "Use a picture from my assets…"));
  return h("div", { class: "field" }, h("span", {}, label),
    assetCard(el[key], () => pickAssetDialog("Pick a texture", (e) => set((x) => { x[key] = e.name; }), "texture")),
    h("div", { class: "row-color" },
      field("Tile size (squares)", h("input", { type: "number", min: 0.5, step: 0.5, value: el[scaleKey] ?? "", placeholder: "auto", onchange: (e) => set((x) => { const v = +e.target.value; if (v > 0) x[scaleKey] = v; else delete x[scaleKey]; }) })),
      h("button", { onclick: () => set((x) => { delete x[key]; delete x[scaleKey]; }) }, "Remove")));
}

function findIn(m, id) {
  for (const list of LISTS) { const x = m[list].find((q) => q.id === id); if (x) return x; }
  return null;
}

function renderOutline() {
  const box = $("#outline");
  box.innerHTML = "";
  const order = ["areas", "markers", "rooms", "terrain", "walls", "doors", "objects", "lights", "hazards"];
  for (const list of order) {
    const arr = S.map[list];
    if (!arr.length) continue;
    const det = h("details", { open: list === "areas" || list === "markers" || S.sel?.list === list });
    det.append(h("summary", {}, `${list === "terrain" ? "Terrain" : LABEL[list] + "s"} (${arr.length})`));
    for (const el of arr) {
      const name = list === "areas" ? `${el.key} ${el.label}` : list === "markers" ? el.label || "Marker" : list === "objects" ? (el.asset ? assetName(el.asset) : PROPS[el.type].label) : list === "terrain" ? `${MATERIALS[el.material].label} (${el.shape})` : list === "rooms" ? `${MATERIALS[el.floor].label} room` : list === "walls" ? `${WALLS[el.material].label} wall` : list === "doors" ? DOORS[el.type].label : list === "hazards" ? el.label || el.kind : `Light ${el.radius} ft`;
      det.append(h("button", { class: "ol" + (S.sel?.id === el.id ? " on" : ""), onclick: () => { S.sel = { list, id: el.id }; setTool("select"); refreshPanels(); centerOn(el); } }, name));
    }
    box.append(det);
  }
}

function centerOn(el) {
  const p = el.x != null ? [el.x, el.y] : el.points ? el.points[0] : el.from ? el.from : null;
  if (!p) return;
  const r = view.getBoundingClientRect();
  const [sx, sy] = toScreen(p[0], p[1]);
  if (sx < 40 || sy < 40 || sx > r.width - 40 || sy > r.height - 40) {
    S.view.ox += r.width / 2 - sx; S.view.oy += r.height / 2 - sy;
  }
  paint();
}

function refreshPanels() {
  renderInspector();
  renderOutline();
  refreshTop();
}

function refreshTop() {
  $("#title").textContent = S.map.title;
  $("#undo").disabled = !S.history.length;
  $("#redo").disabled = !S.future.length;
  $("#grid").classList.toggle("on", S.showGrid);
  $("#gm").classList.toggle("on", S.showGm);
}

// ---------------------------------------------------------------- dialogs, files, export

function toast(msg, kind = "", action = null) {
  const t = h("div", { class: "toast " + kind }, msg);
  if (action) t.append(" ", h("button", { class: "toast-act", onclick: () => { action[1](); t.remove(); } }, action[0]));
  $("#toasts").append(t);
  const ms = action ? 10000 : kind === "error" ? 6000 : 3200;
  setTimeout(() => t.classList.add("out"), ms);
  setTimeout(() => t.remove(), ms + 600);
}

function dialog(title, body, buttons) {
  const bg = h("div", { class: "dlg-bg" });
  const close = () => bg.remove();
  const dlg = h("div", { class: "dlg" }, h("h2", {}, title), body,
    h("div", { class: "dlg-btns" }, buttons.map(([label, fn, cls]) => h("button", { class: cls || "", onclick: async () => { if ((await fn?.()) !== false) close(); } }, label))));
  bg.append(dlg);
  bg.addEventListener("mousedown", (e) => { if (e.target === bg) close(); });
  document.body.append(bg);
  return close;
}

function loadMap(map, { warnings = [], keepView = false, save = true } = {}) {
  S.map = map;
  S.placeholder = !save;
  S.sel = null; S.draft = null; S.history = []; S.future = [];
  S.preview = { canvas: null, ppc: 0, gen: S.preview.gen + 1 };
  if (save) try { lib.saveMap(map); localStorage.setItem("battle-maps:last", map.id); } catch {}
  refreshPanels();
  if (!keepView) fit();
  schedulePreview(10);
  if (warnings.length) toast(`Loaded with ${warnings.length} warning(s): ${warnings.slice(0, 2).join("; ")}`, "warn");
}

function importText(text) {
  const { map, warnings } = lib.parseMapText(text);
  const existing = lib.getMap(map.id);
  if (existing && JSON.stringify(existing) !== JSON.stringify(map)) {
    // same id, different content: keep both
    map.id = lib.uniqueId(map.id);
  }
  loadMap(map, { warnings });
  const { added } = tlib.importTokens(map.tokens);
  resolveLibrary(tlib, normalizeToken).catch(() => {});
  toast(`Opened “${map.title}”${added.length ? ` and added ${added.length} token(s) to Battle Tokens` : ""}`);
}

// Tokens a marker can point at: the map's own list plus the Battle Tokens library
function tokenOptions(current) {
  const seen = new Map();
  for (const t of S.map.tokens || []) seen.set(t.id, t.name);
  for (const e of tlib.listTokens()) if (!seen.has(e.id)) seen.set(e.id, e.name);
  if (current && !seen.has(current)) seen.set(current, `${current} (missing)`);
  return [["", "None"], ...[...seen].map(([id, name]) => [id, name])];
}

function openDialog() {
  const listEl = h("div", { class: "lib" });
  let close;
  for (const e of lib.listMaps()) {
    listEl.append(h("div", { class: "lib-item" },
      e.thumb ? h("img", { src: e.thumb, alt: "" }) : h("div", { class: "nothumb" }),
      h("div", { class: "lib-meta" }, h("b", {}, e.title), h("small", {}, `${e.width}×${e.height} · ${new Date(e.updated).toLocaleString()}`)),
      h("div", { class: "btns" },
        h("button", { onclick: () => { loadMap(lib.getMap(e.id)); close(); } }, "Open"),
        h("button", { class: "danger", onclick: (ev) => { if (confirm(`Delete “${e.title}” from this browser?`)) { lib.deleteMap(e.id); ev.target.closest(".lib-item").remove(); } } }, "Delete"))));
  }
  if (!listEl.children.length) listEl.append(h("p", { class: "help" }, "No saved maps yet."));
  const file = h("input", { type: "file", accept: ".json,application/json,text/plain", style: "display:none", onchange: async (e) => { const f = e.target.files[0]; if (!f) return; try { importText(await f.text()); close(); } catch (err) { toast(err.message, "error"); } } });
  // Clear all: confirm in place, then start a fresh unsaved map; undo from the toast
  const askClear = () => {
    const n = lib.listMaps().length;
    if (!n) return;
    listEl.innerHTML = "";
    listEl.append(h("div", { class: "clear-confirm" },
      h("p", {}, `Delete all ${n} saved map${n === 1 ? "" : "s"} from this browser? Scenes you already made in Owlbear stay.`),
      h("div", { class: "btns" },
        h("button", { class: "danger", onclick: () => {
          const prev = S.placeholder ? null : S.map?.id;
          const old = lib.clearMaps();
          clearTimeout(saveTimer);
          const m = newMap({ title: "New map" }); m.id = "new-map";
          loadMap(m, { save: false });
          close();
          toast(`Cleared ${n} saved map${n === 1 ? "" : "s"}.`, "", ["Undo", () => {
            lib.restoreMaps(old);
            if (S.placeholder && prev && lib.getMap(prev)) loadMap(lib.getMap(prev));
            toast(`Restored ${n} map${n === 1 ? "" : "s"}.`);
          }]);
        } }, "Clear all"),
        h("button", { onclick: () => { close(); openDialog(); } }, "Cancel"))));
  };
  close = dialog("Open a map", h("div", {}, listEl, file), [
    ["From file…", () => { file.click(); return false; }],
    ["Paste JSON…", () => { pasteDialog(); }],
    ["Clear all…", () => { askClear(); return false; }, "danger"],
    ["Cancel"],
  ]);
}

function pasteDialog() {
  const ta = h("textarea", { rows: 14, class: "paste", placeholder: "Paste the map JSON (the ```json block from Claude works too)" });
  dialog("Paste a map", ta, [
    ["Open", () => { try { importText(ta.value); } catch (e) { toast(e.message, "error"); return false; } }, "primary"],
    ["Cancel"],
  ]);
  setTimeout(() => ta.focus(), 30);
}

function newDialog() {
  const st = { title: "New map", width: 24, height: 18, base: "grass", lighting: "day" };
  const body = h("div", {},
    field("Title", h("input", { value: st.title, oninput: (e) => (st.title = e.target.value) })),
    h("div", { class: "row4" },
      field("Width", h("input", { type: "number", min: 4, max: 120, value: st.width, oninput: (e) => (st.width = +e.target.value) })),
      field("Height", h("input", { type: "number", min: 4, max: 120, value: st.height, oninput: (e) => (st.height = +e.target.value) }))),
    field("Base ground", selectEl(matOptions(), st.base, (v) => (st.base = v))),
    field("Lighting", selectEl(Object.entries(LIGHTING).map(([k, v]) => [k, v.label]), st.lighting, (v) => (st.lighting = v))));
  dialog("New map", body, [
    ["Create", () => { const m = newMap(st); m.id = lib.uniqueId(slugify(st.title)); loadMap(m); }, "primary"],
    ["Cancel"],
  ]);
}

function download(blob, name) {
  const a = h("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function downloadJson() {
  download(new Blob([JSON.stringify(S.map, null, 2)], { type: "application/json" }), `${S.map.id}.json`);
}

function exportDialog() {
  const st = { ppc: 150, gm: false, grid: false, format: "image/png" };
  const body = h("div", {},
    field("Version", seg([[false, "Player (clean)"], [true, "GM (keys, markers, hazards)"]], st.gm, () => {})),
    field("Pixels per square", selectEl([["70", "70 (small)"], ["100", "100"], ["150", "150 (Owlbear default)"], ["200", "200 (print)"]], "150", (v) => (st.ppc = +v))),
    field("Format", selectEl([["image/png", "PNG"], ["image/webp", "WebP (smaller)"], ["image/jpeg", "JPEG"], ["uvtt", "Universal VTT .dd2vtt (Smoke & Spectre import)"]], st.format, (v) => (st.format = v))),
    h("label", { class: "check" }, h("input", { type: "checkbox", onchange: (e) => (st.grid = e.target.checked) }), "Draw grid lines into the image"));
  body.querySelectorAll(".seg button").forEach((b, i) => b.addEventListener("click", () => { st.gm = i === 1; body.querySelectorAll(".seg button").forEach((x, j) => x.classList.toggle("on", j === i)); }));
  dialog("Export image", body, [
    ["Export", async () => {
      toast("Rendering… this can take a few seconds for big maps.");
      setBusy(true);
      if (st.format === "uvtt") {
        try { await downloadUvtt(S.map, () => {}); toast("Saved the .dd2vtt. Import it with Smoke & Spectre's Import (format UVTT)."); }
        catch (e) { toast("Export failed: " + e.message, "error"); }
        setBusy(false);
        return;
      }
      try {
        await assets.loadForMap(assets.refsOf(S.map));
        const c = await renderMap(S.map, browserEnv, { ppc: st.ppc, gm: st.gm, grid: st.grid, placeholders: false });
        const blob = await new Promise((r) => c.toBlob(r, st.format, 0.9));
        const ext = st.format === "image/png" ? "png" : st.format === "image/webp" ? "webp" : "jpg";
        download(blob, `${S.map.id}${st.gm ? "-gm" : ""}.${ext}`);
      } catch (e) { toast("Export failed: " + e.message, "error"); }
      setBusy(false);
    }, "primary"],
    ["Cancel"],
  ]);
}

async function owlbearAction(kind) {
  const prog = h("div", { class: "prog" }, h("div", { class: "bar" }), h("p", {}, "Starting…"));
  const close = dialog(kind === "scene" ? "Create Owlbear scene" : "Upload map image", prog, [["Close"]]);
  const update = (msg, p) => { prog.querySelector("p").textContent = msg; prog.querySelector(".bar").style.width = `${Math.round(p * 100)}%`; };
  try {
    if (kind === "scene") await createScene(S.map, update);
    else await uploadMapImage(S.map, update);
  } catch (e) {
    update("Failed: " + (e?.message || e), 1);
    prog.classList.add("err");
  }
}

// ---------------------------------------------------------------- boot

function buildUi() {
  document.body.append(
    h("header", { id: "top" },
      h("div", { class: "brand" }, "Battle Maps"),
      h("div", { id: "title", class: "doc-title", title: "Map title (edit in Map settings)" }),
      h("div", { class: "spacer" }),
      h("button", { onclick: newDialog }, "New"),
      h("button", { onclick: openDialog }, "Open"),
      h("button", { onclick: downloadJson, title: "Download the map file (Ctrl+S)" }, "Save file"),
      h("button", { onclick: exportDialog }, "Export image"),
      h("span", { class: "sep" }),
      h("button", { id: "undo", onclick: undo, title: "Undo (Ctrl+Z)" }, "Undo"),
      h("button", { id: "redo", onclick: redo, title: "Redo (Ctrl+Shift+Z)" }, "Redo"),
      h("button", { id: "grid", onclick: () => { S.showGrid = !S.showGrid; refreshTop(); paint(); }, title: "Grid (G)" }, "Grid"),
      h("button", { id: "gm", onclick: () => { S.showGm = !S.showGm; refreshTop(); paint(); }, title: "Show GM keys, markers and hazards" }, "GM layer"),
      h("button", { onclick: fit, title: "Fit (0)" }, "Fit"),
      h("span", { class: "obr-only sep" }),
      h("button", { class: "obr-only primary", onclick: () => owlbearAction("scene") }, "Create Owlbear scene"),
      h("button", { class: "obr-only", onclick: () => owlbearAction("image") }, "Upload image only"),
      h("button", { class: "obr-only", onclick: () => OBR.modal.close(MODAL_ID) }, "Close")),
    h("main", {},
      h("nav", { id: "tools" }, TOOLS.map(([id, name, key, path]) => h("button", { "data-tool": id, title: `${name} (${key})`, onclick: () => setTool(id) }, icon(path), h("span", {}, name)))),
      h("aside", { id: "left" }, h("div", { id: "toolopts" })),
      h("section", { id: "stage" }, h("canvas", { id: "view" }), h("div", { id: "busy" }, "Rendering…"), h("div", { id: "cursor" })),
      h("aside", { id: "right" }, h("div", { id: "insp" }), h("div", { id: "outline" }))),
    h("div", { id: "toasts" }));
}

async function boot() {
  buildUi();
  assets.init().then(() => { refreshPanels(); renderToolOptions(); }).catch(() => {});
  // photo ground textures: swatches show them once loaded
  loadPhotos(browserEnv).then(() => { for (const k of [...iconCache.keys()]) if (k.startsWith("sw|")) iconCache.delete(k); refreshPanels(); renderToolOptions(); }).catch(() => {});
  view = $("#view");
  vctx = view.getContext("2d");
  view.addEventListener("pointerdown", onPointerDown);
  view.addEventListener("pointermove", onPointerMove);
  view.addEventListener("pointerup", onPointerUp);
  view.addEventListener("pointerleave", () => { S.cursor = null; paint(); });
  view.addEventListener("wheel", onWheel, { passive: false });
  view.addEventListener("contextmenu", (e) => e.preventDefault());
  view.addEventListener("dblclick", () => { if (S.draft) finishDraft(); });
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKeyUp);
  new ResizeObserver(resize).observe($("#stage"));

  const params = new URLSearchParams(location.search);
  let last = null;
  try { last = localStorage.getItem("battle-maps:last"); } catch {}
  const want = params.get("map") || last;
  let map = params.get("new") ? null : want && lib.getMap(want);
  if (!map) { map = newMap({ title: "New map" }); map.id = lib.uniqueId("new-map"); }
  S.map = map;
  resize();
  setTool("select");
  loadMap(map);

  if (OBR.isAvailable) {
    OBR.onReady(() => { S.inOBR = true; document.body.classList.add("in-obr"); });
  }
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", async (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) try { importText(await f.text()); } catch (err) { toast(err.message, "error"); }
  });
  window.addEventListener("paste", (e) => {
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    const text = e.clipboardData?.getData("text");
    if (text && text.includes("battlemap/1")) { try { importText(text); } catch (err) { toast(err.message, "error"); } }
  });
}

boot();
