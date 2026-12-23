export const MODULE_ID = "command-dock";
export const LEGACY_MODULE_ID = "ember-crucible-toolkit";
export const SYSTEM_ID = "crucible";
export const TEMPLATE_ROOT = `modules/${MODULE_ID}/templates`;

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
  migratedFromToolkit: "migratedFromToolkit"
};

export const FEATURES = {
  extras: "extras"
};

export const HOOKS = {
  registerAdapter: "commandDockRegisterAdapter",
  registerTheme: "commandDockRegisterTheme"
};
