// Test scene for Battle Cards: a dragon, a lich, goblins, two D&D Beyond heroes and a bare token
import { readFileSync, writeFileSync } from "node:fs";
import { monsterSheet } from "../src/tokens/rules.js";
import { toForge, fitMetadata, FORGE_NS } from "../src/tokens/forge.js";
const srd = JSON.parse(readFileSync(new URL("../public/content/srd-2024.json", import.meta.url)));
const pic = (c) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="${c}"/><circle cx="50" cy="40" r="16" fill="#fff8"/><path d="M20 82a30 24 0 0 1 60 0z" fill="#fff8"/></svg>`)}`;
const token = (id, name, c, metadata, extra = {}) => ({ id, type: "IMAGE", name, layer: "CHARACTER", visible: true, locked: false, position: { x: 300, y: 300 }, rotation: 0, scale: { x: 1, y: 1 }, createdUserId: "u1", lastModified: "", lastModifiedUserId: "u1", zIndex: 1, image: { url: pic(c), width: 300, height: 300, mime: "image/png" }, grid: { dpi: 300, offset: { x: 150, y: 150 } }, text: { plainText: name, richText: [], type: "PLAIN" }, textItemType: "LABEL", metadata, ...extra });
const mon = (id, name, label, c, extra) => token(id, label, c, fitMetadata(toForge({ ...monsterSheet(srd.monsters.find((m) => m.name === name)), id }, { name: label })).meta, extra);
const hero = (id, name, c, hp, ac, saves) => token(id, name, c, { [`${FORGE_NS}Z005`]: hp, [`${FORGE_NS}Z006`]: hp, [`${FORGE_NS}Z007`]: ac, [`${FORGE_NS}Z042`]: 0, [`${FORGE_NS}Z001`]: 8, [`${FORGE_NS}Z029`]: 3, [`${FORGE_NS}Z018`]: 14, ...Object.fromEntries(saves.map((v, i) => [`${FORGE_NS}Z0${23 + i}`, v])), "rodeo.ddb-forge-bridge/link": { ddbId: 1234, name } });
writeFileSync(process.argv[2], JSON.stringify([
  mon("dragon", "Adult Red Dragon", "Vharax", "#a1261d"), mon("lich", "Lich", "Lich", "#4b5fa8", { visible: false }), mon("gob1", "Goblin Warrior", "Goblin 1", "#5a8a3a"), mon("gob2", "Goblin Warrior", "Goblin 2", "#5a8a3a"),
  hero("ber", "Tamsin", "#c98b2a", 71, 19, [7, 2, 6, 5, 1, 0]), hero("ally", "Orrin", "#7a4fa0", 52, 16, [0, 5, 2, 1, 6, 3]), token("bare", "Mystery Beast", "#777", {}),
  { ...token("map", "Map", "#333", {}), layer: "MAP" },
]));
