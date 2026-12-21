// Owlbear side of Battle Tokens: upload token art, then place tokens on the
// map (at Battle Maps encounter markers or the middle of the view) with
// Forge! stats already filled in.

import OBR, { buildImage, buildImageUpload } from "@owlbear-rodeo/sdk";
import { renderToken, tokenPixels } from "./render.js";
import { SIZES } from "./catalog.js";
import { toForge, fitMetadata, FORGE_NS, FORGE_NAME, FORGE_FIELDS } from "./forge.js";
import { getOwlbearImage, setOwlbearImage, renderHash } from "./library.js";
import { PLUGIN as MAPS_PLUGIN } from "../obr/constants.js";
import { loadForMap } from "../assets/library.js";
import { ASSET_IMAGES } from "../props.js";
import { assetKey } from "../assets/names.js";

// A token can use a picture from the GM's asset folder; null when it isn't available here
export async function assetPicture(token) {
  if (token.art !== "asset" || !token.asset) return null;
  await loadForMap([token.asset], { tag: "token", maxSide: 768 });
  return ASSET_IMAGES.get(`${assetKey(token.asset)}@token`)?.img || null;
}

export const TOKENS_PLUGIN = "io.github.runemaster888-hue.battle-tokens";
export const TOKEN_KEY = `${TOKENS_PLUGIN}/token`;
const MARKER_KEY = `${MAPS_PLUGIN}/marker`;

export const browserEnv = {
  createCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; },
};
const toBlob = (canvas, type = "image/png", q) => new Promise((res) => canvas.toBlob(res, type, q));

export function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Couldn't load the token picture.")); i.src = src; });
}

// Render a token to a canvas in the browser (loads its own picture if it has one)
export async function drawToken(token, opts = {}) {
  if (token.art === "asset") {
    const pic = await assetPicture(token).catch(() => null);
    // without the folder, fall back to the generated look
    return renderToken(pic ? { ...token, art: "image" } : { ...token, art: "generated" }, browserEnv, { ...opts, image: pic });
  }
  const image = token.art === "image" && token.image?.data ? await loadImage(token.image.data) : null;
  return renderToken(token, browserEnv, { ...opts, image });
}

export async function tokenBlob(token, opts) {
  return toBlob(await drawToken(token, opts), "image/png");
}

export const squaresOf = (t) => SIZES[t.size]?.squares || 1;

async function upload(fn) {
  try { await fn(); return true; }
  catch (e) { if (/took longer than/i.test(e?.message || "")) return false; throw e; }
}

const descOf = (t) => `battle-tokens:${t.id}:${renderHash(t)}`;

// Step 1: send token pictures to the GM's Owlbear library (Owlbear shows its upload dialog).
// Returns true when Owlbear confirmed the upload, false when it is still waiting on the dialog.
export async function uploadTokens(tokens, onProgress = () => {}) {
  const uploads = [];
  const noPic = [];
  for (const t of tokens) if (t.art === "asset" && !(await assetPicture(t).catch(() => null))) noPic.push(t.name);
  if (noPic.length) { const e = new Error(`These use pictures from your asset folder that aren't loaded here: ${noPic.join(", ")}.`); e.code = "assets"; throw e; }
  for (const [i, t] of tokens.entries()) {
    onProgress(`Drawing ${t.name}…`, 0.1 + (0.5 * i) / tokens.length);
    const blob = await tokenBlob(t);
    const px = tokenPixels(t);
    uploads.push(buildImageUpload(blob).dpi(px / squaresOf(t)).offset({ x: px / 2, y: px / 2 }).name(t.name).description(descOf(t)).build());
  }
  onProgress("Choose a folder in Owlbear's upload dialog.", 0.7);
  return upload(() => OBR.assets.uploadImages(uploads, "CHARACTER"));
}

// Link a token to an image in the GM's Owlbear library (one they uploaded just now, or any
// art they already have there). Opens Owlbear's image picker searching for the token's name.
export async function pickExisting(token) {
  let picked = [];
  try { picked = (await OBR.assets.downloadImages(false, token.name, "CHARACTER")) || []; } catch { picked = []; }
  const d = picked.find((p) => p.description === descOf(token)) || picked[0];
  if (!d) return false;
  setOwlbearImage(token, { image: d.image, grid: d.grid, name: d.name });
  return true;
}

// Link several tokens in one go: the GM ticks their pictures in Owlbear's picker and each is
// matched by the description its upload carried, or by name. Returns the tokens linked.
export async function pickMany(tokens) {
  let picked = [];
  try { picked = (await OBR.assets.downloadImages(true, "", "CHARACTER")) || []; } catch { picked = []; }
  const linked = [];
  for (const t of tokens) {
    const d = picked.find((p) => p.description === descOf(t)) || picked.find((p) => (p.name || "").trim().toLowerCase() === t.name.trim().toLowerCase());
    if (!d) continue;
    setOwlbearImage(t, { image: d.image, grid: d.grid, name: d.name });
    linked.push(t);
  }
  return linked;
}

// Tokens that don't have Owlbear art linked yet
export const unlinked = (tokens) => tokens.filter((t) => !getOwlbearImage(t));
export const needsUpload = unlinked;

