import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { abilityBonusFromValue, adaptParty, resolveLiveActionId } from "../packages/command-dock/scripts/crucible/adapter.mjs";
import { abilityCheckBonus, saveCheckSpec, useHudItem } from "../packages/command-dock/scripts/hud/actions.mjs";
import { nextTravelPace, travelPaces } from "../packages/command-dock/scripts/hud/model.mjs";

const dockSource = readFileSync(new URL("../packages/command-dock/scripts/hud/dock.mjs", import.meta.url), "utf8");
const mainSource = readFileSync(new URL("../packages/command-dock/scripts/main.mjs", import.meta.url), "utf8");
const cssSource = readFileSync(new URL("../packages/command-dock/styles/hud.css", import.meta.url), "utf8");
const panelSource = readFileSync(new URL("../packages/command-dock/templates/hud/panel.hbs", import.meta.url), "utf8");

test("weapon clicks invoke Strike and item actions resolve live Crucible keys", async () => {
  const weapon = { id: "w1", type: "weapon", name: "Shortbow", sheet: { render() { this.opened = true; } } };
  const draught = { id: "c1", type: "consumable", name: "Draught", system: { actions: [{ id: "drink" }] }, sheet: { render() { this.opened = true; } } };
  const calls = [];
  const actor = {
    actions: {
      strike: { id: "strike", usage: {} },
      "drink.c1": { id: "drink", item: draught }
    },
    items: { get: (id) => (id === "w1" ? weapon : draught) },
    async useAction(id, options) {
      calls.push({ id, options });
    }
  };

  assert.equal(resolveLiveActionId(actor, draught, "drink"), "drink.c1");
  globalThis.game = { user: { targets: new Set([{ id: "token-1" }]) }, i18n: { localize: (key) => key } };
  globalThis.canvas = { scene: { id: "scene-1" }, ready: true };
  await useHudItem(actor, weapon);
  await useHudItem(actor, draught);
  assert.equal(calls[0].id, "strike");
  assert.equal(actor.actions.strike.usage.weaponChoice, "w1");
  assert.equal(calls[1].id, "drink.c1");

  const unequipped = { id: "t9", type: "talent", system: { actions: [{ id: "missing" }] }, sheet: { render() { this.opened = true; } } };
  await useHudItem(actor, unequipped);
  assert.equal(unequipped.sheet.opened, true);
});

test("ability fallback uses Crucible half-value bonuses and saves keep the defense DC", () => {
  const actor = {
    system: {
      abilities: { strength: { value: 5 } },
      defenses: { fortitude: { total: 14, bonus: 3 } }
    }
  };
  assert.equal(abilityBonusFromValue(5), 3);
  assert.equal(abilityCheckBonus(actor, "strength"), 3);
  assert.equal(abilityCheckBonus({ getAbilityBonus: () => 2, system: actor.system }, "strength"), 2);
  assert.deepEqual(saveCheckSpec(actor, "fortitude"), { bonus: 4, dc: 14 });
  assert.equal(saveCheckSpec({ system: { abilities: { dexterity: { value: 4 }, intellect: { value: 2 } }, defenses: { reflex: { total: 12 } } } }, "reflex").bonus, 2);
});

test("travel pace cycling skips hidden", () => {
  globalThis.CONFIG = {
    CRUCIBLE: {
      ACTOR: {
        TRAVEL_PACES: {
          hidden: { id: "hidden", order: 1 },
          slow: { id: "slow", order: 2 },
          normal: { id: "normal", order: 3 },
          fast: { id: "fast", order: 4 }
        }
      }
    }
  };
  assert.deepEqual(travelPaces(), ["slow", "normal", "fast"]);
  assert.equal(nextTravelPace("normal"), "fast");
  assert.equal(nextTravelPace("fast"), "slow");
  assert.equal(nextTravelPace("hidden"), "slow");
});

