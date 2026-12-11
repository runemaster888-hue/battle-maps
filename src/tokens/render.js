// Token renderer: procedural creatures in two styles (top-down, portrait),
// or the user's own image, inside an allegiance-coloured ring.
// Runs in the browser and in Node (env.createCanvas).

import { ALLEGIANCE, SIZES } from "./catalog.js";
import { mulberry32, rand, pick, shade, hexToRgb } from "../noise.js";

// ---------------------------------------------------------------- helpers

const TAU = Math.PI * 2;
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); }
function ell(ctx, x, y, rx, ry, a = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, TAU); }
function poly(ctx, pts, close = true) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (close) ctx.closePath(); }
function line(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function lit(ctx, x, y, r, base, k = 0.3) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05);
  g.addColorStop(0, shade(base, k)); g.addColorStop(0.6, base); g.addColorStop(1, shade(base, -0.35));
  return g;
}
function lin(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function fillStroke(ctx, fill, stroke = "rgba(0,0,0,0.55)", w = 1) { ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } }
function shadowOn(ctx, k, s = 1) { ctx.shadowColor = `rgba(0,0,0,${0.5 * Math.min(1, s)})`; ctx.shadowBlur = k * 0.08 * s; ctx.shadowOffsetX = k * 0.03 * s; ctx.shadowOffsetY = k * 0.05 * s; }
function shadowOff(ctx) { ctx.shadowColor = "rgba(0,0,0,0)"; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; }
function capsule(ctx, x0, y0, x1, y1, r) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.arc(x0, y0, r, a + Math.PI / 2, a - Math.PI / 2);
  ctx.arc(x1, y1, r, a - Math.PI / 2, a + Math.PI / 2);
  ctx.closePath();
}
// Filled, tapering stroke along a cubic curve (horns, tails)
function taper(ctx, p0, p1, p2, p3, w0, w1 = 0, n = 18) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    pts.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * (i / n)) / 2;
    L.push([p[0] - (dy / d) * w, p[1] + (dx / d) * w]); R.push([p[0] + (dy / d) * w, p[1] - (dx / d) * w]);
  });
  poly(ctx, [...L, ...R.reverse()]);
}
function horn(ctx, k, kind, col = "#3a332c") {
  // drawn for the right side, at the origin, pointing up/out; caller mirrors
  const g = lin(ctx, 0, 0, k * 0.3, -k * 0.3, [[0, shade(col, -0.2)], [1, shade(col, 0.35)]]);
  if (kind === "small") taper(ctx, [0, 0], [k * 0.02, -k * 0.05], [k * 0.05, -k * 0.09], [k * 0.07, -k * 0.13], k * 0.06);
  else if (kind === "ram") taper(ctx, [0, 0], [k * 0.32, -k * 0.22], [k * 0.42, k * 0.08], [k * 0.22, k * 0.17], k * 0.1, k * 0.02);
  else taper(ctx, [0, 0], [k * 0.06, -k * 0.2], [k * 0.26, -k * 0.26], [k * 0.33, -k * 0.08], k * 0.11);
  fillStroke(ctx, g, "rgba(0,0,0,0.6)", OUT(k));
  if (kind !== "small") { ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = Math.max(0.7, k * 0.006); for (let i = 1; i < 5; i++) { const t = i / 5; line(ctx, k * 0.05 * t * 4, -k * 0.04 * i, k * 0.05 * t * 4 + k * 0.03, -k * 0.04 * i + k * 0.02); } }
}
function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }
function glow(ctx, x, y, r, hex, a = 0.6) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(hex, a)); g.addColorStop(1, rgba(hex, 0));
  ctx.fillStyle = g; circle(ctx, x, y, r); ctx.fill();
}
const METAL = "#a9afb8";
const DARKMETAL = "#5d636c";
const WOOD = "#6a4529";
const OUT = (k) => Math.max(1, k * 0.012);

// ---------------------------------------------------------------- top-down pieces

function weaponTop(ctx, k, L, hands) {
  const [lh, rh] = hands;
  const w = L.weapon;
  ctx.lineCap = "round";
  const blade = (x0, y0, x1, y1, width, guard = true) => {
    shadowOn(ctx, k, 0.6);
    capsule(ctx, x0, y0, x1, y1, width / 2);
    fillStroke(ctx, lin(ctx, x0 - width, y0, x0 + width, y0, [[0, "#e8ecf2"], [0.5, METAL], [1, "#6d737c"]]), "rgba(0,0,0,0.6)", OUT(k));
    shadowOff(ctx);
    if (guard) {
      const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
      ctx.strokeStyle = L.trim || "#c9a24a"; ctx.lineWidth = width * 0.9;
      line(ctx, x0 + Math.cos(a) * width * 1.6, y0 + Math.sin(a) * width * 1.6, x0 - Math.cos(a) * width * 1.6, y0 - Math.sin(a) * width * 1.6);
    }
  };
  const haft = (x0, y0, x1, y1, width = k * 0.045) => {
    shadowOn(ctx, k, 0.5);
    ctx.strokeStyle = WOOD; ctx.lineWidth = width; line(ctx, x0, y0, x1, y1);
    shadowOff(ctx);
    ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = width * 0.3; line(ctx, x0 - width * 0.2, y0, x1 - width * 0.2, y1);
  };
  switch (w) {
    case "sword": blade(rh[0], rh[1], rh[0] + k * 0.12, rh[1] - k * 0.62, k * 0.07); break;
    case "dagger": blade(rh[0], rh[1], rh[0] + k * 0.05, rh[1] - k * 0.3, k * 0.06); break;
    case "greatsword": blade(0, (lh[1] + rh[1]) / 2 - k * 0.03, 0, -k * 0.98, k * 0.1); break;
    case "axe": {
      const tx = rh[0] + k * 0.1, ty = rh[1] - k * 0.55;
      haft(rh[0], rh[1] + k * 0.08, tx, ty);
      shadowOn(ctx, k, 0.6);
      ctx.beginPath(); ctx.moveTo(tx, ty - k * 0.02);
      ctx.quadraticCurveTo(tx + k * 0.24, ty - k * 0.12, tx + k * 0.2, ty + k * 0.12);
      ctx.quadraticCurveTo(tx + k * 0.1, ty + k * 0.06, tx, ty + k * 0.08); ctx.closePath();
      fillStroke(ctx, lin(ctx, tx, ty, tx + k * 0.2, ty, [[0, "#8a9098"], [1, "#d8dce2"]]), "rgba(0,0,0,0.6)", OUT(k));
      shadowOff(ctx);
      break;
    }
    case "spear": {
      haft(rh[0], rh[1] + k * 0.45, rh[0], -k * 0.95);
      shadowOn(ctx, k, 0.5);
      poly(ctx, [[rh[0], -k * 1.08], [rh[0] + k * 0.045, -k * 0.92], [rh[0], -k * 0.88], [rh[0] - k * 0.045, -k * 0.92]]);
      fillStroke(ctx, METAL, "rgba(0,0,0,0.6)", OUT(k));
      shadowOff(ctx);
      break;
    }
    case "mace": {
      const tx = rh[0] + k * 0.06, ty = rh[1] - k * 0.42;
      haft(rh[0], rh[1] + k * 0.05, tx, ty);
      shadowOn(ctx, k, 0.6);
      circle(ctx, tx, ty, k * 0.09); fillStroke(ctx, lit(ctx, tx, ty, k * 0.09, DARKMETAL, 0.5), "rgba(0,0,0,0.6)", OUT(k));
      shadowOff(ctx);
      ctx.fillStyle = METAL;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; circle(ctx, tx + Math.cos(a) * k * 0.09, ty + Math.sin(a) * k * 0.09, k * 0.025); ctx.fill(); }
      break;
    }
    case "staff": {
      const x = (lh[0] + rh[0]) / 2 + k * 0.04;
      haft(x, k * 0.45, x, -k * 0.88, k * 0.05);
      glow(ctx, x, -k * 0.92, k * 0.22, "#8fd0ff", 0.7);
      circle(ctx, x, -k * 0.92, k * 0.07); fillStroke(ctx, lit(ctx, x, -k * 0.92, k * 0.07, "#7fc8ff", 0.6), "rgba(0,0,0,0.4)", OUT(k));
      break;
    }
    case "bow": {
      const cx = lh[0], cy = lh[1];
      ctx.strokeStyle = WOOD; ctx.lineWidth = k * 0.045; shadowOn(ctx, k, 0.5);
      ctx.beginPath(); ctx.moveTo(cx - k * 0.42, cy + k * 0.12); ctx.quadraticCurveTo(cx, cy - k * 0.28, cx + k * 0.42, cy + k * 0.12); ctx.stroke();
      shadowOff(ctx);
      ctx.strokeStyle = "rgba(230,225,210,0.9)"; ctx.lineWidth = Math.max(1, k * 0.01);
      line(ctx, cx - k * 0.42, cy + k * 0.12, rh[0], rh[1]); line(ctx, rh[0], rh[1], cx + k * 0.42, cy + k * 0.12);
      ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = k * 0.018; line(ctx, rh[0], rh[1], cx, cy - k * 0.3);
      ctx.fillStyle = METAL; poly(ctx, [[cx, cy - k * 0.38], [cx + k * 0.03, cy - k * 0.3], [cx - k * 0.03, cy - k * 0.3]]); ctx.fill();
      break;
    }
    case "crossbow": {
      const x = (lh[0] + rh[0]) / 2, y = Math.min(lh[1], rh[1]);
      shadowOn(ctx, k, 0.5);
      rr(ctx, x - k * 0.035, y - k * 0.5, k * 0.07, k * 0.62, k * 0.02); fillStroke(ctx, WOOD, "rgba(0,0,0,0.6)", OUT(k));
      ctx.strokeStyle = DARKMETAL; ctx.lineWidth = k * 0.04;
      ctx.beginPath(); ctx.moveTo(x - k * 0.3, y - k * 0.36); ctx.quadraticCurveTo(x, y - k * 0.52, x + k * 0.3, y - k * 0.36); ctx.stroke();
      shadowOff(ctx);
      break;
    }
  }
}

function offhandTop(ctx, k, L, hand) {
  const [x, y] = hand;
  switch (L.offhand) {
    case "shield": {
      const r = k * 0.3, cx = x - k * 0.05, cy = y + k * 0.05;
      shadowOn(ctx, k, 0.8);
      circle(ctx, cx, cy, r); fillStroke(ctx, lit(ctx, cx, cy, r, L.outfit || "#7a2a2a", 0.25), "rgba(0,0,0,0.6)", OUT(k) * 1.5);
      shadowOff(ctx);
      ctx.strokeStyle = L.trim || METAL; ctx.lineWidth = k * 0.04; circle(ctx, cx, cy, r * 0.9); ctx.stroke();
      circle(ctx, cx, cy, r * 0.25); fillStroke(ctx, lit(ctx, cx, cy, r * 0.25, METAL, 0.5), "rgba(0,0,0,0.5)", OUT(k));
      break;
    }
    case "torch": {
      ctx.strokeStyle = WOOD; ctx.lineWidth = k * 0.05; ctx.lineCap = "round"; line(ctx, x, y + k * 0.05, x - k * 0.05, y - k * 0.3);
      glow(ctx, x - k * 0.06, y - k * 0.36, k * 0.3, "#ffb347", 0.7);
      for (let i = 0; i < 5; i++) { circle(ctx, x - k * 0.06 + Math.cos(i * 1.3) * k * 0.03, y - k * 0.36 + Math.sin(i * 1.3) * k * 0.03, k * (0.07 - i * 0.008)); ctx.fillStyle = ["#ff6a10", "#ff9a30", "#ffc050", "#ffe08a", "#fff6d0"][i]; ctx.fill(); }
      break;
    }
    case "book": {
      shadowOn(ctx, k, 0.6);
      rr(ctx, x - k * 0.12, y - k * 0.2, k * 0.24, k * 0.18, k * 0.02); fillStroke(ctx, "#5a2a1a", "rgba(0,0,0,0.6)", OUT(k));
      shadowOff(ctx);
      ctx.fillStyle = "#e8e0c8"; ctx.fillRect(x - k * 0.1, y - k * 0.18, k * 0.2, k * 0.14);
      ctx.strokeStyle = "#5a2a1a"; ctx.lineWidth = OUT(k); line(ctx, x, y - k * 0.18, x, y - k * 0.04);
      break;
    }
    case "dagger": {
      ctx.lineCap = "round";
      capsule(ctx, x, y, x - k * 0.06, y - k * 0.28, k * 0.03); fillStroke(ctx, METAL, "rgba(0,0,0,0.6)", OUT(k));
      break;
    }
    case "orb": {
      glow(ctx, x, y - k * 0.08, k * 0.25, "#c070ff", 0.7);
      circle(ctx, x, y - k * 0.08, k * 0.08); fillStroke(ctx, lit(ctx, x, y - k * 0.08, k * 0.08, "#b070ff", 0.6), "rgba(0,0,0,0.4)", OUT(k));
      break;
    }
  }
}

