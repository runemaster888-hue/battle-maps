// Turns stat-block text into something that can be rolled. Pure functions, no Owlbear.
// Reads 2024 wording ("Melee Attack Roll: +9"), 2014 wording ("+5 to hit") and the
// [1d20+9] dice chips that Battle Tokens and Forge! use.

export const ABIL = ["str", "dex", "con", "int", "wis", "cha"];
const LONG = { strength: "str", dexterity: "dex", constitution: "con", intelligence: "int", wisdom: "wis", charisma: "cha" };
export const TYPES = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];
export const CONDITIONS = ["Blinded", "Charmed", "Deafened", "Exhaustion", "Frightened", "Grappled", "Incapacitated", "Invisible", "Paralyzed", "Petrified", "Poisoned", "Prone", "Restrained", "Stunned", "Unconscious"];

const T = TYPES.join("|");
const AB = Object.keys(LONG).join("|");
const DICE = "\\d+d\\d+(?:\\s*[+-]\\s*\\d+)?";
export const slug = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// One spelling for everything: chips opened up, real minus signs and markdown gone
export function plain(text) {
  return String(text || "")
    .replace(/[_*]{1,3}/g, "").replace(/[−–](?=\s*\d+\s*\))/g, "-").replace(/−/g, "-")
    .replace(/\[1d20\s*([+-]\s*\d+)\]/gi, (m, b) => b.replace(/\s/g, ""))
    .replace(/\[(\d+d\d+(?:\s*[+-]\s*\d+)?)\]/gi, (m, d) => `(${d.replace(/\s*([+-])\s*/, " $1 ")})`)
    .replace(/\[(\d+d\d+[^\]]*)\]/gi, "($1)")
    .trim();
}
export const formula = (s) => String(s).replace(/\s+/g, "").toLowerCase();

// Every "13 (2d8 + 4) Slashing damage" in a text, with where it sits
function damageHits(s) {
  const re = new RegExp(`(?:(\\d+)\\s*)?\\(?\\b(${DICE})\\)?\\s*(?:(${T})\\b)?(?:\\s*(damage)\\b)?|\\b(\\d+)\\s+(${T})\\s+damage\\b`, "gi");
  const out = [];
  for (let m; (m = re.exec(s)); ) {
    if (m[2] && !m[3] && !m[4]) continue; // dice that aren't damage
    out.push({ at: m.index, end: re.lastIndex, f: m[2] ? formula(m[2]) : m[5], t: (m[3] || m[6] || "untyped").toLowerCase() });
  }
  return out;
}
// The first group of damage: "X slashing damage plus Y fire damage", not "or Z" or a later rider
export function damageOf(s) {
  const hits = damageHits(s);
  const out = [];
  for (const h of hits) {
    if (out.length) {
      const gap = s.slice(out[out.length - 1].end, h.at);
      if (!/^[\s,]*(damage)?[\s,]*(plus|and)\s*$/i.test(gap)) break;
    }
    // "plus 2 (1d4) Slashing damage if the attack roll had Advantage"
    const cond = /^\s*(?:damage)?,?\s*(if [^.]{3,90})/i.exec(s.slice(h.end));
    if (cond && out.length) h.when = cond[1].trim();
    out.push(h);
  }
  return out.map(({ f, t, when }) => (when ? { f, t, when } : { f, t }));
}

export function conditionsIn(s) {
  const out = [];
  for (const c of CONDITIONS) {
    const m = new RegExp(`\\b(?:has|have|and|gains?)\\s+(?:the\\s+)?(?:[A-Z][a-z]+(?:,| and| or)\\s+(?:the\\s+)?)*${c}\\b`, "").exec(s) || new RegExp(`\\b(?:is|be|become|knocked|are)\\s+(?:\\w+\\s+and\\s+)?${c}\\b`, "i").exec(s);
    if (!m) continue;
    const sentence = s.slice(s.lastIndexOf(". ", m.index) + 1, m.index);
    out.push({ n: c, sure: !/\bif\b|\bwhile\b/i.test(sentence) });
  }
  return out;
}

