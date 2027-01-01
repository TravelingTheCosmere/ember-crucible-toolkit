import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const dock = JSON.parse(readFileSync(new URL("../packages/command-dock/module.json", import.meta.url), "utf8"));
const ember = JSON.parse(readFileSync(new URL("../packages/command-dock-ember/module.json", import.meta.url), "utf8"));
const lang = JSON.parse(readFileSync(new URL("../packages/command-dock/lang/en.json", import.meta.url), "utf8"));

test("both manifests have Foundry v14 identity and separate downloads", () => {
  assert.equal(dock.id, "command-dock");
  assert.equal(dock.title, "Command Dock");
  assert.equal(dock.version, "0.7.2");
  assert.equal(dock.compatibility.minimum, "14.371");
  assert.equal(dock.compatibility.verified, "14");
  assert.equal(dock.relationships.systems[0].id, "crucible");
  assert.equal(dock.relationships.systems[0].compatibility.minimum, "0.12.0");
  assert.equal(dock.manifest, "https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/latest/download/command-dock.json");
  assert.equal(dock.download, "https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/download/v0.7.2/command-dock.zip");

  assert.equal(ember.id, "command-dock-ember");
  assert.equal(ember.title, "Command Dock: Ember");
  assert.equal(ember.version, "0.7.2");
  assert.equal(ember.relationships.requires[0].id, "command-dock");
  assert.equal(ember.url, "https://github.com/TravelingTheCosmere/command-dock-ember");
  assert.equal(ember.manifest, "https://github.com/TravelingTheCosmere/command-dock-ember/releases/latest/download/command-dock-ember.json");
  assert.equal(ember.download, "https://github.com/TravelingTheCosmere/command-dock-ember/releases/download/v0.7.2/command-dock-ember.zip");
});

test("both manifests credit Greywolf Games", () => {
  for (const manifest of [dock, ember]) {
    assert.equal(manifest.authors.length, 1);
    assert.equal(manifest.authors[0].name, "Greywolf Games");
    assert.equal(manifest.authors[0].url, "https://greywolfgames.net");
  }
});

test("lang covers settings plus dock copy", () => {
  assert.equal(typeof lang.ECT.Setting.Hud.Name, "string");
  assert.equal(typeof lang.ECT.Dock.Panels.Skills, "string");
  const emberLang = JSON.parse(readFileSync(new URL("../packages/command-dock-ember/lang/en.json", import.meta.url), "utf8"));
  assert.equal(typeof emberLang.ECT.Importer.Title, "string");
});

test("player-facing files stay generic", () => {
  const files = [
    "../README.md",
    "../packages/command-dock/lang/en.json",
    "../packages/command-dock/templates/hud/dock.hbs",
    "../packages/command-dock-ember/templates/importer/dialog.hbs"
  ];
  for (const file of files) {
    const text = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.equal(/Vesper|Kaelen/.test(text), false, `${file} contains a personal character name`);
  }
});

test("both manifests link the changelog and the add-on declares its dependency manifest and Crucible", () => {
  assert.equal(dock.changelog, "https://github.com/TravelingTheCosmere/ember-crucible-toolkit/blob/main/CHANGELOG.md");
  assert.equal(ember.changelog, "https://github.com/TravelingTheCosmere/command-dock-ember/blob/main/CHANGELOG.md");
  const required = ember.relationships.requires[0];
  assert.equal(required.manifest, "https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/latest/download/command-dock.json");
  assert.equal(required.compatibility.minimum, "0.7.0");
  assert.equal(ember.relationships.systems[0].id, "crucible");
  assert.equal(ember.relationships.systems[0].type, "system");
  assert.equal(ember.relationships.systems[0].compatibility.minimum, "0.12.0");
  const emberReadme = readFileSync(new URL("../packages/command-dock-ember/README.md", import.meta.url), "utf8");
  assert.equal(emberReadme.includes("Command Dock: Crucible"), false);
});
