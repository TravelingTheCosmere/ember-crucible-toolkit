import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const manifest = JSON.parse(readFileSync(new URL("../module.json", import.meta.url), "utf8"));
const lang = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url), "utf8"));

test("module.json has the required Foundry v14 identity", () => {
  assert.equal(manifest.id, "ember-crucible-toolkit");
  assert.equal(manifest.title, "Ember & Crucible Toolkit");
  assert.equal(manifest.version, "0.2.0");
  assert.equal(manifest.compatibility.minimum, "14.371");
  assert.equal(manifest.compatibility.verified, "14");
  assert.equal(manifest.relationships.systems[0].id, "crucible");
  assert.equal(manifest.relationships.systems[0].compatibility.minimum, "0.12.0");
  assert.equal(
    manifest.manifest,
    "https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/download/v0.2.0/module.json"
  );
  assert.equal(
    manifest.download,
    "https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/download/v0.2.0/ember-crucible-toolkit.zip"
  );
});

test("module.json credits Greywolf Games", () => {
  assert.equal(manifest.authors.length, 1);
  assert.equal(manifest.authors[0].name, "Greywolf Games");
  assert.equal(manifest.authors[0].url, "https://greywolfgames.net");
});

test("lang/en.json is valid and covers settings plus importer copy", () => {
  assert.equal(typeof lang.ECT.Setting.Hud.Name, "string");
  assert.equal(typeof lang.ECT.Importer.Title, "string");
  assert.equal(typeof lang.ECT.Dock.Panels.Skills, "string");
});

test("player-facing files stay generic", () => {
  const files = [
    "../README.md",
    "../lang/en.json",
    "../templates/hud/dock.hbs",
    "../templates/importer/dialog.hbs",
    "../templates/spellcraft/composer.hbs",
    "../templates/party/tray.hbs"
  ];
  for (const file of files) {
    const text = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.equal(/Vesper|Kaelen/.test(text), false, `${file} contains a personal character name`);
  }
});
