// battlemap CLI (bundled into the skill as scripts/battlemap.mjs)
//   node battlemap.mjs check map.json
//   node battlemap.mjs render map.json [--out file.png] [--ppc 60] [--gm] [--grid]
//   node battlemap.mjs uvtt map.json [--out file.dd2vtt]   (Universal VTT for Smoke & Spectre import)
//   node battlemap.mjs catalog            (lists materials, walls, doors, props)
//   node battlemap.mjs tokens map-or-pack.json [--out sheet.png] [--png-dir dir]  (check + render tokens)
//   node battlemap.mjs token-catalog      (token bodies, presets and look options)
//   node battlemap.mjs forge map-or-pack.json [token-id]   (Forge! unit JSON for a token)
//   node battlemap.mjs assets asset-list.txt words… [--cat prop|texture|token|structure] [--limit 40]
//                                         (search Matt's exported asset name list)
//   node battlemap.mjs check map.json --assets asset-list.txt   (also checks asset names)
//   node battlemap.mjs monsters [words…] [--book srd-2014] [--type beast] [--cr 2-4]   (SRD monster names)
//   node battlemap.mjs monster "Name" [--book srd-2014]   (an SRD monster as a token, sheet filled)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { normalize, markerLoot } from "../src/spec.js";
import { lintMap, fogWalls } from "../src/geometry.js";
import { renderMap } from "../src/render.js";
import { MATERIALS, WALLS, DOORS, PROPS, LIGHTING } from "../src/catalog.js";
import { buildUvtt } from "../src/uvtt.js";
import { normalizePack } from "../src/tokens/spec.js";
import { renderToken } from "../src/tokens/render.js";
import { PRESETS, BODIES, CHOICES, LOOK_FIELDS, SIZES, ALLEGIANCE } from "../src/tokens/catalog.js";
import { toForgeTemplate, toForge, fitMetadata } from "../src/tokens/forge.js";
import { parseAssetList, assetKey, assetName, footprint, category as assetCategory, words as assetWords, matchScore } from "../src/assets/names.js";
import { gunzipSync } from "node:zlib";
import { BUNDLED, findMonster, applyMonster, monsterToken } from "../src/tokens/rules.js";
import { normalizeToken } from "../src/tokens/spec.js";
import { crNumber } from "../src/tokens/forge.js";
import { fileURLToPath } from "node:url";
import { nodeTexturePack } from "./photos-node.mjs";


// Matt's asset name list: the skill keeps a private copy next to this script
// (references/asset-list.txt.gz); a path on the command line overrides it.
function defaultAssetList() {
  const here = dirname(fileURLToPath(import.meta.url));
  for (const p of [join(here, "../references/asset-list.txt.gz"), join(here, "../references/asset-list.txt"), join(here, "../skill/battle-maps/references/asset-list.txt.gz"), "asset-list.txt"]) if (existsSync(p)) return p;
  return null;
}
// SRD rules content (CC-BY-4.0): the skill keeps a copy (references/<book>.json.gz); the repo has public/content
const rulesCache = {};
function loadRules(book) {
  if (rulesCache[book]) return rulesCache[book];
  const here = dirname(fileURLToPath(import.meta.url));
  for (const p of [join(here, `../references/${book}.json.gz`), join(here, `../public/content/${book}.json`), join(here, `../skill/battle-maps/references/${book}.json.gz`)]) {
    if (!existsSync(p)) continue;
    const buf = readFileSync(p);
    return (rulesCache[book] = JSON.parse(/\.gz$/.test(p) ? gunzipSync(buf).toString("utf8") : buf.toString("utf8")));
  }
  return null;
}
// Fill tokens that name an SRD monster, as the extension does on import
function resolveMonsters(tokens) {
  const notes = [];
  const out = tokens.map((t) => {
    if (!t.pending) return t;
    for (const b of t.book ? [t.book] : BUNDLED.map((x) => x.key)) {
      const data = loadRules(b);
      if (!data) { if (t.book) notes.push(`warning: ${t.id}: book "${t.book}" isn't included (only ${BUNDLED.map((x) => x.key).join(", ")}); Battle Tokens loads other books online`); continue; }
      const m = findMonster(data.monsters, t.monster);
      if (m) { notes.push(`${t.id}: sheet from ${m.name} (${b})`); return normalizeToken(applyMonster(t, m, t.pending)); }
    }
    if (!t.book || BUNDLED.some((x) => x.key === t.book)) notes.push(`warning: ${t.id}: no monster called "${t.monster}" in ${t.book || "the SRD books"} (node battlemap.mjs monsters ${t.monster.split(/\s+/)[0].toLowerCase()})`);
    return t;
  });
  return { tokens: out, notes };
}

