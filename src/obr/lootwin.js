// The window that opens from right-click, Loot
import OBR from "@owlbear-rodeo/sdk";
import { readLoot, left } from "./loot.js";
import { lootBody, countText } from "./lootui.js";
import { LOOT_WIN } from "./constants.js";

const id = new URLSearchParams(location.search).get("id"), root = document.getElementById("root");
function draw(items) {
  const it = items.find((i) => i.id === id), e = it && readLoot(it);
  root.innerHTML = "";
  if (!e) { root.textContent = "Nothing to find here."; }
  else {
    const h = document.createElement("h1"), s = document.createElement("span");
    h.textContent = e.name; s.textContent = countText(e); s.className = left(e) ? "" : "none"; h.append(s);
    root.append(h, lootBody(e, { find: false, fail: (err) => { root.append(String(err?.message || err)); } }));
  }
  OBR.popover.setHeight(LOOT_WIN, Math.min(460, Math.ceil(root.getBoundingClientRect().height) + 24)).catch(() => {});
}
OBR.onReady(async () => {
  if ((await OBR.player.getRole()) !== "GM") return void (root.textContent = "Loot is for the GM.");
  draw(await OBR.scene.items.getItems());
  OBR.scene.items.onChange(draw);
});
