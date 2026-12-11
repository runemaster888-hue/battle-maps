// Animal portraits in animal poses: four-legged beasts lie facing you with their forelegs and
// paws in front (the ape sits on its knuckles), horses and deer show head and neck in profile,
// birds perch, serpents rise from their coils, dragons curl their necks over a clawed foreleg.
// Units of k, origin at the token centre; the token shows a circle of radius ~k.

import { shade, rand, mulberry32 } from "../noise.js";
import { TAU, circle, ell, poly, line, lit, lin, fillStroke, shadowOn, shadowOff, taper, rgba, glow, OUT, smooth, innerShade, mix, ribbon } from "./draw.js";
import { spot } from "./portrait.js";
import { catHead } from "./art.js";

const INK = "rgba(20,13,9,0.72)";
const S = (k, pts) => pts.map(([x, y]) => [x * k, y * k]);
const sym = (top, right, bottom) => [top, ...right, bottom, ...right.slice().reverse().map(([x, y]) => [-x, y])];
const amber = (L, d = "#d4a22a") => (!L.eyes || L.eyes === "#4a7bb7" ? d : L.eyes);

// Fur texture inside the current clip: short strokes along a direction field
function furTex(ctx, k, rng, n, box, dir, col, len = 0.03, a = 0.22) {
  ctx.lineCap = "round";
  const light = mix(col, "#ffffff", 0.45), dark = mix(col, "#000000", 0.55);
  for (let i = 0; i < n; i++) {
    const x = rand(rng, box[0], box[2]) * k, y = rand(rng, box[1], box[3]) * k;
    const [dx, dy] = dir(x / k, y / k);
    const d = Math.hypot(dx, dy) || 1, L = k * len * rand(rng, 0.6, 1.3);
    ctx.strokeStyle = rng() < 0.45 ? rgba(light, a) : rgba(dark, a * 1.1);
    ctx.lineWidth = Math.max(0.6, k * rand(rng, 0.004, 0.008));
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (dx / d) * L * 0.5 - (dy / d) * L * 0.12, y + (dy / d) * L * 0.5 + (dx / d) * L * 0.12, x + (dx / d) * L, y + (dy / d) * L); ctx.stroke();
  }
}
// Fill a shape with a lit gradient, fur, inner shade and an outline
function furShape(ctx, k, rng, pts, col, { box, dir, n = 120, len = 0.03, light = [-0.2, -0.3], dark = 0.45, shadow = false } = {}) {
  const p = () => smooth(ctx, pts);
  if (shadow) { shadowOn(ctx, k, 0.6); p(); ctx.fillStyle = col; ctx.fill(); shadowOff(ctx); }
  p(); ctx.fillStyle = lit(ctx, light[0] * k, light[1] * k, k * 0.8, col, 0.18); ctx.fill();
  ctx.save(); p(); ctx.clip();
  if (box) furTex(ctx, k, rng, n, box, dir || (() => [0, 1]), col, len);
  innerShade(ctx, p, k, dark, 6, 0.1);
  ctx.restore();
  p(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  return p;
}

// ------------------------------------------------------------------ lying body (front view)

function paw(ctx, k, x, y, r, col, { claws = false, pink = false, hoof = false } = {}) {
  if (hoof) {
    ctx.beginPath(); ctx.moveTo(x - r * 0.8, y - r * 0.4); ctx.lineTo(x + r * 0.8, y - r * 0.4); ctx.lineTo(x + r, y + r * 0.6); ctx.quadraticCurveTo(x, y + r * 0.8, x - r, y + r * 0.6); ctx.closePath();
    fillStroke(ctx, lin(ctx, x, y - r, x, y + r, [[0, "#4a3c32"], [1, "#16110d"]]), INK, OUT(k)); ctx.strokeStyle = "rgba(0,0,0,0.6)"; line(ctx, x, y - r * 0.2, x, y + r * 0.7); return;
  }
  const c = pink ? "#d9a3a0" : col;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.68, 0, 0, TAU);
  fillStroke(ctx, lit(ctx, x - r * 0.3, y - r * 0.4, r * 1.2, c, 0.25), INK, OUT(k));
  // toes along the front edge, separated by creases
  for (let i = 0; i < 4; i++) {
    const tx = x + (i - 1.5) * r * 0.46, ty = y + r * 0.32;
    ell(ctx, tx, ty, r * 0.24, r * 0.3); ctx.fillStyle = lit(ctx, tx - r * 0.05, ty - r * 0.1, r * 0.3, c, 0.3); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = Math.max(0.6, k * 0.005); ctx.beginPath(); ctx.arc(tx, ty, r * 0.27, 0.2, Math.PI - 0.2); ctx.stroke();
    if (claws) { ctx.fillStyle = "#e8e0cf"; ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.5; poly(ctx, [[tx - r * 0.07, ty + r * 0.25], [tx + r * 0.07, ty + r * 0.25], [tx, ty + r * 0.48]]); ctx.fill(); ctx.stroke(); }
  }
}

// Sitting, facing you: haunches at the sides, shoulders and chest, forelegs straight down to the paws
function lyingBody(ctx, k, rng, o) {
  const fur = o.fur, chest = o.chest || mix(fur, "#f0e6d8", 0.35), far = mix(fur, "#000000", 0.22);
  // hind thighs bulging at the sides, hind paws tucked beside the front ones
  for (const s of [-1, 1]) {
    const th = S(k, [[s * 0.2, 0.3], [s * 0.5, 0.28], [s * 0.72, 0.48], [s * 0.74, 0.75], [s * 0.6, 0.92], [s * 0.3, 0.9], [s * 0.2, 0.6]]);
    furShape(ctx, k, rng, th, far, { box: [s > 0 ? 0.2 : -0.75, 0.28, s > 0 ? 0.75 : -0.2, 0.95], dir: (x, y) => [s * 0.4, 1], n: 110, dark: 0.5, shadow: true });
    paw(ctx, k, s * k * 0.56, k * 0.9, k * o.paw * 0.85, mix(far, "#000000", 0.05), o);
  }
  // body: neck widening into the shoulders
  const torso = S(k, [[-0.24, -0.12], [0.24, -0.12], [0.36, 0.08], [0.42, 0.3], [0.36, 0.6], [0.2, 0.82], [-0.2, 0.82], [-0.36, 0.6], [-0.42, 0.3], [-0.36, 0.08]]);
  furShape(ctx, k, rng, torso, fur, { box: [-0.42, -0.12, 0.42, 0.82], dir: (x, y) => [x * 0.6, 1], n: 220, len: 0.035, shadow: true });
  // pale chest down the middle, with a ruff at the throat
  ctx.save(); smooth(ctx, torso); ctx.clip();
  const chestPts = S(k, [[-0.16, -0.05], [0.16, -0.05], [0.22, 0.2], [0.17, 0.5], [0.08, 0.78], [-0.08, 0.78], [-0.17, 0.5], [-0.22, 0.2]]);
  smooth(ctx, chestPts); ctx.fillStyle = lin(ctx, 0, 0, 0, k * 0.8, [[0, rgba(chest, 0.95)], [1, rgba(mix(chest, "#000000", 0.25), 0.9)]]); ctx.fill();
  furTex(ctx, k, rng, 110, [-0.22, -0.05, 0.22, 0.8], (x) => [x * 0.8, 1], chest, 0.035);
  if (o.stripes) { ctx.fillStyle = "rgba(22,14,8,0.82)"; for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) { const y = k * (0.05 + i * 0.13); taper(ctx, [sd * k * 0.42, y], [sd * k * 0.34, y + k * 0.01], [sd * k * 0.26, y + k * 0.03], [sd * k * 0.2, y + k * 0.05], k * 0.035, k * 0.003, 8); ctx.fill(); } }
  if (o.spots) { ctx.fillStyle = "rgba(25,16,10,0.75)"; for (let i = 0; i < 30; i++) { const x = rand(rng, -0.4, 0.4), y = rand(rng, -0.1, 0.7); if (Math.abs(x) < 0.17) continue; circle(ctx, x * k, y * k, k * 0.012); ctx.fill(); } }
  innerShade(ctx, () => smooth(ctx, torso), k, 0.35, 5, 0.08);
  ctx.restore();
  // forelegs: a muscled upper leg, a slimmer wrist, then the paw
  for (const s of [-1, 1]) {
    const R = ribbon([[s * k * 0.27, k * 0.22, k * o.legW * 0.62], [s * k * 0.29, k * 0.45, k * o.legW * 0.5], [s * k * 0.27, k * 0.68, k * o.legW * 0.36], [s * k * 0.27, k * 0.8, k * o.legW * 0.42]], 8);
    const lp = () => smooth(ctx, R.outline);
    lp(); ctx.fillStyle = lin(ctx, s * k * 0.12, 0, s * k * 0.42, 0, [[0, mix(fur, "#ffffff", 0.12)], [0.5, fur], [1, mix(fur, "#000000", 0.42)]]); ctx.fill();
    ctx.save(); lp(); ctx.clip();
    furTex(ctx, k, rng, 80, [s > 0 ? 0.12 : -0.42, 0.18, s > 0 ? 0.42 : -0.12, 0.85], () => [0, 1], fur, 0.03);
    if (o.stripes) { ctx.fillStyle = "rgba(22,14,8,0.85)"; for (let i = 0; i < 4; i++) { const y = k * (0.32 + i * 0.12); taper(ctx, [s * k * 0.39, y], [s * k * 0.34, y + k * 0.005], [s * k * 0.3, y + k * 0.015], [s * k * 0.24, y + k * 0.02], k * 0.026, k * 0.004, 8); ctx.fill(); } }
    if (o.spots) { ctx.fillStyle = "rgba(25,16,10,0.75)"; for (let i = 0; i < 9; i++) { circle(ctx, s * k * rand(rng, 0.2, 0.38), k * rand(rng, 0.25, 0.72), k * 0.011); ctx.fill(); } }
    spot(ctx, s * k * 0.26, k * 0.3, k * 0.07, k * 0.1, "#ffffff", 0.12);
    innerShade(ctx, lp, k, 0.4, 4, 0.05);
    ctx.restore();
    lp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
    paw(ctx, k, s * k * 0.27, k * 0.84, k * o.paw, mix(fur, "#ffffff", 0.05), o);
  }
}

