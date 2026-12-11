// Portrait art for people: a front-view head built from anatomy (shaded planes, eyes with lids,
// nose, lips, ears), hair and beards from locks and strands, necks and shoulders with clothing,
// headgear, horns and tusks, and a proper skull for skeletons.
// Coordinates are in units of k, with the origin at the centre of the face.

import { shade, rand, mulberry32 } from "../noise.js";
import { TAU, circle, ell, poly, line, lit, lin, fillStroke, shadowOn, shadowOff, taper, rgba, glow, OUT, smooth, innerShade, mix } from "./draw.js";

const INK = "rgba(26,16,12,0.72)";
const LEATHER = "#6b4a2e";

export function spot(ctx, x, y, rx, ry, col, a, rot = 0) {
  if (rx <= 0 || ry <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
  ctx.restore();
}
// right half (top to chin, centre points excluded) -> closed outline
const sym = (top, right, bottom) => [top, ...right, bottom, ...right.slice().reverse().map(([x, y]) => [-x, y])];
const S = (k, pts) => pts.map(([x, y]) => [x * k, y * k]);

// ------------------------------------------------------------------ hair helpers

function strands(ctx, k, rng, n, from, to, col, w = [0.003, 0.008], a = 0.35) {
  // from(t) / to(t): points for strand t in 0..1; bends follow the midpoint pushed by bend()
  ctx.lineCap = "round";
  const light = mix(col, "#ffffff", 0.45), dark = mix(col, "#000000", 0.5);
  for (let i = 0; i < n; i++) {
    const t = rng();
    const p = from(t, rng), q = to(t, rng);
    const mx = (p[0] + q[0]) / 2 + (rng() - 0.5) * k * 0.03, my = (p[1] + q[1]) / 2 + (rng() - 0.5) * k * 0.02;
    ctx.strokeStyle = rng() < 0.4 ? rgba(light, a * 0.8) : rgba(dark, a);
    ctx.lineWidth = k * rand(rng, w[0], w[1]);
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(mx, my, q[0], q[1]); ctx.stroke();
  }
}
// One lock: a tapering, slightly curving tuft of hair
export function lock(ctx, k, p0, p1, p2, p3, w, col, rng) {
  taper(ctx, p0, p1, p2, p3, w, w * 0.08, 10);
  ctx.fillStyle = lin(ctx, p0[0], p0[1], p3[0], p3[1], [[0, mix(col, "#000000", 0.15)], [0.5, col], [1, mix(col, "#ffffff", 0.12)]]); ctx.fill();
  ctx.strokeStyle = rgba(mix(col, "#000000", 0.55), 0.55); ctx.lineWidth = Math.max(0.5, k * 0.003); ctx.stroke();
  ctx.strokeStyle = rgba(mix(col, "#ffffff", 0.5), 0.35); ctx.lineWidth = Math.max(0.5, k * 0.004);
  ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], (p2[0] + p3[0]) / 2, (p2[1] + p3[1]) / 2); ctx.stroke();
}
// A hair mass: filled shape with shading, a sheen band and strands flowing from `origin`
export function hairMass(ctx, k, pts, col, rng, origin, { sheen = true, n = 90, len = 0.6 } = {}) {
  const path = () => smooth(ctx, pts);
  path(); ctx.fillStyle = col; ctx.fill();
  ctx.save(); path(); ctx.clip();
  const ys = pts.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  ctx.fillStyle = lin(ctx, -k * 0.3, y0, k * 0.35, y1, [[0, mix(col, "#ffffff", 0.1)], [0.6, col], [1, mix(col, "#000000", 0.45)]]); ctx.fillRect(-k * 2, y0 - k, k * 4, y1 - y0 + 2 * k);
  // strands from the origin outward
  ctx.lineCap = "round";
  const dark = mix(col, "#000000", 0.55), light = mix(col, "#ffffff", 0.5);
  for (let i = 0; i < n; i++) {
    const tgt = pts[Math.floor(rng() * pts.length)];
    const ox = origin[0] + (rng() - 0.5) * k * 0.06, oy = origin[1] + (rng() - 0.5) * k * 0.03;
    const ex = ox + (tgt[0] - ox) * rand(rng, 0.5, 1.05), ey = oy + (tgt[1] - oy) * rand(rng, 0.5, 1.05);
    const cx = (ox + ex) / 2 + (ex - ox) * 0.15 + (rng() - 0.5) * k * 0.04, cy = (oy + ey) / 2 - Math.abs(ex - ox) * 0.25;
    ctx.strokeStyle = rng() < 0.35 ? rgba(light, 0.22) : rgba(dark, 0.3); ctx.lineWidth = k * rand(rng, 0.003, 0.009);
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
  }
  if (sheen) { // a soft band of light across the crown
    ctx.globalCompositeOperation = "source-atop";
    spot(ctx, -k * 0.1, y0 + (y1 - y0) * 0.25, k * 0.22, k * 0.07, mix(col, "#ffffff", 0.6), 0.35, -0.25);
    ctx.globalCompositeOperation = "source-over";
  }
  innerShade(ctx, path, k, 0.35, 5, 0.06);
  ctx.restore();
  path(); ctx.strokeStyle = rgba(mix(col, "#000000", 0.7), 0.75); ctx.lineWidth = OUT(k) * 0.9; ctx.stroke();
}

// ------------------------------------------------------------------ face parts

function eye(ctx, k, cx, cy, side, L, skin, rng) {
  const expr = L.expression, sh = mix(skin, "#2a1208", 0.45);
  const elf = L.ears === "long" || L.ears === "pointed";
  const W = k * (elf ? 0.052 : 0.048), tilt = elf ? -0.012 * k : 0;
  const inner = [cx - side * W * 0.95, cy + k * 0.004], outer = [cx + side * W, cy - k * 0.003 + tilt];
  const lidTop = expr === "angry" ? -0.018 : expr === "grim" ? -0.022 : -0.03;
  const lidBot = expr === "smile" ? 0.012 : 0.019;
  const up = [cx + side * W * 0.1, cy + k * lidTop], dn = [cx - side * W * 0.05, cy + k * lidBot];
  const shape = () => { ctx.beginPath(); ctx.moveTo(...inner); ctx.quadraticCurveTo(up[0] - side * W * 0.2, up[1] - k * 0.006, up[0], up[1]); ctx.quadraticCurveTo(outer[0] - side * W * 0.15, up[1] + k * 0.004, ...outer); ctx.quadraticCurveTo(dn[0] + side * W * 0.4, dn[1] + k * 0.002, dn[0], dn[1]); ctx.quadraticCurveTo(inner[0] + side * W * 0.25, dn[1] - k * 0.002, ...inner); ctx.closePath(); };
  // socket shade and the lid fold above
  spot(ctx, cx, cy - k * 0.012, k * 0.075, k * 0.042, sh, 0.32);
  ctx.strokeStyle = rgba(sh, 0.45); ctx.lineWidth = Math.max(0.6, k * 0.004);
  ctx.beginPath(); ctx.moveTo(inner[0] + side * W * 0.2, cy - k * 0.022); ctx.quadraticCurveTo(cx + side * W * 0.15, cy + k * (lidTop - 0.016), outer[0] - side * W * 0.05, cy - k * 0.018 + tilt); ctx.stroke();
  shape(); ctx.fillStyle = "#efe7dc"; ctx.fill();
  ctx.save(); shape(); ctx.clip();
  ctx.fillStyle = lin(ctx, 0, cy - k * 0.03, 0, cy + k * 0.02, [[0, "rgba(90,60,50,0.55)"], [0.5, "rgba(0,0,0,0)"]]); ctx.fillRect(cx - k * 0.08, cy - k * 0.05, k * 0.16, k * 0.08);
  const ir = k * 0.0215, ix = cx + side * k * 0.002, iy = cy + k * 0.001;
  const g = ctx.createRadialGradient(ix - ir * 0.2, iy - ir * 0.2, ir * 0.1, ix, iy, ir);
  g.addColorStop(0, mix(L.eyes, "#ffffff", 0.35)); g.addColorStop(0.55, L.eyes); g.addColorStop(1, mix(L.eyes, "#000000", 0.55));
  circle(ctx, ix, iy, ir); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = rgba(mix(L.eyes, "#000000", 0.4), 0.5); ctx.lineWidth = Math.max(0.4, k * 0.002);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; line(ctx, ix + Math.cos(a) * ir * 0.45, iy + Math.sin(a) * ir * 0.45, ix + Math.cos(a) * ir * 0.9, iy + Math.sin(a) * ir * 0.9); }
  circle(ctx, ix, iy, k * 0.009); ctx.fillStyle = "#0b0706"; ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(cx - k * 0.06, cy + k * lidTop - k * 0.01, k * 0.12, k * 0.012); // lid shadow on the eyeball
  ctx.restore();
  circle(ctx, ix - k * 0.008, iy - k * 0.008, k * 0.0055); ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.fill();
  // lash line (thick, past the outer corner), lower lid, tear duct
  ctx.strokeStyle = "rgba(25,12,8,0.92)"; ctx.lineWidth = k * 0.0075; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(inner[0] + side * W * 0.15, inner[1] - k * 0.004); ctx.quadraticCurveTo(up[0] - side * W * 0.2, up[1] - k * 0.006, up[0], up[1]); ctx.quadraticCurveTo(outer[0] - side * W * 0.15, up[1] + k * 0.004, outer[0] + side * k * 0.006, outer[1] - k * 0.002); ctx.stroke();
  ctx.strokeStyle = rgba(sh, 0.5); ctx.lineWidth = Math.max(0.5, k * 0.003);
  ctx.beginPath(); ctx.moveTo(...outer); ctx.quadraticCurveTo(dn[0] + side * W * 0.4, dn[1] + k * 0.002, dn[0], dn[1]); ctx.stroke();
  spot(ctx, inner[0] + side * k * 0.004, inner[1], k * 0.006, k * 0.004, "#d07a70", 0.8);
}

