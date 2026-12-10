// Live animated overlays for Owlbear. A map's moving parts (flames, water,
// lava, crystals, glowing mushrooms, fountains) are turned into a compact
// "anim spec" stored on one scene item; every client's background script
// turns that spec into a single SkSL shader drawn over the map.

import { PROPS, MATERIALS } from "./catalog.js";
import { shapeBounds, roomPolygon, shapePolygon, pointInPoly } from "./geometry.js";
import { hashStr } from "./noise.js";

const R2 = (v) => Math.round(v * 100) / 100;
const WATER = { water: "water", deepwater: "deep", marsh: "marsh", lava: "lava" };

// ---- spec --------------------------------------------------------------------

function geom(sh, poly) {
  if (poly) return ["p", poly.flatMap(([x, y]) => [R2(x), R2(y)])];
  switch (sh.shape) {
    case "rect": return ["r", R2(sh.x), R2(sh.y), R2(sh.w), R2(sh.h)];
    case "circle": return ["e", R2(sh.x), R2(sh.y), R2(sh.r), R2(sh.r)];
    case "ellipse": return ["e", R2(sh.x), R2(sh.y), R2(sh.rx), R2(sh.ry)];
    case "poly": return ["p", sh.points.flatMap(([x, y]) => [R2(x), R2(y)])];
    case "path": return ["l", R2(sh.width), sh.points.flatMap(([x, y]) => [R2(x), R2(y)])];
  }
  return null;
}

function geomBounds(g) {
  switch (g[0]) {
    case "r": return { x0: g[1], y0: g[2], x1: g[1] + g[3], y1: g[2] + g[4] };
    case "e": return { x0: g[1] - g[3], y0: g[2] - g[4], x1: g[1] + g[3], y1: g[2] + g[4] };
    case "o": { const m = Math.max(g[3], g[4]); return { x0: g[1] - m, y0: g[2] - m, x1: g[1] + m, y1: g[2] + m }; }
    case "p": case "l": {
      const pts = g[0] === "p" ? g[1] : g[2];
      const pad = g[0] === "l" ? g[1] / 2 : 0;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
      return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
    }
  }
}

const overlaps = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const seedOf = (id) => R2((hashStr(String(id)) % 1000) / 1000);

// Simplify a long polygon so the generated shader stays small
function thin(pts, max = 40) {
  if (pts.length <= max) return pts;
  const step = pts.length / max;
  const out = [];
  for (let i = 0; i < max; i++) out.push(pts[Math.floor(i * step)]);
  return out;
}

