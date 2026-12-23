import { TRAY_TEMPLATE } from "../const.mjs";
import { liveSkillChoices } from "./snapshot.mjs";
import { isTrayEnabled, isTrayVisible, setTrayVisible } from "../settings.mjs";
import {
  openActorSheet,
  pingActor,
  requestGroupSave,
  requestGroupSkill,
  runGroupRecover,
  runGroupRest,
  targetActor
} from "./actions.mjs";
import { clampTrayPosition, readSidebarReserve, trayLayoutFromEnvironment } from "./layout.mjs";
import { resolvePartyActor, userOwnsParty } from "./party.mjs";
import { buildTrayModel, resolveActiveCombat } from "./tray-data.mjs";
import { buildInitiativeModel } from "../hud/initiative.mjs";
import { parseHealthWords, statusForViewer } from "../hud/health-words.mjs";
import { healthWordSetting, moraleWordSetting } from "../settings.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class EncounterTray extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "eet-tray",
    classes: ["eet-tray"],
    tag: "aside",
    window: { frame: false, positioned: false },
    actions: {
      toggleTray: EncounterTray.#onToggle,
      targetActor: EncounterTray.#onTarget,
      pingActor: EncounterTray.#onPing,
      openActor: EncounterTray.#onSheet,
      groupRecover: EncounterTray.#onRecover,
      groupRest: EncounterTray.#onRest,
      groupSkill: EncounterTray.#onSkill,
      groupSave: EncounterTray.#onSave,
      nextTurn: EncounterTray.#onNextTurn,
      previousTurn: EncounterTray.#onPreviousTurn
    }
  };

  static PARTS = {
    body: { template: TRAY_TEMPLATE }
  };

  collapsed = false;

  async _prepareContext() {
    const party = resolvePartyActor();
    const skills = liveSkillChoices(party);
    const combat = resolveActiveCombat(game);
    const model = buildTrayModel({
      party,
      combat,
      isGM: Boolean(game.user?.isGM),
      userOwnsParty: userOwnsParty(party),
      ownedActors: ownedTrayActors()
    });
    const initiative = buildInitiativeModel(combat, { isGM: Boolean(game.user?.isGM) });
    const words = parseHealthWords(healthWordSetting());
    const moraleWords = parseHealthWords(moraleWordSetting());
    const rows = (initiative?.rows ?? model.rows).map((row) => {
      const actor = game.actors?.get?.(row.id);
      if (!actor || game.user?.isGM || actor.isOwner) return row;
      return {
        ...row,
        healthLabel: statusForViewer({ value: row.health?.value, max: row.health?.max, owned: false, words }),
        moraleLabel: statusForViewer({ value: row.morale?.value, max: row.morale?.max, owned: false, words: moraleWords })
      };
    });
    return {
      ...model,
      ...(initiative ?? {}),
      rows: initiative ? rows : model.rows.map((row) => {
        const actor = game.actors?.get?.(row.id);
        if (!actor || game.user?.isGM || actor.isOwner || !row.health) return row;
        return {
          ...row,
          healthLabel: statusForViewer({ value: row.health.value, max: row.health.max, owned: false, words }),
          moraleLabel: statusForViewer({ value: row.morale.value, max: row.morale.max, owned: false, words: moraleWords })
        };
      }),
      collapsed: this.collapsed,
      skills,
      defaultSkill: skills[0]?.id ?? "",
      saves: [
        { id: "fortitude", label: "EET.Defense.Fortitude" },
        { id: "reflex", label: "EET.Defense.Reflex" },
        { id: "willpower", label: "EET.Defense.Willpower" }
      ]
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const host = document.getElementById("interface") ?? document.body;
    if (host && this.element.parentElement !== host) host.append(this.element);
    applyTrayLayout(this.element);
    this.element.hidden = !isTrayVisible();
    this.element.classList.toggle("is-collapsed", Boolean(context.collapsed));
    this.element.classList.toggle("is-readonly", Boolean(context.readOnly));
    this.element.classList.toggle("is-empty", Boolean(context.empty));
    this.element.dataset.visible = isTrayVisible() ? "true" : "false";
  }

  static #onToggle() {
    this.collapsed = !this.collapsed;
    this.render();
  }

  static #onTarget(_event, target) {
    if (!game.user?.isGM) return;
    targetActor(game.actors.get(target.dataset.actorId));
  }

  static #onPing(_event, target) {
    if (!game.user?.isGM) return;
    pingActor(game.actors.get(target.dataset.actorId));
  }

  static #onSheet(_event, target) {
    if (!game.user?.isGM) return;
    openActorSheet(game.actors.get(target.dataset.actorId));
  }

  static async #onRecover() {
    if (!game.user?.isGM) return;
    await runGroupRecover(resolvePartyActor());
    this.render();
  }

  static async #onRest() {
    if (!game.user?.isGM) return;
    await runGroupRest(resolvePartyActor());
  }

  static async #onSkill() {
    if (!game.user?.isGM) return;
    const skill = this.element.querySelector("[name=traySkill]")?.value;
    const dc = this.element.querySelector("[name=trayDc]")?.value || 15;
    if (!skill) return;
    await requestGroupSkill(resolvePartyActor(), skill, dc);
  }

  static async #onNextTurn() {
    if (!game.user?.isGM) return;
    await game.combat?.nextTurn?.();
  }

  static async #onPreviousTurn() {
    if (!game.user?.isGM) return;
    await game.combat?.previousTurn?.();
  }

  static async #onSave() {
    if (!game.user?.isGM) return;
    const defense = this.element.querySelector("[name=traySave]")?.value || "reflex";
    const dc = this.element.querySelector("[name=trayDc]")?.value || 15;
    await requestGroupSave(resolvePartyActor(), defense, dc);
  }
}

