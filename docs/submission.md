# Foundry package submission copy

## Command Dock

**Title:** Command Dock

**Short description:** Crucible dock HUD with initiative tray, dice, and macros.

**Tags:** hud, crucible, interface, combat

**Full description:**

Command Dock is a persistent dock for Foundry VTT v14 and the Crucible system. It follows the controlled token, combatant, or assigned character and shows abilities, defenses, resources, actions, gear, and conditions. The Party panel covers travel pace, recover, rest, and members. The Encounter Tray lists party members and encounter combatants, with target, ping, and sheet actions for the GM and a read-only strip for players. The tray stays left of the sidebar tabs. Shortcut slots and a macro bar stay with the current actor. Each component can be turned off in settings. During combat the tray switches to initiative order with health, hidden markers, and GM target controls, and the dock can show rich tooltips, unaffordable actions, token hover, and a dice panel.

The default look is a neutral Crucible theme. Add-ons can register another theme through the Command Dock API. Command Dock: Ember uses that API for the Ember theme and the Ember Builder Importer.

No Crucible, Ember, or Foundry art is bundled.

**Screenshot shot list:**

1. Bottom dock on a Crucible hero with resources, abilities, and saves visible.
2. Skills panel open above the dock.
3. Party panel with members and travel pace.
4. Left-edge dock placement.
5. Macro bar with one bound slot and one empty slot.
6. Encounter Tray with party members and encounter combatants.
7. Components settings for the dock, party panel, tray, and macro bar.
8. Initiative tray during combat, with Heroism and Escalation.
9. Dice panel above the chat input.
10. Token hover tooltip with health words and distance.

## Command Dock: Ember

**Title:** Command Dock: Ember

**Short description:** Ember theme and Character Builder importer for Command Dock.

**Tags:** ember, crucible, importer, theme

**Full description:**

Command Dock: Ember requires Command Dock. Enabling it switches the dock to the Ember theme. A setting can switch back to the neutral Crucible theme.

The Ember Builder Importer accepts Ember Character Builder JSON or a Crucible hero export and creates or updates a hero. Compendium matches are used when those packs are present. The module bundles no Ember art.

**Screenshot shot list:**

1. Dock in the Ember theme beside the same hero in the neutral theme.
2. Importer dialog with a pasted hero JSON preview.
3. Import summary showing matched, created, and skipped rows.
4. Actors sidebar Import button.
