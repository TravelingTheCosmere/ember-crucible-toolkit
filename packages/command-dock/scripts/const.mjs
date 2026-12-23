export const MODULE_ID = "command-dock";
export const LEGACY_MODULE_ID = "ember-crucible-toolkit";
export const SYSTEM_ID = "crucible";
export const TEMPLATE_ROOT = `modules/${MODULE_ID}/templates`;
export const TRAY_TEMPLATE = `${TEMPLATE_ROOT}/tray/tray.hbs`;
export const TOOLKIT_ID = MODULE_ID;
export const STANDALONE_TRAY_ID = "ember-encounter-tray";
export const FLAGS = {
  groupPrompt: "groupPrompt"
};

export const SETTINGS = {
  hudEnabled: "hudEnabled",
  hudClientEnabled: "hudClientEnabled",
  hideHotbar: "hideHotbar",
  dockScale: "dockScale",
  extrasIcons: "extrasIcons",
  extrasPlaceholders: "extrasPlaceholders",
  extrasHitMiss: "extrasHitMiss",
  dockFollow: "dockFollow",
  dockPlacement: "dockPlacement",
  pinnedActorId: "pinnedActorId",
  pinnedLocked: "pinnedLocked",
  migratedFromToolkit: "migratedFromToolkit",
  componentDock: "componentDock",
  componentParty: "componentParty",
  componentTray: "componentTray",
  componentMacros: "componentMacros",
  clientDock: "clientDock",
  clientParty: "clientParty",
  clientTray: "clientTray",
  clientMacros: "clientMacros",
  trayVisible: "trayVisible",
  macroKeys: "macroKeys",
  trayNoticeShown: "trayNoticeShown",
  componentHover: "componentHover",
  componentDice: "componentDice",
  clientHover: "clientHover",
  clientDice: "clientDice",
  richTooltips: "richTooltips",
  dimUnaffordable: "dimUnaffordable",
  hoverLine: "hoverLine",
  hoverEnemiesWords: "hoverEnemiesWords",
  healthWords: "healthWords",
  moraleWords: "moraleWords"
};

export const FEATURES = {
  extras: "extras"
};

export const HOOKS = {
  registerAdapter: "commandDockRegisterAdapter",
  registerTheme: "commandDockRegisterTheme"
};
