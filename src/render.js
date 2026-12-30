// Map renderer: battlemap/1 JSON -> full-colour canvas. Runs in the browser
// (editor, Owlbear extension) and in Node (Claude's preview tool) through an
// injected env: { createCanvas(w, h) }.

import { MATERIALS, WALLS, DOORS, PROPS } from "./catalog.js";
import { normalize, markerColor } from "./spec.js";
import { shapeBounds, roomPolygon, traceShape, tracePoly, renderWalls, doorHost, shapePolygon, pointInPoly } from "./geometry.js";
import { getTexture } from "./textures.js";
import { loadPhotos } from "./photos.js";
import { drawProp, assetImage } from "./props.js";
import { rngFor, makeFbm, blurField, smoothstep, clamp, rand, pick, shade, hexToRgb } from "./noise.js";

const FONT = '"DejaVu Sans", "Segoe UI", Roboto, system-ui, sans-serif';
const WATERY = new Set(["water", "deepwater", "marsh"]);

export function collectLights(map) {
  const out = [];
  for (const l of map.lights) out.push({ x: l.x, y: l.y, radius: l.radius, color: l.color, id: l.id, fogLight: l.fogLight });
  for (const o of map.objects) {
    const def = PROPS[o.type];
    if (o.light === false) continue;
    const radius = typeof o.light === "number" ? o.light : def.light;
    if (!radius) continue;
    out.push({ x: o.x, y: o.y, radius, color: o.lightColor || def.lightColor || "#ffc070", id: o.id, fogLight: o.fogLight });
  }
  return out;
}

