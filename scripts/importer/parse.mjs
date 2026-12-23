const GEAR_TYPES = new Set(["weapon", "armor", "accessory", "consumable", "tool", "loot", "schematic"]);

function asObject(raw) {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) throw new Error("Paste or upload a JSON export first.");
    return JSON.parse(trimmed);
  }
  if (raw && typeof raw === "object") return raw;
  throw new Error("Invalid JSON: expected an object.");
}

function talentRefId(ref) {
  if (!ref) return "";
  if (typeof ref === "string") return ref.includes(".") ? ref.split(".").pop() : ref;
  const key = ref.item || ref.uuid || ref._id || "";
  return String(key).includes(".") ? String(key).split(".").pop() : String(key);
}

function collectSpellcraft(items) {
  const runes = [];
  const gestures = [];
  const inflections = [];
  for (const item of items) {
    const mark = String(item?.system?.spellcraft || "").trim();
    if (!mark) continue;
    const keywords = item.system?.keywords ?? [];
    const keywordText = Array.isArray(keywords) ? keywords.join(" ") : String(keywords);
    if (/gesture/i.test(item.name) || /gesture/i.test(keywordText)) gestures.push(mark);
    else if (/inflection/i.test(item.name) || /inflection/i.test(keywordText)) inflections.push(mark);
    else runes.push(mark);
  }
  return {
    runes: [...new Set(runes)],
    gestures: [...new Set(gestures)],
    inflections: [...new Set(inflections)]
  };
}

function parseFoundryActor(data) {
  if (data.type && data.type !== "hero") {
    throw new Error(`Unsupported actor type "${data.type}". Expected type "hero".`);
  }
  const system = data.system ?? {};
  const details = system.details ?? {};
  const flags = data.flags?.ember ?? {};
  const items = Array.isArray(data.items) ? data.items : [];
  const talents = items.filter((item) => item.type === "talent");
  const spells = items.filter((item) => item.type === "spell");
  const equipment = items.filter((item) => GEAR_TYPES.has(item.type));
  const spellcraft = collectSpellcraft(talents);

  return {
    source: "foundry-actor",
    name: data.name || "Unnamed Hero",
    img: data.img || data.prototypeToken?.texture?.src || "",
    level: Number(system.advancement?.level ?? 1) || 1,
    milestones: Number(system.advancement?.milestones ?? 0) || 0,
    abilities: system.abilities ?? {},
    training: system.training ?? {},
    currency: Number(system.currency ?? 0) || 0,
    resources: system.resources ?? {},
    ancestry: details.ancestry ?? {},
    background: details.background ?? {},
    biography: details.biography ?? {},
    knowledge: [...(details.knowledge ?? [])],
    languages: [...(details.languages ?? [])],
    culture: flags.culture || "",
    path: flags.path || "",
    originStories: Array.isArray(flags.originStories) ? flags.originStories : [],
    attunement: flags.attunement || Object.keys(flags.attunements ?? {})[0] || "",
    attunements: flags.attunements ?? {},
    aster: Boolean(flags.aster),
    soulbound: Boolean(flags.soulbound),
    talents,
    spells,
    equipment,
    items,
    runes: spellcraft.runes,
    gestures: spellcraft.gestures,
    inflections: spellcraft.inflections,
    prototypeToken: data.prototypeToken ?? null,
    flags: data.flags ?? {},
    ownership: data.ownership ?? null
  };
}

