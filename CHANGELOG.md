# Changelog

Command Dock and Command Dock: Ember are published by [Greywolf Games](https://greywolfgames.net).

## Unreleased

- Move Command Dock: Ember source to [command-dock-ember](https://github.com/TravelingTheCosmere/command-dock-ember). This repository keeps publishing the previous Ember manifest and zip URLs so existing installs stay downloadable.

## 0.7.2

- Fix the Dice Panel above the chat box: on Foundry v14 the sidebar chat tab sets `pointer-events: none` on the sidebar content and only turns pointer events back on inside the chat form, so real mouse clicks passed straight through the Dice Panel buttons when the panel sat beside the form. The panel now mounts inside the chat form, and its buttons accept clicks for both Game Masters and players. Shift-click formula building still works, and Ctrl-click now whispers the roll to the GM using GM user ids.
- Keep the Dice Panel with the chat input as Foundry v14 moves it. The panel follows the input into a chat popout, and it hides instead of sitting off-screen when the sidebar is collapsed or another sidebar tab is active.
- Enlarge the left-rail buttons to match the drawer tabs (42x36 with 26px icons) without overflowing the rail.
- Replace the Open Sheet button's die-shaped icon with a character-sheet icon (`fa-id-card`) so it no longer looks like a dice tray, and give it a tooltip that reads "Open Hero Sheet".

## 0.7.1

- Prepare Command Dock and Command Dock: Ember for Foundry VTT package listing.
- Add the Command Dock manifest URL to the Command Dock: Ember dependency, and declare the Crucible system (0.12.0 or later) on the add-on.
- Add a changelog link to both manifests, and point both manifest URLs at the latest release.
- Fix the bundled Command Dock: Ember README so it says "Requires Command Dock."

## 0.7.0

- **Emberwright Saved Spells in the Action Drawer:** when Emberwright is active and the hero has saved spells, Command Dock: Ember adds a native **Saved Spells** group to the Actions drawer with runtime rune icons, compact cost chips (`3A 1F`, `2A 1F`), one-click casting via Emberwright's public API, and rich hover tooltips showing cost, range, effect, defense/target, description, and Moderate-defense odds. The group is omitted automatically when Emberwright is inactive or the hero has no saved spells.
- **`emberwright.spell` drag-to-shortcut and Macro Bar support:** dragging a saved spell from the Action Drawer or the Hero sheet Spellbook onto a Command Dock shortcut slot or Macro Bar slot binds it with the rune's runtime icon and routes clicks directly to Emberwright's cast helper.

## 0.6.4

- Add an illustrated user guide at `docs/USER-GUIDE.md` covering setup, the dock, drawers, Party Panel, Macro Bar, Encounter Tray, Dice Panel, token hover, and the Ember Builder Importer.
- Link the user guide from the README, and point the Separate tools link for the Spellcraft and Runesmith Composer to TravelingTheCosmere/emberwright.

## 0.6.3

- Polish Command Dock, Command Dock: Ember, and the Encounter Tray with rounded frames, warmer obsidian surface depth, subtle beveled borders, pill-rounded Health and Morale bars, tactile resource pips, and clearer current-turn combatant hierarchy.
- Clean up ActiveEffect duration wording so zero remaining rounds displays as "This Round" (or "This Turn"), negative/past-expiry durations display as "Expired", and positive durations use clean singular/plural labels ("1 Round", "2 Rounds").

## 0.6.2

- Place the Encounter Tray from the sidebar and tab-bar bounding boxes, including when the canvas is disabled.
- Show health, GM tray actions, and a hidden marker on initiative rows, and show No combatants for an empty started combat.
- Format Crucible action range objects in rich tooltips, and show ActiveEffect durations in rounds or turns.

## 0.6.1

- Keep the Encounter Tray left of the sidebar and its tab bar, including collapsed and expanded widths.
- Show the tray for players, including owned heroes when the party actor is missing and visible encounter rows.
- Register Shift+T during init, add the v14 scene-control toggle, and show a fallback tray button when the canvas controls are unavailable.

## 0.6.0

- Add Encounter Tray initiative mode with round, Delay, Action Points, Heroism, Escalation, and GM turn buttons.
- Make Action, Focus, and Heroism pips clickable, and add Delay when Crucible exposes it.
- Add rich tooltips, unaffordable dimming, token hover, health status words, portrait drops, condition durations, and a dice panel.
- Hide hidden combatants from players.

## 0.5.0

- Fold the Ember Encounter Tray into Command Dock as a toggleable component, including Shift+T, the scene-control toggle, and the actorId fallback when no canvas is available.
- Add Components settings for the Dock HUD, Party panel, Encounter Tray, and Macro bar, with a client hide switch for each.
- Show a one-time GM notice when the standalone ember-encounter-tray module is active, and skip the built-in tray while that module stays enabled.
- Add optional 1-0 macro bar keybindings, off by default and active only while the dock is shown.
- Wrap every ApplicationV2 part in a single root element.

## 0.4.0

- Replace Ember & Crucible Toolkit with Command Dock and Command Dock: Ember.
- Command Dock is the Crucible HUD, including the Party panel and a neutral theme.
- Command Dock: Ember adds the Ember theme and the Ember Builder Importer.
- Settings and actor flags from ember-crucible-toolkit migrate once into the matching module.

## 0.3.1

- Clicking a condition chip deletes the ActiveEffect behind it, including Crucible action stances such as Defend, and reports success or failure.

## 0.3.0

- Remove the Spellcraft and Runesmith Composer and the Party and Encounter Tray from this module. The HUD, extras, and Ember Builder Importer stay.
- The Composer now lives at TravelingTheCosmere/ember-spellcraft-composer as a web tool plus a Foundry importer.
- The Tray now lives at TravelingTheCosmere/ember-encounter-tray as a Foundry module.
- Leftover v0.2.0 composer and tray settings or flags are ignored and are not deleted.

## 0.2.0

- Add the Spellcraft and Runesmith Composer. It reads known runes, gestures, and inflections, previews cost, range, damage, and DC, and casts through Crucible's spell action.
- Save composed spells as actor favorites and drag them onto the 1-0 macro slots.
- Add a GM encounter tray and a read-only player party strip with portraits, Health, Morale, defenses, and conditions.
- GM tray actions request group skill checks and saves, and run party Recover and Rest through Crucible.
- Credit the published module to Greywolf Games.
- Gear steppers change stack quantity or consumable uses, and they notify when an item has no count to change.
- Macro slots 1-0 are stored on the current actor and show empty when a bound macro was deleted.
- Strike asks for a target and can pick one from the combat or scene list when the canvas is unavailable.
- Clicking an active condition removes it for the GM or an owner.
- Strike stops with a notification when no scene is being viewed.
- The dock stays visible during Group Move and Vistas.
- Missing or unnamed token art falls back to Foundry's mystery-man icon.

## 0.1.11

- Mount the dock on `#interface` so left-edge layout is not clipped.
- Fall back missing actor art, guard zero-max resources, and keep dock text at 11px or larger.
- Preserve builder currency, signara, archetype, and ability bases above 3 on import.
