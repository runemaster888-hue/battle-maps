// Turning a battle map into an Owlbear Rodeo scene: the rendered map image,
// Dynamic Fog walls/doors/lights, and GM-only markers and hazards (area keys only if switched on).

import { libraryItems } from "../tokens/sync.js";
import OBR, { buildSceneUpload, buildImageUpload, buildCurve, buildText, buildShape, isImage } from "@owlbear-rodeo/sdk";
import { renderMap, collectLights } from "../render.js";
import { browserTexturePack } from "../photos.js";
import { fogWalls, smokeLines, shapePolygon } from "../geometry.js";
import { buildUvtt } from "../uvtt.js";
import { markerColor, markerLoot } from "../spec.js";
import { PROPS } from "../catalog.js";
import { lootMeta, lootLabel, lootLook, takenByMarker } from "./loot.js";

import { PLUGIN, ANIM_KEY, ROOM_ANIM_TOGGLE, LOOT_KEY, LOOT_LABEL_KEY } from "./constants.js";
import { buildAnimSpec } from "../anim.js";
import { torchMeta, validTorch, findTorch, targetLights, lightItem, putOutItem, isDecorative, isLit } from "./torches.js";
export { PLUGIN };
const FOG = "rodeo.owlbear.dynamic-fog";
const SMOKE = "com.battle-system.smoke";

// Which fog extension the walls, doors and lights are made for
export const FOG_SYSTEMS = { smoke: "Smoke & Spectre", dynamic: "Dynamic Fog" };
const FOG_KEY = "battle-maps:fog-system";
export function getFogSystem() {
  try { const v = localStorage.getItem(FOG_KEY); return FOG_SYSTEMS[v] ? v : "smoke"; } catch { return "smoke"; }
}
export function setFogSystem(v) {
  try { localStorage.setItem(FOG_KEY, v); } catch {}
}
// Area keys (A1, A2…) stay in the map file and the editor; in Owlbear they're off by default
const KEYS_KEY = "battle-maps:area-keys";
export function getAreaKeysOn() {
  try { return localStorage.getItem(KEYS_KEY) === "1"; } catch { return false; }
}
export function setAreaKeysOn(on) {
  try { localStorage.setItem(KEYS_KEY, on ? "1" : "0"); } catch {}
}
// The torchlight settings learned from one made by hand (torches.js). Kept in this browser
// and in the room, so the GM's other computer has them too.
const TORCH_KEY = "battle-maps:torch";
const ROOM_TORCH = `${PLUGIN}/torch`;
const AUTOLIGHT_KEY = "battle-maps:autolight";
export async function getTorch() {
  try { const t = JSON.parse(localStorage.getItem(TORCH_KEY)); if (validTorch(t)) return t; } catch {}
  try { const t = (await OBR.room.getMetadata())?.[ROOM_TORCH]; if (validTorch(t)) return t; } catch {}
  return null;
}
async function saveTorch(t) {
  try { localStorage.setItem(TORCH_KEY, JSON.stringify(t)); } catch {}
  try { if (JSON.stringify(t).length < 2000) await OBR.room.setMetadata({ [ROOM_TORCH]: t }); } catch (e) { console.warn("torch settings not shared with the room", e); }
}
export function getAutoLight() {
  try { return localStorage.getItem(AUTOLIGHT_KEY) !== "0"; } catch { return true; }
}
export function setAutoLight(on) {
  try { localStorage.setItem(AUTOLIGHT_KEY, on ? "1" : "0"); } catch {}
}
const importTorch = async () => (getFogSystem() === "smoke" && getAutoLight() ? getTorch() : null);

const SCENE_DPI = 150; // Owlbear's default scene grid size
const MAX_BYTES = 9.5 * 1024 * 1024;

export const browserEnv = {
  createCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; },
  yield: () => new Promise((r) => setTimeout(r, 0)),
  loadTexturePack: browserTexturePack,
};

const toBlob = (canvas, type, q) => new Promise((res) => canvas.toBlob(res, type, q));

