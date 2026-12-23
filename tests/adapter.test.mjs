import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { adaptActor } from "../packages/command-dock/scripts/crucible/adapter.mjs";
import { SAMPLE_HERO } from "./hero-sample.mjs";

function loadActorFixtures() {
  const dir = new URL("./fixtures/", import.meta.url);
  if (!existsSync(dir)) return [SAMPLE_HERO];
  const files = readdirSync(dir).filter((name) => name.startsWith("actor-fixture-") && name.endsWith(".json"));
  if (!files.length) return [SAMPLE_HERO];
  return files.map((name) => JSON.parse(readFileSync(new URL(name, dir), "utf8")));
}

test("adapter reads Crucible hero resources, skills, attacks, and talents", () => {
  for (const actor of loadActorFixtures()) {
    const snapshot = adaptActor(actor);
    assert.equal(snapshot.name, actor.name);
    assert.equal(snapshot.type, "hero");
    assert.equal(typeof snapshot.resources.health.value, "number");
    assert.equal(typeof snapshot.resources.wounds.value, "number");
    assert.equal(typeof snapshot.resources.focus.value, "number");
    assert.equal(typeof snapshot.resources.action.value, "number");
    assert.equal(snapshot.attacks.some((item) => item.type === "weapon"), true);
    assert.equal(snapshot.talents.length > 0, true);
    assert.equal(snapshot.skills.some((skill) => skill.id === "athletics"), true);
    assert.equal(snapshot.gear.length > 0, true);
    assert.equal(Array.isArray(snapshot.conditions), true);
  }
});

test("adapter prefers prepared ability and resource maxima when present", () => {
  const snapshot = adaptActor({
    name: "Test Hero",
    type: "hero",
    system: {
      abilities: { strength: { value: 4, base: 1 } },
      resources: {
        health: { value: 10, max: 20 },
        wounds: { value: 1, max: 30 },
        focus: { value: 2, max: 5 },
        action: { value: 3, max: 6 }
      },
      training: { athletics: { points: 2, rank: 1, score: 5 } }
    },
    items: [
      { _id: "w1", name: "Shortbow", type: "weapon", img: "icons/weapons/bows/shortbow-leather.webp", system: { quantity: 1 } },
      { _id: "t1", name: "Quick Draw", type: "talent", system: { actions: [{ id: "qd", name: "Quick Draw", tags: ["reaction"] }] } }
    ],
    statuses: ["guarded"]
  });

  assert.equal(snapshot.abilities.strength.value, 4);
  assert.equal(snapshot.resources.health.max, 20);
  assert.equal(snapshot.resources.action.value, 3);
  assert.equal(snapshot.skills.find((skill) => skill.id === "athletics").score, 5);
  assert.equal(snapshot.attacks[0].name, "Shortbow");
  assert.equal(snapshot.reactions[0].name, "Quick Draw");
  assert.equal(snapshot.conditions[0].id, "guarded");
  assert.equal(snapshot.woundThreshold, 12);
  assert.equal(snapshot.defenses.physical, 8);
});

test("adapter normalizes action tags from sets, objects, strings, and missing values", () => {
  const cases = [
    new Set(["attack"]),
    { activation: { ap: 2 }, attack: true },
    "attack",
    null,
    undefined,
    ["attack"]
  ];
  for (const tags of cases) {
    const snapshot = adaptActor({
      name: "Test Hero",
      type: "hero",
      system: {},
      items: [{
        _id: "gear-1",
        name: "Focus Charm",
        type: "loot",
        system: { actions: [{ id: "strike", name: "Strike", tags }] }
      }]
    });
    const tagged = tags === "attack" || tags == null ? tags === "attack" : true;
    if (tags == null) assert.equal(snapshot.attacks.length, 0);
    else assert.equal(snapshot.attacks.some((item) => item.name === "Focus Charm"), tagged);
    assert.equal(Array.isArray(snapshot.items[0].actions[0].tags), true);
  }

  const reaction = adaptActor({
    name: "Test Hero",
    type: "hero",
    items: [{ _id: "t1", name: "Quick Draw", type: "talent", system: { actions: { qd: { id: "qd", name: "Quick Draw", tags: new Set(["reaction"]) } } } }]
  });
  assert.equal(reaction.reactions[0].name, "Quick Draw");
});

