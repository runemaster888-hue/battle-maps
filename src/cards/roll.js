// The roll panel's page
import { OBR, CHANNEL, answerFor, closeWin, tell, getMine, setMine } from "./obr.js";
import { ROLL_W, ROLL_SIZES } from "./rolls.js";
import { followTheme } from "./theme.js";
import { $, esc } from "./ui.js";

let R = null, mine = {}, role = "PLAYER", timer = null, over = false;
const wait = () => { clearTimeout(timer); const n = +mine.myRollTime; if (n && R && !over) timer = setTimeout(() => closeWin("roll"), n * 1000); };
function draw() {
  if (!R) return;
  document.documentElement.style.setProperty("--k", innerWidth / ROLL_W);
  const i = ROLL_SIZES.indexOf(+mine.myRollSize);
  $("roll").innerHTML = `<header>${R.img ? `<img src="${esc(R.img)}" alt="">` : ""}<div><b>${esc(R.what)}</b><small>${esc([R.who, R.priv ? "only you see this" : ""].filter(Boolean).join(" · "))}</small></div><button data-r="down" aria-label="Smaller" ${i <= 0 ? "disabled" : ""}>−</button><button data-r="up" aria-label="Bigger" ${i === ROLL_SIZES.length - 1 ? "disabled" : ""}>+</button><button data-r="close" aria-label="Close">×</button></header>
   ${R.blocks.length ? `<div class="big">${R.blocks.map((b) => `<div class="${b.tone}"><small>${esc(b.l)}</small><strong>${esc(b.n)}</strong><span>${esc(b.s)}</span></div>`).join("")}</div>` : ""}
   ${R.list.length ? `<ul>${R.list.map((x) => `<li class="${x.tone}"><b>${esc(x.l)}</b><small>${esc(x.s)}</small>${x.n !== "" ? `<strong>${esc(x.n)}</strong>` : ""}${x.mark ? `<em>${esc(x.mark)}</em>` : ""}</li>`).join("")}</ul>` : ""}${R.foot ? `<p>${esc(R.foot)}</p>` : ""}`;
}
const size = (by) => { const i = Math.max(0, Math.min(ROLL_SIZES.length - 1, ROLL_SIZES.indexOf(+mine.myRollSize) + by)); mine.myRollSize = ROLL_SIZES[i]; setMine(role, { myRollSize: ROLL_SIZES[i] }); };
document.addEventListener("click", (e) => { const b = e.target.closest("[data-r]")?.dataset.r; if (b === "close") closeWin("roll"); if (b === "up") size(1); if (b === "down") size(-1); });
document.addEventListener("pointerenter", () => { over = true; clearTimeout(timer); }, true);
document.documentElement.addEventListener("pointerleave", () => { over = false; wait(); });
addEventListener("resize", draw);
OBR.onReady(async () => {
  role = await OBR.player.getRole(); mine = await getMine(role); followTheme(); answerFor("roll");
  OBR.broadcast.onMessage(CHANNEL, async ({ data }) => {
    if (data?.type === "roll-show") { R = data.roll; draw(); wait(); }
    if (data?.type === "mine") { mine = await getMine(role); draw(); wait(); }
  });
  tell({ type: "hello", win: "roll" });
});