function headTop(ctx, k, L, skin, skeleton) {
  const hx = 0, hy = -k * 0.06, hr = k * 0.2;
  // ears / horns under the head
  if (!skeleton && L.headgear !== "helmet" && L.headgear !== "hood") {
    if (L.ears === "pointed" || L.ears === "long") {
      const len = L.ears === "long" ? 0.2 : 0.12;
      for (const s of [-1, 1]) { poly(ctx, [[s * hr * 0.85, hy - k * 0.02], [s * (hr + k * len), hy + k * 0.02], [s * hr * 0.85, hy + k * 0.07]]); fillStroke(ctx, skin, "rgba(0,0,0,0.5)", OUT(k)); }
    }
  }
  shadowOn(ctx, k, 0.8);
  circle(ctx, hx, hy, hr); ctx.fillStyle = skin; ctx.fill();
  shadowOff(ctx);
  circle(ctx, hx, hy, hr); fillStroke(ctx, lit(ctx, hx, hy, hr, skin, 0.25), "rgba(0,0,0,0.55)", OUT(k));
  if (skeleton) {
    ctx.strokeStyle = "rgba(60,50,40,0.6)"; ctx.lineWidth = OUT(k);
    line(ctx, hx, hy - hr * 0.9, hx, hy + hr * 0.9);
    ctx.fillStyle = "rgba(30,25,20,0.8)"; for (const s of [-1, 1]) { ell(ctx, hx + s * hr * 0.4, hy - hr * 0.75, hr * 0.18, hr * 0.12); ctx.fill(); }
  }
  const hairCol = L.hair;
  const covers = ["hood", "helmet", "hat"].includes(L.headgear);
  if (!skeleton && !covers && L.hairStyle !== "none") {
    // hair seen from above covers the back of the head; the face is at the top edge
    ctx.save(); circle(ctx, hx, hy, hr * 1.02); ctx.clip();
    const front = L.hairStyle === "mohawk" ? null : hy - hr * 0.45;
    if (L.hairStyle === "mohawk") { rr(ctx, hx - hr * 0.22, hy - hr * 1.1, hr * 0.44, hr * 2.2, hr * 0.2); fillStroke(ctx, lit(ctx, hx, hy, hr, hairCol, 0.2), "rgba(0,0,0,0.4)", OUT(k)); }
    else {
      ctx.beginPath(); ctx.moveTo(hx - hr * 1.1, front + hr * 0.15);
      ctx.quadraticCurveTo(hx, front - hr * 0.25, hx + hr * 1.1, front + hr * 0.15);
      ctx.lineTo(hx + hr * 1.1, hy + hr * 1.2); ctx.lineTo(hx - hr * 1.1, hy + hr * 1.2); ctx.closePath();
      fillStroke(ctx, lit(ctx, hx, hy, hr, hairCol, 0.2), null);
      ctx.strokeStyle = rgba(shade(hairCol, -0.4).startsWith("rgb") ? "#000000" : hairCol, 0.25); ctx.lineWidth = OUT(k);
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(hx + i * hr * 0.22, front + hr * 0.1); ctx.quadraticCurveTo(hx + i * hr * 0.3, hy, hx + i * hr * 0.2, hy + hr); ctx.stroke(); }
    }
    ctx.restore();
    if (L.hairStyle === "long" || L.hairStyle === "braids") {
      const n = L.hairStyle === "braids" ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const ox = n === 2 ? (i ? 1 : -1) * hr * 0.5 : 0;
        poly(ctx, [[hx + ox - hr * 0.45, hy + hr * 0.6], [hx + ox + hr * 0.45, hy + hr * 0.6], [hx + ox + hr * 0.3, hy + hr * 2.2], [hx + ox - hr * 0.3, hy + hr * 2.2]]);
        fillStroke(ctx, lit(ctx, hx + ox, hy + hr * 1.4, hr, hairCol, 0.15), "rgba(0,0,0,0.4)", OUT(k));
      }
    }
    if (L.hairStyle === "ponytail") { capsule(ctx, hx, hy + hr * 0.8, hx, hy + hr * 1.8, hr * 0.22); fillStroke(ctx, hairCol, "rgba(0,0,0,0.4)", OUT(k)); }
    if (L.hairStyle === "topknot") { circle(ctx, hx, hy + hr * 0.1, hr * 0.38); fillStroke(ctx, lit(ctx, hx, hy, hr * 0.38, hairCol, 0.3), "rgba(0,0,0,0.5)", OUT(k)); }
  }
  // beard pokes out in front of the face
  if (!skeleton && !covers && ["long", "braided"].includes(L.beard)) {
    ell(ctx, hx, hy - hr * 1.0, hr * 0.42, hr * 0.22); fillStroke(ctx, L.hair, "rgba(0,0,0,0.4)", OUT(k));
  }
  switch (L.headgear) {
    case "hood": {
      const c = L.cloak || L.outfit;
      shadowOn(ctx, k, 0.6);
      ctx.beginPath(); ctx.moveTo(hx - hr * 1.15, hy - hr * 0.2);
      ctx.quadraticCurveTo(hx - hr * 1.2, hy - hr * 1.25, hx, hy - hr * 1.2);
      ctx.quadraticCurveTo(hx + hr * 1.2, hy - hr * 1.25, hx + hr * 1.15, hy - hr * 0.2);
      ctx.quadraticCurveTo(hx + hr * 0.9, hy + hr * 1.6, hx, hy + hr * 2.0);
      ctx.quadraticCurveTo(hx - hr * 0.9, hy + hr * 1.6, hx - hr * 1.15, hy - hr * 0.2); ctx.closePath();
      fillStroke(ctx, lit(ctx, hx, hy, hr * 1.3, c, 0.2), "rgba(0,0,0,0.55)", OUT(k));
      shadowOff(ctx);
      ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = OUT(k); line(ctx, hx, hy - hr * 0.6, hx, hy + hr * 1.8);
      ell(ctx, hx, hy - hr * 1.0, hr * 0.55, hr * 0.18); ctx.fillStyle = "rgba(10,8,6,0.85)"; ctx.fill();
      break;
    }
    case "helmet": {
      shadowOn(ctx, k, 0.6);
      circle(ctx, hx, hy, hr * 1.1); fillStroke(ctx, lit(ctx, hx, hy, hr * 1.1, METAL, 0.45), "rgba(0,0,0,0.6)", OUT(k));
      shadowOff(ctx);
      ctx.strokeStyle = DARKMETAL; ctx.lineWidth = k * 0.025; line(ctx, hx, hy - hr * 1.05, hx, hy + hr * 1.05);
      ctx.fillStyle = DARKMETAL; poly(ctx, [[hx - hr * 0.1, hy - hr * 1.05], [hx + hr * 0.1, hy - hr * 1.05], [hx, hy - hr * 1.3]]); ctx.fill();
      break;
    }
    case "hat": {
      const robe = L.armor === "robe";
      shadowOn(ctx, k, 0.8);
      circle(ctx, hx, hy, hr * (robe ? 1.55 : 1.45)); fillStroke(ctx, lit(ctx, hx, hy, hr * 1.5, L.outfit, 0.2), "rgba(0,0,0,0.6)", OUT(k));
      shadowOff(ctx);
      if (robe) { // pointed wizard hat from above: a spiral cone
        ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = OUT(k);
        for (let r = hr * 1.2; r > hr * 0.1; r -= hr * 0.25) { circle(ctx, hx + (hr * 1.2 - r) * 0.2, hy + (hr * 1.2 - r) * 0.3, r); ctx.stroke(); }
        circle(ctx, hx + hr * 0.24, hy + hr * 0.36, hr * 0.12); ctx.fillStyle = L.trim; ctx.fill();
      } else {
        circle(ctx, hx, hy, hr * 0.85); fillStroke(ctx, lit(ctx, hx, hy, hr * 0.85, shade(L.outfit, -0.1), 0.3), "rgba(0,0,0,0.5)", OUT(k));
        ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.025; circle(ctx, hx, hy, hr * 0.88); ctx.stroke();
      }
      break;
    }
    case "crown": case "circlet": {
      ctx.strokeStyle = "#d9b44a"; ctx.lineWidth = k * (L.headgear === "crown" ? 0.05 : 0.025);
      circle(ctx, hx, hy, hr * 0.8); ctx.stroke();
      if (L.headgear === "crown") { ctx.fillStyle = "#d9b44a"; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; circle(ctx, hx + Math.cos(a) * hr * 0.8, hy + Math.sin(a) * hr * 0.8, k * 0.03); ctx.fill(); } }
      circle(ctx, hx, hy - hr * 0.8, k * 0.025); ctx.fillStyle = "#c0303a"; ctx.fill();
      break;
    }
    case "bandana": {
      ctx.save(); circle(ctx, hx, hy, hr * 1.02); ctx.clip();
      ctx.fillStyle = L.trim === "#c9a24a" ? "#a1302a" : L.trim; ctx.fillRect(hx - hr, hy - hr * 0.55, hr * 2, hr * 1.6);
      ctx.restore();
      ctx.fillStyle = L.trim === "#c9a24a" ? "#a1302a" : L.trim;
      poly(ctx, [[hx, hy + hr * 0.9], [hx - hr * 0.3, hy + hr * 1.6], [hx + hr * 0.05, hy + hr * 1.2], [hx + hr * 0.35, hy + hr * 1.6]]); ctx.fill();
      break;
    }
  }
  if (!skeleton && L.horns !== "none" && L.headgear !== "hood") {
    ctx.strokeStyle = "#2a2622"; ctx.fillStyle = L.horns === "antlers" ? "#8a6a4a" : "#3a332c";
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(hx + s * hr * 0.55, hy - hr * 0.55); ctx.scale(s, 1);
      if (L.horns === "small") { poly(ctx, [[-hr * 0.12, 0], [hr * 0.12, 0], [hr * 0.15, -hr * 0.4]]); fillStroke(ctx, "#3a332c", "rgba(0,0,0,0.5)", OUT(k)); }
      else if (L.horns === "antlers") { ctx.lineWidth = k * 0.03; ctx.lineCap = "round"; ctx.strokeStyle = "#8a6a4a"; line(ctx, 0, 0, hr * 0.9, -hr * 0.4); line(ctx, hr * 0.45, -hr * 0.2, hr * 0.6, -hr * 0.65); line(ctx, hr * 0.75, -hr * 0.33, hr * 1.15, -hr * 0.2); }
      else { ctx.scale(1, -1); horn(ctx, k * 0.75, L.horns); }
      ctx.restore();
    }
  }
}

function topHumanoid(ctx, k, L, rng, skeleton = false) {
  const skin = skeleton ? L.bone : L.skin;
  const twoHanded = ["greatsword", "staff", "crossbow"].includes(L.weapon);
  const bow = L.weapon === "bow";
  const lh = bow ? [-k * 0.12, -k * 0.55] : twoHanded ? [-k * 0.1, -k * 0.34] : [-k * 0.42, -k * 0.28];
  const rh = bow ? [k * 0.12, -k * 0.18] : twoHanded ? [k * 0.1, -k * 0.4] : [k * 0.42, -k * 0.3];
  // cloak
  if (L.cloak) {
    shadowOn(ctx, k, 1);
    ctx.beginPath(); ctx.moveTo(-k * 0.48, -k * 0.02);
    ctx.quadraticCurveTo(-k * 0.66, k * 0.4, -k * 0.55, k * 0.74);
    for (let i = 0; i <= 6; i++) { const x = -k * 0.55 + (i / 6) * k * 1.1; ctx.lineTo(x, k * (0.74 + (i % 2) * 0.05)); }
    ctx.quadraticCurveTo(k * 0.66, k * 0.4, k * 0.48, -k * 0.02); ctx.closePath();
    fillStroke(ctx, lin(ctx, 0, 0, 0, k * 0.78, [[0, shade(L.cloak, 0.1)], [1, shade(L.cloak, -0.35)]]), "rgba(0,0,0,0.55)", OUT(k));
    shadowOff(ctx);
    ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = OUT(k) * 1.5;
    for (const x of [-0.28, 0, 0.28]) line(ctx, k * x, k * 0.18, k * x * 1.25, k * 0.72);
  }
  // arms
  const armCol = L.armor === "plate" ? METAL : L.armor === "chain" ? "#8d939b" : skeleton ? skin : L.outfit;
  for (const [hand, side] of [[lh, -1], [rh, 1]]) {
    capsule(ctx, side * k * 0.36, k * 0.02, hand[0], hand[1], k * (skeleton ? 0.045 : 0.075));
    fillStroke(ctx, lit(ctx, hand[0], hand[1], k * 0.3, armCol, 0.2), "rgba(0,0,0,0.55)", OUT(k));
  }
  // torso / shoulders
  const rx = L.armor === "robe" ? k * 0.5 : k * 0.44, ry = k * 0.24;
  shadowOn(ctx, k, 1);
  ell(ctx, 0, k * 0.08, rx, ry); ctx.fillStyle = L.outfit; ctx.fill();
  shadowOff(ctx);
  ell(ctx, 0, k * 0.08, rx, ry); fillStroke(ctx, lit(ctx, 0, k * 0.08, rx, skeleton && L.armor === "cloth" ? skin : L.outfit, 0.25), "rgba(0,0,0,0.55)", OUT(k));
  ctx.save(); ell(ctx, 0, k * 0.08, rx, ry); ctx.clip();
  if (L.armor === "chain") {
    ctx.strokeStyle = "rgba(200,205,212,0.45)"; ctx.lineWidth = Math.max(0.7, k * 0.006);
    for (let y = -k * 0.2; y < k * 0.35; y += k * 0.035) for (let x = -k * 0.5 + ((y / (k * 0.035)) % 2) * k * 0.02; x < k * 0.5; x += k * 0.04) { ctx.beginPath(); ctx.arc(x, y, k * 0.018, 0, Math.PI); ctx.stroke(); }
  }
  if (L.armor === "leather") { ctx.strokeStyle = "#3a2616"; ctx.lineWidth = k * 0.035; line(ctx, -k * 0.35, -k * 0.1, k * 0.35, k * 0.3); }
  if (L.armor === "robe" || L.armor === "cloth") { ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.03; line(ctx, 0, -k * 0.2, 0, k * 0.35); }
  ctx.restore();
  if (L.armor === "plate") {
    for (const s of [-1, 1]) { circle(ctx, s * k * 0.34, k * 0.04, k * 0.15); fillStroke(ctx, lit(ctx, s * k * 0.34, k * 0.04, k * 0.15, METAL, 0.5), "rgba(0,0,0,0.6)", OUT(k)); ctx.fillStyle = DARKMETAL; circle(ctx, s * k * 0.34, k * 0.04, k * 0.02); ctx.fill(); }
  }
  if (skeleton) { // ribs peeking through
    ctx.strokeStyle = rgba(L.bone, 0.8); ctx.lineWidth = k * 0.018;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, k * 0.1, k * (0.12 + i * 0.07), Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  }
  // offhand + hands + weapon
  offhandTop(ctx, k, L, lh);
  for (const hand of [lh, rh]) { circle(ctx, hand[0], hand[1], k * (skeleton ? 0.045 : 0.06)); fillStroke(ctx, lit(ctx, hand[0], hand[1], k * 0.06, skin, 0.3), "rgba(0,0,0,0.55)", OUT(k)); }
  weaponTop(ctx, k, L, [lh, rh]);
  headTop(ctx, k, L, skin, skeleton);
}

