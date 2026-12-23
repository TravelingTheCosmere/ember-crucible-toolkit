import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { HUD_TAB_ICONS } from "../packages/command-dock/scripts/extras/icon-data.mjs";
import { normalizeDropPayload, parseDragEventData, shortcutFromPayload } from "../packages/command-dock/scripts/hud/dnd.mjs";

test("drag payload parser reads Foundry drag data and text/plain fallback", () => {
  globalThis.foundry = {
    applications: {
      ux: {
        TextEditor: {
          implementation: {
            getDragEventData: () => ({ type: "Item", uuid: "Actor.hero.Item.w1", id: "w1" })
          }
        }
      }
    }
  };
  assert.equal(parseDragEventData({}).type, "Item");

  globalThis.foundry.applications.ux.TextEditor.implementation.getDragEventData = () => {
    throw new Error("no drag data");
  };
  const fallback = parseDragEventData({
    dataTransfer: { getData: (type) => (type === "text/plain" ? JSON.stringify({ type: "Macro", id: "m1" }) : "") }
  });
  assert.equal(fallback.id, "m1");
});

test("drop payloads normalize Macro, Item, Skill, and Action rows", () => {
  assert.deepEqual(normalizeDropPayload({ type: "Macro", id: "m1", uuid: "Macro.m1" }), {
    kind: "macro",
    id: "m1",
    uuid: "Macro.m1",
    fromSlot: null
  });
  assert.equal(normalizeDropPayload({ type: "Item", uuid: "Actor.a.Item.w1", id: "w1" }).kind, "item");
  assert.equal(normalizeDropPayload({ type: "Skill", skill: "athletics" }).skill, "athletics");
  assert.equal(normalizeDropPayload({ type: "Action", actionId: "strike" }).actionId, "strike");
  assert.equal(normalizeDropPayload({ type: "Spell", spellId: "spell.flame.touch.none" }).kind, "spell");
  assert.equal(shortcutFromPayload({ kind: "item", id: "w1", uuid: "Item.w1" }).kind, "item");
});

test("HUD tab icons are distinct native Crucible or Ember paths", () => {
  const paths = Object.values(HUD_TAB_ICONS);
  assert.equal(new Set(paths).size, paths.length);
  assert.equal(HUD_TAB_ICONS.attacks, "systems/crucible/ui/badges/physical.png");
  assert.equal(HUD_TAB_ICONS.actions, "systems/crucible/ui/tabs/talents.webp");
  assert.equal(HUD_TAB_ICONS.skills, "systems/crucible/ui/tabs/skills.webp");
  assert.equal(HUD_TAB_ICONS.gear, "systems/crucible/ui/tabs/inventory.webp");
  assert.equal(HUD_TAB_ICONS.extras, "systems/crucible/ui/tabs/effects.webp");
  assert.equal(HUD_TAB_ICONS.party, "icons/svg/village.svg");
});

test("macro slots render one corner key badge and no second key glyph", () => {
  const dock = readFileSync(new URL("../packages/command-dock/templates/hud/dock.hbs", import.meta.url), "utf8");
  const css = readFileSync(new URL("../packages/command-dock/styles/hud.css", import.meta.url), "utf8");
  const macroBlock = dock.slice(dock.indexOf("ect-macros"));
  assert.equal((macroBlock.match(/\{\{this\.key\}\}/g) ?? []).length, 1);
  assert.doesNotMatch(macroBlock, /data-key=/);
  assert.match(macroBlock, /class="ect-macro-key"/);
  assert.doesNotMatch(css, /content:\s*attr\(data-key\)/);
  assert.match(css, /\.ect-macro::before,\s*\.ect-macro::after \{\s*content: none;/);
  assert.match(css, /width: 26px !important;/);
  assert.match(css, /width: 42px !important;/);
  assert.match(css, /\.ect-actor-controls/);
});
