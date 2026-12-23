import { MODULE_ID } from "../const.mjs";
import { abilityBonusFromValue, abilityTotal } from "../crucible/adapter.mjs";
import { spellRecords } from "./catalog.mjs";

function asArray(items) {
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if (Array.isArray(items.contents)) return items.contents;
  if (typeof items[Symbol.iterator] === "function") return [...items];
  if (typeof items === "object") return Object.values(items);
  return [];
}

function mapKeys(collection) {
  if (!collection) return [];
  if (typeof collection.keys === "function") return [...collection.keys()];
  if (Array.isArray(collection)) return collection.map((entry) => entry?.id ?? entry).filter(Boolean);
  if (typeof collection === "object") return Object.keys(collection);
  return [];
}

function componentKind(item, records) {
  const mark = String(item?.system?.spellcraft || item?.system?.rune || "").trim();
  if (mark && records.runes[mark]) return { kind: "rune", id: mark };
  if (mark && records.gestures[mark]) return { kind: "gesture", id: mark };
  if (mark && records.inflections[mark]) return { kind: "inflection", id: mark };
  const name = String(item?.name || "");
  const keywords = item?.system?.keywords;
  const text = `${name} ${Array.isArray(keywords) ? keywords.join(" ") : keywords ?? ""}`;
  if (/gesture/i.test(text) && mark) return { kind: "gesture", id: mark };
  if (/inflection/i.test(text) && mark) return { kind: "inflection", id: mark };
  if (mark) return { kind: "rune", id: mark };
  return null;
}

export function isRunesmithItem(item) {
  if (!item) return false;
  const text = `${item.type ?? ""} ${item.name ?? ""} ${item.system?.category ?? ""}`;
  return /runesmith/i.test(text) || item.type === "rune" || Boolean(item.flags?.ember?.runesmith);
}

export function knownComponents(actor) {
  const records = {
    runes: spellRecords("runes"),
    gestures: spellRecords("gestures"),
    inflections: spellRecords("inflections")
  };
  const known = { runes: new Set(), gestures: new Set(), inflections: new Set(), runesmith: [] };
  const grimoire = actor?.grimoire ?? actor?.system?.grimoire ?? {};
  for (const id of mapKeys(grimoire.runes ?? grimoire.runeIds)) known.runes.add(id);
  for (const id of mapKeys(grimoire.gestures ?? grimoire.gestureIds)) known.gestures.add(id);
  for (const id of mapKeys(grimoire.inflections ?? grimoire.inflectionIds)) known.inflections.add(id);

  for (const item of asArray(actor?.items)) {
    const found = componentKind(item, records);
    if (!found) continue;
    if (found.kind === "rune") known.runes.add(found.id);
    if (found.kind === "gesture") known.gestures.add(found.id);
    if (found.kind === "inflection") known.inflections.add(found.id);
    if (isRunesmithItem(item) && found.kind === "rune") {
      known.runesmith.push({ id: found.id, itemId: item.id ?? item._id ?? "", name: item.name ?? found.id });
    }
  }
  return {
    runes: [...known.runes].filter((id) => records.runes[id]).map((id) => records.runes[id]),
    gestures: [...known.gestures].filter((id) => records.gestures[id]).map((id) => records.gestures[id]),
    inflections: [...known.inflections].filter((id) => records.inflections[id]).map((id) => records.inflections[id]),
    runesmith: known.runesmith
  };
}

export function spellId({ rune, gesture, inflection } = {}) {
  if (!rune || !gesture) return "";
  return ["spell", rune, gesture, inflection || "none"].join(".");
}

function abilityBonus(actor, abilityId) {
  if (!abilityId) return 0;
  if (typeof actor?.getAbilityBonus === "function") {
    try {
      return Number(actor.getAbilityBonus(abilityId)) || 0;
    } catch {
      // Fall through to the half-value formula.
    }
  }
  return abilityBonusFromValue(abilityTotal(actor?.system?.abilities?.[abilityId]));
}

function targetDefense(target, defense) {
  const total = Number(target?.system?.defenses?.[defense]?.total);
  return Number.isFinite(total) ? total : null;
}

