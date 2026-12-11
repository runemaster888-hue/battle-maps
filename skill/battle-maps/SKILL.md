---
name: battle-maps
description: Make full-colour D&D battle maps (battlemap/1 JSON) and matching enemy/NPC tokens that match the encounter locations and stat blocks in Matt's GM guides, for his Battle Maps and Battle Tokens Owlbear Rodeo extensions, optionally using his Forgotten Adventures assets by name. Use when writing or revising a session/encounter guide with a fightable or explorable location, or whenever Matt asks for a battle map or tokens.
---

# Battle maps for Matt's guides

Matt runs games in Owlbear Rodeo with **Smoke & Spectre** for fog. His **Battle Maps** extension
(GitHub Pages, repo `runemaster888-hue/battle-maps`) turns a small JSON file into a textured map,
and imports it as an Owlbear scene with Smoke & Spectre walls, doors and windows plus hidden GM
keys and markers (Owlbear's Dynamic Fog is supported too). Flames, water, lava and crystals
animate live in Owlbear on their own, so placing those props and terrain is all it takes.
His editor lets him tweak the same file by hand. The file also carries the encounter's
**tokens** (built from the guide's stat blocks): his **Battle Tokens** extension places them on
the map's markers as ready-made Forge! units with the full stat block. Your job: write that
file so the map matches the guide exactly: same places, same enemies, same stats.

Read `references/format.md` before writing a map. `references/catalog.md` lists every
material, wall, door and object. `examples/` has four complete maps (dungeon, forest road,
lava cavern, arena). Start from the closest one.

## When

- Writing a guide with a combat, chase, heist or tactical exploration location: make one map
  per location as part of the guide, without being asked.
- Revising a guide: update the map if the location changed (keep ids and seed).
- Matt asks for a map for an existing guide or scene.
- Skip social scenes, travel montages and anywhere positioning doesn't matter.

## Workflow

1. **Pull the location from the guide.** List its areas, exits, terrain, cover, hazards
   (with DCs), light sources, and every creature in the encounter with where it starts.
2. **Key it.** Use the guide's location keys verbatim (`A1`, `N2`… or whatever the guide uses)
   as `areas`; if the guide has none yet, add them to both. Every key in the guide's location
   section appears once on the map, and every map key appears in the guide. Keys live in the
   guide, the map file, the editor and the GM preview only: Battle Maps leaves them out of the
   Owlbear scene (Matt doesn't want them on the table map), so anything the GM needs at the
   table goes on a marker or a hazard with a short label (e.g. `Harbor-shell`, `Satchel of kindlers`).
3. **Size it.** 1 square = 5 ft. Typical maps are 20–40 squares per side; leave 1–2 squares
   of margin. Corridors 2 squares wide, doors 1 (double doors / gates 2). Rooms for a fight
   need room to move: at least 6×6. Large creatures (dragons!) need 2×2, Huge 3×3,
   Gargantuan 4×4+ spaces and doorways they could plausibly use.
4. **Write the JSON** (plain JSON, no comments). Order of thought: base + lighting → terrain →
   rooms → extra walls → doors → objects (cover every 4–6 squares in fight areas, light
   sources the guide mentions) → areas → markers (one per creature group, label like
   `Cultists x3`, `size` 2+ for Large) → hazards (label with the rule, e.g. `Lava: 6d10 fire`).
   Keep labels short and functional (Matt doesn't want dialogue or flavour text in prep).
   Then **tokens**: one entry per distinct creature in the encounter, carrying the guide's
   whole stat block as a Forge! sheet (stats, saves, type, senses, languages, defences, traits,
   actions, reactions, spells, with rolls in brackets like `[1d20+5]`), closest `preset` plus
   `look` tweaks so it matches the guide's description, `portrait` style for named NPCs and
   bosses. Give each creature marker `token` + `count`. When a creature is an SRD monster as
   written (or nearly), reference it with `"monster": "<exact SRD name>"` and write only the
   guide's changes; the extension fills the full sheet. Format: the Tokens section of
   `references/format.md`.
5. **Check**: `node battlemap.mjs check map.json` (add `--assets` when using his
   FA pictures). Fix every warning (most often: a door not on a wall, something outside the
   map, or an asset name that isn't in his list).
6. **Look at it.** Render the GM version small and read the image:
   `node battlemap.mjs render map.json --gm --ppc 40 --out map-gm.png`.
   Check: doors are in walls and lead somewhere; nothing sits inside a wall; rooms connect the
   way the guide says; keys and markers are where the guide puts them; no two labels overlap; paths reach the map
   edge; the scale feels right. Fix and re-render until it's right.
   Then `node battlemap.mjs tokens map.json --out tokens.png`: every marker with creatures has
   a token, counts match the guide, every sheet has its scores and actions, and each token
   looks like the guide's description.
7. **Deliver** the file named `<slug>.battlemap.json` plus the GM preview PNG. If Matt wants to
   skip the extension, also make `node battlemap.mjs uvtt map.json` (a `.dd2vtt` he can load
   with Smoke & Spectre's Import, which brings real torchlights). In the guide,
   under the location heading, add one line: `Map: <title> (<slug>.battlemap.json): keys A1–A5`.
   Tell Matt once (not every time) how to load it: Owlbear → Battle Maps → Import file (or
   Paste JSON) → New scene; or open it in the editor to tweak first. Lights then arrive as hidden
   markers he turns on with right-click → Create Torchlight. Tokens come in with the map;
   in Owlbear he opens Battle Tokens → Place at markers (first time per token, Owlbear asks for
   an upload folder and he picks the uploaded pictures once).

## Matt's Forgotten Adventures assets

His FA name list ships with this skill (`references/asset-list.txt.gz`), so by default use his
FA pictures for furniture, clutter, light sources, floor textures and creature tokens, by name,
following "Matt's asset folder" in `references/format.md`: search with
`node battlemap.mjs assets <words>`, give each picture object the built-in `type` it stands for,
and run `check --assets` before delivering. Never ask for or handle the images themselves; his
browser loads them from his folder. The list is his private inventory: don't paste it in full
or put it in his public repo.

## Built-in 2-Minute Tabletop tokens

104 free tokens ship with the extensions (names start `2MT_`: adventurers, townsfolk, sea
monsters, undead). They work for everyone without his folder; find them with
`node battlemap.mjs assets 2mt <words>`. Use his FA art first when it fits; use 2MT where
it has the better match (sea creatures, friendly NPCs). Details in `references/format.md`.

## Setup (once per session)

The scripts need Node. Rendering also needs `@napi-rs/canvas`:

```bash
mkdir -p /tmp/bm && cp <this skill>/scripts/* /tmp/bm/ && cd /tmp/bm && npm install @napi-rs/canvas
node battlemap.mjs catalog      # quick list of everything available
```

If npm isn't reachable, `check` still works (it needs nothing), and
`python3 preview.py map.json out.png` draws a plain schematic (Pillow only) good enough to
verify the layout. Say in your reply that the preview is a schematic.

## Layout rules that avoid most mistakes

- Rooms that share a wall must share the exact edge: room A ends at x 8, room B starts at x 8.
- Doors go on grid lines between two whole-number points on that wall, e.g. `[8,10]→[8,12]`.
- Object centres are x.5 for odd sizes, whole numbers for even sizes.
- `rough` caves: put the entrance on a straight edge of the room's shape so the door/archway
  sits on it; add `rock` walls along tunnel sides, since solid-rock ground alone doesn't block sight.
- Terrain inside a room (pool, lava, rubble) is painted over the floor automatically.
- Roads and rivers: `path` terrain running off the map edge; bridges are `wood` terrain with
  `angle` set so planks cross the river, plus `fence` walls as railings.
- Smoke & Spectre treats windows, portcullises, bars, fences, iron fences and cliffs as
  see-through but impassable; archways are open; doors (secret ones too) open with Smoke's door tool.
- Wall torches go just inside the wall (0.35 from the wall line). Braziers, campfires,
  lanterns, candles, forges and crystals light themselves; don't add duplicate `lights`.
- Use `lighting: "dark"` underground, `"night"`/`"dusk"` when the guide's scene is set then.
- Keep `seed` fixed once a map exists so re-renders look the same.
- Ground uses CC0 photo textures by default (water, marsh and lava stay painted). Leave
  `textures` out unless Matt asks for the painted look (`"textures": "painted"`). The CLI
  loads the photos from his GitHub repo; if it can't, previews come out painted, but
  Owlbear still uses the photos.

## Campaign notes

- Arcite = `crystals` (set `color` to match how the guide describes it).
- Settlement arenas: sand floor (`sand`) with `stands`, `weapon_rack`, `brazier`, `cage`,
  portcullis gates; arena challenges map well to `hazards`.
- Bonded dragons fly: when a fight involves them, give open space and mark elevation/cover
  with hazards (`elevation`, `cover`).