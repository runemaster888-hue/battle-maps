// Runs in everyone's browser: right-click menu, bars on tokens, and the card following the turn.
import { OBR, act, getBattle, getSettings, getMine, tell, CHANNEL } from "./obr.js";
import { skinId } from "./skins.js";
import { startWindows, setRole, arrange, openCard, toggleTracker, closeWindow, openFit, setCard, hello, groupSave, saveOpened, popRoll, placing } from "./windows.js";
import { PLUGIN, K, UNIT_KEY, BATTLE_KEY, order } from "./model.js";
import { ROLLS, cleanRoll } from "./rolls.js";
import { makeGroup } from "./turns.js";
import { refresh, reset } from "./overlay.js";
import { startDdb } from "./ddb.js";
import { tend, restore } from "./tend.js";
import { SPELL_KEY, AREA_KEY, isArea, inside } from "./area.js";
import { isUnit } from "./obr.js";

let role = "PLAYER";

OBR.onReady(async () => {
  role = await OBR.player.getRole(); setRole(role); startWindows();
  const icon = new URL("icon.svg", location.href).href, token = [{ key: "type", value: "IMAGE" }], draw = () => { refresh(role); arrange(); if (role === "GM") { tend(); tidy(); } };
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
  await OBR.contextMenu.create({
    id: `${PLUGIN}/area`,
    icons: [{ icon, label: "Save for everyone inside", filter: { roles: ["GM"], max: 1, every: [{ key: ["metadata", SPELL_KEY], value: undefined, operator: "!=" }] } }],
    onClick: (c) => areaSave(c.items[0].id),
  });
  startDdb(() => role === "GM");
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
    if (data?.type === "theme?" || data?.type === "mine") getMine(role).then((m) => tell({ type: "theme", id: skinId(m.myTheme) })); // for Owlbot, which dresses to match
    if (data?.type === "open-card") openCard(data.id);
    if (data?.type === "close") { closeWindow(data.win); if (data.win === "card") callOff(); }
    if (data?.type === "placing") placing(!!data.on);
    if (data?.type === "area-save") areaSave(data.id);
    if (data?.type === "undone" && role === "GM") restore();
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
// Everyone standing in a spell area makes a save; the spell's own save is filled in when it came from a card
async function areaSave(id) {
  const items = await OBR.scene.items.getItems(), area = items.find((i) => i.id === id && isArea(i)); if (!area) return;
  const s = await getSettings(), sv = area.metadata[AREA_KEY]?.sv, ids = inside(area, items.filter((i) => isUnit(i) && !(area.attachedTo && i.id === area.attachedTo)), await OBR.scene.grid.getDpi(), s.areaRule);
  if (!ids.length) return OBR.notification.show(`Nobody is in ${area.name}.`, "INFO");
  groupSave(ids, sv ? { ...sv, name: area.name } : null);
}
// The card was closed while an area was still being aimed or not cast yet
async function callOff() {
  placing(false);
  await OBR.broadcast.sendMessage("com.runemaster888-hue.spell-effects/cast", { cancel: true }, { destination: "LOCAL" }).catch(() => {});
  if (!(await OBR.scene.isReady())) return;
  const left = await OBR.scene.items.getItems((i) => isArea(i) && !!i.metadata[AREA_KEY]?.pending);
  if (left.length) await OBR.scene.items.deleteItems(left.map((i) => i.id));
}
// Death saves left on someone the D&D Beyond sheet has healed since
let tidying = false;
async function tidy() {
  if (tidying || !(await OBR.scene.isReady())) return;
  const old = await OBR.scene.items.getItems((i) => i.metadata?.[UNIT_KEY]?.ds && +i.metadata[K.hp] > 0);
  if (!old.length) return;
  tidying = true;
  try { await OBR.scene.items.updateItems(old.map((i) => i.id), (l) => { for (const d of l) delete d.metadata[UNIT_KEY].ds; }); } finally { tidying = false; }
}
export { order };
