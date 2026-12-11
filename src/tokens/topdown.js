// Top-down art, third pass: heads seen from above (hair in locks from the crown, ears, nose,
// beards, headgear), and spine-built dragons, serpents, birds and spiders.
// Facing up (-y), units of k.

import { shade, rand, mulberry32 } from "../noise.js";
import { TAU, circle, ell, poly, line, lit, lin, fillStroke, shadowOn, shadowOff, taper, rgba, glow, OUT, smooth, innerShade, mix, ribbon, spline } from "./draw.js";
import { spot, lock } from "./portrait.js";

const INK = "rgba(20,13,9,0.7)";
const S = (k, pts) => pts.map(([x, y]) => [x * k, y * k]);

function metal(ctx, x0, y0, x1, y1, base = "#a9b0ba") {
  return lin(ctx, x0, y0, x1, y1, [[0, mix(base, "#ffffff", 0.55)], [0.2, base], [0.4, mix(base, "#000000", 0.3)], [0.6, mix(base, "#ffffff", 0.2)], [1, mix(base, "#000000", 0.5)]]);
}

// ================================================================== heads from above

export function topHead(ctx, k, L, skin, skeleton, rng0) {
  const rng = mulberry32((rng0() * 1e9) | 0);
  const cx = 0, cy = -k * 0.06, rx = k * 0.185, ry = k * 0.21;
  const covers = ["hood", "helmet", "hat"].includes(L.headgear);
  const egg = () => { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); };
  const hair = L.hair, st = L.hairStyle;

  // hair down the back goes under the head
  if (!skeleton && !covers) {
    if (st === "long") {
      const pts = S(k, [[-0.17, -0.02], [-0.2, 0.18], [-0.17, 0.42], [-0.06, 0.52], [0.06, 0.52], [0.17, 0.42], [0.2, 0.18], [0.17, -0.02]]);
      shadowOn(ctx, k, 0.5); smooth(ctx, pts); ctx.fillStyle = hair; ctx.fill(); shadowOff(ctx);
      for (let i = 0; i < 12; i++) { const x = (-0.15 + i * 0.027) * k; lock(ctx, k, [x * 0.8, k * 0.02], [x, k * 0.2], [x * 1.05, k * 0.35], [x * 0.85 + rand(rng, -0.02, 0.02) * k, k * rand(rng, 0.44, 0.52)], k * 0.05, mix(hair, i % 2 ? "#ffffff" : "#000000", 0.06), rng); }
    }
    if (st === "ponytail") { lock(ctx, k, [0, k * 0.1], [k * 0.03, k * 0.25], [-k * 0.02, k * 0.38], [k * 0.04, k * 0.5], k * 0.08, hair, rng); }
    if (st === "braids") for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y = k * (0.08 + i * 0.065), x = s * k * (0.09 + i * 0.004); for (const sd of [-1, 1]) { ell(ctx, x + sd * k * 0.012, y + sd * k * 0.01, k * 0.022, k * 0.035, sd * 0.6); ctx.fillStyle = lin(ctx, x - k * 0.03, y, x + k * 0.03, y, [[0, mix(hair, "#ffffff", 0.15)], [1, mix(hair, "#000000", 0.35)]]); ctx.fill(); ctx.strokeStyle = rgba(mix(hair, "#000000", 0.6), 0.6); ctx.lineWidth = OUT(k) * 0.5; ctx.stroke(); } }
  }
  // ears
  if (!skeleton && !["hood", "helmet"].includes(L.headgear)) for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(s * rx * 0.95, cy + k * 0.01); ctx.scale(s, 1);
    if (L.ears === "round") { ell(ctx, k * 0.012, 0, k * 0.028, k * 0.045); }
    else { const len = L.ears === "long" ? 0.17 : 0.1; ctx.beginPath(); ctx.moveTo(0, -k * 0.035); ctx.quadraticCurveTo(k * len * 0.6, -k * 0.03, k * len, k * 0.04); ctx.quadraticCurveTo(k * len * 0.4, k * 0.045, 0, k * 0.04); ctx.closePath(); }
    fillStroke(ctx, lin(ctx, 0, 0, k * 0.08, 0, [[0, mix(skin, "#2a1208", 0.3)], [1, skin]]), INK, OUT(k) * 0.8);
    ctx.restore();
  }
  // nose and brow at the front edge
  if (!skeleton && L.headgear !== "hood") { ell(ctx, cx, cy - ry * 0.98, k * 0.028, k * 0.035); fillStroke(ctx, lit(ctx, cx - k * 0.01, cy - ry, k * 0.035, skin, 0.3), INK, OUT(k) * 0.7); }
  // the head itself
  shadowOn(ctx, k, 0.8); egg(); ctx.fillStyle = skin; ctx.fill(); shadowOff(ctx);
  egg(); ctx.fillStyle = lit(ctx, cx - rx * 0.2, cy - ry * 0.3, ry * 1.2, skin, 0.25); ctx.fill();
  ctx.save(); egg(); ctx.clip();
  innerShade(ctx, egg, k, 0.45, 5, 0.05);
  if (skeleton) {
    ctx.strokeStyle = rgba(mix(skin, "#2a1a0a", 0.6), 0.7); ctx.lineWidth = Math.max(0.6, k * 0.005);
    ctx.beginPath(); for (let i = 0; i <= 12; i++) { const y = cy - ry * 0.6 + (i / 12) * ry * 1.5; ctx.lineTo(cx + (i % 2 ? k * 0.008 : -k * 0.008), y); } ctx.stroke();
    ctx.beginPath(); for (let i = 0; i <= 12; i++) { const x = cx - rx * 0.85 + (i / 12) * rx * 1.7; ctx.lineTo(x, cy - ry * 0.25 + (i % 2 ? k * 0.008 : -k * 0.008) - Math.sin((i / 12) * Math.PI) * k * 0.03); } ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * rx * 0.42, cy - ry * 0.92, rx * 0.3, ry * 0.15, s * 0.3, 0, TAU); ctx.fillStyle = "rgba(15,10,6,0.85)"; ctx.fill(); glow(ctx, s * rx * 0.42, cy - ry * 0.95, k * 0.04, L.eyes, 0.8); }
  } else spot(ctx, cx, cy - ry * 0.75, rx * 0.8, ry * 0.2, mix(skin, "#2a1208", 0.5), 0.35); // brow shade
  ctx.restore();
  egg(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();

  // a long beard sticks out in front of the face
  if (!skeleton && ["long", "braided", "short"].includes(L.beard) && L.headgear !== "hood") {
    const len = L.beard === "short" ? 0.05 : 0.1;
    for (let i = 0; i < 7; i++) { const x = (-0.07 + i * 0.023) * k; lock(ctx, k, [x, cy - ry * 0.75], [x * 1.1, cy - ry - k * len * 0.3], [x * 0.9, cy - ry - k * len * 0.7], [x * 0.6, cy - ry - k * len], k * 0.04, mix(hair, i % 2 ? "#ffffff" : "#000000", 0.07), rng); }
    if (L.beard === "braided") { ctx.fillStyle = "#d9b44a"; ctx.fillRect(-k * 0.03, cy - ry - k * 0.06, k * 0.06, k * 0.015); }
  }

  // hair from the crown
  if (!skeleton && !covers && st !== "none") {
    const whorl = [k * 0.02, cy + ry * 0.35];
    if (st === "mohawk") {
      ctx.save(); egg(); ctx.clip(); for (let i = 0; i < 200; i++) { circle(ctx, rand(rng, -1, 1) * rx, cy + rand(rng, -0.65, 1) * ry, k * 0.0028); ctx.fillStyle = rgba(mix(hair, "#000000", 0.3), 0.45); ctx.fill(); } ctx.restore();
      for (let i = 0; i < 9; i++) { const y = cy - ry * 0.7 + (i / 8) * ry * 1.6; lock(ctx, k, [rand(rng, -0.01, 0.01) * k, y - k * 0.02], [0, y + k * 0.02], [rand(rng, -0.02, 0.02) * k, y + k * 0.05], [rand(rng, -0.03, 0.03) * k, y + k * 0.09], k * 0.06, hair, rng); }
    } else {
      // the cap of hair: everything but the forehead
      const front = cy - ry * 0.55;
      const capPts = [];
      for (let i = 0; i <= 20; i++) { const a = -Math.PI * 0.08 + (i / 20) * Math.PI * 1.16; capPts.push([cx + Math.cos(a) * rx * 1.05, cy + Math.sin(a) * ry * 1.05]); }
      capPts.push([cx - rx * 0.85, front + k * 0.02], [cx - rx * 0.4, front - k * 0.015], [cx, front - k * 0.02], [cx + rx * 0.4, front - k * 0.015], [cx + rx * 0.85, front + k * 0.02]);
      const cp = () => smooth(ctx, capPts);
      cp(); ctx.fillStyle = hair; ctx.fill();
      ctx.save(); cp(); ctx.clip();
      ctx.fillStyle = lit(ctx, cx - rx * 0.3, cy - ry * 0.1, ry * 1.3, hair, 0.2); ctx.fillRect(-k, -k, 2 * k, 2 * k);
      // strands radiating from the crown whorl
      ctx.lineCap = "round";
      for (let i = 0; i < 110; i++) {
        const a = rng() * TAU, r = rand(rng, 0.6, 1.15);
        const ex = cx + Math.cos(a) * rx * r, ey = cy + Math.sin(a) * ry * r;
        const sw = rand(rng, -0.4, 0.4);
        ctx.strokeStyle = rng() < 0.35 ? rgba(mix(hair, "#ffffff", 0.5), 0.25) : rgba(mix(hair, "#000000", 0.55), 0.35); ctx.lineWidth = k * rand(rng, 0.003, 0.008);
        ctx.beginPath(); ctx.moveTo(whorl[0], whorl[1]); ctx.quadraticCurveTo((whorl[0] + ex) / 2 + Math.cos(a + 1.57) * k * 0.04 * sw, (whorl[1] + ey) / 2 + Math.sin(a + 1.57) * k * 0.04 * sw, ex, ey); ctx.stroke();
      }
      spot(ctx, cx - rx * 0.3, cy - ry * 0.2, rx * 0.5, ry * 0.25, mix(hair, "#ffffff", 0.6), 0.3, -0.5);
      innerShade(ctx, cp, k, 0.35, 4, 0.04);
      ctx.restore();
      cp(); ctx.strokeStyle = rgba(mix(hair, "#000000", 0.7), 0.75); ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
      // fringe locks over the forehead (not for hair pulled back)
      if (st !== "ponytail" && st !== "topknot") for (let i = 0; i < 6; i++) { const x = cx + (-0.75 + i * 0.3) * rx; lock(ctx, k, [x, front + k * 0.04], [x, front + k * 0.0], [x - k * 0.005, front - k * 0.02], [x + rand(rng, -0.01, 0.01) * k, front - k * 0.035], k * 0.05, hair, rng); }
      if (st === "topknot") { ell(ctx, cx, cy + ry * 0.2, k * 0.06, k * 0.055); fillStroke(ctx, lit(ctx, cx - k * 0.02, cy + ry * 0.15, k * 0.06, hair, 0.3), INK, OUT(k) * 0.8); ctx.strokeStyle = rgba(mix(hair, "#000000", 0.5), 0.6); ctx.lineWidth = k * 0.005; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx, cy + ry * 0.2, k * (0.015 + i * 0.012), 0, TAU * 0.8); ctx.stroke(); } }
      if (st === "ponytail" || st === "braids") { ctx.fillStyle = L.trim || "#7a5232"; ctx.fillRect(cx - k * 0.025, cy + ry * 0.85, k * 0.05, k * 0.02); }
    }
  }

  // headgear
  switch (L.headgear) {
    case "hood": {
      const c = L.cloak || L.outfit;
      const pts = S(k, [[0, -0.31], [0.17, -0.27], [0.24, -0.1], [0.23, 0.08], [0.15, 0.22], [0, 0.3], [-0.15, 0.22], [-0.23, 0.08], [-0.24, -0.1], [-0.17, -0.27]]);
      shadowOn(ctx, k, 0.6); smooth(ctx, pts); ctx.fillStyle = c; ctx.fill(); shadowOff(ctx);
      smooth(ctx, pts); ctx.fillStyle = lit(ctx, -k * 0.05, -k * 0.1, k * 0.35, c, 0.22); ctx.fill();
      ctx.save(); smooth(ctx, pts); ctx.clip();
      ctx.lineCap = "round"; for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.9 + i * Math.PI * 0.22; ctx.strokeStyle = i % 2 ? "rgba(0,0,0,0.28)" : rgba(mix(c, "#ffffff", 0.4), 0.2); ctx.lineWidth = k * 0.018; ctx.beginPath(); ctx.moveTo(Math.cos(a) * k * 0.08, -k * 0.2 + Math.sin(a) * k * 0.05); ctx.quadraticCurveTo(Math.cos(a) * k * 0.2, -k * 0.05, Math.cos(a) * k * 0.12, k * 0.28); ctx.stroke(); }
      innerShade(ctx, () => smooth(ctx, pts), k, 0.4, 4, 0.06);
      ctx.restore();
      smooth(ctx, pts); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -k * 0.27, k * 0.12, k * 0.04, 0, 0, TAU); ctx.fillStyle = "rgba(8,5,3,0.9)"; ctx.fill(); ctx.strokeStyle = rgba(mix(c, "#ffffff", 0.3), 0.7); ctx.lineWidth = k * 0.008; ctx.stroke();
      break;
    }
    case "helmet": {
      const R = 1.1;
      const dome = () => { ctx.beginPath(); ctx.ellipse(cx, cy, rx * R, ry * R, 0, 0, TAU); };
      shadowOn(ctx, k, 0.6); dome(); ctx.fillStyle = "#9aa1ab"; ctx.fill(); shadowOff(ctx);
      dome(); ctx.fillStyle = metal(ctx, cx - rx, cy - ry, cx + rx, cy + ry); ctx.fill();
      ctx.save(); dome(); ctx.clip();
      spot(ctx, cx - rx * 0.35, cy - ry * 0.35, rx * 0.45, ry * 0.2, "#ffffff", 0.6, -0.6);
      ctx.strokeStyle = "rgba(30,34,40,0.5)"; ctx.lineWidth = k * 0.014; line(ctx, cx + k * 0.006, cy - ry * R, cx + k * 0.006, cy + ry * R);
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = k * 0.006; line(ctx, cx - k * 0.006, cy - ry * R, cx - k * 0.006, cy + ry * R);
      innerShade(ctx, dome, k, 0.4, 4, 0.04);
      ctx.restore();
      dome(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
      ctx.strokeStyle = "#6e757f"; ctx.lineWidth = k * 0.018; ctx.beginPath(); ctx.ellipse(cx, cy, rx * R * 0.93, ry * R * 0.93, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = "#e6eaef"; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; circle(ctx, cx + Math.cos(a) * rx * R * 0.93, cy + Math.sin(a) * ry * R * 0.93, k * 0.006); ctx.fill(); }
      poly(ctx, [[cx - k * 0.02, cy - ry * R * 0.95], [cx + k * 0.02, cy - ry * R * 0.95], [cx + k * 0.014, cy - ry * R - k * 0.05], [cx - k * 0.014, cy - ry * R - k * 0.05]]); fillStroke(ctx, metal(ctx, cx - k * 0.02, 0, cx + k * 0.02, 0), INK, OUT(k) * 0.7);
      if (L.horns !== "none") for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * rx * 0.85, cy - ry * 0.2); ctx.scale(s, 1); taper(ctx, [0, 0], [k * 0.1, -k * 0.02], [k * 0.15, -k * 0.1], [k * 0.13, -k * 0.2], k * 0.05, k * 0.008, 12); ctx.fillStyle = lin(ctx, 0, 0, k * 0.13, -k * 0.2, [[0, "#cdbf9e"], [1, "#f6f0e0"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke(); ctx.restore(); }
      break;
    }
    case "hat": {
      const c = L.outfit, robe = L.armor === "robe";
      const brim = () => { ctx.beginPath(); ctx.ellipse(cx, cy, k * (robe ? 0.31 : 0.29), k * (robe ? 0.31 : 0.28), 0, 0, TAU); };
      shadowOn(ctx, k, 0.9); brim(); ctx.fillStyle = c; ctx.fill(); shadowOff(ctx);
      brim(); ctx.fillStyle = lit(ctx, cx - k * 0.1, cy - k * 0.1, k * 0.35, c, 0.2); ctx.fill();
      ctx.save(); brim(); ctx.clip(); ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = k * 0.012; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; line(ctx, cx + Math.cos(a) * k * 0.2, cy + Math.sin(a) * k * 0.2, cx + Math.cos(a + 0.15) * k * 0.31, cy + Math.sin(a + 0.15) * k * 0.31); } innerShade(ctx, brim, k, 0.4, 4, 0.05); ctx.restore();
      brim(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
      if (robe) {
        // a tall cone seen from above: a spiral of folds, its tip bent back
        const tip = [cx + k * 0.06, cy + k * 0.12];
        for (let i = 0; i < 5; i++) { const t = i / 5, r = k * 0.19 * (1 - t); const ox = cx + (tip[0] - cx) * t, oy = cy + (tip[1] - cy) * t; circle(ctx, ox, oy, r); fillStroke(ctx, lit(ctx, ox - r * 0.3, oy - r * 0.3, r * 1.3, shade(c, -0.05 + t * 0.1), 0.25), "rgba(0,0,0,0.35)", OUT(k) * 0.7); }
        ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.016; circle(ctx, cx, cy, k * 0.19); ctx.stroke();
        poly(ctx, [[tip[0], tip[1] - k * 0.02], [tip[0] + k * 0.1, tip[1] + k * 0.08], [tip[0] - k * 0.01, tip[1] + k * 0.03]]); fillStroke(ctx, shade(c, 0.05), INK, OUT(k) * 0.7);
      } else {
        const crown = () => { ctx.beginPath(); ctx.ellipse(cx, cy, k * 0.16, k * 0.17, 0, 0, TAU); };
        crown(); ctx.fillStyle = lit(ctx, cx - k * 0.05, cy - k * 0.06, k * 0.18, shade(c, -0.05), 0.3); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
        ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = k * 0.012; line(ctx, cx, cy - k * 0.1, cx, cy + k * 0.1);
        ctx.strokeStyle = L.trim; ctx.lineWidth = k * 0.02; ctx.beginPath(); ctx.ellipse(cx, cy, k * 0.165, k * 0.175, 0, 0, TAU); ctx.stroke();
      }
      break;
    }
    case "crown": case "circlet": {
      const big = L.headgear === "crown";
      ctx.strokeStyle = INK; ctx.lineWidth = k * (big ? 0.05 : 0.028); ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.88, ry * 0.88, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = lin(ctx, cx - rx, cy - ry, cx + rx, cy + ry, [[0, "#fff0b0"], [0.4, "#d9b44a"], [0.7, "#8a6a1a"], [1, "#e8c860"]]); ctx.lineWidth = k * (big ? 0.038 : 0.018); ctx.stroke();
      if (big) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const x = cx + Math.cos(a) * rx * 0.88, y = cy + Math.sin(a) * ry * 0.88; poly(ctx, [[x - Math.sin(a) * k * 0.02, y + Math.cos(a) * k * 0.02], [x + Math.cos(a) * k * 0.035, y + Math.sin(a) * k * 0.035], [x + Math.sin(a) * k * 0.02, y - Math.cos(a) * k * 0.02]]); fillStroke(ctx, "#e8c860", INK, OUT(k) * 0.6); }
      ell(ctx, cx, cy - ry * 0.88, k * 0.02, k * 0.014); fillStroke(ctx, lit(ctx, cx, cy - ry * 0.9, k * 0.02, big ? "#c0303a" : "#38a8e0", 0.6), INK, OUT(k) * 0.6);
      break;
    }
    case "bandana": {
      const c = L.trim === "#c9a24a" ? "#a1302a" : L.trim;
      const pts = S(k, [[-0.17, -0.17], [0, -0.21], [0.17, -0.17], [0.2, 0.0], [0.15, 0.13], [0, 0.17], [-0.15, 0.13], [-0.2, 0.0]]).map(([x, y]) => [x, y + cy + k * 0.04]);
      smooth(ctx, pts); ctx.fillStyle = lit(ctx, -k * 0.05, cy - k * 0.05, k * 0.25, c, 0.25); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
      ctx.save(); smooth(ctx, pts); ctx.clip(); ctx.fillStyle = "rgba(255,255,255,0.45)"; for (let i = 0; i < 16; i++) { circle(ctx, rand(rng, -0.17, 0.17) * k, cy + rand(rng, -0.15, 0.2) * k, k * 0.007); ctx.fill(); } ctx.restore();
      ell(ctx, cx, cy + k * 0.2, k * 0.035, k * 0.028); fillStroke(ctx, c, INK, OUT(k) * 0.7);
      for (const s of [-1, 1]) { taper(ctx, [cx, cy + k * 0.21], [cx + s * k * 0.03, cy + k * 0.26], [cx + s * k * 0.05, cy + k * 0.3], [cx + s * k * 0.06, cy + k * 0.35], k * 0.035, k * 0.015, 8); ctx.fillStyle = shade(c, -0.15); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.6; ctx.stroke(); }
      break;
    }
  }
  if (!skeleton && L.horns !== "none" && L.headgear !== "hood" && L.headgear !== "helmet") {
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * rx * 0.55, cy - ry * 0.45); ctx.scale(s, 1);
      let p;
      if (L.horns === "small") p = [[0, 0], [k * 0.02, -k * 0.03], [k * 0.04, -k * 0.05], [k * 0.06, -k * 0.06], k * 0.04];
      else if (L.horns === "ram") p = [[0, 0], [k * 0.2, -k * 0.06], [k * 0.24, k * 0.14], [k * 0.12, k * 0.16], k * 0.07];
      else if (L.horns === "antlers") p = null;
      else p = [[0, 0], [k * 0.06, -k * 0.08], [k * 0.16, -k * 0.06], [k * 0.2, k * 0.06], k * 0.06];
      if (p) { taper(ctx, p[0], p[1], p[2], p[3], p[4], k * 0.006, 14); ctx.fillStyle = lin(ctx, 0, 0, p[3][0], p[3][1], [[0, "#2a241e"], [0.6, "#5a4a3c"], [1, "#a8977e"]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke(); }
      else { ctx.lineCap = "round"; for (const pass of [0, 1]) { ctx.strokeStyle = pass ? "#8a6a4a" : INK; ctx.lineWidth = k * (pass ? 0.02 : 0.03); line(ctx, 0, 0, k * 0.2, -k * 0.08); line(ctx, k * 0.1, -k * 0.04, k * 0.14, -k * 0.16); line(ctx, k * 0.16, -k * 0.06, k * 0.26, -k * 0.02); } }
      ctx.restore();
    }
  }
}

