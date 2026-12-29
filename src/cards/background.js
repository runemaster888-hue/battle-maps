// Runs in everyone's browser: right-click menu, bars on tokens, and the card following the turn.
import { OBR, act, getBattle, getSettings, CHANNEL } from "./obr.js";
import { startWindows, setRole, arrange, openCard, toggleTracker, closeWindow, openFit, setCard, hello, groupSave, saveOpened, popRoll } from "./windows.js";
import { PLUGIN, K, UNIT_KEY, BATTLE_KEY, order } from "./model.js";
import { ROLLS, cleanRoll } from "./rolls.js";
import { makeGroup } from "./turns.js";
import { refresh, reset } from "./overlay.js";

let role = "PLAYER";

OBR.onReady(async () => {
  role = await OBR.player.getRole(); setRole(role); startWindows();
  const icon = new URL("icon.svg", location.href).href, token = [{ key: "type", value: "IMAGE" }], draw = () => { refresh(role); arrange(); };
  const layers = [{ key: "layer", value: "CHARACTER", coordinator: "||" }, { key: "layer", value: "MOUNT" }];
  OBR.player.onChange((p) => { if (p.role !== role) { role = p.role; setRole(role); draw(); } });
  await OBR.contextMenu.create({
    id: `${PLUGIN}/open`,
    icons: [
      { icon, label: "Battle card", filter: { roles: ["GM"], every: token, some: layers, max: 1 } },
      { icon, label: "Battle card", filter: { roles: ["PLAYER"], permissions: ["UPDATE"], every: [...token, { key: ["metadata", K.maxHp], value: undefined, operator: "!=" }], some: layers, max: 1 } },
    ],
    onClick: (c) => openCard(c.items[0].id),
  });
  const sheet = { key: ["metadata", K.maxHp], value: undefined, operator: "!=" }, inFight = ["metadata", UNIT_KEY, "in"];
  await OBR.contextMenu.create({
    id: `${PLUGIN}/join`,
    icons: [
      { icon, label: "Leave battle", filter: { roles: ["GM"], every: [...token, { key: inFight, value: true }] } },
      { icon, label: "Add to battle", filter: { roles: ["GM"], every: [...token, sheet] } },
    ],
    onClick: (c) => { const ids = c.items.map((i) => i.id), on = !c.items.every((i) => i.metadata[UNIT_KEY]?.in); act((units) => { for (const u of units) if (ids.includes(u.id)) { u.in = on; if (on) u.res = false; else u.init = null; } }); },
  });
  await OBR.contextMenu.create({
    id: `${PLUGIN}/save`,
    icons: [{ icon, label: "Group save", filter: { roles: ["GM"], every: [...token, sheet] } }],
    onClick: (c) => groupSave(c.items.map((i) => i.id)),
  });
  await OBR.contextMenu.create({
    id: `${PLUGIN}/group`,
    icons: [{ icon, label: "Group enemies", filter: { roles: ["GM"], min: 2, every: [...token, sheet] } }],
    onClick: (c) => act(async (units) => { const g = makeGroup(units, c.items.map((i) => i.id), { shared: (await getSettings()).groupInit }); return { log: g ? [`Grouped as ${g}.`] : [] }; }),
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
  OBR.scene.onReadyChange((r) => { reset(); if (r) draw(); else { closeWindow("card"); arrange(); } });
  // Our windows ask for things here, since only this page is always running
  OBR.broadcast.onMessage(CHANNEL, ({ data }) => {
    if (data?.type === "open-card") openCard(data.id);
    if (data?.type === "close") closeWindow(data.win);
    if (data?.type === "toggle-tracker") toggleTracker();
    if (data?.type === "fit") openFit();
    if (data?.type === "card-id") setCard(data.id);
    if (data?.type === "hello") hello(data.win);
    if (data?.type === "arrange" || data?.type === "mine") arrange();
    if (data?.type === "mine") refresh(role); // the turn ring follows the theme
    if (data?.type === "save-open") saveOpened();
    if (data?.type === "roll") popRoll(cleanRoll(data.roll));
  });
  OBR.broadcast.onMessage(ROLLS, ({ data }) => popRoll(cleanRoll(data)));
  // Clicking our icon opens the tracker as its own window, clear of Owlbear's bars, not Owlbear's drop-down
  OBR.action.onOpenChange((on) => { if (on) { toggleTracker(); OBR.action.close(); } });
  draw();
});
export { order };
