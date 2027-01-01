// Owlbot hands its maps and tokens to Owlbear from this PC (http://localhost). Owlbear itself may show them, but
// browsers don't let this extension, which lives on another site, load anything from the PC. So any such picture
// is asked for in this browser, and Owlbot answers with a small copy.
import { OBR } from "./obr.js";
const NS = "io.github.runemaster888-hue.owlbot", LOCAL = /^http:\/\/localhost[:/]/, BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const got = new Map(), asked = new Map(), waiting = new Map(), HREF = "href";
const attr = (el) => (el.tagName.toLowerCase() === "img" ? "src" : HREF);
function ask(url) { if (Date.now() - (asked.get(url) || 0) < 4000) return; asked.set(url, Date.now()); OBR.broadcast.sendMessage(`${NS}/pic`, { url }, { destination: "LOCAL" }).catch(() => {}); }
function swap(el) {
  const a = attr(el), url = el.getAttribute(a) || ""; if (!LOCAL.test(url)) return;
  if (got.has(url)) return el.setAttribute(a, got.get(url));
  el.setAttribute(a, BLANK); if (!waiting.has(url)) waiting.set(url, new Set()); waiting.get(url).add(el); ask(url);
}
const sweep = (n) => { if (n.nodeType !== 1) return; if (n.matches("img,image")) swap(n); n.querySelectorAll("img,image").forEach(swap); };
export function localPics() {
  OBR.broadcast.onMessage(`${NS}/pic-is`, ({ data }) => { if (!LOCAL.test(data?.url || "") || !/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(data.data || "")) return; got.set(data.url, data.data); for (const el of waiting.get(data.url) || []) if (el.isConnected && el.getAttribute(attr(el)) === BLANK) el.setAttribute(attr(el), data.data); waiting.delete(data.url); });
  // Owlbot may open after this window does
  setInterval(() => { for (const [url, els] of waiting) { for (const el of els) if (!el.isConnected) els.delete(el); els.size ? ask(url) : waiting.delete(url); } }, 5000);
  new MutationObserver((l) => { for (const m of l) { if (m.type === "attributes") swap(m.target); else m.addedNodes.forEach(sweep); } }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", HREF] });
  sweep(document.documentElement);
}
