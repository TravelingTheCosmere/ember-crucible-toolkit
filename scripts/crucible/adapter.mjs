import {
  ABILITIES,
  DEFAULT_ACTION_MAX,
  GEAR_TYPES,
  PROFICIENCIES,
  SKILL_GROUPS,
  SKILLS
} from "./catalog.mjs";

function asArray(items) {
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if (Array.isArray(items.contents)) return items.contents;
  if (items instanceof Map) return [...items.values()];
  if (typeof items[Symbol.iterator] === "function") return [...items];
  if (typeof items === "object") return Object.values(items);
  return [];
}

/**
 * Normalize Crucible action tags from an Array, Set, string, or plain object.
 * Object tags keep keys whose value is true, plus string values. Nested
 * activation data is ignored here and read separately for cost chips.
 */
export function tagList(tags) {
  if (!tags) return [];
  if (typeof tags === "string") return tags ? [tags] : [];
  if (Array.isArray(tags)) return tags.flatMap((tag) => tagList(tag));
  if (tags instanceof Set || typeof tags[Symbol.iterator] === "function") {
    return [...tags].flatMap((tag) => tagList(tag));
  }
  if (typeof tags === "object") {
    const out = [];
    for (const [key, value] of Object.entries(tags)) {
      if (value === true) out.push(key);
      else if (typeof value === "string" && value) out.push(value);
    }
    return out;
  }
  return [];
}

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function abilityTotal(ability) {
  if (!ability || typeof ability !== "object") return num(ability);
  if (typeof ability.value === "number") return ability.value;
  return num(ability.start) + num(ability.base) + num(ability.increases) + num(ability.bonus);
}

export function resourcePool(resource, fallbackMax = 0) {
  const value = num(resource?.value);
  const max = resource?.max == null ? Math.max(fallbackMax, value) : num(resource.max, fallbackMax);
  return { value, max };
}

function trainingEntry(actor, id) {
  const live = actor?.skills?.[id] ?? actor?.system?.skills?.[id] ?? actor?.system?.training?.[id];
  if (live && typeof live === "object") return live;
  if (typeof live === "number") return { points: live };
  return { points: 0, rank: 0, score: 0 };
}

function rankFromPoints(points) {
  if (points >= 8) return 4;
  if (points >= 5) return 3;
  if (points >= 3) return 2;
  if (points >= 1) return 1;
  return 0;
}

function skillScore(actor, id, entry) {
  if (typeof entry.score === "number") return entry.score;
  const abilities = actor?.system?.abilities ?? {};
  const spec = PROFICIENCIES[id];
  const abilityBonus = spec
    ? Math.max(...spec.abilities.map((key) => abilityTotal(abilities[key])))
    : 0;
  const points = num(entry.points ?? entry.increases);
  const rankBonus = [0, 1, 2, 3, 4][rankFromPoints(points)] ?? 0;
  return abilityBonus + rankBonus + num(entry.enchantmentBonus);
}

function itemActions(item) {
  const actions = item?.system?.actions;
  if (!actions) return [];
  return asArray(actions).filter((action) => action && typeof action === "object");
}

function costLabel(action) {
  const cost = action?.cost ?? action?.tags?.activation ?? {};
  const parts = [];
  const ap = num(cost.action ?? cost.ap ?? action?.tags?.activation?.ap);
  const fp = num(cost.focus ?? cost.fp ?? action?.tags?.activation?.fp);
  if (ap) parts.push(`${ap}A`);
  if (fp) parts.push(fp === 1 ? "Focus" : `${fp}F`);
  if (num(cost.heroism)) parts.push("Heroism");
  if (isReaction(action)) parts.push("R");
  return parts.join(" ");
}

function isReaction(action) {
  const list = tagList(action?.tags ?? action?.tag);
  const cost = action?.cost ?? {};
  return list.includes("reaction") || num(cost.reaction) > 0 || action?.actionType === "reaction";
}

function summarizeItem(item) {
  return {
    id: item.id ?? item._id ?? "",
    uuid: item.uuid ?? "",
    name: item.name ?? "Unnamed",
    type: item.type ?? "loot",
    img: item.img ?? "",
    quantity: num(item.system?.quantity, 1),
    equipped: Boolean(item.system?.equipped),
    category: item.system?.category ?? "",
    spellcraft: item.system?.spellcraft ?? "",
    training: item.system?.training ?? "",
    actions: itemActions(item).map((action) => ({
      id: action.id ?? action._id ?? "",
      name: action.name ?? item.name,
      img: action.img ?? item.img ?? "",
      tags: tagList(action.tags ?? action.tag),
      cost: action.cost ?? {},
      reaction: isReaction(action),
      costLabel: costLabel(action)
    }))
  };
}

