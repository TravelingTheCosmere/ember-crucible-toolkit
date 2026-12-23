import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { dockScale, hideHotbar, ignoreRetiredSettings, isHudEnabled, normalizeDockPlacement, storedPinnedActorId, storedPinnedLocked } from "../packages/command-dock/scripts/settings.mjs";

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
  assert.equal(dockScale(), 1.5);
  installSettings({ dockScale: 1.4 });
  assert.equal(dockScale(), 1.4);
  installSettings({});
  assert.equal(hideHotbar(), true);
  assert.equal(dockScale(), 1);
});

test("pinned actor settings persist for the client", () => {
  installSettings({ pinnedActorId: "hero-1", pinnedLocked: true });
  assert.equal(storedPinnedActorId(), "hero-1");
  assert.equal(storedPinnedLocked(), true);
  const source = readFileSync(new URL("../packages/command-dock/scripts/settings.mjs", import.meta.url), "utf8");
  assert.match(source, /SETTINGS\.pinnedActorId/);
  assert.match(source, /scope: "client"/);
});

test("dock placement maps legacy bottom/left values onto the three live modes", () => {
  assert.equal(normalizeDockPlacement("bottom"), "bottomLeft");
  assert.equal(normalizeDockPlacement("bottomLeft"), "bottomLeft");
  assert.equal(normalizeDockPlacement("bottomCenter"), "bottomCenter");
  assert.equal(normalizeDockPlacement("left"), "leftEdge");
  assert.equal(normalizeDockPlacement("leftEdge"), "leftEdge");
  const source = readFileSync(new URL("../packages/command-dock/scripts/settings.mjs", import.meta.url), "utf8");
  assert.match(source, /max: 1\.5/);
});

test("leftover composer and tray settings are ignored without errors", () => {
  globalThis.game = {
    settings: {
      get: (_module, key) => {
        if (key === "spellcraftEnabled" || key === "trayEnabled") throw new Error("not registered");
        return true;
      }
    }
  };
  assert.doesNotThrow(() => ignoreRetiredSettings());
});
