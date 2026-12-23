import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  DEFAULT_SPELL_ICON,
  buildSavedSpellRows,
  castEmberwrightSpell,
  formatSavedSpellCostChip,
  formatSavedSpellTooltip,
  getEmberwrightApi
} from "../packages/command-dock-ember/scripts/emberwright.mjs";
import {
  executeHudDrop,
  macroForPayload,
  normalizeDropPayload,
  shortcutFromPayload
} from "../packages/command-dock/scripts/hud/dnd.mjs";

function makeMockEmberwrightApi({ castCalls = [] } = {}) {
  const summaries = [
    {
      id: "flame.arrow",
      name: "Flame Arrow",
      rune: "flame",
      gesture: "arrow",
      inflection: "",
      img: "icons/magic/fire/barrier-wall-flame-ring-yellow.webp",
      castable: true,
      problem: "",
      costText: "3 Actions · 1 Focus",
      rangeText: "60 ft",
      effectHeading: "Damage",
      effectText: "8 Fire",
      targetText: "vs. Reflex",
      description: "A bolt of fire lances toward a single target.",
      preview: { ready: true, cost: { action: 3, focus: 1, heroism: 0 } }
    },
    {
      id: "earth.ward",
      name: "Stone Ward",
      rune: "earth",
      gesture: "ward",
      inflection: "",
      img: "icons/magic/earth/projectile-boulder-debris.webp",
      castable: true,
      problem: "",
      costText: "2 Actions · 1 Focus",
      rangeText: "Self",
      effectHeading: "Resistance",
      effectText: "+6 Acid resistance",
      targetText: "Self",
      description: "Wards the caster with stone.",
      preview: { ready: true, cost: { action: 2, focus: 1, heroism: 0 } }
    }
  ];

  return {
    getSavedSpells: () => summaries,
    getSpellSummary: (_actor, id) => summaries.find((s) => s.id === id) ?? null,
    getCastReadout: (_actor, sel) => {
      if (sel.rune === "flame" && sel.gesture === "arrow") {
        return {
          ready: true,
          legal: true,
          oddsLabel: "Hit chance vs. Moderate Reflex 14",
          oddsText: "Crit 41% · Hit 48% · Miss 11%"
        };
      }
      return {
        ready: true,
        legal: true,
        oddsLabel: "No attack roll required",
        oddsText: ""
      };
    },
    buildSpellDragData: (actor, spell) => ({
      type: "emberwright.spell",
      actorId: actor.id,
      spellId: spell.id,
      name: spell.name,
      img: spell.img
    }),
    castSavedSpell: async (actor, spellId) => {
      castCalls.push({ actorId: actor?.id ?? "", spellId });
      return true;
    }
  };
}

test("formatSavedSpellCostChip formats actions, focus, and optional heroism", () => {
  assert.equal(formatSavedSpellCostChip({ action: 3, focus: 1, heroism: 0 }), "3A 1F");
  assert.equal(formatSavedSpellCostChip({ action: 2, focus: 1, heroism: 0 }), "2A 1F");
  assert.equal(formatSavedSpellCostChip({ action: 4, focus: 2, heroism: 1 }), "4A 2F 1H");
  assert.equal(formatSavedSpellCostChip(null), "");
});

test("buildSavedSpellRows builds native Command Dock rows when Emberwright is active", () => {
  const actor = { id: "hero-1", name: "Test Hero" };
  const api = makeMockEmberwrightApi();
  const modules = new Map([["emberwright", { active: true, api }]]);

  const rows = buildSavedSpellRows(actor, { modules });
  assert.equal(rows.length, 2);

  const [flameArrow, stoneWard] = rows;
  assert.equal(flameArrow.id, "flame.arrow");
  assert.equal(flameArrow.name, "Flame Arrow");
  assert.equal(flameArrow.img, "icons/magic/fire/barrier-wall-flame-ring-yellow.webp");
  assert.equal(flameArrow.costLabel, "3A 1F");
  assert.equal(flameArrow.castable, true);
  assert.match(flameArrow.tooltip, /3 Actions · 1 Focus/);
  assert.match(flameArrow.tooltip, /Range 60 ft/);
  assert.match(flameArrow.tooltip, /8 Fire/);
  assert.match(flameArrow.tooltip, /vs\. Reflex/);
  assert.match(flameArrow.tooltip, /Hit chance vs\. Moderate Reflex 14: Crit 41% · Hit 48% · Miss 11%/);

  const drag = JSON.parse(flameArrow.dragData);
  assert.deepEqual(drag, {
    type: "emberwright.spell",
    actorId: "hero-1",
    spellId: "flame.arrow",
    name: "Flame Arrow",
    img: "icons/magic/fire/barrier-wall-flame-ring-yellow.webp"
  });

  assert.equal(stoneWard.costLabel, "2A 1F");
  assert.match(stoneWard.tooltip, /\+6 Acid resistance/);
  assert.match(stoneWard.tooltip, /No attack roll required/);
  assert.doesNotMatch(stoneWard.tooltip, /Self · Self/);
});

