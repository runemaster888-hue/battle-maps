// Open rules content (monsters and spells) for Battle Tokens.
//
// Bundled: SRD 5.2 and SRD 5.1 (Wizards of the Coast, CC-BY-4.0), built from Open5e's data
// by tools/build-content.mjs into docs/content/<book>.json.
// Third-party books (Tome of Beasts, Creature Codex, Black Flag, Level Up A5E…) are fetched
// live from the Open5e API in the GM's browser when picked, not redistributed by us.
//
// Everything is converted to one compact "monster" shape, then to a battletoken.

import { listBooks } from "../cards/fightclub.js";
import { guessBody, guessBeast, guessElement, crNumber } from "./forge.js";

export const BUNDLED = [
  { key: "srd-2024", name: "SRD 5.2 (2024 rules)", short: "SRD 5.2", file: "srd-2024.json" },
  { key: "srd-2014", name: "SRD 5.1 (2014 rules)", short: "SRD 5.1", file: "srd-2014.json" },
];
// Open5e documents with creatures (live). Licences as Open5e lists them.
export const LIVE = [
  { key: "tob-2023", name: "Tome of Beasts 1 (2023 Edition)", short: "ToB1", publisher: "Kobold Press", license: "OGL 1.0a" },
  { key: "tob2", name: "Tome of Beasts 2", short: "ToB2", publisher: "Kobold Press", license: "OGL 1.0a" },
  { key: "tob3", name: "Tome of Beasts 3", short: "ToB3", publisher: "Kobold Press", license: "OGL 1.0a" },
  { key: "ccdx", name: "Creature Codex", short: "Creature Codex", publisher: "Kobold Press", license: "OGL 1.0a" },
  { key: "bfrd", name: "Black Flag SRD", short: "Black Flag", publisher: "Kobold Press", license: "CC-BY-4.0" },
  { key: "a5e-mm", name: "Level Up A5E Monstrous Menagerie", short: "A5E MM", publisher: "EN Publishing", license: "OGL 1.0a" },
  { key: "tdcs", name: "Tal'Dorei Campaign Setting", short: "Tal'Dorei", publisher: "Green Ronin", license: "OGL 1.0a" },
];
// Open5e documents with spells (live)
export const LIVE_SPELLS = [
  { key: "deepm", name: "Deep Magic for 5th Edition", short: "Deep Magic", publisher: "Kobold Press", license: "OGL 1.0a" },
  { key: "deepmx", name: "Deep Magic Extended", short: "Deep Magic X", publisher: "Kobold Press", license: "OGL 1.0a" },
  { key: "toh", name: "Tome of Heroes", short: "ToH", publisher: "Kobold Press", license: "OGL 1.0a" },
  { key: "kp", name: "Kobold Press Compilation", short: "KP", publisher: "Kobold Press", license: "OGL 1.0a" },
  { key: "wz", name: "Warlock Zine", short: "Warlock", publisher: "Kobold Press", license: "OGL 1.0a" },
  { key: "a5e-ag", name: "Level Up A5E Adventurer's Guide", short: "A5E AG", publisher: "EN Publishing", license: "CC-BY-4.0" },
  { key: "spells-that-dont-suck", name: "Spells That Don't Suck", short: "STDS", publisher: "somanyrobots", license: "CC-BY-4.0" },
];
export const OPEN5E_API = "https://api.open5e.com/v2";

export const ATTRIBUTION = {
  "srd-2024": "This work includes material from the System Reference Document 5.2 (“SRD 5.2”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.",
  "srd-2014": "This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.",
};

// ------------------------------------------------------------------ text helpers