export async function renderMap(input, env, opts = {}) {
  const map = normalize(input).map;
  const s = Math.max(4, Math.round(opts.ppc || 150));
  const gm = !!opts.gm, grid = !!opts.grid;
  const tick = env.yield || (() => Promise.resolve());
  const progress = opts.onProgress || (() => {});
  const W = map.width * s, H = map.height * s;
  const main = env.createCanvas(W, H);
  const ctx = main.getContext("2d");
  const layer = env.createCanvas(W, H);
  const lctx = layer.getContext("2d");
  const mp = Math.min(10, s); // mask pixels per square
  const MW = map.width * mp, MH = map.height * mp;
  const mask = env.createCanvas(MW, MH);
  const mctx = mask.getContext("2d");
  const fx = env.createCanvas(MW, MH);
  const fctx = fx.getContext("2d");
  const k = s / mp;
  const seed = map.seed;

  // a fill is a material name, or { tex, scale } for a picture from the user's asset folder
  const texCache = new Map();
  const texPattern = (c, f) => {
    const a = assetImage(f.tex);
    const sq = f.scale || a.fw || 4;
    const key = `${f.tex}|${sq}`;
    let t = texCache.get(key);
    if (!t) {
      const tw = Math.max(2, Math.round(sq * s)), th = Math.max(2, Math.round(sq * s * (a.img.height / a.img.width)));
      t = env.createCanvas(tw, th);
      const tc = t.getContext("2d");
      tc.imageSmoothingEnabled = true;
      try { tc.imageSmoothingQuality = "high"; } catch {}
      tc.drawImage(a.img, 0, 0, tw, th);
      texCache.set(key, t);
    }
    return c.createPattern(t, "repeat");
  };
  const photo = map.textures !== "painted";
  if (photo) await loadPhotos(env);
  const pattern = (c, mat) => (typeof mat === "object" ? texPattern(c, mat) : c.createPattern(getTexture(env, mat, s, seed, photo), "repeat"));
  const fillFor = (el, mat, tex = el.texture, scale = el.textureScale) => (tex && assetImage(tex) ? { tex, scale } : mat);

  // ---- 1. base ground
  progress("ground", 0.05);
  ctx.fillStyle = pattern(ctx, fillFor(map, map.base, map.baseTexture, map.baseTextureScale));
  ctx.fillRect(0, 0, W, H);
  await tick();

  // ---- region painting
  const fillRotated = (mat, angle, b) => {
    const cx = ((b.x0 + b.x1) / 2) * s, cy = ((b.y0 + b.y1) / 2) * s;
    const R = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) * s;
    ctx.translate(cx, cy); ctx.rotate((angle * Math.PI) / 180);
    ctx.fillStyle = pattern(ctx, mat);
    ctx.fillRect(-R, -R, R * 2, R * 2);
  };
  const paintHard = (shape, mat, poly = null, fill = mat) => {
    ctx.save();
    if (shape.angle && shape.shape !== "path") {
      traceShape(ctx, shape, s, 0, 0, poly);
      ctx.save(); ctx.clip();
      fillRotated(fill, shape.angle, shapeBounds(shape));
      ctx.restore();
      traceShape(ctx, shape, s, 0, 0, poly);
      ctx.strokeStyle = "rgba(20,16,12,0.35)"; ctx.lineWidth = Math.max(1, s * 0.025); ctx.stroke();
    } else if (shape.shape === "path") {
      traceShape(ctx, shape, s);
      ctx.lineWidth = shape.width * s; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.strokeStyle = pattern(ctx, fill); ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,0.0)";
    } else {
      traceShape(ctx, shape, s, 0, 0, poly);
      ctx.fillStyle = pattern(ctx, fill); ctx.fill();
      ctx.strokeStyle = "rgba(20,16,12,0.35)"; ctx.lineWidth = Math.max(1, s * 0.025); ctx.stroke();
    }
    ctx.restore();
  };

  const paintSoft = (shape, mat, edge, key, poly = null, fill = mat) => {
    const b = shapeBounds(shape);
    const pad = 1.6;
    const x0 = Math.max(0, Math.floor((b.x0 - pad) * mp)), y0 = Math.max(0, Math.floor((b.y0 - pad) * mp));
    const x1 = Math.min(MW, Math.ceil((b.x1 + pad) * mp)), y1 = Math.min(MH, Math.ceil((b.y1 + pad) * mp));
    const mw = x1 - x0, mh = y1 - y0;
    if (mw <= 0 || mh <= 0) return;
    mctx.clearRect(0, 0, MW, MH);
    mctx.save();
    mctx.fillStyle = "#fff"; mctx.strokeStyle = "#fff";
    if (shape.shape === "path") {
      traceShape(mctx, shape, mp);
      mctx.lineWidth = shape.width * mp; mctx.lineCap = "round"; mctx.lineJoin = "round"; mctx.stroke();
    } else { traceShape(mctx, shape, mp, 0, 0, poly); mctx.fill(); }
    mctx.restore();
    const img = mctx.getImageData(x0, y0, mw, mh);
    const A = new Float32Array(mw * mh);
    for (let i = 0; i < A.length; i++) A[i] = img.data[i * 4 + 3] / 255;
    blurField(A, mw, mh, Math.max(1, mp * 0.28), 2);
    const rough = edge === "rough";
    const n = makeFbm(rngFor(seed, key, "edge"), { octaves: 3 });
    const freq = 1.6 / mp;
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
      const i = y * mw + x;
      const v = A[i] + (rough ? (n((x + x0) * freq, (y + y0) * freq) - 0.5) * 0.75 : 0);
      A[i] = rough ? smoothstep(0.42, 0.58, v) : smoothstep(0.15, 0.85, v);
    }
    for (let i = 0; i < A.length; i++) { img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = A[i] * 255; }
    mctx.putImageData(img, x0, y0);
    const bx = x0 * k, by = y0 * k, bw = mw * k, bh = mh * k;
    lctx.save();
    lctx.clearRect(bx, by, bw, bh);
    lctx.fillStyle = pattern(lctx, fill);
    lctx.fillRect(bx, by, bw, bh);
    lctx.globalCompositeOperation = "destination-in";
    lctx.imageSmoothingEnabled = true;
    try { lctx.imageSmoothingQuality = "high"; } catch {}
    lctx.drawImage(mask, x0, y0, mw, mh, bx, by, bw, bh);
    lctx.restore();
    // edge effects that sit under the new layer (wet banks, glow)
    const B = Float32Array.from(A);
    blurField(B, mw, mh, Math.max(1, mp * 0.55), 2);
    const field = (fn, rgb, alpha, gco = "source-over") => {
      const im = fctx.createImageData(mw, mh);
      for (let i = 0; i < A.length; i++) {
        const v = clamp(fn(A[i], B[i])) * alpha;
        im.data[i * 4] = rgb[0]; im.data[i * 4 + 1] = rgb[1]; im.data[i * 4 + 2] = rgb[2]; im.data[i * 4 + 3] = v * 255;
      }
      fctx.clearRect(0, 0, MW, MH);
      fctx.putImageData(im, x0, y0);
      ctx.save();
      ctx.globalCompositeOperation = gco;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fx, x0, y0, mw, mh, bx, by, bw, bh);
      ctx.restore();
    };
    if (WATERY.has(mat) || mat === "ice") field((a, b2) => (b2 - a) * 3, [28, 22, 15], 0.5);          // wet bank
    if (mat === "lava") field((a, b2) => (b2 - a) * 3, [255, 110, 25], 0.55, "lighter");              // heat glow
    if (mat === "rock") field((a, b2) => (b2 - a) * 3, [0, 0, 0], 0.55);                              // shadow at rock foot
    ctx.drawImage(layer, bx, by, bw, bh, bx, by, bw, bh);
    // effects on top of the new layer
    if (mat === "water" || mat === "marsh") {
      field((a, b2) => a * smoothstep(0.55, 1, b2), [10, 40, 60], 0.3);                               // depth
      field((a, b2) => (a - b2) * 3.2 * a, [225, 240, 245], 0.45);                                      // foam line
    }
    if (mat === "deepwater") {
      field((a, b2) => a * smoothstep(0.4, 1, b2), [3, 15, 25], 0.45);
      field((a, b2) => (a - b2) * 3 * a, [190, 220, 235], 0.3);
    }
    if (mat === "lava") field((a, b2) => (a - b2) * 3 * a, [20, 8, 4], 0.55);                         // cooled crust rim
    if (mat === "rock") field((a, b2) => (a - b2) * 3 * a, [150, 140, 125], 0.3);                      // lit rim
  };

  const paintRegion = (shape, mat, edge, key, poly) => {
    edge = edge || MATERIALS[mat]?.edge || "rough";
    const fill = fillFor(shape, mat);
    if (edge === "hard") paintHard(shape, mat, poly, fill);
    else paintSoft(shape, mat, edge, key, poly, fill);
  };

  // ---- 2. terrain under rooms, 3. room floors, then terrain inside rooms
  const roomPolys = new Map();
  for (const r of map.rooms) roomPolys.set(r.id, roomPolygon(r, map));
  const isOver = (t) => {
    if (t.layer === "over") return true;
    if (t.layer === "under") return false;
    const b = shapeBounds(t);
    const c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
    for (const poly of roomPolys.values()) if (pointInPoly(c, poly)) return true;
    return false;
  };
  const under = map.terrain.filter((t) => !isOver(t)), over = map.terrain.filter(isOver);
  for (let i = 0; i < under.length; i++) {
    const t = under[i];
    paintRegion(t, t.material, t.edge, t.id);
    if (i % 3 === 2) { progress("terrain", 0.05 + 0.25 * (i / map.terrain.length)); await tick(); }
  }
  for (const r of map.rooms) {
    const poly = roomPolys.get(r.id);
    const organicNoWall = (r.wall === "none" || !WALLS[r.wall]?.thickness) && MATERIALS[r.floor].edge === "rough";
    const rfill = fillFor(r, r.floor);
    if (organicNoWall) paintSoft(r, r.floor, "rough", r.id, poly, rfill);
    else {
      ctx.save();
      ctx.beginPath();
      tracePoly(ctx, poly, s);
      if (r.angle) { ctx.clip(); fillRotated(rfill, r.angle, shapeBounds(r)); }
      else { ctx.fillStyle = pattern(ctx, rfill); ctx.fill(); }
      ctx.restore();
    }
  }
  for (const t of over) paintRegion(t, t.material, t.edge, t.id);
  progress("floors", 0.4); await tick();

  // ---- 4. large-scale variation so repeats don't show
  {
    const vp = 4, vw = map.width * vp, vh = map.height * vp;
    const vc = env.createCanvas(vw, vh);
    const vctx = vc.getContext("2d");
    const img = vctx.createImageData(vw, vh);
    const n1 = makeFbm(rngFor(seed, "var1"), { octaves: 4 });
    const n2 = makeFbm(rngFor(seed, "var2"), { octaves: 3 });
    for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) {
      const i = (y * vw + x) * 4;
      const v = 128 + (n1(x / vp / 6, y / vp / 6) - 0.5) * 150 + (n2(x / vp / 1.8, y / vp / 1.8) - 0.5) * 60;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    vctx.putImageData(img, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = 0.55;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(vc, 0, 0, W, H);
    ctx.restore();
  }

  // ---- 5. floor-level objects
  // asset-only objects with no picture here: a labelled box in previews, nothing in final renders
  const placeholders = opts.placeholders !== false;
  const objs = map.objects
    .filter((o) => placeholders || o.type !== "asset" || assetImage(o.asset))
    .map((o, i) => ({ o, i, layer: o.layer || PROPS[o.type]?.layer || "object" }));
  const drawObjs = (layerName) => {
    const list = objs.filter((e) => e.layer === layerName).sort((a, b) => a.o.y - b.o.y || a.i - b.i);
    for (const { o } of list) drawProp(ctx, o, s, rngFor(seed, "prop", o.id, o.type, o.variant ?? 0));
  };
  drawObjs("floor");
  progress("walls", 0.55); await tick();

  // ---- 6. walls
  const walls = renderWalls(map);
  drawWallShadows(ctx, walls, s, W, H);
  for (const w of walls) drawWall(ctx, w, s, rngFor(seed, "wall", w.material, w.points[0].join(",")));
  for (const d of map.doors) drawDoor(ctx, d, doorHost(map, d) || "stone", s, rngFor(seed, "door", d.id));
  progress("objects", 0.7); await tick();

  // ---- 7. objects and canopy
  drawObjs("object");
  drawObjs("canopy");
  progress("lighting", 0.85); await tick();

  // ---- 8. lighting
  drawLighting(ctx, layer, map, s, W, H);

  // ---- 9. vignette
  {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  // ---- 10. grid
  if (grid) {
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.lineWidth = Math.max(1, s * 0.01);
    ctx.beginPath();
    for (let x = 0; x <= map.width; x++) { ctx.moveTo(x * s, 0); ctx.lineTo(x * s, H); }
    for (let y = 0; y <= map.height; y++) { ctx.moveTo(0, y * s); ctx.lineTo(W, y * s); }
    ctx.stroke();
    ctx.restore();
  }

  // ---- 11. GM overlay
  if (gm) drawGmOverlay(ctx, map, s);
  progress("done", 1);
  return main;
}

// ---- walls -------------------------------------------------------------------

function wallTrace(ctx, w, s, dx = 0) {
  ctx.beginPath();
  w.points.forEach(([x, y], i) => (i ? ctx.lineTo(x * s + dx, y * s) : ctx.moveTo(x * s + dx, y * s)));
  if (w.closed) ctx.closePath();
}

function drawWallShadows(ctx, walls, s, W, H) {
  const BIG = W + H + 2000;
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  for (const w of walls) {
    const def = WALLS[w.material];
    if (!def || !def.thickness) continue;
    const light = w.material === "fence" || w.material === "iron";
    ctx.shadowColor = light ? "rgba(0,0,0,0.35)" : "rgba(0,0,0,0.75)";
    ctx.shadowBlur = s * (light ? 0.1 : 0.32);
    ctx.shadowOffsetX = BIG + s * 0.05;
    ctx.shadowOffsetY = s * 0.08;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = def.thickness * s * (light ? 1 : 1.25);
    wallTrace(ctx, w, s, -BIG);
    ctx.stroke();
  }
  ctx.restore();
}

const WALL_STYLE = {
  stone: { base: "#6c675f", edge: "#1b1916", blocks: ["#77716a", "#6a655d", "#817a70", "#5f5a53", "#736d64"], len: [0.32, 0.6], rows: 1 },
  brick: { base: "#7a3f2c", edge: "#22130d", blocks: ["#8a4a34", "#7c412d", "#934f37", "#713a28"], len: [0.18, 0.26], rows: 2 },
  ruin:  { base: "#67625a", edge: "#1b1916", blocks: ["#726c64", "#655f58", "#7b746a", "#5c5750"], len: [0.25, 0.55], rows: 1, broken: true },
  wood:  { base: "#6e4a2c", edge: "#20140b" },
};

function drawWall(ctx, w, s, rng) {
  const def = WALLS[w.material];
  if (!def || !def.thickness) return;
  const t = def.thickness * s;
  const ps = w.closed ? [...w.points, w.points[0]] : w.points;
  ctx.save();
  ctx.lineJoin = "miter"; ctx.miterLimit = 3;
  ctx.lineCap = w.closed ? "butt" : "square";
  switch (w.material) {
    case "stone": case "brick": case "ruin": {
      const st = WALL_STYLE[w.material];
      wallTrace(ctx, w, s); ctx.strokeStyle = st.edge; ctx.lineWidth = t + Math.max(2, s * 0.035); ctx.stroke();
      wallTrace(ctx, w, s); ctx.strokeStyle = st.base; ctx.lineWidth = t; ctx.stroke();
      for (let i = 0; i < ps.length - 1; i++) masonry(ctx, ps[i], ps[i + 1], t, s, st, rng);
      // corner stones
      for (let i = w.closed ? 0 : 1; i < ps.length - (w.closed ? 1 : 1); i++) {
        const p = ps[i];
        ctx.fillStyle = shade(pick(rng, st.blocks), 0.05);
        ctx.fillRect(p[0] * s - t / 2, p[1] * s - t / 2, t, t);
        ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = Math.max(1, s * 0.012);
        ctx.strokeRect(p[0] * s - t / 2 + 1, p[1] * s - t / 2 + 1, t - 2, t - 2);
      }
      break;
    }
    case "wood": {
      wallTrace(ctx, w, s); ctx.strokeStyle = "#1e130a"; ctx.lineWidth = t + Math.max(2, s * 0.03); ctx.stroke();
      wallTrace(ctx, w, s); ctx.strokeStyle = "#6e4a2c"; ctx.lineWidth = t; ctx.stroke();
      for (let i = 0; i < ps.length - 1; i++) planksAlong(ctx, ps[i], ps[i + 1], t, s, rng);
      for (const p of w.points) { ctx.fillStyle = "#3e2a18"; ctx.fillRect(p[0] * s - t * 0.65, p[1] * s - t * 0.65, t * 1.3, t * 1.3); ctx.strokeStyle = "#1e130a"; ctx.lineWidth = 1.5; ctx.strokeRect(p[0] * s - t * 0.65, p[1] * s - t * 0.65, t * 1.3, t * 1.3); }
      break;
    }
    case "rock": case "cliff": {
      wallTrace(ctx, w, s); ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.strokeStyle = "#0d0c0a"; ctx.lineWidth = t * 1.5; ctx.stroke();
      const pal = w.material === "cliff" ? ["#6d665c", "#5f594f", "#7a7266", "#575148"] : ["#4d473f", "#433e37", "#575046", "#3b3731", "#5e574c"];
      const rock = (x, y, r) => {
        const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.08, x, y, r);
        const base = pick(rng, pal);
        g.addColorStop(0, shade(base, 0.3)); g.addColorStop(0.6, base); g.addColorStop(1, shade(base, -0.5));
        ctx.fillStyle = g;
        ctx.beginPath();
        const n = 7;
        for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; const rr = r * rand(rng, 0.72, 1.1); k ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = Math.max(1, s * 0.01); ctx.stroke();
      };
      alongLine(ps, s, t * 0.55, (x, y) => rock(x + rand(rng, -t, t) * 0.25, y + rand(rng, -t, t) * 0.25, t * rand(rng, 0.55, 0.95)));
      alongLine(ps, s, t * 1.1, (x, y) => rock(x + rand(rng, -t, t) * 0.2, y + rand(rng, -t, t) * 0.2, t * rand(rng, 0.3, 0.5)));
      break;
    }
    case "palisade": {
      wallTrace(ctx, w, s); ctx.strokeStyle = "#1e130a"; ctx.lineWidth = t * 0.9; ctx.stroke();
      alongLine(ps, s, t * 0.85, (x, y) => {
        const r = t * rand(rng, 0.42, 0.52);
        ctx.fillStyle = "#3a2616"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r * 0.85);
        g.addColorStop(0, "#b08a5c"); g.addColorStop(1, "#7a5634");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 0.82, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(80,50,25,0.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, Math.PI * 2); ctx.stroke();
      });
      break;
    }
    case "hedge": {
      wallTrace(ctx, w, s); ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.strokeStyle = "#1f3314"; ctx.lineWidth = t; ctx.stroke();
      alongLine(ps, s, t * 0.3, (x, y) => {
        for (let k = 0; k < 3; k++) {
          const r = t * rand(rng, 0.18, 0.32), ox = rand(rng, -t, t) * 0.3, oy = rand(rng, -t, t) * 0.3;
          ctx.fillStyle = pick(rng, ["#355a24", "#40692b", "#4b7832", "#2d4f1f"]);
          ctx.beginPath(); ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2); ctx.fill();
        }
      });
      break;
    }
    case "fence": {
      ctx.lineCap = "butt";
      for (const off of [-t * 0.3, t * 0.3]) {
        for (let i = 0; i < ps.length - 1; i++) offsetLine(ctx, ps[i], ps[i + 1], s, off, "#6e4a2c", Math.max(1.5, t * 0.35));
      }
      alongLine(ps, s, s, (x, y) => { ctx.fillStyle = "#3e2a18"; ctx.fillRect(x - t * 0.6, y - t * 0.6, t * 1.2, t * 1.2); }, true);
      break;
    }
    case "iron": {
      wallTrace(ctx, w, s); ctx.strokeStyle = "#202124"; ctx.lineWidth = Math.max(2, t * 0.6); ctx.stroke();
      alongLine(ps, s, s * 0.12, (x, y) => { ctx.fillStyle = "#2c2d31"; ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, t * 0.55), 0, Math.PI * 2); ctx.fill(); }, true);
      break;
    }
  }
  ctx.restore();
}

