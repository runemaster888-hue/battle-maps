// Background only: opens, moves and closes our windows, using layout.js for the places.
import { OBR, SHOWN, tell, getSettings, getMine, getBattle, unitsFrom, isToken, box } from "./obr.js";
import { PLUGIN } from "./model.js";
import { layout } from "./layout.js";
import { ROLL_W, rollHeight } from "./rolls.js";
import { hudState } from "./hudstate.js";

const ID = (w) => `${PLUGIN}/win-${w}`, open = {}; // window -> the place it was opened at
const local = (k, d) => { try { return JSON.parse(localStorage.getItem(`${PLUGIN}:${k}`)) ?? d; } catch { return d; } };
let role = "PLAYER", waiting = {}, size = "", card = null; // card: the creature the card is on
const since = {}; // when each window was opened: a page still loading can't answer yet
export const setCard = (id) => { card = id; };
let rolled = null; // the roll on show
let saving = null; // tokens waiting for the tracker to open its group save
export const hello = (win) => { if (win === "card" && card) tell({ type: "show", id: card }); if (win === "roll" && rolled) tell({ type: "roll-show", roll: rolled }); if (win === "tracker" && saving) tell({ type: "group-save", ...saving }); };
export const saveOpened = () => { saving = null; };
export const setRole = (r) => { role = r; };

// A window can also be closed by Owlbear itself (Escape), so ask before trusting `open`
const alive = (win) => Date.now() - (since[win] || 0) < 4000 ? Promise.resolve(true) : new Promise((res) => { waiting[win] = () => res(true); setTimeout(() => res(false), 300); tell({ type: "ping", win }); });
async function show(win, r, url) {
  const key = [r.x, r.y, r.w, r.h].join();
  if (open[win] === key) return;
  if (open[win]) await OBR.popover.close(ID(win));
  open[win] = key; since[win] = Date.now();
  await OBR.popover.open({ id: ID(win), url: new URL(url, location.href).href, width: r.w, height: r.h, hidePaper: true, disableClickAway: true, marginThreshold: 0, anchorReference: "POSITION", anchorPosition: { left: r.x, top: r.y }, transformOrigin: { horizontal: "LEFT", vertical: "TOP" } });
}
async function hide(win) { if (open[win]) { delete open[win]; await OBR.popover.close(ID(win)); } }

let job = Promise.resolve();
const queue = (fn) => { job = job.then(fn).catch((e) => console.warn("[battle-cards] windows", e)); return job; };
async function places() {
  const [vw, vh] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]);
  size = `${vw}x${vh}`;
  const ready = await OBR.scene.isReady(), s = { ...(await getSettings()), ...(await getMine(role)) };
  const st = ready ? hudState(unitsFrom(await OBR.scene.items.getItems(isToken)), s, await getBattle(), role) : { bosses: [], party: [], next: null };
  return { st, s, L: layout({ roll: rolled && { w: ROLL_W, h: rollHeight(rolled), k: +s.myRollSize || 1, spot: s.myRollSpot || "AUTO", from: rolled.from, tracker: !!open.tracker, card: !!open.card }, vw, vh, inset: local("inset", null), party: st.party.length, side: s.mySide, size: s.myShieldSize, bosses: st.bosses.length, next: st.next ? st.next.then.length + !!st.next.now : 0, nextSize: s.myNextSize, tracker: !!open.tracker, compact: !!local("compact", 0) }) };
}
const cardUrl = () => `card.html?id=${encodeURIComponent(card || "")}`;
async function pass() {
  const { st, s, L } = await places();
  await (st.party.length ? show("party", L.party, "hud.html?mode=party") : hide("party"));
  await (st.next ? show("next", L.next, "hud.html?mode=next") : hide("next"));
  await (st.bosses.length ? show("boss", L.boss, "hud.html?mode=boss") : hide("boss"));
  if (!s.myRolls) await hide("roll");
  for (const [win, r, url] of [["tracker", L.tracker, "tracker.html"], ["card", L.card, cardUrl()], ["roll", L.roll, "roll.html"]]) {
    if (!open[win] || !r || open[win] === [r.x, r.y, r.w, r.h].join()) continue;
    if (await alive(win)) await show(win, r, url); else delete open[win];
  }
}
let soon = null;
export const arrange = () => { clearTimeout(soon); soon = setTimeout(() => queue(pass), 60); };
export const openCard = (id) => queue(async () => {
  card = id;
  if (open.card && (await alive("card"))) return tell({ type: "show", id });
  delete open.card;
  await show("card", (await places()).L.card, cardUrl());
});
export const popRoll = (roll) => queue(async () => {
  if (!roll) return;
  rolled = roll;
  const { s, L } = await places();
  if (!s.myRolls) return;
  if (open.roll && !(await alive("roll"))) delete open.roll;
  const was = open.roll; await show("roll", L.roll, "roll.html");
  if (was === open.roll) tell({ type: "roll-show", roll });
});
const tracker = async () => { open.tracker = "new"; const { L } = await places(); delete open.tracker; await show("tracker", L.tracker, "tracker.html"); await pass(); };
export const toggleTracker = () => queue(async () => { if (open.tracker && (await alive("tracker"))) { await hide("tracker"); await pass(); } else await tracker(); });
export const groupSave = (ids, sv = null) => queue(async () => { saving = { ids, sv }; if (open.tracker && (await alive("tracker"))) await tell({ type: "group-save", ids, sv }); else await tracker(); });
// While an area is being aimed, the tracker and card shrink so the map can be clicked
const SMALL = { card: 132, tracker: 88 };
let small = false;
export const placing = (on) => queue(async () => {
  if (small === on) return;
  small = on;
  for (const win of ["card", "tracker"]) if (open[win]) { const [, , w, h] = open[win].split(",").map(Number); await OBR.popover.setHeight(ID(win), on ? Math.min(h, SMALL[win]) : h); if (win === "card") await OBR.popover.setWidth(ID(win), on ? Math.min(w, 430) : w); }
});
export const closeWindow = (win) => queue(async () => { await hide(win); await pass(); });
// Drag-to-fit: a see-through sheet over the whole window, so it's the one thing that covers the bars
export const openFit = () => queue(async () => { const [vw, vh] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]); await hide("fit"); await show("fit", { x: 0, y: 0, w: vw, h: vh }, "fit.html"); });

export function startWindows() {
  OBR.broadcast.onMessage(SHOWN, ({ data }) => waiting[data?.win]?.());
  // the browser window changed size: put everything back inside the frame
  setInterval(async () => { try { if (Object.keys(open).length && `${await OBR.viewport.getWidth()}x${await OBR.viewport.getHeight()}` !== size) arrange(); } catch { /* scene changing */ } }, 2000);
}
export { box };