const ABIL = ["str", "dex", "con", "int", "wis", "cha"];
const ABIL_LONG = { str: "strength", dex: "dexterity", con: "constitution", int: "intelligence", wis: "wisdom", cha: "charisma" };
export const mod = (score) => Math.floor((score - 10) / 2);
const signed = (n) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);
const title = (s) => String(s || "").replace(/(^|[\s(\/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());

export function crText(cr) {
  const n = typeof cr === "number" ? cr : parseFloat(cr);
  if (!Number.isFinite(n)) return String(cr ?? "");
  return n === 0.125 ? "1/8" : n === 0.25 ? "1/4" : n === 0.5 ? "1/2" : String(+n.toFixed(3));
}

// Turn stat-block rolls into Forge dice chips: "+5 to hit" -> "[1d20+5] to hit",
// "Attack Roll: +9" -> "Attack Roll: [1d20+9]", "12 (2d6 + 5)" -> "12 [2d6+5]"
export function chips(text, { bare = false } = {}) {
  let s = String(text || "").replace(/[_*]+/g, "").replace(/−/g, "-").replace(/\s+\n/g, "\n").trim();
  s = s.replace(/\(\s*(\d+d\d+)\s*(?:([+-])\s*(\d+))?\s*\)/gi, (m, d, sign, n) => `[${d.toLowerCase()}${sign ? sign + n : ""}]`);
  s = s.replace(/(Attack(?: Roll)?:)\s*([+-]\d+)/g, (m, a, b) => `${a} [1d20${b}]`);
  s = s.replace(/(^|[\s,(])([+-]\d+) to hit/g, (m, pre, b) => `${pre}[1d20${b}] to hit`);
  if (bare) s = s.replace(/(^|[^\[\w+])(\d+d\d+(?:\s*[+-]\s*\d+)?)(?![\]\w])/gi, (m, pre, d) => `${pre}[${d.replace(/\s+/g, "").toLowerCase()}]`);
  return s;
}

function usageSuffix(type, param, cost) {
  const t = String(type || "").toUpperCase();
  let out = "";
  if (t.startsWith("RECHARGE_ON_ROLL") || (t === "RECHARGE" && param)) out = ` (Recharge ${param}${param < 6 ? "–6" : ""})`;
  else if (t === "RECHARGE_AFTER_REST" || (t === "RECHARGE" && !param)) out = " (Recharges after a Rest)";
  else if (t === "PER_DAY") out = ` (${param}/Day)`;
  if (cost && cost > 1) out += ` (Costs ${cost} Actions)`;
  return out;
}

function senses(o) {
  const out = [];
  for (const [k, label] of [["blindsight_range", "Blindsight"], ["darkvision_range", "Darkvision"], ["tremorsense_range", "Tremorsense"], ["truesight_range", "Truesight"]]) if (o[k]) out.push(`${label} ${o[k]} ft.`);
  if (o.passive_perception != null) out.push(`Passive Perception ${o.passive_perception}`);
  return out.join(", ");
}

// ------------------------------------------------------------------ converters to the compact shape

// From Open5e's v2 API (one creature object, actions and traits nested)
export function fromApi(c) {
  const abil = c.ability_scores || {};
  const abilities = Object.fromEntries(ABIL.map((a) => [a, abil[ABIL_LONG[a]] ?? 10]));
  const saves = {};
  for (const a of ABIL) { const v = c.saving_throws?.[ABIL_LONG[a]]; if (v != null && v !== mod(abilities[a])) saves[a] = v; }
  const skills = Object.entries(c.skill_bonuses || {}).filter(([, v]) => v != null).map(([k, v]) => `${title(k.replace(/_/g, " "))} ${signed(v)}`).join(", ");
  const sp = c.speed_all || c.speed || {};
  const lists = { traits: [], actions: [], bonus: [], reactions: [], legendary: [] };
  for (const t of c.traits || []) lists.traits.push([t.name, t.desc]);
  for (const a of [...(c.actions || [])].sort((x, y) => (x.order_in_statblock ?? 0) - (y.order_in_statblock ?? 0))) {
    const lim = a.usage_limits || {};
    const name = a.name + usageSuffix(lim.type, lim.param, a.legendary_action_cost);
    const list = { ACTION: "actions", BONUS_ACTION: "bonus", REACTION: "reactions", LEGENDARY_ACTION: "legendary" }[a.action_type] || "actions";
    lists[list].push([name, a.desc]);
  }
  const ri = c.resistances_and_immunities || {};
  return {
    key: c.key, name: c.name, book: c.document?.key || "", bookName: c.document?.name || "",
    size: c.size?.key || String(c.size || "medium").toLowerCase(), type: c.type?.key || String(c.type?.name || c.type || "").toLowerCase(),
    alignment: c.alignment || "", ac: c.armor_class, acNote: c.armor_detail || "", hp: c.hit_points, hitDice: c.hit_dice || "",
    speed: { walk: sp.walk || 0, fly: sp.fly || 0, swim: sp.swim || 0, climb: sp.climb || 0, burrow: sp.burrow || 0, hover: !!sp.hover },
    abilities, saves, skills, senses: senses(c), languages: c.languages?.as_string || "", cr: crText(c.challenge_rating),
    resist: ri.damage_resistances_display || "", immune: ri.damage_immunities_display || "", vuln: ri.damage_vulnerabilities_display || "",
    condImmune: ri.condition_immunities_display || "", ...lists,
  };
}

// From Open5e's raw data files (Creature.json + CreatureAction.json + CreatureTrait.json); build time
export function fromDump(f, key, actions, traits, bookKey, bookName) {
  const abilities = Object.fromEntries(ABIL.map((a) => [a, f[`ability_score_${ABIL_LONG[a]}`] ?? 10]));
  const saves = {};
  for (const a of ABIL) { const v = f[`saving_throw_${ABIL_LONG[a]}`]; if (v != null && v !== mod(abilities[a])) saves[a] = v; }
  const skills = Object.keys(f).filter((k) => k.startsWith("skill_bonus_") && f[k] != null).map((k) => `${title(k.slice(12).replace(/_/g, " "))} ${signed(f[k])}`).join(", ");
  const lists = { traits: [], actions: [], bonus: [], reactions: [], legendary: [] };
  for (const t of traits) lists.traits.push([t.name, t.desc]);
  for (const a of actions.sort((x, y) => (x.order_in_statblock ?? 0) - (y.order_in_statblock ?? 0))) {
    const list = { ACTION: "actions", BONUS_ACTION: "bonus", REACTION: "reactions", LEGENDARY_ACTION: "legendary" }[a.action_type] || "actions";
    lists[list].push([a.name + usageSuffix(a.uses_type, a.uses_param, a.legendary_action_cost), a.desc]);
  }
  return {
    key, name: f.name, book: bookKey, bookName,
    // SRD 5.2's people are "Medium or Small"; Open5e stores Small, Medium suits the usual token
    size: bookKey === "srd-2024" && f.type === "humanoid" && f.size === "small" ? "medium" : String(f.size || "medium").toLowerCase(), type: String(f.type || "").toLowerCase(),
    alignment: f.alignment || "", ac: f.armor_class, acNote: f.armor_detail || "", hp: f.hit_points, hitDice: (f.hit_dice || "").replace(/\s+/g, " "),
    speed: { walk: f.walk || 0, fly: f.fly || 0, swim: f.swim || 0, climb: f.climb || 0, burrow: f.burrow || 0, hover: !!f.hover },
    abilities, saves, skills, senses: senses(f), languages: f.languages_desc || "", cr: crText(f.challenge_rating),
    resist: f.damage_resistances_display || "", immune: f.damage_immunities_display || "", vuln: f.damage_vulnerabilities_display || "",
    condImmune: f.condition_immunities_display || "", ...lists,
  };
}

// Spells, compact; from the API or the dump (same field names)
export function spellFrom(s, key, bookKey) {
  const comps = [s.verbal && "V", s.somatic && "S", s.material && `M${s.material_specified ? ` (${s.material_specified})` : ""}`].filter(Boolean).join(", ");
  return {
    key: key || s.key, name: s.name, book: bookKey || s.document?.key || s.document || "", level: s.level ?? 0, school: s.school?.key || s.school || "",
    time: s.casting_time || "", range: s.range_text || (s.range ? `${s.range} ${s.range_unit || "feet"}` : ""), components: comps,
    duration: s.duration || "", concentration: !!s.concentration, ritual: !!s.ritual,
    save: s.saving_throw_ability || "", attack: !!s.attack_roll, damage: s.damage_roll || "", damageTypes: (s.damage_types || []).join(", "),
    desc: s.desc || "", higher: s.higher_level || "",
  };
}

// ------------------------------------------------------------------ to a battletoken

const ORDINAL = ["Cantrip", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
export function spellLevelText(l) { return l === 0 ? "Cantrip" : `${ORDINAL[l]}-level`; }
function short(text, max) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "));
  return (end > max * 0.5 ? cut.slice(0, end + 1) : cut.trimEnd() + "…");
}

// A spell as an entry for a token's Spells list
export function spellEntry(sp, { maxDesc = 420 } = {}) {
  const bits = [
    sp.level === 0 ? `${title(sp.school)} cantrip` : `Level ${sp.level} ${title(sp.school)}`,
    sp.time && title(sp.time), sp.range, sp.duration && (sp.concentration ? `Concentration, ${sp.duration}` : title(sp.duration)),
    sp.save && `${sp.save.slice(0, 3).toUpperCase()} save`, sp.attack && "spell attack",
    sp.damage && `[${String(sp.damage).replace(/\s+/g, "").toLowerCase()}]${sp.damageTypes ? ` ${title(sp.damageTypes)}` : ""}`,
  ].filter(Boolean);
  return { name: sp.name + (sp.ritual ? " (ritual)" : ""), description: `${bits.join(" · ")}. ${chips(short(sp.desc, maxDesc), { bare: true })}`.trim() };
}

// Pick a look (preset) from creature type and name
const PRESET_WORDS = [
  // creatures first ("Goblin Warrior" is a goblin, "Giant Spider" a spider)
  [/goblin|hobgoblin|bugbear|kobold/, "goblin"], [/\borcs?\b|ogre|troll|gnoll/, "orc"], [/dragon|wyrmling|drake|wyvern/, "young_dragon"],
  [/spider|scorpion|beetle|insect|centipede|\bants?\b|wasp/, "giant_spider"], [/ooze|jelly|pudding|cube|slime|blob/, "ooze"], [/mephit/, "mephit"],
  [/elemental|genie|djinni|efreeti|salamander/, "fire_elemental"], [/skeleton|lich|bone|wight|wraith|specter|spectre|ghost|banshee|mummy|vampire/, "skeleton"],
  [/zombie|ghoul|ghast/, "zombie"], [/wolf|hound|dog|jackal|worg|hyena/, "wolf"], [/bear\b|owlbear/, "bear"],
  [/tiger|lion|panther|leopard|jaguar|cheetah|lynx|\bcat\b|sabre|saber|smilodon|displacer/, "tiger"], [/boar|\bpig\b|\bhog\b|rat\b|mouse|weasel|badger/, "giant_rat"],
  [/(?<!sea)horse|pony|mule|donkey|camel|pegasus|unicorn|nightmare/, "horse"], [/\bapes?\b|baboon|gorilla|yeti/, "ape"], [/deer|\belk\b|stag|moose|goat|antelope|\bram\b/, "elk"],
  [/eagle|hawk|owl\b|raven|vulture|griffon|harpy|\broc\b|bird|\bbat\b/, "giant_eagle"], [/snake|serpent|naga|viper|python|crocodile|lizard/, "snake"],
  [/devil|demon|\bimp\b|fiend|tiefling|cambion|succubus|incubus/, "tiefling"], [/\belf\b|\belves\b|drow/, "elf_archer"], [/dwarf|duergar/, "dwarf"],
  // then people by trade
  [/cultist|fanatic|acolyte/, "cultist"], [/priest|cleric|druid/, "priest"], [/mage|wizard|sorcerer|warlock|apprentice/, "mage"],
  [/guard|watch/, "guard"], [/knight|paladin|champion|gladiator|veteran|warrior|soldier|captain|sentinel/, "knight"],
  [/bandit|thug|pirate|brigand|spy|assassin|scout|tough|archer/, "bandit"], [/noble|aristocrat/, "noble"], [/merchant|commoner|peasant/, "merchant"],
];
const TYPE_PRESET = { humanoid: "bandit", beast: "wolf", dragon: "young_dragon", undead: "skeleton", elemental: "fire_elemental", monstrosity: "bear",
  fiend: "tiefling", celestial: "priest", construct: "knight", giant: "orc", fey: "elf_archer", ooze: "ooze", plant: "ooze", aberration: "ooze" };
const DRAGON_COLOURS = { red: "#a1261d", blue: "#2a5aa8", green: "#2f7a3a", black: "#2a2a2e", white: "#d8dde4", gold: "#c9a227", silver: "#aab4bf", bronze: "#9a6a2a", brass: "#b8903a", copper: "#b0643a" };

export function lookFor(m) {
  const n = String(m.name).toLowerCase();
  let preset = null;
  for (const [re, p] of PRESET_WORDS) if (re.test(n)) { preset = p; break; }
  if (!preset) preset = TYPE_PRESET[m.type] || "bandit";
  const look = {};
  if (preset === "young_dragon") for (const [c, hex] of Object.entries(DRAGON_COLOURS)) if (n.includes(c)) { look.scales = hex; look.wings = hex; }
  if (preset === "fire_elemental") look.element = guessElement(n);
  if (preset === "tiger") {
    if (/lion/.test(n)) Object.assign(look, { pattern: "mane", fur: "#c99a52" });
    else if (/leopard|jaguar|cheetah/.test(n)) Object.assign(look, { pattern: "spots", fur: "#d0a050" });
    else if (/panther|displacer/.test(n)) Object.assign(look, { pattern: "plain", fur: "#26232a" });
    else if (/\bcat\b|lynx/.test(n)) Object.assign(look, { pattern: "stripes", fur: "#9a8a76" });
  }
  if (/polar|winter|white|arctic|frost/.test(n) && ["wolf", "bear", "tiger"].includes(preset)) look.fur = "#e6e6ea";
  if (/black bear|shadow|dire/.test(n) && ["wolf", "bear"].includes(preset)) look.fur = preset === "bear" ? "#221c1a" : "#3a3634";
  if (m.type === "construct") Object.assign(look, { skin: "#8d939b", armor: "plate", headgear: "helmet" });
  if (m.type === "celestial") Object.assign(look, { skin: "#f2d8b0", headgear: "circlet", outfit: "#e8e0c8", trim: "#d9b44a" });
  if (m.type === "plant") look.body = "#4f7a35";
  if (m.type === "aberration") look.body = "#6a3a8a";
  if (["wolf", "bear", "tiger", "giant_rat", "ape", "horse", "elk"].includes(preset)) {
    const g = guessBeast(n);
    look.beastType = g !== "wolf" ? g : { bear: "bear", tiger: "cat", giant_rat: "rat", ape: "ape", horse: "horse", elk: "deer" }[preset] || "wolf";
  }
  return { preset, look, body: guessBody(`${m.type} ${n}`) };
}

const SIZES = new Set(["tiny", "small", "medium", "large", "huge", "gargantuan"]);

// The token fields a monster gives (stats, info, lists, size, name); look comes from lookFor
export function monsterSheet(m) {
  const stats = { hp: m.hp, maxHp: m.hp, ac: m.ac, cr: m.cr, speed: m.speed.walk || 0, ...m.abilities };
  for (const k of ["fly", "swim", "climb", "burrow"]) if (m.speed[k]) stats[k] = m.speed[k];
  for (const [a, v] of Object.entries(m.saves || {})) stats[`${a}Save`] = v;
  const crN = crNumber(m.cr);
  if (Number.isFinite(crN)) stats.prof = crN < 5 ? 2 : crN < 9 ? 3 : crN < 13 ? 4 : crN < 17 ? 5 : crN < 21 ? 6 : crN < 25 ? 7 : crN < 29 ? 8 : 9;
  const info = {
    species: `${title(m.type)}${m.size ? ` (${title(m.size)})` : ""}`, alignment: title(m.alignment), senses: m.senses, languages: m.languages,
    skills: m.skills, resistance: m.resist, immunity: m.immune, vulnerable: m.vuln, conditionImmunity: m.condImmune,
    savingThrows: Object.entries(m.saves || {}).map(([a, v]) => `${title(a)} ${signed(v)}`).join(", "),
  };
  for (const k of Object.keys(info)) if (!info[k]) delete info[k];
  const L = (arr) => (arr || []).map(([name, desc]) => ({ name, description: chips(desc) }));
  const lists = { traits: L(m.traits), actions: L(m.actions), bonusActions: L(m.bonus), reactions: L(m.reactions), legendary: L(m.legendary) };
  for (const k of Object.keys(lists)) if (!lists[k].length) delete lists[k];
  const notes = [m.acNote && `AC ${m.ac} (${m.acNote})`, m.hitDice && `HP ${m.hp} (${m.hitDice})`, m.speed.hover && "Hovers", `From ${m.bookName || m.book}`].filter(Boolean).join(" · ");
  return { name: m.name, size: SIZES.has(m.size) ? m.size : "medium", stats, info, lists, notes };
}

// A whole new battletoken from a monster
export function monsterToken(m) {
  const { preset, look } = lookFor(m);
  return { ...monsterSheet(m), preset, look, allegiance: "enemy", monster: m.name, book: m.book, pending: null };
}

// ------------------------------------------------------------------ loading (browser)

const cache = new Map();
// base: the URL of the content folder (…/battle-maps/content/)
export async function loadBundled(bookKey, base) {
  if (cache.has(bookKey)) return cache.get(bookKey);
  const b = BUNDLED.find((x) => x.key === bookKey);
  const p = fetch(new URL(b.file, base)).then((r) => { if (!r.ok) throw new Error(`Couldn't load ${b.name} (${r.status}).`); return r.json(); });
  cache.set(bookKey, p);
  p.catch(() => cache.delete(bookKey));
  return p;
}

// Live from Open5e: all creatures (or spells) of one document, a page at a time
export async function loadLive(bookKey, kind = "creatures", onProgress = () => {}) {
  const id = `${kind}:${bookKey}`;
  if (cache.has(id)) return cache.get(id);
  const p = (async () => {
    const out = [];
    let url = `${OPEN5E_API}/${kind}/?document__key=${encodeURIComponent(bookKey)}&limit=200`;
    while (url) {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`Open5e didn't answer (${r.status}).`);
      const j = await r.json();
      for (const c of j.results || []) out.push(kind === "creatures" ? fromApi(c) : spellFrom(c, c.key, bookKey));
      onProgress(out.length, j.count || out.length);
      url = j.next ? j.next.replace(/^http:/, "https:") : null;
    }
    return kind === "creatures" ? { monsters: out, spells: [] } : { monsters: [], spells: out };
  })();
  cache.set(id, p);
  p.catch(() => cache.delete(id));
  return p;
}

// ------------------------------------------------------------------ "monster" references on tokens

// Where the content files live, from any page of the site (…/, …/tokens/)
export function contentBase() {
  return new URL(/\/tokens\/[^/]*$/.test(location.pathname) ? "../content/" : "content/", location.href);
}

const squash = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
export function findMonster(monsters, name) {
  const want = squash(name);
  return monsters.find((m) => squash(m.name) === want)
    || monsters.find((m) => squash(m.name).startsWith(want))
    || monsters.find((m) => squash(m.name).includes(want))
    || null;
}

// Monsters from the Fight Club files the GM loaded in Battle Cards (kept in this browser)
export const LOADED = { key: "fightclub", name: "Your Fight Club files", short: "Your files" };
// An item in the shape the gear picker uses. Files loaded before 1.4.0 kept no item text (desc is undefined).
export function loadedItem(i) {
  const d = String(i.detail || ""), rarity = (/\b(artifact|legendary|very rare|uncommon|common|rare)\b/i.exec(d) || [])[1]?.toLowerCase() || "";
  const magic = i.magic || (!!rarity && rarity !== "common");
  return { name: i.name, bookName: i.src || "", kind: magic ? "magic" : i.kind || "gear", rarity: magic ? rarity : "", attune: magic && /attunement/i.test(d), desc: i.desc || "", noText: i.desc === undefined };
}
export async function loadLoaded() {
  const books = await listBooks();
  const byAge = (old) => books.flatMap((b) => b.monsters.filter((m) => !!m.old === old));
  const items = books.flatMap((b) => b.items || []).map(loadedItem);
  return { monsters: [...byAge(false), ...byAge(true)], spells: books.flatMap((b) => b.spells), items, files: books.length };
}

async function monstersOf(book, base) {
  if (book === LOADED.key) return (await loadLoaded()).monsters;
  if (BUNDLED.some((b) => b.key === book)) return (await loadBundled(book, base)).monsters;
  if (LIVE.some((b) => b.key === book)) return (await loadLive(book)).monsters;
  return null;
}

// Fill a token's sheet (and size and look, unless it set them) from a monster
export function applyMonster(token, m, { look = true, size = true } = {}) {
  const sh = monsterSheet(m);
  const out = { ...token, stats: { ...sh.stats, ...token.stats }, info: { ...sh.info, ...token.info }, lists: { ...sh.lists, ...token.lists } };
  if (size) out.size = sh.size;
  if (look) {
    const l = lookFor(m);
    out.preset = l.preset;
    out.body = "";
    out.look = { ...l.look };
  }
  if (!token.notes) out.notes = sh.notes;
  out.monster = m.name;
  out.book = m.book;
  out.pending = null;
  return out;
}

// Resolve one token's pending monster. Returns { token, missing }
export async function resolveToken(token, base = contentBase()) {
  if (!token?.pending) return { token, missing: null };
  const books = token.book ? [token.book] : [BUNDLED[0].key, LOADED.key, ...BUNDLED.slice(1).map((b) => b.key)];
  const lists = [];
  for (const b of books) lists.push(await monstersOf(b, base).catch(() => null));
  // an exact name in any book beats a near match in an earlier one
  const want = squash(token.monster);
  for (const exact of [true, false]) for (const list of lists) {
    const m = list && (exact ? list.find((x) => squash(x.name) === want) : findMonster(list, token.monster));
    if (m) return { token: applyMonster(token, m, token.pending), missing: null };
  }
  return { token: { ...token, pending: null }, missing: `${token.monster}${token.book ? ` (${token.book})` : ""}` };
}

// Fill every library token that names a monster but hasn't been filled yet.
// lib: tokens/library.js; normalize: spec.js normalizeToken; thumb(token) -> data URL (optional)
export async function resolveLibrary(lib, normalize, thumb) {
  const ids = lib.listTokens().filter((e) => e.token?.pending).map((e) => e.id);
  const missing = [];
  let resolved = 0;
  for (const id of ids) {
    const t = lib.getToken(id);
    if (!t?.pending) continue;
    const r = await resolveToken(t);
    const out = normalize(r.token);
    let th = "";
    try { if (thumb) th = await thumb(out); } catch {}
    lib.saveToken(out, th, { auto: true });
    if (r.missing) missing.push(r.missing); else resolved++;
  }
  return { resolved, missing };
}
