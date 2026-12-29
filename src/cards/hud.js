// The on-screen boss bars and party list, shown to everyone in the room.
import { OBR, unitsFrom, isToken, getSettings, getMine, getBattle, showCard, CHANNEL } from "./obr.js";
import { BATTLE_KEY, bloodied, order } from "./model.js";
import { NEXT } from "./layout.js";
import { hudState } from "./hudstate.js";
import { $, esc } from "./ui.js";
import { shield, light, SHIELD_DEFS } from "./shield.js";
import { followTheme } from "./theme.js";

const mode = new URLSearchParams(location.search).get("mode") || "boss";
let units = [], S = null, role = "PLAYER", battle = {};
const bar = (u) => `<i class="hpbar ${bloodied(u) ? "low" : ""}"><u style="width:${u.maxHp ? (100 * u.hp) / u.maxHp : 0}%"></u>${u.temp ? `<s style="width:${Math.min(100, (100 * u.temp) / (u.maxHp || 1))}%"></s>` : ""}</i>`;
const tags = (u) => [...u.conds.map((c) => c.n + (c.r ? ` ${c.r}` : "")), u.conc && `◆ ${u.conc}`].filter(Boolean).join(" · ");
// A steel flag with the portrait on it, hung from the rail
const FLAG = "M4 2H76V68L40 80L4 68Z", FIN = "M10 6H70V63.500L40 73.500L10 63.500Z".replaceAll(".500", ".5");
const flag = (x, i) => `<div class="flag ${x.on ? "on" : ""}"><svg viewBox="0 0 80 84" aria-hidden="true"><defs><clipPath id="f${i}"><path d="${FIN}"/></clipPath></defs><path d="${FLAG}" fill="url(#steel)" stroke="#15181d" stroke-width="1.5"/><path d="${FIN}" fill="var(--ground)" stroke="#0d0f13" stroke-width="1.5"/>${x.img ? `<image href="${esc(x.img)}" x="8" y="4" width="64" height="66" preserveAspectRatio="xMidYMid slice" clip-path="url(#f${i})"/>` : ""}${[[7.2, 6], [72.8, 6], [7.2, 64], [72.8, 64]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2" fill="url(#rivet)"/>`).join("")}${x.on ? light(`<path d="${FLAG}" {}/>`) : ""}${x.n > 1 ? `<rect x="46" y="50" width="28" height="17" rx="4" fill="#0d0f13" fill-opacity=".85"/><text x="60" y="63">×${x.n}</text>` : ""}</svg><b>${esc(x.name)}</b></div>`;
const load = async () => { S = { ...(await getSettings()), ...(await getMine(role)) }; draw(); };
function draw() {
  if (!S) return;
  const st = hudState(units, S, battle, role);
  document.body.className = `hud ${mode}`;
  if (mode === "next") {
    const n = st.next; if (!n) { $("hud").innerHTML = ""; return; }
    const k = innerHeight / NEXT.h, room = Math.max(1, Math.floor((innerWidth / k - NEXT.round + 2) / NEXT.w)), all = [...(n.now ? [{ ...n.now, on: true }] : []), ...n.then].slice(0, room);
    document.documentElement.style.setProperty("--k", k);
    $("hud").classList.toggle("top", S.myNextNames === "TOP");
    $("hud").innerHTML = `${SHIELD_DEFS}<div class="rail"></div><div class="flags"><div class="round"><small>Round</small><b>${n.round}</b></div>${all.map((x, i) => flag(x, i)).join("")}</div>`;
    return;
  }
  $("hud").innerHTML = mode === "boss"
    ? st.bosses.map((u) => `<div class="bossbar"><b>${esc(u.name)}</b><span>${S.bossNums === false ? "" : role === "GM" || S.enemyHp === "numbers" ? `${u.hp} / ${u.maxHp}` : !u.hp ? "Down" : bloodied(u) ? "Bloodied" : ""}</span>${bar(u)}<small>${esc(tags(u))}</small></div>`).join("")
    : SHIELD_DEFS + st.party.map((u) => shield(u, { turn: battle.on && battle.turn === u.id, gm: role === "GM" })).join("");
  $("hud").className = mode === "party" && (S.mySide === "TOP" || S.mySide === "BOTTOM") ? "flat" : "";
}
document.addEventListener("click", (e) => { const b = e.target.closest(".shield"); if (b && role === "GM") showCard(b.dataset.id); });
OBR.onReady(async () => {
  followTheme();
  role = await OBR.player.getRole(); battle = await getBattle(); units = unitsFrom(await OBR.scene.items.getItems(isToken)); await load();
  OBR.scene.items.onChange((i) => { units = unitsFrom(i); draw(); });
  OBR.scene.onMetadataChange((m) => { battle = m[BATTLE_KEY] || {}; draw(); });
  OBR.room.onMetadataChange(load);
  OBR.player.onChange((p) => { if (p.role !== role) { role = p.role; load(); } });
  OBR.broadcast.onMessage(CHANNEL, ({ data }) => { if (data?.type === "mine") load(); });
  addEventListener("resize", draw);
});
export { order };
