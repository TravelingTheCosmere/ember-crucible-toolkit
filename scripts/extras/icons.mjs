import { ATTRIBUTE_ICONS, ITEM_KINDS, SKILL_ICONS, UNKNOWN_SKILL_ICON } from "./icon-data.mjs";
import { PROFICIENCIES } from "../crucible/catalog.mjs";

const GENERIC_IMAGE = /(^|\/)(icons\/svg\/(item-bag|mystery-man|book)\.svg|systems\/crucible\/icons\/svg\/[^/]+\.svg)(\?.*)?$/i;

export function iconUrl(path) {
  if (globalThis.foundry?.utils?.getRoute) return foundry.utils.getRoute(path);
  return path;
}

export function skillIcon(skillId) {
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