// Built-in packs that ship with the extension (public/packs/packs.json; the skill keeps a
// copy as references/packs.json): their names work for everyone, no folder needed.
function builtinRows() {
  const here = dirname(fileURLToPath(import.meta.url));
  for (const p of [join(here, "../references/packs.json"), join(here, "../public/packs/packs.json"), join(here, "../skill/battle-maps/references/packs.json")]) {
    if (!existsSync(p)) continue;
    const rows = [];
    for (const pack of JSON.parse(readFileSync(p, "utf8"))) for (const rel of pack.files) {
      const path = `${pack.name}/${rel}`;
      rows.push({ path, cat: assetCategory(path), key: assetKey(path), name: assetName(path), w: assetWords(path) });
    }
    return rows;
  }
  return [];
}
function readAssetList(path) {
  if (!path) return builtinRows();
  const buf = readFileSync(path);
  const text = /\.gz$/i.test(path) ? gunzipSync(buf).toString("utf8") : buf.toString("utf8");
  const rows = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const p = line.split("\t").pop();
    rows.push({ path: p, cat: assetCategory(p), key: assetKey(p), name: assetName(p), w: assetWords(p) });
  }
  const own = new Set(rows.map((r) => r.key));
  return [...rows, ...builtinRows().filter((r) => !own.has(r.key))];
}
function nearest(rows, ref, n = 3) {
  const terms = assetWords(assetName(ref)).split(" ").filter((t) => t.length > 1);
  return rows.map((r) => ({ r, score: terms.filter((t) => r.w.includes(t)).length })).filter((x) => x.score).sort((a, b) => b.score - a.score).slice(0, n).map((x) => x.r.name);
}

