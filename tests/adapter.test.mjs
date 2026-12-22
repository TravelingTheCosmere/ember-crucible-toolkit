import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { adaptActor } from "../scripts/crucible/adapter.mjs";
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
