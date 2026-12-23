import { MODULE_ID } from "../const.mjs";
import { dockFollowMode } from "../settings.mjs";
import { partyMembers } from "./model.mjs";

let pinnedActorId = null;
let pinnedLocked = false;
let lastHeroId = null;
let pinRestored = false;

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

function persistPin() {
  const settings = globalThis.game?.settings;
  if (typeof settings?.set !== "function") return;
  Promise.resolve(settings.set(MODULE_ID, "pinnedActorId", pinnedActorId ?? "")).catch(() => {});
  Promise.resolve(settings.set(MODULE_ID, "pinnedLocked", pinnedLocked)).catch(() => {});
}

export function restoreDockPin() {
  pinRestored = true;
  try {
    const stored = globalThis.game?.settings?.get?.(MODULE_ID, "pinnedActorId");
    pinnedActorId = stored || null;
    pinnedLocked = Boolean(globalThis.game?.settings?.get?.(MODULE_ID, "pinnedLocked"));
  } catch {
    pinnedActorId = pinnedActorId ?? null;
  }
  rememberHero(actorById(pinnedActorId));
  return actorById(pinnedActorId);
}

function ensurePinRestored() {
  if (!pinRestored) restoreDockPin();
}

export function pinDockActor(actorId, { locked } = {}) {
  pinRestored = true;
  pinnedActorId = actorId || null;
  if (locked !== undefined) pinnedLocked = Boolean(locked);
  if (!pinnedActorId) pinnedLocked = false;
  const actor = actorById(pinnedActorId);
  rememberHero(actor);
  persistPin();
  return actor;
}

export function pinnedDockActorId() {
  ensurePinRestored();
  return pinnedActorId;
}

export function dockActorLocked() {
  ensurePinRestored();
  return pinnedLocked;
}

export function setDockLocked(locked) {
  pinRestored = true;
  pinnedLocked = Boolean(locked) && Boolean(pinnedActorId);
  persistPin();
  return pinnedLocked;
}

export function controlledGroupActor() {
  const controlled = controlledTokens();
  if (controlled.length === 1 && controlled[0]?.actor?.type === "group") return controlled[0].actor;
  return null;
}

export function partyTokenControlled() {
  return Boolean(controlledGroupActor());
}

let partyResolver = null;

export function setPartyResolver(resolver) {
  partyResolver = typeof resolver === "function" ? resolver : null;
}

/**
 * Resolve the Crucible party actor without touching token controls.
 * Order: registered setting resolver, Crucible party, controlled group token.
 * An unrelated world group is never used when crucible.party is unset.
 */
export function resolvePartyActor() {
  const resolved = partyResolver?.();
  if (resolved) return resolved;
  if (globalThis.crucible?.party) return globalThis.crucible.party;
  return controlledGroupActor();
}

function selectedActor() {
  const controlled = controlledTokens();
  if (controlled.length === 1 && controlled[0]?.actor) return controlled[0].actor;
  return null;
}

function canFollow(actor) {
  if (!actor || actor.type === "group") return false;
  if (globalThis.game?.user?.isGM) return true;
  return Boolean(actor.isOwner);
}

function ownedHeroList() {
  return ownedHeroes();
}

function fallbackActor() {
  const character = globalThis.game?.user?.character ?? null;
  if (character && character.type !== "group") return character;
  const heroes = ownedHeroList();
  if (heroes.length === 1) return heroes[0];
  const party = resolvePartyActor();
  const member = partyMembers(party).find((actor) => actor?.isOwner || globalThis.game?.user?.isGM);
  if (member && member.type !== "group") return member;
  return actorById(lastHeroId);
}

/**
 * Choose the actor shown by the dock.
 * A locked pin always wins. An unlocked pin is remembered across reloads, but
 * select mode follows the controlled token instead of letting an old pin override it.
 */
export function resolveDockActor() {
  ensurePinRestored();
  const pinned = actorById(pinnedActorId);
  if (pinnedLocked && pinned && pinned.type !== "group") return pinned;

  const mode = dockFollowMode();
  const character = globalThis.game?.user?.character ?? null;
  const selected = selectedActor();

  if (mode === "character") return character && character.type !== "group" ? character : fallbackActor();

  if (mode === "selectOnly") {
    if (canFollow(selected)) {
      rememberHero(selected);
      return selected;
    }
    return null;
  }

  if (mode === "combat") {
    const combatant = globalThis.game?.combat?.combatant?.actor;
    if (canFollow(combatant)) {
      rememberHero(combatant);
      return combatant;
    }
  }

  if (mode === "select" || mode === "combat") {
    if (canFollow(selected)) {
      rememberHero(selected);
      return selected;
    }
    if (selected?.type === "group" || !selected) {
      if (pinned && pinned.type !== "group") return pinned;
      return fallbackActor();
    }
    return fallbackActor();
  }

  if (pinned && pinned.type !== "group") return pinned;
  return fallbackActor();
}

function actorList() {
  const list = actors();
  if (!list) return [];
  return Array.isArray(list) ? list : Array.isArray(list.contents) ? list.contents : typeof list[Symbol.iterator] === "function" ? [...list] : [];
}

export function ownedHeroes() {
  return actorList().filter((actor) => actor?.type === "hero" && actor.isOwner);
}

export function ownedHudActors() {
  return actorList().filter((actor) => actor?.isOwner && actor.type !== "group");
}

export function sceneHudActors() {
  const tokens = globalThis.canvas?.tokens?.placeables ?? [];
  const seen = new Set();
  const rows = [];
  for (const token of tokens) {
    const actor = token?.actor;
    if (!actor || actor.type === "group" || seen.has(actor.id)) continue;
    seen.add(actor.id);
    rows.push(actor);
  }
  return rows;
}

export function pickerActorGroups() {
  const isGM = Boolean(globalThis.game?.user?.isGM);
  const pool = isGM ? actorList().filter((actor) => actor?.type !== "group") : ownedHeroes();
  const sceneIds = new Set(sceneHudActors().map((actor) => actor.id));
  const scene = sceneHudActors().filter((actor) => (isGM ? true : actor.isOwner && actor.type === "hero"));
  const heroes = pool.filter((actor) => actor.type === "hero" && !sceneIds.has(actor.id));
  const adversaries = pool.filter((actor) => actor.type !== "hero" && !sceneIds.has(actor.id));
  return [
    { id: "scene", label: "ECT.Dock.SceneActors", actors: scene },
    { id: "heroes", label: "ECT.Dock.Heroes", actors: heroes },
    { id: "adversaries", label: "ECT.Dock.Adversaries", actors: adversaries }
  ].filter((group) => group.actors.length);
}
