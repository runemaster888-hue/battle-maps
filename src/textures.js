// Procedural, seamless ground textures. Each material builds a tile (a few
// squares across) that the renderer repeats as a pattern; large-scale
// variation is added later over the whole map so the repeat doesn't show.

import { MATERIALS } from "./catalog.js";
import { PHOTOS } from "./photos.js";
import { rngFor, rand, randInt, pick, tileField, makeFbm, ramp, clamp, smoothstep } from "./noise.js";

const cache = new Map();

// photo = use the photo pack (src/photos.js) when it has this material
export function getTexture(env, material, ppc, seed, photo = true) {
  const p = photo ? PHOTOS.get(material) : null;
  const k = `${material}|${ppc}|${seed}|${p ? "photo" : "paint"}`;
  if (cache.has(k)) return cache.get(k);
  if (p) {
    const canvas = photoTile(env, p, ppc, rngFor(seed, "photo", material));
    cache.set(k, canvas);
    if (cache.size > 80) cache.delete(cache.keys().next().value);
    return canvas;
  }
  const cells = MATERIALS[material]?.tile || 4;
  const S = Math.max(8, Math.round(cells * ppc));
  const canvas = env.createCanvas(S, S);
  const ctx = canvas.getContext("2d");
  const rng = rngFor(seed, "tex", material);
  (BUILDERS[material] || BUILDERS.dirt)(ctx, { S, ppc, cells, rng, env });
  cache.set(k, canvas);
  if (cache.size > 80) cache.delete(cache.keys().next().value);
  return canvas;
}

export function clearTextureCache() { cache.clear(); }

// ---- photo tiles -------------------------------------------------------------
// The photo itself repeats every p.cells squares, which shows on a big map. So:
//   scatter: a tile several repeats wide, re-sampled with soft patches taken from
//            random spots of the (seamless) photo, so the repeat gets lost
//   slabs:   square slabs of p.slab squares, each cut from a random spot, with seams
//   plain:   the photo as is (patterns with a grid of their own: planks, tiles)

function photoScaled(env, p, ppc) {
  const P = Math.max(8, Math.round(p.cells * ppc));
  const c = env.createCanvas(P, P);
  const x = c.getContext("2d");
  x.imageSmoothingEnabled = true;
  try { x.imageSmoothingQuality = "high"; } catch {}
  x.drawImage(p.img, 0, 0, P, P);
  return c;
}

// copy a size×size window starting at (sx, sy) of a seamless tile, wrapping around
function wrappedWindow(env, src, sx, sy, size) {
  const P = src.width;
  const c = env.createCanvas(size, size);
  const x = c.getContext("2d");
  sx = ((Math.floor(sx) % P) + P) % P; sy = ((Math.floor(sy) % P) + P) % P;
  for (let oy = -sy; oy < size; oy += P) for (let ox = -sx; ox < size; ox += P) x.drawImage(src, ox, oy);
  return c;
}

