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

function componentOn(worldKey, clientKey) {
  return getSetting(worldKey, true) !== false && getSetting(clientKey, true) !== false;
}

export function isDockComponentEnabled() {
  return componentOn(SETTINGS.componentDock, SETTINGS.clientDock);
}

export function isPartyPanelEnabled() {
  return isHudEnabled() && componentOn(SETTINGS.componentParty, SETTINGS.clientParty);
}

export function isMacroBarEnabled() {
  return isHudEnabled() && componentOn(SETTINGS.componentMacros, SETTINGS.clientMacros);
}

export function standaloneTrayActive() {
  return Boolean(globalThis.game?.modules?.get?.("ember-encounter-tray")?.active);
}

export function isTrayEnabled() {
  if (standaloneTrayActive()) return false;
  return componentOn(SETTINGS.componentTray, SETTINGS.clientTray);
}

export function isTrayVisible() {
  return getSetting(SETTINGS.trayVisible, true) !== false;
}

export async function setTrayVisible(visible) {
  const settings = globalThis.game?.settings;
  if (typeof settings?.set !== "function") return Boolean(visible);
  await settings.set(MODULE_ID, SETTINGS.trayVisible, Boolean(visible));
  return Boolean(visible);
}

export function macroKeysEnabled() {
  return getSetting(SETTINGS.macroKeys, false) === true;
}

export function isHoverEnabled() {
  return componentOn(SETTINGS.componentHover, SETTINGS.clientHover);
}

export function isDiceEnabled() {
  return componentOn(SETTINGS.componentDice, SETTINGS.clientDice);
}

export function richTooltipsEnabled() {
  return getSetting(SETTINGS.richTooltips, true) !== false;
}

export function dimUnaffordableEnabled() {
  return getSetting(SETTINGS.dimUnaffordable, true) !== false;
}

export function hoverLineEnabled() {
  return getSetting(SETTINGS.hoverLine, true) !== false;
}

export function hoverEnemiesWords() {
  return getSetting(SETTINGS.hoverEnemiesWords, true) !== false;
}

export function healthWordSetting() {
  return getSetting(SETTINGS.healthWords, "");
}

export function moraleWordSetting() {
  return getSetting(SETTINGS.moraleWords, "");
}

export function isHudEnabled() {
  return isWorldHudEnabled() && isClientHudEnabled() && isDockComponentEnabled();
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

const RETIRED_SETTINGS = ["spellcraftEnabled", "trayEnabled"];

export function ignoreRetiredSettings() {
  for (const key of RETIRED_SETTINGS) {
    try {
      game.settings.get(MODULE_ID, key);
    } catch {
      // Unregistered leftover settings must not break load.
    }
  }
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
    scope: "client",
    config: false,
    type: String,
    default: ""
  });
  game.settings.register(MODULE_ID, SETTINGS.pinnedLocked, {
    scope: "client",
    config: false,
    type: Boolean,
    default: false
  });
  game.settings.register(MODULE_ID, SETTINGS.migratedFromToolkit, {
    scope: "world",
    config: false,
    type: Boolean,
    default: false
  });

  const components = [
    [SETTINGS.componentDock, SETTINGS.clientDock, "ECT.Setting.Component.Dock", "ECT.Setting.Component.DockClient"],
    [SETTINGS.componentParty, SETTINGS.clientParty, "ECT.Setting.Component.Party", "ECT.Setting.Component.PartyClient"],
    [SETTINGS.componentTray, SETTINGS.clientTray, "ECT.Setting.Component.Tray", "ECT.Setting.Component.TrayClient"],
    [SETTINGS.componentMacros, SETTINGS.clientMacros, "ECT.Setting.Component.Macros", "ECT.Setting.Component.MacrosClient"],
    [SETTINGS.componentHover, SETTINGS.clientHover, "ECT.Setting.Component.Hover", "ECT.Setting.Component.HoverClient"],
    [SETTINGS.componentDice, SETTINGS.clientDice, "ECT.Setting.Component.Dice", "ECT.Setting.Component.DiceClient"]
  ];
  for (const [worldKey, clientKey, worldName, clientName] of components) {
    game.settings.register(MODULE_ID, worldKey, {
      name: worldName,
      hint: "ECT.Setting.Component.WorldHint",
      scope: "world",
      config: true,
      type: Boolean,
      default: true,
      onChange: () => onHudChange?.()
    });
    game.settings.register(MODULE_ID, clientKey, {
      name: clientName,
      hint: "ECT.Setting.Component.ClientHint",
      scope: "client",
      config: true,
      type: Boolean,
      default: true,
      onChange: () => onHudChange?.()
    });
  }

  game.settings.register(MODULE_ID, SETTINGS.trayVisible, {
    name: "ECT.Setting.TrayVisible.Name",
    hint: "ECT.Setting.TrayVisible.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => onHudChange?.()
  });
  game.settings.register(MODULE_ID, SETTINGS.macroKeys, {
    name: "ECT.Setting.MacroKeys.Name",
    hint: "ECT.Setting.MacroKeys.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: false
  });
  game.settings.register(MODULE_ID, SETTINGS.trayNoticeShown, {
    scope: "world",
    config: false,
    type: Boolean,
    default: false
  });
  game.settings.register(MODULE_ID, SETTINGS.richTooltips, {
    name: "ECT.Setting.RichTooltips.Name",
    hint: "ECT.Setting.RichTooltips.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => onHudChange?.()
  });
  game.settings.register(MODULE_ID, SETTINGS.dimUnaffordable, {
    name: "ECT.Setting.DimUnaffordable.Name",
    hint: "ECT.Setting.DimUnaffordable.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => onHudChange?.()
  });
  game.settings.register(MODULE_ID, SETTINGS.hoverLine, {
    name: "ECT.Setting.HoverLine.Name",
    hint: "ECT.Setting.HoverLine.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(MODULE_ID, SETTINGS.hoverEnemiesWords, {
    name: "ECT.Setting.HoverEnemies.Name",
    hint: "ECT.Setting.HoverEnemies.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(MODULE_ID, SETTINGS.healthWords, {
    name: "ECT.Setting.HealthWords.Name",
    hint: "ECT.Setting.HealthWords.Hint",
    scope: "world",
    config: true,
    type: String,
    default: ""
  });
  game.settings.register(MODULE_ID, SETTINGS.moraleWords, {
    name: "ECT.Setting.MoraleWords.Name",
    hint: "ECT.Setting.MoraleWords.Hint",
    scope: "world",
    config: true,
    type: String,
    default: ""
  });
}
