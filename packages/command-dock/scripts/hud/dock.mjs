import { MODULE_ID, TEMPLATE_ROOT } from "../const.mjs";
import { adaptActor } from "../crucible/adapter.mjs";
import { DEFENSE_HEX, HUD_TAB_ICONS, TAB_ICONS } from "../extras/icon-data.mjs";
import { iconUrl, skillIcon } from "../extras/icons.mjs";
import { dimUnaffordableEnabled, dockPlacement, dockScale, hideHotbar, isMacroBarEnabled, isPartyPanelEnabled, richTooltipsEnabled } from "../settings.mjs";
import { affordability, tooltipLines } from "./afford.mjs";
import { applyPortraitDrop } from "./portrait-drop.mjs";
import { abilityCheckBonus, saveCheckSpec, useActorAction, useHudItem } from "./actions.mjs";
import { removeCondition } from "./conditions.mjs";
import { clearMissingMacros, macroSlots, writeMacroBinding } from "./macros.mjs";
import { adjustItemCount } from "./quantity.mjs";
import {
  executeHudDrop,
  macroForPayload,
  normalizeDropPayload,
  parseDragEventData,
  shortcutFromPayload
} from "./dnd.mjs";
import {
  dockActorLocked,
  ownedHeroes,
  pickerActorGroups,
  partyTokenControlled,
  pinDockActor,
  pinnedDockActorId,
  resolveDockActor,
  resolvePartyActor,
  setDockLocked
} from "./actor.mjs";
import { DEFAULT_ACTOR_IMG, actorImageSources, clampFlyout, safePool } from "./layout.mjs";
import { nextTravelPace, partyMemberRows, partyTravel } from "./model.mjs";

function pickerHeroes() {
  return pickerActorGroups().flatMap((group) => group.actors);
}

function localizeActionName(name) {
  if (!name || typeof name !== "string") return name ?? "";
  if (!name.includes(".")) return name;
  const localized = game.i18n?.localize?.(name);
  return localized && localized !== name ? localized : name;
}

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const PANELS = [
  { key: "attacks", icon: "fa-khanda", img: HUD_TAB_ICONS.attacks, label: "ECT.Dock.Panels.Attacks", hint: "ECT.Dock.Panels.AttacksHint", cols: 2, colw: "21rem" },
  { key: "actions", icon: "fa-burst", img: HUD_TAB_ICONS.actions, label: "ECT.Dock.Panels.Actions", hint: "ECT.Dock.Panels.ActionsHint", cols: 2, colw: "19rem" },
  { key: "skills", icon: "fa-list-check", img: HUD_TAB_ICONS.skills, label: "ECT.Dock.Panels.Skills", hint: "ECT.Dock.Panels.SkillsHint", cols: 3, colw: "13rem" },
  { key: "gear", icon: "fa-suitcase", img: HUD_TAB_ICONS.gear, label: "ECT.Dock.Panels.Gear", hint: "ECT.Dock.Panels.GearHint", cols: 2, colw: "22rem" },
  { key: "extras", icon: "fa-ellipsis", img: HUD_TAB_ICONS.extras, label: "ECT.Dock.Panels.Extras", hint: "ECT.Dock.Panels.ExtrasHint", cols: 2, colw: "24rem" }
];

const PANEL_LAYOUT = Object.fromEntries(PANELS.map((panel) => [panel.key, panel]));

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

function route(path) {
  return path ? iconUrl(path) : "";
}

