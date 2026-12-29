// One party member as a steel shield. The rim fills with health from the point up.
import { esc } from "./ui.js";
import { bloodied } from "./model.js";
import { motifFor } from "./fx.js";
const PATH = "M10 12Q52 -1 94 12V56C94 84 72 99 52 110C32 99 10 84 10 56Z", INNER = "M20 20Q52 10 84 20V56C84 77 67 89 52 98C37 89 20 77 20 56Z";
const RIVETS = [[15.5, 16], [52, 9.5], [88.5, 16], [15, 55], [89, 55], [29, 92], [75, 92]];
// `shape` is an svg element with a {} where the line's looks go
const LINE = [[7, "#1a6bff", 0.28, 0], [2.2, "#3a93ff", 0.6, 0], [5.5, "#2f7dff", 0.3, 20], [5, "#4d9aff", 0.3, 9], ...[34, 28, 23, 19, 15.5, 12.5, 10, 7.5, 5.5, 3.5, 2].map((d, i) => [2.3, `rgb(${110 + i * 12},${185 + i * 6},255)`, 0.13 + i * 0.03, d])];
export const light = (shape) => `<g class="flow">${LINE.map(([w, c, o, d]) => shape.replace("{}", `fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linejoin="round" pathLength="100"${d ? ` stroke-dasharray="${d} ${50 - d}" style="--o:${d}px"` : ""}`)).join("")}</g>`;
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
export function shield(u, { turn, gm }) {
  const id = `s${u.id.replace(/[^a-z0-9]/gi, "")}`, f = u.maxHp ? Math.max(0, Math.min(1, u.hp / u.maxHp)) : 0, down = !u.hp, col = down || bloodied(u) ? "var(--bad)" : "var(--good)";
  const fx = [...u.conds.map((c) => c.n + (c.r ? ` (${c.r} rounds)` : "")), u.conc && `Concentrating: ${u.conc}`].filter(Boolean), glow = u.conds.length ? motifFor(u.conds[0].n)[1] : "";
  const label = `${u.name}: AC ${u.ac}, ${u.hp} of ${u.maxHp} HP${u.temp ? `, ${u.temp} temporary` : ""}${fx.length ? `. ${fx.join(", ")}` : ""}`;
  return `<button class="shield ${down ? "down" : ""} ${turn ? "turn" : ""}" data-id="${esc(u.id)}" title="${esc(label)}" aria-label="${esc(label)}" ${gm ? "" : 'tabindex="-1"'}><svg viewBox="0 0 104 136" aria-hidden="true">
   <defs><clipPath id="${id}a"><path d="${INNER}"/></clipPath><clipPath id="${id}h"><rect x="0" y="${(8 + 96 * (1 - f)).toFixed(1)}" width="104" height="110"/></clipPath></defs>
   ${glow ? `<path d="${PATH}" fill="none" stroke="${glow}" stroke-width="8" stroke-linejoin="round" opacity=".9"/>` : ""}
   ${turn ? light(`<path d="${PATH}" transform="translate(52 56) scale(1.075) translate(-52 -56)" {}/>`) : ""}
   <path d="${PATH}" fill="url(#steel)" stroke="#15181d" stroke-width="1.5"/><path d="${PATH}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1" transform="translate(1.6 1.6) scale(.969)"/>
   ${RIVETS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.7" fill="url(#rivet)" stroke="#15181d" stroke-width=".6"/>`).join("")}
   <path d="${INNER}" fill="var(--ground)" stroke="#0d0f13" stroke-width="7.5"/>
   ${u.img ? `<image href="${esc(u.img)}" x="19" y="13" width="66" height="78" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}a)"/>` : ""}
   <path d="${INNER}" fill="none" stroke="${col}" stroke-width="5" clip-path="url(#${id}h)"/>
   ${down ? `<path d="M50 14L42 36L56 50L45 70L54 96" fill="none" stroke="#0d0f13" stroke-width="3.5"/>` : ""}
   <text x="52" y="93" class="n">${down ? "Down" : u.hp}${u.temp ? `<tspan fill="#8cc8ff"> +${u.temp}</tspan>` : ""}</text>
   <path d="M2 5Q17 0 32 5V19C32 28 25 33 17 37C9 33 2 28 2 19Z" fill="url(#steel)" stroke="#15181d" stroke-width="1.5"/><path d="M5 8Q17 4 29 8V19C29 26 23 30 17 33.5C11 30 5 26 5 19Z" fill="var(--ground)"/><text x="17" y="24" class="b ac">${u.ac}</text>
   ${fx.length ? `<circle cx="88" cy="24" r="10" fill="var(--pri)" stroke="#15181d" stroke-width="1.5"/><text x="88" y="29" class="b">${fx.length}</text>` : ""}
   <rect x="5" y="111" width="94" height="22" rx="4" fill="url(#steel)" stroke="#15181d" stroke-width="1.5"/><circle cx="11" cy="122" r="2" fill="url(#rivet)"/><circle cx="93" cy="122" r="2" fill="url(#rivet)"/><text x="52" y="127" class="t">${esc(cut(u.name, 11))}</text></svg></button>`;
}
export const SHIELD_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--st1)"/><stop offset=".45" stop-color="var(--st2)"/><stop offset=".55" stop-color="var(--st3)"/><stop offset="1" stop-color="var(--st2)"/></linearGradient><radialGradient id="rivet" cx=".35" cy=".3"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".45" stop-color="#9aa3b1"/><stop offset="1" stop-color="#3a404b"/></radialGradient></defs></svg>`;