function furStrokes(ctx, rng, cx, cy, rx, ry, col, n, k) {
  ctx.lineWidth = Math.max(0.7, k * 0.008); ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a = rng() * TAU, d = Math.sqrt(rng());
    const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
    ctx.strokeStyle = rng() < 0.5 ? rgba(shade(col, 0.25).startsWith("rgb") ? "#ffffff" : "#ffffff", 0.12) : "rgba(0,0,0,0.18)";
    line(ctx, x, y, x + rand(rng, -0.01, 0.01) * k, y + k * 0.045);
  }
}

function topBeast(ctx, k, L, rng) {
  const t = L.beastType;
  const dims = { wolf: [0.25, 0.55, 0.18], bear: [0.36, 0.56, 0.23], cat: [0.26, 0.58, 0.18], boar: [0.32, 0.5, 0.21], rat: [0.2, 0.46, 0.14] }[t] || [0.25, 0.55, 0.18];
  const [brx, bry, hr] = dims.map((v) => v * k);
  const fur = L.fur;
  const by = k * 0.15;
  // tail
  ctx.lineCap = "round";
  if (t === "wolf") { capsule(ctx, 0, by + bry * 0.8, k * 0.18, by + bry * 1.45, k * 0.09); fillStroke(ctx, lit(ctx, k * 0.1, by + bry * 1.2, k * 0.2, fur, 0.2), "rgba(0,0,0,0.5)", OUT(k)); }
  else if (t === "cat" || t === "rat") { ctx.strokeStyle = t === "rat" ? "#d8a0a0" : fur; ctx.lineWidth = k * (t === "rat" ? 0.03 : 0.05); ctx.beginPath(); ctx.moveTo(0, by + bry * 0.8); ctx.bezierCurveTo(k * 0.3, by + bry * 1.1, -k * 0.2, by + bry * 1.4, k * 0.12, by + bry * 1.7); ctx.stroke(); }
  // legs
  for (const [sx, sy] of [[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]]) {
    ell(ctx, sx * brx * 0.95, by + sy * bry * 0.7, brx * 0.3, bry * 0.2); fillStroke(ctx, shade(fur, -0.25), "rgba(0,0,0,0.55)", OUT(k));
  }
  shadowOn(ctx, k, 1);
  ell(ctx, 0, by, brx, bry); ctx.fillStyle = fur; ctx.fill();
  shadowOff(ctx);
  ell(ctx, 0, by, brx, bry); fillStroke(ctx, lit(ctx, 0, by, Math.max(brx, bry), fur, 0.25), "rgba(0,0,0,0.55)", OUT(k));
  ctx.save(); ell(ctx, 0, by, brx, bry); ctx.clip();
  if (L.pattern === "stripes") { ctx.strokeStyle = "rgba(20,15,10,0.6)"; ctx.lineWidth = k * 0.03; for (let y = by - bry; y < by + bry; y += k * 0.1) { ctx.beginPath(); ctx.moveTo(-brx, y + k * 0.03); ctx.quadraticCurveTo(0, y - k * 0.03, brx, y + k * 0.03); ctx.stroke(); } }
  if (L.pattern === "spots") { ctx.fillStyle = "rgba(20,15,10,0.45)"; for (let i = 0; i < 14; i++) { circle(ctx, rand(rng, -brx, brx), by + rand(rng, -bry, bry), k * rand(rng, 0.025, 0.05)); ctx.fill(); } }
  furStrokes(ctx, rng, 0, by, brx, bry, fur, 120, k);
  ctx.strokeStyle = "rgba(0,0,0,0.2)"; ctx.lineWidth = k * 0.02; line(ctx, 0, by - bry * 0.8, 0, by + bry * 0.8);
  ctx.restore();
  // head
  const hy = by - bry - hr * 0.35;
  const ear = (sx) => {
    ctx.save(); ctx.translate(sx * hr * 0.6, hy - hr * 0.35);
    if (t === "bear" || t === "rat") { circle(ctx, 0, 0, hr * (t === "rat" ? 0.45 : 0.3)); fillStroke(ctx, t === "rat" ? "#d8a0a0" : shade(fur, -0.15), "rgba(0,0,0,0.5)", OUT(k)); }
    else if (t === "boar") { ell(ctx, sx * hr * 0.2, 0, hr * 0.25, hr * 0.15, sx * 0.6); fillStroke(ctx, shade(fur, -0.2), "rgba(0,0,0,0.5)", OUT(k)); }
    else { poly(ctx, [[-hr * 0.25, hr * 0.2], [hr * 0.25, hr * 0.2], [sx * hr * 0.15, -hr * 0.45]]); fillStroke(ctx, shade(fur, -0.15), "rgba(0,0,0,0.5)", OUT(k)); }
    ctx.restore();
  };
  ear(-1); ear(1);
  const snoutLen = { wolf: 0.85, bear: 0.6, cat: 0.35, boar: 0.6, rat: 0.8 }[t] ?? 0.6;
  shadowOn(ctx, k, 0.8);
  circle(ctx, 0, hy, hr); ctx.fillStyle = fur; ctx.fill();
  shadowOff(ctx);
  circle(ctx, 0, hy, hr); fillStroke(ctx, lit(ctx, 0, hy, hr, fur, 0.3), "rgba(0,0,0,0.55)", OUT(k));
  ell(ctx, 0, hy - hr * (0.55 + snoutLen * 0.35), hr * 0.42, hr * snoutLen * 0.6); fillStroke(ctx, lit(ctx, 0, hy - hr, hr * 0.5, shade(fur, 0.12), 0.2), "rgba(0,0,0,0.5)", OUT(k));
  const noseY = hy - hr * (0.55 + snoutLen * 0.95);
  if (t === "boar") { ell(ctx, 0, noseY + hr * 0.1, hr * 0.28, hr * 0.16); fillStroke(ctx, "#c88a8a", "rgba(0,0,0,0.5)", OUT(k)); ctx.strokeStyle = "#f0e8d8"; ctx.lineWidth = k * 0.025; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * hr * 0.25, noseY + hr * 0.25); ctx.quadraticCurveTo(s * hr * 0.55, noseY + hr * 0.1, s * hr * 0.45, noseY - hr * 0.15); ctx.stroke(); } }
  else { circle(ctx, 0, noseY + hr * 0.08, hr * 0.13); ctx.fillStyle = t === "rat" ? "#d8a0a0" : "#1a1614"; ctx.fill(); }
  for (const s of [-1, 1]) { circle(ctx, s * hr * 0.42, hy - hr * 0.45, hr * 0.12); ctx.fillStyle = L.eyes || "#c79a2a"; ctx.fill(); circle(ctx, s * hr * 0.42, hy - hr * 0.45, hr * 0.05); ctx.fillStyle = "#111"; ctx.fill(); }
  if (t === "cat" || t === "rat") { ctx.strokeStyle = "rgba(240,235,225,0.7)"; ctx.lineWidth = Math.max(0.6, k * 0.006); for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) line(ctx, s * hr * 0.2, noseY + hr * 0.2, s * hr * 1.0, noseY + hr * (0.1 + i * 0.15)); }
}