function brow(ctx, k, cx, cy, side, L, col, heavy) {
  const e = L.expression;
  const inY = e === "angry" ? 0.012 : e === "smile" ? -0.01 : e === "grim" ? 0.006 : 0;
  const p0 = [cx - side * k * 0.055, cy + k * inY], p3 = [cx + side * k * 0.065, cy + k * 0.004];
  const p1 = [cx - side * k * 0.015, cy - k * (0.012 - inY * 0.5)], p2 = [cx + side * k * 0.035, cy - k * 0.016];
  taper(ctx, p0, p1, p2, p3, k * (heavy ? 0.024 : 0.016), k * 0.005, 12);
  ctx.fillStyle = rgba(col, 0.92); ctx.fill();
  ctx.strokeStyle = rgba(mix(col, "#ffffff", 0.3), 0.35); ctx.lineWidth = Math.max(0.4, k * 0.0025);
  for (let i = 0; i < 9; i++) { const t = i / 9; const x = p0[0] + (p3[0] - p0[0]) * t, y = p0[1] + (p3[1] - p0[1]) * t - k * 0.008 * Math.sin(t * Math.PI); line(ctx, x, y + k * 0.004, x + side * k * 0.012, y - k * 0.004); }
}

function ear(ctx, k, side, L, skin, x0 = 0.292) {
  const sh = mix(skin, "#2a1208", 0.4);
  const pt = L.ears === "long" ? [0.5, -0.27] : L.ears === "pointed" ? [0.4, -0.17] : null;
  ctx.save(); ctx.scale(side, 1);
  const pts = pt
    ? [[x0 - 0.01, -0.05], [x0 + 0.03, -0.08], [pt[0] * 0.7 + x0 * 0.3, (pt[1] - 0.08) * 0.6], pt, [x0 + 0.075, -0.02], [x0 + 0.06, 0.06], [x0 + 0.03, 0.1], [x0 - 0.005, 0.085]]
    : [[x0 - 0.01, -0.06], [x0 + 0.04, -0.085], [x0 + 0.068, -0.03], [x0 + 0.062, 0.04], [x0 + 0.035, 0.1], [x0 - 0.005, 0.085]];
  const P = S(k, pts);
  ctx.beginPath(); ctx.moveTo(...P[0]); for (let i = 1; i < P.length; i++) { const m = [(P[i - 1][0] + P[i][0]) / 2, (P[i - 1][1] + P[i][1]) / 2]; ctx.quadraticCurveTo(P[i - 1][0], P[i - 1][1], m[0], m[1]); } ctx.lineTo(...P[P.length - 1]); ctx.closePath();
  ctx.fillStyle = lin(ctx, x0 * k, 0, (x0 + 0.07) * k, 0, [[0, mix(skin, "#2a1208", 0.3)], [0.6, skin], [1, mix(skin, "#ff9a80", 0.12)]]); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
  // helix rim, antihelix and the bowl
  ctx.strokeStyle = rgba(sh, 0.55); ctx.lineWidth = Math.max(0.6, k * 0.005);
  ctx.beginPath(); ctx.moveTo((x0 + 0.012) * k, -0.05 * k); ctx.quadraticCurveTo((x0 + 0.05) * k, -0.065 * k, (x0 + 0.05) * k, -0.01 * k); ctx.quadraticCurveTo((x0 + 0.048) * k, 0.045 * k, (x0 + 0.02) * k, 0.07 * k); ctx.stroke();
  spot(ctx, (x0 + 0.022) * k, 0.005 * k, k * 0.018, k * 0.03, sh, 0.55);
  if (pt) { ctx.beginPath(); ctx.moveTo((x0 + 0.03) * k, -0.05 * k); ctx.quadraticCurveTo(pt[0] * 0.7 * k + x0 * 0.3 * k, pt[1] * 0.55 * k, pt[0] * 0.92 * k, pt[1] * 0.9 * k); ctx.stroke(); }
  ctx.restore();
}

// ------------------------------------------------------------------ clothing

function torsoPath(ctx, k, robe) {
  const w = robe ? 1.06 : 1;
  const pts = [[0.13, 0.43], [0.24, 0.48], [0.44 * w, 0.53], [0.6 * w, 0.6], [0.72 * w, 0.72], [0.8 * w, 0.92], [0.86 * w, 1.15], [-0.86 * w, 1.15], [-0.8 * w, 0.92], [-0.72 * w, 0.72], [-0.6 * w, 0.6], [-0.44 * w, 0.53], [-0.24, 0.48], [-0.13, 0.43]];
  return () => smooth(ctx, S(k, pts));
}

function metalFill(ctx, x0, y0, x1, y1, base = "#a9b0ba") {
  return lin(ctx, x0, y0, x1, y1, [[0, mix(base, "#ffffff", 0.55)], [0.18, base], [0.32, mix(base, "#000000", 0.35)], [0.5, mix(base, "#ffffff", 0.25)], [0.7, base], [1, mix(base, "#000000", 0.5)]]);
}

