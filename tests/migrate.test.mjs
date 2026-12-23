import assert from "node:assert/strict";
import { test } from "node:test";
import { migrateFromToolkit } from "../packages/command-dock/scripts/migrate.mjs";
import { migrateImporterSetting } from "../packages/command-dock-ember/scripts/migrate.mjs";

test("migration copies legacy dock settings and shortcut flags once", async () => {
  const settings = new Map([["command-dock.migratedFromToolkit", false]]);
  const actorFlags = {};
  const actor = {
    flags: { "ember-crucible-toolkit": { "shortcuts.user-1": [{ kind: "skill", skill: "athletics" }] } },
    getFlag(scope, key) { return actorFlags[`${scope}.${key}`]; },
    async setFlag(scope, key, value) { actorFlags[`${scope}.${key}`] = value; }
  };
  globalThis.game = {
    user: { isGM: true },
    actors: [actor],
    settings: {
      storage: {
        get(scope) {
          if (scope !== "world" && scope !== "client") return [];
          return [{ key: "ember-crucible-toolkit.hudEnabled", value: "false" }, { key: "ember-crucible-toolkit.dockScale", value: "1.2" }];
        }
      },
      get(moduleId, key) { return settings.get(`${moduleId}.${key}`); },
      async set(moduleId, key, value) { settings.set(`${moduleId}.${key}`, value); }
    }
  };

  const first = await migrateFromToolkit();
  assert.equal(first.migrated, true);
  assert.equal(settings.get("command-dock.hudEnabled"), false);
  assert.equal(settings.get("command-dock.dockScale"), 1.2);
  assert.equal(actorFlags["command-dock.shortcuts.user-1"][0].skill, "athletics");
  assert.equal(actor.flags["ember-crucible-toolkit"]["shortcuts.user-1"].length, 1);

  const second = await migrateFromToolkit();
  assert.equal(second.migrated, false);
  assert.equal(second.reason, "already");
});

test("ember migration copies the legacy importer setting", async () => {
  const settings = new Map([["command-dock-ember.migratedFromToolkit", false]]);
  globalThis.game = {
    user: { isGM: true },
    settings: {
      storage: {
        get: () => [{ key: "ember-crucible-toolkit.importerEnabled", value: "false" }]
      },
      get(moduleId, key) { return settings.get(`${moduleId}.${key}`); },
      async set(moduleId, key, value) { settings.set(`${moduleId}.${key}`, value); }
    }
  };
  const result = await migrateImporterSetting();
  assert.equal(result.migrated, true);
  assert.equal(settings.get("command-dock-ember.importerEnabled"), false);
});
