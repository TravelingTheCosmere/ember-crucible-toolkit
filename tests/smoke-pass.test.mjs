import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { removeCondition } from "../scripts/hud/conditions.mjs";
import { ensureStrikeTarget } from "../scripts/hud/targets.mjs";
import { buildActorPayload } from "../scripts/importer/payload.mjs";
import { parseImport } from "../scripts/importer/parse.mjs";

test("clicking a condition removes it for an owner and notifies otherwise", async () => {
  const calls = [];
  const actor = {
    isOwner: true,
    async toggleStatusEffect(id, options) { calls.push({ id, options }); }
  };
  globalThis.game = { user: { isGM: false }, i18n: { localize: (key) => key } };
  assert.equal(await removeCondition(actor, "defend"), true);
  assert.deepEqual(calls, [{ id: "defend", options: { active: false } }]);

  const notes = [];
  globalThis.ui = { notifications: { warn: (message) => notes.push(message) } };
  assert.equal(await removeCondition({ isOwner: false }, "defend"), false);
  assert.equal(notes.length, 1);
});

test("strike stops before the dialog when no scene is viewed", async () => {
  const notes = [];
  globalThis.ui = { notifications: { warn: (message) => notes.push(message) } };
  globalThis.game = { user: { targets: new Set() }, i18n: { localize: (key) => key === "ECT.Dock.NoScene" ? "No scene is being viewed - ask the GM to pull you to the scene" : key } };
  globalThis.canvas = { scene: null, ready: false };
  assert.equal(await ensureStrikeTarget(), false);
  assert.equal(notes[0], "No scene is being viewed - ask the GM to pull you to the scene");
});

test("importer writes source morale value and the HUD reads morale value", () => {
  const payload = buildActorPayload(parseImport({
    type: "hero",
    name: "Source Hero",
    system: {
      abilities: { presence: { base: 4 } },
      resources: { health: { value: 22 }, morale: { value: 24 } }
    }
  }));
  assert.equal(payload.system.resources.morale.value, 24);
  assert.equal(payload.system.resources.health.value, 22);
  const dock = readFileSync(new URL("../templates/hud/dock.hbs", import.meta.url), "utf8");
  assert.match(dock, /snapshot\.resources\.morale\.value/);
});

test("dock stays mounted when ui-bottom is hidden and party actions remain", () => {
  const dock = readFileSync(new URL("../scripts/hud/dock.mjs", import.meta.url), "utf8");
  const panel = readFileSync(new URL("../templates/hud/panel.hbs", import.meta.url), "utf8");
  assert.match(dock, /Group Move and Vistas/);
  assert.doesNotMatch(dock, /ect-ui-hidden", hidden/);
  assert.match(panel, /partyRecover/);
  assert.match(panel, /partyRest/);
});
