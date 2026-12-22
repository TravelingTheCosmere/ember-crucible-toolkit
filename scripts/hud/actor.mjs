import { dockFollowMode } from "../settings.mjs";

export function resolveDockActor() {
  const mode = dockFollowMode();
  if (mode === "combat") {
    const combatant = game.combat?.combatant;
    if (combatant?.actor) return combatant.actor;
  }
  if (mode === "select" || mode === "combat") {
    const controlled = canvas?.tokens?.controlled ?? [];
    if (controlled.length === 1 && controlled[0].actor) return controlled[0].actor;
  }
  return game.user?.character ?? null;
}

export function ownedHeroes() {
  return game.actors.filter((actor) => actor.type === "hero" && actor.isOwner);
}
