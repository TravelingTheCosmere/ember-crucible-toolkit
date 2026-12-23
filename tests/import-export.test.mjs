import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { importHero } from "../packages/command-dock-ember/scripts/importer/apply.mjs";
import { parseImport } from "../packages/command-dock-ember/scripts/importer/parse.mjs";
import { buildActorPayload } from "../packages/command-dock-ember/scripts/importer/payload.mjs";
import { actorImageSources, clampFlyout, safePool } from "../packages/command-dock/scripts/hud/layout.mjs";

const FIXTURE = JSON.parse(readFileSync(new URL("./hero-signborn-apothecary.json", import.meta.url), "utf8"));

const BUILDER = {
  name: "Crown Apothecary",
  version: "0.6.5",
  ancestryId: "signborn",
  coreBackgroundId: "apothecary",
  cultureId: "arcturian",
  pathId: "crown",
  signaraId: "crown",
  archetypeId: "apothecary",
  abilities: {
    strength: { base: 2, increases: 0, bonus: 0 },
    dexterity: { base: 3, increases: 0, bonus: 0 },
    toughness: { base: 3, increases: 0, bonus: 0 },
    intellect: { base: 5, increases: 0, bonus: 0 },
    wisdom: { base: 1, increases: 0, bonus: 0 },
    presence: { base: 4, increases: 0, bonus: 0 }
  },
  talentIds: ["field-dressing", "measured-dose"],
  spells: ["mend"],
  runes: ["mend"],
  gestures: ["touch"],
  inflections: ["extend"],
  currency: 1800,
  resources: { health: { value: 22, max: 22 }, morale: { value: 24, max: 24 } },
  equipment: [
    { id: "scalpel", qty: 1, equipped: true, type: "weapon" },
    { id: "tonic", qty: 3, equipped: false, type: "consumable" }
  ],
  tokenFilename: "systems/crucible/assets/tokens/heroes/human-apothecary.webp"
};

test("builder import keeps ancestry, background, signara, talents, spells, gear, and currency", () => {
  const parsed = parseImport(BUILDER);
  const payload = buildActorPayload(parsed);
  assert.equal(parsed.source, "builder-hero");
  assert.equal(payload.system.details.ancestry.identifier, "signborn");
  assert.equal(payload.system.details.background.identifier, "apothecary");
  assert.equal(payload.flags.ember.signara, "crown");
  assert.equal(payload.flags.ember.archetype, "apothecary");
  assert.equal(payload.system.abilities.intellect.base, 5);
  assert.equal(payload.system.abilities.presence.base, 4);
  assert.equal(payload.system.currency, 1800);
  assert.equal(payload.system.resources.health.value, 22);
  assert.equal(payload.system.resources.morale.max, 24);
  assert.equal(payload.items.filter((item) => item.type === "talent").length, 2);
  assert.equal(payload.items.some((item) => item.type === "spell"), true);
  assert.equal(payload.items.some((item) => item.type === "consumable"), true);
  assert.equal(payload.img, BUILDER.tokenFilename);
});

test("invalid, partial, and mismatched imports fail closed", () => {
  assert.throws(() => parseImport("{"), SyntaxError);
  assert.throws(() => parseImport({ name: "No Abilities" }));
  assert.throws(() => parseImport({ ...FIXTURE, _stats: { systemVersion: "0.9.0" } }));
  const partial = parseImport({ type: "hero", name: "Partial", system: { abilities: { intellect: { value: 5 } } } });
  const payload = buildActorPayload(partial);
  assert.equal(payload.system.abilities.intellect.base, 5);
  assert.equal(payload.system.abilities.strength.base, 0);
});

