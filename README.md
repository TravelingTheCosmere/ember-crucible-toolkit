# Ember & Crucible Toolkit

Foundry VTT v14 (`14.371+`) module for the **Crucible `0.12.0`** system and **Ember `0.6.5`** setting.

Phase 1 ships a persistent-dock HUD, built-in icon and chat-band extras, and an Ember Character Builder importer.

## Install

1. In Foundry, open **Add-on Modules → Install Module**.
2. Paste the manifest URL:

```
https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/latest/download/module.json
```

3. Enable **Ember & Crucible Toolkit** in a Crucible world.

Manual install: unzip `ember-crucible-toolkit.zip` into `Data/modules/ember-crucible-toolkit` so `module.json` sits in that folder.

## Features

### Persistent-dock HUD

- Bottom dock that follows the controlled token, current combatant, or assigned character
- Health, Wounds, Focus, and Action Points, plus active conditions
- Five panels: Skills, Attacks, Actions, Gear, Extras
- Shortcut slots, compact combat tracker, and a quick dice bar
- Skill rolls call Crucible `actor.rollSkill`; weapon rows call the actor Strike action, and item rows call the live `actor.useAction` key

### Built-in extras

These used to live in a side module. They ship here and toggle independently:

- Skill and attribute icons on the HUD and Crucible actor sheets
- Foundry library stand-ins for blank item pictures (display only; actor and item documents are never changed)
- Shortcut slot icon swaps that keep name badges
- Hit/Miss and degree-of-success bands on Crucible chat cards

### Ember Builder Importer

Open **Import** from the Actors sidebar or the HUD. Paste or upload JSON from [ember.greywolfgames.net](https://ember.greywolfgames.net) (`0.6.5 / 0.12.0`) or a Crucible hero actor export.

The importer writes a new hero or updates the selected hero: ancestry, background, culture/path flags, abilities, training, talents, spellcraft marks, and equipment. It matches official Crucible/Ember compendium items when those packs are present and otherwise embeds the item. The summary reports matched, created, and skipped rows.

## Settings

World settings:

| Setting | Default | Purpose |
| --- | --- | --- |
| Persistent Dock HUD | On | Show the dock |
| Skill and Attribute Icons | On | Draw skill icons |
| Placeholder Item Icons | On | Swap blank item art |
| Hit, Miss, and Degree Bands | On | Label Crucible chat cards |
| Ember Builder Importer | On | Enable the importer |

Client settings: dock follow mode and dock placement.

## Phase 2 roadmap

The hook and feature registry already reserve:

- Spellcraft & Runesmith Composer
- Party & Encounter Tray

## Development

```
npm run lint
npm test
npm run package
```

Tests cover the manifest, Crucible actor adapter, extras classifiers, importer parser against Crucible hero fixtures, and zip packaging.

## License

MIT. See `LICENSE` and `THIRD_PARTY_NOTICES.md`.