// ================================================================== dragons from above

function scales(ctx, k, box, a = 0.22, step = 0.035) {
  ctx.strokeStyle = `rgba(0,0,0,${a})`; ctx.lineWidth = Math.max(0.5, k * 0.0045);
  for (let y = box[1]; y < box[3]; y += step) for (let x = box[0]; x < box[2]; x += step * 1.2) { ctx.beginPath(); ctx.arc((x + ((Math.round(y / step)) % 2) * step * 0.6) * k, y * k, k * step * 0.62, 0.15, Math.PI - 0.15); ctx.stroke(); }
}

export function topDragon(ctx, k, L, rng0) {
  const rng = mulberry32((rng0() * 1e9) | 0);
  const Sc = L.scales, W = L.wings, horn = L.hornColor;
  const turn = rand(rng, -0.2, 0.2);
  let keys = [[0, -0.92, 0.028], [0, -0.85, 0.05], [0, -0.75, 0.075], [0, -0.66, 0.09], [0, -0.55, 0.06], [0, -0.42, 0.07], [0, -0.26, 0.1], [0, -0.08, 0.15], [0, 0.12, 0.15], [0, 0.3, 0.12], [0, 0.42, 0.07]];
  const piv = keys[5];
  keys = keys.map((p, i) => (i < 5 ? [piv[0] + (p[0] - piv[0]) * Math.cos(turn) - (p[1] - piv[1]) * Math.sin(turn), piv[1] + (p[0] - piv[0]) * Math.sin(turn) + (p[1] - piv[1]) * Math.cos(turn), p[2]] : p));
  const body = ribbon(keys.map(([x, y, w]) => [x * k, y * k, w * k]), 10);
  const flip = rng() < 0.5 ? -1 : 1;
  const tail = ribbon([[0, 0.4, 0.065], [0.06 * flip, 0.55, 0.05], [0.16 * flip, 0.68, 0.038], [0.12 * flip, 0.82, 0.026], [-0.02 * flip, 0.92, 0.012]].map(([x, y, w]) => [x * k, y * k, w * k]), 8);
  const bp = () => smooth(ctx, body.outline), tp = () => smooth(ctx, tail.outline);

  // legs with claws
  const legs = [[[-0.1, -0.14], [-0.26, -0.3]], [[0.1, -0.14], [0.27, -0.06]], [[-0.1, 0.24], [-0.25, 0.4]], [[0.1, 0.24], [0.26, 0.18]]];
  for (const [j, p] of legs) {
    const R = ribbon([[j[0] * k, j[1] * k, k * 0.05], [(j[0] + p[0]) / 2 * k + Math.sign(j[0]) * k * 0.03, (j[1] + p[1]) / 2 * k, k * 0.04], [p[0] * k, p[1] * k, k * 0.03]], 8);
    smooth(ctx, R.outline); ctx.fillStyle = lin(ctx, j[0] * k, j[1] * k, p[0] * k, p[1] * k, [[0, mix(Sc, "#000000", 0.4)], [1, Sc]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
    const a = Math.atan2(p[1] - j[1], p[0] - j[0]);
    for (const t of [-0.5, 0, 0.5]) { const b = a + t; const x0 = p[0] * k + Math.cos(b) * k * 0.025, y0 = p[1] * k + Math.sin(b) * k * 0.025; taper(ctx, [x0, y0], [x0 + Math.cos(b) * k * 0.02, y0 + Math.sin(b) * k * 0.02], [x0 + Math.cos(b + 0.3) * k * 0.035, y0 + Math.sin(b + 0.3) * k * 0.035], [x0 + Math.cos(b + 0.5) * k * 0.05, y0 + Math.sin(b + 0.5) * k * 0.05], k * 0.016, k * 0.002, 6); fillStroke(ctx, horn, INK, OUT(k) * 0.5); }
  }
  // wings over the legs: shoulder, elbow and wrist, four curving fingers, a membrane in panels
  // that sags between them, a leading-edge flap and a thumb claw
  for (const s of [-1, 1]) {
    const P = (x, y) => [s * k * x, k * y];
    const sh = P(0.1, -0.2), el = P(0.3, -0.1), wr = P(0.52, -0.46);
    const tips = [P(0.96, -0.6), P(1.0, -0.2), P(0.92, 0.2), P(0.68, 0.46)];
    const bends = [P(0.76, -0.6), P(0.8, -0.3), P(0.75, 0.0), P(0.6, 0.2)];
    const root = P(0.13, 0.26);
    // each panel: wrist -> finger i tip -> sag -> finger i+1 tip (last one back to the flank)
    const panels = [];
    for (let i = 0; i < tips.length; i++) {
      const a0 = tips[i], a1 = i + 1 < tips.length ? tips[i + 1] : root;
      const mid = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2];
      const sag = [mid[0] + (wr[0] - mid[0]) * (i + 1 < tips.length ? 0.22 : 0.15), mid[1] + (wr[1] - mid[1]) * (i + 1 < tips.length ? 0.22 : 0.15)];
      panels.push(() => {
        ctx.beginPath(); ctx.moveTo(...(i + 1 < tips.length ? wr : el));
        if (i + 1 >= tips.length) ctx.lineTo(...wr);
        ctx.quadraticCurveTo(...bends[i], ...a0);
        ctx.quadraticCurveTo(...sag, ...a1);
        if (i + 1 < tips.length) ctx.quadraticCurveTo(...bends[i + 1], ...wr); else ctx.lineTo(...el);
        ctx.closePath();
      });
    }
    const front = () => { ctx.beginPath(); ctx.moveTo(...sh); ctx.quadraticCurveTo(...P(0.3, -0.42), ...wr); ctx.lineTo(...el); ctx.closePath(); };
    const all = [...panels, front];
    shadowOn(ctx, k, 1.3); ctx.fillStyle = W; for (const f of all) { f(); ctx.fill(); } shadowOff(ctx);
    all.forEach((f, i) => {
      f(); const c = i === all.length - 1 ? mix(W, "#000000", 0.15) : W;
      const g = ctx.createRadialGradient(wr[0], wr[1], k * 0.05, wr[0], wr[1], k * 0.6);
      g.addColorStop(0, mix(c, "#000000", 0.35)); g.addColorStop(0.55, c); g.addColorStop(1, mix(c, "#ffffff", 0.18));
      ctx.fillStyle = g; ctx.fill();
      ctx.save(); f(); ctx.clip();
      ctx.strokeStyle = rgba(mix(W, "#000000", 0.55), 0.3); ctx.lineWidth = Math.max(0.5, k * 0.004);
      for (let j = 0; j < 5; j++) { const t = 0.25 + j * 0.15; const tg = tips[Math.min(i, tips.length - 1)]; ctx.beginPath(); ctx.moveTo(wr[0] + (tg[0] - wr[0]) * t, wr[1] + (tg[1] - wr[1]) * t); ctx.quadraticCurveTo(wr[0] + (tg[0] - wr[0]) * t + s * k * 0.06, wr[1] + (tg[1] - wr[1]) * t + k * 0.1, wr[0] + (tg[0] - wr[0]) * t + s * k * 0.02, wr[1] + (tg[1] - wr[1]) * t + k * 0.22); ctx.stroke(); }
      innerShade(ctx, f, k, 0.25, 3, 0.04);
      ctx.restore();
      f(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.9; ctx.stroke();
    });
    // the bones: tapered arm and finger bones with knuckles
    const bone = (p0, c, p1, w0, w1) => {
      const R = ribbon([[p0[0], p0[1], w0], [(p0[0] + 2 * c[0] + p1[0]) / 4, (p0[1] + 2 * c[1] + p1[1]) / 4, (w0 + w1) / 2], [p1[0], p1[1], w1]], 8);
      smooth(ctx, R.outline); ctx.fillStyle = lin(ctx, p0[0], p0[1], p1[0], p1[1], [[0, Sc], [1, mix(Sc, "#000000", 0.3)]]); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
    };
    bone(sh, [(sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2], el, k * 0.035, k * 0.026);
    bone(el, [(el[0] + wr[0]) / 2, (el[1] + wr[1]) / 2], wr, k * 0.026, k * 0.02);
    tips.forEach((t, i) => bone(wr, bends[i], t, k * 0.016, k * 0.005));
    for (const q of [el, wr]) { circle(ctx, q[0], q[1], k * 0.02); fillStroke(ctx, lit(ctx, q[0], q[1], k * 0.02, Sc, 0.4), INK, OUT(k) * 0.6); }
    taper(ctx, wr, P(0.56, -0.5), P(0.57, -0.55), P(0.54, -0.6), k * 0.022, k * 0.003, 8); fillStroke(ctx, horn, INK, OUT(k) * 0.6);
  }
  // tail with a spade
  shadowOn(ctx, k, 0.8); tp(); ctx.fillStyle = Sc; ctx.fill(); shadowOff(ctx);
  tp(); ctx.fillStyle = lit(ctx, 0, k * 0.6, k * 0.4, Sc, 0.2); ctx.fill();
  ctx.save(); tp(); ctx.clip(); scales(ctx, k, [-0.3, 0.35, 0.3, 1]); innerShade(ctx, tp, k, 0.45, 4, 0.04); ctx.restore();
  tp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  const tt = tail.S[tail.S.length - 1], tang = Math.atan2(tt.ty, tt.tx);
  ctx.save(); ctx.translate(tt.x, tt.y); ctx.rotate(tang - Math.PI / 2);
  ctx.beginPath(); ctx.moveTo(0, -k * 0.01); ctx.quadraticCurveTo(k * 0.06, k * 0.02, 0, k * 0.08); ctx.quadraticCurveTo(-k * 0.06, k * 0.02, 0, -k * 0.01); ctx.closePath(); fillStroke(ctx, lit(ctx, 0, k * 0.03, k * 0.06, W, 0.2), INK, OUT(k) * 0.8);
  ctx.restore();
  // body and neck
  shadowOn(ctx, k, 1); bp(); ctx.fillStyle = Sc; ctx.fill(); shadowOff(ctx);
  bp(); ctx.fillStyle = lit(ctx, -k * 0.05, -k * 0.1, k * 0.5, Sc, 0.25); ctx.fill();
  ctx.save(); bp(); ctx.clip();
  scales(ctx, k, [-0.3, -0.95, 0.3, 0.5]);
  ctx.lineCap = "round"; for (let i = 0; i < 4; i++) { smooth(ctx, body.S.map((s) => [s.x, s.y]), false); ctx.strokeStyle = rgba(mix(Sc, "#ffffff", 0.4), 0.07); ctx.lineWidth = k * (0.12 - i * 0.025); ctx.stroke(); }
  innerShade(ctx, bp, k, 0.55, 6, 0.09);
  ctx.restore();
  bp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // spines down the back
  for (let i = 40; i < body.S.length - 2; i += 6) { const s = body.S[i]; poly(ctx, [[s.x - s.nx * k * 0.018, s.y - s.ny * k * 0.018], [s.x + s.tx * k * 0.05, s.y + s.ty * k * 0.05], [s.x + s.nx * k * 0.018, s.y + s.ny * k * 0.018]]); fillStroke(ctx, lin(ctx, s.x, s.y, s.x + s.tx * k * 0.05, s.y + s.ty * k * 0.05, [[0, mix(horn, "#000000", 0.3)], [1, horn]]), INK, OUT(k) * 0.5); }
  for (let i = 0; i < tail.S.length - 3; i += 5) { const s = tail.S[i]; poly(ctx, [[s.x - s.nx * k * 0.012, s.y - s.ny * k * 0.012], [s.x + s.tx * k * 0.035, s.y + s.ty * k * 0.035], [s.x + s.nx * k * 0.012, s.y + s.ny * k * 0.012]]); fillStroke(ctx, horn, INK, OUT(k) * 0.5); }
  // head: horns sweeping back, brow ridges, eyes, nostrils
  const sk = body.S[33], br = body.S[22], tip = body.S[2];
  for (const s of [-1, 1]) {
    const x = sk.x + sk.nx * s * sk.w * 0.55, y = sk.y + sk.ny * s * sk.w * 0.55;
    taper(ctx, [x, y], [x + sk.nx * s * k * 0.035 + sk.tx * k * 0.06, y + sk.ny * s * k * 0.035 + sk.ty * k * 0.06], [x + sk.nx * s * k * 0.06 + sk.tx * k * 0.14, y + sk.ny * s * k * 0.06 + sk.ty * k * 0.14], [x + sk.nx * s * k * 0.05 + sk.tx * k * 0.25, y + sk.ny * s * k * 0.05 + sk.ty * k * 0.25], k * 0.034, k * 0.004, 12);
    ctx.fillStyle = lin(ctx, x, y, x + sk.tx * k * 0.22, y + sk.ty * k * 0.22, [[0, mix(horn, "#000000", 0.35)], [1, mix(horn, "#ffffff", 0.3)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke();
    const ex = br.x + br.nx * s * br.w * 0.72, ey = br.y + br.ny * s * br.w * 0.72;
    glow(ctx, ex, ey, k * 0.05, L.eyes, 0.8);
    ell(ctx, ex, ey, k * 0.02, k * 0.011, Math.atan2(br.ty, br.tx) + s * 0.3); ctx.fillStyle = L.eyes; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = OUT(k) * 0.6; ctx.stroke();
    ell(ctx, tip.x + tip.nx * s * k * 0.015, tip.y + tip.ny * s * k * 0.015, k * 0.008, k * 0.005); ctx.fillStyle = "#0c0806"; ctx.fill();
  }
}

// ================================================================== serpents from above

export function topSerpent(ctx, k, L, rng0) {
  const rng = mulberry32((rng0() * 1e9) | 0);
  const Sc = L.scales;
  // a coil from the tail (inside) outward, the head lifting off the outer loop
  const pts = [];
  const a0 = rand(rng, 0, TAU), n = 40;
  for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + t * TAU * 1.55, r = 0.14 + t * 0.48; pts.push([Math.cos(a) * r, Math.sin(a) * r + 0.06, 0.018 + Math.min(1, t * 1.6) * 0.085]); }
  const last = pts[n], prev = pts[n - 2];
  const dx = last[0] - prev[0], dy = last[1] - prev[1], d = Math.hypot(dx, dy);
  pts.push([last[0] + (dx / d) * 0.1, last[1] + (dy / d) * 0.1, 0.07], [last[0] + (dx / d) * 0.22, last[1] + (dy / d) * 0.22, 0.115], [last[0] + (dx / d) * 0.32, last[1] + (dy / d) * 0.32, 0.075], [last[0] + (dx / d) * 0.36, last[1] + (dy / d) * 0.36, 0.03]);
  const R = ribbon(pts.map(([x, y, w]) => [x * k, y * k, w * k]), 4);
  const p = () => smooth(ctx, R.outline);
  shadowOn(ctx, k, 1); p(); ctx.fillStyle = Sc; ctx.fill(); shadowOff(ctx);
  p(); ctx.fillStyle = lit(ctx, -k * 0.1, -k * 0.1, k * 0.8, Sc, 0.2); ctx.fill();
  ctx.save(); p(); ctx.clip();
  // scales follow the body; a pattern down the back
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = Math.max(0.5, k * 0.004);
  for (let i = 0; i < R.S.length; i += 1) { const s = R.S[i]; for (const o of [-0.6, 0, 0.6]) { const x = s.x + s.nx * s.w * o, y = s.y + s.ny * s.w * o; ctx.beginPath(); ctx.arc(x, y, s.w * 0.28, Math.atan2(s.ty, s.tx) - 1.2, Math.atan2(s.ty, s.tx) + 1.2); ctx.stroke(); } }
  if (L.pattern === "stripes") { ctx.fillStyle = "rgba(20,15,10,0.6)"; for (let i = 6; i < R.S.length - 8; i += 7) { const s = R.S[i]; ell(ctx, s.x, s.y, s.w * 1.05, k * 0.018, Math.atan2(s.ny, s.nx)); ctx.fill(); } }
  else if (L.pattern === "spots") { for (let i = 6; i < R.S.length - 8; i += 6) { const s = R.S[i]; ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.ty, s.tx)); poly(ctx, [[-s.w * 0.7, 0], [0, -s.w * 0.5], [s.w * 0.7, 0], [0, s.w * 0.5]]); ctx.fillStyle = "rgba(20,15,10,0.55)"; ctx.fill(); poly(ctx, [[-s.w * 0.35, 0], [0, -s.w * 0.25], [s.w * 0.35, 0], [0, s.w * 0.25]]); ctx.fillStyle = rgba(mix(Sc, "#ffffff", 0.4), 0.6); ctx.fill(); ctx.restore(); } }
  ctx.lineCap = "round"; smooth(ctx, R.S.map((s) => [s.x, s.y]), false); ctx.strokeStyle = rgba(mix(Sc, "#ffffff", 0.5), 0.18); ctx.lineWidth = k * 0.03; ctx.stroke();
  innerShade(ctx, p, k, 0.55, 6, 0.06);
  ctx.restore();
  p(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // head details
  const h = R.S[R.S.length - 6], tip = R.S[R.S.length - 1];
  for (const s of [-1, 1]) {
    const ex = h.x + h.nx * s * h.w * 0.75, ey = h.y + h.ny * s * h.w * 0.75;
    ell(ctx, ex, ey, k * 0.018, k * 0.012, Math.atan2(h.ty, h.tx)); ctx.fillStyle = L.eyes === "#4a7bb7" ? "#d0c030" : L.eyes; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.8)"; ctx.lineWidth = OUT(k) * 0.6; ctx.stroke();
    ell(ctx, ex, ey, k * 0.003, k * 0.01, Math.atan2(h.ty, h.tx)); ctx.fillStyle = "#0c0806"; ctx.fill();
  }
  const a = Math.atan2(tip.ty, tip.tx);
  ctx.strokeStyle = "#c0303a"; ctx.lineWidth = k * 0.01; ctx.lineCap = "round";
  const tx = tip.x + Math.cos(a) * k * 0.07, ty = tip.y + Math.sin(a) * k * 0.07;
  line(ctx, tip.x, tip.y, tx, ty); line(ctx, tx, ty, tx + Math.cos(a + 0.5) * k * 0.025, ty + Math.sin(a + 0.5) * k * 0.025); line(ctx, tx, ty, tx + Math.cos(a - 0.5) * k * 0.025, ty + Math.sin(a - 0.5) * k * 0.025);
}

// ================================================================== birds from above, wings spread

// A single feather from base to tip: tapered vane with a rounded tip, the shaft down the middle,
// lit on one side. `notch` narrows the outer half (the slotted "fingers" of an eagle's wingtip).
function plume(ctx, k, x0, y0, x1, y1, hw, col, { notch = 0, bend = 0, lightSide = -1, edge = 0.45 } = {}) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  ctx.save(); ctx.translate(x0, y0); ctx.rotate(a);
  const w2 = hw * (1 - notch);
  ctx.beginPath();
  ctx.moveTo(0, -hw * 0.55);
  ctx.bezierCurveTo(L * 0.3, -hw * 1.05 + bend * L, L * 0.55, -w2 + bend * L, L * 0.86, -w2 * 0.9 + bend * L * 1.2);
  ctx.quadraticCurveTo(L * 1.01, bend * L * 1.3, L * 0.86, w2 * 0.9 + bend * L * 1.2);
  ctx.bezierCurveTo(L * 0.55, w2 + bend * L, L * 0.3, hw * 1.05 + bend * L, 0, hw * 0.55);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -hw * lightSide, 0, hw * lightSide, [[0, mix(col, "#ffffff", 0.14)], [0.55, col], [1, mix(col, "#000000", 0.35)]]); ctx.fill();
  ctx.strokeStyle = `rgba(12,8,5,${edge})`; ctx.lineWidth = Math.max(0.5, k * 0.0045); ctx.stroke();
  ctx.strokeStyle = rgba(mix(col, "#ffffff", 0.45), 0.45); ctx.lineWidth = Math.max(0.5, k * 0.004);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * 0.5, bend * L * 0.9, L * 0.92, bend * L * 1.25); ctx.stroke();
  ctx.restore();
}

