const I = (path) => `icons/${path}.webp`;
const S = (id) => `systems/crucible/icons/skills/${id}.jpg`;

export const CORE_SKILL_IDS = [
  "athletics", "awareness", "stealth", "wilderness",
  "arcana", "medicine", "science", "society",
  "deception", "diplomacy", "intimidation", "performance"
];

export const SKILL_ICONS = {
  athletics: S("athletics"),
  awareness: S("awareness"),
  stealth: S("stealth"),
  wilderness: S("wilderness"),
  arcana: S("arcana"),
  medicine: S("medicine"),
  science: S("science"),
  society: S("society"),
  deception: S("deception"),
  diplomacy: S("diplomacy"),
  intimidation: S("intimidation"),
  performance: S("performance"),
  alchemy: I("consumables/potions/flask-corked-blue-glow"),
  cooking: I("tools/cooking/pot-camping-iron-black"),
  enchanting: I("magic/symbols/runes-triangle-blue"),
  fletching: I("weapons/ammunition/arrows-fletching"),
  jewelcraft: I("commodities/gems/gem-faceted-teardrop-blue"),
  glyphweaving: I("magic/symbols/rune-sigil-black-pink"),
  smithing: I("skills/trades/smithing-anvil-silver-red"),
  tailoring: I("commodities/cloth/thread-spindle-white"),
  talisman: I("weapons/polearms/trident-fork-white"),
  heavy: I("skills/melee/weapons-crossed-poleaxes-white"),
  light: I("weapons/swords/sword-simple-white"),
  mechanical: I("weapons/crossbows/crossbow-white"),
  natural: "systems/crucible/icons/proficiencies/natural-weapon.webp",
  projectile: I("weapons/bows/shortbow-white"),
  shield: I("equipment/shield/buckler-wooden-boss-lightning"),
  unarmed: I("skills/melee/unarmed-punch-fist-white"),
  armor: "systems/crucible/icons/proficiencies/armor.webp",
  physical: I("magic/movement/pinwheel-turning-blue"),
  elemental: I("magic/symbols/elements-air-earth-fire-water"),
  spiritual: I("magic/light/projectile-halo-teal")
};

export const ATTRIBUTE_ICONS = {
  strength: "systems/crucible/ui/abilities/strength.webp",
  dexterity: "systems/crucible/ui/abilities/dexterity.webp",
  toughness: "systems/crucible/ui/abilities/toughness.webp",
  intellect: "systems/crucible/ui/abilities/intellect.webp",
  wisdom: "systems/crucible/ui/abilities/wisdom.webp",
  presence: "systems/crucible/ui/abilities/presence.webp"
};

export const DEFENSE_HEX = {
  fortitude: "systems/crucible/ui/elements/hex-fortitude.webp",
  reflex: "systems/crucible/ui/elements/hex-reflex.webp",
  willpower: "systems/crucible/ui/elements/hex-willpower.webp"
};

export const TAB_ICONS = {
  attributes: "systems/crucible/ui/tabs/attributes.webp",
  actions: "systems/crucible/ui/tabs/actions.webp",
  inventory: "systems/crucible/ui/tabs/inventory.webp",
  talents: "systems/crucible/ui/tabs/talents.webp",
  skills: "systems/crucible/ui/tabs/skills.webp",
  spells: "systems/crucible/ui/tabs/spells.webp",
  effects: "systems/crucible/ui/tabs/effects.webp"
};

export const HUD_TAB_ICONS = {
  attacks: "systems/crucible/ui/badges/physical.png",
  actions: "systems/crucible/ui/tabs/talents.webp",
  skills: "systems/crucible/ui/tabs/skills.webp",
  gear: "systems/crucible/ui/tabs/inventory.webp",
  extras: "systems/crucible/ui/tabs/effects.webp",
  party: "modules/ember/ui/icons/Token.webp"
};

