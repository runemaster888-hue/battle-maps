// Runs for every player in the room. Turns each map's animation item into a
// local shader effect (Owlbear only allows effects as local items), so
// flames flicker, water shimmers and lava crawls on everyone's screen.

import OBR, { buildEffect } from "@owlbear-rodeo/sdk";
import { animSksl } from "../anim.js";
import { ANIM_KEY as ANIM, ROOM_ANIM_TOGGLE as ROOM_TOGGLE, PLUGIN, LOOT_KEY, LOOT_WIN } from "./constants.js";
import { INVENTORY } from "./loot.js";
import { UNIT_KEY, DDB_LINK } from "../cards/model.js";
const effects = new Map(); // parent id -> { id, key }
let enabled = true;
let unsubscribeItems = null;
let busy = Promise.resolve();

function keyFor(parent) {
  return JSON.stringify([parent.metadata[ANIM], parent.position, parent.scale, parent.rotation, parent.visible]);
}

async function removeAll() {
  const ids = [...effects.values()].map((e) => e.id);
  effects.clear();
  if (ids.length) await OBR.scene.local.deleteItems(ids).catch(() => {});
}

async function reconcile(items) {
  if (!enabled) return removeAll();
  const parents = new Map(items.filter((i) => i.metadata?.[ANIM]).map((i) => [i.id, i]));
  const stale = [];
  for (const [pid, e] of effects) {
    const p = parents.get(pid);
    if (!p || keyFor(p) !== e.key) { stale.push(e.id); effects.delete(pid); }
  }
  if (stale.length) await OBR.scene.local.deleteItems(stale).catch(() => {});
  const add = [];
  for (const [pid, p] of parents) {
    if (effects.has(pid)) continue;
    let sksl;
    try { sksl = animSksl(p.metadata[ANIM]); } catch (e) { console.warn("[battle-maps] bad animation data", e); continue; }
    const effect = buildEffect()
      .attachedTo(pid)
      .position(p.position)
      .rotation(p.rotation || 0)
      .effectType("ATTACHMENT")
      .layer("PROP")
      .zIndex(-1)
      .disableAutoZIndex(true)
      .locked(true)
      .disableHit(true)
      .visible(p.visible)
      .disableAttachmentBehavior(["COPY"])
      .blendMode("PLUS")
      .sksl(sksl)
      .name("Battle map animation")
      .build();
    add.push(effect);
    effects.set(pid, { id: effect.id, key: keyFor(p) });
  }
  if (add.length) await OBR.scene.local.addItems(add);
}

// serialize reconciles so rapid changes can't interleave
const queue = (items) => { busy = busy.then(() => reconcile(items)).catch((e) => console.error("[battle-maps]", e)); };

async function start() {
  stop();
  queue(await OBR.scene.items.getItems());
  unsubscribeItems = OBR.scene.items.onChange(queue);
}
function stop() {
  unsubscribeItems?.();
  unsubscribeItems = null;
  effects.clear();
}

async function readToggle() {
  const meta = await OBR.room.getMetadata();
  enabled = (meta || {})[ROOM_TOGGLE] !== false;
}

// Right-click a loot marker, or a creature carrying something (not the party), then Loot
async function lootMenu() {
  const has = (key) => ({ key: ["metadata", key], value: undefined, operator: "!=" }), icon = new URL("loot.svg", location.href).href;
  await OBR.contextMenu.create({
    id: `${PLUGIN}/loot-menu`,
    icons: [
      { icon, label: "Loot", filter: { roles: ["GM"], every: [has(LOOT_KEY)], max: 1 } },
      { icon, label: "Loot", filter: { roles: ["GM"], every: [{ key: "type", value: "IMAGE" }, has(INVENTORY), { key: ["metadata", DDB_LINK], value: undefined }, { key: ["metadata", UNIT_KEY, "side"], value: "party", operator: "!=" }], max: 1 } },
    ],
    onClick: (c, anchorElementId) => OBR.popover.open({ id: LOOT_WIN, url: new URL(`loot.html?id=${encodeURIComponent(c.items[0].id)}`, location.href).href, width: 300, height: 220, anchorElementId }),
  });
}

OBR.onReady(async () => {
  lootMenu().catch((e) => console.error("[battle-maps] loot menu", e));
  await readToggle();
  OBR.room.onMetadataChange(async (meta) => {
    const next = (meta || {})[ROOM_TOGGLE] !== false;
    if (next === enabled) return;
    enabled = next;
    if (await OBR.scene.isReady()) queue(await OBR.scene.items.getItems());
  });
  OBR.scene.onReadyChange((ready) => (ready ? start() : stop()));
  if (await OBR.scene.isReady()) start();
});
