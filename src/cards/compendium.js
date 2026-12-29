// A normal web page (not inside Owlbear): makes the guide index from the GM's own files.
import { parseFightClub, guideIndex, statText } from "./fightclub.js";
import { $, esc, toast } from "./ui.js";
let books = [], old = false, q = "";
const picked = new Set();
const all = () => books.flatMap((b) => b.monsters);
function rows() {
  const w = q.trim().toLowerCase(), list = all().filter((m, i) => (w ? m.name.toLowerCase().includes(w) : picked.has(m)) && (old || !m.old)).slice(0, 60);
  $("list").innerHTML = list.map((m) => `<label class="pickrow"><input type="checkbox" data-i="${all().indexOf(m)}" ${picked.has(m) ? "checked" : ""}><span><b>${esc(m.name)}</b> <small>CR ${esc(m.cr)} · ${esc(m.type)} · ${esc(m.bookName)}</small></span></label>`).join("") || `<p class="soft">${w ? "Nothing called that." : "Search for a monster to pick it."}</p>`;
  $("copy").disabled = !picked.size; $("copy").textContent = picked.size ? `Copy ${picked.size} stat block${picked.size > 1 ? "s" : ""}` : "Copy stat blocks";
}
function draw() {
  const n = (k) => books.reduce((s, b) => s + b[k].length, 0), text = guideIndex(books, { old }), hasOld = all().some((m) => m.old);
  $("out").innerHTML = `<p><b>${n("monsters")} monsters, ${n("spells")} spells and ${n("items")} items</b> from ${books.map((b) => esc(b.name)).join(", ")}.</p>
   <h2>1. Give Claude the index</h2><p>Names, CR, AC, HP and environment only, about ${Math.max(1, Math.round(text.length / 1024))} KB. Add the file to your campaign Project once.</p>
   ${hasOld ? `<p><label><input id="old" type="checkbox" style="min-height:0" ${old ? "checked" : ""}> Include 2014 versions</label></p>` : ""}<p style="margin-top:8px"><button class="go" id="save">Download index</button></p>
   <h2>2. Share a full stat block when a guide needs one</h2><p>Only for monsters Claude has to rework. Pick them, copy, and paste them into the chat.</p>
   <div class="row" style="margin:8px 0"><input id="q" placeholder="Find a monster" value="${esc(q)}" style="flex:1"><button id="copy" disabled>Copy stat blocks</button></div><div id="list"></div>`;
  $("save").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" })); a.download = "compendium-index.md"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $("q").oninput = (e) => { q = e.target.value; rows(); };
  $("list").onchange = (e) => { const m = all()[e.target.dataset.i]; picked.has(m) ? picked.delete(m) : picked.add(m); rows(); };
  $("copy").onclick = async () => { await navigator.clipboard.writeText([...picked].map(statText).join("\n\n")); toast("Copied. Paste it into your chat."); };
  if ($("old")) $("old").onchange = (e) => { old = e.target.checked; draw(); };
  rows();
}
$("file").onchange = async (e) => {
  for (const f of e.target.files) try { const name = f.name.replace(/\.xml$/i, ""); books = [...books.filter((b) => b.name !== name), { name, ...parseFightClub(await f.text(), name) }]; } catch (x) { toast(x.message); }
  if (books.length) draw();
};
window.__books = () => books; // for tests
