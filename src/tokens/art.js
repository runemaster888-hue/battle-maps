// Token art, second generation: animals built around a spine (shaped bodies, jointed legs,
// fur that flows, stripes that wrap), and detailed weapons and gear.
// Everything is drawn facing up (-y), centred on the origin, in units of k.

import { shade } from "../noise.js";
import { mulberry32, rand } from "../noise.js";
import { TAU, circle, ell, poly, line, rr, lit, lin, fillStroke, shadowOn, shadowOff, capsule, taper, rgba, glow, METAL, DARKMETAL, WOOD, OUT, spline, smooth, ribbon, innerShade, mix } from "./draw.js";

const INK = "rgba(18,12,8,0.62)";

// ================================================================== animals

// Spine keys [x, y, half width] from the nose back, legs [joint, paw] per corner, tail keys.
const BEASTS = {
  wolf: {
    keys: [[0, -0.93, 0.024], [0, -0.83, 0.06], [0, -0.7, 0.128], [0, -0.61, 0.145], [0, -0.49, 0.1], [0, -0.32, 0.19], [0, -0.14, 0.19], [0, 0.06, 0.135], [0, 0.24, 0.17], [0, 0.38, 0.125], [0, 0.45, 0.055]],
    head: 3, neck: 4, tailFrom: 9,
    legs: [[[-0.12, -0.3], [-0.27, -0.5]], [[0.12, -0.3], [0.28, -0.19]], [[-0.12, 0.25], [-0.25, 0.5]], [[0.12, 0.25], [0.27, 0.13]]],
    legW: [0.1, 0.055], paw: 0.052,
    tail: [[0, 0.43, 0.055], [0.03, 0.58, 0.085], [0.1, 0.73, 0.08], [0.12, 0.88, 0.032]], bushy: true,
    ears: "pointed", earSize: 1.6, nose: "dark", muzzleLight: 0.35,
  },
  cat: {
    keys: [[0, -0.87, 0.032], [0, -0.81, 0.078], [0, -0.7, 0.158], [0, -0.61, 0.16], [0, -0.5, 0.115], [0, -0.34, 0.2], [0, -0.15, 0.195], [0, 0.05, 0.14], [0, 0.23, 0.175], [0, 0.37, 0.12], [0, 0.43, 0.05]],
    head: 3, neck: 4, tailFrom: 9,
    legs: [[[-0.12, -0.32], [-0.28, -0.53]], [[0.12, -0.32], [0.29, -0.2]], [[-0.12, 0.23], [-0.26, 0.5]], [[0.12, 0.23], [0.28, 0.1]]],
    legW: [0.11, 0.066], paw: 0.066,
    tail: [[0, 0.42, 0.04], [0.1, 0.56, 0.036], [0.25, 0.6, 0.034], [0.37, 0.7, 0.032], [0.4, 0.85, 0.029]],
    ears: "round-tri", earSize: 1.6, nose: "pink", muzzleLight: 0.55, whiskers: true,
  },
  bear: {
    keys: [[0, -0.87, 0.04], [0, -0.79, 0.085], [0, -0.66, 0.165], [0, -0.57, 0.185], [0, -0.45, 0.17], [0, -0.27, 0.275], [0, -0.06, 0.285], [0, 0.14, 0.25], [0, 0.32, 0.255], [0, 0.46, 0.185], [0, 0.53, 0.07]],
    head: 3, neck: 4, tailFrom: 10,
    legs: [[[-0.16, -0.26], [-0.32, -0.46]], [[0.16, -0.26], [0.34, -0.14]], [[-0.16, 0.32], [-0.31, 0.55]], [[0.16, 0.32], [0.33, 0.2]]],
    legW: [0.14, 0.105], paw: 0.085, claws: true,
    tail: null, stub: true,
    ears: "round", earSize: 1.35, nose: "dark", muzzleLight: 0.25,
  },
  boar: {
    keys: [[0, -0.85, 0.056], [0, -0.77, 0.085], [0, -0.62, 0.135], [0, -0.53, 0.165], [0, -0.42, 0.18], [0, -0.25, 0.24], [0, -0.06, 0.235], [0, 0.14, 0.2], [0, 0.31, 0.2], [0, 0.44, 0.14], [0, 0.5, 0.05]],
    head: 3, neck: 4, tailFrom: 9,
    legs: [[[-0.13, -0.24], [-0.26, -0.42]], [[0.13, -0.24], [0.28, -0.13]], [[-0.13, 0.3], [-0.25, 0.5]], [[0.13, 0.3], [0.27, 0.17]]],
    legW: [0.095, 0.052], paw: 0.05, hooves: true,
    tail: [[0, 0.48, 0.022], [0.04, 0.6, 0.018], [0.02, 0.7, 0.015]], tuft: true,
    ears: "flop", earSize: 1.3, nose: "snout", muzzleLight: 0, bristles: true, tusks: true,
  },
  rat: {
    keys: [[0, -0.9, 0.018], [0, -0.81, 0.052], [0, -0.66, 0.108], [0, -0.58, 0.115], [0, -0.49, 0.092], [0, -0.34, 0.155], [0, -0.12, 0.2], [0, 0.1, 0.19], [0, 0.26, 0.14], [0, 0.34, 0.04]],
    head: 3, neck: 4, tailFrom: 8,
    legs: [[[-0.1, -0.33], [-0.21, -0.47]], [[0.1, -0.33], [0.22, -0.25]], [[-0.11, 0.18], [-0.25, 0.33]], [[0.11, 0.18], [0.26, 0.05]]],
    legW: [0.07, 0.04], paw: 0.042, pinkPaws: true,
    tail: [[0, 0.32, 0.032], [0.16, 0.46, 0.027], [0.32, 0.62, 0.021], [0.28, 0.8, 0.015], [0.12, 0.9, 0.009]], naked: true,
    ears: "big-round", earSize: 1.25, nose: "pink", muzzleLight: 0.15, whiskers: true,
  },
  ape: {
    keys: [[0, -0.74, 0.07], [0, -0.66, 0.11], [0, -0.55, 0.14], [0, -0.44, 0.14], [0, -0.3, 0.3], [0, -0.12, 0.26], [0, 0.07, 0.19], [0, 0.22, 0.2], [0, 0.34, 0.12]],
    head: 2, neck: 3, tailFrom: 99,
    legs: [[[-0.2, -0.32], [-0.37, -0.6]], [[0.2, -0.32], [0.35, -0.58]], [[-0.11, 0.22], [-0.28, 0.4]], [[0.11, 0.22], [0.27, 0.36]]],
    arms: true, legW: [0.12, 0.085], paw: 0.07, fists: true,
    tail: null,
    ears: "side", earSize: 1.3, nose: "ape", muzzleLight: 0,
  },
  horse: {
    keys: [[0, -0.95, 0.045], [0, -0.88, 0.062], [0, -0.77, 0.07], [0, -0.67, 0.09], [0, -0.55, 0.082], [0, -0.42, 0.11], [0, -0.27, 0.18], [0, -0.1, 0.19], [0, 0.08, 0.175], [0, 0.25, 0.195], [0, 0.39, 0.165], [0, 0.45, 0.07]],
    head: 3, neck: 5, tailFrom: 10,
    legs: [[[-0.11, -0.25], [-0.23, -0.42]], [[0.11, -0.25], [0.24, -0.15]], [[-0.11, 0.28], [-0.23, 0.48]], [[0.11, 0.28], [0.245, 0.18]]],
    legW: [0.08, 0.046], paw: 0.048, hooves: true,
    tail: [[0, 0.43, 0.055], [0.02, 0.6, 0.075], [0.06, 0.78, 0.075], [0.04, 0.92, 0.04]], hairTail: true,
    ears: "small", earSize: 1.4, nose: "horse", muzzleLight: 0, mane: true,
  },
  deer: {
    keys: [[0, -0.9, 0.03], [0, -0.83, 0.05], [0, -0.72, 0.075], [0, -0.64, 0.092], [0, -0.53, 0.072], [0, -0.42, 0.09], [0, -0.27, 0.155], [0, -0.1, 0.165], [0, 0.08, 0.15], [0, 0.24, 0.17], [0, 0.37, 0.14], [0, 0.42, 0.06]],
    head: 3, neck: 5, tailFrom: 10,
    legs: [[[-0.1, -0.25], [-0.21, -0.41]], [[0.1, -0.25], [0.22, -0.14]], [[-0.1, 0.27], [-0.21, 0.46]], [[0.1, 0.27], [0.22, 0.18]]],
    legW: [0.068, 0.036], paw: 0.038, hooves: true,
    tail: [[0, 0.41, 0.04], [0, 0.5, 0.045], [0, 0.56, 0.022]], whiteTail: true,
    ears: "deer", earSize: 1.3, nose: "dark", muzzleLight: 0.3, antlers: true,
  },
};

function rot(p, c, a) {
  const s = Math.sin(a), co = Math.cos(a), dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * co - dy * s, c[1] + dx * s + dy * co, p[2]];
}
const scaleKeys = (keys, k) => keys.map(([x, y, w]) => [x * k, y * k, w * k]);

// A pose: head turned a little, spine with a gentle curve, tail swung
function pose(spec, rng) {
  const turn = rand(rng, 0.12, 0.3) * (rng() < 0.5 ? -1 : 1), bend = rand(rng, -0.07, 0.07);
  let keys = spec.keys.map(([x, y, w]) => [x + bend * Math.cos((y + 0.1) * 2.2), y, w]);
  const pivot = keys[spec.neck];
  keys = keys.map((p, i) => (i < spec.neck ? rot(p, pivot, turn) : p));
  const flip = rng() < 0.5 ? -1 : 1;
  const tail = spec.tail ? spec.tail.map(([x, y, w], i) => [flip * x + keys[keys.length - 1][0] * (i === 0 ? 1 : 0.6), y, w]) : null;
  return { keys, tail, turn, flip, bend };
}

function furDir(s, side, t) { return [s.tx + s.nx * side * t, s.ty + s.ny * side * t]; }

function furStrokes(ctx, k, S, col, rng, n, from = 0, to = S.length, len = 0.032, spread = 0.75) {
  ctx.lineCap = "round";
  const lw = Math.max(0.6, k * 0.0065);
  const light = shade(col, 0.35), dark = shade(col, -0.45);
  for (let i = 0; i < n; i++) {
    const s = S[Math.floor(rand(rng, from, to - 0.001))];
    const side = rand(rng, -1, 1);
    const x = s.x + s.nx * side * s.w * 0.96, y = s.y + s.ny * side * s.w * 0.96;
    const [dx, dy] = furDir(s, side, spread * Math.abs(side) * Math.sign(side) * 1.2);
    const d = Math.hypot(dx, dy) || 1, L = k * len * rand(rng, 0.6, 1.2);
    ctx.strokeStyle = rng() < 0.45 ? rgba(light, 0.22) : rgba(dark, 0.22);
    ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (dx / d) * L * 0.5 + s.nx * side * L * 0.15, y + (dy / d) * L * 0.5 + s.ny * side * L * 0.15, x + (dx / d) * L, y + (dy / d) * L); ctx.stroke();
  }
}

// Stripes that start near the spine and wrap down the flanks, curving back
function stripes(ctx, k, S, from, to, rng, col = "rgba(22,14,8,0.85)", every = 0.065) {
  ctx.fillStyle = col;
  let acc = 0;
  for (let i = from; i < to - 3; i++) {
    acc += Math.hypot(S[i + 1].x - S[i].x, S[i + 1].y - S[i].y);
    if (acc < k * every * rand(rng, 0.8, 1.25)) continue;
    acc = 0;
    for (const side of [-1, 1]) {
      if (rng() < 0.12) continue;
      const a = S[i], b = S[Math.min(to - 1, i + 1)], c = S[Math.min(to - 1, i + 3)];
      const p0 = [a.x + a.nx * side * a.w * rand(rng, 0.05, 0.3), a.y + a.ny * side * a.w * rand(rng, 0.05, 0.3)];
      const p1 = [b.x + b.nx * side * b.w * 0.5, b.y + b.ny * side * b.w * 0.5];
      const p2 = [c.x + c.nx * side * c.w * 0.85, c.y + c.ny * side * c.w * 0.85];
      const p3 = [c.x + c.nx * side * c.w * 1.15 + c.tx * k * 0.02, c.y + c.ny * side * c.w * 1.15 + c.ty * k * 0.02];
      taper(ctx, p0, p1, p2, p3, k * rand(rng, 0.012, 0.024), k * rand(rng, 0.016, 0.03), 12);
      ctx.fill();
      if (rng() < 0.3) { // a forked end
        const q = [c.x + c.nx * side * c.w * 1.1 - c.tx * k * 0.03, c.y + c.ny * side * c.w * 1.1 - c.ty * k * 0.03];
        taper(ctx, p1, p1, q, q, k * 0.012, k * 0.004, 6); ctx.fill();
      }
    }
  }
}

function rosettes(ctx, k, S, from, to, rng, col, n = 40) {
  for (let i = 0; i < n; i++) {
    const s = S[Math.floor(rand(rng, from, to - 0.001))];
    const side = rand(rng, -0.9, 0.9);
    const x = s.x + s.nx * side * s.w, y = s.y + s.ny * side * s.w, r = k * rand(rng, 0.014, 0.024);
    ctx.fillStyle = rgba(shade(col, -0.18), 0.5); circle(ctx, x, y, r); ctx.fill();
    ctx.fillStyle = "rgba(25,16,10,0.75)";
    const m = 4 + Math.floor(rng() * 2);
    for (let j = 0; j < m; j++) { if (rng() < 0.2) continue; const a = (j / m) * TAU + rand(rng, -0.3, 0.3); ell(ctx, x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25, r * 0.42, r * 0.28, a + Math.PI / 2); ctx.fill(); }
  }
}

function sampleAt(S, keys, idx, n = 10) { return S[Math.min(S.length - 1, idx * n)]; }

// One jointed leg from the shoulder/hip to the paw, knee pushed outward
function legGeom(j, p, side) {
  const mx = (j[0] + p[0]) / 2, my = (j[1] + p[1]) / 2;
  const dx = p[0] - j[0], dy = p[1] - j[1], d = Math.hypot(dx, dy) || 1;
  const out = 0.12 * d;
  return [j, [mx + side * Math.abs(dy / d) * out, my - Math.sign(dy) * Math.abs(dx / d) * out * 0.3], p];
}