// An eagle soaring, seen from above: long broad wings bent forward at the wrist, splayed
// primaries at the tips, shingled coverts, a white head and tail, a yellow hooked beak.
export function topBird(ctx, k, L, rng0) {
  const rng = mulberry32((rng0() * 1e9) | 0);
  const F = L.feathers;
  const bald = F === "#6a4a2a" || F === "#2a2a2f" || F === "#3a2a1e";
  const cov = mix(F, "#a07850", bald ? 0.18 : 0.1);            // coverts, a touch warmer
  const flight = mix(F, "#000000", 0.42);                        // primaries and secondaries
  const white = "#f2efe8";
  const headCol = bald ? white : mix(F, "#ffffff", 0.15), tailCol = bald ? white : mix(F, "#000000", 0.2);
  const P = (s, x, y) => [s * k * x, k * y];

  // the whole silhouette casts one shadow
  // a long, broad "plank": leading edge bowed forward at the wrist, trailing edge nearly straight
  const wingOutline = (s) => [P(s, 0.06, -0.15), P(s, 0.2, -0.2), P(s, 0.34, -0.235), P(s, 0.46, -0.262), P(s, 0.56, -0.255), P(s, 0.63, -0.225), P(s, 0.665, -0.16), P(s, 0.67, -0.08), P(s, 0.655, 0.0), P(s, 0.62, 0.07), P(s, 0.56, 0.1), P(s, 0.46, 0.118), P(s, 0.34, 0.128), P(s, 0.22, 0.135), P(s, 0.12, 0.128), P(s, 0.07, 0.1)];
  shadowOn(ctx, k, 1.4);
  ctx.fillStyle = "rgba(0,0,0,0.01)";
  for (const s of [-1, 1]) { smooth(ctx, wingOutline(s)); ctx.fill(); }
  shadowOff(ctx);

  // tail: a white fan of broad feathers, slightly rounded
  shadowOn(ctx, k, 0.8);
  for (const i of [-5, 5, -4, 4, -3, 3, -2, 2, -1, 1, 0]) {
    const t = i / 5, a = Math.PI / 2 - t * 0.42;
    const x0 = t * k * 0.035, y0 = k * 0.18, len = k * (0.33 - Math.abs(t) * 0.03);
    plume(ctx, k, x0, y0, x0 + Math.cos(a) * len, y0 + Math.sin(a) * len, k * 0.055, mix(tailCol, i % 2 ? "#ffffff" : "#000000", 0.05), { lightSide: t < 0 ? -1 : 1, edge: 0.3 });
  }
  shadowOff(ctx);

  for (const s of [-1, 1]) {
    // the arm and hand of the wing
    const wo = wingOutline(s);
    const wp = () => smooth(ctx, wo);
    wp(); ctx.fillStyle = flight; ctx.fill();
    ctx.save(); wp(); ctx.clip();
    // secondaries: long flight feathers, their rounded tips making the trailing edge
    for (let i = 0; i < 11; i++) {
      const t = i / 10, x = 0.09 + t * 0.6;
      const yTip = 0.135 - t * 0.03 - (t > 0.8 ? (t - 0.8) * 0.5 : 0);
      plume(ctx, k, s * k * (x - 0.012), -k * 0.06, s * k * (x + 0.02 * t), k * (yTip + 0.015), k * 0.044, mix(flight, i % 2 ? "#ffffff" : "#000000", 0.025), { lightSide: -s, edge: 0.16 });
    }
    // greater coverts over the secondaries' bases
    for (let i = 0; i < 10; i++) {
      const t = i / 9, x = 0.1 + t * 0.56, y0 = -0.13 - Math.sin(t * Math.PI) * 0.02;
      plume(ctx, k, s * k * x, k * y0, s * k * (x + 0.012), k * (y0 + 0.15), k * 0.038, mix(cov, i % 2 ? "#ffffff" : "#000000", 0.03), { lightSide: -s, edge: 0.15 });
    }
    // median and lesser coverts: rows of small shingled feathers with pale fringes
    for (let r = 0; r < 4; r++) {
      const n = 14 - r;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), x = 0.09 + t * (0.55 - r * 0.04), y = -0.15 - Math.sin(t * Math.PI) * 0.05 - r * 0.026 + (r % 2) * 0.008;
        const rr = k * (0.034 - r * 0.005);
        const fx = s * k * (x + (r % 2) * 0.015), fy = k * y;
        ctx.beginPath(); ctx.ellipse(fx, fy, rr, rr * 1.35, 0, 0, TAU);
        ctx.fillStyle = lin(ctx, fx, fy - rr, fx, fy + rr * 1.3, [[0, mix(cov, "#000000", 0.15)], [0.7, cov], [1, mix(cov, "#ffffff", 0.22)]]); ctx.fill();
        ctx.beginPath(); ctx.ellipse(fx, fy, rr, rr * 1.35, 0, 0.25, Math.PI - 0.25); ctx.strokeStyle = rgba(mix(cov, "#ffffff", 0.45), 0.35); ctx.lineWidth = Math.max(0.5, k * 0.004); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(fx, fy + k * 0.003, rr, rr * 1.35, 0, 0.3, Math.PI - 0.3); ctx.strokeStyle = "rgba(10,6,4,0.2)"; ctx.stroke();
      }
    }
    // light along the leading edge of the arm, shade toward the trailing edge
    ctx.fillStyle = lin(ctx, 0, -k * 0.28, 0, k * 0.22, [[0, "rgba(255,240,220,0.12)"], [0.5, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.18)"]]); ctx.fillRect(-k, -k * 0.3, 2 * k, k * 0.55);
    innerShade(ctx, wp, k, 0.3, 4, 0.04);
    ctx.restore();
    wp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
    // primaries: seven long fingers splayed at the tip, slots between them
    for (let i = 6; i >= 0; i--) {
      const t = i / 6;
      const base = P(s, 0.58 + t * 0.05, -0.2 + t * 0.23);
      const ang = -0.16 + t * 0.85;
      const len = 0.3 + Math.sin(Math.min(1, (1 - t) * 1.4) * Math.PI * 0.9) * 0.07 - t * 0.07;
      shadowOn(ctx, k, 0.5);
      plume(ctx, k, base[0], base[1], base[0] + s * Math.cos(ang) * k * len, base[1] + Math.sin(ang) * k * len, k * 0.05, mix(flight, i % 2 ? "#ffffff" : "#000000", 0.06), { notch: 0.22, bend: s * 0.02, lightSide: -s, edge: 0.55 });
      shadowOff(ctx);
    }
    // primary coverts on the hand, fanning out over the bases of the fingers
    for (let i = 0; i < 7; i++) {
      const t = i / 6, bx = 0.5 + t * 0.07, by = -0.21 + t * 0.21, a = -0.2 + t * 0.7;
      plume(ctx, k, s * k * bx, k * by, s * k * (bx + Math.cos(a) * 0.19), k * (by + Math.sin(a) * 0.19), k * 0.04, mix(flight, cov, 0.3 - t * 0.2), { lightSide: -s, edge: 0.25 });
    }
    // alula: a little tuft at the wrist
    const wr = P(s, 0.5, -0.27);
    plume(ctx, k, wr[0], wr[1] + k * 0.01, wr[0] + s * k * 0.1, wr[1] + k * 0.0, k * 0.02, flight, { lightSide: -s, edge: 0.5 });
  }

  // body: shoulders, back with overlapping scapulars, rump
  const body = [[0, -k * 0.3], [k * 0.065, -k * 0.27], [k * 0.095, -k * 0.15], [k * 0.1, k * 0.0], [k * 0.08, k * 0.13], [k * 0.045, k * 0.22], [0, k * 0.24], [-k * 0.045, k * 0.22], [-k * 0.08, k * 0.13], [-k * 0.1, k * 0.0], [-k * 0.095, -k * 0.15], [-k * 0.065, -k * 0.27]];
  const bp = () => smooth(ctx, body);
  shadowOn(ctx, k, 0.6); bp(); ctx.fillStyle = F; ctx.fill(); shadowOff(ctx);
  bp(); ctx.fillStyle = lit(ctx, -k * 0.03, -k * 0.08, k * 0.22, F, 0.18); ctx.fill();
  ctx.save(); bp(); ctx.clip();
  for (let r = 0; r < 9; r++) for (let i = -2; i <= 2; i++) {
    const x = (i + (r % 2) * 0.5) * k * 0.042, y = -k * 0.25 + r * k * 0.055, rr = k * 0.028;
    ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 1.3, 0, 0, TAU); ctx.fillStyle = lin(ctx, x, y - rr, x, y + rr, [[0, mix(F, "#000000", 0.18)], [1, mix(F, "#ffffff", 0.12)]]); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 1.3, 0, 0.3, Math.PI - 0.3); ctx.strokeStyle = rgba(mix(F, "#ffffff", 0.4), 0.45); ctx.lineWidth = Math.max(0.5, k * 0.004); ctx.stroke();
  }
  innerShade(ctx, bp, k, 0.45, 4, 0.05);
  ctx.restore();
  bp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();

  // head: ragged where it meets the brown neck, feathered, with a heavy brow
  const head = [[0, -k * 0.42], [k * 0.05, -k * 0.405], [k * 0.07, -k * 0.36], [k * 0.068, -k * 0.3], [k * 0.075, -k * 0.25], [k * 0.04, -k * 0.27], [k * 0.02, -k * 0.24], [0, -k * 0.265], [-k * 0.02, -k * 0.24], [-k * 0.04, -k * 0.27], [-k * 0.075, -k * 0.25], [-k * 0.068, -k * 0.3], [-k * 0.07, -k * 0.36], [-k * 0.05, -k * 0.405]];
  const hp = () => smooth(ctx, head);
  shadowOn(ctx, k, 0.5); hp(); ctx.fillStyle = headCol; ctx.fill(); shadowOff(ctx);
  hp(); ctx.fillStyle = lit(ctx, -k * 0.02, -k * 0.37, k * 0.09, headCol, 0.2); ctx.fill();
  ctx.save(); hp(); ctx.clip();
  ctx.lineCap = "round"; for (let i = 0; i < 70; i++) { const x = rand(rng, -0.07, 0.07) * k, y = rand(rng, -0.42, -0.25) * k; ctx.strokeStyle = rng() < 0.5 ? "rgba(255,255,255,0.4)" : "rgba(90,80,70,0.25)"; ctx.lineWidth = Math.max(0.5, k * 0.004); line(ctx, x, y, x + x * 0.08, y + k * 0.02); }
  innerShade(ctx, hp, k, 0.35, 4, 0.03);
  ctx.restore();
  hp(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.9; ctx.stroke();
  for (const s of [-1, 1]) {
    // eye under a jutting brow
    const ex = s * k * 0.05, ey = -k * 0.375;
    spot(ctx, ex, ey - k * 0.006, k * 0.025, k * 0.012, "#000000", 0.35);
    ell(ctx, ex, ey, k * 0.013, k * 0.009, s * 0.5); ctx.fillStyle = "#e8c040"; ctx.fill(); ctx.strokeStyle = "rgba(10,6,4,0.8)"; ctx.lineWidth = OUT(k) * 0.5; ctx.stroke();
    circle(ctx, ex, ey, k * 0.005); ctx.fillStyle = "#0a0604"; ctx.fill();
  }
  // beak: yellow cere at the base, a ridge down the top, the hook darker at the tip
  ctx.beginPath(); ctx.moveTo(-k * 0.026, -k * 0.405); ctx.quadraticCurveTo(-k * 0.028, -k * 0.45, -k * 0.012, -k * 0.475); ctx.quadraticCurveTo(0, -k * 0.492, k * 0.012, -k * 0.475); ctx.quadraticCurveTo(k * 0.028, -k * 0.45, k * 0.026, -k * 0.405); ctx.closePath();
  ctx.fillStyle = lin(ctx, -k * 0.026, 0, k * 0.026, 0, [[0, mix(L.beak, "#ffffff", 0.35)], [0.5, L.beak], [1, mix(L.beak, "#000000", 0.3)]]); ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = lin(ctx, 0, -k * 0.45, 0, -k * 0.49, [[0, "rgba(0,0,0,0)"], [1, "rgba(60,40,10,0.55)"]]); ctx.fillRect(-k * 0.03, -k * 0.5, k * 0.06, k * 0.06); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.8; ctx.stroke();
  ctx.fillStyle = mix(L.beak, "#ffffff", 0.25); ctx.fillRect(-k * 0.026, -k * 0.415, k * 0.052, k * 0.014);
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = Math.max(0.5, k * 0.004); line(ctx, -k * 0.004, -k * 0.42, -k * 0.004, -k * 0.47);
  for (const s of [-1, 1]) { ell(ctx, s * k * 0.012, -k * 0.418, k * 0.005, k * 0.003, s * 0.4); ctx.fillStyle = "#2a1a08"; ctx.fill(); }
}

