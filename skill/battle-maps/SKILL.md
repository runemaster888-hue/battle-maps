---
name: "battle-maps"
description: Make full-colour D&D battle maps (battlemap/1 JSON) and matching enemy/NPC tokens, with loot placed on both, that match the encounter locations, stat blocks and treasure in Matt's GM guides, for his Battle Maps and Battle Tokens Owlbear Rodeo extensions, optionally using his Forgotten Adventures assets by name. Use when writing or revising a session/encounter guide with a fightable or explorable location, or whenever Matt asks for a battle map, tokens or loot placement.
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
   (with DCs), light sources, every creature in the encounter with where it starts, and all
   treasure with who carries it or where it's kept.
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
   `references/format.md`. A monster from Matt's own books works the same way with `"book": "fightclub"`:
   see "Matt's compendium" below.
   Then **loot**: put it on the tokens that carry it and in containers on the map (see "Loot" below).
5. **Check**: `node battlemap.mjs check map.json` (it also lists every piece of loot: compare it
   with the guide) (add `--assets` when using his
   FA pictures). Fix every warning (most often: a door not on a wall, something outside the
   map, or an asset name that isn't in his list).
6. **Look at it.** Render the GM version small and read the image:
   `node battlemap.mjs render map.json --gm --ppc 40 --out map-gm.png`.
   Check: doors are in walls and lead somewhere; nothing sits inside a wall; rooms connect the
   way the guide says; keys and markers are where the guide puts them; no two labels overlap; paths reach the map
   edge; the scale feels right. Fix and re-render until it's right.
   Then `node battlemap.mjs tokens map.json --out tokens.png`: every marker with creatures has
   a token, counts match the guide, every sheet has its scores and actions, every piece of loot
   in the guide is on exactly one token or loot marker, and each token
   looks like the guide's description.
7. **Deliver** the file named `<slug>.battlemap.json` plus the GM preview PNG. If Matt wants to
   skip the extension, also make `node battlemap.mjs uvtt map.json` (a `.dd2vtt` he can load
   with Smoke & Spectre's Import, which brings real torchlights). In the guide,
   under the location heading, add one line: `Map: <title> (<slug>.battlemap.json): keys A1–A5`.
   Tell Matt once (not every time) how to load it: Owlbear → Battle Maps → Import file (or
   Paste JSON) → New scene; or open it in the editor to tweak first. Lights then arrive as hidden
   markers: once, he makes one a torchlight (right-click → Create Torchlight) and presses **Light
   all torches** in Battle Maps; after that, new maps arrive lit. Tokens come in with the map;
   in Owlbear he opens Battle Tokens → Place at markers (first time per token, Owlbear asks for
   an upload folder and he picks the uploaded pictures once).

## Loot

Every piece of treasure in the guide goes in one place: carried by a creature, or kept somewhere on
the map. Never both, or the party finds it twice. In Owlbear, Battle Maps' **Loot in this scene** list
shows both kinds to the GM only, and Matt ticks off what the party takes.

**Where the loot comes from**
- The guide's treasure wins. Place it exactly as written.
- If the guide has none and the location would plausibly have some, add a small amount that fits the
  party's level and the place, put it in the guide too, and tell Matt it's a suggestion.
- Pick magic items by rarity from `compendium-index.md` when it's available, otherwise from the SRD,
  and copy the name exactly. Don't write out item rules from memory.
- Harvested monster parts aren't loot: the players track those. Arcite counts only if the guide says so.

**On tokens**: `lists.inventory`, entries of `{ "name", "description" }`.

```json
"inventory": [
  { "name": "Key to the hidden cell", "description": "Opens the secret door in A1." },
  { "name": "Cloak of Protection", "description": "Uncommon, attunement.", "inUse": true },
  { "name": "35 gp", "description": "Belt pouch." }
]
```

- The name must make sense alone (Battle Cards' Gear line shows only names): `35 gp`, not `Belt pouch`.
- Every copy of a token carries the same inventory. With `count` 4, `4 sp` means 4 sp each. Give keys,
  letters and magic items to a named creature, or split off a separate token (`cultist-keyholder`,
  `count` 1) with its own marker.
- Intelligent creatures carry coins, keys, orders and gear they'd use. Beasts, oozes and mindless
  undead don't: put their treasure in the lair, on a past victim or in a nest.
- If a creature carries a magic weapon, armor or potion it would use in the fight, set `inUse` and make
  sure its AC and attacks include it.

**On the map**: an object that holds it, plus a hidden GM marker with `loot`, centred on that object.

```json
"objects": [{ "type": "chest", "x": 6.5, "y": 3.5 }],
"markers": [{ "label": "Strongbox", "x": 6.5, "y": 3.5,
  "loot": ["85 gp", "Potion of Healing", { "name": "Ledger", "note": "Hidden compartment, DC 14 Investigation" }] }]
```

- One entry per thing the party could take separately. Coins of one kind are one entry.
- `label` names the container or spot, short: `Strongbox`, `Loose flagstone`. Without one it's called
  after the object under it. The contents never go in the label. Loot markers turn yellow and small on
  their own, players don't see them, and they can't also have a `token`.
- Put search, lock and trap DCs in the `note` of the item, or in the label if they cover the whole
  container (`Strongbox (lock DC 15)`). A trapped container also gets its own hazard.
- Match the spot to the place: chest or strongbox in a private room, behind a secret door or at the
  far end from the entrance; coins in a desk or till; scrolls on a bookshelf or altar; weapons on a
  `weapon_rack`; supplies in crates, barrels and sacks; valuables in a coffin; a hoard under or behind
  the monster that guards it. Leave a clear square to reach it.
- The best item goes where the party has to earn it, not beside the entrance.
- Players see the objects on the map from the start. For hidden loot, use an ordinary object that fits
  the room, or no object, and let only the marker show it. The map image doesn't change after looting,
  so use a closed container, not loose coins or items, unless the party is meant to see the hoard.
- FA pictures to search for: `chest`, `strongbox`, `sack`, `treasure pile`, `coin pile`, `gem`,
  `scroll`, `potion`. Containers keep `"type": "chest"`, `"crate"` and so on as the stand-in.

**In the guide**: a short Treasure list under the location, one line per spot or creature: where it
is, what it holds, any DC. Same items and same wording as the map and tokens.

## Matt's Forgotten Adventures assets

His FA name list ships with this skill (`references/asset-list.txt.gz`), so by default use his
FA pictures for furniture, clutter, light sources, floor textures and creature tokens, by name,
following "Matt's asset folder" in `references/format.md`: search with
`node battlemap.mjs assets <words>`, give each picture object the built-in `type` it stands for,
and run `check --assets` before delivering. Never ask for or handle the images themselves; his
browser loads them from his folder. The list is his private inventory: don't paste it in full
or put it in his public repo.

## Matt's compendium

Matt loads his own Fight Club compendium into **Battle Cards** (his 5.5e tracker, same repo). It
stays in his browser. For planning, he keeps `compendium-index.md` with the campaign: every
monster's name, CR, size, type, AC, HP and environment by book, plus spell and magic item names.
There is no rules text in it.

- When the index is available (Project files, an attachment, or his Drive canon folder), use it
  to pick encounter monsters, spells and treasure beyond the SRD. Match by CR, environment and type.
- In a map's tokens write `"monster": "<exact name from the index>", "book": "fightclub"` plus only
  the guide's changes. Battle Tokens fills in the stat block from his files when the map loads.
  The checker can't see his files, so copy the spelling exactly.
- In the guide, name the monster and its book with the index's CR, AC and HP. Don't write out
  abilities from memory: 5.5e versions differ from older ones. Say "full stat block on its Battle Card".
- If a guide has to rework one (a variant, a phase change), ask Matt to paste that stat block:
  Battle Cards → Library → Make a guide index for Claude → pick it → Copy. Or he can attach the
  compendium file to the chat: search it for just the monsters and items needed.
- Never put the index or any stat block from his books in his public repo.
- No index around? Use SRD monsters as usual and mention once that the index would widen the choice.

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
- Stairs: the top edge of an FA stair picture is the top of the stairs. Turn a flight with
  `rotation`, never `variant`, and keep a flight that joins two maps in the same place and
  pointing the same way on both (details under "Matt's asset folder" in `references/format.md`).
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