// Pick pixels per square so the image stays within sane limits
export function exportPpc(map, wanted = 150) {
  const cells = map.width * map.height;
  const maxPx = 60e6;
  return Math.max(60, Math.min(wanted, Math.floor(Math.sqrt(maxPx / cells))));
}

export async function renderForOwlbear(map, onProgress = () => {}) {
  let ppc = exportPpc(map);
  for (let attempt = 0; attempt < 3; attempt++) {
    onProgress(`Rendering ${map.width}×${map.height} map at ${ppc}px per square…`, 0.1);
    const canvas = await renderMap(map, browserEnv, { ppc, placeholders: false, onProgress: (stage, p) => onProgress(`Rendering: ${stage}…`, 0.1 + p * 0.7) });
    onProgress("Compressing image…", 0.85);
    for (const [type, q] of [["image/webp", 0.9], ["image/webp", 0.8], ["image/jpeg", 0.85], ["image/jpeg", 0.72]]) {
      const blob = await toBlob(canvas, type, q);
      if (blob && blob.type === type && blob.size <= MAX_BYTES) return { blob, ppc, canvas };
    }
    ppc = Math.round(ppc * 0.75);
  }
  throw new Error("The map image is too large to upload. Try a smaller map.");
}

// ---- scene items ----------------------------------------------------------

const meta = (map, kind, extra = {}) => ({ [`${PLUGIN}/map`]: map.id, [`${PLUGIN}/kind`]: kind, ...extra });

// A loot marker without a name is called after what it sits on: "Altar", "Barrel"
function holder(map, m) {
  const near = map.objects.filter((o) => o.type !== "asset" && PROPS[o.type]?.label && (o.layer || PROPS[o.type].layer) !== "floor").map((o) => [Math.hypot(o.x - m.x, o.y - m.y), o]).filter(([d]) => d <= 1).sort((a, b) => a[0] - b[0])[0];
  return near ? PROPS[near[1].type].label : "";
}

