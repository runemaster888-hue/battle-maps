globalThis.window = { addEventListener() {}, removeEventListener() {}, parent: { postMessage() {} }, location: { search: "?obrref=" + Buffer.from("https://www.owlbear.rodeo room1").toString("base64"), href: "http://x/" } };
globalThis.document = { referrer: "" };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { buildSceneItems, fakeReady } = await import("./build/obr_items_entry.js");
const { normalize } = await import("../src/spec.js");
import { readFileSync } from "node:fs";
fakeReady();
const S = "com.battle-system.smoke";
for (const f of ["examples/cult-cellar.json", "examples/forest-road.json", "examples/settlement-arena.json"]) {
  const map = normalize(JSON.parse(readFileSync(f, "utf8"))).map;
  const items = buildSceneItems(map, { fog: "smoke" });
  const kinds = {};
  for (const it of items) { const k = it.metadata["io.github.runemaster888-hue.battle-maps/kind"]; kinds[k] = (kinds[k] || 0) + 1; }
  console.log(f, kinds);
  const lines = items.filter((i) => i.metadata[`${S}/isVisionLine`]);
  const bad = lines.filter((l) => l.type !== "CURVE" || l.layer !== "POINTER" || l.visible !== false || !l.locked || l.position.x !== 0 || l.position.y !== 0 || l.metadata[`${S}/doubleSided`] !== true || typeof l.metadata[`${S}/blocking`] !== "boolean");
  console.log("  vision lines:", lines.length, "malformed:", bad.length);
  for (const d of lines.filter((l) => l.metadata[`${S}/isDoor`])) console.log("  door", d.points.map((p) => [p.x / 150, p.y / 150]), "blocking", d.metadata[`${S}/blocking`], d.name);
  for (const w of lines.filter((l) => l.metadata[`${S}/isWindow`])) console.log("  window", w.points.length, "pts", w.points.slice(0, 2).map((p) => [+(p.x / 150).toFixed(2), +(p.y / 150).toFixed(2)]), w.name);
  const lt = items.find((i) => i.metadata["io.github.runemaster888-hue.battle-maps/kind"] === "light");
  if (lt) console.log("  light marker:", JSON.stringify({ name: lt.name, layer: lt.layer, visible: lt.visible, locked: lt.locked }));
}
