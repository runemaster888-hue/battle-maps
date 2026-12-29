// Monsters and spells: the free 2024 rules (SRD 5.2), plus Fight Club 5e files the GM loads.
// Loaded files stay in this browser (IndexedDB). They are never uploaded anywhere.
import { loadBundled, monsterSheet } from "../tokens/rules.js";
import { toForge, fitMetadata, FORGE_NS, FORGE_NAME, FORGE_FIELDS } from "../tokens/forge.js";
import { UNIT_KEY } from "./model.js";
import { slug } from "./parse.js";

const DB = "battle-cards", STORE = "books";
const contentUrl = () => new URL("../content/", location.href);

function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "key" });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function store(mode, fn) {
  const db = await open();
  try { return await new Promise((res, rej) => { const t = db.transaction(STORE, mode), q = fn(t.objectStore(STORE)); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); }
  finally { db.close(); }
}
export const listBooks = () => store("readonly", (s) => s.getAll()).catch(() => []);
export const removeBook = (key) => store("readwrite", (s) => s.delete(key));

let cache = null;
export function forget() { cache = null; }
export function library() {
  cache ??= (async () => {
    const srd = await loadBundled("srd-2024", contentUrl()).catch(() => ({ monsters: [], spells: [], failed: true }));
    const books = await listBooks();
    const monsters = [...srd.monsters], spells = new Map();
    for (const b of books) { monsters.push(...b.monsters); for (const s of b.spells) spells.set(slug(s.name), s); }
    for (const s of srd.spells) spells.set(slug(s.name), s);
    return { monsters, spells, books, failed: !!srd.failed, srd: { monsters: srd.monsters.length, spells: srd.spells.length } };
  })();
  return cache;
}
export function search(lib, q) {
  const w = q.trim().toLowerCase();
  if (!w) return [];
  const hits = lib.monsters.filter((m) => m.name.toLowerCase().includes(w));
  return hits.sort((a, b) => b.name.toLowerCase().startsWith(w) - a.name.toLowerCase().startsWith(w) || a.name.localeCompare(b.name)).slice(0, 40);
}

// Metadata that turns a token into this monster (null = remove that key)
export function sheetFor(m, tokenName) {
  const sheet = fitMetadata(toForge({ ...monsterSheet(m), id: slug(m.name) }, { name: tokenName || m.name })).meta;
  const out = {};
  for (const f of FORGE_FIELDS) out[FORGE_NS + f.bid] = sheet[FORGE_NS + f.bid] ?? null;
  out[FORGE_NAME] = sheet[FORGE_NAME];
  return { meta: out, own: { [UNIT_KEY]: m.init != null ? { initBonus: m.init } : {} } };
}

// ------------------------------------------------------------ Fight Club 5e compendium files

const SIZE = { T: "tiny", S: "small", M: "medium", L: "large", H: "huge", G: "gargantuan" };
const SCHOOL = { A: "abjuration", C: "conjuration", D: "divination", EN: "enchantment", EV: "evocation", I: "illusion", N: "necromancy", T: "transmutation" };
const untag = (s) => s.replace(/\s*\[(?:5\.5e?|2024|5e|2014)\]\s*$/i, "").trim();

export function parseFightClub(xml, fileName = "Imported") {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error(`${fileName} isn't a readable XML file.`);
  if (doc.documentElement.nodeName === "collection") throw new Error(`${fileName} is only a list of other files. Load the finished compendium it builds instead.`);
  const kids = (el, tag) => [...el.children].filter((c) => c.nodeName.toLowerCase() === tag);
  const txt = (el, tag) => kids(el, tag).map((c) => c.textContent.trim()).filter(Boolean).join("\n");
  const one = (el, tag) => (kids(el, tag)[0]?.textContent || "").trim();
  const pairs = (s) => Object.fromEntries([...String(s).matchAll(/([A-Za-z]{3})[a-z]*\s*([+-]?\d+)/g)].map((m) => [m[1].toLowerCase(), +m[2]]));
  const monsters = [], spells = [];
  for (const m of [...doc.querySelectorAll("monster")].filter((x) => x.parentElement === doc.documentElement)) {
    const lists = { traits: [], actions: [], bonus: [], reactions: [], legendary: [] };
    const add = (tag, home) => {
      for (const e of kids(m, tag)) {
        let name = one(e, "name") || "Note", to = home;
        const cat = (e.getAttribute("category") || "").toLowerCase();
        if (/bonus/.test(cat) || /^bonus action:\s*|\s*\(bonus action\)$/i.test(name)) { to = "bonus"; name = name.replace(/^bonus action:\s*|\s*\(bonus action\)$/gi, ""); }
        if (/legendary|mythic/.test(cat)) to = "legendary";
        const re = one(e, "recharge"), day = /^(\d+)\/DAY$/i.exec(re), d = /^D([1-6])$/i.exec(re);
        if (!/\(/.test(name)) name += day ? ` (${day[1]}/Day)` : d ? ` (Recharge ${d[1]}${+d[1] < 6 ? "–6" : ""})` : "";
        let text = txt(e, "text");
        // some files keep the roll only in <attack>Name|+9|2d6+5</attack>
        const [, hit, dmg] = (one(e, "attack") || "||").split("|").map((s) => s.trim());
        if (hit && !/attack(?: roll)?:|to hit/i.test(text)) text = `Attack Roll: ${/^[+-]/.test(hit) ? hit : `+${hit}`}. ${dmg ? `Hit: (${dmg}) damage. ` : ""}${text}`;
        lists[to].push([name, text]);
      }
    };
    add("trait", "traits"); add("action", "actions"); add("bonus", "bonus"); add("reaction", "reactions"); add("legendary", "legendary");
    // the lead-in ("The dragon can take 3 legendary actions…") isn't an action
    lists.legendary = lists.legendary.filter(([n, t]) => !(/^legendary actions?\b/i.test(n) || /can take \d+ legendary actions/i.test(t)));
    const sp = one(m, "speed"), spd = (k) => +(new RegExp(`${k}\\s*(\\d+)`, "i").exec(sp) || [])[1] || 0;
    const [ac, acNote] = [parseInt(one(m, "ac"), 10) || 10, (/\((.*)\)/.exec(one(m, "ac")) || [])[1] || ""];
    const hp = one(m, "hp"), passive = one(m, "passive"), senses = one(m, "senses");
    const abilities = Object.fromEntries(["str", "dex", "con", "int", "wis", "cha"].map((a) => [a, +one(m, a) || 10]));
    if (one(m, "spells") && ![...lists.traits, ...lists.actions].some(([n]) => /spellcasting/i.test(n))) lists.spells = one(m, "spells").split(/,\s*/);
    const name = untag(one(m, "name"));
    if (!name) continue;
    monsters.push({
      key: `fc_${slug(name)}`, name, book: "fightclub", bookName: fileName, size: SIZE[one(m, "size").toUpperCase()] || one(m, "size").toLowerCase() || "medium",
      type: one(m, "type").replace(/,.*$/, "").toLowerCase(), alignment: one(m, "alignment"), ac, acNote, hp: parseInt(hp, 10) || 1, hitDice: (/\((.*)\)/.exec(hp) || [])[1] || "",
      speed: { walk: +(/^\D*(\d+)/.exec(sp) || [])[1] || 0, fly: spd("fly"), swim: spd("swim"), climb: spd("climb"), burrow: spd("burrow"), hover: /hover/i.test(sp) },
      abilities, saves: pairs(one(m, "save")), skills: one(m, "skill"), senses: [senses, passive && !/passive/i.test(senses) && `Passive Perception ${passive}`].filter(Boolean).join(", "),
      languages: one(m, "languages"), cr: one(m, "cr"), resist: one(m, "resist"), immune: one(m, "immune"), vuln: one(m, "vulnerable"), condImmune: one(m, "conditionimmune"),
      ...(one(m, "init") ? { init: +one(m, "init") } : {}), ...lists,
    });
  }
  for (const s of [...doc.querySelectorAll("spell")].filter((x) => x.parentElement === doc.documentElement)) {
    const name = untag(one(s, "name"));
    if (!name) continue;
    let desc = txt(s, "text").replace(/\n*Source:[\s\S]*$/i, ""), higher = "";
    const h = /\n?\s*(?:At Higher Levels|Using a Higher-Level Spell Slot|Cantrip Upgrade)[.:]?\s*/i.exec(desc);
    if (h) { higher = desc.slice(h.index + h[0].length).trim(); desc = desc.slice(0, h.index).trim(); }
    const dur = one(s, "duration");
    spells.push({
      key: `fc_${slug(name)}`, name, book: "fightclub", level: +one(s, "level") || 0, school: SCHOOL[one(s, "school").toUpperCase()] || one(s, "school"), time: one(s, "time"), range: one(s, "range"),
      components: one(s, "components"), duration: dur.replace(/^concentration,?\s*(up to\s*)?/i, ""), concentration: /concentration/i.test(dur), ritual: /^y/i.test(one(s, "ritual")), save: "", attack: false, damage: "", damageTypes: "", desc, higher,
    });
  }
  if (!monsters.length && !spells.length) throw new Error(`${fileName} has no monsters or spells in it.`);
  return { monsters, spells };
}
export async function importFile(file) {
  const name = file.name.replace(/\.xml$/i, ""), b = parseFightClub(await file.text(), name);
  await store("readwrite", (s) => s.put({ key: name, name, at: Date.now(), ...b }));
  forget();
  return { name, monsters: b.monsters.length, spells: b.spells.length };
}