function segFrame(a, b, s) {
  const ax = a[0] * s, ay = a[1] * s, bx = b[0] * s, by = b[1] * s;
  return { ax, ay, len: Math.hypot(bx - ax, by - ay), ang: Math.atan2(by - ay, bx - ax) };
}

function masonry(ctx, a, b, t, s, st, rng) {
  const { ax, ay, len, ang } = segFrame(a, b, s);
  if (len < 1) return;
  ctx.save();
  ctx.translate(ax, ay); ctx.rotate(ang);
  const rowH = t / st.rows;
  const mortar = Math.max(1, s * 0.012);
  for (let r = 0; r < st.rows; r++) {
    let x = r % 2 ? -rand(rng, 0.1, 0.25) * s : 0;
    while (x < len) {
      const bl = rand(rng, st.len[0], st.len[1]) * s;
      const x0 = Math.max(0, x), x1 = Math.min(len, x + bl);
      if (x1 - x0 > mortar * 2 && !(st.broken && rng() < 0.12)) {
        const y0 = -t / 2 + r * rowH;
        ctx.fillStyle = pick(rng, st.blocks);
        ctx.fillRect(x0 + mortar / 2, y0 + mortar / 2, x1 - x0 - mortar, rowH - mortar);
        ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fillRect(x0 + mortar / 2, y0 + mortar / 2, x1 - x0 - mortar, Math.max(1, rowH * 0.18));
        ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(x0 + mortar / 2, y0 + rowH - mortar / 2 - Math.max(1, rowH * 0.15), x1 - x0 - mortar, Math.max(1, rowH * 0.15));
      } else if (st.broken) {
        ctx.fillStyle = "rgba(30,28,25,0.6)";
        ctx.fillRect(x0, -t / 2 + r * rowH, x1 - x0, rowH);
      }
      x += bl;
    }
  }
  ctx.restore();
}

