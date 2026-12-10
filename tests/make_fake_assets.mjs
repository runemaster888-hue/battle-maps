// A small made-up asset folder named like a Forgotten Adventures collection (no real art)
import { createCanvas } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
const root = process.argv[2] || "/tmp/fakefa";
const make = (rel, w, h, draw, fmt = "png") => {
  const c = createCanvas(w, h); draw(c.getContext("2d"), w, h);
  const p = `${root}/${rel}.${fmt}`; mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, c.encodeSync(fmt === "webp" ? "webp" : "png"));
};
const round = (col) => (x, w, h) => { x.fillStyle = "rgba(0,0,0,0.3)"; x.beginPath(); x.ellipse(w / 2 + 8, h / 2 + 10, w * 0.42, h * 0.42, 0, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.42, h * 0.42, 0, 0, 7); x.fill(); x.strokeStyle = "#3a2a1a"; x.lineWidth = 6; x.stroke(); };
const box = (col, inner) => (x, w, h) => { x.fillStyle = col; x.fillRect(8, 8, w - 16, h - 16); x.fillStyle = inner; x.fillRect(w * 0.15, h * 0.1, w * 0.7, h * 0.25); x.strokeStyle = "#222"; x.lineWidth = 5; x.strokeRect(8, 8, w - 16, h - 16); };
const tiles = (a, b) => (x, w, h) => { const n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect((i * w) / n + 2, (j * h) / n + 2, w / n - 4, h / n - 4); } };
make("Assets/Furniture/Tables/Table_Round_Wooden_A1_2x2", 400, 400, round("#8a5a32"));
make("Assets/Furniture/Tables/Table_Round_Wooden_A1_2x2", 400, 400, round("#8a5a32"), "webp");
make("Assets/Furniture/Beds/Bed_Double_Blue_A1_2x3", 400, 600, box("#3a5a8a", "#e8e0d0"));
make("Assets/Furniture/Chairs/Chair_Wooden_A1_1x1", 200, 200, box("#6a4a2a", "#8a6a4a"));
make("Assets/Containers/Barrels/Barrel_Wooden_A1", 200, 200, round("#7a5030"));
make("Assets/Lighting/Brazier_Iron_Lit_A1_1x1", 200, 200, round("#ff9a30"));
make("Textures/Floors/Stone_Tiles_Grey_A_Texture", 800, 800, tiles("#77706a", "#8a837c"));
make("Textures/Ground/Grass_Lush_A_Texture", 512, 512, tiles("#4f7a35", "#5a8a3c"));
make("Tokens/Humanoids/Cultist_Red_Robe_A1", 400, 400, round("#a1302a"));
make("Tokens/Beasts/Wolf_Grey_A1", 400, 400, round("#8a8a8a"));
console.log("made", root);
