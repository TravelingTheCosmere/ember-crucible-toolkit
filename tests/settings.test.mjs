import assert from "node:assert/strict";
import { test } from "node:test";
import { dockScale, hideHotbar, isHudEnabled } from "../scripts/settings.mjs";

function installSettings(values) {
  globalThis.game = {
    settings: {
      get: (_module, key) => values[key]
    }
  };
}

test("HUD stays off when the world switch or the client switch is off", () => {
  installSettings({ hudEnabled: true, hudClientEnabled: true });
  assert.equal(isHudEnabled(), true);
  installSettings({ hudEnabled: false, hudClientEnabled: true });
  assert.equal(isHudEnabled(), false);
  installSettings({ hudEnabled: true, hudClientEnabled: false });
  assert.equal(isHudEnabled(), false);
});

test("hideHotbar and dockScale read client settings with safe defaults", () => {
  installSettings({ hideHotbar: false, dockScale: 1.1 });
  assert.equal(hideHotbar(), false);
  assert.equal(dockScale(), 1.1);
  installSettings({ hideHotbar: true, dockScale: 4 });
  assert.equal(hideHotbar(), true);
  assert.equal(dockScale(), 1.25);
  installSettings({});
  assert.equal(hideHotbar(), true);
  assert.equal(dockScale(), 1);
});
