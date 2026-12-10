// Geometry shared by the renderer, the editor and the Owlbear export:
// shape outlines, rough (cave) edges, and the wall network with door gaps.

import { WALLS, DOORS, PROPS } from "./catalog.js";
import { rngFor } from "./noise.js";

const EPS = 1e-4;

// ---- shapes ---------------------------------------------------------------

export function shapePolygon(sh) {
  switch (sh.shape) {
    case "rect":
      return [[sh.x, sh.y], [sh.x + sh.w, sh.y], [sh.x + sh.w, sh.y + sh.h], [sh.x, sh.y + sh.h]];
    case "circle":
    case "ellipse": {
      const rx = sh.shape === "circle" ? sh.r : sh.rx, ry = sh.shape === "circle" ? sh.r : sh.ry;
      const n = Math.max(16, Math.round((rx + ry) * 6));
      const out = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        out.push([sh.x + Math.cos(a) * rx, sh.y + Math.sin(a) * ry]);
      }
      return out;
    }
    case "poly":
      return sh.points.map((p) => [p[0], p[1]]);
    default:
      return null;
  }
}

export function shapeBounds(sh) {
  switch (sh.shape) {
    case "rect": return { x0: sh.x, y0: sh.y, x1: sh.x + sh.w, y1: sh.y + sh.h };
    case "circle": return { x0: sh.x - sh.r, y0: sh.y - sh.r, x1: sh.x + sh.r, y1: sh.y + sh.r };
    case "ellipse": return { x0: sh.x - sh.rx, y0: sh.y - sh.ry, x1: sh.x + sh.rx, y1: sh.y + sh.ry };
    default: {
      const ps = sh.points || [];
      const pad = sh.shape === "path" ? (sh.width || 1) / 2 : 0;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of ps) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
    }
  }
}

// Roughen a closed polygon: subdivide and push points in/out with smooth noise.
// Used for caves so the floor edge and its wall line match exactly.
export function roughen(poly, seedKey, { amount = 0.35, step = 0.45, weight = null } = {}) {
  const rng = rngFor(seedKey, "rough");
  const dense = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 0; k < n; k++) dense.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const N = dense.length;
  // two octaves of periodic 1D value noise along the outline
  const oct = [Math.max(3, Math.round(N / 6)), Math.max(5, Math.round(N / 2.5))];
  const tables = oct.map((m) => Array.from({ length: m }, () => rng() * 2 - 1));
  const sample = (t, m, tab) => {
    const x = t * m, i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return tab[i % m] * (1 - u) + tab[(i + 1) % m] * u;
  };
  const area = signedArea(dense);
  const out = [];
  for (let i = 0; i < N; i++) {
    const p = dense[i], prev = dense[(i - 1 + N) % N], next = dense[(i + 1) % N];
    let nx = next[1] - prev[1], ny = -(next[0] - prev[0]);
    const l = Math.hypot(nx, ny) || 1;
    nx /= l; ny /= l;
    if (area < 0) { nx = -nx; ny = -ny; }
    const t = i / N;
    const d = (sample(t, oct[0], tables[0]) * 0.7 + sample(t, oct[1], tables[1]) * 0.3) * amount * (weight ? weight(p) : 1);
    out.push([+(p[0] + nx * d).toFixed(3), +(p[1] + ny * d).toFixed(3)]);
  }
  return out;
}

export function signedArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

// The outline actually used for a room. Caves get a rough edge, except where
// they meet another (straight) room or a door, so shared walls and doors line up.
const roughCache = new Map();
export function roomPolygon(room, map) {
  const poly = shapePolygon(room);
  if (!room.rough) return poly;
  const anchors = [];
  for (const r of map.rooms || []) {
    if (r === room || r.id === room.id || r.rough) continue;
    const p = shapePolygon(r);
    for (let i = 0; i < p.length; i++) anchors.push([p[i], p[(i + 1) % p.length]]);
  }
  for (const d of map.doors || []) anchors.push([d.from, d.to]);
  const key = JSON.stringify([map.seed, room, anchors]);
  if (roughCache.has(key)) return roughCache.get(key);
  const weight = (p) => {
    let d = Infinity;
    for (const [a, b] of anchors) d = Math.min(d, distToSeg(p, a, b));
    return d < 0.02 ? 0 : Math.min(1, Math.max(0, (d - 0.02) / 1.2));
  };
  const out = roughen(poly, `${map.seed}|${room.id}`, { weight });
  roughCache.set(key, out);
  if (roughCache.size > 200) roughCache.delete(roughCache.keys().next().value);
  return out;
}

