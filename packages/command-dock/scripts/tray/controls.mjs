import { MODULE_ID } from "../const.mjs";

function toolOrder(tools) {
  if (!tools) return 0;
  if (Array.isArray(tools)) return tools.length;
  return Object.keys(tools).length;
}

export function addTraySceneControl(controls, { enabled = true, visible = true, onToggle } = {}) {
  if (!enabled || !controls) return false;
  const group = Array.isArray(controls)
    ? controls.find((entry) => entry.name === "token" || entry.name === "tokens")
    : (controls.tokens ?? controls.token);
  if (!group) return false;
  group.tools = group.tools ?? (Array.isArray(controls) ? [] : {});
  const tool = {
    name: MODULE_ID,
    title: "ECT.Tray.Control",
    icon: "fa-solid fa-users",
    order: toolOrder(group.tools),
    toggle: true,
    active: Boolean(visible),
    visible: true,
    onChange: (_event, active) => {
      onToggle?.(active);
    }
  };
  if (Array.isArray(group.tools)) {
    const index = group.tools.findIndex((entry) => entry.name === MODULE_ID);
    if (index >= 0) group.tools[index] = tool;
    else group.tools.push(tool);
    return true;
  }
  group.tools[MODULE_ID] = tool;
  return true;
}

export function canvasControlsMissing(doc = globalThis.document) {
  if (!doc) return true;
  const controls = doc.getElementById?.("controls") ?? doc.querySelector?.("#controls");
  return !controls;
}
