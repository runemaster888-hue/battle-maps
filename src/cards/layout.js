// Where every window goes. Everything stays inside a frame that leaves Owlbear's own bars clear
// on all four edges; inside it, windows avoid each other when the screen has room.
export const DEFAULT_INSET = { t: 68, r: 68, b: 80, l: 68 };
export const BOSS_H = 74, NEXT = { w: 88, h: 122, round: 74 }, NEXT_SIZES = { S: 1, M: 1.25, L: 1.6 }, CELL = { w: 104, h: 136 }, GAP = 8, TRACKER_W = 404;
export const SIZES = { S: 1, M: 1.3, L: 1.7 };
const MIN_H = 370, MIN_W = 420;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function cleanInset(i, vw = 1e4, vh = 1e4) {
  const n = (v, d, max) => clamp(Math.round(Number.isFinite(+v) && v != null && v !== "" ? +v : d), 0, max), D = DEFAULT_INSET, x = Math.floor(vw * 0.3), y = Math.floor(vh * 0.3);
  return { t: n(i?.t, D.t, y), r: n(i?.r, D.r, x), b: n(i?.b, D.b, y), l: n(i?.l, D.l, x) };
}
export function layout({ vw, vh, inset, party = 0, side = "LEFT", size = "S", bosses = 0, next = 0, nextSize = "M", tracker = false, compact = false, roll = null }) {
  const i = cleanInset(inset, vw, vh), F = { x: i.l, y: i.t, w: vw - i.l - i.r, h: vh - i.t - i.b }, out = { frame: F }, k = SIZES[size] || 1;
  let A = { ...F };
  if (party) {
    const flat = side === "TOP" || side === "BOTTOM";
    const s = flat ? Math.min(k, F.w / party / CELL.w, (F.h * 0.45) / CELL.h) : Math.min(k, F.h / party / CELL.h, (F.w * 0.3) / CELL.w);
    const w = Math.floor((flat ? party : 1) * CELL.w * s), h = Math.floor((flat ? 1 : party) * CELL.h * s);
    out.party = { w, h, x: Math.round(side === "LEFT" ? F.x : side === "RIGHT" ? F.x + F.w - w : F.x + (F.w - w) / 2), y: Math.round(side === "TOP" ? F.y : side === "BOTTOM" ? F.y + F.h - h : F.y + (F.h - h) / 2) };
    if (flat) { A.h -= h + GAP; if (side === "TOP") A.y += h + GAP; } else { A.w -= w + GAP; if (side === "LEFT") A.x += w + GAP; }
  }
  let B = { ...A };
  if (next) { // shrinks before it squeezes the tracker and card
    const spare = (A.h - MIN_H - GAP - (bosses ? bosses * BOSS_H + GAP : 0)) / NEXT.h, k2 = Math.min(NEXT_SIZES[nextSize] || 1.25, Math.max(0.85, spare)), n = Math.max(1, Math.min(next, Math.floor((B.w / k2 - NEXT.round) / NEXT.w))), w = Math.min(B.w, (NEXT.round + n * NEXT.w) * k2), h = NEXT.h * k2;
    out.next = { w, h, x: B.x + (B.w - w) / 2, y: B.y }; B.y += h + GAP; B.h -= h + GAP;
  }
  if (bosses) {
    const w = Math.min(640, A.w), h = bosses * BOSS_H;
    out.boss = { w, h, x: Math.round(A.x + (A.w - w) / 2), y: B.y };
    B.y += h + GAP; B.h -= h + GAP;
  }
  // On a short or narrow screen the tracker and card may go over our own bars, never over Owlbear's
  const H = { ...(B.h >= MIN_H ? B : A.h >= MIN_H ? A : { ...A, y: F.y, h: F.h }) };
  if (H.w < MIN_W) { H.x = F.x; H.w = F.w; }
  out.tracker = { x: H.x, y: H.y, w: Math.min(TRACKER_W, H.w), h: Math.min(760, H.h) };
  const room = H.w - (tracker ? out.tracker.w + GAP : 0), want = compact ? 430 : 920, w = Math.min(want, room >= MIN_W ? room : H.w);
  out.card = { x: H.x + H.w - w, y: H.y, w, h: Math.min(960, H.h) };
  if (roll) { // over everything else of ours, still inside the frame
    const s = Math.min(roll.k, F.w / roll.w, F.h / roll.h), w = Math.floor(roll.w * s), h = Math.floor(roll.h * s);
    const X = { LEFT: F.x, MIDDLE: F.x + (F.w - w) / 2, RIGHT: F.x + F.w - w }, Y = { TOP: F.y, MIDDLE: F.y + (F.h - h) / 2, BOTTOM: F.y + F.h - h };
    if (roll.spot !== "AUTO") { const [v, a = "MIDDLE"] = roll.spot === "MIDDLE" ? ["MIDDLE"] : roll.spot.split("_"); out.roll = { w, h, x: X[a], y: Y[v] }; }
    else { // wherever it covers least, and the window that rolled last of all
      const head = (r) => r && { ...r, h: 110 }; // tabs, Next turn and the top rows matter most
      const busy = [...["party", "next", "boss"].map((k) => [out[k], 3]), [roll.tracker && head(out.tracker), 3], [roll.card && head(out.card), 3], [roll.tracker && out.tracker, roll.from === "tracker" ? 4 : 1], [roll.card && out.card, roll.from === "card" ? 4 : 1]].filter(([r]) => r);
      const over = (x, y) => busy.reduce((n, [r, k]) => n + k * Math.max(0, Math.min(x + w, r.x + r.w) - Math.max(x, r.x)) * Math.max(0, Math.min(y + h, r.y + r.h) - Math.max(y, r.y)), 0);
      const xs = [X.RIGHT, X.LEFT, X.MIDDLE, ...busy.flatMap(([r]) => [r.x, r.x + r.w - w, r.x + r.w + GAP, r.x - w - GAP])].filter((x) => x >= F.x && x + w <= F.x + F.w), ys = [Y.BOTTOM, Y.TOP, Y.MIDDLE, ...busy.flatMap(([r]) => [r.y + r.h + GAP, r.y - h - GAP, r.y + r.h - h])].filter((y) => y >= F.y && y + h <= F.y + F.h);
      let best = null; for (const y of ys) for (const x of xs) { const c = over(x, y); if (!best || c < best.c - 1) best = { c, x, y }; }
      out.roll = { w, h, x: best.x, y: best.y };
    }
  }
  for (const r of Object.values(out)) for (const p of ["x", "y", "w", "h"]) r[p] = Math.round(r[p]);
  return out;
}
