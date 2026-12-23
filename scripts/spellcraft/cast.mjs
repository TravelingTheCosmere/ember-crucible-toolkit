import { spellId } from "./compose.mjs";

function warn(message) {
  globalThis.ui?.notifications?.warn?.(message);
}

export async function castComposedSpell(actor, selection, options = {}) {
  if (!actor) return false;
  const id = selection.id || spellId(selection);
  if (!id) return false;
  const Spell = globalThis.crucible?.api?.models?.CrucibleSpellAction
    ?? globalThis.game?.system?.api?.models?.CrucibleSpellAction;
  try {
    if (Spell?.fromId) {
      const spell = Spell.fromId(id, { actor });
      await spell.use({ dialog: options.dialog !== false });
      return true;
    }
    if (typeof actor.useAction === "function") {
      await actor.useAction(id, { dialog: options.dialog !== false });
      return true;
    }
  } catch (error) {
    warn(error?.message ?? String(error));
    return false;
  }
  warn(globalThis.game?.i18n?.localize?.("ECT.Spellcraft.NoCast") ?? "Spellcasting is not available.");
  return false;
}
