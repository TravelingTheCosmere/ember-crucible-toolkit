import { crucibleAdapter } from "./adapter.mjs";
import { bindRegistrationHooks, createApi, registerAdapter, setTheme } from "./api.mjs";
import { MODULE_ID, SYSTEM_ID, TEMPLATE_ROOT } from "./const.mjs";
import { watchMessage } from "./extras/chat.mjs";
import { decorateOpenSheets, unwatchRoot, watchRoot } from "./extras/decorate.mjs";
import { restoreDockPin, setPartyResolver } from "./hud/actor.mjs";
import { closeDock, executeHudDrop, getDock, renderDock, syncHotbarVisibility } from "./hud/dock.mjs";
import { migrateFromToolkit } from "./migrate.mjs";
import { bindGroupPrompts } from "./tray/actions.mjs";
import { closeTray, refreshTray, renderTray, setTrayShown, toggleTrayVisibility } from "./tray/tray.mjs";
import { macroSlots } from "./hud/macros.mjs";
import { resolveDockActor } from "./hud/actor.mjs";
import {
  ignoreRetiredSettings,
  isHudEnabled,
  isTrayEnabled,
  isTrayVisible,
  macroKeysEnabled,
  registerSettings,
  standaloneTrayActive,
  isHoverEnabled,
  isDiceEnabled,
  hoverLineEnabled,
  hoverEnemiesWords,
  healthWordSetting
} from "./settings.mjs";
import { bindHover } from "./hud/hover.mjs";
import { parseHealthWords } from "./hud/health-words.mjs";
import { closeDicePanel, renderDicePanel } from "./hud/dice.mjs";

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

let trayRefreshTimer = null;
let trayHooksBound = false;

function refreshTraySoon() {
  clearTimeout(trayRefreshTimer);
  trayRefreshTimer = setTimeout(() => refreshTray(), 50);
}

async function syncTray() {
  if (game.system.id !== SYSTEM_ID) return;
  try {
    if (isTrayEnabled()) await renderTray();
    else await closeTray();
  } catch (error) {
    console.error(`${MODULE_ID} | Tray render failed:`, error);
  }
}

function sceneToolOrder(tools) {
  if (!tools) return 0;
  if (Array.isArray(tools)) return tools.length;
  return Object.keys(tools).length;
}

function addSceneControl(controls) {
  if (!isTrayEnabled()) return;
  const group = Array.isArray(controls)
    ? controls.find((entry) => entry.name === "token" || entry.name === "tokens")
    : (controls?.tokens ?? controls?.token);
  if (!group) return;
  group.tools = group.tools ?? (Array.isArray(controls) ? [] : {});
  const tool = {
    name: MODULE_ID,
    title: "ECT.Tray.Control",
    icon: "fa-solid fa-users",
    order: sceneToolOrder(group.tools),
    toggle: true,
    active: isTrayVisible(),
    visible: true,
    onChange: (_event, active) => {
      setTrayShown(active);
    }
  };
  if (Array.isArray(group.tools)) {
    const index = group.tools.findIndex((entry) => entry.name === MODULE_ID);
    if (index >= 0) group.tools[index] = tool;
    else group.tools.push(tool);
    return;
  }
  group.tools[MODULE_ID] = tool;
}

function bindTrayHooks() {
  if (trayHooksBound || !isTrayEnabled()) return;
  trayHooksBound = true;
  game.keybindings.register(MODULE_ID, "toggleTray", {
    name: "ECT.Tray.Keybinding.Name",
    hint: "ECT.Tray.Keybinding.Hint",
    editable: [{ key: "KeyT", modifiers: ["Shift"] }],
    onDown: () => {
      if (!isTrayEnabled()) return false;
      toggleTrayVisibility();
      return true;
    }
  });
  Hooks.on("getSceneControlButtons", (controls) => addSceneControl(controls));
  Hooks.on("renderChatMessageHTML", (_message, html) => {
    const root = html instanceof HTMLElement ? html : html?.[0];
    bindGroupPrompts(root);
  });
  for (const hook of ["updateCombat", "combatRound", "combatStart", "createCombatant", "combatTurnChange", "deleteCombat", "updateCombatant", "deleteCombatant", "canvasTearDown"]) {
    Hooks.on(hook, () => refreshTraySoon());
  }
}

async function noticeStandaloneTray() {
  if (!game.user?.isGM || !standaloneTrayActive()) return;
  try {
    if (game.settings.get(MODULE_ID, "trayNoticeShown") === true) return;
  } catch {
    return;
  }
  const message = game.i18n.localize("ECT.Tray.StandaloneNotice");
  ui.notifications?.warn?.(message);
  await game.settings.set(MODULE_ID, "trayNoticeShown", true);
}

function registerMacroKeys() {
  const keys = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9", "Digit0"];
  keys.forEach((key, index) => {
    game.keybindings.register(MODULE_ID, `macroSlot${index + 1}`, {
      name: "ECT.Setting.MacroKeys.Name",
      hint: "ECT.Setting.MacroKeys.Hint",
      editable: [{ key }],
      onDown: () => {
        if (!macroKeysEnabled() || !isHudEnabled() || !getDock()) return false;
        const actor = resolveDockActor();
        const slot = macroSlots(actor, game.user?.id)[index];
        const macro = slot?.id ? game.macros.get(slot.id) : null;
        if (macro) macro.execute();
        return true;
      }
    });
  });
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
    onHudChange: () => {
      syncHud();
      bindTrayHooks();
      syncTray();
      syncHover();
      syncDice();
    },
    onChatChange: () => ui.chat?.render()
  });
  ignoreRetiredSettings();
  bindRegistrationHooks();
  registerAdapter(crucibleAdapter);
  foundry.applications.handlebars.loadTemplates([
    `${TEMPLATE_ROOT}/hud/dock.hbs`,
    `${TEMPLATE_ROOT}/hud/panel.hbs`,
    `${TEMPLATE_ROOT}/tray/tray.hbs`,
    `${TEMPLATE_ROOT}/hud/dice.hbs`
  ]);
  registerMacroKeys();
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
  bindTrayHooks();
  await syncTray();
  await noticeStandaloneTray();
  await syncHover();
  await syncDice();
  decorateOpenSheets();
});

async function syncHover() {
  if (!isHoverEnabled()) return;
  bindHover({
    enabled: true,
    showLine: hoverLineEnabled(),
    enemiesAsWords: hoverEnemiesWords(),
    words: parseHealthWords(healthWordSetting())
  });
}

async function syncDice() {
  if (isDiceEnabled()) await renderDicePanel();
  else await closeDicePanel();
}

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
  Hooks.on(hook, () => {
    refreshDock();
    if (isTrayEnabled()) refreshTraySoon();
  });
}
Hooks.on("renderHotbar", () => syncHotbarVisibility());
