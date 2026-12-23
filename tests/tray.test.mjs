import assert from "node:assert/strict";
import { test } from "node:test";
import { buildTrayModel, trayAvoidsDock } from "../scripts/party/tray-data.mjs";

function hero(id, name, health, morale) {
  return {
    id,
    name,
    type: "hero",
    img: "",
    isOwner: true,
    system: {
      resources: {
        health: { value: health, max: 20 },
        morale: { value: morale, max: 18 }
      },
      defenses: {
        physical: { total: 14 },
        fortitude: { total: 13 },
        reflex: { total: 15 },
        willpower: { total: 12 }
      }
    },
    effects: [{ name: "Guarded", statuses: ["guarded"] }]
  };
}

test("GM tray lists party heroes and encounter combatants once", () => {
  const ally = hero("hero-1", "Party Hero", 12, 9);
  const foe = { ...hero("foe-1", "Encounter Foe", 8, 6), type: "adversary", isOwner: false };
  const model = buildTrayModel({
    party: { id: "party-1", type: "group", system: { members: [ally] } },
    combat: { combatants: [{ actor: ally }, { actor: foe }] },
    isGM: true
  });
  assert.equal(model.gm, true);
  assert.equal(model.readOnly, false);
  assert.deepEqual(model.rows.map((row) => row.id), ["hero-1", "foe-1"]);
  assert.equal(model.rows[0].health.value, 12);
  assert.equal(model.rows[0].morale.max, 18);
  assert.equal(model.rows[0].defense, 14);
  assert.equal(model.rows[0].saves.reflex, 15);
  assert.equal(model.rows[0].conditions[0].name, "Guarded");
  assert.equal(model.rows[0].img, "icons/svg/mystery-man.svg");
  assert.equal(model.rows[0].canControl, true);
});

test("players see a read-only strip for their own party only", () => {
  const ally = hero("hero-1", "Party Hero", 12, 9);
  const hidden = buildTrayModel({ party: null, isGM: false, userOwnsParty: false });
  assert.equal(hidden.visible, false);
  const model = buildTrayModel({
    party: { id: "party-1", type: "group", system: { members: [ally] } },
    combat: { combatants: [{ actor: { ...hero("foe-1", "Encounter Foe", 8, 6), type: "adversary" } }] },
    isGM: false,
    userOwnsParty: true
  });
  assert.equal(model.readOnly, true);
  assert.equal(model.rows.length, 1);
  assert.equal(model.rows[0].canControl, false);
});

test("tray placement stays clear of the dock at each placement and scale", () => {
  const left = trayAvoidsDock({ placement: "leftEdge", scale: 1.5, viewportHeight: 800 });
  const bottom = trayAvoidsDock({ placement: "bottomCenter", scale: 1.5, viewportHeight: 800 });
  assert.equal(left.right, 12);
  assert.equal(left.leftReserve > 300, true);
  assert.equal(bottom.maxHeight < 800 - 220, true);
});