function drawLeg(ctx, k, g, w0, w1, col, spec, rng, front) {
  const [j, kn, p] = g;
  const R = ribbon([[j[0], j[1], w0 / 2], [kn[0], kn[1], (w0 + w1) / 2.6], [p[0], p[1], w1 / 2]], 8);
  const path = () => smooth(ctx, R.outline);
  path(); ctx.fillStyle = lin(ctx, j[0], j[1], p[0], p[1], [[0, shade(col, -0.35)], [0.55, col], [1, shade(col, 0.12)]]); ctx.fill();
  innerShade(ctx, path, k, 0.35, 4, 0.05);
  path(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // paw / hoof / fist
  const a = Math.atan2(p[1] - kn[1], p[0] - kn[0]);
  const pr = k * spec.paw;
  if (spec.hooves) {
    ell(ctx, p[0], p[1], pr * 0.8, pr * 0.95, a + Math.PI / 2); fillStroke(ctx, lit(ctx, p[0], p[1], pr, "#2e2622", 0.3), INK, OUT(k));
    ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = OUT(k);
    if (!spec.mane) line(ctx, p[0], p[1], p[0] + Math.cos(a) * pr * 0.9, p[1] + Math.sin(a) * pr * 0.9);
    return;
  }
  const pc = spec.pinkPaws ? "#d9a3a0" : spec.fists ? shade(col, -0.25) : shade(col, -0.05);
  ell(ctx, p[0], p[1], pr * 0.85, pr, a + Math.PI / 2); fillStroke(ctx, lit(ctx, p[0], p[1], pr, pc, 0.25), INK, OUT(k));
  // toes
  if (!spec.fists) for (const t of [-0.55, -0.18, 0.18, 0.55]) { const b = a + t; circle(ctx, p[0] + Math.cos(b) * pr * 0.72, p[1] + Math.sin(b) * pr * 0.72, pr * 0.3); ctx.fillStyle = lit(ctx, p[0] + Math.cos(b) * pr * 0.72, p[1] + Math.sin(b) * pr * 0.72, pr * 0.3, pc, 0.3); ctx.fill(); }
  ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = Math.max(0.6, k * 0.006);
  for (const t of [-0.45, 0, 0.45]) {
    const b = a + t;
    line(ctx, p[0] + Math.cos(b) * pr * 0.25, p[1] + Math.sin(b) * pr * 0.25, p[0] + Math.cos(b) * pr * 0.95, p[1] + Math.sin(b) * pr * 0.95);
  }
  if (spec.claws) {
    ctx.strokeStyle = "#e8e0cf"; ctx.lineWidth = Math.max(0.8, k * 0.01); ctx.lineCap = "round";
    for (const t of [-0.5, -0.17, 0.17, 0.5]) { const b = a + t; line(ctx, p[0] + Math.cos(b) * pr * 0.95, p[1] + Math.sin(b) * pr * 0.95, p[0] + Math.cos(b) * pr * 1.3, p[1] + Math.sin(b) * pr * 1.3); }
  }
}

function ears(ctx, k, spec, S, keys, fur, rng) {
  const sk = sampleAt(S, keys, spec.head);
  for (const side of [-1, 1]) {
    const bx = sk.x + sk.nx * side * sk.w * 0.72 + sk.tx * k * 0.035, by = sk.y + sk.ny * side * sk.w * 0.72 + sk.ty * k * 0.035;
    const ang = Math.atan2(sk.ty, sk.tx); // pointing back along the body
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang - Math.PI / 2); ctx.scale(-side * (spec.earSize || 1), spec.earSize || 1);
    // local: +y = back along the body, +x = outward on this side
    const inner = spec.ears === "big-round" ? "#d9a3a0" : shade(fur, -0.4);
    switch (spec.ears) {
      case "pointed": {
        ctx.beginPath(); ctx.moveTo(-k * 0.012, -k * 0.03); ctx.quadraticCurveTo(k * 0.03, -k * 0.035, k * 0.045, -k * 0.012); ctx.lineTo(k * 0.04, k * 0.06); ctx.closePath();
        fillStroke(ctx, lin(ctx, 0, -k * 0.03, 0, k * 0.06, [[0, shade(fur, 0.05)], [1, shade(fur, -0.35)]]), INK, OUT(k));
        poly(ctx, [[k * 0.0, -k * 0.018], [k * 0.03, -k * 0.016], [k * 0.033, k * 0.035]]); ctx.fillStyle = rgba(inner, 0.75); ctx.fill();
        break;
      }
      case "round-tri": {
        ctx.beginPath(); ctx.moveTo(-k * 0.035, -k * 0.03); ctx.quadraticCurveTo(k * 0.06, -k * 0.06, k * 0.065, k * 0.04); ctx.quadraticCurveTo(k * 0.02, k * 0.02, -k * 0.035, -k * 0.03); ctx.closePath();
        fillStroke(ctx, shade(fur, -0.55), INK, OUT(k));
        circle(ctx, k * 0.03, -k * 0.005, k * 0.012); ctx.fillStyle = "rgba(240,235,225,0.85)"; ctx.fill();
        break;
      }
      case "round": {
        circle(ctx, k * 0.02, k * 0.005, k * 0.045); fillStroke(ctx, lit(ctx, k * 0.02, 0, k * 0.045, fur, 0.2), INK, OUT(k));
        circle(ctx, k * 0.02, k * 0.005, k * 0.022); ctx.fillStyle = rgba(inner, 0.6); ctx.fill();
        break;
      }
      case "big-round": {
        ell(ctx, k * 0.035, k * 0.0, k * 0.06, k * 0.05); fillStroke(ctx, lit(ctx, k * 0.03, 0, k * 0.06, "#c99a98", 0.2), INK, OUT(k));
        ell(ctx, k * 0.035, k * 0.0, k * 0.035, k * 0.03); ctx.fillStyle = "rgba(150,90,90,0.5)"; ctx.fill();
        break;
      }
      case "flop": {
        ctx.beginPath(); ctx.moveTo(-k * 0.02, -k * 0.02); ctx.quadraticCurveTo(k * 0.09, -k * 0.06, k * 0.11, k * 0.02); ctx.quadraticCurveTo(k * 0.05, k * 0.04, -k * 0.02, k * 0.02); ctx.closePath();
        fillStroke(ctx, lit(ctx, k * 0.04, 0, k * 0.08, shade(fur, -0.1), 0.2), INK, OUT(k));
        break;
      }
      case "small": case "deer": {
        const L = spec.ears === "deer" ? 0.085 : 0.055, W = spec.ears === "deer" ? 0.032 : 0.022;
        ctx.beginPath(); ctx.moveTo(-k * 0.01, -k * 0.01); ctx.quadraticCurveTo(k * L * 0.7, -k * W * 1.2, k * L, k * 0.02); ctx.quadraticCurveTo(k * L * 0.5, k * W * 1.2, -k * 0.01, k * 0.015); ctx.closePath();
        fillStroke(ctx, lit(ctx, k * 0.03, 0, k * 0.06, shade(fur, -0.05), 0.2), INK, OUT(k));
        ctx.strokeStyle = rgba(inner, 0.6); ctx.lineWidth = k * 0.008; line(ctx, k * 0.008, 0, k * L * 0.75, k * 0.015);
        break;
      }
      case "side": {
        ell(ctx, k * 0.0, k * 0.02, k * 0.025, k * 0.032); fillStroke(ctx, "#4a3a32", INK, OUT(k));
        break;
      }
    }
    ctx.restore();
  }
}

function eyes(ctx, k, spec, S, keys, col, slit) {
  const c = S[Math.min(S.length - 1, (spec.head - 1) * 10 + 4)];
  for (const side of [-1, 1]) {
    const x = c.x + c.nx * side * c.w * 0.6, y = c.y + c.ny * side * c.w * 0.6;
    const a = Math.atan2(c.ty, c.tx) + side * 0.5;
    ell(ctx, x, y, k * 0.024, k * 0.014, a); ctx.fillStyle = "#14100c"; ctx.fill();
    ell(ctx, x, y, k * 0.019, k * 0.0105, a); ctx.fillStyle = col; ctx.fill();
    if (slit) { ell(ctx, x, y, k * 0.004, k * 0.009, a); } else circle(ctx, x, y, k * 0.006);
    ctx.fillStyle = "#0a0806"; ctx.fill();
    circle(ctx, x - k * 0.006, y - k * 0.005, k * 0.0035); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fill();
  }
}

function noseAndMouth(ctx, k, spec, S, fur) {
  const tip = S[0], m = S[Math.min(S.length - 1, 6)];
  const ang = Math.atan2(tip.ty, tip.tx);
  const x = tip.x + tip.tx * k * 0.012, y = tip.y + tip.ty * k * 0.012;
  switch (spec.nose) {
    case "dark": case "pink": {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang - Math.PI / 2);
      const c = spec.nose === "pink" && spec.ears !== "big-round" ? "#8a4a48" : spec.nose === "pink" ? "#d99a98" : "#17110e";
      ctx.beginPath(); ctx.moveTo(-k * 0.026, -k * 0.004); ctx.quadraticCurveTo(0, -k * 0.016, k * 0.026, -k * 0.004); ctx.quadraticCurveTo(k * 0.012, k * 0.024, 0, k * 0.026); ctx.quadraticCurveTo(-k * 0.012, k * 0.024, -k * 0.026, -k * 0.004); ctx.closePath();
      fillStroke(ctx, lit(ctx, 0, 0, k * 0.03, c, 0.35), "rgba(0,0,0,0.5)", OUT(k) * 0.8);
      ctx.restore();
      break;
    }
    case "snout": {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang - Math.PI / 2);
      ell(ctx, 0, -k * 0.005, k * 0.05, k * 0.03); fillStroke(ctx, lit(ctx, 0, 0, k * 0.05, "#b07a72", 0.25), INK, OUT(k));
      for (const s of [-1, 1]) { ell(ctx, s * k * 0.018, -k * 0.005, k * 0.008, k * 0.012); ctx.fillStyle = "#3a1c18"; ctx.fill(); }
      ctx.restore();
      break;
    }
    case "horse": {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang - Math.PI / 2);
      ell(ctx, 0, k * 0.02, k * 0.038, k * 0.035); ctx.fillStyle = rgba(shade(fur, -0.5), 0.55); ctx.fill();
      for (const s of [-1, 1]) { ell(ctx, s * k * 0.02, k * 0.012, k * 0.007, k * 0.012, s * 0.4); ctx.fillStyle = "#1a1210"; ctx.fill(); }
      ctx.restore();
      break;
    }
    case "ape": {
      // a bare face at the front of the head
      const f = S[Math.min(S.length - 1, 8)];
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(ang - Math.PI / 2);
      ell(ctx, 0, k * 0.035, k * 0.09, k * 0.075); fillStroke(ctx, lit(ctx, 0, 0, k * 0.08, "#6e5c52", 0.3), INK, OUT(k));
      ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = k * 0.016; ctx.beginPath(); ctx.moveTo(-k * 0.08, k * 0.075); ctx.quadraticCurveTo(0, k * 0.1, k * 0.08, k * 0.075); ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.moveTo(-k * 0.06, k * 0.06); ctx.quadraticCurveTo(0, k * 0.08, k * 0.06, k * 0.06); ctx.stroke();
      for (const s of [-1, 1]) { ell(ctx, s * k * 0.015, -k * 0.012, k * 0.008, k * 0.006); ctx.fillStyle = "#120c0a"; ctx.fill(); }
      ctx.restore();
      break;
    }
  }
}

function whiskers(ctx, k, S) {
  const m = S[Math.min(S.length - 1, 7)];
  ctx.strokeStyle = "rgba(245,240,230,0.75)"; ctx.lineWidth = Math.max(0.5, k * 0.0045); ctx.lineCap = "round";
  for (const side of [-1, 1]) for (let i = -1; i <= 1; i++) {
    const x = m.x + m.nx * side * m.w * 0.7, y = m.y + m.ny * side * m.w * 0.7;
    const ex = x + m.nx * side * k * 0.13 + m.tx * k * (0.02 + i * 0.035), ey = y + m.ny * side * k * 0.13 + m.ty * k * (0.02 + i * 0.035);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + ex) / 2 - m.tx * k * 0.02, (y + ey) / 2 - m.ty * k * 0.02, ex, ey); ctx.stroke();
  }
}

function antlers(ctx, k, S, keys, spec, col = "#7a5a3a") {
  const sk = sampleAt(S, keys, spec.head);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const side of [-1, 1]) {
    const bx = sk.x + sk.nx * side * sk.w * 0.5, by = sk.y + sk.ny * side * sk.w * 0.5;
    const o = [sk.nx * side, sk.ny * side], b = [sk.tx, sk.ty], f = [-sk.tx, -sk.ty];
    const P = (u, v) => [bx + o[0] * k * u + b[0] * k * v, by + o[1] * k * u + b[1] * k * v];
    const beam = [P(0, 0), P(0.08, 0.02), P(0.17, -0.02), P(0.24, -0.1), P(0.27, -0.2)];
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? lin(ctx, bx, by, beam[4][0], beam[4][1], [[0, shade(col, -0.1)], [1, shade(col, 0.35)]]) : INK;
      ctx.lineWidth = k * (pass ? 0.024 : 0.024 + 0.012);
      smooth(ctx, beam, false); ctx.stroke();
      ctx.lineWidth = k * (pass ? 0.015 : 0.027);
      for (const [a, c] of [[1, P(0.06, -0.08)], [2, P(0.16, -0.13)], [3, P(0.31, -0.08)], [3, P(0.2, -0.22)]]) { line(ctx, beam[a][0], beam[a][1], c[0], c[1]); }
    }
  }
}

