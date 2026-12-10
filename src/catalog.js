// Everything the map format knows about: ground materials, wall materials,
// door types and props. The renderer, the editor and the Owlbear import all
// read from here, so adding a material or prop starts in this file.

// edge: how the material blends into what's under it
//   "rough" = organic noisy edge, "hard" = crisp built edge
export const MATERIALS = {
  grass:     { label: "Grass",          edge: "rough", tile: 6, group: "Outdoor" },
  dirt:      { label: "Dirt",           edge: "rough", tile: 6, group: "Outdoor" },
  mud:       { label: "Mud",            edge: "rough", tile: 6, group: "Outdoor" },
  sand:      { label: "Sand",           edge: "rough", tile: 6, group: "Outdoor" },
  snow:      { label: "Snow",           edge: "rough", tile: 6, group: "Outdoor" },
  gravel:    { label: "Gravel",         edge: "rough", tile: 3, group: "Outdoor" },
  ash:       { label: "Ash",            edge: "rough", tile: 6, group: "Outdoor" },
  marsh:     { label: "Marsh",          edge: "rough", tile: 6, group: "Water" },
  water:     { label: "Shallow water",  edge: "rough", tile: 6, group: "Water" },
  deepwater: { label: "Deep water",     edge: "rough", tile: 6, group: "Water" },
  ice:       { label: "Ice",            edge: "rough", tile: 4, group: "Water" },
  lava:      { label: "Lava",           edge: "rough", tile: 4, group: "Water" },
  cave:      { label: "Cave floor",     edge: "rough", tile: 6, group: "Underground" },
  rock:      { label: "Solid rock",     edge: "rough", tile: 6, group: "Underground" },
  cobble:    { label: "Cobblestone",    edge: "hard",  tile: 3, group: "Built" },
  flagstone: { label: "Flagstone",      edge: "hard",  tile: 4, group: "Built" },
  stone:     { label: "Stone slabs",    edge: "hard",  tile: 4, group: "Built" },
  tile:      { label: "Tile",           edge: "hard",  tile: 2, group: "Built" },
  marble:    { label: "Marble",         edge: "hard",  tile: 4, group: "Built" },
  wood:      { label: "Wood planks",    edge: "hard",  tile: 4, group: "Built" },
};

// thickness in squares; sight:false means it doesn't block vision in fog
export const WALLS = {
  stone:    { label: "Stone",          thickness: 0.32, sight: true },
  brick:    { label: "Brick",          thickness: 0.26, sight: true },
  wood:     { label: "Wood",           thickness: 0.2,  sight: true },
  rock:     { label: "Cave rock",      thickness: 0.42, sight: true },
  palisade: { label: "Palisade",       thickness: 0.36, sight: true },
  hedge:    { label: "Hedge",          thickness: 0.55, sight: true },
  ruin:     { label: "Ruined stone",   thickness: 0.32, sight: true },
  fence:    { label: "Wood fence",     thickness: 0.16, sight: false },
  iron:     { label: "Iron fence",     thickness: 0.08, sight: false },
  cliff:    { label: "Cliff edge",     thickness: 0.4,  sight: false },
  none:     { label: "No walls",       thickness: 0,    sight: false },
};

// fog: "door" = Dynamic Fog door (blocks until opened), "gap" = see-through
// opening, "wall" = stays a wall in fog (secret door is still a door though)
export const DOORS = {
  door:       { label: "Door",            fog: "door" },
  double:     { label: "Double door",     fog: "door" },
  secret:     { label: "Secret door",     fog: "door" },
  gate:       { label: "Gate",            fog: "door" },
  archway:    { label: "Archway",         fog: "gap" },
  window:     { label: "Window",          fog: "gap" },
  portcullis: { label: "Portcullis",      fog: "gap" },
  bars:       { label: "Bars",            fog: "gap" },
};

