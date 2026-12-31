// Reading and writing the fight in Owlbear. Every change goes through act(), which writes only
// what changed and remembers the old values for Undo.
import OBR from "@owlbear-rodeo/sdk";
import { PLUGIN, UNIT_KEY, BATTLE_KEY, SETTINGS_KEY, K, RULES, hasSheet, readUnit, writeUnit } from "./model.js";
import { advance } from "./turns.js";

export { OBR };
export const CHANNEL = `${PLUGIN}/local`;
export const DEFAULTS = { dice: "auto", priv: true, popup: true, bars: true, barsPlayers: "party", playerTracker: true, enemyHp: "words", follow: true, anim: true, death: true, groupInit: true, reminders: true, bossNums: true,
  areas: true, areaRule: "half", areaArt: true, areaInst: true, areaConc: true, areaRounds: true, // spell areas on the map
  ddbSaves: true, ddbChecks: true, ddbHp: "cards", condRolls: true, condImm: true, deathSaves: true, logOn: true, logDdb: true };

export const isToken = (i) => i.type === "IMAGE" && (i.layer === "CHARACTER" || i.layer === "MOUNT");
export const isUnit = (i) => isToken(i) && (hasSheet(i.metadata) || !!i.metadata?.[UNIT_KEY]?.in);
export const unitsFrom = (items) => items.filter(isUnit).map(readUnit);

let cfg = DEFAULTS;
export async function getSettings() { cfg = { ...DEFAULTS, ...((await OBR.room.getMetadata())[SETTINGS_KEY] || {}) }; RULES.deathSaves = cfg.deathSaves; RULES.areas = cfg.areas; return cfg; }
// What shows on this screen is each person's own choice, kept in their browser. The GM's screen
// (usually the big one) starts with everything on, players' with nothing.
export async function getMine(role) {
  const s = await getSettings(), gm = role === "GM", d = { myShields: gm, myNext: gm, mySide: s.partySide || "LEFT", myShieldSize: s.hudSize || "S", myNextSize: "M", myNextNames: "BOTTOM", myTheme: "steel", myRolls: gm, myRollSize: 1, myRollSpot: "AUTO", myRollTime: 15 };
  try { return { ...d, ...JSON.parse(localStorage.getItem(`${PLUGIN}:mine:${role}`) || "{}") }; } catch { return d; }
}
export function setMine(role, patch) {
  try { const k = `${PLUGIN}:mine:${role}`; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || "{}"), ...patch })); } catch { /* storage blocked: defaults stay */ }
  return tell({ type: "mine" });
}
export async function setSettings(patch) { await OBR.room.setMetadata({ [SETTINGS_KEY]: { ...(await getSettings()), ...patch } }); }
export async function getBattle() { return (await OBR.scene.getMetadata())[BATTLE_KEY] || { on: false, round: 1, turn: null }; }

export const box = (name) => `${PLUGIN}:${name}:${OBR.room.id}`;
const load = (name) => { try { return JSON.parse(localStorage.getItem(box(name)) || "[]"); } catch { return []; } };
const save = (name, v) => { try { localStorage.setItem(box(name), JSON.stringify(v)); } catch { /* storage blocked: no history */ } };
export const getLog = () => load("log");
export const canUndo = () => load("undo").length > 0;
export const tell = (data) => OBR.broadcast.sendMessage(CHANNEL, data, { destination: "LOCAL" }).catch(() => {});
// The whole session with times, for writing it up afterwards. The Log on screen is just the last few lines.
const SESSION_MAX = 5000;
export const getSession = () => load("session");
export const clearSession = () => save("session", []);
export function note(lines, at = Date.now()) { if (cfg.logOn && lines?.length) save("session", [...getSession(), ...lines.map((l) => [at, l])].slice(-SESSION_MAX)); }
export function say(lines) { if (!lines?.length) return; note(lines); save("log", [...[...lines].reverse(), ...getLog()].slice(0, 60)); tell({ type: "log" }); }

let queue = Promise.resolve();
// fn(units, battle) changes the units in place and may return { log, battle }
export function act(fn) {
  const job = queue.then(async () => {
    const units = unitsFrom(await OBR.scene.items.getItems(isToken)), whole = (u) => ({ ...writeUnit(u), "@visible": u.visible }), before = new Map(units.map((u) => [u.id, whole(u)]));
    const battle = await getBattle(), res = (await fn(units, battle)) || {};
    const changes = new Map(), old = {};
    for (const u of units) {
      const b = before.get(u.id), a = whole(u), diff = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
      if (diff.length) { changes.set(u.id, Object.fromEntries(diff.map((k) => [k, a[k]]))); old[u.id] = diff; }
    }
    if (changes.size) {
      await OBR.scene.items.updateItems([...changes.keys()], (drafts) => {
        for (const d of drafts) for (const [k, v] of Object.entries(changes.get(d.id))) { if (k === "@visible") { old[d.id][old[d.id].indexOf(k)] = [k, d.visible]; d.visible = v; continue; } old[d.id][old[d.id].indexOf(k)] = [k, d.metadata[k] === undefined ? null : JSON.parse(JSON.stringify(d.metadata[k]))]; d.metadata[k] = v; }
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
      for (const d of drafts) for (const [k, v] of last.items[d.id]) if (k === "@visible") d.visible = v; else if (v === null) delete d.metadata[k]; else d.metadata[k] = v;
    });
    if (last.battle) await OBR.scene.setMetadata({ [BATTLE_KEY]: last.battle });
    save("undo", rest); say(["Undid the last change."]); tell({ type: "undo" }); tell({ type: "undone" });
  });
  queue = job.catch(() => {});
  return job;
}
export const turnOpts = (s) => ({ shared: s.groupInit, reminders: s.reminders });
export const nextTurn = (to = null) => act(async (units, battle) => advance(units, battle, { to, ...turnOpts(await getSettings()) }));

export async function giveSheet(ids, { meta, own }) {
  await OBR.scene.items.updateItems(ids, (drafts) => {
    for (const d of drafts) {
      const label = d.text?.plainText || d.name;
      for (const [k, v] of Object.entries(meta)) if (v === null) delete d.metadata[k]; else d.metadata[k] = JSON.parse(JSON.stringify(v));
      d.metadata[K.name] = label;
      d.metadata[K.temp] = 0;
      const { grp, res } = d.metadata[UNIT_KEY] || {};
      d.metadata[UNIT_KEY] = { in: !!d.metadata[UNIT_KEY]?.in, ...(grp ? { grp } : {}), ...(res ? { res } : {}), ...own[UNIT_KEY] };
    }
  });
}

// ------------------------------------------------------------ windows (opened by the background page)

export const SHOWN = `${PLUGIN}/shown`;
export const showCard = (id) => tell({ type: "open-card", id });
export const closeWin = (win) => tell({ type: "close", win });
// Our windows answer "are you still there?" on a channel of its own
export const answerFor = (win) => OBR.broadcast.onMessage(CHANNEL, ({ data }) => { if (data?.type === "ping" && data.win === win) OBR.broadcast.sendMessage(SHOWN, { win }, { destination: "LOCAL" }); });
