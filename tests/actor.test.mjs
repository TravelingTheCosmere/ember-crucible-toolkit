import assert from "node:assert/strict";
import { test } from "node:test";
import {
  partyTokenControlled,
  pinDockActor,
  resolveDockActor,
  resolvePartyActor
} from "../scripts/hud/actor.mjs";

function actor(id, type, extra = {}) {
  return { id, type, name: id, isOwner: true, ...extra };
}

function installWorld({ character = null, isGM = false, controlled = [], party = null, actors = [], follow = "select", combatant = null } = {}) {
  const byId = new Map(actors.map((entry) => [entry.id, entry]));
  globalThis.game = {
    user: { character, isGM },
    actors: {
      get: (id) => byId.get(id) ?? null,
      find: (predicate) => actors.find(predicate) ?? null,
      [Symbol.iterator]: () => actors[Symbol.iterator]()
    },
    settings: { get: (_module, key) => (key === "dockFollow" ? follow : "select") },
    combat: combatant ? { combatant: { actor: combatant } } : null
  };
  globalThis.canvas = { tokens: { controlled: controlled.map((entry) => ({ actor: entry })) } };
  globalThis.crucible = party ? { party } : {};
  globalThis.ember = {};
  pinDockActor(null);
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

test("resolvePartyActor follows Ember, Crucible, controlled group, then world group", () => {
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
  assert.equal(resolvePartyActor(), worldParty);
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
