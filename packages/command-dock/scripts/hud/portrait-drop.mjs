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

function normalizeDurationText(text) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed || /^none$/i.test(trimmed)) return "";
  if (/\bago\b/i.test(trimmed)) return "Expired";
  if (/^0\s+rounds?$/i.test(trimmed)) return "This Round";
  if (/^0\s+turns?$/i.test(trimmed)) return "This Turn";
  return trimmed;
}

function formatUnit(count, rawUnit) {
  const key = String(rawUnit ?? "").trim().toLowerCase();
  if (!key) return String(count);
  if (key === "round" || key === "rounds") return count === 1 ? "1 Round" : `${count} Rounds`;
  if (key === "turn" || key === "turns") return count === 1 ? "1 Turn" : `${count} Turns`;
  if (key === "second" || key === "seconds") return count === 1 ? "1 Second" : `${count} Seconds`;
  if (key === "minute" || key === "minutes") return count === 1 ? "1 Minute" : `${count} Minutes`;
  if (key === "hour" || key === "hours") return count === 1 ? "1 Hour" : `${count} Hours`;
  return `${count} ${rawUnit}`;
}

export function durationLabel(effect) {
  const duration = effect?.duration ?? effect?.system?.duration;
  if (!duration || typeof duration !== "object") {
    return typeof duration === "string" ? normalizeDurationText(duration) : "";
  }

  const rawValue = duration.remaining ?? duration.rounds ?? duration.turns ?? duration.value;
  if (rawValue != null && rawValue !== "") {
    const numeric = Number(rawValue);
    if (Number.isFinite(numeric)) {
      const units = duration.units || (duration.rounds != null ? "rounds" : duration.turns != null ? "turns" : "");
      const unitKey = String(units).trim().toLowerCase();
      if (numeric < 0) return "Expired";
      if (numeric === 0) {
        if (unitKey === "turn" || unitKey === "turns") return "This Turn";
        return "This Round";
      }
      return formatUnit(numeric, units);
    }
  }

  if (typeof duration.label === "string" && duration.label) {
    return normalizeDurationText(duration.label);
  }
  return "";
}