function clothing(ctx, k, L, rng, skin, skeleton) {
  const robe = L.armor === "robe", A = L.armor;
  const tp = torsoPath(ctx, k, robe);
  const base = A === "plate" ? "#9ea6b0" : A === "chain" ? "#7a8089" : A === "leather" ? L.outfit : L.outfit;
  shadowOn(ctx, k, 0.8); tp(); ctx.fillStyle = base; ctx.fill(); shadowOff(ctx);
  ctx.save(); tp(); ctx.clip();
  ctx.fillStyle = lin(ctx, -k * 0.6, k * 0.45, k * 0.7, k * 1.1, [[0, mix(base, "#ffffff", 0.18)], [0.5, base], [1, mix(base, "#000000", 0.45)]]); ctx.fillRect(-k, k * 0.3, k * 2, k);
  if (A === "chain") {
    ctx.strokeStyle = "rgba(225,230,236,0.5)"; ctx.lineWidth = Math.max(0.5, k * 0.0045);
    for (let y = k * 0.4; y < k * 1.15; y += k * 0.024) for (let x = -k * 0.9 + ((Math.round(y / (k * 0.024))) % 2) * k * 0.014; x < k * 0.9; x += k * 0.028) { ctx.beginPath(); ctx.arc(x, y, k * 0.013, 0.1, Math.PI - 0.1); ctx.stroke(); }
    // tabard over the mail
    ctx.beginPath(); ctx.moveTo(-k * 0.3, k * 0.62); ctx.quadraticCurveTo(0, k * 0.68, k * 0.3, k * 0.62); ctx.lineTo(k * 0.34, k * 1.2); ctx.lineTo(-k * 0.34, k * 1.2); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, k * 0.6, 0, k * 1.1, [[0, mix(L.outfit, "#ffffff", 0.1)], [1, mix(L.outfit, "#000000", 0.3)]]); ctx.fill();
    ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.02; ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.2)"; ctx.lineWidth = k * 0.012; for (const x of [-0.12, 0.1]) { ctx.beginPath(); ctx.moveTo(x * k, k * 0.7); ctx.quadraticCurveTo(x * k * 1.2, k * 0.9, x * k * 0.9, k * 1.15); ctx.stroke(); }
  }
  if (A === "leather") {
    // jerkin panels over the shirt, laced up the front
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * k * 0.05, k * 0.56); ctx.lineTo(s * k * 0.28, k * 0.5); ctx.quadraticCurveTo(s * k * 0.6, k * 0.56, s * k * 0.72, k * 0.74); ctx.lineTo(s * k * 0.8, k * 1.2); ctx.lineTo(s * k * 0.06, k * 1.2); ctx.closePath();
      ctx.fillStyle = lin(ctx, s * k * 0.1, k * 0.5, s * k * 0.7, k * 1.1, [[0, mix(LEATHER, "#ffffff", 0.12)], [1, mix(LEATHER, "#000000", 0.35)]]); ctx.fill();
      ctx.setLineDash([k * 0.012, k * 0.009]); ctx.strokeStyle = "rgba(230,205,160,0.5)"; ctx.lineWidth = Math.max(0.5, k * 0.004);
      ctx.beginPath(); ctx.moveTo(s * k * 0.08, k * 0.58); ctx.lineTo(s * k * 0.09, k * 1.15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * k * 0.3, k * 0.53); ctx.quadraticCurveTo(s * k * 0.58, k * 0.6, s * k * 0.68, k * 0.76); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = "#d8c8a0"; ctx.lineWidth = k * 0.008;
    for (let i = 0; i < 6; i++) { const y = k * (0.62 + i * 0.08); line(ctx, -k * 0.055, y, k * 0.055, y + k * 0.05); line(ctx, k * 0.055, y, -k * 0.055, y + k * 0.05); }
    ctx.fillStyle = "#2a1a10"; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { circle(ctx, s * k * 0.058, k * (0.62 + i * 0.08), k * 0.006); ctx.fill(); }
  }
  if (A === "cloth" || robe || (skeleton && A === "cloth")) {
    // folds falling from the collar toward the arms
    ctx.lineCap = "round";
    for (let i = 0; i < 10; i++) {
      const s = i % 2 ? 1 : -1, x0 = s * k * rand(rng, 0.12, 0.3), x1 = s * k * rand(rng, 0.35, 0.75);
      ctx.strokeStyle = rng() < 0.5 ? "rgba(0,0,0,0.18)" : rgba(mix(base, "#ffffff", 0.5), 0.16); ctx.lineWidth = k * rand(rng, 0.012, 0.03);
      ctx.beginPath(); ctx.moveTo(x0, k * 0.52); ctx.quadraticCurveTo((x0 + x1) / 2, k * 0.75, x1, k * 1.15); ctx.stroke();
    }
  }
  if (A === "plate") {
    // breastplate: centre ridge and a lower rim; banded light like polished steel
    ctx.fillStyle = metalFill(ctx, -k * 0.6, k * 0.5, k * 0.6, k * 1.1); ctx.fillRect(-k, k * 0.3, k * 2, k);
    ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = k * 0.008; line(ctx, -k * 0.005, k * 0.6, -k * 0.01, k * 1.15);
    ctx.strokeStyle = "rgba(30,34,40,0.55)"; line(ctx, k * 0.01, k * 0.6, k * 0.012, k * 1.15);
  }
  innerShade(ctx, tp, k, 0.4, 6, 0.12);
  ctx.restore();
  tp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();

  // neckline / collar
  if (A === "cloth" && !skeleton) {
    ctx.beginPath(); ctx.moveTo(-k * 0.17, k * 0.47); ctx.quadraticCurveTo(0, k * 0.66, k * 0.17, k * 0.47); ctx.quadraticCurveTo(0, k * 0.58, -k * 0.17, k * 0.47); ctx.closePath();
    ctx.fillStyle = mix(skin, "#2a1208", 0.12); ctx.fill();
    ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.018; ctx.beginPath(); ctx.moveTo(-k * 0.18, k * 0.465); ctx.quadraticCurveTo(0, k * 0.665, k * 0.18, k * 0.465); ctx.stroke();
  }
  if (robe) {
    // crossing lapels with trim bands
    for (const s of [1, -1]) {
      ctx.beginPath(); ctx.moveTo(s * k * 0.2, k * 0.46); ctx.quadraticCurveTo(s * k * 0.1, k * 0.65, -s * k * 0.08, k * 0.85); ctx.lineTo(-s * k * 0.02, k * 0.92); ctx.quadraticCurveTo(s * k * 0.2, k * 0.68, s * k * 0.32, k * 0.5); ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, k * 0.46, 0, k * 0.9, [[0, mix(L.trim, "#ffffff", 0.25)], [1, mix(L.trim, "#000000", 0.3)]]); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke();
    }
  }
  if (A === "chain") { // quilted collar of the gambeson
    ctx.beginPath(); ctx.ellipse(0, k * 0.47, k * 0.2, k * 0.07, 0, 0, TAU); ctx.fillStyle = lin(ctx, 0, k * 0.4, 0, k * 0.54, [[0, "#d8cfb8"], [1, "#8a7f68"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke();
    ctx.strokeStyle = "rgba(60,50,30,0.4)"; for (let i = -3; i <= 3; i++) line(ctx, i * k * 0.05, k * 0.41, i * k * 0.055, k * 0.53);
  }
  if (A === "plate") {
    // gorget rings, then layered pauldrons
    for (let i = 2; i >= 0; i--) { ctx.beginPath(); ctx.ellipse(0, k * (0.44 + i * 0.035), k * (0.2 + i * 0.03), k * 0.06, 0, 0, TAU); ctx.fillStyle = metalFill(ctx, -k * 0.25, 0, k * 0.25, 0); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke(); }
    for (const s of [-1, 1]) for (let i = 2; i >= 0; i--) {
      const cx = s * k * (0.58 + i * 0.03), cy = k * (0.6 + i * 0.07), rx = k * (0.27 - i * 0.02), ry = k * (0.16 - i * 0.01);
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, s * 0.35, Math.PI, TAU); ctx.ellipse(cx, cy, rx, ry * 0.35, s * 0.35, 0, Math.PI); ctx.closePath();
      ctx.fillStyle = metalFill(ctx, cx - rx, cy - ry, cx + rx, cy + ry); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
      if (i === 0) { ctx.fillStyle = "#eef1f4"; for (const o of [-0.5, 0, 0.5]) { circle(ctx, cx + o * rx * 0.8, cy - ry * 0.75 + Math.abs(o) * ry * 0.35, k * 0.008); ctx.fill(); } }
    }
  }
  if (A === "leather") { // shoulder pieces and a strap
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * k * 0.62, k * 0.66, k * 0.2, k * 0.12, s * 0.5, Math.PI, TAU); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, k * 0.55, 0, k * 0.72, [[0, mix(LEATHER, "#ffffff", 0.2)], [1, mix(LEATHER, "#000000", 0.4)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke(); }
    ctx.strokeStyle = "#3a2616"; ctx.lineWidth = k * 0.05; line(ctx, -k * 0.45, k * 0.55, k * 0.45, k * 1.15);
    ctx.strokeStyle = "rgba(255,230,190,0.18)"; ctx.lineWidth = k * 0.01; line(ctx, -k * 0.46, k * 0.53, k * 0.44, k * 1.13);
    ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.012; ctx.strokeRect(-k * 0.05, k * 0.76, k * 0.07, k * 0.06);
  }
  // cloak over the shoulders, clasped at the chest
  if (L.cloak) {
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * k * 0.16, k * 0.47);
      ctx.quadraticCurveTo(s * k * 0.55, k * 0.47, s * k * 0.74, k * 0.68); ctx.quadraticCurveTo(s * k * 0.86, k * 0.9, s * k * 0.9, k * 1.2);
      ctx.lineTo(s * k * 0.62, k * 1.2); ctx.quadraticCurveTo(s * k * 0.55, k * 0.85, s * k * 0.2, k * 0.6); ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, k * 0.45, s * k * 0.8, k * 1.1, [[0, mix(L.cloak, "#ffffff", 0.15)], [1, mix(L.cloak, "#000000", 0.45)]]); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.lineCap = "round"; for (let i = 0; i < 4; i++) { ctx.strokeStyle = i % 2 ? "rgba(0,0,0,0.25)" : rgba(mix(L.cloak, "#ffffff", 0.4), 0.2); ctx.lineWidth = k * 0.03; ctx.beginPath(); ctx.moveTo(s * k * (0.35 + i * 0.08), k * 0.55); ctx.quadraticCurveTo(s * k * (0.5 + i * 0.08), k * 0.85, s * k * (0.6 + i * 0.07), k * 1.2); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
      ctx.strokeStyle = rgba(mix(L.cloak, "#ffffff", 0.3), 0.5); ctx.lineWidth = k * 0.01; ctx.beginPath(); ctx.moveTo(s * k * 0.2, k * 0.6); ctx.quadraticCurveTo(s * k * 0.55, k * 0.85, s * k * 0.62, k * 1.2); ctx.stroke();
    }
    ctx.strokeStyle = "#b8902a"; ctx.lineWidth = k * 0.008; line(ctx, -k * 0.18, k * 0.56, k * 0.18, k * 0.56);
    for (const s of [-1, 1]) { circle(ctx, s * k * 0.18, k * 0.56, k * 0.035); fillStroke(ctx, lit(ctx, s * k * 0.18, k * 0.56, k * 0.035, "#d9b44a", 0.6), INK, OUT(k) * 0.7); circle(ctx, s * k * 0.18, k * 0.56, k * 0.013); ctx.fillStyle = "#8a2020"; ctx.fill(); }
  }
}

function neck(ctx, k, skin, skeleton, bone) {
  if (skeleton) {
    for (let i = 0; i < 4; i++) { const y = k * (0.3 + i * 0.05); ell(ctx, 0, y, k * 0.045, k * 0.022); fillStroke(ctx, lit(ctx, 0, y, k * 0.045, bone, 0.3), INK, OUT(k) * 0.6); }
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * k * 0.04, k * 0.47); ctx.quadraticCurveTo(s * k * 0.25, k * 0.44, s * k * 0.42, k * 0.5); ctx.strokeStyle = INK; ctx.lineWidth = k * 0.04; ctx.stroke(); ctx.strokeStyle = bone; ctx.lineWidth = k * 0.028; ctx.stroke(); }
    return;
  }
  const pts = S(k, [[-0.125, 0.18], [0.125, 0.18], [0.14, 0.4], [0.2, 0.5], [-0.2, 0.5], [-0.14, 0.4]]);
  smooth(ctx, pts); ctx.fillStyle = lin(ctx, -k * 0.14, 0, k * 0.14, 0, [[0, mix(skin, "#2a1208", 0.22)], [0.4, skin], [1, mix(skin, "#2a1208", 0.4)]]); ctx.fill();
  ctx.save(); smooth(ctx, pts); ctx.clip();
  spot(ctx, 0, k * 0.24, k * 0.16, k * 0.07, mix(skin, "#2a1208", 0.55), 0.55); // jaw shadow
  ctx.strokeStyle = rgba(mix(skin, "#2a1208", 0.5), 0.35); ctx.lineWidth = k * 0.01;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * k * 0.09, k * 0.27); ctx.quadraticCurveTo(s * k * 0.05, k * 0.4, s * k * 0.02, k * 0.47); ctx.stroke(); }
  ctx.restore();
  smooth(ctx, pts); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
}

