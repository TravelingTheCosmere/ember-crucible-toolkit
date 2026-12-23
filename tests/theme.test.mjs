import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { activeTheme, registerTheme, setTheme } from "../packages/command-dock/scripts/api.mjs";
import { themeId } from "../packages/command-dock-ember/scripts/settings.mjs";

test("theme registration API switches the active theme class", () => {
  const classes = new Set();
  globalThis.document = {
    body: {
      dataset: {},
      classList: {
        add: (name) => classes.add(name),
        remove: (name) => classes.delete(name)
      }
    }
  };
  registerTheme({ id: "ember", label: "Ember", className: "cd-theme-ember" });
  registerTheme({ id: "neutral", label: "Neutral", className: "cd-theme-neutral" });
  assert.equal(setTheme("ember"), "ember");
  assert.equal(activeTheme().id, "ember");
  assert.equal(classes.has("cd-theme-ember"), true);
  assert.equal(setTheme("neutral"), "neutral");
  assert.equal(classes.has("cd-theme-ember"), false);
  assert.equal(classes.has("cd-theme-neutral"), true);
});

test("Ember theme defaults to Ember and can switch to Neutral", () => {
  globalThis.game = { settings: { get: () => undefined } };
  assert.equal(themeId(), "ember");
  globalThis.game = { settings: { get: (_module, key) => (key === "theme" ? "neutral" : undefined) } };
  assert.equal(themeId(), "neutral");
  const source = readFileSync(new URL("../packages/command-dock-ember/scripts/settings.mjs", import.meta.url), "utf8");
  assert.match(source, /default: "ember"/);
  assert.match(source, /neutral: "EMBER.Setting.Theme.Neutral"/);
});