function ownedTrayActors() {
  const list = game.actors;
  const actors = Array.isArray(list) ? list : (list?.contents ?? (typeof list?.[Symbol.iterator] === "function" ? [...list] : []));
  return actors.filter((actor) => actor?.isOwner && actor.type !== "group");
}

export function applyTrayLayout(element) {
  if (!element) return;
  const box = trayLayoutFromEnvironment();
  const sidebarWidth = readSidebarReserve();
  const rect = typeof element.getBoundingClientRect === "function" ? element.getBoundingClientRect() : null;
  const savedLeft = Number.parseFloat(element.style.left);
  const savedTop = Number.parseFloat(element.style.top);
  const hasSaved = Number.isFinite(savedLeft) && element.style.left !== "" && !box.leftReserve;
  element.style.maxHeight = `${box.maxHeight}px`;
  element.style.left = box.leftReserve ? `${box.leftReserve}px` : "";
  if (hasSaved && rect) {
    const clamped = clampTrayPosition({
      left: savedLeft,
      top: Number.isFinite(savedTop) ? savedTop : box.top,
      width: rect.width || 280,
      height: rect.height || 200,
      viewportWidth: globalThis.window?.innerWidth ?? 1280,
      viewportHeight: globalThis.window?.innerHeight ?? 800,
      sidebarWidth
    });
    element.style.left = `${clamped.left}px`;
    element.style.top = `${clamped.top}px`;
    element.style.right = "auto";
    return;
  }
  element.style.top = `${box.top}px`;
  element.style.right = `${box.right}px`;
}

let tray = null;

export function getTray() {
  return tray;
}

export async function renderTray() {
  if (!isTrayEnabled()) return closeTray();
  if (!tray) tray = new EncounterTray();
  await tray.render({ force: true });
  return tray;
}

export async function closeTray() {
  if (!tray) return;
  await tray.close();
  tray = null;
}

export async function refreshTray() {
  if (!tray) return;
  if (tray.element && !tray.element.isConnected) {
    const host = document.getElementById("interface") ?? document.body;
    host?.append(tray.element);
  }
  await tray.render();
}

export async function setTrayShown(visible) {
  const next = Boolean(visible);
  await setTrayVisible(next);
  if (!isTrayEnabled()) return next;
  if (next) await renderTray();
  else await refreshTray();
  globalThis.ui?.controls?.render?.();
  return next;
}

export async function toggleTrayVisibility() {
  return setTrayShown(!isTrayVisible());
}

export function trayShouldStayMounted() {
  return true;
}

export function repositionTray() {
  if (tray?.element) applyTrayLayout(tray.element);
  positionTrayFallback();
}

let fallbackButton = null;

export function syncTrayFallback() {
  const enabled = isTrayEnabled();
  const controlsMissing = !document.getElementById("controls");
  let noCanvas = false;
  try {
    noCanvas = game.settings.get("core", "noCanvas") === true;
  } catch {
    noCanvas = false;
  }
  if (!enabled || (!controlsMissing && !noCanvas)) {
    fallbackButton?.remove();
    fallbackButton = null;
    return;
  }
  if (!fallbackButton) {
    fallbackButton = document.createElement("button");
    fallbackButton.type = "button";
    fallbackButton.id = "ect-tray-fallback";
    fallbackButton.className = "ect-tray-fallback";
    fallbackButton.textContent = game.i18n?.localize?.("ECT.Tray.Control") ?? "Toggle Encounter Tray";
    fallbackButton.addEventListener("click", () => {
      toggleTrayVisibility();
    });
    (document.getElementById("interface") ?? document.body).append(fallbackButton);
  }
  positionTrayFallback();
}

function positionTrayFallback() {
  if (!fallbackButton) return;
  const sidebarWidth = readSidebarReserve();
  fallbackButton.style.right = `${sidebarWidth + 12}px`;
}

