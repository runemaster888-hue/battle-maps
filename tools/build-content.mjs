// Build the bundled rules content (SRD 5.2 + SRD 5.1) for Battle Tokens from Open5e's data files.
//   node tools/build-content.mjs <path to open5e-api>/data/v2/wizards-of-the-coast
// Writes public/content/<book>.json. Both SRDs are CC-BY-4.0 (Wizards of the Coast); attribution
// travels with each file and is shown in the editor.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fromDump, spellFrom, crText, ATTRIBUTION, BUNDLED } from "../src/tokens/rules.js";

const root = process.argv[2] || "/home/claude/research/open5e/repo/data/v2/wizards-of-the-coast";
const out = "public/content";
mkdirSync(out, { recursive: true });

const load = (book, file) => { try { return JSON.parse(readFileSync(join(root, book, file), "utf8")); } catch { return []; } };
const byParent = (rows) => { const m = new Map(); for (const r of rows) { const p = r.fields.parent; if (!m.has(p)) m.set(p, []); m.get(p).push(r.fields); } return m; };
const trim = (s, max) => { s = String(s || "").trim(); return s.length > max ? s.slice(0, max).replace(/\s+\S*$/, "") + "…" : s; };
const title = (s) => String(s || "").replace(/(^|[\s(\/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());

for (const meta of BUNDLED) {
  const book = meta.key;
  const doc = load(book, "Document.json")[0]?.fields || {};
  const creatures = load(book, "Creature.json");
  const actions = byParent(load(book, "CreatureAction.json"));
  const traits = byParent(load(book, "CreatureTrait.json"));
  const monsters = creatures.map((c) => fromDump(c.fields, c.pk, actions.get(c.pk) || [], traits.get(c.pk) || [], book, meta.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  // spells, with their classes
  const spells = load(book, "Spell.json").map((s) => {
    const sp = spellFrom({ ...s.fields, damage_types: s.fields.damage_types || [] }, s.pk, book);
    sp.classes = (s.fields.classes || []).map((k) => title(String(k).replace(/^srd(-2024)?_/, "").replace(/-/g, " "))).join(", ");
    return sp;
  }).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));

  // inventory: weapons (with damage and properties), armour, gear, magic items
  const weapons = new Map(load(book, "Weapon.json").map((w) => [w.pk, w.fields]));
  const props = new Map(load(book, "WeaponProperty.json").map((p) => [p.pk, p.fields.name]));
  const wprops = new Map();
  for (const a of load(book, "WeaponPropertyAssignment.json")) {
    const f = a.fields;
    if (!wprops.has(f.weapon)) wprops.set(f.weapon, []);
    wprops.get(f.weapon).push(`${props.get(f.property) || ""}${f.detail ? ` (${f.detail})` : ""}`.trim());
  }
  const armor = new Map(load(book, "Armor.json").map((a) => [a.pk, a.fields]));
  const items = [];
  for (const it of load(book, "Item.json")) {
    const f = it.fields;
    let desc = f.desc || "";
    let kind = f.category === "weapon" ? "weapon" : f.category === "armor" || f.category === "shield" ? "armor" : "gear";
    if (f.weapon && weapons.has(f.weapon)) {
      const w = weapons.get(f.weapon);
      const range = +w.range ? `, range ${+w.range}/${+w.long_range} ft.` : "";
      const pr = (wprops.get(f.weapon) || []).filter(Boolean);
      desc = `[${w.damage_dice}] ${title(w.damage_type)}${range}${pr.length ? `. ${pr.join(", ")}` : ""}.`;
      kind = "weapon";
    } else if (f.armor && armor.has(f.armor)) {
      const a = armor.get(f.armor);
      desc = `AC ${a.ac_base}${a.ac_add_dexmod ? ` + Dex${a.ac_cap_dexmod ? ` (max ${a.ac_cap_dexmod})` : ""}` : ""}${a.strength_score_required ? `, Str ${a.strength_score_required}` : ""}${a.grants_stealth_disadvantage ? ", Stealth disadvantage" : ""}.`;
      kind = "armor";
    } else if (/vehicle|mount|trade-good|equipment-pack/.test(f.category)) continue;
    items.push({ name: f.name, kind, desc: trim(desc, 500) });
  }
  for (const it of load(book, "MagicItem.json")) {
    const f = it.fields;
    items.push({ name: f.name, kind: "magic", rarity: f.rarity || "", attune: !!f.requires_attunement, desc: trim(f.desc, 900) });
  }
  items.sort((a, b) => a.name.localeCompare(b.name));

  // extra traits for NPCs: species traits and feats
  const species = new Map(load(book, "Species.json").map((s) => [s.pk, s.fields.name]));
  const extra = [];
  for (const t of load(book, "SpeciesTrait.json")) {
    const f = t.fields;
    if (/^(size|speed|age|alignment|languages?|ability score increase|creature type)$/i.test(f.name)) continue;
    extra.push({ name: f.name, desc: trim(f.desc, 900), from: species.get(f.parent) || "Species" });
  }
  for (const t of load(book, "Feat.json")) {
    const f = t.fields;
    const benefits = load(book, "FeatBenefit.json").filter((b) => b.fields.parent === t.pk).map((b) => b.fields.desc).join(" ");
    extra.push({ name: f.name, desc: trim(`${f.desc || ""} ${benefits}`.trim(), 900), from: "Feat" });
  }

  const data = {
    format: "battlerules/1", book, name: meta.name, title: doc.name || meta.name, publisher: "Wizards of the Coast",
    license: "CC-BY-4.0", attribution: ATTRIBUTION[book], source: "Converted from Open5e's open5e-api data (https://github.com/open5e/open5e-api).",
    monsters, spells, items, traits: extra,
  };
  const file = join(out, meta.file);
  writeFileSync(file, JSON.stringify(data));
  const crs = monsters.map((m) => m.cr);
  console.log(`${book}: ${monsters.length} monsters (CR ${crText(0)}–${crs.sort((a, b) => parseFloat(b) - parseFloat(a))[0]}), ${spells.length} spells, ${items.length} items, ${extra.length} traits → ${file} (${(JSON.stringify(data).length / 1024).toFixed(0)} KB)`);
}
