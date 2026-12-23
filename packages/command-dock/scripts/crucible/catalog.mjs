/** Crucible 0.12.0 ability, skill, proficiency, and resource catalogs. */

export const ABILITIES = [
  { id: "strength", label: "Strength", abbr: "Str", group: "power" },
  { id: "dexterity", label: "Dexterity", abbr: "Dex", group: "speed" },
  { id: "toughness", label: "Toughness", abbr: "Tou", group: "resilience" },
  { id: "intellect", label: "Intellect", abbr: "Int", group: "speed" },
  { id: "wisdom", label: "Wisdom", abbr: "Wis", group: "power" },
  { id: "presence", label: "Presence", abbr: "Pre", group: "resilience" }
];

export const SKILLS = {
  athletics: { id: "athletics", label: "Athletics", group: "exp", abilities: ["strength", "dexterity"] },
  awareness: { id: "awareness", label: "Awareness", group: "exp", abilities: ["intellect", "wisdom"] },
  stealth: { id: "stealth", label: "Stealth", group: "exp", abilities: ["dexterity", "intellect"] },
  wilderness: { id: "wilderness", label: "Wilderness", group: "exp", abilities: ["toughness", "wisdom"] },
  arcana: { id: "arcana", label: "Arcana", group: "kno", abilities: ["presence", "intellect"] },
  medicine: { id: "medicine", label: "Medicine", group: "kno", abilities: ["wisdom", "intellect"] },
  science: { id: "science", label: "Science", group: "kno", abilities: ["intellect", "wisdom"] },
  society: { id: "society", label: "Society", group: "kno", abilities: ["wisdom", "presence"] },
  deception: { id: "deception", label: "Deception", group: "soc", abilities: ["intellect", "presence"] },
  diplomacy: { id: "diplomacy", label: "Diplomacy", group: "soc", abilities: ["wisdom", "presence"] },
  intimidation: { id: "intimidation", label: "Intimidation", group: "soc", abilities: ["presence", "toughness"] },
  performance: { id: "performance", label: "Performance", group: "soc", abilities: ["presence", "dexterity"] },
  alchemy: { id: "alchemy", label: "Alchemy", group: "trade", abilities: ["intellect", "toughness"] },
  cooking: { id: "cooking", label: "Cooking", group: "trade", abilities: ["wisdom", "toughness"] },
  enchanting: { id: "enchanting", label: "Enchanting", group: "trade", abilities: ["intellect", "presence"] },
  fletching: { id: "fletching", label: "Fletching", group: "trade", abilities: ["strength", "wisdom"] },
  jewelcraft: { id: "jewelcraft", label: "Jewelcraft", group: "trade", abilities: ["wisdom", "strength"] },
  glyphweaving: { id: "glyphweaving", label: "Glyphweaving", group: "trade", abilities: ["presence", "dexterity"] },
  smithing: { id: "smithing", label: "Smithing", group: "trade", abilities: ["strength", "intellect"] },
  tailoring: { id: "tailoring", label: "Tailoring", group: "trade", abilities: ["dexterity", "presence"] }
};

export const WEAPON_PROFICIENCIES = {
  talisman: { id: "talisman", label: "Talisman Weapons", group: "weapon", abilities: ["presence"] },
  heavy: { id: "heavy", label: "Heavy Weapons", group: "weapon", abilities: ["strength"] },
  light: { id: "light", label: "Light Weapons", group: "weapon", abilities: ["dexterity"] },
  mechanical: { id: "mechanical", label: "Mechanical Weapons", group: "weapon", abilities: ["dexterity"] },
  natural: { id: "natural", label: "Natural Weapons", group: "weapon", abilities: ["strength", "dexterity"] },
  projectile: { id: "projectile", label: "Projectile Weapons", group: "weapon", abilities: ["strength", "dexterity"] },
  shield: { id: "shield", label: "Shield Combat", group: "weapon", abilities: ["strength", "dexterity"] },
  unarmed: { id: "unarmed", label: "Unarmed Combat", group: "weapon", abilities: ["strength", "dexterity"] }
};

export const EQUIPMENT_PROFICIENCIES = {
  armor: { id: "armor", label: "Armored Combat", group: "equipment", abilities: ["strength", "toughness"] }
};

export const SPELLCRAFT_PROFICIENCIES = {
  physical: { id: "physical", label: "Kinematic Spellcraft", group: "spell", abilities: ["wisdom", "presence"] },
  elemental: { id: "elemental", label: "Elemental Spellcraft", group: "spell", abilities: ["wisdom", "intellect"] },
  spiritual: { id: "spiritual", label: "Spiritual Spellcraft", group: "spell", abilities: ["intellect", "presence"] }
};

export const PROFICIENCIES = {
  ...SKILLS,
  ...WEAPON_PROFICIENCIES,
  ...EQUIPMENT_PROFICIENCIES,
  ...SPELLCRAFT_PROFICIENCIES
};

export const SKILL_GROUPS = [
  { id: "exp", label: "Exploration" },
  { id: "kno", label: "Knowledge" },
  { id: "soc", label: "Social" },
  { id: "trade", label: "Trade" },
  { id: "weapon", label: "Weapons" },
  { id: "equipment", label: "Equipment" },
  { id: "spell", label: "Spellcraft" }
];

export const RESOURCES = [
  { id: "health", label: "Health" },
  { id: "wounds", label: "Wounds" },
  { id: "morale", label: "Morale" },
  { id: "madness", label: "Madness" },
  { id: "action", label: "Action Points" },
  { id: "focus", label: "Focus" },
  { id: "heroism", label: "Heroism" }
];

export const GEAR_TYPES = ["weapon", "armor", "accessory", "consumable", "tool", "loot", "schematic"];

export const ATTACK_RESULTS = {
  0: "miss",
  1: "dodge",
  2: "parry",
  3: "block",
  4: "armor",
  5: "resist",
  6: "glance",
  7: "hit"
};

export const DEFAULT_CRIT_THRESHOLD = 6;
export const DEFAULT_ACTION_MAX = 6;