// ------------------------------------------------------------------ heads (front view)

function almondEye(ctx, k, x, y, side, col, { w = 0.045, tilt = 0.25, slit = false, round = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-side * tilt);
  const W = k * w, H = round ? W * 0.75 : W * 0.55;
  ctx.beginPath(); ctx.moveTo(-W, 0); ctx.quadraticCurveTo(0, -H * 1.6, W, 0); ctx.quadraticCurveTo(0, H * 1.4, -W, 0); ctx.closePath();
  ctx.fillStyle = "#120c08"; ctx.fill();
  ctx.save(); ctx.clip();
  const ir = H * 1.15;
  const g = ctx.createRadialGradient(-ir * 0.2, -ir * 0.2, ir * 0.1, 0, 0, ir); g.addColorStop(0, mix(col, "#ffffff", 0.35)); g.addColorStop(0.6, col); g.addColorStop(1, mix(col, "#000000", 0.6));
  circle(ctx, 0, 0, ir); ctx.fillStyle = g; ctx.fill();
  if (slit) ell(ctx, 0, 0, ir * 0.22, ir * 0.85); else circle(ctx, 0, 0, ir * 0.42);
  ctx.fillStyle = "#080504"; ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.fillRect(-W, -H * 1.6, W * 2, H * 0.9);
  ctx.restore();
  ctx.strokeStyle = "rgba(10,6,4,0.9)"; ctx.lineWidth = Math.max(0.8, k * 0.007); ctx.beginPath(); ctx.moveTo(-W * 1.1, H * 0.1); ctx.quadraticCurveTo(0, -H * 1.65, W * 1.15, -H * 0.1); ctx.stroke();
  circle(ctx, -ir * 0.35, -ir * 0.35, ir * 0.22); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fill();
  ctx.restore();
}

function nose(ctx, k, x, y, w, col = "#17110e") {
  ctx.beginPath(); ctx.moveTo(x - w, y - w * 0.35); ctx.quadraticCurveTo(x, y - w * 0.65, x + w, y - w * 0.35); ctx.quadraticCurveTo(x + w * 0.9, y + w * 0.3, x, y + w * 0.6); ctx.quadraticCurveTo(x - w * 0.9, y + w * 0.3, x - w, y - w * 0.35); ctx.closePath();
  fillStroke(ctx, lit(ctx, x - w * 0.3, y - w * 0.3, w * 1.2, col, 0.3), "rgba(0,0,0,0.7)", OUT(k) * 0.8);
  for (const s of [-1, 1]) { ell(ctx, x + s * w * 0.42, y + w * 0.05, w * 0.2, w * 0.13, s * 0.6); ctx.fillStyle = "#050302"; ctx.fill(); }
  spot(ctx, x - w * 0.3, y - w * 0.3, w * 0.35, w * 0.15, "#ffffff", 0.5);
}

function earTri(ctx, k, x, y, side, len, wid, fur, inner, tilt = 0.25) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(side * tilt); ctx.scale(side, 1);
  ctx.beginPath(); ctx.moveTo(-wid * 0.5, 0); ctx.quadraticCurveTo(-wid * 0.3, -len * 0.6, wid * 0.08, -len); ctx.quadraticCurveTo(wid * 0.45, -len * 0.5, wid * 0.55, 0); ctx.closePath();
  fillStroke(ctx, lin(ctx, 0, -len, 0, 0, [[0, mix(fur, "#000000", 0.3)], [1, fur]]), INK, OUT(k));
  ctx.beginPath(); ctx.moveTo(-wid * 0.28, -wid * 0.05); ctx.quadraticCurveTo(-wid * 0.15, -len * 0.55, wid * 0.06, -len * 0.82); ctx.quadraticCurveTo(wid * 0.3, -len * 0.45, wid * 0.32, -wid * 0.05); ctx.closePath();
  ctx.fillStyle = inner; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = Math.max(0.5, k * 0.004); for (let i = 0; i < 6; i++) line(ctx, -wid * 0.1 + i * wid * 0.06, -wid * 0.05, wid * 0.0 + i * wid * 0.03, -len * (0.4 + i * 0.05));
  ctx.restore();
}

function wolfHead(ctx, k, L, rng) {
  const fur = L.fur, cream = mix(fur, "#f4ede2", 0.75), dark = mix(fur, "#000000", 0.35);
  for (const s of [-1, 1]) earTri(ctx, k, s * k * 0.2, -k * 0.5, s, k * 0.3, k * 0.17, fur, mix(cream, "#c0a090", 0.3), 0.3);
  // skull with the cheek ruff
  const ruff = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; ruff.push([0.25 + Math.sin(t * Math.PI) * 0.12 + (i % 2) * 0.03, -0.42 + t * 0.48]); }
  const head = S(k, sym([0, -0.56], [[0.15, -0.54], ...ruff, [0.22, 0.1], [0.12, 0.12]], [0, 0.14]));
  furShape(ctx, k, rng, head, fur, { box: [-0.4, -0.56, 0.4, 0.14], dir: (x, y) => [x * 2, 0.6 + y], n: 260, len: 0.035, shadow: true });
  ctx.save(); smooth(ctx, head); ctx.clip();
  spot(ctx, 0, -k * 0.42, k * 0.05, k * 0.14, dark, 0.45); // dark brow stripe
  for (const s of [-1, 1]) { spot(ctx, s * k * 0.12, -k * 0.34, k * 0.05, k * 0.025, cream, 0.8); spot(ctx, s * k * 0.24, -k * 0.08, k * 0.13, k * 0.12, cream, 0.75); }
  spot(ctx, 0, k * 0.08, k * 0.2, k * 0.08, cream, 0.9);
  ctx.restore();
  // muzzle toward you
  const muz = S(k, [[-0.05, -0.3], [0.05, -0.3], [0.1, -0.15], [0.13, -0.02], [0.1, 0.07], [0, 0.1], [-0.1, 0.07], [-0.13, -0.02], [-0.1, -0.15]]);
  furShape(ctx, k, rng, muz, mix(fur, cream, 0.55), { box: [-0.13, -0.3, 0.13, 0.1], dir: () => [0, 1], n: 60, len: 0.02, dark: 0.3 });
  for (const s of [-1, 1]) almondEye(ctx, k, s * k * 0.12, -k * 0.27, s, amber(L), { w: 0.042, tilt: 0.3 });
  nose(ctx, k, 0, -k * 0.035, k * 0.055);
  ctx.strokeStyle = "rgba(15,8,6,0.85)"; ctx.lineWidth = k * 0.008;
  ctx.beginPath(); ctx.moveTo(0, k * 0.0); ctx.lineTo(0, k * 0.04); ctx.quadraticCurveTo(-k * 0.05, k * 0.07, -k * 0.09, k * 0.05); ctx.moveTo(0, k * 0.04); ctx.quadraticCurveTo(k * 0.05, k * 0.07, k * 0.09, k * 0.05); ctx.stroke();
}

