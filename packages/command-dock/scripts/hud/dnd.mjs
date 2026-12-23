import { MODULE_ID } from "../const.mjs";
import { useActorAction, useHudItem } from "./actions.mjs";
import { resolveDockActor } from "./actor.mjs";

export function parseDragEventData(event) {
  const editor = globalThis.foundry?.applications?.ux?.TextEditor?.implementation
    ?? globalThis.foundry?.applications?.ux?.TextEditor
    ?? globalThis.CONFIG?.ux?.TextEditor;
  try {
    const data = editor?.getDragEventData?.(event);
    if (data && typeof data === "object" && Object.keys(data).length) return data;
  } catch {
    // Fall through to the text/plain payload.
  }
  try {
    const raw = event?.dataTransfer?.getData?.("text/plain") || event?.dataTransfer?.getData?.("application/json");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function normalizeDropPayload(data) {
  if (!data || typeof data !== "object") return null;
  const type = String(data.type ?? data.kind ?? "");
  const uuid = typeof data.uuid === "string" ? data.uuid : "";
  if (type === "Macro" || type === "macro" || uuid.includes(".Macro.")) {
    return { kind: "macro", id: data.id ?? data.macroId ?? "", uuid, fromSlot: data.fromSlot ?? null };
  }
  if (type === "emberwright.spell" || type === "Spell" || type === "spell" || data.spellId) {
    return {
      kind: "spell",
      spellId: data.spellId ?? data.id ?? "",
      actorId: data.actorId ?? "",
      name: typeof data.name === "string" ? data.name : "",
      img: typeof data.img === "string" ? data.img : ""
    };
  }
  if (type === "Skill" || type === "skill" || data.skill) {
    return { kind: "skill", skill: data.skill ?? data.id ?? "" };
  }
  if (type === "Action" || type === "action" || data.actionId) {
    return {
      kind: "action",
      actionId: data.actionId ?? data.id ?? "",
      itemId: data.itemId ?? "",
      uuid
    };
  }
  if (type === "Item" || type === "item" || data.itemId || uuid.includes(".Item.")) {
    return {
      kind: "item",
      id: data.itemId ?? data.id ?? "",
      uuid,
      itemType: data.itemType ?? data.data?.type ?? ""
    };
  }
  return null;
}

export function hudMacroCommand(payload) {
  return `game.modules.get(${JSON.stringify(MODULE_ID)})?.api?.executeHudDrop?.(${JSON.stringify(payload)});`;
}

function dropKey(payload) {
  return [payload.kind, payload.id, payload.uuid, payload.skill, payload.actionId, payload.itemId, payload.spellId].filter(Boolean).join(":");
}

async function documentFromPayload(payload) {
  if (payload.uuid && typeof globalThis.fromUuid === "function") {
    try {
      const doc = await globalThis.fromUuid(payload.uuid);
      if (doc) return doc;
    } catch {
      // Fall through to local collections.
    }
  }
  if (payload.kind === "macro") return globalThis.game?.macros?.get?.(payload.id) ?? null;
  const actor = resolveDockActor();
  if (payload.kind === "item") {
    return actor?.items?.get?.(payload.id)
      ?? globalThis.fromUuidSync?.(payload.uuid)
      ?? null;
  }
  return null;
}

export async function macroForPayload(payload) {
  if (!payload) return null;
  if (payload.kind === "macro") return documentFromPayload(payload);
  const key = dropKey(payload);
  const existing = globalThis.game?.macros?.find?.((macro) => macro.getFlag?.(MODULE_ID, "hudDrop") === key);
  if (existing) return existing;
  const actor = resolveDockActor();
  const item = payload.kind === "item" ? await documentFromPayload(payload) : null;
  const ew = payload.kind === "spell" ? globalThis.game?.modules?.get?.("emberwright") : null;
  const spellSummary = ew?.active ? ew.api?.getSpellSummary?.(actor, payload.spellId) : null;
  const name = item?.name
    ?? (payload.kind === "skill"
      ? payload.skill
      : payload.kind === "spell"
        ? (payload.name || spellSummary?.name || payload.spellId)
        : payload.actionId)
    ?? "HUD Macro";
  const img = item?.img
    ?? (payload.kind === "spell" ? (payload.img || spellSummary?.img || "icons/magic/air/air-smoke-casting.webp") : null)
    ?? "icons/svg/dice-target.svg";
  return globalThis.Macro?.create?.({
    name,
    type: "script",
    img,
    command: hudMacroCommand({ ...payload, actorId: actor?.id ?? "" }),
    flags: { [MODULE_ID]: { hudDrop: key, autoCreated: true } }
  }) ?? null;
}

export async function executeHudDrop(payload) {
  const data = normalizeDropPayload(payload) ?? payload;
  if (!data) return;
  const actor = (payload?.actorId && globalThis.game?.actors?.get?.(payload.actorId)) || resolveDockActor();
  if (data.kind === "macro") {
    const macro = await documentFromPayload(data);
    if (macro) await macro.execute();
    return;
  }
  if (!actor) return;
  if (data.kind === "skill") {
    await actor.rollSkill?.(data.skill, { dialog: true, chatMessage: true });
    return;
  }
  if (data.kind === "action") {
    if (data.actionId) {
      const used = await useActorAction(actor, data.actionId, { dialog: true });
      if (used) return;
    }
    const item = data.itemId ? actor.items?.get?.(data.itemId) : null;
    if (item) await useHudItem(actor, item);
    return;
  }
  if (data.kind === "item") {
    const item = actor.items?.get?.(data.id) ?? await documentFromPayload(data);
    if (item) await useHudItem(actor, item);
    return;
  }
  if (data.kind === "spell") {
    const ew = globalThis.game?.modules?.get?.("emberwright");
    if (ew?.active && typeof ew.api?.castSavedSpell === "function") {
      await ew.api.castSavedSpell(actor, data.spellId);
      return;
    }
    globalThis.ui?.notifications?.warn?.(
      globalThis.game?.i18n?.localize?.("ECT.Dock.ComposerMoved")
        ?? "Composed spells now live in the Ember Spellcraft Composer."
    );
  }
}

export function shortcutFromPayload(payload) {
  if (!payload) return null;
  if (payload.kind === "skill") return { kind: "skill", skill: payload.skill };
  if (payload.kind === "macro") return { kind: "macro", id: payload.id, uuid: payload.uuid };
  if (payload.kind === "action") return { kind: "action", actionId: payload.actionId, itemId: payload.itemId };
  if (payload.kind === "item") return { kind: "item", id: payload.id, uuid: payload.uuid };
  if (payload.kind === "spell") {
    return {
      kind: "spell",
      spellId: payload.spellId,
      actorId: payload.actorId,
      ...(payload.name ? { name: payload.name } : {}),
      ...(payload.img ? { img: payload.img } : {})
    };
  }
  return null;
}

