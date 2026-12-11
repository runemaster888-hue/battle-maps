// Top-down props, drawn procedurally. Each function draws centred on (0,0)
// in an already rotated context. w and h are in pixels, u = pixels per square.
// Light comes from the top-left; shadows fall bottom-right.

import { rand, randInt, pick, shade, hexToRgb } from "./noise.js";

function shadowOn(ctx, u, k = 1) {
  ctx.shadowColor = `rgba(0,0,0,${0.45 * Math.min(1, k)})`;
  ctx.shadowBlur = u * 0.12 * k;
  ctx.shadowOffsetX = u * 0.06 * k;
  ctx.shadowOffsetY = u * 0.09 * k;
}
function shadowOff(ctx) {
  ctx.shadowColor = "rgba(0,0,0,0)";
  ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
}
function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); }
function lit(ctx, x, y, r, base, k = 0.35) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.05, x, y, r * 1.05);
  g.addColorStop(0, shade(base, k));
  g.addColorStop(0.55, base);
  g.addColorStop(1, shade(base, -0.35));
  return g;
}
function linGrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function line(ctx, x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }

// planked wooden rectangle (planks run along the longer side)
function woodRect(ctx, x, y, w, h, u, rng, base = "#7a5232", { planks = 0, r = 0.02 } = {}) {
  rr(ctx, x, y, w, h, u * r);
  ctx.fillStyle = linGrad(ctx, x, y, x + w * 0.3, y + h, [[0, shade(base, 0.12)], [1, shade(base, -0.12)]]);
  ctx.fill();
  const along = w >= h;
  const n = planks || Math.max(2, Math.round((along ? h : w) / (u * 0.22)));
  ctx.save();
  rr(ctx, x, y, w, h, u * r); ctx.clip();
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    ctx.fillStyle = shade(base, rand(rng, -0.12, 0.1));
    ctx.globalAlpha = 0.5;
    if (along) ctx.fillRect(x, y + t0 * h, w, h / n); else ctx.fillRect(x + t0 * w, y, w / n, h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(30,18,10,0.55)";
    ctx.lineWidth = Math.max(0.8, u * 0.012);
    if (i) along ? line(ctx, x, y + t0 * h, x + w, y + t0 * h) : line(ctx, x + t0 * w, y, x + t0 * w, y + h);
    // grain
    ctx.strokeStyle = "rgba(40,24,12,0.18)";
    ctx.lineWidth = Math.max(0.5, u * 0.006);
    for (let k = 0; k < 3; k++) {
      const off = rand(rng, 0.2, 0.8) / n;
      if (along) line(ctx, x + rand(rng, 0, w * 0.3), y + (t0 + off) * h, x + w - rand(rng, 0, w * 0.3), y + (t0 + off) * h);
      else line(ctx, x + (t0 + off) * w, y + rand(rng, 0, h * 0.3), x + (t0 + off) * w, y + h - rand(rng, 0, h * 0.3));
    }
  }
  ctx.restore();
  rr(ctx, x, y, w, h, u * r);
  ctx.strokeStyle = "rgba(25,15,8,0.8)";
  ctx.lineWidth = Math.max(1, u * 0.02);
  ctx.stroke();
}

function flame(ctx, x, y, r, rng) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  g.addColorStop(0, "rgba(255,190,90,0.55)");
  g.addColorStop(1, "rgba(255,120,30,0)");
  ctx.fillStyle = g; circle(ctx, x, y, r * 2.4); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2, d = rand(rng, 0, r * 0.45), rr2 = r * rand(rng, 0.35, 0.65);
    const fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d;
    const g2 = ctx.createRadialGradient(fx, fy, 0, fx, fy, rr2);
    g2.addColorStop(0, "rgba(255,245,200,0.95)");
    g2.addColorStop(0.4, "rgba(255,180,60,0.85)");
    g2.addColorStop(1, "rgba(220,70,10,0)");
    ctx.fillStyle = g2; circle(ctx, fx, fy, rr2); ctx.fill();
  }
}

