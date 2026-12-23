import { FEATURES, MODULE_ID, TEMPLATE_ROOT } from "./const.mjs";
import { watchMessage } from "./extras/chat.mjs";
import { decorateOpenSheets, unwatchRoot, watchRoot } from "./extras/decorate.mjs";
import { closeDock, getDock, renderDock } from "./hud/dock.mjs";
import { openImporter } from "./importer/app.mjs";
import { registerFeature } from "./registry.mjs";
import { isHudEnabled, registerSettings } from "./settings.mjs";

async function syncHud() {
  if (game.system.id !== "crucible") return;
  try {
    if (isHudEnabled()) await renderDock();
    else await closeDock();
  } catch (error) {
    console.error(`${MODULE_ID} | HUD render failed:`, error);
  }
}

function addDirectoryButton(app, element) {
  if (!isImporterEnabledSafe()) return;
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

function isImporterEnabledSafe() {
  try {
    return game.settings.get(MODULE_ID, "importerEnabled") !== false;
  } catch {
    return true;
  }
}

Hooks.once("init", () => {
  registerSettings({
    onHudChange: () => syncHud(),
    onChatChange: () => ui.chat?.render()
  });

  registerFeature(FEATURES.hud, { title: "Persistent Dock HUD", phase: 1 });
  registerFeature(FEATURES.extras, { title: "Icon and Chat-Band Extras", phase: 1 });
  registerFeature(FEATURES.importer, { title: "Ember Builder Importer", phase: 1 });
  registerFeature(FEATURES.spellcraft, { title: "Spellcraft & Runesmith Composer", phase: 2, enabled: false });
  registerFeature(FEATURES.party, { title: "Party & Encounter Tray", phase: 2, enabled: false });

  foundry.applications.handlebars.loadTemplates([
    `${TEMPLATE_ROOT}/hud/dock.hbs`,
    `${TEMPLATE_ROOT}/hud/panel.hbs`,
    `${TEMPLATE_ROOT}/importer/dialog.hbs`
  ]);

  game.modules.get(MODULE_ID).api = {
    openImporter,
    renderDock,
    registerFeature
  };
});

Hooks.once("ready", async () => {
  if (game.system.id !== "crucible") {
    console.warn(`${MODULE_ID} | Requires the Crucible system.`);
    return;
  }
  await syncHud();
  decorateOpenSheets();
});

Hooks.on("renderChatMessageHTML", (message, html) => watchMessage(message, html));

Hooks.on("renderActorDirectory", (app, element) => addDirectoryButton(app, element));

Hooks.on("renderApplicationV2", (app, element) => {
  const root = element instanceof HTMLElement ? element : app?.element;
  if (!(root instanceof HTMLElement)) return;
  if (root.matches(".crucible.sheet.actor, .ect-dock, .ect-importer")) watchRoot(root);
});

Hooks.on("closeApplicationV2", (app) => {
  if (app?.element instanceof HTMLElement) unwatchRoot(app.element);
});

Hooks.on("controlToken", () => {
  if (isHudEnabled()) getDock()?.render();
});

Hooks.on("updateActor", () => {
  if (isHudEnabled()) getDock()?.render();
});

Hooks.on("updateCombat", () => {
  if (isHudEnabled()) getDock()?.render();
});

Hooks.on("canvasReady", () => {
  if (isHudEnabled()) getDock()?.render();
});

Hooks.on("ectOpenImporter", () => openImporter());
