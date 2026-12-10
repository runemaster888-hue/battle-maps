# battlemap/1 format

One JSON object per map. Units are 5 ft grid squares, measured from the map's
top-left corner. x grows right, y grows down. The `//` comments below are explanation
only; real files are plain JSON.

- Walls, rooms and doors sit on **grid lines** (whole numbers): a room from x 2 to 8 has `"x": 2, "w": 6`.
- Objects, areas, markers and lights sit at their **centre**: the middle of square (3,4) is `3.5, 4.5`.
  An object with an even size (2×2) is centred on a grid corner (`"x": 6, "y": 4`).

```json
{
  "format": "battlemap/1",
  "id": "salt-wedge-yard",          // slug; optional (made from title)
  "title": "Salt Wedge Yard",
  "guide": "Arc 3 Part 2, Scene 4",  // which guide section this map belongs to
  "notes": "",                        // optional GM notes
  "width": 30, "height": 22,          // squares, 4–120
  "scale": "5ft",
  "seed": 1234,                       // controls texture/prop randomness; keep it stable
  "base": "grass",                    // ground material under everything
  "lighting": "day",                  // day | dusk | night | dark
  "animate": true,                    // live animated overlays in Owlbear (default true)
  "terrain": [], "rooms": [], "walls": [], "doors": [],
  "objects": [], "lights": [], "areas": [], "markers": [], "hazards": []
}
```

Every element may carry an `"id"`; missing ids are filled in. Keep ids stable
when editing an existing map.

## Shapes (terrain, rooms, hazards)

| shape | fields |
|---|---|
| `rect` | `x, y, w, h` (top-left corner and size) |
| `circle` | `x, y, r` (centre, radius) |
| `ellipse` | `x, y, rx, ry` |
| `poly` | `points: [[x,y], …]` (3+ points, closed automatically) |
| `path` | `points: [[x,y], …], width` (a stroke: roads, rivers, lava channels, tunnels). Not for rooms. |

## terrain

Ground painted over `base`, in list order (later paints over earlier).

```json
{ "material": "dirt", "shape": "path", "points": [[-1,14],[8,12],[33,11]], "width": 3 }
{ "material": "water", "shape": "ellipse", "x": 22, "y": 16, "rx": 3, "ry": 2 }
{ "material": "wood", "shape": "poly", "points": [...], "angle": 70 }
```

- `edge`: `rough` (organic, default for natural ground), `soft` (blurry), `hard` (crisp, default for built floors).
- `angle`: rotates the texture of a hard-edged region (bridge planks across a river).
- Layering: terrain whose centre lies inside a room is painted **on top of** the room floor
  (pools, lava, rubble patches inside a cave); everything else goes **under** rooms.
  Force it with `"layer": "over"` or `"layer": "under"`.
- Paths can run off the map edge (use -1 or width+1) so roads and rivers exit cleanly.
- Water, deep water and marsh get wet banks and foam; lava glows; rock gets a shadowed foot.

## rooms

A floor plus walls around its whole outline.

```json
{ "id": "A2", "floor": "stone", "wall": "stone", "shape": "rect", "x": 8, "y": 4, "w": 12, "h": 14 }
{ "id": "cave", "floor": "cave", "wall": "rock", "rough": true, "shape": "poly", "points": [...] }
```

- `wall`: a wall material or `"none"` (floor only, e.g. a sand ring with no walls).
- Rooms that touch share their wall (it is merged, drawn once, and one door works for both).
  Place rooms edge to edge: A1 `x 2..8` and A2 starting at `x 8`.
- `rough: true` gives a cave edge. The edge stays straight where it meets a non-rough room or a door,
  so put cave entrances (doors/archways) on a straight edge of the original shape.
- `angle`: rotates the floor texture.

## walls

Free-standing wall lines (outer palisades, ruins, tunnel sides, bridge railings).

```json
{ "material": "stone", "points": [[14,2],[19,2],[19,4]] }
{ "material": "palisade", "points": [...], "closed": true }
```

See-through materials (`fence`, `iron`, `cliff`) are drawn but don't block sight in fog.

## doors

