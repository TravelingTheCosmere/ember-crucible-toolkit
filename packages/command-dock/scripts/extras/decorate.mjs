import { MODULE_ID } from "../const.mjs";
import { isExtrasIconsEnabled, isExtrasPlaceholdersEnabled } from "../settings.mjs";
import { iconUrl, isGenericImage, itemIcon, skillIcon } from "./icons.mjs";

const SKILL_ROWS = ".skill[data-skill], [data-skill].skill, .skill-row[data-skill], .ect-skill-row[data-skill]";
const ITEM_ROWS = ".ect-item-row[data-item-id], .line-item[data-item-id], .item[data-item-id]";
const SLOT_ROWS = ".ect-slot[data-slot]";
const MARK = "ectIcon";
const failed = new Set();

function resolveItem(row) {
  const uuid = row.dataset.itemUuid;
  if (uuid && typeof fromUuidSync === "function") {
    try {
      const item = fromUuidSync(uuid, { strict: false });
      if (item?.documentName === "Item") return item;
    } catch {
      // Fall through to actor lookup.
    }
  }
  const id = row.dataset.itemId;
  if (!id) return null;
  const sheet = row.closest(".crucible.sheet.actor, .ect-dock, .ect-panel");
  const actorId = sheet?.dataset?.actorId;
  const actor = (actorId && game.actors.get(actorId)) || canvas?.tokens?.controlled?.[0]?.actor || game.user?.character;
  return actor?.items?.get(id) ?? null;
}

function attachFallback(image, path, original) {
  image.addEventListener(
    "error",
    () => {
      if (image.getAttribute("src") !== iconUrl(path) && image.getAttribute("src") !== path) return;
      failed.add(path);
      image.dataset[MARK] = "failed";
      if (original) image.setAttribute("src", original);
      else image.remove();
    },
    { once: true }
  );
}

function decorateSkills(root) {
  if (!isExtrasIconsEnabled()) return;
  for (const row of root.querySelectorAll(SKILL_ROWS)) {
    if (row.querySelector(".ect-skill-icon")) continue;
    const id = row.dataset.skill;
    if (!id) continue;
    const path = skillIcon(id);
    if (failed.has(path)) continue;
    const tile = document.createElement("span");
    tile.className = "ect-skill-icon";
    const image = document.createElement("img");
    image.alt = "";
    image.draggable = false;
    attachFallback(image, path, null);
    image.src = iconUrl(path);
    tile.append(image);
    const label = row.querySelector(".skill-name, .label, .title, .ect-skill-name") ?? row;
    label.prepend(tile);
  }
}

function swapImage(item, holder) {
  const path = itemIcon(item);
  if (!path || failed.has(path)) return;
  let image = holder.querySelector(":scope > img") ?? holder.querySelector("img");
  const original = image ? image.getAttribute("src") : null;
  if (!image) {
    image = document.createElement("img");
    image.alt = "";
    holder.prepend(image);
  }
  image.dataset[MARK] = "on";
  attachFallback(image, path, original);
  image.setAttribute("src", iconUrl(path));
}

function decorateItems(root) {
  if (!isExtrasPlaceholdersEnabled()) return;
  for (const row of root.querySelectorAll(ITEM_ROWS)) {
    const image = row.querySelector("img");
    if (image?.dataset[MARK]) continue;
    const item = resolveItem(row);
    if (!item) continue;
    const src = image?.getAttribute("src") ?? item.img;
    if (!isGenericImage(src)) continue;
    swapImage(item, image?.parentElement ?? row);
  }
}

function decorateSlots(root) {
  if (!isExtrasPlaceholdersEnabled() && !isExtrasIconsEnabled()) return;
  for (const slot of root.querySelectorAll(SLOT_ROWS)) {
    if (slot.dataset.ectSlot) continue;
    const skillId = slot.dataset.skill;
    if (skillId && isExtrasIconsEnabled()) {
      const path = skillIcon(skillId);
      if (failed.has(path)) continue;
      const image = document.createElement("img");
      image.alt = "";
      image.draggable = false;
      image.dataset[MARK] = "on";
      attachFallback(image, path, null);
      image.src = iconUrl(path);
      slot.prepend(image);
      slot.dataset.ectSlot = "skill";
      continue;
    }
    const item = resolveItem(slot);
    const image = slot.querySelector(":scope > img");
    if (item && isGenericImage(image?.getAttribute("src") ?? item.img)) {
      swapImage(item, slot);
      slot.dataset.ectSlot = "item";
    }
  }
}

export function decorate(root) {
  if (!(root instanceof HTMLElement)) return;
  decorateSkills(root);
  decorateItems(root);
  decorateSlots(root);
}

export function decorateOpenSheets() {
  for (const root of document.querySelectorAll(".crucible.sheet.actor, .ect-dock, .ect-panel")) {
    decorate(root);
  }
}

const watchers = new WeakMap();

export function watchRoot(root) {
  if (!(root instanceof HTMLElement)) return;
  const known = watchers.get(root);
  if (known) {
    known.disconnect();
    decorate(root);
    known.observe(root, { childList: true, subtree: true });
    return;
  }
  const observer = new MutationObserver(() => {
    observer.disconnect();
    try {
      decorate(root);
    } catch (error) {
      console.debug(MODULE_ID, error);
    }
    observer.observe(root, { childList: true, subtree: true });
  });
  watchers.set(root, observer);
  decorate(root);
  observer.observe(root, { childList: true, subtree: true });
}

export function unwatchRoot(root) {
  watchers.get(root)?.disconnect();
  watchers.delete(root);
}
