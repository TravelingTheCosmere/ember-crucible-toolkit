import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { formatRange, tooltipLines } from "../packages/command-dock/scripts/hud/afford.mjs";
import { buildInitiativeModel } from "../packages/command-dock/scripts/hud/initiative.mjs";
import { durationLabel } from "../packages/command-dock/scripts/hud/portrait-drop.mjs";
import { adaptActor } from "../packages/command-dock/scripts/crucible/adapter.mjs";

function combatant(id, extra = {}) {
  return {
    id,
    name: id,
    initiative: extra.initiative ?? 10,
    hidden: Boolean(extra.hidden),
    actor: {
      id,
      name: id,
      type: extra.type ?? "hero",
      isOwner: extra.owned ?? false,
      img: "",
      system: {
        resources: {
          action: { value: 2, max: 3 },
          health: { value: extra.health ?? 10, max: 20 },
          morale: { value: 8, max: 16 }
        }
      }
    }
  };
}

test("initiative rows include health, GM controls, and a hidden marker", () => {
  const combat = {
    started: true,
    round: 2,
    turn: 0,
    combatants: [combatant("hero"), combatant("ghost", { hidden: true, type: "adversary" })],
    system: { heroism: { actions: 0 } }
  };
  const gm = buildInitiativeModel(combat, { isGM: true });
  assert.equal(gm.rows.length, 2);
  assert.equal(gm.rows[0].health.max, 20);
  assert.equal(gm.rows[0].canControl, true);
  assert.equal(gm.rows.find((row) => row.id === "ghost").hidden, true);
  const player = buildInitiativeModel(combat, { isGM: false });
  assert.deepEqual(player.rows.map((row) => row.id), ["hero"]);
  assert.equal(player.rows[0].canControl, false);
});

test("empty started combat stays in initiative mode with no rows", () => {
  const model = buildInitiativeModel({ started: true, round: 1, turn: 0, combatants: [], system: {} }, { isGM: true });
  assert.equal(model.initiativeMode, true);
  assert.equal(model.empty, true);
  assert.equal(model.emptyKey, "ECT.Tray.NoCombatants");
  assert.deepEqual(model.rows, []);
});

test("tooltip range formats Crucible range objects", () => {
  assert.equal(formatRange({ weapon: true, minimum: null, maximum: null }), "Weapon");
  assert.equal(formatRange({ minimum: 1, maximum: 10, weapon: false }), "1-10 ft");
  assert.equal(formatRange({ maximum: 30 }), "30 ft");
  const lines = tooltipLines({ description: "Strike", range: { minimum: 1, maximum: 10 }, cost: { action: 1 } }, { system: { resources: { action: { value: 2 } } } });
  assert.equal(lines.some((line) => line.includes("[object Object]")), false);
  assert.equal(lines.includes("Range 1-10 ft"), true);
});

test("Defend duration reads rounds from the ActiveEffect", () => {
  assert.equal(durationLabel({ duration: { value: 1, units: "rounds", expiry: "turnStart" } }), "1 rounds");
  const snapshot = adaptActor({
    id: "hero",
    name: "Hero",
    type: "hero",
    system: { resources: {}, abilities: {} },
    effects: [{ id: "defend0000000000", name: "Defend", statuses: ["guarded"], duration: { value: 1, units: "rounds", remaining: 1 } }]
  });
  assert.equal(snapshot.conditions[0].duration, "1 rounds");
});

test("condition refresh does not delete effects", () => {
  const source = readFileSync(new URL("../packages/command-dock/scripts/main.mjs", import.meta.url), "utf8");
  assert.match(source, /deleteActiveEffect/);
  assert.doesNotMatch(source, /deleteEmbeddedDocuments/);
  const conditions = readFileSync(new URL("../packages/command-dock/scripts/hud/conditions.mjs", import.meta.url), "utf8");
  assert.match(conditions, /actor.effects\?\.get/);
});
