#!/usr/bin/env node
// Render a battlemap/1 JSON file to an image.
//   node tools/render.mjs map.json [--out file.png] [--ppc 150] [--gm] [--grid] [--check]
// --check only validates (no image). Needs @napi-rs/canvas for rendering.

import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { normalize } from "../src/spec.js";
import { lintMap } from "../src/geometry.js";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--") && !/^\d+$/.test(a));
const opt = (name, d) => { const i = args.indexOf(`--${name}`); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : true) : d; };
if (!file) {
  console.error("usage: node tools/render.mjs map.json [--out map.png] [--ppc 150] [--gm] [--grid] [--check]");
  process.exit(1);
}

const raw = JSON.parse(readFileSync(file, "utf8"));
const { map, warnings } = normalize(raw);
const issues = lintMap(map);
for (const w of warnings) console.log("warning:", w);
for (const w of issues) console.log("warning:", w);
console.log(`${map.title}: ${map.width}x${map.height} squares, ${map.terrain.length} terrain, ${map.rooms.length} rooms, ${map.walls.length} walls, ${map.doors.length} doors, ${map.objects.length} objects, ${map.areas.length} keyed areas`);
if (opt("check", false)) process.exit(warnings.length || issues.length ? 2 : 0);

const { createCanvas, loadImage } = await import("@napi-rs/canvas");
const { nodeTexturePack } = await import("./photos-node.mjs");
const { renderMap } = await import("../src/render.js");
const ppc = +opt("ppc", 150);
const gm = !!opt("gm", false);
const grid = !!opt("grid", false);
const out = typeof opt("out", "") === "string" && opt("out", "") ? opt("out") : basename(file).replace(/\.json$/i, "") + (gm ? "-gm" : "") + ".png";
const t0 = Date.now();
const canvas = await renderMap(map, { createCanvas, loadTexturePack: nodeTexturePack(loadImage) }, { ppc, gm, grid });
const fmt = out.toLowerCase().endsWith(".webp") ? "webp" : out.toLowerCase().endsWith(".jpg") ? "jpeg" : "png";
const buf = await canvas.encode(fmt, fmt === "png" ? undefined : 88);
writeFileSync(out, buf);
console.log(`wrote ${out} (${canvas.width}x${canvas.height}px, ${(buf.length / 1048576).toFixed(1)} MB) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
