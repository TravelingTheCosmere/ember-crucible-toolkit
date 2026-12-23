import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { removeCondition } from "../packages/command-dock/scripts/hud/conditions.mjs";
import { ensureStrikeTarget } from "../packages/command-dock/scripts/hud/targets.mjs";
import { buildActorPayload } from "../packages/command-dock-ember/scripts/importer/payload.mjs";
import { parseImport } from "../packages/command-dock-ember/scripts/importer/parse.mjs";

test("clicking a condition removes it for an owner and notifies otherwise", async () => {
  const notes = [];
  globalThis.ui = { notifications: { warn: (message) => notes.push(message), info: (message) => notes.push(message) } };
  const effect = {
    id: "prone-effect",
    name: "Prone",
    statuses: new Set(["prone"]),
    deleted: false,
    async delete() { this.deleted = true; actor.effects = []; }
  };
  const actor = {
    isOwner: true,
    effects: [effect],
    async toggleStatusEffect() { throw new Error("status toggle should not be required"); }
  };
  globalThis.game = { user: { isGM: false }, i18n: { localize: (key) => key } };
  assert.equal(await removeCondition(actor, { conditionId: "prone", effectId: "prone-effect" }), true);
  assert.equal(effect.deleted, true);
  assert.equal(notes.includes("ECT.Dock.ConditionRemoved"), true);

  assert.equal(await removeCondition({ isOwner: false }, "prone"), false);
  assert.equal(notes.includes("ECT.Dock.CannotToggleCondition"), true);
});

test("action-granted defend effects are deleted by status or fixed effect id", async () => {
  const notes = [];
  globalThis.ui = { notifications: { warn: (message) => notes.push(message), info: (message) => notes.push(message) } };
  globalThis.game = { user: { isGM: false }, i18n: { localize: (key) => key } };
  const effect = {
    id: "defend0000000000",
    _id: "defend0000000000",
    name: "Defend",
    statuses: new Set(["guarded"]),
    deleted: false,
    async delete() {
      this.deleted = true;
      actor.effects = [];
      actor.statuses = new Set();
    }
  };
  const actor = {
    isOwner: true,
    effects: {
      contents: [effect],
      get: (id) => (id === effect.id && !effect.deleted ? effect : undefined),
      [Symbol.iterator]: function* () { yield* this.contents; }
    },
    statuses: new Set(["guarded"]),
    async toggleStatusEffect() {
      // A no-op status toggle must not be treated as success.
    }
  };
  assert.equal(await removeCondition(actor, { conditionId: "guarded", effectId: "" }), true);
  assert.equal(effect.deleted, true);
  assert.equal(notes.includes("ECT.Dock.ConditionRemoved"), true);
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
  const dock = readFileSync(new URL("../packages/command-dock/templates/hud/dock.hbs", import.meta.url), "utf8");
  assert.match(dock, /snapshot\.resources\.morale\.value/);
});

test("dock stays mounted when ui-bottom is hidden and party actions remain", () => {
  const dock = readFileSync(new URL("../packages/command-dock/scripts/hud/dock.mjs", import.meta.url), "utf8");
  const panel = readFileSync(new URL("../packages/command-dock/templates/hud/panel.hbs", import.meta.url), "utf8");
  assert.match(dock, /Group Move and Vistas/);
  assert.doesNotMatch(dock, /ect-ui-hidden", hidden/);
  assert.match(panel, /partyRecover/);
  assert.match(panel, /partyRest/);
});
