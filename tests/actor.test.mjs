import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dockActorLocked,
  partyTokenControlled,
  pinDockActor,
  pinnedDockActorId,
  resolveDockActor,
  pickerActorGroups,
  resolvePartyActor,
  restoreDockPin
} from "../scripts/hud/actor.mjs";

function actor(id, type, extra = {}) {
  return { id, type, name: id, isOwner: true, ...extra };
}

function installWorld({
  character = null,
  isGM = false,
  controlled = [],
  party = null,
  actors = [],
  follow = "select",
  combatant = null,
  pinnedActorId = "",
  pinnedLocked = false
} = {}) {
  const byId = new Map(actors.map((entry) => [entry.id, entry]));
  const store = { dockFollow: follow, pinnedActorId, pinnedLocked };
  globalThis.game = {
    user: { character, isGM },
    actors: {
      get: (id) => byId.get(id) ?? null,
      find: (predicate) => actors.find(predicate) ?? null,
      [Symbol.iterator]: () => actors[Symbol.iterator]()
    },
    settings: {
      get: (_module, key) => store[key],
      set: async (_module, key, value) => {
        store[key] = value;
        return value;
      }
    },
    combat: combatant ? { combatant: { actor: combatant } } : null
  };
  globalThis.canvas = { tokens: { controlled: controlled.map((entry) => ({ actor: entry })) } };
  globalThis.crucible = party ? { party } : {};
  globalThis.ember = {};
  pinDockActor(null);
  store.pinnedActorId = pinnedActorId;
  store.pinnedLocked = pinnedLocked;
  if (pinnedActorId) restoreDockPin();
}

test("assigned hero stays on the HUD when the Party token is controlled", () => {
  const hero = actor("hero-1", "hero");
  const group = actor("party-1", "group");
  installWorld({ character: hero, controlled: [group], actors: [hero, group], party: group });
  assert.equal(resolveDockActor(), hero);
  assert.equal(partyTokenControlled(), true);
});

test("assigned hero stays on the HUD when no token is controlled", () => {
  const hero = actor("hero-1", "hero");
  installWorld({ character: hero, controlled: [], actors: [hero] });
  assert.equal(resolveDockActor(), hero);
  assert.equal(partyTokenControlled(), false);
});

test("resolvePartyActor follows Ember, Crucible, then a controlled group token", () => {
  const emberParty = actor("ember-party", "group");
  const crucibleParty = actor("crucible-party", "group");
  const controlled = actor("controlled-party", "group");
  const worldParty = actor("world-party", "group");

  installWorld({ controlled: [controlled], actors: [worldParty, controlled] });
  globalThis.ember = { system: { getParty: () => emberParty } };
  globalThis.crucible = { party: crucibleParty };
  assert.equal(resolvePartyActor(), emberParty);

  globalThis.ember = { system: { getParty: () => null } };
  assert.equal(resolvePartyActor(), crucibleParty);

  globalThis.crucible = {};
  assert.equal(resolvePartyActor(), controlled);

  installWorld({ controlled: [], actors: [worldParty] });
  assert.equal(resolvePartyActor(), null);
});

test("dockFollow character ignores the controlled token", () => {
  const hero = actor("hero-1", "hero");
  const other = actor("hero-2", "hero");
  installWorld({ character: hero, controlled: [other], actors: [hero, other], follow: "character" });
  assert.equal(resolveDockActor(), hero);
});

test("dockFollow combat prefers the active combatant", () => {
  const hero = actor("hero-1", "hero");
  const foe = actor("foe-1", "adversary");
  installWorld({ character: hero, controlled: [hero], actors: [hero, foe], follow: "combat", combatant: foe });
  assert.equal(resolveDockActor(), foe);
});

test("dockFollow selectOnly hides the hero when no hero token is controlled", () => {
  const hero = actor("hero-1", "hero");
  const group = actor("party-1", "group");
  installWorld({ character: hero, controlled: [], actors: [hero, group], follow: "selectOnly" });
  assert.equal(resolveDockActor(), null);
  installWorld({ character: hero, controlled: [group], actors: [hero, group], follow: "selectOnly", party: group });
  assert.equal(resolveDockActor(), null);
  installWorld({ character: hero, controlled: [hero], actors: [hero], follow: "selectOnly" });
  assert.equal(resolveDockActor(), hero);
});

test("GM controlling a group token does not resolve the dock to the party actor", () => {
  const group = actor("party-1", "group");
  installWorld({ character: null, isGM: true, controlled: [group], actors: [group], party: group });
  assert.equal(resolveDockActor(), null);
  assert.equal(resolvePartyActor(), group);
  assert.equal(partyTokenControlled(), true);
});

test("select mode ignores an unowned token for players and falls back to the assigned hero", () => {
  const hero = actor("hero-1", "hero");
  const foe = actor("foe-1", "adversary", { isOwner: false });
  installWorld({ character: hero, controlled: [foe], actors: [hero, foe], follow: "select" });
  assert.equal(resolveDockActor(), hero);
});

test("an unlocked pin does not override the controlled token in select mode", () => {
  const hero = actor("hero-1", "hero");
  const other = actor("hero-2", "hero");
  installWorld({ character: hero, controlled: [other], actors: [hero, other], follow: "select" });
  pinDockActor(hero.id);
  assert.equal(resolveDockActor(), other);
});

test("a locked pin keeps the chosen actor even when another token is selected", () => {
  const hero = actor("hero-1", "hero");
  const other = actor("hero-2", "hero");
  installWorld({ character: hero, controlled: [other], actors: [hero, other], follow: "select" });
  pinDockActor(hero.id, { locked: true });
  assert.equal(dockActorLocked(), true);
  assert.equal(resolveDockActor(), hero);
});

test("reload restores the persisted pin and falls back to a single owned hero", () => {
  const hero = actor("hero-1", "hero");
  installWorld({ character: null, controlled: [], actors: [hero], pinnedActorId: "hero-1", pinnedLocked: false });
  restoreDockPin();
  assert.equal(pinnedDockActorId(), "hero-1");
  assert.equal(resolveDockActor(), hero);

  installWorld({ character: null, controlled: [], actors: [hero] });
  assert.equal(resolveDockActor(), hero);
});

test("GM picker includes scene actors, heroes, and adversaries", () => {
  const hero = actor("hero-1", "hero");
  const npc = actor("npc-1", "adversary", { isOwner: true });
  installWorld({ character: hero, isGM: true, actors: [hero, npc] });
  globalThis.canvas = { tokens: { controlled: [], placeables: [{ actor: npc }] } };
  const groups = pickerActorGroups();
  assert.equal(groups.some((group) => group.id === "scene" && group.actors[0] === npc), true);
  assert.equal(groups.some((group) => group.id === "heroes" && group.actors[0] === hero), true);
  installWorld({ character: hero, controlled: [npc], actors: [hero, npc], follow: "select" });
  assert.equal(resolveDockActor(), npc);
});

test("fallback uses the first owned party member when no hero is assigned", () => {
  const member = actor("hero-9", "hero");
  const group = actor("party-1", "group", {
    system: { members: [{ actor: member }] }
  });
  installWorld({ character: null, isGM: true, controlled: [], actors: [member, group], party: group });
  assert.equal(resolveDockActor(), member);
});
