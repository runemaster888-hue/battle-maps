// battlemap CLI (bundled into the skill as scripts/battlemap.mjs)
//   node battlemap.mjs check map.json
//   node battlemap.mjs render map.json [--out file.png] [--ppc 60] [--gm] [--grid]
//   node battlemap.mjs uvtt map.json [--out file.dd2vtt]   (Universal VTT for Smoke & Spectre import)
//   node battlemap.mjs catalog            (lists materials, walls, doors, props)
//   node battlemap.mjs tokens map-or-pack.json [--out sheet.png] [--png-dir dir]  (check + render tokens)
//   node battlemap.mjs token-catalog      (token bodies, presets and look options)
//   node battlemap.mjs forge map-or-pack.json [token-id]   (Forge! unit JSON for a token)
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { normalize } from "../src/spec.js";
import { lintMap, fogWalls } from "../src/geometry.js";
import { renderMap } from "../src/render.js";
import { MATERIALS, WALLS, DOORS, PROPS, LIGHTING } from "../src/catalog.js";
import { buildUvtt } from "../src/uvtt.js";
import { normalizePack } from "../src/tokens/spec.js";
import { renderToken } from "../src/tokens/render.js";
import { PRESETS, BODIES, CHOICES, LOOK_FIELDS, SIZES, ALLEGIANCE } from "../src/tokens/catalog.js";
import { toForgeTemplate, toForge, fitMetadata } from "../src/tokens/forge.js";

const [cmd, file, ...rest] = process.argv.slice(2);
const opt = (name, d) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? (rest[i + 1] && !rest[i + 1].startsWith("--") ? rest[i + 1] : true) : d; };

