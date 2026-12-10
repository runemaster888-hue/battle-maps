// Seeded randomness and noise. Everything visual is derived from the map's
// seed plus a stable key (element id, material name), so re-rendering a map
// gives the same picture and editing one object doesn't reshuffle the rest.

export function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngFor(...parts) {
  return mulberry32(hashStr(parts.join("|")));
}

export const rand = (rng, a, b) => a + (b - a) * rng();
export const randInt = (rng, a, b) => Math.floor(a + (b - a + 1) * rng());
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];

const fade = (t) => t * t * (3 - 2 * t);

// Value-noise lattice that wraps every `period` cells (period 0 = no wrap).
function lattice(rng, period) {
  const n = period > 0 ? period : 256;
  const g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = rng();
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const x0 = ((xi % n) + n) % n, y0 = ((yi % n) + n) % n;
    const x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
    const a = g[y0 * n + x0], b = g[y0 * n + x1], c = g[y1 * n + x0], d = g[y1 * n + x1];
    const u = fade(xf), v = fade(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

// Fractal noise sampler. With tile>0 it is seamless over [0,tile) in both axes.
// freq = base lattice cells across one unit of input.
export function makeFbm(rng, { octaves = 4, persistence = 0.5, period = 0 } = {}) {
  const layers = [];
  for (let o = 0; o < octaves; o++) layers.push(lattice(rng, period > 0 ? period * 2 ** o : 0));
  let norm = 0;
  for (let o = 0; o < octaves; o++) norm += persistence ** o;
  return (x, y) => {
    let v = 0, amp = 1, f = 1;
    for (let o = 0; o < octaves; o++) {
      v += layers[o](x * f, y * f) * amp;
      amp *= persistence;
      f *= 2;
    }
    return v / norm;
  };
}

// Fill a Float32Array (size x size) with seamless fbm; `cells` = base lattice
// cells across the tile.
export function tileField(rng, size, cells, octaves = 4, persistence = 0.5) {
  const fbm = makeFbm(rng, { octaves, persistence, period: cells });
  const out = new Float32Array(size * size);
  const k = cells / size;
  let min = Infinity, max = -Infinity;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = fbm(x * k, y * k);
      out[y * size + x] = v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  const span = max - min || 1;
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - min) / span;
  return out;
}

// Box blur on a Float32Array image (in place, repeated passes ~ gaussian).
export function blurField(a, w, h, r, passes = 2) {
  if (r < 1) return a;
  r = Math.round(r);
  const tmp = new Float32Array(a.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      let acc = 0;
      const row = y * w;
      for (let x = -r; x <= r; x++) acc += a[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc / (2 * r + 1);
        acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / (2 * r + 1);
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function hexToRgb(hex) {
  const m = /^rgba?\(([^)]+)\)/.exec(hex);
  if (m) return m[1].split(",").slice(0, 3).map((v) => parseFloat(v));
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbStr([r, g, b], a = 1) {
  return a >= 1 ? `rgb(${r | 0},${g | 0},${b | 0})` : `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}

// Shift a hex colour lighter (amt>0) or darker (amt<0), amt in -1..1
export function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const f = (c) => (amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
  return rgbStr([f(r), f(g), f(b)]);
}

// Sample a colour ramp (array of hex) at t in 0..1 -> [r,g,b]
export function ramp(stops, t) {
  const rgb = stops.map(hexToRgb);
  const x = clamp(t) * (rgb.length - 1);
  const i = Math.min(rgb.length - 2, Math.floor(x));
  const f = x - i;
  const a = rgb[i], b = rgb[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