test("buildSavedSpellRows gracefully omits section when Emberwright is absent, inactive, or empty", () => {
  const actor = { id: "hero-1" };

  assert.equal(getEmberwrightApi(new Map()), null);
  assert.deepEqual(buildSavedSpellRows(actor, { modules: new Map() }), []);
  assert.deepEqual(
    buildSavedSpellRows(actor, { modules: new Map([["emberwright", { active: false, api: makeMockEmberwrightApi() }]]) }),
    []
  );
  assert.deepEqual(
    buildSavedSpellRows(actor, { api: { getSavedSpells: () => [] } }),
    []
  );
  assert.deepEqual(buildSavedSpellRows(null, { api: makeMockEmberwrightApi() }), []);
});

test("formatSavedSpellTooltip includes problem text for uncastable spells", () => {
  const text = formatSavedSpellTooltip({
    costText: "3 Actions · 1 Focus",
    rangeText: "60 ft",
    effectText: "8 Fire",
    targetText: "vs. Reflex",
    castable: false,
    problem: "Missing Rune: Flame"
  });
  assert.match(text, /Missing Rune: Flame/);
});

test("emberwright.spell drag payloads normalize, convert to shortcuts, create macros with rune icon, and route clicks to Emberwright", async () => {
  const drag = {
    type: "emberwright.spell",
    actorId: "hero-9",
    spellId: "flame.arrow",
    name: "Flame Arrow",
    img: "icons/magic/fire/barrier-wall-flame-ring-yellow.webp"
  };

  const normalized = normalizeDropPayload(drag);
  assert.deepEqual(normalized, {
    kind: "spell",
    spellId: "flame.arrow",
    actorId: "hero-9",
    name: "Flame Arrow",
    img: "icons/magic/fire/barrier-wall-flame-ring-yellow.webp"
  });

  const shortcut = shortcutFromPayload(normalized);
  assert.deepEqual(shortcut, {
    kind: "spell",
    spellId: "flame.arrow",
    actorId: "hero-9",
    name: "Flame Arrow",
    img: "icons/magic/fire/barrier-wall-flame-ring-yellow.webp"
  });

  const prevGame = globalThis.game;
  const prevUi = globalThis.ui;
  const prevMacro = globalThis.Macro;
  const castCalls = [];
  const warnings = [];
  const createdMacros = [];
  const actor = { id: "hero-9", name: "Test Hero" };
  const api = makeMockEmberwrightApi({ castCalls });

  globalThis.game = {
    actors: new Map([[actor.id, actor]]),
    macros: { find: () => null },
    modules: new Map([["emberwright", { active: true, api }]]),
    i18n: { localize: (k) => k }
  };
  globalThis.ui = { notifications: { warn: (msg) => warnings.push(msg) } };
  globalThis.Macro = {
    create: async (spec) => {
      createdMacros.push(spec);
      return { id: "macro-1", uuid: "Macro.macro-1", ...spec };
    }
  };

  try {
    // Active Emberwright -> routes executeHudDrop to api.castSavedSpell
    await executeHudDrop(drag);
    assert.deepEqual(castCalls, [{ actorId: "hero-9", spellId: "flame.arrow" }]);
    assert.equal(warnings.length, 0);

    // Macro creation preserves spell name and rune runtime icon
    const macro = await macroForPayload(normalized);
    assert.equal(macro.name, "Flame Arrow");
    assert.equal(macro.img, "icons/magic/fire/barrier-wall-flame-ring-yellow.webp");
    assert.equal(createdMacros.length, 1);

    // Direct castEmberwrightSpell helper
    const ok = await castEmberwrightSpell(actor, "earth.ward");
    assert.equal(ok, true);
    assert.deepEqual(castCalls[1], { actorId: "hero-9", spellId: "earth.ward" });

    // Inactive Emberwright -> falls back gracefully with warning
    globalThis.game.modules = new Map([["emberwright", { active: false, api }]]);
    await executeHudDrop(drag);
    assert.equal(warnings.length, 1);
    assert.equal(await castEmberwrightSpell(actor, "flame.arrow"), false);
  } finally {
    globalThis.game = prevGame;
    globalThis.ui = prevUi;
    globalThis.Macro = prevMacro;
  }
});

test("panel.hbs renders Saved Spells group with native Command Dock classes", () => {
  const panel = readFileSync(new URL("../packages/command-dock/templates/hud/panel.hbs", import.meta.url), "utf8");
  assert.match(panel, /{{#if hasSavedSpells}}/);
  assert.match(panel, /<section class="sb-sect" data-ew-saved-spells>/);
  assert.match(panel, /data-action="castSavedSpell"/);
  assert.match(panel, /data-spell-id="{{this.id}}"/);
  assert.equal(DEFAULT_SPELL_ICON, "icons/magic/air/air-smoke-casting.webp");
});
