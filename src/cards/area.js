// Spell areas: reading "a 20-foot-radius Sphere" out of a text, and working out who is
// standing in one on the map. Pure, no Owlbear.
export const SPELL_KEY = "com.runemaster888-hue.spell-effects/spell"; // on shapes drawn by Spell Effects

const N = "(\\d+)[- ](?:foot|feet|ft\\.?)";
const FORMS = [
  [new RegExp(`${N}[- ]long,? (?:and )?${N}[- ]wide,? line`, "i"), (m) => ({ shape: "line", size: +m[1], width: +m[2] })],
  [new RegExp(`${N}[- ]wide,? (?:and )?${N}[- ]long,? line`, "i"), (m) => ({ shape: "line", size: +m[2], width: +m[1] })],
  [new RegExp(`\\bline\\b[^.]{0,40}?${N} long(?:,? and| by|,)? ${N} wide`, "i"), (m) => ({ shape: "line", size: +m[1], width: +m[2] })],
  [new RegExp(`${N}[- ]line\\b(?: that is ${N} wide)?`, "i"), (m) => ({ shape: "line", size: +m[1], width: +m[2] || 5 })],
  [new RegExp(`\\bwall\\b[^.]{0,60}?(?:up to )?${N}[- ]long`, "i"), (m) => ({ shape: "line", size: +m[1], width: 5 })],
  [new RegExp(`${N}[- ]cone`, "i"), (m) => ({ shape: "cone", size: +m[1] })],
  [new RegExp(`${N}(?:[- ]radius)?[- ]emanation`, "i"), (m) => ({ shape: "aura", size: +m[1] })],
  [new RegExp(`${N}[- ]radius(?:,? ${N}[- ](?:high|tall))?,? (?:sphere|cylinder|circle)`, "i"), (m) => ({ shape: "circle", size: +m[1] })],
  [new RegExp(`\\bcylinder\\b[^.]{0,40}?${N}[- ]radius`, "i"), (m) => ({ shape: "circle", size: +m[1] })],
  [new RegExp(`${N}[- ](?:cube|square)\\b`, "i"), (m) => ({ shape: "square", size: +m[1] })],
];
// What the text says about light, limits and tiny objects isn't where the spell lands
const NOT_AREA = /(?:no larger than|must fit in|contained within|light in|dim light|bright light|destroys?) (?:an? )?$/i;

export function areaIn(text) {
  const s = String(text || "").replace(/\s*\[Area of Effect\]\|[^|]*\|\w+/g, "");
  let best = null;
  for (const [re, make] of FORMS) {
    const all = new RegExp(re.source, "gi");
    for (let m; (m = all.exec(s)); ) {
      if (NOT_AREA.test(s.slice(Math.max(0, m.index - 40), m.index))) continue;
      if (!best || m.index < best.at) best = { at: m.index, a: make(m) };
      break;
    }
  }
  if (!best || !(best.a.size >= 5) || best.a.size > 300) return null;
  // who it picks: "each enemy", "of your choice" (then only the other side is ticked at first)
  const side = /\beach enemy\b|\bany enemy\b/i.test(s) || /creatures? of (?:your|the [\w-]+[’']s|its) choice/i.test(s) ? "foes" : "all";
  return { ...best.a, side };
}

// ------------------------------------------------------------ who is inside

// A token's middle and size on the map
export function box(item, dpi) {
  const k = dpi / item.grid.dpi, w = item.image.width * k * Math.abs(item.scale.x), h = item.image.height * k * Math.abs(item.scale.y);
  const dx = (item.image.width / 2 - item.grid.offset.x) * k * item.scale.x, dy = (item.image.height / 2 - item.grid.offset.y) * k * item.scale.y, r = ((item.rotation || 0) * Math.PI) / 180;
  return { w, h, x: item.position.x + dx * Math.cos(r) - dy * Math.sin(r), y: item.position.y + dx * Math.sin(r) + dy * Math.cos(r) };
}
export const isArea = (item) => !!item?.metadata?.[SPELL_KEY] && (item.type === "SHAPE" || item.type === "CURVE");

export function contains(area, x, y) {
  const r = (-(area.rotation || 0) * Math.PI) / 180, dx = x - area.position.x, dy = y - area.position.y;
  const px = (dx * Math.cos(r) - dy * Math.sin(r)) / (area.scale?.x || 1), py = (dx * Math.sin(r) + dy * Math.cos(r)) / (area.scale?.y || 1);
  if (area.type === "SHAPE") {
    if (area.shapeType === "CIRCLE") return Math.hypot(px / (area.width / 2), py / (area.height / 2)) <= 1;
    return px >= 0 && py >= 0 && px <= area.width && py <= area.height;
  }
  let inside = false;
  const p = area.points || [];
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i].y > py !== p[j].y > py && px < ((p[j].x - p[i].x) * (py - p[i].y)) / (p[j].y - p[i].y) + p[i].x) inside = !inside;
  return inside;
}
// A creature is caught when the area covers at least half of one of its squares, as the rules
// have it, or with rule "touch" as soon as any of it is covered.
const STEPS = 10;
export function caught(area, item, dpi, rule = "half") {
  const b = box(item, dpi), nx = Math.max(1, Math.round(b.w / dpi)), ny = Math.max(1, Math.round(b.h / dpi)), cw = b.w / nx, ch = b.h / ny;
  for (let cx = 0; cx < nx; cx++) for (let cy = 0; cy < ny; cy++) {
    let n = 0;
    for (let i = 0; i < STEPS; i++) for (let j = 0; j < STEPS; j++) if (contains(area, b.x - b.w / 2 + (cx + (i + 0.5) / STEPS) * cw, b.y - b.h / 2 + (cy + (j + 0.5) / STEPS) * ch)) n++;
    if (rule === "touch" ? n > 0 : n >= (STEPS * STEPS) / 2) return true;
  }
  return false;
}
export const inside = (area, tokens, dpi, rule) => tokens.filter((t) => caught(area, t, dpi, rule)).map((t) => t.id);

// Feet between two tokens, square to square (next to each other is 5)
export function feetBetween(a, b, dpi) {
  const p = box(a, dpi), q = box(b, dpi), gap = (c, s) => Math.max(0, Math.abs(p[c] - q[c]) - (Math.max(dpi, p[s]) + Math.max(dpi, q[s])) / 2) / dpi;
  return Math.round(Math.max(gap("x", "w"), gap("y", "h"))) * 5 + 5;
}

// ------------------------------------------------------------ how long it stays

export const AREA_KEY = "io.github.runemaster888-hue.battle-cards/area"; // { by, spell, conc, sv, t0 }
// t0 is the round and place in the order when it was first seen in a fight. Counts down as that
// place comes round again. Returns rounds left, or null when it has no limit.
export function roundsLeft(item, battle) {
  const n = item.metadata[SPELL_KEY]?.rounds, t0 = item.metadata[AREA_KEY]?.t0;
  if (!(n > 0)) return null;
  if (!t0 || !battle?.on) return n;
  const gone = (battle.round || 1) - t0.round - ((battle.pos ?? -99) > (t0.pos ?? -99) ? 1 : 0);
  return Math.max(0, n - Math.max(0, gone));
}