// w/h in squares. layer: floor (drawn under walls), object, canopy (over everything)
// light: default light radius in feet (secondary light in Dynamic Fog)
// sight: blocks line of sight (becomes a fog shape)
export const PROPS = {
  // nature
  tree:        { label: "Tree",            w: 2,   h: 2,   layer: "canopy", group: "Nature" },
  pine:        { label: "Pine tree",       w: 2,   h: 2,   layer: "canopy", group: "Nature" },
  dead_tree:   { label: "Dead tree",       w: 2,   h: 2,   layer: "canopy", group: "Nature" },
  bush:        { label: "Bush",            w: 1,   h: 1,   layer: "object", group: "Nature" },
  boulder:     { label: "Boulder",         w: 1,   h: 1,   layer: "object", group: "Nature", sightAt: 2 },
  rocks:       { label: "Small rocks",     w: 1,   h: 1,   layer: "object", group: "Nature" },
  stump:       { label: "Stump",           w: 1,   h: 1,   layer: "object", group: "Nature" },
  log:         { label: "Fallen log",      w: 3,   h: 1,   layer: "object", group: "Nature" },
  mushrooms:   { label: "Mushrooms",       w: 1,   h: 1,   layer: "object", group: "Nature" },
  reeds:       { label: "Reeds",           w: 1,   h: 1,   layer: "object", group: "Nature" },
  crystals:    { label: "Crystals",        w: 1,   h: 1,   layer: "object", group: "Nature", light: 10, lightColor: "#6fe3ff" },
  web:         { label: "Spider web",      w: 2,   h: 2,   layer: "canopy", group: "Nature" },
  bones:       { label: "Bones",           w: 1,   h: 1,   layer: "floor",  group: "Nature" },
  rubble:      { label: "Rubble",          w: 1,   h: 1,   layer: "object", group: "Nature" },
  pit:         { label: "Pit",             w: 1,   h: 1,   layer: "floor",  group: "Nature" },
  // furniture
  table:       { label: "Table",           w: 2,   h: 1,   layer: "object", group: "Furniture" },
  round_table: { label: "Round table",     w: 2,   h: 2,   layer: "object", group: "Furniture" },
  chair:       { label: "Chair",           w: 1,   h: 1,   layer: "object", group: "Furniture" },
  bench:       { label: "Bench",           w: 2,   h: 1,   layer: "object", group: "Furniture" },
  bed:         { label: "Bed",             w: 1,   h: 2,   layer: "object", group: "Furniture" },
  bookshelf:   { label: "Bookshelf",       w: 2,   h: 1,   layer: "object", group: "Furniture" },
  chest:       { label: "Chest",           w: 1,   h: 1,   layer: "object", group: "Furniture" },
  rug:         { label: "Rug",             w: 2,   h: 3,   layer: "floor",  group: "Furniture" },
  stands:      { label: "Arena stands",    w: 6,   h: 2,   layer: "object", group: "Furniture" },
  // storage & work
  asset:       { label: "Asset picture",   w: 1,   h: 1,   layer: "object", group: "Assets", hidden: true },
  crate:       { label: "Crate",           w: 1,   h: 1,   layer: "object", group: "Storage" },
  barrel:      { label: "Barrel",          w: 1,   h: 1,   layer: "object", group: "Storage" },
  sack:        { label: "Sacks",           w: 1,   h: 1,   layer: "object", group: "Storage" },
  hay:         { label: "Hay bale",        w: 1,   h: 1,   layer: "object", group: "Storage" },
  cart:        { label: "Cart",            w: 2,   h: 3,   layer: "object", group: "Storage" },
  anvil:       { label: "Anvil",           w: 1,   h: 1,   layer: "object", group: "Storage" },
  forge:       { label: "Forge",           w: 2,   h: 2,   layer: "object", group: "Storage", light: 20, lightColor: "#ff8a3a" },
  weapon_rack: { label: "Weapon rack",     w: 2,   h: 1,   layer: "object", group: "Storage" },
  cage:        { label: "Cage",            w: 2,   h: 2,   layer: "object", group: "Storage" },
  tent:        { label: "Tent",            w: 3,   h: 3,   layer: "canopy", group: "Storage" },
  // structures
  pillar:      { label: "Pillar",          w: 1,   h: 1,   layer: "object", group: "Structure", sight: true },
  statue:      { label: "Statue",          w: 1,   h: 1,   layer: "object", group: "Structure", sight: true },
  altar:       { label: "Altar",           w: 2,   h: 1,   layer: "object", group: "Structure" },
  coffin:      { label: "Sarcophagus",     w: 1,   h: 2,   layer: "object", group: "Structure" },
  well:        { label: "Well",            w: 2,   h: 2,   layer: "object", group: "Structure" },
  fountain:    { label: "Fountain",        w: 3,   h: 3,   layer: "object", group: "Structure" },
  stairs:      { label: "Stairs",          w: 2,   h: 3,   layer: "floor",  group: "Structure" },
  trapdoor:    { label: "Trapdoor",        w: 1,   h: 1,   layer: "floor",  group: "Structure" },
  grate:       { label: "Grate / hatch",   w: 1,   h: 1,   layer: "floor",  group: "Structure" },
  banner:      { label: "Banner",          w: 1,   h: 1,   layer: "object", group: "Structure" },
  // lights
  torch:       { label: "Wall torch",      w: 1,   h: 1,   layer: "object", group: "Light", light: 40, lightColor: "#ffb347" },
  brazier:     { label: "Brazier",         w: 1,   h: 1,   layer: "object", group: "Light", light: 30, lightColor: "#ff9a3c" },
  campfire:    { label: "Campfire",        w: 1,   h: 1,   layer: "object", group: "Light", light: 30, lightColor: "#ffa040" },
  lantern:     { label: "Lantern post",    w: 1,   h: 1,   layer: "object", group: "Light", light: 30, lightColor: "#ffd27a" },
  candles:     { label: "Candles",         w: 1,   h: 1,   layer: "object", group: "Light", light: 10, lightColor: "#ffd27a" },
  // ships & docks
  mast:        { label: "Mast",            w: 1,   h: 1,   layer: "object", group: "Ship", sight: true },
  ship_wheel:  { label: "Ship's wheel",    w: 1,   h: 1,   layer: "object", group: "Ship" },
  rope:        { label: "Rope coil",       w: 1,   h: 1,   layer: "object", group: "Ship" },
  rowboat:     { label: "Rowboat",         w: 1,   h: 3,   layer: "object", group: "Ship" },
};

export const LIGHTING = {
  day:   { label: "Daylight" },
  dusk:  { label: "Dusk" },
  night: { label: "Night" },
  dark:  { label: "Underground / dark" },
};

export const SHAPES = ["rect", "circle", "ellipse", "poly", "path"];

export const MARKER_COLORS = {
  red: "#e5484d", orange: "#f76b15", yellow: "#ffc53d", green: "#46a758",
  blue: "#3e8ef7", purple: "#8e4ec6", white: "#f0f0f0", black: "#222222",
};

export function materialGroups() {
  const groups = {};
  for (const [id, m] of Object.entries(MATERIALS)) (groups[m.group] ??= []).push(id);
  return groups;
}

export function propGroups() {
  const groups = {};
  for (const [id, p] of Object.entries(PROPS)) if (!p.hidden) (groups[p.group] ??= []).push(id);
  return groups;
}
