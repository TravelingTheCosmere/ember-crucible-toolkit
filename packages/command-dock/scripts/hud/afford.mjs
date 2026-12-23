function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function actionCost(action) {
  const cost = action?.cost ?? action?.tags?.activation ?? {};
  return {
    action: num(cost.action ?? cost.ap ?? action?.tags?.activation?.ap),
    focus: num(cost.focus ?? cost.fp ?? action?.tags?.activation?.fp),
    heroism: num(cost.heroism),
    reaction: Boolean(action?.reaction || action?.tags?.includes?.("reaction") || num(cost.reaction) > 0 || action?.actionType === "reaction")
  };
}

/**
 * Prefer Crucible's own unaffordable / canUse result when the live action exposes it.
 * Otherwise compare AP, Focus, and Heroism, and treat a reaction on the actor's own turn as blocked.
 */
export function affordability(actor, action, { inCombat = false, ownTurn = false } = {}) {
  const live = action?.live ?? action;
  if (live && typeof live.canUse === "boolean") {
    return { ok: live.canUse, reason: live.canUse ? "" : (live.unaffordableReason || "ECT.Dock.CannotAfford") };
  }
  if (live?.unaffordable) return { ok: false, reason: "ECT.Dock.CannotAfford" };
  if (typeof live?.canUse === "function") {
    try {
      const result = live.canUse();
      if (result === false) return { ok: false, reason: "ECT.Dock.CannotAfford" };
    } catch {
      // Fall through to the resource check.
    }
  }

  const cost = actionCost(action);
  const resources = actor?.system?.resources ?? {};
  if (cost.reaction && inCombat && ownTurn) return { ok: false, reason: "ECT.Dock.ReactionOwnTurn" };
  if (cost.action > num(resources.action?.value)) return { ok: false, reason: "ECT.Dock.NeedAction" };
  if (cost.focus > num(resources.focus?.value)) return { ok: false, reason: "ECT.Dock.NeedFocus" };
  if (cost.heroism > num(resources.heroism?.value)) return { ok: false, reason: "ECT.Dock.NeedHeroism" };
  if (action?.equipped === false) return { ok: false, reason: "ECT.Dock.NotEquipped" };
  if (action?.uses != null && num(action.uses) <= 0) return { ok: false, reason: "ECT.Dock.NoUses" };
  return { ok: true, reason: "" };
}

export function tooltipLines(action, actor, context = {}) {
  const cost = actionCost(action);
  const afford = affordability(actor, action, context);
  const lines = [];
  if (action?.description) lines.push(String(action.description).replace(/<[^>]+>/g, " ").trim());
  if (cost.action) lines.push(`AP ${cost.action}`);
  if (cost.focus) lines.push(`Focus ${cost.focus}`);
  if (action?.range != null && action.range !== "") lines.push(`Range ${action.range}`);
  if (cost.reaction) lines.push("Reaction");
  if (!afford.ok) lines.push(afford.reason);
  return lines;
}
