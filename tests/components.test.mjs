import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { isHudEnabled, isMacroBarEnabled, isPartyPanelEnabled, isTrayEnabled, macroKeysEnabled } from "../packages/command-dock/scripts/settings.mjs";

function install(values, modules = {}) {
  globalThis.game = {
    settings: { get: (_module, key) => values[key] },
    modules: { get: (id) => modules[id] ?? null }
  };
}

test("component settings gate the dock, party panel, tray, and macro bar", () => {
  install({ hudEnabled: true, hudClientEnabled: true, componentDock: true, clientDock: true, componentParty: false, clientParty: true, componentTray: true, clientTray: false, componentMacros: true, clientMacros: true });
  assert.equal(isHudEnabled(), true);
  assert.equal(isPartyPanelEnabled(), false);
  assert.equal(isTrayEnabled(), false);
  assert.equal(isMacroBarEnabled(), true);
  install({ hudEnabled: true, hudClientEnabled: true, componentDock: false, clientDock: true });
  assert.equal(isHudEnabled(), false);
});

test("macro number keys default off", () => {
  install({});
  assert.equal(macroKeysEnabled(), false);
  install({ macroKeys: true });
  assert.equal(macroKeysEnabled(), true);
  const source = readFileSync(new URL("../packages/command-dock/scripts/main.mjs", import.meta.url), "utf8");
  assert.match(source, /macroKeysEnabled\(\)/);
  assert.match(source, /getDock\(\)/);
  assert.match(source, /KeyT/);
  assert.match(source, /getSceneControlButtons/);
});
