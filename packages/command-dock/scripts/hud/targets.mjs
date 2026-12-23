function notify(message) {
  globalThis.ui?.notifications?.warn?.(message);
}

function localize(key, fallback) {
  return globalThis.game?.i18n?.localize?.(key) ?? fallback;
}

function tokenList(source) {
  if (!source) return [];
  if (Array.isArray(source)) return source;
  if (Array.isArray(source.contents)) return source.contents;
  if (typeof source[Symbol.iterator] === "function") return [...source];
  return [];
}

export function currentTargets() {
  return globalThis.game?.user?.targets ?? new Set();
}

export function strikeCandidates() {
  const rows = [];
  const seen = new Set();
  const add = (token) => {
    const doc = token?.document ?? token;
    const id = doc?.id ?? token?.id;
    if (!id || seen.has(id)) return;
    seen.add(id);
    rows.push({
      id,
      name: doc?.name ?? token?.name ?? doc?.actor?.name ?? "Token",
      token: token?.document ? token : doc,
      actor: doc?.actor ?? token?.actor ?? null
    });
  };
  for (const combatant of tokenList(globalThis.game?.combat?.combatants)) add(combatant?.token ?? combatant);
  for (const token of tokenList(globalThis.canvas?.tokens?.placeables)) add(token);
  for (const token of tokenList(globalThis.canvas?.scene?.tokens)) add(token);
  return rows;
}

export function applyTarget(candidate) {
  const token = candidate?.token;
  if (!token) return false;
  try {
    if (typeof token.setTarget === "function") token.setTarget(true, { releaseOthers: true });
    else if (typeof token.object?.setTarget === "function") token.object.setTarget(true, { releaseOthers: true });
  } catch {
    // Canvas may be disabled; fall through to the user target set.
  }
  const targets = globalThis.game?.user?.targets;
  if (targets && typeof targets.add === "function") {
    targets.clear?.();
    targets.add(token.object ?? token);
  }
  return true;
}

export async function defaultPickTarget(candidates) {
  const Dialog = globalThis.foundry?.applications?.api?.DialogV2;
  if (!Dialog?.wait || !candidates.length) return null;
  const options = candidates.map((row) => `<option value="${row.id}">${row.name}</option>`).join("");
  const chosen = await Dialog.wait({
    window: { title: localize("ECT.Dock.NeedTarget", "Target a token first") },
    content: `<p>${localize("ECT.Dock.NeedTarget", "Target a token first")}</p><select name="ect-target">${options}</select>`,
    buttons: [{
      action: "target",
      label: localize("ECT.Dock.ChooseTarget", "Choose target"),
      default: true,
      callback: (_event, _button, dialog) => dialog.element.querySelector("[name=ect-target]")?.value ?? ""
    }]
  });
  return candidates.find((row) => row.id === chosen) ?? null;
}

export function sceneReadyForTargets() {
  const canvas = globalThis.canvas;
  return Boolean(canvas?.scene) && canvas?.ready !== false;
}

export async function ensureStrikeTarget({ pick = defaultPickTarget } = {}) {
  if (!sceneReadyForTargets()) {
    notify(localize("ECT.Dock.NoScene", "No scene is being viewed - ask the GM to pull you to the scene"));
    return false;
  }
  if (currentTargets()?.size) return true;
  notify(localize("ECT.Dock.NeedTarget", "Target a token first"));
  const candidates = strikeCandidates();
  if (!candidates.length) return false;
  const chosen = await pick(candidates);
  if (!chosen) return false;
  return applyTarget(chosen);
}