function parseBuilderHero(data) {
  const equipment = (data.equipment ?? []).map((entry) => ({
    _id: entry.id,
    name: entry.customName || entry.id,
    type: entry.type || "loot",
    img: "icons/svg/item-bag.svg",
    system: {
      quantity: Math.max(1, Number(entry.qty) || 1),
      equipped: Boolean(entry.equipped),
      price: Number(entry.price ?? 0)
    },
    _stats: {}
  }));
  const talents = (data.talentIds ?? []).map((id) => ({
    _id: id,
    name: id,
    type: "talent",
    img: "icons/svg/book.svg",
    system: {},
    _stats: {}
  }));
  return {
    source: "builder-hero",
    name: data.name || "Unnamed Hero",
    img: data.tokenFilename || data.importedTokenSrc || "",
    level: Number(data.level ?? 1) || 1,
    milestones: Number(data.milestones ?? 0) || 0,
    abilities: data.abilities ?? {},
    training: Object.fromEntries(
      Object.entries(data.training ?? {}).map(([id, value]) => [
        id,
        typeof value === "object" ? value : { increases: Number(value) || 0, bonus: 0 }
      ])
    ),
    currency: Number(data.currency ?? data.currencyCp ?? data.remainingCp ?? 0) || 0,
    resources: data.resources ?? {},
    ancestry: { identifier: data.ancestryId || "", name: data.customAncestryName || data.ancestryId || "" },
    background: {
      identifier: data.coreBackgroundId || "",
      name: data.customBackgroundName || data.coreBackgroundId || ""
    },
    biography: { public: data.bioPublic || "", pronouns: data.pronouns || "" },
    knowledge: [...(data.knowledge ?? [])],
    languages: [...(data.languages ?? ["common"])],
    culture: data.cultureId || "",
    path: data.pathId || "",
    originStories: data.originStoryId ? [data.originStoryId] : [],
    attunement: data.attunementId || "",
    attunements: {},
    aster: Boolean(data.aster),
    soulbound: Boolean(data.soulbound),
    talents,
    spells: (data.spells ?? []).map((id) => ({ _id: id, name: id, type: "spell", img: "icons/svg/heal.svg", system: {}, _stats: {} })),
    equipment,
    items: [...talents, ...(data.spells ?? []).map((id) => ({ _id: id, name: id, type: "spell", img: "icons/svg/heal.svg", system: {}, _stats: {} })), ...equipment],
    runes: [...(data.runes ?? [])],
    gestures: [...(data.gestures ?? [])],
    inflections: [...(data.inflections ?? [])],
    prototypeToken: null,
    flags: {
      ember: {
        culture: data.cultureId || "",
        path: data.pathId || "",
        attunement: data.attunementId || "",
        aster: Boolean(data.aster),
        soulbound: Boolean(data.soulbound),
        signara: data.signaraId || data.signara || "",
        archetype: data.archetypeId || data.archetype || ""
      }
    }
  };
}

/**
 * Parse an Ember Character Builder 0.6.5 export, a Foundry hero actor JSON,
 * or a builder roster hero object.
 */
export function parseImport(raw) {
  const data = asObject(raw);
  const version = data._stats?.systemVersion || data.systemVersion || data.version || "";
  const supported = ["0.6", "0.11", "0.12"];
  if (version && !supported.some((prefix) => String(version).startsWith(prefix))) {
    throw new Error(`Unsupported export version "${version}". Expected Crucible 0.11–0.12 or Ember Builder 0.6.5.`);
  }
  if (data.system?.abilities || data.type === "hero" || Array.isArray(data.items)) {
    return parseFoundryActor(data);
  }
  if (data.abilities && (data.ancestryId !== undefined || data.talentIds || data.backgroundMode)) {
    return parseBuilderHero(data);
  }
  throw new Error("Unrecognized Ember / Crucible hero JSON.");
}

export function summarizeParsed(parsed) {
  return {
    name: parsed.name,
    ancestry: parsed.ancestry?.name || parsed.ancestry?.identifier || "",
    background: parsed.background?.name || parsed.background?.identifier || "",
    culture: parsed.culture,
    path: parsed.path,
    talents: parsed.talents.length,
    equipment: parsed.equipment.length,
    runes: parsed.runes.length,
    gestures: parsed.gestures.length,
    inflections: parsed.inflections.length
  };
}

export { talentRefId };