function topDragon(ctx, k, L, rng) {
  const S = L.scales, W = L.wings;
  // wings
  for (const s of [-1, 1]) {
    ctx.save(); ctx.scale(s, 1);
    const sh = [k * 0.12, -k * 0.12], wr = [k * 0.48, -k * 0.42];
    const tips = [[k * 0.98, -k * 0.5], [k * 0.98, -k * 0.05], [k * 0.86, k * 0.32], [k * 0.58, k * 0.5]];
    shadowOn(ctx, k, 1.3);
    ctx.beginPath(); ctx.moveTo(sh[0], sh[1]); ctx.lineTo(wr[0], wr[1]); ctx.lineTo(tips[0][0], tips[0][1]);
    for (let i = 1; i < tips.length; i++) { const p = tips[i - 1], q = tips[i]; ctx.quadraticCurveTo((p[0] + q[0]) / 2 - k * 0.12, (p[1] + q[1]) / 2, q[0], q[1]); }
    ctx.quadraticCurveTo(k * 0.35, k * 0.38, sh[0], k * 0.2); ctx.closePath();
    ctx.fillStyle = W; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lin(ctx, sh[0], 0, k, 0, [[0, shade(W, -0.2)], [1, shade(W, 0.15)]]); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = OUT(k); ctx.stroke();
    ctx.strokeStyle = shade(S, -0.2); ctx.lineWidth = k * 0.035; ctx.lineCap = "round";
    line(ctx, sh[0], sh[1], wr[0], wr[1]);
    ctx.lineWidth = k * 0.018;
    for (const tp of tips) line(ctx, wr[0], wr[1], tp[0], tp[1]);
    circle(ctx, wr[0], wr[1], k * 0.03); ctx.fillStyle = L.hornColor; ctx.fill();
    ctx.restore();
  }
  // tail
  ctx.strokeStyle = S; ctx.lineCap = "round";
  const tail = [[0, k * 0.3], [k * 0.12, k * 0.6], [-k * 0.05, k * 0.82], [k * 0.2, k * 0.95]];
  for (let i = 0; i < 3; i++) { ctx.lineWidth = k * (0.13 - i * 0.04); line(ctx, tail[i][0], tail[i][1], tail[i + 1][0], tail[i + 1][1]); }
  poly(ctx, [[k * 0.2, k * 0.9], [k * 0.3, k * 0.98], [k * 0.16, k * 1.02]]); ctx.fillStyle = shade(S, -0.2); ctx.fill();
  // legs
  for (const [sx, sy] of [[-1, -0.05], [1, -0.05], [-1, 0.28], [1, 0.28]]) { ell(ctx, sx * k * 0.2, sy * k, k * 0.08, k * 0.06, sx * 0.4); fillStroke(ctx, shade(S, -0.25), "rgba(0,0,0,0.5)", OUT(k)); }
  // body
  shadowOn(ctx, k, 1);
  ell(ctx, 0, k * 0.1, k * 0.19, k * 0.32); ctx.fillStyle = S; ctx.fill();
  shadowOff(ctx);
  ell(ctx, 0, k * 0.1, k * 0.19, k * 0.32); fillStroke(ctx, lit(ctx, 0, k * 0.1, k * 0.3, S, 0.3), "rgba(0,0,0,0.55)", OUT(k));
  ctx.save(); ell(ctx, 0, k * 0.1, k * 0.19, k * 0.32); ctx.clip();
  ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = Math.max(0.6, k * 0.006);
  for (let y = -k * 0.25; y < k * 0.45; y += k * 0.045) for (let x = -k * 0.2; x < k * 0.2; x += k * 0.05) { ctx.beginPath(); ctx.arc(x + ((y / (k * 0.045)) % 2) * k * 0.025, y, k * 0.025, 0, Math.PI); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = L.hornColor;
  for (let y = -k * 0.15; y < k * 0.4; y += k * 0.08) { poly(ctx, [[-k * 0.025, y + k * 0.03], [k * 0.025, y + k * 0.03], [0, y - k * 0.03]]); ctx.fill(); }
  // neck + head
  ctx.strokeStyle = S; ctx.lineWidth = k * 0.12; line(ctx, 0, -k * 0.15, 0, -k * 0.5);
  shadowOn(ctx, k, 0.8);
  poly(ctx, [[0, -k * 0.9], [k * 0.08, -k * 0.74], [k * 0.13, -k * 0.56], [k * 0.07, -k * 0.46], [-k * 0.07, -k * 0.46], [-k * 0.13, -k * 0.56], [-k * 0.08, -k * 0.74]]);
  ctx.fillStyle = S; ctx.fill();
  shadowOff(ctx);
  fillStroke(ctx, lit(ctx, 0, -k * 0.62, k * 0.2, S, 0.3), "rgba(0,0,0,0.6)", OUT(k));
  ctx.fillStyle = L.hornColor; ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = OUT(k);
  for (const s of [-1, 1]) { poly(ctx, [[s * k * 0.07, -k * 0.55], [s * k * 0.11, -k * 0.5], [s * k * 0.2, -k * 0.3]]); ctx.fill(); ctx.stroke(); }
  for (const s of [-1, 1]) { glow(ctx, s * k * 0.065, -k * 0.64, k * 0.05, L.eyes, 0.8); circle(ctx, s * k * 0.065, -k * 0.64, k * 0.018); ctx.fillStyle = L.eyes; ctx.fill(); }
  ctx.fillStyle = "#111"; for (const s of [-1, 1]) { circle(ctx, s * k * 0.02, -k * 0.86, k * 0.01); ctx.fill(); }
}

function topSpider(ctx, k, L, rng) {
  const col = L.body;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = -0.9 + i * 0.55;
    const x0 = s * k * 0.12, y0 = -k * 0.2 + i * k * 0.05;
    const kx = s * k * (0.45 + 0.05 * Math.cos(a)), ky = y0 + Math.sin(a) * k * 0.45 - k * 0.15;
    const ex = s * k * (0.85 - Math.abs(i - 1.5) * 0.08), ey = y0 + Math.sin(a) * k * 0.75;
    ctx.strokeStyle = shade(col, -0.2); ctx.lineWidth = k * 0.04;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(kx, ky); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(kx, ky); ctx.stroke();
  }
  shadowOn(ctx, k, 1);
  ell(ctx, 0, k * 0.28, k * 0.3, k * 0.38); ctx.fillStyle = col; ctx.fill();
  shadowOff(ctx);
  ell(ctx, 0, k * 0.28, k * 0.3, k * 0.38); fillStroke(ctx, lit(ctx, 0, k * 0.28, k * 0.38, col, 0.35), "rgba(0,0,0,0.6)", OUT(k));
  if (L.pattern === "spots" || L.pattern === "stripes") {
    ctx.fillStyle = "#b02020";
    poly(ctx, [[0, k * 0.1], [k * 0.07, k * 0.22], [0, k * 0.3], [k * 0.07, k * 0.42], [0, k * 0.52], [-k * 0.07, k * 0.42], [0, k * 0.3], [-k * 0.07, k * 0.22]]); ctx.fill();
  }
  ell(ctx, 0, -k * 0.2, k * 0.17, k * 0.17); fillStroke(ctx, lit(ctx, 0, -k * 0.2, k * 0.17, shade(col, 0.05), 0.3), "rgba(0,0,0,0.6)", OUT(k));
  for (const [x, y, r] of [[-0.05, -0.32, 0.03], [0.05, -0.32, 0.03], [-0.1, -0.28, 0.02], [0.1, -0.28, 0.02], [-0.03, -0.27, 0.015], [0.03, -0.27, 0.015]]) {
    glow(ctx, x * k, y * k, r * k * 2.5, L.eyes, 0.5); circle(ctx, x * k, y * k, r * k); ctx.fillStyle = L.eyes; ctx.fill();
  }
  ctx.fillStyle = "#1a1614"; for (const s of [-1, 1]) { poly(ctx, [[s * k * 0.02, -k * 0.36], [s * k * 0.07, -k * 0.37], [s * k * 0.04, -k * 0.46]]); ctx.fill(); }
}

function topOoze(ctx, k, L, rng, portrait = false) {
  const col = L.body;
  const pts = [];
  const n = 14;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; const r = k * (0.72 + rand(rng, -0.08, 0.08)); pts.push([Math.cos(a) * r, Math.sin(a) * r * (portrait ? 0.85 : 1) + (portrait ? k * 0.12 : 0)]); }
  const path = () => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!i) { const l = pts[n - 1]; ctx.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); } ctx.quadraticCurveTo(p[0], p[1], mx, my); }
    ctx.closePath();
  };
  shadowOn(ctx, k, 1); path(); ctx.fillStyle = rgba(col, 0.85); ctx.fill(); shadowOff(ctx);
  path(); ctx.fillStyle = lit(ctx, 0, 0, k * 0.75, col, 0.35); ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = rgba(shade(col, -0.4).startsWith("rgb") ? "#000000" : col, 0.35); ctx.lineWidth = OUT(k) * 1.5; path(); ctx.stroke();
  for (let i = 0; i < 9; i++) { const x = rand(rng, -0.45, 0.45) * k, y = rand(rng, -0.45, 0.45) * k, r = rand(rng, 0.03, 0.09) * k; circle(ctx, x, y, r); ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = OUT(k); ctx.stroke(); circle(ctx, x - r * 0.3, y - r * 0.3, r * 0.25); ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fill(); }
  ell(ctx, -k * 0.25, -k * 0.3, k * 0.2, k * 0.08, -0.6); ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.fill();
  if (portrait) eyesPair(ctx, k, 0, -k * 0.05, k * 0.11, L.eyes || "#f0f0f0", "neutral");
}

const ELEM_PAL = {
  fire: ["#5a1204", "#b8300a", "#ff6a12", "#ffb43a", "#fff2b8"],
  water: ["#0b2740", "#1a4f7e", "#2f7fb8", "#78bce6", "#e4f6ff"],
  earth: ["#2a2420", "#4a3f36", "#6a5c4e", "#8a7a68", "#ffb030"],
  air: ["#4f5966", "#7f8b99", "#aeb9c5", "#d8e0e8", "#ffffff"],
};
const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];

// Radial ring of flame/wave tongues (top-down)
function tongueRing(ctx, rng, n, rv, rt, swirl, col, alpha = 1) {
  const step = TAU / n, off = rng() * TAU;
  const tips = Array.from({ length: n }, () => rand(rng, 0.75, 1.15));
  ctx.beginPath();
  for (let j = 0; j < n; j++) {
    const a = off + j * step, rtj = rv + (rt - rv) * tips[j];
    const v0 = polar(a, rv), c1 = polar(a + step * 0.2 + swirl * 0.4, rv + (rtj - rv) * 0.6), tip = polar(a + step * 0.5 + swirl, rtj);
    const c2 = polar(a + step * 0.8 + swirl * 0.3, rv + (rtj - rv) * 0.35), v1 = polar(a + step, rv);
    if (!j) ctx.moveTo(v0[0], v0[1]);
    ctx.quadraticCurveTo(c1[0], c1[1], tip[0], tip[1]);
    ctx.quadraticCurveTo(c2[0], c2[1], v1[0], v1[1]);
  }
  ctx.closePath();
  ctx.globalAlpha = alpha; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1;
}

// Upright flame silhouette with tongues along the top (portrait)
function flameSil(ctx, rng, cx, cy, w, h, n, col, round = false) {
  const tips = Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return h * (0.55 + 0.45 * Math.sin(Math.PI * t)) * rand(rng, 0.8, 1.1); });
  ctx.beginPath();
  ctx.moveTo(cx - w, cy);
  ctx.bezierCurveTo(cx - w * 1.05, cy + h * 0.55, cx + w * 1.05, cy + h * 0.55, cx + w, cy);
  for (let i = n - 1; i >= 0; i--) {
    const t = i / (n - 1), x = cx - w + 2 * w * t, tip = cy - tips[i];
    const lean = round ? w * 0.18 : w * 0.08 * (t - 0.5);
    const prevX = cx - w + 2 * w * ((i + 0.5) / (n - 1));
    ctx.quadraticCurveTo(Math.min(cx + w, prevX) + lean, cy - tips[i] * (round ? 0.75 : 0.45), x + lean * 2, tip);
    const nx = cx - w + 2 * w * Math.max(0, (i - 0.5) / (n - 1));
    ctx.quadraticCurveTo(x - lean * (round ? 3 : 0.5), cy - tips[i] * (round ? 0.55 : 0.5), nx, cy - h * 0.2 * (i ? 1 : 0));
  }
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
}

