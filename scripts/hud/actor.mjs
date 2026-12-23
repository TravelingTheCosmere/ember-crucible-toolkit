import { dockFollowMode } from "../settings.mjs";

let pinnedActorId = null;
let lastHeroId = null;

function actors() {
  return globalThis.game?.actors;
}

function controlledTokens() {
  return globalThis.canvas?.tokens?.controlled ?? [];
}

function actorById(id) {
  if (!id) return null;
  return actors()?.get?.(id) ?? null;
}

function rememberHero(actor) {
  if (actor?.type === "hero" || actor?.type === "adversary") lastHeroId = actor.id;
}

export function pinDockActor(actorId) {
  pinnedActorId = actorId || null;
  const actor = actorById(pinnedActorId);
  rememberHero(actor);
  return actor;
}

export function pinnedDockActorId() {
  return pinnedActorId;
}

export function controlledGroupActor() {
  const controlled = controlledTokens();
  if (controlled.length === 1 && controlled[0]?.actor?.type === "group") return controlled[0].actor;
  return null;
}

export function partyTokenControlled() {
  return Boolean(controlledGroupActor());
}

/**
 * Resolve the Ember/Crucible party actor without touching token controls.
 * Order: Ember getParty, Crucible party, controlled group token, first group actor.
 */
export function resolvePartyActor() {
  const emberParty = globalThis.ember?.system?.getParty?.();
  if (emberParty) return emberParty;
  if (globalThis.crucible?.party) return globalThis.crucible.party;
  const controlled = controlledGroupActor();
  if (controlled) return controlled;
  const list = actors();
  if (!list) return null;
  if (typeof list.find === "function") return list.find((actor) => actor.type === "group") ?? null;
  for (const actor of list) {
    if (actor?.type === "group") return actor;
  }
  return null;
}

function selectedActor() {
  const controlled = controlledTokens();
  if (controlled.length === 1 && controlled[0]?.actor) return controlled[0].actor;
  return null;
}

/**
 * Choose the actor shown by the dock.
 * A controlled Party token never replaces an assigned hero, and a missing
 * selection falls back to that hero so Vistas and Group Move stay populated.
 */
export function resolveDockActor() {
  const pinned = actorById(pinnedActorId);
  if (pinned && pinned.type !== "group") return pinned;

  const mode = dockFollowMode();
  const character = globalThis.game?.user?.character ?? null;
  const selected = selectedActor();

  if (mode === "character") return character;

  if (mode === "selectOnly") {
    if (selected && selected.type !== "group") {
      rememberHero(selected);
      return selected;
    }
    return null;
  }

  if (mode === "combat") {
    const combatant = globalThis.game?.combat?.combatant?.actor;
    if (combatant && combatant.type !== "group") {
      rememberHero(combatant);
      return combatant;
    }
  }

  if (mode === "select" || mode === "combat") {
    if (selected && selected.type !== "group") {
      rememberHero(selected);
      return selected;
    }
    if (selected?.type === "group" || !selected) {
      if (character) return character;
      const last = actorById(lastHeroId);
      if (last) return last;
      return null;
    }
  }

  if (character) return character;
  return actorById(lastHeroId);
}

export function ownedHeroes() {
  const list = actors();
  if (!list) return [];
  const heroes = Array.isArray(list) ? list : Array.isArray(list.contents) ? list.contents : typeof list[Symbol.iterator] === "function" ? [...list] : [];
  return heroes.filter((actor) => actor?.type === "hero" && actor.isOwner);
}