// origin: scene position of the map's top-left corner; unit: scene units per square
export function buildSceneItems(map, opts = {}) {
  const { origin = { x: 0, y: 0 }, unit = SCENE_DPI, walls = true, lights = true, gm = true, anim = true, areaKeys = getAreaKeysOn() } = opts;
  const items = [];
  const P = ([x, y]) => ({ x: origin.x + x * unit, y: origin.y + y * unit });

  const fog = opts.fog || getFogSystem();

  // One invisible item covering the map carries the animation data; each
  // player's background script attaches a local shader effect to it.
  const spec = anim ? buildAnimSpec(map) : null;
  if (spec) {
    items.push(
      buildShape()
        .shapeType("RECTANGLE")
        .width(map.width * unit)
        .height(map.height * unit)
        .fillOpacity(0)
        .strokeOpacity(0)
        .strokeWidth(0)
        .layer("MAP")
        .position(P([0, 0]))
        .locked(true)
        .disableHit(true)
        .name("Battle map: animations")
        .metadata(meta(map, "anim", { [ANIM_KEY]: spec }))
        .build()
    );
  }

  if (walls && fog === "dynamic") {
    for (const line of fogWalls(map)) {
      const pos = P(line.points[0]);
      const local = line.points.map(([x, y]) => ({ x: (x - line.points[0][0]) * unit, y: (y - line.points[0][1]) * unit }));
      const m = meta(map, "wall");
      if (line.doors?.length) {
        m[`${FOG}/doors`] = line.doors.map((d) => ({ open: d.open, start: { distance: d.start * unit, index: 0 }, end: { distance: d.end * unit, index: 0 } }));
      }
      items.push(
        buildCurve()
          .points(local)
          .tension(0)
          .closed(!!line.closed)
          .fillOpacity(0)
          .strokeColor("#222222")
          .strokeOpacity(1)
          .strokeWidth(6)
          .layer("FOG")
          .position(pos)
          .locked(true)
          .name(line.prop ? "Battle map: blocking prop" : line.material === "door" ? "Battle map: door" : "Battle map: wall")
          .metadata(m)
          .build()
      );
    }
  }

  if (walls && fog === "smoke") {
    // Smoke & Spectre vision lines: invisible, locked CURVEs on the POINTER
    // layer in absolute scene coordinates, flagged with its metadata.
    const colour = { wall: "#222222", door: "#ff6b3d", window: "#7fd3ff" };
    for (const line of smokeLines(map)) {
      const m = meta(map, line.kind, {
        [`${SMOKE}/isVisionLine`]: true,
        [`${SMOKE}/blocking`]: line.kind === "door" ? !line.open : true,
        [`${SMOKE}/doubleSided`]: true,
      });
      if (line.kind === "door") m[`${SMOKE}/isDoor`] = true;
      if (line.kind === "window") m[`${SMOKE}/isWindow`] = true;
      items.push(
        buildCurve()
          .points(line.points.map(P))
          .tension(0)
          .closed(false)
          .fillOpacity(0)
          .strokeColor(colour[line.kind])
          .strokeOpacity(1)
          .strokeWidth(6)
          .layer("POINTER")
          .position({ x: 0, y: 0 })
          .visible(false)
          .locked(true)
          .name(`Battle map: ${line.secret ? "secret door" : line.prop ? "blocking prop" : line.kind}`)
          .metadata(m)
          .build()
      );
    }
  }

  if (lights && fog === "dynamic") {
    for (const l of collectLights(map)) {
      if (l.fogLight === false) continue;
      items.push(
        buildShape()
          .shapeType("CIRCLE")
          .width(unit * 0.3)
          .height(unit * 0.3)
          .fillOpacity(0)
          .strokeOpacity(0)
          .strokeWidth(0)
          .layer("PROP")
          .position(P([l.x, l.y]))
          .locked(true)
          .name("Battle map: light")
          .metadata(meta(map, "light", {
            [`${FOG}/light`]: { attenuationRadius: (l.radius / 5) * unit, sourceRadius: unit * 0.15, falloff: 1, innerAngle: 360, outerAngle: 360, lightType: "SECONDARY" },
          }))
          .build()
      );
    }
  }

  if (lights && fog === "smoke") {
    // Smoke's light sources are made with "Create Torchlight" on a PROP token; its storage
    // for them isn't published, so these are ready-placed markers. Once the GM has made one
    // torchlight by hand, opts.torch carries its settings and they arrive lit (torches.js).
    const torch = validTorch(opts.torch) ? opts.torch : null;
    for (const l of collectLights(map)) {
      if (l.fogLight === false) continue; // painted glow and flicker only
      items.push(
        buildShape()
          .shapeType("CIRCLE")
          .width(unit * 0.45)
          .height(unit * 0.45)
          .fillColor(l.color || "#ffc070")
          .fillOpacity(0.55)
          .strokeColor("#ffffff")
          .strokeOpacity(0.8)
          .strokeWidth(unit * 0.03)
          .layer("PROP")
          .position(P([l.x, l.y]))
          .visible(torch?.visible === true)
          .locked(false)
          .name(torch ? `Light ${l.radius} ft` : `Light ${l.radius} ft: right-click, Create Torchlight`)
          .description(`Set Smoke's vision range to ${l.radius}.`)
          .metadata(meta(map, "light", { [`${PLUGIN}/lightRadius`]: l.radius, ...(torch ? torchMeta(torch, l.radius) : {}) }))
          .build()
      );
    }
  }

  if (gm) {
    const label = (text, [x, y], { color = "#f5e6c4", size = 0.26, width = 5 } = {}) =>
      buildText()
        .plainText(text)
        .textType("PLAIN")
        .width(unit * width)
        .height(unit * 0.6)
        .fontSize(unit * size)
        .fontWeight(700)
        .textAlign("CENTER")
        .textAlignVertical("MIDDLE")
        .fillColor(color)
        .strokeColor("#000000")
        .strokeWidth(Math.max(2, unit * 0.025))
        .layer("TEXT")
        .position(P([x - width / 2, y - 0.3]))
        .visible(false)
        .locked(true)
        .name(`Battle map: ${text}`)
        .metadata(meta(map, "label"))
        .build();

    if (areaKeys) for (const a of map.areas) items.push(label(a.label ? `${a.key} · ${a.label}` : a.key, [a.x, a.y]));

    for (const m of map.markers) {
      const col = markerColor(m.color), found = markerLoot(m);
      if (found.length) {
        // a loot spot: contents travel on the marker, and the Loot list ticks them off (loot.js)
        const l = { ...lootMeta({ ...m, label: (m.loot?.length && m.label) || holder(map, m) || "Loot" }, found, opts.taken?.get(m.id)), colour: col }, look = lootLook(l, col);
        const spot = buildShape().shapeType("CIRCLE").width(unit * m.size * 0.75).height(unit * m.size * 0.75)
          .fillColor(look.colour).fillOpacity(look.fill).strokeColor(look.colour).strokeOpacity(1).strokeWidth(unit * 0.04)
          .layer("DRAWING").position(P([m.x, m.y])).visible(false).locked(true)
          .name(`Battle map loot: ${l.label}`).metadata(meta(map, "loot", { [LOOT_KEY]: l })).build();
        const text = label(lootLabel(l), [m.x, m.y + m.size * 0.55], { color: "#ffe08a", size: 0.2 });
        text.metadata[LOOT_LABEL_KEY] = spot.id;
        items.push(spot, text);
        continue;
      }
      items.push(
        buildShape().shapeType("CIRCLE").width(unit * m.size * 0.75).height(unit * m.size * 0.75)
          .fillColor(col).fillOpacity(0.3).strokeColor(col).strokeOpacity(1).strokeWidth(unit * 0.04)
          .layer("DRAWING").position(P([m.x, m.y])).visible(false).locked(true)
          .name(`Battle map marker: ${m.label || ""}`).metadata(meta(map, "marker", m.token ? { [`${PLUGIN}/marker`]: { token: m.token, count: m.count || 1, label: m.label || "", unit, size: m.size } } : {})).build()
      );
      if (m.label) items.push(label(m.label, [m.x, m.y + m.size * 0.55], { color: "#ffffff", size: 0.2 }));
    }

    for (const d of map.doors.filter((x) => x.type === "secret")) {
      items.push(label("S (secret door)", [(d.from[0] + d.to[0]) / 2, (d.from[1] + d.to[1]) / 2], { color: "#e0c3ff", size: 0.18, width: 3 }));
    }

    for (const hz of map.hazards) {
      const col = { difficult: "#ffc53d", hazard: "#e5484d", cover: "#3e8ef7", elevation: "#8e4ec6" }[hz.kind] || "#e5484d";
      const common = (b) => b.fillColor(col).fillOpacity(0.18).strokeColor(col).strokeOpacity(0.9).strokeWidth(unit * 0.03).strokeDash([unit * 0.12, unit * 0.08])
        .layer("DRAWING").visible(false).locked(true).name(`Battle map hazard: ${hz.label || hz.kind}`).metadata(meta(map, "hazard"));
      if (hz.shape === "rect") items.push(common(buildShape().shapeType("RECTANGLE").width(hz.w * unit).height(hz.h * unit).position(P([hz.x, hz.y]))).build());
      else if (hz.shape === "circle" || hz.shape === "ellipse") {
        const rx = hz.shape === "circle" ? hz.r : hz.rx, ry = hz.shape === "circle" ? hz.r : hz.ry;
        items.push(common(buildShape().shapeType("CIRCLE").width(rx * 2 * unit).height(ry * 2 * unit).position(P([hz.x, hz.y]))).build());
      } else {
        const pts = hz.shape === "path" ? hz.points : shapePolygon(hz);
        const b = common(buildCurve().points(pts.map(([x, y]) => ({ x: (x - pts[0][0]) * unit, y: (y - pts[0][1]) * unit }))).tension(0).closed(hz.shape !== "path").position(P(pts[0])));
        if (hz.shape === "path") b.fillOpacity(0).strokeWidth(hz.width * unit).strokeOpacity(0.35);
        items.push(b.build());
      }
      if (hz.label) {
        const pts = hz.shape === "rect" ? [[hz.x + hz.w / 2, hz.y + hz.h / 2]] : hz.points ? [hz.points.reduce((a, p) => [a[0] + p[0] / hz.points.length, a[1] + p[1] / hz.points.length], [0, 0])] : [[hz.x, hz.y]];
        items.push(label(hz.label, pts[0], { color: col, size: 0.2 }));
      }
    }
  }
  return items;
}

