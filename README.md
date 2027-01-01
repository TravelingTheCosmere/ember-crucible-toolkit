# Command Dock

Foundry VTT v14 (`14.371+`) HUD for the **Crucible `0.12.0`** system.

**[User Guide](docs/USER-GUIDE.md)**: step-by-step instructions with screenshots.

`ember-crucible-toolkit` is superseded. Install **Command Dock** for the Crucible HUD. Enable **Command Dock: Ember** as well for the Ember theme and the Ember Builder Importer.

Command Dock source lives in this repository. Command Dock: Ember source lives in [command-dock-ember](https://github.com/TravelingTheCosmere/command-dock-ember). New Ember installs use that repository's manifest. This repository keeps publishing the previous Ember manifest and zip so existing Foundry installs stay downloadable.

## Install

1. In Foundry, open **Add-on Modules → Install Module**.
2. Paste the Command Dock manifest URL:

```
https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/latest/download/command-dock.json
```

3. For Ember worlds, also install. The published Foundry link stays available:

```
https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/latest/download/command-dock-ember.json
```

Command Dock: Ember also publishes from:

```
https://github.com/TravelingTheCosmere/command-dock-ember/releases/latest/download/command-dock-ember.json
```

4. Enable **Command Dock** in a Crucible world. Enable **Command Dock: Ember** when you want the Ember theme and importer.

Manual install: unzip `command-dock.zip` into `Data/modules/command-dock` and, optionally, `command-dock-ember.zip` into `Data/modules/command-dock-ember`.

Existing `ember-crucible-toolkit` settings and actor flags are copied once into the new modules. The old data is left in place.

## Command Dock

- Persistent dock that follows the controlled token, current combatant, or assigned character
- Crucible abilities, defenses, resources, actions, gear, and conditions
- Party panel, shortcut slots, and macro bar
- Encounter Tray for party members and the active or unstarted encounter, with a read-only player strip that stays left of the sidebar
- Components settings so the GM can enable the Dock HUD, Party panel, Encounter Tray, and Macro bar, and each user can hide the ones the GM enabled
- Shift+T and a scene-control toggle for the tray
- Optional 1-0 keys for macro bar slots, off by default and active only while the dock is shown
- Neutral Crucible theme by default
- Initiative mode in the Encounter Tray while combat is running, including health, hidden markers, and an empty-combat message
- Clickable Action, Focus, and Heroism pips, plus Delay when Crucible provides it
- Rich tooltips and unaffordable dimming, both dock settings
- Token hover, health status words, portrait drops, and a dice panel above chat
- Adapter and theme registration API for a future system module

## Command Dock: Ember

Requires Command Dock. When enabled, the Ember theme becomes active. It also adds the Ember Builder Importer for JSON from [ember.greywolfgames.net](https://ember.greywolfgames.net), and when [Emberwright](https://github.com/TravelingTheCosmere/emberwright) is active, displays a native **Saved Spells** group in the Actions drawer with Moderate-defense odds tooltips and `emberwright.spell` drag-to-shortcut support.

## Separate tools

The Spellcraft and Runesmith Composer lives at [TravelingTheCosmere/emberwright](https://github.com/TravelingTheCosmere/emberwright).

The standalone Ember Encounter Tray is superseded by the tray built into Command Dock. If that module is still active, Command Dock shows a one-time GM notice and leaves the built-in tray off so two trays do not render.

## Development

```
git submodule update --init
npm run lint
npm test
npm run package
```

Releases from this repository still publish Command Dock and a compatibility Command Dock: Ember manifest and zip at the previous Foundry URLs.

## License

MIT. Copyright (c) 2026 Greywolf Games. See `LICENSE` and `THIRD_PARTY_NOTICES.md`.