// Trace a shape on a canvas context, in squares scaled by s (px per square).
export function traceShape(ctx, sh, s, ox = 0, oy = 0, poly = null) {
  ctx.beginPath();
  if (poly) return tracePoly(ctx, poly, s, ox, oy, true);
  switch (sh.shape) {
    case "rect":
      ctx.rect((sh.x - ox) * s, (sh.y - oy) * s, sh.w * s, sh.h * s);
      return;
    case "circle":
      ctx.arc((sh.x - ox) * s, (sh.y - oy) * s, sh.r * s, 0, Math.PI * 2);
      return;
    case "ellipse":
      ctx.ellipse((sh.x - ox) * s, (sh.y - oy) * s, sh.rx * s, sh.ry * s, 0, 0, Math.PI * 2);
      return;
    case "poly":
      return tracePoly(ctx, sh.points, s, ox, oy, true);
    case "path":
      return tracePoly(ctx, sh.points, s, ox, oy, false);
  }
}

export function tracePoly(ctx, ps, s, ox = 0, oy = 0, close = true) {
  ps.forEach(([x, y], i) => (i ? ctx.lineTo((x - ox) * s, (y - oy) * s) : ctx.moveTo((x - ox) * s, (y - oy) * s)));
  if (close) ctx.closePath();
}

// ---- hit testing / misc ---------------------------------------------------

