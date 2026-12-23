import assert from "node:assert/strict";
import { test } from "node:test";
import { castComposedSpell } from "../scripts/spellcraft/cast.mjs";
import { knownComponents, previewSpell, readFavorites, spellId } from "../scripts/spellcraft/compose.mjs";

const caster = {
  id: "hero-1",
  isOwner: true,
  system: {
    abilities: {
      intellect: { value: 4 },
      presence: { value: 2 },
      wisdom: { value: 3 }
    }
  },
  grimoire: {
    runes: new Map([["flame", { id: "flame" }]]),
    gestures: new Map([["touch", { id: "touch" }], ["arrow", { id: "arrow" }]]),
    inflections: new Map([["reach", { id: "reach" }]])
  },
  items: [
    { id: "rune-1", name: "Runesmith Flame", type: "loot", system: { spellcraft: "flame" }, flags: { ember: { runesmith: true } } }
  ],
  flags: {},
  getFlag(_scope, key) { return this.flags[key]; },
  async setFlag(_scope, key, value) { this.flags[key] = value; }
};

test("spell ids follow Crucible spell.rune.gesture.inflection", () => {
  assert.equal(spellId({ rune: "flame", gesture: "touch" }), "spell.flame.touch.none");
  assert.equal(spellId({ rune: "flame", gesture: "arrow", inflection: "reach" }), "spell.flame.arrow.reach");
});

test("composer preview adds gesture and inflection cost, reach range, and target DC", () => {
  const preview = previewSpell(caster, { rune: "flame", gesture: "touch", inflection: "reach" }, {
    target: { system: { defenses: { reflex: { total: 16 } } } }
  });
  assert.equal(preview.ready, true);
  assert.equal(preview.cost.action, 3);
  assert.equal(preview.cost.focus, 2);
  assert.equal(preview.range, 2);
  assert.equal(preview.damage.base, 4);
  assert.equal(preview.damage.type, "fire");
  assert.equal(preview.defense, "reflex");
  assert.equal(preview.dc, 16);
  assert.equal(preview.attackBonus, 3);
});

test("known components read the grimoire, owned spellcraft items, and runesmith runes", () => {
  const known = knownComponents(caster);
  assert.equal(known.runes.some((rune) => rune.id === "flame"), true);
  assert.equal(known.gestures.some((gesture) => gesture.id === "touch"), true);
  assert.equal(known.inflections.some((inflection) => inflection.id === "reach"), true);
  assert.equal(known.runesmith[0].id, "flame");
});

test("favorites stay on the actor flag and casting uses CrucibleSpellAction.fromId", async () => {
  caster.flags.spellFavorites = [{ id: "spell.flame.touch.none", name: "flame touch" }];
  assert.equal(readFavorites(caster)[0].id, "spell.flame.touch.none");
  const calls = [];
  globalThis.crucible = {
    api: {
      models: {
        CrucibleSpellAction: {
          fromId(id, context) {
            calls.push({ id, actor: context.actor.id });
            return { use: async () => calls.push("used") };
          }
        }
      }
    }
  };
  assert.equal(await castComposedSpell(caster, { rune: "flame", gesture: "touch" }), true);
  assert.deepEqual(calls, [{ id: "spell.flame.touch.none", actor: "hero-1" }, "used"]);
  delete globalThis.crucible;
});
