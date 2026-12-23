import assert from "node:assert/strict";
import { test } from "node:test";
import { getAdapter, listAdapters, registerAdapter, unregisterAdapter } from "../packages/command-dock/scripts/api.mjs";
import { fallbackAdapter } from "../packages/command-dock/scripts/fallback.mjs";

test("adapters register by id and the matching system wins", () => {
  unregisterAdapter("sample");
  const adapter = registerAdapter({
    id: "sample",
    systemId: "sample-system",
    adaptActor(actor) {
      return { id: actor.id, name: actor.name, abilities: [], saves: [], resources: [], actions: [], conditions: [] };
    }
  });
  assert.equal(adapter.id, "sample");
  assert.equal(getAdapter("sample-system").id, "sample");
  assert.equal(listAdapters().some((entry) => entry.id === "sample"), true);
  unregisterAdapter("sample");
});

test("systems without an adapter use the fallback snapshot", () => {
  globalThis.game = { system: { id: "unknown-system" } };
  const adapter = getAdapter();
  assert.equal(adapter.id, fallbackAdapter.id);
  const snapshot = adapter.adaptActor({
    id: "a1",
    name: "Scout",
    img: "scout.webp",
    system: {
      abilities: { might: { value: 3, label: "Might" } },
      resources: { hp: { value: 4, max: 8 } }
    },
    items: [{ id: "i1", name: "Rope", img: "rope.webp" }],
    effects: []
  });
  assert.equal(snapshot.name, "Scout");
  assert.equal(snapshot.abilities[0].id, "might");
  assert.equal(snapshot.resources[0].pct, 50);
  assert.equal(snapshot.actions[0].name, "Rope");
});

test("registerAdapter rejects an adapter without adaptActor", () => {
  assert.throws(() => registerAdapter({ id: "broken" }));
});
