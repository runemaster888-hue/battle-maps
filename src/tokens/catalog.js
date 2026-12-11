// Token generator catalog: body types, presets, choices and colour palettes.

export const ALLEGIANCE = {
  enemy: { label: "Enemy", ring: "#c0392b" },
  npc: { label: "NPC", ring: "#c9a227" },
  ally: { label: "Ally", ring: "#2e7dd1" },
  neutral: { label: "Neutral", ring: "#7f8c8d" },
};

// squares on the grid
export const SIZES = {
  tiny: { label: "Tiny", squares: 0.5 },
  small: { label: "Small", squares: 1 },
  medium: { label: "Medium", squares: 1 },
  large: { label: "Large", squares: 2 },
  huge: { label: "Huge", squares: 3 },
  gargantuan: { label: "Gargantuan", squares: 4 },
};

export const BODIES = {
  humanoid: "Humanoid",
  skeleton: "Skeleton / undead",
  beast: "Beast",
  dragon: "Dragon",
  spider: "Spider / insect",
  ooze: "Ooze",
  elemental: "Elemental",
  bird: "Bird",
  serpent: "Serpent",
};

// Choices offered in the editor (per body type, see LOOK_FIELDS)
export const CHOICES = {
  hairStyle: ["none", "short", "long", "ponytail", "braids", "mohawk", "topknot"],
  beard: ["none", "stubble", "short", "long", "braided"],
  ears: ["round", "pointed", "long"],
  horns: ["none", "small", "curled", "ram", "antlers"],
  headgear: ["none", "hood", "helmet", "crown", "hat", "circlet", "bandana"],
  armor: ["cloth", "leather", "chain", "plate", "robe"],
  weapon: ["none", "sword", "axe", "spear", "bow", "staff", "dagger", "mace", "crossbow", "greatsword"],
  offhand: ["none", "shield", "torch", "book", "dagger", "orb"],
  beastType: ["wolf", "bear", "cat", "boar", "rat", "ape", "horse", "deer"],
  pattern: ["plain", "stripes", "spots", "mane"],
  element: ["fire", "water", "earth", "air"],
  expression: ["neutral", "angry", "smile", "grim"],
};

export const LOOK_FIELDS = {
  humanoid: ["skin", "hair", "hairStyle", "beard", "eyes", "ears", "horns", "tusks", "headgear", "armor", "outfit", "trim", "cloak", "weapon", "offhand", "expression", "bg"],
  skeleton: ["bone", "eyes", "headgear", "armor", "outfit", "trim", "cloak", "weapon", "offhand", "bg"],
  beast: ["beastType", "fur", "pattern", "eyes", "bg"],
  dragon: ["scales", "wings", "belly", "hornColor", "eyes", "bg"],
  spider: ["body", "pattern", "eyes", "bg"],
  ooze: ["body", "eyes", "bg"],
  elemental: ["element", "eyes", "bg"],
  bird: ["feathers", "beak", "eyes", "bg"],
  serpent: ["scales", "pattern", "eyes", "bg"],
};

export const PALETTES = {
  skin: ["#f1c6a5", "#e0ac8a", "#c68a63", "#9c6644", "#6e4630", "#4a2f22", "#8fae6a", "#6f8f4e", "#b5544a", "#9aa4b0", "#c8b8e8"],
  hair: ["#1f1a17", "#4a3222", "#7a4b2a", "#b5793a", "#d9b46a", "#e8e0d0", "#8a8a8a", "#a1302a", "#2f2f4f"],
  eyes: ["#4a7bb7", "#5a8a4a", "#7a5230", "#2a2a2a", "#c79a2a", "#b03030", "#7fd6ff", "#c070ff"],
  outfit: ["#7a2a2a", "#2f4f7a", "#3f5f2f", "#5a4a3a", "#3a3a3a", "#6a4a7a", "#8a6a2a", "#2a5a5a", "#b8b0a0"],
  trim: ["#c9a24a", "#c0c0c8", "#7a5232", "#e8e0d0", "#2a2a2a", "#a1302a"],
  cloak: ["", "#3a2a2a", "#2a3a4a", "#3a4a2a", "#4a2a4a", "#6a1f1f", "#1f1f2a"],
  bg: ["#3b4a5c", "#4a3b3b", "#3b4a3b", "#4a4a3b", "#2f2f3a", "#5a4630", "#304a4a"],
  fur: ["#6b6158", "#8a7a6a", "#4a3a2a", "#c2a27a", "#d8d0c0", "#2a2826", "#a0522d", "#c98a3a"],
  scales: ["#a1302a", "#2f6a3a", "#2f4f8a", "#1f1f24", "#c9a227", "#e0e0e8", "#6a3a8a", "#b87333"],
  wings: ["#6a1f1f", "#1f4a2a", "#1f2f5a", "#2a2a2f", "#8a6a1f", "#9aa0b0", "#3f1f5a", "#7a4a2a"],
  belly: ["#d9b46a", "#c9c1a0", "#8a8a7a", "#5a5a5a", "#e8d8a0"],
  hornColor: ["#e8e0d0", "#2a2826", "#8a7a6a", "#c9a24a"],
  bone: ["#e3dccb", "#cfc6b0", "#b8b09a", "#a8a6a0"],
  body: ["#5aa84a", "#3a8ab0", "#a84a4a", "#8a5ab0", "#2a2a2a", "#7a6a4a", "#c0c0c0"],
  feathers: ["#2a2a2f", "#6a4a2a", "#c9a24a", "#e8e0d0", "#3a5a8a", "#a1302a"],
  beak: ["#e0a030", "#4a4a4a", "#c9c1a0"],
};

