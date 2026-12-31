// One party member as a shield, in the shape the theme gives it (skins.js). The rim fills with health from the point up.
import { esc } from "./ui.js";
import { bloodied, offSheet, dsDone } from "./model.js";
import { motifFor } from "./fx.js";
import { skin } from "./skins.js";
// The turn light: the same colours, two heads and speed as the ring on tokens.
// `shape` is an svg element with a {} where the line's looks go
export const light = (shape, id) => {
  const [deep, line, h1, h2, from, to] = skin(id).line, at = (k) => `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * k)).join()})`;
  const L = [[7, deep, 0.28, 0], [2.2, line, 0.6, 0], [5.5, h1, 0.3, 20], [5, h2, 0.3, 9], ...[34, 28, 23, 19, 15.5, 12.5, 10, 7.5, 5.5, 3.5, 2].map((d, i) => [2.3, at(i / 10), 0.13 + i * 0.03, d])];
  return `<g class="flow">${L.map(([w, c, o, d]) => shape.replace("{}", `fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linejoin="round" pathLength="100"${d ? ` stroke-dasharray="${d} ${50 - d}" style="--o:${d}px"` : ""}`)).join("")}</g>`;
};
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
// Death saves over the picture: made on the left, failed on the right
const saveDots = (ds) => { const dot = (x, y, on, col) => `<circle cx="${x}" cy="${y}" r="6" fill="${on ? col : "#0d0f13"}" fill-opacity="${on ? 1 : 0.75}" stroke="${col}" stroke-width="2"/>`; return `<g class="dsaves">${[0, 1, 2].map((n) => dot(31, 36 + n * 17, n < (ds?.s || 0), "#4fc985") + dot(73, 36 + n * 17, n < (ds?.f || 0), "#ff5a44")).join("")}</g>`; };
export function shield(u, { turn, gm, theme, i = 0, saves = false, sheet = false }) {
  const id = `s${u.id.replace(/[^a-z0-9]/gi, "")}`, f = u.maxHp ? Math.max(0, Math.min(1, u.hp / u.maxHp)) : 0, down = !u.hp, col = down || bloodied(u) ? "var(--bad)" : "var(--good)";
  const fx = [...u.conds.map((c) => c.n + (c.r ? ` (${c.r} rounds)` : "")), u.conc && `Concentrating: ${u.conc}`].filter(Boolean), glow = u.conds.length ? motifFor(u.conds[0].n)[1] : "";
  const label = `${u.name}: AC ${u.ac}, ${u.hp} of ${u.maxHp} HP${u.temp ? `, ${u.temp} temporary` : ""}${fx.length ? `. ${fx.join(", ")}` : ""}${down && saves ? `. Death saves: ${u.ds?.s || 0} made, ${u.ds?.f || 0} failed` : ""}${sheet && offSheet(u) ? `. D&D Beyond says ${u.sheetHp.hp} HP` : ""}`;
  const k = skin(theme), rim = (at) => `<path d="${k.rim}" ${at}/>`;
  return `<button class="shield ${down ? "down" : ""} ${turn ? "turn" : ""}" data-id="${esc(u.id)}" title="${esc(label)}" aria-label="${esc(label)}" ${gm ? "" : 'tabindex="-1"'}><svg viewBox="0 0 104 136" aria-hidden="true">
   <defs><clipPath id="${id}a"><path d="${k.inner}"/></clipPath><clipPath id="${id}h"><rect x="0" y="${(8 + 96 * (1 - f)).toFixed(1)}" width="104" height="110"/></clipPath></defs>
   ${glow ? rim(`fill="none" stroke="${glow}" stroke-width="8" stroke-linejoin="round" opacity=".9"`) : ""}
   ${k.back}${turn ? light(`<path d="${k.rim}" transform="translate(52 56) scale(${k.grow || 1.075}) translate(-52 -56)" {}/>`, theme) : ""}
   ${rim('fill="url(#steel)" stroke="#15181d" stroke-width="1.5"')}${k === skin("steel") ? "" : rim('fill="url(#shade)"')}${typeof k.front === "function" ? k.front(i) : k.front}
   <path d="${k.inner}" fill="var(--ground)" stroke="#0d0f13" stroke-width="7.5"/>
   ${u.img ? `<image href="${esc(u.img)}" x="15" y="13" width="74" height="86" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}a)"/>` : ""}
   <path d="${k.inner}" fill="none" stroke="${col}" stroke-width="5" clip-path="url(#${id}h)"/>
   ${down ? `<path d="M50 18L42 38L56 50L45 70L54 94" fill="none" stroke="#0d0f13" stroke-width="3.5"/>` : ""}${k.over}${down && saves ? saveDots(u.ds) : ""}
   ${sheet && offSheet(u) ? `<g class="off"><rect x="31" y="17" width="60" height="17" rx="4" fill="#ffc94d" stroke="#15181d" stroke-width="1.5"/><text x="61" y="30">Sheet ${u.sheetHp.hp}</text></g>` : ""}
   <text x="52" y="${k.n}" class="n">${down ? (saves && dsDone(u.ds)) || "Down" : u.hp}${u.temp ? `<tspan fill="#8cc8ff"> +${u.temp}</tspan>` : ""}</text>
   ${k.ac.svg}<text x="${k.ac.x}" y="${k.ac.y}" class="b ac" style="${k.ac.ink ? `fill:${k.ac.ink};` : ""}${k.ac.edge ? `paint-order:stroke;stroke:${k.ac.edge};stroke-width:3px` : ""}">${u.ac}</text>
   ${fx.length ? `<circle cx="${k.cond[0]}" cy="${k.cond[1]}" r="10" fill="var(--pri)" stroke="#15181d" stroke-width="1.5"/><text x="${k.cond[0]}" y="${k.cond[1] + 5}" class="b">${fx.length}</text>` : ""}
   ${k.plate}<text x="52" y="127" class="t" style="${k.ink ? `fill:${k.ink};` : ""}${k.edge ? `paint-order:stroke;stroke:${k.edge};stroke-width:3px` : ""}">${esc(cut(u.name, 11))}</text></svg></button>`;
}
export const shieldDefs = (theme) => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${skin(theme).defs}</defs></svg>`;