function blob(rng, r, n = 9, jit = 0.25) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(rng, -0.2, 0.2);
    const rad = r * (1 + rand(rng, -jit, jit));
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  return pts;
}
function smoothBlob(ctx, pts) {
  ctx.beginPath();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    if (i === 0) { const l = pts[n - 1]; ctx.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); }
    ctx.quadraticCurveTo(p[0], p[1], mx, my);
  }
  ctx.closePath();
}
function polyFill(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function canopy(ctx, R, u, rng, base, light) {
  // shadow
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = R * 0.35;
  circle(ctx, R * 0.28, R * 0.34, R * 0.9); ctx.fill();
  ctx.restore();
  const lobes = [];
  const n = randInt(rng, 7, 10);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(rng, -0.25, 0.25);
    lobes.push([Math.cos(a) * R * 0.52, Math.sin(a) * R * 0.52, R * rand(rng, 0.42, 0.55)]);
  }
  lobes.push([0, 0, R * 0.6]);
  ctx.fillStyle = shade(base, -0.35);
  for (const [x, y, r] of lobes) { circle(ctx, x, y, r); ctx.fill(); }
  for (const [x, y, r] of lobes) { ctx.fillStyle = lit(ctx, x, y, r, base, 0.25); circle(ctx, x, y, r * 0.92); ctx.fill(); }
  // leaf clusters
  const leaves = Math.round(40 + (R / u) * (R / u) * 90);
  for (let i = 0; i < leaves; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * R * 0.95, r = R * rand(rng, 0.05, 0.12);
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    const up = (-x - y) / (R * 1.4);
    ctx.fillStyle = shade(base, Math.max(-0.4, Math.min(0.4, up * 0.45 + rand(rng, -0.12, 0.12))));
    ctx.globalAlpha = 0.75;
    circle(ctx, x, y, r); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (light) { ctx.fillStyle = light; circle(ctx, -R * 0.3, -R * 0.3, R * 0.25); ctx.globalAlpha = 0.15; ctx.fill(); ctx.globalAlpha = 1; }
}

export const PROP_DRAW = {
  tree(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2 * 0.95;
    canopy(ctx, R, u, rng, color || pick(rng, ["#3f6b2a", "#47722e", "#3a6127", "#4d7a33"]), "#d8f0a0");
  },
  pine(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2 * 0.95;
    const base = color || pick(rng, ["#2a4a2c", "#2f5231", "#264429"]);
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = R * 0.3;
    circle(ctx, R * 0.28, R * 0.34, R * 0.85); ctx.fill();
    ctx.restore();
    const rot = rng() * Math.PI;
    const layers = [[1, -0.3], [0.82, -0.14], [0.62, 0.0], [0.42, 0.12], [0.22, 0.22]];
    for (const [sc, k] of layers) {
      const n = Math.round(18 + sc * 10), pts = [];
      for (let i = 0; i < n * 2; i++) {
        const a = rot + sc * 2 + (i / (n * 2)) * Math.PI * 2;
        const r = R * sc * (i % 2 ? rand(rng, 0.62, 0.75) : rand(rng, 0.88, 1.04));
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      polyFill(ctx, pts);
      ctx.fillStyle = lit(ctx, 0, 0, R * sc, shade(base, k), 0.18);
      ctx.fill();
      // needles
      ctx.lineCap = "round";
      for (let i = 0; i < n * 3; i++) {
        const a = rng() * Math.PI * 2, d = R * sc * rand(rng, 0.3, 0.95);
        const x = Math.cos(a) * d, y = Math.sin(a) * d, l = R * 0.12;
        ctx.strokeStyle = shade(base, k + rand(rng, -0.15, 0.25)); ctx.globalAlpha = 0.6;
        ctx.lineWidth = Math.max(0.6, u * 0.01);
        line(ctx, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#4a3523"; circle(ctx, 0, 0, R * 0.05); ctx.fill();
  },
  dead_tree(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2;
    const base = color || "#5a4a3c";
    ctx.lineCap = "round";
    const branch = (x, y, a, len, wdt, depth) => {
      if (depth <= 0 || len < u * 0.05) return;
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      ctx.strokeStyle = shade(base, -0.1 * (4 - depth)); ctx.lineWidth = wdt;
      line(ctx, x, y, x2, y2);
      const k = randInt(rng, 2, 3);
      for (let i = 0; i < k; i++) branch(x2, y2, a + rand(rng, -0.7, 0.7), len * rand(rng, 0.5, 0.75), wdt * 0.6, depth - 1);
    };
    shadowOn(ctx, u, 0.8);
    const n = randInt(rng, 4, 6);
    for (let i = 0; i < n; i++) branch(0, 0, (i / n) * Math.PI * 2 + rand(rng, -0.3, 0.3), R * rand(rng, 0.35, 0.5), u * 0.09, 4);
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R * 0.18, base); circle(ctx, 0, 0, R * 0.18); ctx.fill();
  },
  bush(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2 * 0.85;
    const base = color || pick(rng, ["#456f2c", "#3d6628", "#527a34"]);
    shadowOn(ctx, u, 0.8);
    const pts = blob(rng, R, 8, 0.18);
    smoothBlob(ctx, pts); ctx.fillStyle = shade(base, -0.3); ctx.fill();
    shadowOff(ctx);
    for (let i = 0; i < 30 + (R / u) * 40; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * R * 0.85, r = R * rand(rng, 0.12, 0.25);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      ctx.fillStyle = shade(base, Math.max(-0.35, Math.min(0.35, (-x - y) / (R * 2.5) + rand(rng, -0.1, 0.1))));
      circle(ctx, x, y, r); ctx.fill();
    }
    if (rng() < 0.3) for (let i = 0; i < 8; i++) { ctx.fillStyle = "#b8303a"; circle(ctx, rand(rng, -R, R) * 0.6, rand(rng, -R, R) * 0.6, u * 0.02); ctx.fill(); }
  },
  boulder(ctx, { w, h, u, rng, color }) {
    const base = color || pick(rng, ["#76716a", "#807a71", "#6c675f", "#7b746a"]);
    ctx.save(); ctx.scale(w / Math.max(w, h), h / Math.max(w, h));
    const R = Math.max(w, h) / 2 * 0.88;
    const pts = blob(rng, R, 11, 0.16);
    shadowOn(ctx, u, 1.2);
    smoothBlob(ctx, pts); ctx.fillStyle = base; ctx.fill();
    shadowOff(ctx);
    const g = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.05, 0, 0, R * 1.05);
    g.addColorStop(0, shade(base, 0.32)); g.addColorStop(0.45, shade(base, 0.05)); g.addColorStop(0.85, shade(base, -0.3)); g.addColorStop(1, shade(base, -0.5));
    smoothBlob(ctx, pts); ctx.fillStyle = g; ctx.fill();
    ctx.save(); smoothBlob(ctx, pts); ctx.clip();
    // a couple of flat facets and cracks
    for (let i = 0; i < 3; i++) {
      const a = rng() * Math.PI * 2, d = R * rand(rng, 0.25, 0.6), r = R * rand(rng, 0.25, 0.45);
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
      polyFill(ctx, blob(rng, r, 5, 0.3).map(([x, y]) => [x + Math.cos(a) * d, y + Math.sin(a) * d])); ctx.fill();
    }
    ctx.strokeStyle = "rgba(20,18,15,0.35)"; ctx.lineWidth = Math.max(0.8, u * 0.012); ctx.lineCap = "round";
    for (let i = 0; i < 2; i++) {
      let x = rand(rng, -R, R) * 0.5, y = rand(rng, -R, R) * 0.5, a = rng() * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 3; k++) { a += rand(rng, -0.6, 0.6); x += Math.cos(a) * R * 0.25; y += Math.sin(a) * R * 0.25; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    if (rng() < 0.4) { ctx.fillStyle = "rgba(96,124,58,0.42)"; smoothBlob(ctx, blob(rng, R * 0.4, 7, 0.3).map(([x, y]) => [x - R * 0.25, y - R * 0.35])); ctx.fill(); }
    ctx.restore();
    smoothBlob(ctx, pts); ctx.strokeStyle = "rgba(20,18,15,0.55)"; ctx.lineWidth = Math.max(1, u * 0.018); ctx.stroke();
    ctx.restore();
  },
  rocks(ctx, { w, h, u, rng, color }) {
    const n = randInt(rng, 3, 5);
    for (let i = 0; i < n; i++) {
      const s2 = Math.min(w, h) * rand(rng, 0.28, 0.48);
      ctx.save(); ctx.translate(rand(rng, -w, w) * 0.25, rand(rng, -h, h) * 0.25);
      PROP_DRAW.boulder(ctx, { w: s2, h: s2 * rand(rng, 0.7, 1), u: u * 0.7, rng, color });
      ctx.restore();
    }
  },
  stump(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2 * 0.55;
    shadowOn(ctx, u);
    const pts = blob(rng, R * 1.08, 9, 0.1);
    smoothBlob(ctx, pts); ctx.fillStyle = "#4a3424"; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = "#a07a52"; circle(ctx, 0, 0, R * 0.85); ctx.fill();
    ctx.strokeStyle = "rgba(90,60,35,0.6)"; ctx.lineWidth = Math.max(0.6, u * 0.01);
    for (let r = R * 0.15; r < R * 0.8; r += R * 0.13) { circle(ctx, rand(rng, -1, 1), rand(rng, -1, 1), r); ctx.stroke(); }
    ctx.strokeStyle = "rgba(40,25,15,0.6)"; line(ctx, 0, 0, R * 0.7, R * 0.3);
  },
  log(ctx, { w, h, u, rng }) {
    const L = w * 0.95, T = Math.min(h * 0.7, u * 0.6);
    shadowOn(ctx, u);
    rr(ctx, -L / 2, -T / 2, L, T, T / 2); ctx.fillStyle = "#4f3a28"; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, 0, -T / 2, 0, T / 2, [[0, "#7a5c40"], [0.5, "#5c4330"], [1, "#3a2a1c"]]);
    rr(ctx, -L / 2, -T / 2, L, T, T / 2); ctx.fill();
    ctx.strokeStyle = "rgba(25,15,8,0.5)"; ctx.lineWidth = Math.max(0.7, u * 0.012);
    for (let i = 0; i < L / (u * 0.12); i++) { const x = -L / 2 + T / 2 + rng() * (L - T), y = rand(rng, -T, T) * 0.35; line(ctx, x, y, x + rand(rng, 0.1, 0.3) * u, y); }
    ctx.fillStyle = "#a88158"; ctx.beginPath(); ctx.ellipse(L / 2 - T * 0.2, 0, T * 0.22, T * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(90,60,35,0.7)"; ctx.beginPath(); ctx.ellipse(L / 2 - T * 0.2, 0, T * 0.12, T * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
  },
  mushrooms(ctx, { w, h, u, rng, color, variant }) {
    const glow = variant === 1 || color === "glow";
    const n = randInt(rng, 4, 8);
    for (let i = 0; i < n; i++) {
      const x = rand(rng, -w, w) * 0.32, y = rand(rng, -h, h) * 0.32, r = u * rand(rng, 0.07, 0.16);
      const base = glow ? pick(rng, ["#5fd4e0", "#7fe0b0", "#9ab8ff"]) : (color && color !== "glow" ? color : pick(rng, ["#b5654a", "#c9a27a", "#a8452f", "#d8c4a0"]));
      if (glow) { ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3); g.addColorStop(0, "rgba(120,230,255,0.35)"); g.addColorStop(1, "rgba(120,230,255,0)"); ctx.fillStyle = g; circle(ctx, x, y, r * 3); ctx.fill(); ctx.restore(); }
      shadowOn(ctx, u, 0.5);
      ctx.fillStyle = lit(ctx, x, y, r, base, 0.4); circle(ctx, x, y, r); ctx.fill();
      shadowOff(ctx);
      if (!glow && rng() < 0.6) for (let k = 0; k < 3; k++) { ctx.fillStyle = "rgba(255,250,235,0.8)"; circle(ctx, x + rand(rng, -r, r) * 0.5, y + rand(rng, -r, r) * 0.5, r * 0.15); ctx.fill(); }
    }
  },
  reeds(ctx, { w, h, u, rng }) {
    ctx.lineCap = "round";
    const n = randInt(rng, 14, 24);
    for (let i = 0; i < n; i++) {
      const x = rand(rng, -w, w) * 0.3, y = rand(rng, -h, h) * 0.3, a = rng() * Math.PI * 2, l = u * rand(rng, 0.15, 0.35);
      ctx.strokeStyle = pick(rng, ["#5b6b2a", "#7a8a3a", "#45531f", "#8f9a4a"]);
      ctx.lineWidth = Math.max(0.8, u * 0.02);
      line(ctx, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
      if (rng() < 0.3) { ctx.fillStyle = "#5a3a22"; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * l, y + Math.sin(a) * l, u * 0.05, u * 0.025, a, 0, Math.PI * 2); ctx.fill(); }
    }
  },
  crystals(ctx, { w, h, u, rng, color }) {
    const base = color || pick(rng, ["#4fd1e8", "#58c7f0", "#7fe6d8"]);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const R = Math.min(w, h) * 0.6;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    const [r, gg, b] = hexToRgb(base.startsWith("#") ? base : "#4fd1e8");
    g.addColorStop(0, `rgba(${r},${gg},${b},0.45)`); g.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    ctx.fillStyle = g; circle(ctx, 0, 0, R); ctx.fill();
    ctx.restore();
    const n = randInt(rng, 5, 8);
    const shards = [];
    for (let i = 0; i < n; i++) shards.push({ a: rng() * Math.PI * 2, l: Math.min(w, h) * rand(rng, 0.22, 0.45), t: u * rand(rng, 0.07, 0.13), d: rand(rng, 0, 0.12) * u });
    shards.sort((p, q) => p.l - q.l);
    for (const s of shards) {
      ctx.save(); ctx.rotate(s.a); ctx.translate(s.d, 0);
      const pts = [[0, -s.t], [s.l * 0.8, -s.t * 0.8], [s.l, 0], [s.l * 0.8, s.t * 0.8], [0, s.t]];
      shadowOn(ctx, u, 0.6);
      polyFill(ctx, pts); ctx.fillStyle = shade(base, -0.25); ctx.fill();
      shadowOff(ctx);
      polyFill(ctx, [[0, -s.t], [s.l * 0.8, -s.t * 0.8], [s.l, 0], [0, 0]]); ctx.fillStyle = shade(base, 0.35); ctx.fill();
      polyFill(ctx, pts); ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = Math.max(0.6, u * 0.008); ctx.stroke();
      ctx.restore();
    }
  },
  web(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2;
    ctx.strokeStyle = "rgba(235,235,240,0.55)"; ctx.lineWidth = Math.max(0.6, u * 0.008);
    const spokes = randInt(rng, 8, 11), angles = [];
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2 + rand(rng, -0.15, 0.15); angles.push(a); line(ctx, 0, 0, Math.cos(a) * R, Math.sin(a) * R); }
    for (let r = R * 0.12; r < R; r += R * 0.1) {
      ctx.beginPath();
      angles.forEach((a, i) => { const rr2 = r * rand(rng, 0.92, 1.05); const x = Math.cos(a) * rr2, y = Math.sin(a) * rr2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath(); ctx.stroke();
    }
  },
  bones(ctx, { w, h, u, rng }) {
    const bone = "#ddd3bd";
    for (let i = 0; i < randInt(rng, 3, 5); i++) {
      ctx.save(); ctx.translate(rand(rng, -w, w) * 0.3, rand(rng, -h, h) * 0.3); ctx.rotate(rng() * Math.PI);
      const l = u * rand(rng, 0.15, 0.3), t = u * 0.035;
      shadowOn(ctx, u, 0.4);
      ctx.fillStyle = bone; rr(ctx, -l / 2, -t / 2, l, t, t / 2); ctx.fill();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { circle(ctx, (sx * l) / 2, (sy * t) / 2, t * 0.6); ctx.fill(); }
      shadowOff(ctx);
      ctx.restore();
    }
    const sx = rand(rng, -w, w) * 0.15, sy = rand(rng, -h, h) * 0.15, r = u * 0.11;
    shadowOn(ctx, u, 0.5);
    ctx.fillStyle = lit(ctx, sx, sy, r, bone, 0.2); circle(ctx, sx, sy, r); ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = "#2a241c"; circle(ctx, sx - r * 0.35, sy + r * 0.1, r * 0.22); ctx.fill(); circle(ctx, sx + r * 0.35, sy + r * 0.1, r * 0.22); ctx.fill();
  },
  rubble(ctx, { w, h, u, rng, color }) {
    const base = color || "#7a746a";
    ctx.fillStyle = "rgba(90,85,78,0.35)";
    smoothBlob(ctx, blob(rng, Math.min(w, h) * 0.45, 9, 0.3)); ctx.fill();
    for (let i = 0; i < randInt(rng, 10, 18); i++) {
      const x = rand(rng, -w, w) * 0.38, y = rand(rng, -h, h) * 0.38, s = u * rand(rng, 0.05, 0.16);
      ctx.save(); ctx.translate(x, y); ctx.rotate(rng() * Math.PI);
      shadowOn(ctx, u, 0.5);
      const pts = blob(rng, s, 5, 0.35);
      polyFill(ctx, pts); ctx.fillStyle = shade(base, rand(rng, -0.2, 0.15)); ctx.fill();
      shadowOff(ctx);
      ctx.fillStyle = "rgba(255,255,255,0.12)"; polyFill(ctx, [pts[0], pts[1], [0, 0]]); ctx.fill();
      ctx.restore();
    }
  },
  pit(ctx, { w, h, u, rng }) {
    const rx = w / 2 * 0.85, ry = h / 2 * 0.85;
    const pts = blob(rng, 1, 12, 0.08).map(([x, y]) => [x * rx, y * ry]);
    smoothBlob(ctx, pts);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(rx, ry));
    g.addColorStop(0, "#000000"); g.addColorStop(0.65, "#0b0907"); g.addColorStop(1, "#2a241e");
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = u * 0.05; ctx.stroke();
    ctx.strokeStyle = "rgba(160,150,135,0.3)"; ctx.lineWidth = u * 0.02;
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.02, ry * 1.02, 0, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  },
  // ---- furniture
  table(ctx, { w, h, u, rng, color }) {
    const W = w * 0.92, H = h * 0.8;
    shadowOn(ctx, u);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.04); ctx.fillStyle = "#5a3d26"; ctx.fill();
    shadowOff(ctx);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, color || "#86603e", { r: 0.04 });
    if (rng() < 0.6) { // a mug or plate
      ctx.fillStyle = "#c9c1ae"; circle(ctx, rand(rng, -W, W) * 0.25, rand(rng, -H, H) * 0.2, u * 0.07); ctx.fill();
      ctx.fillStyle = "#6b4a2c"; circle(ctx, rand(rng, -W, W) * 0.25, rand(rng, -H, H) * 0.2, u * 0.05); ctx.fill();
    }
  },
  round_table(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2 * 0.8;
    const base = color || "#86603e";
    shadowOn(ctx, u);
    circle(ctx, 0, 0, R); ctx.fillStyle = base; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R, base, 0.15); ctx.fill();
    ctx.save(); circle(ctx, 0, 0, R); ctx.clip();
    ctx.strokeStyle = "rgba(40,24,12,0.45)"; ctx.lineWidth = Math.max(0.8, u * 0.012);
    for (let x = -R; x < R; x += u * 0.2) line(ctx, x, -R, x, R);
    ctx.restore();
    circle(ctx, 0, 0, R); ctx.strokeStyle = "rgba(25,15,8,0.8)"; ctx.lineWidth = u * 0.03; ctx.stroke();
  },
  chair(ctx, { w, h, u, rng, color }) {
    const S = Math.min(w, h) * 0.42;
    shadowOn(ctx, u, 0.7);
    woodRect(ctx, -S / 2, -S / 2, S, S, u, rng, color || "#7a5232", { planks: 3, r: 0.03 });
    shadowOff(ctx);
    woodRect(ctx, -S / 2, -S / 2 - S * 0.15, S, S * 0.22, u, rng, shade(color || "#7a5232", -0.2), { planks: 1 });
  },
  bench(ctx, { w, h, u, rng, color }) {
    const W = w * 0.92, H = Math.min(h * 0.4, u * 0.38);
    shadowOn(ctx, u, 0.8);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.03); ctx.fillStyle = "#4a3220"; ctx.fill();
    shadowOff(ctx);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, color || "#7f5736", { planks: 2 });
  },
  bed(ctx, { w, h, u, rng, color }) {
    const W = w * 0.86, H = h * 0.92;
    shadowOn(ctx, u);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, "#6a4529", { planks: 1, r: 0.04 });
    shadowOff(ctx);
    const blanket = color || pick(rng, ["#7a2e2e", "#2f4f7a", "#5a6b3a", "#6b4f7a"]);
    const inset = u * 0.06;
    rr(ctx, -W / 2 + inset, -H / 2 + H * 0.28, W - inset * 2, H * 0.68, u * 0.06);
    ctx.fillStyle = linGrad(ctx, 0, -H / 2, W * 0.2, H / 2, [[0, shade(blanket, 0.15)], [1, shade(blanket, -0.15)]]); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = u * 0.012;
    line(ctx, -W / 2 + inset, -H / 2 + H * 0.36, W / 2 - inset, -H / 2 + H * 0.36);
    rr(ctx, -W / 2 + inset * 1.5, -H / 2 + inset, W - inset * 3, H * 0.2, u * 0.08);
    ctx.fillStyle = lit(ctx, 0, -H / 2 + H * 0.1, W * 0.5, "#e8e2d4", 0.1); ctx.fill();
  },
  bookshelf(ctx, { w, h, u, rng, color }) {
    const W = w * 0.95, H = Math.min(h * 0.6, u * 0.55);
    shadowOn(ctx, u);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, color || "#5a3a22", { planks: 1 });
    shadowOff(ctx);
    let x = -W / 2 + u * 0.05;
    while (x < W / 2 - u * 0.08) {
      const bw = u * rand(rng, 0.05, 0.11);
      ctx.fillStyle = pick(rng, ["#7a2a22", "#2a4a6a", "#3a5a2a", "#6a5a2a", "#4a2a5a", "#8a6a3a", "#2a2a2a"]);
      ctx.fillRect(x, -H / 2 + u * 0.05, bw - 1, H - u * 0.1);
      ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(x, -H / 2 + u * 0.05, bw * 0.3, H - u * 0.1);
      x += bw;
    }
  },
  chest(ctx, { w, h, u, rng, color }) {
    const W = Math.min(w * 0.7, u * 0.7), H = Math.min(h * 0.5, u * 0.45);
    shadowOn(ctx, u);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, color || "#7a4e2a", { planks: 3, r: 0.04 });
    shadowOff(ctx);
    ctx.fillStyle = "#3a3632";
    for (const x of [-W * 0.32, W * 0.32]) ctx.fillRect(x - u * 0.025, -H / 2, u * 0.05, H);
    ctx.fillStyle = "#c9a24a"; rr(ctx, -u * 0.04, H / 2 - u * 0.09, u * 0.08, u * 0.08, u * 0.01); ctx.fill();
  },
  rug(ctx, { w, h, u, rng, color }) {
    const W = w * 0.95, H = h * 0.95;
    const base = color || pick(rng, ["#7a2a2a", "#2a3f6a", "#6a4a2a", "#4a2a5a"]);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.02); ctx.fillStyle = base; ctx.fill();
    const b = u * 0.12;
    ctx.strokeStyle = shade(base, 0.35); ctx.lineWidth = u * 0.04;
    rr(ctx, -W / 2 + b, -H / 2 + b, W - b * 2, H - b * 2, u * 0.02); ctx.stroke();
    ctx.strokeStyle = shade(base, -0.3); ctx.lineWidth = u * 0.025;
    rr(ctx, -W / 2 + b * 1.8, -H / 2 + b * 1.8, W - b * 3.6, H - b * 3.6, u * 0.02); ctx.stroke();
    ctx.fillStyle = shade(base, 0.25);
    ctx.beginPath(); ctx.moveTo(0, -H * 0.25); ctx.lineTo(W * 0.22, 0); ctx.lineTo(0, H * 0.25); ctx.lineTo(-W * 0.22, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(base, 0.4); ctx.lineWidth = Math.max(0.6, u * 0.01);
    for (let x = -W / 2 + u * 0.04; x < W / 2; x += u * 0.06) { line(ctx, x, -H / 2, x, -H / 2 - u * 0.06); line(ctx, x, H / 2, x, H / 2 + u * 0.06); }
  },
  stands(ctx, { w, h, u, rng, color }) {
    const W = w, H = h;
    const rows = Math.max(2, Math.round(H / (u * 0.5)));
    shadowOn(ctx, u, 1.4);
    ctx.fillStyle = "#3a2818"; ctx.fillRect(-W / 2, -H / 2, W, H); shadowOff(ctx);
    for (let i = 0; i < rows; i++) {
      const y = -H / 2 + (i * H) / rows;
      const k = 0.15 - (i / rows) * 0.3;
      woodRect(ctx, -W / 2, y, W, H / rows, u, rng, shade(color || "#7f5a38", k), { planks: 2 });
      ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(-W / 2, y + (H / rows) * 0.82, W, (H / rows) * 0.18);
    }
    ctx.strokeStyle = "#2a1c10"; ctx.lineWidth = u * 0.04; ctx.strokeRect(-W / 2, -H / 2, W, H);
  },
  // ---- storage & work
  crate(ctx, { w, h, u, rng, color }) {
    const S = Math.min(w, h) * 0.78;
    shadowOn(ctx, u);
    rr(ctx, -S / 2, -S / 2, S, S, u * 0.02); ctx.fillStyle = "#5a3d22"; ctx.fill();
    shadowOff(ctx);
    woodRect(ctx, -S / 2, -S / 2, S, S, u, rng, color || "#9a7448", { planks: 4, r: 0.02 });
    const f = S * 0.12;
    ctx.strokeStyle = shade(color || "#9a7448", -0.35); ctx.lineWidth = f * 0.8;
    ctx.strokeRect(-S / 2 + f * 0.4, -S / 2 + f * 0.4, S - f * 0.8, S - f * 0.8);
    line(ctx, -S / 2 + f, -S / 2 + f, S / 2 - f, S / 2 - f);
    ctx.strokeStyle = "rgba(255,230,190,0.15)"; ctx.lineWidth = f * 0.25;
    line(ctx, -S / 2 + f, -S / 2 + f * 0.6, S / 2 - f, -S / 2 + f * 0.6);
  },
  barrel(ctx, { w, h, u, rng, color }) {
    const R = Math.min(w, h) / 2 * 0.78;
    const base = color || "#8a5e36";
    shadowOn(ctx, u);
    circle(ctx, 0, 0, R); ctx.fillStyle = base; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R, base, 0.2); ctx.fill();
    ctx.strokeStyle = "rgba(40,24,12,0.5)"; ctx.lineWidth = Math.max(0.6, u * 0.01);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI; line(ctx, Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72, -Math.cos(a) * R * 0.72, -Math.sin(a) * R * 0.72); }
    ctx.strokeStyle = "#3b3530"; ctx.lineWidth = u * 0.05; circle(ctx, 0, 0, R * 0.92); ctx.stroke();
    ctx.strokeStyle = "#5a524a"; ctx.lineWidth = u * 0.03; circle(ctx, 0, 0, R * 0.72); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.12)"; circle(ctx, -R * 0.3, -R * 0.3, R * 0.25); ctx.fill();
  },
  sack(ctx, { w, h, u, rng, color }) {
    const n = randInt(rng, 1, 3);
    for (let i = 0; i < n; i++) {
      ctx.save(); ctx.translate(rand(rng, -w, w) * 0.18, rand(rng, -h, h) * 0.18); ctx.rotate(rng() * 6);
      const R = Math.min(w, h) * rand(rng, 0.22, 0.3);
      const base = color || pick(rng, ["#b49a6a", "#a68b5c", "#c2a878"]);
      shadowOn(ctx, u, 0.8);
      smoothBlob(ctx, blob(rng, R, 7, 0.15)); ctx.fillStyle = base; ctx.fill();
      shadowOff(ctx);
      ctx.fillStyle = lit(ctx, 0, 0, R, base, 0.2); ctx.fill();
      ctx.fillStyle = shade(base, -0.3); circle(ctx, R * 0.55, 0, R * 0.18); ctx.fill();
      ctx.restore();
    }
  },
  hay(ctx, { w, h, u, rng }) {
    const W = w * 0.85, H = h * 0.62;
    shadowOn(ctx, u);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.06); ctx.fillStyle = "#c9a54a"; ctx.fill();
    shadowOff(ctx);
    ctx.save(); rr(ctx, -W / 2, -H / 2, W, H, u * 0.06); ctx.clip();
    for (let i = 0; i < 120; i++) {
      ctx.strokeStyle = pick(rng, ["#a8852f", "#e2c46a", "#b8953c"]); ctx.lineWidth = Math.max(0.6, u * 0.008);
      const x = rand(rng, -W, W) / 2, y = rand(rng, -H, H) / 2, a = rand(rng, -0.4, 0.4);
      line(ctx, x, y, x + Math.cos(a) * u * 0.15, y + Math.sin(a) * u * 0.15);
    }
    ctx.restore();
    ctx.strokeStyle = "#6a4a22"; ctx.lineWidth = u * 0.025;
    line(ctx, -W * 0.22, -H / 2, -W * 0.22, H / 2); line(ctx, W * 0.22, -H / 2, W * 0.22, H / 2);
  },
  cart(ctx, { w, h, u, rng, color }) {
    const W = w * 0.62, H = h * 0.62;
    // wheels
    shadowOn(ctx, u);
    ctx.fillStyle = "#3a2a1a";
    for (const sx of [-1, 1]) { rr(ctx, sx * (W / 2 + u * 0.04) - u * 0.08, -u * 0.35, u * 0.16, u * 0.7, u * 0.05); ctx.fill(); }
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, color || "#86603e", { planks: 4 });
    shadowOff(ctx);
    ctx.strokeStyle = "#4a3220"; ctx.lineWidth = u * 0.06; ctx.strokeRect(-W / 2, -H / 2, W, H);
    ctx.lineWidth = u * 0.06; ctx.lineCap = "round";
    line(ctx, -W * 0.3, -H / 2, -W * 0.2, -h / 2 + u * 0.05); line(ctx, W * 0.3, -H / 2, W * 0.2, -h / 2 + u * 0.05);
  },
  anvil(ctx, { w, h, u }) {
    const s = Math.min(w, h);
    shadowOn(ctx, u);
    ctx.fillStyle = "#2c2d30";
    ctx.beginPath(); ctx.moveTo(-s * 0.35, -s * 0.12); ctx.lineTo(s * 0.15, -s * 0.12); ctx.quadraticCurveTo(s * 0.42, -s * 0.08, s * 0.42, 0);
    ctx.quadraticCurveTo(s * 0.42, s * 0.08, s * 0.15, s * 0.12); ctx.lineTo(-s * 0.35, s * 0.12); ctx.closePath(); ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(-s * 0.3, -s * 0.09, s * 0.42, s * 0.05);
    ctx.fillStyle = "#4a3220"; ctx.fillRect(-s * 0.25, -s * 0.2, s * 0.35, s * 0.06);
  },
  forge(ctx, { w, h, u, rng }) {
    const W = w * 0.85, H = h * 0.85;
    shadowOn(ctx, u, 1.2);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.08); ctx.fillStyle = "#5a5550"; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, Math.max(W, H) / 2, "#6a645d", 0.15); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = u * 0.015;
    for (let y = -H / 2 + u * 0.2; y < H / 2; y += u * 0.2) line(ctx, -W / 2, y, W / 2, y);
    const r = Math.min(W, H) * 0.3;
    ctx.fillStyle = "#1a1210"; circle(ctx, 0, 0, r); ctx.fill();
    for (let i = 0; i < 25; i++) { ctx.fillStyle = pick(rng, ["#ff6a10", "#ffa030", "#c03008", "#ffd060"]); circle(ctx, rand(rng, -r, r) * 0.7, rand(rng, -r, r) * 0.7, u * rand(rng, 0.03, 0.07)); ctx.fill(); }
    flame(ctx, 0, 0, r * 0.5, rng);
  },
  weapon_rack(ctx, { w, h, u, rng }) {
    const W = w * 0.9, H = Math.min(h * 0.35, u * 0.3);
    shadowOn(ctx, u);
    woodRect(ctx, -W / 2, -H / 2, W, H, u, rng, "#6a4529", { planks: 1 });
    shadowOff(ctx);
    const n = Math.max(2, Math.round(W / (u * 0.28)));
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + ((i + 0.5) * W) / n;
      ctx.save(); ctx.translate(x, 0); ctx.rotate(rand(rng, -0.15, 0.15));
      const kind = randInt(rng, 0, 2);
      shadowOn(ctx, u, 0.5);
      ctx.fillStyle = "#4a3220"; ctx.fillRect(-u * 0.015, -h * 0.42, u * 0.03, h * 0.84);
      shadowOff(ctx);
      ctx.fillStyle = "#b8bcc4";
      if (kind === 0) { polyFill(ctx, [[-u * 0.03, -h * 0.42], [u * 0.03, -h * 0.42], [0, -h * 0.5]]); ctx.fill(); ctx.fillRect(-u * 0.025, -h * 0.42, u * 0.05, h * 0.3); }
      else if (kind === 1) { ctx.beginPath(); ctx.moveTo(0, -h * 0.4); ctx.quadraticCurveTo(u * 0.14, -h * 0.35, 0, -h * 0.22); ctx.closePath(); ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(0, -h * 0.5); ctx.lineTo(u * 0.04, -h * 0.4); ctx.lineTo(-u * 0.04, -h * 0.4); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
  },
  cage(ctx, { w, h, u }) {
    const W = w * 0.9, H = h * 0.9;
    shadowOn(ctx, u, 0.6);
    ctx.strokeStyle = "#2a2a2e"; ctx.lineWidth = u * 0.06; ctx.strokeRect(-W / 2, -H / 2, W, H);
    shadowOff(ctx);
    ctx.lineWidth = u * 0.025; ctx.strokeStyle = "#3e3f44";
    for (let x = -W / 2; x <= W / 2 + 1; x += u * 0.18) line(ctx, x, -H / 2, x, H / 2);
    for (let y = -H / 2; y <= H / 2 + 1; y += H / 2) line(ctx, -W / 2, y, W / 2, y);
    ctx.strokeStyle = "rgba(255,255,255,0.15)"; ctx.lineWidth = u * 0.01;
    for (let x = -W / 2; x <= W / 2 + 1; x += u * 0.18) line(ctx, x - u * 0.008, -H / 2, x - u * 0.008, H / 2);
  },
  tent(ctx, { w, h, u, rng, color }) {
    const W = w * 0.85, H = h * 0.85;
    const base = color || pick(rng, ["#c2ad84", "#8a6a4a", "#6a7a5a", "#9a5a4a"]);
    shadowOn(ctx, u, 1.6);
    ctx.fillStyle = base; ctx.fillRect(-W / 2, -H / 2, W, H);
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, -W / 2, 0, 0, 0, [[0, shade(base, 0.05)], [1, shade(base, 0.22)]]);
    ctx.fillRect(-W / 2, -H / 2, W / 2, H);
    ctx.fillStyle = linGrad(ctx, 0, 0, W / 2, 0, [[0, shade(base, -0.12)], [1, shade(base, -0.28)]]);
    ctx.fillRect(0, -H / 2, W / 2, H);
    ctx.strokeStyle = shade(base, -0.45); ctx.lineWidth = u * 0.03; line(ctx, 0, -H / 2, 0, H / 2);
    ctx.lineWidth = u * 0.012; ctx.strokeStyle = "rgba(0,0,0,0.2)";
    for (let y = -H / 2 + H / 5; y < H / 2; y += H / 5) { line(ctx, -W / 2, y, -u * 0.02, y); line(ctx, u * 0.02, y, W / 2, y); }
    ctx.strokeStyle = "rgba(220,210,190,0.6)"; ctx.lineWidth = Math.max(0.6, u * 0.01);
    for (const [x, y] of [[-W / 2, -H / 2], [W / 2, -H / 2], [-W / 2, H / 2], [W / 2, H / 2]]) line(ctx, x, y, x * 1.15, y * 1.15);
  },
  // ---- structures
  pillar(ctx, { w, h, u, color }) {
    const s = Math.min(w, h);
    const base = color || "#8d867b";
    shadowOn(ctx, u, 1.2);
    ctx.fillStyle = shade(base, -0.15); ctx.fillRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.84);
    shadowOff(ctx);
    ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = u * 0.015; ctx.strokeRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.84);
    shadowOn(ctx, u, 0.6);
    circle(ctx, 0, 0, s * 0.33); ctx.fillStyle = base; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, s * 0.33, base, 0.3); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = Math.max(0.6, u * 0.01);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(ctx, Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2, Math.cos(a) * s * 0.32, Math.sin(a) * s * 0.32); }
    circle(ctx, 0, 0, s * 0.33); ctx.strokeStyle = "rgba(20,18,15,0.6)"; ctx.lineWidth = u * 0.02; ctx.stroke();
  },
  statue(ctx, { w, h, u, rng, color }) {
    const S = Math.min(w, h);
    const base = color || "#a29d93";
    shadowOn(ctx, u);
    ctx.fillStyle = "#6e6a63"; ctx.fillRect(-S * 0.44, -S * 0.44, S * 0.88, S * 0.88);
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, -S * 0.44, -S * 0.44, S * 0.44, S * 0.44, [[0, "#86817a"], [1, "#5c5852"]]);
    ctx.fillRect(-S * 0.44, -S * 0.44, S * 0.88, S * 0.88);
    ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = u * 0.015; ctx.strokeRect(-S * 0.44, -S * 0.44, S * 0.88, S * 0.88);
    ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.strokeRect(-S * 0.36, -S * 0.36, S * 0.72, S * 0.72);
    // figure seen from above: shoulders, arms, head, a held blade
    shadowOn(ctx, u, 1);
    ctx.fillStyle = base;
    rr(ctx, -S * 0.27, -S * 0.1, S * 0.54, S * 0.2, S * 0.1); ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, 0, -S * 0.1, 0, S * 0.1, [[0, shade(base, 0.2)], [1, shade(base, -0.25)]]);
    rr(ctx, -S * 0.27, -S * 0.1, S * 0.54, S * 0.2, S * 0.1); ctx.fill();
    ctx.fillStyle = shade(base, -0.1);
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * S * 0.2, S * 0.1, S * 0.06, S * 0.11, sx * 0.3, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = "#cfd2d6"; ctx.lineWidth = Math.max(1.5, u * 0.03); ctx.lineCap = "round";
    line(ctx, 0, S * 0.12, 0, S * 0.38);
    ctx.strokeStyle = shade(base, -0.3); ctx.lineWidth = Math.max(1.5, u * 0.035); line(ctx, -S * 0.08, S * 0.13, S * 0.08, S * 0.13);
    ctx.fillStyle = lit(ctx, 0, -S * 0.01, S * 0.1, shade(base, 0.1), 0.35); circle(ctx, 0, -S * 0.01, S * 0.1); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = u * 0.012; circle(ctx, 0, -S * 0.01, S * 0.1); ctx.stroke();
  },
  altar(ctx, { w, h, u, rng, color }) {
    const W = w * 0.9, H = h * 0.72;
    shadowOn(ctx, u);
    rr(ctx, -W / 2, -H / 2, W, H, u * 0.03); ctx.fillStyle = "#77716a"; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, -W / 2, -H / 2, W / 2, H / 2, [[0, "#9a948b"], [1, "#6e6962"]]); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = u * 0.02; ctx.stroke();
    const cloth = color || "#7a1f2a";
    ctx.fillStyle = cloth; ctx.fillRect(-W * 0.18, -H / 2 - u * 0.03, W * 0.36, H + u * 0.06);
    ctx.fillStyle = "rgba(230,190,90,0.8)"; ctx.fillRect(-W * 0.18, -H / 2 - u * 0.03, W * 0.36, u * 0.025); ctx.fillRect(-W * 0.18, H / 2, W * 0.36, u * 0.025);
    for (const x of [-W * 0.36, W * 0.36]) { ctx.fillStyle = "#e8dfc8"; circle(ctx, x, 0, u * 0.045); ctx.fill(); flame(ctx, x, 0, u * 0.03, rng); }
  },
  coffin(ctx, { w, h, u, color }) {
    const W = w * 0.75, H = h * 0.9;
    const base = color || "#7d776e";
    const pts = [[-W * 0.4, -H / 2], [W * 0.4, -H / 2], [W / 2, -H * 0.2], [W * 0.38, H / 2], [-W * 0.38, H / 2], [-W / 2, -H * 0.2]];
    shadowOn(ctx, u);
    polyFill(ctx, pts); ctx.fillStyle = base; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = linGrad(ctx, -W / 2, -H / 2, W / 2, H / 2, [[0, shade(base, 0.18)], [1, shade(base, -0.18)]]); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = u * 0.02; ctx.stroke();
    const inner = pts.map(([x, y]) => [x * 0.78, y * 0.86]);
    polyFill(ctx, inner); ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = u * 0.015; ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; line(ctx, 0, -H * 0.3, 0, H * 0.25); line(ctx, -W * 0.15, -H * 0.12, W * 0.15, -H * 0.12);
  },
  well(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2 * 0.72;
    shadowOn(ctx, u);
    circle(ctx, 0, 0, R); ctx.fillStyle = "#6d675f"; ctx.fill();
    shadowOff(ctx);
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(0, 0, R, a0 + 0.03, a1 - 0.03); ctx.arc(0, 0, R * 0.68, a1 - 0.04, a0 + 0.04, true); ctx.closePath();
      ctx.fillStyle = shade("#8a8378", rand(rng, -0.15, 0.12)); ctx.fill();
    }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.68);
    g.addColorStop(0, "#04080a"); g.addColorStop(0.7, "#0f1a20"); g.addColorStop(1, "#1d2a30");
    ctx.fillStyle = g; circle(ctx, 0, 0, R * 0.66); ctx.fill();
    shadowOn(ctx, u, 0.8);
    woodRect(ctx, -R * 1.15, -u * 0.06, R * 2.3, u * 0.12, u, rng, "#6a4529", { planks: 1 });
    shadowOff(ctx);
    ctx.fillStyle = "#5a3e26"; circle(ctx, R * 0.25, 0, u * 0.09); ctx.fill();
    ctx.strokeStyle = "#3a3632"; ctx.lineWidth = u * 0.015; ctx.stroke();
  },
  fountain(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2 * 0.9;
    shadowOn(ctx, u);
    circle(ctx, 0, 0, R); ctx.fillStyle = "#8a8378"; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R, "#9a9386", 0.2); ctx.fill();
    const g = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 0.85);
    g.addColorStop(0, "#4b8fa6"); g.addColorStop(1, "#245668");
    ctx.fillStyle = g; circle(ctx, 0, 0, R * 0.84); ctx.fill();
    ctx.strokeStyle = "rgba(200,240,255,0.35)"; ctx.lineWidth = u * 0.012;
    for (let r = R * 0.35; r < R * 0.8; r += R * 0.12) { circle(ctx, 0, 0, r + rand(rng, -2, 2)); ctx.stroke(); }
    shadowOn(ctx, u, 0.6);
    circle(ctx, 0, 0, R * 0.22); ctx.fillStyle = "#9a9386"; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R * 0.22, "#a8a194", 0.3); ctx.fill();
    ctx.fillStyle = "rgba(220,245,255,0.7)"; circle(ctx, 0, 0, R * 0.08); ctx.fill();
  },
  // Steps seen from above, descending towards +y (variant 1: rising towards +y).
  // Each tread is a row of stone blocks with staggered joints; the front edge of every
  // step catches the light, the step below sits in its shadow, and the flight darkens
  // as it goes down. Stone cheek walls on both sides.
  stairs(ctx, { w, h, u, rng, color, variant }) {
    const W = w * 0.98, H = h * 0.98;
    const base = color || "#8c857b";
    const n = Math.max(3, Math.round(H / (u * 0.5)));
    const stepH = H / n;
    const cheek = Math.min(W * 0.1, u * 0.14);
    const sw = W - cheek * 2;
    ctx.save();
    if (variant === 1) ctx.scale(1, -1);
    // treads
    for (let i = 0; i < n; i++) {
      const depth = i / Math.max(1, n - 1); // 0 = top step
      const y = -H / 2 + i * stepH;
      const blocks = sw > u * 1.5 ? 3 : 2;
      const cuts = [];
      let acc = 0;
      for (let b = 0; b < blocks; b++) { const wb = (sw / blocks) * (0.75 + rng() * 0.5); cuts.push(wb); acc += wb; }
      let x = -sw / 2;
      cuts.forEach((wb, b) => {
        const bw = (wb / acc) * sw;
        ctx.fillStyle = shade(base, 0.1 - depth * 0.28 + (rng() - 0.5) * 0.06);
        ctx.fillRect(x, y, bw + 0.5, stepH + 0.5);
        // stone grain: soft blotches, speckle, the odd crack
        for (let k = 0; k < 5; k++) {
          const bx = x + rng() * bw, by = y + rng() * stepH, br = u * (0.05 + rng() * 0.1);
          const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
          const dark = rng() < 0.5;
          g.addColorStop(0, dark ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.08)"); g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g; ctx.fillRect(bx - br, by - br, br * 2, br * 2);
        }
        for (let k = 0; k < 18; k++) {
          ctx.fillStyle = rng() < 0.6 ? `rgba(0,0,0,${0.06 + rng() * 0.1})` : `rgba(255,255,255,${0.04 + rng() * 0.08})`;
          ctx.fillRect(x + rng() * bw, y + rng() * stepH, u * (0.01 + rng() * 0.02), u * (0.01 + rng() * 0.02));
        }
        if (rng() < 0.3) {
          ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = Math.max(0.6, u * 0.008);
          ctx.beginPath(); let cx = x + bw * (0.2 + rng() * 0.6), cy = y + stepH * 0.15; ctx.moveTo(cx, cy);
          for (let k = 0; k < 3; k++) { cx += (rng() - 0.5) * u * 0.1; cy += stepH * 0.22; ctx.lineTo(cx, cy); }
          ctx.stroke();
        }
        if (b < blocks - 1) { ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(x + bw - u * 0.012, y, u * 0.024, stepH); }
        x += bw;
      });
      // worn middle
      const wear = ctx.createRadialGradient(0, y + stepH * 0.55, 0, 0, y + stepH * 0.55, sw * 0.4);
      wear.addColorStop(0, "rgba(255,255,255,0.08)"); wear.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = wear; ctx.fillRect(-sw / 2, y, sw, stepH);
      // shadow cast by the step above onto the back of this one
      if (i > 0) {
        const g = ctx.createLinearGradient(0, y, 0, y + stepH * 0.6);
        g.addColorStop(0, "rgba(0,0,0,0.38)"); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g; ctx.fillRect(-sw / 2, y, sw, stepH * 0.6);
      }
      // rounded, lit front edge (nosing) and a thin drop line
      const ng = ctx.createLinearGradient(0, y + stepH * 0.72, 0, y + stepH);
      ng.addColorStop(0, "rgba(255,255,255,0)"); ng.addColorStop(0.75, "rgba(255,255,255,0.2)"); ng.addColorStop(1, "rgba(255,255,255,0.05)");
      ctx.fillStyle = ng; ctx.fillRect(-sw / 2, y + stepH * 0.72, sw, stepH * 0.28);
      ctx.fillStyle = "rgba(0,0,0,0.42)"; ctx.fillRect(-sw / 2, y + stepH - u * 0.018, sw, u * 0.018);
    }
    // the flight gets darker as it descends
    const dark = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
    dark.addColorStop(0, "rgba(255,255,255,0.05)"); dark.addColorStop(1, "rgba(0,0,0,0.42)");
    ctx.fillStyle = dark; ctx.fillRect(-sw / 2, -H / 2, sw, H);
    // cheek walls, with their shadow on the treads
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? -W / 2 : W / 2 - cheek;
      ctx.fillStyle = shade(base, -0.02); ctx.fillRect(x0, -H / 2, cheek, H);
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      for (let y = -H / 2 + u * (0.45 + rng() * 0.2); y < H / 2; y += u * (0.6 + rng() * 0.3)) ctx.fillRect(x0, y, cheek, u * 0.018);
      ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fillRect(x0, -H / 2, cheek * 0.25, H);
      const sx = side < 0 ? -W / 2 + cheek : W / 2 - cheek;
      const g = ctx.createLinearGradient(sx, 0, sx - side * cheek * 0.9, 0);
      g.addColorStop(0, "rgba(0,0,0,0.4)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(side < 0 ? sx : sx - cheek * 0.9, -H / 2, cheek * 0.9, H);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = u * 0.02; ctx.strokeRect(-W / 2, -H / 2, W, H);
    ctx.restore();
  },
  trapdoor(ctx, { w, h, u, rng }) {
    const S = Math.min(w, h) * 0.8;
    woodRect(ctx, -S / 2, -S / 2, S, S, u, rng, "#6e4a2c", { planks: 4 });
    ctx.strokeStyle = "#2e2a26"; ctx.lineWidth = u * 0.04; ctx.strokeRect(-S / 2, -S / 2, S, S);
    ctx.strokeStyle = "#4a4540"; ctx.lineWidth = u * 0.02; circle(ctx, S * 0.25, 0, S * 0.1); ctx.stroke();
  },
  grate(ctx, { w, h, u }) {
    const S = Math.min(w, h) * 0.8;
    ctx.fillStyle = "#0a0908"; ctx.fillRect(-S / 2, -S / 2, S, S);
    ctx.strokeStyle = "#45464a"; ctx.lineWidth = u * 0.04;
    for (let x = -S / 2; x <= S / 2 + 1; x += S / 5) line(ctx, x, -S / 2, x, S / 2);
    for (let y = -S / 2; y <= S / 2 + 1; y += S / 5) line(ctx, -S / 2, y, S / 2, y);
    ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = u * 0.012;
    for (let x = -S / 2; x <= S / 2 + 1; x += S / 5) line(ctx, x - u * 0.012, -S / 2, x - u * 0.012, S / 2);
  },
  banner(ctx, { w, h, u, rng, color }) {
    const base = color || "#8a1f24";
    shadowOn(ctx, u, 0.8);
    ctx.fillStyle = base;
    ctx.beginPath(); ctx.moveTo(-w * 0.32, -h * 0.05); ctx.lineTo(w * 0.32, -h * 0.05); ctx.lineTo(w * 0.32, h * 0.38); ctx.lineTo(0, h * 0.28); ctx.lineTo(-w * 0.32, h * 0.38); ctx.closePath(); ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = "rgba(230,190,90,0.85)"; circle(ctx, 0, h * 0.14, u * 0.08); ctx.fill();
    ctx.fillStyle = "#4a3220"; rr(ctx, -w * 0.4, -h * 0.1, w * 0.8, u * 0.06, u * 0.03); ctx.fill();
    ctx.fillStyle = "#3a3632"; circle(ctx, 0, -h * 0.07, u * 0.06); ctx.fill();
  },
  // ---- lights
  torch(ctx, { w, h, u, rng }) {
    ctx.fillStyle = "#2e2c2a";
    rr(ctx, -u * 0.06, -u * 0.18, u * 0.12, u * 0.3, u * 0.02); ctx.fill();
    ctx.fillStyle = "#5a3c22"; circle(ctx, 0, -u * 0.02, u * 0.06); ctx.fill();
    flame(ctx, 0, -u * 0.04, u * 0.1, rng);
  },
  brazier(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2 * 0.6;
    shadowOn(ctx, u);
    ctx.fillStyle = "#2a2826"; circle(ctx, 0, 0, R); ctx.fill();
    shadowOff(ctx);
    ctx.strokeStyle = "#4a4642"; ctx.lineWidth = u * 0.04; circle(ctx, 0, 0, R * 0.9); ctx.stroke();
    for (let i = 0; i < 18; i++) { ctx.fillStyle = pick(rng, ["#ff6a10", "#ffa030", "#a02a08", "#ffd060"]); circle(ctx, rand(rng, -R, R) * 0.55, rand(rng, -R, R) * 0.55, u * rand(rng, 0.03, 0.06)); ctx.fill(); }
    flame(ctx, 0, 0, R * 0.55, rng);
  },
  campfire(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) / 2 * 0.62;
    ctx.fillStyle = "rgba(20,15,10,0.6)"; circle(ctx, 0, 0, R * 0.95); ctx.fill();
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(rng, -0.1, 0.1);
      ctx.save(); ctx.translate(Math.cos(a) * R, Math.sin(a) * R);
      PROP_DRAW.boulder(ctx, { w: u * 0.2, h: u * 0.17, u: u * 0.5, rng, color: "#77716a" });
      ctx.restore();
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI + rand(rng, -0.2, 0.2);
      ctx.strokeStyle = "#3a2516"; ctx.lineWidth = u * 0.07;
      line(ctx, Math.cos(a) * R * 0.65, Math.sin(a) * R * 0.65, -Math.cos(a) * R * 0.65, -Math.sin(a) * R * 0.65);
    }
    for (let i = 0; i < 12; i++) { ctx.fillStyle = pick(rng, ["#ff6a10", "#ffb030", "#c03008"]); circle(ctx, rand(rng, -R, R) * 0.4, rand(rng, -R, R) * 0.4, u * rand(rng, 0.02, 0.05)); ctx.fill(); }
    flame(ctx, 0, 0, R * 0.5, rng);
  },
  lantern(ctx, { w, h, u, rng }) {
    shadowOn(ctx, u, 0.8);
    ctx.fillStyle = "#2c2a28"; circle(ctx, 0, 0, u * 0.1); ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = "#3a3632"; rr(ctx, -u * 0.09, -u * 0.09, u * 0.18, u * 0.18, u * 0.03); ctx.fill();
    ctx.fillStyle = "#ffd27a"; rr(ctx, -u * 0.055, -u * 0.055, u * 0.11, u * 0.11, u * 0.02); ctx.fill();
    flame(ctx, 0, 0, u * 0.06, rng);
  },
  candles(ctx, { w, h, u, rng }) {
    const n = randInt(rng, 3, 6);
    for (let i = 0; i < n; i++) {
      const x = rand(rng, -w, w) * 0.22, y = rand(rng, -h, h) * 0.22, r = u * rand(rng, 0.03, 0.05);
      shadowOn(ctx, u, 0.4);
      ctx.fillStyle = "#e8dfc8"; circle(ctx, x, y, r); ctx.fill();
      shadowOff(ctx);
      flame(ctx, x, y, r * 0.6, rng);
    }
  },
  // ---- ships
  mast(ctx, { w, h, u, rng }) {
    const R = Math.min(w, h) * 0.22;
    ctx.strokeStyle = "rgba(60,45,30,0.7)"; ctx.lineWidth = Math.max(0.8, u * 0.015);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; line(ctx, 0, 0, Math.cos(a) * w * 0.48, Math.sin(a) * h * 0.48); }
    shadowOn(ctx, u, 1.4);
    circle(ctx, 0, 0, R); ctx.fillStyle = "#6a4529"; ctx.fill();
    shadowOff(ctx);
    ctx.fillStyle = lit(ctx, 0, 0, R, "#8a6040", 0.25); ctx.fill();
    ctx.strokeStyle = "#3a3632"; ctx.lineWidth = u * 0.03; circle(ctx, 0, 0, R * 0.95); ctx.stroke();
  },
  ship_wheel(ctx, { w, h, u }) {
    const R = Math.min(w, h) * 0.36;
    shadowOn(ctx, u, 0.8);
    ctx.strokeStyle = "#6a4529"; ctx.lineWidth = u * 0.05; circle(ctx, 0, 0, R * 0.75); ctx.stroke();
    shadowOff(ctx);
    ctx.lineCap = "round"; ctx.lineWidth = u * 0.035;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; line(ctx, 0, 0, Math.cos(a) * R, Math.sin(a) * R); }
    ctx.fillStyle = "#8a6040"; circle(ctx, 0, 0, R * 0.2); ctx.fill();
  },
  rope(ctx, { w, h, u }) {
    const R = Math.min(w, h) * 0.32;
    shadowOn(ctx, u, 0.6);
    ctx.fillStyle = "#a98a5a"; circle(ctx, 0, 0, R); ctx.fill();
    shadowOff(ctx);
    ctx.strokeStyle = "#7a6038"; ctx.lineWidth = Math.max(0.8, u * 0.014);
    ctx.beginPath();
    for (let t = 0; t < Math.PI * 10; t += 0.1) { const r = (t / (Math.PI * 10)) * R; const x = Math.cos(t) * r, y = Math.sin(t) * r; t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  },
  rowboat(ctx, { w, h, u, rng, color }) {
    const W = w * 0.8, H = h * 0.95;
    const hull = (k) => { ctx.beginPath(); ctx.moveTo(0, -H / 2 * k); ctx.quadraticCurveTo(W / 2 * k, -H * 0.2 * k, W / 2 * k, H * 0.2 * k); ctx.quadraticCurveTo(W * 0.4 * k, H / 2 * k, 0, H / 2 * k); ctx.quadraticCurveTo(-W * 0.4 * k, H / 2 * k, -W / 2 * k, H * 0.2 * k); ctx.quadraticCurveTo(-W / 2 * k, -H * 0.2 * k, 0, -H / 2 * k); ctx.closePath(); };
    shadowOn(ctx, u, 1.2);
    hull(1); ctx.fillStyle = "#4a3220"; ctx.fill();
    shadowOff(ctx);
    hull(0.86); ctx.fillStyle = color || "#8a6040"; ctx.fill();
    ctx.save(); hull(0.86); ctx.clip();
    ctx.strokeStyle = "rgba(40,24,12,0.5)"; ctx.lineWidth = u * 0.012;
    for (let x = -W / 2; x < W / 2; x += u * 0.12) line(ctx, x, -H / 2, x, H / 2);
    ctx.restore();
    for (const y of [-H * 0.12, H * 0.18]) woodRect(ctx, -W * 0.4, y, W * 0.8, u * 0.12, u, rng, "#6a4529", { planks: 1 });
  },
  // an asset whose picture isn't available here (another browser, or the command line)
  asset(ctx, { w, h, u, o }) {
    ctx.save();
    ctx.fillStyle = "rgba(120,90,200,0.18)";
    ctx.strokeStyle = "rgba(200,180,255,0.9)";
    ctx.lineWidth = Math.max(1, u * 0.03);
    ctx.setLineDash([u * 0.12, u * 0.08]);
    ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    const name = String(o?.asset || "asset").split(/[\\/]/).pop().replace(/\.(png|webp|jpe?g)$/i, "");
    const size = Math.max(7, Math.min(u * 0.22, (w * 1.6) / Math.max(4, name.length)));
    ctx.font = `${size}px sans-serif`; ctx.fillStyle = "#efe8ff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(name.length > 28 ? name.slice(0, 27) + "…" : name, 0, 0, w * 0.95);
    ctx.restore();
  },
};

