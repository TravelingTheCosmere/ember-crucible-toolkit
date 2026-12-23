import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Minimal Foundry ApplicationV2 stand-ins so dice.mjs can load under node.
class FakeApplicationV2 {
  constructor() {
    this.element = null;
    this.renders = 0;
  }
  async render() {
    this.renders += 1;
    return this;
  }
  async close() {
    return this;
  }
}
globalThis.foundry = {
  applications: {
    api: {
      ApplicationV2: FakeApplicationV2,
      HandlebarsApplicationMixin: (base) => class extends base {}
    }
  }
};
const hookHandlers = new Map();
globalThis.Hooks = {
  on(name, fn) {
    if (!hookHandlers.has(name)) hookHandlers.set(name, new Set());
    hookHandlers.get(name).add(fn);
    return fn;
  },
  off(name, fn) {
    hookHandlers.get(name)?.delete(fn);
  }
};

const { DicePanel, findDiceHost, placeDicePanel, DICE_AWAY_CLASS } = await import("../packages/command-dock/scripts/hud/dice.mjs");

function classes() {
  const set = new Set();
  return {
    set,
    add: (c) => set.add(c),
    remove: (c) => set.delete(c),
    contains: (c) => set.has(c)
  };
}

function makeDoc({ expanded = true, inputInForm = true, formShown = true } = {}) {
  const sidebarClasses = classes();
  if (expanded) sidebarClasses.add("expanded");
  const sidebar = { classList: sidebarClasses };
  const form = {
    name: "chat-form",
    children: [],
    isConnected: true,
    hidden: !formShown,
    parentElement: null,
    closest(sel) {
      if (sel === "#sidebar-content") return sidebar;
      return null;
    },
    contains(node) {
      return node === input && inputInForm;
    },
    get firstElementChild() {
      return this.children[0] ?? null;
    },
    insertBefore(node, ref) {
      if (node.parentElement?.children) {
        node.parentElement.children = node.parentElement.children.filter((c) => c !== node);
      }
      const i = ref ? this.children.indexOf(ref) : -1;
      if (i >= 0) this.children.splice(i, 0, node);
      else this.children.unshift(node);
      node.parentElement = this;
    },
    getBoundingClientRect: () => (formShown ? { width: 300, height: 80 } : { width: 0, height: 0 })
  };
  const input = { id: "chat-message", closest: (sel) => (sel === ".chat-form" && inputInForm ? form : null) };
  const body = { name: "body", children: [] };
  const panel = { id: "ect-dice", classList: classes(), parentElement: body };
  body.children.push(panel);
  const doc = {
    getElementById: (id) => (id === "chat-message" ? input : null),
    querySelector: () => null,
    querySelectorAll: () => [form]
  };
  return { doc, form, panel, body };
}

test("dice panel mounts inside the visible chat form so v14 sidebar pointer-events cannot swallow clicks", () => {
  const { doc, form, panel } = makeDoc();
  assert.equal(findDiceHost(doc), form);
  assert.equal(placeDicePanel(panel, doc), form);
  assert.equal(panel.parentElement, form);
  assert.equal(form.firstElementChild, panel);
  assert.equal(panel.classList.contains(DICE_AWAY_CLASS), false);
  // Idempotent on repeat placement.
  placeDicePanel(panel, doc);
  assert.equal(form.children.filter((c) => c === panel).length, 1);
});

test("dice panel hides instead of leaking off-screen when the sidebar is collapsed", () => {
  const { doc, panel } = makeDoc({ expanded: false });
  assert.equal(findDiceHost(doc), null);
  assert.equal(placeDicePanel(panel, doc), null);
  assert.equal(panel.classList.contains(DICE_AWAY_CLASS), true);
});

test("dice panel hides when the chat input moved to the notifications area", () => {
  const { doc, panel } = makeDoc({ inputInForm: false });
  assert.equal(placeDicePanel(panel, doc), null);
  assert.equal(panel.classList.contains(DICE_AWAY_CLASS), true);
});

test("dice panel follows the chat input back into the sidebar when it returns", () => {
  const away = makeDoc({ inputInForm: false });
  placeDicePanel(away.panel, away.doc);
  assert.equal(away.panel.classList.contains(DICE_AWAY_CLASS), true);
  const back = makeDoc();
  back.panel.classList.add(DICE_AWAY_CLASS);
  placeDicePanel(back.panel, back.doc);
  assert.equal(back.panel.parentElement, back.form);
  assert.equal(back.panel.classList.contains(DICE_AWAY_CLASS), false);
});

function installRollGlobals() {
  const posted = [];
  const evaluated = [];
  globalThis.Roll = class {
    constructor(formula) {
      this.formula = formula;
    }
    async evaluate() {
      evaluated.push(this.formula);
      this.total = 11;
      return this;
    }
    async toMessage(data) {
      posted.push({ formula: this.formula, ...data });
      return data;
    }
  };
  globalThis.ChatMessage = {
    getSpeaker: () => ({ alias: "Speaker" }),
    getWhisperRecipients: () => [{ id: "gm1" }, { id: "gm2" }]
  };
  globalThis.game = { i18n: { localize: (k) => k } };
  globalThis.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
  return { posted, evaluated };
}

