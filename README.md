# Battle Maps

Full-colour D&D battle maps from a small JSON file, with an editor and an
Owlbear Rodeo extension that imports a map as a ready-to-play scene:

- textured ground, rooms, walls, doors, ~55 props, lighting
- fog walls, working doors and windows for **Smoke & Spectre** (or Owlbear's Dynamic Fog),
  and a light for every torch, brazier and campfire
- live animation in Owlbear: flickering flames and sparks, shimmering water, crawling lava,
  pulsing crystals (room-wide on/off switch in the popover)
- Universal VTT (.dd2vtt) export, which Smoke & Spectre's own Import turns into a scene with torchlights
- GM-only area keys, enemy markers and hazards (hidden from players)
- the same file can be written by Claude from a session guide, tweaked in the editor, and re-imported

## Install in Owlbear Rodeo

1. Push this repo to GitHub and turn on **Settings → Pages → Deploy from branch → `main` / `/docs`**.
2. In Owlbear: **Profile → Extensions → Add custom extension**, paste
   `https://runemaster888-hue.github.io/battle-maps/manifest.json`.
3. Keep **Smoke & Spectre** (or Owlbear's **Dynamic Fog**) enabled in the room.
4. A map icon appears in the top-left toolbar. At the top of its popover, pick which fog
   extension you use (Smoke & Spectre is the default).

## Use

**From Claude:** ask for a map with your guide (or let Claude make one while writing it).
You get `something.battlemap.json`. In Owlbear open **Battle Maps → Import file** (or
**Paste JSON**), then press **New scene** on the map. Pick a folder in the dialog and the
scene appears in your scene list with the map, grid, fog, walls, doors and windows.

**Lights with Smoke & Spectre:** they arrive as hidden markers on the light sources.
Right-click one and choose **Create Torchlight** (set the range shown in its name). Smoke
doesn't publish how it stores torchlights, so the extension can't switch them on itself.
For lights that are already on, use **⋯ → Download .dd2vtt** instead and load that file
with Smoke & Spectre's **Import** (format UVTT).

**Edit:** press **Edit** on any map (or **New map**) to open the editor full screen.
It also works on its own at `https://runemaster888-hue.github.io/battle-maps/`.

| Key | Tool |
|---|---|
| V | Select / move (drag empty space to pan, scroll to zoom) |
| T | Terrain: brush, rect, ellipse, polygon |
| R | Room: floor + walls (rooms that touch share a wall) |
| W | Wall line (Enter or double-click to finish) |
| D | Door: hover a wall and click |
| O | Object (Q / E rotate) |
| L | Light |
| K | Area key (A1, A2…) |
| M | Marker (enemy start positions) |
| H | Hazard (difficult terrain, traps, cover, elevation) |

Alt turns snapping off. Ctrl+Z / Ctrl+Shift+Z undo/redo, Ctrl+D duplicate, Delete removes,
arrows nudge, G toggles the grid, 0 fits the map. Maps autosave in the browser; **Save file**
downloads the JSON, **Export image** saves a player or GM PNG.

**Map already in a scene?** Select the map image in Owlbear, then **Walls → selected map**
rebuilds walls, doors, lights, animations and GM notes aligned to it (this is also how to add
animations to a scene made before they existed). Use this if the walls ever land
offset from the image, or after uploading just the image.

## Develop

```bash
npm install
node build.mjs                                   # builds docs/ (what GitHub Pages serves)
node tools/render.mjs examples/cult-cellar.json --gm --ppc 60   # render from the command line
node tests/swatches.mjs && node tests/stands.mjs # texture and prop sheets in /tmp
```

- `src/catalog.js`: materials, walls, doors, props (start here to add things)
- `src/spec.js`: the battlemap/1 format, defaults and validation
- `src/geometry.js`: shapes, cave edges, wall network, fog walls and door markers
- `src/textures.js`, `src/props.js`, `src/render.js`: the renderer (browser and Node)
- `src/anim.js`: the animated overlays (map → compact spec → SkSL shader)
- `src/editor/`: the editor; `src/obr/`: the Owlbear popover, scene import and the background
  script that runs the animations on every player's screen
- `node tests/anim_preview.mjs map.json /tmp/frames 40 30 15` renders animation frames with
  CanvasKit (Skia, the same engine Owlbear draws with)
- `skill/battle-maps/`: the Claude skill (format reference, catalog, CLI renderer, examples)

The format is documented in `skill/battle-maps/references/format.md`.

Maps are stored in the browser's local storage, per browser. Use **Save file** / **Download
JSON** to move them between computers.
