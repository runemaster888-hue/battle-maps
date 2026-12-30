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
  "textures": "photo",                // ground look: "photo" (default) or "painted"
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
- Ground look: by default most materials use free CC0 photo textures (Poly Haven / ambientCG,
  in the repo's `public/textures/`); water, deep water, marsh and lava stay painted because
  they animate. `"textures": "painted"` on the map switches everything back to the drawn
  look (only if Matt asks, or a map should match older painted ones). The CLI loads the
  photos from GitHub, so renders may come out painted when offline; that's only the preview.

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
- `fogLight: false` (objects and `lights`): decorative light. It keeps its painted glow and
  flicker but makes no light marker in Owlbear. Use it on big maps for lights that don't need to
  reveal anything, because each Smoke torchlight costs fog performance.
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

Never drawn on the player image. In Owlbear, markers and hazards are hidden items only the GM
sees; area keys are left out of the scene unless the GM switches them on.

```json
"areas":   [{ "key": "A2", "label": "Hall of Ash", "x": 14, "y": 9, "notes": "optional" }],
"markers": [{ "label": "Cultists x2", "x": 15.5, "y": 12.5, "color": "red", "size": 1 }],
"hazards": [{ "label": "Pressure plate (DC 13)", "kind": "hazard", "shape": "rect", "x": 9, "y": 10, "w": 1, "h": 2 }]
```

- `areas.key` must match the guide's keys exactly. Keys show in the editor and GM exports but
  are not brought into the Owlbear scene (a popover switch can turn that on).
- Marker colours: red, orange, yellow, green, blue, purple, white, black (or `#hex`). `size` 2+ for Large creatures.
- Hazard kinds: `difficult`, `hazard`, `cover`, `elevation`. Any shape works, `path` included.
- A marker can hold loot instead of a token: `"label": "Strongbox", "loot": ["85 gp", "Potion of Healing",
  { "name": "Ledger", "note": "Hidden compartment, DC 14 Investigation" }]`. It turns yellow at size 0.8 unless
  set. In Owlbear the GM right-clicks it → Loot, or opens the Loot list in Battle Maps, and ticks off what's taken.
- A marker can name a token: `"token": "cultist", "count": 3` (see Tokens). Battle Tokens then
  places 3 Cultist tokens around that spot with one click.

## Matt's asset folder (Forgotten Adventures)

Matt owns a large Forgotten Adventures (FA) collection. Maps and tokens can use its pictures
**by name only**: the editor and Owlbear load the images from his own folder in his browser.
The art is never in the map file, the repo, or this conversation. Don't ask him for the images.

His list ships with this skill as `references/asset-list.txt.gz` (164,351 pictures, names only,
exported from his editor; a newer `asset-list.txt` he attaches overrides it). Search it; the
script finds the list itself:

```bash
node battlemap.mjs assets table round wood                  # words in any order, 40 shown
node battlemap.mjs assets brazier lit --cat prop
node battlemap.mjs assets cultist --cat token
node battlemap.mjs assets cobblestone --cat texture
node battlemap.mjs check map.json --assets                  # every name in the map exists?
```

How his FA collection is laid out (names are unique, so the name alone is enough):

- `map assets/!Core_Settlements/`: Furniture (tables, beds, seating, shelves), Clutter,
  Decor (wall hangings, rugs, restraints, signs), Workplace_Equipment, Lightsources (braziers,
  torches, lamps, candles; `Lit` / `Unlit` / `Embers`), Combat, Vehicles, Burial_and_Graves,
  Natural_Decor, Textures, Structures (building pieces, rubble, statues, bridges, stairs).
- Biome packs `map assets/<Horror|Underdark|Woodlands|Mountain|Desert|Astral|Industrial|Jungle|Arctic|Feywilds|Volcanic|Aquatic|Swamp>/`,
  each with `!Wilderness` (flora, rocks, elevation, textures; Horror has gore and decor) and
  often a settlement set (e.g. `Underdark/Drow_Settlement`). `map assets/!Effects/`: blast
  marks, blood, scorch and magic marks (use `"layer": "floor"`).
- `token assets/`: Adversaries (Undead, Cultists, Elves, Pirates, Goblinoids, Bandits, Guards,
  Orcs, Gnolls, Kobolds…), Creatures (by type: Beast, Monstrosity, Dragon, Fiend, Aberration,
  Undead, Elemental, Construct, Fey, Giant, Ooze, Plant, Mounts…), Adventurers, NPCs
  (Commoners, Workers, Nobles).
- Names read `Thing_Material_Colour_Variant_WxH` (`Table_Round_Wood_Dark_A1_2x2`): letters
  (A, B, C) are different designs, numbers (A1, A2) small variations; `_WxH` is the footprint
  in squares (90% of names have it). Mix variants so repeated furniture doesn't look stamped.
- Textures (`map assets/.../Textures/`, e.g. `Cobblestone_A_01`, `Wooden_Flooring_L_Light`)
  have no size in the name; leave `textureScale` out (sized from the picture) unless asked.
- Tokens end in a version number `_01`… (pick `_01` unless another fits the guide better);
  `Large`, `Huge` or `Scale200`/`Scale300` in a token name means a bigger creature: set the
  token's `size` to match.
- Wall-mounted pictures (`Decor/Wall_Hangings`, banners and flags, sconces,
  `Lightsources/Interior_Wall_Lights`, wall manacles and rings) are drawn in the middle of their
  square. Centre them 0.3 squares inside the wall line (e.g. a top wall at y=6 → y=6.3, a
  bottom wall at y=16 → y=15.7), not where the built-in banner/torch would go. Rotation
  (degrees, clockwise) so they face into the room:
  - wall hangings, banners, flags: top wall 0, bottom 180, left -90, right 90;
  - sconces and wall torches (`Lightsources/Torches_and_Sconces`), drawn mounted on their right
    side: top wall -90, bottom 90, left 180, right 0;
  - other wall pieces (wall lights, manacles): not checked yet; use the hangings' rotation and
    tell Matt which ones to eyeball.
- Stairs: use FA's (`Structures/Building/Stairs_and_Ladders`), keeping `"type": "stairs"` as the
  stand-in. Stone colours Slate, Earthy, Redrock, Sandstone, Volcanic; wood Ashen, Dark, Light,
  Red, Walnut; also Metal. One square wide: `Stairs_Stone_Slate_A_1x3` (B 1x2, C–F 1x1); two
  wide: `Stairs_Stone_Slate_Wide_A_2x3` (B 2x2, C/D 2x1); plus `_Turn_`, `_Railing_`,
  `_Platform_` and `_Corner_In_`/`_Corner_Out_` pieces. Ladders: `Ladders/` (wood, metal, rope,
  step, A-frame, broken). FA stair pictures climb toward the top of the image: the top edge is
  the top of the stairs (Matt checked this on the Silent Night Dock Level), the same as the
  built-in drawing with `variant` 0. Turn a flight with `rotation` (180 puts the top at the bottom
  edge), never with `variant`: the picture ignores `variant`, so the built-in preview and the
  picture in Owlbear would point opposite ways. On the lowest floor, turn the stairs so the foot
  faces the way in; on the highest floor, turn them so the top does. A flight that joins two maps
  sits in the same place and points the same way on both.
- Skip `_Path` pictures and `/Paths/` folders (strips for drawing along a line; the search
  hides them) and wall pieces (fog walls come from the map's own walls; keep using those).

```json
"objects": [
  { "asset": "Table_Round_Wooden_A1_2x2", "type": "table", "x": 12, "y": 9 },
  { "asset": "Brazier_Iron_Lit_A1_1x1", "type": "brazier", "x": 9.5, "y": 14.5 },
  { "asset": "Rug_Ornate_Red_A1", "w": 3, "h": 2, "layer": "floor", "x": 15, "y": 8 }
],
"rooms":   [{ "shape": "rect", "x": 2, "y": 2, "w": 8, "h": 6, "floor": "stone", "texture": "Stone_Tiles_Grey_A_Texture", "wall": "stone" }],
"terrain": [{ "material": "grass", "texture": "Grass_Lush_A_Texture", "textureScale": 4, "shape": "rect", "x": 0, "y": 0, "w": 30, "h": 20 }],
"baseTexture": "Dirt_Path_A_Texture"
```

- `asset`: the picture's name (file name without extension, as in the list; a folder path
  works too when two pictures share a name). Size: names ending in `_WxH` size themselves;
  otherwise give `w`/`h` in squares.
- `type` (optional): the built-in object it stands for. It keeps that object's behaviour
  (braziers and torches still give light and flicker, pillars and statues still block sight)
  and is drawn wherever the picture isn't available. Always set it when one fits; leave it out
  for pure decoration.
- `layer`: `floor` (rugs, debris, blood), `object` (default), `canopy` (over everything:
  tree crowns, rafters). `rotation` in degrees, `"flip": true` mirrors.
- `texture` on terrain, rooms (and `baseTexture` on the map) tiles a picture over the area
  instead of the built-in texture; `material`/`floor` still decides edges, walls and animation,
  so pick the matching one. `textureScale`: squares one copy covers (default from the name or
  its pixel size).
- Tokens: `"art": "asset", "asset": "Cultist_Red_Robe_A1"` uses his FA token; keep a `preset`
  (and `look`) as the stand-in.
- The command-line renders draw pictures as labelled boxes (stand-ins for objects with a
  `type`); say so when you show a preview. In his editor and in Owlbear they're the real art.
- Only use names that are in his list (`check --assets`). Without a list, use built-in objects.

## Tokens

A map can carry its creatures as `tokens` (battletoken/1 objects). Importing the map into
Battle Maps or Battle Tokens adds them to Matt's token library (tokens he already has with the
same id are kept as his version). Markers point at them by `id`. Each placed token becomes a
**Forge! unit**: its whole stat block goes onto the token in Forge's own fields, so write the
full stat block from the guide, not just HP and AC.

