import { isStackableItem } from "../crucible/adapter.mjs";

function notify(message) {
  globalThis.ui?.notifications?.warn?.(message);
}

function localize(key, fallback) {
  return globalThis.game?.i18n?.localize?.(key) ?? fallback;
}

/**
 * Return the field the gear stepper should change, or null when the item has no meaningful count.
 * Stackable gear uses quantity. Consumables with a uses pool use remaining uses.
 * Tools and kits only step when they are stackable or carry a uses pool.
 */
export function adjustableCount(item) {
  if (!item?.system) return null;
  const uses = item.system.uses;
  const usesMax = Number(uses?.max);
  if (item.type === "consumable" && Number.isFinite(usesMax) && usesMax > 1) {
    return {
      field: "system.uses.value",
      value: Number(uses.value) || 0,
      min: 0,
      max: usesMax
    };
  }
  if (isStackableItem(item) || (item.type === "tool" && Number(item.system.quantity) > 1)) {
    return {
      field: "system.quantity",
      value: Number(item.system.quantity) || 0,
      min: 0,
      max: null
    };
  }
  if (item.type === "tool" && Number.isFinite(usesMax) && usesMax > 0) {
    return {
      field: "system.uses.value",
      value: Number(uses.value) || 0,
      min: 0,
      max: usesMax
    };
  }
  return null;
}

export async function adjustItemCount(actor, item, delta) {
  if (!actor?.isOwner || !item) {
    notify(localize("ECT.Dock.CannotAdjust", "That item count cannot be changed."));
    return false;
  }
  const count = adjustableCount(item);
  if (!count) {
    notify(localize("ECT.Dock.NoQuantity", "That item has no quantity to change."));
    return false;
  }
  const next = Math.max(count.min, count.max == null ? count.value + delta : Math.min(count.max, count.value + delta));
  try {
    await item.update({ [count.field]: next });
    return true;
  } catch (error) {
    notify(error?.message ?? String(error));
    return false;
  }
}
