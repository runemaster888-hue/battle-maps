// Puts the chosen theme on the page. Steel takes Owlbear's own colours, in its light or dark mode;
// the others bring their own (themes.css). The choice is this person's, like the rest of My screen.
import { OBR, CHANNEL, getMine } from "./obr.js";
import { PLUGIN } from "./model.js";
import { skinId } from "./skins.js";
const KEY = `${PLUGIN}:theme`, VARS = { pri: (t) => t.primary.main, "pri-ink": (t) => t.primary.contrastText, paper: (t) => t.background.paper, ground: (t) => t.background.default, ink: (t) => t.text.primary, soft: (t) => t.text.secondary };
let owl = null, id = "steel";
function paint() {
  const r = document.documentElement, own = id !== "steel";
  if (own) r.dataset.theme = id; else delete r.dataset.theme;
  r.dataset.mode = own ? (id === "grimoire" ? "light" : "dark") : owl?.mode === "LIGHT" ? "light" : "dark";
  for (const [k, f] of Object.entries(VARS)) { const c = !own && owl && f(owl); if (c) r.style.setProperty(`--${k}`, c); else r.style.removeProperty(`--${k}`); }
}
// The last theme used here shows straight away, before Owlbear answers
try { id = skinId(localStorage.getItem(KEY)); } catch { /* steel */ }
paint();
export async function followTheme() {
  const set = (t) => { owl = t; paint(); };
  const choose = async () => { id = skinId((await getMine(await OBR.player.getRole())).myTheme); try { localStorage.setItem(KEY, id); } catch { /* fine */ } paint(); };
  OBR.theme.getTheme().then(set).catch(() => {});
  OBR.theme.onChange(set);
  OBR.broadcast.onMessage(CHANNEL, ({ data }) => { if (data?.type === "mine") choose(); });
  await choose();
}