function photoTile(env, p, ppc, rng) {
  const src = photoScaled(env, p, ppc);
  const P = src.width;
  if (p.mode === "slabs") {
    const slab = Math.max(0.5, +p.slab || 1);
    const n = Math.max(2, Math.round(4 / slab));
    const L = Math.round(slab * ppc), S = L * n;
    const canvas = env.createCanvas(S, S);
    const ctx = canvas.getContext("2d");
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      ctx.drawImage(wrappedWindow(env, src, rng() * P, rng() * P, L), i * L, j * L);
      const v = rand(rng, -0.07, 0.07);
      ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
      ctx.fillRect(i * L, j * L, L, L);
    }
    const lw = Math.max(1, ppc * 0.02);
    ctx.fillStyle = "rgba(25,22,20,0.45)";
    for (let i = 0; i < n; i++) { ctx.fillRect(i * L, 0, lw, S); ctx.fillRect(0, i * L, S, lw); }
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    for (let i = 0; i < n; i++) { ctx.fillRect(i * L + lw, 0, lw * 0.6, S); ctx.fillRect(0, i * L + lw, S, lw * 0.6); }
    return canvas;
  }
  if (p.mode !== "scatter") return src;
  // tile of k repeats, at least ~5 squares across, capped so huge ppc stays cheap
  const k = Math.max(2, Math.min(4, Math.ceil(5 / p.cells)));
  const S = P * k;
  if (S > 2600) return src;
  const canvas = env.createCanvas(S, S);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = ctx.createPattern(src, "repeat");
  ctx.fillRect(0, 0, S, S);
  const r = Math.round(P * 0.42), D = r * 2;
  const mask = env.createCanvas(D, D);
  const mctx = mask.getContext("2d");
  const g = mctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.55, "rgba(0,0,0,0.9)"); g.addColorStop(1, "rgba(0,0,0,0)");
  mctx.fillStyle = g; mctx.fillRect(0, 0, D, D);
  const count = Math.round(k * k * 4.5);
  for (let i = 0; i < count; i++) {
    const patch = wrappedWindow(env, src, rng() * P, rng() * P, D);
    const pc = patch.getContext("2d");
    pc.globalCompositeOperation = "destination-in";
    pc.drawImage(mask, 0, 0);
    const x = rng() * S - r, y = rng() * S - r;
    for (const dx of [0, -S, S]) for (const dy of [0, -S, S]) {
      if (x + dx > S || x + dx + D < 0 || y + dy > S || y + dy + D < 0) continue;
      ctx.drawImage(patch, x + dx, y + dy);
    }
  }
  return canvas;
}

// ---- helpers ---------------------------------------------------------------

