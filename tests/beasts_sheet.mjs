// Big renders of the animals (and a few humanoids) for close inspection: node tests/beasts_sheet.mjs out.png [style] [keys…]
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
import { normalizeToken } from "../src/tokens/spec.js";
import { renderToken } from "../src/tokens/render.js";
const out = process.argv[2] || "/tmp/beasts.png";
const style = process.argv[3] || "topdown";
const list = process.argv.slice(4);
const items = (list.length ? list : ["wolf", "tiger", "bear", "giant_rat", "ape", "horse", "elk", "boar", "lion", "leopard"]).map((k) => {
  if (k === "boar") return { preset: "giant_rat", name: "Boar", look: { beastType: "boar", fur: "#5a4636" } };
  if (k === "lion") return { preset: "tiger", name: "Lion", look: { beastType: "cat", fur: "#c99a52", pattern: "mane" } };
  if (k === "leopard") return { preset: "tiger", name: "Leopard", look: { beastType: "cat", fur: "#d0a050", pattern: "spots" } };
  return { preset: k };
});
const cell = 340, cols = Math.min(5, items.length);
const c = createCanvas(cols * cell, Math.ceil(items.length / cols) * cell);
const ctx = c.getContext("2d");
for (let y = 0; y < c.height; y += 40) for (let x = 0; x < c.width; x += 40) { ctx.fillStyle = (x / 40 + y / 40) % 2 ? "#79726b" : "#6e6760"; ctx.fillRect(x, y, 40, 40); }
items.forEach((it, i) => {
  const t = normalizeToken({ ...it, style, seed: 11 + i, size: "medium" });
  const tc = renderToken(t, { createCanvas }, { px: 512 });
  ctx.drawImage(tc, (i % cols) * cell + 10, Math.floor(i / cols) * cell + 10, cell - 20, cell - 20);
  ctx.fillStyle = "#fff"; ctx.font = "13px DejaVu Sans"; ctx.fillText(t.name, (i % cols) * cell + 12, Math.floor(i / cols) * cell + 20);
});
writeFileSync(out, await c.encode("png"));
console.log("wrote", out);
