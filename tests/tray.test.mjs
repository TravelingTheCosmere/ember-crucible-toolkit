import assert from "node:assert/strict";
import { test } from "node:test";
import { actorFromCombatant, buildTrayModel, resolveActiveCombat } from "../packages/command-dock/scripts/tray/tray-data.mjs";
import { isTrayEnabled, standaloneTrayActive } from "../packages/command-dock/scripts/settings.mjs";

function hero(id, name) {
  return {
    id,
    name,
    type: "hero",
    img: "",
    isOwner: true,
    system: {
      resources: { health: { value: 12, max: 20 }, morale: { value: 9, max: 18 } },
      defenses: { physical: { total: 14 }, fortitude: { total: 13 }, reflex: { total: 15 }, willpower: { total: 12 } }
    },
    effects: []
  };
}

test("GM tray lists party heroes and encounter combatants once", () => {
  const ally = hero("hero-1", "Party Hero");
  const foe = { ...hero("foe-1", "Encounter Foe"), type: "adversary", isOwner: false };
  const model = buildTrayModel({
    party: { id: "party-1", type: "group", system: { members: [ally] } },
    combat: { combatants: [{ actor: ally }, { actor: foe }] },
    isGM: true
  });
  assert.deepEqual(model.rows.map((row) => row.id), ["hero-1", "foe-1"]);
  assert.equal(model.rows[1].canControl, true);
});

test("players see a read-only party strip", () => {
  const ally = hero("hero-1", "Party Hero");
  const model = buildTrayModel({
    party: { id: "party-1", type: "group", system: { members: [ally] } },
    combat: { combatants: [{ actor: { ...hero("foe-1", "Foe"), type: "adversary" } }] },
    isGM: false,
    userOwnsParty: true
  });
  assert.equal(model.readOnly, true);
  assert.deepEqual(model.rows.map((row) => row.id), ["hero-1", "foe-1"]);
  assert.equal(model.rows[0].canControl, false);
});

test("combatants resolve from actorId when the canvas scene is missing", () => {
  const foe = { ...hero("foe-1", "Encounter Foe"), type: "adversary" };
  globalThis.game = {
    actors: { get: (id) => (id === "foe-1" ? foe : null) },
    combat: null,
    combats: { active: { combatants: [{ actorId: "foe-1", actor: null }] } }
  };
  const model = buildTrayModel({ party: null, combat: resolveActiveCombat(globalThis.game), isGM: true });
  assert.equal(model.rows[0].id, "foe-1");
  assert.equal(actorFromCombatant({ actorId: "foe-1" }, globalThis.game.actors)?.id, "foe-1");
});

test("built-in tray stays off while the standalone tray module is active", () => {
  globalThis.game = {
    modules: { get: (id) => (id === "ember-encounter-tray" ? { active: true } : null) },
    settings: { get: () => true }
  };
  assert.equal(standaloneTrayActive(), true);
  assert.equal(isTrayEnabled(), false);
});