function fieldToCtx(ctx, S, fn) {
  const img = ctx.createImageData(S, S);
  const d = img.data;
  for (let y = 0, i = 0; y < S; y++) {
    for (let x = 0; x < S; x++, i += 4) {
      const c = fn(x, y, y * S + x);
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// Base colour from fractal noise through a colour ramp
function noiseRamp(ctx, { S, rng }, stops, { cells = 5, octaves = 5, persistence = 0.55, contrast = 1 } = {}) {
  const f = tileField(rng, S, cells, octaves, persistence);
  fieldToCtx(ctx, S, (x, y, i) => ramp(stops, 0.5 + (f[i] - 0.5) * contrast));
  return f;
}

// Draw fn at the tile position and its wrapped copies so features stay seamless
function wrap(S, x, y, r, fn) {
  for (const dx of [0, -S, S]) {
    if (dx && !((dx < 0 && x + r > S) || (dx > 0 && x - r < 0))) continue;
    for (const dy of [0, -S, S]) {
      if (dy && !((dy < 0 && y + r > S) || (dy > 0 && y - r < 0))) continue;
      fn(x + dx, y + dy);
    }
  }
}

function speckle(ctx, { S, ppc, cells, rng }, count, colors, rMin, rMax, alpha = 0.5) {
  for (let i = 0; i < count; i++) {
    const x = rng() * S, y = rng() * S, r = Math.max(0.5, rand(rng, rMin, rMax) * ppc);
    ctx.fillStyle = pick(rng, colors);
    ctx.globalAlpha = alpha * rand(rng, 0.5, 1);
    wrap(S, x, y, r, (px, py) => { ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); });
  }
  ctx.globalAlpha = 1;
}

function pebbles(ctx, o, count, colors, rMin, rMax) {
  const { S, ppc, rng } = o;
  for (let i = 0; i < count; i++) {
    const x = rng() * S, y = rng() * S;
    const rx = rand(rng, rMin, rMax) * ppc, ry = rx * rand(rng, 0.6, 1), a = rng() * Math.PI;
    const col = pick(rng, colors);
    wrap(S, x, y, rx + 2, (px, py) => {
      ctx.save();
      ctx.translate(px, py); ctx.rotate(a);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath(); ctx.ellipse(rx * 0.18, ry * 0.25, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath(); ctx.ellipse(-rx * 0.25, -ry * 0.3, rx * 0.5, ry * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }
}

function cracks(ctx, o, count, color, width, len) {
  const { S, ppc, rng } = o;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < count; i++) {
    let x = rng() * S, y = rng() * S, a = rng() * Math.PI * 2;
    const steps = randInt(rng, 3, 7);
    const pts = [[x, y]];
    for (let k = 0; k < steps; k++) {
      a += rand(rng, -0.8, 0.8);
      const l = rand(rng, 0.3, 1) * len * ppc / steps;
      x += Math.cos(a) * l; y += Math.sin(a) * l;
      pts.push([x, y]);
    }
    ctx.lineWidth = Math.max(0.6, width * ppc);
    const cx = pts[0][0], cy = pts[0][1];
    wrap(S, cx, cy, len * ppc, (px, py) => {
      ctx.beginPath();
      pts.forEach(([qx, qy], j) => (j ? ctx.lineTo(qx - cx + px, qy - cy + py) : ctx.moveTo(px, py)));
      ctx.stroke();
    });
  }
}

// grain overlay: tileable noise composited with overlay blend
function grain(ctx, o, strength = 0.25, cells = 24, octaves = 3) {
  const { S, env, rng } = o;
  const c = env.createCanvas(S, S);
  const g = c.getContext("2d");
  const f = tileField(rng, S, cells, octaves, 0.6);
  fieldToCtx(g, S, (x, y, i) => { const v = 128 + (f[i] - 0.5) * 255; return [v, v, v]; });
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = strength;
  ctx.drawImage(c, 0, 0);
  ctx.restore();
}

// anisotropic tileable noise (separate periods in x and y)
function aniso(rng, px, py, octaves = 3) {
  const layers = [];
  for (let o = 0; o < octaves; o++) {
    const nx = px * 2 ** o, ny = py * 2 ** o;
    const g = new Float32Array(nx * ny);
    for (let i = 0; i < g.length; i++) g[i] = rng();
    layers.push({ g, nx, ny });
  }
  const f = (t) => t * t * (3 - 2 * t);
  return (u, v) => { // u,v in 0..1 over the tile
    let s = 0, amp = 1, norm = 0;
    for (const { g, nx, ny } of layers) {
      const x = u * nx, y = v * ny;
      const xi = Math.floor(x), yi = Math.floor(y), xf = f(x - xi), yf = f(y - yi);
      const x0 = ((xi % nx) + nx) % nx, y0 = ((yi % ny) + ny) % ny, x1 = (x0 + 1) % nx, y1 = (y0 + 1) % ny;
      const a = g[y0 * nx + x0], b = g[y0 * nx + x1], c = g[y1 * nx + x0], d = g[y1 * nx + x1];
      s += (a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf) * amp;
      norm += amp; amp *= 0.5;
    }
    return s / norm;
  };
}

function polyPath(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

// Slab/brick floors: cells = list of rects [x,y,w,h] in px. Seamless if rects wrap.
function slabs(ctx, o, rects, palette, { mortar = "#2a2622", gap = 0.03, jitter = 0.02, bevel = 0.35, crackChance = 0.12 } = {}) {
  const { S, ppc, rng } = o;
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, S, S);
  const g = Math.max(1, gap * ppc), j = jitter * ppc;
  for (const [x, y, w, h] of rects) {
    const col = pick(rng, palette);
    const tint = rand(rng, -0.08, 0.08);
    const jit = () => rand(rng, -j, j);
    const pts = [[x + g + jit(), y + g + jit()], [x + w - g + jit(), y + g + jit()], [x + w - g + jit(), y + h - g + jit()], [x + g + jit(), y + h - g + jit()]];
    const crack = rng() < crackChance;
    const crackSeed = rng();
    wrap(S, x + w / 2, y + h / 2, Math.max(w, h) / 2 + 2, (px, py) => {
      const dx = px - (x + w / 2), dy = py - (y + h / 2);
      const p = pts.map(([a, b]) => [a + dx, b + dy]);
      polyPath(ctx, p);
      ctx.fillStyle = col;
      ctx.fill();
      if (tint) { ctx.fillStyle = tint > 0 ? `rgba(255,255,255,${tint})` : `rgba(0,0,0,${-tint})`; ctx.fill(); }
      // bevel: light top-left, dark bottom-right
      ctx.lineWidth = Math.max(1, ppc * 0.018);
      ctx.strokeStyle = `rgba(255,255,255,${0.12 * bevel / 0.35})`;
      ctx.beginPath(); ctx.moveTo(p[3][0], p[3][1]); ctx.lineTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); ctx.stroke();
      ctx.strokeStyle = `rgba(0,0,0,${0.3 * bevel / 0.35})`;
      ctx.beginPath(); ctx.moveTo(p[1][0], p[1][1]); ctx.lineTo(p[2][0], p[2][1]); ctx.lineTo(p[3][0], p[3][1]); ctx.stroke();
      if (crack) {
        const r2 = rngFor(crackSeed);
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.lineWidth = Math.max(0.6, ppc * 0.008);
        ctx.beginPath();
        let cx = p[0][0] + w * rand(r2, 0.2, 0.8), cy = p[0][1];
        ctx.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) { cx += rand(r2, -0.15, 0.15) * w; cy += h * rand(r2, 0.15, 0.3); ctx.lineTo(cx, cy); }
        ctx.stroke();
      }
    });
  }
}

// ---- materials -------------------------------------------------------------

const BUILDERS = {
  grass(ctx, o) {
    const { S, ppc, cells, rng } = o;
    const f = tileField(rng, S, 12, 5, 0.6);
    const dry = tileField(rng, S, 4, 3, 0.5);
    const stops = ["#34501f", "#3f5f27", "#4b6d2d", "#567a33", "#62863a"];
    fieldToCtx(ctx, S, (x, y, i) => {
      const c = ramp(stops, 0.5 + (f[i] - 0.5) * 0.9);
      const t = smoothstep(0.62, 0.9, dry[i]) * 0.45;
      return [c[0] + (138 - c[0]) * t, c[1] + (140 - c[1]) * t, c[2] + (70 - c[2]) * t];
    });
    const n = Math.round(cells * cells * 900 * clamp(ppc / 150, 0.25, 1));
    const cols = ["#243a14", "#2e4a1a", "#3f6125", "#4f7430", "#6c9242", "#86ab55", "#9ab865"];
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const x = rng() * S, y = rng() * S, a = rng() * Math.PI * 2, l = rand(rng, 0.03, 0.075) * ppc;
      ctx.strokeStyle = pick(rng, cols);
      ctx.globalAlpha = rand(rng, 0.35, 0.7);
      ctx.lineWidth = Math.max(0.7, ppc * rand(rng, 0.008, 0.016));
      wrap(S, x, y, l, (px, py) => { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); ctx.stroke(); });
    }
    ctx.globalAlpha = 1;
    speckle(ctx, o, cells * cells * 1.5, ["#e8e2a0", "#f2f0e6", "#d9c25a"], 0.008, 0.016, 0.8);
  },
  dirt(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#4a3625", "#5a4330", "#6b523a", "#7c6145", "#8b6e50"], { cells: 5, contrast: 1.2 });
    speckle(ctx, o, cells * cells * 260, ["#3b2b1d", "#9a7f60", "#5b4632"], 0.004, 0.012, 0.5);
    pebbles(ctx, o, cells * cells * 4, ["#7d7466", "#8a7d68", "#6b6153", "#9a8f7c"], 0.02, 0.055);
    grain(ctx, o, 0.2);
  },
  mud(ctx, o) {
    const { S, ppc, cells, rng } = o;
    noiseRamp(ctx, o, ["#3a2c20", "#463526", "#523f2d", "#5e4934", "#6a533b"], { cells: 6, contrast: 1.2 });
    for (let i = 0; i < cells * cells * 0.8; i++) {
      const x = rng() * S, y = rng() * S, rx = rand(rng, 0.15, 0.45) * ppc, ry = rx * rand(rng, 0.4, 0.8), a = rng() * Math.PI;
      wrap(S, x, y, rx, (px, py) => {
        ctx.save(); ctx.translate(px, py); ctx.rotate(a);
        ctx.fillStyle = "rgba(20,14,9,0.45)";
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(200,190,170,0.12)"; ctx.lineWidth = Math.max(1, ppc * 0.012);
        ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.92, ry * 0.85, 0, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
        ctx.restore();
      });
    }
    speckle(ctx, o, cells * cells * 120, ["#1f1710", "#6a563f"], 0.004, 0.01, 0.4);
    grain(ctx, o, 0.25);
  },
  sand(ctx, o) {
    const { S, ppc, cells, rng } = o;
    noiseRamp(ctx, o, ["#b39563", "#c2a571", "#cfb37f", "#dbc08d", "#e4cb9a"], { cells: 4, contrast: 1.1 });
    ctx.lineCap = "round";
    for (let i = 0; i < cells * 5; i++) {
      const x = rng() * S, y = rng() * S, l = rand(rng, 0.6, 1.4) * ppc, amp = ppc * 0.05;
      wrap(S, x, y, l, (px, py) => {
        for (const [col, off] of [["rgba(120,95,60,0.13)", 0], ["rgba(255,245,220,0.13)", ppc * 0.02]]) {
          ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, ppc * 0.018);
          ctx.beginPath();
          for (let k = 0; k <= 12; k++) {
            const t = k / 12, qx = px + (t - 0.5) * l, qy = py + off + Math.sin(t * Math.PI) * amp;
            k ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy);
          }
          ctx.stroke();
        }
      });
    }
    speckle(ctx, o, cells * cells * 400, ["#8f7449", "#f1e0b8", "#a88a5a"], 0.003, 0.007, 0.5);
  },
  snow(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#b9c7d6", "#cdd8e3", "#dee6ee", "#ecf1f6", "#f8fbfd"], { cells: 4, contrast: 1.2 });
    speckle(ctx, o, cells * cells * 40, ["#a9b9cc"], 0.03, 0.09, 0.12);
    speckle(ctx, o, cells * cells * 120, ["#ffffff"], 0.004, 0.009, 0.9);
    grain(ctx, o, 0.12);
  },
  gravel(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#4b463f", "#575149", "#635c53", "#6f675d"], { cells: 6 });
    pebbles(ctx, o, cells * cells * 170, ["#7a746b", "#8c857a", "#6a645c", "#9a9285", "#837865", "#5d5851"], 0.025, 0.065);
    grain(ctx, o, 0.2);
  },
  ash(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#2f2c29", "#3b3834", "#48443f", "#55514b", "#625d57"], { cells: 5, contrast: 1.3 });
    speckle(ctx, o, cells * cells * 200, ["#1d1b19", "#77726b"], 0.004, 0.01, 0.5);
    speckle(ctx, o, cells * cells * 6, ["#ff7a1a", "#ffb03a"], 0.006, 0.012, 0.9);
    cracks(ctx, o, cells * 2, "rgba(15,12,10,0.5)", 0.01, 0.9);
  },
  marsh(ctx, o) {
    const { S, ppc, cells, rng } = o;
    const f = tileField(rng, S, 4, 5, 0.55);
    const w = tileField(rng, S, 3, 4, 0.5);
    fieldToCtx(ctx, S, (x, y, i) => {
      const water = smoothstep(0.45, 0.6, w[i]);
      const g = ramp(["#3b4a26", "#4a5a2e", "#586a37"], f[i]);
      const m = ramp(["#26301f", "#2f3b28", "#3a4832"], f[i]);
      return [g[0] + (m[0] - g[0]) * water, g[1] + (m[1] - g[1]) * water, g[2] + (m[2] - g[2]) * water];
    });
    speckle(ctx, o, cells * cells * 30, ["#6f8a3a", "#7f9a45"], 0.01, 0.03, 0.5);
    ctx.lineCap = "round";
    for (let i = 0; i < cells * cells * 3; i++) {
      const x = rng() * S, y = rng() * S, n = randInt(rng, 5, 11);
      wrap(S, x, y, ppc * 0.2, (px, py) => {
        for (let k = 0; k < n; k++) {
          const a = rng() * Math.PI * 2, l = rand(rng, 0.06, 0.16) * ppc;
          ctx.strokeStyle = pick(rng, ["#2c3a17", "#556b2b", "#7c8d3c"]);
          ctx.lineWidth = Math.max(0.8, ppc * 0.012);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); ctx.stroke();
        }
      });
    }
  },
  water(ctx, o) { waterLike(ctx, o, ["#24505a", "#295b64", "#2f666e", "#357079", "#3c7a82"], 0.12); },
  deepwater(ctx, o) { waterLike(ctx, o, ["#0b2333", "#0f2c3f", "#13354a", "#183e55", "#1d4760"], 0.08); },
  ice(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#8fbcd0", "#a6cee0", "#bcdeec", "#d2ebf5", "#e6f5fb"], { cells: 3, contrast: 1.2 });
    cracks(ctx, o, cells * 3, "rgba(255,255,255,0.55)", 0.008, 1.4);
    cracks(ctx, o, cells * 2, "rgba(40,90,120,0.35)", 0.006, 1.0);
    speckle(ctx, o, cells * cells * 60, ["#ffffff"], 0.004, 0.01, 0.6);
    grain(ctx, o, 0.1);
  },
  lava(ctx, o) {
    const { S, rng, cells } = o;
    const crust = tileField(rng, S, 5, 5, 0.55);
    const veins = tileField(rng, S, 3, 4, 0.5);
    const veins2 = tileField(rng, S, 6, 3, 0.5);
    fieldToCtx(ctx, S, (x, y, i) => {
      const r1 = 1 - Math.abs(veins[i] * 2 - 1), r2 = 1 - Math.abs(veins2[i] * 2 - 1);
      const ridge = Math.max(r1, r2 * 0.92);
      const hot = smoothstep(0.8, 0.97, ridge);
      const base = ramp(["#140906", "#1f0e09", "#2c150d", "#3a1c11"], crust[i]);
      const glow = ramp(["#6b1804", "#b83506", "#f06a10", "#ffb030", "#ffe08a"], smoothstep(0.8, 1, ridge));
      const halo = smoothstep(0.6, 0.85, ridge) * 0.35;
      const t = Math.max(hot, halo);
      return [base[0] + (glow[0] - base[0]) * t, base[1] + (glow[1] - base[1]) * t, base[2] + (glow[2] - base[2]) * t];
    });
    speckle(ctx, o, cells * cells * 10, ["#ffcf60"], 0.004, 0.01, 0.8);
  },
  cave(ctx, o) {
    const { cells } = o;
    noiseRamp(ctx, o, ["#2a2622", "#35302b", "#403a34", "#4b443d", "#564e45"], { cells: 5, contrast: 1.25 });
    cracks(ctx, o, cells * 3, "rgba(10,8,6,0.5)", 0.01, 0.8);
    speckle(ctx, o, cells * cells * 180, ["#1a1714", "#6b6258"], 0.004, 0.01, 0.45);
    pebbles(ctx, o, cells * cells * 5, ["#5a5249", "#655c51", "#4d463f"], 0.02, 0.06);
    grain(ctx, o, 0.22);
  },
  rock(ctx, o) {
    const { S, ppc, cells, rng } = o;
    const f = tileField(rng, S, 4, 6, 0.6);
    fieldToCtx(ctx, S, (x, y, i) => {
      const r = 1 - Math.abs(f[i] * 2 - 1);
      return ramp(["#121110", "#1b1916", "#25221e", "#302c27", "#3c3731"], r * 0.9 + f[i] * 0.1);
    });
    // lumpy rock facets
    for (let i = 0; i < cells * cells * 6; i++) {
      const x = rng() * S, y = rng() * S, r = rand(rng, 0.15, 0.5) * ppc;
      wrap(S, x, y, r, (px, py) => {
        const g = ctx.createRadialGradient(px - r * 0.35, py - r * 0.35, r * 0.05, px, py, r);
        g.addColorStop(0, "rgba(120,110,98,0.28)");
        g.addColorStop(0.6, "rgba(60,55,48,0.08)");
        g.addColorStop(1, "rgba(0,0,0,0.25)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      });
    }
    cracks(ctx, o, cells * 4, "rgba(0,0,0,0.55)", 0.012, 0.9);
    grain(ctx, o, 0.3);
  },
  cobble(ctx, o) {
    const { S, ppc, cells, rng } = o;
    const per = Math.max(2, Math.round(cells * 4)); // stones across the tile
    const sp = S / per;
    const pts = [], cols = [];
    const pal = [[116, 112, 106], [124, 119, 111], [104, 101, 96], [130, 124, 114], [111, 107, 100], [97, 94, 90], [119, 112, 103]];
    for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) {
      pts.push([(i + 0.5 + rand(rng, -0.32, 0.32)) * sp, (j + 0.5 + rand(rng, -0.32, 0.32)) * sp]);
      const off = rand(rng, -12, 12);
      cols.push(pick(rng, pal).map((c) => c + off));
    }
    const g = tileField(rng, S, 20, 3, 0.6);
    const mortar = Math.max(1, ppc * 0.026);
    fieldToCtx(ctx, S, (x, y, idx) => {
      const ci = Math.floor(x / sp), cj = Math.floor(y / sp);
      let d1 = 1e9, d2 = 1e9, best = 0;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
        let ii = ci + di, jj = cj + dj, ox = 0, oy = 0;
        if (ii < 0) { ii += per; ox = -S; } else if (ii >= per) { ii -= per; ox = S; }
        if (jj < 0) { jj += per; oy = -S; } else if (jj >= per) { jj -= per; oy = S; }
        const k = jj * per + ii;
        const d = Math.hypot(x - (pts[k][0] + ox), y - (pts[k][1] + oy));
        if (d < d1) { d2 = d1; d1 = d; best = k; } else if (d < d2) d2 = d;
      }
      const edge = (d2 - d1) / 2;
      const gr = (g[idx] - 0.5) * 26;
      if (edge < mortar) {
        const t = edge / mortar;
        return [52 + gr * 0.4 + t * 10, 47 + gr * 0.4 + t * 8, 41 + gr * 0.4 + t * 6];
      }
      const c = cols[best];
      const dome = 1 - Math.min(1, d1 / (sp * 0.75)) * 0.35;
      const rim = smoothstep(mortar, mortar * 2.2, edge);
      const shade = (0.72 + 0.28 * rim) * (0.85 + 0.25 * dome);
      return [c[0] * shade + gr, c[1] * shade + gr, c[2] * shade + gr];
    });
  },
  flagstone(ctx, o) {
    const { S, ppc, rng } = o;
    const rows = Math.max(1, Math.round(S / (ppc * 0.62)));
    const rh = S / rows;
    const rects = [];
    for (let r = 0; r < rows; r++) {
      let x = rand(rng, 0, ppc), total = 0;
      while (total < S - ppc * 0.4) {
        let w = rand(rng, 0.55, 1.35) * ppc;
        if (S - total - w < ppc * 0.4) w = S - total;
        rects.push([(x + total) % S, r * rh, w, rh]);
        total += w;
      }
    }
    slabs(ctx, o, rects, ["#7d776d", "#8a8377", "#726c63", "#958c7d", "#80796c", "#6c675f", "#8f8372"], { mortar: "#2f2b26", gap: 0.03, jitter: 0.025 });
    grain(ctx, o, 0.32, 18, 4);
    cracks(ctx, o, 3, "rgba(0,0,0,0.25)", 0.006, 0.5);
  },
  stone(ctx, o) {
    const { S, ppc, cells } = o;
    const rects = [];
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) rects.push([i * ppc, j * ppc, ppc, ppc]);
    slabs(ctx, o, rects, ["#5e5a54", "#68635c", "#55514c", "#706a61", "#625d56", "#59544d"], { mortar: "#211e1b", gap: 0.022, jitter: 0.012, crackChance: 0.18 });
    grain(ctx, o, 0.35, 16, 4);
  },
  tile(ctx, o) {
    const { S, ppc, cells } = o;
    const n = cells * 2, t = S / n;
    const rects = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) rects.push([i * t, j * t, t, t]);
    slabs(ctx, o, rects, ["#a8835e", "#b28d66", "#9d7a56", "#b9946c", "#a47f5a"], { mortar: "#4d3f31", gap: 0.025, jitter: 0.006, crackChance: 0.06, bevel: 0.3 });
    grain(ctx, o, 0.25, 20, 3);
  },
  marble(ctx, o) {
    const { S, ppc, cells, rng } = o;
    const f = makeFbm(rng, { octaves: 5, period: 4 });
    const k = 4 / S;
    fieldToCtx(ctx, S, (x, y) => {
      const n = f(x * k, y * k);
      const v = Math.abs(Math.sin((x / S) * Math.PI * 2 * 2 + (y / S) * Math.PI * 2 + n * 9));
      const vein = 1 - smoothstep(0, 0.09, v);
      const base = ramp(["#aaa59c", "#b7b2a9", "#c3bfb7", "#cecac2"], n);
      const dark = [138, 132, 124];
      return [base[0] + (dark[0] - base[0]) * vein * 0.7, base[1] + (dark[1] - base[1]) * vein * 0.7, base[2] + (dark[2] - base[2]) * vein * 0.7];
    });
    ctx.strokeStyle = "rgba(70,64,58,0.55)";
    ctx.lineWidth = Math.max(1, ppc * 0.014);
    for (let i = 0; i <= cells; i++) {
      ctx.beginPath(); ctx.moveTo(i * ppc, 0); ctx.lineTo(i * ppc, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * ppc); ctx.lineTo(S, i * ppc); ctx.stroke();
    }
  },
  wood(ctx, o) {
    const { S, ppc, cells, rng } = o;
    const rowsN = cells * 4;
    const ph = S / rowsN;
    const g = aniso(rng, 3, rowsN * 6, 3);
    const plankCols = [[122, 82, 50], [134, 89, 58], [110, 74, 45], [143, 100, 64], [127, 86, 54], [116, 80, 52]];
    // per-row plank layout (seamless: lengths sum to S)
    const rowPlanks = [];
    for (let r = 0; r < rowsN; r++) {
      const starts = [];
      let x = rand(rng, 0, S), total = 0;
      while (total < S) {
        let l = rand(rng, 1.5, 3.5) * ppc;
        if (S - total - l < ppc * 0.8) l = S - total;
        starts.push({ x: (x + total) % S, l, col: pick(rng, plankCols).map((c) => c + rand(rng, -8, 8)) });
        total += l;
      }
      rowPlanks.push(starts);
    }
    const gap = Math.max(1, ppc * 0.012);
    fieldToCtx(ctx, S, (x, y) => {
      const r = Math.min(rowsN - 1, Math.floor(y / ph));
      const planks = rowPlanks[r];
      let p = planks[0];
      for (const q of planks) { const rel = (x - q.x + S) % S; if (rel < q.l) { p = q; break; } }
      const rel = (x - p.x + S) % S;
      const yIn = y - r * ph;
      if (yIn < gap || rel < gap) return [38, 26, 18];
      const n = g(x / S, y / S);
      const lines = Math.abs(Math.sin(n * 40 + (yIn / ph) * 2));
      const shadeV = 0.82 + 0.18 * lines + (yIn < gap * 2.5 ? -0.12 : 0) + (yIn > ph - gap * 2 ? -0.1 : 0);
      return [p.col[0] * shadeV, p.col[1] * shadeV, p.col[2] * shadeV];
    });
    // nails at plank ends
    ctx.fillStyle = "rgba(30,22,16,0.7)";
    rowPlanks.forEach((planks, r) => {
      for (const q of planks) {
        for (const yy of [0.3, 0.7]) {
          const nx = (q.x + ppc * 0.07) % S, ny = r * ph + ph * yy;
          ctx.beginPath(); ctx.arc(nx, ny, Math.max(0.7, ppc * 0.008), 0, Math.PI * 2); ctx.fill();
        }
      }
    });
  },
};

function waterLike(ctx, o, stops, causticStrength) {
  const { S, rng, cells } = o;
  const f = tileField(rng, S, 3, 4, 0.55);
  const c1 = tileField(rng, S, 7, 3, 0.5);
  const c2 = tileField(rng, S, 5, 3, 0.5);
  fieldToCtx(ctx, S, (x, y, i) => {
    const base = ramp(stops, f[i]);
    const r1 = 1 - Math.abs(c1[i] * 2 - 1), r2 = 1 - Math.abs(c2[i] * 2 - 1);
    const c = Math.pow(Math.max(r1, r2), 16) * causticStrength * 200;
    return [base[0] + c * 0.7, base[1] + c * 0.9, base[2] + c];
  });
  speckle(ctx, o, cells * cells * 6, ["#cfe9f2"], 0.004, 0.01, 0.5);
}