// Presets: a name plus a starting body and look. "Randomise" varies colours and
// gear inside the preset so a group of bandits doesn't look identical.
export const PRESETS = {
  guard: { label: "Guard", body: "humanoid", allegiance: "npc", look: { armor: "chain", headgear: "helmet", weapon: "spear", offhand: "shield", outfit: "#2f4f7a", trim: "#c0c0c8" }, stats: { hp: 11, ac: 16, speed: 30 } },
  bandit: { label: "Bandit", body: "humanoid", allegiance: "enemy", look: { armor: "leather", headgear: "bandana", weapon: "sword", offhand: "dagger", outfit: "#5a4a3a", cloak: "#3a2a2a" }, stats: { hp: 11, ac: 12, speed: 30 } },
  cultist: { label: "Cultist", body: "humanoid", allegiance: "enemy", look: { armor: "robe", headgear: "hood", weapon: "dagger", offhand: "book", outfit: "#6a1f1f", trim: "#c9a24a", expression: "grim" }, stats: { hp: 9, ac: 12, speed: 30 } },
  mage: { label: "Mage", body: "humanoid", allegiance: "enemy", look: { armor: "robe", headgear: "hat", weapon: "staff", offhand: "orb", outfit: "#2f2f6a", trim: "#c9a24a", beard: "long", hair: "#e8e0d0" }, stats: { hp: 40, ac: 15, speed: 30 } },
  priest: { label: "Priest", body: "humanoid", allegiance: "npc", look: { armor: "robe", headgear: "circlet", weapon: "mace", offhand: "book", outfit: "#e8e0d0", trim: "#c9a24a" }, stats: { hp: 27, ac: 13, speed: 30 } },
  knight: { label: "Knight", body: "humanoid", allegiance: "ally", look: { armor: "plate", headgear: "helmet", weapon: "greatsword", offhand: "none", outfit: "#7a2a2a", trim: "#c9a24a", cloak: "#6a1f1f" }, stats: { hp: 52, ac: 18, speed: 30 } },
  elf_archer: { label: "Elf archer", body: "humanoid", allegiance: "neutral", look: { ears: "long", armor: "leather", weapon: "bow", offhand: "none", outfit: "#3f5f2f", hairStyle: "long", hair: "#d9b46a", cloak: "#3a4a2a" }, stats: { hp: 16, ac: 14, speed: 35 } },
  dwarf: { label: "Dwarf warrior", body: "humanoid", allegiance: "neutral", look: { armor: "chain", headgear: "helmet", weapon: "axe", offhand: "shield", beard: "braided", hair: "#a1302a", skin: "#e0ac8a" }, stats: { hp: 30, ac: 16, speed: 25 } },
  orc: { label: "Orc", body: "humanoid", allegiance: "enemy", look: { skin: "#6f8f4e", tusks: true, armor: "leather", weapon: "axe", offhand: "none", hairStyle: "mohawk", hair: "#1f1a17", expression: "angry" }, stats: { hp: 15, ac: 13, speed: 30 } },
  goblin: { label: "Goblin", body: "humanoid", size: "small", allegiance: "enemy", look: { skin: "#8fae6a", ears: "long", armor: "leather", weapon: "dagger", offhand: "none", hairStyle: "none", expression: "angry" }, stats: { hp: 7, ac: 15, speed: 30 } },
  tiefling: { label: "Tiefling", body: "humanoid", allegiance: "npc", look: { skin: "#b5544a", horns: "curled", eyes: "#c79a2a", armor: "cloth", weapon: "none", outfit: "#4a2a4a", hairStyle: "long", hair: "#1f1a17" }, stats: { hp: 22, ac: 12, speed: 30 } },
  noble: { label: "Noble", body: "humanoid", allegiance: "npc", look: { armor: "cloth", headgear: "circlet", weapon: "none", outfit: "#6a4a7a", trim: "#c9a24a", cloak: "#4a2a4a", expression: "smile" }, stats: { hp: 9, ac: 15, speed: 30 } },
  merchant: { label: "Merchant", body: "humanoid", allegiance: "npc", look: { armor: "cloth", headgear: "hat", weapon: "none", offhand: "book", outfit: "#8a6a2a", beard: "short", expression: "smile" }, stats: { hp: 4, ac: 10, speed: 30 } },
  skeleton: { label: "Skeleton", body: "skeleton", allegiance: "enemy", look: { armor: "chain", weapon: "sword", offhand: "shield", outfit: "#3a3a3a" }, stats: { hp: 13, ac: 13, speed: 30 } },
  zombie: { label: "Zombie", body: "humanoid", allegiance: "enemy", look: { skin: "#9aa4b0", eyes: "#b03030", armor: "cloth", outfit: "#5a4a3a", hairStyle: "short", hair: "#4a3222", weapon: "none", expression: "grim" }, stats: { hp: 22, ac: 8, speed: 20 } },
  wolf: { label: "Wolf", body: "beast", allegiance: "enemy", look: { beastType: "wolf", fur: "#6b6158" }, stats: { hp: 11, ac: 13, speed: 40 } },
  bear: { label: "Bear", body: "beast", size: "large", allegiance: "enemy", look: { beastType: "bear", fur: "#4a3a2a" }, stats: { hp: 34, ac: 11, speed: 40 } },
  tiger: { label: "Tiger", body: "beast", size: "large", allegiance: "enemy", look: { beastType: "cat", fur: "#c98a3a", pattern: "stripes" }, stats: { hp: 37, ac: 12, speed: 40 } },
  ape: { label: "Ape", body: "beast", allegiance: "enemy", look: { beastType: "ape", fur: "#3e3632" }, stats: { hp: 19, ac: 12, speed: 30 } },
  horse: { label: "Warhorse", body: "beast", size: "large", allegiance: "ally", look: { beastType: "horse", fur: "#7a4a2a" }, stats: { hp: 19, ac: 11, speed: 60 } },
  elk: { label: "Elk", body: "beast", size: "large", allegiance: "neutral", look: { beastType: "deer", fur: "#8a6a4a" }, stats: { hp: 11, ac: 10, speed: 50 } },
  giant_rat: { label: "Giant rat", body: "beast", size: "small", allegiance: "enemy", look: { beastType: "rat", fur: "#6b6158" }, stats: { hp: 7, ac: 12, speed: 30 } },
  young_dragon: { label: "Young dragon", body: "dragon", size: "large", allegiance: "enemy", look: { scales: "#a1302a", wings: "#6a1f1f", belly: "#d9b46a", hornColor: "#e8e0d0", eyes: "#c79a2a" }, stats: { hp: 178, ac: 18, speed: 40 } },
  bonded_dragon: { label: "Bonded dragon", body: "dragon", size: "medium", allegiance: "ally", look: { scales: "#2f4f8a", wings: "#1f2f5a", belly: "#c9c1a0", hornColor: "#e8e0d0", eyes: "#7fd6ff" }, stats: { hp: 60, ac: 16, speed: 30 } },
  giant_spider: { label: "Giant spider", body: "spider", size: "large", allegiance: "enemy", look: { body: "#2a2a2a", pattern: "spots", eyes: "#b03030" }, stats: { hp: 26, ac: 14, speed: 30 } },
  ooze: { label: "Ooze", body: "ooze", size: "large", allegiance: "enemy", look: { body: "#5aa84a" }, stats: { hp: 45, ac: 8, speed: 10 } },
  fire_elemental: { label: "Fire elemental", body: "elemental", size: "large", allegiance: "enemy", look: { element: "fire" }, stats: { hp: 102, ac: 13, speed: 50 } },
  mephit: { label: "Magma mephit", body: "elemental", size: "small", allegiance: "enemy", look: { element: "fire", eyes: "#ffd060" }, stats: { hp: 22, ac: 11, speed: 30 } },
  giant_eagle: { label: "Giant eagle", body: "bird", size: "large", allegiance: "ally", look: { feathers: "#6a4a2a", beak: "#e0a030" }, stats: { hp: 26, ac: 13, speed: 10 } },
  snake: { label: "Giant snake", body: "serpent", size: "large", allegiance: "enemy", look: { scales: "#2f6a3a", pattern: "stripes" }, stats: { hp: 22, ac: 12, speed: 30 } },
};

export const DEFAULT_LOOK = {
  skin: "#e0ac8a", hair: "#4a3222", hairStyle: "short", beard: "none", eyes: "#4a7bb7", ears: "round", horns: "none", tusks: false,
  headgear: "none", armor: "cloth", outfit: "#5a4a3a", trim: "#c9a24a", cloak: "", weapon: "sword", offhand: "none", expression: "neutral",
  bone: "#e3dccb", beastType: "wolf", fur: "#6b6158", pattern: "plain", scales: "#a1302a", wings: "#6a1f1f", belly: "#d9b46a",
  hornColor: "#e8e0d0", body: "#5aa84a", element: "fire", feathers: "#6a4a2a", beak: "#e0a030", bg: "#3b4a5c",
};
