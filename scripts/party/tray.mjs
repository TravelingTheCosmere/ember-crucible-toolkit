import { TEMPLATE_ROOT } from "../const.mjs";
import { resolvePartyActor } from "../hud/actor.mjs";
import { partyMembers } from "../hud/model.mjs";
import { trayAvoidsDock, buildTrayModel } from "./tray-data.mjs";
import { pingActor, requestGroupSave, requestGroupSkill, runGroupRecover, runGroupRest, targetActor } from "./actions.mjs";
import { dockPlacement, dockScale } from "../settings.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

function userOwnsParty(party) {
  if (!party) return false;
  if (party.isOwner) return true;
  const characterId = game.user?.character?.id;
  return partyMembers(party).some((actor) => actor?.isOwner || actor?.id === characterId);
}

export class EncounterTray extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "ect-tray",
    classes: ["ect-tray", "ect-plate"],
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
      groupSave: EncounterTray.#onSave
    }
  };

  static PARTS = {
    body: { template: `${TEMPLATE_ROOT}/party/tray.hbs` }
  };

  collapsed = false;

  async _prepareContext() {
    const party = resolvePartyActor();
    const model = buildTrayModel({
      party,
      combat: game.combat ?? null,
      isGM: Boolean(game.user?.isGM),
      userOwnsParty: userOwnsParty(party)
    });
    return { ...model, collapsed: this.collapsed };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const host = document.getElementById("interface") ?? document.body;
    if (host && this.element.parentElement !== host) host.append(this.element);
    const box = trayAvoidsDock({
      placement: dockPlacement(),
      scale: dockScale(),
      viewportHeight: window.innerHeight
    });
    this.element.style.top = `${box.top}px`;
    this.element.style.right = `${box.right}px`;
    this.element.style.maxHeight = `${box.maxHeight}px`;
    this.element.hidden = !context.visible;
    this.element.classList.toggle("is-collapsed", Boolean(context.collapsed));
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
    game.actors.get(target.dataset.actorId)?.sheet?.render(true);
  }

  static async #onRecover() {
    await runGroupRecover(resolvePartyActor());
    this.render();
  }

  static async #onRest() {
    await runGroupRest(resolvePartyActor());
  }

  static async #onSkill() {
    const skill = this.element.querySelector("[name=traySkill]")?.value || "athletics";
    const dc = this.element.querySelector("[name=trayDc]")?.value || 15;
    await requestGroupSkill(resolvePartyActor(), skill, dc);
  }

  static async #onSave() {
    const defense = this.element.querySelector("[name=traySave]")?.value || "reflex";
    const dc = this.element.querySelector("[name=trayDc]")?.value || 15;
    await requestGroupSave(resolvePartyActor(), defense, dc);
  }
}

let tray = null;

export function getTray() {
  return tray;
}

export async function renderTray() {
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
