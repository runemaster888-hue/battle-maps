// Universal VTT (.dd2vtt) export: the map image plus walls, doors and lights
// in the format Smoke & Spectre (and Foundry, Arkenforge, etc.) import.

import { renderMap, collectLights } from "./render.js";
import { uvttGeometry } from "./geometry.js";

const pt = ([x, y]) => ({ x: +x.toFixed(4), y: +y.toFixed(4) });

export function uvttPpc(map) {
  // keep the embedded PNG to roughly 5 megapixels
  return Math.max(50, Math.min(140, Math.floor(Math.sqrt(5e6 / (map.width * map.height)))));
}

// encodePng(canvas) -> Promise<base64 string>, supplied by the caller (browser or Node)
export async function buildUvtt(map, env, encodePng, { ppc = uvttPpc(map), onProgress } = {}) {
  const canvas = await renderMap(map, env, { ppc, onProgress, placeholders: false });
  const g = uvttGeometry(map);
  return {
    format: 0.3,
    resolution: { map_origin: { x: 0, y: 0 }, map_size: { x: map.width, y: map.height }, pixels_per_grid: ppc },
    line_of_sight: g.lines.map((l) => l.map(pt)),
    objects_line_of_sight: g.objects.map((l) => l.map(pt)),
    portals: g.portals,
    environment: { baked_lighting: true, ambient_light: "ffffffff" },
    lights: collectLights(map).filter((l) => l.fogLight !== false).map((l) => ({
      position: { x: l.x, y: l.y },
      range: l.radius / 5,
      intensity: 1,
      color: "ff" + String(l.color || "#ffc070").replace("#", "").slice(0, 6).toLowerCase(),
      shadows: true,
    })),
    image: await encodePng(canvas),
  };
}