export const UNKNOWN_SKILL_ICON = I("skills/trades/academics-merchant-scribe");

function w(alternatives) {
  const parts = alternatives.split("|").map((a) => (a.length <= 4 ? `${a}s?\\b` : a));
  return new RegExp(`\\b(?:${parts.join("|")})`, "i");
}

export const ITEM_KINDS = {
  weapon: {
    fallback: I("weapons/swords/scimitar-broad"),
    rules: [
      [w("unarmed|fist|punch"), I("skills/melee/unarmed-punch-fist")],
      [w("crossbow"), I("weapons/crossbows/crossbow-simple-brown")],
      [/shortbow|longbow|\bbows?\b/i, I("weapons/bows/shortbow-recurve-leather")],
      [w("dagger|knife|dirk|stiletto"), I("weapons/daggers/dagger-black")],
      [w("axe|hatchet"), I("weapons/axes/axe-battle")],
      [w("hammer|mallet"), I("weapons/hammers/hammer-war-spiked")],
      [w("mace"), I("weapons/maces/mace-round-steel")],
      [w("spear|lance|pike|javelin"), I("weapons/polearms/spear-flared-gray")],
      [w("staff|quarterstaff"), I("weapons/staves/staff-simple-hooked")],
      [w("shield|buckler"), I("equipment/shield/heater-steel-grey")],
      [w("scimitar|sword|blade"), I("weapons/swords/scimitar-worn-blue")]
    ]
  },
  armor: {
    fallback: I("equipment/chest/breastplate-cuirass-steel-grey"),
    rules: [
      [w("shield|buckler"), I("equipment/shield/heater-steel-grey")],
      [w("helm|helmet"), I("equipment/head/greathelm-banded-steel")],
      [w("leather|hide|padded|studded"), I("equipment/chest/breastplate-layered-leather-studded-brown")],
      [w("plate|mail|lamellar|breastplate"), I("equipment/chest/breastplate-banded-steel-grey")]
    ]
  },
  accessory: {
    fallback: I("equipment/finger/ring-band-engraved-lines-bronze"),
    rules: [
      [w("cloak|cape"), I("equipment/back/cloak-layered-grey")],
      [w("ring"), I("equipment/finger/ring-band-engraved-lines-bronze")]
    ]
  },
  consumable: {
    fallback: I("consumables/potions/potion-bottle-stopped-labeled-red"),
    rules: [
      [w("potion|vial|elixir|tonic|draught|flask|oil"), I("consumables/potions/potion-bottle-stopped-labeled-red")],
      [w("ration|food|meal|bread"), I("consumables/grains/bread-loaf-boule-tan")]
    ]
  },
  tool: {
    fallback: I("tools/hand/pickaxe-steel-grey"),
    rules: [
      [w("lockpick|picks"), I("tools/hand/lockpicks-steel-grey")],
      [w("rope|cord"), I("sundries/survival/rope-wrapped-brown")]
    ]
  },
  loot: {
    fallback: I("containers/bags/coinpouch-simple-leather-tan"),
    rules: [
      [w("coin|currency"), I("commodities/currency/coin-embossed-crown-gold")],
      [w("gem|diamond|ruby|emerald|sapphire"), I("commodities/gems/gem-faceted-diamond-blue")]
    ]
  },
  talent: { fallback: I("magic/symbols/star-rising-purple"), rules: [] },
  spell: { fallback: I("magic/symbols/runes-star-pentagon-blue"), rules: [] },
  schematic: { fallback: I("sundries/documents/paper-plain-white"), rules: [] }
};

export function allIconPaths() {
  const paths = new Set([...Object.values(SKILL_ICONS), ...Object.values(ATTRIBUTE_ICONS), UNKNOWN_SKILL_ICON]);
  for (const kind of Object.values(ITEM_KINDS)) {
    paths.add(kind.fallback);
    for (const [, path] of kind.rules) paths.add(path);
  }
  return [...paths].sort();
}
