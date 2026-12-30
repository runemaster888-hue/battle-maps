import { readFileSync } from "node:fs";
// Build the extension into docs/ (served by GitHub Pages).
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

// Owlbear rejects extension descriptions over 128 characters
for (const f of ["public/manifest.json", "public/tokens/manifest.json", "public/cards/manifest.json"]) {
  const d = JSON.parse(readFileSync(f, "utf8")).description || "";
  if (d.length > 128) { console.error(`${f}: description is ${d.length} characters (Owlbear's limit is 128)`); process.exit(1); }
}


const out = "docs";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync("public", out, { recursive: true });
cpSync("examples", `${out}/examples`, { recursive: true });
writeFileSync(`${out}/.nojekyll`, "");
await build({
  entryPoints: { editor: "src/editor/editor.js", popover: "src/obr/popover.js", background: "src/obr/background.js", lootwin: "src/obr/lootwin.js", "tokens/editor": "src/tokens/editor.js", "tokens/popover": "src/tokens/popover.js", "tokens/background": "src/tokens/background.js", "cards/tracker": "src/cards/tracker.js", "cards/card": "src/cards/card.js", "cards/background": "src/cards/background.js", "cards/hud": "src/cards/hud.js", "cards/roll": "src/cards/roll.js", "cards/fit": "src/cards/fit.js", "cards/launcher": "src/cards/launcher.js", "cards/compendium": "src/cards/compendium.js" },
  outdir: out,
  bundle: true,
  format: "esm",
  target: "es2020",
  minify: true,
  sourcemap: false,
  logLevel: "info",
});
