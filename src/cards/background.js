// Runs in everyone's browser: right-click menu, bars on tokens, and the card following the turn.
import { OBR, showCard, act, getBattle, getSettings } from "./obr.js";
import { PLUGIN, K, UNIT_KEY, BATTLE_KEY, order } from "./model.js";
import { refresh, reset } from "./overlay.js";

OBR.onReady(async () => {
  let role = await OBR.player.getRole();
  const icon = new URL("icon.svg", location.href).href, token = [{ key: "type", value: "IMAGE" }], draw = () => refresh(role);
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
  OBR.scene.onReadyChange((r) => { reset(); if (r) draw(); });
  draw();
});
export { order };
