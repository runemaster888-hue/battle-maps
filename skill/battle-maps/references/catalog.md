# Catalog

Everything the renderer can draw. Generated from `src/catalog.js`.

## Ground materials (terrain, room floors, base)

- **Outdoor:** `grass` (Grass), `dirt` (Dirt), `mud` (Mud), `sand` (Sand), `snow` (Snow), `gravel` (Gravel), `ash` (Ash)
- **Water:** `marsh` (Marsh), `water` (Shallow water), `deepwater` (Deep water), `ice` (Ice), `lava` (Lava)
- **Underground:** `cave` (Cave floor), `rock` (Solid rock)
- **Built:** `cobble` (Cobblestone, hard edge), `flagstone` (Flagstone, hard edge), `stone` (Stone slabs, hard edge), `tile` (Tile, hard edge), `marble` (Marble, hard edge), `wood` (Wood planks, hard edge)

## Wall materials

| material | look | thickness | blocks sight |
|---|---|---|---|
| `stone` | Stone | 0.32 | yes |
| `brick` | Brick | 0.26 | yes |
| `wood` | Wood | 0.2 | yes |
| `rock` | Cave rock | 0.42 | yes |
| `palisade` | Palisade | 0.36 | yes |
| `hedge` | Hedge | 0.55 | yes |
| `ruin` | Ruined stone | 0.32 | yes |
| `fence` | Wood fence | 0.16 | no |
| `iron` | Iron fence | 0.08 | no |
| `cliff` | Cliff edge | 0.4 | no |
| `none` | No walls | 0 | no |

## Door types

`door` (fog door), `double` (fog door), `secret` (fog door), `gate` (fog door), `archway` (see-through gap), `window` (see-through gap), `portcullis` (see-through gap), `bars` (see-through gap)

## Objects (default size in squares)

- **Nature:** `tree` 2×2, canopy; `pine` 2×2, canopy; `dead_tree` 2×2, canopy; `bush` 1×1; `boulder` 1×1, blocks sight at size 2+; `rocks` 1×1; `stump` 1×1; `log` 3×1; `mushrooms` 1×1; `reeds` 1×1; `crystals` 1×1, light 10 ft; `web` 2×2, canopy; `bones` 1×1, floor; `rubble` 1×1; `pit` 1×1, floor
- **Furniture:** `table` 2×1; `round_table` 2×2; `chair` 1×1; `bench` 2×1; `bed` 1×2; `bookshelf` 2×1; `chest` 1×1; `rug` 2×3, floor; `stands` 6×2
- **Storage:** `crate` 1×1; `barrel` 1×1; `sack` 1×1; `hay` 1×1; `cart` 2×3; `anvil` 1×1; `forge` 2×2, light 20 ft; `weapon_rack` 2×1; `cage` 2×2; `tent` 3×3, canopy
- **Structure:** `pillar` 1×1, blocks sight; `statue` 1×1, blocks sight; `altar` 2×1; `coffin` 1×2; `well` 2×2; `fountain` 3×3; `stairs` 2×3, floor; `trapdoor` 1×1, floor; `grate` 1×1, floor; `banner` 1×1
- **Light:** `torch` 1×1, light 40 ft; `brazier` 1×1, light 30 ft; `campfire` 1×1, light 30 ft; `lantern` 1×1, light 30 ft; `candles` 1×1, light 10 ft
- **Ship:** `mast` 1×1, blocks sight; `ship_wheel` 1×1; `rope` 1×1; `rowboat` 1×3

Notes: `stands` are arena seating (rows run along the long side; rotate 180 for the far side). `stairs` descend toward +y (variant 1 ascends). `torch` is a wall sconce: put it just inside a wall (e.g. y = wall line + 0.35). `crystals` work for Arcite or any glowing mineral (set `color`).

## Lighting

`day` (Daylight), `dusk` (Dusk), `night` (Night), `dark` (Underground / dark)
