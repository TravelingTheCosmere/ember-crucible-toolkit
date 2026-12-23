import { MODULE_ID, TEMPLATE_ROOT } from "../const.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Class toggled on #ect-dice while no visible chat input can host it. */
export const DICE_AWAY_CLASS = "ect-dice-away";

const PLACEMENT_HOOKS = [
  "renderChatInput",
  "renderChatLog",
  "collapseSidebar",
  "changeSidebarTab",
  "renderSidebar",
  "closeChatLog"
];

/**
 * Find the chat form that currently holds the chat input and is actually on screen.
 *
 * Foundry v14 keeps a single chat input element and moves it between the sidebar
 * chat tab, a chat popout, and the chat notifications area. The input sits in
 * #chat-notifications whenever the sidebar is collapsed or another sidebar tab is
 * active, and the sidebar .chat-form is then empty (and off-screen when collapsed).
 *
 * While the sidebar chat tab is active it carries #sidebar-content.active-chat,
 * which sets pointer-events: none and only re-enables pointer events inside
 * .chat-form. The dice panel must therefore live inside .chat-form, otherwise
 * real mouse clicks pass straight through its buttons.
 *
 * @returns {HTMLElement|null}
 */
export function findDiceHost(doc = globalThis.document) {
  if (!doc?.querySelector) return null;
  const input = doc.getElementById?.("chat-message") ?? doc.querySelector(".chat-input");
  // The form that holds the chat input is the only one on screen.
  const form = input?.closest?.(".chat-form") ?? null;
  if (!form || !isShown(form)) return null;
  const sidebar = form.closest("#sidebar-content");
  if (sidebar && !sidebar.classList.contains("expanded")) return null;
  return form;
}

function isShown(element) {
  if (!element?.isConnected) return false;
  if (element.hidden) return false;
  const view = element.ownerDocument?.defaultView;
  const style = view?.getComputedStyle?.(element);
  if (style && (style.display === "none" || style.visibility === "hidden")) return false;
  const rect = element.getBoundingClientRect?.();
  if (rect && rect.width === 0 && rect.height === 0) return false;
  return true;
}

/**
 * Put the dice panel at the top of the visible chat form, or hide it when the
 * chat input is not on screen in the sidebar or a popout.
 * @param {HTMLElement|null} element
 * @param {Document} [doc]
 * @returns {HTMLElement|null} the host form, or null when hidden
 */
export function placeDicePanel(element, doc = globalThis.document) {
  if (!element?.classList) return null;
  const host = findDiceHost(doc);
  if (!host) {
    element.classList.add(DICE_AWAY_CLASS);
    return null;
  }
  if (element.parentElement !== host || host.firstElementChild !== element) {
    host.insertBefore(element, host.firstElementChild);
  }
  element.classList.remove(DICE_AWAY_CLASS);
  return host;
}

function whisperIds(recipients) {
  return (recipients ?? []).map((user) => (typeof user === "string" ? user : user?.id)).filter(Boolean);
}

export class DicePanel extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "ect-dice",
    classes: ["ect-dice"],
    tag: "aside",
    window: { frame: false, positioned: false },
    actions: {
      rollDie: DicePanel.#onRoll
    }
  };

  static PARTS = {
    body: { template: `${TEMPLATE_ROOT}/hud/dice.hbs`, root: true }
  };

  formula = "";

  #hooks = [];
  #rolling = false;

  async _prepareContext() {
    return {
      dice: ["d4", "d6", "d8", "d10", "d12", "d20", "3d8"],
      formula: this.formula
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    this.place();
    this.#bindPlacementHooks();
  }

  /** Re-home the panel next to the chat input wherever Foundry v14 moved it. */
  place() {
    if (!this.element) return null;
    return placeDicePanel(this.element);
  }

  #bindPlacementHooks() {
    if (this.#hooks.length) return;
    const replace = () => this.place();
    for (const hook of PLACEMENT_HOOKS) {
      this.#hooks.push([hook, Hooks.on(hook, replace)]);
    }
    const sidebar = document.getElementById("sidebar-content") ?? document.getElementById("sidebar");
    if (sidebar?.addEventListener) {
      const onEnd = () => this.place();
      sidebar.addEventListener("transitionend", onEnd);
      this.#hooks.push(["transitionend", { sidebar, onEnd }]);
    }
  }

  #unbindPlacementHooks() {
    for (const [hook, id] of this.#hooks) {
      if (hook === "transitionend") id.sidebar.removeEventListener("transitionend", id.onEnd);
      else Hooks.off(hook, id);
    }
    this.#hooks = [];
  }

  async _onClose(options) {
    this.#unbindPlacementHooks();
    await super._onClose?.(options);
  }

  /**
   * Roll the clicked die (or the Shift-built formula) and post it to chat.
   * Ctrl-click whispers the roll to the GM.
   */
  static async #onRoll(event, target) {
    event?.preventDefault?.();
    const die = target?.dataset?.formula;
    if (!die && !this.formula) return;
    if (event?.shiftKey) {
      this.formula = this.formula ? `${this.formula}+${die}` : die;
      await this.render();
      return;
    }
    if (this.#rolling) return;
    this.#rolling = true;
    const formula = this.formula || die;
    this.formula = "";
    try {
      const roll = await new Roll(formula).evaluate();
      const messageData = {
        flavor: game.i18n.localize("ECT.Dice.Roll"),
        speaker: ChatMessage.getSpeaker()
      };
      if (event?.ctrlKey || event?.metaKey) {
        messageData.whisper = whisperIds(ChatMessage.getWhisperRecipients("GM"));
      }
      await roll.toMessage(messageData);
    } catch (error) {
      console.error(`${MODULE_ID} | Dice Panel roll failed for "${formula}"`, error);
      ui.notifications?.error?.(`Dice Panel roll failed: ${formula}`);
    } finally {
      this.#rolling = false;
      await this.render();
    }
  }
}

let panel = null;

export async function renderDicePanel() {
  if (!panel) panel = new DicePanel();
  await panel.render({ force: true });
  panel.place();
  return panel;
}

export async function closeDicePanel() {
  if (!panel) return;
  await panel.close();
  panel = null;
}

export { MODULE_ID };