function mane(ctx, k, S, from, to, col, rng) {
  // a crest of hair along the neck, falling to one side, with a forelock between the ears
  const side = rng() < 0.5 ? -1 : 1;
  const pts = S.slice(from, to);
  const crest = pts.map((s) => [s.x - s.nx * side * s.w * 0.2, s.y - s.ny * side * s.w * 0.2]);
  const fall = pts.map((s, i) => { const t = i / (pts.length - 1); const w = s.w * (0.45 + 0.5 * Math.sin(t * Math.PI)); return [s.x + s.nx * side * w + s.tx * k * 0.02, s.y + s.ny * side * w + s.ty * k * 0.02]; });
  const shape = [...crest, ...fall.slice().reverse()];
  const path = () => smooth(ctx, shape);
  shadowOn(ctx, k, 0.4); path(); ctx.fillStyle = col; ctx.fill(); shadowOff(ctx);
  ctx.save(); path(); ctx.clip();
  ctx.lineCap = "round";
  for (let i = 0; i < pts.length * 4; i++) {
    const j = Math.floor(rand(rng, 0, pts.length - 0.01)), s = pts[j];
    const x = crest[j][0], y = crest[j][1];
    const L = k * rand(rng, 0.06, 0.12);
    ctx.strokeStyle = rng() < 0.35 ? rgba(shade(col, 0.45), 0.6) : rgba(shade(col, -0.4), 0.6); ctx.lineWidth = Math.max(0.6, k * rand(rng, 0.004, 0.009));
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + s.nx * side * L * 0.5 + s.tx * L * 0.2, y + s.ny * side * L * 0.5 + s.ty * L * 0.2, x + s.nx * side * L + s.tx * L * 0.5, y + s.ny * side * L + s.ty * L * 0.5); ctx.stroke();
  }
  ctx.restore();
  path(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
  const f = pts[0];
  for (let i = 0; i < 9; i++) { const o = rand(rng, -0.5, 0.5) * f.w; ctx.strokeStyle = i % 3 ? col : rgba(shade(col, 0.4), 0.7); ctx.lineWidth = k * 0.01; line(ctx, f.x + f.nx * o, f.y + f.ny * o, f.x + f.nx * o * 1.3 - f.tx * k * 0.06, f.y + f.ny * o * 1.3 - f.ty * k * 0.06); }
}

function lionMane(ctx, k, S, spec, keys, col, rng) {
  const c = sampleAt(S, keys, spec.neck);
  const cx = c.x - c.tx * k * 0.03, cy = c.y - c.ty * k * 0.03;
  const pts = [];
  for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; const r = k * (i % 2 ? 0.2 : 0.25) * rand(rng, 0.9, 1.08); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.05]); }
  shadowOn(ctx, k, 0.6); smooth(ctx, pts); ctx.fillStyle = col; ctx.fill(); shadowOff(ctx);
  smooth(ctx, pts); fillStroke(ctx, lit(ctx, cx, cy, k * 0.25, col, 0.25), INK, OUT(k));
  ctx.save(); smooth(ctx, pts); ctx.clip();
  ctx.lineCap = "round";
  for (let i = 0; i < 160; i++) {
    const a = rand(rng, 0, TAU), r0 = k * rand(rng, 0.05, 0.2);
    const x = cx + Math.cos(a) * r0, y = cy + Math.sin(a) * r0;
    ctx.strokeStyle = rng() < 0.5 ? "rgba(255,235,200,0.18)" : "rgba(40,20,5,0.25)"; ctx.lineWidth = Math.max(0.6, k * 0.008);
    line(ctx, x, y, x + Math.cos(a + 0.3) * k * 0.05, y + Math.sin(a + 0.3) * k * 0.05);
  }
  ctx.restore();
}

export function topQuadruped(ctx, k, L, rng) {
  const type = BEASTS[L.beastType] ? L.beastType : "wolf";
  const spec = BEASTS[type];
  const fur = L.fur;
  const legCol = shade(fur, -0.12);
  const P = pose(spec, rng);
  // a little wider than life: reads better on a one-square token
  const keys = scaleKeys(P.keys.map(([x, y, w], i) => [x, y, w * (i <= spec.head ? 1.12 : 1.22)]), k);
  const body = ribbon(keys, 10);
  const S = body.S;
  const bodyPath = () => smooth(ctx, body.outline);
  const tailR = P.tail ? ribbon(scaleKeys(P.tail, k), 8) : null;
  const tailPath = tailR ? () => smooth(ctx, tailR.outline) : null;
  // legs: joints follow the (bent) spine
  // legs hang from the (bent) withers and hips
  const bxF = P.keys[spec.neck + 1][0], bxH = P.keys[Math.min(P.keys.length - 2, spec.tailFrom - 1)][0];
  const legs = spec.legs.map(([j, p], i) => {
    const bx = i < 2 ? bxF : bxH;
    // reach a bit further than the spec so forelegs and haunches show
    const px = j[0] + (p[0] - j[0]) * 1.25, py = j[1] + (p[1] - j[1]) * 1.3;
    return { g: legGeom([(j[0] * 1.15 + bx) * k, j[1] * k], [(px + bx) * k, py * k], Math.sign(j[0])), front: i < 2, i };
  });
  const LW = spec.legW.map((v) => v * k);

  // drop shadow for the whole silhouette
  shadowOn(ctx, k, 1.1);
  ctx.fillStyle = fur;
  bodyPath(); ctx.fill();
  if (tailPath) { tailPath(); ctx.fill(); }
  for (const l of legs) { capsule(ctx, l.g[0][0], l.g[0][1], l.g[2][0], l.g[2][1], LW[0] * 0.45); ctx.fill(); }
  shadowOff(ctx);

  // tail (under the body)
  if (tailR) {
    const tc = spec.naked ? "#c9928e" : spec.hairTail ? shade(fur, -0.5) : spec.whiteTail ? "#efe9df" : fur;
    if (spec.hairTail) {
      ctx.lineCap = "round";
      for (let i = 0; i < 70; i++) {
        const side = rand(rng, -1, 1), j = Math.floor(rand(rng, 0, tailR.S.length * 0.3));
        const pts = tailR.S.slice(j).filter((_, n) => n % 3 === 0).map((s, n, arr) => [s.x + s.nx * side * s.w * (0.6 + n / arr.length * 0.5), s.y + s.ny * side * s.w * (0.6 + n / arr.length * 0.5)]);
        if (pts.length < 2) continue;
        ctx.strokeStyle = rng() < 0.3 ? rgba(shade(tc, 0.35), 0.8) : tc; ctx.lineWidth = k * rand(rng, 0.006, 0.014);
        smooth(ctx, pts, false); ctx.stroke();
      }
    } else {
      tailPath(); ctx.fillStyle = lit(ctx, tailR.S[4].x, tailR.S[4].y, k * 0.3, tc, 0.2); ctx.fill();
      ctx.save(); tailPath(); ctx.clip();
      if (spec.bushy) furStrokes(ctx, k, tailR.S, tc, rng, 70, 0, tailR.S.length, 0.04, 1.2);
      if (spec.naked) { ctx.strokeStyle = "rgba(90,40,40,0.35)"; ctx.lineWidth = Math.max(0.5, k * 0.004); for (let i = 2; i < tailR.S.length; i += 2) { const s = tailR.S[i]; line(ctx, s.x + s.nx * s.w, s.y + s.ny * s.w, s.x - s.nx * s.w, s.y - s.ny * s.w); } }
      if (L.pattern === "stripes") { ctx.fillStyle = "rgba(22,14,8,0.85)"; for (let i = 3; i < tailR.S.length - 2; i += 5) { const s = tailR.S[i]; ell(ctx, s.x, s.y, s.w * 1.25, k * 0.014, Math.atan2(s.ny, s.nx)); ctx.fill(); } }
      if (type === "cat" || type === "wolf") { const t = tailR.S[tailR.S.length - 1]; circle(ctx, t.x, t.y, k * 0.045); ctx.fillStyle = type === "cat" ? "rgba(20,14,10,0.9)" : rgba(shade(fur, -0.5), 0.7); ctx.fill(); }
      innerShade(ctx, tailPath, k, 0.4, 4, 0.04);
      ctx.restore();
      if (spec.tuft) { const t = tailR.S[tailR.S.length - 1]; ctx.strokeStyle = shade(fur, -0.4); ctx.lineWidth = k * 0.008; for (let i = -2; i <= 2; i++) line(ctx, t.x, t.y, t.x + t.tx * k * 0.05 + t.nx * i * k * 0.01, t.y + t.ty * k * 0.05 + t.ny * i * k * 0.01); }
      tailPath(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
    }
  }
  if (spec.stub) { const e = S[S.length - 1]; ell(ctx, e.x, e.y + k * 0.015, k * 0.04, k * 0.035); fillStroke(ctx, lit(ctx, e.x, e.y, k * 0.04, shade(fur, -0.1), 0.2), INK, OUT(k)); }

  // legs (under the body; the paws show)
  for (const l of legs) drawLeg(ctx, k, l.g, LW[0], LW[1], legCol, spec, rng, l.front);

  // body (casting a soft shadow onto the legs and tail under it)
  ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = k * 0.05; ctx.shadowOffsetX = k * 0.008; ctx.shadowOffsetY = k * 0.015;
  bodyPath(); ctx.fillStyle = fur; ctx.fill();
  shadowOff(ctx);
  ctx.save(); bodyPath(); ctx.clip();
  // back lighter than flanks; a darker saddle for wolves
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const spinePts = S.map((s) => [s.x, s.y]);
  for (let i = 0; i < 4; i++) { smooth(ctx, spinePts, false); ctx.strokeStyle = rgba(shade(fur, 0.35), 0.07); ctx.lineWidth = k * (0.16 - i * 0.035); ctx.stroke(); }
  if (type === "wolf") { const sp = spinePts.slice(S.length * 0.42 | 0, S.length * 0.85 | 0); for (let i = 0; i < 4; i++) { smooth(ctx, sp, false); ctx.strokeStyle = rgba(shade(fur, -0.55), 0.12); ctx.lineWidth = k * (0.14 - i * 0.03); ctx.stroke(); } }
  // light muzzle and cheeks
  if (spec.muzzleLight) {
    const light = type === "cat" ? "#f4efe6" : mix(fur, "#efe6d6", spec.muzzleLight);
    for (const idx of [4, 9, 15, 20]) {
      const s = S[Math.min(S.length - 1, idx)];
      if (idx > 12 && type !== "cat") continue;
      for (const side of idx > 12 ? [-1, 1] : [0]) {
        const x = s.x + s.nx * side * s.w * 0.55, y = s.y + s.ny * side * s.w * 0.55;
        const g = ctx.createRadialGradient(x, y, 0, x, y, k * (idx > 12 ? 0.07 : 0.06));
        g.addColorStop(0, rgba(light, 0.95)); g.addColorStop(1, rgba(light, 0));
        ctx.fillStyle = g; circle(ctx, x, y, k * 0.08); ctx.fill();
      }
    }
  }
  // shoulders and haunches catch the light; the waist and ribs fall into shade
  for (const [idx, a] of [[spec.neck + 1, 0.22], [Math.min(keys.length - 2, spec.tailFrom - 1), 0.2]]) {
    const s0 = S[Math.min(S.length - 1, idx * 10)];
    for (const side of [-1, 1]) {
      const x = s0.x + s0.nx * side * s0.w * 0.45, y = s0.y + s0.ny * side * s0.w * 0.45;
      const g = ctx.createRadialGradient(x - k * 0.02, y - k * 0.02, 0, x, y, s0.w * 0.8);
      g.addColorStop(0, rgba(shade(fur, 0.4), a)); g.addColorStop(1, rgba(shade(fur, 0.4), 0));
      ctx.fillStyle = g; circle(ctx, x, y, s0.w * 0.8); ctx.fill();
    }
  }
  if (L.pattern === "stripes") {
    stripes(ctx, k, S, spec.neck * 10 - 4, S.length - 4, rng);
    // forehead and cheek marks
    const sk = sampleAt(S, keys, spec.head);
    ctx.fillStyle = "rgba(22,14,8,0.85)";
    for (const side of [-1, 1]) { taper(ctx, [sk.x + sk.nx * side * k * 0.01 - sk.tx * k * 0.06, sk.y + sk.ny * side * k * 0.01 - sk.ty * k * 0.06], [sk.x + sk.nx * side * k * 0.02 - sk.tx * k * 0.03, sk.y + sk.ny * side * k * 0.02 - sk.ty * k * 0.03], [sk.x + sk.nx * side * k * 0.03, sk.y + sk.ny * side * k * 0.03], [sk.x + sk.nx * side * k * 0.03 + sk.tx * k * 0.03, sk.y + sk.ny * side * k * 0.03 + sk.ty * k * 0.03], k * 0.008, k * 0.016, 8); ctx.fill(); }
    const ch = sampleAt(S, keys, spec.head - 1);
    for (const side of [-1, 1]) for (const o of [0, 0.03]) { taper(ctx, [ch.x + ch.nx * side * ch.w * 1.05 + ch.tx * k * o, ch.y + ch.ny * side * ch.w * 1.05 + ch.ty * k * o], [ch.x + ch.nx * side * ch.w * 0.85 + ch.tx * k * (o + 0.01), ch.y + ch.ny * side * ch.w * 0.85 + ch.ty * k * (o + 0.01)], [ch.x + ch.nx * side * ch.w * 0.7 + ch.tx * k * (o + 0.015), ch.y + ch.ny * side * ch.w * 0.7 + ch.ty * k * (o + 0.015)], [ch.x + ch.nx * side * ch.w * 0.6 + ch.tx * k * (o + 0.02), ch.y + ch.ny * side * ch.w * 0.6 + ch.ty * k * (o + 0.02)], k * 0.014, k * 0.003, 6); ctx.fill(); }
  }
  if (L.pattern === "spots") rosettes(ctx, k, S, spec.neck * 10, S.length - 3, rng, fur, type === "deer" ? 18 : 48);
  if (spec.bristles) { ctx.strokeStyle = rgba(shade(fur, -0.6), 0.8); ctx.lineWidth = Math.max(0.7, k * 0.008); for (let i = spec.head * 10; i < S.length * 0.6; i++) { const s = S[i]; for (const side of [-1, 1]) line(ctx, s.x + s.nx * side * k * 0.005, s.y + s.ny * side * k * 0.005, s.x + s.nx * side * k * 0.035 + s.tx * k * 0.03, s.y + s.ny * side * k * 0.035 + s.ty * k * 0.03); } }
  furStrokes(ctx, k, S, fur, rng, spec.naked ? 160 : 420, 6, S.length, type === "horse" || type === "deer" ? 0.022 : 0.034);
  innerShade(ctx, bodyPath, k, 0.6, 8, 0.12);
  ctx.restore();
  bodyPath(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 1.1; ctx.stroke();
  // ridge of the spine / shoulder blades
  ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = Math.max(0.6, k * 0.007);
  for (const side of [-1, 1]) { const a = S[(spec.neck + 1) * 10 - 3], b = S[(spec.neck + 1) * 10 + 3]; if (a && b) { ctx.beginPath(); ctx.moveTo(a.x + a.nx * side * a.w * 0.45, a.y + a.ny * side * a.w * 0.45); ctx.quadraticCurveTo(b.x + b.nx * side * b.w * 0.7, b.y + b.ny * side * b.w * 0.7, b.x + b.nx * side * b.w * 0.4 + b.tx * k * 0.05, b.y + b.ny * side * b.w * 0.4 + b.ty * k * 0.05); ctx.stroke(); } }

  // head details
  if (spec.mane) mane(ctx, k, S, spec.head * 10 - 2, (spec.neck + 1) * 10 + 2, shade(fur, -0.55), rng);
  if (type === "cat" && L.pattern === "mane") {
    lionMane(ctx, k, S, spec, keys, shade(fur, -0.3), rng);
    // the face again, over the mane
    const face = ribbon(keys.slice(0, spec.head + 1), 10);
    const fp = () => smooth(ctx, face.outline);
    fp(); ctx.fillStyle = lit(ctx, face.S[10].x, face.S[10].y, k * 0.15, fur, 0.2); ctx.fill();
    ctx.save(); fp(); ctx.clip(); furStrokes(ctx, k, face.S, fur, rng, 60, 0, face.S.length, 0.025); innerShade(ctx, fp, k, 0.4, 4, 0.06); ctx.restore();
    fp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  }
  ears(ctx, k, spec, S, keys, fur, rng);
  if (spec.antlers) antlers(ctx, k, S, keys, spec);
  // animals default to amber eyes (the people default is blue)
  eyes(ctx, k, spec, S, keys, !L.eyes || L.eyes === "#4a7bb7" ? (type === "ape" ? "#6a4a2a" : "#d4a22a") : L.eyes, type === "cat");
  noseAndMouth(ctx, k, spec, S, fur);
  if (spec.whiskers) whiskers(ctx, k, S);
  if (spec.tusks) {
    const m = S[12];
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      const x = m.x + m.nx * side * m.w * 0.9, y = m.y + m.ny * side * m.w * 0.9;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + m.nx * side * k * 0.05, y + m.ny * side * k * 0.05, x + m.nx * side * k * 0.04 - m.tx * k * 0.05, y + m.ny * side * k * 0.04 - m.ty * k * 0.05);
      ctx.strokeStyle = INK; ctx.lineWidth = k * 0.024; ctx.stroke(); ctx.strokeStyle = "#f2ead8"; ctx.lineWidth = k * 0.014; ctx.stroke();
    }
  }
}