function planksAlong(ctx, a, b, t, s, rng) {
  const { ax, ay, len, ang } = segFrame(a, b, s);
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
  const n = 2;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = pick(rng, ["#7a5232", "#86593a", "#6e4a2d", "#8f6440"]);
    ctx.fillRect(0, -t / 2 + (i * t) / n + 0.5, len, t / n - 1);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    for (let x = rand(rng, 0, s); x < len; x += rand(rng, 1.5, 3) * s) ctx.fillRect(x, -t / 2 + (i * t) / n, Math.max(1, s * 0.01), t / n);
  }
  ctx.restore();
}

function offsetLine(ctx, a, b, s, off, color, width) {
  const { ax, ay, len, ang } = segFrame(a, b, s);
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
  ctx.fillStyle = color; ctx.fillRect(0, off - width / 2, len, width);
  ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(0, off - width / 2, len, Math.max(0.5, width * 0.3));
  ctx.restore();
}

function alongLine(ps, s, step, fn, includeEnds = false) {
  for (let i = 0; i < ps.length - 1; i++) {
    const ax = ps[i][0] * s, ay = ps[i][1] * s, bx = ps[i + 1][0] * s, by = ps[i + 1][1] * s;
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.round(len / step));
    for (let k = 0; k < n + (includeEnds && i === ps.length - 2 ? 1 : 0); k++) {
      const t = k / n;
      fn(ax + (bx - ax) * t, ay + (by - ay) * t);
    }
  }
}

