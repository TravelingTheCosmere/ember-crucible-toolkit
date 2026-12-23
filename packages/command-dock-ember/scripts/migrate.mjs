import { LEGACY_MODULE_ID, MODULE_ID } from "./const.mjs";

function settingDocs(scope) {
  const storage = globalThis.game?.settings?.storage?.get?.(scope);
  if (!storage) return [];
  if (Array.isArray(storage)) return storage;
  if (Array.isArray(storage.contents)) return storage.contents;
  if (typeof storage[Symbol.iterator] === "function") return [...storage];
  return [];
}

function readLegacy(key) {
  const full = `${LEGACY_MODULE_ID}.${key}`;
  for (const scope of ["world", "client"]) {
    const doc = settingDocs(scope).find((entry) => entry?.key === full);
    if (!doc) continue;
    if (typeof doc.value !== "string") return doc.value;
    try {
      return JSON.parse(doc.value);
    } catch {
      return doc.value;
    }
  }
  return undefined;
}

export async function migrateImporterSetting() {
  if (!game.user?.isGM) return { migrated: false, reason: "gm-only" };
  try {
    if (game.settings.get(MODULE_ID, "migratedFromToolkit") === true) return { migrated: false, reason: "already" };
  } catch {
    return { migrated: false, reason: "missing" };
  }
  const value = readLegacy("importerEnabled");
  if (value !== undefined) await game.settings.set(MODULE_ID, "importerEnabled", value);
  await game.settings.set(MODULE_ID, "migratedFromToolkit", true);
  return { migrated: true };
}
