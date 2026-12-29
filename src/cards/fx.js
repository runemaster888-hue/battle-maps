// Moving effects drawn on tokens: one small shader per token, built from its conditions.
import { skin } from "./skins.js";
const LIB = `
uniform float time;
uniform vec2 size;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1.0,0.0)),f.x),mix(h1(i+vec2(0.0,1.0)),h1(i+vec2(1.0,1.0)),f.x),f.y); }
float band(float r,float a,float w){ return smoothstep(w,0.0,abs(r-a)); }
vec4 over(vec4 b, vec3 c, float a){ a=clamp(a,0.0,1.0); return vec4(c*a+b.rgb*(1.0-a), a+b.a*(1.0-a)); }
`;
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return `vec3(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255).toFixed(3)).join(",")})`; };
// Each motif adds to `o`. In scope: p (−1…1 across the token), r (distance), a (angle), t (seconds).
const orbit = (c, n, sp) => `for(int i=0;i<${n};i++){ float k=float(i)*6.2832/${n}.0+t*${sp}; vec2 q=vec2(cos(k),sin(k))*(0.82+0.05*sin(t*2.0+float(i))); o=over(o,${rgb(c)},smoothstep(0.13,0.03,length(p-q))*0.9); }`;
const M = {
  bubbles: (c) => `for(int i=0;i<9;i++){ float s=float(i); float k=fract(t*(0.22+0.05*h1(vec2(s,1.0)))+h1(vec2(s,2.0))); vec2 q=vec2((h1(vec2(s,3.0))-0.5)*1.5+0.05*sin(t*3.0+s),0.85-k*1.7); float w=0.05+0.06*h1(vec2(s,4.0)); float d=length(p-q); o=over(o,${rgb(c)},(smoothstep(w,w*0.7,d)*0.45+band(d,w,0.025)*0.7)*sin(k*3.1416)); } o=over(o,${rgb(c)},0.13*smoothstep(1.0,0.2,r));`,
  arcs: (c) => `float w0=ns(vec2(a*3.0,floor(t*12.0)))*0.22; float z=band(r,0.78+w0,0.045)*step(0.35,ns(vec2(a*2.0+7.0,floor(t*7.0)))); o=over(o,${rgb(c)},z); o=over(o,${rgb(c)},0.10*(0.6+0.4*sin(t*9.0))*smoothstep(1.0,0.3,r));`,
  chain: (c) => `float s1=sin(a*14.0+t*0.8); o=over(o,${rgb(c)},band(r,0.86,0.055)*(0.55+0.45*smoothstep(-0.2,0.4,s1))); o=over(o,vec3(0.08),band(r,0.86,0.02)*smoothstep(0.3,0.9,-s1)*0.8);`,
  dread: (c) => `float d0=fract(t*0.45); o=over(o,${rgb(c)},smoothstep(0.35,1.0,r)*0.45*(0.75+0.25*sin(t*4.0))*step(r,1.0)); o=over(o,${rgb(c)},band(r,1.0-d0*0.7,0.06)*(1.0-d0)*0.8);`,
  pulse: (c) => `float d1=fract(t*0.35); o=over(o,${rgb(c)},0.16*step(r,0.95)); o=over(o,${rgb(c)},band(r,0.25+d1*0.68,0.07)*(1.0-d1)*0.75);`,
  veil: (c) => `float d2=p.x*0.6+p.y+sin(p.x*4.0+t)*0.1; float d3=fract(t*0.3)*3.4-1.7; o=over(o,${rgb(c)},(band(d2,d3,0.35)*0.4+0.12)*smoothstep(1.0,0.85,r));`,
  smoke: (c) => `float n0=ns(p*3.0+vec2(t*0.35,-t*0.2))*0.6+ns(p*6.0-vec2(t*0.3,0.0))*0.4; o=over(o,${rgb(c)},smoothstep(0.38,0.72,n0)*smoothstep(1.0,0.6,r)*0.8);`,
  stone: (c) => `float n1=ns(p*9.0)*0.6+ns(p*22.0)*0.4; o=over(o,${rgb(c)}*(0.55+0.6*n1),0.66*smoothstep(1.0,0.94,r));`,
  fire: (c) => `float n2=ns(vec2(p.x*4.0,p.y*3.0+t*2.6))*0.65+ns(vec2(p.x*9.0,p.y*7.0+t*4.0))*0.35; float f0=smoothstep(0.35,0.75,n2+p.y*0.45-0.05)*smoothstep(1.0,0.7,r); o=over(o,mix(vec3(1.0,0.25,0.05),${rgb(c)},smoothstep(0.55,0.95,n2)),f0*0.85);`,
  frost: (c) => `float f1=abs(sin(a*6.0)); o=over(o,${rgb(c)},smoothstep(0.55,1.0,r+0.18*ns(p*8.0))*(0.35+0.4*f1)*step(r,1.0)); o=over(o,vec3(1.0),step(0.985,h1(floor(p*18.0)+floor(t*2.0)))*0.8*step(r,0.95));`,
  motes: (c) => orbit(c, 5, 0.9),
  sway: (c) => `float s2=a+sin(t*1.4)*0.5; o=over(o,${rgb(c)},band(r,0.9,0.05)*smoothstep(0.1,0.9,sin(s2))*0.9);`,
  focus: (c) => `o=over(o,${rgb(c)},band(r,0.84,0.03)*smoothstep(-0.1,0.3,sin(a*5.0-t*1.5))*0.9);`,
  down: (c) => `o=over(o,vec3(0.05,0.0,0.0),0.45*step(r,0.95)); o=over(o,${rgb(c)},band(r,0.88,0.10)*(0.45+0.55*pow(0.5+0.5*sin(t*2.6),2.0)));`,
};
const LOOK = {
  poisoned: ["bubbles", "#7bd14a"], paralyzed: ["arcs", "#ffe45c"], stunned: ["motes", "#ffe45c"], grappled: ["chain", "#c9a06a"], restrained: ["chain", "#b9c3c9"], frightened: ["dread", "#8a4fe0"], charmed: ["motes", "#ff7fbf"],
  unconscious: ["pulse", "#6fa8ff"], incapacitated: ["pulse", "#9fb4c8"], invisible: ["veil", "#d8f3ff"], blinded: ["smoke", "#14181c"], deafened: ["pulse", "#8f8f8f"], petrified: ["stone", "#b4b0a8"], prone: ["sway", "#d9c9a0"], exhaustion: ["pulse", "#a08a70"],
};
const WORDS = [[/burn|fire|flam|ablaze/, "fire", "#ffd24a"], [/frost|frozen|cold|ice|chill/, "frost", "#bfeaff"], [/bless|guid|shield|aid|heroism|protect/, "motes", "#ffe9a8"], [/bane|curse|hex|mark/, "dread", "#b0406a"], [/slow|web|entangle|bound/, "chain", "#cfd6d0"], [/haste/, "motes", "#ffb347"], [/poison|acid|sick/, "bubbles", "#9ad84a"]];
export function motifFor(name) {
  const n = String(name).toLowerCase();
  if (LOOK[n]) return LOOK[n];
  const w = WORDS.find(([re]) => re.test(n));
  return w ? [w[1], w[2]] : ["motes", "#dff5ee"];
}
// conditions: names, most important first; at most three show at once
export function sksl({ conds = [], conc = false, down = false }) {
  const parts = [];
  if (down) parts.push(M.down("#ff3b2f"));
  else {
    const seen = new Set();
    for (const c of conds) { const [m, col] = motifFor(c); if (seen.has(m) || seen.size >= 3) continue; seen.add(m); parts.push(`{ ${M[m](col)} }`); }
    if (conc) parts.push(M.focus("#d9b3ff"));
  }
  if (!parts.length) return "";
  return `${LIB}half4 main(vec2 coord){ vec2 p=(coord/size)*2.0-1.0; float r=length(p); float a=atan(p.y,p.x); float t=time; vec4 o=vec4(0.0); ${parts.join("\n")} return half4(o); }`;
}
// Whose turn it is: a thin line of blue light running round the token, with two bright heads
export const turnSksl = (id) => { const { halo, lo, hi, spark, more } = skin(id).fx; return `${LIB}
half4 main(vec2 coord){ vec2 p=(coord-size*0.5)/(min(size.x,size.y)*0.5); float r=length(p), a=atan(p.y,p.x)/6.28318; float t=time; vec4 o=vec4(0.0);
  float line=0.935+0.0025*sin(a*37.7+t*2.3)+0.002*sin(a*69.1-t*3.1); float f=fract(2.0*a-t*0.55); float flow=pow(f,2.6)*smoothstep(1.0,0.965,f); float d=abs(r-line);
  float core=smoothstep(0.017,0.004,d), halo=smoothstep(0.062,0.0,d);
  o=over(o,vec3(${halo}),halo*(0.16+0.5*flow)); o=over(o,mix(vec3(${lo}),vec3(${hi}),flow*flow),core*(0.38+0.62*flow));
  ${more}
  float g=ns(vec2(a*60.0,t*3.0)); o=over(o,vec3(${spark}),smoothstep(0.03,0.0,d)*step(0.83,g)*flow*0.8); return half4(o); }`; };
// The moment a creature dies: a flash, then ash blowing off. `prog` runs 0 to 1.
export const deathSksl = `${LIB}uniform float prog;
half4 main(vec2 coord){ vec2 p=(coord/size)*2.0-1.0; float r=length(p); vec4 o=vec4(0.0); float n=ns(p*5.0+vec2(0.0,prog*3.0))*0.6+ns(p*13.0)*0.4;
  float edge=1.25-prog*1.5; float e=band(r+n*0.35,edge+0.2,0.16);
  o=over(o,vec3(0.06,0.05,0.05),0.7*smoothstep(edge,edge+0.25,r+n*0.35)*step(r,1.0)*(1.0-prog*0.4)); o=over(o,vec3(1.0,0.42,0.12),e*step(r,1.05)*(1.0-prog)); o=over(o,vec3(1.0),smoothstep(0.25,0.0,prog)*0.75*smoothstep(1.0,0.4,r)); return half4(o); }`;
export const LOOKS = LOOK;
export const MOTIFS = Object.keys(M);
