// The themes. Each has its own party frame, turn-order flag, badge and turn light; panels, colours
// and lettering are in public/cards/themes.css, the materials come from tools/make_card_themes.py.
const flip = (d) => `<g transform="translate(104 0) scale(-1 1)">${d}</g>`, both = (d) => d + flip(d);
const P = (d, at) => `<path d="${d}" ${at}/>`;
const tile = (name, w, h) => `<pattern id="steel" patternUnits="userSpaceOnUse" width="${w}" height="${h}"><image href="themes/${name}.webp" width="${w}" height="${h}" preserveAspectRatio="none"/></pattern><linearGradient id="shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>`;
const grad = (id, stops, at = 'x1="0" y1="0" x2="1" y2="1"') => `<linearGradient id="${id}" ${at}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const ring = (cx, cy, r, wob, n) => { let d = ""; for (let i = 0; i <= 72; i++) { const a = (i / 72) * 2 * Math.PI, k = r + wob * Math.sin(a * n) + wob * 0.6 * Math.sin(a * (n * 2 + 3) + 1); d += `${i ? "L" : "M"}${(cx + k * Math.cos(a)).toFixed(1)} ${(cy + k * Math.sin(a)).toFixed(1)}`; } return `${d}Z`; };
const LEAF = "M0 0C3 -7 12 -9 19 -3C14 5 5 6 0 0Z", leaf = (x, y, r, s, c) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${P(LEAF, `fill="url(#${c})" stroke="#17240d" stroke-width=".9"`)}${P("M1 0Q9 -3 17 -3", 'fill="none" stroke="#17240d" stroke-opacity=".6" stroke-width=".7"')}</g>`;
const bell = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})">${P("M0 0C-4 2 -4 8 -5.5 11Q-3 9.5 -1.7 11.5Q0 9.5 1.7 11.5Q3 9.5 5.5 11C4 8 4 2 0 0Z", 'fill="url(#bell)" stroke="#4c1f45" stroke-width=".7"')}</g>`;
const rivets = (l, r) => l.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#rivet)" stroke="#15181d" stroke-width=".6"/>`).join("");

// ---- the dragon's hoard: a cut gem per party member, held in a claw
const GEM = [[37, 4], [67, 4], [85, 15], [94, 36], [92, 61], [81, 83], [65, 97], [39, 97], [23, 83], [12, 61], [10, 36], [19, 15]].map(([x, y]) => [x, 8 + (y - 4) * 0.957]), poly = (l) => `M${l.map((q) => q.map((v) => +v.toFixed(1)).join(" ")).join("L")}Z`;
const TABLE = GEM.map(([x, y]) => [52 + (x - 52) * 0.745, 52.5 + (y - 52.5) * 0.745]);
const GEMS = [[38, 98, 224], [22, 158, 92], [142, 70, 214], [232, 150, 24], [214, 30, 66], [24, 172, 190], [232, 92, 160], [170, 190, 214]];
// Every facet is lit by the way it faces, light from the top left, with a few that catch it
function facets(i) {
  const base = GEMS[i % GEMS.length], n = GEM.length, mix = (k) => `rgb(${base.map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))).join()})`;
  const face = (l, extra) => { const x = l.reduce((a, q) => a + q[0], 0) / l.length - 52, y = l.reduce((a, q) => a + q[1], 0) / l.length - 52.5, d = Math.hypot(x, y) || 1; return `<path d="${poly(l)}" fill="${mix(Math.max(-0.68, Math.min(0.8, (-0.55 * x - 0.83 * y) / d * 0.5 + extra)))}" stroke="#fff" stroke-opacity=".22" stroke-width=".5" stroke-linejoin="round"/>`; };
  let out = "";
  GEM.forEach((a, k) => {
    const b = GEM[(k + 1) % n], c = TABLE[k], d = TABLE[(k + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], e = [(m[0] + q[0]) / 2, (m[1] + q[1]) / 2];
    out += face([a, m, e], 0.16) + face([m, b, e], -0.12) + face([a, e, c], -0.2) + face([b, d, e], 0.1) + face([c, e, d], k % 3 === 1 ? 0.42 : 0.02);
  });
  return out;
}
// A finger or talon: a smooth tube through [x, y, half-width] points
function limb(pts) {
  const P4 = [pts[0], ...pts, pts[pts.length - 1]], c = [];
  for (let i = 1; i < P4.length - 2; i++) for (let t = 0; t < 1; t += 0.125) c.push([0, 1, 2].map((k) => { const [a, b, d, e] = [P4[i - 1][k], P4[i][k], P4[i + 1][k], P4[i + 2][k]]; return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3); }));
  c.push(pts[pts.length - 1]);
  const side = (s) => c.map((q, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = Math.max(0, q[2]); return [q[0] - s * (b[1] - a[1]) / l * w, q[1] + s * (b[0] - a[0]) / l * w]; });
  return { d: poly([...side(1), ...side(-1).reverse()]), l: side(1), r: side(-1), c };
}
function finger(bones, talon) {
  const f = limb(bones), t = limb(talon), line = (l) => `M${l.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}`;
  // broad belly scales across the finger
  let bands = ""; for (let i = 3; i < f.c.length - 1; i += 3) { const a = f.l[i], b = f.r[i], m = f.c[Math.min(f.c.length - 1, i + 2)]; bands += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${m[0].toFixed(1)} ${m[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`; }
  return P(t.d, 'fill="url(#horn)" stroke="#2a1510" stroke-width="1.3" stroke-linejoin="round"') + P(line(t.c.slice(0, -3).map((q) => [q[0] - 0.8, q[1]])), 'fill="none" stroke="#fffbe8" stroke-opacity=".75" stroke-width=".9" stroke-linecap="round"')
    + P(f.d, 'fill="url(#steel)" stroke="#170507" stroke-width="1.6" stroke-linejoin="round"') + P(bands, 'fill="none" stroke="#1c0509" stroke-opacity=".75" stroke-width="1.1"') + P(line(f.c.slice(1, -1).map((q) => [q[0] - q[2] * 0.35, q[1] - q[2] * 0.2])), 'fill="none" stroke="#ffb27a" stroke-opacity=".38" stroke-width="1.5" stroke-linecap="round"');
}
// The hand is behind the gem, so there are two layers: the palm and the backs of the fingers, in
// the stone's shadow, and the fingertips that fold over its edge, each with a shadow on the stone.
const behind = (pts) => { const { d } = limb(pts); return P(d, 'fill="url(#steel)" stroke="#170507" stroke-width="1.6" stroke-linejoin="round"') + P(d, 'fill="#120306" fill-opacity=".42"'); };
const HAND = behind([[52, 90, 17], [52, 104, 16], [55, 118, 13], [57, 131, 14]]) + behind([[46, 104, 9], [27, 99, 9], [12, 87, 7.5], [7, 72, 6]]) + behind([[58, 108, 7], [74, 101, 6.2], [89, 90, 6.8], [93.5, 78, 5.2]]) + behind([[80, 60, 6], [92, 48, 6], [97, 37, 5.4]]) + behind([[62, 20, 6], [65, 4, 5.4]]);
const tip = (joint, talon) => `<path d="${limb(talon).d}" fill="#000" fill-opacity=".38" transform="translate(1.6 3)"/><path d="${limb(joint).d}" fill="#000" fill-opacity=".3" transform="translate(1.2 2.4)"/>${finger(joint, talon)}`;
const CLAW = tip([[66.5, 1.4, 2.6], [66, 3.6, 5.5], [64.5, 9, 5.8], [62.5, 14.5, 4.2]], [[63, 13, 3.9], [61, 20, 3.2], [57.5, 25.5, 1.9], [52, 29, 0.2]])
  + tip([[99.6, 35.6, 2.8], [97.6, 36, 5.6], [91.5, 38, 6], [86, 40, 4.4]], [[87.5, 39.5, 4.1], [81, 41, 3.4], [75.5, 44, 2], [70.5, 49, 0.2]])
  + tip([[95.5, 79, 2.8], [93.4, 78, 5.8], [87, 75.5, 6.2], [80.5, 74, 4.6]], [[82, 74.3, 4.2], [75.5, 73, 3.4], [69.5, 73.8, 2], [63.5, 77.5, 0.2]])
  + tip([[3.6, 74, 3.2], [6, 73, 6.6], [12.8, 69.5, 7.2], [19.8, 66, 5.4]], [[18.2, 66.8, 5], [25.5, 63, 4.1], [31.5, 62.3, 2.4], [37.5, 65.5, 0.2]]);

export const SKINS = {
  steel: {
    name: "Steel",
    defs: `<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--st1)"/><stop offset=".45" stop-color="var(--st2)"/><stop offset=".55" stop-color="var(--st3)"/><stop offset="1" stop-color="var(--st2)"/></linearGradient><radialGradient id="rivet" cx=".35" cy=".3"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".45" stop-color="#9aa3b1"/><stop offset="1" stop-color="#3a404b"/></radialGradient>`,
    rim: "M10 12Q52 -1 94 12V56C94 84 72 99 52 110C32 99 10 84 10 56Z", inner: "M20 20Q52 10 84 20V56C84 77 67 89 52 98C37 89 20 77 20 56Z", back: "",
    front: `${P("M10 12Q52 -1 94 12V56C94 84 72 99 52 110C32 99 10 84 10 56Z", 'fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1" transform="translate(1.6 1.6) scale(.969)"')}${rivets([[15.5, 16], [52, 9.5], [88.5, 16], [15, 55], [89, 55], [29, 92], [75, 92]], 2.7)}`, over: "",
    n: 93, cond: [88, 24],
    ac: { x: 17, y: 24, svg: `${P("M2 5Q17 0 32 5V19C32 28 25 33 17 37C9 33 2 28 2 19Z", 'fill="url(#steel)" stroke="#15181d" stroke-width="1.5"')}${P("M5 8Q17 4 29 8V19C29 26 23 30 17 33.5C11 30 5 26 5 19Z", 'fill="var(--ground)"')}` },
    plate: `<rect x="5" y="111" width="94" height="22" rx="4" fill="url(#steel)" stroke="#15181d" stroke-width="1.5"/><circle cx="11" cy="122" r="2" fill="url(#rivet)"/><circle cx="93" cy="122" r="2" fill="url(#rivet)"/>`,
    flag: "M4 2H76V68L40 80L4 68Z", fin: "M10 6H70V63.5L40 73.5L10 63.5Z", flagOver: rivets([[7.2, 6], [72.8, 6], [7.2, 64], [72.8, 64]], 2),
    line: ["#1a6bff", "#3a93ff", "#2f7dff", "#4d9aff", [110, 185, 255], [230, 245, 255]], turn: "#5aa9ff",
    fx: { halo: "0.10,0.42,1.0", lo: "0.22,0.58,1.0", hi: "0.88,0.97,1.0", spark: "0.8,0.94,1.0", more: "" },
  },
  dragon: {
    name: "Dragon",
    defs: tile("dragon", 66, 49) + grad("horn", [[0, "#7d5a34"], [0.4, "#dcc593"], [1, "#fff6da"]], 'x1="1" y1="1" x2="0" y2="0"') + grad("gold", [[0, "#ffe3a0"], [0.5, "#d98a24"], [1, "#6a300d"]]),
    rim: poly(GEM), inner: poly(TABLE), back: HAND,
    front: facets, // one colour of gem each, by place in the party
    over: P(poly([TABLE[11], TABLE[0], [44, 15], [29, 42], [19.8, 40]]), 'fill="#fff" fill-opacity=".16"') + CLAW,
    n: 92, cond: [89, 20], grow: 1.055,
    ac: { x: 16, y: 21, svg: `<g transform="translate(0 -29)">${P("M2 32Q16 26 30 32C31 46 27 56 16 64C5 56 1 46 2 32Z", 'fill="url(#gold)" stroke="#1f0a08" stroke-width="1.5"')}${P("M5 35Q16 30 27 35C27.5 46 24 54 16 60C8 54 4.5 46 5 35Z", 'fill="#1f0d0f"')}</g>` },
    plate: P("M2 122L10 111H94L102 122L94 133H10Z", 'fill="#2a1114" stroke="url(#gold)" stroke-width="2" stroke-linejoin="round"'),
    flag: "M4 2H76V60Q66 60 63 75Q53 65 40 82Q27 65 17 75Q14 60 4 60Z", fin: "M10 6H70V54Q61 56 58 65Q49 58 40 70Q31 58 22 65Q19 56 10 54Z", flagOver: `${P("M0 0C8 2 13 8 13 17C8 11 4 10 1 11Z", 'fill="url(#horn)" stroke="#2a1510" stroke-width="1.1" stroke-linejoin="round"')}<g transform="translate(80 0) scale(-1 1)">${P("M0 0C8 2 13 8 13 17C8 11 4 10 1 11Z", 'fill="url(#horn)" stroke="#2a1510" stroke-width="1.1" stroke-linejoin="round"')}</g>`,
    line: ["#ff3d00", "#ff7a1a", "#ff5a10", "#ff8a30", [255, 140, 50], [255, 240, 190]], turn: "#ff9238",
    fx: { halo: "1.0,0.26,0.02", lo: "1.0,0.48,0.10", hi: "1.0,0.93,0.70", spark: "1.0,0.80,0.35", more: "float fl=smoothstep(0.76,0.93,r)*step(r,0.945)*smoothstep(0.42,0.85,ns(vec2(a*52.0,r*17.0+t*3.2))); o=over(o,mix(vec3(0.9,0.16,0.02),vec3(1.0,0.72,0.2),smoothstep(0.82,0.94,r)),fl*(0.22+0.68*flow));" },
  },
  grimoire: {
    name: "Grimoire",
    defs: tile("grimoire", 104, 104) + grad("brass", [[0, "#f6e2a4"], [0.35, "#b98f3f"], [0.55, "#e6c878"], [1, "#7a5a20"]]) + `<radialGradient id="wax" cx=".36" cy=".3"><stop offset="0" stop-color="#d9584f"/><stop offset=".55" stop-color="#a02a2b"/><stop offset="1" stop-color="#651317"/></radialGradient>`,
    rim: "M11 110V34C13 13 36 5 52 4C68 5 91 13 93 34V110Z", inner: "M21 100V36C23 21 40 15 52 14C64 15 81 21 83 36V100Z", back: "",
    front: P("M15.5 105V34.500C17.5 17 38 9.7 52 8.700C66 9.7 86.5 17 88.5 34.500V105Z", 'fill="none" stroke="#e2cf98" stroke-opacity=".85" stroke-width="1.1" stroke-dasharray="4 2.6"'),
    over: both(P("M9 112.500V88Q13 92 18 92.500Q20 99 27 101Q28 107 33 112.500Z", 'fill="url(#brass)" stroke="#2c2110" stroke-width="1.2" stroke-linejoin="round"') + `<circle cx="15.5" cy="105.5" r="2.3" fill="#f7e8b6" stroke="#5a4015" stroke-width=".9"/>`) + P("M52 1L56 7.500L63 10L56 12.500L52 19L48 12.500L41 10L48 7.500Z", 'fill="url(#brass)" stroke="#2c2110" stroke-width="1.1" stroke-linejoin="round"'),
    n: 95, cond: [88, 25],
    ac: { x: 17, y: 28, ink: "#fff1dc", svg: P(ring(17, 23, 15, 1, 9), 'fill="url(#wax)" stroke="#480c10" stroke-width="1.2"') + `<circle cx="17" cy="23" r="11" fill="#7f1c20" fill-opacity=".55" stroke="#e98a7d" stroke-opacity=".55" stroke-width="1"/>` },
    plate: P("M2 112H102L96 122.500L102 133H2L8 122.500Z", 'fill="#eadfbd" stroke="#8a6a2c" stroke-width="1.6" stroke-linejoin="round"') + P("M9 115H95M9 130H95", 'stroke="#b5964f" stroke-width=".9"'), ink: "#2a2015",
    flag: "M6 1H74V83L40 67L6 83Z", fin: "M13 5H67V68.5L40 56.5L13 68.5Z", flagOver: P("M9.5 4V76.5L40 62L70.5 76.500V4", 'fill="none" stroke="#e2cf98" stroke-opacity=".85" stroke-width="1" stroke-dasharray="3.6 2.4"'),
    line: ["#d08a00", "#f0b93a", "#e0a020", "#f5cb60", [245, 200, 90], [255, 250, 225]], turn: "#d9a02a",
    fx: { halo: "0.85,0.55,0.05", lo: "0.95,0.72,0.25", hi: "1.0,0.98,0.86", spark: "1.0,0.95,0.7", more: "float q=fract(a*24.0+t*0.12), id=floor(a*24.0+t*0.12); float mark=smoothstep(0.26,0.32,q)*smoothstep(0.74,0.68,q)*smoothstep(0.012,0.005,abs(r-0.872-0.018*sin(id*2.4))); o=over(o,vec3(1.0,0.84,0.42),mark*(0.35+0.6*flow));" },
  },
  elderwood: {
    name: "Elderwood",
    defs: tile("elderwood", 150, 150) + grad("leafa", [[0, "#c3d873"], [1, "#4e7a2c"]]) + grad("leafb", [[0, "#7fa845"], [1, "#2f5523"]]) + grad("bell", [[0, "#b65aa2"], [1, "#f3bfe4"]], 'x1="0" y1="0" x2="0" y2="1"'),
    rim: ring(52, 57, 46, 0.9, 7), inner: ring(52, 57, 36, 0, 1), back: "",
    front: P(ring(52, 57, 42.5, 0.6, 5), 'fill="none" stroke="#1d120b" stroke-opacity=".7" stroke-width="1"') + P(ring(52, 57, 39.8, 0.5, 6), 'fill="none" stroke="#d2a870" stroke-opacity=".5" stroke-width="1"'),
    over: P("M98 71C92 92 74 104 54 103C38 103 22 94 13 80C9 73 7 64 8 55", 'fill="none" stroke="#1d150c" stroke-width="4.4" stroke-linecap="round"') + P("M98 71C92 92 74 104 54 103C38 103 22 94 13 80C9 73 7 64 8 55", 'fill="none" stroke="#7d8f3f" stroke-width="2.6" stroke-linecap="round"')
      + leaf(9, 58, 70, 0.62, "leafb") + leaf(12, 78, -30, 0.72, "leafa") + leaf(20, 89, 150, 0.7, "leafa") + leaf(30, 97, 35, 0.72, "leafb") + leaf(92, 86, -60, 0.78, "leafa") + leaf(86, 93, 60, 0.75, "leafb") + leaf(97, 73, -100, 0.62, "leafb") + bell(76, 99, -12) + bell(83, 95, -38),
    n: 91, cond: [89, 28],
    ac: { x: 17, y: 29, ink: "#fffdf0", edge: "#1c3012", svg: P("M17 1C36 9 38 30 18 45C-2 32 -1 10 17 1Z", 'fill="url(#leafb)" stroke="#17240d" stroke-width="1.5"') + P("M17 4V43M17 14L9 9.500M17 14L26 10M17 36L9 31M17 36L26 31", 'fill="none" stroke="#b9d06a" stroke-opacity=".55" stroke-width="1"') },
    plate: P("M4 113Q28 110 52 112Q80 110 100 113L102 122L99 133Q72 135 50 133Q25 135 5 133L2 123Z", 'fill="url(#steel)" stroke="#150e08" stroke-width="1.5"') + P("M7 115.5Q30 113 52 114.5Q80 113 97 115.5", 'fill="none" stroke="#e0bd86" stroke-opacity=".45" stroke-width="1"'), edge: "#1d120b",
    flag: "M13 2H67C82 22 77 53 40 82C3 53 -2 22 13 2Z", fin: "M17 6H63C74 24 69 49 40 73C11 49 6 24 17 6Z", flagFill: "url(#leafb)", flagOver: P("M40 82V74M9 26L4 23M12 42L7 42M71 26L76 23M68 42L73 42M22 58L17 60M58 58L63 60", 'stroke="#c3d873" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"'),
    line: ["#2f9a1f", "#8fdc55", "#55c030", "#a0e868", [165, 235, 95], [246, 255, 205]], turn: "#a4e060",
    fx: { halo: "0.20,0.62,0.10", lo: "0.52,0.86,0.30", hi: "0.96,1.0,0.78", spark: "0.95,1.0,0.6", more: "for(int i=0;i<6;i++){ float k=float(i); float w=t*(0.10+0.03*k)+k*1.047; vec2 c=vec2(cos(w),sin(w))*(0.84+0.05*sin(t*0.9+k*2.1)); float g2=length(p-c); o=over(o,vec3(0.86,1.0,0.42),(smoothstep(0.075,0.0,g2)*0.45+smoothstep(0.018,0.008,g2))*(0.45+0.55*sin(t*1.7+k*2.7))); }" },
  },
  castle: {
    name: "Castle",
    defs: tile("castle", 58, 58) + grad("gold", [[0, "#fff0b8"], [0.45, "#d9ad4a"], [1, "#7a5517"]]) + grad("cloth", [[0, "#7a4bb0"], [0.5, "#563086"], [1, "#38205c"]], 'x1="0" y1="0" x2="1" y2=".4"'),
    rim: "M10 8H25V16H33V8H48V16H56V8H71V16H79V8H94V29L88 36V99L95 104V110H9V104L16 99V36L10 29Z", inner: "M23 101V52C24 37 37 28 52 21C67 28 80 37 81 52V101Z", back: "",
    front: P("M11.5 9.5V28.500L17.5 36M11.5 9.5H24M34.5 9.5H47M57.5 9.5H70M80.5 9.5H92.500M10.5 104.500H93.5", 'fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.2"') + P("M10 29H94M16 99H88", 'stroke="#2b2822" stroke-opacity=".75" stroke-width="1.2"'),
    over: P("M36.5 29V33L38.3 36L40 33V27.500M43.5 26V31L45.3 34L47 31V24M57 24V31L58.7 34L60.5 31V26M64 27.500V33L65.7 36L67.5 33V29", 'fill="#2b2930" stroke="#0f0e13" stroke-width="1" stroke-linejoin="round"') + `<g transform="translate(43.5 9) scale(.71)">${P("M12 1C16 5 17 9 14.5 14H16.500C15.5 9 17 6.5 20 6.500C23 6.5 23.5 10 21 12.500C21.5 10.5 19.5 10 19 12C18.7 13.3 18.5 14 18 15H6C5.5 14 5.3 13.3 5 12C4.5 10 2.5 10.5 3 12.500C.5 10 1 6.5 4 6.500C7 6.5 8.5 9 7.5 14H9.500C7 9 8 5 12 1ZM6 16.200H18V18.500H14L15 21.500L12 23.500L9 21.500L10 18.500H6Z", 'fill="url(#gold)" stroke="#2a1c06" stroke-width="1.5" stroke-linejoin="round"')}</g>`,
    n: 95, cond: [89, 48],
    ac: { x: 16, y: 54, ink: "#fff6da", svg: P("M2 36Q9 38 16 34Q23 38 30 36V52C30 61 23 66 16 70C9 66 2 61 2 52Z", 'fill="url(#gold)" stroke="#1b1206" stroke-width="1.5" stroke-linejoin="round"') + P("M5 39.500Q10.5 40.5 16 37.500Q21.5 40.5 27 39.500V52C27 59 21.5 63 16 66.500C10.5 63 5 59 5 52Z", 'fill="url(#cloth)"') },
    plate: P("M4 111H100V133H4Z", 'fill="url(#steel)" stroke="#1d1a15" stroke-width="1.5"') + P("M8.5 114.500H95.500V129.500H8.500Z", 'fill="#38205c" stroke="url(#gold)" stroke-width="1.3"'), ink: "#fff6da",
    flag: "M5 2H75V62L75 80L63.3 70L51.7 82L40 71L28.3 82L16.7 70L5 80Z", fin: "M13 8H67V60Q54 67 40 67Q26 67 13 60Z", flagFill: "url(#cloth)", flagOver: P("M8 5H72V73.500L63.3 66.500L51.7 78L40 67.500M8 5V73.500L16.7 66.500L28.3 78L40 67.5", 'fill="none" stroke="url(#gold)" stroke-width="1.8" stroke-linejoin="round"'),
    line: ["#5a14ff", "#9a5cff", "#7a35ff", "#a86dff", [178, 132, 255], [252, 244, 255]], turn: "#a874ff",
    fx: { halo: "0.38,0.10,1.0", lo: "0.62,0.38,1.0", hi: "0.98,0.94,1.0", spark: "0.92,0.82,1.0", more: "float q=fract(a*28.0+t*0.05); float m=smoothstep(0.06,0.11,q)*smoothstep(0.60,0.55,q)*smoothstep(0.872,0.878,r)*step(r,0.932); o=over(o,vec3(0.72,0.52,1.0),m*(0.28+0.62*flow));" },
  },
  scifi: {
    name: "Sci-fi",
    defs: tile("scifi", 84, 84) + grad("hullac", [[0, "#f4f7f8"], [1, "#8d99a1"]]) + grad("glass", [[0, "#1d2e39"], [1, "#0a1218"]]),
    rim: "M22 5H82L96 19V89L82 103H66L61 110H43L38 103H22L8 89V19Z", inner: "M27 14H77L87 24V84L77 94H27L17 84V24Z", back: "",
    front: P("M22.5 6.500H81.500L94.5 19.5", 'fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.2"') + P("M91.5 44V64", 'stroke="#ff9a2e" stroke-width="3"') + P("M12.5 58V72", 'stroke="#31424d" stroke-width="3" stroke-dasharray="2.4 1.8"') + P("M45 106.500H59", 'stroke="#27e6d0" stroke-width="2.2"'),
    over: P("M24 34V24L30 18H38M66 18H74L80 24V34", 'fill="none" stroke="#7ff7ea" stroke-opacity=".85" stroke-width="1.5"'),
    n: 91, cond: [88, 26],
    ac: { x: 17, y: 30, ink: "#dffcff", svg: P("M9 8H25L33 24L25 40H9L1 24Z", 'fill="url(#hullac)" stroke="#0a1116" stroke-width="1.5" stroke-linejoin="round"') + P("M11 12H23L29 24L23 36H11L5 24Z", 'fill="url(#glass)" stroke="#27e6d0" stroke-width="1.2"') },
    plate: P("M9 112H95L101 118V127L95 133H9L3 127V118Z", 'fill="url(#glass)" stroke="#c4cdd2" stroke-width="1.8" stroke-linejoin="round"') + P("M8 119V126M96 119V126", 'stroke="#ff9a2e" stroke-width="2.2"'), ink: "#dffcff",
    flag: "M12 2H68L76 10V66L68 74H53L47 82H33L27 74H12L4 66V10Z", fin: "M15 8H65L70 13V62L65 67H15L10 62V13Z", flagOver: P("M35 78H45", 'stroke="#27e6d0" stroke-width="2.2"') + P("M73 26V42", 'stroke="#ff9a2e" stroke-width="2.2"') + P("M14 22V16L18 12H24M56 12H62L66 16V22", 'fill="none" stroke="#7ff7ea" stroke-opacity=".85" stroke-width="1.3"'),
    line: ["#00a893", "#27e6d0", "#12c9b4", "#4ff0dc", [90, 246, 226], [238, 255, 252]], turn: "#2fe6d1",
    fx: { halo: "0.0,0.62,0.55", lo: "0.15,0.90,0.80", hi: "0.92,1.0,0.98", spark: "0.8,1.0,0.96", more: "float a2=fract(a*3.0-t*0.16), a3=fract(a*60.0); float arc=smoothstep(0.0,0.01,a2)*smoothstep(0.32,0.31,a2)*smoothstep(0.011,0.005,abs(r-0.888)); float tick=smoothstep(0.38,0.44,a3)*smoothstep(0.62,0.56,a3)*smoothstep(0.850,0.854,r)*smoothstep(0.872,0.868,r); o=over(o,vec3(0.42,1.0,0.92),clamp(arc*0.9+tick*0.5,0.0,1.0));" },
  },
};
export const skin = (id) => SKINS[id] || SKINS.steel;
export const skinId = (id) => (SKINS[id] ? id : "steel");
