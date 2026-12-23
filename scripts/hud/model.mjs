const FALLBACK_PACES = ["slow", "normal", "fast"];

function asArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (Array.isArray(value.contents)) return value.contents;
  if (value instanceof Map) return [...value.values()];
  if (typeof value[Symbol.iterator] === "function") return [...value];
  if (typeof value === "object") return Object.values(value);
  return [];
}

export function travelPaces() {
  const config = globalThis.CONFIG?.CRUCIBLE?.ACTOR?.TRAVEL_PACES;
  if (!config || typeof config !== "object") return [...FALLBACK_PACES];
  const entries = Object.values(config);
  if (!entries.length) return [...FALLBACK_PACES];
  return entries
    .slice()
    .sort((a, b) => (a?.order ?? 0) - (b?.order ?? 0))
    .map((pace) => pace?.id ?? pace)
    .filter((pace) => typeof pace === "string" && pace !== "hidden");
}

export function nextTravelPace(current) {
  const paces = travelPaces();
  const index = paces.indexOf(current);
  if (index < 0) return paces[0] ?? "normal";
  return paces[(index + 1) % paces.length];
}

export function partyMembers(party) {
  const members = asArray(party?.system?.members);
  const resolved = members
    .map((member) => member?.actor ?? globalThis.game?.actors?.get?.(member?.actorId) ?? null)
    .filter(Boolean);
  if (resolved.length) return resolved;
  return asArray(party?.system?.actors).filter((actor) => actor?.type === "hero" || actor?.id);
}

function pool(resource) {
  const value = Number(resource?.value) || 0;
  const max = resource?.max == null ? value : Number(resource.max) || 0;
  const pct = max ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
  return { value, max, pct };
}

export function partyMemberRows(party, { pinnedId = null } = {}) {
  return partyMembers(party).map((actor) => ({
    id: actor.id,
    name: actor.name ?? "Hero",
    img: actor.img ?? "",
    health: pool(actor.system?.resources?.health),
    morale: pool(actor.system?.resources?.morale),
    canPin: Boolean(globalThis.game?.user?.isGM || actor.isOwner),
    pinned: actor.id === pinnedId
  }));
}

export function partyTravel(party) {
  const movement = party?.system?.movement ?? {};
  return {
    pace: movement.pace ?? "normal",
    land: movement.land ?? 0,
    water: movement.water ?? 0,
    air: movement.air ?? 0,
    canCycle: Boolean(party?.isOwner || globalThis.game?.user?.isGM)
  };
}
