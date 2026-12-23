import { FEATURES, MODULE_ID, TEMPLATE_ROOT } from "./const.mjs";
import { watchMessage } from "./extras/chat.mjs";
import { decorateOpenSheets, unwatchRoot, watchRoot } from "./extras/decorate.mjs";
import { restoreDockPin } from "./hud/actor.mjs";
import { closeDock, getDock, renderDock, syncHotbarVisibility } from "./hud/dock.mjs";
import { executeHudDrop } from "./hud/dnd.mjs";
import { openImporter } from "./importer/app.mjs";
import { bindGroupPrompts } from "./party/actions.mjs";
import { closeTray, refreshTray, renderTray } from "./party/tray.mjs";
import { closeComposer, openComposer, refreshComposer } from "./spellcraft/app.mjs";
import { isSpellcraftEnabled, isTrayEnabled } from "./settings.mjs";
import { registerFeature } from "./registry.mjs";
import { isHudEnabled, registerSettings } from "./settings.mjs";

let refreshTimer = null;

async function syncHud() {
  if (game.system.id !== "crucible") return;
  try {
    if (isHudEnabled()) await renderDock();
    else await closeDock();
    await syncPhase2();
  } catch (error) {
    console.error(`${MODULE_ID} | HUD render failed:`, error);
  }
}

function refreshDock() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    if (isHudEnabled()) getDock()?.render();
    refreshComposer();
    refreshTray();
    syncHotbarVisibility();
  }, 50);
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
  registerFeature(FEATURES.spellcraft, { title: "Spellcraft & Runesmith Composer", phase: 2, enabled: true });
  registerFeature(FEATURES.party, { title: "Party & Encounter Tray", phase: 2, enabled: true });

  foundry.applications.handlebars.loadTemplates([
    `${TEMPLATE_ROOT}/hud/dock.hbs`,
    `${TEMPLATE_ROOT}/hud/panel.hbs`,
    `${TEMPLATE_ROOT}/importer/dialog.hbs`,
    `${TEMPLATE_ROOT}/spellcraft/composer.hbs`,
    `${TEMPLATE_ROOT}/party/tray.hbs`
  ]);

  registerApi();
});

function registerApi() {
  const module = game.modules.get(MODULE_ID);
  if (!module) return;
  module.api = {
    openImporter,
    openComposer,
    renderDock,
    renderTray,
    registerFeature,
    executeHudDrop
  };
}

Hooks.once("ready", async () => {
  if (game.system.id !== "crucible") {
    console.warn(`${MODULE_ID} | Requires the Crucible system.`);
    return;
  }
  registerApi();
  restoreDockPin();
  await syncHud();
  if (isTrayEnabled()) await renderTray();
  decorateOpenSheets();
});

Hooks.on("renderChatMessageHTML", (message, html) => {
  watchMessage(message, html);
  const root = html instanceof HTMLElement ? html : html?.[0];
  bindGroupPrompts(root);
});

Hooks.on("renderActorDirectory", (app, element) => addDirectoryButton(app, element));

Hooks.on("renderApplicationV2", (app, element) => {
  const root = element instanceof HTMLElement ? element : app?.element;
  if (!(root instanceof HTMLElement)) return;
  if (root.matches(".crucible.sheet.actor, .ect-dock, .ect-importer")) watchRoot(root);
});

Hooks.on("closeApplicationV2", (app) => {
  if (app?.element instanceof HTMLElement) unwatchRoot(app.element);
});

const REFRESH_HOOKS = [
  "controlToken",
  "updateActor",
  "createItem",
  "updateItem",
  "deleteItem",
  "createActiveEffect",
  "updateActiveEffect",
  "deleteActiveEffect",
  "updateUser",
  "deleteActor",
  "deleteToken",
  "updateCombat",
  "combatStart",
  "createCombatant",
  "combatTurnChange",
  "deleteCombat",
  "canvasReady",
  "canvasTearDown",
  "updateScene",
  "targetToken",
  "updateCombatant",
  "deleteCombatant"
];

let hooksBound = false;
if (!hooksBound) {
  hooksBound = true;
  for (const hook of REFRESH_HOOKS) {
    Hooks.on(hook, () => refreshDock());
  }
}

Hooks.on("renderHotbar", () => {
  syncHotbarVisibility();
});

Hooks.on("ectOpenImporter", () => openImporter());
Hooks.on("ectOpenComposer", () => {
  if (isSpellcraftEnabled()) openComposer();
});

async function syncPhase2() {
  if (game.system.id !== "crucible") return;
  if (isTrayEnabled()) await renderTray();
  else await closeTray();
  if (!isSpellcraftEnabled()) await closeComposer();
}

Hooks.once("ready", () => syncPhase2());
