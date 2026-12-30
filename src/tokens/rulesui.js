// Battle Tokens: browse open rules content (SRD 5.2, SRD 5.1, and third-party open books
// via Open5e) to start a token from a monster, or add traits, actions, spells and gear.

import { BUNDLED, LIVE, LIVE_SPELLS, LOADED, loadLoaded, ATTRIBUTION, loadBundled, loadLive, contentBase, chips, spellEntry, monsterSheet, mod } from "./rules.js";
import { crNumber } from "./forge.js";

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "style") el.style.cssText = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
};
const title = (s) => String(s || "").replace(/(^|[\s(\/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const signed = (n) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);
const squash = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const stripMd = (s) => String(s || "").replace(/[_*]+/g, "");

const BOOK_KEY = "battle-tokens:rules-book";
const getPref = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const setPref = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

export const LIST_TO_MONSTER = { traits: "traits", actions: "actions", bonusActions: "bonus", reactions: "reactions", legendary: "legendary" };
const ITEM_KINDS = [["", "All gear"], ["weapon", "Weapons"], ["armor", "Armour"], ["gear", "Gear & tools"], ["magic", "Magic items"]];
const CR_RANGES = [["", "Any CR"], ["0-1", "CR 0–1"], ["2-4", "CR 2–4"], ["5-8", "CR 5–8"], ["9-12", "CR 9–12"], ["13-16", "CR 13–16"], ["17-20", "CR 17–20"], ["21-30", "CR 21+"]];

function modal(titleText, body, buttons, cls = "") {
  const bg = h("div", { class: "dlg-bg" });
  const close = () => { bg.remove(); document.removeEventListener("keydown", esc); };
  const esc = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc);
  const btnRow = h("div", { class: "dlg-btns" });
  const setButtons = (list) => {
    btnRow.innerHTML = "";
    for (const b of list) {
      if (b.nodeType) { btnRow.append(b); continue; }
      const [label, fn, c, dis] = b;
      btnRow.append(h("button", { class: c || "", disabled: !!dis, onclick: async () => { if ((await fn?.()) !== false) close(); } }, label));
    }
  };
  setButtons(buttons);
  bg.append(h("div", { class: `dlg ${cls}` }, h("h2", {}, titleText), body, btnRow));
  bg.addEventListener("mousedown", (e) => { if (e.target === bg) close(); });
  document.body.append(bg);
  return { close, setButtons };
}

// Which books offer a kind of content
function booksFor(kind) {
  const included = BUNDLED.map((b) => ({ ...b, live: false }));
  included.push({ ...LOADED, live: false });
  if (kind === "items") return { included, online: [] };
  return { included, online: (kind === "spells" ? LIVE_SPELLS : LIVE).map((b) => ({ ...b, live: true })) };
}
function bookSelect(kind, value, onChange) {
  const { included, online } = booksFor(kind);
  const s = h("select", { class: "rules-book", onchange: (e) => onChange(e.target.value) });
  s.append(h("optgroup", { label: "Included" }, included.map((b) => h("option", { value: b.key, selected: b.key === value }, b.name))));
  if (online.length) s.append(h("optgroup", { label: "Online, from Open5e" }, online.map((b) => h("option", { value: b.key, selected: b.key === value }, `${b.name} (${b.publisher})`))));
  return s;
}
const isLocal = (key) => key === LOADED.key || BUNDLED.some((b) => b.key === key);
const loadError = (key, e) => `${e.message || e}${isLocal(key) ? "" : " Open5e may be busy or unreachable; the included SRD books still work."}`;
const NO_FILES = "No Fight Club files loaded in this browser yet. Load one in Battle Cards: Library, then “Your Fight Club files”.";
// "Your Fight Club files" can hold many books at once: a second menu narrows to one of them.
// Hidden when there's only one book to choose.
function sourceFilter(sel, list, value) {
  const names = [...new Set(list.map((x) => x.bookName).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  sel.innerHTML = "";
  sel.append(h("option", { value: "" }, "All my books"), ...names.map((n) => h("option", { value: n, selected: n === value }, n)));
  sel.style.display = names.length > 1 ? "" : "none";
  return names.length > 1 && names.includes(value) ? value : "";
}
const bookInfo = (key) => [...BUNDLED, LOADED, ...LIVE, ...LIVE_SPELLS].find((b) => b.key === key);

async function loadBook(key, kind, progress) {
  if (key === LOADED.key) return loadLoaded();
  if (BUNDLED.some((b) => b.key === key)) return loadBundled(key, contentBase());
  return loadLive(key, kind === "spells" ? "spells" : "creatures", progress);
}

function credit(key) {
  const b = bookInfo(key);
  if (!b) return null;
  if (key === LOADED.key) return h("p", { class: "rules-credit" }, "From files you loaded in Battle Cards’ Library tab. They stay in this browser.");
  if (!b.publisher) {
    return h("p", { class: "rules-credit" }, `${b.name} · © Wizards of the Coast · CC-BY-4.0 · `,
      h("a", { href: "#", onclick: (e) => { e.preventDefault(); creditsDialog(); } }, "Credits"));
  }
  return h("p", { class: "rules-credit" }, `${b.name} · © ${b.publisher} · ${b.license} · loaded from Open5e (open5e.com) when you pick it · `,
    h("a", { href: "#", onclick: (e) => { e.preventDefault(); creditsDialog(); } }, "Credits"));
}

export function creditsDialog() {
  modal("Rules content credits", h("div", { class: "credits" },
    h("h3", {}, "Included books"),
    ...BUNDLED.map((b) => h("p", {}, ATTRIBUTION[b.key])),
    h("p", { class: "help" }, "Converted for Battle Tokens from the Open5e project's data (github.com/open5e/open5e-api). Stat blocks are lightly reformatted (dice become Forge rolls)."),
    h("h3", {}, "Online books"),
    h("p", {}, "Third-party books are read from the Open5e API (api.open5e.com) in your browser when you open them; Battle Tokens doesn't copy or host them. Each is published as open game content by its publisher under the licence shown: the Open Game License 1.0a (OGL) or CC-BY-4.0. Product identity in those books stays with its owners."),
    h("ul", {}, [...LIVE, ...LIVE_SPELLS].filter((b, i, a) => a.findIndex((x) => x.key === b.key) === i).map((b) => h("li", {}, `${b.name} — ${b.publisher} — ${b.license}`)))),
  [["Close", null, "primary"]], "narrow");
}

// ------------------------------------------------------------------ stat block preview

export function statBlock(m) {
  const sp = m.speed || {};
  const speeds = [`${sp.walk || 0} ft.`, ...["fly", "swim", "climb", "burrow"].filter((k) => sp[k]).map((k) => `${title(k)} ${sp[k]} ft.${k === "fly" && sp.hover ? " (hover)" : ""}`)].join(", ");
  const line = (label, v) => (v ? h("div", { class: "sb-line" }, h("b", {}, label + " "), v) : null);
  const saves = Object.entries(m.saves || {}).map(([a, v]) => `${title(a)} ${signed(v)}`).join(", ");
  const section = (label, list) => (list?.length ? [h("h4", {}, label), ...list.map(([n, d]) => h("p", {}, h("b", {}, n + ". "), stripMd(d)))] : []);
  return h("div", { class: "statblock" },
    h("h3", {}, m.name),
    h("div", { class: "sb-sub" }, `${title(m.size)} ${m.type}${m.alignment ? `, ${m.alignment}` : ""}`),
    h("hr"),
    line("AC", `${m.ac}${m.acNote ? ` (${m.acNote})` : ""}`), line("HP", `${m.hp}${m.hitDice ? ` (${m.hitDice})` : ""}`), line("Speed", speeds),
    h("div", { class: "sb-abil" }, ["str", "dex", "con", "int", "wis", "cha"].map((a) => h("div", {}, h("b", {}, a.toUpperCase()), `${m.abilities[a]} (${signed(mod(m.abilities[a]))})`))),
    line("Saves", saves), line("Skills", m.skills), line("Vulnerable", m.vuln), line("Resistant", m.resist), line("Immune", [m.immune, m.condImmune].filter(Boolean).join("; ")),
    line("Senses", m.senses), line("Languages", m.languages), line("CR", m.cr),
    h("hr"),
    ...section("Traits", m.traits), ...section("Actions", m.actions), ...section("Bonus actions", m.bonus), ...section("Reactions", m.reactions), ...section("Legendary actions", m.legendary));
}

// ------------------------------------------------------------------ monster browser

// onNew(monster), onFill(monster, { look }), drawThumb(monster) -> canvas (optional)
export function monsterBrowser({ onNew, onFill, drawThumb, fill = false } = {}) {
  let book = getPref(BOOK_KEY, "srd-2024");
  if (!bookInfo(book) || LIVE_SPELLS.some((b) => b.key === book && !LIVE.some((x) => x.key === book))) book = "srd-2024";
  let data = null, chosen = null, typeVal = "", crVal = "", srcVal = "", gen = 0;
  const search = h("input", { placeholder: "Search monsters (name, type)…", class: "rules-q" });
  const srcSel = h("select", { class: "rules-src", title: "Which of your books", style: "display:none" });
  const typeSel = h("select", {});
  const crSel = h("select", {}, CR_RANGES.map(([v, l]) => h("option", { value: v }, l)));
  const list = h("div", { class: "rules-list" });
  const preview = h("div", { class: "rules-preview" }, h("p", { class: "help" }, "Pick a monster to see its stat block."));
  const creditBox = h("div", {});
  const lookChk = h("input", { type: "checkbox" });
  const bookSel = bookSelect("monsters", book, (v) => { book = v; setPref(BOOK_KEY, v); open(); });

  const fillTypes = () => {
    const types = [...new Set((data?.monsters || []).map((m) => m.type).filter(Boolean))].sort();
    typeSel.innerHTML = "";
    typeSel.append(h("option", { value: "" }, "All types"), ...types.map((t) => h("option", { value: t, selected: t === typeVal }, title(t))));
  };
  const matches = () => {
    const q = search.value.trim().toLowerCase();
    const [lo, hi] = crVal ? crVal.split("-").map(Number) : [null, null];
    return (data?.monsters || []).filter((m) => {
      if (srcVal && m.bookName !== srcVal) return false;
      if (typeVal && m.type !== typeVal) return false;
      if (lo != null) { const c = crNumber(m.cr); if (c == null || c < lo || c > hi + 0.99) return false; }
      if (!q) return true;
      return q.split(/\s+/).every((w) => m.name.toLowerCase().includes(w) || m.type.includes(w));
    });
  };
  const showPreview = async (m) => {
    chosen = m;
    preview.innerHTML = "";
    const art = h("div", { class: "rules-art" });
    preview.append(art, statBlock(m));
    preview.scrollTop = 0;
    for (const r of list.querySelectorAll(".rules-row")) r.classList.toggle("on", r.dataset.key === m.key);
    ui.setButtons(buttons());
    if (drawThumb) { try { const c = await drawThumb(m); if (chosen === m && c) art.append(c); } catch {} }
  };
  const fillList = () => {
    list.innerHTML = "";
    const all = matches();
    const shown = all.slice(0, 300);
    for (const m of shown) {
      list.append(h("button", { class: "rules-row", "data-key": m.key, onclick: () => showPreview(m) },
        h("span", { class: "rr-name" }, m.name), h("small", {}, `${m.cr === "" ? "No CR" : `CR ${m.cr}`} · ${title(m.size)} ${m.type}`,
          book === LOADED.key && m.bookName && !srcVal ? h("span", { class: "rr-src" }, m.bookName) : null)));
    }
    if (!all.length) list.append(h("p", { class: "help" }, data?.files === 0 ? NO_FILES : "No monsters match."));
    else if (all.length > shown.length) list.append(h("p", { class: "help" }, `${all.length - shown.length} more; narrow the search.`));
  };
  const open = async () => {
    const g = ++gen;
    chosen = null;
    creditBox.innerHTML = "";
    creditBox.append(credit(book));
    list.innerHTML = "";
    preview.innerHTML = "";
    preview.append(h("p", { class: "help" }, "Pick a monster to see its stat block."));
    const info = bookInfo(book);
    const msg = h("p", { class: "help" }, `Loading ${info?.name || book}${isLocal(book) ? "" : " from Open5e"}…`);
    list.append(msg);
    ui?.setButtons(buttons());
    try {
      data = await loadBook(book, "monsters", (n, total) => { if (g === gen) msg.textContent = `Loading ${info?.name} from Open5e… ${n}/${total}`; });
      if (g !== gen) return;
      srcVal = sourceFilter(srcSel, book === LOADED.key ? data.monsters : [], srcVal);
      fillTypes();
      if (!typeSel.value) typeVal = "";
      fillList();
    } catch (e) {
      if (g !== gen) return;
      data = null;
      list.innerHTML = "";
      list.append(h("p", { class: "help error" }, loadError(book, e)));
    }
  };
  let tm = 0;
  search.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(fillList, 150); });
  srcSel.addEventListener("change", () => { srcVal = srcSel.value; fillList(); });
  typeSel.addEventListener("change", () => { typeVal = typeSel.value; fillList(); });
  crSel.addEventListener("change", () => { crVal = crSel.value; fillList(); });

  const buttons = () => [
    ["Cancel"],
    onFill ? h("label", { class: "check rules-look" }, lookChk, "Also change look & size") : null,
    onFill ? ["Fill this token", () => { onFill(chosen, { look: lookChk.checked }); }, fill ? "primary" : "", !chosen] : null,
    onNew ? ["New token", () => { onNew(chosen); }, fill ? "" : "primary", !chosen] : null,
  ].filter(Boolean);
  const body = h("div", { class: "rules" },
    h("div", { class: "rules-bar" }, bookSel, srcSel, search, typeSel, crSel),
    h("div", { class: "rules-main" }, list, preview),
    creditBox);
  const ui = modal(fill ? "Fill sheet from a monster" : "Token from a monster", body, buttons(), "wide");
  open();
  setTimeout(() => search.focus(), 30);
}

// ------------------------------------------------------------------ entries (traits, actions, spells, gear)

function entriesFrom(data, list) {
  if (list === "spells") {
    return (data.spells || []).map((sp) => ({ key: sp.key, books: [sp.bookName], name: sp.name, sub: `${sp.level === 0 ? "Cantrip" : `Level ${sp.level}`} ${sp.school}${sp.classes ? ` · ${sp.classes}` : ""}`,
      level: sp.level, classes: sp.classes || "", text: sp.desc, entry: () => spellEntry(sp), search: `${sp.name} ${sp.school} ${sp.classes || ""}`.toLowerCase() }));
  }
  if (list === "inventory") {
    return (data.items || []).map((it, i) => ({ key: `i${i}`, name: it.name, kind: it.kind, books: [it.bookName], noText: it.noText,
      sub: it.kind === "magic" ? `${title(it.rarity)} magic item${it.attune ? ", attunement" : ""}`.trim() : title(it.kind),
      text: it.desc, entry: () => ({ name: it.name, description: `${it.kind === "magic" ? `${title(it.rarity || "magic item")}${it.attune ? " (requires attunement)" : ""}. ` : ""}${chips(it.desc, { bare: true })}`.trim() }),
      search: `${it.name} ${it.kind} ${it.rarity || ""}`.toLowerCase() }));
  }
  // monster lists, de-duplicated (same name and text), plus species traits and feats for Traits
  const key = LIST_TO_MONSTER[list];
  const seen = new Map();
  for (const m of data.monsters || []) {
    for (const [name, desc] of m[key] || []) {
      const id = squash(name) + "|" + squash(desc);
      if (seen.has(id)) { const e = seen.get(id); e.from.push(m.name); if (!e.books.includes(m.bookName)) e.books.push(m.bookName); continue; }
      seen.set(id, { key: id, name, text: desc, from: [m.name], books: [m.bookName] });
    }
  }
  const out = [...seen.values()].map((e) => ({ ...e, sub: `from ${e.from[0]}${e.from.length > 1 ? ` +${e.from.length - 1} more` : ""}`,
    entry: () => ({ name: e.name, description: chips(e.text) }), search: `${e.name} ${e.from.join(" ")} ${e.text}`.toLowerCase() }));
  if (list === "traits") {
    for (const t of data.traits || []) out.push({ key: `t-${t.from}-${t.name}`, name: t.name, sub: t.from === "Feat" ? "Feat" : `${t.from} trait`, text: t.desc,
      entry: () => ({ name: t.name, description: chips(t.desc, { bare: true }) }), search: `${t.name} ${t.from} ${t.desc}`.toLowerCase() });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

const LIST_NAMES = { traits: "traits", actions: "actions", bonusActions: "bonus actions", reactions: "reactions", legendary: "legendary actions", spells: "spells", inventory: "gear" };

// onAdd([{ name, description }])
export function entryBrowser({ list, onAdd }) {
  const kind = list === "spells" ? "spells" : list === "inventory" ? "items" : "monsters";
  const prefKey = `${BOOK_KEY}:${kind}`;
  let book = getPref(prefKey, getPref(BOOK_KEY, "srd-2024"));
  const { included, online } = booksFor(kind);
  if (![...included, ...online].some((b) => b.key === book)) book = "srd-2024";
  let entries = [], gen = 0, focus = null;
  const picked = new Map();
  const search = h("input", { placeholder: `Search ${LIST_NAMES[list]}…`, class: "rules-q" });
  const srcSel = h("select", { class: "rules-src", title: "Which of your books", style: "display:none" });
  let srcVal = "", noFiles = false;
  const extra = h("select", {});
  const extra2 = h("select", {});
  const listBox = h("div", { class: "rules-list" });
  const preview = h("div", { class: "rules-preview" });
  const creditBox = h("div", {});

  const setupFilters = () => {
    extra.innerHTML = ""; extra2.innerHTML = "";
    extra.style.display = extra2.style.display = "none";
    if (list === "spells") {
      extra.style.display = extra2.style.display = "";
      extra.append(h("option", { value: "" }, "Any level"), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => h("option", { value: String(l) }, l === 0 ? "Cantrips" : `Level ${l}`)));
      const classes = [...new Set(entries.flatMap((e) => e.classes.split(/,\s*/)).filter(Boolean))].sort();
      extra2.append(h("option", { value: "" }, "Any class"), ...classes.map((c) => h("option", { value: c }, c)));
      if (!classes.length) extra2.style.display = "none";
    } else if (list === "inventory") {
      extra.style.display = "";
      extra.append(...ITEM_KINDS.map(([v, l]) => h("option", { value: v }, l)));
    }
  };
  const matches = () => {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return entries.filter((e) => {
      if (srcVal && !e.books?.includes(srcVal)) return false;
      if (list === "spells" && extra.value !== "" && e.level !== +extra.value) return false;
      if (list === "spells" && extra2.value && !e.classes.split(/,\s*/).includes(extra2.value)) return false;
      if (list === "inventory" && extra.value && e.kind !== extra.value) return false;
      return words.every((w) => e.search.includes(w));
    });
  };
  const showPreview = (e) => {
    focus = e;
    preview.innerHTML = "";
    const en = e.entry();
    preview.append(h("h3", {}, en.name), h("div", { class: "sb-sub" }, e.sub), h("p", { class: "rules-desc" }, en.description),
      e.noText ? h("p", { class: "help" }, "To see this item’s text, load your file again in Battle Cards (Library). The older copy kept only names.") : null,
      h("p", { class: "help" }, "Dice in [brackets] roll in Forge. Edit the numbers after adding if your creature's bonuses differ."));
    for (const r of listBox.querySelectorAll(".rules-row")) r.classList.toggle("focus", r.dataset.key === e.key);
  };
  const toggle = (e, row) => {
    if (picked.has(e.key)) picked.delete(e.key); else picked.set(e.key, e);
    row.classList.toggle("on", picked.has(e.key));
    row.querySelector("input").checked = picked.has(e.key);
    ui.setButtons(buttons());
  };
  const fillList = () => {
    listBox.innerHTML = "";
    const all = matches();
    for (const e of all.slice(0, 300)) {
      const row = h("div", { class: "rules-row" + (picked.has(e.key) ? " on" : ""), "data-key": e.key },
        h("input", { type: "checkbox", checked: picked.has(e.key), onclick: (ev) => { ev.stopPropagation(); toggle(e, row); } }),
        h("div", { class: "rr-text", onclick: () => showPreview(e), ondblclick: () => toggle(e, row) }, h("span", { class: "rr-name" }, e.name), h("small", {}, e.sub, book === LOADED.key && !srcVal && e.books?.[0] && (list === "spells" || list === "inventory") ? h("span", { class: "rr-src" }, e.books[0]) : null)));
      listBox.append(row);
    }
    if (!all.length) listBox.append(h("p", { class: "help" }, noFiles ? NO_FILES : "Nothing matches."));
    else if (all.length > 300) listBox.append(h("p", { class: "help" }, `${all.length - 300} more; narrow the search.`));
  };
  const open = async () => {
    const g = ++gen;
    creditBox.innerHTML = "";
    creditBox.append(credit(book));
    listBox.innerHTML = "";
    preview.innerHTML = "";
    preview.append(h("p", { class: "help" }, "Click a name to read it; tick the ones to add."));
    const info = bookInfo(book);
    const msg = h("p", { class: "help" }, `Loading ${info?.name || book}…`);
    listBox.append(msg);
    try {
      const data = await loadBook(book, kind, (n, total) => { if (g === gen) msg.textContent = `Loading ${info?.name} from Open5e… ${n}/${total}`; });
      if (g !== gen) return;
      entries = entriesFrom(data, list);
      noFiles = data.files === 0;
      srcVal = sourceFilter(srcSel, book === LOADED.key ? entries.flatMap((e) => (e.books || []).map((bookName) => ({ bookName }))) : [], srcVal);
      setupFilters();
      fillList();
    } catch (e) {
      if (g !== gen) return;
      entries = [];
      listBox.innerHTML = "";
      listBox.append(h("p", { class: "help error" }, loadError(book, e)));
    }
  };
  const bookSel = bookSelect(kind, book, (v) => { book = v; setPref(prefKey, v); open(); });
  let tm = 0;
  search.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(fillList, 150); });
  srcSel.addEventListener("change", () => { srcVal = srcSel.value; fillList(); });
  extra.addEventListener("change", fillList);
  extra2.addEventListener("change", fillList);
  const buttons = () => [
    ["Cancel"],
    [picked.size ? `Add ${picked.size}` : "Add", () => { onAdd([...picked.values()].map((e) => e.entry())); }, "primary", !picked.size],
  ];
  const ui = modal(`Add ${LIST_NAMES[list]} from the rules`, h("div", { class: "rules" },
    h("div", { class: "rules-bar" }, bookSel, srcSel, search, extra, extra2),
    h("div", { class: "rules-main" }, listBox, preview),
    creditBox), buttons(), "wide");
  open();
  setTimeout(() => search.focus(), 30);
}

export { monsterSheet };
