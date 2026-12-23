/** Fallback Crucible 0.12.0 spellcraft mechanics. Live CONFIG replaces these at runtime. */
export const FALLBACK_RUNES = {
  control: { id: "control", img: "icons/magic/control/hypnosis-mesmerism-eye.webp", resource: "morale", damageType: "psychic", defense: "willpower", scaling: "wisdom", training: "physical", restoration: false },
  death: { id: "death", img: "icons/magic/unholy/hand-claw-fire-blue.webp", resource: "health", damageType: "corruption", defense: "fortitude", scaling: "presence", training: "physical", restoration: false },
  earth: { id: "earth", img: "icons/magic/earth/projectile-boulder-debris.webp", resource: "health", damageType: "acid", defense: "reflex", scaling: "wisdom", training: "elemental", restoration: false },
  flame: { id: "flame", img: "icons/magic/fire/barrier-wall-flame-ring-yellow.webp", resource: "health", damageType: "fire", defense: "reflex", scaling: "intellect", training: "elemental", restoration: false },
  frost: { id: "frost", img: "icons/magic/water/snowflake-ice-snow-white.webp", resource: "health", damageType: "cold", defense: "fortitude", scaling: "wisdom", training: "elemental", restoration: false },
  illumination: { id: "illumination", img: "icons/magic/light/projectile-beam-yellow.webp", resource: "health", damageType: "radiant", defense: "reflex", scaling: "presence", training: "spiritual", restoration: false },
  illusion: { id: "illusion", img: "icons/magic/light/projectile-smoke-blue-white.webp", resource: "morale", damageType: "psychic", defense: "willpower", scaling: "intellect", training: "spiritual", restoration: false },
  kinesis: { id: "kinesis", img: "icons/magic/movement/pinwheel-turning-blue.webp", resource: "health", damageType: "physical", defense: "physical", scaling: "presence", training: "physical", restoration: false },
  life: { id: "life", img: "icons/magic/life/heart-shadow-red.webp", resource: "health", damageType: "poison", defense: "fortitude", scaling: "wisdom", training: "physical", restoration: true },
  oblivion: { id: "oblivion", img: "icons/magic/unholy/barrier-shield-glowing-pink.webp", resource: "morale", damageType: "void", defense: "willpower", scaling: "intellect", training: "spiritual", restoration: false },
  soul: { id: "soul", img: "icons/magic/light/projectile-halo-teal.webp", resource: "morale", damageType: "void", defense: "willpower", scaling: "presence", training: "spiritual", restoration: true },
  storm: { id: "storm", img: "icons/magic/lightning/bolt-strike-blue.webp", resource: "health", damageType: "electricity", defense: "reflex", scaling: "intellect", training: "elemental", restoration: false }
};