// ================================================================== weapons and gear (top-down)

const STEEL_L = "#eef1f5", STEEL = "#b4bbc5", STEEL_D = "#6c737d";

// In local coordinates the weapon points up (-y) from the hand at the origin.
function atHand(ctx, hand, tip, fn) {
  ctx.save();
  ctx.translate(hand[0], hand[1]);
  ctx.rotate(Math.atan2(tip[0] - hand[0], -(tip[1] - hand[1])));
  fn(Math.hypot(tip[0] - hand[0], tip[1] - hand[1]));
  ctx.restore();
}

// Blade from y0 (base) to y1 (tip), half width w; two bevels, a fuller and a bright edge
function bladeLocal(ctx, k, y0, y1, w, { point = 0.16, fuller = true, taperTo = 0.8 } = {}) {
  const len = y0 - y1, yp = y1 + len * point;
  const L = [[-w, y0], [-w * taperTo, yp], [0, y1]], R = [[w, y0], [w * taperTo, yp], [0, y1]];
  const outline = () => { ctx.beginPath(); ctx.moveTo(-w, y0); ctx.lineTo(-w * taperTo, yp); ctx.quadraticCurveTo(-w * taperTo * 0.6, y1 + len * 0.05, 0, y1); ctx.quadraticCurveTo(w * taperTo * 0.6, y1 + len * 0.05, w * taperTo, yp); ctx.lineTo(w, y0); ctx.closePath(); };
  shadowOn(ctx, k, 0.55); outline(); ctx.fillStyle = STEEL; ctx.fill(); shadowOff(ctx);
  // left bevel light, right bevel dark
  ctx.save(); outline(); ctx.clip();
  ctx.fillStyle = lin(ctx, 0, y0, 0, y1, [[0, "#d9dee6"], [1, STEEL_L]]); ctx.fillRect(-w * 1.1, y1, w * 1.1, len);
  ctx.fillStyle = lin(ctx, 0, y0, 0, y1, [[0, STEEL_D], [1, "#9aa2ad"]]); ctx.fillRect(0, y1, w * 1.1, len);
  if (fuller) { ctx.strokeStyle = "rgba(60,66,76,0.55)"; ctx.lineWidth = Math.max(0.8, w * 0.35); line(ctx, 0, y0 - len * 0.02, 0, y1 + len * 0.32); ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = Math.max(0.5, w * 0.12); line(ctx, -w * 0.22, y0 - len * 0.02, -w * 0.22, y1 + len * 0.32); }
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = Math.max(0.5, k * 0.005); line(ctx, -w * 0.92, y0, -w * taperTo * 0.95, yp);
  ctx.restore();
  outline(); ctx.strokeStyle = "rgba(20,22,26,0.7)"; ctx.lineWidth = OUT(k) * 0.9; ctx.stroke();
}

function guardLocal(ctx, k, y, half, col, curve = 0.02) {
  ctx.beginPath();
  ctx.moveTo(-half, y + k * curve); ctx.quadraticCurveTo(-half * 0.5, y - k * 0.012, 0, y - k * 0.014); ctx.quadraticCurveTo(half * 0.5, y - k * 0.012, half, y + k * curve);
  ctx.lineTo(half, y + k * curve + k * 0.02); ctx.quadraticCurveTo(half * 0.5, y + k * 0.012, 0, y + k * 0.016); ctx.quadraticCurveTo(-half * 0.5, y + k * 0.012, -half, y + k * curve + k * 0.02); ctx.closePath();
  shadowOn(ctx, k, 0.4); fillStroke(ctx, lin(ctx, 0, y - k * 0.02, 0, y + k * 0.03, [[0, shade(col, 0.35)], [1, shade(col, -0.35)]]), INK, OUT(k) * 0.8); shadowOff(ctx);
  for (const s of [-1, 1]) { circle(ctx, s * half, y + k * curve + k * 0.01, k * 0.016); fillStroke(ctx, lit(ctx, s * half, y + k * curve, k * 0.016, col, 0.45), INK, OUT(k) * 0.7); }
  rr(ctx, -k * 0.02, y - k * 0.022, k * 0.04, k * 0.044, k * 0.01); fillStroke(ctx, lit(ctx, 0, y, k * 0.03, col, 0.4), INK, OUT(k) * 0.7);
}

function gripLocal(ctx, k, y0, y1, w, col = "#4a2e1c") {
  rr(ctx, -w, y1, w * 2, y0 - y1, w * 0.6); fillStroke(ctx, lin(ctx, -w, 0, w, 0, [[0, shade(col, 0.2)], [1, shade(col, -0.3)]]), INK, OUT(k) * 0.8);
  ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = Math.max(0.5, k * 0.005);
  for (let y = y1 + w * 0.8; y < y0 - w * 0.4; y += w * 1.1) line(ctx, -w, y + w * 0.4, w, y - w * 0.4);
}

function pommelLocal(ctx, k, y, r, col) { circle(ctx, 0, y, r); fillStroke(ctx, lit(ctx, 0, y, r, col, 0.5), INK, OUT(k) * 0.8); }

function haftLocal(ctx, k, y0, y1, w, rng, wrapAt = []) {
  rr(ctx, -w, y1, w * 2, y0 - y1, w);
  shadowOn(ctx, k, 0.45); ctx.fillStyle = WOOD; ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = lin(ctx, -w, 0, w, 0, [[0, "#9a6a40"], [0.45, "#7a4f2e"], [1, "#4a2e1a"]]); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
  ctx.save(); rr(ctx, -w, y1, w * 2, y0 - y1, w); ctx.clip();
  ctx.strokeStyle = "rgba(40,22,10,0.35)"; ctx.lineWidth = Math.max(0.5, k * 0.004);
  for (let i = 0; i < 3; i++) { const x = rand(rng, -w * 0.6, w * 0.6); line(ctx, x, y0, x + rand(rng, -w * 0.3, w * 0.3), y1); }
  ctx.restore();
  for (const [a, b] of wrapAt) {
    rr(ctx, -w * 1.15, b, w * 2.3, a - b, w * 0.4); fillStroke(ctx, lin(ctx, -w, 0, w, 0, [[0, "#6a4a32"], [1, "#2e1e14"]]), INK, OUT(k) * 0.7);
    ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = Math.max(0.5, k * 0.004);
    for (let y = b + w * 0.5; y < a; y += w * 0.9) line(ctx, -w * 1.15, y + w * 0.35, w * 1.15, y - w * 0.35);
  }
}

function sword(ctx, k, L, len, size = 1) {
  const trim = L.trim || "#c9a24a";
  pommelLocal(ctx, k, k * 0.1 * size, k * 0.026 * size, trim);
  gripLocal(ctx, k, k * 0.085 * size, -k * 0.035 * size, k * 0.017 * size);
  bladeLocal(ctx, k, -k * 0.05 * size, -len, k * 0.033 * size, { point: 0.14 });
  guardLocal(ctx, k, -k * 0.045 * size, k * 0.11 * size, trim);
}

