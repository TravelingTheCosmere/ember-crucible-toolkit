import { MODULE_ID, TEMPLATE_ROOT } from "../const.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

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

  async _prepareContext() {
    return {
      dice: ["d4", "d6", "d8", "d10", "d12", "d20", "3d8"],
      formula: this.formula
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const chat = document.getElementById("chat-form") ?? document.querySelector("#chat form");
    if (chat?.parentElement && this.element.parentElement !== chat.parentElement) {
      chat.parentElement.insertBefore(this.element, chat);
    }
  }

  static async #onRoll(event, target) {
    const die = target.dataset.formula;
    if (event.shiftKey) {
      this.formula = this.formula ? `${this.formula}+${die}` : die;
      this.render();
      return;
    }
    const formula = this.formula || die;
    this.formula = "";
    const roll = await new Roll(formula).evaluate();
    const whisper = event.ctrlKey ? ChatMessage.getWhisperRecipients("GM") : undefined;
    await roll.toMessage({
      flavor: game.i18n.localize("ECT.Dice.Roll"),
      whisper,
      speaker: ChatMessage.getSpeaker()
    });
    this.render();
  }
}

let panel = null;

export async function renderDicePanel() {
  if (!panel) panel = new DicePanel();
  await panel.render({ force: true });
  return panel;
}

export async function closeDicePanel() {
  if (!panel) return;
  await panel.close();
  panel = null;
}

export { MODULE_ID };
