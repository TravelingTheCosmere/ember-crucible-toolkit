import { crucibleAdapter } from "./adapter.mjs";
import { bindRegistrationHooks, createApi, registerAdapter, setTheme } from "./api.mjs";
import { MODULE_ID, SYSTEM_ID, TEMPLATE_ROOT } from "./const.mjs";
import { watchMessage } from "./extras/chat.mjs";
import { decorateOpenSheets, unwatchRoot, watchRoot } from "./extras/decorate.mjs";
import { restoreDockPin, setPartyResolver } from "./hud/actor.mjs";
import { closeDock, executeHudDrop, getDock, renderDock, syncHotbarVisibility } from "./hud/dock.mjs";
import { migrateFromToolkit } from "./migrate.mjs";
import { ignoreRetiredSettings, isHudEnabled, registerSettings } from "./settings.mjs";

let refreshTimer = null;

async function syncHud() {
  if (game.system.id !== SYSTEM_ID) return;
  try {
    if (isHudEnabled()) await renderDock();
    else await closeDock();
  } catch (error) {
    console.error(`${MODULE_ID} | HUD render failed:`, error);
  }
}

function refreshDock() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    if (isHudEnabled()) getDock()?.render();
    syncHotbarVisibility();
  }, 50);
}

function registerApi() {
  const module = game.modules.get(MODULE_ID);
  if (!module) return;
  module.api = {
    ...createApi(),
    openImporter: () => Hooks.callAll("commandDockOpenImporter"),
    renderDock,
    executeHudDrop,
    setPartyResolver,
    adapter: crucibleAdapter
  };
}

Hooks.once("init", () => {
  registerSettings({
    onHudChange: () => syncHud(),
    onChatChange: () => ui.chat?.render()
  });
  ignoreRetiredSettings();
  bindRegistrationHooks();
  registerAdapter(crucibleAdapter);
  foundry.applications.handlebars.loadTemplates([
    `${TEMPLATE_ROOT}/hud/dock.hbs`,
    `${TEMPLATE_ROOT}/hud/panel.hbs`
  ]);
  registerApi();
});

Hooks.once("ready", async () => {
  if (game.system.id !== SYSTEM_ID) {
    console.warn(`${MODULE_ID} | Requires the Crucible system.`);
    return;
  }
  registerApi();
  registerAdapter(crucibleAdapter);
  setTheme("neutral");
  await migrateFromToolkit();
  restoreDockPin();
  await syncHud();
  decorateOpenSheets();
});

Hooks.on("renderChatMessageHTML", (message, html) => watchMessage(message, html));
Hooks.on("renderApplicationV2", (app, element) => {
  const root = element instanceof HTMLElement ? element : app?.element;
  if (!(root instanceof HTMLElement)) return;
  if (root.matches(".crucible.sheet.actor, .ect-dock, .ect-importer")) watchRoot(root);
});
Hooks.on("closeApplicationV2", (app) => {
  if (app?.element instanceof HTMLElement) unwatchRoot(app.element);
});

const REFRESH_HOOKS = [
  "controlToken", "updateActor", "createItem", "updateItem", "deleteItem",
  "createActiveEffect", "updateActiveEffect", "deleteActiveEffect", "updateUser",
  "deleteActor", "deleteToken", "updateCombat", "combatStart", "createCombatant",
  "combatTurnChange", "deleteCombat", "canvasReady", "canvasTearDown", "updateScene",
  "targetToken", "updateCombatant", "deleteCombatant", "renderHotbar"
];

for (const hook of REFRESH_HOOKS) {
  if (hook === "renderHotbar") continue;
  Hooks.on(hook, () => refreshDock());
}
Hooks.on("renderHotbar", () => syncHotbarVisibility());
