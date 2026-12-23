import { isHitMissEnabled } from "../settings.mjs";
import { classifyMessage } from "./classify.mjs";

function bandClass(result) {
  if (result.kind === "attack") return result.hit ? "hit" : "miss";
  return result.degree;
}

function renderBand(result) {
  const kind = bandClass(result);
  const band = document.createElement("div");
  band.className = `ect-result-band ${kind}`;
  const mark = document.createElement("span");
  mark.className = `ect-mark ${kind}`;
  const label = document.createElement("span");
  label.textContent = result.label;
  band.append(mark, label);
  return band;
}

export function labelMessage(message, html) {
  if (!isHitMissEnabled()) return true;
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root) return false;
  const cards = root.querySelectorAll(".crucible.dice-roll, .action-target-section, .standard-check");
  if (!cards.length && !root.querySelector(".dice-rolls, .action-sections")) return false;

  for (const old of root.querySelectorAll(".ect-result-band")) old.remove();
  const results = classifyMessage(message);
  if (!results.length) return true;

  const targets = cards.length ? [...cards] : [root];
  results.forEach((result, index) => {
    const card = targets[index] ?? targets[targets.length - 1];
    card.append(renderBand(result));
  });
  return true;
}

const watched = new WeakSet();

export function watchMessage(message, html) {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!(root instanceof HTMLElement)) return;
  if (labelMessage(message, root) || watched.has(root)) return;
  watched.add(root);
  const observer = new MutationObserver(() => {
    if (!root.querySelector(".crucible.dice-roll, .action-sections, .dice-rolls")) return;
    observer.disconnect();
    watched.delete(root);
    labelMessage(message, root);
  });
  observer.observe(root, { childList: true, subtree: true });
}