export function weaponTop(ctx, k, L, hands, rng = mulberry32(3)) {
  const [lh, rh] = hands;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  switch (L.weapon) {
    case "sword": atHand(ctx, rh, [rh[0] + k * 0.12, rh[1] - k * 0.62], (len) => sword(ctx, k, L, len)); break;
    case "dagger": atHand(ctx, rh, [rh[0] + k * 0.06, rh[1] - k * 0.3], (len) => {
      pommelLocal(ctx, k, k * 0.07, k * 0.02, DARKMETAL); gripLocal(ctx, k, k * 0.06, -k * 0.025, k * 0.014, "#3a2a20");
      bladeLocal(ctx, k, -k * 0.035, -len, k * 0.026, { point: 0.35, fuller: false, taperTo: 0.9 }); guardLocal(ctx, k, -k * 0.032, k * 0.05, METAL, 0.008);
    }); break;
    case "greatsword": {
      const mid = [(lh[0] + rh[0]) / 2, (lh[1] + rh[1]) / 2 + k * 0.02];
      atHand(ctx, mid, [0, -k * 1.0], (len) => {
        pommelLocal(ctx, k, k * 0.17, k * 0.034, L.trim || "#c9a24a");
        gripLocal(ctx, k, k * 0.15, -k * 0.06, k * 0.02);
        bladeLocal(ctx, k, -k * 0.08, -len, k * 0.048, { point: 0.12 });
        rr(ctx, -k * 0.03, -k * 0.16, k * 0.06, k * 0.08, k * 0.005); ctx.fillStyle = "rgba(60,66,76,0.4)"; ctx.fill(); // ricasso
        guardLocal(ctx, k, -k * 0.075, k * 0.17, L.trim || "#c9a24a", 0.03);
      });
      break;
    }
    case "axe": atHand(ctx, rh, [rh[0] + k * 0.1, rh[1] - k * 0.55], (len) => {
      haftLocal(ctx, k, k * 0.1, -len - k * 0.03, k * 0.022, rng, [[k * 0.05, -k * 0.04], [-len + k * 0.1, -len + k * 0.06]]);
      const y = -len;
      // bearded blade to the right, a short spike to the left
      const blade = () => { ctx.beginPath(); ctx.moveTo(k * 0.015, y - k * 0.045); ctx.lineTo(k * 0.08, y - k * 0.06); ctx.quadraticCurveTo(k * 0.15, y - k * 0.11, k * 0.2, y - k * 0.13); ctx.quadraticCurveTo(k * 0.245, y - k * 0.02, k * 0.2, y + k * 0.13); ctx.quadraticCurveTo(k * 0.13, y + k * 0.1, k * 0.08, y + k * 0.03); ctx.lineTo(k * 0.015, y + k * 0.035); ctx.closePath(); };
      shadowOn(ctx, k, 0.55); blade(); ctx.fillStyle = STEEL; ctx.fill(); shadowOff(ctx);
      blade(); ctx.fillStyle = lin(ctx, k * 0.02, 0, k * 0.24, 0, [[0, "#5d646e"], [0.6, "#a3aab4"], [0.85, "#d6dbe2"], [1, "#f4f6f9"]]); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.9; ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = Math.max(0.6, k * 0.007); ctx.beginPath(); ctx.moveTo(k * 0.205, y - k * 0.12); ctx.quadraticCurveTo(k * 0.238, y - k * 0.02, k * 0.198, y + k * 0.12); ctx.stroke();
      poly(ctx, [[-k * 0.015, y - k * 0.03], [-k * 0.085, y - k * 0.005], [-k * 0.015, y + k * 0.025]]); fillStroke(ctx, lin(ctx, 0, y - k * 0.03, 0, y + k * 0.03, [[0, "#c2c8d0"], [1, "#5d646e"]]), INK, OUT(k) * 0.8);
      rr(ctx, -k * 0.026, y - k * 0.05, k * 0.052, k * 0.09, k * 0.01); fillStroke(ctx, lin(ctx, -k * 0.026, 0, k * 0.026, 0, [[0, "#8d949e"], [1, "#4a5058"]]), INK, OUT(k) * 0.7);
      ctx.fillStyle = "#d8dde4"; for (const yy of [-0.03, 0.02]) { circle(ctx, 0, y + k * yy, k * 0.007); ctx.fill(); }
    }); break;
    case "spear": atHand(ctx, rh, [rh[0], -k * 1.0], (len) => {
      haftLocal(ctx, k, k * 0.5, -len + k * 0.08, k * 0.019, rng, [[k * 0.04, -k * 0.05]]);
      const y = -len;
      rr(ctx, -k * 0.022, y + k * 0.06, k * 0.044, k * 0.06, k * 0.012); fillStroke(ctx, lin(ctx, -k * 0.02, 0, k * 0.02, 0, [[0, "#9aa1ab"], [1, "#4a5058"]]), INK, OUT(k) * 0.7); // socket
      ctx.strokeStyle = "#3a2618"; ctx.lineWidth = k * 0.006; for (let i = 0; i < 3; i++) line(ctx, -k * 0.022, y + k * (0.075 + i * 0.015), k * 0.022, y + k * (0.07 + i * 0.015));
      const leaf = () => { ctx.beginPath(); ctx.moveTo(0, y - k * 0.1); ctx.quadraticCurveTo(k * 0.06, y - k * 0.01, k * 0.012, y + k * 0.065); ctx.lineTo(-k * 0.012, y + k * 0.065); ctx.quadraticCurveTo(-k * 0.06, y - k * 0.01, 0, y - k * 0.1); ctx.closePath(); };
      shadowOn(ctx, k, 0.5); leaf(); ctx.fillStyle = STEEL; ctx.fill(); shadowOff(ctx);
      ctx.save(); leaf(); ctx.clip(); ctx.fillStyle = STEEL_L; ctx.fillRect(-k * 0.07, y - k * 0.11, k * 0.07, k * 0.18); ctx.fillStyle = STEEL_D; ctx.fillRect(0, y - k * 0.11, k * 0.07, k * 0.18); ctx.restore();
      leaf(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
      ctx.strokeStyle = "rgba(40,44,50,0.6)"; ctx.lineWidth = Math.max(0.6, k * 0.006); line(ctx, 0, y - k * 0.09, 0, y + k * 0.06);
    }); break;
    case "mace": atHand(ctx, rh, [rh[0] + k * 0.06, rh[1] - k * 0.44], (len) => {
      haftLocal(ctx, k, k * 0.07, -len + k * 0.02, k * 0.018, rng, [[k * 0.05, -k * 0.05]]);
      pommelLocal(ctx, k, k * 0.08, k * 0.02, DARKMETAL);
      const y = -len;
      const n = 7, ro = k * 0.085, ri = k * 0.05;
      const pts = [];
      for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU - Math.PI / 2; const r = i % 2 ? ri : ro; pts.push([Math.cos(a) * r, y + Math.sin(a) * r]); }
      shadowOn(ctx, k, 0.6); poly(ctx, pts); ctx.fillStyle = STEEL; ctx.fill(); shadowOff(ctx);
      for (let i = 0; i < n; i++) { // each flange lit from the top-left
        const a = (i / n) * TAU - Math.PI / 2, b = a + Math.PI / n, c = a - Math.PI / n;
        poly(ctx, [[0, y], [Math.cos(c) * ri, y + Math.sin(c) * ri], [Math.cos(a) * ro, y + Math.sin(a) * ro], [Math.cos(b) * ri, y + Math.sin(b) * ri]]);
        const l = 0.5 + 0.5 * Math.cos(a + Math.PI * 0.75);
        ctx.fillStyle = shade(STEEL, -0.45 + l * 0.75); ctx.fill();
      }
      poly(ctx, pts); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.9; ctx.stroke();
      circle(ctx, 0, y, k * 0.03); fillStroke(ctx, lit(ctx, 0, y, k * 0.03, "#c8ced6", 0.6), INK, OUT(k) * 0.7);
    }); break;
    case "staff": {
      const x = (lh[0] + rh[0]) / 2 + k * 0.04;
      atHand(ctx, [x, k * 0.0], [x, -k * 0.86], (len) => {
        // gnarled shaft: a wobbling taper with knots
        const pts = [];
        for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([Math.sin(t * 9 + 1) * k * 0.01, k * 0.45 - (k * 0.45 + len) * t, k * (0.028 - t * 0.008) * (1 + 0.15 * Math.sin(t * 23))]); }
        const R = ribbon(pts, 4);
        const sp = () => smooth(ctx, R.outline);
        shadowOn(ctx, k, 0.5); sp(); ctx.fillStyle = WOOD; ctx.fill(); shadowOff(ctx);
        sp(); ctx.fillStyle = lin(ctx, -k * 0.03, 0, k * 0.03, 0, [[0, "#a0744a"], [0.5, "#74492a"], [1, "#3e2616"]]); ctx.fill();
        ctx.save(); sp(); ctx.clip(); ctx.strokeStyle = "rgba(30,15,5,0.35)"; ctx.lineWidth = Math.max(0.5, k * 0.004);
        for (let i = 0; i < 4; i++) { const ox = rand(rng, -0.012, 0.012) * k; ctx.beginPath(); ctx.moveTo(ox, k * 0.45); ctx.bezierCurveTo(ox + k * 0.02, 0, ox - k * 0.02, -len * 0.5, ox, -len); ctx.stroke(); }
        for (let i = 0; i < 3; i++) { const yy = rand(rng, -len * 0.8, k * 0.3); ell(ctx, rand(rng, -0.008, 0.008) * k, yy, k * 0.012, k * 0.008); ctx.fillStyle = "rgba(40,20,8,0.55)"; ctx.fill(); }
        ctx.restore();
        sp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
        // prongs cradling a crystal
        const y = -len - k * 0.03;
        ctx.strokeStyle = "#5a3a22"; ctx.lineWidth = k * 0.016;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * k * 0.01, y + k * 0.06); ctx.quadraticCurveTo(s * k * 0.075, y + k * 0.02, s * k * 0.035, y - k * 0.06); ctx.stroke(); }
        glow(ctx, 0, y, k * 0.24, "#8fd0ff", 0.65);
        const cr = [[0, y - k * 0.075], [k * 0.042, y - k * 0.01], [0, y + k * 0.05], [-k * 0.042, y - k * 0.01]];
        const facets = [[cr[0], cr[1], [0, y]], [cr[1], cr[2], [0, y]], [cr[2], cr[3], [0, y]], [cr[3], cr[0], [0, y]]];
        const fc = ["#e6f7ff", "#7cc4f0", "#3d86c4", "#a8dcff"];
        facets.forEach((f, i) => { poly(ctx, f); ctx.fillStyle = fc[i]; ctx.fill(); });
        poly(ctx, cr); ctx.strokeStyle = "rgba(20,40,70,0.7)"; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
      });
      break;
    }
    case "bow": {
      const cx = lh[0], cy = lh[1];
      // recurve bow across the body, string drawn back to the right hand, arrow nocked
      ctx.save();
      const tipL = [cx - k * 0.44, cy + k * 0.15], tipR = [cx + k * 0.44, cy + k * 0.15];
      const limb = (s) => { const pts = [[cx, cy], [cx + s * k * 0.15, cy - k * 0.07], [cx + s * k * 0.32, cy - k * 0.03], [cx + s * k * 0.42, cy + k * 0.08], [cx + s * k * 0.47, cy + k * 0.1]]; return pts; };
      for (const pass of [0, 1]) for (const s of [-1, 1]) {
        const pts = limb(s);
        ctx.strokeStyle = pass ? lin(ctx, cx, cy - k * 0.08, cx, cy + k * 0.1, [[0, "#9a6a40"], [1, "#4a2e1a"]]) : INK;
        ctx.lineWidth = k * (pass ? 0.03 : 0.042);
        if (!pass) shadowOn(ctx, k, 0.45);
        smooth(ctx, pts, false); ctx.stroke(); shadowOff(ctx);
      }
      rr(ctx, cx - k * 0.035, cy - k * 0.03, k * 0.07, k * 0.04, k * 0.012); fillStroke(ctx, "#3a2418", INK, OUT(k) * 0.7);
      ctx.strokeStyle = "rgba(235,230,215,0.95)"; ctx.lineWidth = Math.max(0.8, k * 0.008);
      line(ctx, tipL[0] - k * 0.025, tipL[1] - k * 0.04, rh[0], rh[1]); line(ctx, rh[0], rh[1], tipR[0] + k * 0.025, tipR[1] - k * 0.04);
      // arrow
      const ay = cy - k * 0.36;
      ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = k * 0.012; line(ctx, rh[0], rh[1], cx, ay + k * 0.04);
      poly(ctx, [[cx, ay - k * 0.03], [cx + k * 0.022, ay + k * 0.04], [cx - k * 0.022, ay + k * 0.04]]); fillStroke(ctx, lin(ctx, cx - k * 0.02, 0, cx + k * 0.02, 0, [[0, STEEL_L], [1, STEEL_D]]), INK, OUT(k) * 0.7);
      const fa = Math.atan2(ay - rh[1], cx - rh[0]);
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(rh[0] + Math.cos(fa) * k * 0.03, rh[1] + Math.sin(fa) * k * 0.03); ctx.rotate(fa); poly(ctx, [[0, 0], [k * 0.07, 0], [k * 0.05, s * k * 0.025], [-k * 0.005, s * k * 0.022]]); fillStroke(ctx, s < 0 ? "#c8b8a0" : "#a03a2a", "rgba(0,0,0,0.45)", OUT(k) * 0.6); ctx.restore(); }
      ctx.restore();
      break;
    }
    case "crossbow": {
      const x = (lh[0] + rh[0]) / 2, y = Math.min(lh[1], rh[1]) + k * 0.06;
      atHand(ctx, [x, y], [x, y - k * 0.6], (len) => {
        // stock
        ctx.beginPath(); ctx.moveTo(-k * 0.045, k * 0.06); ctx.lineTo(k * 0.045, k * 0.06); ctx.lineTo(k * 0.03, -len * 0.75); ctx.lineTo(k * 0.022, -len); ctx.lineTo(-k * 0.022, -len); ctx.lineTo(-k * 0.03, -len * 0.75); ctx.closePath();
        shadowOn(ctx, k, 0.5); ctx.fillStyle = WOOD; ctx.fill(); shadowOff(ctx);
        ctx.fillStyle = lin(ctx, -k * 0.045, 0, k * 0.045, 0, [[0, "#9a6a40"], [0.5, "#6e4528"], [1, "#3e2616"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
        ctx.strokeStyle = "rgba(20,10,4,0.6)"; ctx.lineWidth = k * 0.008; line(ctx, 0, -k * 0.05, 0, -len + k * 0.02); // groove
        // prod
        const py = -len * 0.82;
        for (const pass of [0, 1]) { ctx.strokeStyle = pass ? lin(ctx, 0, py - k * 0.1, 0, py + k * 0.05, [[0, "#c8ced6"], [1, "#4f565f"]]) : INK; ctx.lineWidth = k * (pass ? 0.026 : 0.038); ctx.beginPath(); ctx.moveTo(-k * 0.3, py + k * 0.07); ctx.quadraticCurveTo(-k * 0.16, py - k * 0.06, 0, py - k * 0.035); ctx.quadraticCurveTo(k * 0.16, py - k * 0.06, k * 0.3, py + k * 0.07); ctx.stroke(); }
        ctx.strokeStyle = "rgba(235,230,215,0.95)"; ctx.lineWidth = Math.max(0.8, k * 0.007); line(ctx, -k * 0.3, py + k * 0.07, 0, -len * 0.35); line(ctx, 0, -len * 0.35, k * 0.3, py + k * 0.07);
        // bolt and stirrup
        ctx.strokeStyle = "#5a3e28"; ctx.lineWidth = k * 0.012; line(ctx, 0, -len * 0.35, 0, -len - k * 0.03);
        poly(ctx, [[0, -len - k * 0.07], [k * 0.016, -len - k * 0.025], [-k * 0.016, -len - k * 0.025]]); fillStroke(ctx, STEEL, INK, OUT(k) * 0.6);
        ctx.strokeStyle = DARKMETAL; ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.arc(0, -len - k * 0.01, k * 0.035, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      });
      break;
    }
  }
}

export function offhandTop(ctx, k, L, hand, rng = mulberry32(5)) {
  const [x, y] = hand;
  switch (L.offhand) {
    case "shield": {
      const r = k * 0.3, cx = x - k * 0.05, cy = y + k * 0.05;
      const face = L.outfit || "#7a2a2a", trim = L.trim || METAL;
      shadowOn(ctx, k, 0.9); circle(ctx, cx, cy, r); ctx.fillStyle = "#6a4a2e"; ctx.fill(); shadowOff(ctx);
      ctx.save(); circle(ctx, cx, cy, r); ctx.clip();
      // planks
      const planks = 5;
      for (let i = 0; i < planks; i++) { const x0 = cx - r + (i * 2 * r) / planks; ctx.fillStyle = shade("#7a5636", rand(rng, -0.12, 0.1)); ctx.fillRect(x0, cy - r, (2 * r) / planks + 1, r * 2); }
      ctx.strokeStyle = "rgba(30,18,8,0.5)"; ctx.lineWidth = Math.max(0.6, k * 0.005);
      for (let i = 1; i < planks; i++) { const x0 = cx - r + (i * 2 * r) / planks; line(ctx, x0, cy - r, x0, cy + r); }
      // painted halves (a bold band and quarters, in the token's colours)
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = face; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, -Math.PI / 2, 0); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, Math.PI / 2, Math.PI); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      // wear
      for (let i = 0; i < 18; i++) { ctx.fillStyle = `rgba(${rng() < 0.5 ? "255,240,220" : "20,10,4"},${rand(rng, 0.05, 0.12)})`; circle(ctx, cx + rand(rng, -r, r), cy + rand(rng, -r, r), k * rand(rng, 0.006, 0.02)); ctx.fill(); }
      const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r); g.addColorStop(0, "rgba(255,255,255,0.18)"); g.addColorStop(0.7, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.35)");
      ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      // rim with rivets
      ctx.strokeStyle = lin(ctx, cx - r, cy - r, cx + r, cy + r, [[0, "#d8dde4"], [0.5, "#8d949e"], [1, "#4a5058"]]); ctx.lineWidth = k * 0.032; circle(ctx, cx, cy, r - k * 0.014); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); circle(ctx, cx, cy, r); ctx.stroke();
      ctx.fillStyle = "#e8ecf0"; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; circle(ctx, cx + Math.cos(a) * (r - k * 0.014), cy + Math.sin(a) * (r - k * 0.014), k * 0.006); ctx.fill(); }
      // boss
      circle(ctx, cx, cy, r * 0.27); fillStroke(ctx, lit(ctx, cx, cy, r * 0.27, trim === METAL ? "#9aa1ab" : trim, 0.55), INK, OUT(k));
      circle(ctx, cx - r * 0.08, cy - r * 0.09, r * 0.07); ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fill();
      break;
    }
    case "torch": {
      atHand(ctx, [x, y + k * 0.05], [x - k * 0.05, y - k * 0.3], (len) => {
        haftLocal(ctx, k, 0, -len, k * 0.018, rng);
        rr(ctx, -k * 0.03, -len - k * 0.03, k * 0.06, k * 0.06, k * 0.015); fillStroke(ctx, "#3a2a1e", INK, OUT(k) * 0.7);
        ctx.strokeStyle = "rgba(200,170,120,0.5)"; ctx.lineWidth = k * 0.005; for (let i = 0; i < 3; i++) line(ctx, -k * 0.03, -len - k * 0.02 + i * k * 0.018, k * 0.03, -len - k * 0.01 + i * k * 0.018);
      });
      const fx = x - k * 0.06, fy = y - k * 0.38;
      glow(ctx, fx, fy, k * 0.34, "#ffb347", 0.6);
      const layers = [["#c8300a", 0.11], ["#ff6a12", 0.088], ["#ffaa30", 0.065], ["#ffe08a", 0.042], ["#fff8dc", 0.022]];
      for (const [c, r] of layers) {
        ctx.beginPath(); ctx.moveTo(fx, fy - k * r * 1.9);
        ctx.bezierCurveTo(fx + k * r * 0.9, fy - k * r * 0.6, fx + k * r * 1.1, fy + k * r * 0.6, fx, fy + k * r);
        ctx.bezierCurveTo(fx - k * r * 1.1, fy + k * r * 0.6, fx - k * r * 0.9, fy - k * r * 0.6, fx, fy - k * r * 1.9);
        ctx.fillStyle = c; ctx.fill();
      }
      for (let i = 0; i < 5; i++) { circle(ctx, fx + rand(rng, -0.08, 0.08) * k, fy - rand(rng, 0.12, 0.3) * k, k * 0.007); ctx.fillStyle = "#ffd060"; ctx.fill(); }
      break;
    }
    case "book": {
      const cx = x, cy = y - k * 0.12, w = k * 0.13, h = k * 0.17;
      shadowOn(ctx, k, 0.6); rr(ctx, cx - w - k * 0.012, cy - h / 2 - k * 0.01, (w + k * 0.012) * 2, h + k * 0.02, k * 0.012); ctx.fillStyle = "#5a2418"; ctx.fill(); shadowOff(ctx);
      rr(ctx, cx - w - k * 0.012, cy - h / 2 - k * 0.01, (w + k * 0.012) * 2, h + k * 0.02, k * 0.012); fillStroke(ctx, lin(ctx, 0, cy - h, 0, cy + h, [[0, "#7a3424"], [1, "#3e140c"]]), INK, OUT(k) * 0.8);
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(cx, cy - h / 2 + k * 0.008); ctx.quadraticCurveTo(cx + s * w * 0.5, cy - h / 2 - k * 0.012, cx + s * w, cy - h / 2 + k * 0.004); ctx.lineTo(cx + s * w, cy + h / 2 - k * 0.004); ctx.quadraticCurveTo(cx + s * w * 0.5, cy + h / 2 - k * 0.02, cx, cy + h / 2 - k * 0.004); ctx.closePath();
        fillStroke(ctx, lin(ctx, cx, 0, cx + s * w, 0, [[0, "#cfc5a8"], [0.25, "#f2ead6"], [1, "#e6dcc2"]]), "rgba(60,40,20,0.5)", OUT(k) * 0.6);
        ctx.strokeStyle = "rgba(60,40,30,0.45)"; ctx.lineWidth = Math.max(0.5, k * 0.005);
        for (let i = 0; i < 6; i++) { const yy = cy - h / 2 + k * 0.03 + i * h * 0.13; line(ctx, cx + s * w * 0.18, yy, cx + s * w * rand(rng, 0.6, 0.85), yy); }
      }
      ctx.strokeStyle = "#8a1a1a"; ctx.lineWidth = k * 0.01; line(ctx, cx + k * 0.01, cy + h / 2, cx + k * 0.02, cy + h / 2 + k * 0.06);
      break;
    }
    case "dagger": atHand(ctx, hand, [x - k * 0.06, y - k * 0.28], (len) => {
      gripLocal(ctx, k, k * 0.05, -k * 0.02, k * 0.012, "#3a2a20");
      bladeLocal(ctx, k, -k * 0.03, -len, k * 0.022, { point: 0.35, fuller: false, taperTo: 0.9 }); guardLocal(ctx, k, -k * 0.028, k * 0.04, METAL, 0.006);
    }); break;
    case "orb": {
      const oy = y - k * 0.08, r = k * 0.075;
      glow(ctx, x, oy, k * 0.26, "#c070ff", 0.65);
      circle(ctx, x, oy, r); ctx.fillStyle = lit(ctx, x, oy, r, "#7a3ad0", 0.5); ctx.fill();
      ctx.save(); circle(ctx, x, oy, r); ctx.clip();
      ctx.strokeStyle = "rgba(240,210,255,0.6)"; ctx.lineWidth = k * 0.008;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.1) * r * 0.3, oy + Math.sin(i * 2.1) * r * 0.3, r * 0.55, i * 2, i * 2 + 2.2); ctx.stroke(); }
      ctx.restore();
      circle(ctx, x, oy, r); ctx.strokeStyle = "rgba(40,10,70,0.7)"; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
      ell(ctx, x - r * 0.35, oy - r * 0.4, r * 0.3, r * 0.18, -0.6); ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fill();
      break;
    }
  }
}

