// The loot list, shared by the Battle Maps panel (every spot) and the right-click window (one)
import OBR from "@owlbear-rodeo/sdk";
import { applyTaken, isLootOf, left } from "./loot.js";

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (k === "class") el.className = v; else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};

export async function setTaken(id, keys, on) {
  const ids = (await OBR.scene.items.getItems(isLootOf(id))).map((i) => i.id);
  if (ids.length) await OBR.scene.items.updateItems(ids, (drafts) => applyTaken(drafts, id, keys, on));
}
export async function showOnMap(id) {
  const b = await OBR.scene.items.getItemBounds([id]), w = Math.max(b.width, b.height, 1) * 6;
  await OBR.player.select([id], true);
  await OBR.viewport.animateToBounds({ ...b, min: { x: b.center.x - w, y: b.center.y - w }, max: { x: b.center.x + w, y: b.center.y + w }, width: w * 2, height: w * 2 });
}

export const countText = (e) => { const n = left(e); return n ? `${n} left` : "empty"; };
export function lootBody(e, { find = true, fail = console.error } = {}) {
  const go = (p) => p.catch(fail), rest = e.items.filter((x) => !x.taken).map((x) => x.key);
  return h("div", { class: "loot-body" },
    e.items.map((x) => h("label", { class: `loot-item${x.taken ? " taken" : ""}` },
      h("input", { type: "checkbox", checked: x.taken, onchange: (ev) => go(setTaken(e.id, [x.key], ev.target.checked)) }),
      h("span", {}, x.name, x.note ? h("small", {}, x.note) : null))),
    h("div", { class: "actions" },
      rest.length ? h("button", { onclick: () => go(setTaken(e.id, rest, true)) }, "Take all") : h("button", { onclick: () => go(setTaken(e.id, e.items.map((x) => x.key), false)) }, "Put it all back"),
      find ? h("button", { onclick: () => go(showOnMap(e.id)) }, "Show on map") : null));
}
const open = new Set();
export function lootSection(list, opts) {
  const total = list.reduce((n, e) => n + left(e), 0);
  return h("details", { class: "loot", open: open.has("all"), ontoggle: (ev) => { if (ev.target === ev.currentTarget) ev.target.open ? open.add("all") : open.delete("all"); } },
    h("summary", {}, h("b", {}, "Loot in this scene"), h("span", {}, total ? `${total} left` : "all taken")),
    list.map((e) => h("details", { class: `loot-spot${left(e) ? "" : " done"}`, open: open.has(e.id), ontoggle: (ev) => { ev.stopPropagation(); ev.target.open ? open.add(e.id) : open.delete(e.id); } },
      h("summary", {}, h("span", { class: "loot-name" }, e.name, e.down ? h("em", {}, "down") : null), h("span", {}, countText(e))), lootBody(e, opts))),
    h("p", { class: "loot-help" }, "Tick what the party takes. Only you see this list. You can also right-click a loot marker or a creature and pick Loot."));
}
