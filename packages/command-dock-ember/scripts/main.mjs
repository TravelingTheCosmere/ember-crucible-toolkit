import { CORE_ID, CRUCIBLE_ID, MODULE_ID, TEMPLATE_ROOT } from "./const.mjs";
import { buildSavedSpellRows, castEmberwrightSpell, formatSavedSpellTooltip } from "./emberwright.mjs";
import { openImporter } from "./importer/app.mjs";
import { migrateImporterSetting } from "./migrate.mjs";
import { isImporterEnabled, registerSettings, themeId } from "./settings.mjs";

function coreApi() {
  return game.modules.get(CORE_ID)?.api ?? null;
}

function applyTheme() {
  const api = coreApi();
  api?.registerTheme?.({ id: "ember", label: "Ember", className: "cd-theme-ember", moduleId: MODULE_ID });
  api?.setTheme?.(themeId());
  api?.renderDock?.();
}

function addDirectoryButton(_app, element) {
  if (!isImporterEnabled()) return;
  const root = element instanceof HTMLElement ? element : element?.[0];
  if (!root || root.querySelector(".ect-import-btn")) return;
  const header = root.querySelector(".directory-header .action-buttons, .header-actions, .directory-header");
  if (!header) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ect-import-btn";
  button.innerHTML = `<i class="fa-solid fa-file-import"></i> ${game.i18n.localize("ECT.Importer.Button")}`;
  button.addEventListener("click", () => openImporter());
  header.append(button);
}

Hooks.once("init", () => {
  registerSettings({ onThemeChange: () => applyTheme() });
  foundry.applications.handlebars.loadTemplates([`${TEMPLATE_ROOT}/importer/dialog.hbs`]);
  const module = game.modules.get(MODULE_ID);
  if (module) {
    module.api = {
      openImporter,
      applyTheme,
      buildSavedSpellRows,
      castEmberwrightSpell,
      formatSavedSpellTooltip
    };
  }
});

Hooks.once("ready", async () => {
  if (!game.modules.get(CRUCIBLE_ID)?.active) {
    console.error(`${MODULE_ID} | Requires Command Dock.`);
    return;
  }
  applyTheme();
  game.modules.get(CRUCIBLE_ID)?.api?.setPartyResolver?.(() => globalThis.ember?.system?.getParty?.() ?? null);
  await migrateImporterSetting();
});

Hooks.on("commandDockPrepareContext", (context) => {
  if (!context) return;
  context.importerEnabled = isImporterEnabled() && Boolean(game.user?.isGM);
  const savedSpells = buildSavedSpellRows(context.actor);
  context.savedSpells = savedSpells;
  context.hasSavedSpells = savedSpells.length > 0;
});
Hooks.on("renderActorDirectory", (app, element) => addDirectoryButton(app, element));
Hooks.on("ectOpenImporter", () => openImporter());
Hooks.on("commandDockOpenImporter", () => openImporter());