// Things carried on the back (drawn before the body): a quiver for archers
export function backGear(ctx, k, L, rng = mulberry32(9)) {
  if (L.weapon !== "bow" && L.weapon !== "crossbow") return;
  ctx.save(); ctx.translate(k * 0.16, k * 0.22); ctx.rotate(0.5);
  shadowOn(ctx, k, 0.6); rr(ctx, -k * 0.05, -k * 0.25, k * 0.1, k * 0.42, k * 0.03); ctx.fillStyle = "#5a3a22"; ctx.fill(); shadowOff(ctx);
  rr(ctx, -k * 0.05, -k * 0.25, k * 0.1, k * 0.42, k * 0.03); fillStroke(ctx, lin(ctx, -k * 0.05, 0, k * 0.05, 0, [[0, "#7a5232"], [1, "#3e2616"]]), INK, OUT(k) * 0.8);
  ctx.strokeStyle = "#c9a24a"; ctx.lineWidth = k * 0.01; line(ctx, -k * 0.05, -k * 0.2, k * 0.05, -k * 0.2); line(ctx, -k * 0.05, k * 0.1, k * 0.05, k * 0.1);
  for (let i = 0; i < 5; i++) {
    const fx = -k * 0.03 + i * k * 0.015, fy = -k * 0.26 - (i % 2) * k * 0.02;
    for (const s of [-1, 1]) { poly(ctx, [[fx, fy], [fx + s * k * 0.014, fy - k * 0.01], [fx + s * k * 0.012, fy - k * 0.06], [fx, fy - k * 0.055]]); ctx.fillStyle = i % 2 ? "#e8e0d0" : "#a03a2a"; ctx.fill(); }
  }
  ctx.restore();
}

// ================================================================== portraits for the new animals

function portraitCat(ctx, k, L, rng) {
  const fur = L.fur, hy = -k * 0.02;
  const cream = "#f3ece0", stripe = "rgba(22,14,8,0.88)";
  const eyeCol = !L.eyes || L.eyes === "#4a7bb7" ? "#d9a22a" : L.eyes;
  // chest and shoulders
  ell(ctx, 0, k * 0.82, k * 0.72, k * 0.45); fillStroke(ctx, lin(ctx, 0, k * 0.4, 0, k, [[0, fur], [1, shade(fur, -0.4)]]), INK, OUT(k));
  ctx.save(); ell(ctx, 0, k * 0.82, k * 0.72, k * 0.45); ctx.clip();
  const g = ctx.createRadialGradient(0, k * 0.55, 0, 0, k * 0.6, k * 0.32); g.addColorStop(0, rgba(cream, 0.95)); g.addColorStop(1, rgba(cream, 0)); ctx.fillStyle = g; ctx.fillRect(-k, k * 0.3, k * 2, k);
  if (L.pattern === "stripes") { ctx.fillStyle = stripe; for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { taper(ctx, [sd * k * (0.7 - i * 0.04), k * (0.5 + i * 0.1)], [sd * k * (0.55 - i * 0.03), k * (0.52 + i * 0.1)], [sd * k * (0.45 - i * 0.03), k * (0.56 + i * 0.1)], [sd * k * (0.38 - i * 0.02), k * (0.6 + i * 0.1)], k * 0.03, k * 0.004, 8); ctx.fill(); } }
  ctx.restore();
  // the head a little larger than life
  ctx.save(); ctx.translate(0, hy); ctx.scale(1.12, 1.12); ctx.translate(0, -hy);
  if (L.pattern === "mane") {
    const pts = []; for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; const r = k * (i % 2 ? 0.52 : 0.6) * rand(rng, 0.92, 1.06); pts.push([Math.cos(a) * r, hy + k * 0.05 + Math.sin(a) * r * 0.95]); }
    smooth(ctx, pts); fillStroke(ctx, lit(ctx, 0, hy, k * 0.6, shade(fur, -0.3), 0.25), INK, OUT(k));
    ctx.save(); smooth(ctx, pts); ctx.clip(); ctx.lineCap = "round";
    for (let i = 0; i < 260; i++) { const a = rand(rng, 0, TAU), r = k * rand(rng, 0.2, 0.58); const x = Math.cos(a) * r, y = hy + k * 0.05 + Math.sin(a) * r; ctx.strokeStyle = rng() < 0.5 ? "rgba(255,230,190,0.2)" : "rgba(40,20,5,0.28)"; ctx.lineWidth = Math.max(0.7, k * 0.009); line(ctx, x, y, x + Math.cos(a) * k * 0.07, y + Math.sin(a) * k * 0.07); }
    ctx.restore();
  }
  // ears: rounded, set wide
  for (const sd of [-1, 1]) {
    const ex = sd * k * 0.3, ey = hy - k * 0.36;
    circle(ctx, ex, ey, k * 0.105); fillStroke(ctx, lit(ctx, ex, ey, k * 0.1, shade(fur, -0.1), 0.2), INK, OUT(k));
    ctx.beginPath(); ctx.arc(ex, ey, k * 0.105, Math.PI * 1.05, Math.PI * 1.95); ctx.strokeStyle = "rgba(20,14,10,0.85)"; ctx.lineWidth = k * 0.025; ctx.stroke();
    circle(ctx, ex + sd * k * 0.005, ey + k * 0.015, k * 0.06); ctx.fillStyle = rgba(cream, 0.9); ctx.fill();
    ctx.strokeStyle = "rgba(120,90,70,0.5)"; ctx.lineWidth = k * 0.006; for (let i = -2; i <= 2; i++) line(ctx, ex + i * k * 0.012, ey + k * 0.06, ex + i * k * 0.02, ey - k * 0.02);
  }
  // head with cheek ruffs
  const head = [];
  const ruff = (sd) => { const out = []; for (let i = 0; i <= 6; i++) { const t = i / 6; out.push([sd * k * (0.38 + Math.sin(t * Math.PI) * 0.07 + (i % 2) * 0.035), hy + k * (-0.12 + t * 0.4)]); } return out; };
  head.push([0, hy - k * 0.44], [k * 0.26, hy - k * 0.41], [k * 0.36, hy - k * 0.25], ...ruff(1), [k * 0.2, hy + k * 0.37], [0, hy + k * 0.42], [-k * 0.2, hy + k * 0.37], ...ruff(-1).reverse(), [-k * 0.36, hy - k * 0.25], [-k * 0.26, hy - k * 0.41]);
  const hp = () => smooth(ctx, head);
  shadowOn(ctx, k, 0.8); hp(); ctx.fillStyle = fur; ctx.fill(); shadowOff(ctx);
  hp(); ctx.fillStyle = lit(ctx, 0, hy - k * 0.15, k * 0.5, fur, 0.22); ctx.fill();
  ctx.save(); hp(); ctx.clip();
  // pale cheeks, brows and muzzle
  for (const [x, y, r] of [[-0.24, 0.12, 0.17], [0.24, 0.12, 0.17], [-0.12, -0.17, 0.06], [0.12, -0.17, 0.06], [0, 0.2, 0.16]]) { const gg = ctx.createRadialGradient(x * k, hy + y * k, 0, x * k, hy + y * k, r * k); gg.addColorStop(0, rgba(cream, 0.95)); gg.addColorStop(0.6, rgba(cream, 0.6)); gg.addColorStop(1, rgba(cream, 0)); ctx.fillStyle = gg; circle(ctx, x * k, hy + y * k, r * k); ctx.fill(); }
  if (L.pattern === "stripes") {
    ctx.fillStyle = stripe;
    // forehead: a broken "king" pattern
    for (let i = 0; i < 4; i++) { const y = hy - k * (0.36 - i * 0.055), w = k * (0.05 + i * 0.012); taper(ctx, [-w, y], [-w * 0.4, y - k * 0.01], [w * 0.4, y - k * 0.01], [w, y], k * 0.016, k * 0.008, 8); ctx.fill(); }
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const y = hy - k * (0.2 - i * 0.1); taper(ctx, [sd * k * 0.42, y], [sd * k * 0.34, y + k * 0.01], [sd * k * 0.27, y + k * 0.03], [sd * k * (0.2 + i * 0.02), y + k * 0.05], k * 0.03, k * 0.004, 8); ctx.fill(); }
      taper(ctx, [sd * k * 0.2, hy - k * 0.4], [sd * k * 0.18, hy - k * 0.33], [sd * k * 0.2, hy - k * 0.27], [sd * k * 0.24, hy - k * 0.22], k * 0.02, k * 0.004, 8); ctx.fill();
    }
  }
  if (L.pattern === "spots") { ctx.fillStyle = "rgba(25,16,10,0.75)"; for (let i = 0; i < 40; i++) { const x = rand(rng, -0.36, 0.36) * k, y = hy + rand(rng, -0.4, 0.1) * k; if (Math.abs(x) < k * 0.14 && y > hy - k * 0.25) continue; circle(ctx, x, y, k * rand(rng, 0.008, 0.016)); ctx.fill(); } }
  // fur texture
  ctx.lineCap = "round"; for (let i = 0; i < 180; i++) { const x = rand(rng, -0.45, 0.45) * k, y = hy + rand(rng, -0.45, 0.42) * k; ctx.strokeStyle = rng() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.14)"; ctx.lineWidth = Math.max(0.6, k * 0.006); line(ctx, x, y, x + Math.sign(x) * k * 0.025, y + k * 0.02); }
  innerShade(ctx, hp, k, 0.35, 5, 0.07);
  ctx.restore();
  hp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 1.1; ctx.stroke();
  // eyes
  for (const sd of [-1, 1]) {
    const ex = sd * k * 0.13, ey = hy - k * 0.09;
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(sd * -0.22);
    ctx.beginPath(); ctx.moveTo(-k * 0.065, k * 0.005); ctx.quadraticCurveTo(0, -k * 0.055, k * 0.065, -k * 0.005); ctx.quadraticCurveTo(0, k * 0.045, -k * 0.065, k * 0.005); ctx.closePath();
    ctx.fillStyle = "#15100c"; ctx.fill();
    ctx.save(); ctx.clip(); circle(ctx, 0, 0, k * 0.045); ctx.fillStyle = lit(ctx, 0, 0, k * 0.045, eyeCol, 0.35); ctx.fill(); circle(ctx, 0, 0, k * 0.018); ctx.fillStyle = "#0a0806"; ctx.fill(); ctx.restore();
    circle(ctx, -k * 0.015, -k * 0.015, k * 0.008); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fill();
    ctx.restore();
  }
  // muzzle: whisker pads, nose, mouth, chin
  for (const sd of [-1, 1]) { ell(ctx, sd * k * 0.075, hy + k * 0.15, k * 0.085, k * 0.07); ctx.fillStyle = lit(ctx, sd * k * 0.075, hy + k * 0.15, k * 0.085, cream, 0.2); ctx.fill(); ctx.fillStyle = "rgba(40,25,15,0.55)"; for (let i = 0; i < 6; i++) { circle(ctx, sd * k * (0.04 + (i % 3) * 0.025), hy + k * (0.13 + Math.floor(i / 3) * 0.03), k * 0.005); ctx.fill(); } }
  ctx.beginPath(); ctx.moveTo(-k * 0.06, hy + k * 0.04); ctx.quadraticCurveTo(0, hy + k * 0.025, k * 0.06, hy + k * 0.04); ctx.quadraticCurveTo(k * 0.03, hy + k * 0.1, 0, hy + k * 0.11); ctx.quadraticCurveTo(-k * 0.03, hy + k * 0.1, -k * 0.06, hy + k * 0.04); ctx.closePath();
  fillStroke(ctx, lit(ctx, 0, hy + k * 0.06, k * 0.06, "#b06a62", 0.3), "rgba(30,15,10,0.8)", OUT(k));
  ctx.strokeStyle = "rgba(30,15,10,0.8)"; ctx.lineWidth = Math.max(1, k * 0.01); line(ctx, 0, hy + k * 0.11, 0, hy + k * 0.17);
  ctx.beginPath(); ctx.moveTo(-k * 0.08, hy + k * 0.2); ctx.quadraticCurveTo(-k * 0.03, hy + k * 0.2, 0, hy + k * 0.17); ctx.quadraticCurveTo(k * 0.03, hy + k * 0.2, k * 0.08, hy + k * 0.2); ctx.stroke();
  ctx.strokeStyle = "rgba(250,246,238,0.85)"; ctx.lineWidth = Math.max(0.7, k * 0.006);
  for (const sd of [-1, 1]) for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(sd * k * 0.1, hy + k * 0.15); ctx.quadraticCurveTo(sd * k * 0.3, hy + k * (0.13 + i * 0.04), sd * k * 0.5, hy + k * (0.1 + i * 0.07)); ctx.stroke(); }
  ctx.restore();
}

