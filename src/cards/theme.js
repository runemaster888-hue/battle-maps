// Take Owlbear's own colours, in its light or dark mode; the steel itself is in cards.css
import { OBR } from "./obr.js";
export function followTheme() {
  const set = (t) => {
    const r = document.documentElement, v = { pri: t.primary.main, "pri-ink": t.primary.contrastText, paper: t.background.paper, ground: t.background.default, ink: t.text.primary, soft: t.text.secondary };
    r.dataset.mode = t.mode === "LIGHT" ? "light" : "dark";
    for (const [k, c] of Object.entries(v)) if (c) r.style.setProperty(`--${k}`, c);
  };
  OBR.theme.getTheme().then(set).catch(() => {});
  OBR.theme.onChange(set);
}
