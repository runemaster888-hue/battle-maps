// Shared drawing helpers for token art (browser and Node canvases).
import { shade, hexToRgb } from "../noise.js";


export const TAU = Math.PI * 2;
export function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); }
export function ell(ctx, x, y, rx, ry, a = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, TAU); }
export function poly(ctx, pts, close = true) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (close) ctx.closePath(); }
export function line(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
export function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function lit(ctx, x, y, r, base, k = 0.3) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05);
  g.addColorStop(0, shade(base, k)); g.addColorStop(0.6, base); g.addColorStop(1, shade(base, -0.35));
  return g;
}
export function lin(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
export function fillStroke(ctx, fill, stroke = "rgba(0,0,0,0.55)", w = 1) { ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } }
export function shadowOn(ctx, k, s = 1) { ctx.shadowColor = `rgba(0,0,0,${0.5 * Math.min(1, s)})`; ctx.shadowBlur = k * 0.08 * s; ctx.shadowOffsetX = k * 0.03 * s; ctx.shadowOffsetY = k * 0.05 * s; }
export function shadowOff(ctx) { ctx.shadowColor = "rgba(0,0,0,0)"; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; }
export function capsule(ctx, x0, y0, x1, y1, r) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.arc(x0, y0, r, a + Math.PI / 2, a - Math.PI / 2);
  ctx.arc(x1, y1, r, a - Math.PI / 2, a + Math.PI / 2);
  ctx.closePath();
}
// Filled, tapering stroke along a cubic curve (horns, tails)
export function taper(ctx, p0, p1, p2, p3, w0, w1 = 0, n = 18) {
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
export function horn(ctx, k, kind, col = "#3a332c") {
  // drawn for the right side, at the origin, pointing up/out; caller mirrors
  const g = lin(ctx, 0, 0, k * 0.3, -k * 0.3, [[0, shade(col, -0.2)], [1, shade(col, 0.35)]]);
  if (kind === "small") taper(ctx, [0, 0], [k * 0.02, -k * 0.05], [k * 0.05, -k * 0.09], [k * 0.07, -k * 0.13], k * 0.06);
  else if (kind === "ram") taper(ctx, [0, 0], [k * 0.32, -k * 0.22], [k * 0.42, k * 0.08], [k * 0.22, k * 0.17], k * 0.1, k * 0.02);
  else taper(ctx, [0, 0], [k * 0.06, -k * 0.2], [k * 0.26, -k * 0.26], [k * 0.33, -k * 0.08], k * 0.11);
  fillStroke(ctx, g, "rgba(0,0,0,0.6)", OUT(k));
  if (kind !== "small") { ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = Math.max(0.7, k * 0.006); for (let i = 1; i < 5; i++) { const t = i / 5; line(ctx, k * 0.05 * t * 4, -k * 0.04 * i, k * 0.05 * t * 4 + k * 0.03, -k * 0.04 * i + k * 0.02); } }
}
export function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }
export function glow(ctx, x, y, r, hex, a = 0.6) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(hex, a)); g.addColorStop(1, rgba(hex, 0));
  ctx.fillStyle = g; circle(ctx, x, y, r); ctx.fill();
}
export const METAL = "#a9afb8";
export const DARKMETAL = "#5d636c";
export const WOOD = "#6a4529";
export const OUT = (k) => Math.max(1, k * 0.012);


// ---- curves and bodies

// Smooth curve through points (centripetal-ish Catmull-Rom), n samples per segment
export function spline(pts, n = 8) {
  if (pts.length < 3) return pts.slice();
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
// Closed smooth path through points (quadratics through midpoints)
export function smooth(ctx, pts, closed = true) {
  const n = pts.length;
  ctx.beginPath();
  if (!closed) {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    ctx.lineTo(pts[n - 1][0], pts[n - 1][1]);
    return;
  }
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s = m(pts[n - 1], pts[0]);
  ctx.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) { const q = m(pts[i], pts[(i + 1) % n]); ctx.quadraticCurveTo(pts[i][0], pts[i][1], q[0], q[1]); }
  ctx.closePath();
}
// A body around a spine: keys = [[x, y, halfWidth], …] from front to back.
// Returns samples { pts, w, nx, ny (unit normal to the left), tx, ty (tangent, front→back) } and the outline.
export function ribbon(keys, n = 10) {
  const pts = spline(keys.map((p) => [p[0], p[1]]), n);
  const ws = [];
  for (let i = 0; i < keys.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n; const s = t * t * (3 - 2 * t); ws.push(keys[i][2] * (1 - s) + keys[i + 1][2] * s); }
  ws.push(keys[keys.length - 1][2]);
  const S = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    return { x: p[0], y: p[1], w: ws[i], tx: dx / d, ty: dy / d, nx: -dy / d, ny: dx / d };
  });
  const left = S.map((s) => [s.x + s.nx * s.w, s.y + s.ny * s.w]);
  const right = S.map((s) => [s.x - s.nx * s.w, s.y - s.ny * s.w]);
  return { S, outline: [...left, ...right.reverse()] };
}
// Rounded volume inside the current path: darker toward the edges (call with the path set; clips)
export function innerShade(ctx, pathFn, k, dark = 0.5, passes = 7, maxW = 0.16) {
  ctx.save();
  pathFn(); ctx.clip();
  ctx.lineJoin = "round";
  for (let i = 0; i < passes; i++) {
    pathFn();
    ctx.strokeStyle = `rgba(0,0,0,${(dark / passes).toFixed(3)})`;
    ctx.lineWidth = k * maxW * (1 - i / passes);
    ctx.stroke();
  }
  ctx.restore();
}
export const lerp = (a, b, t) => a + (b - a) * t;
export function mix(hexA, hexB, t) {
  const a = hexToRgb(hexA), b = hexToRgb(hexB);
  const c = a.map((v, i) => Math.round(lerp(v, b[i], t)));
  return `#${c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("")}`;
}
