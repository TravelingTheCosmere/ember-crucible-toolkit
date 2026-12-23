# Ember & Crucible Toolkit

Foundry VTT v14 (`14.371+`) module for the **Crucible `0.12.0`** system and **Ember `0.6.5`** setting.

Phase 1 ships a persistent-dock HUD, built-in icon and chat-band extras, and an Ember Character Builder importer. Phase 2 adds the Spellcraft Composer and the Party and Encounter Tray.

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

### Spellcraft Composer

Open **Spellcraft** from the dock. The composer lists the runes, gestures, and inflections the current hero knows, including runesmith rune items when those are present. It previews action and focus cost, range, damage, and the target DC, then casts through Crucible's composed spell action so the chat card matches a native cast. Saved favorites stay on the actor and can be dragged onto the 1-0 macro slots.

### Party and Encounter Tray

The GM tray lists every party hero and each combatant in the active encounter. Each row shows a portrait, Health and Morale, defense and saves, and conditions, with buttons to target, ping, or open the sheet. The GM can request a group skill check or save, and can run party Recover or Rest through Crucible. Players see a read-only strip for their own party. The tray stays clear of the dock at every placement and scale.

## Settings

World settings:

| Setting | Default | Purpose |
| --- | --- | --- |
| Persistent Dock HUD | On | Show the dock |
| Skill and Attribute Icons | On | Draw skill icons |
| Placeholder Item Icons | On | Swap blank item art |
| Hit, Miss, and Degree Bands | On | Label Crucible chat cards |
| Ember Builder Importer | On | Enable the importer |
| Spellcraft Composer | On | Enable the composer |
| Party and Encounter Tray | On | Enable the tray and party strip |

Client settings: dock follow mode and dock placement.

## Development

```
npm run lint
npm test
npm run package
```

Tests cover the manifest, Crucible actor adapter, extras classifiers, importer parser, spell composer math, tray rows, and zip packaging.

## License

MIT. Copyright (c) 2026 Greywolf Games. See `LICENSE` and `THIRD_PARTY_NOTICES.md`.
