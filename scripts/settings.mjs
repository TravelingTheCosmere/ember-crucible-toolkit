import { MODULE_ID, SETTINGS } from "./const.mjs";

function getSetting(key, fallback) {
  try {
    return game.settings.get(MODULE_ID, key);
  } catch {
    return fallback;
  }
}

export function isHudEnabled() {
  return getSetting(SETTINGS.hudEnabled, true) !== false;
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

export function dockFollowMode() {
  return getSetting(SETTINGS.dockFollow, "select");
}

export function dockPlacement() {
  return getSetting(SETTINGS.dockPlacement, "bottom");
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

  game.settings.register(MODULE_ID, SETTINGS.dockFollow, {
    name: "ECT.Setting.Follow.Name",
    hint: "ECT.Setting.Follow.Hint",
    scope: "client",
    config: true,
    type: String,
    default: "select",
    choices: {
      select: "ECT.Setting.Follow.Select",
      combat: "ECT.Setting.Follow.Combat",
      character: "ECT.Setting.Follow.Character"
    },
    onChange: () => onHudChange?.()
  });

  game.settings.register(MODULE_ID, SETTINGS.dockPlacement, {
    name: "ECT.Setting.Placement.Name",
    hint: "ECT.Setting.Placement.Hint",
    scope: "client",
    config: true,
    type: String,
    default: "bottom",
    choices: {
      bottom: "ECT.Setting.Placement.Bottom",
      left: "ECT.Setting.Placement.Left"
    },
    onChange: () => onHudChange?.()
  });
}