export function portraitQuadruped(ctx, k, L, rng) {
  const t = L.beastType, fur = L.fur;
  if (t === "cat") { portraitCat(ctx, k, L, rng); return true; }
  if (t !== "ape" && t !== "horse" && t !== "deer") return false;
  const hy = -k * 0.02;
  ell(ctx, 0, k * 0.8, k * 0.7, k * 0.45); fillStroke(ctx, lin(ctx, 0, k * 0.35, 0, k, [[0, fur], [1, shade(fur, -0.4)]]), INK, OUT(k));
  if (t === "ape") {
    for (const s of [-1, 1]) { ell(ctx, s * k * 0.36, hy - k * 0.02, k * 0.07, k * 0.09); fillStroke(ctx, "#4a3a32", INK, OUT(k)); }
    ell(ctx, 0, hy - k * 0.08, k * 0.36, k * 0.38); fillStroke(ctx, lit(ctx, 0, hy - k * 0.2, k * 0.45, fur, 0.25), INK, OUT(k) * 1.2);
    ctx.save(); ell(ctx, 0, hy - k * 0.08, k * 0.36, k * 0.38); ctx.clip();
    ctx.lineCap = "round"; for (let i = 0; i < 140; i++) { const a = rand(rng, 0, TAU), r = Math.sqrt(rng()) * k * 0.36; const x = Math.cos(a) * r, y = hy - k * 0.08 + Math.sin(a) * r; ctx.strokeStyle = rng() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.2)"; ctx.lineWidth = Math.max(0.6, k * 0.007); line(ctx, x, y, x + Math.cos(a) * k * 0.035, y + Math.sin(a) * k * 0.035); }
    ctx.restore();
    const face = "#4e403a";
    ctx.beginPath(); ctx.moveTo(-k * 0.22, hy - k * 0.12); ctx.quadraticCurveTo(0, hy - k * 0.24, k * 0.22, hy - k * 0.12); ctx.quadraticCurveTo(k * 0.26, hy + k * 0.18, 0, hy + k * 0.28); ctx.quadraticCurveTo(-k * 0.26, hy + k * 0.18, -k * 0.22, hy - k * 0.12); ctx.closePath();
    fillStroke(ctx, lit(ctx, 0, hy, k * 0.3, face, 0.25), INK, OUT(k));
    ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = k * 0.03; ctx.beginPath(); ctx.moveTo(-k * 0.2, hy - k * 0.1); ctx.quadraticCurveTo(0, hy - k * 0.17, k * 0.2, hy - k * 0.1); ctx.stroke();
    for (const s of [-1, 1]) { ell(ctx, s * k * 0.09, hy - k * 0.05, k * 0.035, k * 0.024); ctx.fillStyle = "#1a1210"; ctx.fill(); circle(ctx, s * k * 0.09, hy - k * 0.05, k * 0.016); ctx.fillStyle = !L.eyes || L.eyes === "#4a7bb7" ? "#7a5230" : L.eyes; ctx.fill(); circle(ctx, s * k * 0.085, hy - k * 0.056, k * 0.005); ctx.fillStyle = "#fff"; ctx.fill(); }
    ell(ctx, 0, hy + k * 0.12, k * 0.14, k * 0.1); fillStroke(ctx, lit(ctx, 0, hy + k * 0.1, k * 0.14, shade(face, 0.1), 0.2), "rgba(0,0,0,0.4)", OUT(k));
    for (const s of [-1, 1]) { ell(ctx, s * k * 0.03, hy + k * 0.07, k * 0.016, k * 0.012); ctx.fillStyle = "#120c0a"; ctx.fill(); }
    ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = k * 0.012; ctx.beginPath(); ctx.moveTo(-k * 0.08, hy + k * 0.17); ctx.quadraticCurveTo(0, hy + k * 0.2, k * 0.08, hy + k * 0.17); ctx.stroke();
    return true;
  }
  // horse / deer: a long head, seen three-quarter from the front
  const deer = t === "deer";
  if (deer) for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * k * 0.12, hy - k * 0.36); ctx.scale(s, 1); ctx.lineCap = "round"; for (const pass of [0, 1]) { ctx.strokeStyle = pass ? "#8a6a4a" : INK; ctx.lineWidth = k * (pass ? 0.028 : 0.04); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(k * 0.2, -k * 0.1, k * 0.3, -k * 0.42); ctx.stroke(); line(ctx, k * 0.12, -k * 0.06, k * 0.08, -k * 0.24); line(ctx, k * 0.23, -k * 0.2, k * 0.38, -k * 0.28); line(ctx, k * 0.27, -k * 0.33, k * 0.2, -k * 0.5); } ctx.restore(); }
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * k * 0.2, hy - k * 0.32); ctx.rotate(s * (deer ? 1.1 : 0.35)); ell(ctx, 0, -k * 0.06, k * (deer ? 0.07 : 0.045), k * (deer ? 0.11 : 0.1)); fillStroke(ctx, lit(ctx, 0, -k * 0.06, k * 0.1, shade(fur, -0.05), 0.2), INK, OUT(k)); ell(ctx, 0, -k * 0.05, k * (deer ? 0.04 : 0.022), k * 0.07); ctx.fillStyle = rgba(shade(fur, -0.5), 0.6); ctx.fill(); ctx.restore(); }
  ctx.beginPath(); ctx.moveTo(-k * 0.24, hy - k * 0.32); ctx.quadraticCurveTo(0, hy - k * 0.44, k * 0.24, hy - k * 0.32); ctx.quadraticCurveTo(k * 0.26, hy, k * 0.16, hy + k * 0.32); ctx.quadraticCurveTo(k * 0.12, hy + k * 0.5, 0, hy + k * 0.5); ctx.quadraticCurveTo(-k * 0.12, hy + k * 0.5, -k * 0.16, hy + k * 0.32); ctx.quadraticCurveTo(-k * 0.26, hy, -k * 0.24, hy - k * 0.32); ctx.closePath();
  fillStroke(ctx, lit(ctx, 0, hy - k * 0.1, k * 0.5, fur, 0.25), INK, OUT(k) * 1.2);
  ctx.save(); ctx.clip();
  ctx.lineCap = "round"; for (let i = 0; i < 120; i++) { const x = rand(rng, -0.24, 0.24) * k, y = hy + rand(rng, -0.4, 0.5) * k; ctx.strokeStyle = rng() < 0.5 ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.15)"; ctx.lineWidth = Math.max(0.5, k * 0.006); line(ctx, x, y, x, y + k * 0.03); }
  if (!deer) { ctx.beginPath(); ctx.moveTo(-k * 0.03, hy - k * 0.3); ctx.lineTo(k * 0.03, hy - k * 0.3); ctx.lineTo(k * 0.02, hy + k * 0.15); ctx.lineTo(-k * 0.02, hy + k * 0.15); ctx.closePath(); ctx.fillStyle = "rgba(245,240,230,0.85)"; ctx.fill(); }
  ell(ctx, 0, hy + k * 0.42, k * 0.17, k * 0.12); ctx.fillStyle = rgba(deer ? "#2a2018" : shade(fur, -0.45), deer ? 0.9 : 0.6); ctx.fill();
  ctx.restore();
  for (const s of [-1, 1]) { ell(ctx, s * k * 0.06, hy + k * 0.42, k * 0.022, k * 0.035, s * 0.3); ctx.fillStyle = "#120c0a"; ctx.fill(); }
  for (const s of [-1, 1]) { ell(ctx, s * k * 0.17, hy - k * 0.1, k * 0.045, k * 0.035, s * -0.3); ctx.fillStyle = "#15100c"; ctx.fill(); circle(ctx, s * k * 0.165, hy - k * 0.11, k * 0.008); ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fill(); }
  if (!deer) { ctx.lineCap = "round"; for (let i = 0; i < 26; i++) { const x = rand(rng, -0.08, 0.08) * k; ctx.strokeStyle = rng() < 0.3 ? rgba(shade(fur, -0.2), 0.9) : shade(fur, -0.6); ctx.lineWidth = k * rand(rng, 0.01, 0.018); ctx.beginPath(); ctx.moveTo(x * 0.5, hy - k * 0.38); ctx.quadraticCurveTo(x * 1.5, hy - k * 0.3, x * 2, hy - k * rand(rng, 0.16, 0.24)); ctx.stroke(); } }
  return true;
}

// ================================================================== people (top-down body, arms, gear)

const TORSO = [[-0.43, 0.04], [-0.39, -0.06], [-0.21, -0.12], [0, -0.13], [0.21, -0.12], [0.39, -0.06], [0.43, 0.04], [0.41, 0.17], [0.23, 0.27], [0, 0.29], [-0.23, 0.27], [-0.41, 0.17]];
const LEATHER = "#6b4a2e";

function armPath(ctx, k, sh, hand, side, w0, w1) {
  const mx = (sh[0] + hand[0]) / 2, my = (sh[1] + hand[1]) / 2;
  const el = [mx + side * k * 0.07, my + k * 0.05];
  const R = ribbon([[sh[0], sh[1], w0], [el[0], el[1], (w0 + w1) / 2], [hand[0], hand[1], w1]], 8);
  return { R, el, path: () => smooth(ctx, R.outline) };
}

function fist(ctx, k, x, y, col, r, side) {
  ell(ctx, x, y, r, r * 0.9); fillStroke(ctx, lit(ctx, x, y, r, col, 0.3), INK, OUT(k) * 0.8);
  ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = Math.max(0.5, k * 0.005);
  for (const o of [-0.4, 0, 0.4]) line(ctx, x + o * r, y - r * 0.85, x + o * r * 0.9, y - r * 0.35);
  ell(ctx, x - side * r * 0.7, y - r * 0.1, r * 0.35, r * 0.45, side * 0.5); ctx.fillStyle = lit(ctx, x - side * r * 0.7, y, r * 0.4, col, 0.2); ctx.fill();
}

