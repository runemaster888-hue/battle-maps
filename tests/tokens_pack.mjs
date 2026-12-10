// Render the tokens that ship with the example maps: node tests/tokens_pack.mjs out.png
import { createCanvas } from "@napi-rs/canvas";
import { readFileSync, writeFileSync } from "node:fs";
import { normalize } from "../src/spec.js";
import { renderToken } from "../src/tokens/render.js";
const toks = ["cult-cellar", "forest-road", "arcite-cavern", "settlement-arena"].flatMap((f) => normalize(JSON.parse(readFileSync(`examples/${f}.json`))).map.tokens);
const c = createCanvas(toks.length * 210, 230); const ctx = c.getContext("2d");
ctx.fillStyle = "#2a2d3a"; ctx.fillRect(0, 0, c.width, c.height);
toks.forEach((t, i) => { ctx.drawImage(renderToken(t, { createCanvas }, { px: 256 }), i * 210 + 5, 5, 200, 200); ctx.fillStyle = "#fff"; ctx.font = "13px DejaVu Sans"; ctx.textAlign = "center"; ctx.fillText(t.name, i * 210 + 105, 222); });
writeFileSync(process.argv[2] || "/tmp/pack.png", await c.encode("png"));
