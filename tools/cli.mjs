// battlemap CLI (bundled into the skill as scripts/battlemap.mjs)
//   node battlemap.mjs check map.json
//   node battlemap.mjs render map.json [--out file.png] [--ppc 60] [--gm] [--grid]
//   node battlemap.mjs uvtt map.json [--out file.dd2vtt]   (Universal VTT for Smoke & Spectre import)
//   node battlemap.mjs catalog            (lists materials, walls, doors, props)
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { normalize } from "../src/spec.js";
import { lintMap, fogWalls } from "../src/geometry.js";
import { renderMap } from "../src/render.js";
import { MATERIALS, WALLS, DOORS, PROPS, LIGHTING } from "../src/catalog.js";
import { buildUvtt } from "../src/uvtt.js";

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
if (!["check", "render", "uvtt"].includes(cmd) || !file) {
  console.error("usage: node battlemap.mjs check|render|uvtt map.json [--out file] [--ppc 60] [--gm] [--grid]\n       node battlemap.mjs catalog");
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
