import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { durationLabel } from "../packages/command-dock/scripts/hud/portrait-drop.mjs";

test("durationLabel formats 0, negative, 1, and multi-round durations cleanly", () => {
  assert.equal(durationLabel({ duration: { remaining: 0, units: "rounds", label: "0 Rounds" } }), "This Round");
  assert.equal(durationLabel({ duration: { remaining: 0, rounds: 1 } }), "This Round");
  assert.equal(durationLabel({ duration: { remaining: 0, units: "turns", label: "0 Turns" } }), "This Turn");
  assert.equal(durationLabel({ duration: { remaining: -1, units: "rounds", label: "1 Round Ago" } }), "Expired");
  assert.equal(durationLabel({ duration: { remaining: -3, rounds: 1 } }), "Expired");
  assert.equal(durationLabel({ duration: { remaining: 1, units: "rounds" } }), "1 Round");
  assert.equal(durationLabel({ duration: { remaining: 2, units: "rounds" } }), "2 Rounds");
  assert.equal(durationLabel({ duration: { remaining: 1, turns: 1 } }), "1 Turn");
  assert.equal(durationLabel({ duration: { remaining: 4, turns: 4 } }), "4 Turns");
});

test("durationLabel normalizes Foundry string labels when no numeric remaining is set", () => {
  assert.equal(durationLabel({ duration: { label: "0 Rounds" } }), "This Round");
  assert.equal(durationLabel({ duration: { label: "0 Turns" } }), "This Turn");
  assert.equal(durationLabel({ duration: { label: "1 Round Ago" } }), "Expired");
  assert.equal(durationLabel({ duration: { label: "2 Rounds Ago" } }), "Expired");
  assert.equal(durationLabel({ duration: { label: "Until Rest" } }), "Until Rest");
  assert.equal(durationLabel({ duration: { label: "None" } }), "");
});

test("HUD, Ember theme, and Encounter Tray use rounded frames and warmer surface depth", () => {
  const hudCss = readFileSync(new URL("../packages/command-dock/styles/hud.css", import.meta.url), "utf8");
  const trayCss = readFileSync(new URL("../packages/command-dock/styles/tray.css", import.meta.url), "utf8");
  const emberCss = readFileSync(new URL("../packages/command-dock-ember/styles/ember.css", import.meta.url), "utf8");

  assert.match(hudCss, /--ect-radius:\s*9px;/);
  assert.match(hudCss, /--ect-radius-sm:\s*6px;/);
  assert.match(hudCss, /--ect-radius-pill:\s*999px;/);
  assert.match(trayCss, /border-radius:\s*10px;/);
  assert.match(trayCss, /\.eet-tray-row\.is-current/);
  assert.match(emberCss, /--ect-plate-image:\s*linear-gradient/);
  assert.match(emberCss, /--eet-plate-image:\s*linear-gradient/);
});
