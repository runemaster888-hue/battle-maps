// Runs in everyone's browser: right-click menu, bars on tokens, and the card following the turn.
import { OBR, showCard, act, getBattle, getSettings, unitsFrom, isToken } from "./obr.js";
import { hudState, BOSS_H, MATE_H } from "./hudstate.js";
import { PLUGIN, K, UNIT_KEY, BATTLE_KEY, order } from "./model.js";
import { refresh, reset } from "./overlay.js";

// Boss bars at the top, party list at the side: open while there is something to show
const showing = {};
let hudJob = Promise.resolve(), role = "PLAYER";
const hud = () => { hudJob = hudJob.then(hudPass).catch((e) => console.warn("[battle-cards] hud", e)); };
async function place(mode, count, side) {
  const id = `${PLUGIN}/hud-${mode}`, was = showing[mode], key = count ? `${count}${side}` : "";
  if ((was || "") === key) return;
  if (was) await OBR.popover.close(id);
  showing[mode] = key;
  if (!count) return;
  const [w, h] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]), boss = mode === "boss";
  await OBR.popover.open({
    id, url: new URL(`hud.html?mode=${mode}`, location.href).href, width: boss ? Math.round(Math.min(620, w - 40)) : 216, height: count * (boss ? BOSS_H : MATE_H) + 4, hidePaper: true, disableClickAway: true, anchorReference: "POSITION", marginThreshold: 0,
    anchorPosition: boss ? { left: w / 2, top: 64 } : { left: side === "RIGHT" ? w - 10 : 10, top: h / 2 }, transformOrigin: boss ? { horizontal: "CENTER", vertical: "TOP" } : { horizontal: side, vertical: "CENTER" },
  });
}
async function hudPass() {
  if (!(await OBR.scene.isReady())) { await place("boss", 0); return place("party", 0); }
  const s = await getSettings(), st = hudState(unitsFrom(await OBR.scene.items.getItems(isToken)), s, await getBattle(), role);
  await place("boss", st.bosses.length); await place("party", st.party.length, s.partySide);
}

OBR.onReady(async () => {
  role = await OBR.player.getRole();
  const icon = new URL("icon.svg", location.href).href, token = [{ key: "type", value: "IMAGE" }], draw = () => { refresh(role); hud(); };
  const layers = [{ key: "layer", value: "CHARACTER", coordinator: "||" }, { key: "layer", value: "MOUNT" }];
  OBR.player.onChange((p) => { if (p.role !== role) { role = p.role; draw(); } });
  await OBR.contextMenu.create({
    id: `${PLUGIN}/open`,
    icons: [
      { icon, label: "Battle card", filter: { roles: ["GM"], every: token, some: layers, max: 1 } },
      { icon, label: "Battle card", filter: { roles: ["PLAYER"], permissions: ["UPDATE"], every: [...token, { key: ["metadata", K.maxHp], value: undefined, operator: "!=" }], some: layers, max: 1 } },
    ],
    onClick: (c) => showCard(c.items[0].id),
  });
  const sheet = { key: ["metadata", K.maxHp], value: undefined, operator: "!=" }, inFight = ["metadata", UNIT_KEY, "in"];
  await OBR.contextMenu.create({
    id: `${PLUGIN}/join`,
    icons: [
      { icon, label: "Leave battle", filter: { roles: ["GM"], every: [...token, { key: inFight, value: true }] } },
      { icon, label: "Add to battle", filter: { roles: ["GM"], every: [...token, sheet] } },
    ],
    onClick: (c) => { const ids = c.items.map((i) => i.id), on = !c.items.every((i) => i.metadata[UNIT_KEY]?.in); act((units) => { for (const u of units) if (ids.includes(u.id)) u.in = on; }); },
  });
  OBR.scene.items.onChange(draw);
  OBR.room.onMetadataChange(draw);
  let turn = (await OBR.scene.isReady()) ? (await getBattle()).turn : null;
  OBR.scene.onMetadataChange(async (m) => {
    draw();
    const now = m[BATTLE_KEY]?.turn;
    if (now === turn) return;
    turn = now;
    if (role === "GM" && now && (await getSettings()).follow) OBR.broadcast.sendMessage(`${PLUGIN}/local`, { type: "turn", id: now }, { destination: "LOCAL" });
  });
  OBR.scene.onReadyChange((r) => { reset(); if (r) draw(); else hud(); });
  draw();
});
export { order };
