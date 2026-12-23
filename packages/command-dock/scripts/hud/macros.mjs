import { MODULE_ID } from "../const.mjs";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

export function macroFlagKey(userId) {
  return `macros.${userId}`;
}

export function readMacroBindings(actor, userId) {
  const stored = actor?.getFlag?.(MODULE_ID, macroFlagKey(userId));
  return Array.isArray(stored) ? stored : [];
}

export function resolveMacro(binding, macros = globalThis.game?.macros) {
  if (!binding) return null;
  try {
    if (binding.uuid && typeof globalThis.fromUuidSync === "function") {
      const doc = globalThis.fromUuidSync(binding.uuid);
      if (doc) return doc;
    }
  } catch {
    // A deleted macro UUID must not break the dock.
  }
  try {
    return macros?.get?.(binding.id) ?? null;
  } catch {
    return null;
  }
}

export function macroSlots(actor, userId, macros = globalThis.game?.macros) {
  const stored = readMacroBindings(actor, userId);
  return KEYS.map((key, index) => {
    const binding = stored[index] ?? null;
    const macro = resolveMacro(binding, macros);
    return {
      key,
      slot: index + 1,
      id: macro?.id ?? "",
      uuid: macro?.uuid ?? "",
      name: macro?.name ?? "",
      img: macro?.img ?? "",
      missing: Boolean(binding && !macro)
    };
  });
}

export async function writeMacroBinding(actor, userId, slot, binding) {
  if (!actor?.setFlag) return [];
  const stored = [...readMacroBindings(actor, userId)];
  stored[slot - 1] = binding;
  await actor.setFlag(MODULE_ID, macroFlagKey(userId), stored);
  return stored;
}

export async function clearMissingMacros(actor, userId, macros = globalThis.game?.macros) {
  if (!actor?.isOwner) return readMacroBindings(actor, userId);
  const stored = readMacroBindings(actor, userId);
  let changed = false;
  const next = stored.map((binding) => {
    if (!binding) return null;
    if (resolveMacro(binding, macros)) return binding;
    changed = true;
    return null;
  });
  if (changed) await actor.setFlag(MODULE_ID, macroFlagKey(userId), next);
  return next;
}
