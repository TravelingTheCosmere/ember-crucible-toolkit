# Command Dock

Foundry VTT v14 (`14.371+`) HUD for the **Crucible `0.12.0`** system.

`ember-crucible-toolkit` is superseded. Install **Command Dock** for the Crucible HUD. Enable **Command Dock: Ember** as well for the Ember theme and the Ember Builder Importer.

## Install

1. In Foundry, open **Add-on Modules → Install Module**.
2. Paste the Command Dock manifest URL:

```
https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/latest/download/command-dock.json
```

3. For Ember worlds, also install:

```
https://github.com/TravelingTheCosmere/ember-crucible-toolkit/releases/latest/download/command-dock-ember.json
```

4. Enable **Command Dock** in a Crucible world. Enable **Command Dock: Ember** when you want the Ember theme and importer.

Manual install: unzip `command-dock.zip` into `Data/modules/command-dock` and, optionally, `command-dock-ember.zip` into `Data/modules/command-dock-ember`.

Existing `ember-crucible-toolkit` settings and actor flags are copied once into the new modules. The old data is left in place.

## Command Dock

- Persistent dock that follows the controlled token, current combatant, or assigned character
- Crucible abilities, defenses, resources, actions, gear, and conditions
- Party panel, shortcut slots, and macro bar
- Neutral Crucible theme by default
- Adapter and theme registration API for a future system module

## Command Dock: Ember

Requires Command Dock. When enabled, the Ember theme becomes active. It also adds the Ember Builder Importer for JSON from [ember.greywolfgames.net](https://ember.greywolfgames.net).

## Separate tools

The Spellcraft and Runesmith Composer lives at [TravelingTheCosmere/ember-spellcraft-composer](https://github.com/TravelingTheCosmere/ember-spellcraft-composer).

The Party and Encounter Tray lives at [TravelingTheCosmere/ember-encounter-tray](https://github.com/TravelingTheCosmere/ember-encounter-tray).

## Development

```
npm run lint
npm test
npm run package
```

## License

MIT. Copyright (c) 2026 Greywolf Games. See `LICENSE` and `THIRD_PARTY_NOTICES.md`.
