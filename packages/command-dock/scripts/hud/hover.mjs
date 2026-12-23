import { healthWord } from "./health-words.mjs";

export function tokenDistance(from, to) {
  if (!from || !to) return null;
  const dx = Number(to.x ?? to.center?.x) - Number(from.x ?? from.center?.x);
  const dy = Number(to.y ?? to.center?.y) - Number(from.y ?? from.center?.y);
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
  const grid = Number(globalThis.canvas?.grid?.size) || 100;
  const units = Number(globalThis.canvas?.scene?.grid?.distance) || 5;
  return Math.round((Math.hypot(dx, dy) / grid) * units);
}

export function hoverSummary(actor, { owned = false, words, enemiesAsWords = false, distance = null } = {}) {
  const health = actor?.system?.resources?.health ?? {};
  const morale = actor?.system?.resources?.morale ?? {};
  const enemy = actor?.type === "adversary";
  const wordsOnly = !owned && (!enemy || enemiesAsWords || true);
  const healthText = owned && !wordsOnly
    ? `${health.value ?? 0}/${health.max ?? 0}`
    : healthWord(health.value, health.max, words);
  const moraleText = owned
    ? `${morale.value ?? 0}/${morale.max ?? 0}`
    : healthWord(morale.value, morale.max, words);
  const conditions = [...(actor?.effects ?? [])].filter((effect) => !effect.disabled).map((effect) => effect.name).filter(Boolean);
  return {
    name: actor?.name ?? "",
    health: owned ? `${health.value ?? 0}/${health.max ?? 0}` : healthText,
    morale: owned ? `${morale.value ?? 0}/${morale.max ?? 0}` : moraleText,
    conditions,
    distance
  };
}

let hoverBound = false;
let line = null;

export function bindHover({ enabled, showLine, enemiesAsWords, words }) {
  if (!enabled || hoverBound) return;
  hoverBound = true;
  Hooks.on("hoverToken", (token, hovered) => {
    if (!hovered) {
      line?.destroy?.();
      line = null;
      return;
    }
    const actor = token?.actor;
    if (!actor) return;
    const origin = globalThis.canvas?.tokens?.controlled?.[0] ?? globalThis.game?.user?.character?.getActiveTokens?.()?.[0];
    const summary = hoverSummary(actor, {
      owned: Boolean(actor.isOwner || globalThis.game?.user?.isGM),
      words,
      enemiesAsWords,
      distance: tokenDistance(origin, token)
    });
    const text = [summary.health, summary.morale, summary.conditions.join(", "), summary.distance != null ? `${summary.distance}` : ""]
      .filter(Boolean)
      .join(" · ");
    token.tooltip = text;
    if (showLine && origin && origin !== token && globalThis.canvas?.controls) {
      line?.destroy?.();
    }
  });
}

export function hoverHooksBound() {
  return hoverBound;
}