export function pointInPoly([x, y], poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function distToSeg([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function distToPolyline(p, ps, closed = false) {
  let d = Infinity;
  for (let i = 0; i < ps.length - 1; i++) d = Math.min(d, distToSeg(p, ps[i], ps[i + 1]));
  if (closed && ps.length > 2) d = Math.min(d, distToSeg(p, ps[ps.length - 1], ps[0]));
  return d;
}

export function shapeContains(sh, p, poly = null) {
  if (sh.shape === "path") return distToPolyline(p, sh.points) <= sh.width / 2;
  return pointInPoly(p, poly || shapePolygon(sh));
}

// ---- walls ----------------------------------------------------------------

const pkey = ([x, y]) => `${Math.round(x * 1000)},${Math.round(y * 1000)}`;

// All raw wall segments: room perimeters + explicit walls
function rawSegments(map) {
  const segs = [];
  // straight rooms first so shared walls keep their material
  const rooms = [...map.rooms.filter((r) => !r.rough), ...map.rooms.filter((r) => r.rough)];
  for (const room of rooms) {
    if (!room.wall || room.wall === "none") continue;
    const poly = roomPolygon(room, map);
    for (let i = 0; i < poly.length; i++) segs.push({ a: poly[i], b: poly[(i + 1) % poly.length], material: room.wall, src: room.id });
  }
  for (const w of map.walls) {
    const ps = w.points;
    for (let i = 0; i < ps.length - 1; i++) segs.push({ a: ps[i], b: ps[i + 1], material: w.material, src: w.id });
    if (w.closed && ps.length > 2) segs.push({ a: ps[ps.length - 1], b: ps[0], material: w.material, src: w.id });
  }
  return segs.filter((s) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) > EPS);
}

function paramOn(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
  const qx = a[0] + t * dx, qy = a[1] + t * dy;
  return { t, d: Math.hypot(p[0] - qx, p[1] - qy) };
}

// Split segments wherever another segment's endpoint touches them, then drop duplicates
function splitAndDedupe(segs) {
  const pointsList = [];
  const seen = new Set();
  for (const s of segs) for (const p of [s.a, s.b]) { const k = pkey(p); if (!seen.has(k)) { seen.add(k); pointsList.push(p); } }
  const out = [];
  for (const s of segs) {
    const ts = [];
    for (const p of pointsList) {
      const { t, d } = paramOn(p, s.a, s.b);
      if (d < 0.01 && t > 0.001 && t < 0.999) ts.push(t);
    }
    ts.sort((x, y) => x - y);
    let prev = 0;
    for (const t of [...ts, 1]) {
      if (t - prev > 1e-4) out.push({ ...s, a: lerp(s.a, s.b, prev), b: lerp(s.a, s.b, t) });
      prev = t;
    }
  }
  const dd = new Map();
  for (const s of out) {
    const k1 = pkey(s.a), k2 = pkey(s.b);
    const k = k1 < k2 ? k1 + "|" + k2 : k2 + "|" + k1;
    if (!dd.has(k)) dd.set(k, s);
  }
  return [...dd.values()];
}

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Remove the parts of segments covered by gaps (door openings)
function cutGaps(segs, gaps) {
  let cur = segs;
  for (const g of gaps) {
    const next = [];
    for (const s of cur) {
      const pa = paramOn(g.from, s.a, s.b), pb = paramOn(g.to, s.a, s.b);
      if (pa.d > 0.06 || pb.d > 0.06) { next.push(s); continue; }
      let t0 = Math.min(pa.t, pb.t), t1 = Math.max(pa.t, pb.t);
      if (t1 <= 0.0001 || t0 >= 0.9999) { next.push(s); continue; }
      t0 = Math.max(0, t0); t1 = Math.min(1, t1);
      if (t0 > 0.0001) next.push({ ...s, a: s.a, b: lerp(s.a, s.b, t0) });
      if (t1 < 0.9999) next.push({ ...s, a: lerp(s.a, s.b, t1), b: s.b });
    }
    cur = next;
  }
  return cur;
}

// Join segments of the same material into as few polylines as possible
function chain(segs) {
  const byMat = {};
  for (const s of segs) (byMat[s.material] ??= []).push(s);
  const lines = [];
  for (const [material, list] of Object.entries(byMat)) {
    const adj = new Map();
    list.forEach((s, i) => {
      for (const k of [pkey(s.a), pkey(s.b)]) { if (!adj.has(k)) adj.set(k, []); adj.get(k).push(i); }
    });
    const used = new Array(list.length).fill(false);
    const walk = (startKey, startPoint) => {
      const ps = [startPoint];
      let k = startKey;
      for (;;) {
        const nexts = (adj.get(k) || []).filter((i) => !used[i]);
        if (!nexts.length) break;
        const i = nexts[0];
        used[i] = true;
        const s = list[i];
        const far = pkey(s.a) === k ? s.b : s.a;
        ps.push(far);
        k = pkey(far);
        if ((adj.get(k) || []).length !== 2) break;
      }
      return ps;
    };
    // start at ends / junctions first
    for (const [k, ids] of adj) {
      if (ids.length === 2) continue;
      for (const _ of ids) {
        const i = ids.find((j) => !used[j]);
        if (i == null) break;
        const s = list[i];
        const start = pkey(s.a) === k ? s.a : s.b;
        lines.push({ material, points: walk(k, start), closed: false });
      }
    }
    // remaining loops
    for (let i = 0; i < list.length; i++) {
      if (used[i]) continue;
      const s = list[i];
      const ps = walk(pkey(s.a), s.a);
      const closed = ps.length > 3 && pkey(ps[0]) === pkey(ps[ps.length - 1]);
      lines.push({ material, points: closed ? ps.slice(0, -1) : ps, closed });
    }
  }
  return lines.map((l) => ({ ...l, points: simplify(l.points, l.closed) }));
}

// Drop collinear middle points
function simplify(ps, closed) {
  if (ps.length < 3) return ps;
  const out = [];
  const n = ps.length;
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) { out.push(ps[i]); continue; }
    const a = ps[(i - 1 + n) % n], b = ps[i], c = ps[(i + 1) % n];
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    const dot = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]);
    if (Math.abs(cross) > 1e-6 || dot < 0) out.push(b);
  }
  return out;
}

// Wall polylines for drawing: every door type cuts a gap except secret doors,
// which are drawn as plain wall (players shouldn't spot them).
export function renderWalls(map) {
  const segs = splitAndDedupe(rawSegments(map));
  const gaps = map.doors.filter((d) => d.type !== "secret");
  return chain(cutGaps(segs, gaps));
}

// Find the wall material a door sits in (for jambs)
export function doorHost(map, door, segs = null) {
  segs = segs || rawSegments(map);
  for (const s of segs) {
    const pa = paramOn(door.from, s.a, s.b), pb = paramOn(door.to, s.a, s.b);
    if (pa.d < 0.06 && pb.d < 0.06 && Math.max(pa.t, pb.t) > -0.01 && Math.min(pa.t, pb.t) < 1.01) return s.material;
  }
  return null;
}

