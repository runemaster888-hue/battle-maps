import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
import { renderMap } from "../src/render.js";
const map = { title: "s", width: 16, height: 8, base: "flagstone",
  rooms: [{ shape: "rect", x: 0, y: 0, w: 16, h: 8, floor: "flagstone", wall: "none" }],
  objects: [
    { type: "stairs", x: 2, y: 4, w: 2, h: 4 },
    { type: "stairs", x: 5, y: 3.5, w: 1, h: 3 },
    { type: "stairs", x: 9, y: 4, w: 2, h: 3, rotation: 90 },
    { type: "stairs", x: 13, y: 4, w: 3, h: 3, color: "#7a5a3a" },
  ] };
const c = await renderMap(map, { createCanvas }, { ppc: 70 });
writeFileSync(process.argv[2], await c.encode("png"));
