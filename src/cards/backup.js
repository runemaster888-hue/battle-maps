// Everything these extensions keep in the browser, as one file, for the GM's other computer.
// Loading merges: the newest version of each map and token wins, and nothing here is deleted.
import { PLUGIN } from "./model.js";
import { listParties, importParty, partyFile } from "./party.js";
import { listBooks, putBook } from "./fightclub.js";
import { librarySnapshot, mergeSnapshot, exportPictures, importPictures } from "../tokens/library.js";

const FORMAT = "battle-extensions-backup/1", MAPS = "battle-maps:library:v1";
// Plain settings that make sense on any computer. How windows fit a screen isn't one of them.
const PREFS = [`${PLUGIN}:mine:GM`, `${PLUGIN}:compact`, "battle-maps:fog-system", "battle-maps:area-keys", "battle-maps:torch", "battle-maps:autolight", "battle-maps:asset-ppi", "battle-maps:asset-ppi-auto", "battle-tokens:new-style", "battle-tokens:hide-enemies", "ddb-forge-bridge:roll-prefs"];
export const PARTS = [["maps", "Maps"], ["tokens", "Tokens"], ["pictures", "Map pictures"], ["books", "Fight Club files"], ["parties", "Saved parties"], ["prefs", "Screen settings and theme"]];

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const squeeze = (blob, st) => new Response(blob.stream().pipeThrough(st));
const toUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });

// The pictures maps use from the GM's own folder (assets/library.js keeps them here)
function pics(mode, fn) {
  return new Promise((res, rej) => {
    const q = indexedDB.open("battle-maps-assets", 1);
    q.onupgradeneeded = () => { q.result.createObjectStore("meta"); q.result.createObjectStore("images"); };
    q.onerror = () => rej(q.error);
    q.onsuccess = () => { const tx = q.result.transaction("images", mode), out = fn(tx.objectStore("images")); tx.oncomplete = () => { q.result.close(); res(out); }; tx.onerror = tx.onabort = () => { q.result.close(); rej(tx.error); }; };
  });
}
async function readPics() {
  const all = await pics("readonly", (s) => { const o = { k: null, v: null }; s.getAllKeys().onsuccess = (e) => { o.k = e.target.result; }; s.getAll().onsuccess = (e) => { o.v = e.target.result; }; return o; });
  const out = [];
  for (const [i, k] of all.k.entries()) { const v = all.v[i], b = v instanceof Blob ? v : v?.blob; if (typeof k === "string" && b instanceof Blob) out.push([k, v instanceof Blob ? null : { ...v, blob: undefined }, await toUrl(b)]); }
  return out;
}

export async function counts() {
  const [books, parties, p] = await Promise.all([listBooks(), listParties().catch(() => []), readPics().catch(() => [])]);
  return { maps: Object.keys(read(MAPS) || {}).length, tokens: Object.keys(librarySnapshot().tokens).length, pictures: p.length, books: books.length, parties: parties.length };
}
export async function makeBackup() {
  const prefs = {}; for (const k of PREFS) { const v = localStorage.getItem(k); if (v != null) prefs[k] = v; }
  const data = { format: FORMAT, at: Date.now(), maps: read(MAPS) || {}, tokens: librarySnapshot(), tokenPictures: exportPictures(), pictures: await readPics().catch(() => []), books: await listBooks(), parties: (await listParties().catch(() => [])).map((p) => JSON.parse(partyFile(p))), prefs };
  return { blob: await squeeze(new Blob([JSON.stringify(data)]), new CompressionStream("gzip")).blob(), name: `battle-backup-${new Date().toISOString().slice(0, 10)}.json.gz` };
}
export async function openBackup(file) {
  let d;
  try {
    const head = new Uint8Array(await file.slice(0, 2).arrayBuffer()), zipped = head[0] === 0x1f && head[1] === 0x8b;
    d = JSON.parse(zipped ? await squeeze(file, new DecompressionStream("gzip")).text() : await file.text());
  } catch { throw new Error("That file couldn’t be read. Pick a battle-backup file."); }
  if (d?.format !== FORMAT) throw new Error("That isn’t a backup from these extensions.");
  const size = (v) => (Array.isArray(v) ? v.length : v ? Object.keys(v).length : 0);
  return { data: d, at: d.at, n: { maps: size(d.maps), tokens: size(d.tokens?.tokens), pictures: size(d.pictures), books: size(d.books), parties: size(d.parties), prefs: size(d.prefs) } };
}
export async function loadBackup(b, want) {
  const d = b.data, said = [], miss = [], part = async (k, fn) => { if (!want.has(k) || !b.n[k]) return; try { said.push(await fn()); } catch { miss.push(PARTS.find((p) => p[0] === k)[1].toLowerCase()); } };
  await part("maps", () => {
    const mine = read(MAPS) || {}; let n = 0;
    for (const [id, e] of Object.entries(d.maps)) if (e?.map && (!mine[id] || (e.updated || 0) > (mine[id].updated || 0))) { mine[id] = e; n++; }
    try { localStorage.setItem(MAPS, JSON.stringify(mine)); } catch { for (const e of Object.values(mine)) e.thumb = null; localStorage.setItem(MAPS, JSON.stringify(mine)); } // full: the little previews redraw
    return `${n} map${n === 1 ? "" : "s"}`;
  });
  await part("tokens", () => { const r = mergeSnapshot(d.tokens); importPictures(d.tokenPictures); const n = r.added + r.changed; return `${n} token${n === 1 ? "" : "s"}`; });
  await part("pictures", async () => {
    const have = new Set((await readPics()).map((p) => p[0])), add = [];
    for (const [k, meta, url] of d.pictures) if (!have.has(k) && /^data:image\//.test(url)) { const blob = await (await fetch(url)).blob(); add.push([k, meta ? { ...meta, blob } : blob]); }
    await pics("readwrite", (s) => { for (const [k, v] of add) s.put(v, k); });
    return `${add.length} picture${add.length === 1 ? "" : "s"}`;
  });
  await part("books", async () => { for (const x of d.books) await putBook(x); return `${d.books.length} Fight Club file${d.books.length === 1 ? "" : "s"}`; });
  await part("parties", async () => {
    const mine = new Map((await listParties()).map((p) => [p.name, p.at || 0])); let n = 0;
    for (const p of [...d.parties].reverse()) if (!mine.has(p.name) || (p.at || 0) > mine.get(p.name)) { await importParty(JSON.stringify(p), true); n++; }
    return `${n} part${n === 1 ? "y" : "ies"}`;
  });
  await part("prefs", () => { for (const k of PREFS) if (typeof d.prefs[k] === "string") localStorage.setItem(k, d.prefs[k]); return "settings"; });
  return { said: said.filter((x) => !/^0 /.test(x)), miss };
}