Openings in walls. `from` and `to` must lie **on** a wall or room edge (whole-number
grid points for straight walls). Width is usually 1 (single) or 2 (double/gate).

```json
{ "type": "door", "from": [10, 18], "to": [11, 18] }
{ "type": "double", "from": [8, 10], "to": [8, 12], "open": false }
```

Shorthand: `{ "type": "door", "at": [10, 18], "dir": "h", "width": 1 }` (`dir`: `h` along x, `v` along y).

| type | look | fog |
|---|---|---|
| `door`, `double`, `gate` | wooden leaves | Dynamic Fog door: blocks sight until opened |
| `secret` | drawn as plain wall; GM layer shows an "S" | Dynamic Fog door |
| `archway` | open gap with stone jambs | gap |
| `window` | glass pane | gap (see-through) |
| `portcullis`, `bars` | iron bars | gap (see-through) |

`open: true` starts a door open.

## objects

```json
{ "type": "pillar", "x": 11.5, "y": 7.5 }
{ "type": "tree", "x": 3, "y": 19, "size": 3 }
{ "type": "table", "x": 10.5, "y": 11, "w": 1, "h": 2 }
{ "type": "stairs", "x": 4, "y": 11, "w": 2, "h": 3, "rotation": 90 }
```

- `w`, `h` in squares (defaults per type; `size` sets both). `rotation` in degrees, clockwise.
- `color`: main colour (`"#5a1f2a"` for a cult rug or banner, tent canvas, crystal tint).
- `variant`: `stairs` 0 = descending toward +y, 1 = ascending; `mushrooms` 1 = glowing.
- `light`: radius in ft, or `false` to switch off a light-giving prop. `lightColor` sets its colour.
- `sight`: `true`/`false` overrides whether it blocks vision in fog
  (pillars, statues, masts and boulders 2+ squares block by default).
- Trees, dead trees, tents and webs draw over everything (canopy); rugs, stairs, pits,
  bones, trapdoors and grates draw under walls (floor level).

## lights

Extra light sources beyond light-giving props (torches, braziers, campfires, lanterns, candles,
forges and crystals already give light).

```json
{ "x": 14, "y": 9, "radius": 30, "color": "#ffc070" }
```

In Owlbear they become **secondary** Dynamic Fog lights: players see the lit area once a
character with vision has line of sight to it. They also tint the rendered map at dusk/night/dark.

## GM-only layer

Never drawn on the player image; in Owlbear they are hidden items only the GM sees.

```json
"areas":   [{ "key": "A2", "label": "Hall of Ash", "x": 14, "y": 9, "notes": "optional" }],
"markers": [{ "label": "Cultists x2", "x": 15.5, "y": 12.5, "color": "red", "size": 1 }],
"hazards": [{ "label": "Pressure plate (DC 13)", "kind": "hazard", "shape": "rect", "x": 9, "y": 10, "w": 1, "h": 2 }]
```

- `areas` are optional and Matt usually wants none (see SKILL.md); when used, `key` must match the guide's keys exactly.
- Marker colours: red, orange, yellow, green, blue, purple, white, black (or `#hex`). `size` 2+ for Large creatures.
- Hazard kinds: `difficult`, `hazard`, `cover`, `elevation`. Any shape works, `path` included.
- A marker can name a token: `"token": "cultist", "count": 3` (see Tokens). Battle Tokens then
  places 3 Cultist tokens around that spot with one click.

## Tokens

A map can carry its creatures as `tokens` (battletoken/1 objects). Importing the map into
Battle Maps or Battle Tokens adds them to Matt's token library (tokens he already has with the
same id are kept as his version). Markers point at them by `id`.

```json
"markers": [{ "label": "Cultists x3", "x": 15.5, "y": 12.5, "color": "red", "token": "cultist", "count": 3 }],
"tokens": [
  { "id": "cultist", "name": "Cultist", "preset": "cultist",
    "stats": { "hp": 9, "ac": 12, "speed": 30, "cr": "1/8", "str": 11, "dex": 12, "con": 10, "int": 10, "wis": 11, "cha": 10 },
    "notes": "Scimitar +3, 1d6+1" },
  { "id": "cult-priest", "name": "Cult priest", "preset": "cultist", "style": "portrait",
    "look": { "outfit": "#2a2a2a", "trim": "#a1302a", "weapon": "staff", "offhand": "orb", "beard": "short", "hair": "#8a8a8a" },
    "stats": { "hp": 33, "ac": 13, "speed": 30, "cr": "2" } }
]
```