const rollDie = DicePanel.DEFAULT_OPTIONS.actions.rollDie;

for (const role of ["Gamemaster", "Player"]) {
  test("dice tray posts a chat roll for every die as " + role, async () => {
    const { posted, evaluated } = installRollGlobals();
    const panel = new DicePanel();
    for (const die of ["d4", "d6", "d8", "d10", "d12", "d20", "3d8"]) {
      await rollDie.call(panel, { shiftKey: false, ctrlKey: false, preventDefault() {} }, { dataset: { formula: die } });
    }
    assert.deepEqual(evaluated, ["d4", "d6", "d8", "d10", "d12", "d20", "3d8"]);
    assert.equal(posted.length, 7);
    assert.equal(posted[5].formula, "d20");
    assert.equal(posted[5].whisper, undefined);
    assert.deepEqual(posted[5].speaker, { alias: "Speaker" });
  });
}

test("Shift-click builds a formula and the next click rolls it", async () => {
  const { posted } = installRollGlobals();
  const panel = new DicePanel();
  await rollDie.call(panel, { shiftKey: true, preventDefault() {} }, { dataset: { formula: "d6" } });
  await rollDie.call(panel, { shiftKey: true, preventDefault() {} }, { dataset: { formula: "d8" } });
  assert.equal(panel.formula, "d6+d8");
  assert.equal(posted.length, 0);
  await rollDie.call(panel, { shiftKey: false, ctrlKey: false, preventDefault() {} }, { dataset: { formula: "d20" } });
  assert.equal(posted.length, 1);
  assert.equal(posted[0].formula, "d6+d8");
  assert.equal(panel.formula, "");
});

test("Ctrl-click whispers the roll to the GM using user ids", async () => {
  const { posted } = installRollGlobals();
  const panel = new DicePanel();
  await rollDie.call(panel, { shiftKey: false, ctrlKey: true, preventDefault() {} }, { dataset: { formula: "d20" } });
  assert.deepEqual(posted[0].whisper, ["gm1", "gm2"]);
});

test("a failed roll reports the error and leaves the panel usable", async () => {
  const { posted } = installRollGlobals();
  const errors = [];
  globalThis.ui = { notifications: { error: (m) => errors.push(m) } };
  const original = console.error;
  console.error = () => {};
  globalThis.Roll = class {
    constructor(formula) { this.formula = formula; }
    async evaluate() { throw new Error("boom"); }
  };
  try {
    const panel = new DicePanel();
    await rollDie.call(panel, { shiftKey: false, preventDefault() {} }, { dataset: { formula: "d20" } });
    assert.equal(posted.length, 0);
    assert.equal(errors.length, 1);
    installRollGlobals();
    const again = installRollGlobals();
    await rollDie.call(panel, { shiftKey: false, preventDefault() {} }, { dataset: { formula: "d12" } });
    assert.equal(again.posted.length, 1);
  } finally {
    console.error = original;
  }
});

test("dice panel CSS keeps pointer events and hides the away state", () => {
  const css = readFileSync(new URL("../packages/command-dock/styles/hud.css", import.meta.url), "utf8");
  assert.match(css, /\.ect-dice \{[^}]*pointer-events: auto;/);
  assert.match(css, /\.ect-dice\.ect-dice-away \{\s*display: none !important;/);
});

test("left-rail Open Sheet button uses a character-sheet icon with a tooltip", () => {
  const hbs = readFileSync(new URL("../packages/command-dock/templates/hud/dock.hbs", import.meta.url), "utf8");
  const button = hbs.match(/<button[^>]*data-action="openSheet"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? "";
  assert.match(button, /fa-solid fa-id-card/);
  assert.doesNotMatch(button, /tabIcons\.attributes/);
  assert.match(button, /data-tooltip="\{\{localize 'ECT\.Dock\.OpenSheet'\}\}"/);
  assert.match(button, /title="\{\{localize 'ECT\.Dock\.OpenSheet'\}\}"/);
  const lang = JSON.parse(readFileSync(new URL("../packages/command-dock/lang/en.json", import.meta.url), "utf8"));
  assert.equal(lang.ECT.Dock.OpenSheet, "Open Hero Sheet");
});

test("left-rail buttons match the drawer tab size", () => {
  const css = readFileSync(new URL("../packages/command-dock/styles/hud.css", import.meta.url), "utf8");
  assert.match(css, /grid-template-columns: 48px 9rem/);
  assert.match(css, /\.ect-rail button \{[^}]*height: 36px;/);
  assert.match(css, /\.ect-rail img,\s*\.ect-rail i \{[^}]*width: 26px;/);
});
