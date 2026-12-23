import { parseImport } from "./parse.mjs";
import { buildActorPayload } from "./payload.mjs";
import { formatReport, resolveItems } from "./resolve.mjs";

export async function importHero(raw, { actor = null } = {}) {
  const parsed = parseImport(raw);
  const payload = buildActorPayload(parsed);
  const { items, report } = await resolveItems(payload.items);
  payload.items = items;

  let target = actor;
  if (target) {
    if (target.type !== "hero") throw new Error("Select a hero actor to update.");
    const update = {
      name: payload.name,
      img: payload.img,
      system: payload.system,
      prototypeToken: payload.prototypeToken,
      flags: payload.flags
    };
    if (payload.ownership) update.ownership = payload.ownership;
    await target.update(update);
    const existing = new Set(target.items.map((item) => `${item.type}:${item.name.toLowerCase()}`));
    const additions = items.filter((item) => !existing.has(`${item.type}:${String(item.name).toLowerCase()}`));
    if (additions.length) await target.createEmbeddedDocuments("Item", additions);
  } else {
    target = await Actor.create(payload);
  }

  return {
    actor: target,
    parsed,
    report,
    summary: formatReport(report, target.name)
  };
}
