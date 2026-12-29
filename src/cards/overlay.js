// HP bars, the turn ring and condition labels on tokens. These are local to each browser, so
// they never touch the scene itself.
import { OBR, unitsFrom, isUnit, getSettings, getBattle } from "./obr.js";
import { buildShape, buildLabel } from "@owlbear-rodeo/sdk";
import { bloodied, PLUGIN } from "./model.js";

const drawn = new Map(); // token id -> { sig, ids }
let queue = Promise.resolve();
export const refresh = (role) => { queue = queue.then(() => pass(role)).catch((e) => console.warn("[battle-cards] overlay", e)); return queue; };
export const reset = () => drawn.clear();

function box(item, dpi) {
  const k = dpi / item.grid.dpi, w = item.image.width * k * Math.abs(item.scale.x), h = item.image.height * k * Math.abs(item.scale.y);
  const dx = (item.image.width / 2 - item.grid.offset.x) * k * item.scale.x, dy = (item.image.height / 2 - item.grid.offset.y) * k * item.scale.y, r = ((item.rotation || 0) * Math.PI) / 180;
  return { w, h, x: item.position.x + dx * Math.cos(r) - dy * Math.sin(r), y: item.position.y + dx * Math.sin(r) + dy * Math.cos(r) };
}
async function pass(role) {
  if (!(await OBR.scene.isReady())) return drawn.clear();
  const [items, s, battle, dpi] = await Promise.all([OBR.scene.items.getItems(isUnit), getSettings(), getBattle(), OBR.scene.grid.getDpi()]);
  const units = new Map(unitsFrom(items).map((u) => [u.id, u])), gone = [], add = [];
  if (!drawn.size) { // anything left from before a reload
    const old = await OBR.scene.local.getItems((i) => i.metadata?.[`${PLUGIN}/overlay`]);
    gone.push(...old.map((i) => i.id));
  }
  for (const [id, d] of drawn) if (!units.has(id)) { gone.push(...d.ids); drawn.delete(id); }
  for (const item of items) {
    const u = units.get(item.id), b = box(item, dpi);
    const bar = s.bars && u.maxHp > 0 && (role === "GM" || s.barsPlayers === "all" || (s.barsPlayers === "party" && u.party));
    const turn = battle.on && battle.turn === u.id, tags = [u.conc && `◆ ${u.conc}`, ...u.conds.map((c) => c.n + (c.r ? ` ${c.r}` : ""))].filter(Boolean);
    const sig = JSON.stringify([bar && [u.hp, u.maxHp, u.temp], turn, tags, Math.round(b.w), Math.round(b.h), item.rotation, item.visible]);
    const was = drawn.get(item.id);
    if (was?.sig === sig) continue;
    if (was) gone.push(...was.ids);
    const made = [], side = Math.min(b.w, b.h), H = dpi * 0.08, W = side * 0.86, y = b.y + b.h / 2 - H * 1.4;
    const finish = (x, z) => x.attachedTo(item.id).layer("ATTACHMENT").locked(true).disableHit(true).visible(item.visible).zIndex(z).disableAttachmentBehavior(["ROTATION", "SCALE", "LOCKED", "COPY"]).metadata({ [`${PLUGIN}/overlay`]: true }).build();
    if (turn) made.push(finish(buildShape().shapeType("CIRCLE").width(side * 1.08).height(side * 1.08).position({ x: b.x, y: b.y }).fillOpacity(0).strokeColor("#ff7457").strokeOpacity(1).strokeWidth(dpi * 0.05), 1));
    if (bar) {
      const f = Math.max(0, Math.min(1, u.hp / u.maxHp));
      made.push(finish(buildShape().shapeType("RECTANGLE").width(W).height(H).position({ x: b.x - W / 2, y }).fillColor("#061a1c").fillOpacity(0.9).strokeWidth(dpi * 0.012).strokeColor("#061a1c").strokeOpacity(1), 2));
      if (f > 0) made.push(finish(buildShape().shapeType("RECTANGLE").width(W * f).height(H).position({ x: b.x - W / 2, y }).fillColor(bloodied(u) ? "#ff7457" : "#8fe0a8").fillOpacity(1).strokeWidth(0), 3));
      if (u.temp) made.push(finish(buildShape().shapeType("RECTANGLE").width(W * Math.min(1, u.temp / u.maxHp)).height(H * 0.4).position({ x: b.x - W / 2, y: y - H * 0.45 }).fillColor("#8cc8ff").fillOpacity(1).strokeWidth(0), 4));
    }
    if (tags.length) made.push(finish(buildLabel().plainText(tags.slice(0, 3).join(" · ") + (tags.length > 3 ? ` +${tags.length - 3}` : "")).position({ x: b.x, y: b.y - b.h / 2 }).fontSize(13).padding(5).cornerRadius(8).pointerHeight(0).pointerWidth(0).backgroundColor("#0b2a2d").backgroundOpacity(0.9).fillColor("#eef6f2").maxViewScale(1.2), 5));
    drawn.set(item.id, { sig, ids: made.map((i) => i.id) });
    add.push(...made);
  }
  if (gone.length) await OBR.scene.local.deleteItems(gone);
  if (add.length) await OBR.scene.local.addItems(add);
}
