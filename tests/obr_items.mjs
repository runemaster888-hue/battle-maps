// Check the Owlbear scene items built for a map (no Owlbear needed).
globalThis.window = { addEventListener() {}, removeEventListener() {}, parent: { postMessage() {} }, location: { search: "?obrref=" + Buffer.from("https://www.owlbear.rodeo room1").toString("base64"), href: "http://x/" } };
globalThis.document = { referrer: "" };
const { buildSceneItems, fakeReady } = await import("./build/obr_items_entry.js");
fakeReady();
const { normalize } = await import("../src/spec.js");
import { readFileSync } from "node:fs";
for (const f of ["examples/cult-cellar.json", "examples/forest-road.json"]) {
  const map = normalize(JSON.parse(readFileSync(f, "utf8"))).map;
  const items = buildSceneItems(map, { fog: "dynamic" });
  const by = {};
  for (const it of items) by[it.metadata["io.github.runemaster888-hue.battle-maps/kind"]] = (by[it.metadata["io.github.runemaster888-hue.battle-maps/kind"]] || 0) + 1;
  console.log(f, by);
  // verify door markers land on the door endpoints
  for (const it of items.filter((i) => i.metadata["rodeo.owlbear.dynamic-fog/doors"])) {
    const pts = it.points.map((p) => ({ x: p.x + it.position.x, y: p.y + it.position.y }));
    if (it.style.closed) pts.push(pts[0]);
    const at = (d) => { let acc = 0; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y); if (acc + L >= d - 1e-6) { const t = (d - acc) / L; return [(a.x + (b.x - a.x) * t) / 150, (a.y + (b.y - a.y) * t) / 150]; } acc += L; } return null; };
    for (const d of it.metadata["rodeo.owlbear.dynamic-fog/doors"]) console.log("  door", at(d.start.distance).map((v) => +v.toFixed(3)), "->", at(d.end.distance).map((v) => +v.toFixed(3)), d.open ? "open" : "closed", "| layer", it.layer, "type", it.type, "tension", it.style.tension);
  }
  const sample = items.find((i) => i.layer === "FOG");
  if (sample) console.log("  sample wall:", JSON.stringify({ type: sample.type, layer: sample.layer, pos: sample.position, n: sample.points.length, style: sample.style, locked: sample.locked }));
  const light = items.find((i) => i.metadata["rodeo.owlbear.dynamic-fog/light"]);
  if (light) console.log("  sample light:", JSON.stringify({ type: light.type, pos: light.position, cfg: light.metadata["rodeo.owlbear.dynamic-fog/light"], visible: light.visible }));
  const txt = items.find((i) => i.type === "TEXT");
  if (txt) console.log("  sample label:", JSON.stringify({ text: txt.text.plainText, pos: txt.position, visible: txt.visible, layer: txt.layer }));
}