// ---- actions ----------------------------------------------------------------

// The SDK gives uploads a 5 s reply timeout; Owlbear's folder dialog can stay
// open longer than that, which isn't a failure.
async function upload(fn) {
  try { await fn(); return true; }
  catch (e) { if (/took longer than/i.test(e?.message || "")) return false; throw e; }
}

export async function createScene(map, onProgress = () => {}) {
  const { blob, ppc } = await renderForOwlbear(map, onProgress);
  onProgress("Building walls, doors and lights…", 0.9);
  const image = buildImageUpload(blob)
    .dpi(ppc)
    .name(map.title)
    .description(`${PLUGIN}:${map.id}`)
    .locked(true)
    .build();
  const thumbCanvas = await renderMap(map, browserEnv, { placeholders: false, ppc: Math.max(8, Math.floor(512 / Math.max(map.width, map.height))) });
  const thumbnail = await toBlob(thumbCanvas, "image/jpeg", 0.8);
  const torch = await importTorch();
  const scene = buildSceneUpload()
    .name(map.title)
    .baseMap(image)
    .items([...buildSceneItems(map, { torch }), ...(await libraryItems())])
    .fogFilled(true)
    .gridScale(map.scale || "5ft")
    .thumbnail(thumbnail)
    .build();
  onProgress("Choose a folder in the Owlbear dialog to save the scene.", 0.95);
  const done = await upload(() => OBR.assets.uploadScenes([scene]));
  const tail = getFogSystem() !== "smoke" ? "" : torch ? " Its torches are already lit." : " Lights are hidden markers: make one a torchlight (right-click, Create Torchlight), then press Light all torches.";
  onProgress((done ? "Scene uploaded. Open it from your Owlbear scenes." : "Owlbear's upload window is open: pick a folder there to finish.") + tail, 1);
}

