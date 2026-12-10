import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
import { normalizeToken } from "../src/tokens/spec.js";
import { renderToken } from "../src/tokens/render.js";
const list = process.argv.slice(3);
const c = createCanvas(list.length * 400, 400); const ctx = c.getContext("2d");
ctx.fillStyle = "#6b6560"; ctx.fillRect(0, 0, c.width, 400);
list.forEach((spec, i) => { const [preset, style] = spec.split(":"); const t = normalizeToken({ preset, style: style || "topdown", seed: 3 }); ctx.drawImage(renderToken(t, { createCanvas }, { px: 512 }), i * 400 + 4, 4, 392, 392); });
writeFileSync(process.argv[2], await c.encode("png"));
