import { createCanvas, loadImage } from "@napi-rs/canvas";
import { loadPhotos } from "../src/photos.js";
import { nodeTexturePack } from "../tools/photos-node.mjs";
import { getTexture } from "../src/textures.js";
import { writeFileSync } from "node:fs";
// node tests/swatches.mjs [painted]  (photo pack by default)
const photo = process.argv[2] !== "painted";
const env = { createCanvas, loadTexturePack: nodeTexturePack(loadImage) };
if (photo) await loadPhotos(env);
const mats = ["flagstone","stone","marble","wood","cave","cobble","tile","grass","dirt","sand","water","lava","snow","ice","mud","gravel","marsh","ash","rock","deepwater"];
const ppc = 60, cols = 5;
const out = createCanvas(cols*260, Math.ceil(mats.length/cols)*260);
const ctx = out.getContext("2d");
mats.forEach((m,i)=>{ const t = getTexture(env, m, ppc, 5, photo); ctx.fillStyle = ctx.createPattern(t,"repeat"); ctx.save(); ctx.translate((i%cols)*260, Math.floor(i/cols)*260); ctx.fillRect(0,0,250,250); ctx.restore(); ctx.fillStyle="#fff"; ctx.font="16px DejaVu Sans"; ctx.fillText(m,(i%cols)*260+6, Math.floor(i/cols)*260+20); });
writeFileSync(photo ? "/tmp/textures.png" : "/tmp/textures-painted.png", await out.encode("png"));