// ---- doors ---------------------------------------------------------------------

function drawDoor(ctx, d, host, s, rng) {
  if (d.type === "secret") return;
  const { ax, ay, len, ang } = segFrame(d.from, d.to, s);
  const ht = Math.max(0.2, WALLS[host]?.thickness || 0.3) * s;
  const st = WALL_STYLE[host] || WALL_STYLE.stone;
  ctx.save();
  ctx.translate(ax, ay); ctx.rotate(ang);
  const jamb = (x) => {
    const jw = ht * 0.7, jh = ht * 1.2;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = s * 0.08; ctx.shadowOffsetX = s * 0.03; ctx.shadowOffsetY = s * 0.05;
    ctx.fillStyle = host === "wood" || host === "palisade" || host === "fence" ? "#4a3220" : st.blocks ? st.blocks[0] : "#6c675f";
    ctx.fillRect(x - jw / 2, -jh / 2, jw, jh);
    ctx.restore();
    ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = Math.max(1, s * 0.012);
    ctx.strokeRect(x - jw / 2, -jh / 2, jw, jh);
  };
  const leaf = (x0, x1, hinge, open) => {
    const lt = Math.max(3, ht * 0.4);
    const L = Math.abs(x1 - x0);
    ctx.save();
    ctx.translate(hinge, 0);
    const dir = x1 > x0 ? 1 : -1;
    if (open) ctx.rotate(dir * Math.PI / 2 * 0.92);
    ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = s * 0.06; ctx.shadowOffsetX = s * 0.03; ctx.shadowOffsetY = s * 0.04;
    ctx.fillStyle = "#6a4529";
    ctx.fillRect(dir > 0 ? 0 : -L, -lt / 2, L, lt);
    ctx.shadowColor = "rgba(0,0,0,0)";
    const gx = dir > 0 ? 0 : -L;
    const g = ctx.createLinearGradient(0, -lt / 2, 0, lt / 2);
    g.addColorStop(0, "#9a6d45"); g.addColorStop(1, "#5e3e24");
    ctx.fillStyle = g; ctx.fillRect(gx, -lt / 2, L, lt);
    ctx.strokeStyle = "rgba(30,18,8,0.6)"; ctx.lineWidth = 1;
    for (let x = gx + L / 4; x < gx + L - 1; x += L / 4) { ctx.beginPath(); ctx.moveTo(x, -lt / 2); ctx.lineTo(x, lt / 2); ctx.stroke(); }
    ctx.strokeStyle = "#20140a"; ctx.lineWidth = Math.max(1, s * 0.012); ctx.strokeRect(gx, -lt / 2, L, lt);
    ctx.fillStyle = "#2b2a28";
    ctx.fillRect(dir > 0 ? L * 0.08 : -L * 0.08 - s * 0.05, -lt / 2, s * 0.05, lt);
    ctx.fillStyle = "#c9a24a";
    ctx.beginPath(); ctx.arc(dir > 0 ? L * 0.85 : -L * 0.85, 0, Math.max(1.5, s * 0.025), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  const inset = ht * 0.35;
  switch (d.type) {
    case "door":
      leaf(inset, len - inset, inset, d.open);
      jamb(0); jamb(len);
      break;
    case "double":
    case "gate":
      leaf(inset, len / 2, inset, d.open);
      leaf(len - inset, len / 2, len - inset, d.open);
      jamb(0); jamb(len);
      break;
    case "archway": {
      ctx.fillStyle = "rgba(160,150,135,0.35)";
      ctx.fillRect(0, -ht * 0.5, len, ht);
      const jw = ht * 0.9;
      for (const x of [0, len]) {
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = s * 0.08; ctx.shadowOffsetX = s * 0.03; ctx.shadowOffsetY = s * 0.05;
        ctx.fillStyle = st.blocks ? st.blocks[2] : "#7d776d";
        ctx.fillRect(x - jw / 2, -ht * 0.7, jw, ht * 1.4);
        ctx.restore();
        ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1.5; ctx.strokeRect(x - jw / 2, -ht * 0.7, jw, ht * 1.4);
      }
      break;
    }
    case "window": {
      ctx.fillStyle = st.blocks ? shade(st.blocks[0], 0.15) : "#8a8378";
      ctx.fillRect(0, -ht * 0.5, len, ht);
      ctx.fillStyle = "rgba(170,215,235,0.85)";
      ctx.fillRect(ht * 0.2, -ht * 0.12, len - ht * 0.4, ht * 0.24);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.fillRect(ht * 0.2, -ht * 0.12, len - ht * 0.4, Math.max(1, ht * 0.06));
      ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1.5; ctx.strokeRect(0, -ht * 0.5, len, ht);
      jamb(0); jamb(len);
      break;
    }
    case "portcullis":
    case "bars": {
      ctx.strokeStyle = "#1d1e21"; ctx.lineWidth = Math.max(2, s * 0.03);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
      const n = Math.max(3, Math.round(len / (s * 0.14)));
      for (let i = 1; i < n; i++) {
        ctx.fillStyle = "#2c2d31"; ctx.beginPath(); ctx.arc((i * len) / n, 0, Math.max(2, s * 0.035), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.2)"; ctx.beginPath(); ctx.arc((i * len) / n - s * 0.01, -s * 0.01, Math.max(1, s * 0.012), 0, Math.PI * 2); ctx.fill();
      }
      jamb(0); jamb(len);
      break;
    }
  }
  ctx.restore();
}

// ---- lighting ------------------------------------------------------------------

const DARKNESS = {
  day: null,
  dusk: { color: [60, 35, 70], alpha: 0.28, glow: 0.35 },
  night: { color: [12, 20, 42], alpha: 0.5, glow: 0.55 },
  dark: { color: [6, 6, 10], alpha: 0.58, glow: 0.6 },
};

function drawLighting(ctx, layer, map, s, W, H) {
  const lctx = layer.getContext("2d");
  const lights = collectLights(map);
  const dk = DARKNESS[map.lighting];
  if (dk) {
    lctx.save();
    lctx.clearRect(0, 0, W, H);
    lctx.fillStyle = `rgba(${dk.color[0]},${dk.color[1]},${dk.color[2]},${dk.alpha})`;
    lctx.fillRect(0, 0, W, H);
    lctx.globalCompositeOperation = "destination-out";
    for (const l of lights) {
      const R = (l.radius / 5) * s * 0.85;
      const g = lctx.createRadialGradient(l.x * s, l.y * s, 0, l.x * s, l.y * s, R);
      g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.5, "rgba(0,0,0,0.7)"); g.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = g; lctx.fillRect(l.x * s - R, l.y * s - R, R * 2, R * 2);
    }
    lctx.restore();
    ctx.drawImage(layer, 0, 0);
  }
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const gk = dk ? dk.glow : 0.18;
  for (const l of lights) {
    const R = (l.radius / 5) * s * 0.45;
    const [r, g2, b] = hexToRgb(l.color || "#ffc070");
    const g = ctx.createRadialGradient(l.x * s, l.y * s, 0, l.x * s, l.y * s, R);
    g.addColorStop(0, `rgba(${r},${g2},${b},${0.5 * gk})`);
    g.addColorStop(1, `rgba(${r},${g2},${b},0)`);
    ctx.fillStyle = g; ctx.fillRect(l.x * s - R, l.y * s - R, R * 2, R * 2);
  }
  ctx.restore();
}

// ---- GM overlay ------------------------------------------------------------------

const HAZARD_COLORS = { difficult: "#ffc53d", hazard: "#e5484d", cover: "#3e8ef7", elevation: "#8e4ec6" };

function textOutlined(ctx, str, x, y, size, color = "#fff", weight = "bold", align = "center") {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0,0,0,0.85)"; ctx.lineWidth = Math.max(2, size * 0.28);
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function drawGmOverlay(ctx, map, s) {
  ctx.save();
  for (const hz of map.hazards) {
    const col = HAZARD_COLORS[hz.kind] || HAZARD_COLORS.hazard;
    ctx.save();
    traceShape(ctx, hz, s);
    if (hz.shape === "path") { ctx.lineWidth = hz.width * s; ctx.lineCap = "round"; ctx.strokeStyle = col + "40"; ctx.stroke(); }
    else {
      ctx.fillStyle = col + "22"; ctx.fill();
      ctx.save(); ctx.clip();
      const b = shapeBounds(hz);
      ctx.strokeStyle = col + "70"; ctx.lineWidth = Math.max(1, s * 0.02);
      for (let x = b.x0 * s - (b.y1 - b.y0) * s; x < b.x1 * s; x += s * 0.3) { ctx.beginPath(); ctx.moveTo(x, b.y1 * s); ctx.lineTo(x + (b.y1 - b.y0) * s, b.y0 * s); ctx.stroke(); }
      ctx.restore();
      traceShape(ctx, hz, s);
      ctx.setLineDash([s * 0.15, s * 0.1]); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, s * 0.03); ctx.stroke();
    }
    ctx.restore();
    if (hz.label) {
      const b = shapeBounds(hz);
      textOutlined(ctx, hz.label, ((b.x0 + b.x1) / 2) * s, ((b.y0 + b.y1) / 2) * s, s * 0.2, col);
    }
  }
  for (const d of map.doors.filter((x) => x.type === "secret")) {
    const mx = ((d.from[0] + d.to[0]) / 2) * s, my = ((d.from[1] + d.to[1]) / 2) * s;
    ctx.setLineDash([s * 0.08, s * 0.06]); ctx.strokeStyle = "#c58cff"; ctx.lineWidth = Math.max(2, s * 0.04);
    ctx.beginPath(); ctx.moveTo(d.from[0] * s, d.from[1] * s); ctx.lineTo(d.to[0] * s, d.to[1] * s); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#3b1d5c"; ctx.beginPath(); ctx.arc(mx, my, s * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c58cff"; ctx.lineWidth = Math.max(1.5, s * 0.025); ctx.stroke();
    textOutlined(ctx, "S", mx, my + s * 0.01, s * 0.24, "#f2e3ff");
  }
  ctx.setLineDash([]);
  for (const m of map.markers) {
    const col = markerColor(m.color);
    const r = m.size * s * 0.36;
    ctx.fillStyle = col + "55"; ctx.beginPath(); ctx.arc(m.x * s, m.y * s, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, s * 0.035); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(m.x * s - r * 0.45, m.y * s); ctx.lineTo(m.x * s + r * 0.45, m.y * s); ctx.moveTo(m.x * s, m.y * s - r * 0.45); ctx.lineTo(m.x * s, m.y * s + r * 0.45); ctx.stroke();
    if (m.label || m.loot?.length) textOutlined(ctx, m.label || "Loot", m.x * s, m.y * s + r + s * 0.16, s * 0.2, m.loot?.length ? "#ffe08a" : "#fff");
  }
  for (const a of map.areas) {
    const r = s * 0.32;
    ctx.fillStyle = "#1c1a17"; ctx.beginPath(); ctx.arc(a.x * s, a.y * s, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d4a84a"; ctx.lineWidth = Math.max(2, s * 0.035); ctx.stroke();
    textOutlined(ctx, a.key, a.x * s, a.y * s + s * 0.01, s * (a.key.length > 2 ? 0.2 : 0.26), "#f5e6c4");
    if (a.label) textOutlined(ctx, a.label, a.x * s, a.y * s + r + s * 0.17, s * 0.19, "#f5e6c4");
  }
  ctx.restore();
}
