import { ATTRIBUTE_ICONS, ITEM_KINDS, SKILL_ICONS, UNKNOWN_SKILL_ICON } from "./icon-data.mjs";
import { PROFICIENCIES } from "../crucible/catalog.mjs";

const GENERIC_IMAGE = /(^|\/)(icons\/svg\/(item-bag|mystery-man|book)\.svg|systems\/crucible\/icons\/svg\/[^/]+\.svg)(\?.*)?$/i;

export function iconUrl(path) {
  if (globalThis.foundry?.utils?.getRoute) return foundry.utils.getRoute(path);
  return path;
}

function liveProficiencyIcon(skillId) {
  const config = globalThis.CONFIG?.crucible?.skills?.[skillId]
    ?? globalThis.CONFIG?.CRUCIBLE?.skills?.[skillId]
    ?? globalThis.crucible?.api?.CONST?.PROFICIENCIES?.[skillId]
    ?? globalThis.crucible?.api?.CONST?.SKILLS?.[skillId];
  return config?.icon ?? null;
}

export function skillIcon(skillId) {
  const live = liveProficiencyIcon(skillId);
  if (live) return live;
  const own = SKILL_ICONS[skillId];
  if (own) return own;
  const attribute = PROFICIENCIES[skillId]?.abilities?.[0];
  return ATTRIBUTE_ICONS[attribute] ?? UNKNOWN_SKILL_ICON;
}

export function attributeIcon(abilityId) {
  return ATTRIBUTE_ICONS[abilityId] ?? UNKNOWN_SKILL_ICON;
}

export function itemIcon(item) {
  const kind = ITEM_KINDS[item?.type];
  if (!kind) return null;
  const name = item.name ?? "";
  const byName = kind.rules.find(([pattern]) => pattern.test(name));
  return byName?.[1] ?? kind.fallback;
}

export function isGenericImage(src) {
  return !src || GENERIC_IMAGE.test(String(src));
}