export function buildAnimSpec(map) {
  if (map.animate === false) return null;
  const regions = [];
  const points = [];

  // paint order (same rules as the renderer) so later layers can cut earlier water
  const roomPolys = new Map(map.rooms.map((r) => [r.id, roomPolygon(r, map)]));
  const isOver = (t) => {
    if (t.layer === "over") return true;
    if (t.layer === "under") return false;
    const b = shapeBounds(t);
    const c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
    for (const poly of roomPolys.values()) if (pointInPoly(c, poly)) return true;
    return false;
  };
  const order = [
    ...map.terrain.filter((t) => !isOver(t)).map((t) => ({ el: t, mat: t.material, g: geom(t) })),
    ...map.rooms.map((r) => ({ el: r, mat: r.floor, g: geom(r, thin(roomPolys.get(r.id))) })),
    ...map.terrain.filter(isOver).map((t) => ({ el: t, mat: t.material, g: geom(t) })),
  ].filter((e) => e.g && e.el.animate !== false);

  // objects that sit over water hide it (boats, bridges, trees on the bank)
  const objCuts = map.objects
    .filter((o) => (o.layer || PROPS[o.type].layer) !== "floor" || o.type === "rug")
    .map((o) => ["o", R2(o.x), R2(o.y), R2(o.w * 0.48), R2(o.h * 0.48), R2((o.rotation || 0) * Math.PI / 180)]);

  order.forEach((e, i) => {
    const kind = WATER[e.mat];
    if (!kind) return;
    const b = geomBounds(e.g);
    const cuts = [];
    for (const later of order.slice(i + 1)) {
      if (WATER[later.mat] === kind) continue;
      if (overlaps(geomBounds(later.g), b)) cuts.push(later.g);
    }
    for (const c of objCuts) if (overlaps(geomBounds(c), b)) cuts.push(c);
    let flow = [0.35, 0.2];
    if (e.g[0] === "l") {
      const pts = e.g[2];
      const dx = pts[pts.length - 2] - pts[0], dy = pts[pts.length - 1] - pts[1];
      const l = Math.hypot(dx, dy) || 1;
      flow = [R2((dx / l) * 0.6), R2((dy / l) * 0.6)];
    }
    regions.push({ k: kind, g: e.g, c: cuts.slice(0, 12), f: flow });
  });

  for (const o of map.objects) {
    if (o.animate === false) continue;
    const def = PROPS[o.type];
    const lightR = o.light === false ? 0 : typeof o.light === "number" ? o.light : def.light || 0;
    const glow = Math.min(3.2, (lightR / 5) * 0.35);
    const col = o.lightColor || def.lightColor || "#ffa040";
    const s = Math.min(o.w, o.h);
    const sd = seedOf(o.id);
    switch (o.type) {
      case "torch": points.push(["f", R2(o.x), R2(o.y - 0.04), 0.1, R2(glow), col, sd]); break;
      case "brazier": points.push(["f", R2(o.x), R2(o.y), R2(s * 0.17), R2(glow), col, sd]); break;
      case "campfire": points.push(["f", R2(o.x), R2(o.y), R2(s * 0.19), R2(glow), col, sd]); break;
      case "forge": points.push(["f", R2(o.x), R2(o.y), R2(s * 0.11), R2(glow), col, sd]); break;
      case "lantern": points.push(["l", R2(o.x), R2(o.y), 0.06, R2(glow), col, sd]); break;
      case "candles": points.push(["l", R2(o.x), R2(o.y), 0.05, R2(Math.max(glow, 0.6)), col, sd]); break;
      case "altar": points.push(["l", R2(o.x), R2(o.y), 0.04, 0.8, "#ffd27a", sd]); break;
      case "crystals": points.push(["g", R2(o.x), R2(o.y), 0, R2(Math.max(o.w, o.h) * 0.95), o.color || col, sd]); break;
      case "mushrooms": if (o.variant === 1 || o.color === "glow") points.push(["m", R2(o.x), R2(o.y), 0, R2(Math.max(o.w, o.h) * 0.75), "#78e6ff", sd]); break;
      case "fountain": {
        const R = (Math.min(o.w, o.h) / 2) * 0.9 * 0.82;
        regions.push({ k: "water", g: ["e", R2(o.x), R2(o.y), R2(R), R2(R)], c: [["e", R2(o.x), R2(o.y), R2(R * 0.3), R2(R * 0.3)]], f: [0.2, 0.15] });
        break;
      }
    }
  }
  if (!regions.length && !points.length) return null;
  return { v: 1, w: map.width, h: map.height, r: regions.slice(0, 16), p: points.slice(0, 48) };
}

// ---- SkSL --------------------------------------------------------------------

const F = (v) => {
  const s = (+v).toFixed(4);
  return s.includes(".") ? s : s + ".0";
};
const V2 = (x, y) => `vec2(${F(x)}, ${F(y)})`;
const rgb = (hex) => {
  const h = String(hex || "#ffa040").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16);
  return `vec3(${F(((n >> 16) & 255) / 255)}, ${F(((n >> 8) & 255) / 255)}, ${F((n & 255) / 255)})`;
};

