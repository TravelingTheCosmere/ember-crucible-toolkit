function notify(message, level = "warn") {
  const notes = globalThis.ui?.notifications;
  if (level === "info") notes?.info?.(message);
  else notes?.warn?.(message);
}

function localize(key, fallback) {
  return globalThis.game?.i18n?.localize?.(key) ?? fallback;
}

function effectList(actor) {
  const effects = actor?.effects;
  if (!effects) return [];
  if (Array.isArray(effects)) return effects;
  if (Array.isArray(effects.contents)) return effects.contents;
  if (typeof effects[Symbol.iterator] === "function") return [...effects];
  return [];
}

function statusIds(effect) {
  const statuses = effect?.statuses;
  if (!statuses) return [];
  if (typeof statuses[Symbol.iterator] === "function") return [...statuses].map(String);
  if (Array.isArray(statuses)) return statuses.map(String);
  return [];
}

export function canToggleCondition(actor, user = globalThis.game?.user) {
  return Boolean(actor && (user?.isGM || actor.isOwner));
}

/**
 * Find the ActiveEffect behind a HUD condition chip.
 * Crucible action stances such as Defend use a fixed effect id and a separate status id.
 */
export function findConditionEffect(actor, { conditionId = "", effectId = "" } = {}) {
  const effects = effectList(actor);
  const wanted = [effectId, conditionId].filter(Boolean).map(String);
  return effects.find((effect) => wanted.includes(effect.id) || wanted.includes(effect._id))
    ?? effects.find((effect) => statusIds(effect).some((status) => wanted.includes(status)))
    ?? effects.find((effect) => wanted.some((id) => String(effect.name ?? "").toLowerCase() === id.toLowerCase()))
    ?? null;
}

async function effectStillPresent(actor, effect) {
  if (!effect) return false;
  const current = actor.effects?.get?.(effect.id) ?? findConditionEffect(actor, { effectId: effect.id, conditionId: effect.id });
  return Boolean(current) && current.disabled !== true;
}

export async function removeCondition(actor, ids, user = globalThis.game?.user) {
  const conditionId = typeof ids === "string" ? ids : ids?.conditionId ?? "";
  const effectId = typeof ids === "string" ? "" : ids?.effectId ?? "";
  if (!canToggleCondition(actor, user)) {
    notify(localize("ECT.Dock.CannotToggleCondition", "Only the GM or an owner can remove that condition."));
    return false;
  }
  if (!conditionId && !effectId) {
    notify(localize("ECT.Dock.ConditionRemoveFailed", "That condition could not be removed."));
    return false;
  }

  const effect = findConditionEffect(actor, { conditionId, effectId });
  if (effect && actor.effects?.get && !actor.effects.get(effect.id)) {
    return true;
  }
  try {
    if (effect?.delete) {
      await effect.delete();
    } else if (effect?.update) {
      await effect.update({ disabled: true });
    } else if (typeof actor.toggleStatusEffect === "function" && conditionId) {
      await actor.toggleStatusEffect(conditionId, { active: false });
    } else {
      notify(localize("ECT.Dock.ConditionRemoveFailed", "That condition could not be removed."));
      return false;
    }
  } catch (error) {
    notify(error?.message ?? String(error));
    return false;
  }

  if (effect && await effectStillPresent(actor, effect)) {
    notify(localize("ECT.Dock.ConditionRemoveFailed", "That condition could not be removed."));
    return false;
  }
  if (!effect && conditionId && actor.statuses?.has?.(conditionId)) {
    notify(localize("ECT.Dock.ConditionRemoveFailed", "That condition could not be removed."));
    return false;
  }

  notify(localize("ECT.Dock.ConditionRemoved", "Condition removed."), "info");
  return true;
}
