function combatantsOf(combat) {
  const list = combat?.combatants;
  if (!list) return [];
  if (Array.isArray(list)) return list;
  if (Array.isArray(list.contents)) return list.contents;
  if (typeof list[Symbol.iterator] === "function") return [...list];
  return [];
}

export function delayFlag(combatant, round) {
  const delay = combatant?.actor?.flags?.crucible?.delay;
  if (!delay || delay.round !== round) return null;
  return delay;
}

/** Match CrucibleCombat#_sortCombatants: initiative, Delay, ability, action max, type, name. */
export function compareCombatants(a, b, round = a?.parent?.round ?? b?.parent?.round) {
  const aValue = Number.isFinite(Number(a?.initiative)) ? Number(a.initiative) : Number.NEGATIVE_INFINITY;
  const bValue = Number.isFinite(Number(b?.initiative)) ? Number(b.initiative) : Number.NEGATIVE_INFINITY;
  if (aValue !== bValue) return bValue - aValue;

  const aDelay = delayFlag(a, round);
  const bDelay = delayFlag(b, round);
  if (Boolean(aDelay) !== Boolean(bDelay)) return aDelay ? -1 : 1;
  if (aDelay && bDelay && aDelay.from !== bDelay.from) return Number(bDelay.from) - Number(aDelay.from);

  const aBonus = Number(a?.abilityBonus ?? a?.actor?.getAbilityBonus?.(["dexterity", "intellect"]) ?? 0) || 0;
  const bBonus = Number(b?.abilityBonus ?? b?.actor?.getAbilityBonus?.(["dexterity", "intellect"]) ?? 0) || 0;
  if (aBonus !== bBonus) return bBonus - aBonus;

  const aMax = Number(a?.actor?.system?.resources?.action?.max ?? a?.actor?.resources?.action?.max ?? 0) || 0;
  const bMax = Number(b?.actor?.system?.resources?.action?.max ?? b?.actor?.resources?.action?.max ?? 0) || 0;
  if (aMax !== bMax) return bMax - aMax;

  const aType = a?.actor?.type === "adversary" ? 1 : 0;
  const bType = b?.actor?.type === "adversary" ? 1 : 0;
  if (aType !== bType) return bType - aType;
  const byName = String(a?.name ?? "").localeCompare(String(b?.name ?? ""));
  if (byName) return byName;
  return String(a?.id ?? a?._id ?? "").localeCompare(String(b?.id ?? b?._id ?? ""));
}

export function sortCombatants(combat) {
  const round = combat?.round ?? 0;
  return combatantsOf(combat).slice().sort((a, b) => compareCombatants(a, b, round));
}

export function heroismMeter(combat) {
  const heroism = combat?.system?.heroism ?? {};
  const actions = Number(heroism.actions) || 0;
  const heroes = combatantsOf(combat).filter((entry) => entry?.actor?.type === "hero").length || 1;
  const required = Number(heroism.required) || heroes * 4 * 3;
  const previous = Math.floor(actions / required) * required;
  const pct = required ? Math.max(0, Math.min(100, Math.round(((actions - previous) / required) * 100))) : 0;
  return { actions, required, pct };
}

function pool(resource) {
  const value = Number(resource?.value);
  const max = Number(resource?.max);
  const safeValue = Number.isFinite(value) ? value : 0;
  const safeMax = Number.isFinite(max) && max > 0 ? max : 0;
  const pct = safeMax ? Math.max(0, Math.min(100, Math.round((safeValue / safeMax) * 100))) : 0;
  return { value: safeValue, max: safeMax, pct };
}

export function buildInitiativeModel(combat, { isGM = false } = {}) {
  if (!combat?.started) return null;
  const ordered = sortCombatants(combat);
  const visible = ordered.filter((combatant) => isGM || !combatant.hidden);
  const turn = Number(combat.turn) || 0;
  const current = ordered[turn] ?? null;
  const next = ordered[turn + 1] ?? ordered[0] ?? null;
  const round = Number(combat.round) || 0;
  return {
    initiativeMode: true,
    round,
    escalation: round >= 6,
    heroism: heroismMeter(combat),
    currentId: current?.id ?? "",
    nextId: next?.id ?? "",
    empty: visible.length === 0,
    emptyKey: "ECT.Tray.NoCombatants",
    rows: visible.map((combatant) => {
      const actor = combatant.actor;
      const delay = delayFlag(combatant, round);
      const resources = actor?.system?.resources ?? {};
      return {
        id: actor?.id ?? combatant.actorId ?? "",
        combatantId: combatant.id,
        name: combatant.name ?? actor?.name ?? "Combatant",
        img: actor?.img ?? "",
        imgFallback: "icons/svg/mystery-man.svg",
        initiative: combatant.initiative,
        delayed: Boolean(delay),
        delayFrom: delay?.from ?? null,
        action: Number(resources.action?.value ?? actor?.resources?.action?.value ?? 0) || 0,
        health: pool(resources.health),
        morale: pool(resources.morale),
        current: combatant.id === current?.id,
        next: combatant.id === next?.id,
        hidden: Boolean(combatant.hidden),
        owned: Boolean(actor?.isOwner),
        canControl: Boolean(isGM)
      };
    })
  };
}
