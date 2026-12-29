import { TYPES } from "./parse.js";
export const $ = (i) => document.getElementById(i);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const typeOptions = (sel) => ["untyped", ...TYPES].map((t) => `<option ${t === sel ? "selected" : ""}>${t}</option>`).join("");
// Stat-block text with every dice expression tappable
export const rich = (text) => esc(text).replace(/\(?(\d+d\d+(?:\s*[+-]\s*\d+)?)\)?/g, (m, f) => `<button class="die" data-a="die" data-f="${f.replace(/\s/g, "")}">${f}</button>`).replace(/\n+/g, "<br>");
// Redraw without losing what someone is typing
export function keepFocus(draw) {
  const e = document.activeElement, id = e?.id, at = e && "selectionStart" in e ? (() => { try { return [e.selectionStart, e.selectionEnd]; } catch { return null; } })() : null;
  draw();
  const n = id && $(id);
  if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); if (at?.[0] != null) try { n.setSelectionRange(...at); } catch { /* not a text box */ } }
}
export function toast(msg) { const t = $("toast"); if (!t) return; t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 5000); }
