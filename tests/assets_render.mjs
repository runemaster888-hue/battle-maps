// Asset pictures in the renderer, with made-up stand-in images (no real asset art):
// node tests/assets_render.mjs /tmp/assets.png
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
import { renderMap } from "../src/render.js";
import { ASSET_IMAGES } from "../src/props.js";

const fake = (w, h, draw) => { const c = createCanvas(w, h); draw(c.getContext("2d"), w, h); return c; };
ASSET_IMAGES.set("test_table_round_2x2", { fw: 2, fh: 2, img: fake(400, 400, (x, w) => { x.fillStyle = "rgba(0,0,0,0.35)"; x.beginPath(); x.arc(w / 2 + 12, w / 2 + 16, w * 0.42, 0, 7); x.fill(); x.fillStyle = "#8a5a32"; x.beginPath(); x.arc(w / 2, w / 2, w * 0.42, 0, 7); x.fill(); x.strokeStyle = "#5a3a1f"; x.lineWidth = 8; x.stroke(); }) });
ASSET_IMAGES.set("test_bed_1x2", { fw: 1, fh: 2, img: fake(200, 400, (x, w, h) => { x.fillStyle = "#6a4a2a"; x.fillRect(10, 10, w - 20, h - 20); x.fillStyle = "#e8e0d0"; x.fillRect(25, 25, w - 50, 70); x.fillStyle = "#3a5a8a"; x.fillRect(20, 110, w - 40, h - 130); }) });
ASSET_IMAGES.set("test_tiles_texture", { fw: 2, fh: 2, img: fake(400, 400, (x, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? "#7a6e60" : "#8c8070"; x.fillRect(i * 100 + 2, j * 100 + 2, 96, 96); } }) });
ASSET_IMAGES.set("test_grass_texture", { fw: 4, fh: 4, img: fake(256, 256, (x, w) => { x.fillStyle = "#4f7a35"; x.fillRect(0, 0, w, w); x.fillStyle = "#6a9a45"; for (let i = 0; i < 300; i++) x.fillRect((i * 37) % w, (i * 91) % w, 3, 9); }) });

const map = {
  title: "Asset test", width: 14, height: 10, base: "dirt", baseTexture: "test_grass_texture",
  rooms: [{ shape: "rect", x: 2, y: 2, w: 8, h: 6, floor: "stone", texture: "test_tiles_texture", wall: "stone" }],
  doors: [{ from: [6, 8], to: [7, 8], type: "door" }],
  objects: [
    { asset: "Test_Table_Round_2x2", x: 4, y: 4 },
    { asset: "Test_Bed_1x2", x: 8.5, y: 4, rotation: 90 },
    { asset: "Test_Brazier", type: "brazier", x: 3.5, y: 6.5 },
    { asset: "Missing_Chest_1x1", x: 6.5, y: 6.5 },
    { type: "barrel", x: 12.5, y: 1.5 },
  ],
};
const a = await renderMap(map, { createCanvas }, { ppc: 50 });
const b = await renderMap(map, { createCanvas }, { ppc: 50, placeholders: false });
const out = createCanvas(a.width * 2 + 20, a.height);
const o = out.getContext("2d"); o.drawImage(a, 0, 0); o.drawImage(b, a.width + 20, 0);
writeFileSync(process.argv[2] || "/tmp/assets.png", await out.encode("png"));
console.log("ok");
