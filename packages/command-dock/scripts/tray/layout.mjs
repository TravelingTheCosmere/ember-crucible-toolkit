import { TOOLKIT_ID } from "../const.mjs";

const TOOLKIT_DOCK_HEIGHT = 220;
const TOOLKIT_DOCK_WIDTH = 300;
const TOP = 56;
const RIGHT = 12;
const MARGIN = 16;
const TAB_FALLBACK = 32;
const SIDEBAR_FALLBACK = 300;

function clampScale(scale) {
  const value = Number(scale);
  if (!Number.isFinite(value)) return 1;
  return Math.min(1.5, Math.max(0.75, value));
}

function normalizePlacement(value) {
  const raw = String(value ?? "").trim();
  if (raw === "bottomCenter" || raw === "bottom-center") return "bottomCenter";
  if (raw === "leftEdge" || raw === "left" || raw === "left-edge") return "leftEdge";
  return "bottomLeft";
}

/**
 * Read the toolkit dock from the live DOM or from that module's client settings.
 * Missing toolkit data is ignored so this module never depends on the HUD.
 */
export function readToolkitDock({
  document: doc = globalThis.document,
  game: foundryGame = globalThis.game
} = {}) {
  const dock = doc?.getElementById?.("ect-dock") ?? doc?.querySelector?.(".ect-dock") ?? null;
  const moduleActive = Boolean(foundryGame?.modules?.get?.(TOOLKIT_ID)?.active);
  let placement = "bottomLeft";
  let scale = 1;
  try {
    if (moduleActive) {
      placement = normalizePlacement(foundryGame.settings?.get?.(TOOLKIT_ID, "dockPlacement"));
      scale = clampScale(foundryGame.settings?.get?.(TOOLKIT_ID, "dockScale") ?? 1);
    }
  } catch {
    // Toolkit settings stay optional.
  }

  if (dock && dock.hidden !== true) {
    const rect = typeof dock.getBoundingClientRect === "function" ? dock.getBoundingClientRect() : null;
    const dataPlacement = dock.dataset?.placement;
    if (dataPlacement) placement = normalizePlacement(dataPlacement);
    else if (dock.classList?.contains?.("ect-left")) placement = "leftEdge";
    else if (dock.classList?.contains?.("ect-bottom-center")) placement = "bottomCenter";
    const cssScale = Number.parseFloat(dock.style?.getPropertyValue?.("--ect-dock-scale") || dock.style?.getPropertyValue?.("--ect-scale") || "");
    if (Number.isFinite(cssScale) && cssScale > 0) scale = clampScale(cssScale);
    return {
      present: true,
      placement,
      scale,
      box: rect && rect.width ? { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left, width: rect.width, height: rect.height } : null
    };
  }

  if (moduleActive) return { present: true, placement, scale, box: null };
  return { present: false, placement: "bottomLeft", scale: 1, box: null };
}

/**
 * Keep the tray on the right and clear of the toolkit dock at every placement and scale.
 */
function rectOf(element) {
  if (typeof element?.getBoundingClientRect !== "function") return null;
  const rect = element.getBoundingClientRect();
  if (!rect || !(Number(rect.width) > 0) || !Number.isFinite(Number(rect.left))) return null;
  return rect;
}

export function sidebarReserve({
  sidebar = null,
  tabs = null,
  expanded = true,
  sidebarWidth = null,
  viewportWidth = null
} = {}) {
  const measured = Number(sidebarWidth);
  if (Number.isFinite(measured) && measured > 0) return Math.ceil(measured);
  const viewW = Number(viewportWidth ?? globalThis.window?.innerWidth);
  const rects = [rectOf(sidebar), rectOf(tabs)].filter(Boolean);
  if (rects.length && Number.isFinite(viewW) && viewW > 0) {
    const left = Math.min(...rects.map((rect) => Number(rect.left)));
    if (left > 0 && left < viewW) return Math.ceil(viewW - left);
  }
  const box = rectOf(sidebar);
  if (box) return Math.ceil(box.width);
  const tabBox = rectOf(tabs);
  const tabWidth = tabBox ? Math.ceil(tabBox.width) : TAB_FALLBACK;
  const collapsed = expanded === false || sidebar?.classList?.contains?.("collapsed");
  if (collapsed) return tabWidth;
  return SIDEBAR_FALLBACK + tabWidth;
}

