import { createCanvas } from "@napi-rs/canvas";
import { drawProp } from "../src/props.js";
import { rngFor } from "../src/noise.js";
import { PROPS } from "../src/catalog.js";
import { writeFileSync } from "node:fs";
const types = Object.keys(PROPS);
const cols = 8, cell = 180;
const c = createCanvas(cols * cell, Math.ceil(types.length / cols) * cell);
const ctx = c.getContext("2d");
ctx.fillStyle = "#6b6158"; ctx.fillRect(0, 0, c.width, c.height);
types.forEach((t, i) => {
  const d = PROPS[t]; const u = (cell * 0.8) / Math.max(d.w, d.h);
  const x = (i % cols) * cell + cell / 2, y = Math.floor(i / cols) * cell + cell / 2;
  drawProp(ctx, { type: t, x: x / u, y: y / u, w: d.w, h: d.h, rotation: 0 }, u, rngFor("t", t));
  ctx.fillStyle = "#fff"; ctx.font = "13px DejaVu Sans"; ctx.fillText(t, (i % cols) * cell + 4, Math.floor(i / cols) * cell + 14);
});
writeFileSync("/tmp/props.png", await c.encode("png"));
