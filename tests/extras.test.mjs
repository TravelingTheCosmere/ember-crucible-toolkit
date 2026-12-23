import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyAttack, classifyCheck, classifyRoll } from "../packages/command-dock/scripts/extras/classify.mjs";
import { isGenericImage, itemIcon, skillIcon } from "../packages/command-dock/scripts/extras/icons.mjs";
import { SKILL_ICONS } from "../packages/command-dock/scripts/extras/icon-data.mjs";
import { SKILLS } from "../packages/command-dock/scripts/crucible/catalog.mjs";

test("every Crucible skill has a stand-in icon path", () => {
  for (const id of Object.keys(SKILLS)) {
    assert.equal(typeof SKILL_ICONS[id], "string");
    assert.match(skillIcon(id), /^(icons\/.+\.webp|systems\/crucible\/icons\/(skills|proficiencies)\/.+\.(jpg|webp))$/);
  }
});

test("blank placeholder images are detected without treating real art as blank", () => {
  assert.equal(isGenericImage(""), true);
  assert.equal(isGenericImage("icons/svg/item-bag.svg"), true);
  assert.equal(isGenericImage("icons/svg/mystery-man.svg"), true);
  assert.equal(isGenericImage("icons/weapons/bows/shortbow-leather.webp"), false);
});

test("item stand-ins follow type and name without mutating the item", () => {
  const item = { name: "Shortbow", type: "weapon", img: "icons/svg/item-bag.svg" };
  const icon = itemIcon(item);
  assert.match(icon, /bow/);
  assert.equal(item.img, "icons/svg/item-bag.svg");
});

test("Crucible checks succeed only when total is strictly greater than DC", () => {
  assert.equal(classifyCheck({ total: 16, dc: 15 }).success, true);
  assert.equal(classifyCheck({ total: 15, dc: 15 }).success, false);
  assert.equal(classifyCheck({ total: 22, dc: 15 }).degree, "criticalSuccess");
  assert.equal(classifyCheck({ total: 9, dc: 15 }).degree, "criticalFailure");
  assert.equal(classifyCheck({ total: 12, dc: 15 }).degree, "failure");
});

test("Crucible attack results treat glance and hit as connecting", () => {
  assert.equal(classifyAttack({ result: 7 }).hit, true);
  assert.equal(classifyAttack({ result: 6 }).name, "glance");
  assert.equal(classifyAttack({ result: 1 }).hit, false);
  assert.equal(classifyAttack({ total: 18, dc: 14 }).hit, true);
  assert.equal(classifyRoll({ total: 10, data: { dc: 15, result: 0, defenseType: "physical" } }).kind, "attack");
});