// Upload just the image to Owlbear storage (to drop into any scene by hand)
export async function uploadMapImage(map, onProgress = () => {}) {
  const { blob, ppc } = await renderForOwlbear(map, onProgress);
  const image = buildImageUpload(blob).dpi(ppc).name(map.title).description(`${PLUGIN}:${map.id}`).build();
  onProgress("Choose a folder in the Owlbear dialog.", 0.95);
  await upload(() => OBR.assets.uploadImages([image], "MAP"));
  onProgress("Map image sent to Owlbear. Drag it into a scene, select it, then use “Walls → selected map”.", 1);
}

// Remove this map's walls/lights/labels from the current scene
export async function removeMapItems(mapId) {
  const items = await OBR.scene.items.getItems((it) => it.metadata?.[`${PLUGIN}/map`] === mapId);
  if (items.length) await OBR.scene.items.deleteItems(items.map((i) => i.id));
  return items.length;
}

// Rebuild walls etc. aligned to the image the GM has selected
export async function addToSelectedMap(map, onProgress = () => {}) {
  const sel = await OBR.player.getSelection();
  if (!sel?.length) throw new Error("Select the map image in the scene first.");
  const items = await OBR.scene.items.getItems(sel);
  const img = items.find(isImage);
  if (!img) throw new Error("The selection isn't an image. Select the map image itself.");
  if (img.rotation && Math.abs(img.rotation % 360) > 0.01) throw new Error("Rotated maps aren't supported. Set the map's rotation to 0 first.");
  const sceneDpi = await OBR.scene.grid.getDpi();
  const pxToScene = (sceneDpi / img.grid.dpi);
  const sx = img.scale.x * pxToScene, sy = img.scale.y * pxToScene;
  const origin = { x: img.position.x - img.grid.offset.x * sx, y: img.position.y - img.grid.offset.y * sy };
  // how many image pixels make one map square: the image's own width / map width
  const imgPx = img.image.width / map.width;
  const unit = imgPx * sx;
  const taken = takenByMarker(await OBR.scene.items.getItems((it) => it.metadata?.[`${PLUGIN}/map`] === map.id));
  const removed = await removeMapItems(map.id);
  onProgress(removed ? `Replacing ${removed} old items…` : "Adding walls, doors and lights…", 0.5);
  await OBR.scene.items.addItems(buildSceneItems(map, { origin, unit, taken, torch: await importTorch() }));
  onProgress("Done. Walls, doors, lights, markers and hazards are on the map.", 1);
}

