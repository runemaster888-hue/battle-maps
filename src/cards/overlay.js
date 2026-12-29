// HP bars, the turn ring and condition labels on tokens. These are local to each browser, so
// they never touch the scene itself.
import { OBR, unitsFrom, isUnit, getSettings, getBattle, getMine } from "./obr.js";
import { buildShape, buildLabel, buildEffect, buildLine } from "@owlbear-rodeo/sdk";
import { bloodied, PLUGIN } from "./model.js";
import { activeIds } from "./turns.js";
import { skin, skinId } from "./skins.js";
import { sksl, deathSksl, turnSksl } from "./fx.js";

const drawn = new Map(); // token id -> { sig, ids, hp }
const still = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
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
  const [items, s, battle, dpi, mine] = await Promise.all([OBR.scene.items.getItems(isUnit), getSettings(), getBattle(), OBR.scene.grid.getDpi(), getMine(role)]), theme = skinId(mine.myTheme);
  const all = unitsFrom(items), units = new Map(all.map((u) => [u.id, u])), acting = activeIds(all, battle, s.groupInit), move = s.anim && !still(), gone = [], add = [];
  if (!drawn.size) { // anything left from before a reload
    const old = await OBR.scene.local.getItems((i) => i.metadata?.[`${PLUGIN}/overlay`]);
    gone.push(...old.map((i) => i.id));
  }
  for (const [id, d] of drawn) if (!units.has(id)) { gone.push(...d.ids); drawn.delete(id); }
  for (const item of items) {
    const u = units.get(item.id), b = box(item, dpi);
    const bar = s.bars && u.maxHp > 0 && (role === "GM" || s.barsPlayers === "all" || (s.barsPlayers === "party" && u.party));
    const turn = acting.has(u.id), tags = [u.conc && `◆ ${u.conc}`, ...u.conds.map((c) => c.n + (c.r ? ` ${c.r}` : ""))].filter(Boolean);
    const gone0 = s.death && u.maxHp > 0 && !u.hp, dead = gone0 && !u.party, code = s.anim && !still() && !dead ? sksl({ conds: u.conds.map((c) => c.n), conc: !!u.conc, down: gone0 && u.party }) : "";
    const sig = JSON.stringify([code, move, dead, bar && [u.hp, u.maxHp, u.temp], turn && theme, tags, Math.round(b.w), Math.round(b.h), item.rotation, item.visible]);
    const was = drawn.get(item.id);
    if (was?.sig === sig) continue;
    if (was) gone.push(...was.ids);
    if (dead && was && was.hp > 0 && !still() && item.visible) die(item.id);
    const made = [], side = Math.min(b.w, b.h), H = dpi * 0.08, W = side * 0.86, y = b.y + b.h / 2 - H * 1.4;
    const finish = (x, z) => x.attachedTo(item.id).layer("ATTACHMENT").locked(true).disableHit(true).visible(item.visible).zIndex(z).disableAttachmentBehavior(["ROTATION", "SCALE", "LOCKED", "COPY"]).metadata({ [`${PLUGIN}/overlay`]: true }).build();
    const effect = (c) => buildEffect().attachedTo(item.id).effectType("ATTACHMENT").position(item.position).rotation(item.rotation || 0).layer("ATTACHMENT").zIndex(0).disableAutoZIndex(true).locked(true).disableHit(true).visible(item.visible).disableAttachmentBehavior(["COPY"]).sksl(c).metadata({ [`${PLUGIN}/overlay`]: true }).build();
    if (code) made.push(effect(code));
    if (dead) { // greyed out with a cross, for as long as it's at 0
      made.push(finish(buildShape().shapeType("CIRCLE").width(side).height(side).position({ x: b.x, y: b.y }).fillColor("#101414").fillOpacity(0.55).strokeWidth(0), 0));
      for (const k of [1, -1]) made.push(finish(buildLine().startPosition({ x: -side * 0.26, y: -side * 0.26 * k }).endPosition({ x: side * 0.26, y: side * 0.26 * k }).position({ x: b.x, y: b.y }).strokeColor("#c8321e").strokeOpacity(0.95).strokeWidth(side * 0.075), 1));
    }
    if (turn) made.push(move ? { ...effect(turnSksl(theme)), zIndex: 1 } : finish(buildShape().shapeType("CIRCLE").width(side * 0.96).height(side * 0.96).position({ x: b.x, y: b.y }).fillOpacity(0).strokeColor(skin(theme).turn).strokeOpacity(1).strokeWidth(dpi * 0.02), 1));
    if (bar) {
      const f = Math.max(0, Math.min(1, u.hp / u.maxHp));
      made.push(finish(buildShape().shapeType("RECTANGLE").width(W).height(H).position({ x: b.x - W / 2, y }).fillColor("#061a1c").fillOpacity(0.9).strokeWidth(dpi * 0.012).strokeColor("#061a1c").strokeOpacity(1), 2));
      if (f > 0) made.push(finish(buildShape().shapeType("RECTANGLE").width(W * f).height(H).position({ x: b.x - W / 2, y }).fillColor(bloodied(u) ? "#ff7457" : "#8fe0a8").fillOpacity(1).strokeWidth(0), 3));
      if (u.temp) made.push(finish(buildShape().shapeType("RECTANGLE").width(W * Math.min(1, u.temp / u.maxHp)).height(H * 0.4).position({ x: b.x - W / 2, y: y - H * 0.45 }).fillColor("#8cc8ff").fillOpacity(1).strokeWidth(0), 4));
    }
    if (tags.length) made.push(finish(buildLabel().plainText(tags.slice(0, 3).join(" · ") + (tags.length > 3 ? ` +${tags.length - 3}` : "")).position({ x: b.x, y: b.y - b.h / 2 }).fontSize(13).padding(5).cornerRadius(8).pointerHeight(0).pointerWidth(0).backgroundColor("#0b2a2d").backgroundOpacity(0.9).fillColor("#eef6f2").maxViewScale(1.2), 5));
    drawn.set(item.id, { sig, hp: u.hp, ids: made.map((i) => i.id) });
    add.push(...made);
  }
  if (gone.length) await OBR.scene.local.deleteItems(gone);
  if (add.length) await OBR.scene.local.addItems(add);
}

// One-off: burns away over about a second, then removes itself
async function die(id) {
  const [item] = await OBR.scene.items.getItems([id]);
  if (!item) return;
  const e = buildEffect().attachedTo(id).effectType("ATTACHMENT").position(item.position).rotation(item.rotation || 0).layer("ATTACHMENT").zIndex(9).disableAutoZIndex(true).locked(true).disableHit(true).sksl(deathSksl).uniforms([{ name: "prog", value: 0 }]).metadata({ [`${PLUGIN}/overlay`]: true }).build();
  await OBR.scene.local.addItems([e]);
  for (let i = 1; i <= 22; i++) {
    await new Promise((r) => setTimeout(r, 50));
    await OBR.scene.local.updateItems([e.id], (l) => { for (const x of l) x.uniforms = [{ name: "prog", value: i / 22 }]; }, true).catch(() => {});
  }
  await OBR.scene.local.deleteItems([e.id]).catch(() => {});
}