export function clampTrayPosition({
  left = 0,
  top = TOP,
  width = 280,
  height = 200,
  viewportWidth = 1280,
  viewportHeight = 800,
  sidebarWidth = 0,
  margin = RIGHT
} = {}) {
  const viewW = Number(viewportWidth) || 1280;
  const viewH = Number(viewportHeight) || 800;
  const trayW = Math.max(1, Number(width) || 280);
  const trayH = Math.max(1, Number(height) || 200);
  const reserve = Math.max(0, Number(sidebarWidth) || 0);
  const maxLeft = Math.max(margin, viewW - reserve - margin - trayW);
  const maxTop = Math.max(margin, viewH - trayH - margin);
  const nextLeft = Math.min(Math.max(margin, Number(left) || 0), maxLeft);
  const nextTop = Math.min(Math.max(margin, Number(top) || 0), maxTop);
  return {
    left: nextLeft,
    top: nextTop,
    right: Math.max(margin, viewW - nextLeft - trayW)
  };
}

export function trayAvoidsDock({
  placement = "bottomLeft",
  scale = 1,
  viewportHeight = 800,
  viewportWidth = 1280,
  dockBox = null,
  dockPresent = true,
  sidebarWidth = 0
} = {}) {
  const safeScale = clampScale(scale);
  const mode = normalizePlacement(placement);
  const height = Number(viewportHeight) || 800;
  const width = Number(viewportWidth) || 1280;

  const right = RIGHT + Math.max(0, Number(sidebarWidth) || 0);

  if (!dockPresent && !dockBox) {
    return {
      top: TOP,
      right,
      maxHeight: Math.max(160, height - TOP - MARGIN),
      leftReserve: 0
    };
  }

  if (dockBox && Number.isFinite(dockBox.top) && Number.isFinite(dockBox.height)) {
    const leftEdge = mode === "leftEdge" || (dockBox.left <= 24 && dockBox.height > dockBox.width);
    if (leftEdge) {
      return {
        top: TOP,
        right,
        maxHeight: Math.max(160, height - TOP - MARGIN),
        leftReserve: Math.ceil(dockBox.right + MARGIN)
      };
    }
    const reserved = Math.max(0, height - dockBox.top) + MARGIN;
    return {
      top: TOP,
      right,
      maxHeight: Math.max(160, height - reserved - TOP),
      leftReserve: 0
    };
  }

  const dockHeight = Math.round(TOOLKIT_DOCK_HEIGHT * safeScale);
  if (mode === "leftEdge") {
    return {
      top: TOP,
      right,
      maxHeight: Math.max(160, height - TOP - MARGIN),
      leftReserve: Math.round(TOOLKIT_DOCK_WIDTH * safeScale)
    };
  }
  return {
    top: TOP,
    right,
    maxHeight: Math.max(160, height - dockHeight - 72),
    leftReserve: 0,
    viewportWidth: width
  };
}

export function readSidebarReserve(doc = globalThis.document) {
  return sidebarReserve({
    sidebar: doc?.getElementById?.("sidebar") ?? null,
    tabs: doc?.getElementById?.("sidebar-tabs") ?? null,
    expanded: globalThis.ui?.sidebar?.expanded,
    viewportWidth: globalThis.window?.innerWidth
  });
}

export function trayLayoutFromEnvironment(env = {}) {
  const dock = readToolkitDock(env);
  return trayAvoidsDock({
    placement: dock.placement,
    scale: dock.scale,
    viewportHeight: env.viewportHeight ?? globalThis.window?.innerHeight ?? 800,
    viewportWidth: env.viewportWidth ?? globalThis.window?.innerWidth ?? 1280,
    dockBox: dock.box,
    dockPresent: dock.present,
    sidebarWidth: env.sidebarWidth ?? readSidebarReserve(env.document ?? globalThis.document)
  });
}