function topElemental(ctx, k, L, rng, portrait = false) {
  const e = L.element, pal = ELEM_PAL[e] || ELEM_PAL.fire;
  const eyeCol = L.eyes && L.eyes !== "#4a7bb7" ? L.eyes : e === "fire" ? "#fff6c0" : e === "earth" ? "#ffb030" : e === "water" ? "#e8fbff" : "#ffffff";
  if (e === "earth") {
    if (portrait) {
      glow(ctx, 0, k * 0.1, k * 0.9, pal[4], 0.18);
      for (let i = 0; i < 9; i++) { // shoulders of stacked rock
        const x = rand(rng, -0.85, 0.85) * k, y = k * rand(rng, 0.55, 0.95), r = k * rand(rng, 0.18, 0.3);
        poly(ctx, Array.from({ length: 7 }, (_, j) => { const b = (j / 7) * TAU; return [x + Math.cos(b) * r * rand(rng, 0.75, 1.1), y + Math.sin(b) * r * rand(rng, 0.75, 1.1)]; }));
        fillStroke(ctx, lit(ctx, x, y, r, pick(rng, pal.slice(1, 4)), 0.25), "rgba(0,0,0,0.55)", OUT(k));
      }
      const head = Array.from({ length: 9 }, (_, j) => { const b = (j / 9) * TAU; return [Math.cos(b) * k * 0.42 * rand(rng, 0.88, 1.05), -k * 0.1 + Math.sin(b) * k * 0.46 * rand(rng, 0.88, 1.05)]; });
      shadowOn(ctx, k, 1); poly(ctx, head); ctx.fillStyle = pal[2]; ctx.fill(); shadowOff(ctx);
      poly(ctx, head); fillStroke(ctx, lit(ctx, 0, -k * 0.15, k * 0.5, pal[3], 0.2), "rgba(0,0,0,0.6)", OUT(k) * 1.3);
      ctx.strokeStyle = pal[4]; ctx.lineWidth = k * 0.014; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-k * 0.3, -k * 0.4); ctx.lineTo(-k * 0.12, -k * 0.3); ctx.lineTo(-k * 0.16, -k * 0.18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(k * 0.34, k * 0.05); ctx.lineTo(k * 0.18, k * 0.12); ctx.lineTo(k * 0.2, k * 0.28); ctx.stroke();
      eyesPair(ctx, k, 0, -k * 0.12, k * 0.15, eyeCol, "angry", true);
      ctx.strokeStyle = rgba(pal[4], 0.8); ctx.lineWidth = k * 0.02; line(ctx, -k * 0.12, k * 0.12, k * 0.12, k * 0.12);
      return;
    }
    for (let i = 0; i < 13; i++) {
      const a = rng() * TAU, d = Math.sqrt(rng()) * k * 0.55, r = k * rand(rng, 0.12, 0.24);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      shadowOn(ctx, k, 0.7);
      poly(ctx, Array.from({ length: 6 }, (_, j) => { const b = (j / 6) * TAU + rng() * 0.4; return [x + Math.cos(b) * r * rand(rng, 0.7, 1.1), y + Math.sin(b) * r * rand(rng, 0.7, 1.1)]; }));
      ctx.fillStyle = pick(rng, pal.slice(1, 4)); ctx.fill(); shadowOff(ctx);
      ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = OUT(k); ctx.stroke();
    }
    ctx.strokeStyle = pal[4]; ctx.lineWidth = k * 0.015;
    for (let i = 0; i < 6; i++) { const a = rng() * TAU; line(ctx, 0, 0, Math.cos(a) * k * 0.5, Math.sin(a) * k * 0.5); }
    return;
  }
  if (e === "air") {
    glow(ctx, 0, 0, k * 0.9, pal[2], 0.35);
    ctx.lineCap = "round";
    for (let arm = 0; arm < 5; arm++) {
      const a0 = (arm / 5) * TAU + rng() * 0.3;
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = rgba(pal[2 + i], 0.55 + i * 0.12); ctx.lineWidth = k * (0.09 - i * 0.025);
        ctx.beginPath();
        for (let t = 0; t <= 1.001; t += 0.04) { const r = k * (0.08 + t * 0.78), a = a0 + t * 2.6 + i * 0.08; const [x, y] = polar(a, r); t ? ctx.lineTo(x, y * (portrait ? 0.9 : 1)) : ctx.moveTo(x, y); }
        ctx.stroke();
      }
    }
    glow(ctx, 0, 0, k * 0.35, "#ffffff", 0.7);
    if (portrait) eyesPair(ctx, k, 0, -k * 0.08, k * 0.13, eyeCol, "angry", true);
    return;
  }
  const water = e === "water";
  if (!portrait) {
    glow(ctx, 0, 0, k * 0.98, pal[2], 0.45);
    tongueRing(ctx, rng, water ? 7 : 11, k * 0.5, k * 0.95, water ? 0.9 : 0.35, pal[1], 0.95);
    tongueRing(ctx, rng, water ? 7 : 10, k * 0.4, k * 0.78, water ? 0.9 : 0.4, pal[2]);
    tongueRing(ctx, rng, water ? 6 : 9, k * 0.3, k * 0.58, water ? 1.0 : 0.45, pal[3]);
    tongueRing(ctx, rng, 7, k * 0.16, k * 0.36, water ? 1.0 : 0.5, pal[4], 0.95);
    if (water) { ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = k * 0.02; for (let i = 0; i < 4; i++) { const a = rng() * TAU; ctx.beginPath(); ctx.arc(0, 0, k * rand(rng, 0.35, 0.75), a, a + 0.9); ctx.stroke(); } }
    else { ctx.fillStyle = "#ffe08a"; for (let i = 0; i < 14; i++) { const [x, y] = polar(rng() * TAU, k * rand(rng, 0.6, 0.95)); circle(ctx, x, y, k * rand(rng, 0.008, 0.02)); ctx.fill(); } }
    glow(ctx, 0, 0, k * 0.3, pal[4], 0.9);
    return;
  }
  // portrait: an upright figure of flame / water with a face
  glow(ctx, 0, 0, k, pal[2], 0.45);
  const layers = [[0.95, 1.05, pal[1]], [0.78, 0.92, pal[2]], [0.58, 0.75, pal[3]], [0.34, 0.5, pal[4]]];
  layers.forEach(([w, h, c], i) => flameSil(ctx, rng, 0, k * (0.75 - i * 0.04), k * w, k * (1.55 * h), water ? 6 : 5 + (i % 2), c, water));
  if (!water) { ctx.fillStyle = "#ffe08a"; for (let i = 0; i < 12; i++) { circle(ctx, rand(rng, -0.8, 0.8) * k, rand(rng, -0.9, 0.2) * k, k * rand(rng, 0.008, 0.02)); ctx.fill(); } }
  else { ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = k * 0.018; for (let i = 0; i < 4; i++) { const x = rand(rng, -0.5, 0.5) * k, y = rand(rng, -0.4, 0.5) * k; ctx.beginPath(); ctx.arc(x, y, k * 0.1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
  // face: dark sockets with bright eyes, so it reads on a bright body
  for (const s of [-1, 1]) { ell(ctx, s * k * 0.14, -k * 0.05, k * 0.09, k * 0.05, s * 0.3); ctx.fillStyle = rgba(pal[0], 0.85); ctx.fill(); }
  eyesPair(ctx, k, 0, -k * 0.05, k * 0.14, eyeCol, "angry", true);
  ctx.beginPath(); ctx.moveTo(-k * 0.1, k * 0.16); ctx.quadraticCurveTo(0, k * 0.24, k * 0.1, k * 0.16); ctx.quadraticCurveTo(0, k * 0.2, -k * 0.1, k * 0.16); ctx.fillStyle = rgba(pal[0], 0.85); ctx.fill();
}

function topBird(ctx, k, L, rng) {
  const F = L.feathers;
  for (const s of [-1, 1]) {
    ctx.save(); ctx.scale(s, 1);
    shadowOn(ctx, k, 1.2);
    ctx.beginPath(); ctx.moveTo(k * 0.08, -k * 0.1);
    ctx.quadraticCurveTo(k * 0.55, -k * 0.38, k * 0.98, -k * 0.2);
    for (let i = 0; i < 6; i++) ctx.lineTo(k * (0.95 - i * 0.12), -k * 0.12 + i * k * 0.06 + (i % 2) * k * 0.05);
    ctx.quadraticCurveTo(k * 0.3, k * 0.22, k * 0.08, k * 0.12); ctx.closePath();
    ctx.fillStyle = F; ctx.fill(); shadowOff(ctx);
    ctx.fillStyle = lin(ctx, 0, 0, k, 0, [[0, shade(F, 0.1)], [1, shade(F, -0.3)]]); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = OUT(k); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    for (let i = 0; i < 7; i++) line(ctx, k * 0.2 + i * k * 0.1, -k * 0.1, k * 0.3 + i * k * 0.1, k * 0.05);
    ctx.restore();
  }
  poly(ctx, [[-k * 0.12, k * 0.3], [k * 0.12, k * 0.3], [k * 0.2, k * 0.7], [0, k * 0.62], [-k * 0.2, k * 0.7]]); fillStroke(ctx, shade(F, -0.15), "rgba(0,0,0,0.5)", OUT(k));
  ell(ctx, 0, k * 0.05, k * 0.14, k * 0.3); fillStroke(ctx, lit(ctx, 0, 0, k * 0.3, F, 0.25), "rgba(0,0,0,0.55)", OUT(k));
  circle(ctx, 0, -k * 0.3, k * 0.11); fillStroke(ctx, lit(ctx, 0, -k * 0.3, k * 0.11, F === "#6a4a2a" ? "#e8e0d0" : shade(F, 0.15), 0.3), "rgba(0,0,0,0.55)", OUT(k));
  poly(ctx, [[-k * 0.04, -k * 0.38], [k * 0.04, -k * 0.38], [0, -k * 0.5]]); fillStroke(ctx, L.beak, "rgba(0,0,0,0.5)", OUT(k));
  for (const s of [-1, 1]) { circle(ctx, s * k * 0.05, -k * 0.33, k * 0.02); ctx.fillStyle = "#111"; ctx.fill(); }
}

function topSerpent(ctx, k, L, rng) {
  const S = L.scales;
  ctx.lineCap = "round";
  const pts = [];
  for (let t = 0; t <= 1; t += 0.02) { const a = t * TAU * 1.6, r = k * (0.68 - t * 0.5); pts.push([Math.cos(a + 1.6) * r, Math.sin(a + 1.6) * r + k * 0.05]); }
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < pts.length - 1; i++) {
      const t = i / pts.length, w = k * (0.1 + t * 0.12);
      ctx.strokeStyle = pass ? S : "rgba(0,0,0,0.6)"; ctx.lineWidth = pass ? w : w + OUT(k) * 2;
      line(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    }
  }
  if (L.pattern !== "plain") { ctx.fillStyle = "rgba(20,15,10,0.45)"; for (let i = 2; i < pts.length - 1; i += 3) { circle(ctx, pts[i][0], pts[i][1], k * 0.035); ctx.fill(); } }
  const [hx, hy] = pts[pts.length - 1];
  shadowOn(ctx, k, 0.8);
  ell(ctx, hx, hy - k * 0.05, k * 0.13, k * 0.17); ctx.fillStyle = S; ctx.fill(); shadowOff(ctx);
  ell(ctx, hx, hy - k * 0.05, k * 0.13, k * 0.17); fillStroke(ctx, lit(ctx, hx, hy, k * 0.17, S, 0.3), "rgba(0,0,0,0.55)", OUT(k));
  for (const s of [-1, 1]) { circle(ctx, hx + s * k * 0.06, hy - k * 0.12, k * 0.025); ctx.fillStyle = L.eyes; ctx.fill(); }
  ctx.strokeStyle = "#c0303a"; ctx.lineWidth = k * 0.012; line(ctx, hx, hy - k * 0.22, hx, hy - k * 0.3); line(ctx, hx, hy - k * 0.3, hx - k * 0.02, hy - k * 0.33); line(ctx, hx, hy - k * 0.3, hx + k * 0.02, hy - k * 0.33);
}

// ---------------------------------------------------------------- portraits

function eyesPair(ctx, k, cx, cy, spread, color, expr, glowing = false) {
  for (const s of [-1, 1]) {
    const x = cx + s * spread, y = cy;
    if (glowing) { glow(ctx, x, y, k * 0.08, color, 0.7); ell(ctx, x, y, k * 0.045, k * 0.025); ctx.fillStyle = color; ctx.fill(); continue; }
    ell(ctx, x, y, k * 0.065, k * 0.035); ctx.fillStyle = "#f4f0ea"; ctx.fill();
    ctx.save(); ell(ctx, x, y, k * 0.065, k * 0.035); ctx.clip();
    circle(ctx, x, y, k * 0.03); ctx.fillStyle = color; ctx.fill();
    circle(ctx, x, y, k * 0.014); ctx.fillStyle = "#111"; ctx.fill();
    circle(ctx, x - k * 0.01, y - k * 0.012, k * 0.007); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(30,20,15,0.8)"; ctx.lineWidth = Math.max(1, k * 0.012);
    ctx.beginPath(); ctx.ellipse(x, y, k * 0.065, k * 0.035, 0, Math.PI, TAU); ctx.stroke();
  }
}

function brows(ctx, k, y, spread, col, expr) {
  ctx.strokeStyle = col; ctx.lineWidth = k * 0.025; ctx.lineCap = "round";
  for (const s of [-1, 1]) {
    const inner = expr === "angry" ? k * 0.03 : expr === "grim" ? k * 0.01 : expr === "smile" ? -k * 0.015 : 0;
    ctx.beginPath(); ctx.moveTo(s * (spread - k * 0.06), y + inner); ctx.quadraticCurveTo(s * spread, y - k * 0.02, s * (spread + k * 0.07), y - (expr === "angry" ? k * 0.01 : 0)); ctx.stroke();
  }
}

function portraitHumanoid(ctx, k, L, rng, skeleton = false) {
  const skin = skeleton ? L.bone : L.skin;
  const hairCol = L.hair;
  const covers = ["hood", "helmet"].includes(L.headgear);
  const hx = 0, hy = -k * 0.12, hrx = k * 0.3, hry = k * 0.38;
  // long hair / hood back layer
  if (!skeleton && !covers && ["long", "braids"].includes(L.hairStyle)) {
    poly(ctx, [[hx - hrx * 1.25, hy - hry * 0.4], [hx + hrx * 1.25, hy - hry * 0.4], [hx + hrx * 1.4, hy + hry * 1.7], [hx - hrx * 1.4, hy + hry * 1.7]]);
    fillStroke(ctx, lin(ctx, 0, hy, 0, hy + hry * 1.7, [[0, hairCol], [1, shade(hairCol, -0.35)]]), "rgba(0,0,0,0.4)", OUT(k));
  }
  if (L.headgear === "hood") {
    const c = L.cloak || L.outfit;
    ell(ctx, hx, hy + k * 0.02, hrx * 1.55, hry * 1.35); fillStroke(ctx, lit(ctx, hx, hy, hrx * 1.6, c, 0.15), "rgba(0,0,0,0.5)", OUT(k));
  }
  // torso
  const ty = k * 0.42;
  ctx.beginPath(); ctx.moveTo(-k * 1.1, k * 1.2); ctx.lineTo(-k * 0.95, ty + k * 0.2); ctx.quadraticCurveTo(-k * 0.6, ty - k * 0.05, -k * 0.2, ty - k * 0.08);
  ctx.lineTo(k * 0.2, ty - k * 0.08); ctx.quadraticCurveTo(k * 0.6, ty - k * 0.05, k * 0.95, ty + k * 0.2); ctx.lineTo(k * 1.1, k * 1.2); ctx.closePath();
  const torsoCol = L.armor === "plate" ? METAL : L.armor === "chain" ? "#7d838b" : L.outfit;
  fillStroke(ctx, lin(ctx, 0, ty, 0, k, [[0, shade(torsoCol, 0.15)], [1, shade(torsoCol, -0.3)]]), "rgba(0,0,0,0.55)", OUT(k));
  if (L.armor === "chain") { ctx.save(); ctx.clip(); ctx.strokeStyle = "rgba(220,225,230,0.35)"; ctx.lineWidth = Math.max(0.7, k * 0.006); for (let y = ty - k * 0.1; y < k; y += k * 0.03) for (let x = -k; x < k; x += k * 0.035) { ctx.beginPath(); ctx.arc(x + ((y / (k * 0.03)) % 2) * k * 0.017, y, k * 0.016, 0, Math.PI); ctx.stroke(); } ctx.restore(); }
  if (L.cloak) for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * k * 0.28, ty - k * 0.07);
    ctx.quadraticCurveTo(s * k * 0.85, ty - k * 0.04, s * k * 1.0, ty + k * 0.3); ctx.lineTo(s * k * 1.12, k * 1.2); ctx.lineTo(s * k * 0.72, k * 1.2);
    ctx.quadraticCurveTo(s * k * 0.62, ty + k * 0.2, s * k * 0.3, ty + k * 0.06); ctx.closePath();
    fillStroke(ctx, lin(ctx, 0, ty, 0, k * 1.2, [[0, shade(L.cloak, 0.12)], [1, shade(L.cloak, -0.3)]]), "rgba(0,0,0,0.5)", OUT(k));
  }
  if (L.armor === "plate") for (const s of [-1, 1]) { ell(ctx, s * k * 0.62, ty + k * 0.12, k * 0.32, k * 0.18, s * -0.25); fillStroke(ctx, lit(ctx, s * k * 0.62, ty + k * 0.05, k * 0.32, METAL, 0.5), "rgba(0,0,0,0.6)", OUT(k)); }
  if (L.armor === "leather") { ctx.strokeStyle = "#3a2616"; ctx.lineWidth = k * 0.05; line(ctx, -k * 0.55, ty, k * 0.3, k * 1.0); }
  // neck + collar
  rr(ctx, -k * 0.1, hy + hry * 0.6, k * 0.2, ty - (hy + hry * 0.6) + k * 0.02, k * 0.05);
  fillStroke(ctx, lin(ctx, -k * 0.1, 0, k * 0.1, 0, [[0, shade(skin, -0.25)], [0.5, skin], [1, shade(skin, -0.25)]]), "rgba(0,0,0,0.4)", OUT(k));
  if (L.armor === "robe" || L.armor === "cloth") {
    ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.04;
    ctx.beginPath(); ctx.moveTo(-k * 0.22, ty - k * 0.06); ctx.lineTo(0, ty + k * (L.armor === "robe" ? 0.25 : 0.12)); ctx.lineTo(k * 0.22, ty - k * 0.06); ctx.stroke();
  }
  if (L.cloak) { circle(ctx, 0, ty + k * 0.02, k * 0.04); fillStroke(ctx, "#d9b44a", "rgba(0,0,0,0.5)", OUT(k)); }
  // ears
  if (!skeleton && !covers) {
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * hrx * 0.95, hy + k * 0.02); ctx.scale(s, 1);
      if (L.ears === "round") ell(ctx, 0, 0, k * 0.05, k * 0.08);
      else poly(ctx, [[-k * 0.02, -k * 0.06], [k * (L.ears === "long" ? 0.3 : 0.14), -k * (L.ears === "long" ? 0.12 : 0.14)], [k * 0.02, k * 0.08]]);
      fillStroke(ctx, shade(skin, -0.08), "rgba(0,0,0,0.5)", OUT(k));
      ctx.restore();
    }
  }
  // head
  ctx.beginPath();
  ctx.moveTo(hx, hy - hry);
  ctx.bezierCurveTo(hx + hrx * 1.05, hy - hry, hx + hrx * 1.08, hy + hry * 0.2, hx + hrx * 0.75, hy + hry * 0.72);
  ctx.quadraticCurveTo(hx + hrx * 0.4, hy + hry * (skeleton ? 0.95 : 1.05), hx, hy + hry * (skeleton ? 0.98 : 1.06));
  ctx.quadraticCurveTo(hx - hrx * 0.4, hy + hry * (skeleton ? 0.95 : 1.05), hx - hrx * 0.75, hy + hry * 0.72);
  ctx.bezierCurveTo(hx - hrx * 1.08, hy + hry * 0.2, hx - hrx * 1.05, hy - hry, hx, hy - hry);
  ctx.closePath();
  fillStroke(ctx, lit(ctx, hx, hy, hry * 1.1, skin, 0.22), "rgba(0,0,0,0.6)", OUT(k) * 1.2);
  if (skeleton) {
    for (const s of [-1, 1]) { ell(ctx, s * k * 0.12, hy - k * 0.02, k * 0.085, k * 0.075); ctx.fillStyle = "#15110e"; ctx.fill(); glow(ctx, s * k * 0.12, hy - k * 0.02, k * 0.05, L.eyes, 0.9); }
    poly(ctx, [[0, hy + k * 0.06], [-k * 0.04, hy + k * 0.15], [k * 0.04, hy + k * 0.15]]); ctx.fillStyle = "#15110e"; ctx.fill();
    ctx.fillStyle = "#f4efe2"; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = OUT(k);
    for (let i = -3; i <= 3; i++) { rr(ctx, i * k * 0.035 - k * 0.016, hy + k * 0.2, k * 0.032, k * 0.06, k * 0.01); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = "rgba(60,50,40,0.5)"; ctx.lineWidth = OUT(k); line(ctx, -k * 0.05, hy - hry * 0.9, k * 0.02, hy - hry * 0.5);
  } else {
    // cheeks
    for (const s of [-1, 1]) { ell(ctx, s * k * 0.16, hy + k * 0.09, k * 0.06, k * 0.035); ctx.fillStyle = "rgba(200,80,70,0.12)"; ctx.fill(); }
    eyesPair(ctx, k, 0, hy - k * 0.01, k * 0.12, L.eyes, L.expression);
    brows(ctx, k, hy - k * 0.08, k * 0.12, shade(hairCol, -0.1), L.expression);
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = Math.max(1, k * 0.012);
    ctx.beginPath(); ctx.moveTo(-k * 0.01, hy + k * 0.0); ctx.quadraticCurveTo(-k * 0.04, hy + k * 0.1, k * 0.01, hy + k * 0.12); ctx.stroke();
    const my = hy + k * 0.2;
    ctx.strokeStyle = "rgba(90,40,35,0.85)"; ctx.lineWidth = Math.max(1, k * 0.014);
    ctx.beginPath(); ctx.moveTo(-k * 0.07, my);
    const curve = L.expression === "smile" ? k * 0.04 : L.expression === "angry" ? -k * 0.025 : L.expression === "grim" ? -k * 0.01 : k * 0.008;
    ctx.quadraticCurveTo(0, my + curve, k * 0.07, my); ctx.stroke();
    if (L.tusks) { ctx.fillStyle = "#f0e8d8"; ctx.strokeStyle = "rgba(0,0,0,0.5)"; for (const s of [-1, 1]) { poly(ctx, [[s * k * 0.05, my + k * 0.005], [s * k * 0.085, my + k * 0.005], [s * k * 0.075, my - k * 0.07]]); ctx.fill(); ctx.stroke(); } }
    // beard
    if (L.beard !== "none") {
      if (L.beard === "stubble") {
        ctx.save(); ctx.beginPath(); ctx.ellipse(0, hy + k * 0.2, hrx * 0.9, k * 0.16, 0, 0, Math.PI); ctx.clip();
        ctx.fillStyle = rgba(hairCol, 0.35); ctx.fillRect(-k, hy + k * 0.1, k * 2, k * 0.4); ctx.restore();
      } else {
        const len = L.beard === "short" ? 0.18 : 0.42;
        ctx.beginPath(); ctx.moveTo(-hrx * 0.82, hy + k * 0.06);
        ctx.quadraticCurveTo(-hrx * 0.7, hy + k * (0.3 + len), 0, hy + k * (0.32 + len));
        ctx.quadraticCurveTo(hrx * 0.7, hy + k * (0.3 + len), hrx * 0.82, hy + k * 0.06);
        ctx.quadraticCurveTo(hrx * 0.5, hy + k * 0.15, k * 0.1, my - k * 0.03); ctx.lineTo(-k * 0.1, my - k * 0.03);
        ctx.quadraticCurveTo(-hrx * 0.5, hy + k * 0.15, -hrx * 0.82, hy + k * 0.06); ctx.closePath();
        fillStroke(ctx, lit(ctx, 0, hy + k * 0.3, k * 0.3, hairCol, 0.15), "rgba(0,0,0,0.45)", OUT(k));
        ctx.strokeStyle = "rgba(90,40,35,0.85)"; ctx.lineWidth = Math.max(1, k * 0.014); ctx.beginPath(); ctx.moveTo(-k * 0.06, my); ctx.quadraticCurveTo(0, my + curve, k * 0.06, my); ctx.stroke();
        if (L.beard === "braided") { ctx.strokeStyle = "#c9a24a"; ctx.lineWidth = k * 0.025; for (const y of [0.45, 0.55]) line(ctx, -k * 0.06, hy + k * y, k * 0.06, hy + k * y); }
      }
    }
    // hair front
    if (!covers && L.hairStyle !== "none") {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(hx - hrx * 1.08, hy + k * 0.02);
      if (L.hairStyle === "mohawk") { ctx.restore(); rr(ctx, -k * 0.06, hy - hry * 1.18, k * 0.12, hry * 0.6, k * 0.05); fillStroke(ctx, lit(ctx, 0, hy - hry, k * 0.1, hairCol, 0.3), "rgba(0,0,0,0.5)", OUT(k)); }
      else {
        ctx.bezierCurveTo(hx - hrx * 1.15, hy - hry * 1.25, hx + hrx * 1.15, hy - hry * 1.25, hx + hrx * 1.08, hy + k * 0.02);
        ctx.quadraticCurveTo(hx + hrx * 0.95, hy - hry * 0.55, hx + hrx * 0.2, hy - hry * 0.62);
        ctx.quadraticCurveTo(hx - hrx * 0.4, hy - hry * 0.48, hx - hrx * 0.75, hy - hry * 0.3);
        ctx.quadraticCurveTo(hx - hrx * 0.95, hy - hry * 0.1, hx - hrx * 1.08, hy + k * 0.02);
        ctx.closePath();
        fillStroke(ctx, lit(ctx, hx, hy - hry, hrx * 1.2, hairCol, 0.25), "rgba(0,0,0,0.5)", OUT(k));
        ctx.restore();
        if (L.hairStyle === "topknot") { circle(ctx, 0, hy - hry * 1.12, k * 0.08); fillStroke(ctx, lit(ctx, 0, hy - hry * 1.12, k * 0.08, hairCol, 0.3), "rgba(0,0,0,0.5)", OUT(k)); }
      }
    } else if (!covers && L.headgear === "none") {
      ell(ctx, -k * 0.08, hy - hry * 0.75, k * 0.08, k * 0.035, -0.3); ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fill();
    }
  }
  // headgear
  switch (L.headgear) {
    case "hood": {
      const c = L.cloak || L.outfit;
      ctx.beginPath(); ctx.ellipse(hx, hy + k * 0.02, hrx * 1.55, hry * 1.35, 0, 0, TAU);
      ctx.ellipse(hx, hy + k * 0.04, hrx * 1.05, hry * 1.05, 0, 0, TAU, true);
      ctx.fillStyle = lit(ctx, hx, hy - hry, hrx * 1.6, c, 0.2); ctx.fill("evenodd");
      ctx.save(); ell(ctx, hx, hy + k * 0.04, hrx * 1.05, hry * 1.05); ctx.clip();
      ctx.fillStyle = lin(ctx, 0, hy - hry, 0, hy, [[0, "rgba(0,0,0,0.7)"], [1, "rgba(0,0,0,0)"]]); ctx.fillRect(-k, hy - hry * 1.1, k * 2, hry);
      ctx.restore();
      if (L.trim) { ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.02; ell(ctx, hx, hy + k * 0.04, hrx * 1.08, hry * 1.08); ctx.stroke(); }
      break;
    }
    case "helmet": {
      ctx.beginPath(); ctx.moveTo(hx - hrx * 1.12, hy + k * 0.1);
      ctx.bezierCurveTo(hx - hrx * 1.2, hy - hry * 1.35, hx + hrx * 1.2, hy - hry * 1.35, hx + hrx * 1.12, hy + k * 0.1);
      ctx.lineTo(hx + hrx * 0.9, hy + k * 0.14); ctx.lineTo(hx + hrx * 0.85, hy - k * 0.07); ctx.lineTo(hx + k * 0.03, hy - k * 0.07); ctx.lineTo(hx + k * 0.02, hy + k * 0.1);
      ctx.lineTo(hx - k * 0.02, hy + k * 0.1); ctx.lineTo(hx - k * 0.03, hy - k * 0.07); ctx.lineTo(hx - hrx * 0.85, hy - k * 0.07); ctx.lineTo(hx - hrx * 0.9, hy + k * 0.14); ctx.closePath();
      fillStroke(ctx, lit(ctx, hx, hy - hry, hrx * 1.3, METAL, 0.45), "rgba(0,0,0,0.6)", OUT(k));
      ctx.strokeStyle = DARKMETAL; ctx.lineWidth = k * 0.02; line(ctx, 0, hy - hry * 1.12, 0, hy - k * 0.07);
      if (L.horns !== "none") for (const s of [-1, 1]) { ctx.strokeStyle = "#e8e0d0"; ctx.lineWidth = k * 0.06; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(s * hrx * 0.9, hy - hry * 0.6); ctx.quadraticCurveTo(s * hrx * 1.6, hy - hry * 0.7, s * hrx * 1.5, hy - hry * 1.4); ctx.stroke(); }
      break;
    }
    case "hat": {
      const robe = L.armor === "robe";
      if (robe) {
        poly(ctx, [[hx - hrx * 0.95, hy - hry * 0.55], [hx + hrx * 0.95, hy - hry * 0.55], [hx + hrx * 0.3, hy - hry * 1.8], [hx + hrx * 0.7, hy - hry * 2.1]]);
        fillStroke(ctx, lit(ctx, hx, hy - hry * 1.2, hrx, L.outfit, 0.25), "rgba(0,0,0,0.55)", OUT(k));
      } else {
        rr(ctx, hx - hrx * 0.75, hy - hry * 1.45, hrx * 1.5, hry * 0.85, k * 0.05); fillStroke(ctx, lit(ctx, hx, hy - hry, hrx, L.outfit, 0.2), "rgba(0,0,0,0.55)", OUT(k));
      }
      ell(ctx, hx, hy - hry * 0.6, hrx * 1.6, hry * 0.16); fillStroke(ctx, shade(L.outfit, -0.1), "rgba(0,0,0,0.55)", OUT(k));
      ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.03; line(ctx, hx - hrx * 0.75, hy - hry * 0.72, hx + hrx * 0.75, hy - hry * 0.72);
      break;
    }
    case "crown": {
      poly(ctx, [[-hrx * 0.85, hy - hry * 0.62], [-hrx * 0.85, hy - hry * 0.95], [-hrx * 0.45, hy - hry * 0.75], [0, hy - hry * 1.05], [hrx * 0.45, hy - hry * 0.75], [hrx * 0.85, hy - hry * 0.95], [hrx * 0.85, hy - hry * 0.62]]);
      fillStroke(ctx, lin(ctx, 0, hy - hry, 0, hy - hry * 0.6, [[0, "#ffe08a"], [1, "#b8902a"]]), "rgba(0,0,0,0.6)", OUT(k));
      circle(ctx, 0, hy - hry * 0.75, k * 0.025); ctx.fillStyle = "#c0303a"; ctx.fill();
      break;
    }
    case "circlet": {
      ctx.strokeStyle = "#d9b44a"; ctx.lineWidth = k * 0.025;
      ctx.beginPath(); ctx.ellipse(hx, hy - hry * 0.45, hrx * 1.0, k * 0.06, 0, 0, Math.PI); ctx.stroke();
      circle(ctx, 0, hy - hry * 0.4, k * 0.025); ctx.fillStyle = "#6fd0ff"; ctx.fill();
      break;
    }
    case "bandana": {
      const c = L.trim === "#c9a24a" ? "#a1302a" : L.trim;
      ctx.beginPath(); ctx.moveTo(hx - hrx * 1.05, hy - hry * 0.35);
      ctx.quadraticCurveTo(hx, hy - hry * 0.7, hx + hrx * 1.05, hy - hry * 0.35);
      ctx.lineTo(hx + hrx * 1.05, hy - hry * 0.6); ctx.bezierCurveTo(hx + hrx * 0.9, hy - hry * 1.3, hx - hrx * 0.9, hy - hry * 1.3, hx - hrx * 1.05, hy - hry * 0.6); ctx.closePath();
      fillStroke(ctx, lit(ctx, 0, hy - hry, hrx, c, 0.25), "rgba(0,0,0,0.5)", OUT(k));
      break;
    }
  }
  if (!skeleton && L.horns !== "none" && L.headgear !== "helmet" && L.headgear !== "hood") {
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * hrx * 0.5, hy - hry * 0.72); ctx.scale(s, 1);
      if (L.horns === "antlers") { ctx.lineCap = "round"; ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = k * 0.03; line(ctx, 0, 0, k * 0.25, -k * 0.35); line(ctx, k * 0.12, -k * 0.17, k * 0.05, -k * 0.35); line(ctx, k * 0.2, -k * 0.28, k * 0.38, -k * 0.3); }
      else horn(ctx, k, L.horns);
      ctx.restore();
    }
  }
}