// ================================================================== spiders from above

export function topSpider(ctx, k, L, rng0) {
  const rng = mulberry32((rng0() * 1e9) | 0);
  const col = L.body, dark = mix(col, "#000000", 0.4), light = mix(col, "#ffffff", 0.25);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  // legs: four pairs, each with hip, femur, knee, tibia, foot
  const angles = [-1.0, -0.45, 0.25, 0.85];
  for (const s of [-1, 1]) angles.forEach((a0, i) => {
    const hip = [s * k * 0.08, -k * (0.24 - i * 0.045)];
    const dir = a0 + rand(rng, -0.08, 0.08);
    const knee = [hip[0] + s * Math.cos(dir) * k * 0.36, hip[1] + Math.sin(dir) * k * 0.36 - k * 0.06];
    const foot = [knee[0] + s * Math.cos(dir + (i < 2 ? -0.35 : 0.35)) * k * 0.42, knee[1] + Math.sin(dir + (i < 2 ? -0.35 : 0.35)) * k * 0.42 + (i < 2 ? -k * 0.02 : k * 0.04)];
    const seg = (p, q, w0, w1) => {
      const R = ribbon([[p[0], p[1], w0], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (w0 + w1) / 2 * 1.08], [q[0], q[1], w1]], 6);
      shadowOn(ctx, k, 0.5); smooth(ctx, R.outline); ctx.fillStyle = col; ctx.fill(); shadowOff(ctx);
      smooth(ctx, R.outline); ctx.fillStyle = lin(ctx, p[0], p[1] - w0, p[0], p[1] + w0, [[0, light], [1, dark]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k) * 0.7; ctx.stroke();
      ctx.strokeStyle = rgba(light, 0.5); ctx.lineWidth = Math.max(0.5, k * 0.003);
      for (let j = 1; j < 6; j++) { const t = j / 6, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; const nx = -(q[1] - p[1]), ny = q[0] - p[0], nd = Math.hypot(nx, ny) || 1; line(ctx, x + (nx / nd) * w0, y + (ny / nd) * w0, x + (nx / nd) * w0 * 2 + (q[0] - p[0]) * 0.03, y + (ny / nd) * w0 * 2 + (q[1] - p[1]) * 0.03); }
    };
    seg(hip, knee, k * 0.03, k * 0.024);
    seg(knee, foot, k * 0.02, k * 0.008);
    circle(ctx, knee[0], knee[1], k * 0.024); fillStroke(ctx, lit(ctx, knee[0] - k * 0.005, knee[1] - k * 0.005, k * 0.024, col, 0.4), INK, OUT(k) * 0.6);
  });
  // abdomen
  const ab = () => { ctx.beginPath(); ctx.ellipse(0, k * 0.27, k * 0.27, k * 0.36, 0, 0, TAU); };
  shadowOn(ctx, k, 1); ab(); ctx.fillStyle = col; ctx.fill(); shadowOff(ctx);
  ab(); ctx.fillStyle = lit(ctx, -k * 0.08, k * 0.12, k * 0.4, col, 0.3); ctx.fill();
  ctx.save(); ab(); ctx.clip();
  if (L.pattern === "spots" || L.pattern === "plain") { ctx.fillStyle = "#b02020"; poly(ctx, [[0, k * 0.08], [k * 0.07, k * 0.2], [0, k * 0.28], [k * 0.07, k * 0.4], [0, k * 0.52], [-k * 0.07, k * 0.4], [0, k * 0.28], [-k * 0.07, k * 0.2]]); if (L.pattern === "spots") ctx.fill(); }
  if (L.pattern === "stripes") { ctx.fillStyle = rgba(light, 0.55); for (let i = 0; i < 5; i++) { ell(ctx, 0, k * (0.05 + i * 0.1), k * (0.2 - Math.abs(i - 2) * 0.03), k * 0.025); ctx.fill(); } }
  for (let i = 0; i < 380; i++) { const a = rng() * TAU, r = Math.sqrt(rng()); const x = Math.cos(a) * k * 0.27 * r, y = k * 0.27 + Math.sin(a) * k * 0.36 * r; ctx.strokeStyle = rng() < 0.4 ? rgba(light, 0.3) : rgba(dark, 0.35); ctx.lineWidth = Math.max(0.5, k * 0.004); line(ctx, x, y, x + Math.cos(a) * k * 0.02, y + Math.sin(a) * k * 0.02); }
  spot(ctx, -k * 0.08, k * 0.12, k * 0.1, k * 0.06, "#ffffff", 0.25, -0.6);
  innerShade(ctx, ab, k, 0.5, 5, 0.07);
  ctx.restore();
  ab(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  // spinnerets
  ell(ctx, 0, k * 0.63, k * 0.025, k * 0.02); fillStroke(ctx, dark, INK, OUT(k) * 0.6);
  // cephalothorax with grooves, eyes, fangs
  const ce = () => { ctx.beginPath(); ctx.ellipse(0, -k * 0.2, k * 0.15, k * 0.16, 0, 0, TAU); };
  shadowOn(ctx, k, 0.6); ce(); ctx.fillStyle = col; ctx.fill(); shadowOff(ctx);
  ce(); ctx.fillStyle = lit(ctx, -k * 0.04, -k * 0.25, k * 0.17, shade(col, 0.05), 0.35); ctx.fill();
  ctx.save(); ce(); ctx.clip(); ctx.strokeStyle = rgba(dark, 0.6); ctx.lineWidth = k * 0.006; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; line(ctx, 0, -k * 0.18, Math.cos(a) * k * 0.15, -k * 0.2 + Math.sin(a) * k * 0.16); } innerShade(ctx, ce, k, 0.4, 4, 0.04); ctx.restore();
  ce(); ctx.strokeStyle = INK; ctx.lineWidth = OUT(k); ctx.stroke();
  for (const s of [-1, 1]) { taper(ctx, [s * k * 0.035, -k * 0.34], [s * k * 0.05, -k * 0.38], [s * k * 0.04, -k * 0.42], [s * k * 0.015, -k * 0.45], k * 0.04, k * 0.008, 8); fillStroke(ctx, lin(ctx, 0, -k * 0.34, 0, -k * 0.45, [[0, dark], [1, "#000000"]]), INK, OUT(k) * 0.6); }
  for (const [x, y, r] of [[-0.035, -0.32, 0.022], [0.035, -0.32, 0.022], [-0.075, -0.3, 0.014], [0.075, -0.3, 0.014], [-0.02, -0.285, 0.011], [0.02, -0.285, 0.011], [-0.1, -0.27, 0.01], [0.1, -0.27, 0.01]]) {
    glow(ctx, x * k, y * k, r * k * 2.4, L.eyes, 0.45); circle(ctx, x * k, y * k, r * k); ctx.fillStyle = lit(ctx, x * k - r * k * 0.3, y * k - r * k * 0.3, r * k, "#1a0a0a", 0.7); ctx.fill();
    circle(ctx, x * k - r * k * 0.35, y * k - r * k * 0.35, r * k * 0.3); ctx.fillStyle = rgba(mix(L.eyes, "#ffffff", 0.4), 0.9); ctx.fill();
  }
}