export const FALLBACK_GESTURES = {
  arrow: { id: "arrow", cost: { action: 3, focus: 1, heroism: 0 }, damage: { base: 8, bonus: 0 }, range: { maximum: 60 }, scaling: "intellect", target: "single" },
  aspect: { id: "aspect", cost: { action: 2, focus: 1, heroism: 0 }, damage: { base: 0, bonus: 0 }, range: { maximum: 0 }, scaling: "presence", target: "self" },
  aura: { id: "aura", cost: { action: 5, focus: 1, heroism: 0 }, damage: { base: 6, bonus: 0 }, range: { maximum: 0 }, scaling: "presence", target: "aura" },
  blast: { id: "blast", cost: { action: 5, focus: 2, heroism: 0 }, damage: { base: 8, bonus: 0 }, range: { maximum: 60 }, scaling: "intellect", target: "blast" },
  cone: { id: "cone", cost: { action: 5, focus: 2, heroism: 0 }, damage: { base: 8, bonus: 0 }, range: { maximum: 30 }, scaling: "intellect", target: "cone" },
  conjure: { id: "conjure", cost: { action: 4, focus: 1, heroism: 0 }, damage: { base: 0, bonus: 0 }, range: { maximum: 30 }, scaling: "wisdom", target: "summon" },
  create: { id: "create", cost: { action: 4, focus: 1, heroism: 0 }, damage: { base: 0, bonus: 0 }, range: { maximum: 10 }, scaling: "wisdom", target: "summon" },
  fan: { id: "fan", cost: { action: 3, focus: 1, heroism: 0 }, damage: { base: 6, bonus: 0 }, range: { maximum: 6 }, scaling: "intellect", target: "fan" },
  influence: { id: "influence", cost: { action: 3, focus: 1, heroism: 0 }, damage: { base: 10, bonus: 0 }, range: { maximum: 1 }, scaling: "presence", target: "single" },
  pulse: { id: "pulse", cost: { action: 4, focus: 1, heroism: 0 }, damage: { base: 8, bonus: 0 }, range: { maximum: 0 }, scaling: "presence", target: "pulse" },
  ray: { id: "ray", cost: { action: 4, focus: 1, heroism: 0 }, damage: { base: 6, bonus: 0 }, range: { maximum: 30 }, scaling: "wisdom", target: "ray" },
  sense: { id: "sense", cost: { action: 3, focus: 1, heroism: 0 }, damage: { base: 0, bonus: 0 }, range: { maximum: 0 }, scaling: "presence", target: "aura" },
  step: { id: "step", cost: { action: 1, focus: 1, heroism: 0 }, damage: { base: 2, bonus: 0 }, range: { maximum: 20 }, scaling: "dexterity", target: "movement" },
  strike: { id: "strike", cost: { action: 0, focus: 1, heroism: 0 }, damage: { base: 0, bonus: 0 }, range: { maximum: 0 }, scaling: "strength", target: "single" },
  surge: { id: "surge", cost: { action: 5, focus: 2, heroism: 0 }, damage: { base: 8, bonus: 0 }, range: { maximum: 15 }, scaling: "wisdom", target: "ray" },
  touch: { id: "touch", cost: { action: 2, focus: 1, heroism: 0 }, damage: { base: 4, bonus: 0 }, range: { maximum: 1 }, scaling: "presence", target: "single" },
  ward: { id: "ward", cost: { action: 2, focus: 1, heroism: 0 }, damage: { base: 6, bonus: 0 }, range: { maximum: 0 }, scaling: "toughness", target: "self" }
};

export const FALLBACK_INFLECTIONS = {
  compose: { id: "compose", cost: { action: 1, focus: -1, heroism: 0 } },
  determine: { id: "determine", cost: { action: 0, focus: 1, heroism: 0 } },
  eluding: { id: "eluding", cost: { action: 0, focus: 1, heroism: 0 } },
  extend: { id: "extend", cost: { action: 1, focus: 1, heroism: 0 } },
  negate: { id: "negate", cost: { action: 0, focus: 0, heroism: 0 } },
  pull: { id: "pull", cost: { action: 0, focus: 1, heroism: 0 } },
  push: { id: "push", cost: { action: 0, focus: 1, heroism: 0 } },
  quicken: { id: "quicken", cost: { action: -1, focus: 1, heroism: 0 } },
  reach: { id: "reach", cost: { action: 1, focus: 1, heroism: 0 } },
  react: { id: "react", cost: { action: 0, focus: 2, heroism: 0 } },
  reshape: { id: "reshape", cost: { action: 0, focus: 1, heroism: 0 } }
};

function liveRecords(kind) {
  return globalThis.CONFIG?.CRUCIBLE?.SPELL?.[kind.toUpperCase()]
    ?? globalThis.crucible?.api?.CONST?.SPELL?.[kind.toUpperCase()]
    ?? null;
}

function normalizeCost(cost = {}) {
  return {
    action: Number(cost.action) || 0,
    focus: Number(cost.focus) || 0,
    heroism: Number(cost.heroism) || 0
  };
}

export function spellRecords(kind) {
  const live = liveRecords(kind);
  const fallback = kind === "runes" ? FALLBACK_RUNES : kind === "gestures" ? FALLBACK_GESTURES : FALLBACK_INFLECTIONS;
  const source = live && typeof live === "object" ? live : fallback;
  const out = {};
  for (const [id, entry] of Object.entries(source)) {
    if (!entry || typeof entry !== "object") continue;
    out[id] = {
      ...fallback[id],
      ...entry,
      id: entry.id || id,
      img: entry.img || fallback[id]?.img || "",
      cost: normalizeCost(entry.cost ?? fallback[id]?.cost),
      damage: {
        base: Number(entry.damage?.base ?? fallback[id]?.damage?.base) || 0,
        bonus: Number(entry.damage?.bonus ?? fallback[id]?.damage?.bonus) || 0
      },
      range: {
        maximum: Number(entry.range?.maximum ?? fallback[id]?.range?.maximum) || 0
      }
    };
  }
  return out;
}