function portraitBeast(ctx, k, L, rng) {
  const t = L.beastType, fur = L.fur;
  const hy = -k * 0.02;
  // neck/chest
  ell(ctx, 0, k * 0.75, k * 0.7, k * 0.45); fillStroke(ctx, lin(ctx, 0, k * 0.3, 0, k, [[0, fur], [1, shade(fur, -0.35)]]), "rgba(0,0,0,0.5)", OUT(k));
  const earL = (s) => {
    ctx.save(); ctx.translate(s * k * (t === "bear" ? 0.38 : 0.3), hy - k * (t === "bear" ? 0.4 : 0.38)); ctx.scale(s, 1);
    if (t === "bear" || t === "rat") { circle(ctx, 0, 0, k * (t === "rat" ? 0.2 : 0.13)); fillStroke(ctx, shade(fur, -0.1), "rgba(0,0,0,0.55)", OUT(k)); circle(ctx, 0, 0, k * (t === "rat" ? 0.13 : 0.07)); ctx.fillStyle = t === "rat" ? "#d8a0a0" : shade(fur, -0.35); ctx.fill(); }
    else if (t === "boar") { ell(ctx, k * 0.05, 0, k * 0.14, k * 0.08, -0.5); fillStroke(ctx, shade(fur, -0.15), "rgba(0,0,0,0.55)", OUT(k)); }
    else { poly(ctx, [[-k * 0.12, k * 0.1], [k * 0.1, k * 0.1], [k * 0.02, -k * 0.25]]); fillStroke(ctx, shade(fur, -0.1), "rgba(0,0,0,0.55)", OUT(k)); poly(ctx, [[-k * 0.06, k * 0.07], [k * 0.06, k * 0.07], [k * 0.015, -k * 0.13]]); ctx.fillStyle = shade(fur, -0.4); ctx.fill(); }
    ctx.restore();
  };
  earL(-1); earL(1);
  const w = { wolf: 0.36, bear: 0.42, cat: 0.38, boar: 0.4, rat: 0.3 }[t] ?? 0.36;
  ctx.beginPath(); ctx.moveTo(0, hy - k * 0.45);
  ctx.bezierCurveTo(k * w * 1.4, hy - k * 0.45, k * w * 1.3, hy + k * 0.25, 0, hy + k * (t === "wolf" || t === "rat" ? 0.42 : 0.35));
  ctx.bezierCurveTo(-k * w * 1.3, hy + k * 0.25, -k * w * 1.4, hy - k * 0.45, 0, hy - k * 0.45); ctx.closePath();
  fillStroke(ctx, lit(ctx, 0, hy - k * 0.1, k * 0.5, fur, 0.25), "rgba(0,0,0,0.6)", OUT(k) * 1.2);
  ctx.save(); ctx.clip();
  if (L.pattern === "stripes") { ctx.strokeStyle = "rgba(20,15,10,0.6)"; ctx.lineWidth = k * 0.03; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(s * k * 0.45, hy - k * 0.2 + i * k * 0.1); ctx.quadraticCurveTo(s * k * 0.3, hy - k * 0.15 + i * k * 0.1, s * k * 0.22, hy - k * 0.1 + i * k * 0.12); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(0, hy - k * 0.42); ctx.lineTo(0, hy - k * 0.25); ctx.stroke(); }
  furStrokes(ctx, rng, 0, hy - k * 0.05, k * 0.4, k * 0.4, fur, 140, k);
  ctx.restore();
  const muzzleY = hy + k * 0.15;
  ell(ctx, 0, muzzleY, k * (t === "cat" ? 0.15 : 0.17), k * (t === "wolf" || t === "rat" ? 0.2 : 0.14)); fillStroke(ctx, lit(ctx, 0, muzzleY, k * 0.2, shade(fur, 0.35), 0.15), "rgba(0,0,0,0.4)", OUT(k));
  if (t === "boar") { ell(ctx, 0, muzzleY + k * 0.08, k * 0.12, k * 0.08); fillStroke(ctx, "#c88a8a", "rgba(0,0,0,0.5)", OUT(k)); for (const s of [-1, 1]) { ell(ctx, s * k * 0.04, muzzleY + k * 0.08, k * 0.02, k * 0.03); ctx.fillStyle = "#4a2a2a"; ctx.fill(); } ctx.fillStyle = "#f0e8d8"; ctx.strokeStyle = "rgba(0,0,0,0.5)"; for (const s of [-1, 1]) { poly(ctx, [[s * k * 0.12, muzzleY + k * 0.12], [s * k * 0.17, muzzleY + k * 0.14], [s * k * 0.2, muzzleY - k * 0.04]]); ctx.fill(); ctx.stroke(); } }
  else { poly(ctx, [[-k * 0.06, muzzleY + k * (t === "wolf" ? 0.06 : 0.02)], [k * 0.06, muzzleY + k * (t === "wolf" ? 0.06 : 0.02)], [0, muzzleY + k * 0.1]]); ctx.fillStyle = t === "rat" ? "#d8a0a0" : "#1a1614"; ctx.fill(); }
  ctx.strokeStyle = "rgba(20,15,10,0.7)"; ctx.lineWidth = Math.max(1, k * 0.012); line(ctx, 0, muzzleY + k * 0.1, 0, muzzleY + k * 0.16);
  for (const s of [-1, 1]) {
    const ex = s * k * 0.15, ey = hy - k * 0.08;
    ell(ctx, ex, ey, k * 0.05, k * (t === "cat" ? 0.04 : 0.032), s * -0.25); ctx.fillStyle = L.eyes || "#c79a2a"; ctx.fill();
    ell(ctx, ex, ey, k * (t === "cat" ? 0.012 : 0.02), k * (t === "cat" ? 0.035 : 0.02)); ctx.fillStyle = "#111"; ctx.fill();
    circle(ctx, ex - k * 0.012, ey - k * 0.012, k * 0.008); ctx.fillStyle = "#fff"; ctx.fill();
  }
  if (t === "cat" || t === "rat") { ctx.strokeStyle = "rgba(240,235,225,0.75)"; ctx.lineWidth = Math.max(0.7, k * 0.006); for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) line(ctx, s * k * 0.08, muzzleY + k * 0.05, s * k * 0.45, muzzleY + k * (0.0 + i * 0.06)); }
}

