// Reading and writing the fight in Owlbear. Every change goes through act(), which writes only
// what changed and remembers the old values for Undo.
import OBR from "@owlbear-rodeo/sdk";
import { PLUGIN, UNIT_KEY, BATTLE_KEY, SETTINGS_KEY, K, hasSheet, readUnit, writeUnit, advance } from "./model.js";

export { OBR };
export const CHANNEL = `${PLUGIN}/local`;
export const CARD = `${PLUGIN}/card`;
export const DEFAULTS = { dice: "auto", priv: true, popup: true, bars: true, barsPlayers: "party", playerTracker: true, enemyHp: "words", follow: true, partyHud: "all", partySide: "LEFT", anim: true, death: true };

export const isToken = (i) => i.type === "IMAGE" && (i.layer === "CHARACTER" || i.layer === "MOUNT");
export const isUnit = (i) => isToken(i) && (hasSheet(i.metadata) || !!i.metadata?.[UNIT_KEY]?.in);
export const unitsFrom = (items) => items.filter(isUnit).map(readUnit);

export async function getSettings() { return { ...DEFAULTS, ...((await OBR.room.getMetadata())[SETTINGS_KEY] || {}) }; }
export async function setSettings(patch) { await OBR.room.setMetadata({ [SETTINGS_KEY]: { ...(await getSettings()), ...patch } }); }
export async function getBattle() { return (await OBR.scene.getMetadata())[BATTLE_KEY] || { on: false, round: 1, turn: null }; }

const box = (name) => `${PLUGIN}:${name}:${OBR.room.id}`;
const load = (name) => { try { return JSON.parse(localStorage.getItem(box(name)) || "[]"); } catch { return []; } };
const save = (name, v) => { try { localStorage.setItem(box(name), JSON.stringify(v)); } catch { /* storage blocked: no history */ } };
export const getLog = () => load("log");
export const canUndo = () => load("undo").length > 0;
export const tell = (data) => OBR.broadcast.sendMessage(CHANNEL, data, { destination: "LOCAL" }).catch(() => {});
export function say(lines) { if (!lines?.length) return; save("log", [...[...lines].reverse(), ...getLog()].slice(0, 60)); tell({ type: "log" }); }

let queue = Promise.resolve();
// fn(units, battle) changes the units in place and may return { log, battle }
export function act(fn) {
  const job = queue.then(async () => {
    const units = unitsFrom(await OBR.scene.items.getItems(isToken)), before = new Map(units.map((u) => [u.id, writeUnit(u)]));
    const battle = await getBattle(), res = (await fn(units, battle)) || {};
    const changes = new Map(), old = {};
    for (const u of units) {
      const b = before.get(u.id), a = writeUnit(u), diff = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
      if (diff.length) { changes.set(u.id, Object.fromEntries(diff.map((k) => [k, a[k]]))); old[u.id] = diff; }
    }
    if (changes.size) {
      await OBR.scene.items.updateItems([...changes.keys()], (drafts) => {
        for (const d of drafts) for (const [k, v] of Object.entries(changes.get(d.id))) { old[d.id][old[d.id].indexOf(k)] = [k, d.metadata[k] === undefined ? null : JSON.parse(JSON.stringify(d.metadata[k]))]; d.metadata[k] = v; }
      });
    }
    if (res.battle) await OBR.scene.setMetadata({ [BATTLE_KEY]: res.battle });
    if (changes.size || res.battle) { save("undo", [{ items: old, battle: res.battle ? battle : null }, ...load("undo")].slice(0, 40)); tell({ type: "undo" }); }
    say(res.log);
  });
  queue = job.catch(() => {});
  return job;
}
export function undo() {
  const job = queue.then(async () => {
    const [last, ...rest] = load("undo");
    if (!last) return;
    await OBR.scene.items.updateItems(Object.keys(last.items), (drafts) => {
      for (const d of drafts) for (const [k, v] of last.items[d.id]) if (v === null) delete d.metadata[k]; else d.metadata[k] = v;
    });
    if (last.battle) await OBR.scene.setMetadata({ [BATTLE_KEY]: last.battle });
    save("undo", rest); say(["Undid the last change."]); tell({ type: "undo" });
  });
  queue = job.catch(() => {});
  return job;
}
export const nextTurn = (to = null) => act((units, battle) => advance(units, battle, to));

export async function giveSheet(ids, { meta, own }) {
  await OBR.scene.items.updateItems(ids, (drafts) => {
    for (const d of drafts) {
      const label = d.text?.plainText || d.name;
      for (const [k, v] of Object.entries(meta)) if (v === null) delete d.metadata[k]; else d.metadata[k] = JSON.parse(JSON.stringify(v));
      d.metadata[K.name] = label;
      d.metadata[K.temp] = 0;
      d.metadata[UNIT_KEY] = { in: !!d.metadata[UNIT_KEY]?.in, ...own[UNIT_KEY] };
    }
  });
}

// ------------------------------------------------------------ windows

export async function cardSize(compact) {
  const [w, h] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]).catch(() => [1280, 800]);
  return { vw: w, width: Math.round(Math.min(compact ? 420 : 900, w - 24)), height: Math.round(Math.max(420, Math.min(h - 150, 940))) };
}
// Show a unit's card: reuse the open window if there is one. The answer has its own channel and
// one lasting listener, because unsubscribing would silence the channel for the whole page.
export const SHOWN = `${PLUGIN}/shown`;
let answer = null;
export async function showCard(id) {
  if (!answer) { answer = () => {}; OBR.broadcast.onMessage(SHOWN, () => answer()); }
  const seen = await new Promise((res) => { answer = () => res(true); setTimeout(() => res(false), 300); tell({ type: "show", id }); });
  if (seen) return;
  let compact = false; try { compact = localStorage.getItem(`${PLUGIN}:compact`) === "1"; } catch { /* default */ }
  const s = await cardSize(compact), battle = await getBattle().catch(() => ({}));
  // leave the boss bars showing above the card
  const top = 72 + 64 * (battle.on ? unitsFrom(await OBR.scene.items.getItems(isToken)).filter((u) => u.boss && u.in).slice(0, 3).length : 0);
  await OBR.popover.open({ id: CARD, url: new URL(`card.html?id=${encodeURIComponent(id)}`, location.href).href, width: s.width, height: Math.max(420, s.height - (top - 72)), anchorReference: "POSITION", anchorPosition: { left: s.vw - 12, top }, transformOrigin: { horizontal: "RIGHT", vertical: "TOP" }, disableClickAway: true });
}