test("adapter reads statuses, items, and effects from Foundry collections", () => {
  const weapon = { id: "w1", name: "Shortbow", type: "weapon", system: { quantity: 1, actions: [{ id: "shot", name: "Shot", tags: ["attack"] }] } };
  const effect = { id: "e1", name: "Guarded", img: "", disabled: false, statuses: new Set(["guarded"]) };
  const items = {
    contents: [weapon],
    [Symbol.iterator]: function* iterator() { yield weapon; }
  };
  const effects = {
    contents: [effect],
    [Symbol.iterator]: function* iterator() { yield effect; }
  };
  const snapshot = adaptActor({
    name: "Test Hero",
    type: "hero",
    system: {},
    items,
    effects,
    statuses: new Set(["guarded"])
  });
  assert.equal(snapshot.attacks[0].name, "Shortbow");
  assert.equal(snapshot.conditions.length, 1);
  assert.equal(snapshot.conditions[0].id, "guarded");
  assert.equal(snapshot.conditions[0].name, "Guarded");
});

test("adapter exposes Crucible default actions separately from item actions", () => {
  const weapon = { id: "w1", name: "Shortbow", type: "weapon", system: { equipped: true, actions: [] } };
  const snapshot = adaptActor({
    name: "Kagura",
    type: "hero",
    system: {
      abilities: { strength: { value: 4 } }
    },
    items: [
      weapon,
      { id: "c1", name: "Healing Draught", type: "consumable", system: { actions: [{ id: "drink", name: "Drink" }] } },
      { id: "t1", name: "Quick Draw", type: "talent", system: { actions: [{ id: "qd", name: "Quick Draw", tags: ["reaction"] }] } }
    ],
    actions: {
      strike: { id: "strike", name: "Strike", img: "strike.webp" },
      move: { id: "move", name: "Move" },
      recover: { id: "recover", name: "Recover" },
      "drink.c1": { id: "drink", name: "Drink", item: { id: "c1" } },
      qd: { id: "qd", name: "Quick Draw", item: { id: "t1" } }
    }
  });
  assert.deepEqual(snapshot.defaultActions.map((row) => row.id), ["strike", "move", "recover"]);
  assert.equal(snapshot.attacks[0].actions.length, 0);
  assert.equal(snapshot.actions[0].actionKey, "drink.c1");
  assert.equal(snapshot.reactions[0].id, "qd");
  assert.equal(snapshot.abilities.strength.value, 4);
});

test("adapter marks stackable and equippable gear for the flyout", () => {
  const snapshot = adaptActor({
    name: "Test Hero",
    type: "adversary",
    system: {
      abilities: { strength: { value: 3 }, dexterity: { value: 2 } },
      resources: { health: { value: 8, max: 8 }, morale: { value: 6, max: 6 } }
    },
    items: [
      { id: "w1", name: "Club", type: "weapon", system: { quantity: 1, equipped: true, properties: new Set() } },
      { id: "c1", name: "Arrows", type: "consumable", system: { quantity: 6, properties: ["stackable"] } },
      { id: "t1", name: "Glyphweaver's Toolkit", type: "tool", system: { quantity: 1, properties: [] } }
    ]
  });
  assert.equal(snapshot.type, "adversary");
  assert.equal(snapshot.gear.find((item) => item.id === "w1").equippable, true);
  assert.equal(snapshot.gear.find((item) => item.id === "w1").stackable, false);
  assert.equal(snapshot.gear.find((item) => item.id === "c1").stackable, true);
  assert.equal(snapshot.gear.find((item) => item.id === "t1").stackable, false);
  assert.equal(Number.isFinite(snapshot.abilities.strength.value), true);
});

test("adapter reads Crucible physical defense and wound threshold totals", () => {
  const snapshot = adaptActor({
    name: "Test Hero",
    type: "hero",
    system: {
      defenses: {
        physical: { total: 16 },
        wounds: { total: 14 }
      }
    },
    items: []
  });
  assert.equal(snapshot.defenses.physical, 16);
  assert.equal(snapshot.woundThreshold, 14);
});
