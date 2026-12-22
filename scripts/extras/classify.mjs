import { ATTACK_RESULTS, DEFAULT_CRIT_THRESHOLD } from "../crucible/catalog.mjs";

function numeric(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * Classify a Crucible 0.12.0 StandardCheck.
 * Success is total > dc. Failure is total <= dc.
 * Critical success: total > dc + (threshold ?? 6)
 * Critical failure: total <= dc - (threshold ?? 6)
 */
export function classifyCheck({ total, dc, criticalSuccessThreshold, criticalFailureThreshold } = {}) {
  const score = numeric(total);
  const target = numeric(dc);
  if (score == null || target == null) return null;
  const critSuccess = numeric(criticalSuccessThreshold) ?? DEFAULT_CRIT_THRESHOLD;
  const critFailure = numeric(criticalFailureThreshold) ?? DEFAULT_CRIT_THRESHOLD;
  const success = score > target;
  const criticalSuccess = score > target + critSuccess;
  const criticalFailure = score <= target - critFailure;
  let degree = "failure";
  if (criticalSuccess) degree = "criticalSuccess";
  else if (success) degree = "success";
  else if (criticalFailure) degree = "criticalFailure";
  return {
    kind: "check",
    total: score,
    dc: target,
    success,
    hit: success,
    degree,
    label: degreeLabel(degree)
  };
}

/**
 * Classify a Crucible AttackRoll using RESULT_TYPES when present,
 * otherwise fall back to total > dc (Crucible physical/other defense rule).
 */
export function classifyAttack({ total, dc, result } = {}) {
  const resultCode = numeric(result);
  if (resultCode != null && ATTACK_RESULTS[resultCode]) {
    const name = ATTACK_RESULTS[resultCode];
    const hit = resultCode >= 6;
    return {
      kind: "attack",
      result: resultCode,
      name,
      hit,
      success: hit,
      degree: hit ? (name === "hit" ? "success" : "glance") : "failure",
      label: attackLabel(name)
    };
  }
  const check = classifyCheck({ total, dc });
  if (!check) return null;
  return {
    kind: "attack",
    result: check.success ? 7 : 0,
    name: check.success ? "hit" : "miss",
    hit: check.success,
    success: check.success,
    degree: check.degree,
    label: check.success ? "Hit" : "Miss"
  };
}

export function classifyRoll(roll) {
  if (!roll) return null;
  const data = roll.data ?? roll.options?.data ?? {};
  const total = roll.total ?? roll._total;
  if (data.result != null || data.defenseType || roll.constructor?.name === "AttackRoll") {
    return classifyAttack({ total, dc: data.dc, result: data.result });
  }
  return classifyCheck({
    total,
    dc: data.dc,
    criticalSuccessThreshold: data.criticalSuccessThreshold,
    criticalFailureThreshold: data.criticalFailureThreshold
  });
}

export function classifyMessage(message) {
  const rolls = message?.rolls ?? [];
  const results = [];
  for (const roll of rolls) {
    const classified = classifyRoll(roll);
    if (classified) results.push(classified);
  }
  return results;
}

function degreeLabel(degree) {
  switch (degree) {
    case "criticalSuccess":
      return "Critical Success";
    case "success":
      return "Success";
    case "criticalFailure":
      return "Critical Failure";
    case "failure":
      return "Failure";
    default: {
      const exhaustive = degree;
      return String(exhaustive);
    }
  }
}

function attackLabel(name) {
  switch (name) {
    case "hit":
      return "Hit";
    case "glance":
      return "Glance";
    case "dodge":
      return "Dodge";
    case "parry":
      return "Parry";
    case "block":
      return "Block";
    case "armor":
      return "Armor";
    case "resist":
      return "Resist";
    case "miss":
      return "Miss";
    default: {
      const exhaustive = name;
      return String(exhaustive);
    }
  }
}