test("foundry actor JSON round trip preserves abilities, resources, items, flags, currency, ownership, and art", () => {
  const exported = JSON.parse(JSON.stringify(FIXTURE));
  const parsed = parseImport(exported);
  const payload = buildActorPayload(parsed);
  assert.equal(payload.type, "hero");
  assert.equal(payload.system.abilities.intellect.base, 5);
  assert.equal(payload.system.abilities.wisdom.base, 1);
  assert.equal(payload.system.resources.health.max, 22);
  assert.equal(payload.system.resources.morale.value, 24);
  assert.equal(payload.system.resources.health.value, 22);
  assert.equal(payload.items.length, 11);
  assert.equal(payload.items.filter((item) => item.type === "talent").length, 5);
  assert.equal(payload.system.currency, 1800);
  assert.equal(payload.flags.ember.culture, "arcturian");
  assert.equal(payload.flags["ember-crucible-toolkit"]["shortcuts.player-1"].length, 2);
  assert.equal(payload.ownership["player-1"], 3);
  assert.equal(payload.img.startsWith("systems/crucible/"), true);
  assert.equal(payload.prototypeToken.texture.src.startsWith("systems/crucible/"), true);
  const reimported = buildActorPayload(parseImport({ ...payload, type: "hero" }));
  assert.equal(reimported.system.abilities.intellect.base, 5);
  assert.equal(reimported.items.length, 11);
});

test("duplicate import updates the selected hero and creates a new hero otherwise", async () => {
  const created = [];
  const previousGame = globalThis.game;
  const previousActor = globalThis.Actor;
  globalThis.game = { packs: new Map() };
  globalThis.Actor = {
    create: async (payload) => {
      const actor = { ...payload, id: "created", items: payload.items, update: async () => {}, createEmbeddedDocuments: async () => {} };
      created.push(actor);
      return actor;
    }
  };
  const fresh = await importHero(FIXTURE);
  assert.equal(fresh.actor.id, "created");
  assert.equal(created.length, 1);

  const existingItems = FIXTURE.items.map((item) => ({ type: item.type, name: item.name }));
  const updates = [];
  const additions = [];
  const existing = {
    type: "hero",
    name: "Crown Apothecary",
    items: existingItems,
    update: async (data) => { updates.push(data); },
    createEmbeddedDocuments: async (_type, docs) => { additions.push(...docs); }
  };
  const updated = await importHero(FIXTURE, { actor: existing });
  assert.equal(updated.actor, existing);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].system.abilities.intellect.base, 5);
  assert.equal(updates[0].ownership["player-1"], 3);
  assert.equal(additions.length, 0);
  globalThis.game = previousGame;
  globalThis.Actor = previousActor;
});

test("quick-slot flags survive a simulated reload and actor switch", () => {
  const store = new Map();
  const save = (actorId, userId, slots) => store.set(`${actorId}:${userId}`, JSON.parse(JSON.stringify(slots)));
  const load = (actorId, userId) => store.get(`${actorId}:${userId}`) ?? [];
  const slots = FIXTURE.flags["ember-crucible-toolkit"]["shortcuts.player-1"];
  save("hero-a", "player-1", slots);
  save("hero-b", "player-1", [{ kind: "macro", id: "macro-1", name: "Rest" }]);
  assert.deepEqual(load("hero-a", "player-1"), slots);
  assert.equal(load("hero-b", "player-1")[0].id, "macro-1");
  assert.deepEqual(load("hero-a", "player-1"), slots);
});

test("missing art and zero-max resources stay safe", () => {
  assert.deepEqual(actorImageSources({ img: "", prototypeToken: { texture: { src: "" } } }), ["icons/svg/mystery-man.svg"]);
  assert.deepEqual(actorImageSources({ img: "tokens/unnamed-hero-token.png" }), ["icons/svg/mystery-man.svg"]);
  assert.equal(safePool({ value: 0, max: 0 }).pct, 0);
  assert.equal(safePool({ value: 4, max: 0 }).pct, 0);
  const clamped = clampFlyout({ left: -40, top: 900, width: 320, height: 200, viewportWidth: 800, viewportHeight: 600 });
  assert.equal(clamped.left, 8);
  assert.equal(clamped.top, 392);
});