- `id`: lowercase slug, unique, and specific enough not to collide across sessions when the
  creature is a named or campaign-specific one (`khoravolir-ash-cultist`, not `cultist`).
  Generic creatures can use generic ids (`wolf`), so they're reused from the library.
- `preset` gives a body, look, size, side and default stats; anything you set overrides it.
  `node battlemap.mjs token-catalog` lists presets, bodies and every look option.
- `allegiance`: `enemy` (red ring), `npc` (gold), `ally` (blue), `neutral` (grey).
- `size`: tiny, small, medium, large (2×2), huge (3×3), gargantuan (4×4).
- `style`: `topdown` (seen from above, default) or `portrait` (head and shoulders). Matt can
  switch either way in the editor. Use portrait for named NPCs and bosses, top-down for mooks.
- `body`: humanoid, skeleton, beast, dragon, spider, ooze, elemental, bird, serpent. `look`
  fields depend on the body (colours are `#hex`).
- `stats` (all optional numbers, `cr` is text): hp, maxHp (defaults to hp), ac, speed, init,
  str, dex, con, int, wis, cha. Placed tokens carry hp, maxHp, ac, speed and the six scores in
  Forge!'s fields (`com.battle-system.forge/Z005` HP, `Z006` max HP, `Z007` AC, `Z008` speed,
  `Z017`–`Z022` STR–CHA), the same ones Matt's D&D Beyond bridge writes.
- `count` on a token is only the editor's default group size; the marker's `count` decides
  how many get placed.
- Own pictures (`"art": "image"`) are added by Matt in the editor; don't write those.

A tokens file on its own is `{ "format": "battletokens/1", "tokens": [ ... ] }` (Battle
Tokens → Paste JSON). Check and preview: `node battlemap.mjs tokens map.json --out tokens.png`
prints each marker's token and renders a sheet.

## Animation

In Owlbear, maps animate live: torches, braziers, campfires, forges, lanterns, candles and
altar candles flicker (with drifting sparks), crystals and glowing mushrooms pulse, water,
deep water, marsh and fountains shimmer, and lava crawls and glows. Nothing to add: it comes
from the terrain, rooms and objects already on the map. Things drawn over water (bridges,
boats, trees on the bank) are left out of the shimmer automatically.

- `"animate": false` on the map turns it off for that map; on a terrain region, room or object
  it turns off just that element.
- The GM can switch all animations off for the room from the popover.

## What happens in Owlbear

Battle Tokens (a second Owlbear extension from the same repo) shows "Encounter on this map"
when the scene has markers with tokens, and places them all (numbered, enemies hidden if the GM
wants) with stats filled in. Each token's picture is uploaded to Owlbear once.

"New scene" renders the map at 150 px per square (smaller for huge maps), uploads it as the
scene's base map on a 5 ft grid with fog fill on, and adds an invisible animation item, hidden
GM items (keys, markers, hazards) plus walls/doors/lights for the fog extension chosen in the popover:

- **Smoke & Spectre** (Matt's default): every wall is a Smoke vision line; each door is its own
  door line (secret doors too); windows, portcullises, bars and see-through walls (fence, iron,
  cliff) become Smoke windows (block movement, not sight); archways stay open; pillars, statues,
  masts and big boulders get blocking outlines. Light sources come in as hidden markers the GM
  turns into torchlights (right-click, Create Torchlight), because Smoke's torchlight storage
  isn't published.
- **Dynamic Fog**: fog-layer wall lines with Dynamic Fog door markers, blocking prop outlines,
  and secondary lights for every light source.

**Universal VTT (.dd2vtt)**: `node battlemap.mjs uvtt map.json` (or ⋯ → Download .dd2vtt in the
popover, or Export in the editor) writes the image, walls, doors and lights in the format
Smoke & Spectre's own Import (format UVTT) reads, which creates real torchlights.