function portraitDragon(ctx, k, L, rng) {
  const S = L.scales;
  // neck
  poly(ctx, [[-k * 0.35, k * 1.1], [-k * 0.22, k * 0.2], [k * 0.22, k * 0.2], [k * 0.35, k * 1.1]]); fillStroke(ctx, lin(ctx, -k * 0.3, 0, k * 0.3, 0, [[0, shade(S, -0.3)], [0.5, S], [1, shade(S, -0.3)]]), "rgba(0,0,0,0.55)", OUT(k));
  for (let y = k * 0.32; y < k; y += k * 0.1) { rr(ctx, -k * 0.13, y, k * 0.26, k * 0.08, k * 0.03); fillStroke(ctx, L.belly, "rgba(0,0,0,0.35)", OUT(k)); }
  // horns behind
  for (const s of [-1, 1]) {
    ctx.save(); ctx.scale(s, 1);
    ctx.beginPath(); ctx.moveTo(k * 0.14, -k * 0.35); ctx.quadraticCurveTo(k * 0.45, -k * 0.55, k * 0.62, -k * 0.95); ctx.quadraticCurveTo(k * 0.4, -k * 0.5, k * 0.22, -k * 0.22); ctx.closePath();
    fillStroke(ctx, lin(ctx, 0, -k * 0.2, 0, -k * 0.95, [[0, shade(L.hornColor, -0.3)], [1, L.hornColor]]), "rgba(0,0,0,0.6)", OUT(k));
    poly(ctx, [[k * 0.3, -k * 0.1], [k * 0.62, -k * 0.2], [k * 0.36, k * 0.05]]); fillStroke(ctx, shade(L.wings, -0.1), "rgba(0,0,0,0.55)", OUT(k));
    ctx.restore();
  }
  // head: wedge pointing down toward viewer
  ctx.beginPath(); ctx.moveTo(0, -k * 0.48);
  ctx.bezierCurveTo(k * 0.36, -k * 0.48, k * 0.4, -k * 0.12, k * 0.2, k * 0.12);
  ctx.quadraticCurveTo(k * 0.14, k * 0.4, 0, k * 0.42);
  ctx.quadraticCurveTo(-k * 0.14, k * 0.4, -k * 0.2, k * 0.12);
  ctx.bezierCurveTo(-k * 0.4, -k * 0.12, -k * 0.36, -k * 0.48, 0, -k * 0.48); ctx.closePath();
  fillStroke(ctx, lit(ctx, 0, -k * 0.15, k * 0.5, S, 0.3), "rgba(0,0,0,0.6)", OUT(k) * 1.2);
  ctx.save(); ctx.clip();
  ctx.strokeStyle = "rgba(0,0,0,0.2)"; ctx.lineWidth = Math.max(0.6, k * 0.006);
  for (let y = -k * 0.45; y < k * 0.45; y += k * 0.04) for (let x = -k * 0.4; x < k * 0.4; x += k * 0.05) { ctx.beginPath(); ctx.arc(x + ((y / (k * 0.04)) % 2) * k * 0.025, y, k * 0.024, 0, Math.PI); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = k * 0.02; line(ctx, 0, -k * 0.4, 0, -k * 0.15);
  for (const s of [-1, 1]) {
    ctx.save(); ctx.scale(s, 1);
    poly(ctx, [[k * 0.08, -k * 0.2], [k * 0.27, -k * 0.24], [k * 0.22, -k * 0.12], [k * 0.08, -k * 0.11]]); ctx.fillStyle = "#15110e"; ctx.fill();
    glow(ctx, k * 0.17, -k * 0.17, k * 0.1, L.eyes, 0.6);
    ell(ctx, k * 0.17, -k * 0.17, k * 0.06, k * 0.035, 0.15); ctx.fillStyle = L.eyes; ctx.fill();
    ell(ctx, k * 0.17, -k * 0.17, k * 0.01, k * 0.03); ctx.fillStyle = "#111"; ctx.fill();
    ell(ctx, k * 0.06, k * 0.32, k * 0.025, k * 0.015, 0.4); ctx.fillStyle = "#1a1210"; ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = "rgba(20,10,8,0.7)"; ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.moveTo(-k * 0.18, k * 0.18); ctx.quadraticCurveTo(0, k * 0.3, k * 0.18, k * 0.18); ctx.stroke();
  ctx.fillStyle = "#f4efe2"; for (const s of [-1, 1]) { poly(ctx, [[s * k * 0.12, k * 0.22], [s * k * 0.15, k * 0.2], [s * k * 0.13, k * 0.29]]); ctx.fill(); }
}

function portraitSpider(ctx, k, L, rng) {
  const col = L.body;
  ctx.strokeStyle = shade(col, -0.2); ctx.lineCap = "round";
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.lineWidth = k * 0.06; ctx.beginPath(); ctx.moveTo(s * k * 0.3, k * 0.1 + i * k * 0.12); ctx.quadraticCurveTo(s * k * 0.75, -k * 0.2 + i * k * 0.2, s * k * 0.95, k * 0.5 + i * k * 0.2); ctx.stroke(); }
  ell(ctx, 0, k * 0.05, k * 0.45, k * 0.42); fillStroke(ctx, lit(ctx, 0, -k * 0.1, k * 0.5, col, 0.3), "rgba(0,0,0,0.6)", OUT(k) * 1.2);
  furStrokes(ctx, rng, 0, k * 0.05, k * 0.4, k * 0.38, col, 160, k);
  for (const [x, y, r] of [[-0.12, -0.08, 0.075], [0.12, -0.08, 0.075], [-0.28, -0.12, 0.04], [0.28, -0.12, 0.04], [-0.05, -0.24, 0.035], [0.05, -0.24, 0.035], [-0.2, -0.25, 0.03], [0.2, -0.25, 0.03]]) {
    glow(ctx, x * k, y * k, r * k * 2.2, L.eyes, 0.5); circle(ctx, x * k, y * k, r * k); ctx.fillStyle = lit(ctx, x * k, y * k, r * k, "#1a0a0a", 0.6); ctx.fill();
    circle(ctx, x * k - r * k * 0.3, y * k - r * k * 0.3, r * k * 0.25); ctx.fillStyle = rgba(L.eyes, 0.9); ctx.fill();
  }
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * k * 0.06, k * 0.12); ctx.quadraticCurveTo(s * k * 0.16, k * 0.3, s * k * 0.05, k * 0.42); ctx.quadraticCurveTo(s * k * 0.08, k * 0.28, s * k * 0.02, k * 0.16); ctx.closePath(); fillStroke(ctx, "#2a2020", "rgba(0,0,0,0.6)", OUT(k)); }
}

