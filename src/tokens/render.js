// Token renderer: procedural creatures in two styles (top-down, portrait),
// or the user's own image, inside an allegiance-coloured ring.
// Runs in the browser and in Node (env.createCanvas).

import { ALLEGIANCE, SIZES } from "./catalog.js";
import { mulberry32, rand, pick, shade, hexToRgb } from "../noise.js";

import { TAU, circle, ell, poly, line, rr, lit, lin, fillStroke, shadowOn, shadowOff, capsule, taper, horn, rgba, glow, METAL, DARKMETAL, WOOD, OUT } from "./draw.js";
import { topQuadruped, topPerson } from "./art.js";
import { portraitPerson } from "./portrait.js";
import { topHead, topDragon as dragonTop, topSerpent as serpentTop, topBird as birdTop, topSpider as spiderTop } from "./topdown.js";
import { portraitAnimal, portraitBird as birdPortrait, portraitSerpent as serpentPortrait, portraitDragon as dragonPortrait, portraitSpider as spiderPortrait } from "./portrait_animals.js";

// ---------------------------------------------------------------- top-down pieces

const hashSeed = (L) => { const s = `${L.weapon}${L.offhand}${L.outfit}`; let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

function topHumanoid(ctx, k, L, rng, skeleton = false) {
  topPerson(ctx, k, L, rng, skeleton, () => topHead(ctx, k, L, skeleton ? L.bone : L.skin, skeleton, rng));
}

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

// ---------------------------------------------------------------- portraits

// ---------------------------------------------------------------- frame + entry

const TOP = { humanoid: (c, k, L, r) => topHumanoid(c, k, L, r), skeleton: (c, k, L, r) => topHumanoid(c, k, L, r, true), beast: topQuadruped, dragon: dragonTop, spider: spiderTop, ooze: topOoze, elemental: topElemental, bird: birdTop, serpent: serpentTop };
const PORTRAIT = { humanoid: (c, k, L, r) => portraitPerson(c, k, L, r), skeleton: (c, k, L, r) => portraitPerson(c, k, L, r, true), beast: portraitAnimal, dragon: dragonPortrait, spider: spiderPortrait, ooze: (c, k, L, r) => topOoze(c, k, L, r, true), elemental: (c, k, L, r) => topElemental(c, k, L, r, true), bird: birdPortrait, serpent: serpentPortrait };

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
    const k = inner * (person ? (portrait || round ? 1.2 : 1.02) : portrait ? 1.0 : token.body === "beast" ? 1.0 : 0.95);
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
