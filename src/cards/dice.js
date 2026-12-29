// Dice: through Dice+ when it's in the room, otherwise a built-in roller.
// Dice+ API: broadcast on dice-plus/roll-request, answers on <source>/roll-result.
import { PLUGIN } from "./model.js";
import { showRoll, tone } from "./rolls.js";

const d = (n) => { const b = new Uint32Array(1), lim = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(b); while (b[0] >= lim); return 1 + (b[0] % n); };

// "2d10+4+1d6" -> [{ n, s, sign }] and a flat number
export function terms(f) {
  const dice = []; let flat = 0;
  for (const m of String(f).replace(/\s+/g, "").matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/gi)) {
    const sign = m[1] === "-" ? -1 : 1;
    if (m[3]) dice.push({ n: +(m[2] || 1), s: +m[3], sign }); else flat += sign * +m[4];
  }
  return { dice, flat };
}

// A request is a list of rows: { id, label, f, adv?, crit? }. Returns { [id]: { total, nat, text } }
const word = (r) => String(r.label || "Roll").replace(/[^A-Za-z0-9]/g, "").slice(0, 24) || "Roll";
export function plan(rows) {
  const jobs = [], used = new Map();
  // Labels must differ to match results back, but only repeats get a letter: "fire", "fireB"
  const labelOf = (r) => { const w = word(r), n = used.get(w) || 0; used.set(w, n + 1); return n ? w + (n < 26 ? String.fromCharCode(65 + n) : `n${n}`) : w; };
  rows.forEach((r) => {
    if (r.adv != null) { jobs.push({ row: r, label: labelOf(r), n: r.adv ? 2 : 1, s: 20, keep: r.adv > 0 ? "kh1" : r.adv < 0 ? "kl1" : "", sign: 1 }); return; }
    terms(r.f).dice.forEach((t) => jobs.push({ row: r, label: labelOf(r), n: t.n * (r.crit ? 2 : 1), s: t.s, keep: "", sign: t.sign }));
  });
  return jobs;
}
export const notation = (jobs) => jobs.map((j) => `${j.n}d${j.s}${j.keep}#${j.label}`).join(", ");

function finish(rows, jobs) {
  const out = {};
  for (const r of rows) {
    const mine = jobs.filter((j) => j.row === r), flat = terms(r.f).flat;
    const shown = mine.map((j) => { const all = j.vals.map((v) => v.value); return j.keep ? `${all.join(", ")} → ${j.total}` : (j.sign < 0 ? "− " : "") + all.join("+"); }).join(" + ");
    out[r.id] = { total: mine.reduce((s, j) => s + j.sign * j.total, 0) + flat, nat: r.adv != null ? mine[0].total : null, text: [shown, flat ? `${flat < 0 ? "−" : "+"} ${Math.abs(flat)}` : ""].filter(Boolean).join(" ") || String(flat) };
  }
  return out;
}
export function rollHere(rows, die = d) {
  const jobs = plan(rows);
  for (const j of jobs) {
    j.vals = Array.from({ length: j.n }, () => ({ value: die(j.s) }));
    const v = j.vals.map((x) => x.value);
    j.total = j.keep === "kh1" ? Math.max(...v) : j.keep === "kl1" ? Math.min(...v) : v.reduce((a, b) => a + b, 0);
  }
  return finish(rows, jobs);
}
// Match Dice+'s groups to what was asked: by label first, then by kind of die, in order
export function readGroups(rows, jobs, groups) {
  const pool = [...(groups || [])];
  for (const j of jobs) {
    let i = pool.findIndex((g) => (g.description || "").replace(/^#/, "").trim() === j.label && String(g.diceType).toLowerCase() === `d${j.s}`);
    if (i < 0) i = pool.findIndex((g) => String(g.diceType).toLowerCase() === `d${j.s}` && (g.isCondensed || (g.dice || []).length >= j.n));
    if (i < 0) return null;
    const g = pool.splice(i, 1)[0];
    j.vals = (g.dice || []).map((x) => ({ value: x.value }));
    j.total = +g.total;
    if (!Number.isFinite(j.total)) return null;
  }
  return finish(rows, jobs);
}

export class Dice {
  constructor(OBR) { this.OBR = OBR; this.wait = new Map(); this.ready = false; this.checked = 0; }
  async start() {
    const { broadcast } = this.OBR;
    broadcast.onMessage("dice-plus/isReady", ({ data }) => { if (data?.ready === true && data.requestId === this.ping) { this.ready = true; this.pong?.(true); } });
    broadcast.onMessage(`${PLUGIN}/roll-result`, ({ data }) => this.settle(data?.rollId, { groups: data?.result?.groups }));
    broadcast.onMessage(`${PLUGIN}/roll-error`, ({ data }) => this.settle(data?.rollId, { error: data?.error || "Dice+ couldn't roll that." }));
    await this.check();
  }
  settle(id, v) { const w = this.wait.get(id); if (w) { this.wait.delete(id); clearTimeout(w.t); w.done(v); } }
  async check() {
    this.checked = Date.now(); this.ready = false; this.ping = crypto.randomUUID();
    const answer = new Promise((res) => { this.pong = res; setTimeout(() => res(false), 1500); });
    try { await this.OBR.broadcast.sendMessage("dice-plus/isReady", { requestId: this.ping, timestamp: Date.now() }, { destination: "ALL" }); } catch { return false; }
    return answer;
  }
  // opts: { mode: "auto"|"here", target, popup }
  // `show` describes a roll that stands on its own; attacks and saves with targets describe themselves
  async roll(rows, opts = {}) {
    const out = await this.throwAll(rows, opts);
    if (opts.show) out.shown = await showRoll({ blocks: rows.map((r) => ({ l: opts.show.l || "Total", n: out.r[r.id].total, s: out.r[r.id].text, tone: tone(out.r[r.id].nat) })), ...opts.show }, { priv: opts.target !== "everyone", hidden: opts.hidden });
    return out;
  }
  async throwAll(rows, { mode = "auto", target = "gm_only", popup = true, onSlow } = {}) {
    const jobs = plan(rows);
    if (!jobs.length) return { by: "none", r: finish(rows, jobs) };
    if (mode === "here") return { by: "built-in", r: rollHere(rows) };
    if (!this.ready && Date.now() - this.checked > 4000) await this.check();
    if (!this.ready) return { by: "built-in", r: rollHere(rows), note: "Dice+ isn't answering in this room, so the built-in dice rolled." };
    const { player } = this.OBR, rollId = crypto.randomUUID();
    const [playerId, playerName] = [player.id, await player.getName()];
    const res = await new Promise((done) => {
      this.wait.set(rollId, { done, t: setTimeout(() => this.settle(rollId, { error: "Dice+ took too long." }), 30000) });
      this.cancel = () => this.settle(rollId, { error: "Skipped the Dice+ roll." });
      this.OBR.broadcast.sendMessage("dice-plus/roll-request", { rollId, playerId, playerName, rollTarget: target, diceNotation: notation(jobs), showResults: popup, timestamp: Date.now(), source: PLUGIN }, { destination: "ALL" })
        .catch(() => this.settle(rollId, { error: "Couldn't reach Dice+." }));
    });
    const r = res.groups && readGroups(rows, jobs, res.groups);
    return r ? { by: "Dice+", r } : { by: "built-in", r: rollHere(rows), note: `${res.error || "Dice+ answered in a way I couldn't read."} The built-in dice rolled instead.` };
  }
}
