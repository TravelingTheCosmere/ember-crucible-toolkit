import { MODULE_ID, SETTINGS } from "./const.mjs";

function getSetting(key, fallback) {
  try {
    return game.settings.get(MODULE_ID, key);
  } catch {
    return fallback;
  }
}

export function isWorldHudEnabled() {
  return getSetting(SETTINGS.hudEnabled, true) !== false;
}

export function isClientHudEnabled() {
  return getSetting(SETTINGS.hudClientEnabled, true) !== false;
}

export function isHudEnabled() {
  return isWorldHudEnabled() && isClientHudEnabled();
}

export function hideHotbar() {
  return getSetting(SETTINGS.hideHotbar, true) !== false;
}

export function dockScale() {
  const value = Number(getSetting(SETTINGS.dockScale, 1));
  if (!Number.isFinite(value)) return 1;
  return Math.min(1.5, Math.max(0.75, value));
}

export function isExtrasIconsEnabled() {
  return getSetting(SETTINGS.extrasIcons, true) !== false;
}

export function isExtrasPlaceholdersEnabled() {
  return getSetting(SETTINGS.extrasPlaceholders, true) !== false;
}

export function isHitMissEnabled() {
  return getSetting(SETTINGS.extrasHitMiss, true) !== false;
}

export function isImporterEnabled() {
  return getSetting(SETTINGS.importerEnabled, true) !== false;
}

export function isSpellcraftEnabled() {
  return getSetting(SETTINGS.spellcraftEnabled, true) !== false;
}

export function isTrayEnabled() {
  return getSetting(SETTINGS.trayEnabled, true) !== false;
}

export function dockFollowMode() {
  return getSetting(SETTINGS.dockFollow, "select");
}

export function normalizeDockPlacement(value) {
  const raw = String(value ?? "").trim();
  if (raw === "bottomCenter" || raw === "bottom-center") return "bottomCenter";
  if (raw === "leftEdge" || raw === "left" || raw === "left-edge") return "leftEdge";
  return "bottomLeft";
}

export function dockPlacement() {
  return normalizeDockPlacement(getSetting(SETTINGS.dockPlacement, "bottomLeft"));
}

export function storedPinnedActorId() {
  return getSetting(SETTINGS.pinnedActorId, "") || "";
}

export function storedPinnedLocked() {
  return getSetting(SETTINGS.pinnedLocked, false) === true;
}

export function registerSettings({ onHudChange, onChatChange } = {}) {
  game.settings.register(MODULE_ID, SETTINGS.hudEnabled, {
    name: "ECT.Setting.Hud.Name",
    hint: "ECT.Setting.Hud.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => onHudChange?.()
  });

  game.settings.register(MODULE_ID, SETTINGS.hudClientEnabled, {
    name: "ECT.Setting.HudClient.Name",
    hint: "ECT.Setting.HudClient.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => onHudChange?.()
  });

  game.settings.register(MODULE_ID, SETTINGS.extrasIcons, {
    name: "ECT.Setting.Icons.Name",
    hint: "ECT.Setting.Icons.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    requiresReload: true
  });

  game.settings.register(MODULE_ID, SETTINGS.extrasPlaceholders, {
    name: "ECT.Setting.Placeholders.Name",
    hint: "ECT.Setting.Placeholders.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    requiresReload: true
  });

  game.settings.register(MODULE_ID, SETTINGS.extrasHitMiss, {
    name: "ECT.Setting.HitMiss.Name",
    hint: "ECT.Setting.HitMiss.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => onChatChange?.()
  });

  game.settings.register(MODULE_ID, SETTINGS.importerEnabled, {
    name: "ECT.Setting.Importer.Name",
    hint: "ECT.Setting.Importer.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, SETTINGS.spellcraftEnabled, {
    name: "ECT.Setting.Spellcraft.Name",
    hint: "ECT.Setting.Spellcraft.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, SETTINGS.trayEnabled, {
    name: "ECT.Setting.Tray.Name",
    hint: "ECT.Setting.Tray.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => onHudChange?.()
  });

  game.settings.register(MODULE_ID, SETTINGS.dockFollow, {
    name: "ECT.Setting.Follow.Name",
    hint: "ECT.Setting.Follow.Hint",
    scope: "client",
    config: true,
    type: String,
    default: "select",
    choices: {
      select: "ECT.Setting.Follow.Select",
      character: "ECT.Setting.Follow.Character",
      combat: "ECT.Setting.Follow.Combat",
      selectOnly: "ECT.Setting.Follow.SelectOnly"
    },
    onChange: () => onHudChange?.()
  });

  game.settings.register(MODULE_ID, SETTINGS.dockPlacement, {
    name: "ECT.Setting.Placement.Name",
    hint: "ECT.Setting.Placement.Hint",
    scope: "client",
    config: true,
    type: String,
    default: "bottomLeft",
    choices: {
      bottomLeft: "ECT.Setting.Placement.BottomLeft",
      bottomCenter: "ECT.Setting.Placement.BottomCenter",
      leftEdge: "ECT.Setting.Placement.LeftEdge"
    },
    onChange: () => onHudChange?.()
  });

  game.settings.register(MODULE_ID, SETTINGS.hideHotbar, {
    name: "ECT.Setting.HideHotbar.Name",
    hint: "ECT.Setting.HideHotbar.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => onHudChange?.()
  });

  game.settings.register(MODULE_ID, SETTINGS.dockScale, {
    name: "ECT.Setting.Scale.Name",
    hint: "ECT.Setting.Scale.Hint",
    scope: "client",
    config: true,
    type: Number,
    default: 1,
    range: { min: 0.75, max: 1.5, step: 0.05 },
    onChange: () => onHudChange?.()
  });

  game.settings.register(MODULE_ID, SETTINGS.pinnedActorId, {
    name: "ECT.Setting.PinnedActor.Name",
    hint: "ECT.Setting.PinnedActor.Hint",
    scope: "client",
    config: false,
    type: String,
    default: ""
  });

  game.settings.register(MODULE_ID, SETTINGS.pinnedLocked, {
    name: "ECT.Setting.PinnedLocked.Name",
    hint: "ECT.Setting.PinnedLocked.Hint",
    scope: "client",
    config: false,
    type: Boolean,
    default: false
  });
}