// How many times it can be used, from the name: "(Recharge 5–6)", "(3/Day, or 4/Day in Lair)"
export function usesOf(name) {
  let m = /\(([^)]*)\)\s*$/.exec(name);
  if (!m) return null;
  const t = m[1];
  if ((m = /recharges?\s+(\d)/i.exec(t))) return { kind: "recharge", max: 1, from: +m[1] };
  if (/recharges?\s+after/i.test(t)) return { kind: "rest", max: 1 };
  if ((m = /(\d+)\s*\/\s*day(?:.*?(\d+)\s*\/\s*day in lair)?/i.exec(t))) return { kind: "day", max: +m[1], lair: m[2] ? +m[2] : undefined };
  return null;
}

// "…or 6 (1d8 + 2) … if used with two hands" and similar riders stay as tappable dice in the text.
export function parseAbility(entry) {
  const name = String(entry.name || "").trim();
  const text = plain(entry.description ?? entry.text ?? "");
  const a = { name, base: name.replace(/\s*\([^)]*\)\s*$/, "") || name, text, uses: usesOf(name), dmg: [], conds: [] };
  let m;
  if ((m = /Attack(?:\s+Roll)?:\s*([+-]\d+)/i.exec(text)) || (m = /([+-]\d+)\s+to hit/i.exec(text))) {
    a.kind = "attack"; a.hit = +m[1];
    const rest = text.slice(m.index + m[0].length);
    const hit = rest.search(/\bHit:/i);
    const body = hit >= 0 ? rest.slice(hit + 4) : rest;
    a.dmg = damageOf(body);
    a.conds = conditionsIn(body);
  } else if ((m = new RegExp(`(${AB})\\s+Saving Throw:\\s*DC\\s*(\\d+)`, "i").exec(text)) || (m = new RegExp(`DC\\s*(\\d+)\\s+(${AB})\\s+sav(?:e|ing throw)`, "i").exec(text))) {
    a.kind = "save";
    const [x, y] = [m[1], m[2]];
    a.dc = +(/\d/.test(x) ? x : y); a.ab = LONG[(/\d/.test(x) ? y : x).toLowerCase()];
    const after = text.slice(m.index);
    const f = after.search(/\bFailure(?::| or)/i), s2 = after.search(/\bSuccess:/i);
    const fail = f >= 0 ? after.slice(f, s2 > f ? s2 : undefined) : after;
    a.dmg = damageOf(fail);
    a.half = /Success:\s*Half damage|half as much/i.test(after);
    a.conds = conditionsIn(fail);
  } else a.kind = /\bmultiattack\b/i.test(name) ? "note" : "use";
  a.perRound = /can(?:'|’)t (?:take this action|use this action|do so) again until the start of its next turn/i.test(text);
  const heal = /regains?\s+(?:\d+\s*)?\(?(\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)\)?\s*(?:hit points|hp)\b/i.exec(text);
  if (heal && a.kind === "use") a.heal = formula(heal[1]);
  return a;
}

// ------------------------------------------------------------ spellcasting blocks

