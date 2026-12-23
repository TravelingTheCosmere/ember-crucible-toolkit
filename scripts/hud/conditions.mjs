function notify(message) {
  globalThis.ui?.notifications?.warn?.(message);
}

function localize(key, fallback) {
  return globalThis.game?.i18n?.localize?.(key) ?? fallback;
}

export function canToggleCondition(actor, user = globalThis.game?.user) {
  return Boolean(actor && (user?.isGM || actor.isOwner));
}

export async function removeCondition(actor, conditionId, user = globalThis.game?.user) {
  if (!canToggleCondition(actor, user)) {
    notify(localize("ECT.Dock.CannotToggleCondition", "Only the GM or an owner can remove that condition."));
    return false;
  }
  if (!conditionId) {
    notify(localize("ECT.Dock.CannotToggleCondition", "Only the GM or an owner can remove that condition."));
    return false;
  }
  try {
    if (typeof actor.toggleStatusEffect === "function") {
      await actor.toggleStatusEffect(conditionId, { active: false });
      return true;
    }
    const effect = actor.effects?.get?.(conditionId)
      ?? [...(actor.effects ?? [])].find((entry) => entry.id === conditionId || entry.statuses?.has?.(conditionId));
    if (effect?.delete) {
      await effect.delete();
      return true;
    }
  } catch (error) {
    notify(error?.message ?? String(error));
    return false;
  }
  notify(localize("ECT.Dock.CannotToggleCondition", "Only the GM or an owner can remove that condition."));
  return false;
}
