import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { clampTrayPosition, sidebarReserve, trayAvoidsDock } from "../packages/command-dock/scripts/tray/layout.mjs";
import { buildTrayModel } from "../packages/command-dock/scripts/tray/tray-data.mjs";
import { addTraySceneControl } from "../packages/command-dock/scripts/tray/controls.mjs";

function hero(id, name, owned = true) {
  return {
    id,
    name,
    type: "hero",
    img: "",
    isOwner: owned,
    system: {
      resources: { health: { value: 12, max: 20 }, morale: { value: 9, max: 18 } },
      defenses: { physical: { total: 14 }, fortitude: { total: 13 }, reflex: { total: 15 }, willpower: { total: 12 } }
    },
    effects: []
  };
}

test("tray default position stays left of the expanded and collapsed sidebar", () => {
  const expanded = trayAvoidsDock({ dockPresent: false, sidebarWidth: 332, viewportWidth: 1280, viewportHeight: 800 });
  assert.equal(expanded.right, 344);
  assert.ok(expanded.right > 12);
  const collapsed = trayAvoidsDock({ dockPresent: false, sidebarWidth: 32, viewportWidth: 1280, viewportHeight: 800 });
  assert.equal(collapsed.right, 44);
});

test("saved tray positions are clamped left of the sidebar and inside the viewport", () => {
  const clamped = clampTrayPosition({
    left: 1200,
    top: -20,
    width: 280,
    height: 200,
    viewportWidth: 1280,
    viewportHeight: 800,
    sidebarWidth: 332
  });
  assert.equal(clamped.left, 1280 - 332 - 12 - 280);
  assert.equal(clamped.top, 12);
  assert.ok(clamped.left + 280 <= 1280 - 332 - 12);
});

test("sidebar reserve uses the live sidebar box and falls back to the tab bar", () => {
  const expanded = sidebarReserve({
    sidebar: { getBoundingClientRect: () => ({ width: 340, left: 940 }), classList: { contains: () => false } },
    tabs: { getBoundingClientRect: () => ({ width: 32, left: 1248 }) },
    expanded: true,
    viewportWidth: 1280
  });
  assert.equal(expanded, 340);
  const collapsed = sidebarReserve({
    sidebar: { getBoundingClientRect: () => ({ width: 0, left: 1280 }), classList: { contains: () => true } },
    tabs: { getBoundingClientRect: () => ({ width: 32, left: 1248 }) },
    expanded: false,
    viewportWidth: 1280
  });
  assert.equal(collapsed, 32);
});

test("players see the tray party strip and visible encounter rows", () => {
  const ally = hero("hero-1", "Party Hero");
  const owned = hero("hero-2", "Owned Hero");
  const foe = { ...hero("foe-1", "Foe", false), type: "adversary" };
  const hidden = { ...hero("foe-2", "Hidden", false), type: "adversary" };
  const withParty = buildTrayModel({
    party: { id: "party-1", type: "group", isOwner: false, system: { members: [ally] } },
    combat: { combatants: [{ actor: foe }, { actor: hidden, hidden: true }] },
    isGM: false,
    userOwnsParty: true
  });
  assert.equal(withParty.visible, true);
  assert.deepEqual(withParty.rows.map((row) => row.id), ["hero-1", "foe-1"]);

  const withoutParty = buildTrayModel({
    party: null,
    combat: { combatants: [{ actor: foe }] },
    isGM: false,
    userOwnsParty: false,
    ownedActors: [owned]
  });
  assert.deepEqual(withoutParty.rows.map((row) => row.id), ["hero-2", "foe-1"]);
  assert.equal(withoutParty.readOnly, true);
});

test("v14 scene controls receive a tray toggle on the tokens record", () => {
  const controls = { tokens: { name: "tokens", tools: {} } };
  addTraySceneControl(controls, { enabled: true, visible: true, onToggle() {} });
  assert.equal(controls.tokens.tools["command-dock"].title, "ECT.Tray.Control");
  assert.equal(controls.tokens.tools["command-dock"].toggle, true);
  assert.equal(controls.tokens.tools["command-dock"].visible, true);
});

test("tray keybinding and scene control register during init, independent of the canvas", () => {
  const source = readFileSync(new URL("../packages/command-dock/scripts/main.mjs", import.meta.url), "utf8");
  const init = source.slice(source.indexOf('Hooks.once("init"'), source.indexOf('Hooks.once("ready"'));
  assert.match(init, /registerTrayKeybinding/);
  assert.match(init, /getSceneControlButtons/);
  assert.match(source, /collapseSidebar/);
  assert.match(source, /renderSidebar/);
  assert.match(source, /syncTrayFallback/);
  assert.doesNotMatch(source, /canvasReady[\s\S]{0,80}repositionTray/);
});

test("collapsed tab bar reserve uses the tab bounding rect, not the canvas", () => {
  const reserve = sidebarReserve({
    sidebar: { getBoundingClientRect: () => ({ width: 0, left: 1248 }), classList: { contains: () => true } },
    tabs: { getBoundingClientRect: () => ({ width: 36, left: 1244 }) },
    expanded: false,
    viewportWidth: 1280
  });
  assert.equal(reserve, 36);
});
