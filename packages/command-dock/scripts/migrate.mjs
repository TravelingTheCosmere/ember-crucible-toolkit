import { LEGACY_MODULE_ID, MODULE_ID } from "./const.mjs";

const CORE_KEYS = [
  "hudEnabled",
  "hudClientEnabled",
  "hideHotbar",
  "dockScale",
  "dockFollow",
  "dockPlacement",
  "pinnedActorId",
  "pinnedLocked"
];

const ADDON_KEYS = ["extrasIcons", "extrasPlaceholders", "extrasHitMiss"];

function settingDocs(scope) {
  const storage = globalThis.game?.settings?.storage?.get?.(scope);
  if (!storage) return [];
  if (Array.isArray(storage)) return storage;
  if (Array.isArray(storage.contents)) return storage.contents;
  if (typeof storage[Symbol.iterator] === "function") return [...storage];
  return [];
}

function readLegacy(scope, key) {
  const full = `${LEGACY_MODULE_ID}.${key}`;
  const doc = settingDocs(scope).find((entry) => entry?.key === full || entry?.key === key && entry?.namespace === LEGACY_MODULE_ID);
  if (!doc) return undefined;
  const raw = doc.value;
  if (typeof raw !== "string") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

async function copySetting(moduleId, key, scope) {
  const value = readLegacy(scope, key);
  if (value === undefined) return false;
  try {
    await game.settings.set(moduleId, key, value);
    return true;
  } catch {
    return false;
  }
}

function flagValue(actor, key) {
  try {
    return actor.getFlag?.(LEGACY_MODULE_ID, key);
  } catch {
    return undefined;
  }
}

async function migrateActor(actor) {
  if (!actor?.setFlag) return;
  const userIds = new Set();
  const flags = actor.flags?.[LEGACY_MODULE_ID] ?? {};
  for (const key of Object.keys(flags)) {
    const match = key.match(/^(shortcuts|macros)\.(.+)$/);
    if (match) userIds.add(key);
  }
  for (const key of userIds) {
    const value = flagValue(actor, key) ?? flags[key];
    if (value === undefined) continue;
    const existing = actor.getFlag?.(MODULE_ID, key);
    if (existing !== undefined) continue;
    await actor.setFlag(MODULE_ID, key, value);
  }
}

export async function migrateFromToolkit() {
  if (!game.user?.isGM) return { migrated: false, reason: "gm-only" };
  try {
    if (game.settings.get(MODULE_ID, "migratedFromToolkit") === true) return { migrated: false, reason: "already" };
  } catch {
    return { migrated: false, reason: "core-missing" };
  }

  for (const key of CORE_KEYS) {
    const scope = key === "hudEnabled" ? "world" : "client";
    await copySetting(MODULE_ID, key, scope);
    if (scope === "client") await copySetting(MODULE_ID, key, "world");
  }
  for (const key of ADDON_KEYS) await copySetting(MODULE_ID, key, "world");

  const actors = game.actors?.contents ?? game.actors ?? [];
  for (const actor of actors) await migrateActor(actor);

  await game.settings.set(MODULE_ID, "migratedFromToolkit", true);
  return { migrated: true };
}
