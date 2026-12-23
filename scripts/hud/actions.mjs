import { abilityBonusFromValue, abilityTotal, resolveLiveActionId } from "../crucible/adapter.mjs";
import { ensureStrikeTarget } from "./targets.mjs";

function warn(message) {
  globalThis.ui?.notifications?.warn?.(message);
}

export function abilityCheckBonus(actor, abilityId) {
  if (typeof actor?.getAbilityBonus === "function") {
    try {
      return Number(actor.getAbilityBonus(abilityId)) || 0;
    } catch {
      // Fall through to the Crucible half-value formula.
    }
  }
  const ability = actor?.system?.abilities?.[abilityId];
  const value = typeof ability?.value === "number" ? ability.value : ability;
  return abilityBonusFromValue(value);
}

const SAVE_ABILITIES = {
  fortitude: ["strength", "wisdom"],
  reflex: ["dexterity", "intellect"],
  willpower: ["toughness", "presence"]
};

export function saveCheckBonus(actor, defense) {
  const abilities = globalThis.CONFIG?.CRUCIBLE?.DEFENSES?.[defense]?.abilities ?? SAVE_ABILITIES[defense] ?? [];
  if (typeof actor?.getAbilityBonus === "function" && abilities.length) {
    try {
      return Number(actor.getAbilityBonus(abilities)) || 0;
    } catch {
      // Fall through to the local half-value average.
    }
  }
  if (!abilities.length) return 0;
  const total = abilities.reduce((sum, id) => sum + abilityTotal(actor?.system?.abilities?.[id]), 0);
  return Math.round(total / (abilities.length * 2));
}

export function saveCheckSpec(actor, defense) {
  const entry = actor?.system?.defenses?.[defense] ?? {};
  const dc = Number(entry.total);
  const bonus = saveCheckBonus(actor, defense) + (typeof entry.bonus === "number" ? entry.bonus : 0);
  return {
    bonus,
    dc: Number.isFinite(dc) ? dc : null
  };
}

function actorHasAction(actor, actionId) {
  const actions = actor?.actions;
  if (!actions || !actionId) return false;
  if (typeof actions.get === "function") return Boolean(actions.get(actionId));
  return Boolean(actions[actionId]);
}

export async function useActorAction(actor, actionId, options = {}) {
  if (!actor?.useAction || !actorHasAction(actor, actionId)) return false;
  try {
    await actor.useAction(actionId, options);
    return true;
  } catch (error) {
    warn(error?.message ?? String(error));
    return false;
  }
}

function firstItemActionId(item) {
  const actions = item?.system?.actions;
  if (!actions) return "";
  if (Array.isArray(actions)) return actions[0]?.id ?? "";
  if (typeof actions === "object") {
    const first = Object.values(actions)[0];
    return first?.id ?? "";
  }
  return "";
}

function isWeaponItem(item) {
  return item?.type === "weapon";
}

/**
 * Use a HUD item click: weapons strike, otherwise the live actor action.
 * Opens the item sheet only when no usable action is registered.
 */
export async function useHudItem(actor, item) {
  if (!actor || !item) return false;
  if (isWeaponItem(item)) {
    const strike = typeof actor.actions?.get === "function" ? actor.actions.get("strike") : actor.actions?.strike;
    if (strike?.usage && item.id) strike.usage.weaponChoice = item.id;
    const targeted = await ensureStrikeTarget();
    if (!targeted) return false;
    const used = await useActorAction(actor, "strike", { dialog: true });
    if (used) return true;
    warn(globalThis.game?.i18n?.localize?.("ECT.Dock.NoStrike") ?? "Strike is not available.");
    item.sheet?.render?.(true);
    return false;
  }

  const preferred = firstItemActionId(item);
  const actionId = resolveLiveActionId(actor, item, preferred);
  if (actionId) {
    const used = await useActorAction(actor, actionId, { dialog: true });
    if (used) return true;
  }
  item.sheet?.render?.(true);
  return false;
}