if (cmd === "catalog") {
  const line = (o) => Object.entries(o).map(([k, v]) => `${k}${v.label ? ` (${v.label})` : ""}`).join(", ");
  console.log("MATERIALS:", line(MATERIALS));
  console.log("WALLS:", Object.entries(WALLS).map(([k, v]) => `${k}${v.sight ? "" : " [see-through]"}`).join(", "));
  console.log("DOORS:", Object.entries(DOORS).map(([k, v]) => `${k} [${v.fog}]`).join(", "));
  console.log("PROPS:", Object.entries(PROPS).map(([k, v]) => `${k} ${v.w}x${v.h}${v.light ? ` light ${v.light}ft` : ""}${v.sight ? " blocks-sight" : ""}`).join(", "));
  console.log("LIGHTING:", Object.keys(LIGHTING).join(", "));
  process.exit(0);
}
if (cmd === "token-catalog") {
  console.log("PRESETS:", Object.entries(PRESETS).map(([k, p]) => `${k} (${p.body}${p.size ? `, ${p.size}` : ""})`).join(", "));
  console.log("BODIES:", Object.keys(BODIES).join(", "));
  console.log("SIZES:", Object.keys(SIZES).join(", "), "| ALLEGIANCE:", Object.keys(ALLEGIANCE).join(", "), "| style: topdown, portrait | ring: metal, simple, none");
  for (const [b, fields] of Object.entries(LOOK_FIELDS)) console.log(`LOOK ${b}:`, fields.map((f) => CHOICES[f] ? `${f}=${CHOICES[f].join("/")}` : f === "tusks" ? "tusks=true/false" : `${f}=#hex`).join(" "));
  process.exit(0);
}
if (cmd === "forge" && file) {
  const raw = JSON.parse(readFileSync(file, "utf8"));
  const { pack } = normalizePack(raw?.format === "battlemap/1" ? raw.tokens || [] : raw);
  const want = rest.find((r) => !r.startsWith("--"));
  const t = want ? pack.tokens.find((x) => x.id === want) : pack.tokens[0];
  if (!t) { console.error(`no token${want ? ` "${want}"` : ""}; ids: ${pack.tokens.map((x) => x.id).join(", ")}`); process.exit(1); }
  console.log(JSON.stringify(toForgeTemplate(t), null, 2));
  process.exit(0);
}
if (cmd === "tokens" && file) {
  const raw = JSON.parse(readFileSync(file, "utf8"));
  const src = raw?.format === "battlemap/1" ? raw.tokens || [] : raw;
  const { pack, warnings: tw } = normalizePack(src);
  for (const w of tw) console.log("warning:", w);
  if (raw?.format === "battlemap/1") {
    const { map, warnings } = normalize(raw);
    for (const w of warnings.filter((x) => /token/.test(x))) console.log("warning:", w);
    const ids = new Set(pack.tokens.map((t) => t.id));
    for (const m of map.markers) console.log(`marker ${m.id} "${m.label}": ${m.token ? `${m.token} x${m.count}${ids.has(m.token) ? "" : " (NOT IN TOKENS)"}` : "no token"}`);
  }
  for (const t of pack.tokens) {
    const lists = Object.entries(t.lists).map(([k, l]) => `${l.length} ${k}`).join(", ");
    const sheet = fitMetadata(toForge(t));
    console.log(`${t.id}: ${t.name} | ${t.allegiance} ${t.size} ${t.body} ${t.style}${t.preset ? ` (preset ${t.preset})` : ""} | CR ${t.stats.cr ?? "-"} HP ${t.stats.hp ?? "-"} AC ${t.stats.ac ?? "-"} speed ${t.stats.speed ?? "-"}${["str", "dex", "con", "int", "wis", "cha"].every((a) => t.stats[a] != null) ? "" : " | missing ability scores"} | ${lists || "no actions"}${sheet.trimmed ? " | WARNING: sheet too big for one Owlbear item, descriptions get shortened" : ""}`);
  }
  let cc;
  try { ({ createCanvas: cc } = await import("@napi-rs/canvas")); } catch { console.error("Rendering needs @napi-rs/canvas."); process.exit(3); }
  const n = pack.tokens.length, cell = 220, cols = Math.min(n, 6) || 1;
  const sheet = cc(cols * cell, Math.ceil(n / cols) * (cell + 20) || 10);
  const ctx = sheet.getContext("2d");
  ctx.fillStyle = "#2a2d3a"; ctx.fillRect(0, 0, sheet.width, sheet.height);
  const dir = typeof opt("png-dir") === "string" ? opt("png-dir") : null;
  for (const [i, t] of pack.tokens.entries()) {
    const c = renderToken(t, { createCanvas: cc }, { px: 512 });
    ctx.drawImage(c, (i % cols) * cell + 10, Math.floor(i / cols) * (cell + 20) + 6, cell - 20, cell - 20);
    ctx.fillStyle = "#fff"; ctx.font = "13px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(t.name, (i % cols) * cell + cell / 2, Math.floor(i / cols) * (cell + 20) + cell + 4);
    if (dir) writeFileSync(`${dir}/${t.id}.png`, await c.encode("png"));
  }
  const outT = typeof opt("out") === "string" ? opt("out") : basename(file).replace(/\.json$/i, "") + "-tokens.png";
  writeFileSync(outT, await sheet.encode("png"));
  console.log(`wrote ${outT}${dir ? ` and ${n} PNGs in ${dir}` : ""}`);
  process.exit(tw.length ? 2 : 0);
}
if (!["check", "render", "uvtt"].includes(cmd) || !file) {
  console.error("usage: node battlemap.mjs check|render|uvtt map.json [--out file] [--ppc 60] [--gm] [--grid]\n       node battlemap.mjs tokens map-or-pack.json [--out sheet.png] [--png-dir dir]\n       node battlemap.mjs catalog | token-catalog");
  process.exit(1);
}
const { map, warnings } = normalize(JSON.parse(readFileSync(file, "utf8")));
const issues = lintMap(map);
for (const w of [...warnings, ...issues]) console.log("warning:", w);
const fog = fogWalls(map);
console.log(`${map.title}: ${map.width}x${map.height} squares | ${map.terrain.length} terrain, ${map.rooms.length} rooms, ${map.walls.length} walls, ${map.doors.length} doors, ${map.objects.length} objects, ${map.lights.length} lights | ${map.areas.length} keys: ${map.areas.map((a) => a.key).join(", ")} | fog: ${fog.length} wall lines, ${fog.reduce((n, l) => n + (l.doors?.length || 0), 0)} doors`);
if (cmd === "check") process.exit(warnings.length || issues.length ? 2 : 0);

let createCanvas;
try { ({ createCanvas } = await import("@napi-rs/canvas")); }
catch { console.error("Rendering needs @napi-rs/canvas: run `npm install @napi-rs/canvas` next to this script (or use preview.py for a quick schematic)."); process.exit(3); }
if (cmd === "uvtt") {
  const data = await buildUvtt(map, { createCanvas }, async (c) => (await c.encode("png")).toString("base64"));
  const outU = typeof opt("out") === "string" ? opt("out") : basename(file).replace(/(\.battlemap)?\.json$/i, "") + ".dd2vtt";
  writeFileSync(outU, JSON.stringify(data));
  console.log(`wrote ${outU} (${data.line_of_sight.length} walls, ${data.portals.length} doors, ${data.lights.length} lights, ${data.resolution.pixels_per_grid}px per square)`);
  process.exit(0);
}
const ppc = +opt("ppc", 60), gm = !!opt("gm", false), grid = !!opt("grid", false);
const out = typeof opt("out") === "string" ? opt("out") : basename(file).replace(/(\.battlemap)?\.json$/i, "") + (gm ? "-gm" : "") + ".png";
const canvas = await renderMap(map, { createCanvas }, { ppc, gm, grid });
const fmt = out.endsWith(".webp") ? "webp" : out.endsWith(".jpg") ? "jpeg" : "png";
writeFileSync(out, await canvas.encode(fmt, fmt === "png" ? undefined : 88));
console.log(`wrote ${out} (${canvas.width}x${canvas.height})`);
