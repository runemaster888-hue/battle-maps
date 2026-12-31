# Battle Maps

Full-colour D&D battle maps from a small JSON file, with an editor and an
Owlbear Rodeo extension that imports a map as a ready-to-play scene:

- textured ground, rooms, walls, doors, ~55 props, lighting
- fog walls, working doors and windows for **Smoke & Spectre** (or Owlbear's Dynamic Fog),
  and a light for every torch, brazier and campfire
- live animation in Owlbear: flickering flames and sparks, shimmering water, crawling lava,
  pulsing crystals (room-wide on/off switch in the popover)
- Universal VTT (.dd2vtt) export, which Smoke & Spectre's own Import turns into a scene with torchlights
- GM-only enemy markers and hazards (hidden from players); area keys stay in the map file and
  editor and only come into Owlbear if you switch them on in the popover
- the same file can be written by Claude from a session guide, tweaked in the editor, and re-imported
- **Battle Tokens**, a companion extension: enemy and NPC tokens (generated top-down or
  portrait art, or your own pictures) that arrive as complete Forge! units (stats, senses,
  traits, actions, spells), placed on the map's markers in one click

## Install in Owlbear Rodeo

1. Push this repo to GitHub and turn on **Settings → Pages → Deploy from branch → `main` / `/docs`**.
2. In Owlbear: **Profile → Extensions → Add custom extension**, paste
   `https://runemaster888-hue.github.io/battle-maps/manifest.json`.
3. Keep **Smoke & Spectre** (or Owlbear's **Dynamic Fog**) enabled in the room.
4. A map icon appears in the top-left toolbar. At the top of its popover, pick which fog
   extension you use (Smoke & Spectre is the default).
5. For tokens, add a second custom extension:
   `https://runemaster888-hue.github.io/battle-maps/tokens/manifest.json`. It shares its
   token library with Battle Maps (same site), so maps that bring tokens fill it automatically.

## Use

**From Claude:** ask for a map with your guide (or let Claude make one while writing it).
You get `something.battlemap.json`. In Owlbear open **Battle Maps → Import file** (or
**Paste JSON**), then press **New scene** on the map. Pick a folder in the dialog and the
scene appears in your scene list with the map, grid, fog, walls, doors and windows.

**Loot:** a marker can hold loot (`"loot": ["85 gp", "Potion of Healing"]`, or **Loot here** in the
editor). In Owlbear it's a hidden yellow marker. Battle Maps' **Loot in this scene** lists every spot
and everything creatures carry (their inventory, except the party's); tick what the party takes.
Right-clicking a loot marker or creature and picking **Loot** opens just that one. What's taken is
saved in the scene, and stays ticked if you add the map's walls again.

**Lights with Smoke & Spectre:** they arrive as hidden markers on the light sources. Smoke
doesn't publish how it stores torchlights, so the extension copies one you made:

1. Once: right-click any light marker and choose **Create Torchlight**.
2. Press **Light all torches** in the popover. Every light marker gets the same settings with its
   own range.

The settings are remembered (in this browser and in the room), so with **Light new maps** ticked
later maps arrive lit. Select several markers first to light, or **Put out**, only those; that
helps on a big map, where every lit torch is more work for the fog. To change how torches look,
adjust one in Smoke's panel, select it and press **Light all torches** again. Markers with
"decorative" in their name are skipped, and `"fogLight": false` on an object or light in the map
file keeps its painted glow without making a marker. If a hidden torchlight doesn't shine, show
that marker and press the button again: the others copy that too.
**⋯ → Download .dd2vtt** with Smoke's **Import** (format UVTT) also makes real torchlights.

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

## Photo ground textures

Grass, dirt, mud, sand, snow, gravel, ash, cave floor, rock, cobblestone, flagstone, stone
slabs, tile, marble, wood planks and ice use seamless photo textures from
[Poly Haven](https://polyhaven.com) and [ambientCG](https://ambientcg.com). They are CC0
(public domain), so they live in this repo (`public/textures/`, credits in its
`CREDITS.md`). Organic ground is re-sampled so the repeat doesn't show, and marble is cut
into slabs. Water, deep water, marsh and lava keep their painted look because they animate.
**Map settings → Ground look → Painted** (or `"textures": "painted"` in the file) switches a
map back to the original drawn textures. `python3 tools/fetch-textures.py` rebuilds the pack
from `tools/textures.json` (which photo each material uses, its real size and colour tweaks).

## Built-in packs

`public/packs/packs.json` lists art packs that ship with the extension (none at the moment).
A pack's pictures join the asset library: they show in the token and map asset browsers and
load without a folder, and a picture of yours with the same name wins. Only add art whose
licence allows hosting it in a public repo and use in this extension.

## Your own assets (e.g. Forgotten Adventures)

Point the editor at your asset folder (**Object tool → My assets → Choose asset folder**, or
**Map settings → My assets**). It reads the file names, and you can then place any picture as an
object, tile a picture over rooms, terrain or the base ground, and give tokens a picture from
the folder. Pictures stay on your computer: maps store only names, and the few pictures a map
uses are kept (downscaled) in your browser so it still renders later. Nothing goes to GitHub.

- **Inside Owlbear** the editor and popovers run in a frame, so the browser asks you to pick
  the folder and confirm ("upload" there means "let this page read it"; nothing leaves your
  computer). Do it once in Owlbear; the pictures maps use are remembered there.
- **Sizes:** names ending in `_2x3` size themselves; others use **Pixels per square** (200 by
  default; change it if pictures come out too big or small).
- **Acts like:** a picture can stand for a built-in object (a brazier picture still gives light
  and flickers, a pillar picture still blocks sight). Where the picture isn't available, that
  built-in is drawn instead.
- **For Claude:** **Export name list for Claude** saves `asset-list.txt` (names only, no
  images). Give it to Claude (or put it in your campaign Project) and the maps and tokens it
  writes can use your assets by name.
- Your licence from Forgotten Adventures covers using the art in your own games; don't commit
  asset files to this repo or share exported token files that embed pictures.

## Tokens

**Battle Tokens** makes a token for every kind of creature: pick a starting point (guard,
cultist, mage, orc, wolf, tiger, warhorse, young dragon, ooze, fire elemental… 30 of them), then change the side
(enemy / NPC / ally / neutral sets the ring colour), size, style (**top-down** or **portrait**),
colours, gear and the Forge! sheet. **🎲 Randomise** varies it so a group doesn't look identical. **My
picture** frames your own art instead (drag to move, scroll to zoom).

- **From a monster:** **New token → From a monster…** browses the SRD 5.2 and SRD 5.1 stat
  blocks (included) and open third-party books (Tome of Beasts 1–3, Creature Codex, Black Flag,
  Level Up A5E, Tal'Dorei; loaded from Open5e when you pick one). Search by name, filter by type
  and CR, read the stat block, then **New token** makes a token with the full Forge sheet and a
  matching look; **Monster…** on the sheet fills an existing token instead. **+ From rules** on
  each sheet list adds traits, actions, reactions, legendary actions, spells (filter by level and
  class) or gear (weapons, armour, magic items) from the same books. **Your Fight Club files**
  (loaded in Battle Cards) are in the book list too, for monsters, spells and gear, with a second
  menu to narrow them to one of your books. Claude can also name an
  SRD monster on a token (`"monster": "Cultist Fanatic"`) and the sheet is filled on import.
- **From Claude:** maps Claude writes include their tokens, with stats from the guide's stat
  blocks, and each enemy marker names its token and how many. Importing the map adds them to
  your library (a token you already have with the same id is kept as yours).
- **In Owlbear:** open Battle Tokens with the map's scene open. **Encounter on this map** lists
  the creatures; **Place at N markers** drops them all, numbered (Cultist 1, 2, 3), each one a
  Forge! unit with the whole stat block in Forge's own fields (the same ones the D&D Beyond
  bridge uses for HP and AC). Enemies arrive hidden if
  **Place enemies hidden** is on. **Add** on any token puts copies in the middle of your view.
- **Owlbear art, once per token:** tokens are placed from an image in your Owlbear library.
  The first time, Battle Tokens lists the tokens that still need art: **Pick from Owlbear**
  links any image you already have (an FA token you uploaded before, say), or **Upload** sends
  the token's picture to your Owlbear images (Owlbear asks for a folder) and then **Pick
  uploaded** links it. Nothing uploads by itself. The link stays when you change the token's
  look (the card says so; **⋯ → Upload picture again** if you want the new look in Owlbear).
- **On more than one computer:** every scene you open as GM keeps a packed copy of your token
  library (a few hidden, locked items; about 25 kB for 60 tokens). Open that scene on another
  computer and its tokens, stat blocks and Owlbear art links appear there; edits, new tokens
  and deletions travel back the same way, newest version wins. Scenes made with **New scene**
  carry it from the start. The box above the search says whether the library is stored and which
  tokens still need Owlbear art: link those on the computer that has your asset folder, since
  the folder itself doesn't travel. **Save file** / **Import file** moves the library by hand.
  Players' browsers receive the hidden items like any other hidden item in a scene.
- **Anywhere else:** the editor works on its own at
  `https://runemaster888-hue.github.io/battle-maps/tokens/editor.html`, and **Download PNG**
  saves the token (a group downloads numbered copies) for any VTT.
- In the map editor, a marker's **Token** and **Count** fields link it to a token.
- **Forge JSON both ways:** paste Forge unit JSON (for example from Forge's AI stat-block
  template) into **Import** to make a token from it, or into the sheet's **Paste** to fill an
  existing token. **Copy** (editor) and **⋯ → Copy Forge JSON** (popover) give you Forge's
  import format. **⋯ → Update sheets in scene** refreshes copies already placed, keeping their HP.

**Map already in a scene?** Select the map image in Owlbear, then **Walls → selected map**
rebuilds walls, doors, lights, animations and GM notes aligned to it (this is also how to add
animations to a scene made before they existed). Use this if the walls ever land
offset from the image, or after uploading just the image.

## Open rules content

Battle Tokens includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards
of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under
the Creative Commons Attribution 4.0 International License, available at
https://creativecommons.org/licenses/by/4.0/legalcode.

It also includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards
of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document.
The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License
available at https://creativecommons.org/licenses/by/4.0/legalcode.

Both were converted from the Open5e project's data (https://github.com/open5e/open5e-api) by
`tools/build-content.mjs` into `public/content/`. Third-party books are not copied here: the
editor reads them from the Open5e API in your browser when you open one, under each
publisher's licence (OGL 1.0a or CC-BY-4.0), shown in the editor's **Credits**.

## Develop

```bash
npm install
node build.mjs                                   # builds docs/ (what GitHub Pages serves)
node tools/render.mjs examples/cult-cellar.json --gm --ppc 60   # render from the command line
node tests/swatches.mjs && node tests/stands.mjs # texture and prop sheets in /tmp (swatches.mjs painted: the drawn ones)
npx esbuild tools/cli.mjs --bundle --platform=node --format=esm --external:@napi-rs/canvas --outfile=skill/battle-maps/scripts/battlemap.mjs   # the skill's CLI
```

- `src/catalog.js`: materials, walls, doors, props (start here to add things)
- `src/spec.js`: the battlemap/1 format, defaults and validation
- `src/geometry.js`: shapes, cave edges, wall network, fog walls and door markers
- `src/textures.js`, `src/props.js`, `src/render.js`: the renderer (browser and Node);
  `src/photos.js` loads the photo texture pack (`tools/photos-node.mjs` in Node)
- `src/anim.js`: the animated overlays (map → compact spec → SkSL shader)
- `src/editor/`: the editor; `src/obr/`: the Owlbear popover, scene import and the background
  script that runs the animations on every player's screen
- `src/tokens/`: Battle Tokens (catalog and presets, battletoken/1 format, renderer, library,
  editor, Owlbear popover); `node tests/tokens_sheet.mjs /tmp/t.png topdown` draws every preset,
  `node tests/beasts_sheet.mjs /tmp/b.png` the animals large. `src/tokens/art.js` has the
  animals (spine-built bodies), people's bodies and the weapons and gear; `src/tokens/rules.js`
  and `rulesui.js` the open rules content and its browsers
  (`node tools/build-content.mjs <open5e-api>/data/v2/wizards-of-the-coast` rebuilds it)
- `node tests/anim_preview.mjs map.json /tmp/frames 40 30 15` renders animation frames with
  CanvasKit (Skia, the same engine Owlbear draws with)
- `skill/battle-maps/`: the Claude skill (format reference, catalog, CLI renderer, examples)

The format is documented in `skill/battle-maps/references/format.md`.

Everything at once: **Battle Cards → Settings → Backup** saves maps, tokens, map pictures, Fight
Club files, parties and screen settings as one file, and loads it on the other computer.

Maps and tokens are stored in the browser's local storage, per browser. Tokens are shared
between the GM's computers through Owlbear scenes (`src/tokens/sync.js`, merge rules in
`src/tokens/library.js`; `python3 tests/sync_test.py` runs two fake computers). Maps aren't:
use **Save file** / **Download JSON** to move one.

## Battle Cards (`docs/cards/`)

5.5e turn order and unit cards for Owlbear Rodeo. Add `https://runemaster888-hue.github.io/battle-maps/cards/manifest.json`.

- Reads and writes the same token metadata as Forge! (`com.battle-system.forge/Z001`…), so Battle Tokens and the D&D Beyond bridge work with it unchanged. Its own state is under `io.github.runemaster888-hue.battle-cards/`.
- `src/cards/parse.js` turns stat-block text into rolls, `model.js` holds the rules, `dice.js` talks to Dice+ (`dice-plus/roll-request`) with a built-in roller as backup, `fightclub.js` reads Fight Club 5e compendiums the GM loads and `library.js` combines them with SRD 5.2. Loaded files stay in the GM's browser (IndexedDB `battle-cards`), and Battle Tokens reads them from there as book `fightclub`. Never commit them, or an index made from them, here.
- `fx.js` has the condition and death shaders (`node tests/cards_fx.mjs sheet.png` draws them all), `overlay.js` puts bars and effects on tokens, `hud.js` is the boss bars and party list, and `compendium.html` makes the name-only guide index.
- `turns.js` holds the turn order, enemy groups, reserve and reminders (`node tests/turns.mjs`); selecting tokens on the map marks their rows and picks the targets of a group save (`pop.js`); `notes.js` shows the reminders in the tracker and on the card.
- Themes (steel, dragon, grimoire, elderwood, castle, sci-fi): `skins.js` has each one's party frame, turn flag, badge and turn light; `public/cards/themes.css` has colours, lettering and panels; `python3 tools/make_card_themes.py` draws the materials and `python3 tools/make_dragon_claw.py` renders the Dragon claw (about 2 minutes) and `python3 tools/make_steel.py` forges the Steel pieces. To add one, add an entry to both and its drawings. Fonts are bundled, open licences in `public/cards/fonts/LICENSES.txt`.
- `rolls.js` describes every roll for the roll panel (`roll.html`), which `layout.js` puts wherever it covers least; private rolls and hidden creatures stay on the roller's computer. Attack and Damage on a card are separate rolls without a target (`quick` in `pop.js`; a natural 20 is kept until its damage is rolled), right-click picks targets. `node tests/conds.mjs` guards against conditions being lost.
- `windows.js` (background page) opens and moves every window using `layout.js`, which keeps them inside a frame clear of Owlbear's bars; `fit.html` lets each computer adjust that frame. `party.js` saves the party to the browser and, packed, to room metadata. Panels are riveted steel (`cards.css`), other colours come from Owlbear's theme (`theme.js`), shields and the blue turn light are in `shield.js`. What shows on screen (shields, Up next bar, sides, sizes) is each person's own choice in their browser (`getMine`/`setMine`), on for the GM and off for players at first. On-screen pages must not set `color-scheme`, or browsers paint them solid.
- **Spell areas:** `area.js` (pure) reads areas out of rules text and works out who stands in one; `place.js` asks the Spell Effects extension to aim it (broadcasts `com.runemaster888-hue.spell-effects/hello`, `cast`, answered on `here`, `placed`, all LOCAL). `tend.js` runs in the GM's background page and removes areas when concentration or their rounds end. What an area belongs to is under `…battle-cards/area` on the shape; rounds are Spell Effects' own.
- **D&D Beyond rolls:** the bridge sends them on `rodeo.ddb-forge-bridge/gm-rolls` (LOCAL). `ddb.js` offers saves to the roll window first, then settles concentration, repeat saves and death saves.
- `edge.js` is what conditions do to a d20; `lines.js` the sheet-HP flag and death save dots; `logfile.js` the session log; `backup.js` the backup file. Switches the pure rules need are in `RULES` (`model.js`), set by `getSettings`.
- `public/content/init-2024.json` (initiative bonuses) comes from SRD 5.2.1, CC-BY-4.0.
- Test: `node build.mjs`, copy `tests/cards-host.html` to `docs/cards/host.html`, run `node tests/make_cards_items.mjs docs/cards/test-items.json`, serve the folder that holds `battle-maps/` (a link to `docs/`) on port 8765, then `python3 tests/cards_test.py`. For `python3 tests/features_test.py` (areas, D&D Beyond rolls, conditions, death saves, log, backup) also link spell-effects' `dist/` there as `spell-effects`. `node tests/area.mjs` and `node tests/edge.mjs` check the rules alone.