// Pictures from the user's own asset folder, by asset key (filled in the browser by
// assets/library.js; empty in Node, where asset objects fall back to their type)
export const ASSET_IMAGES = new Map();
const keyOf = (ref) => String(ref || "").split(/[\\/]/).pop().replace(/\.(png|webp|jpe?g)$/i, "").trim().toLowerCase();
export function assetImage(ref) { return ref ? ASSET_IMAGES.get(keyOf(ref)) || null : null; }

function drawAssetImage(ctx, o, u, a) {
  ctx.save();
  ctx.translate(o.x * u, o.y * u);
  if (o.rotation) ctx.rotate((o.rotation * Math.PI) / 180);
  if (o.flip) ctx.scale(-1, 1);
  const w = o.w * u, h = o.h * u;
  ctx.imageSmoothingEnabled = true;
  try { ctx.imageSmoothingQuality = "high"; } catch {}
  if (o.opacity != null) ctx.globalAlpha = o.opacity;
  ctx.drawImage(a.img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

export function drawProp(ctx, o, u, rng) {
  const a = o.asset ? assetImage(o.asset) : null;
  if (a) return drawAssetImage(ctx, o, u, a);
  const fn = PROP_DRAW[o.type];
  if (!fn) return;
  ctx.save();
  ctx.translate(o.x * u, o.y * u);
  if (o.rotation) ctx.rotate((o.rotation * Math.PI) / 180);
  fn(ctx, { w: o.w * u, h: o.h * u, u, rng, color: o.color, variant: o.variant, o });
  ctx.restore();
}