const LIB = `
uniform float time;
uniform vec2 size;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v / 0.875;
}
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.000001), 0.0, 1.0);
  return length(pa - ba * h);
}
float sdBox(vec2 p, vec2 c, vec2 hs) {
  vec2 d = abs(p - c) - hs;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
}
float sdEll(vec2 p, vec2 c, vec2 r, float ang) {
  vec2 d = p - c;
  float cs = cos(ang);
  float sn = sin(ang);
  d = vec2(d.x * cs + d.y * sn, -d.x * sn + d.y * cs);
  return (length(d / r) - 1.0) * min(r.x, r.y);
}

vec3 waterFx(vec2 p, float sd, vec2 flow, float k, float foamK) {
  float inside = smoothstep(0.02, 0.45, -sd);
  if (sd > 0.0) return vec3(0.0);
  vec2 uv = p + flow * time * 0.22;
  float n1 = vnoise(uv * 2.3 + vec2(time * 0.11, -time * 0.07));
  float n2 = vnoise(uv * 3.4 + vec2(-time * 0.09, time * 0.13) + 5.2);
  float lines = 1.0 - smoothstep(0.0, 0.045, min(abs(n1 - 0.5), abs(n2 - 0.5)));
  lines *= 0.6 + 0.4 * vnoise(uv * 1.3 - time * 0.05);
  float swell = vnoise(uv * 0.45 + time * 0.04);
  vec2 gq = uv * 6.0;
  vec2 cell = floor(gq);
  float h = hash12(cell);
  vec2 gp = cell + 0.2 + 0.6 * vec2(hash12(cell + 1.7), hash12(cell + 8.3));
  float glint = smoothstep(0.93, 1.0, h) * (1.0 - smoothstep(0.0, 0.09, length(gq - gp)))
              * pow(0.5 + 0.5 * sin(time * 2.7 + hash12(cell + 3.1) * 40.0), 6.0);
  float shore = (1.0 - smoothstep(0.0, 0.38, -sd));
  float foam = shore * (0.5 + 0.5 * sin(time * 1.6 + (p.x + p.y) * 2.2));
  return vec3(0.55, 0.8, 0.9) * lines * (0.55 + swell * 0.9) * k * inside
       + vec3(1.0) * glint * k * 1.5 * inside
       + vec3(0.85, 0.95, 1.0) * foam * k * foamK;
}

vec3 lavaFx(vec2 p, float sd, vec2 flow) {
  if (sd > 0.8) return vec3(0.0);
  float t = time;
  if (sd > 0.0) {
    float rim = (1.0 - smoothstep(0.0, 0.8, sd)) * (0.6 + 0.4 * sin(t * 1.1 + p.x * 1.3 + p.y));
    return vec3(1.0, 0.42, 0.12) * rim * 0.22;
  }
  float inside = smoothstep(0.0, 0.3, -sd);
  vec2 uv = p * 1.1 + flow * t * 0.08;
  float n = fbm(uv + vec2(t * 0.05, -t * 0.03));
  float veins = 1.0 - smoothstep(0.0, 0.11, abs(fbm(uv * 1.7 - vec2(t * 0.04, t * 0.02)) - 0.5));
  float pulse = 0.72 + 0.28 * sin(t * 1.3 + n * 6.0);
  vec3 hot = mix(vec3(1.0, 0.32, 0.04), vec3(1.0, 0.82, 0.35), veins);
  return hot * (veins * 0.38 + n * 0.07) * pulse * inside;
}

vec3 flameFx(vec2 p, vec2 c, float r, float R, vec3 col, float sd, float steady) {
  vec2 q = p - c;
  float d = length(q);
  float fl = 0.8 + 0.14 * vnoise(vec2(time * 6.0, sd * 17.0)) + 0.06 * sin(time * 21.0 + sd * 9.0);
  fl = mix(fl, 0.93 + 0.07 * vnoise(vec2(time * 2.0, sd * 5.0)), steady);
  vec3 o = vec3(0.0);
  if (R > 0.0) {
    o += col * exp(-d * d / (R * R * 0.25)) * 0.22 * fl;
  }
  if (d < r * 2.4) {
    float n = fbm(q / r * 1.4 + vec2(sd * 7.0, -time * 2.6));
    float edge = r * (0.5 + 0.75 * n) * fl;
    float core = 1.0 - smoothstep(edge * 0.2, edge, d);
    vec3 fc = mix(col, vec3(1.0, 0.93, 0.75), smoothstep(0.45, 1.0, core));
    o += fc * core * 0.75;
  }
  if (steady < 0.5) {
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float rate = 0.35 + 0.12 * fk;
      float off = hash12(vec2(sd * 31.0, fk));
      float ph = fract(time * rate + off);
      float ang = hash12(vec2(fk + 2.0, sd * 13.0) + floor(time * rate + off)) * 6.2832;
      vec2 sp = c + vec2(cos(ang), sin(ang)) * (r * 0.5 + ph * r * 3.2);
      float sdist = length(p - sp);
      o += vec3(1.0, 0.68, 0.28) * (1.0 - smoothstep(0.0, r * 0.14 + 0.012, sdist)) * (1.0 - ph) * 0.9;
    }
  }
  return o;
}

vec3 pulseFx(vec2 p, vec2 c, float R, vec3 col, float sd, float speed, float twinkle) {
  vec2 q = p - c;
  float pulse = 0.55 + 0.45 * sin(time * speed + sd * 6.2832);
  vec3 o = col * exp(-dot(q, q) / (R * R * 0.3)) * 0.3 * pulse;
  if (twinkle > 0.5) {
    for (int k = 0; k < 4; k++) {
      float fk = float(k);
      vec2 h = vec2(hash12(vec2(sd * 13.0, fk)), hash12(vec2(fk, sd * 7.0)));
      vec2 sp = c + (h - 0.5) * R * 0.9;
      float tw = pow(max(0.0, sin(time * (1.3 + h.x) + h.y * 30.0)), 12.0);
      o += mix(col, vec3(1.0), 0.6) * tw * (1.0 - smoothstep(0.0, 0.05, length(p - sp)));
    }
  }
  return o;
}
`;

