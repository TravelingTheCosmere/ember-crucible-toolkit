import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const dockSource = readFileSync(new URL("../packages/command-dock/templates/hud/dock.hbs", import.meta.url), "utf8");
const panelSource = readFileSync(new URL("../packages/command-dock/templates/hud/panel.hbs", import.meta.url), "utf8");

function lookup(context, path, scopes) {
  if (path === "this") return context;
  const parts = path.split(".");
  let value = path.startsWith("this.") || parts[0] === "this" ? context : null;
  const start = parts[0] === "this" ? 1 : 0;
  if (value == null) {
    for (let i = scopes.length - 1; i >= 0; i -= 1) {
      if (scopes[i] && Object.prototype.hasOwnProperty.call(scopes[i], parts[0])) {
        value = scopes[i];
        break;
      }
    }
  }
  if (value == null) value = scopes[scopes.length - 1];
  for (let i = start; i < parts.length; i += 1) value = value?.[parts[i]];
  return value;
}

function truthy(value) {
  if (Array.isArray(value)) return value.length > 0;
  return Boolean(value);
}

function render(source, context) {
  const tokens = source.split(/({{[^}]+}})/g).filter((token) => token !== "");
  let index = 0;

  function exprAt(offset = 0) {
    const token = tokens[index + offset];
    return token?.startsWith("{{") ? token.slice(2, -2).trim() : null;
  }

  function skipBlock(close) {
    let depth = 1;
    while (index < tokens.length && depth > 0) {
      const expr = exprAt();
      index += 1;
      if (!expr) continue;
      if (expr.startsWith("#if ") || expr.startsWith("#unless ") || expr.startsWith("#each ")) depth += 1;
      else if (expr === close || expr === "/if" || expr === "/unless" || expr === "/each") depth -= 1;
    }
  }

  function walk(scopes) {
    let output = "";
    while (index < tokens.length) {
      const expr = exprAt();
      if (expr == null) {
        output += tokens[index];
        index += 1;
        continue;
      }
      if (expr === "/if" || expr === "/unless" || expr === "/each" || expr === "else" || expr.startsWith("else if ")) {
        return output;
      }
      index += 1;
      if (expr.startsWith("#if ") || expr.startsWith("else if ")) {
        output += renderIf(expr.startsWith("#if ") ? expr.slice(4).trim() : expr.slice(8).trim(), scopes);
        continue;
      }
      if (expr.startsWith("#unless ")) {
        const show = !truthy(lookup(scopes[scopes.length - 1], expr.slice(8).trim(), scopes));
        if (show) output += walk(scopes);
        else skipBlock("/unless");
        if (exprAt() === "/unless") index += 1;
        continue;
      }
      if (expr.startsWith("#each ")) {
        const list = lookup(scopes[scopes.length - 1], expr.slice(6).trim(), scopes) ?? [];
        const start = index;
        for (const item of Array.isArray(list) ? list : []) {
          index = start;
          output += walk([...scopes, item]);
        }
        index = start;
        if (!Array.isArray(list) || list.length === 0) skipBlock("/each");
        else skipBlock("/each");
        if (exprAt() === "/each") index += 1;
        continue;
      }
      if (expr.startsWith("localize ")) {
        const raw = expr.slice(9).trim();
        const quoted = raw.startsWith("'") || raw.startsWith('"');
        const arg = raw.replace(/^['"]|['"]$/g, "");
        output += quoted ? arg : String(lookup(scopes[scopes.length - 1], arg, scopes) ?? "");
        continue;
      }
      const value = lookup(scopes[scopes.length - 1], expr, scopes);
      output += value == null ? "" : String(value);
    }
    return output;
  }

  function renderIf(path, scopes) {
    let taken = truthy(lookup(scopes[scopes.length - 1], path, scopes));
    let output = "";
    if (taken) output += walk(scopes);
    else skipUntilElseOrEnd();
    while (exprAt() === "else" || exprAt()?.startsWith("else if ")) {
      const branch = exprAt();
      index += 1;
      if (!taken && branch === "else") {
        taken = true;
        output += walk(scopes);
      } else if (!taken && branch.startsWith("else if ")) {
        const ok = truthy(lookup(scopes[scopes.length - 1], branch.slice(8).trim(), scopes));
        if (ok) {
          taken = true;
          output += walk(scopes);
        } else {
          skipUntilElseOrEnd();
        }
      } else {
        skipUntilElseOrEnd();
      }
    }
    if (exprAt() === "/if") index += 1;
    return output;
  }

  function skipUntilElseOrEnd() {
    let depth = 1;
    while (index < tokens.length) {
      const expr = exprAt();
      if (depth === 1 && (expr === "/if" || expr === "else" || expr?.startsWith("else if "))) return;
      index += 1;
      if (!expr) continue;
      if (expr.startsWith("#if ") || expr.startsWith("#unless ") || expr.startsWith("#each ")) depth += 1;
      else if (expr === "/if" || expr === "/unless" || expr === "/each") depth -= 1;
    }
  }

  return walk([context]);
}

function heroContext(openPanel) {
  const pool = { value: 4, max: 6, pct: 67, pips: [true, true, false] };
  const snapshot = {
    name: "Sample Hero",
    img: "portrait.webp",
    level: 1,
    stride: 30,
    woundThreshold: 12,
    defenses: { physical: 11, fortitude: 10, reflex: 11, willpower: 10 },
    abilities: {
      strength: { label: "Strength", value: 2, icon: "str.webp" },
      toughness: { label: "Toughness", value: 2, icon: "tou.webp" },
      dexterity: { label: "Dexterity", value: 3, icon: "dex.webp" },
      wisdom: { label: "Wisdom", value: 1, icon: "wis.webp" },
      presence: { label: "Presence", value: 1, icon: "pre.webp" },
      intellect: { label: "Intellect", value: 0, icon: "int.webp" }
    },
    resources: {
      health: pool, wounds: pool, morale: pool, madness: pool, action: pool, focus: pool, heroism: pool
    },
    conditions: [{ name: "Guarded", img: "" }],
    skillGroups: [],
    attacks: [],
    actions: [],
    defaultActions: [{ actionKey: "strike", name: "Strike", img: "", costLabel: "" }],
    talents: [],
    reactions: [{ itemId: "t1", actionKey: "qd", name: "Quick Draw" }],
    spells: [],
    gear: []
  };
  return baseContext({ snapshot, openPanel, partyMode: false });
}

function partyContext(openPanel) {
  return baseContext({
    snapshot: null,
    openPanel,
    partyMode: true,
    party: {
      name: "The Party",
      travel: { pace: "normal", land: 24, water: 12, air: 0, canCycle: true },
      recoverLabel: "ECT.Party.GroupRecover",
      restLabel: "ECT.Party.GroupRest",
      members: []
    }
  });
}

function baseContext({ snapshot, openPanel, partyMode, party = null }) {
  const panels = ["attacks", "actions", "skills", "gear", "extras", "party"].map((key) => ({
    key,
    label: key,
    hint: key,
    icon: "fa-circle",
    active: key === openPanel
  }));
  return {
    snapshot,
    party,
    partyMode,
    partyControlled: false,
    openPanel,
    panelSkills: openPanel === "skills",
    panelAttacks: openPanel === "attacks",
    panelActions: openPanel === "actions",
    panelGear: openPanel === "gear",
    panelExtras: openPanel === "extras",
    panelParty: openPanel === "party",
    openPanelLabel: openPanel ?? "",
    panelCols: 2,
    panelColW: "21rem",
    abilities: snapshot ? Object.values(snapshot.abilities) : [],
    panels,
    heroes: [],
    pickerGroups: [],
    shortcuts: [],
    macros: [],
    importerEnabled: false,
    showParty: true,
    showMacros: true,
    tabIcons: { attributes: "a.webp", effects: "e.webp" },
    defenseHex: {}
  };
}

function topLevelTags(html) {
  const tags = [];
  const re = /<\/?([a-zA-Z0-9-]+)([^>]*)>/g;
  let depth = 0;
  let match;
  while ((match = re.exec(html))) {
    const raw = match[0];
    if (raw.startsWith("</")) {
      depth -= 1;
      continue;
    }
    if (depth === 0) tags.push(match[1].toLowerCase());
    if (!raw.endsWith("/>") && !["img", "input", "br", "hr"].includes(match[1].toLowerCase())) depth += 1;
  }
  return tags;
}

test("dock part is a multi-root Foundry part and hero portraits render vitals", async () => {
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: class {},
        HandlebarsApplicationMixin: (Base) => class extends Base {}
      }
    }
  };
  const { EmberDock } = await import("../packages/command-dock/scripts/hud/dock.mjs");
  assert.equal(EmberDock.PARTS.dock.root, true);

  const html = render(dockSource, heroContext(null));
  assert.match(html, /class="ect-vitals"/);
  assert.match(html, /ect-portrait-overlay/);
  assert.doesNotMatch(render(dockSource, partyContext(null)), /class="ect-vitals"/);
});

test("attack strike chips are buttons that use the weapon item", () => {
  assert.match(panelSource, /class="sb-chip strike" data-action="useItem"/);
});

test("panel part always renders one section, including when closed", () => {
  const cases = [
    heroContext(null),
    ...["attacks", "actions", "skills", "gear", "extras", "party"].map((panel) => heroContext(panel)),
    partyContext(null),
    partyContext("party")
  ];
  for (const context of cases) {
    const html = render(panelSource, context).trim();
    assert.deepEqual(topLevelTags(html), ["section"], `panel root missing for ${context.openPanel}`);
    assert.match(html, /^<section class="ect-panel/);
    if (!context.openPanel) assert.match(html, /\shidden[\s>]/);
    else assert.doesNotMatch(html, /^<section[^>]*\shidden[\s>]/);
  }
});
