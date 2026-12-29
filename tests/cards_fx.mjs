// Compiles every condition effect and draws a contact sheet: node tests/cards_fx.mjs out.png
import CanvasKitInit from "canvaskit-wasm"; import { writeFileSync } from "node:fs";
import { sksl, deathSksl, turnSksl, LOOKS } from "../src/cards/fx.js"; import { SKINS } from "../src/cards/skins.js";
const CK = await CanvasKitInit(), S = 150, names = [...Object.keys(LOOKS), "burning", "chilled", "blessed", "hexed", "hasted", "something odd"];
const list = [...names.map((n) => [n, sksl({ conds: [n] })]), ["three+conc", sksl({ conds: ["poisoned", "restrained", "frightened", "stunned"], conc: true })], ["down", sksl({ down: true })], ...Object.keys(SKINS).map((k) => [`turn ${k}`, turnSksl(k)]), ...[0.1, 0.35, 0.65, 0.9].map((p) => [`death ${p}`, deathSksl, p])];
const cols = 8, surf = CK.MakeSurface(cols * S, Math.ceil(list.length / cols) * S), c = surf.getCanvas(); c.clear(CK.Color(70, 90, 70, 1)); let bad = 0;
list.forEach(([n, code, prog], i) => {
  const e = CK.RuntimeEffect.Make(code, (m) => { bad++; console.log(n, m); }); if (!e) return;
  const p = new CK.Paint(); c.save(); c.translate((i % cols) * S, Math.floor(i / cols) * S);
  p.setColor(CK.Color(161, 80, 60, 1)); c.drawCircle(S / 2, S / 2, S * 0.4, p); p.setColor(CK.Color(240, 220, 200, 1)); c.drawCircle(S / 2, S * 0.4, S * 0.14, p);
  p.setShader(e.makeShader([2.3, S, S, ...(prog == null ? [] : [prog])])); c.drawRect(CK.LTRBRect(0, 0, S, S), p); c.restore();
});
surf.flush(); if (process.argv[2]) writeFileSync(process.argv[2], surf.makeImageSnapshot().encodeToBytes()); console.log(list.length, "effects,", bad, "failed"); process.exit(bad ? 1 : 0);
