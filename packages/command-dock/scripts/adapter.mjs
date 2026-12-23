import { adaptActor } from "./crucible/adapter.mjs";
import { abilityCheckBonus, saveCheckSpec, useActorAction, useHudItem } from "./hud/actions.mjs";
import { EmberDock } from "./hud/dock.mjs";
import { removeCondition } from "./hud/conditions.mjs";
import { pickerActorGroups, resolvePartyActor } from "./hud/actor.mjs";

async function rollStandardCheck(actor, type, bonus, flavor, dc = null) {
  const Check = globalThis.crucible?.api?.dice?.StandardCheck;
  if (!Check) {
    actor.sheet?.render(true);
    return;
  }
  let check = new Check({
    actorId: actor.id,
    ability: Number(bonus) || 0,
    skill: 0,
    type,
    dc: dc ?? (game.user?.isGM ? 15 : null)
  });
  if (typeof check.dialog === "function") {
    const chosen = await check.dialog({ flavor, configurable: true });
    if (!chosen) return;
    check = chosen;
  } else {
    await check.evaluate();
  }
  await check.toMessage({ flavor });
}

export const crucibleAdapter = {
  id: "crucible",
  systemId: "crucible",
  priority: 20,
  templates: {
    dock: "modules/command-dock/templates/hud/dock.hbs",
    panel: "modules/command-dock/templates/hud/panel.hbs"
  },
  adaptActor(actor) {
    const snapshot = adaptActor(actor);
    if (!snapshot) return null;
    return {
      ...snapshot,
      abilities: Object.values(snapshot.abilities ?? {}),
      saves: [
        { id: "fortitude", label: "Fortitude", value: snapshot.defenses?.fortitude ?? 0 },
        { id: "reflex", label: "Reflex", value: snapshot.defenses?.reflex ?? 0 },
        { id: "willpower", label: "Willpower", value: snapshot.defenses?.willpower ?? 0 }
      ],
      resources: Object.entries(snapshot.resources ?? {}).map(([id, pool]) => ({ id, label: id, ...pool })),
      icons: {}
    };
  },
  pickerGroups() {
    return pickerActorGroups();
  },
  resolveParty() {
    return resolvePartyActor();
  },
  async prepareContext(dock) {
    const helper = Object.create(EmberDock.prototype);
    helper.openPanel = dock.openPanel;
    return helper._prepareContext();
  },
  async handleAction(event, target, dock) {
    const action = target?.dataset?.action;
    const handler = EmberDock.DEFAULT_OPTIONS.actions[action];
    if (typeof handler === "function") await handler.call(dock, event, target);
  },
  async rollAbility(actor, ability) {
    if (typeof actor.rollAbility === "function") {
      await actor.rollAbility(ability, { dialog: true, chatMessage: true });
      return;
    }
    await rollStandardCheck(actor, ability, abilityCheckBonus(actor, ability), ability);
  },
  async rollSave(actor, defense) {
    if (typeof actor.rollDefense === "function") {
      await actor.rollDefense(defense, { dialog: true, chatMessage: true });
      return;
    }
    const spec = saveCheckSpec(actor, defense);
    await rollStandardCheck(actor, defense, spec.bonus, defense, spec.dc);
  },
  async rollSkill(actor, skill) {
    await actor.rollSkill?.(skill, { dialog: true, chatMessage: true });
  },
  async useAction(actor, action) {
    if (action?.actionId) {
      const used = await useActorAction(actor, action.actionId, { dialog: true });
      if (used) return;
    }
    const item = actor.items?.get?.(action?.itemId ?? action?.id);
    if (item) await useHudItem(actor, item);
  },
  async removeCondition(actor, ids) {
    await removeCondition(actor, ids);
  }
};
