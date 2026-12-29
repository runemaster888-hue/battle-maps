// Monsters and spells: the free 2024 rules (SRD 5.2), plus Fight Club 5e files the GM loads.
// Loaded files stay in this browser (IndexedDB). They are never uploaded anywhere.
import { loadBundled, monsterSheet } from "../tokens/rules.js";
import { toForge, fitMetadata, FORGE_NS, FORGE_NAME, FORGE_FIELDS } from "../tokens/forge.js";
import { UNIT_KEY, setInitTable } from "./model.js";
import { listBooks, removeBook, importFile as importBook } from "./fightclub.js";
export { listBooks, removeBook };
import { slug } from "./parse.js";


const contentUrl = () => new URL("../content/", location.href);
let cache = null;
export function forget() { cache = null; }
export function library() {
  cache ??= (async () => {
    const srd = await loadBundled("srd-2024", contentUrl()).catch(() => ({ monsters: [], spells: [], failed: true }));
    const inits = await fetch(new URL("init-2024.json", contentUrl())).then((r) => r.json()).catch(() => ({}));
    const books = await listBooks();
    const monsters = srd.monsters.map((m) => { const x = inits[slug(m.name)]; return x == null ? m : { ...m, init: x }; }), spells = new Map(), free = new Set(monsters.map((m) => slug(m.name)));
    // the same creature from the free rules and from a book: keep the book's, it has more detail
    for (const b of books) monsters.push(...b.monsters);
    const inBooks = new Set(books.flatMap((b) => b.monsters.filter((m) => !m.old).map((m) => slug(m.name))));
    for (let i = free.size ? srd.monsters.length - 1 : -1; i >= 0; i--) if (inBooks.has(slug(monsters[i].name))) monsters.splice(i, 1);
    for (const old of [true, false]) for (const b of books) for (const s of b.spells) if (!!s.old === old) spells.set(slug(s.name), s);
    setInitTable(monsters);
    for (const s of srd.spells) spells.set(slug(s.name), s);
    return { monsters, spells, books, failed: !!srd.failed, srd: { monsters: srd.monsters.length, spells: srd.spells.length } };
  })();
  return cache;
}
export function search(lib, q) {
  const w = q.trim().toLowerCase();
  if (!w) return [];
  const hits = lib.monsters.filter((m) => m.name.toLowerCase().includes(w));
  return hits.sort((a, b) => b.name.toLowerCase().startsWith(w) - a.name.toLowerCase().startsWith(w) || !!a.old - !!b.old || a.name.localeCompare(b.name)).slice(0, 40);
}

const named = (l) => l.map((name) => ({ name, description: "" }));
const withSpells = (sheet, m) => ({ ...sheet, lists: { ...sheet.lists, ...(m.spells?.length ? { spells: named(m.spells) } : {}), ...(m.gear ? { inventory: named([m.gear]) } : {}) } });
// Metadata that turns a token into this monster (null = remove that key)
export function sheetFor(m, tokenName) {
  const sheet = fitMetadata(toForge({ ...withSpells(monsterSheet(m), m), id: slug(m.name) }, { name: tokenName || m.name })).meta;
  const out = {};
  for (const f of FORGE_FIELDS) out[FORGE_NS + f.bid] = sheet[FORGE_NS + f.bid] ?? null;
  out[FORGE_NAME] = sheet[FORGE_NAME];
  return { meta: out, own: { [UNIT_KEY]: { ...(m.init != null ? { initBonus: m.init } : {}), ...(m.la && m.la !== 3 ? { laMax: m.la } : {}) } } };
}
export async function importFile(file) { const r = await importBook(file); forget(); return r; }
