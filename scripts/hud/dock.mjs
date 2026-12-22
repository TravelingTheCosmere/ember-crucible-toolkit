import { MODULE_ID, TEMPLATE_ROOT } from "../const.mjs";
import { adaptActor } from "../crucible/adapter.mjs";
import { isImporterEnabled } from "../settings.mjs";
import { ownedHeroes, resolveDockActor } from "./actor.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const PANELS = [
  { key: "skills", icon: "fa-book", label: "ECT.Dock.Panels.Skills", hint: "ECT.Dock.Panels.SkillsHint" },
  { key: "attacks", icon: "fa-khanda", label: "ECT.Dock.Panels.Attacks", hint: "ECT.Dock.Panels.AttacksHint" },
  { key: "actions", icon: "fa-bolt", label: "ECT.Dock.Panels.Actions", hint: "ECT.Dock.Panels.ActionsHint" },
  { key: "gear", icon: "fa-suitcase", label: "ECT.Dock.Panels.Gear", hint: "ECT.Dock.Panels.GearHint" },
  { key: "extras", icon: "fa-ellipsis", label: "ECT.Dock.Panels.Extras", hint: "ECT.Dock.Panels.ExtrasHint" }
];

export class EmberDock extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "ect-dock",
    classes: ["ect-dock"],
    tag: "aside",
    window: {
      frame: false,
      positioned: false
    },
    actions: {
      togglePanel: EmberDock.#onTogglePanel,
      rollSkill: EmberDock.#onRollSkill,
      useItem: EmberDock.#onUseItem,
      adjustResource: EmberDock.#onAdjustResource,
      rollDie: EmberDock.#onRollDie,
      openImporter: EmberDock.#onOpenImporter,
      openSheet: EmberDock.#onOpenSheet,
      pickActor: EmberDock.#onPickActor,
      trackerControl: EmberDock.#onTrackerControl
    }
  };

  static PARTS = {
    dock: {
      template: `${TEMPLATE_ROOT}/hud/dock.hbs`
    },
    panel: {
      template: `${TEMPLATE_ROOT}/hud/panel.hbs`
    }
  };

  openPanel = null;

  async _prepareContext() {
    const actor = resolveDockActor();
    const snapshot = actor ? adaptActor(actor) : null;
    const combat = game.combat;
    const abilities = snapshot
      ? Object.values(snapshot.abilities)
      : [];
    if (snapshot) {
      for (const key of ["health", "wounds", "focus", "action"]) {
        const pool = snapshot.resources[key];
        pool.pct = pool.max ? Math.max(0, Math.min(100, Math.round((pool.value / pool.max) * 100))) : 0;
      }
    }
    return {
      actor,
      snapshot,
      abilities,
      panels: PANELS.map((panel) => ({ ...panel, active: panel.key === this.openPanel })),
      openPanel: this.openPanel,
      panelSkills: this.openPanel === "skills",
      panelAttacks: this.openPanel === "attacks",
      panelActions: this.openPanel === "actions",
      panelGear: this.openPanel === "gear",
      panelExtras: this.openPanel === "extras",
      openPanelLabel: PANELS.find((panel) => panel.key === this.openPanel)?.label ?? "",
      importerEnabled: isImporterEnabled(),
      heroes: ownedHeroes().map((hero) => ({ id: hero.id, name: hero.name, selected: hero.id === actor?.id })),
      shortcuts: this.#shortcuts(actor, snapshot),
      combat: combat
        ? {
            round: combat.round,
            started: combat.started,
            combatants: combat.turns.map((entry) => ({
              id: entry.id,
              name: entry.name,
              img: entry.img,
              active: entry.id === combat.current?.combatantId,
              defeated: entry.isDefeated
            }))
          }
        : null,
      dice: ["1d4", "1d6", "1d8", "1d10", "1d12", "1d20"]
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    this.element.dataset.actorId = context.actor?.id ?? "";
    this.element.classList.toggle("ect-left", game.settings.get(MODULE_ID, "dockPlacement") === "left");
  }

  #shortcuts(actor, snapshot) {
    if (!actor || !snapshot) return Array.from({ length: 8 }, (_, index) => ({ index, empty: true }));
    const stored = actor.getFlag(MODULE_ID, `shortcuts.${game.user.id}`) ?? [];
    return Array.from({ length: 8 }, (_, index) => {
      const ref = stored[index];
      if (!ref) return { index, empty: true };
      if (ref.kind === "skill") {
        const skill = snapshot.skills.find((row) => row.id === ref.skill);
        return { index, kind: "skill", skill: ref.skill, name: skill?.label ?? ref.skill, score: skill?.score ?? 0 };
      }
      const item = snapshot.items.find((row) => row.id === ref.id);
      return {
        index,
        kind: "item",
        id: ref.id,
        uuid: item?.uuid ?? "",
        name: item?.name ?? "Missing",
        img: item?.img ?? "icons/svg/item-bag.svg"
      };
    });
  }

  static #onTogglePanel(_event, target) {
    const key = target.dataset.panel;
    this.openPanel = this.openPanel === key ? null : key;
    this.render();
  }

  static async #onRollSkill(_event, target) {
    const actor = resolveDockActor();
    const skill = target.dataset.skill;
    if (!actor?.rollSkill || !skill) return;
    await actor.rollSkill(skill, { dialog: true, chatMessage: true });
  }

  static async #onUseItem(_event, target) {
    const actor = resolveDockActor();
    const item = actor?.items.get(target.dataset.itemId);
    if (!item) return;
    const action = item.system?.actions?.[0] ?? Object.values(item.system?.actions ?? {})[0];
    if (action?.id && actor.useAction) await actor.useAction(action.id);
    else item.sheet?.render(true);
  }

  static async #onAdjustResource(event, target) {
    const actor = resolveDockActor();
    if (!actor?.isOwner) return;
    const resource = target.dataset.resource;
    const delta = event.button === 2 || target.dataset.delta === "-1" ? -1 : 1;
    const current = actor.system.resources?.[resource]?.value ?? 0;
    await actor.update({ [`system.resources.${resource}.value`]: current + delta });
  }

  static async #onRollDie(_event, target) {
    const formula = target.dataset.formula;
    const roll = await new Roll(formula).evaluate();
    await roll.toMessage({ flavor: game.i18n.localize("ECT.Dice.Roll") });
  }

  static #onOpenImporter() {
    Hooks.callAll("ectOpenImporter");
  }

  static #onOpenSheet() {
    resolveDockActor()?.sheet?.render(true);
  }

  static async #onPickActor(_event, target) {
    const actor = game.actors.get(target.value);
    if (actor) await game.user.update({ character: actor.id });
    this.render();
  }

  static async #onTrackerControl(_event, target) {
    if (!game.user.isGM || !game.combat) return;
    const action = target.dataset.control;
    if (action === "next") await game.combat.nextTurn();
    if (action === "previous") await game.combat.previousTurn();
  }
}

let dock = null;

export function getDock() {
  return dock;
}

export async function renderDock() {
  if (!dock) dock = new EmberDock();
  await dock.render({ force: true });
  return dock;
}

export async function closeDock() {
  if (!dock) return;
  await dock.close();
  dock = null;
}
