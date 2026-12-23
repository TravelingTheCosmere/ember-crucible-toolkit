export function canApplyPortraitDrop(actor, user = globalThis.game?.user) {
  return Boolean(actor && (user?.isGM || actor.isOwner));
}

export async function applyPortraitDrop(actor, payload, user = globalThis.game?.user) {
  if (!canApplyPortraitDrop(actor, user)) return { ok: false, reason: "permission" };
  if (!payload) return { ok: false, reason: "empty" };

  if (payload.type === "Item" || payload.itemId || payload.uuid?.includes?.(".Item.")) {
    const item = payload.uuid && globalThis.fromUuid ? await globalThis.fromUuid(payload.uuid) : actor.items?.get?.(payload.itemId ?? payload.id);
    if (!item) return { ok: false, reason: "missing" };
    if (item.parent?.id !== actor.id && typeof item.toObject === "function") {
      await actor.createEmbeddedDocuments("Item", [item.toObject()]);
    }
    return { ok: true, kind: "item" };
  }

  if (payload.type === "ActiveEffect" || payload.effectId || payload.statusId) {
    const status = payload.statusId ?? payload.id;
    if (status && typeof actor.toggleStatusEffect === "function") {
      await actor.toggleStatusEffect(status, { active: true });
      return { ok: true, kind: "condition" };
    }
    if (payload.data || payload.effect) {
      await actor.createEmbeddedDocuments("ActiveEffect", [payload.data ?? payload.effect]);
      return { ok: true, kind: "effect" };
    }
  }
  return { ok: false, reason: "unsupported" };
}

export function durationLabel(effect) {
  const duration = effect?.duration ?? effect?.system?.duration;
  if (!duration || typeof duration !== "object") return typeof duration === "string" ? duration : "";
  if (typeof duration.label === "string" && duration.label) return duration.label;
  const remaining = duration.remaining ?? duration.rounds ?? duration.turns ?? duration.value;
  if (remaining == null || remaining === "") return "";
  const units = duration.units || (duration.rounds != null ? "rounds" : duration.turns != null ? "turns" : "");
  return units ? `${remaining} ${units}` : String(remaining);
}
