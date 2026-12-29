// The on-screen boss bars and party list, shown to everyone in the room.
import { OBR, unitsFrom, isToken, getSettings, getBattle, showCard } from "./obr.js";
import { BATTLE_KEY, bloodied, order } from "./model.js";
import { hudState } from "./hudstate.js";
import { $, esc } from "./ui.js";
import { shield, SHIELD_DEFS } from "./shield.js";
import { followTheme } from "./theme.js";

const mode = new URLSearchParams(location.search).get("mode") || "boss";
let units = [], S = null, role = "PLAYER", battle = {};
const bar = (u) => `<i class="hpbar ${bloodied(u) ? "low" : ""}"><u style="width:${u.maxHp ? (100 * u.hp) / u.maxHp : 0}%"></u>${u.temp ? `<s style="width:${Math.min(100, (100 * u.temp) / (u.maxHp || 1))}%"></s>` : ""}</i>`;
const tags = (u) => [...u.conds.map((c) => c.n + (c.r ? ` ${c.r}` : "")), u.conc && `◆ ${u.conc}`].filter(Boolean).join(" · ");
function draw() {
  if (!S) return;
  const st = hudState(units, S, battle, role);
  document.body.className = `hud ${mode}`;
  if (mode === "next") {
    const n = st.next, who = (x, label, cls) => `<span class="nx1 ${cls}">${x.img ? `<img src="${esc(x.img)}" alt="">` : ""}<span><small>${label}</small><b>${esc(x.name)}</b></span></span>`;
    $("hud").innerHTML = n ? `<div class="nextbar"><strong>Round ${n.round}</strong>${n.now ? who(n.now, "Now", "now") : ""}${n.then.map((x, i) => who(x, i ? "Then" : "Up next", i ? "later" : "")).join("")}</div>` : "";
    return;
  }
  $("hud").innerHTML = mode === "boss"
    ? st.bosses.map((u) => `<div class="bossbar"><b>${esc(u.name)}</b><span>${S.bossNums === false ? "" : role === "GM" || S.enemyHp === "numbers" ? `${u.hp} / ${u.maxHp}` : !u.hp ? "Down" : bloodied(u) ? "Bloodied" : ""}</span>${bar(u)}<small>${esc(tags(u))}</small></div>`).join("")
    : SHIELD_DEFS + st.party.map((u) => shield(u, { turn: battle.on && battle.turn === u.id, gm: role === "GM" })).join("");
  $("hud").className = mode === "party" && (S.partySide === "TOP" || S.partySide === "BOTTOM") ? "flat" : "";
}
document.addEventListener("click", (e) => { const b = e.target.closest(".shield"); if (b && role === "GM") showCard(b.dataset.id); });
OBR.onReady(async () => {
  followTheme();
  role = await OBR.player.getRole(); S = await getSettings(); battle = await getBattle(); units = unitsFrom(await OBR.scene.items.getItems(isToken)); draw();
  OBR.scene.items.onChange((i) => { units = unitsFrom(i); draw(); });
  OBR.scene.onMetadataChange((m) => { battle = m[BATTLE_KEY] || {}; draw(); });
  OBR.room.onMetadataChange(async () => { S = await getSettings(); draw(); });
  OBR.player.onChange((p) => { role = p.role; draw(); });
});
export { order };