```json
"markers": [{ "label": "Cultists x3", "x": 15.5, "y": 12.5, "color": "red", "token": "cultist", "count": 3 }],
"tokens": [
  { "id": "cultist", "name": "Cultist", "preset": "cultist",
    "stats": { "hp": 9, "ac": 12, "speed": 30, "cr": "1/8", "prof": 2,
               "str": 11, "dex": 12, "con": 10, "int": 10, "wis": 11, "cha": 10 },
    "info": { "species": "Humanoid", "alignment": "Any non-good", "skills": "Deception +2, Religion +2",
              "senses": "Passive Perception 10", "languages": "Common" },
    "lists": {
      "traits":  [{ "name": "Dark Devotion", "description": "Advantage on saves against being charmed or frightened." }],
      "actions": [{ "name": "Scimitar", "description": "Melee Weapon Attack: [1d20+3] to hit, reach 5 ft. Hit: [1d6+1] slashing damage." }]
    } }
]
```

### SRD creatures by name

For a creature that's an SRD monster as written (or close to it), name it instead of copying
the stat block: `"monster": "Cultist Fanatic"`, plus `"book": "srd-2014"` for the 2014 version
(without `book`, SRD 5.2 is searched first, then SRD 5.1). The first time Battle Tokens sees the
token it fills the whole Forge sheet (scores, saves, senses, defences, traits, actions, bonus
actions, reactions, legendary actions) and, unless the token sets `preset`/`body`/`look`/`size`,
a matching look and size. Anything the token states itself wins, so write only the guide's
changes:

```json
{ "id": "vessa", "name": "Vessa the Fanatic", "monster": "Cultist Fanatic", "style": "portrait",
  "stats": { "hp": 40 }, "lists": { "reactions": [{ "name": "Dark Shield", "description": "+2 AC against one attack." }] } }
```

- Exact names: `node battlemap.mjs monsters cult` (filters `--book srd-2024|srd-2014`,
  `--type beast`, `--cr 1-4`). `node battlemap.mjs monster "Tiger"` prints the filled token.
- The `tokens` check fills these the same way and warns about names it can't find.
- Homebrew or heavily changed creatures still get their full stat block written out.
- Matt can also pick third-party open books in the editor (Tome of Beasts 1–3, Creature Codex,
  Black Flag, Level Up A5E, Tal'Dorei), loaded online from Open5e; `book` keys `tob-2023`,
  `tob2`, `tob3`, `ccdx`, `bfrd`, `a5e-mm`, `tdcs` work in packs too, but the CLI can't check
  them (it only has the SRD books).
- In the editor he can also add traits, actions, spells and gear from these books to any
  token (`+ From rules` on each list), so a lean sheet is easy for him to extend.

Look and placement:

- `id`: lowercase slug, unique, and specific enough not to collide across sessions when the
  creature is a named or campaign-specific one (`khoravolir-ash-cultist`, not `cultist`).
  Generic creatures can use generic ids (`wolf`), so they're reused from the library.
- `preset` gives a body, look, size, side and default stats; anything you set overrides it.
  `node battlemap.mjs token-catalog` lists presets, bodies and every look option.
- `allegiance`: `enemy`, `npc`, `ally`, `neutral` (sets the ring colour if a ring is on).
- Matt's tokens are bare cut-outs by default: no ring (`"ring": "none"`) and no background
  disc (`"background": false`). Leave both out unless he asks; `"ring": "metal"|"simple"` and
  `"background": true` turn them on.
- `size`: tiny, small, medium, large (2×2), huge (3×3), gargantuan (4×4).
- `style`: `topdown` (seen from above, default) or `portrait` (head and shoulders). Matt can
  switch either way in the editor. Use portrait for named NPCs and bosses, top-down for mooks.
- `body`: humanoid, skeleton, beast, dragon, spider, ooze, elemental, bird, serpent. `look`
  fields depend on the body (colours are `#hex`).
- Beasts: `beastType` wolf, bear, cat, boar, rat, ape, horse, deer (antlered). For cats,
  `pattern` stripes = tiger, spots = leopard, mane = lion, plain = panther (dark `fur`).
  Presets include wolf, bear, tiger, ape, horse (warhorse), elk and giant_rat.
- `count` on a token is only the editor's default group size; the marker's `count` decides
  how many get placed. Own pictures (`"art": "image"`) are added by Matt; don't write those.

The Forge! sheet (key → Forge field, default D&D 5e system):

| Where | Keys |
|---|---|
| `stats` (numbers) | `hp` Z005, `maxHp` Z006 (defaults to hp), `tempHp` Z042, `ac` Z007, `cr` Z016 (write `"1/8"`, `"2"`), `level` Z001, `prof` Z029, `speed` Z008 (walk), `swim` Z009, `burrow` Z010, `climb` Z011, `fly` Z012, `str` `dex` `con` `int` `wis` `cha` Z017–Z022, `strSave`…`chaSave` Z023–Z028 (save bonuses, only proficient ones) |
| `info` (text) | `species` Z004 (creature type), `alignment` Z003, `size` Z002 (filled from the token size if left out), `senses` Z013, `skills` Z014, `languages` Z015, `savingThrows` Z041, `vulnerable` Z030, `resistance` Z031, `immunity` Z032, `conditionImmunity` Z033 |
| `lists` (entries `{ name, description }`) | `traits` Z034, `actions` Z035, `bonusActions` Z036, `reactions` Z037, `legendary` Z038, `spells` Z039, `inventory` Z040 (entries may add `"inUse": true`) |

- The unit name (`com.battle-system.forge/name`) is set per placed copy: "Cultist 1", "Cultist 2"…
- In descriptions, put rolls in square brackets with literal numbers, e.g. `[1d20+5]` to hit
  and `[2d6+3]` damage, `[4d6]` for a breath. Forge turns them into clickable rolls. Keep the
  guide's save DCs and ranges in the text.
- Spells: one entry per level band (`Cantrips (at will)`, `1st level (4 slots)`) or per innate
  spell, with damage rolls in brackets.
- Keep it to the guide's stat block; no flavour text. A sheet above ~15 KB gets its longest
  descriptions shortened to fit an Owlbear item (the `tokens` check warns).
- Forge's own unit JSON (an object of `com.battle-system.forge/…` keys, e.g. from Forge's AI
  template) also works: as a token's `forge` field, or pasted on its own into Battle Tokens,
  which makes a token from it and guesses the body and size.