const [cmd, file, ...rest] = process.argv.slice(2);
const argAll = process.argv.slice(3);
const opt = (name, d) => { const i = argAll.indexOf(`--${name}`); return i >= 0 ? (argAll[i + 1] && !argAll[i + 1].startsWith("--") ? argAll[i + 1] : true) : d; };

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
if (cmd === "assets") {
  const explicit = file && /\.(txt|gz)$/i.test(file) && existsSync(file);
  const listFile = explicit ? file : defaultAssetList();
  if (!listFile) console.error("(no asset list: searching only the built-in packs; Matt exports asset-list.txt from the editor)");
  const rows = readAssetList(listFile);
  const args = explicit ? rest : [file, ...rest].filter(Boolean);
  const terms = args.filter((r, i) => !r.startsWith("--") && !(args[i - 1] || "").startsWith("--")).map((t) => t.toLowerCase());
  const cat = typeof opt("cat") === "string" ? opt("cat") : "";
  const limit = +opt("limit", 40);
  // paths (strips for drawing along a line) only when asked for
  const hits = rows.filter((r) => (cat ? r.cat === cat : r.cat !== "path") && terms.every((t) => r.w.includes(t)))
    .map((r) => [matchScore(r.name, r.path, terms), r]).sort((a, b) => b[0] - a[0] || a[1].name.length - b[1].name.length || a[1].path.localeCompare(b[1].path)).map((x) => x[1]);
  for (const r of hits.slice(0, limit)) { const fp = footprint(r.name); console.log(`${r.cat || "?"}\t${fp ? `${fp[0]}x${fp[1]}` : "?"}\t${r.name}\t(${r.path})`); }
  console.log(`${hits.length} match${hits.length === 1 ? "" : "es"} of ${rows.length}${hits.length > limit ? ` (showing ${limit}; add words or --limit)` : ""}`);
  process.exit(0);
}
if (cmd === "monsters" || cmd === "monster") {
  const book = typeof opt("book") === "string" ? opt("book") : null;
  const books = book ? [book] : BUNDLED.map((b) => b.key);
  const args = [file, ...rest].filter((r, i, a) => r && !r.startsWith("--") && !(a[i - 1] || "").startsWith("--"));
  if (cmd === "monster") {
    const name = args.join(" ");
    for (const b of books) {
      const data = loadRules(b);
      const m = data && findMonster(data.monsters, name);
      if (m) { console.log(JSON.stringify(normalizeToken(monsterToken(m)), null, 2)); process.exit(0); }
    }
    console.error(`No monster "${name}" in ${books.join(", ")}.`); process.exit(1);
  }
  const words = args.map((w) => w.toLowerCase());
  const type = typeof opt("type") === "string" ? opt("type").toLowerCase() : "";
  const [lo, hi] = typeof opt("cr") === "string" ? opt("cr").split("-").map((v) => crNumber(v)) : [null, null];
  let n = 0;
  for (const b of books) {
    const data = loadRules(b);
    if (!data) { console.log(`${b}: not included here`); continue; }
    const hits = data.monsters.filter((m) => (!type || m.type === type) && (lo == null || (crNumber(m.cr) >= lo && crNumber(m.cr) <= (hi ?? lo))) && words.every((w) => `${m.name} ${m.type}`.toLowerCase().includes(w)));
    console.log(`${b} (${data.name}): ${hits.length}`);
    for (const m of hits.slice(0, 80)) console.log(`  ${m.name} | CR ${m.cr} | ${m.size} ${m.type} | AC ${m.ac} HP ${m.hp}`);
    if (hits.length > 80) console.log(`  … ${hits.length - 80} more`);
    n += hits.length;
  }
  process.exit(n ? 0 : 1);
}
if (cmd === "forge" && file) {
  const raw = JSON.parse(readFileSync(file, "utf8"));
  const { pack } = normalizePack(raw?.format === "battlemap/1" ? raw.tokens || [] : raw);
  pack.tokens = resolveMonsters(pack.tokens).tokens;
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
  const rm = resolveMonsters(pack.tokens);
  pack.tokens = rm.tokens;
  for (const note of rm.notes) { console.log(note); if (note.startsWith("warning")) tw.push(note); }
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
const listPath = typeof opt("assets") === "string" ? opt("assets") : opt("assets") === true ? defaultAssetList() : null;
const refs = [...map.objects.filter((o) => o.asset).map((o) => o.asset), ...[...map.terrain, ...map.rooms].filter((r) => r.texture).map((r) => r.texture), ...(map.baseTexture ? [map.baseTexture] : []), ...(map.tokens || []).filter((t) => t.art === "asset").map((t) => t.asset)];
if (refs.length) {
  if (listPath) {
    const rows = readAssetList(listPath);
    const keys = new Set(rows.map((r) => r.key));
    for (const ref of new Set(refs)) if (!keys.has(assetKey(ref))) issues.push(`asset "${ref}" isn't in ${basename(listPath)}${nearest(rows, ref).length ? ` (close: ${nearest(rows, ref).join(", ")})` : ""}`);
  }
  const noSize = map.objects.filter((o) => o.asset && !footprint(o.asset) && o.type === "asset");
  console.log(`assets: ${new Set(refs).size} used${listPath ? "" : " (pass --assets asset-list.txt to check names)"}; previews draw them as labelled boxes${noSize.length ? `; ${noSize.length} without a size in the name use their w/h` : ""}`);
}
for (const w of [...warnings, ...issues]) console.log("warning:", w);
const fog = fogWalls(map);
console.log(`${map.title}: ${map.width}x${map.height} squares | ${map.terrain.length} terrain, ${map.rooms.length} rooms, ${map.walls.length} walls, ${map.doors.length} doors, ${map.objects.length} objects, ${map.lights.length} lights | ${map.areas.length} keys: ${map.areas.map((a) => a.key).join(", ")} | fog: ${fog.length} wall lines, ${fog.reduce((n, l) => n + (l.doors?.length || 0), 0)} doors`);
// every piece of loot, to compare with the guide's treasure list
for (const m of map.markers) { const l = markerLoot(m); if (l.length) console.log(`loot at ${m.x},${m.y} "${m.label || "Loot"}": ${l.map((x) => x.name).join("; ")}`); }
for (const t of map.tokens || []) if (t.lists?.inventory?.length) console.log(`loot on ${t.id} (x${map.markers.filter((m) => m.token === t.id).reduce((n, m) => n + m.count, 0)} placed): ${t.lists.inventory.map((x) => x.name).join("; ")}`);
if (cmd === "check") process.exit(warnings.length || issues.length ? 2 : 0);

let createCanvas, loadImage;
try { ({ createCanvas, loadImage } = await import("@napi-rs/canvas")); }
catch { console.error("Rendering needs @napi-rs/canvas: run `npm install @napi-rs/canvas` next to this script (or use preview.py for a quick schematic)."); process.exit(3); }
if (cmd === "uvtt") {
  const data = await buildUvtt(map, { createCanvas, loadTexturePack: nodeTexturePack(loadImage) }, async (c) => (await c.encode("png")).toString("base64"));
  const outU = typeof opt("out") === "string" ? opt("out") : basename(file).replace(/(\.battlemap)?\.json$/i, "") + ".dd2vtt";
  writeFileSync(outU, JSON.stringify(data));
  console.log(`wrote ${outU} (${data.line_of_sight.length} walls, ${data.portals.length} doors, ${data.lights.length} lights, ${data.resolution.pixels_per_grid}px per square)`);
  process.exit(0);
}
const ppc = +opt("ppc", 60), gm = !!opt("gm", false), grid = !!opt("grid", false);
const out = typeof opt("out") === "string" ? opt("out") : basename(file).replace(/(\.battlemap)?\.json$/i, "") + (gm ? "-gm" : "") + ".png";
const canvas = await renderMap(map, { createCanvas, loadTexturePack: nodeTexturePack(loadImage) }, { ppc, gm, grid });
const fmt = out.endsWith(".webp") ? "webp" : out.endsWith(".jpg") ? "jpeg" : "png";
writeFileSync(out, await canvas.encode(fmt, fmt === "png" ? undefined : 88));
console.log(`wrote ${out} (${canvas.width}x${canvas.height})`);
