// Photo texture pack for Node (CLI renders): read public/textures/ from this
// repo, or the copy next to the skill's battlemap.mjs (../textures), or fall
// back to GitHub. Missing pack = painted textures, so failures are silent.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REMOTE = "https://raw.githubusercontent.com/runemaster888-hue/battle-maps/main/public/textures/";

export function nodeTexturePack(loadImage) {
  return async () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const dirs = [process.env.BATTLEMAP_TEXTURES, join(here, "../textures"), join(here, "../public/textures"), join(here, "../../public/textures"), "public/textures"].filter(Boolean);
    const out = new Map();
    const dir = dirs.find((d) => existsSync(join(d, "textures.json")));
    if (dir) {
      const man = JSON.parse(readFileSync(join(dir, "textures.json"), "utf8"));
      for (const [mat, e] of Object.entries(man)) {
        try { out.set(mat, { ...e, img: await loadImage(readFileSync(join(dir, e.file))), cells: +e.cells || 2 }); } catch {}
      }
      return out;
    }
    if (process.env.BATTLEMAP_TEXTURES === "none") return out;
    try {
      const man = await (await fetch(REMOTE + "textures.json", { signal: AbortSignal.timeout(15000) })).json();
      await Promise.all(Object.entries(man).map(async ([mat, e]) => {
        try {
          const buf = Buffer.from(await (await fetch(REMOTE + e.file, { signal: AbortSignal.timeout(30000) })).arrayBuffer());
          out.set(mat, { ...e, img: await loadImage(buf), cells: +e.cells || 2 });
        } catch {}
      }));
    } catch {}
    return out;
  };
}
