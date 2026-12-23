export const EMBERWRIGHT_ID = "emberwright";
export const DEFAULT_SPELL_ICON = "icons/magic/air/air-smoke-casting.webp";

/**
 * Return Emberwright's public API when the module is installed and active,
 * or null when absent/inactive.
 */
export function getEmberwrightApi(modules = globalThis.game?.modules) {
  const mod = modules?.get?.(EMBERWRIGHT_ID);
  if (!mod?.active || !mod.api) return null;
  return mod.api;
}

/**
 * Format compact Command Dock cost chip, e.g. "3A 1F" or "3A 1F 1H".
 */
export function formatSavedSpellCostChip(cost) {
  if (!cost || typeof cost !== "object") return "";
  const parts = [];
  const actions = Number(cost.action);
  if (Number.isFinite(actions) && actions > 0) parts.push(`${actions}A`);
  const focus = Number(cost.focus);
  if (Number.isFinite(focus) && focus > 0) parts.push(`${focus}F`);
  const heroism = Number(cost.heroism);
  if (Number.isFinite(heroism) && heroism > 0) parts.push(`${heroism}H`);
  return parts.join(" ");
}

/**
 * Format Command Dock's native hover tooltip text for a saved Emberwright spell:
 * cost, range, effect, defense/target, description, and Moderate-defense odds.
 */
export function formatSavedSpellTooltip(summary, readout = null) {
  if (!summary || typeof summary !== "object") return "";
  const lines = [];

  const stats = [];
  if (summary.costText) stats.push(summary.costText);
  if (summary.rangeText) stats.push(summary.rangeText === "Self" ? "Self" : `Range ${summary.rangeText}`);
  if (summary.effectText) stats.push(summary.effectText);
  if (summary.targetText && summary.targetText !== "—" && !(summary.targetText === "Self" && summary.rangeText === "Self")) {
    stats.push(summary.targetText);
  }
  if (stats.length) lines.push(stats.join(" · "));

  if (summary.description) lines.push(String(summary.description).trim());

  if (readout?.ready) {
    if (readout.oddsLabel && readout.oddsText) {
      lines.push(`${readout.oddsLabel}: ${readout.oddsText}`);
    } else if (readout.oddsLabel) {
      lines.push(readout.oddsLabel);
    }
  }

  if (summary.castable === false && summary.problem) {
    lines.push(summary.problem);
  }

  return lines.filter(Boolean).join(" · ");
}

/**
 * Build native Command Dock Actions-drawer rows for an actor's saved
 * Emberwright spells. Returns [] when Emberwright is absent/inactive or the
 * actor has no saved spells.
 */
export function buildSavedSpellRows(actor, { modules, api } = {}) {
  if (!actor) return [];
  const ew = api ?? getEmberwrightApi(modules);
  if (!ew || typeof ew.getSavedSpells !== "function") return [];

  let summaries = [];
  try {
    const result = ew.getSavedSpells(actor);
    summaries = Array.isArray(result) ? result : [];
  } catch {
    return [];
  }

  return summaries
    .filter((summary) => summary && summary.id)
    .map((summary) => {
      let readout = null;
      if (typeof ew.getCastReadout === "function" && summary.rune && summary.gesture) {
        try {
          readout = ew.getCastReadout(actor, {
            rune: summary.rune,
            gesture: summary.gesture,
            inflection: summary.inflection || ""
          });
        } catch {
          readout = null;
        }
      }

      const dragObj = typeof ew.buildSpellDragData === "function"
        ? ew.buildSpellDragData(actor, summary)
        : {
            type: "emberwright.spell",
            actorId: actor.id ?? "",
            spellId: summary.id,
            name: summary.name || summary.id,
            img: summary.img || DEFAULT_SPELL_ICON
          };

      return {
        id: summary.id,
        name: summary.name || summary.id,
        img: summary.img || DEFAULT_SPELL_ICON,
        costLabel: formatSavedSpellCostChip(summary.preview?.cost),
        castable: summary.castable !== false,
        problem: summary.problem || "",
        tooltip: formatSavedSpellTooltip(summary, readout),
        dragData: JSON.stringify(dragObj)
      };
    });
}

/**
 * Cast a saved Emberwright spell for an actor via Emberwright's public API.
 */
export async function castEmberwrightSpell(actor, spellId, { modules, api } = {}) {
  if (!actor || !spellId) return false;
  const ew = api ?? getEmberwrightApi(modules);
  if (!ew || typeof ew.castSavedSpell !== "function") return false;
  return Boolean(await ew.castSavedSpell(actor, spellId));
}
