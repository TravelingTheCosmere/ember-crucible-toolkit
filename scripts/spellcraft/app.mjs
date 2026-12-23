import { TEMPLATE_ROOT } from "../const.mjs";
import { resolveDockActor } from "../hud/actor.mjs";
import { castComposedSpell } from "./cast.mjs";
import { knownComponents, previewSpell, readFavorites, removeFavorite, saveFavorite } from "./compose.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class SpellcraftComposer extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "ect-composer",
    classes: ["ect-composer", "ect-plate"],
    tag: "section",
    window: { frame: false, positioned: false },
    actions: {
      pick: SpellcraftComposer.#onPick,
      cast: SpellcraftComposer.#onCast,
      favorite: SpellcraftComposer.#onFavorite,
      forget: SpellcraftComposer.#onForget,
      closeComposer: SpellcraftComposer.#onClose
    }
  };

  static PARTS = {
    body: { template: `${TEMPLATE_ROOT}/spellcraft/composer.hbs` }
  };

  selection = { rune: "", gesture: "", inflection: "" };

  async _prepareContext() {
    const actor = resolveDockActor();
    const known = knownComponents(actor);
    if (!this.selection.rune) this.selection.rune = known.runes[0]?.id ?? "";
    if (!this.selection.gesture) this.selection.gesture = known.gestures.find((entry) => entry.id === "touch")?.id ?? known.gestures[0]?.id ?? "";
    const target = [...(game.user?.targets ?? [])][0]?.actor ?? null;
    const preview = previewSpell(actor, this.selection, { target });
    const mark = (entries, kind) => entries.map((entry) => ({ ...entry, active: this.selection[kind] === entry.id }));
    return {
      actorName: actor?.name ?? "",
      known: {
        runes: mark(known.runes, "rune"),
        gestures: mark(known.gestures, "gesture"),
        inflections: mark(known.inflections, "inflection"),
        runesmith: known.runesmith
      },
      selection: this.selection,
      noInflection: !this.selection.inflection,
      preview,
      favorites: readFavorites(actor),
      canCast: Boolean(actor?.isOwner && preview.ready)
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const host = document.getElementById("interface") ?? document.body;
    if (host && this.element.parentElement !== host) host.append(this.element);
    for (const row of this.element.querySelectorAll("[data-favorite-drag]")) {
      row.setAttribute("draggable", "true");
      row.addEventListener("dragstart", (event) => {
        event.dataTransfer?.setData("text/plain", JSON.stringify({
          type: "Spell",
          spellId: row.dataset.favoriteDrag,
          actorId: resolveDockActor()?.id ?? ""
        }));
      });
    }
  }

  static #onPick(_event, target) {
    const kind = target.dataset.kind;
    if (!kind) return;
    this.selection[kind] = target.dataset.id ?? "";
    this.render();
  }

  static async #onCast() {
    await castComposedSpell(resolveDockActor(), this.selection, { dialog: true });
  }

  static async #onFavorite() {
    await saveFavorite(resolveDockActor(), this.selection);
    this.render();
  }

  static async #onForget(_event, target) {
    await removeFavorite(resolveDockActor(), target.dataset.id);
    this.render();
  }

  static #onClose() {
    closeComposer();
  }
}

let composer = null;

export function getComposer() {
  return composer;
}

export async function openComposer() {
  if (!composer) composer = new SpellcraftComposer();
  await composer.render({ force: true });
  return composer;
}

export async function closeComposer() {
  if (!composer) return;
  await composer.close();
  composer = null;
}

export async function refreshComposer() {
  if (composer?.rendered) await composer.render();
}