// Spells named in a Spellcasting trait or action: [{ name, uses: {key,max,kind}|null, group }]
export function parseSpellcasting(entry) {
  const text = plain(entry.description || "");
  const out = { dc: null, hit: null, spells: [] };
  let m = /spell save DC\s*(\d+)/i.exec(text) || /\bDC\s*(\d+)/i.exec(text); if (m) out.dc = +m[1];
  m = /([+-]\d+)\s+to hit/i.exec(text); if (m) out.hit = +m[1];
  // labels can share a line, so split on the labels themselves
  const label = /(?:^|[\s\-•.:;])(At will|Cantrips?(?:\s*\(at will\))?|(\d+)\s*\/\s*day(?:\s+each)?|(\d)(?:st|nd|rd|th)[- ]level(?:\s*\((\d+)\s*slots?\))?)\s*:\s*/gi;
  const marks = [...text.matchAll(label)];
  marks.forEach((k, i) => {
    const list = text.slice(k.index + k[0].length, marks[i + 1]?.index ?? undefined).split(/\n\s*\n/)[0].replace(/\s*\n[-•\s]*/g, ", ").replace(/\.\s*$/, "");
    for (const raw of list.split(/,\s*(?![^(]*\))/)) {
      const nm = raw.replace(/[-•\s]+$/, "").replace(/^\s*(?:and\s+)?/, "").trim();
      if (!nm || nm.length > 60) continue;
      const lv = /\(level (\d)/i.exec(nm);
      const name = nm.replace(/\s*\(.*\)\s*$/, "").trim();
      const s = { name, level: lv ? +lv[1] : null, group: k[1].replace(/\s*\(.*/, "") };
      if (k[2]) s.uses = { kind: "day", max: +k[2], key: `sp:${slug(name)}` };
      else if (k[3] && k[4]) s.uses = { kind: "day", max: +k[4], key: `slot:${k[3]}`, slot: true };
      out.spells.push(s);
    }
  });
  return out;
}

// ------------------------------------------------------------ spells from the library

export function parseSpell(sp, caster) {
  const text = plain(sp.desc), higher = plain(sp.higher);
  const a = { name: sp.name, base: sp.name, spell: sp, text, higher, dmg: [], conds: [], conc: !!sp.concentration, uses: null };
  // "webs exposed to fire burn away, dealing 2d4 Fire damage" isn't what the spell itself does
  const ASIDE = /[^.]*\b(?:exposed to fire|burns? away)\b[^.]*\d+d\d+[^.]*\./gi, own = text.replace(ASIDE, "");
  a.dmg = damageOf(own);
  if (!a.dmg.length && sp.damage && own === text) a.dmg = [{ f: formula(sp.damage), t: String(sp.damageTypes || "untyped").split(",")[0].trim().toLowerCase() || "untyped" }];
  const saveName = Object.keys(LONG).find((k) => String(sp.save || "").toLowerCase().startsWith(k.slice(0, 3))) || (new RegExp(`(${AB}) (?:saving throw|save)`, "i").exec(text) || [])[1];
  if (sp.attack || /(?:melee|ranged) spell attack/i.test(text)) { a.kind = "attack"; a.hit = caster.hit; }
  else if (saveName) { a.kind = "save"; a.ab = LONG[saveName.toLowerCase()]; a.dc = caster.dc; a.half = /half as much/i.test(text); a.conds = conditionsIn(text); }
  else {
    const h = /regains? (?:a number of )?Hit Points equal to (\d+d\d+)( plus your spellcasting ability modifier)?/i.exec(text);
    if (h) { a.kind = "heal"; a.heal = h[1] + (h[2] && caster.mod ? (caster.mod > 0 ? "+" : "") + caster.mod : ""); a.dmg = []; }
    else a.kind = a.dmg.length ? "auto" : "use";
  }
  // cantrips grow with the caster
  if (sp.level === 0 && a.dmg.length) {
    const steps = [...higher.matchAll(/(\d+)\s*\((\d+d\d+)\)/g)].filter((m) => caster.level >= +m[1]);
    if (steps.length) a.dmg[0].f = steps[steps.length - 1][2];
  }
  const up = /(?:damage|healing) increases by (\d+)d(\d+) for each (?:spell )?slot level above (\d)/i.exec(`${higher} ${text}`);
  if (up) a.up = { n: +up[1], d: +up[2], above: +up[3] };
  const min = /(\d+)\s*(minute|hour|round)/i.exec(sp.duration || "");
  a.rounds = min ? (/round/i.test(min[2]) ? +min[1] : /minute/i.test(min[2]) && +min[1] <= 1 ? 10 : null) : null;
  return a;
}

// The formula for a higher slot
export function atLevel(a, level) {
  if (!a.up || level <= a.up.above) return a;
  const extra = a.up.n * (level - a.up.above);
  const grow = (f) => { let done = false; const g = f.replace(/^(\d+)d(\d+)/, (m, n, d) => (+d === a.up.d ? ((done = true), `${+n + extra}d${d}`) : m)); return done ? g : `${f}+${extra}d${a.up.d}`; };
  return a.heal ? { ...a, heal: grow(a.heal) } : { ...a, dmg: a.dmg.map((x, i) => (i ? x : { ...x, f: grow(x.f) })) };
}

export function speedText(s) { return ["speed", "burrow", "climb", "fly", "swim"].filter((k) => s[k]).map((k) => (k === "speed" ? `${s[k]} ft.` : `${k} ${s[k]} ft.`)).join(", "); }