function pips(pool) {
  const max = Math.max(1, Math.min(8, pool.max || 0));
  return Array.from({ length: max }, (_, index) => index < pool.value);
}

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
      togglePanel: EmberDock.onTogglePanel,
      rollSkill: EmberDock.onRollSkill,
      rollAbility: EmberDock.onRollAbility,
      rollSave: EmberDock.onRollSave,
      useItem: EmberDock.onUseItem,
      useActorAction: EmberDock.onUseActorAction,
      castSavedSpell: EmberDock.onCastSavedSpell,
      adjustResource: EmberDock.onAdjustResource,
      rollDie: EmberDock.onRollDie,
      openImporter: EmberDock.onOpenImporter,
      openSheet: EmberDock.onOpenSheet,
      pickActor: EmberDock.onPickActor,
      adjustQty: EmberDock.onAdjustQty,
      toggleEquip: EmberDock.onToggleEquip,
      useMacro: EmberDock.onUseMacro,
      useShortcut: EmberDock.onUseShortcut,
      cyclePace: EmberDock.onCyclePace,
      openPartySheet: EmberDock.onOpenPartySheet,
      partyRecover: EmberDock.onPartyRecover,
      partyRest: EmberDock.onPartyRest,
      openMemberSheet: EmberDock.onOpenMemberSheet,
      pinMember: EmberDock.onPinMember,
      toggleLock: EmberDock.onToggleLock,
      toggleCondition: EmberDock.onToggleCondition
    }
  };

  static PARTS = {
    dock: {
      template: `${TEMPLATE_ROOT}/hud/dock.hbs`,
      root: true
    },
    panel: {
      template: `${TEMPLATE_ROOT}/hud/panel.hbs`
    }
  };

  openPanel = null;

  async _prepareContext() {
    const actor = resolveDockActor();
    const snapshot = actor && actor.type !== "group" ? adaptActor(actor) : null;
    const party = resolvePartyActor();
    const partyControlled = partyTokenControlled();
    const abilities = snapshot
      ? Object.values(snapshot.abilities).map((ability) => ({ ...ability, icon: route(ability.icon) }))
      : [];
    if (snapshot) {
      snapshot.img = route(actorImageSources({ img: snapshot.img || actor.img, prototypeToken: actor.prototypeToken })[0]);
      snapshot.imgFallback = DEFAULT_ACTOR_IMG;
      for (const ability of Object.values(snapshot.abilities)) ability.icon = route(ability.icon);
      for (const skill of snapshot.skills) skill.icon = route(skillIcon(skill.id));
      for (const group of snapshot.skillGroups) {
        group.skillPanel = ["exp", "kno", "soc", "trade"].includes(group.id);
        group.rows = group.rows.map((row) => ({ ...row, icon: route(skillIcon(row.id)) }));
      }
      for (const item of snapshot.items) item.img = route(item.img) || item.img;
      for (const list of [snapshot.attacks, snapshot.talents, snapshot.spells, snapshot.gear, snapshot.actions, snapshot.reactions, snapshot.defaultActions]) {
        for (const row of list) {
          row.img = route(row.img) || row.img;
          if (row.name) row.name = localizeActionName(row.name);
        }
      }
      for (const condition of snapshot.conditions) {
        const status = CONFIG.statusEffects?.find?.((entry) => entry.id === condition.id);
        condition.img = route(status?.img || condition.img);
        if (status?.name) condition.name = game.i18n.localize(status.name);
      }
      for (const key of ["health", "wounds", "morale", "madness", "focus", "action", "heroism"]) {
        const safe = safePool(snapshot.resources[key]);
        snapshot.resources[key] = { ...snapshot.resources[key], ...safe, pips: pips(safe) };
      }
    }
    const panels = PANELS.map((panel) => ({ ...panel, img: route(panel.img), active: panel.key === this.openPanel }));
    if (party && isPartyPanelEnabled()) {
      panels.push({
        key: "party",
        icon: "fa-users",
        img: HUD_TAB_ICONS.party,
        label: "ECT.Dock.Panels.Party",
        hint: "ECT.Dock.Panels.PartyHint",
        cols: 2,
        colw: "22rem",
        active: this.openPanel === "party",
        partyLit: partyControlled
      });
    }
    const layout = panels.find((panel) => panel.key === this.openPanel) ?? PANEL_LAYOUT[this.openPanel];
    const travel = party ? partyTravel(party) : null;
    const context = {
      actor,
      snapshot,
      abilities,
      party: party
        ? {
            id: party.id,
            name: party.name,
            travel,
            recoverLabel: game.user?.isGM ? "ECT.Party.GroupRecover" : "ECT.Party.Recover",
            restLabel: game.user?.isGM ? "ECT.Party.GroupRest" : "ECT.Party.Rest",
            members: partyMemberRows(party, { pinnedId: pinnedDockActorId() }).map((member) => ({
              ...member,
              img: route(member.img) || member.img
            }))
          }
        : null,
      partyMode: Boolean(party && !snapshot),
      partyControlled,
      panels,
      openPanel: this.openPanel,
      panelSkills: this.openPanel === "skills",
      panelAttacks: this.openPanel === "attacks",
      panelActions: this.openPanel === "actions",
      panelGear: this.openPanel === "gear",
      panelExtras: this.openPanel === "extras",
      panelParty: this.openPanel === "party",
      openPanelLabel: layout?.label ?? "",
      panelCols: layout?.cols ?? 2,
      panelColW: layout?.colw ?? "21rem",
      tabIcons: Object.fromEntries(Object.entries(TAB_ICONS).map(([key, path]) => [key, route(path)])),
      defenseHex: Object.fromEntries(Object.entries(DEFENSE_HEX).map(([key, path]) => [key, route(path)])),
      importerEnabled: false,
      showParty: isPartyPanelEnabled(),
      showMacros: isMacroBarEnabled(),
      canDelay: Boolean(actor?.actions?.delay || snapshot?.defaultActions?.some?.((row) => row.actionKey === "delay" || row.id === "delay")),
      heroes: pickerHeroes().map((hero) => ({ id: hero.id, name: hero.name, selected: hero.id === actor?.id })),
      pickerGroups: pickerActorGroups().map((group) => ({
        label: group.label,
        actors: group.actors.map((entry) => ({ id: entry.id, name: entry.name, selected: entry.id === actor?.id }))
      })),
      ownedStrip: !snapshot ? pickerHeroes().map((hero) => ({ id: hero.id, name: hero.name, img: route(hero.img) || hero.img || "" })) : [],
      showHeroPicker: !snapshot || pickerHeroes().length > 0 || Boolean(game.user?.isGM),
      actorLocked: dockActorLocked(),
      canLock: Boolean(actor && actor.type !== "group"),
      shortcuts: this.#shortcuts(actor, snapshot),
      macros: this.#macros(actor)
    };
        Hooks.callAll("commandDockPrepareContext", context);
    return context;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    this.#mountInUiBottom();
    this.element.dataset.actorId = context.actor?.id ?? "";
    const placement = dockPlacement();
    this.element.dataset.placement = placement;
    this.element.classList.toggle("ect-left", placement === "leftEdge");
    this.element.classList.toggle("ect-bottom-left", placement === "bottomLeft");
    this.element.classList.toggle("ect-bottom-center", placement === "bottomCenter");
    document.body?.classList.toggle("ect-place-left", placement === "leftEdge");
    document.body?.classList.toggle("ect-place-center", placement === "bottomCenter");
    const scale = dockScale();
    this.element.style.setProperty("--ect-scale", String(scale));
    this.element.style.setProperty("--ect-dock-scale", String(scale));
    this.element.style.zoom = "";
    this.element.style.transform = `scale(${scale})`;
    this.element.style.transformOrigin = placement === "leftEdge" ? "top left" : placement === "bottomCenter" ? "bottom center" : "bottom left";
    this.element.style.setProperty("--ect-dock-half", `${Math.round((this.element.offsetWidth || 0) / 2)}px`);
    this.#bindHeroPicker();
    this.element.classList.toggle("ect-party-controlled", Boolean(context.partyControlled));
    this.element.classList.toggle("ect-party-mode", Boolean(context.partyMode));
    this.element.classList.toggle("ect-locked", Boolean(context.actorLocked));
    this.#syncChrome();
    this.#placePanel();
    this.#bindSearch();
    this.#bindDragDrop();
    this.#bindPortraitDrop();
    this.#bindRichTooltips();
  }

  #bindPortraitDrop() {
    const portrait = this.element.querySelector(".ect-portrait");
    if (!portrait) return;
    portrait.addEventListener("dragover", (event) => event.preventDefault());
    portrait.addEventListener("drop", async (event) => {
      event.preventDefault();
      const actor = resolveDockActor();
      const payload = parseDragEventData(event);
      await applyPortraitDrop(actor, payload);
      this.render();
    });
  }

  #bindRichTooltips() {
    if (!richTooltipsEnabled() && !dimUnaffordableEnabled()) return;
    const actor = resolveDockActor();
    const combat = game.combat;
    const ownTurn = Boolean(combat?.started && combat.combatant?.actor?.id === actor?.id);
    for (const row of this.element.querySelectorAll("[data-action-id], .ect-slot")) {
      const actionId = row.dataset.actionId;
      const live = actionId ? actor?.actions?.[actionId] : null;
      const action = live ?? { cost: {}, description: row.dataset.tooltip || row.title || "" };
      const result = affordability(actor, action, { inCombat: Boolean(combat?.started), ownTurn });
      if (dimUnaffordableEnabled() && !result.ok) row.classList.add("ect-unaffordable");
      if (!richTooltipsEnabled()) continue;
      const lines = tooltipLines({ ...action, description: action.description || action.name }, actor, { inCombat: Boolean(combat?.started), ownTurn });
      const text = lines.filter(Boolean).join(" · ");
      if (!text) continue;
      row.dataset.tooltip = text;
      row.addEventListener("mouseenter", () => {
        const manager = game.tooltip ?? foundry?.applications?.ux?.TooltipManager?.implementation;
        manager?.activate?.(row, { text, html: text });
      });
    }
    if (richTooltipsEnabled()) {
      for (const row of this.element.querySelectorAll(".ect-panel [data-spell-id]")) {
        const text = row.dataset.tooltip || row.title || "";
        if (!text) continue;
        row.addEventListener("mouseenter", () => {
          const manager = game.tooltip ?? foundry?.applications?.ux?.TooltipManager?.implementation;
          manager?.activate?.(row, { text, html: text });
        });
      }
    }
  }

  #mountInUiBottom() {
    const host = document.getElementById("interface") ?? document.body;
    if (host && this.element.parentElement !== host) host.append(this.element);
    this.#syncUiBottomVisibility();
  }

  #syncUiBottomVisibility() {
    // Group Move and Vistas can hide #ui-bottom. The dock stays mounted on #interface.
    this.element.classList.remove("ect-ui-hidden");
    this.element.hidden = false;
  }

  #syncChrome() {
    const scale = dockScale();
    document.body?.classList.toggle("ect-hud-active", true);
    document.body?.classList.toggle("ect-hide-hotbar", hideHotbar());
    document.body?.style.setProperty("--ect-scale", String(scale));
    document.body?.style.setProperty("--ect-dock-scale", String(scale));
    const box = this.element.getBoundingClientRect();
    const clearance = Math.ceil((box.height || 0) + 12);
    document.body?.style.setProperty("--ect-players-offset", `${clearance}px`);
  }

  #placePanel() {
    const panel = this.element.querySelector(".ect-panel");
    if (!panel || !this.openPanel || panel.hidden) return;
    const tab = this.element.querySelector(`.ect-panels [data-panel="${this.openPanel}"]`);
    if (!tab) return;
    const scale = dockScale() || 1;
    const dockBox = this.element.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    const width = panel.offsetWidth;
    panel.style.position = "absolute";
    const height = panel.offsetHeight || 240;
    if (dockPlacement() === "leftEdge") {
      const clamped = clampFlyout({
        left: dockBox.right + 8,
        top: tabBox.top,
        width: width * scale,
        height: height * scale,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight
      });
      panel.style.position = "fixed";
      panel.style.left = `${clamped.left}px`;
      panel.style.top = `${clamped.top}px`;
      panel.style.bottom = "auto";
      panel.style.setProperty("--tail", `${tabBox.height / 2}px`);
      return;
    }
    const center = tabBox.left + tabBox.width / 2;
    const clamped = clampFlyout({
      left: center - (width * scale) / 2,
      top: dockBox.top - height * scale - 8,
      width: width * scale,
      height: height * scale,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight
    });
    panel.style.position = "fixed";
    panel.style.left = `${(clamped.left - dockBox.left) / scale}px`;
    panel.style.top = "auto";
    panel.style.bottom = "calc(100% + 8px)";
    panel.style.setProperty("--tail", `${(center - clamped.left) / scale}px`);
  }

  #bindSearch() {
    const input = this.element.querySelector(".ect-panel-search");
    if (!input) return;
    input.addEventListener("input", () => {
      const query = input.value.trim().toLowerCase();
      for (const row of this.element.querySelectorAll("[data-search]")) {
        row.hidden = Boolean(query) && !row.dataset.search.toLowerCase().includes(query);
      }
    });
  }

  #shortcuts(actor, snapshot) {
    if (!actor || !snapshot) return Array.from({ length: 14 }, (_, index) => ({ index, empty: true }));
    const stored = actor.getFlag(MODULE_ID, `shortcuts.${game.user.id}`) ?? [];
    return Array.from({ length: 14 }, (_, index) => {
      const ref = stored[index];
      if (!ref) return { index, empty: true };
      if (ref.kind === "skill") {
        const skill = snapshot.skills.find((row) => row.id === ref.skill);
        return {
          index,
          kind: "skill",
          skill: ref.skill,
          name: skill?.label ?? ref.skill,
          score: skill?.score ?? 0,
          img: route(skillIcon(ref.skill))
        };
      }
      if (ref.kind === "macro") {
        const macro = game.macros?.get(ref.id);
        return {
          index,
          kind: "macro",
          macroId: ref.id,
          name: macro?.name ?? "Macro",
          img: macro?.img ? route(macro.img) : route("icons/svg/dice-target.svg")
        };
      }
      if (ref.kind === "action") {
        const item = snapshot.items.find((row) => row.id === ref.itemId);
        const action = snapshot.defaultActions.find((row) => row.actionKey === ref.actionId || row.id === ref.actionId)
          ?? snapshot.actions.find((row) => row.actionKey === ref.actionId)
          ?? snapshot.reactions.find((row) => row.actionKey === ref.actionId);
        return {
          index,
          kind: "action",
          actionId: ref.actionId,
          itemId: ref.itemId ?? "",
          name: action?.name ?? item?.name ?? ref.actionId,
          img: route(action?.img || item?.img) || route("icons/svg/aura.svg")
        };
      }
      if (ref.kind === "spell") {
        const ew = game.modules?.get?.("emberwright");
        const summary = ew?.active ? ew.api?.getSpellSummary?.(actor, ref.spellId) : null;
        const imgPath = summary?.img || ref.img || "icons/magic/air/air-smoke-casting.webp";
        return {
          index,
          kind: "spell",
          spellId: ref.spellId,
          actorId: ref.actorId || actor.id,
          name: summary?.name || ref.name || ref.spellId,
          img: route(imgPath) || imgPath
        };
      }
      const item = snapshot.items.find((row) => row.id === ref.id);
      return {
        index,
        kind: "item",
        id: ref.id,
        uuid: item?.uuid ?? "",
        name: item?.name ?? "Missing",
        img: route(item?.img) || route("icons/svg/item-bag.svg")
      };
    });
  }

  #macros(actor) {
    if (actor?.isOwner) clearMissingMacros(actor, game.user?.id).catch(() => {});
    return macroSlots(actor, game.user?.id).map((slot) => ({
      ...slot,
      img: slot.img ? route(slot.img) : ""
    }));
  }

  #bindDragDrop() {
    const root = this.element;
    if (root.dataset.dndBound === "true") {
      // Rebind after each render because the previous nodes were replaced.
    }
    root.dataset.dndBound = "true";
    for (const slot of root.querySelectorAll(".ect-macro, .ect-slot")) {
      slot.addEventListener("dragover", (event) => {
        event.preventDefault();
        slot.classList.add("ect-drop-target");
      });
      slot.addEventListener("dragleave", () => slot.classList.remove("ect-drop-target"));
      slot.addEventListener("drop", (event) => this.#onDrop(event, slot));
      slot.addEventListener("contextmenu", (event) => this.#onClearSlot(event, slot));
      if (slot.classList.contains("ect-macro") && slot.dataset.macro) {
        slot.setAttribute("draggable", "true");
        slot.addEventListener("dragstart", (event) => {
          const payload = { type: "Macro", id: slot.dataset.macro, uuid: game.macros.get(slot.dataset.macro)?.uuid ?? "", fromSlot: Number(slot.dataset.slot) };
          event.dataTransfer?.setData("text/plain", JSON.stringify(payload));
        });
      }
    }
    for (const row of root.querySelectorAll(".ect-panel [data-drag]")) {
      row.setAttribute("draggable", "true");
      row.addEventListener("dragstart", (event) => {
        event.dataTransfer?.setData("text/plain", row.dataset.drag);
      });
    }
  }

  async #onDrop(event, slot) {
    event.preventDefault();
    slot.classList.remove("ect-drop-target");
    const payload = normalizeDropPayload(parseDragEventData(event));
    if (!payload) return;
    if (slot.classList.contains("ect-macro")) {
      const actor = resolveDockActor();
      if (!actor?.isOwner) {
        ui.notifications?.warn(game.i18n.localize("ECT.Dock.CannotBindMacro"));
        return;
      }
      const hotbarSlot = Number(slot.dataset.slot);
      if (payload.fromSlot && payload.fromSlot !== hotbarSlot) {
        const current = macroSlots(actor, game.user.id);
        const moving = current[payload.fromSlot - 1];
        const target = current[hotbarSlot - 1];
        await writeMacroBinding(actor, game.user.id, hotbarSlot, moving?.id ? { id: moving.id, uuid: moving.uuid } : null);
        await writeMacroBinding(actor, game.user.id, payload.fromSlot, target?.id ? { id: target.id, uuid: target.uuid } : null);
      } else {
        const macro = await macroForPayload(payload);
        if (!macro) {
          ui.notifications?.warn(game.i18n.localize("ECT.Dock.MissingMacro"));
          return;
        }
        await writeMacroBinding(actor, game.user.id, hotbarSlot, { id: macro.id, uuid: macro.uuid ?? "" });
      }
      this.render();
      return;
    }
    const actor = resolveDockActor();
    if (!actor?.isOwner) return;
    const stored = [...(actor.getFlag(MODULE_ID, `shortcuts.${game.user.id}`) ?? [])];
    stored[Number(slot.dataset.slot)] = shortcutFromPayload(payload);
    await actor.setFlag(MODULE_ID, `shortcuts.${game.user.id}`, stored);
    this.render();
  }

  async #onClearSlot(event, slot) {
    event.preventDefault();
    event.stopPropagation();
    if (slot.classList.contains("ect-macro")) {
      const actor = resolveDockActor();
      if (!actor?.isOwner) {
        ui.notifications?.warn(game.i18n.localize("ECT.Dock.CannotBindMacro"));
        return;
      }
      await writeMacroBinding(actor, game.user.id, Number(slot.dataset.slot), null);
      this.render();
      return;
    }
    const actor = resolveDockActor();
    if (!actor?.isOwner) return;
    const stored = [...(actor.getFlag(MODULE_ID, `shortcuts.${game.user.id}`) ?? [])];
    stored[Number(slot.dataset.slot)] = null;
    await actor.setFlag(MODULE_ID, `shortcuts.${game.user.id}`, stored);
    this.render();
  }

  static onTogglePanel(_event, target) {
    const key = target.dataset.panel;
    this.openPanel = this.openPanel === key ? null : key;
    this.render();
  }

  static async onRollAbility(_event, target) {
    const actor = resolveDockActor();
    const ability = target.dataset.ability;
    if (!actor || !ability) return;
    if (typeof actor.rollAbility === "function") {
      await actor.rollAbility(ability, { dialog: true, chatMessage: true });
      return;
    }
    const bonus = abilityCheckBonus(actor, ability);
    await rollStandardCheck(actor, ability, bonus, ability);
  }

  static async onRollSave(_event, target) {
    const actor = resolveDockActor();
    const defense = target.dataset.defense;
    if (!actor || !defense) return;
    if (typeof actor.rollDefense === "function") {
      await actor.rollDefense(defense, { dialog: true, chatMessage: true });
      return;
    }
    if (typeof actor.rollResistance === "function") {
      await actor.rollResistance(defense, { dialog: true, chatMessage: true });
      return;
    }
    if (typeof actor.rollCheck === "function") {
      await actor.rollCheck({ defense, dialog: true, chatMessage: true });
      return;
    }
    const spec = saveCheckSpec(actor, defense);
    await rollStandardCheck(actor, defense, spec.bonus, defense, spec.dc);
  }

  static async onRollSkill(_event, target) {
    const actor = resolveDockActor();
    const skill = target.dataset.skill;
    if (!actor?.rollSkill || !skill) return;
    await actor.rollSkill(skill, { dialog: true, chatMessage: true });
  }

  static async onUseItem(_event, target) {
    const actor = resolveDockActor();
    const item = actor?.items.get(target.dataset.itemId);
    if (!item) return;
    await useHudItem(actor, item);
  }

  static async onCastSavedSpell(_event, target) {
    const actor = resolveDockActor();
    const spellId = target.dataset.spellId;
    if (!actor || !spellId) return;
    await executeHudDrop({ type: "emberwright.spell", actorId: actor.id, spellId });
  }

  static async onUseActorAction(_event, target) {
    const actor = resolveDockActor();
    const actionId = target.dataset.actionId;
    if (!actor || !actionId) return;
    const used = await useActorAction(actor, actionId, { dialog: true });
    if (used) return;
    const item = target.dataset.itemId ? actor.items?.get(target.dataset.itemId) : null;
    if (item) item.sheet?.render(true);
    else ui.notifications?.warn(game.i18n.localize("ECT.Dock.NoAction"));
  }

  static async onAdjustResource(event, target) {
    const actor = resolveDockActor();
    if (!actor?.isOwner) return;
    const resource = target.dataset.resource;
    const delta = event.button === 2 || target.dataset.delta === "-1" ? -1 : 1;
    if (typeof actor.alterResources === "function") {
      await actor.alterResources({ [resource]: delta });
      return;
    }
    const pool = actor.system.resources?.[resource] ?? {};
    const max = pool.max == null ? Number.POSITIVE_INFINITY : Number(pool.max);
    const next = Math.max(0, Math.min(max, (pool.value ?? 0) + delta));
    await actor.update({ [`system.resources.${resource}.value`]: next });
  }

  static async onRollDie(_event, target) {
    const formula = target.dataset.formula;
    const roll = await new Roll(formula).evaluate();
    await roll.toMessage({ flavor: game.i18n.localize("ECT.Dice.Roll") });
  }

  static onOpenImporter() {
    Hooks.callAll("ectOpenImporter");
  }

  static onOpenSheet() {
    resolveDockActor()?.sheet?.render(true);
  }

  #bindHeroPicker() {
    const select = this.element.querySelector("select[data-hero-picker]");
    if (!select || select.dataset.bound === "true") return;
    select.dataset.bound = "true";
    select.addEventListener("change", () => EmberDock.onPickActor.call(this, null, select));
  }

  static async onPickActor(_event, target) {
    const actor = game.actors.get(target.value);
    if (!actor) {
      pinDockActor(null);
      this.render();
      return;
    }
    pinDockActor(actor.id);
    this.render();
  }

  static async onAdjustQty(_event, target) {
    const actor = resolveDockActor();
    const item = actor?.items.get(target.dataset.itemId);
    await adjustItemCount(actor, item, Number(target.dataset.by || 0));
  }

  static async onToggleEquip(_event, target) {
    const actor = resolveDockActor();
    const item = actor?.items.get(target.dataset.itemId);
    if (!actor?.isOwner || !item) return;
    await item.update({ "system.equipped": !item.system.equipped });
  }

  static async onUseMacro(_event, target) {
    const actor = resolveDockActor();
    const slot = macroSlots(actor, game.user?.id).find((entry) => String(entry.slot) === String(target.dataset.slot));
    const macro = slot?.id ? game.macros.get(slot.id) : null;
    if (!macro) {
      ui.notifications?.warn(game.i18n.localize("ECT.Dock.MissingMacro"));
      return;
    }
    await macro.execute();
  }

  static async onUseShortcut(_event, target) {
    const actor = resolveDockActor();
    const stored = actor?.getFlag(MODULE_ID, `shortcuts.${game.user.id}`) ?? [];
    const ref = stored[Number(target.dataset.slot)];
    if (!ref) return;
    await executeHudDrop(ref.kind === "skill" ? { type: "Skill", skill: ref.skill } : ref.kind === "macro" ? { type: "Macro", id: ref.id, uuid: ref.uuid } : ref.kind === "action" ? { type: "Action", actionId: ref.actionId, itemId: ref.itemId } : ref.kind === "spell" ? { type: "Spell", spellId: ref.spellId, actorId: ref.actorId } : { type: "Item", id: ref.id, uuid: ref.uuid });
  }

  static async onCyclePace() {
    const party = resolvePartyActor();
    if (!party || !(game.user.isGM || party.isOwner)) return;
    const pace = nextTravelPace(party.system?.movement?.pace ?? "normal");
    try {
      await party.update({ "system.movement.pace": pace });
    } catch (error) {
      ui.notifications?.warn(error?.message ?? String(error));
    }
  }

  static onOpenPartySheet() {
    resolvePartyActor()?.sheet?.render(true);
  }

  static async onPartyRecover() {
    await EmberDock.#runPartyAction("recover");
  }

  static async onPartyRest() {
    await EmberDock.#runPartyAction("rest");
  }

  static async #runPartyAction(kind) {
    if (game.user?.isGM) {
      const party = resolvePartyActor();
      if (!party) return;
      const method = party.system?.[kind] ?? party[kind];
      try {
        if (typeof method === "function") {
          await method.call(party.system?.[kind] ? party.system : party);
          return;
        }
        party.sheet?.render(true);
        ui.notifications?.info(game.i18n.localize(kind === "recover" ? "ECT.Party.RecoverOnSheet" : "ECT.Party.RestOnSheet"));
      } catch (error) {
        ui.notifications?.warn(error?.message ?? String(error));
      }
      return;
    }
    const hero = resolveDockActor() ?? game.user?.character ?? null;
    if (!hero || hero.type === "group" || !hero.isOwner) {
      ui.notifications?.warn(game.i18n.localize("ECT.Party.NeedHero"));
      return;
    }
    const used = await useActorAction(hero, kind, { dialog: true });
    if (!used) ui.notifications?.warn(game.i18n.localize("ECT.Dock.NoAction"));
  }

  static onOpenMemberSheet(_event, target) {
    game.actors.get(target.dataset.actorId)?.sheet?.render(true);
  }

  static onPinMember(_event, target) {
    const actor = game.actors.get(target.dataset.actorId);
    if (!actor || !(game.user.isGM || actor.isOwner)) return;
    pinDockActor(actor.id);
    this.render();
  }

  static async onToggleCondition(_event, target) {
    const actor = resolveDockActor();
    await removeCondition(actor, {
      conditionId: target?.dataset?.conditionId ?? "",
      effectId: target?.dataset?.effectId ?? ""
    });
    this.render();
  }

  static onToggleLock() {
    const actor = resolveDockActor();
    if (dockActorLocked()) {
      setDockLocked(false);
    } else if (actor?.id) {
      pinDockActor(actor.id, { locked: true });
    }
    this.render();
  }
}

let dock = null;

export function getDock() {
  return dock;
}

export { executeHudDrop };

export function syncHotbarVisibility() {
  document.body?.classList.toggle("ect-hide-hotbar", Boolean(getDock()) && hideHotbar());
  document.getElementById("hotbar")?.classList.toggle("ect-hotbar-hidden", Boolean(getDock()) && hideHotbar());
}

export async function renderDock() {
  if (!dock) dock = new EmberDock();
  await dock.render({ force: true });
  syncHotbarVisibility();
  return dock;
}

export async function closeDock() {
  if (!dock) return;
  await dock.close();
  document.body?.classList.remove("ect-hide-hotbar", "ect-hud-active");
  document.body?.style.removeProperty("--ect-players-offset");
  document.getElementById("hotbar")?.classList.remove("ect-hotbar-hidden");
  dock = null;
}