// The token's whole Forge! unit sheet (name, stats, senses, actions…), in Forge's own
// metadata keys, so Forge treats each placed token as a ready-made unit
export function forgeMetadata(t, name) {
  return fitMetadata(toForge(t, { name })).meta;
}

// Grid offsets for a group, nearest first
function groupOffsets(n) {
  const cells = [];
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) cells.push([i, j]);
  cells.sort((a, b) => (a[0] ** 2 + a[1] ** 2) - (b[0] ** 2 + b[1] ** 2) || Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  return cells.slice(0, n);
}

// One placement: { token, count, center: {x,y} (scene units, middle of a square), unit (scene units per square) }
export function buildTokenItems(placements, { sceneDpi, hideEnemies = true } = {}) {
  const items = [];
  for (const { token: t, count = 1, center, unit = sceneDpi, startAt = 1 } of placements) {
    const img = getOwlbearImage(t);
    if (!img) throw new Error(`${t.name} has no Owlbear art linked yet.`);
    const sq = squaresOf(t);
    // size from the token, whatever grid the picked image was saved with
    const grid = { dpi: img.image.width / Math.max(sq, 0.25), offset: { x: img.image.width / 2, y: img.image.height / 2 } };
    const even = sq >= 2 && sq % 2 === 0;
    const step = Math.max(sq, 0.5) * unit;
    const scale = unit / sceneDpi;
    groupOffsets(count).forEach(([i, j], k) => {
      const n = startAt + k;
      const label = count > 1 || startAt > 1 ? `${t.name} ${n}` : t.name;
      const pos = { x: center.x + i * step + (even ? unit / 2 : 0), y: center.y + j * step + (even ? unit / 2 : 0) };
      items.push(
        buildImage(img.image, grid)
          .name(label).plainText(label).textItemType("LABEL")
          .layer("CHARACTER").position(pos).scale({ x: scale, y: scale })
          .visible(!(hideEnemies && t.allegiance === "enemy"))
          .metadata({ ...forgeMetadata(t, label), [TOKEN_KEY]: { id: t.id, n } })
          .build()
      );
    });
  }
  return items;
}

// Number new tokens after the ones already in the scene (Cultist 4, 5… not 1, 2 again)
async function nextNumbers(tokens) {
  const items = await OBR.scene.items.getItems((it) => it.metadata?.[TOKEN_KEY]);
  const next = {};
  for (const t of tokens) next[t.id] = 1 + Math.max(0, ...items.filter((i) => i.metadata[TOKEN_KEY].id === t.id).map((i) => i.metadata[TOKEN_KEY].n || 0));
  return next;
}

export async function viewCenter() {
  const [w, h] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]);
  const p = await OBR.viewport.inverseTransformPoint({ x: w / 2, y: h / 2 });
  return OBR.scene.grid.snapPosition(p, 1, false, true);
}

export async function placeAtView(token, count, { hideEnemies }) {
  const sceneDpi = await OBR.scene.grid.getDpi();
  const center = await viewCenter();
  const next = await nextNumbers([token]);
  const items = buildTokenItems([{ token, count, center, unit: sceneDpi, startAt: next[token.id] }], { sceneDpi, hideEnemies });
  await OBR.scene.items.addItems(items);
  return items.length;
}

// Battle Maps markers in this scene that name a token
export async function encounterMarkers() {
  const items = await OBR.scene.items.getItems((it) => it.metadata?.[MARKER_KEY]?.token);
  return items.map((it) => ({ item: it, ...it.metadata[MARKER_KEY] }));
}

export async function placeEncounter(markers, tokensById, { hideEnemies }) {
  const sceneDpi = await OBR.scene.grid.getDpi();
  const used = [...new Set(markers.map((m) => m.token))].map((id) => tokensById[id]).filter(Boolean);
  const next = await nextNumbers(used);
  const placements = [];
  for (const m of markers) {
    const t = tokensById[m.token];
    if (!t) continue;
    placements.push({ token: t, count: m.count || 1, center: m.item.position, unit: m.unit || sceneDpi, startAt: next[t.id] });
    next[t.id] += m.count || 1;
  }
  const items = buildTokenItems(placements, { sceneDpi, hideEnemies });
  if (items.length) await OBR.scene.items.addItems(items);
  return items.length;
}

// Put a token's current sheet onto copies already in the scene. Current HP, temp HP and
// each copy's own name stay as they are (they change during play).
export async function syncStats(token) {
  const items = await OBR.scene.items.getItems((it) => it.metadata?.[TOKEN_KEY]?.id === token.id);
  if (!items.length) return 0;
  const sheet = forgeMetadata(token);
  const keep = new Set([FORGE_NAME, `${FORGE_NS}Z005`, `${FORGE_NS}Z042`]);
  await OBR.scene.items.updateItems(items.map((i) => i.id), (drafts) => {
    for (const d of drafts) {
      for (const f of FORGE_FIELDS) { const k = FORGE_NS + f.bid; if (!keep.has(k) && !(k in sheet)) delete d.metadata[k]; } // only sheet fields, never Forge's own state
      for (const [k, v] of Object.entries(sheet)) if (!keep.has(k) || d.metadata[k] === undefined) d.metadata[k] = v;
    }
  });
  return items.length;
}