// Copy one hand-made torchlight to the scene's light markers (or to the selected ones)
const LIGHT_BATCH = 40;
async function updateLights(list, fn, onProgress, label) {
  for (let i = 0; i < list.length; i += LIGHT_BATCH) {
    onProgress(`${label} ${Math.min(i + LIGHT_BATCH, list.length)} of ${list.length}…`, 0.1 + 0.85 * (i / list.length));
    await OBR.scene.items.updateItems(list.slice(i, i + LIGHT_BATCH).map((x) => x.id), (items) => { for (const it of items) fn(it); });
  }
}
const some = (n) => `${n} torch${n === 1 ? "" : "es"}`;

export async function lightTorches(onProgress = () => {}) {
  if (!(await OBR.scene.isReady())) throw new Error("Open the map's scene first.");
  const items = await OBR.scene.items.getItems();
  const selection = (await OBR.player.getSelection()) || [];
  const { scope, markers } = targetLights(items, selection);
  if (!markers.length) throw new Error("This scene has no light markers from Battle Maps. Make the scene with New scene, or use Walls → selected map.");
  const found = findTorch(items, selection);
  const torch = found || (await getTorch());
  if (!torch) throw new Error("Make one torchlight first so its settings can be copied: right-click any light marker, choose Create Torchlight, then press Light all torches again. You only do this once.");
  if (found) await saveTorch(found);
  const list = markers.filter((m) => !isDecorative(m));
  await updateLights(list, (it) => lightItem(it, torch), onProgress, "Lighting");
  const skipped = markers.length - list.length;
  onProgress(`Lit ${some(list.length)}${scope === "selected" ? " (the selected ones)" : ""}${skipped ? `, skipped ${skipped} named decorative` : ""}. Later maps arrive lit.`, 1);
}

export async function putOutTorches(onProgress = () => {}) {
  if (!(await OBR.scene.isReady())) throw new Error("Open the map's scene first.");
  const items = await OBR.scene.items.getItems();
  const found = findTorch(items);
  if (found) await saveTorch(found); // so they can be lit again
  const { scope, markers } = targetLights(items, (await OBR.player.getSelection()) || []);
  const list = markers.filter(isLit);
  if (!list.length) return onProgress("No lit torches from Battle Maps here.", 1);
  await updateLights(list, putOutItem, onProgress, "Putting out");
  onProgress(`Put out ${some(list.length)}${scope === "selected" ? " (the selected ones)" : ""}.`, 1);
}

// Room-wide switch for the animated overlays (read by every player's background)
export async function getAnimationsOn() {
  const meta = await OBR.room.getMetadata();
  return (meta || {})[ROOM_ANIM_TOGGLE] !== false;
}
export async function setAnimationsOn(on) {
  await OBR.room.setMetadata({ [ROOM_ANIM_TOGGLE]: !!on });
}

// Universal VTT file for Smoke & Spectre's own Import (UVTT/DDVTT Scene)
export async function downloadUvtt(map, onProgress = () => {}) {
  onProgress("Rendering the map for the .dd2vtt file…", 0.1);
  const encodePng = async (canvas) => {
    const blob = await toBlob(canvas, "image/png");
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = "";
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const data = await buildUvtt(map, browserEnv, encodePng, { onProgress: (st, p) => onProgress(`Rendering: ${st}…`, 0.1 + p * 0.8) });
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${map.id}.dd2vtt`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  onProgress(`Saved ${map.id}.dd2vtt (${(blob.size / 1048576).toFixed(1)} MB). In Smoke & Spectre: Import, format UVTT, pick this file.`, 1);
}
