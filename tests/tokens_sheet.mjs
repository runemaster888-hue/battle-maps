// Render every token preset in both styles onto one sheet: node tests/tokens_sheet.mjs [out.png] [style]
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
import { PRESETS } from "../src/tokens/catalog.js";
import { normalizeToken, randomize } from "../src/tokens/spec.js";
import { renderToken } from "../src/tokens/render.js";

const out = process.argv[2] || "/tmp/tokens.png";
const only = process.argv[3] || "";
const keys = Object.keys(PRESETS);
const styles = only ? [only] : ["topdown", "portrait"];
const cell = 190, cols = 7;
const rows = Math.ceil(keys.length / cols) * styles.length;
const c = createCanvas(cols * cell, rows * cell);
const ctx = c.getContext("2d");
ctx.fillStyle = "#6b6560"; ctx.fillRect(0, 0, c.width, c.height);
for (let y = 0; y < c.height; y += 30) for (let x = 0; x < c.width; x += 30) { ctx.fillStyle = (x / 30 + y / 30) % 2 ? "#716b66" : "#665f5a"; ctx.fillRect(x, y, 30, 30); }
const env = { createCanvas };
let row0 = 0;
for (const style of styles) {
  keys.forEach((key, i) => {
    let t = normalizeToken({ preset: key, style, seed: 7 + i });
    if (process.env.RANDOM) t = randomize(t, 1000 + i);
    const tc = renderToken(t, env, { px: 256, number: i % 5 === 1 ? 3 : 0 });
    const x = (i % cols) * cell, y = (row0 + Math.floor(i / cols)) * cell;
    const s = cell - 26;
    ctx.drawImage(tc, x + 13, y + 6, s, s);
    ctx.fillStyle = "#fff"; ctx.font = "12px DejaVu Sans"; ctx.textAlign = "center";
    ctx.fillText(`${t.name} (${style === "portrait" ? "P" : "T"})`, x + cell / 2, y + cell - 6);
  });
  row0 += Math.ceil(keys.length / cols);
}
writeFileSync(out, await c.encode("png"));
console.log("wrote", out, c.width, c.height);
