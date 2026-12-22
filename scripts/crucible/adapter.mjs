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
  if (typeof items[Symbol.iterator] === "function") return [...items];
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
  if (Array.isArray(actions)) return actions;
  if (typeof actions === "object") return Object.values(actions);
  return [];
}

function isReaction(action) {
  const tags = action?.tags ?? action?.tag ?? [];
  const list = Array.isArray(tags) ? tags : [tags];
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
      tags: action.tags ?? [],
      cost: action.cost ?? {},
      reaction: isReaction(action)
    }))
  };
}

function conditionsOf(actor) {
  const statuses = actor?.statuses ?? actor?.system?.status;
  const effects = asArray(actor?.effects);
  const fromStatuses = [];
  if (statuses && typeof statuses[Symbol.iterator] === "function") {
    for (const id of statuses) fromStatuses.push({ id: String(id), name: String(id) });
  } else if (Array.isArray(statuses)) {
    for (const id of statuses) fromStatuses.push({ id: String(id), name: String(id) });
  }
  const fromEffects = effects
    .filter((effect) => !effect.disabled && (effect.statuses?.size || effect.statuses?.length || effect.flags?.crucible))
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
      value: abilityTotal(system.abilities?.[spec.id])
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
      trained: points > 0 || num(entry.rank) > 0
    };
  });

  const items = asArray(actor.items).map(summarizeItem);
  const attacks = items.filter((item) => item.type === "weapon" || item.actions.some((a) => (a.tags ?? []).includes("attack")));
  const talents = items.filter((item) => item.type === "talent");
  const spells = items.filter((item) => item.type === "spell");
  const gear = items.filter((item) => GEAR_TYPES.includes(item.type));
  const reactions = items.flatMap((item) =>
    item.actions.filter((action) => action.reaction).map((action) => ({ ...action, itemId: item.id, itemName: item.name }))
  );
  const actions = items.flatMap((item) =>
    item.actions.filter((action) => !action.reaction).map((action) => ({ ...action, itemId: item.id, itemName: item.name, img: item.img }))
  );

  const health = resourcePool(resources.health);
  const wounds = resourcePool(resources.wounds, Math.ceil(1.5 * (health.max || health.value)));
  const focus = resourcePool(resources.focus);
  const action = resourcePool(resources.action, DEFAULT_ACTION_MAX);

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
      morale: resourcePool(resources.morale),
      madness: resourcePool(resources.madness),
      action,
      focus,
      heroism: resourcePool(resources.heroism)
    },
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