test("HUD sources cover refresh hooks, resource alteration, and client-only hero picking", () => {
  for (const hook of [
    "createItem",
    "updateItem",
    "deleteItem",
    "createActiveEffect",
    "updateActiveEffect",
    "deleteActiveEffect",
    "updateUser",
    "deleteActor",
    "deleteToken",
    "combatTurnChange",
    "deleteCombat",
    "renderHotbar"
  ]) {
    assert.match(mainSource, new RegExp(`"${hook}"`));
  }
  assert.match(dockSource, /alterResources/);
  assert.doesNotMatch(dockSource, /user\.update\(\{\s*character/);
  assert.match(dockSource, /useAction\("strike"|useHudItem/);
  assert.match(panelSource, /snapshot\.defaultActions/);
  assert.match(panelSource, /data-action="useActorAction"/);
  assert.match(panelSource, /ECT\.Dock\.TalentsSpells/);
});

test("adaptParty resolves Crucible members from arrays, maps, collections, and objects", () => {
  const hero = { id: "hero-1", name: "Sample Hero", type: "hero", img: "hero.webp", system: { resources: { health: { value: 10, max: 12 }, morale: { value: 8, max: 10 } } } };
  globalThis.game = { actors: { get: (id) => (id === "hero-1" ? hero : null) } };
  globalThis.fromUuidSync = (uuid) => (uuid === "Actor.hero-1" ? hero : null);

  const shapes = [
    [{ actorId: "hero-1", quantity: 1, actor: hero }],
    [{ actorId: "hero-1", quantity: 1 }],
    ["hero-1"],
    ["Actor.hero-1"],
    new Map([["hero-1", { actorId: "hero-1", quantity: 1 }]]),
    { hero1: { actorId: "hero-1", quantity: 1, actor: hero } }
  ];

  class FakeCollection extends Map {}
  shapes.push(new FakeCollection([["m1", { actorId: "hero-1", quantity: 1 }]]));

  for (const members of shapes) {
    const adapted = adaptParty({ id: "party-1", name: "Sample Party", system: { members } });
    assert.equal(adapted.members.length, 1, `failed for ${members?.constructor?.name ?? typeof members}`);
    assert.equal(adapted.members[0].id, "hero-1");
  }

  const fromActors = adaptParty({
    id: "party-1",
    name: "Sample Party",
    system: { members: [], actors: new Set([hero]) }
  });
  assert.equal(fromActors.members[0].id, "hero-1");
});

test("party drawer keeps player recover/rest on the hero and pace read-only without ownership", () => {
  assert.match(dockSource, /game\.user\?\.isGM \? "ECT\.Party\.GroupRecover"/);
  assert.match(dockSource, /useActorAction\(hero, kind/);
  assert.match(dockSource, /game\.user\.isGM \|\| party\.isOwner/);
  const panelSource = readFileSync(new URL("../packages/command-dock/templates/hud/panel.hbs", import.meta.url), "utf8");
  assert.match(panelSource, /ect-pace-readonly/);
  assert.match(panelSource, /party\.recoverLabel/);
});

test("macro bar slots are 2.5rem with icon, key badge, and tooltip markup", () => {
  assert.match(cssSource, /--ect-macro: 2\.5rem;/);
  assert.match(cssSource, /\.ect-macro img \{[\s\S]*object-fit: contain;/);
  assert.match(cssSource, /\.ect-macro-key \{/);
  const dockTemplate = readFileSync(new URL("../packages/command-dock/templates/hud/dock.hbs", import.meta.url), "utf8");
  assert.match(dockTemplate, /data-tooltip="\{\{this\.name\}\}"/);
  assert.match(dockTemplate, /ect-macro-key/);
});

test("dock CSS keeps panel coordinates independent of a transform containing block", () => {
  const dockRule = cssSource.match(/\.ect-dock \{\n(?:.*\n)*?\}/)?.[0] ?? "";
  assert.match(cssSource, /transform: scale\(var\(--ect-dock-scale/);
  assert.match(cssSource, /\.ect-dock\[data-placement="leftEdge"\]/);
  assert.match(cssSource, /\.ect-panel \{\s*position: absolute;/);
  assert.match(cssSource, /body\.ect-hide-hotbar #hotbar \{\s*display: none !important;/);
  assert.match(cssSource, /body\.ect-hud-active #players/);
  assert.match(cssSource, /\.ect-dock\.ect-left > \.ect-rail \{ grid-column: 1; grid-row: 1; \}/);
  assert.match(cssSource, /\.ect-dock\.ect-left > \.ect-macros \{ grid-column: 1; grid-row: 8; \}/);
  assert.match(cssSource, /#ect-dock\[data-placement="leftEdge"\]/);
  assert.match(cssSource, /display: flex !important;/);
  assert.match(cssSource, /\.ect-dock\.ect-bottom-center \{/);
  assert.match(cssSource, /\.ect-corner\.tr \{[^}]*scaleX\(-1\)/);
  assert.match(cssSource, /\.ect-corner\.br \{[^}]*scale\(-1\)/);
});
