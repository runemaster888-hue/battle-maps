// Smoke & Spectre torchlights for the map's light markers.
//
// Smoke doesn't publish how it stores a torchlight, so nothing here guesses:
// the GM makes one with Smoke's own "Create Torchlight", and its settings are
// copied to the other light markers (as duplicating the token would), each with
// its own range. The settings are remembered, so later maps arrive lit.
// This file has no Owlbear imports; import.js does the reading and writing.

import { PLUGIN } from "./constants.js";

export const SMOKE_NS = "com.battle-system.smoke";
const NS = `${SMOKE_NS}/`;
const HAS_VISION = `${NS}hasVision`;
const RANGE = `${NS}visionRange`;
const VISION_LINE = `${NS}isVisionLine`;
const KIND = `${PLUGIN}/kind`;
const RADIUS = `${PLUGIN}/lightRadius`;

export const isLightMarker = (it) => it?.metadata?.[KIND] === "light" && it.metadata[RADIUS] != null;
export const isDecorative = (it) => /\bdecorative\b/i.test(it?.name || "");
export const isLit = (it) => it?.metadata?.[HAS_VISION] === true;

// Smoke only makes torchlights from these layers, so a character with vision is never taken for one
export const isTorchlight = (it) => isLit(it) && !it.metadata[VISION_LINE] && (it.layer === "PROP" || it.layer === "ATTACHMENT");

// What makes this item a torchlight, or null if it isn't one
export function torchFrom(item) {
  if (!isTorchlight(item)) return null;
  const meta = {};
  for (const [k, v] of Object.entries(item.metadata)) if (k.startsWith(NS)) meta[k] = JSON.parse(JSON.stringify(v));
  const torch = { v: 1, meta };
  // one of our own markers: whether it had to be shown to shine is part of the recipe
  if (isLightMarker(item)) torch.visible = item.visible !== false;
  return torch;
}

export function validTorch(t) {
  return !!t && t.v === 1 && !!t.meta && typeof t.meta === "object" && t.meta[HAS_VISION] === true && Object.keys(t.meta).every((k) => k.startsWith(NS));
}

// Smoke settings for a light of this radius (ft); the range keeps the type Smoke stored it with
export function torchMeta(torch, radius) {
  const meta = JSON.parse(JSON.stringify(torch.meta));
  if (radius > 0 && RANGE in meta) meta[RANGE] = typeof meta[RANGE] === "number" ? radius : String(radius);
  return meta;
}

export function lightItem(item, torch) {
  putOutItem(item);
  Object.assign(item.metadata, torchMeta(torch, item.metadata[RADIUS]));
  if (typeof torch.visible === "boolean") item.visible = torch.visible;
}

export function putOutItem(item) {
  for (const k of Object.keys(item.metadata)) if (k.startsWith(NS)) delete item.metadata[k];
}

// Which torchlight to copy: a selected one first, then any marker already lit in the scene
export function findTorch(items, selection = []) {
  const sel = new Set(selection);
  const lit = items.filter(isTorchlight);
  return torchFrom(lit.find((i) => sel.has(i.id)) || lit.find(isLightMarker) || null);
}

// Which markers to change: the selected ones when several are selected, otherwise all of them
export function targetLights(items, selection = []) {
  const markers = items.filter(isLightMarker);
  const sel = new Set(selection);
  const picked = markers.filter((i) => sel.has(i.id));
  return { scope: picked.length > 1 ? "selected" : "all", markers: picked.length > 1 ? picked : markers };
}