A tokens file on its own is `{ "format": "battletokens/1", "tokens": [ ... ] }` (Battle
Tokens → Paste JSON). Check and preview: `node battlemap.mjs tokens map.json --out tokens.png`
prints each marker's token and each sheet's contents and renders a sheet image;
`node battlemap.mjs forge map.json cultist` prints a token as Forge unit JSON.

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
GM items (markers and hazards; area keys only if switched on) plus walls/doors/lights for the
fog extension chosen in the popover:

- **Smoke & Spectre** (Matt's default): every wall is a Smoke vision line; each door is its own
  door line (secret doors too); windows, portcullises, bars and see-through walls (fence, iron,
  cliff) become Smoke windows (block movement, not sight); archways stay open; pillars, statues,
  masts and big boulders get blocking outlines. Light sources come in as hidden markers. The first time,
  the GM makes one a torchlight (right-click, Create Torchlight) and presses **Light all torches**
  in the Battle Maps popover, which copies its settings to the rest; later maps arrive lit.
- **Dynamic Fog**: fog-layer wall lines with Dynamic Fog door markers, blocking prop outlines,
  and secondary lights for every light source.

**Universal VTT (.dd2vtt)**: `node battlemap.mjs uvtt map.json` (or ⋯ → Download .dd2vtt in the
popover, or Export in the editor) writes the image, walls, doors and lights in the format
Smoke & Spectre's own Import (format UVTT) reads, which creates real torchlights.