function bearHead(ctx, k, L, rng) {
  const fur = L.fur, muzzleCol = mix(fur, "#c8a07a", 0.45);
  for (const s of [-1, 1]) { const x = s * k * 0.25, y = -k * 0.47; circle(ctx, x, y, k * 0.09); fillStroke(ctx, lit(ctx, x, y, k * 0.09, fur, 0.2), INK, OUT(k)); circle(ctx, x + s * k * 0.005, y + k * 0.01, k * 0.05); ctx.fillStyle = mix(fur, "#000000", 0.45); ctx.fill(); }
  const head = S(k, sym([0, -0.55], [[0.2, -0.52], [0.3, -0.4], [0.34, -0.22], [0.32, -0.05], [0.22, 0.06]], [0, 0.1]));
  furShape(ctx, k, rng, head, fur, { box: [-0.35, -0.55, 0.35, 0.1], dir: (x, y) => [x * 1.5, 0.8], n: 260, shadow: true });
  const muz = S(k, [[0, -0.25], [0.1, -0.24], [0.16, -0.14], [0.15, -0.02], [0.08, 0.05], [0, 0.06], [-0.08, 0.05], [-0.15, -0.02], [-0.16, -0.14], [-0.1, -0.24]]);
  furShape(ctx, k, rng, muz, muzzleCol, { box: [-0.16, -0.25, 0.16, 0.06], dir: () => [0, 1], n: 70, len: 0.02, dark: 0.35 });
  for (const s of [-1, 1]) { spot(ctx, s * k * 0.12, -k * 0.31, k * 0.05, k * 0.035, "#000000", 0.35); almondEye(ctx, k, s * k * 0.12, -k * 0.3, s, amber(L, "#5a3a1a"), { w: 0.026, tilt: 0.1, round: true }); }
  nose(ctx, k, 0, -k * 0.16, k * 0.065);
  ctx.strokeStyle = "rgba(15,8,6,0.85)"; ctx.lineWidth = k * 0.009; ctx.beginPath(); ctx.moveTo(0, -k * 0.11); ctx.lineTo(0, -k * 0.05); ctx.quadraticCurveTo(-k * 0.06, -k * 0.01, -k * 0.1, -k * 0.03); ctx.moveTo(0, -k * 0.05); ctx.quadraticCurveTo(k * 0.06, -k * 0.01, k * 0.1, -k * 0.03); ctx.stroke();
}

function ratHead(ctx, k, L, rng) {
  const fur = L.fur;
  for (const s of [-1, 1]) { const x = s * k * 0.28, y = -k * 0.44; ell(ctx, x, y, k * 0.14, k * 0.13); fillStroke(ctx, lit(ctx, x, y, k * 0.14, "#c9a09c", 0.2), INK, OUT(k)); ell(ctx, x + s * k * 0.01, y + k * 0.01, k * 0.09, k * 0.085); ctx.fillStyle = lin(ctx, x, y - k * 0.08, x, y + k * 0.08, [[0, "#b07a78"], [1, "#e8b0ac"]]); ctx.fill(); }
  const head = S(k, sym([0, -0.5], [[0.16, -0.47], [0.24, -0.34], [0.25, -0.2], [0.17, -0.05], [0.07, 0.04]], [0, 0.07]));
  furShape(ctx, k, rng, head, fur, { box: [-0.25, -0.5, 0.25, 0.07], dir: (x) => [x * 1.4, 1], n: 200, len: 0.025, shadow: true });
  ctx.save(); smooth(ctx, head); ctx.clip(); spot(ctx, 0, -k * 0.02, k * 0.1, k * 0.08, mix(fur, "#e8e0d8", 0.6), 0.7); ctx.restore();
  for (const s of [-1, 1]) { circle(ctx, s * k * 0.11, -k * 0.27, k * 0.03); fillStroke(ctx, lit(ctx, s * k * 0.105, -k * 0.28, k * 0.03, "#1a0a0a", 0.4), "rgba(0,0,0,0.8)", OUT(k) * 0.6); circle(ctx, s * k * 0.1, -k * 0.285, k * 0.009); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-k * 0.03, k * 0.03); ctx.lineTo(k * 0.03, k * 0.03); ctx.lineTo(0, k * 0.065); ctx.closePath(); fillStroke(ctx, "#d98a88", INK, OUT(k) * 0.6);
  for (const s of [-1, 1]) { ctx.fillStyle = "#e8d080"; ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.5; ctx.beginPath(); ctx.rect(s * k * 0.012 - k * 0.011, k * 0.075, k * 0.022, k * 0.04); ctx.fill(); ctx.stroke(); }
  ctx.strokeStyle = "rgba(250,245,235,0.8)"; ctx.lineWidth = Math.max(0.6, k * 0.004);
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(s * k * 0.05, k * 0.02); ctx.quadraticCurveTo(s * k * 0.25, k * (0.0 + i * 0.04), s * k * 0.45, k * (-0.02 + i * 0.08)); ctx.stroke(); }
}

