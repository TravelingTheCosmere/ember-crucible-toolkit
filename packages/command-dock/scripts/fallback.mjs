function pool(value, max) {
  const current = Number(value) || 0;
  const ceiling = Number(max);
  const safeMax = Number.isFinite(ceiling) && ceiling > 0 ? ceiling : Math.max(current, 1);
  return {
    value: current,
    max: safeMax,
    pct: Math.max(0, Math.min(100, Math.round((current / safeMax) * 100)))
  };
}

function entries(source) {
  if (!source || typeof source !== "object") return [];
  return Object.entries(source).map(([id, raw]) => {
    const value = typeof raw === "object" && raw ? (raw.value ?? raw.total ?? raw.mod ?? 0) : raw;
    return { id, label: raw?.label || id, value: Number(value) || 0, icon: raw?.icon || "" };
  });
}

function itemRows(actor) {
  const items = actor?.items;
  const list = Array.isArray(items) ? items : Array.isArray(items?.contents) ? items.contents : items ? [...items] : [];
  return list.map((item) => ({
    id: item.id,
    uuid: item.uuid ?? "",
    name: item.name ?? "Item",
    img: item.img ?? "",
    type: item.type ?? ""
  }));
}

function conditionRows(actor) {
  const effects = actor?.effects;
  const list = Array.isArray(effects) ? effects : Array.isArray(effects?.contents) ? effects.contents : effects ? [...effects] : [];
  return list
    .filter((effect) => !effect.disabled)
    .map((effect) => ({
      id: effect.statuses?.first?.() ?? effect.id,
      effectId: effect.id,
      name: effect.name ?? effect.id,
      img: effect.img ?? effect.icon ?? ""
    }));
}

export const fallbackAdapter = {
  id: "fallback",
  systemId: "*",
  priority: -100,
  adaptActor(actor) {
    if (!actor) return null;
    const abilities = entries(actor.system?.abilities);
    const saves = entries(actor.system?.saves ?? actor.system?.defenses);
    const resources = entries(actor.system?.resources ?? actor.system?.attributes).map((row) => ({
      ...row,
      ...pool(row.value, actor.system?.resources?.[row.id]?.max ?? actor.system?.attributes?.[row.id]?.max)
    }));
    const items = itemRows(actor);
    return {
      id: actor.id,
      name: actor.name ?? "",
      img: actor.img ?? "",
      abilities,
      saves,
      resources,
      actions: items,
      conditions: conditionRows(actor),
      items,
      skills: [],
      icons: {}
    };
  },
  async rollAbility(actor, abilityId) {
    if (typeof actor?.rollAbility === "function") return actor.rollAbility(abilityId, { dialog: true });
    actor?.sheet?.render?.(true);
  },
  async rollSave(actor, saveId) {
    if (typeof actor?.rollSave === "function") return actor.rollSave(saveId, { dialog: true });
    if (typeof actor?.rollDefense === "function") return actor.rollDefense(saveId, { dialog: true });
    actor?.sheet?.render?.(true);
  },
  async rollSkill(actor, skillId) {
    if (typeof actor?.rollSkill === "function") return actor.rollSkill(skillId, { dialog: true });
    actor?.sheet?.render?.(true);
  },
  async useAction(actor, action) {
    const item = actor?.items?.get?.(action?.id ?? action?.itemId);
    if (item?.sheet) item.sheet.render(true);
    else actor?.sheet?.render?.(true);
  },
  async adjustResource(actor, resourceId, delta) {
    if (!actor?.isOwner) return;
    const path = actor.system?.resources?.[resourceId] ? `system.resources.${resourceId}.value` : `system.attributes.${resourceId}.value`;
    const current = actor.system?.resources?.[resourceId]?.value ?? actor.system?.attributes?.[resourceId]?.value ?? 0;
    await actor.update?.({ [path]: Math.max(0, Number(current) + delta) });
  },
  async removeCondition(actor, condition) {
    const effect = actor?.effects?.get?.(condition?.effectId) ?? null;
    if (effect?.delete) await effect.delete();
  }
};
