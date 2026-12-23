import { HOOKS, MODULE_ID } from "./const.mjs";
import { fallbackAdapter } from "./fallback.mjs";

const adapters = new Map();
const themes = new Map();
let activeThemeId = "neutral";

function adapterKey(adapter) {
  return String(adapter?.id || adapter?.systemId || "").trim();
}

export function registerAdapter(adapter) {
  const id = adapterKey(adapter);
  if (!id || typeof adapter?.adaptActor !== "function") {
    throw new Error(`${MODULE_ID} | Adapter needs an id and adaptActor()`);
  }
  const record = {
    id,
    systemId: adapter.systemId || id,
    priority: Number(adapter.priority) || 0,
    adaptActor: adapter.adaptActor.bind(adapter),
    rollAbility: adapter.rollAbility?.bind(adapter),
    rollSave: adapter.rollSave?.bind(adapter),
    rollSkill: adapter.rollSkill?.bind(adapter),
    useAction: adapter.useAction?.bind(adapter),
    adjustResource: adapter.adjustResource?.bind(adapter),
    removeCondition: adapter.removeCondition?.bind(adapter),
    handleAction: adapter.handleAction?.bind(adapter),
    prepareContext: adapter.prepareContext?.bind(adapter),
    pickerGroups: adapter.pickerGroups?.bind(adapter),
    resolveParty: adapter.resolveParty?.bind(adapter),
    templates: adapter.templates ?? null,
    panels: adapter.panels ?? null
  };
  adapters.set(id, record);
  return record;
}

export function unregisterAdapter(id) {
  return adapters.delete(String(id ?? ""));
}

export function listAdapters() {
  return [...adapters.values()].sort((a, b) => b.priority - a.priority);
}

export function getAdapter(systemId = globalThis.game?.system?.id) {
  const wanted = String(systemId ?? "");
  const match = listAdapters().find((adapter) => adapter.systemId === wanted || adapter.id === wanted);
  return match ?? fallbackAdapter;
}

export function registerTheme(theme) {
  const id = String(theme?.id ?? "").trim();
  if (!id) throw new Error(`${MODULE_ID} | Theme needs an id`);
  const record = {
    id,
    label: theme.label || id,
    className: theme.className || `cd-theme-${id}`,
    moduleId: theme.moduleId || MODULE_ID
  };
  themes.set(id, record);
  return record;
}

export function listThemes() {
  return [...themes.values()];
}

export function setTheme(id) {
  const next = themes.has(id) ? id : "neutral";
  activeThemeId = next;
  const theme = themes.get(next);
  const body = globalThis.document?.body;
  if (body) {
    for (const entry of themes.values()) body.classList.remove(entry.className);
    body.classList.add(theme?.className || "cd-theme-neutral");
    body.dataset.commandDockTheme = next;
  }
  return next;
}

export function activeTheme() {
  return themes.get(activeThemeId) ?? { id: "neutral", className: "cd-theme-neutral" };
}

export function bindRegistrationHooks() {
  globalThis.Hooks?.on?.(HOOKS.registerAdapter, (adapter) => registerAdapter(adapter));
  globalThis.Hooks?.on?.(HOOKS.registerTheme, (theme) => registerTheme(theme));
}

export function createApi() {
  return {
    registerAdapter,
    unregisterAdapter,
    getAdapter,
    listAdapters,
    registerTheme,
    listThemes,
    setTheme,
    activeTheme
  };
}

registerTheme({ id: "neutral", label: "Neutral", className: "cd-theme-neutral" });