function boarHead(ctx, k, L, rng) {
  const fur = L.fur;
  for (const s of [-1, 1]) earTri(ctx, k, s * k * 0.21, -k * 0.47, s, k * 0.16, k * 0.13, fur, mix(fur, "#c08080", 0.4), 0.7);
  const head = S(k, sym([0, -0.52], [[0.2, -0.5], [0.29, -0.36], [0.3, -0.18], [0.22, -0.02], [0.14, 0.06]], [0, 0.08]));
  furShape(ctx, k, rng, head, fur, { box: [-0.3, -0.52, 0.3, 0.08], dir: (x) => [x, 1], n: 260, len: 0.03, shadow: true });
  ctx.lineCap = "round"; for (let i = 0; i < 30; i++) { const x = rand(rng, -0.1, 0.1) * k; ctx.strokeStyle = rgba(mix(fur, "#000000", 0.6), 0.9); ctx.lineWidth = k * 0.008; line(ctx, x, -k * 0.48, x * 1.3 + rand(rng, -0.02, 0.02) * k, -k * rand(rng, 0.58, 0.64)); }
  for (const s of [-1, 1]) almondEye(ctx, k, s * k * 0.13, -k * 0.27, s, amber(L, "#4a2a1a"), { w: 0.025, tilt: 0.2 });
  ell(ctx, 0, k * 0.02, k * 0.13, k * 0.085); fillStroke(ctx, lit(ctx, -k * 0.03, 0, k * 0.13, "#c08a82", 0.25), INK, OUT(k));
  for (const s of [-1, 1]) { ell(ctx, s * k * 0.045, k * 0.025, k * 0.022, k * 0.032, s * 0.3); ctx.fillStyle = "#3a1814"; ctx.fill(); }
  for (const s of [-1, 1]) { taper(ctx, [s * k * 0.12, k * 0.08], [s * k * 0.2, k * 0.07], [s * k * 0.24, -k * 0.0], [s * k * 0.22, -k * 0.1], k * 0.035, k * 0.005, 10); ctx.fillStyle = lin(ctx, 0, k * 0.08, 0, -k * 0.1, [[0, "#c8bc9e"], [1, "#fbf6ea"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke(); }
}

// ------------------------------------------------------------------ apes, sitting on their knuckles

function apePortrait(ctx, k, L, rng) {
  const fur = L.fur, skin = "#3e3430";
  // shoulders and arms
  const body = S(k, [[-0.18, -0.08], [0.18, -0.08], [0.5, 0.0], [0.72, 0.2], [0.8, 0.6], [0.75, 1.0], [-0.75, 1.0], [-0.8, 0.6], [-0.72, 0.2], [-0.5, 0.0]]);
  furShape(ctx, k, rng, body, mix(fur, "#000000", 0.15), { box: [-0.8, -0.1, 0.8, 1], dir: (x, y) => [x * 0.5, 1], n: 300, len: 0.04, shadow: true });
  ctx.save(); smooth(ctx, body); ctx.clip(); const cp = S(k, [[-0.25, 0.2], [0.25, 0.2], [0.3, 0.55], [0.15, 0.85], [-0.15, 0.85], [-0.3, 0.55]]); smooth(ctx, cp); ctx.fillStyle = lit(ctx, 0, k * 0.4, k * 0.4, skin, 0.15); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = k * 0.01; line(ctx, 0, k * 0.3, 0, k * 0.7); ctx.restore();
  for (const s of [-1, 1]) {
    const R = ribbon([[s * k * 0.55, k * 0.15, k * 0.13], [s * k * 0.6, k * 0.5, k * 0.11], [s * k * 0.55, k * 0.8, k * 0.09]], 8);
    furShape(ctx, k, rng, R.outline, fur, { box: [s > 0 ? 0.4 : -0.75, 0.1, s > 0 ? 0.75 : -0.4, 0.85], dir: () => [0, 1], n: 90, len: 0.04 });
    // knuckles on the ground
    ell(ctx, s * k * 0.55, k * 0.86, k * 0.1, k * 0.065); fillStroke(ctx, lit(ctx, s * k * 0.53, k * 0.84, k * 0.1, skin, 0.25), INK, OUT(k));
    for (let i = 0; i < 4; i++) { ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = k * 0.006; ctx.beginPath(); ctx.arc(s * k * 0.55 + (i - 1.5) * k * 0.045, k * 0.88, k * 0.022, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  }
  // head: crest, brow ridge, bare face
  for (const s of [-1, 1]) { ell(ctx, s * k * 0.22, -k * 0.28, k * 0.035, k * 0.05); fillStroke(ctx, skin, INK, OUT(k)); }
  const head = S(k, sym([0, -0.64], [[0.12, -0.6], [0.2, -0.48], [0.23, -0.32], [0.22, -0.18], [0.14, -0.05]], [0, 0.0]));
  furShape(ctx, k, rng, head, fur, { box: [-0.23, -0.64, 0.23, 0], dir: (x, y) => [x, 1], n: 160, len: 0.03, shadow: true });
  const face = S(k, sym([0, -0.4], [[0.16, -0.4], [0.18, -0.3], [0.17, -0.15], [0.12, -0.02]], [0, 0.03]));
  smooth(ctx, face); ctx.fillStyle = lit(ctx, -k * 0.03, -k * 0.25, k * 0.25, skin, 0.25); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  ctx.save(); smooth(ctx, face); ctx.clip();
  ctx.fillStyle = lin(ctx, 0, -k * 0.4, 0, -k * 0.3, [[0, mix(skin, "#000000", 0.4)], [1, skin]]); ctx.fillRect(-k * 0.2, -k * 0.42, k * 0.4, k * 0.1);
  ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = k * 0.005; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-k * 0.1, -k * (0.2 - i * 0.03)); ctx.quadraticCurveTo(0, -k * (0.18 - i * 0.03), k * 0.1, -k * (0.2 - i * 0.03)); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = mix(skin, "#000000", 0.4); ctx.lineWidth = k * 0.03; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-k * 0.16, -k * 0.34); ctx.quadraticCurveTo(0, -k * 0.38, k * 0.16, -k * 0.34); ctx.stroke();
  for (const s of [-1, 1]) almondEye(ctx, k, s * k * 0.075, -k * 0.3, s, amber(L, "#5a3a20"), { w: 0.026, tilt: 0, round: true });
  for (const s of [-1, 1]) { ell(ctx, s * k * 0.03, -k * 0.14, k * 0.025, k * 0.018, s * 0.4); ctx.fillStyle = "#0c0806"; ctx.fill(); }
  ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = k * 0.008; ctx.beginPath(); ctx.moveTo(-k * 0.08, -k * 0.06); ctx.quadraticCurveTo(0, -k * 0.04, k * 0.08, -k * 0.06); ctx.stroke();
}

// ------------------------------------------------------------------ horses and deer, in profile

function hoofedPortrait(ctx, k, L, rng, deer) {
  const fur = L.fur, dark = mix(fur, "#000000", 0.5);
  // neck and shoulder sweep down and back to the right
  const neck = S(k, [[-0.05, -0.55], [0.25, -0.5], [0.52, -0.2], [0.75, 0.2], [0.95, 0.55], [0.95, 1.0], [0.1, 1.0], [0.08, 0.55], [-0.02, 0.2], [-0.12, 0.0]]);
  furShape(ctx, k, rng, neck, fur, { box: [-0.1, -0.55, 0.95, 1], dir: () => [0.4, 1], n: 220, len: 0.03, shadow: true, light: [0.1, -0.3] });
  ctx.save(); smooth(ctx, neck); ctx.clip();
  spot(ctx, k * 0.45, k * 0.75, k * 0.35, k * 0.25, "#ffffff", 0.12); // shoulder muscle
  ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.moveTo(k * 0.1, k * 0.0); ctx.quadraticCurveTo(k * 0.25, k * 0.35, k * 0.3, k * 0.75); ctx.stroke();
  if (deer) spot(ctx, k * 0.0, k * 0.1, k * 0.14, k * 0.1, "#f4efe6", 0.85);
  ctx.restore();
  if (!deer) { // mane along the crest, falling to the right
    const crest = S(k, [[-0.04, -0.6], [0.12, -0.56], [0.3, -0.42], [0.48, -0.2], [0.62, 0.02], [0.7, 0.1], [0.62, 0.12], [0.45, -0.02], [0.32, -0.2], [0.18, -0.38], [0.04, -0.5]]);
    smooth(ctx, crest); ctx.fillStyle = lin(ctx, 0, -k * 0.6, k * 0.6, k * 0.1, [[0, mix(dark, "#ffffff", 0.12)], [1, mix(dark, "#000000", 0.3)]]); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
    ctx.lineCap = "round";
    for (let i = 0; i < 70; i++) {
      const t = rng(), x = -0.02 + t * 0.6, y = -0.56 + t * 0.62 - t * t * 0.1;
      const L1 = rand(rng, 0.08, 0.16);
      ctx.strokeStyle = rng() < 0.3 ? rgba(mix(dark, "#ffffff", 0.3), 0.85) : dark; ctx.lineWidth = k * rand(rng, 0.008, 0.016);
      ctx.beginPath(); ctx.moveTo(x * k, y * k); ctx.quadraticCurveTo((x + L1 * 0.6) * k, (y + L1 * 0.2) * k, (x + L1 * 0.9) * k, (y + L1 * 0.8) * k); ctx.stroke();
    }
  }
  // the head, facing left: forehead, long face, soft muzzle, round jowl
  const head = deer
    ? S(k, [[0.0, -0.58], [-0.14, -0.55], [-0.32, -0.42], [-0.5, -0.25], [-0.58, -0.17], [-0.6, -0.1], [-0.55, -0.05], [-0.45, -0.04], [-0.3, -0.06], [-0.1, -0.02], [0.05, -0.15], [0.08, -0.4]])
    : S(k, [[0.02, -0.62], [-0.15, -0.56], [-0.32, -0.42], [-0.5, -0.2], [-0.6, -0.06], [-0.62, 0.04], [-0.56, 0.1], [-0.45, 0.1], [-0.32, 0.04], [-0.14, 0.04], [0.04, -0.12], [0.1, -0.42]]);
  shadowOn(ctx, k, 0.5); smooth(ctx, head); ctx.fillStyle = fur; ctx.fill(); shadowOff(ctx);
  smooth(ctx, head); ctx.fillStyle = lit(ctx, -k * 0.2, -k * 0.45, k * 0.6, fur, 0.2); ctx.fill();
  ctx.save(); smooth(ctx, head); ctx.clip();
  furTex(ctx, k, rng, 160, [-0.62, -0.62, 0.1, 0.1], (x, y) => [-1, 0.5], fur, 0.02);
  spot(ctx, -k * 0.05, -k * 0.2, k * 0.13, k * 0.11, "#ffffff", 0.16); // jowl
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = k * 0.01; ctx.beginPath(); ctx.arc(-k * 0.05, -k * 0.2, k * 0.12, Math.PI * 0.2, Math.PI * 1.1); ctx.stroke();
  if (!deer && L.fur !== "#e8e8ec") { ctx.fillStyle = "rgba(245,240,232,0.92)"; ctx.beginPath(); ctx.moveTo(-k * 0.2, -k * 0.5); ctx.quadraticCurveTo(-k * 0.4, -k * 0.35, -k * 0.56, -k * 0.08); ctx.lineTo(-k * 0.5, -k * 0.1); ctx.quadraticCurveTo(-k * 0.36, -k * 0.33, -k * 0.15, -k * 0.47); ctx.closePath(); ctx.fill(); }
  spot(ctx, -k * 0.56, deer ? -k * 0.12 : 0, k * 0.09, k * 0.07, deer ? "#1a1410" : mix(fur, "#000000", 0.5), deer ? 0.9 : 0.6);
  innerShade(ctx, () => smooth(ctx, head), k, 0.4, 5, 0.07);
  ctx.restore();
  smooth(ctx, head); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // nostril, mouth, eye with its brow bone
  ell(ctx, -k * 0.55, deer ? -k * 0.13 : -k * 0.02, k * 0.025, k * 0.015, -0.6); ctx.fillStyle = "#0c0806"; ctx.fill();
  ctx.strokeStyle = "rgba(10,6,4,0.7)"; ctx.lineWidth = k * 0.007; ctx.beginPath(); ctx.moveTo(-k * 0.6, deer ? -k * 0.07 : k * 0.05); ctx.quadraticCurveTo(-k * 0.52, deer ? -k * 0.06 : k * 0.07, -k * 0.47, deer ? -k * 0.07 : k * 0.06); ctx.stroke();
  const ex = deer ? -k * 0.16 : -k * 0.15, ey = deer ? -k * 0.4 : -k * 0.4;
  spot(ctx, ex, ey - k * 0.02, k * 0.06, k * 0.04, "#000000", 0.25);
  ell(ctx, ex, ey, k * 0.035, k * 0.026, -0.3); ctx.fillStyle = "#0c0806"; ctx.fill();
  circle(ctx, ex - k * 0.012, ey - k * 0.008, k * 0.008); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = k * 0.007; ctx.beginPath(); ctx.moveTo(ex - k * 0.05, ey - k * 0.04); ctx.quadraticCurveTo(ex, ey - k * 0.065, ex + k * 0.05, ey - k * 0.035); ctx.stroke();
  // ears (and antlers)
  for (const [dx, back] of [[0.02, true], [-0.05, false]]) {
    ctx.save(); ctx.translate(k * dx, -k * 0.58); ctx.rotate(deer ? (back ? 0.9 : 0.5) : (back ? 0.35 : 0.1));
    const len = k * (deer ? 0.2 : 0.17), wid = k * (deer ? 0.1 : 0.06);
    ctx.beginPath(); ctx.moveTo(-wid * 0.5, 0); ctx.quadraticCurveTo(-wid * 0.6, -len * 0.6, 0, -len); ctx.quadraticCurveTo(wid * 0.7, -len * 0.5, wid * 0.5, 0); ctx.closePath();
    fillStroke(ctx, lin(ctx, 0, -len, 0, 0, [[0, mix(fur, back ? "#000000" : "#ffffff", 0.15)], [1, fur]]), INK, OUT(k));
    ctx.beginPath(); ctx.moveTo(-wid * 0.2, -len * 0.1); ctx.quadraticCurveTo(-wid * 0.25, -len * 0.55, 0, -len * 0.82); ctx.quadraticCurveTo(wid * 0.3, -len * 0.5, wid * 0.22, -len * 0.1); ctx.closePath(); ctx.fillStyle = rgba(mix(fur, "#000000", 0.45), 0.6); ctx.fill();
    ctx.restore();
  }
  if (deer) {
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const [bx, dir, sc] of [[0.04, 1, 1], [-0.06, -1, 0.92]]) for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? lin(ctx, 0, -k * 0.6, 0, -k * 1.0, [[0, "#6a4a2e"], [1, "#d8c4a0"]]) : INK; ctx.lineWidth = k * (pass ? 0.026 : 0.04);
      const P = (x, y) => [(bx + x * dir * sc) * k, (-0.6 - y * sc) * k];
      const beam = [P(0, 0), P(0.06, 0.12), P(0.08, 0.26), P(0.16, 0.36), P(0.26, 0.4)];
      smooth(ctx, beam, false); ctx.stroke();
      ctx.lineWidth = k * (pass ? 0.018 : 0.03);
      for (const [i, q] of [[1, P(-0.06, 0.2)], [2, P(-0.02, 0.38)], [3, P(0.12, 0.5)], [3, P(0.24, 0.52)]]) line(ctx, beam[i][0], beam[i][1], q[0], q[1]);
    }
  } else { // forelock
    ctx.lineCap = "round";
    for (let i = 0; i < 12; i++) { ctx.strokeStyle = i % 3 ? dark : rgba(mix(dark, "#ffffff", 0.3), 0.85); ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.moveTo(-k * 0.02 + i * k * 0.004, -k * 0.6); ctx.quadraticCurveTo(-k * 0.1, -k * 0.55, -k * (0.12 + rand(rng, 0, 0.06)), -k * rand(rng, 0.44, 0.5)); ctx.stroke(); }
  }
}

// ------------------------------------------------------------------ cats

function catPortrait(ctx, k, L, rng) {
  lyingBody(ctx, k, rng, { fur: L.fur, chest: "#f1e9dc", legW: 0.2, paw: 0.12, stripes: L.pattern === "stripes", spots: L.pattern === "spots" });
  ctx.save(); ctx.translate(0, -k * 0.22); ctx.scale(0.82, 0.82); ctx.translate(0, k * 0.02);
  catHead(ctx, k, L, rng);
  ctx.restore();
}

export function portraitAnimal(ctx, k, L, rng) {
  const t = L.beastType, g = mulberry32((rng() * 1e9) | 0);
  switch (t) {
    case "cat": return catPortrait(ctx, k, L, g);
    case "ape": return apePortrait(ctx, k, L, g);
    case "horse": return hoofedPortrait(ctx, k, L, g, false);
    case "deer": return hoofedPortrait(ctx, k, L, g, true);
    case "bear": lyingBody(ctx, k, g, { fur: L.fur, chest: mix(L.fur, "#000000", 0.08), legW: 0.24, paw: 0.14, claws: true }); return bearHead(ctx, k, L, g);
    case "rat": lyingBody(ctx, k, g, { fur: L.fur, chest: mix(L.fur, "#e0d8d0", 0.45), legW: 0.13, paw: 0.08, pink: true }); return ratHead(ctx, k, L, g);
    case "boar": lyingBody(ctx, k, g, { fur: L.fur, legW: 0.15, paw: 0.08, hoof: true }); return boarHead(ctx, k, L, g);
    default: lyingBody(ctx, k, g, { fur: L.fur, chest: mix(L.fur, "#f4ede2", 0.7), legW: 0.18, paw: 0.11 }); return wolfHead(ctx, k, L, g);
  }
}

// ------------------------------------------------------------------ birds, perched

export function portraitBird(ctx, k, L, rng0) {
  const rng = mulberry32((rng0() * 1e9) | 0);
  const F = L.feathers, headCol = F === "#6a4a2a" || F === "#2a2a2f" ? "#f0ebe0" : mix(F, "#ffffff", 0.2);
  // branch
  ctx.save(); ctx.rotate(-0.08);
  ctx.beginPath(); ctx.rect(-k * 1.1, k * 0.7, k * 2.2, k * 0.12); ctx.fillStyle = lin(ctx, 0, k * 0.7, 0, k * 0.82, [[0, "#8a6a48"], [1, "#3e2a1a"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  ctx.restore();
  // body with folded wings layered in feathers
  const body = S(k, [[0, -0.2], [0.26, -0.12], [0.36, 0.15], [0.32, 0.5], [0.18, 0.8], [0, 0.85], [-0.18, 0.8], [-0.32, 0.5], [-0.36, 0.15], [-0.26, -0.12]]);
  shadowOn(ctx, k, 0.8); smooth(ctx, body); ctx.fillStyle = F; ctx.fill(); shadowOff(ctx);
  smooth(ctx, body); ctx.fillStyle = lit(ctx, -k * 0.1, 0, k * 0.6, F, 0.2); ctx.fill();
  ctx.save(); smooth(ctx, body); ctx.clip();
  for (let row = 0; row < 9; row++) for (let i = -4; i <= 4; i++) { // breast feathers, scalloped
    const x = (i + (row % 2) * 0.5) * k * 0.08, y = -k * 0.08 + row * k * 0.08;
    ctx.beginPath(); ctx.arc(x, y, k * 0.05, 0.15, Math.PI - 0.15); ctx.strokeStyle = rgba(mix(F, "#000000", 0.5), 0.45); ctx.lineWidth = k * 0.006; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - k * 0.008, k * 0.045, 0.4, Math.PI - 0.4); ctx.strokeStyle = rgba(mix(F, "#ffffff", 0.5), 0.2); ctx.stroke();
  }
  innerShade(ctx, () => smooth(ctx, body), k, 0.4, 5, 0.08);
  ctx.restore();
  for (const s of [-1, 1]) { // wings folded along the sides
    const wing = S(k, [[s * 0.2, -0.12], [s * 0.4, -0.05], [s * 0.46, 0.3], [s * 0.4, 0.7], [s * 0.3, 1.0], [s * 0.24, 0.6], [s * 0.2, 0.2]]);
    smooth(ctx, wing); ctx.fillStyle = lin(ctx, s * k * 0.2, 0, s * k * 0.46, 0, [[0, mix(F, "#000000", 0.1)], [1, mix(F, "#000000", 0.45)]]); ctx.fill();
    ctx.save(); smooth(ctx, wing); ctx.clip();
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const y = k * (0.0 + i * 0.15 + r * 0.06), x = s * k * (0.25 + r * 0.05); ctx.beginPath(); ctx.ellipse(x, y, k * 0.05, k * 0.11, s * 0.15, 0, TAU); ctx.fillStyle = shade(F, -0.1 - r * 0.06 + (i % 2) * 0.05); ctx.fill(); ctx.strokeStyle = rgba(mix(F, "#000000", 0.6), 0.5); ctx.lineWidth = k * 0.005; ctx.stroke(); }
    ctx.restore();
    smooth(ctx, wing); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  }
  // talons gripping the branch
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = s * k * 0.12 + (i - 1) * k * 0.045, y = k * 0.72;
    ctx.strokeStyle = INK; ctx.lineWidth = k * 0.03; ctx.lineCap = "round"; line(ctx, s * k * 0.12, k * 0.62, x, y);
    ctx.strokeStyle = "#e0b040"; ctx.lineWidth = k * 0.02; line(ctx, s * k * 0.12, k * 0.62, x, y);
    ctx.fillStyle = "#1a1612"; ctx.beginPath(); ctx.moveTo(x - k * 0.012, y); ctx.quadraticCurveTo(x, y + k * 0.05, x + k * 0.015, y + k * 0.06); ctx.lineTo(x + k * 0.012, y); ctx.fill();
  }
  // head turned a little, hooked beak
  const head = S(k, [[0.02, -0.66], [0.18, -0.6], [0.24, -0.42], [0.2, -0.22], [0.1, -0.12], [-0.08, -0.12], [-0.2, -0.22], [-0.24, -0.42], [-0.16, -0.6]]);
  furShape(ctx, k, rng, head, headCol, { box: [-0.24, -0.66, 0.24, -0.12], dir: (x, y) => [x, 1], n: 120, len: 0.02, shadow: true });
  ctx.save(); ctx.translate(-k * 0.03, -k * 0.36);
  ctx.beginPath(); ctx.moveTo(-k * 0.1, -k * 0.02); ctx.quadraticCurveTo(-k * 0.02, -k * 0.08, k * 0.08, -k * 0.03); ctx.quadraticCurveTo(k * 0.07, k * 0.08, -k * 0.02, k * 0.16); ctx.quadraticCurveTo(-k * 0.05, k * 0.1, -k * 0.06, k * 0.06); ctx.quadraticCurveTo(-k * 0.1, k * 0.04, -k * 0.1, -k * 0.02); ctx.closePath();
  fillStroke(ctx, lin(ctx, -k * 0.1, -k * 0.05, k * 0.08, k * 0.12, [[0, mix(L.beak, "#ffffff", 0.3)], [1, mix(L.beak, "#000000", 0.35)]]), INK, OUT(k));
  ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = k * 0.006; ctx.beginPath(); ctx.moveTo(-k * 0.06, k * 0.05); ctx.quadraticCurveTo(k * 0.0, k * 0.06, k * 0.06, k * 0.03); ctx.stroke();
  ctx.restore();
  for (const s of [-1, 1]) { const x = s * k * 0.13, y = -k * 0.45; spot(ctx, x, y - k * 0.02, k * 0.06, k * 0.03, "#000000", 0.35); almondEye(ctx, k, x, y, s, L.eyes === "#4a7bb7" ? "#e0a030" : L.eyes, { w: 0.032, tilt: -0.1, round: true }); }
}

// ------------------------------------------------------------------ serpents, rising from coils

export function portraitSerpent(ctx, k, L, rng0) {
  const rng = mulberry32((rng0() * 1e9) | 0);
  const Sc = L.scales, belly = mix(Sc, "#e8dcb0", 0.55);
  const coil = (cx, cy, rx, ry, w) => {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx + w / 2, ry + w / 2, 0, 0, TAU); ctx.ellipse(cx, cy, Math.max(1, rx - w / 2), Math.max(1, ry - w / 2), 0, 0, TAU, true);
    ctx.fillStyle = lin(ctx, 0, cy - ry - w, 0, cy + ry + w, [[0, mix(Sc, "#ffffff", 0.15)], [0.5, Sc], [1, mix(Sc, "#000000", 0.45)]]); ctx.fill("evenodd");
    ctx.save(); ctx.clip("evenodd");
    ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = Math.max(0.5, k * 0.004);
    for (let a = 0; a < TAU; a += 0.09) { const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; ctx.beginPath(); ctx.arc(x, y, w * 0.18, 0, TAU); ctx.stroke(); }
    if (L.pattern !== "plain") { ctx.fillStyle = "rgba(20,15,10,0.45)"; for (let a = 0; a < TAU; a += 0.45) { ell(ctx, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, w * 0.35, w * 0.25, a); ctx.fill(); } }
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.beginPath(); ctx.ellipse(cx, cy, rx + w / 2, ry + w / 2, 0, 0, TAU); ctx.stroke();
  };
  shadowOn(ctx, k, 1); coil(0, k * 0.72, k * 0.62, k * 0.2, k * 0.2); shadowOff(ctx);
  coil(0, k * 0.55, k * 0.46, k * 0.15, k * 0.18);
  // the neck rising in an S to the head, pale belly scales up the front
  const R = ribbon([[k * 0.3, k * 0.5, k * 0.1], [k * 0.28, k * 0.2, k * 0.095], [k * 0.05, k * 0.0, k * 0.09], [-k * 0.08, -k * 0.2, k * 0.085], [-k * 0.02, -k * 0.38, k * 0.08]], 8);
  const np = () => smooth(ctx, R.outline);
  shadowOn(ctx, k, 0.6); np(); ctx.fillStyle = Sc; ctx.fill(); shadowOff(ctx);
  np(); ctx.fillStyle = lit(ctx, 0, 0, k * 0.5, Sc, 0.2); ctx.fill();
  ctx.save(); np(); ctx.clip();
  for (let i = 2; i < R.S.length - 1; i += 2) { const s = R.S[i]; ell(ctx, s.x + s.nx * s.w * 0.25, s.y + s.ny * s.w * 0.25, s.w * 0.6, k * 0.02, Math.atan2(s.ny, s.nx)); ctx.fillStyle = belly; ctx.fill(); ctx.strokeStyle = rgba(mix(belly, "#000000", 0.5), 0.6); ctx.lineWidth = k * 0.004; ctx.stroke(); }
  innerShade(ctx, np, k, 0.45, 5, 0.06);
  ctx.restore();
  np(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // head: a broad wedge seen from the front, eyes on the sides, tongue flicking
  const head = S(k, sym([0, -0.62], [[0.12, -0.6], [0.2, -0.5], [0.21, -0.38], [0.14, -0.28], [0.06, -0.24]], [0, -0.23]));
  shadowOn(ctx, k, 0.5); smooth(ctx, head); ctx.fillStyle = Sc; ctx.fill(); shadowOff(ctx);
  smooth(ctx, head); ctx.fillStyle = lit(ctx, -k * 0.05, -k * 0.5, k * 0.3, Sc, 0.25); ctx.fill();
  ctx.save(); smooth(ctx, head); ctx.clip();
  ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = k * 0.005;
  for (const [x, y, w, h] of [[0, -0.55, 0.06, 0.05], [-0.08, -0.53, 0.05, 0.05], [0.08, -0.53, 0.05, 0.05], [0, -0.48, 0.05, 0.04], [-0.06, -0.45, 0.04, 0.04], [0.06, -0.45, 0.04, 0.04]]) { ell(ctx, x * k, y * k, w * k, h * k); ctx.stroke(); }
  innerShade(ctx, () => smooth(ctx, head), k, 0.4, 4, 0.05);
  ctx.restore();
  smooth(ctx, head); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  for (const s of [-1, 1]) almondEye(ctx, k, s * k * 0.15, -k * 0.45, s, L.eyes === "#4a7bb7" ? "#d0c030" : L.eyes, { w: 0.035, tilt: 0.4, slit: true, round: true });
  for (const s of [-1, 1]) { circle(ctx, s * k * 0.035, -k * 0.27, k * 0.008); ctx.fillStyle = "#0c0806"; ctx.fill(); }
  ctx.strokeStyle = "#c0303a"; ctx.lineWidth = k * 0.012; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -k * 0.235); ctx.quadraticCurveTo(k * 0.01, -k * 0.18, 0, -k * 0.13); ctx.stroke();
  line(ctx, 0, -k * 0.13, -k * 0.025, -k * 0.09); line(ctx, 0, -k * 0.13, k * 0.025, -k * 0.09);
}

