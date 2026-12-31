// Fight Club 5e compendium files (.xml): reading them, and keeping them in this browser.
// Works on finished compendiums and on single source files, from FightClub5eXML and others.
// Nothing here ever leaves the browser, and no book content belongs in this repo.
const DB = "battle-cards", STORE = "books";
const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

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
export const listBooks = () => (typeof indexedDB === "undefined" ? Promise.resolve([]) : store("readonly", (s) => s.getAll()).then((l) => l.map(tidyBook)).catch(() => []));
export const putBook = (book) => { if (!book?.key || !Array.isArray(book.monsters)) throw new Error("Not a compendium."); return store("readwrite", (s) => s.put(book)); };
export const removeBook = (key) => store("readwrite", (s) => s.delete(key));

const SIZE = { T: "tiny", S: "small", M: "medium", L: "large", H: "huge", G: "gargantuan" };
const SCHOOL = { A: "abjuration", C: "conjuration", D: "divination", EN: "enchantment", EV: "evocation", I: "illusion", N: "necromancy", T: "transmutation" };
const TAG = /\s*\[(5\.5e?|2024|5e|2014)\]/gi;
const untag = (s) => String(s).replace(TAG, "").trim();
const newRules = (s) => /\[(?:5\.5e?|2024)\]/i.test(s);
const nice = (s) => String(s).replace(/(^|[\s(,])([a-z])/g, (m, a, b) => a + b.toUpperCase());
// "Source:	Monster Manual (2025) p. 12, …" at the end of a text
const sourceOf = (s) => untag((/(?:^|\n)\s*Source:\s*([^\n]+)/i.exec(s) || [])[1] || "").replace(/,?\s*p\.?\s*\d.*$/i, "").trim();
const unsource = (s) => s.replace(/\n*\s*(?:^|\n)\s*Source:[\s\S]*$/i, "").trim();
// Book names as shown and filtered by: one spelling each
const bookLabel = (s) => String(s || "").replace(/\s*\(third party\)/i, "").replace(/[,;\s]+$/, "").replace(/^Arcane Unleashed$/, "Arcana Unleashed");
const TYPES = ["aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey", "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"];
// Files list "Small or Medium" creatures as Small, but give them Medium's d8 hit dice (truly Small ones have d6).
// Types can be untidy too: "or small undead", "plants", "swarm of tiny fey".
function tidyMonster(m) {
  const type = String(m.type || "").replace(/\s+/g, " ").replace(/[,(].*$/, "").trim(), known = /^(?:or |swarm )|s$/.test(type) && TYPES.find((t) => new RegExp(`\\b${t}s?\\b`).test(type));
  return { ...m, type: known || type, size: m.size === "small" && /^\d+d8\b/i.test(m.hitDice || "") ? "medium" : m.size, bookName: bookLabel(m.bookName) };
}
// Applied on every read, so files loaded before an update benefit without loading them again
const tidyBook = (b) => ({ ...b, monsters: (b.monsters || []).map(tidyMonster), spells: (b.spells || []).map((s) => ({ ...s, bookName: bookLabel(s.bookName) })), items: (b.items || []).map((i) => ({ ...i, src: bookLabel(i.src) })) });
const DROP = /^(?:proficiency bonus|treasure|size)$/i;

export function parseFightClub(xml, fileName = "Imported") {
  const doc = new DOMParser().parseFromString(xml, "application/xml"), root = doc.documentElement;
  if (doc.querySelector("parsererror")) throw new Error(`${fileName} isn't a readable XML file.`);
  if (root.nodeName !== "compendium") throw new Error(root.nodeName === "collection" || root.nodeName === "source" ? `${fileName} is only a list of other files. Load the finished compendium it builds, or the files it lists.` : `${fileName} isn't a Fight Club compendium.`);
  const kids = (el, tag) => [...el.children].filter((c) => c.nodeName.toLowerCase() === tag);
  const one = (el, tag) => (kids(el, tag)[0]?.textContent || "").trim();
  const txt = (el) => untag(kids(el, "text").map((c) => c.textContent.replace(/[ \t]+\n/g, "\n").trim()).filter(Boolean).join("\n"));
  const top = (tag) => [...root.children].filter((x) => x.nodeName === tag);
  const mixed = [...root.children].some((x) => newRules(one(x, "name"))); // tagged file: untagged entries are the 2014 ones
  const monsters = [], spells = [], items = [];

  for (const m of top("monster")) {
    const raw = one(m, "name"), name = untag(raw);
    if (!name) continue;
    const lists = { traits: [], actions: [], bonus: [], reactions: [], legendary: [] };
    let prof = 0, la = 0, gear = "";
    const add = (tag, home) => {
      for (const e of kids(m, tag)) {
        let n = untag(one(e, "name")) || "Note", to = home;
        const cat = (e.getAttribute("category") || "").toLowerCase(), text0 = txt(e);
        if (/^proficiency bonus$/i.test(n)) prof = parseInt(text0, 10) || 0;
        if (home === "traits" && /^gear$/i.test(n)) { gear = text0.replace(/\n+/g, ", "); continue; }
        if (home === "traits" && DROP.test(n)) continue;
        // the lead-in ("The dragon can take 3 legendary actions…") only says how many
        const lead = tag === "legendary" && (/^(?:legendary|mythic) actions?\b/i.test(n) || /can take (\d+) legendary actions/i.test(text0));
        if (lead) { la ||= +(/can take (\d+)/i.exec(text0) || /(\d+)\s*\/\s*turn/i.exec(n) || [])[1] || 0; continue; }
        if (/bonus/.test(cat) || /^bonus action:\s*|\s*\(bonus action\)/i.test(n)) { to = "bonus"; n = n.replace(/^bonus action:\s*|\s*\(bonus action\)/gi, ""); }
        if (/\s*\(reaction\)/i.test(n)) { to = "reactions"; n = n.replace(/\s*\(reaction\)/i, ""); }
        if (/lair|regional/.test(cat) || /\blairs?$|lair actions|regional effects/i.test(n)) to = "traits";
        const re = one(e, "recharge"), day = /^(\d+)\/DAY$/i.exec(re), d = /^D([1-6])$/i.exec(re);
        if (!/\((?:recharge|\d+\s*\/)/i.test(n)) n += day ? ` (${day[1]}/Day)` : d ? ` (Recharge ${d[1]}${+d[1] < 6 ? "–6" : ""})` : "";
        let text = text0;
        // some files keep the roll only in <attack>Name|+9|2d6+5</attack>
        const [, hit, dmg] = (one(e, "attack") || "||").split("|").map((s) => s.trim());
        if (hit && !/attack(?: roll)?:|to hit/i.test(text)) text = `Attack Roll: ${/^[+-]/.test(hit) ? hit : `+${hit}`}. ${dmg ? `Hit: (${dmg}) damage. ` : ""}${text}`;
        lists[to].push([n, text]);
      }
    };
    add("trait", "traits"); add("action", "actions"); add("bonus", "bonus"); add("reaction", "reactions"); add("legendary", "legendary");
    const sp = one(m, "speed"), spd = (k) => +(new RegExp(`${k}\\s*(\\d+)`, "i").exec(sp) || [])[1] || 0;
    const ac = one(m, "ac"), hp = one(m, "hp"), passive = one(m, "passive"), senses = nice(one(m, "senses"));
    if (one(m, "spells") && ![...lists.traits, ...lists.actions].some(([n]) => /spellcasting/i.test(n))) lists.spells = untag(one(m, "spells")).split(/,\s*/).filter(Boolean);
    const saves = Object.fromEntries([...one(m, "save").matchAll(/([A-Za-z]{3})[a-z]*\s*([+-]?\d+)/g)].map((x) => [x[1].toLowerCase(), +x[2]]));
    const old = mixed && !newRules(raw);
    monsters.push({
      key: `fc_${slug(raw)}`, name, book: "fightclub", bookName: sourceOf(one(m, "description")) || fileName, size: SIZE[one(m, "size").split(/[,/ ]/)[0].toUpperCase()] || one(m, "size").toLowerCase() || "medium",
      type: one(m, "type").replace(/[,(].*$/, "").trim().toLowerCase(), alignment: one(m, "alignment"), ac: parseInt(ac, 10) || 10, acNote: (/\((.*)\)/.exec(ac) || [])[1] || "", hp: parseInt(hp, 10) || 1, hitDice: (/\((.*)\)/.exec(hp) || [])[1] || "",
      speed: { walk: +(/^\D*?(\d+)/.exec(sp.replace(/(?:fly|swim|climb|burrow)\s*\d+.*$/i, "")) || [])[1] || 0, fly: spd("fly"), swim: spd("swim"), climb: spd("climb"), burrow: spd("burrow"), hover: /hover/i.test(sp) },
      abilities: Object.fromEntries(["str", "dex", "con", "int", "wis", "cha"].map((a) => [a, +one(m, a) || 10])), saves, skills: one(m, "skill"),
      senses: [senses, passive && !/passive/i.test(senses) && `Passive Perception ${passive}`].filter(Boolean).join(", "), languages: one(m, "languages"), cr: one(m, "cr"),
      resist: one(m, "resist"), immune: one(m, "immune"), vuln: one(m, "vulnerable"), condImmune: one(m, "conditionimmune"), env: one(m, "environment"),
      ...(one(m, "init") ? { init: +one(m, "init") } : {}), ...(la ? { la } : {}), ...(prof ? { prof } : {}), ...(gear ? { gear } : {}), ...(old ? { old } : {}), ...lists,
    });
  }
  for (const s of top("spell")) {
    const raw = one(s, "name"), name = untag(raw);
    if (!name || !one(s, "level") || !kids(s, "text").length) continue; // class-list add-ons repeat a spell with no text
    const full = txt(s), src = sourceOf(full);
    let desc = unsource(full), higher = "";
    const h = /\n\s*(?:At Higher Levels|Using a Higher-Level Spell Slot|Cantrip Upgrade)[.:]?\s*/i.exec(desc);
    if (h) { higher = desc.slice(h.index + h[0].length).trim(); desc = desc.slice(0, h.index).trim(); }
    const dur = one(s, "duration"), old = mixed && !newRules(raw);
    spells.push({
      key: `fc_${slug(raw)}`, name, book: "fightclub", bookName: src || fileName, level: +one(s, "level") || 0, school: SCHOOL[one(s, "school").toUpperCase()] || one(s, "school"), time: one(s, "time").replace(/^1 (action|bonus action|reaction)/i, "$1"), range: one(s, "range"),
      components: one(s, "components"), duration: dur.replace(/^concentration,?\s*(up to\s*)?/i, ""), concentration: /concentration/i.test(dur), ritual: /^y/i.test(one(s, "ritual")), save: "", attack: false, damage: "", damageTypes: "", desc, higher, ...(old ? { old } : {}),
    });
  }
  const dmgType = { S: "slashing", P: "piercing", B: "bludgeoning", A: "acid", C: "cold", F: "fire", FC: "force", L: "lightning", N: "necrotic", PS: "poison", PY: "psychic", R: "radiant", T: "thunder" };
  const itemKind = (t) => (/^(?:M|R|A)$/.test(t) ? "weapon" : /^(?:LA|MA|HA|S)$/.test(t) ? "armor" : "gear");
  const itemText = (i) => {
    const d1 = one(i, "dmg1"), d2 = one(i, "dmg2"), ac = one(i, "ac"), dt = dmgType[one(i, "dmgtype").toUpperCase()] || "";
    const head = [d1 && `${d1}${d2 && d2 !== d1 ? ` (${d2} two-handed)` : ""} ${dt}`.trim() + " damage.", one(i, "range") && `Range ${one(i, "range")}.`, ac && `AC ${ac}.`].filter(Boolean).join(" ");
    return [head, unsource(txt(i))].filter(Boolean).join(" ");
  };
  for (const i of top("item")) { const raw = one(i, "name"), name = untag(raw); if (name) items.push({ name, detail: untag(one(i, "detail")), magic: /^y/i.test(one(i, "magic")), kind: itemKind(one(i, "type").toUpperCase()), desc: itemText(i), src: sourceOf(txt(i)), ...(mixed && !newRules(raw) ? { old: true } : {}) }); }
  if (!monsters.length && !spells.length && !items.length) throw new Error(`${fileName} has no monsters, spells or items in it.`);
  return tidyBook({ monsters, spells, items });
}
export async function importFile(file) {
  const name = file.name.replace(/\.xml$/i, ""), b = parseFightClub(await file.text(), name);
  await store("readwrite", (s) => s.put({ key: name, name, at: Date.now(), ...b }));
  return { name, monsters: b.monsters.length, spells: b.spells.length, items: b.items.length };
}

// ------------------------------------------------------------ for guides

// What's in the books, with no rules text: names and the numbers needed to choose encounters
export function guideIndex(books, { old = false } = {}) {
  const keep = (l) => l.filter((x) => old || !x.old), all = (k) => keep(books.flatMap((b) => b[k] || []));
  const by = (list, key) => { const g = new Map(); for (const x of list) { const k = key(x) || "Unknown source"; if (!g.has(k)) g.set(k, []); g.get(k).push(x); } return [...g].sort((a, b) => a[0].localeCompare(b[0])); };
  const uniq = (list, k) => [...new Map(list.map((x) => [k(x), x])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const crN = (c) => { const m = /^(\d+)\/(\d+)$/.exec(c); return m ? m[1] / m[2] : +c || 0; };
  const out = ["# Compendium index", "", "Names and key numbers from Matt's own compendium, for choosing monsters, spells and treasure in guides. No rules text.", "In a battle map's tokens, use a monster from here as `\"monster\": \"<exact name>\", \"book\": \"fightclub\"`. The full stat block loads from Matt's browser.", "", "## Monsters", "Name | CR | Size and type | AC | HP | Notes | Environment"];
  for (const [src, l] of by(uniq(all("monsters"), (m) => m.bookName + m.name), (m) => m.bookName)) {
    out.push("", `### ${src}`);
    for (const m of l.sort((a, b) => crN(a.cr) - crN(b.cr) || a.name.localeCompare(b.name))) {
      const note = [m.legendary.length && "legendary", [...m.traits, ...m.actions].some(([n]) => /spellcasting/i.test(n)) && "caster", m.speed.fly && "flies", m.speed.swim && "swims", m.speed.burrow && "burrows"].filter(Boolean).join(", ");
      out.push(`${m.name} | ${m.cr} | ${nice(m.size)} ${m.type} | ${m.ac} | ${m.hp} | ${note || "–"} | ${(m.env || "any").replace(/planar \(([^)]*)\)/g, "$1")}`);
    }
  }
  const spells = uniq(all("spells"), (s) => s.name);
  if (spells.length) { out.push("", "## Spells"); for (let l = 0; l < 10; l++) { const x = spells.filter((s) => s.level === l); if (x.length) out.push(`**${l ? `Level ${l}` : "Cantrips"}:** ${x.map((s) => s.name).join(", ")}`); } }
  const magic = uniq(all("items").filter((i) => i.magic || /\b(?:uncommon|rare|legendary|artifact)\b/i.test(i.detail)), (i) => i.name);
  if (magic.length) { out.push("", "## Magic items"); for (const [r, l] of by(magic, (i) => (/(artifact|legendary|very rare|uncommon|common|rare)/i.exec(i.detail) || ["", "Rarity varies"])[1].toLowerCase())) out.push(`**${nice(r)}:** ${l.map((i) => i.name).join(", ")}`); }
  return out.join("\n") + "\n";
}
// Chosen stat blocks as text, for a guide that needs to build on one
export function statText(m) {
  const sg = (n) => (n < 0 ? n : `+${n}`), sec = (t, l) => (l?.length ? [`\n**${t}**`, ...l.map(([n, d]) => `- **${n}.** ${d}`)] : []), sp = m.speed;
  return [`### ${m.name} (${m.bookName})`, `${nice(m.size)} ${m.type}, ${m.alignment} · CR ${m.cr}`, `AC ${m.ac} · HP ${m.hp}${m.hitDice ? ` (${m.hitDice})` : ""} · Initiative ${sg(m.init ?? Math.floor((m.abilities.dex - 10) / 2))}`,
    `Speed ${sp.walk} ft.${["fly", "swim", "climb", "burrow"].filter((k) => sp[k]).map((k) => `, ${k} ${sp[k]} ft.`).join("")}`, Object.entries(m.abilities).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(" · "),
    ...[["Saves", Object.entries(m.saves).map(([k, v]) => `${nice(k)} ${sg(v)}`).join(", ")], ["Skills", m.skills], ["Gear", m.gear], ["Resistances", m.resist], ["Immunities", [m.immune, m.condImmune].filter(Boolean).join("; ")], ["Vulnerabilities", m.vuln], ["Senses", m.senses], ["Languages", m.languages]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    ...sec("Traits", m.traits), ...sec("Actions", m.actions), ...sec("Bonus actions", m.bonus), ...sec("Reactions", m.reactions), ...sec("Legendary actions", m.legendary)].join("\n");
}
