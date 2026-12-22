import { ABILITIES } from "../crucible/catalog.mjs";

function clone(value) {
  return JSON.parse(JSON.stringify(value ?? null));
}

function abilityBlock(abilities) {
  const out = {};
  for (const spec of ABILITIES) {
    const entry = abilities?.[spec.id] ?? {};
    out[spec.id] = {
      base: Math.max(0, Math.min(3, Number(entry.base) || 0)),
      increases: Number(entry.increases) || 0,
      bonus: Number(entry.bonus) || 0
    };
  }
  return out;
}

function trainingBlock(training) {
  const out = {};
  for (const [id, value] of Object.entries(training ?? {})) {
    if (typeof value === "number") {
      if (value > 0) out[id] = { increases: value, bonus: 0 };
      continue;
    }
    const increases = Number(value?.increases ?? value?.points ?? 0) || 0;
    const bonus = Number(value?.bonus ?? 0) || 0;
    if (increases > 0 || bonus > 0) out[id] = { increases, bonus };
  }
  return out;
}

function itemPayload(item) {
  return {
    name: item.name || "Imported Item",
    type: item.type || "loot",
    img: item.img || "icons/svg/item-bag.svg",
    system: clone(item.system) ?? {},
    effects: clone(item.effects) ?? [],
    flags: clone(item.flags) ?? {},
    _stats: {
      systemId: "crucible",
      systemVersion: "0.12.0",
      compendiumSource: item._stats?.compendiumSource ?? item.uuid ?? null
    }
  };
}

/**
 * Build a Crucible hero create/update payload from a parsed import.
 * Compendium matching happens later; this stays document-shaped and Foundry-free.
 */
export function buildActorPayload(parsed) {
  const tokenSrc = parsed.img || "icons/svg/mystery-man.svg";
  const emberFlags = {
    characterCreation: false,
    aster: Boolean(parsed.aster),
    soulbound: Boolean(parsed.soulbound)
  };
  if (parsed.culture) emberFlags.culture = parsed.culture;
  if (parsed.path) emberFlags.path = parsed.path;
  if (parsed.originStories?.length) emberFlags.originStories = [...parsed.originStories];
  if (parsed.attunement) emberFlags.attunement = parsed.attunement;
  if (parsed.attunements && Object.keys(parsed.attunements).length) {
    emberFlags.attunements = clone(parsed.attunements);
  }

  const items = (parsed.items ?? []).map(itemPayload);
  return {
    name: parsed.name || "Unnamed Hero",
    type: "hero",
    img: tokenSrc,
    system: {
      abilities: abilityBlock(parsed.abilities),
      advancement: {
        level: Number(parsed.level) || 1,
        milestones: Number(parsed.milestones) || 0,
        talentNodes: []
      },
      training: trainingBlock(parsed.training),
      currency: Math.max(0, Math.round(Number(parsed.currency) || 0)),
      resources: {
        health: { value: Number(parsed.resources?.health?.value ?? 0) },
        wounds: { value: Number(parsed.resources?.wounds?.value ?? 0) },
        morale: { value: Number(parsed.resources?.morale?.value ?? 0) },
        madness: { value: Number(parsed.resources?.madness?.value ?? 0) },
        action: { value: Number(parsed.resources?.action?.value ?? 6) },
        focus: { value: Number(parsed.resources?.focus?.value ?? 0) },
        heroism: { value: Number(parsed.resources?.heroism?.value ?? 0) }
      },
      details: {
        ancestry: clone(parsed.ancestry) ?? {},
        background: clone(parsed.background) ?? {},
        biography: {
          public: parsed.biography?.public || "",
          private: "",
          pronouns: parsed.biography?.pronouns || ""
        },
        knowledge: [...(parsed.knowledge ?? [])],
        languages: [...(parsed.languages ?? [])]
      }
    },
    prototypeToken: parsed.prototypeToken
      ? clone(parsed.prototypeToken)
      : {
          name: parsed.name || "Unnamed Hero",
          actorLink: true,
          texture: { src: tokenSrc },
          disposition: 1,
          bar1: { attribute: "resources.health" },
          bar2: { attribute: "resources.morale" }
        },
    items,
    effects: [],
    flags: {
      core: {},
      crucible: {},
      ember: emberFlags
    }
  };
}

export function matchKey(item) {
  const source = item?._stats?.compendiumSource || item?.uuid || "";
  const id = item?._id || item?.id || "";
  const name = String(item?.name || "").trim().toLowerCase();
  return { source, id, name, type: item?.type || "" };
}