function portraitBird(ctx, k, L, rng) {
  const F = L.feathers;
  ell(ctx, 0, k * 0.75, k * 0.6, k * 0.45); fillStroke(ctx, shade(F, -0.15), "rgba(0,0,0,0.5)", OUT(k));
  ell(ctx, 0, -k * 0.05, k * 0.38, k * 0.42); fillStroke(ctx, lit(ctx, 0, -k * 0.15, k * 0.45, F === "#6a4a2a" ? "#ece6da" : F, 0.25), "rgba(0,0,0,0.6)", OUT(k));
  furStrokes(ctx, rng, 0, -k * 0.05, k * 0.33, k * 0.38, F, 100, k);
  for (const s of [-1, 1]) { ell(ctx, s * k * 0.16, -k * 0.1, k * 0.07, k * 0.06); ctx.fillStyle = L.eyes === "#4a7bb7" ? "#e0a030" : L.eyes; ctx.fill(); circle(ctx, s * k * 0.16, -k * 0.1, k * 0.03); ctx.fillStyle = "#111"; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = k * 0.02; line(ctx, s * k * 0.08, -k * 0.2, s * k * 0.26, -k * 0.16); }
  ctx.beginPath(); ctx.moveTo(-k * 0.08, -k * 0.02); ctx.quadraticCurveTo(0, -k * 0.08, k * 0.08, -k * 0.02); ctx.quadraticCurveTo(k * 0.06, k * 0.18, 0, k * 0.26); ctx.quadraticCurveTo(-k * 0.06, k * 0.18, -k * 0.08, -k * 0.02); ctx.closePath();
  fillStroke(ctx, lit(ctx, 0, k * 0.05, k * 0.15, L.beak, 0.3), "rgba(0,0,0,0.6)", OUT(k));
}

function portraitSerpent(ctx, k, L, rng) {
  const S = L.scales;
  poly(ctx, [[-k * 0.25, k * 1.1], [-k * 0.18, k * 0.3], [k * 0.18, k * 0.3], [k * 0.25, k * 1.1]]); fillStroke(ctx, lin(ctx, -k * 0.25, 0, k * 0.25, 0, [[0, shade(S, -0.3)], [0.5, S], [1, shade(S, -0.3)]]), "rgba(0,0,0,0.55)", OUT(k));
  ctx.beginPath(); ctx.moveTo(0, -k * 0.42); ctx.bezierCurveTo(k * 0.45, -k * 0.42, k * 0.45, k * 0.1, k * 0.15, k * 0.38); ctx.quadraticCurveTo(0, k * 0.45, -k * 0.15, k * 0.38); ctx.bezierCurveTo(-k * 0.45, k * 0.1, -k * 0.45, -k * 0.42, 0, -k * 0.42); ctx.closePath();
  fillStroke(ctx, lit(ctx, 0, -k * 0.1, k * 0.45, S, 0.3), "rgba(0,0,0,0.6)", OUT(k) * 1.2);
  ctx.save(); ctx.clip();
  if (L.pattern !== "plain") { ctx.fillStyle = "rgba(20,15,10,0.35)"; for (let i = 0; i < 6; i++) { ell(ctx, 0, -k * 0.35 + i * k * 0.13, k * 0.12, k * 0.05); ctx.fill(); } }
  ctx.restore();
  for (const s of [-1, 1]) { ell(ctx, s * k * 0.2, -k * 0.08, k * 0.07, k * 0.05, s * 0.3); ctx.fillStyle = L.eyes === "#4a7bb7" ? "#c9b030" : L.eyes; ctx.fill(); ell(ctx, s * k * 0.2, -k * 0.08, k * 0.012, k * 0.04); ctx.fillStyle = "#111"; ctx.fill(); }
  for (const s of [-1, 1]) { circle(ctx, s * k * 0.05, k * 0.25, k * 0.015); ctx.fillStyle = "#111"; ctx.fill(); }
  ctx.strokeStyle = "#c0303a"; ctx.lineWidth = k * 0.018; ctx.lineCap = "round"; line(ctx, 0, k * 0.4, 0, k * 0.55); line(ctx, 0, k * 0.55, -k * 0.04, k * 0.62); line(ctx, 0, k * 0.55, k * 0.04, k * 0.62);
}

// ---------------------------------------------------------------- frame + entry

const TOP = { humanoid: (c, k, L, r) => topHumanoid(c, k, L, r), skeleton: (c, k, L, r) => topHumanoid(c, k, L, r, true), beast: topBeast, dragon: topDragon, spider: topSpider, ooze: topOoze, elemental: topElemental, bird: topBird, serpent: topSerpent };
const PORTRAIT = { humanoid: (c, k, L, r) => portraitHumanoid(c, k, L, r), skeleton: (c, k, L, r) => portraitHumanoid(c, k, L, r, true), beast: portraitBeast, dragon: portraitDragon, spider: portraitSpider, ooze: (c, k, L, r) => topOoze(c, k, L, r, true), elemental: (c, k, L, r) => topElemental(c, k, L, r, true), bird: portraitBird, serpent: portraitSerpent };

export function tokenPixels(token, base = 512) {
  const sq = SIZES[token.size]?.squares || 1;
  return sq >= 2 ? base * 2 : base;
}

// image: an already-loaded image (HTMLImageElement / ImageBitmap / napi Image) for art="image"
export function renderToken(token, env, { px = 512, number = 0, image = null } = {}) {
  const S = tokenPixels(token, px);
  const canvas = env.createCanvas(S, S);
  const ctx = canvas.getContext("2d");
  const R = S / 2;
  const ringW = token.ring === "none" ? 0 : token.ring === "simple" ? R * 0.06 : R * 0.1;
  const inner = R - ringW - (token.ring === "none" ? R * 0.02 : 0);
  const ringCol = token.ringColor || ALLEGIANCE[token.allegiance]?.ring || "#7f8c8d";
  const L = token.look;
  const rng = mulberry32(token.seed || 1);
  ctx.save();
  ctx.translate(R, R);
  const portrait = token.style === "portrait";
  // a round token (clipped to the circle) when it has a ring or a backdrop, and always for
  // portraits (head and shoulders need an edge); otherwise a bare cut-out on transparency
  const round = token.ring !== "none" || token.background || (portrait && token.art !== "image");
  if (token.background) {
    circle(ctx, 0, 0, inner);
    const g = ctx.createRadialGradient(0, -inner * 0.3, inner * 0.1, 0, 0, inner);
    g.addColorStop(0, shade(L.bg, portrait ? 0.25 : 0.12)); g.addColorStop(1, shade(L.bg, portrait ? -0.35 : -0.2));
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.save();
  if (round) { circle(ctx, 0, 0, inner); ctx.clip(); }
  if (token.art === "image" && image) {
    const iw = image.width, ih = image.height;
    // round: fill the circle; cut-out: show the whole picture (FA tokens keep their edges)
    const box = round ? inner * 2 : R * 2;
    const fit = (round ? Math.max(box / iw, box / ih) : Math.min(box / iw, box / ih)) * (token.image?.zoom || 1);
    const dx = (token.image?.x || 0) * box, dy = (token.image?.y || 0) * box;
    ctx.drawImage(image, -iw * fit / 2 + dx, -ih * fit / 2 + dy, iw * fit, ih * fit);
  } else {
    const person = token.body === "humanoid" || token.body === "skeleton";
    const k = inner * (person ? (portrait || round ? 1.2 : 1.02) : portrait ? 1.0 : token.body === "beast" ? 1.12 : 0.95);
    const fn = (portrait ? PORTRAIT : TOP)[token.body] || TOP.humanoid;
    ctx.save();
    if (person) ctx.translate(0, portrait ? inner * 0.1 : round ? inner * 0.06 : inner * 0.12);
    fn(ctx, k, L, rng);
    ctx.restore();
  }
  // inner shading for depth (only over a backdrop; it would darken bare transparency)
  if (token.background) {
    const vg = ctx.createRadialGradient(0, 0, inner * 0.7, 0, 0, inner);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(0,0,0,${portrait || token.art === "image" ? 0.35 : 0.18})`);
    ctx.fillStyle = vg; circle(ctx, 0, 0, inner); ctx.fill();
  }
  ctx.restore();
  // ring
  if (ringW > 0) {
    ctx.beginPath(); ctx.arc(0, 0, R - 1, 0, TAU); ctx.arc(0, 0, inner, 0, TAU, true);
    if (token.ring === "metal") {
      const g = ctx.createLinearGradient(-R, -R, R, R);
      g.addColorStop(0, shade(ringCol, 0.45)); g.addColorStop(0.3, ringCol); g.addColorStop(0.55, shade(ringCol, -0.35)); g.addColorStop(0.8, shade(ringCol, 0.15)); g.addColorStop(1, shade(ringCol, -0.45));
      ctx.fillStyle = g;
    } else ctx.fillStyle = ringCol;
    ctx.fill("evenodd");
    ctx.strokeStyle = "rgba(0,0,0,0.65)"; ctx.lineWidth = Math.max(1, R * 0.012);
    circle(ctx, 0, 0, R - 1.5); ctx.stroke(); circle(ctx, 0, 0, inner); ctx.stroke();
    if (token.ring === "metal") { ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = Math.max(1, R * 0.01); ctx.beginPath(); ctx.arc(0, 0, R - ringW * 0.5, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke(); }
  }
  // number badge
  if (number) {
    const bx = R * 0.66, by = R * 0.66, br = R * 0.2;
    circle(ctx, bx, by, br); ctx.fillStyle = "#15171f"; ctx.fill();
    ctx.strokeStyle = ringCol; ctx.lineWidth = Math.max(2, R * 0.035); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = `bold ${Math.round(br * (number > 9 ? 1.0 : 1.25))}px "DejaVu Sans", "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(number), bx, by + br * 0.06);
  }
  ctx.restore();
  return canvas;
}
