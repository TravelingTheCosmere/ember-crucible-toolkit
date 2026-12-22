import { TEMPLATE_ROOT } from "../const.mjs";
import { isImporterEnabled } from "../settings.mjs";
import { importHero } from "./apply.mjs";
import { parseImport, summarizeParsed } from "./parse.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class EmberImporter extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "ect-importer",
    classes: ["ect-importer"],
    tag: "form",
    window: {
      title: "ECT.Importer.Title",
      icon: "fa-solid fa-file-import",
      resizable: true
    },
    position: { width: 560, height: 640 },
    actions: {
      parse: EmberImporter.#onParse,
      importNew: EmberImporter.#onImportNew,
      importSelected: EmberImporter.#onImportSelected
    }
  };

  static PARTS = {
    body: {
      template: `${TEMPLATE_ROOT}/importer/dialog.hbs`
    }
  };

  parsed = null;
  error = "";
  summary = "";

  async _prepareContext() {
    const selected = canvas?.tokens?.controlled?.[0]?.actor ?? game.user?.character ?? null;
    return {
      parsed: this.parsed,
      preview: this.parsed ? summarizeParsed(this.parsed) : null,
      error: this.error,
      summary: this.summary,
      selectedName: selected?.type === "hero" ? selected.name : "",
      canUpdate: selected?.type === "hero" && selected.isOwner
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const file = this.element.querySelector("input[type=file]");
    file?.addEventListener("change", async (event) => {
      const chosen = event.target.files?.[0];
      if (!chosen) return;
      const text = await chosen.text();
      const area = this.element.querySelector("textarea[name=json]");
      if (area) area.value = text;
    });
  }

  #readJson() {
    return this.element.querySelector("textarea[name=json]")?.value ?? "";
  }

  static #onParse() {
    try {
      this.parsed = parseImport(this.#readJson());
      this.error = "";
      this.summary = "";
    } catch (error) {
      this.parsed = null;
      this.error = error.message;
    }
    this.render();
  }

  static async #onImportNew() {
    await this.#runImport(null);
  }

  static async #onImportSelected() {
    const selected = canvas?.tokens?.controlled?.[0]?.actor ?? game.user?.character ?? null;
    await this.#runImport(selected);
  }

  async #runImport(actor) {
    try {
      const result = await importHero(this.#readJson(), { actor });
      this.parsed = result.parsed;
      this.summary = result.summary;
      this.error = "";
      ui.notifications.info(result.summary.split("\n")[0]);
    } catch (error) {
      this.error = error.message;
      ui.notifications.error(error.message);
    }
    this.render();
  }
}

let importer = null;

export function openImporter() {
  if (!isImporterEnabled()) {
    ui.notifications.warn(game.i18n.localize("ECT.Importer.Disabled"));
    return null;
  }
  if (!importer) importer = new EmberImporter();
  importer.render({ force: true });
  return importer;
}
