import assert from "node:assert/strict";
import { test } from "node:test";
import { MODULE_ID } from "../packages/command-dock/scripts/const.mjs";
import { clearMissingMacros, macroSlots, writeMacroBinding } from "../packages/command-dock/scripts/hud/macros.mjs";
import { adjustableCount, adjustItemCount } from "../packages/command-dock/scripts/hud/quantity.mjs";
import { ensureStrikeTarget, strikeCandidates } from "../packages/command-dock/scripts/hud/targets.mjs";

function item(data) {
  return {
    ...data,
    updates: [],
    async update(change) {
      this.updates.push(change);
      return change;
    }
  };
}

test("tool kits without a count hide the stepper and notify instead of failing silently", async () => {
  const toolkit = item({
    id: "tool-1",
    name: "Glyphweaver's Toolkit",
    type: "tool",
    system: { quantity: 1, properties: new Set() }
  });
  assert.equal(adjustableCount(toolkit), null);
  const notes = [];
  globalThis.ui = { notifications: { warn: (message) => notes.push(message) } };
  globalThis.game = { i18n: { localize: (key) => key } };
  const changed = await adjustItemCount({ isOwner: true }, toolkit, 1);
  assert.equal(changed, false);
  assert.equal(toolkit.updates.length, 0);
  assert.equal(notes[0], "ECT.Dock.NoQuantity");
});

test("stackable rations and consumable uses change the matching field", async () => {
  const rations = item({
    id: "food-1",
    type: "consumable",
    system: { quantity: 3, properties: ["stackable"], uses: { value: 1, max: 1 } }
  });
  const draught = item({
    id: "drink-1",
    type: "consumable",
    system: { quantity: 1, properties: [], uses: { value: 2, max: 3 } }
  });
  assert.equal(adjustableCount(rations).field, "system.quantity");
  assert.equal(adjustableCount(draught).field, "system.uses.value");
  await adjustItemCount({ isOwner: true }, rations, 1);
  await adjustItemCount({ isOwner: true }, draught, -1);
  assert.deepEqual(rations.updates[0], { "system.quantity": 4 });
  assert.deepEqual(draught.updates[0], { "system.uses.value": 1 });
});

test("macro bindings stay on the actor and survive a reload", async () => {
  const flags = {};
  const actor = {
    id: "hero-a",
    isOwner: true,
    getFlag: (_scope, key) => flags[key],
    async setFlag(_scope, key, value) { flags[key] = value; }
  };
  const other = {
    id: "hero-b",
    isOwner: true,
    flags: {},
    getFlag(_scope, key) { return this.flags[key]; },
    async setFlag(_scope, key, value) { this.flags[key] = value; }
  };
  const macros = new Map([["macro-1", { id: "macro-1", uuid: "Macro.macro-1", name: "Rest", img: "rest.webp" }]]);
  await writeMacroBinding(actor, "user-1", 1, { id: "macro-1", uuid: "Macro.macro-1" });
  assert.equal(macroSlots(actor, "user-1", macros)[0].name, "Rest");
  assert.equal(macroSlots(other, "user-1", macros)[0].id, "");
  const reloaded = { ...actor, getFlag: (_scope, key) => flags[key] };
  assert.equal(macroSlots(reloaded, "user-1", macros)[0].id, "macro-1");
  assert.equal(flags[`${MODULE_ID}`], undefined);
});

test("a deleted macro leaves the slot empty and does not throw", async () => {
  const flags = { "macros.user-1": [{ id: "gone", uuid: "Macro.gone" }] };
  const actor = {
    isOwner: true,
    getFlag: (_scope, key) => flags[key],
    async setFlag(_scope, key, value) { flags[key] = value; }
  };
  globalThis.fromUuidSync = () => { throw new Error("missing"); };
  const slots = macroSlots(actor, "user-1", new Map());
  assert.equal(slots[0].id, "");
  assert.equal(slots[0].key, "1");
  assert.equal(slots[0].missing, true);
  await clearMissingMacros(actor, "user-1", new Map());
  assert.equal(flags["macros.user-1"][0], null);
});

test("strike asks for a target and can use a combat or scene pick", async () => {
  const notes = [];
  globalThis.ui = { notifications: { warn: (message) => notes.push(message) } };
  globalThis.game = {
    i18n: { localize: (key) => (key === "ECT.Dock.NeedTarget" ? "Target a token first" : key) },
    user: { targets: new Set() },
    combat: { combatants: [{ token: { id: "tok-2", name: "Foe", actor: { name: "Foe" } } }] }
  };
  globalThis.canvas = { ready: true, tokens: { placeables: [] }, scene: { id: "scene-1", tokens: [] } };
  assert.equal(strikeCandidates()[0].id, "tok-2");
  const ready = await ensureStrikeTarget({
    pick: async (candidates) => candidates[0]
  });
  assert.equal(notes[0], "Target a token first");
  assert.equal(ready, true);
  assert.equal(globalThis.game.user.targets.size, 1);
});