// Walls for Dynamic Fog: only materials that block sight; see-through openings
// are gaps; real doors stay in the wall and get Dynamic Fog door markers.
export function fogWalls(map) {
  const segs = splitAndDedupe(rawSegments(map)).filter((s) => WALLS[s.material]?.sight);
  const gaps = map.doors.filter((d) => DOORS[d.type].fog === "gap");
  const lines = chain(cutGaps(segs, gaps));
  const doors = map.doors.filter((d) => DOORS[d.type].fog === "door");
  const loose = [];
  for (const door of doors) {
    let placed = false;
    for (const line of lines) {
      const ps = line.closed ? [...line.points, line.points[0]] : line.points;
      const da = distanceAlong(ps, door.from), db = distanceAlong(ps, door.to);
      if (da == null || db == null) continue;
      (line.doors ??= []).push({ open: door.open, start: Math.min(da, db), end: Math.max(da, db), id: door.id });
      placed = true;
      break;
    }
    if (!placed) loose.push(door);
  }
  // doors not on any sight-blocking wall become their own short wall with a door
  for (const door of loose) {
    const len = Math.hypot(door.to[0] - door.from[0], door.to[1] - door.from[1]);
    lines.push({ material: "door", points: [door.from, door.to], closed: false, doors: [{ open: door.open, start: 0, end: len, id: door.id }] });
  }
  // sight-blocking props (pillars, statues, big boulders, masts)
  for (const o of map.objects) {
    const def = PROPS[o.type];
    const blocks = o.sight ?? (def.sight || (def.sightAt && Math.max(o.w, o.h) >= def.sightAt));
    if (!blocks) continue;
    const r = Math.min(o.w, o.h) * (o.type === "mast" ? 0.22 : 0.38);
    const pts = [];
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push([o.x + Math.cos(a) * r * (o.w / Math.min(o.w, o.h)), o.y + Math.sin(a) * r * (o.h / Math.min(o.w, o.h))]);
    }
    lines.push({ material: "prop", points: pts, closed: true, prop: o.id });
  }
  return lines;
}

// Lines for Smoke & Spectre: walls with every door cut out, each door as its
// own line, and see-through things (windows, bars, fences, cliffs) as Smoke
// "windows" (they block movement, not sight). Archways stay open gaps.
export function smokeLines(map) {
  const segs = splitAndDedupe(rawSegments(map)).filter((s) => WALLS[s.material]?.thickness);
  const lines = chain(cutGaps(segs, map.doors)).map((l) => ({
    kind: WALLS[l.material].sight ? "wall" : "window",
    points: l.closed ? [...l.points, l.points[0]] : l.points,
  }));
  for (const d of map.doors) {
    if (d.type === "archway") continue;
    lines.push({ kind: DOORS[d.type].fog === "door" ? "door" : "window", points: [d.from, d.to], open: d.open, secret: d.type === "secret", id: d.id });
  }
  for (const l of fogWalls(map)) if (l.prop) lines.push({ kind: "wall", points: [...l.points, l.points[0]], prop: l.prop });
  return lines;
}

// Universal VTT geometry (grid units): walls, see-through-free openings, portals
export function uvttGeometry(map) {
  const segs = splitAndDedupe(rawSegments(map)).filter((s) => WALLS[s.material]?.sight);
  const realDoors = map.doors.filter((d) => DOORS[d.type].fog === "door");
  const gaps = map.doors.filter((d) => DOORS[d.type].fog === "gap");
  const lines = chain(cutGaps(cutGaps(segs, gaps), realDoors)).map((l) => (l.closed ? [...l.points, l.points[0]] : l.points));
  const objects = fogWalls(map).filter((l) => l.prop).map((l) => [...l.points, l.points[0]]);
  const portals = realDoors.map((d) => ({
    position: { x: (d.from[0] + d.to[0]) / 2, y: (d.from[1] + d.to[1]) / 2 },
    bounds: [{ x: d.from[0], y: d.from[1] }, { x: d.to[0], y: d.to[1] }],
    rotation: Math.atan2(d.to[1] - d.from[1], d.to[0] - d.from[0]),
    closed: !d.open,
    freestanding: false,
  }));
  return { lines, objects, portals };
}

// Distance along a polyline to point p (null if p isn't on it)
function distanceAlong(ps, p) {
  let acc = 0;
  for (let i = 0; i < ps.length - 1; i++) {
    const a = ps[i], b = ps[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const { t, d } = paramOn(p, a, b);
    if (d < 0.06 && t >= -0.01 && t <= 1.01) return acc + Math.max(0, Math.min(1, t)) * len;
    acc += len;
  }
  return null;
}

// Checks that help me (and the editor) catch layout mistakes
export function lintMap(map) {
  const issues = [];
  const segs = rawSegments(map);
  for (const d of map.doors) {
    if (!doorHost(map, d, segs)) issues.push(`door ${d.id} (${d.type}) from ${d.from} to ${d.to} isn't on any wall`);
  }
  return issues;
}

export { rawSegments };
