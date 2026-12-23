import { MODULE_ID, SETTINGS } from "./const.mjs";

function getSetting(key, fallback) {
  try {
    return game.settings.get(MODULE_ID, key);
  } catch {
    return fallback;
  }
}

export function isImporterEnabled() {
  return getSetting(SETTINGS.importerEnabled, true) !== false;
}

export function themeId() {
  return getSetting(SETTINGS.theme, "ember") === "neutral" ? "neutral" : "ember";
}

export function registerSettings({ onThemeChange } = {}) {
  game.settings.register(MODULE_ID, SETTINGS.importerEnabled, {
    name: "EMBER.Setting.Importer.Name",
    hint: "EMBER.Setting.Importer.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(MODULE_ID, SETTINGS.theme, {
    name: "EMBER.Setting.Theme.Name",
    hint: "EMBER.Setting.Theme.Hint",
    scope: "client",
    config: true,
    type: String,
    default: "ember",
    choices: {
      ember: "EMBER.Setting.Theme.Ember",
      neutral: "EMBER.Setting.Theme.Neutral"
    },
    onChange: () => onThemeChange?.()
  });
  game.settings.register(MODULE_ID, SETTINGS.migratedFromToolkit, {
    scope: "world",
    config: false,
    type: Boolean,
    default: false
  });
}