export function previewSpell(actor, selection = {}, { target = null } = {}) {
  const records = {
    rune: spellRecords("runes")[selection.rune],
    gesture: spellRecords("gestures")[selection.gesture],
    inflection: selection.inflection ? spellRecords("inflections")[selection.inflection] : null
  };
  if (!records.rune || !records.gesture) {
    return { ready: false, id: "", name: "", cost: null, range: null, damage: null, dc: null };
  }

  const live = livePreview(actor, selection, target);
  if (live) return live;

  const cost = {
    action: (records.gesture.cost.action || 0) + (records.inflection?.cost.action || 0),
    focus: (records.gesture.cost.focus || 0) + (records.inflection?.cost.focus || 0),
    heroism: (records.gesture.cost.heroism || 0) + (records.inflection?.cost.heroism || 0)
  };
  let range = records.gesture.range.maximum || 0;
  if (records.inflection?.id === "reach" && range) range *= 2;
  const damageBase = records.gesture.damage.base || 0;
  const damageBonus = records.gesture.damage.bonus || 0;
  const defense = records.rune.restoration ? "wounds" : records.rune.defense;
  const attackBonus = abilityBonus(actor, records.rune.scaling) + abilityBonus(actor, records.gesture.scaling);
  return {
    ready: true,
    id: spellId(selection),
    name: [records.inflection?.id, records.rune.id, records.gesture.id].filter(Boolean).join(" "),
    img: records.rune.img,
    cost,
    range,
    damage: { base: damageBase, bonus: damageBonus, total: damageBase + damageBonus, type: records.rune.damageType },
    attackBonus,
    defense,
    dc: targetDefense(target, defense),
    scaling: [records.rune.scaling, records.gesture.scaling]
  };
}

function livePreview(actor, selection, target) {
  const Spell = globalThis.crucible?.api?.models?.CrucibleSpellAction
    ?? globalThis.game?.system?.api?.models?.CrucibleSpellAction;
  if (!Spell?.fromId || !actor) return null;
  try {
    const spell = Spell.fromId(spellId(selection), { actor });
    spell.prepare?.();
    const defense = spell.usage?.defenseType || spell.rune?.defense;
    return {
      ready: true,
      id: spell.id || spellId(selection),
      name: spell.name || spellId(selection),
      img: spell.img || spell.rune?.img || "",
      cost: {
        action: Number(spell.cost?.action) || 0,
        focus: Number(spell.cost?.focus) || 0,
        heroism: Number(spell.cost?.heroism) || 0
      },
      range: Number(spell.range?.maximum) || 0,
      damage: {
        base: Number(spell.damage?.base) || 0,
        bonus: Number(spell.damage?.bonus) || 0,
        total: (Number(spell.damage?.base) || 0) + (Number(spell.damage?.bonus) || 0),
        type: spell.damage?.type || ""
      },
      defense,
      dc: Number.isFinite(Number(spell.usage?.dc)) ? Number(spell.usage.dc) : targetDefense(target, defense),
      scaling: Array.isArray(spell.scaling) ? spell.scaling : []
    };
  } catch {
    return null;
  }
}

export function readFavorites(actor) {
  const stored = actor?.getFlag?.(MODULE_ID, "spellFavorites");
  return Array.isArray(stored) ? stored.filter((entry) => entry?.id) : [];
}

export async function saveFavorite(actor, selection) {
  if (!actor?.isOwner) return readFavorites(actor);
  const preview = previewSpell(actor, selection);
  if (!preview.ready) return readFavorites(actor);
  const next = readFavorites(actor).filter((entry) => entry.id !== preview.id);
  next.push({
    id: preview.id,
    rune: selection.rune,
    gesture: selection.gesture,
    inflection: selection.inflection || "",
    name: preview.name,
    img: preview.img
  });
  await actor.setFlag(MODULE_ID, "spellFavorites", next);
  return next;
}

export async function removeFavorite(actor, id) {
  if (!actor?.isOwner) return readFavorites(actor);
  const next = readFavorites(actor).filter((entry) => entry.id !== id);
  await actor.setFlag(MODULE_ID, "spellFavorites", next);
  return next;
}