export function topPerson(ctx, k, L, rng, skeleton, drawHead) {
  const skin = skeleton ? L.bone : L.skin;
  const twoHanded = ["greatsword", "staff", "crossbow"].includes(L.weapon);
  const bow = L.weapon === "bow";
  const lh = bow ? [-k * 0.12, -k * 0.55] : twoHanded ? [-k * 0.1, -k * 0.34] : [-k * 0.42, -k * 0.28];
  const rh = bow ? [k * 0.12, -k * 0.18] : twoHanded ? [k * 0.1, -k * 0.4] : [k * 0.42, -k * 0.3];
  const robe = L.armor === "robe";
  const torsoPts = TORSO.map(([x, y]) => [x * k * (robe ? 1.1 : 1), (y + (robe && y > 0.1 ? 0.04 : 0)) * k + k * 0.04]);
  const torso = () => smooth(ctx, torsoPts);
  const g1 = mulberry32((rng() * 1e9) | 0);

  // cloak: hangs from the shoulders, folds, a ragged hem
  if (L.cloak) {
    const hem = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; hem.push([k * (-0.56 + t * 1.12), k * (0.76 + Math.sin(t * Math.PI * 5) * 0.025 + rand(g1, -0.015, 0.015))]); }
    const pts = [[-k * 0.46, -k * 0.02], [-k * 0.6, k * 0.35], ...hem, [k * 0.6, k * 0.35], [k * 0.46, -k * 0.02], [0, k * 0.08]];
    const cp = () => smooth(ctx, pts);
    shadowOn(ctx, k, 1.1); cp(); ctx.fillStyle = L.cloak; ctx.fill(); shadowOff(ctx);
    ctx.save(); cp(); ctx.clip();
    ctx.fillStyle = lin(ctx, 0, 0, 0, k * 0.8, [[0, shade(L.cloak, 0.12)], [1, shade(L.cloak, -0.3)]]); ctx.fillRect(-k, -k * 0.1, k * 2, k);
    for (let i = 0; i < 7; i++) { // folds: alternating light and dark bands fanning down
      const x0 = k * (-0.36 + i * 0.12), x1 = x0 * 1.35 + k * rand(g1, -0.03, 0.03);
      ctx.strokeStyle = i % 2 ? rgba(shade(L.cloak, 0.35), 0.18) : "rgba(0,0,0,0.22)"; ctx.lineWidth = k * rand(g1, 0.03, 0.06);
      ctx.beginPath(); ctx.moveTo(x0 * 0.6, k * 0.15); ctx.quadraticCurveTo(x0, k * 0.45, x1, k * 0.8); ctx.stroke();
    }
    innerShade(ctx, cp, k, 0.35, 5, 0.08);
    ctx.restore();
    cp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  }
  backGear(ctx, k, L);

  // arms
  const metal = L.armor === "plate", mail = L.armor === "chain";
  const sleeve = metal ? "#9aa1ab" : mail ? "#868c95" : skeleton && !robe ? skin : L.outfit;
  const arms = [[lh, -1], [rh, 1]].map(([hand, side]) => ({ hand, side, ...armPath(ctx, k, [side * k * 0.36, k * 0.04], hand, side, k * (skeleton ? 0.03 : 0.072), k * (skeleton ? 0.024 : 0.058)) }));
  for (const a of arms) {
    shadowOn(ctx, k, 0.6); a.path(); ctx.fillStyle = sleeve; ctx.fill(); shadowOff(ctx);
    a.path(); ctx.fillStyle = lin(ctx, a.R.S[0].x, a.R.S[0].y, a.hand[0], a.hand[1], [[0, shade(sleeve, -0.25)], [0.5, sleeve], [1, shade(sleeve, 0.1)]]); ctx.fill();
    ctx.save(); a.path(); ctx.clip();
    if (mail) { ctx.strokeStyle = "rgba(210,215,222,0.4)"; ctx.lineWidth = Math.max(0.5, k * 0.005); for (const s of a.R.S) { ctx.beginPath(); ctx.arc(s.x, s.y, k * 0.012, 0, Math.PI); ctx.stroke(); } }
    if (metal) { ctx.strokeStyle = "rgba(40,44,50,0.45)"; ctx.lineWidth = Math.max(0.6, k * 0.006); for (let i = 3; i < a.R.S.length - 2; i += 3) { const s = a.R.S[i]; line(ctx, s.x + s.nx * s.w, s.y + s.ny * s.w, s.x - s.nx * s.w, s.y - s.ny * s.w); } }
    innerShade(ctx, a.path, k, 0.4, 4, 0.04);
    ctx.restore();
    a.path(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.9; ctx.stroke();
    // forearm: bracer, vambrace or a wide sleeve
    const f = a.R.S[a.R.S.length - 5];
    if (robe) {
      const cuff = a.R.S[a.R.S.length - 3];
      ctx.beginPath(); ctx.moveTo(a.el[0], a.el[1]);
      ctx.lineTo(cuff.x + cuff.nx * cuff.w * 2.1, cuff.y + cuff.ny * cuff.w * 2.1); ctx.quadraticCurveTo(cuff.x + cuff.tx * k * 0.03, cuff.y + cuff.ty * k * 0.03, cuff.x - cuff.nx * cuff.w * 2.1, cuff.y - cuff.ny * cuff.w * 2.1); ctx.closePath();
      fillStroke(ctx, lin(ctx, a.el[0], a.el[1], cuff.x, cuff.y, [[0, shade(L.outfit, -0.2)], [1, shade(L.outfit, 0.12)]]), INK, OUT(k) * 0.8);
      ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.014; line(ctx, cuff.x + cuff.nx * cuff.w * 1.95, cuff.y + cuff.ny * cuff.w * 1.95, cuff.x - cuff.nx * cuff.w * 1.95, cuff.y - cuff.ny * cuff.w * 1.95);
    } else if (!skeleton || metal || mail) {
      const bc = metal ? "#c2c8d0" : LEATHER;
      const b0 = a.R.S[a.R.S.length - 2], b1 = a.R.S[a.R.S.length - 7];
      const band = [[b0.x + b0.nx * b0.w * 1.12, b0.y + b0.ny * b0.w * 1.12], [b1.x + b1.nx * b1.w * 1.12, b1.y + b1.ny * b1.w * 1.12], [b1.x - b1.nx * b1.w * 1.12, b1.y - b1.ny * b1.w * 1.12], [b0.x - b0.nx * b0.w * 1.12, b0.y - b0.ny * b0.w * 1.12]];
      if (L.armor !== "cloth" || L.weapon !== "none") { poly(ctx, band); fillStroke(ctx, lin(ctx, band[0][0], band[0][1], band[3][0], band[3][1], [[0, shade(bc, 0.25)], [1, shade(bc, -0.3)]]), INK, OUT(k) * 0.7); }
    }
    if (skeleton) { circle(ctx, a.el[0], a.el[1], k * 0.03); fillStroke(ctx, lit(ctx, a.el[0], a.el[1], k * 0.03, skin, 0.3), INK, OUT(k) * 0.7); }
  }

  // torso
  shadowOn(ctx, k, 1); torso(); ctx.fillStyle = L.outfit; ctx.fill(); shadowOff(ctx);
  const base = metal ? "#a3aab4" : mail ? "#7d838c" : skeleton && !robe && L.armor === "cloth" ? "#2a2420" : L.outfit;
  torso(); ctx.fillStyle = lit(ctx, -k * 0.05, k * 0.02, k * 0.48, base, 0.22); ctx.fill();
  ctx.save(); torso(); ctx.clip();
  if (mail) {
    ctx.strokeStyle = "rgba(215,220,228,0.45)"; ctx.lineWidth = Math.max(0.6, k * 0.0055);
    for (let y = -k * 0.15; y < k * 0.38; y += k * 0.03) for (let x = -k * 0.5 + ((Math.round(y / (k * 0.03))) % 2) * k * 0.018; x < k * 0.5; x += k * 0.036) { ctx.beginPath(); ctx.arc(x, y, k * 0.016, 0, Math.PI); ctx.stroke(); }
    // tabard down the back in the token's colours
    ctx.fillStyle = L.outfit; ctx.fillRect(-k * 0.14, -k * 0.2, k * 0.28, k * 0.6);
    ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.016; line(ctx, -k * 0.14, -k * 0.2, -k * 0.14, k * 0.4); line(ctx, k * 0.14, -k * 0.2, k * 0.14, k * 0.4);
  }
  if (metal) {
    ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = Math.max(0.6, k * 0.008); line(ctx, -k * 0.005, -k * 0.1, -k * 0.005, k * 0.33);
    ctx.strokeStyle = "rgba(40,44,50,0.45)"; line(ctx, k * 0.008, -k * 0.1, k * 0.008, k * 0.33);
    for (const y of [0.17, 0.24]) { ctx.beginPath(); ctx.moveTo(-k * 0.38, k * y); ctx.quadraticCurveTo(0, k * (y + 0.08), k * 0.38, k * y); ctx.stroke(); }
  }
  if (L.armor === "leather") {
    // jerkin over the shirt: darker leather panels with stitching, a strap with a buckle
    ctx.fillStyle = rgba(LEATHER, 0.85); for (const s of [-1, 1]) { ell(ctx, s * k * 0.3, k * 0.04, k * 0.16, k * 0.12, s * 0.2); ctx.fill(); }
    ctx.setLineDash([k * 0.012, k * 0.01]); ctx.strokeStyle = "rgba(230,210,170,0.45)"; ctx.lineWidth = Math.max(0.5, k * 0.004);
    for (const s of [-1, 1]) { ell(ctx, s * k * 0.3, k * 0.04, k * 0.13, k * 0.095, s * 0.2); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.strokeStyle = "#3a2616"; ctx.lineWidth = k * 0.04; line(ctx, -k * 0.36, -k * 0.08, k * 0.36, k * 0.32);
    ctx.strokeStyle = "rgba(255,230,190,0.2)"; ctx.lineWidth = k * 0.008; line(ctx, -k * 0.36, -k * 0.095, k * 0.36, k * 0.305);
    rr(ctx, k * 0.08, k * 0.12, k * 0.06, k * 0.05, k * 0.01); ctx.strokeStyle = L.trim === "#c9a24a" ? "#c9a24a" : "#b8b0a0"; ctx.lineWidth = k * 0.01; ctx.stroke();
  }
  if (L.armor === "cloth" || robe) {
    // fabric: creases from the neck out to the shoulders, a seam down the back
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.95 + (i / 8) * Math.PI * 0.9 + rand(g1, -0.08, 0.08), r0 = k * 0.16, r1 = k * rand(g1, 0.3, 0.42); ctx.strokeStyle = i % 2 ? "rgba(0,0,0,0.16)" : rgba(shade(base, 0.4), 0.14); ctx.lineWidth = k * rand(g1, 0.012, 0.024); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, k * 0.06 + Math.sin(a) * r0 * 0.5 + k * 0.1); ctx.quadraticCurveTo(Math.cos(a) * (r0 + r1) / 2 * 1.05, k * 0.1 + Math.sin(a) * r1 * 0.25, Math.cos(a) * r1 * 1.1, k * 0.12 + Math.sin(a) * r1 * 0.15); ctx.stroke(); }
    ctx.strokeStyle = robe ? L.trim : "rgba(0,0,0,0.22)"; ctx.lineWidth = k * (robe ? 0.028 : 0.01); line(ctx, 0, k * 0.12, 0, k * 0.4);
    if (skeleton && !robe) { // a ribcage in rotting cloth
      ctx.strokeStyle = rgba(L.bone, 0.85); ctx.lineWidth = k * 0.02;
      line(ctx, 0, -k * 0.05, 0, k * 0.32);
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, k * (0.04 + i * 0.065), k * (0.3 - i * 0.03), k * 0.06, 0, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke(); }
    }
  }
  innerShade(ctx, torso, k, 0.45, 6, 0.1);
  ctx.restore();
  torso(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // shoulders: pauldrons, mail mantle, seams
  if (metal) {
    for (const s of [-1, 1]) {
      for (let i = 2; i >= 0; i--) {
        const cx = s * k * (0.34 - i * 0.015), cy = k * (0.05 + i * 0.045), r = k * (0.15 - i * 0.012);
        ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.8, 0, Math.PI, TAU); ctx.ellipse(cx, cy + r * 0.25, r, r * 0.4, 0, 0, Math.PI); ctx.closePath();
        fillStroke(ctx, lit(ctx, cx, cy - r * 0.2, r, i ? "#8e959f" : "#b9c0ca", 0.5), INK, OUT(k) * 0.8);
      }
      ctx.fillStyle = "#e6eaef"; for (const o of [-0.08, 0, 0.08]) { circle(ctx, s * k * 0.34 + o * k, k * 0.02 + Math.abs(o) * k * 0.4, k * 0.007); ctx.fill(); }
    }
    ell(ctx, 0, k * 0.1, k * 0.2, k * 0.13); fillStroke(ctx, lit(ctx, 0, k * 0.08, k * 0.2, "#9aa1ab", 0.4), INK, OUT(k) * 0.8); // gorget
  } else if (!skeleton) {
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = Math.max(0.6, k * 0.007);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * k * 0.27, -k * 0.06); ctx.quadraticCurveTo(s * k * 0.3, k * 0.08, s * k * 0.26, k * 0.22); ctx.stroke(); }
  }
  // a collar or hood lying on the shoulders behind the head
  if (!["hood", "helmet"].includes(L.headgear) && (robe || L.cloak)) {
    const hc = L.cloak || L.outfit;
    ctx.beginPath(); ctx.moveTo(-k * 0.2, k * 0.08); ctx.quadraticCurveTo(-k * 0.24, k * 0.3, 0, k * 0.32); ctx.quadraticCurveTo(k * 0.24, k * 0.3, k * 0.2, k * 0.08); ctx.quadraticCurveTo(0, k * 0.18, -k * 0.2, k * 0.08); ctx.closePath();
    fillStroke(ctx, lin(ctx, 0, k * 0.08, 0, k * 0.32, [[0, shade(hc, -0.35)], [1, shade(hc, 0.1)]]), INK, OUT(k) * 0.8);
    ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = k * 0.01; ctx.beginPath(); ctx.moveTo(-k * 0.08, k * 0.17); ctx.quadraticCurveTo(0, k * 0.27, k * 0.08, k * 0.17); ctx.stroke();
  }
  if (L.cloak) for (const s of [-1, 1]) { circle(ctx, s * k * 0.2, -k * 0.05, k * 0.03); fillStroke(ctx, lit(ctx, s * k * 0.2, -k * 0.05, k * 0.03, L.trim || "#c9a24a", 0.5), INK, OUT(k) * 0.7); }

  // off hand, hands, weapon, head
  offhandTop(ctx, k, L, lh, mulberry32((rng() * 1e9) | 0));
  const glove = metal ? "#b0b7c1" : mail ? LEATHER : skin;
  for (const a of arms) {
    if (a.side < 0 && L.offhand === "shield") continue; // held behind the shield
    if (skeleton) { circle(ctx, a.hand[0], a.hand[1], k * 0.04); fillStroke(ctx, lit(ctx, a.hand[0], a.hand[1], k * 0.04, skin, 0.3), INK, OUT(k) * 0.8); ctx.strokeStyle = rgba(skin, 0.9); ctx.lineWidth = k * 0.01; for (const o of [-0.025, 0, 0.025]) line(ctx, a.hand[0] + o * k, a.hand[1] - k * 0.03, a.hand[0] + o * k * 1.3, a.hand[1] - k * 0.065); continue; }
    fist(ctx, k, a.hand[0], a.hand[1], glove, k * 0.058, a.side);
  }
  weaponTop(ctx, k, L, [lh, rh], mulberry32((rng() * 1e9) | 0));
  drawHead();
}
