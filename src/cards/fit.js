// Drag four steel bars until Owlbear's own bars are all outside them
import { OBR, tell } from "./obr.js";
import { PLUGIN } from "./model.js";
import { DEFAULT_INSET, cleanInset } from "./layout.js";
import { followTheme } from "./theme.js";
import { $ } from "./ui.js";
const KEY = `${PLUGIN}:inset`, EDGE = { t: "Top", r: "Right", b: "Bottom", l: "Left" };
let inset; try { inset = JSON.parse(localStorage.getItem(KEY)); } catch { inset = null; }
const fix = (i) => cleanInset(i, innerWidth, innerHeight);
inset = fix(inset);
function draw() {
  const s = $("safe").style; s.top = `${inset.t}px`; s.right = `${inset.r}px`; s.bottom = `${inset.b}px`; s.left = `${inset.l}px`;
  for (const k of Object.keys(EDGE)) { $(`e-${k}`).setAttribute("aria-valuenow", inset[k]); $(`e-${k}`).firstElementChild.textContent = `${EDGE[k]} ${inset[k]}`; }
}
const move = (k, v) => { inset = fix({ ...inset, [k]: v }); draw(); };
for (const k of Object.keys(EDGE)) {
  const e = $(`e-${k}`);
  e.addEventListener("pointerdown", (p) => { e.setPointerCapture(p.pointerId); p.preventDefault(); e.focus(); });
  e.addEventListener("pointermove", (p) => { if (e.hasPointerCapture(p.pointerId)) move(k, k === "t" ? p.clientY : k === "b" ? innerHeight - p.clientY : k === "l" ? p.clientX : innerWidth - p.clientX); });
  e.addEventListener("keydown", (p) => { const d = { ArrowUp: k === "b" ? 4 : -4, ArrowDown: k === "b" ? -4 : 4, ArrowLeft: k === "r" ? 4 : -4, ArrowRight: k === "r" ? -4 : 4 }[p.key]; if (d) { p.preventDefault(); move(k, inset[k] + d); } });
}
$("reset").onclick = () => { inset = fix(DEFAULT_INSET); draw(); };
$("cancel").onclick = () => tell({ type: "close", win: "fit" });
$("save").onclick = () => { try { localStorage.setItem(KEY, JSON.stringify(inset)); } catch { /* defaults stay */ } tell({ type: "close", win: "fit" }); };
draw();
OBR.onReady(followTheme);
