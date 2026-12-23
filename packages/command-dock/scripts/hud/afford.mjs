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

function plainText(value) {
  if (value == null || value === "") return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  if (typeof value === "object") {
    if (typeof value.label === "string") return value.label;
    if (typeof value.name === "string") return value.name;
    if (typeof value.value === "string" || typeof value.value === "number") return String(value.value);
  }
  return "";
}

export function formatRange(range) {
  if (range == null || range === "") return "";
  if (typeof range === "string" || typeof range === "number") return String(range);
  if (typeof range !== "object") return "";
  if (range.weapon) return "Weapon";
  const minimum = Number(range.minimum);
  const maximum = Number(range.maximum);
  const hasMin = Number.isFinite(minimum);
  const hasMax = Number.isFinite(maximum);
  if (hasMin && hasMax) return `${minimum}-${maximum} ft`;
  if (hasMax) return `${maximum} ft`;
  if (hasMin) return `${minimum}+ ft`;
  const category = plainText(range.category);
  return category && category !== "none" ? category : "";
}

export function tooltipLines(action, actor, context = {}) {
  const cost = actionCost(action);
  const afford = affordability(actor, action, context);
  const lines = [];
  const description = plainText(action?.description);
  if (description) lines.push(description.replace(/<[^>]+>/g, " ").trim());
  if (cost.action) lines.push(`AP ${cost.action}`);
  if (cost.focus) lines.push(`Focus ${cost.focus}`);
  const range = formatRange(action?.range);
  if (range) lines.push(`Range ${range}`);
  if (cost.reaction) lines.push("Reaction");
  const reason = plainText(afford.reason);
  if (!afford.ok && reason) lines.push(reason);
  return lines.filter((line) => line && !line.includes("[object Object]"));
}