// ------------------------------------------------------------------ dragons: crouched, facing you, wings raised

export function portraitDragon(ctx, k, L, rng0) {
  const rng = mulberry32((rng0() * 1e9) | 0);
  const Sc = L.scales, W = L.wings, belly = L.belly, horn = L.hornColor;
  const dk = mix(Sc, "#000000", 0.4);
  const scaleTex = (pathFn, box, a = 0.22, st = 0.04) => { ctx.save(); pathFn(); ctx.clip(); ctx.strokeStyle = `rgba(0,0,0,${a})`; ctx.lineWidth = Math.max(0.5, k * 0.0045); for (let y = box[1]; y < box[3]; y += st) for (let x = box[0]; x < box[2]; x += st * 1.25) { ctx.beginPath(); ctx.arc((x + ((Math.round(y / st)) % 2) * st * 0.62) * k, y * k, k * st * 0.62, 0.15, Math.PI - 0.15); ctx.stroke(); } ctx.restore(); };
  const shaded = (pts, col, light, box, st) => {
    const p = () => smooth(ctx, pts);
    shadowOn(ctx, k, 0.7); p(); ctx.fillStyle = col; ctx.fill(); shadowOff(ctx);
    p(); ctx.fillStyle = lit(ctx, light[0] * k, light[1] * k, k * 0.6, col, 0.22); ctx.fill();
    if (box) scaleTex(p, box, 0.22, st);
    ctx.save(); p(); ctx.clip(); innerShade(ctx, p, k, 0.5, 5, 0.08); ctx.restore();
    p(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
    return p;
  };
  const bone = (p0, c, p1, w0, w1) => {
    const R = ribbon([[p0[0], p0[1], w0], [(p0[0] + 2 * c[0] + p1[0]) / 4, (p0[1] + 2 * c[1] + p1[1]) / 4, (w0 + w1) / 2], [p1[0], p1[1], w1]], 8);
    smooth(ctx, R.outline); ctx.fillStyle = lin(ctx, p0[0], p0[1], p1[0], p1[1], [[0, Sc], [1, dk]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
  };

  // wings raised behind the shoulders, membrane in panels between curving fingers
  for (const s of [-1, 1]) {
    const P = (x, y) => [s * k * x, k * y];
    const sh = P(0.3, 0.12), wr = P(0.6, -0.58);
    const tips = [P(0.66, -0.98), P(0.98, -0.62), P(1.02, -0.15), P(0.92, 0.3)];
    const bends = [P(0.62, -0.8), P(0.82, -0.68), P(0.86, -0.38), P(0.8, -0.05)];
    const root = P(0.42, 0.42);
    const panels = [];
    for (let i = 0; i < tips.length; i++) {
      const a0 = tips[i], a1 = i + 1 < tips.length ? tips[i + 1] : root, last = i + 1 >= tips.length;
      const sag = [(a0[0] + a1[0]) / 2 + (wr[0] - (a0[0] + a1[0]) / 2) * 0.2, (a0[1] + a1[1]) / 2 + (wr[1] - (a0[1] + a1[1]) / 2) * 0.2];
      panels.push(() => {
        ctx.beginPath(); ctx.moveTo(...wr); ctx.quadraticCurveTo(...bends[i], ...a0); ctx.quadraticCurveTo(...sag, ...a1);
        if (last) { ctx.lineTo(...sh); ctx.closePath(); } else { ctx.quadraticCurveTo(...bends[i + 1], ...wr); ctx.closePath(); }
      });
    }
    shadowOn(ctx, k, 1); ctx.fillStyle = W; for (const f of panels) { f(); ctx.fill(); } shadowOff(ctx);
    panels.forEach((f) => {
      f(); const g = ctx.createRadialGradient(wr[0], wr[1], k * 0.05, wr[0], wr[1], k * 0.75);
      g.addColorStop(0, mix(W, "#000000", 0.4)); g.addColorStop(0.5, W); g.addColorStop(1, mix(W, "#ffffff", 0.15)); ctx.fillStyle = g; ctx.fill();
      ctx.save(); f(); ctx.clip(); innerShade(ctx, f, k, 0.3, 3, 0.05); ctx.restore();
      f(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.9; ctx.stroke();
    });
    bone(sh, [(sh[0] + wr[0]) / 2 + s * k * 0.08, (sh[1] + wr[1]) / 2], wr, k * 0.05, k * 0.03);
    tips.forEach((t, i) => bone(wr, bends[i], t, k * 0.022, k * 0.006));
    circle(ctx, wr[0], wr[1], k * 0.03); fillStroke(ctx, lit(ctx, wr[0], wr[1], k * 0.03, Sc, 0.4), INK, OUT(k) * 0.7);
    taper(ctx, wr, P(0.57, -0.66), P(0.55, -0.72), P(0.5, -0.76), k * 0.03, k * 0.004, 8); fillStroke(ctx, horn, INK, OUT(k) * 0.6);
  }
  // body: chest and shoulders, belly plates down the middle
  const body = S(k, [[-0.2, -0.05], [0.2, -0.05], [0.4, 0.15], [0.5, 0.45], [0.52, 1.05], [-0.52, 1.05], [-0.5, 0.45], [-0.4, 0.15]]);
  shaded(body, Sc, [-0.1, 0.2], [-0.55, -0.05, 0.55, 1.05], 0.04);
  ctx.save(); smooth(ctx, body); ctx.clip();
  for (let i = 0; i < 9; i++) { const y = k * (0.05 + i * 0.1), w = k * (0.17 - Math.abs(i - 3) * 0.006); ctx.beginPath(); ctx.moveTo(-w, y); ctx.quadraticCurveTo(0, y + k * 0.035, w, y); ctx.lineTo(w * 0.95, y + k * 0.085); ctx.quadraticCurveTo(0, y + k * 0.12, -w * 0.95, y + k * 0.085); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, y, 0, y + k * 0.1, [[0, mix(belly, "#ffffff", 0.2)], [1, mix(belly, "#000000", 0.3)]]); ctx.fill(); ctx.strokeStyle = rgba(mix(belly, "#000000", 0.6), 0.7); ctx.lineWidth = OUT(k) * 0.6; ctx.stroke(); }
  ctx.restore();
  // forelegs planted, talons on the ground
  for (const s of [-1, 1]) {
    const leg = S(k, [[s * 0.28, 0.2], [s * 0.5, 0.25], [s * 0.54, 0.45], [s * 0.48, 0.66], [s * 0.46, 0.82], [s * 0.3, 0.82], [s * 0.32, 0.62], [s * 0.26, 0.42]]);
    shaded(leg, Sc, [s * 0.38, 0.3], [s > 0 ? 0.25 : -0.56, 0.2, s > 0 ? 0.56 : -0.25, 0.85], 0.035);
    for (let i = 0; i < 4; i++) {
      const x = s * k * (0.3 + i * 0.055), y = k * 0.83;
      ell(ctx, x, y, k * 0.032, k * 0.028); fillStroke(ctx, lit(ctx, x, y, k * 0.03, Sc, 0.3), INK, OUT(k) * 0.6);
      taper(ctx, [x - k * 0.012, y + k * 0.015], [x - k * 0.006, y + k * 0.05], [x + k * 0.004, y + k * 0.075], [x + k * 0.018, y + k * 0.085], k * 0.026, k * 0.003, 8);
      fillStroke(ctx, lin(ctx, x, y, x, y + k * 0.09, [[0, horn], [1, mix(horn, "#000000", 0.45)]]), INK, OUT(k) * 0.5);
    }
  }
  // neck rising to the head, plates up its front, spines along its sides
  const neck = S(k, [[-0.11, -0.42], [0.11, -0.42], [0.15, -0.2], [0.21, 0.02], [0.26, 0.2], [-0.26, 0.2], [-0.21, 0.02], [-0.15, -0.2]]);
  shaded(neck, Sc, [-0.05, -0.2], [-0.3, -0.45, 0.3, 0.2], 0.035);
  ctx.save(); smooth(ctx, neck); ctx.clip();
  for (let i = 0; i < 6; i++) { const y = k * (-0.36 + i * 0.09), w = k * (0.07 + i * 0.012); ctx.beginPath(); ctx.moveTo(-w, y); ctx.quadraticCurveTo(0, y + k * 0.03, w, y); ctx.lineTo(w, y + k * 0.075); ctx.quadraticCurveTo(0, y + k * 0.105, -w, y + k * 0.075); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, y, 0, y + k * 0.09, [[0, mix(belly, "#ffffff", 0.2)], [1, mix(belly, "#000000", 0.3)]]); ctx.fill(); ctx.strokeStyle = rgba(mix(belly, "#000000", 0.6), 0.7); ctx.lineWidth = OUT(k) * 0.6; ctx.stroke(); }
  ctx.restore();
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = k * (-0.3 + i * 0.12), x = s * k * (0.14 + i * 0.03); poly(ctx, [[x, y - k * 0.03], [x + s * k * 0.07, y - k * 0.01], [x, y + k * 0.03]]); fillStroke(ctx, lin(ctx, x, y, x + s * k * 0.07, y, [[0, mix(horn, "#000000", 0.3)], [1, horn]]), INK, OUT(k) * 0.6); }
  // the head, facing you
  ctx.save(); ctx.translate(0, -k * 0.47); ctx.scale(1.15, 1.15);
  for (const s of [-1, 1]) {
    // great horns sweeping up and out, ridged
    const hp = [[s * k * 0.12, -k * 0.12], [s * k * 0.22, -k * 0.3], [s * k * 0.32, -k * 0.38], [s * k * 0.4, -k * 0.5]];
    taper(ctx, ...hp, k * 0.075, k * 0.006, 16);
    ctx.fillStyle = lin(ctx, hp[0][0], hp[0][1], hp[3][0], hp[3][1], [[0, mix(horn, "#000000", 0.4)], [0.6, horn], [1, mix(horn, "#ffffff", 0.35)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
    // cheek frill: spines with membrane between
    const fr = [[s * 0.17, -0.02], [s * 0.32, -0.12], [s * 0.36, 0.0], [s * 0.34, 0.1], [s * 0.18, 0.12]];
    ctx.beginPath(); ctx.moveTo(fr[0][0] * k, fr[0][1] * k); for (const q of fr.slice(1)) ctx.lineTo(q[0] * k, q[1] * k); ctx.closePath();
    ctx.fillStyle = lin(ctx, s * k * 0.17, 0, s * k * 0.36, 0, [[0, mix(W, "#000000", 0.35)], [1, mix(W, "#ffffff", 0.1)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke();
    ctx.strokeStyle = horn; ctx.lineWidth = k * 0.012; ctx.lineCap = "round"; for (const q of fr.slice(1, 4)) line(ctx, s * k * 0.18, k * 0.02, q[0] * k, q[1] * k);
  }
  const head = S(k, sym([0, -0.2], [[0.12, -0.19], [0.2, -0.12], [0.22, -0.02], [0.2, 0.08], [0.14, 0.17], [0.1, 0.28], [0.08, 0.36]], [0, 0.38]));
  const hp = shaded(head, Sc, [-0.05, -0.1], [-0.25, -0.2, 0.25, 0.4], 0.03);
  ctx.save(); hp(); ctx.clip();
  ctx.fillStyle = lin(ctx, 0, k * 0.1, 0, k * 0.38, [[0, rgba(belly, 0)], [1, rgba(belly, 0.45)]]); ctx.fillRect(-k * 0.12, k * 0.12, k * 0.24, k * 0.3); // paler snout
  spot(ctx, -k * 0.02, k * 0.15, k * 0.03, k * 0.12, "#ffffff", 0.25); // ridge of the snout
  ctx.restore();
  for (const s of [-1, 1]) {
    // heavy brow ridge, a glowing slit eye under it
    glow(ctx, s * k * 0.12, -k * 0.02, k * 0.1, L.eyes, 0.55);
    almondEye(ctx, k, s * k * 0.115, -k * 0.015, s, L.eyes, { w: 0.05, tilt: 0.38, slit: true });
    ctx.beginPath(); ctx.moveTo(s * k * 0.03, -k * 0.06); ctx.quadraticCurveTo(s * k * 0.13, -k * 0.12, s * k * 0.23, -k * 0.06); ctx.lineTo(s * k * 0.2, -k * 0.03); ctx.quadraticCurveTo(s * k * 0.12, -k * 0.075, s * k * 0.05, -k * 0.035); ctx.closePath();
    fillStroke(ctx, lin(ctx, 0, -k * 0.12, 0, -k * 0.03, [[0, mix(Sc, "#ffffff", 0.15)], [1, dk]]), INK, OUT(k) * 0.7);
    ell(ctx, s * k * 0.04, k * 0.335, k * 0.022, k * 0.012, s * 0.5); ctx.fillStyle = "#0a0604"; ctx.fill();
    glow(ctx, s * k * 0.04, k * 0.34, k * 0.03, "#ff9a40", 0.25);
  }
  // mouth line and fangs at the corners
  ctx.strokeStyle = "rgba(12,6,4,0.9)"; ctx.lineWidth = k * 0.01;
  ctx.beginPath(); ctx.moveTo(-k * 0.16, k * 0.13); ctx.quadraticCurveTo(-k * 0.1, k * 0.3, 0, k * 0.37); ctx.quadraticCurveTo(k * 0.1, k * 0.3, k * 0.16, k * 0.13); ctx.stroke();
  for (const s of [-1, 1]) for (const [x, y, l] of [[0.15, 0.15, 0.06], [0.12, 0.22, 0.045], [0.08, 0.29, 0.035]]) { poly(ctx, [[s * k * x, k * y], [s * k * (x - 0.025), k * (y + 0.008)], [s * k * (x - 0.008), k * (y + l)]]); fillStroke(ctx, "#f6f1e4", INK, OUT(k) * 0.5); }
  ctx.restore();
}

// ------------------------------------------------------------------ spiders, facing you

export function portraitSpider(ctx, k, L, rng0) {
  const rng = mulberry32((rng0() * 1e9) | 0);
  const col = L.body, dark = mix(col, "#000000", 0.45), light = mix(col, "#ffffff", 0.3);
  ctx.lineCap = "round";
  // abdomen looming behind
  const ab = () => { ctx.beginPath(); ctx.ellipse(0, -k * 0.28, k * 0.48, k * 0.38, 0, 0, TAU); };
  shadowOn(ctx, k, 0.8); ab(); ctx.fillStyle = col; ctx.fill(); shadowOff(ctx);
  ab(); ctx.fillStyle = lit(ctx, -k * 0.15, -k * 0.45, k * 0.6, col, 0.25); ctx.fill();
  ctx.save(); ab(); ctx.clip(); furTex(ctx, k, rng, 380, [-0.5, -0.66, 0.5, 0.1], (x, y) => [x, y + 0.3], col, 0.03, 0.3);
  if (L.pattern === "spots") { ctx.fillStyle = "#b02020"; for (const [x, y] of [[-0.18, -0.4], [0.18, -0.4], [0, -0.5], [-0.28, -0.22], [0.28, -0.22]]) { circle(ctx, x * k, y * k, k * 0.035); ctx.fill(); } }
  innerShade(ctx, ab, k, 0.5, 5, 0.09); ctx.restore();
  ab(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // legs: raised knees, long shins down to the ground, joints and hairs
  const seg = (p, q, w0, w1) => {
    const R = ribbon([[p[0], p[1], w0], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (w0 + w1) / 2 * 1.1], [q[0], q[1], w1]], 6);
    smooth(ctx, R.outline); ctx.fillStyle = lin(ctx, p[0], p[1], q[0], q[1], [[0, light], [1, dark]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
    ctx.strokeStyle = rgba(light, 0.45); ctx.lineWidth = Math.max(0.5, k * 0.004);
    for (let j = 1; j < 7; j++) { const t = j / 7, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; line(ctx, x, y, x + (rng() - 0.5) * k * 0.04, y - k * 0.025); }
  };
  for (const s of [-1, 1]) for (let i = 3; i >= 0; i--) {
    const hip = [s * k * (0.12 + i * 0.02), k * (0.02 + i * 0.05)];
    const knee = [s * k * (0.3 + i * 0.15), -k * (0.44 - i * 0.07)];
    const foot = [s * k * (0.46 + i * 0.16), k * (0.66 - i * 0.07)];
    seg(hip, knee, k * 0.05, k * 0.04); seg(knee, foot, k * 0.035, k * 0.012);
    circle(ctx, knee[0], knee[1], k * 0.04); fillStroke(ctx, lit(ctx, knee[0] - k * 0.01, knee[1] - k * 0.01, k * 0.04, col, 0.4), INK, OUT(k) * 0.7);
  }
  // head (cephalothorax), eyes, fangs, palps
  const head = () => { ctx.beginPath(); ctx.ellipse(0, k * 0.08, k * 0.26, k * 0.24, 0, 0, TAU); };
  shadowOn(ctx, k, 0.6); head(); ctx.fillStyle = col; ctx.fill(); shadowOff(ctx);
  head(); ctx.fillStyle = lit(ctx, -k * 0.08, -k * 0.02, k * 0.3, col, 0.3); ctx.fill();
  ctx.save(); head(); ctx.clip(); furTex(ctx, k, rng, 160, [-0.26, -0.16, 0.26, 0.32], (x, y) => [x, y + 0.2], col, 0.02, 0.3); innerShade(ctx, head, k, 0.45, 4, 0.06); ctx.restore();
  head(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  for (const [x, y, r] of [[-0.07, 0.02, 0.05], [0.07, 0.02, 0.05], [-0.17, -0.02, 0.028], [0.17, -0.02, 0.028], [-0.035, -0.08, 0.025], [0.035, -0.08, 0.025], [-0.13, -0.09, 0.02], [0.13, -0.09, 0.02]]) {
    glow(ctx, x * k, y * k, r * k * 2.2, L.eyes, 0.5); circle(ctx, x * k, y * k, r * k); ctx.fillStyle = lit(ctx, x * k - r * k * 0.3, y * k - r * k * 0.3, r * k, "#1a0a0a", 0.6); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.8)"; ctx.lineWidth = OUT(k) * 0.5; ctx.stroke();
    circle(ctx, x * k - r * k * 0.35, y * k - r * k * 0.35, r * k * 0.28); ctx.fillStyle = rgba(mix(L.eyes, "#ffffff", 0.5), 0.9); ctx.fill();
  }
  for (const s of [-1, 1]) {
    const ch = S(k, [[s * 0.02, 0.18], [s * 0.11, 0.17], [s * 0.12, 0.3], [s * 0.06, 0.38], [s * 0.02, 0.34]]);
    smooth(ctx, ch); ctx.fillStyle = lin(ctx, 0, k * 0.17, 0, k * 0.38, [[0, col], [1, dark]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
    taper(ctx, [s * k * 0.06, k * 0.37], [s * k * 0.07, k * 0.42], [s * k * 0.05, k * 0.46], [s * k * 0.02, k * 0.48], k * 0.03, k * 0.004, 8); fillStroke(ctx, "#0c0a08", INK, OUT(k) * 0.5);
    seg([s * k * 0.17, k * 0.2], [s * k * 0.22, k * 0.36], k * 0.03, k * 0.02);
  }
}
