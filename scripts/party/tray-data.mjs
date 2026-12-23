import { adaptActor } from "../crucible/adapter.mjs";
import { DEFAULT_ACTOR_IMG, actorImageSources, safePool } from "../hud/layout.mjs";
import { partyMembers } from "../hud/model.mjs";

function combatantsOf(combat) {
  const list = combat?.combatants;
  if (!list) return [];
  if (Array.isArray(list)) return list;
  if (Array.isArray(list.contents)) return list.contents;
  if (typeof list[Symbol.iterator] === "function") return [...list];
  return [];
}

function rowFor(actor, { source, isGM }) {
  if (!actor || actor.type === "group") return null;
  const snapshot = adaptActor(actor);
  return {
    id: actor.id ?? actor._id ?? "",
    name: actor.name ?? "Actor",
    img: actorImageSources(actor)[0] || DEFAULT_ACTOR_IMG,
    imgFallback: DEFAULT_ACTOR_IMG,
    type: actor.type ?? "",
    source,
    health: safePool(snapshot.resources.health),
    morale: safePool(snapshot.resources.morale),
    defense: snapshot.defenses.physical,
    saves: {
      fortitude: snapshot.defenses.fortitude,
      reflex: snapshot.defenses.reflex,
      willpower: snapshot.defenses.willpower
    },
    conditions: snapshot.conditions ?? [],
    canControl: Boolean(isGM),
    owned: Boolean(actor.isOwner)
  };
}

export function buildTrayModel({
  party = null,
  combat = null,
  isGM = false,
  userOwnsParty = false
} = {}) {
  const members = partyMembers(party).filter((actor) => actor && actor.type !== "group");
  const rows = [];
  const seen = new Set();

  if (isGM) {
    for (const actor of members) {
      const row = rowFor(actor, { source: "party", isGM });
      if (!row || seen.has(row.id)) continue;
      seen.add(row.id);
      rows.push(row);
    }
    for (const combatant of combatantsOf(combat)) {
      const actor = combatant?.actor;
      const row = rowFor(actor, { source: "combat", isGM });
      if (!row || seen.has(row.id)) continue;
      seen.add(row.id);
      rows.push(row);
    }
    return {
      visible: rows.length > 0,
      readOnly: false,
      gm: true,
      rows
    };
  }

  if (!party || !userOwnsParty) {
    return { visible: false, readOnly: true, gm: false, rows: [] };
  }
  for (const actor of members) {
    const row = rowFor(actor, { source: "party", isGM: false });
    if (!row || seen.has(row.id)) continue;
    seen.add(row.id);
    rows.push({ ...row, canControl: false });
  }
  return {
    visible: rows.length > 0,
    readOnly: true,
    gm: false,
    rows
  };
}

export function trayAvoidsDock({ placement = "bottomLeft", scale = 1, viewportHeight = 800 } = {}) {
  const dockHeight = Math.round(220 * scale);
  if (placement === "leftEdge") {
    return { top: 56, right: 12, maxHeight: Math.max(160, viewportHeight - 80), leftReserve: Math.round(300 * scale) };
  }
  return {
    top: 56,
    right: 12,
    maxHeight: Math.max(160, viewportHeight - dockHeight - 72),
    leftReserve: 0
  };
}
