import assert from "node:assert/strict";
import { test } from "node:test";
import { buildInitiativeModel, compareCombatants } from "../packages/command-dock/scripts/hud/initiative.mjs";
import { affordability } from "../packages/command-dock/scripts/hud/afford.mjs";
import { healthWord, statusForViewer } from "../packages/command-dock/scripts/hud/health-words.mjs";
import { applyPortraitDrop, canApplyPortraitDrop, durationLabel } from "../packages/command-dock/scripts/hud/portrait-drop.mjs";
import { buildTrayModel } from "../packages/command-dock/scripts/tray/tray-data.mjs";

function combatant(id, initiative, extra = {}) {
  return {
    id,
    name: id,
    initiative,
    hidden: false,
    actor: {
      id,
      name: id,
      type: extra.type ?? "hero",
      isOwner: extra.owned ?? true,
      flags: extra.delay ? { crucible: { delay: extra.delay } } : {},
      system: { resources: { action: { value: extra.ap ?? 2, max: extra.max ?? 3 } } },
      getAbilityBonus: () => extra.bonus ?? 0
    },
    ...extra.combatant
  };
}

test("initiative order honors Delay and Crucible tie-breaks", () => {
  const round = 2;
  const delayed = combatant("slow", 12, { delay: { round, from: 18, to: 12 }, bonus: 1 });
  const tied = combatant("fast", 12, { bonus: 3 });
  const high = combatant("high", 16, { bonus: 0 });
  const ordered = [tied, delayed, high].sort((a, b) => compareCombatants(a, b, round));
  assert.deepEqual(ordered.map((entry) => entry.id), ["high", "slow", "fast"]);
});

test("players do not see hidden combatants in initiative or the tray", () => {
  const visible = combatant("hero", 10);
  const hidden = combatant("foe", 14, { type: "adversary", owned: false, combatant: { hidden: true } });
  const combat = { started: true, round: 1, turn: 0, combatants: [visible, hidden], system: { heroism: { actions: 4 } } };
  const model = buildInitiativeModel(combat, { isGM: false });
  assert.deepEqual(model.rows.map((row) => row.id), ["hero"]);
  const tray = buildTrayModel({ party: null, combat, isGM: false, userOwnsParty: false });
  assert.equal(tray.rows.some((row) => row.id === "foe"), false);
  const gm = buildInitiativeModel(combat, { isGM: true });
  assert.equal(gm.rows.some((row) => row.id === "foe"), true);
});

test("affordability uses Crucible unaffordable and resource costs", () => {
  const actor = { system: { resources: { action: { value: 1 }, focus: { value: 0 }, heroism: { value: 0 } } } };
  assert.equal(affordability(actor, { unaffordable: true }).ok, false);
  assert.equal(affordability(actor, { cost: { action: 2 } }).reason, "ECT.Dock.NeedAction");
  assert.equal(affordability(actor, { cost: { reaction: 1 } }, { inCombat: true, ownTurn: true }).reason, "ECT.Dock.ReactionOwnTurn");
  assert.equal(affordability(actor, { cost: { action: 1 }, equipped: false }).reason, "ECT.Dock.NotEquipped");
  assert.equal(affordability(actor, { cost: { action: 1 }, uses: 0 }).reason, "ECT.Dock.NoUses");
  assert.equal(affordability(actor, { cost: { action: 1 } }).ok, true);
});

test("health words follow configurable thresholds and hide numbers from non-owners", () => {
  assert.equal(healthWord(20, 20), "Unhurt");
  assert.equal(healthWord(10, 20), "Wounded");
  assert.equal(healthWord(1, 20), "Near Death");
  assert.equal(healthWord(8, 20, [{ min: 50, label: "Steady" }, { min: 0, label: "Failing" }]), "Failing");
  assert.equal(statusForViewer({ value: 10, max: 20, owned: false }), "Wounded");
  assert.equal(statusForViewer({ value: 10, max: 20, owned: true }), "10/20");
});

test("portrait drops require an owner or the GM", async () => {
  const actor = { id: "hero", isOwner: false, items: new Map() };
  assert.equal(canApplyPortraitDrop(actor, { isGM: false }), false);
  const denied = await applyPortraitDrop(actor, { type: "Item", id: "x" }, { isGM: false });
  assert.equal(denied.reason, "permission");
  assert.equal(canApplyPortraitDrop({ ...actor, isOwner: true }, { isGM: false }), true);
  assert.equal(durationLabel({ duration: { remaining: 2, units: "rounds" } }), "2 rounds");
});
