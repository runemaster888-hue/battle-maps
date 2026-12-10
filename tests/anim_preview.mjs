// Compile each example's animation shader with CanvasKit (Skia, same engine as
// Owlbear) and render frames over the rendered map.
//   node tests/anim_preview.mjs examples/arcite-cavern.json /tmp/frames 40 24
import CanvasKitInit from "canvaskit-wasm";
import { createCanvas } from "@napi-rs/canvas";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { normalize } from "../src/spec.js";
import { renderMap } from "../src/render.js";
import { buildAnimSpec, animSksl } from "../src/anim.js";

const [file, outDir, ppcArg, framesArg, fpsArg, cropArg] = process.argv.slice(2);
const crop = cropArg ? cropArg.split(",").map(Number) : null; // x,y,w,h in squares
const ppc = +(ppcArg || 40), frames = +(framesArg || 1), fps = +(fpsArg || 12);
const CK = await CanvasKitInit();
const map = normalize(JSON.parse(readFileSync(file, "utf8"))).map;
const spec = buildAnimSpec(map);
if (!spec) { console.log("nothing animated"); process.exit(0); }
const sksl = animSksl(spec);
let err = null;
const eff = CK.RuntimeEffect.Make(sksl, (e) => (err = e));
console.log(`${map.title}: ${spec.r.length} regions, ${spec.p.length} points, spec ${JSON.stringify(spec).length} bytes, sksl ${sksl.length} chars, compiled: ${!!eff}`);
if (!eff) { console.log(err); writeFileSync("/tmp/failed.sksl", sksl); process.exit(1); }
if (!outDir) process.exit(0);
mkdirSync(outDir, { recursive: true });
const base = await renderMap(map, { createCanvas }, { ppc });
const img = CK.MakeImageFromEncoded(await base.encode("png"));
const W = base.width, H = base.height;
const [cx, cy, cw, ch] = crop ? crop.map((v) => v * ppc) : [0, 0, W, H];
const surf = CK.MakeSurface(cw, ch);
const c = surf.getCanvas();
c.translate(-cx, -cy);
for (let f = 0; f < frames; f++) {
  const t = f / fps;
  c.drawImage(img, 0, 0, null);
  const shader = eff.makeShader([t, W, H]);
  const paint = new CK.Paint();
  paint.setShader(shader);
  paint.setBlendMode(CK.BlendMode.Plus);
  c.drawRect(CK.XYWHRect(0, 0, W, H), paint);
  surf.flush();
  const png = surf.makeImageSnapshot().encodeToBytes();
  writeFileSync(`${outDir}/f${String(f).padStart(4, "0")}.png`, png);
  shader.delete(); paint.delete();
}
console.log(`wrote ${frames} frames to ${outDir}`);
