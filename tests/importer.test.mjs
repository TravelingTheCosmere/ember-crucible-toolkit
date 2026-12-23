import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { parseImport, summarizeParsed } from "../packages/command-dock-ember/scripts/importer/parse.mjs";
import { buildActorPayload } from "../packages/command-dock-ember/scripts/importer/payload.mjs";
import { SAMPLE_HERO } from "./hero-sample.mjs";

function loadActorFixtures() {
  const dir = new URL("./fixtures/", import.meta.url);
  if (!existsSync(dir)) return [SAMPLE_HERO];
  const files = readdirSync(dir).filter((name) => name.startsWith("actor-fixture-") && name.endsWith(".json"));
  if (!files.length) return [SAMPLE_HERO];
  return files.map((name) => JSON.parse(readFileSync(new URL(name, dir), "utf8")));
}

test("parser accepts Crucible hero actor JSON fixtures", () => {
  const fixtures = loadActorFixtures();
  assert.equal(fixtures.length >= 1, true);
  for (const actor of fixtures) {
    const parsed = parseImport(actor);
    const payload = buildActorPayload(parsed);
    assert.equal(parsed.source, "foundry-actor");
    assert.equal(payload.type, "hero");
    assert.equal(payload.name, parsed.name);
    assert.equal(payload.system.abilities.strength.base >= 0, true);
    assert.equal(payload.items.length, parsed.items.length);
    assert.equal(summarizeParsed(parsed).talents > 0, true);
  }
});

test("parser accepts an Ember builder hero object and keeps spellcraft lists", () => {
  const parsed = parseImport({
    name: "Unnamed Hero",
    ancestryId: "human",
    abilities: { strength: { base: 2, increases: 0, bonus: 0 } },
    talentIds: ["talentone000000"],
    equipment: [{ id: "rope", qty: 1, equipped: false, type: "tool" }],
    training: { athletics: 2 },
    runes: ["earth"],
    gestures: ["touch"],
    inflections: ["extend"],
    cultureId: "emberculture",
    pathId: "emberpath"
  });
  const payload = buildActorPayload(parsed);
  assert.equal(parsed.source, "builder-hero");
  assert.equal(payload.flags.ember.culture, "emberculture");
  assert.equal(payload.flags.ember.path, "emberpath");
  assert.deepEqual(parsed.runes, ["earth"]);
  assert.equal(payload.items.length, 2);
});

test("parser rejects non-hero actor JSON", () => {
  assert.throws(() => parseImport({ type: "adversary", name: "Foe", system: { abilities: {} } }));
});
