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
    rim: "M11 22Q30 15 44 21L52 12L60 21Q74 15 93 22V58C93 85 73 99 52 110C31 99 11 85 11 58Z", inner: "M21 30Q36 25 52 30Q68 25 83 30V58C83 78 67 89 52 98C37 89 21 78 21 58Z",
    back: both(P("M34 24C20 25 3 20 4 1C10 11 20 13 33 14Z", 'fill="url(#horn)" stroke="#2a1510" stroke-width="1.3" stroke-linejoin="round"') + P("M9 13Q13 12 14 9M15 18Q19 16 19 12M22 21Q25 18 25 14", 'fill="none" stroke="#5a3a20" stroke-opacity=".7" stroke-width="1.1"')),
    front: both(P("M9 70C19 67 28 73 31 84C24 80 17 81 13 80Z", 'fill="url(#horn)" stroke="#2a1510" stroke-width="1.2" stroke-linejoin="round"') + P("M17 87C26 84 35 89 39 99C32 96 26 97 23 95Z", 'fill="url(#horn)" stroke="#2a1510" stroke-width="1.2" stroke-linejoin="round"')),
    over: P("M52 15L58 24L52 34L46 24Z", 'fill="url(#gold)" stroke="#1f0a08" stroke-width="1.4" stroke-linejoin="round"') + P("M52 19V29", 'stroke="#1a0705" stroke-width="2" stroke-linecap="round"'),
    n: 93, cond: [89, 40],
    ac: { x: 16, y: 50, svg: P("M2 32Q16 26 30 32C31 46 27 56 16 64C5 56 1 46 2 32Z", 'fill="url(#gold)" stroke="#1f0a08" stroke-width="1.5"') + P("M5 35Q16 30 27 35C27.5 46 24 54 16 60C8 54 4.5 46 5 35Z", 'fill="#1f0d0f"') },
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
};
export const skin = (id) => SKINS[id] || SKINS.steel;
export const skinId = (id) => (SKINS[id] ? id : "steel");
