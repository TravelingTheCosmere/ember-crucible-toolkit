import { matchKey } from "./payload.mjs";

const PACKS = [
  "crucible.ancestry",
  "crucible.background",
  "crucible.talent",
  "crucible.equipment",
  "crucible.spell",
  "ember.ancestry",
  "ember.talent",
  "ember.equipment",
  "ember.spell"
];

async function packIndex(packId) {
  const pack = game.packs.get(packId);
  if (!pack) return [];
  const index = await pack.getIndex({ fields: ["name", "type", "img"] });
  return [...index].map((entry) => ({ ...entry, packId }));
}

async function loadPackDocument(packId, id) {
  const pack = game.packs.get(packId);
  if (!pack) return null;
  return pack.getDocument(id);
}

/**
 * Resolve imported items against official Crucible / Ember compendium packs.
 * Unmatched items stay embedded. Returns { items, report }.
 */
export async function resolveItems(items) {
  const indexes = [];
  for (const packId of PACKS) {
    try {
      indexes.push(...(await packIndex(packId)));
    } catch {
      // Pack missing in this world.
    }
  }

  const resolved = [];
  const report = { created: [], matched: [], skipped: [] };

  for (const item of items ?? []) {
    const key = matchKey(item);
    let found = null;

    if (key.source && typeof fromUuid === "function") {
      try {
        found = await fromUuid(key.source);
      } catch {
        found = null;
      }
    }

    if (!found && key.id) {
      const hit = indexes.find((entry) => entry._id === key.id);
      if (hit) found = await loadPackDocument(hit.packId, hit._id);
    }

    if (!found && key.name) {
      const hit = indexes.find(
        (entry) => String(entry.name || "").toLowerCase() === key.name && (!key.type || entry.type === key.type)
      );
      if (hit) found = await loadPackDocument(hit.packId, hit._id);
    }

    if (found) {
      const data = found.toObject();
      delete data._id;
      if (item.system?.quantity != null) data.system.quantity = item.system.quantity;
      if (item.system?.equipped != null) data.system.equipped = item.system.equipped;
      resolved.push(data);
      report.matched.push(item.name);
    } else if (item?.name) {
      resolved.push(item);
      report.created.push(item.name);
    } else {
      report.skipped.push(item?.type || "unknown");
    }
  }

  return { items: resolved, report };
}

export function formatReport(report, actorName) {
  const lines = [
    `Imported ${actorName}.`,
    `Matched from compendium: ${report.matched.length}`,
    `Embedded as new items: ${report.created.length}`,
    `Skipped: ${report.skipped.length}`
  ];
  if (report.matched.length) lines.push(`Matched: ${report.matched.join(", ")}`);
  if (report.created.length) lines.push(`Created: ${report.created.join(", ")}`);
  if (report.skipped.length) lines.push(`Skipped: ${report.skipped.join(", ")}`);
  return lines.join("\n");
}
