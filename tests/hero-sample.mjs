/** Compact Crucible 0.12.0 hero used when archive fixtures are not present. */
export const SAMPLE_HERO = {
  name: "Sample Hero",
  type: "hero",
  img: "icons/svg/mystery-man.svg",
  system: {
    abilities: {
      strength: { base: 2, increases: 0, bonus: 0 },
      dexterity: { base: 3, increases: 0, bonus: 0 },
      toughness: { base: 2, increases: 0, bonus: 0 },
      intellect: { base: 0, increases: 0, bonus: 0 },
      wisdom: { base: 1, increases: 0, bonus: 0 },
      presence: { base: 1, increases: 0, bonus: 0 }
    },
    advancement: { level: 1, milestones: 0, talentNodes: [] },
    training: {},
    currency: 0,
    resources: {
      health: { value: 24 },
      wounds: { value: 0 },
      morale: { value: 18 },
      madness: { value: 0 },
      action: { value: 6 },
      focus: { value: 4 },
      heroism: { value: 0 }
    },
    details: {
      ancestry: { name: "Human", identifier: "human" },
      background: { name: "Wanderer", identifier: "wanderer" },
      biography: { public: "", private: "", pronouns: "" },
      knowledge: [],
      languages: ["common"]
    }
  },
  items: [
    {
      _id: "weapon0000000001",
      name: "Shortbow",
      type: "weapon",
      img: "icons/weapons/bows/shortbow-leather.webp",
      system: { quantity: 1, equipped: true, actions: [] },
      _stats: { compendiumSource: "Compendium.crucible.equipment.Item.shortbow00000000" }
    },
    {
      _id: "talent0000000001",
      name: "Rune: Earth",
      type: "talent",
      img: "icons/magic/earth/projectile-boulder-debris.webp",
      system: { spellcraft: "earth", training: "elemental", actions: [], keywords: [] },
      _stats: { compendiumSource: "Compendium.crucible.talent.Item.runeEarth0000000" }
    }
  ],
  flags: { core: {}, crucible: {}, ember: { culture: "sampleculture", path: "samplepath" } }
};
