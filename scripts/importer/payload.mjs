import { ABILITIES } from "../crucible/catalog.mjs";

function clone(value) {
  return JSON.parse(JSON.stringify(value ?? null));
}

function resourceEntry(resource, fallback) {
  const entry = { value: Number(resource?.value ?? fallback) || 0 };
  if (resource?.max != null && Number.isFinite(Number(resource.max))) entry.max = Number(resource.max);
  return entry;
}

function abilityBlock(abilities) {
  const out = {};
  for (const spec of ABILITIES) {
    const entry = abilities?.[spec.id] ?? {};
    const value = Number(entry.value);
    const base = entry.base == null && Number.isFinite(value) ? value : Number(entry.base);
    out[spec.id] = {
      base: Math.max(0, Number.isFinite(base) ? base : 0),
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
  if (parsed.flags?.ember?.signara) emberFlags.signara = parsed.flags.ember.signara;
  if (parsed.flags?.ember?.archetype) emberFlags.archetype = parsed.flags.ember.archetype;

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
        health: resourceEntry(parsed.resources?.health, 0),
        wounds: resourceEntry(parsed.resources?.wounds, 0),
        morale: resourceEntry(parsed.resources?.morale, 0),
        madness: resourceEntry(parsed.resources?.madness, 0),
        action: resourceEntry(parsed.resources?.action, 6),
        focus: resourceEntry(parsed.resources?.focus, 0),
        heroism: resourceEntry(parsed.resources?.heroism, 0)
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
      ...(clone(parsed.flags) ?? {}),
      core: clone(parsed.flags?.core) ?? {},
      crucible: clone(parsed.flags?.crucible) ?? {},
      ember: { ...(clone(parsed.flags?.ember) ?? {}), ...emberFlags }
    },
    ownership: clone(parsed.ownership) ?? undefined
  };
}

export function matchKey(item) {
  const source = item?._stats?.compendiumSource || item?.uuid || "";
  const id = item?._id || item?.id || "";
  const name = String(item?.name || "").trim().toLowerCase();
  return { source, id, name, type: item?.type || "" };
}