function conditionsOf(actor) {
  const statuses = actor?.statuses ?? actor?.system?.status;
  const effects = asArray(actor?.effects);
  const fromStatuses = asArray(statuses).map((id) => ({ id: String(id), name: String(id) }));
  const fromEffects = effects
    .filter((effect) => effect && !effect.disabled && (asArray(effect.statuses).length || effect.flags?.crucible))
    .map((effect) => ({
      id: effect.id ?? effect._id ?? effect.name,
      name: effect.name ?? "Effect",
      img: effect.img ?? ""
    }));
  const seen = new Set();
  const rows = [];
  for (const row of [...fromStatuses, ...fromEffects]) {
    const key = row.id || row.name;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(row);
  }
  return rows;
}

/**
 * Normalize a live Crucible actor or a plain actor data object into HUD-ready fields.
 * @param {object} actor
 */
export function adaptActor(actor) {
  if (!actor || typeof actor !== "object") {
    throw new Error("adaptActor requires an actor object");
  }
  const system = actor.system ?? {};
  const resources = system.resources ?? {};
  const abilities = {};
  for (const spec of ABILITIES) {
    abilities[spec.id] = {
      ...spec,
      value: abilityTotal(system.abilities?.[spec.id]),
      icon: `systems/crucible/ui/abilities/${spec.id}.webp`
    };
  }

  const skills = Object.values(PROFICIENCIES).map((spec) => {
    const entry = trainingEntry(actor, spec.id);
    const points = num(entry.points ?? entry.increases);
    return {
      ...spec,
      points,
      rank: num(entry.rank, rankFromPoints(points)),
      score: skillScore(actor, spec.id, entry),
      trained: points > 0 || num(entry.rank) > 0,
      attrShort: (spec.abilities ?? []).map((id) => id.slice(0, 3).toUpperCase()).join("/")
    };
  });

  const items = asArray(actor.items).map(summarizeItem);
  const attacks = items.filter((item) => item.type === "weapon" || item.actions.some((action) => tagList(action.tags).includes("attack")));
  const talents = items.filter((item) => item.type === "talent");
  const spells = items.filter((item) => item.type === "spell");
  const gear = items.filter((item) => GEAR_TYPES.includes(item.type));
  const reactions = items.flatMap((item) =>
    item.actions.filter((action) => action.reaction).map((action) => ({ ...action, itemId: item.id, itemName: item.name, img: item.img }))
  );
  const actions = items.flatMap((item) =>
    item.actions.filter((action) => !action.reaction).map((action) => ({ ...action, itemId: item.id, itemName: item.name, img: action.img || item.img }))
  );

  const health = resourcePool(resources.health);
  const wounds = resourcePool(resources.wounds, Math.ceil(1.5 * (health.max || health.value)));
  const morale = resourcePool(resources.morale);
  const madness = resourcePool(resources.madness, Math.ceil(1.5 * (morale.max || morale.value)));
  const focus = resourcePool(resources.focus);
  const action = resourcePool(resources.action, DEFAULT_ACTION_MAX);
  const heroism = resourcePool(resources.heroism, 3);
  const str = abilities.strength.value;
  const tou = abilities.toughness.value;
  const dex = abilities.dexterity.value;
  const intel = abilities.intellect.value;
  const wis = abilities.wisdom.value;
  const pre = abilities.presence.value;
  const physicalParts = ["armor", "dodge", "parry", "block"]
    .map((key) => system.defenses?.[key]?.total)
    .filter((value) => value != null);
  const defenses = {
    fortitude: num(system.defenses?.fortitude?.total, 8 + Math.max(str, wis)),
    reflex: num(system.defenses?.reflex?.total, 8 + Math.max(dex, intel)),
    willpower: num(system.defenses?.willpower?.total, 8 + Math.max(tou, pre)),
    physical: num(
      system.defenses?.physical?.total,
      physicalParts.length ? physicalParts.reduce((sum, value) => sum + num(value), 0) : num(system.defenses?.dodge?.total, 8 + dex)
    )
  };
  const woundThreshold = num(system.defenses?.wounds?.total, 12);
  const stride = num(system.movement?.stride ?? system.details?.ancestry?.movement?.stride, 30);
  const engagement = num(system.movement?.engagement ?? system.details?.engagement, 1);

  return {
    id: actor.id ?? actor._id ?? "",
    name: actor.name ?? "Unnamed Hero",
    type: actor.type ?? "hero",
    img: actor.img ?? "",
    level: num(system.advancement?.level, 1),
    ancestry: system.details?.ancestry?.name ?? "",
    background: system.details?.background?.name ?? "",
    abilities,
    skills,
    skillGroups: SKILL_GROUPS.map((group) => ({
      ...group,
      rows: skills.filter((skill) => skill.group === group.id)
    })),
    resources: {
      health,
      wounds,
      morale,
      madness,
      action,
      focus,
      heroism
    },
    defenses,
    woundThreshold,
    stride,
    engagement,
    conditions: conditionsOf(actor),
    attacks,
    talents,
    spells,
    actions,
    reactions,
    gear,
    items
  };
}

export function trainedSkills(snapshot) {
  return snapshot.skills.filter((skill) => skill.trained && SKILLS[skill.id]);
}