// Weapons carried behind the shoulders
function shoulderGear(ctx, k, L) {
  ctx.lineCap = "round";
  if (L.weapon === "staff") {
    ctx.strokeStyle = INK; ctx.lineWidth = k * 0.05; line(ctx, k * 0.6, k * 1.2, k * 0.56, -k * 0.38);
    ctx.strokeStyle = lin(ctx, k * 0.55, 0, k * 0.62, 0, [[0, "#9a6a40"], [1, "#4a2e1a"]]); ctx.lineWidth = k * 0.036; line(ctx, k * 0.6, k * 1.2, k * 0.56, -k * 0.38);
    glow(ctx, k * 0.56, -k * 0.45, k * 0.18, "#8fd0ff", 0.6);
    poly(ctx, [[k * 0.56, -k * 0.53], [k * 0.6, -k * 0.45], [k * 0.56, -k * 0.38], [k * 0.52, -k * 0.45]]); fillStroke(ctx, lin(ctx, k * 0.52, 0, k * 0.6, 0, [[0, "#e6f7ff"], [0.5, "#7cc4f0"], [1, "#2d6aa4"]]), "rgba(20,40,70,0.7)", OUT(k) * 0.7);
  }
  if (L.weapon === "bow" || L.weapon === "crossbow") {
    ctx.strokeStyle = INK; ctx.lineWidth = k * 0.045; ctx.beginPath(); ctx.moveTo(-k * 0.75, k * 0.3); ctx.quadraticCurveTo(-k * 0.35, -k * 0.2, -k * 0.05, -k * 0.62); ctx.stroke();
    ctx.strokeStyle = lin(ctx, -k * 0.7, k * 0.3, 0, -k * 0.6, [[0, "#4a2e1a"], [0.5, "#9a6a40"], [1, "#4a2e1a"]]); ctx.lineWidth = k * 0.03; ctx.stroke();
    ctx.strokeStyle = "rgba(235,230,215,0.8)"; ctx.lineWidth = k * 0.006; line(ctx, -k * 0.75, k * 0.3, -k * 0.05, -k * 0.62);
  }
  if (L.weapon === "greatsword" || L.weapon === "sword") {
    // the hilt of a sword worn on the back, over the right shoulder
    // the guard rests just above the right shoulder, the grip rises up and out from it
    const trim = L.trim || "#c9a24a", big = L.weapon === "greatsword";
    const gl = k * (big ? 0.34 : 0.25), gw = k * (big ? 0.034 : 0.03), gh = k * (big ? 0.19 : 0.16), th = 0.42, G = [k * 0.39, k * 0.455];
    ctx.save(); ctx.translate(G[0] + gl * Math.sin(th), G[1] - gl * Math.cos(th)); ctx.rotate(th);
    // grip wrapped in leather, a ring where it meets the guard
    ctx.beginPath(); ctx.rect(-gw, 0, gw * 2, gl); ctx.fillStyle = lin(ctx, -gw, 0, gw, 0, [[0, "#7a5638"], [0.45, "#4a2e1c"], [1, "#24160c"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = k * 0.006; for (let y = k * 0.02; y < gl - k * 0.01; y += k * 0.026) line(ctx, -gw, y + k * 0.012, gw, y - k * 0.006);
    ctx.strokeStyle = "rgba(255,230,200,0.2)"; ctx.lineWidth = k * 0.004; for (let y = k * 0.02; y < gl - k * 0.01; y += k * 0.026) line(ctx, -gw, y + k * 0.016, gw, y - k * 0.002);
    for (const y of [k * 0.004, gl - k * 0.012]) { ctx.beginPath(); ctx.rect(-gw * 1.15, y, gw * 2.3, k * 0.014); ctx.fillStyle = lin(ctx, -gw, 0, gw, 0, [[0, mix(trim, "#ffffff", 0.4)], [1, mix(trim, "#000000", 0.4)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.6; ctx.stroke(); }
    // pommel: a faceted disc with a cap
    ctx.beginPath(); ctx.ellipse(0, -k * 0.03, gw * 1.75, gw * 1.45, 0, 0, TAU); fillStroke(ctx, lit(ctx, -gw * 0.5, -k * 0.04, gw * 1.8, trim, 0.55), INK, OUT(k) * 0.8);
    ctx.beginPath(); ctx.ellipse(0, -k * 0.03, gw * 0.8, gw * 0.65, 0, 0, TAU); ctx.fillStyle = mix(trim, "#000000", 0.25); ctx.fill();
    circle(ctx, -gw * 0.6, -k * 0.045, gw * 0.35); ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.fill();
    // crossguard with curled ends and a central block
    ctx.beginPath(); ctx.moveTo(-gh, gl + k * 0.012); ctx.quadraticCurveTo(0, gl - k * 0.022, gh, gl + k * 0.012); ctx.lineTo(gh, gl + k * 0.042); ctx.quadraticCurveTo(0, gl + k * 0.01, -gh, gl + k * 0.042); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, gl - k * 0.025, 0, gl + k * 0.05, [[0, mix(trim, "#ffffff", 0.45)], [0.5, trim], [1, mix(trim, "#000000", 0.45)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
    for (const sd of [-1, 1]) { circle(ctx, sd * gh, gl + k * 0.027, k * 0.022); fillStroke(ctx, lit(ctx, sd * gh - k * 0.006, gl + k * 0.02, k * 0.022, trim, 0.55), INK, OUT(k) * 0.7); }
    ctx.beginPath(); ctx.rect(-gw * 1.3, gl - k * 0.006, gw * 2.6, k * 0.05); ctx.fillStyle = lin(ctx, -gw, 0, gw, 0, [[0, mix(trim, "#ffffff", 0.35)], [1, mix(trim, "#000000", 0.45)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke();
    ctx.restore();
  }
}

// ------------------------------------------------------------------ hair styles

function hairline(k) {
  return S(k, [[0.3, -0.02], [0.29, -0.12], [0.22, -0.24], [0.1, -0.28], [0, -0.265], [-0.1, -0.28], [-0.22, -0.24], [-0.29, -0.12], [-0.3, -0.02]]);
}
function capPts(k, puff = 0.03) {
  const top = S(k, [[-0.31 - puff, 0.0], [-0.33 - puff, -0.2], [-0.27 - puff, -0.38], [-0.15, -0.47 - puff], [0, -0.48 - puff], [0.15, -0.47 - puff], [0.27 + puff, -0.38], [0.33 + puff, -0.2], [0.31 + puff, 0.0]]);
  return [...top, ...hairline(k)];
}

function backHair(ctx, k, L, rng) {
  const col = L.hair;
  if (L.hairStyle === "long") {
    const pts = S(k, [[-0.36, -0.15], [-0.34, -0.38], [-0.2, -0.5], [0, -0.53], [0.2, -0.5], [0.34, -0.38], [0.36, -0.15], [0.42, 0.2], [0.46, 0.55], [0.38, 0.75], [0.25, 0.7], [0.15, 0.6], [-0.15, 0.6], [-0.25, 0.7], [-0.38, 0.75], [-0.46, 0.55], [-0.42, 0.2]]);
    hairMass(ctx, k, pts, mix(col, "#000000", 0.18), rng, [0, -0.5 * k], { sheen: false, n: 110 });
  }
  if (L.hairStyle === "ponytail") {
    const pts = S(k, [[0.2, -0.3], [0.36, -0.2], [0.44, 0.1], [0.5, 0.4], [0.46, 0.68], [0.4, 0.5], [0.34, 0.2], [0.24, -0.08]]);
    hairMass(ctx, k, pts, mix(col, "#000000", 0.08), rng, [0.24 * k, -0.25 * k], { sheen: false, n: 50 });
  }
}

function frontHair(ctx, k, L, rng, covered) {
  const col = L.hair, st = L.hairStyle;
  if (st === "none") return;
  if (covered) { // only a little fringe under a hood or helmet
    if (["long", "braids"].includes(st)) for (const s of [-1, 1]) lock(ctx, k, [s * k * 0.26, -k * 0.12], [s * k * 0.3, k * 0.05], [s * k * 0.32, k * 0.2], [s * k * 0.3, k * 0.38], k * 0.07, col, rng);
    return;
  }
  if (st === "mohawk") {
    // shaved sides, a crest of spiky locks
    ctx.save(); smooth(ctx, capPts(k, 0)); ctx.clip();
    for (let i = 0; i < 260; i++) { const x = rand(rng, -0.32, 0.32) * k, y = rand(rng, -0.48, 0) * k; circle(ctx, x, y, k * 0.003); ctx.fillStyle = rgba(mix(col, "#000000", 0.3), 0.4); ctx.fill(); }
    ctx.restore();
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = k * (-0.06 + t * 0.12), base = -k * (0.3 + Math.sin(t * Math.PI) * 0.17);
      lock(ctx, k, [x, base + k * 0.08], [x * 1.2, base - k * 0.05], [x * 1.6 + (rng() - 0.5) * k * 0.04, base - k * 0.15], [x * 2.2 + (rng() - 0.5) * k * 0.05, base - k * (0.2 + Math.sin(t * Math.PI) * 0.1)], k * 0.07, col, rng);
    }
    return;
  }
  const sleek = st === "ponytail" || st === "topknot";
  const cap = capPts(k, sleek ? 0.012 : 0.035);
  const part = [-k * 0.09, -k * 0.47];
  hairMass(ctx, k, cap, col, rng, sleek ? [0, -k * 0.5] : part, { n: 120 });
  // the fringe breaks the hairline into locks
  const hl = hairline(k);
  const nLocks = sleek ? 6 : st === "braids" ? 8 : 12;
  for (let i = 0; i < nLocks; i++) {
    const t = (i + 0.5) / nLocks, j = Math.min(hl.length - 2, Math.floor(t * (hl.length - 1)));
    const a = hl[j], b = hl[j + 1], f = t * (hl.length - 1) - j;
    const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const sideSign = p[0] < part[0] ? -1 : 1;
    const len = k * (sleek ? 0.05 : rand(rng, 0.07, 0.12));
    lock(ctx, k, [p[0] - sideSign * k * 0.03, p[1] - k * 0.07], [p[0], p[1] - k * 0.03], [p[0] + sideSign * len * 0.2, p[1] + len * 0.4], [p[0] + sideSign * len * 0.35, p[1] + len * 0.75], k * rand(rng, 0.045, 0.07), col, rng);
  }
  if (st === "long") { // curtains falling past the ears onto the shoulders
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const x0 = s * k * (0.22 + i * 0.03), y0 = -k * (0.3 - i * 0.05);
      lock(ctx, k, [x0, y0], [s * k * (0.34 + i * 0.01), k * (0.05 + i * 0.03)], [s * k * (0.36 + i * 0.03), k * (0.35 + i * 0.03)], [s * k * (0.33 + i * 0.05 + rand(rng, -0.02, 0.02)), k * (0.62 + i * 0.04)], k * 0.09, mix(col, i % 2 ? "#ffffff" : "#000000", 0.06), rng);
    }
  }
  if (st === "braids") {
    for (const s of [-1, 1]) {
      const x0 = s * k * 0.3, y0 = -k * 0.02;
      for (let i = 0; i < 9; i++) {
        const y = y0 + i * k * 0.075, x = x0 + s * k * 0.012 * i, w = k * (0.05 - i * 0.002);
        for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + side * w * 0.35, y + side * k * 0.012, w * 0.6, k * 0.042, side * 0.6, 0, TAU); ctx.fillStyle = lin(ctx, x - w, y, x + w, y, [[0, mix(col, "#ffffff", 0.15)], [1, mix(col, "#000000", 0.35)]]); ctx.fill(); ctx.strokeStyle = rgba(mix(col, "#000000", 0.6), 0.7); ctx.lineWidth = OUT(k) * 0.6; ctx.stroke(); }
      }
      const by = y0 + k * 0.7;
      ctx.fillStyle = L.trim || "#c9a24a"; ctx.fillRect(x0 + s * k * 0.1 - k * 0.03, by - k * 0.02, k * 0.06, k * 0.025);
      lock(ctx, k, [x0 + s * k * 0.1, by], [x0 + s * k * 0.1, by + k * 0.03], [x0 + s * k * 0.12, by + k * 0.06], [x0 + s * k * 0.12, by + k * 0.1], k * 0.05, col, rng);
    }
  }
  if (st === "ponytail") { // a tie at the back, peeking out
    ctx.fillStyle = L.trim || "#7a5232"; ctx.save(); ctx.translate(k * 0.3, -k * 0.24); ctx.rotate(0.5); ctx.fillRect(-k * 0.03, -k * 0.015, k * 0.06, k * 0.03); ctx.restore();
  }
  if (st === "topknot") {
    const bx = 0, by = -k * 0.55;
    ell(ctx, bx, by, k * 0.1, k * 0.085); ctx.fillStyle = lit(ctx, bx, by, k * 0.1, col, 0.3); ctx.fill();
    ctx.save(); ell(ctx, bx, by, k * 0.1, k * 0.085); ctx.clip(); ctx.strokeStyle = rgba(mix(col, "#000000", 0.5), 0.5); ctx.lineWidth = k * 0.006; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.ellipse(bx, by, k * (0.1 - i * 0.01), k * 0.03, 0.4, 0, TAU); ctx.stroke(); } ctx.restore();
    ell(ctx, bx, by, k * 0.1, k * 0.085); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
    ctx.fillStyle = L.trim || "#c9a24a"; ctx.fillRect(bx - k * 0.06, by + k * 0.06, k * 0.12, k * 0.025);
  }
}

function beard(ctx, k, L, rng, jawW) {
  const col = L.hair, b = L.beard;
  if (b === "none") return;
  if (b === "stubble") {
    ctx.save();
    smooth(ctx, S(k, [[-0.29, 0.0], [-0.27, 0.15], [-jawW, 0.23], [-0.12, 0.34], [0, 0.39], [0.12, 0.34], [jawW, 0.23], [0.27, 0.15], [0.29, 0.0], [0.2, 0.12], [0.08, 0.16], [0, 0.15], [-0.08, 0.16], [-0.2, 0.12]])); ctx.clip();
    for (let i = 0; i < 700; i++) { circle(ctx, rand(rng, -0.3, 0.3) * k, rand(rng, 0, 0.4) * k, k * 0.0028); ctx.fillStyle = rgba(mix(col, "#000000", 0.3), 0.32); ctx.fill(); }
    ctx.restore();
    return;
  }
  const long = b === "long" || b === "braided";
  const bottom = long ? 0.74 : 0.46, wide = long ? 0.06 : 0.02;
  const pts = S(k, [[0.3, -0.04], [0.31, 0.12], [jawW + wide, 0.26], [0.2 + wide, long ? 0.48 : 0.38], [0.1, bottom - 0.04], [0, bottom], [-0.1, bottom - 0.04], [-0.2 - wide, long ? 0.48 : 0.38], [-jawW - wide, 0.26], [-0.31, 0.12], [-0.3, -0.04], [-0.24, 0.06], [-0.16, 0.13], [-0.085, 0.215], [-0.06, 0.26], [0, 0.268], [0.06, 0.26], [0.085, 0.215], [0.16, 0.13], [0.24, 0.06]]);
  hairMass(ctx, k, pts, col, rng, [0, 0.1 * k], { sheen: false, n: 140 });
  // ragged bottom edge
  for (let i = 0; i < (long ? 9 : 6); i++) { const x = k * (-0.16 + (i / (long ? 8 : 5)) * 0.32), y = k * (bottom - 0.06 - Math.abs(x / k) * 0.3); lock(ctx, k, [x, y - k * 0.06], [x, y], [x * 0.95, y + k * 0.04], [x * 0.85, y + k * 0.08], k * 0.06, mix(col, i % 2 ? "#ffffff" : "#000000", 0.08), rng); }
  // mustache over the upper lip
  for (const s of [-1, 1]) lock(ctx, k, [s * k * 0.01, k * 0.165], [s * k * 0.05, k * 0.16], [s * k * 0.09, k * 0.19], [s * k * 0.12, k * 0.245], k * 0.05, col, rng);
  if (b === "braided") {
    for (let i = 0; i < 4; i++) { const y = k * (0.5 + i * 0.07); ell(ctx, 0, y, k * 0.045, k * 0.035); ctx.fillStyle = lit(ctx, 0, y, k * 0.045, col, 0.2); ctx.fill(); ctx.strokeStyle = rgba(mix(col, "#000000", 0.6), 0.7); ctx.lineWidth = OUT(k) * 0.6; ctx.stroke(); }
    for (const y of [0.535, 0.675]) { ctx.fillStyle = lin(ctx, -k * 0.05, 0, k * 0.05, 0, [[0, "#ffe08a"], [1, "#9a7420"]]); ctx.fillRect(-k * 0.05, y * k, k * 0.1, k * 0.025); }
  }
}

// ------------------------------------------------------------------ headgear

function hood(ctx, k, L, back) {
  const c = L.cloak || L.outfit;
  const outer = S(k, [[0, -0.6], [0.3, -0.52], [0.44, -0.25], [0.46, 0.1], [0.5, 0.4], [0.62, 0.62], [0.3, 0.6], [0, 0.62], [-0.3, 0.6], [-0.62, 0.62], [-0.5, 0.4], [-0.46, 0.1], [-0.44, -0.25], [-0.3, -0.52]]);
  if (back) { smooth(ctx, outer); ctx.fillStyle = mix(c, "#000000", 0.55); ctx.fill(); return; }
  ctx.save();
  smooth(ctx, outer);
  ctx.ellipse(0, -k * 0.01, k * 0.33, k * 0.45, 0, 0, TAU, true);
  ctx.fillStyle = lit(ctx, -k * 0.1, -k * 0.3, k * 0.7, c, 0.2); ctx.fill("evenodd");
  ctx.clip("evenodd");
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, a = 0.3 + i * 0.1; ctx.strokeStyle = i % 3 ? "rgba(0,0,0,0.25)" : rgba(mix(c, "#ffffff", 0.4), 0.2); ctx.lineWidth = k * 0.025; ctx.beginPath(); ctx.moveTo(s * k * 0.35, -k * a * 0.8); ctx.quadraticCurveTo(s * k * (0.44 + i * 0.01), k * 0.1, s * k * (0.5 + i * 0.015), k * 0.6); ctx.stroke(); }
  innerShade(ctx, () => smooth(ctx, outer), k, 0.4, 5, 0.08);
  ctx.restore();
  smooth(ctx, outer); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // the opening: a rim and deep shadow over the brow
  ctx.save(); ell(ctx, 0, -k * 0.01, k * 0.33, k * 0.45); ctx.clip();
  ctx.fillStyle = lin(ctx, 0, -k * 0.46, 0, k * 0.05, [[0, "rgba(10,6,4,0.9)"], [0.45, "rgba(10,6,4,0.45)"], [1, "rgba(10,6,4,0)"]]); ctx.fillRect(-k * 0.4, -k * 0.5, k * 0.8, k * 0.6);
  for (const s of [-1, 1]) { ctx.fillStyle = lin(ctx, s * k * 0.33, 0, s * k * 0.18, 0, [[0, "rgba(10,6,4,0.7)"], [1, "rgba(10,6,4,0)"]]); ctx.fillRect(s > 0 ? k * 0.18 : -k * 0.33, -k * 0.5, k * 0.15, k * 1); }
  ctx.restore();
  ctx.strokeStyle = rgba(mix(c, "#ffffff", 0.22), 0.85); ctx.lineWidth = k * 0.02; ell(ctx, 0, -k * 0.01, k * 0.335, k * 0.455); ctx.stroke();
  ctx.strokeStyle = rgba(mix(c, "#000000", 0.6), 0.8); ctx.lineWidth = k * 0.006; ell(ctx, 0, -k * 0.01, k * 0.325, k * 0.445); ctx.stroke();
}

function helmet(ctx, k, L, mail, back = false) {
  if (back) { if (!mail) return; // mail hanging from the helmet around the face, over the ears and neck
    const pts = S(k, [[-0.34, -0.12], [-0.36, 0.2], [-0.3, 0.45], [-0.15, 0.55], [0.15, 0.55], [0.3, 0.45], [0.36, 0.2], [0.34, -0.12]]);
    ctx.save(); smooth(ctx, pts); ctx.fillStyle = "#6e747d"; ctx.fill(); ctx.clip();
    ctx.strokeStyle = "rgba(225,230,236,0.5)"; ctx.lineWidth = Math.max(0.5, k * 0.004);
    for (let y = -k * 0.15; y < k * 0.6; y += k * 0.022) for (let x = -k * 0.4 + ((Math.round(y / (k * 0.022))) % 2) * k * 0.012; x < k * 0.4; x += k * 0.025) { ctx.beginPath(); ctx.arc(x, y, k * 0.012, 0.1, Math.PI - 0.1); ctx.stroke(); }
    ctx.restore();
    smooth(ctx, pts); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
    return;
  }
  const dome = S(k, [[-0.335, -0.08], [-0.34, -0.3], [-0.22, -0.5], [0, -0.56], [0.22, -0.5], [0.34, -0.3], [0.335, -0.08], [0.2, -0.13], [0, -0.15], [-0.2, -0.13]]);
  shadowOn(ctx, k, 0.5); smooth(ctx, dome); ctx.fillStyle = "#9aa1ab"; ctx.fill(); shadowOff(ctx);
  smooth(ctx, dome); ctx.fillStyle = metalFill(ctx, -k * 0.34, -k * 0.5, k * 0.34, -k * 0.1); ctx.fill();
  ctx.save(); smooth(ctx, dome); ctx.clip();
  spot(ctx, -k * 0.12, -k * 0.4, k * 0.12, k * 0.06, "#ffffff", 0.55, -0.5);
  ctx.strokeStyle = "rgba(30,34,40,0.5)"; ctx.lineWidth = k * 0.012; line(ctx, k * 0.008, -k * 0.56, k * 0.008, -k * 0.14);
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = k * 0.006; line(ctx, -k * 0.008, -k * 0.56, -k * 0.008, -k * 0.14);
  innerShade(ctx, () => smooth(ctx, dome), k, 0.35, 4, 0.06);
  ctx.restore();
  smooth(ctx, dome); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // rim band with rivets, and the nasal guard
  ctx.beginPath(); ctx.moveTo(-k * 0.335, -k * 0.08); ctx.quadraticCurveTo(0, -k * 0.2, k * 0.335, -k * 0.08); ctx.lineTo(k * 0.335, -k * 0.13); ctx.quadraticCurveTo(0, -k * 0.25, -k * 0.335, -k * 0.13); ctx.closePath();
  ctx.fillStyle = metalFill(ctx, -k * 0.3, -k * 0.2, k * 0.3, -k * 0.1, "#868d97"); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
  ctx.fillStyle = "#e6eaef"; for (let i = -3; i <= 3; i++) { const x = i * k * 0.09; circle(ctx, x, -k * 0.155 + Math.abs(i) * k * 0.012 * Math.abs(i) * 0.5, k * 0.008); ctx.fill(); }
  poly(ctx, S(k, [[-0.022, -0.17], [0.022, -0.17], [0.016, 0.08], [0, 0.1], [-0.016, 0.08]])); ctx.fillStyle = metalFill(ctx, -k * 0.02, 0, k * 0.02, 0, "#9aa1ab"); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
  if (L.horns !== "none") for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * k * 0.3, -k * 0.3); ctx.scale(s, 1);
    taper(ctx, [0, 0], [k * 0.14, -k * 0.02], [k * 0.22, -k * 0.15], [k * 0.2, -k * 0.34], k * 0.07, k * 0.01, 14);
    ctx.fillStyle = lin(ctx, 0, 0, k * 0.2, -k * 0.34, [[0, "#cdbf9e"], [1, "#f6f0e0"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
    ctx.strokeStyle = "rgba(90,70,40,0.4)"; ctx.lineWidth = k * 0.004; for (let i = 1; i < 6; i++) { const t = i / 6; line(ctx, k * 0.17 * t, -k * 0.06 * t * t * 3, k * 0.17 * t + k * 0.03, -k * 0.06 * t * t * 3 + k * 0.025); }
    ctx.restore();
  }
}

function hat(ctx, k, L, rng) {
  const c = L.outfit, wizard = L.armor === "robe";
  if (wizard) {
    // a bent cone with folds, over a wide floppy brim
    ctx.beginPath(); ctx.moveTo(-k * 0.3, -k * 0.34); ctx.quadraticCurveTo(-k * 0.18, -k * 0.6, -k * 0.02, -k * 0.75); ctx.quadraticCurveTo(k * 0.15, -k * 0.88, k * 0.34, -k * 0.8); ctx.quadraticCurveTo(k * 0.18, -k * 0.74, k * 0.14, -k * 0.62); ctx.quadraticCurveTo(k * 0.22, -k * 0.48, k * 0.3, -k * 0.34); ctx.closePath();
    ctx.fillStyle = lin(ctx, -k * 0.3, 0, k * 0.3, 0, [[0, mix(c, "#ffffff", 0.18)], [0.6, c], [1, mix(c, "#000000", 0.45)]]); ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = k * 0.012; for (const x of [-0.12, 0.05]) { ctx.beginPath(); ctx.moveTo(x * k, -k * 0.36); ctx.quadraticCurveTo(x * k * 0.5, -k * 0.55, k * 0.05, -k * 0.72); ctx.stroke(); } ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-k * 0.3, -k * 0.37); ctx.quadraticCurveTo(0, -k * 0.43, k * 0.3, -k * 0.37); ctx.lineTo(k * 0.3, -k * 0.31); ctx.quadraticCurveTo(0, -k * 0.37, -k * 0.3, -k * 0.31); ctx.closePath(); ctx.fillStyle = L.trim; ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(-k * 0.27, -k * 0.34); ctx.quadraticCurveTo(-k * 0.3, -k * 0.58, -k * 0.12, -k * 0.62); ctx.quadraticCurveTo(0, -k * 0.56, k * 0.12, -k * 0.62); ctx.quadraticCurveTo(k * 0.3, -k * 0.58, k * 0.27, -k * 0.34); ctx.closePath();
    ctx.fillStyle = lin(ctx, -k * 0.27, 0, k * 0.27, 0, [[0, mix(c, "#ffffff", 0.15)], [0.6, c], [1, mix(c, "#000000", 0.45)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.moveTo(0, -k * 0.57); ctx.quadraticCurveTo(-k * 0.02, -k * 0.48, 0, -k * 0.42); ctx.stroke();
    ctx.fillStyle = L.trim; ctx.fillRect(-k * 0.27, -k * 0.4, k * 0.54, k * 0.05);
  }
  // brim, with its shadow on the brow
  ctx.save(); smooth(ctx, capPts(k, 0)); ctx.clip(); spot(ctx, 0, -k * 0.2, k * 0.4, k * 0.12, "#000000", 0.45); ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, -k * 0.33, k * (wizard ? 0.6 : 0.55), k * 0.11, 0, 0, TAU);
  ctx.fillStyle = lin(ctx, 0, -k * 0.44, 0, -k * 0.22, [[0, mix(c, "#ffffff", 0.12)], [1, mix(c, "#000000", 0.5)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -k * 0.345, k * 0.27, k * 0.05, 0, 0, Math.PI, true); ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = k * 0.01; ctx.stroke();
}

function bandana(ctx, k, L) {
  const c = L.trim === "#c9a24a" ? "#a1302a" : L.trim;
  const pts = S(k, [[-0.32, -0.12], [-0.33, -0.3], [-0.2, -0.48], [0, -0.52], [0.2, -0.48], [0.33, -0.3], [0.32, -0.12], [0.15, -0.22], [0, -0.24], [-0.15, -0.22]]);
  smooth(ctx, pts); ctx.fillStyle = lit(ctx, -k * 0.1, -k * 0.4, k * 0.4, c, 0.25); ctx.fill();
  ctx.save(); smooth(ctx, pts); ctx.clip(); ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = k * 0.012; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-k * 0.3 + i * k * 0.12, -k * 0.2); ctx.quadraticCurveTo(-k * 0.2 + i * k * 0.12, -k * 0.4, k * 0.32, -k * 0.3); ctx.stroke(); } ctx.fillStyle = "rgba(255,255,255,0.5)"; for (let i = 0; i < 14; i++) { circle(ctx, (-0.25 + (i % 7) * 0.08) * k, (-0.4 + Math.floor(i / 7) * 0.12) * k, k * 0.008); ctx.fill(); } ctx.restore();
  smooth(ctx, pts); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // knot and tails at the side
  ell(ctx, k * 0.33, -k * 0.2, k * 0.045, k * 0.035); fillStroke(ctx, lit(ctx, k * 0.33, -k * 0.2, k * 0.04, c, 0.2), INK, OUT(k) * 0.8);
  for (const [dx, dy] of [[0.12, 0.12], [0.05, 0.18]]) { taper(ctx, [k * 0.34, -k * 0.18], [k * (0.36 + dx * 0.4), -k * 0.12], [k * (0.34 + dx), -k * (0.18 - dy)], [k * (0.36 + dx), -k * (0.15 - dy * 1.2)], k * 0.05, k * 0.02, 8); ctx.fillStyle = lin(ctx, k * 0.34, -k * 0.2, k * 0.45, 0, [[0, c], [1, mix(c, "#000000", 0.35)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke(); }
}

function crown(ctx, k, L, circlet) {
  const gold = (x0, x1) => lin(ctx, x0, 0, x1, 0, [[0, "#fff0b0"], [0.3, "#d9b44a"], [0.6, "#8a6a1a"], [1, "#e8c860"]]);
  if (circlet) {
    ctx.beginPath(); ctx.moveTo(-k * 0.31, -k * 0.2); ctx.quadraticCurveTo(0, -k * 0.33, k * 0.31, -k * 0.2); ctx.strokeStyle = INK; ctx.lineWidth = k * 0.026; ctx.stroke(); ctx.strokeStyle = gold(-k * 0.3, k * 0.3); ctx.lineWidth = k * 0.016; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -k * 0.31); ctx.lineTo(k * 0.03, -k * 0.27); ctx.lineTo(0, -k * 0.23); ctx.lineTo(-k * 0.03, -k * 0.27); ctx.closePath(); ctx.fillStyle = lin(ctx, -k * 0.03, -k * 0.3, k * 0.03, -k * 0.24, [[0, "#d0f4ff"], [0.5, "#38a8e0"], [1, "#104878"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.6; ctx.stroke();
    return;
  }
  const pts = [];
  const n = 5;
  for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), x = -0.33 + t * 0.66, base = -0.33 - Math.cos((t - 0.5) * Math.PI) * 0.03; pts.push([x * k, (base - (i % 2 ? 0 : 0.12 - Math.abs(t - 0.5) * 0.08)) * k]); }
  const outline = [...pts, [0.33 * k, -0.24 * k], [0, -0.28 * k], [-0.33 * k, -0.24 * k]];
  poly(ctx, outline); ctx.fillStyle = gold(-k * 0.33, k * 0.33); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  for (let i = 0; i <= n; i++) { const p = pts[i * 2]; circle(ctx, p[0], p[1], k * 0.016); fillStroke(ctx, lit(ctx, p[0], p[1], k * 0.016, "#f4e08a", 0.6), INK, OUT(k) * 0.6); }
  for (const [x, c] of [[0, "#c0303a"], [-0.18, "#2a7ad0"], [0.18, "#2aa060"]]) { ell(ctx, x * k, -k * 0.28 - Math.abs(x) * k * 0.05, k * 0.022, k * 0.016); fillStroke(ctx, lit(ctx, x * k, -k * 0.29, k * 0.022, c, 0.6), INK, OUT(k) * 0.6); }
}

function horns(ctx, k, kind) {
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * k * 0.17, -k * 0.38); ctx.scale(s, 1);
    let p;
    if (kind === "small") p = [[0, 0], [k * 0.02, -k * 0.05], [k * 0.05, -k * 0.09], [k * 0.08, -k * 0.12], k * 0.06];
    else if (kind === "ram") p = [[0, 0], [k * 0.28, -k * 0.16], [k * 0.36, k * 0.16], [k * 0.18, k * 0.22], k * 0.11];
    else if (kind === "antlers") p = null;
    else p = [[0, 0], [k * 0.05, -k * 0.2], [k * 0.24, -k * 0.28], [k * 0.3, -k * 0.12], k * 0.1];
    if (p) {
      taper(ctx, p[0], p[1], p[2], p[3], p[4], k * 0.008, 16);
      ctx.fillStyle = lin(ctx, 0, 0, p[3][0], p[3][1], [[0, "#2a241e"], [0.6, "#5a4a3c"], [1, "#a8977e"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
      ctx.save(); taper(ctx, p[0], p[1], p[2], p[3], p[4], k * 0.008, 16); ctx.clip();
      ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = k * 0.005;
      for (let i = 1; i < 9; i++) { const t = i / 9, u = 1 - t; const x = u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0], y = u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1]; circle(ctx, x, y, p[4] * (1 - t * 0.9) * 0.5); ctx.stroke(); }
      ctx.restore();
    } else {
      ctx.lineCap = "round";
      for (const pass of [0, 1]) { ctx.strokeStyle = pass ? "#8a6a4a" : INK; ctx.lineWidth = k * (pass ? 0.024 : 0.036); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(k * 0.12, -k * 0.12, k * 0.22, -k * 0.34); ctx.stroke(); line(ctx, k * 0.1, -k * 0.1, k * 0.05, -k * 0.24); line(ctx, k * 0.18, -k * 0.24, k * 0.32, -k * 0.28); }
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------------ skull

function skull(ctx, k, L) {
  const bone = L.bone, dk = mix(bone, "#2a1a0a", 0.55);
  const cr = S(k, [[0, -0.46], [0.2, -0.43], [0.3, -0.3], [0.31, -0.12], [0.28, 0.0], [0.3, 0.05], [0.27, 0.12], [0.18, 0.14], [0.16, 0.22], [0.1, 0.24], [0, 0.245], [-0.1, 0.24], [-0.16, 0.22], [-0.18, 0.14], [-0.27, 0.12], [-0.3, 0.05], [-0.28, 0.0], [-0.31, -0.12], [-0.3, -0.3], [-0.2, -0.43]]);
  const jaw = S(k, [[-0.2, 0.17], [-0.21, 0.28], [-0.12, 0.37], [0, 0.39], [0.12, 0.37], [0.21, 0.28], [0.2, 0.17], [0.15, 0.26], [0, 0.275], [-0.15, 0.26]]);
  for (const [pts, a] of [[jaw, 0.1], [cr, 0.22]]) {
    shadowOn(ctx, k, 0.5); smooth(ctx, pts); ctx.fillStyle = bone; ctx.fill(); shadowOff(ctx);
    smooth(ctx, pts); ctx.fillStyle = lit(ctx, -k * 0.08, -k * 0.2, k * 0.55, bone, a); ctx.fill();
    ctx.save(); smooth(ctx, pts); ctx.clip(); innerShade(ctx, () => smooth(ctx, pts), k, 0.5, 5, 0.06); ctx.restore();
    smooth(ctx, pts); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  }
  ctx.save(); smooth(ctx, cr); ctx.clip();
  for (const s of [-1, 1]) spot(ctx, s * k * 0.27, -k * 0.13, k * 0.06, k * 0.1, dk, 0.5); // temples
  // orbits
  for (const s of [-1, 1]) {
    const o = S(k, [[s * 0.03, -0.1], [s * 0.1, -0.14], [s * 0.18, -0.11], [s * 0.2, -0.02], [s * 0.16, 0.04], [s * 0.08, 0.04], [s * 0.035, -0.02]]);
    smooth(ctx, o); ctx.fillStyle = lin(ctx, 0, -k * 0.14, 0, k * 0.04, [[0, "#050302"], [1, "#2a1a10"]]); ctx.fill(); ctx.strokeStyle = rgba(dk, 0.9); ctx.lineWidth = OUT(k); ctx.stroke();
    glow(ctx, s * k * 0.11, -k * 0.04, k * 0.07, L.eyes, 0.75); circle(ctx, s * k * 0.11, -k * 0.04, k * 0.014); ctx.fillStyle = mix(L.eyes, "#ffffff", 0.6); ctx.fill();
    ctx.strokeStyle = rgba(mix(bone, "#ffffff", 0.5), 0.6); ctx.lineWidth = k * 0.008; ctx.beginPath(); ctx.moveTo(s * k * 0.04, -k * 0.13); ctx.quadraticCurveTo(s * k * 0.12, -k * 0.17, s * k * 0.2, -k * 0.12); ctx.stroke();
    spot(ctx, s * k * 0.2, k * 0.08, k * 0.06, k * 0.03, "#ffffff", 0.3); // cheekbone
  }
  // nasal opening
  ctx.beginPath(); ctx.moveTo(0, k * 0.03); ctx.quadraticCurveTo(-k * 0.045, k * 0.06, -k * 0.035, k * 0.13); ctx.quadraticCurveTo(-k * 0.01, k * 0.12, 0, k * 0.135); ctx.quadraticCurveTo(k * 0.01, k * 0.12, k * 0.035, k * 0.13); ctx.quadraticCurveTo(k * 0.045, k * 0.06, 0, k * 0.03); ctx.closePath(); ctx.fillStyle = "#0c0705"; ctx.fill();
  // cracks
  ctx.strokeStyle = rgba(dk, 0.7); ctx.lineWidth = k * 0.005; ctx.beginPath(); ctx.moveTo(-k * 0.05, -k * 0.46); ctx.lineTo(-k * 0.02, -k * 0.38); ctx.lineTo(-k * 0.06, -k * 0.32); ctx.lineTo(-k * 0.03, -k * 0.24); ctx.stroke();
  ctx.restore();
  // teeth
  for (const [y, n, h] of [[0.18, 8, 0.055], [0.27, 8, -0.045]]) for (let i = 0; i < n; i++) {
    const x = (-0.14 + (i + 0.5) * (0.28 / n)) * k, w = k * 0.028, hh = h * k * (1 - Math.abs(i - (n - 1) / 2) * 0.06);
    ctx.beginPath(); ctx.moveTo(x - w / 2, y * k); ctx.lineTo(x + w / 2, y * k); ctx.quadraticCurveTo(x + w / 2, y * k + hh, x, y * k + hh); ctx.quadraticCurveTo(x - w / 2, y * k + hh, x - w / 2, y * k); ctx.closePath();
    ctx.fillStyle = lit(ctx, x, y * k, w, "#f2ecdc", 0.3); ctx.fill(); ctx.strokeStyle = "rgba(40,25,10,0.7)"; ctx.lineWidth = OUT(k) * 0.5; ctx.stroke();
  }
}

// ------------------------------------------------------------------ the portrait

export function portraitPerson(ctx, k, L, rng, skeleton = false) {
  const skin = skeleton ? L.bone : L.skin;
  const orc = !!L.tusks, elf = L.ears === "long" || L.ears === "pointed";
  const jawW = orc ? 0.275 : elf ? 0.205 : 0.235;
  const g = mulberry32((rng() * 1e9) | 0);
  const covered = ["hood", "helmet"].includes(L.headgear);
  const hy = -k * 0.1;
  ctx.save(); ctx.translate(0, hy);

  if (L.headgear === "hood") hood(ctx, k, L, true);
  shoulderGear(ctx, k, L);
  if (!skeleton && !covered) backHair(ctx, k, L, g);
  neck(ctx, k, skin, skeleton, L.bone);
  clothing(ctx, k, L, g, skin, skeleton);
  const mailHood = L.headgear === "helmet" && (L.armor === "chain" || L.armor === "plate");
  if (mailHood) helmet(ctx, k, L, true, true);
  if (skeleton) {
    skull(ctx, k, L);
  } else {
    const sh = mix(skin, "#2a1208", 0.45), hi = mix(skin, "#fff4e8", 0.45);
    if (!covered || (L.headgear === "helmet" && !mailHood)) for (const s of [-1, 1]) ear(ctx, k, s, L, skin);
    const head = S(k, sym([0, -0.445], [[0.17, -0.428], [0.262, -0.355], [0.298, -0.225], [0.306, -0.085], [0.302, 0.02], [0.282, 0.12], [jawW, 0.225], [jawW * 0.62, 0.315], [orc ? 0.1 : 0.068, 0.368]], [0, 0.382]));
    const hp = () => smooth(ctx, head);
    shadowOn(ctx, k, 0.6); hp(); ctx.fillStyle = skin; ctx.fill(); shadowOff(ctx);
    hp(); ctx.fillStyle = lit(ctx, -k * 0.06, -k * 0.12, k * 0.55, skin, 0.12); ctx.fill();
    ctx.save(); hp(); ctx.clip();
    // planes of the face: light from the upper left
    ctx.fillStyle = lin(ctx, k * 0.05, 0, k * 0.32, 0, [[0, rgba(sh, 0)], [1, rgba(sh, 0.5)]]); ctx.fillRect(0, -k * 0.5, k * 0.4, k);
    ctx.fillStyle = lin(ctx, -k * 0.2, 0, -k * 0.32, 0, [[0, rgba(sh, 0)], [1, rgba(sh, 0.25)]]); ctx.fillRect(-k * 0.4, -k * 0.5, k * 0.2, k);
    spot(ctx, -k * 0.06, -k * 0.27, k * 0.16, k * 0.08, hi, 0.45);
    spot(ctx, -k * 0.17, k * 0.045, k * 0.08, k * 0.04, hi, 0.4, -0.3);
    spot(ctx, k * 0.17, k * 0.045, k * 0.06, k * 0.03, hi, 0.18, 0.3);
    for (const s of [-1, 1]) spot(ctx, s * k * 0.2, k * 0.15, k * 0.07, k * 0.05, sh, 0.18);
    for (const s of [-1, 1]) spot(ctx, s * k * 0.16, k * 0.09, k * 0.06, k * 0.035, "#d05040", 0.13);
    spot(ctx, 0, k * 0.315, k * 0.06, k * 0.035, hi, 0.4); // chin
    spot(ctx, 0, k * 0.4, k * 0.25, k * 0.06, sh, 0.5);
    if (orc) for (const s of [-1, 1]) spot(ctx, s * k * 0.24, k * 0.2, k * 0.06, k * 0.06, sh, 0.25);
    // nose: bridge, side shadow, tip, nostrils, the shadow it casts
    ctx.lineCap = "round";
    ctx.strokeStyle = rgba(hi, 0.55); ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.moveTo(-k * 0.012, -k * 0.07); ctx.quadraticCurveTo(-k * 0.016, k * 0.02, -k * 0.01, k * 0.085); ctx.stroke();
    ctx.strokeStyle = rgba(sh, 0.35); ctx.lineWidth = k * 0.028; ctx.beginPath(); ctx.moveTo(k * 0.035, -k * 0.05); ctx.quadraticCurveTo(k * 0.04, k * 0.03, k * 0.05, k * 0.09); ctx.stroke();
    spot(ctx, 0, k * 0.1, k * (orc ? 0.05 : 0.038), k * 0.03, hi, 0.5);
    for (const s of [-1, 1]) { ctx.strokeStyle = rgba(sh, 0.7); ctx.lineWidth = k * 0.007; ctx.beginPath(); ctx.moveTo(s * k * 0.022, k * 0.085); ctx.quadraticCurveTo(s * k * (orc ? 0.07 : 0.055), k * 0.1, s * k * 0.035, k * 0.13); ctx.stroke(); }
    for (const s of [-1, 1]) { ell(ctx, s * k * 0.02, k * 0.128, k * (orc ? 0.016 : 0.011), k * 0.006, s * 0.4); ctx.fillStyle = "rgba(40,15,10,0.85)"; ctx.fill(); }
    spot(ctx, k * 0.01, k * 0.15, k * 0.05, k * 0.014, sh, 0.55);
    // philtrum and mouth
    ctx.strokeStyle = rgba(sh, 0.3); ctx.lineWidth = k * 0.004; for (const s of [-1, 1]) line(ctx, s * k * 0.012, k * 0.15, s * k * 0.016, k * 0.185);
    const e = L.expression, my = k * 0.205;
    const cy = e === "smile" ? -0.016 : e === "angry" ? 0.012 : e === "grim" ? 0.006 : 0.002;
    const mw = k * (e === "smile" ? 0.075 : e === "grim" ? 0.06 : 0.066);
    const lipCol = mix(skin, "#9a3a34", 0.32);
    ctx.beginPath(); ctx.moveTo(-mw, my + k * cy); ctx.quadraticCurveTo(-mw * 0.5, my - k * 0.017, -k * 0.012, my - k * 0.015); ctx.lineTo(0, my - k * 0.01); ctx.lineTo(k * 0.012, my - k * 0.015); ctx.quadraticCurveTo(mw * 0.5, my - k * 0.017, mw, my + k * cy); ctx.quadraticCurveTo(0, my + k * (cy * 0.3), -mw, my + k * cy); ctx.closePath();
    ctx.fillStyle = mix(lipCol, "#000000", 0.12); ctx.fill();
    const lo = e === "grim" ? 0.022 : 0.03;
    ctx.beginPath(); ctx.moveTo(-mw * 0.92, my + k * cy); ctx.quadraticCurveTo(0, my + k * (cy * 0.3), mw * 0.92, my + k * cy); ctx.quadraticCurveTo(mw * 0.5, my + k * lo, 0, my + k * (lo + 0.004)); ctx.quadraticCurveTo(-mw * 0.5, my + k * lo, -mw * 0.92, my + k * cy); ctx.closePath();
    ctx.fillStyle = lipCol; ctx.fill();
    spot(ctx, -k * 0.012, my + k * 0.018, k * 0.025, k * 0.007, "#ffffff", 0.35);
    ctx.strokeStyle = "rgba(60,18,14,0.85)"; ctx.lineWidth = k * 0.006; ctx.beginPath(); ctx.moveTo(-mw, my + k * cy); ctx.quadraticCurveTo(0, my + k * (cy * 0.3) + k * 0.002, mw, my + k * cy); ctx.stroke();
    for (const s of [-1, 1]) { ctx.strokeStyle = rgba(sh, 0.4); ctx.lineWidth = k * 0.005; ctx.beginPath(); ctx.moveTo(s * mw, my + k * cy); ctx.quadraticCurveTo(s * (mw + k * 0.012), my + k * (cy - 0.01), s * (mw + k * 0.006), my + k * (cy - 0.03)); ctx.stroke(); }
    if (e === "smile") for (const s of [-1, 1]) { ctx.strokeStyle = rgba(sh, 0.35); ctx.lineWidth = k * 0.006; ctx.beginPath(); ctx.moveTo(s * k * 0.075, k * 0.12); ctx.quadraticCurveTo(s * k * 0.105, k * 0.17, s * k * 0.09, k * 0.215); ctx.stroke(); }
    spot(ctx, 0, my + k * 0.048, k * 0.04, k * 0.012, sh, 0.4);
    // eyes and brows
    for (const s of [-1, 1]) eye(ctx, k, s * k * 0.105, -k * 0.03, s, L, skin, g);
    const browCol = mix(L.hair, "#000000", 0.15);
    for (const s of [-1, 1]) brow(ctx, k, s * k * 0.105, -k * 0.085, s, L, browCol, orc || L.beard === "braided" || L.beard === "long");
    if (L.skin && /zomb/i.test(L.preset || "")) {}
    ctx.restore();
    hp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 1.1; ctx.stroke();
    if (L.tusks) for (const s of [-1, 1]) {
      taper(ctx, [s * k * 0.05, my + k * 0.035], [s * k * 0.058, my + k * 0.0], [s * k * 0.07, my - k * 0.03], [s * k * 0.085, my - k * 0.065], k * 0.024, k * 0.004, 8);
      ctx.fillStyle = lin(ctx, 0, my, 0, my - k * 0.07, [[0, "#cfc3a4"], [1, "#fbf6ea"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.6; ctx.stroke();
    }
    beard(ctx, k, L, g, jawW);
    frontHair(ctx, k, L, g, covered);
  }
  switch (L.headgear) {
    case "hood": hood(ctx, k, L, false); break;
    case "helmet": helmet(ctx, k, L, L.armor === "chain" || L.armor === "plate"); break;
    case "hat": hat(ctx, k, L, g); break;
    case "crown": crown(ctx, k, L, false); break;
    case "circlet": crown(ctx, k, L, true); break;
    case "bandana": bandana(ctx, k, L); break;
  }
  if (!skeleton && L.horns !== "none" && !covered) horns(ctx, k, L.horns);
  ctx.restore();
}