function sdExpr(g, fnName, fns) {
  switch (g[0]) {
    case "r": return `sdBox(p, ${V2(g[1] + g[3] / 2, g[2] + g[4] / 2)}, ${V2(g[3] / 2, g[4] / 2)})`;
    case "e": return `sdEll(p, ${V2(g[1], g[2])}, ${V2(Math.max(0.05, g[3]), Math.max(0.05, g[4]))}, 0.0)`;
    case "o": return `sdEll(p, ${V2(g[1], g[2])}, ${V2(Math.max(0.05, g[3]), Math.max(0.05, g[4]))}, ${F(g[5])})`;
    case "l": {
      const pts = g[2];
      const body = [];
      for (let i = 0; i + 3 < pts.length; i += 2) body.push(`  d = min(d, sdSeg(p, ${V2(pts[i], pts[i + 1])}, ${V2(pts[i + 2], pts[i + 3])}));`);
      fns.push(`float ${fnName}(vec2 p) {\n  float d = 1000000.0;\n${body.join("\n")}\n  return d - ${F(g[1] / 2)};\n}`);
      return `${fnName}(p)`;
    }
    case "p": {
      const pts = g[1];
      const n = pts.length / 2;
      const body = [];
      for (let i = 0; i < n; i++) {
        const ax = pts[i * 2], ay = pts[i * 2 + 1], bx = pts[((i + 1) % n) * 2], by = pts[((i + 1) % n) * 2 + 1];
        body.push(`  d = min(d, sdSeg(p, ${V2(ax, ay)}, ${V2(bx, by)}));`);
        if (ay !== by) body.push(`  if ((${F(ay)} > p.y) != (${F(by)} > p.y) && p.x < ${F((bx - ax) / (by - ay))} * (p.y - ${F(ay)}) + ${F(ax)}) { ins = !ins; }`);
      }
      fns.push(`float ${fnName}(vec2 p) {\n  float d = 1000000.0;\n  bool ins = false;\n${body.join("\n")}\n  return ins ? -d : d;\n}`);
      return `${fnName}(p)`;
    }
  }
  return "1000000.0";
}

export function animSksl(spec) {
  const fns = [];
  const body = [];
  spec.r.forEach((reg, i) => {
    const b = geomBounds(reg.g);
    const pad = reg.k === "lava" ? 0.85 : 0.05;
    let expr = `float sd = ${sdExpr(reg.g, `rg${i}`, fns)};`;
    const cuts = reg.c.map((c, j) => `  sd = max(sd, -(${sdExpr(c, `ct${i}_${j}`, fns)}));`);
    const fx = reg.k === "lava" ? `lavaFx(p, sd, ${V2(reg.f[0], reg.f[1])})`
      : `waterFx(p, sd, ${V2(reg.f[0], reg.f[1])}, ${F({ water: 0.15, deep: 0.08, marsh: 0.05 }[reg.k] ?? 0.2)}, ${F(reg.k === "marsh" ? 0 : reg.k === "deep" ? 0.25 : 0.4)})`;
    body.push(`  if (p.x > ${F(b.x0 - pad)} && p.x < ${F(b.x1 + pad)} && p.y > ${F(b.y0 - pad)} && p.y < ${F(b.y1 + pad)}) {\n    ${expr}\n  ${cuts.join("\n  ")}\n    acc += ${fx};\n  }`);
  });
  for (const [kind, x, y, r, R, col, sd] of spec.p) {
    const ext = Math.max(R * 1.6, r * 3.6, 0.3);
    let call;
    if (kind === "f") call = `flameFx(p, ${V2(x, y)}, ${F(r)}, ${F(R)}, ${rgb(col)}, ${F(sd)}, 0.0)`;
    else if (kind === "l") call = `flameFx(p, ${V2(x, y)}, ${F(r)}, ${F(R)}, ${rgb(col)}, ${F(sd)}, 1.0)`;
    else if (kind === "g") call = `pulseFx(p, ${V2(x, y)}, ${F(R)}, ${rgb(col)}, ${F(sd)}, 1.4, 1.0)`;
    else call = `pulseFx(p, ${V2(x, y)}, ${F(R)}, ${rgb(col)}, ${F(sd)}, 0.7, 0.0)`;
    body.push(`  if (abs(p.x - ${F(x)}) < ${F(ext)} && abs(p.y - ${F(y)}) < ${F(ext)}) { acc += ${call}; }`);
  }
  return `${LIB}
${fns.join("\n")}

half4 main(float2 coord) {
  vec2 p = coord / size * ${V2(spec.w, spec.h)};
  vec3 acc = vec3(0.0);
${body.join("\n")}
  acc = clamp(acc, 0.0, 1.0);
  return half4(acc, max(acc.r, max(acc.g, acc.b)));
}
`;
}
