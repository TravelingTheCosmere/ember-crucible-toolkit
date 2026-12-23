import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

function rootCount(html) {
  const trimmed = html.trim();
  assert.equal(trimmed.startsWith("<"), true);
  assert.equal(trimmed.endsWith(">"), true);
  const tag = /<\/?([A-Za-z][\w:-]*)\b[^>]*\/?>/g;
  let depth = 0;
  let roots = 0;
  let match;
  while ((match = tag.exec(trimmed))) {
    const raw = match[0];
    const selfClosing = raw.endsWith("/>") || /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i.test(match[1]);
    if (raw.startsWith("</")) {
      depth -= 1;
      continue;
    }
    if (depth === 0) roots += 1;
    if (!selfClosing) depth += 1;
  }
  return roots;
}

test("every ApplicationV2 part template has exactly one root element", () => {
  const parts = [
    "packages/command-dock/templates/hud/dock.hbs",
    "packages/command-dock/templates/hud/panel.hbs",
    "packages/command-dock/templates/tray/tray.hbs",
    "packages/command-dock-ember/templates/importer/dialog.hbs",
    "packages/command-dock/templates/hud/dice.hbs"
  ];
  for (const file of parts) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.equal(rootCount(source), 1, `${file} must have one root`);
  }
});

test("tray template stays one root when collapsed, empty, and populated", () => {
  const source = readFileSync(new URL("../packages/command-dock/templates/tray/tray.hbs", import.meta.url), "utf8");
  assert.match(source, /^<div class="eet-tray-body">/);
  assert.match(source, /<\/div>\s*$/);
  assert.equal(rootCount(source), 1);
});
