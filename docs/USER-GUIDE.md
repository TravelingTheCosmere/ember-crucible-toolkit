# Command Dock User Guide

Command Dock is a heads-up display (HUD) for the **Crucible** system in Foundry VTT v14. It keeps the hero you are playing within reach: portrait and resources, abilities and defenses, actions, gear, conditions, shortcuts, macros, the party, and the encounter, all without opening the character sheet for every click.

**Command Dock: Ember** is an optional add-on. It applies the Ember theme and adds the Ember Builder Importer, which brings hero JSON from the [Ember Character Builder](https://ember.greywolfgames.net) into Crucible.

Both modules are made by [Greywolf Games](https://greywolfgames.net).

## Contents

1. [Install and enable](#1-install-and-enable)
2. [Module settings](#2-module-settings)
3. [The dock at a glance](#3-the-dock-at-a-glance)
4. [The Action Drawer](#4-the-action-drawer)
5. [Gear and conditions](#5-gear-and-conditions)
6. [Tooltips](#6-tooltips)
7. [Party Panel](#7-party-panel)
8. [Macro Bar](#8-macro-bar)
9. [Encounter Tray](#9-encounter-tray)
10. [Dice Panel](#10-dice-panel)
11. [Token hover](#11-token-hover)
12. [Ember Builder Importer](#12-ember-builder-importer)

## 1. Install and enable

1. In Foundry, go to **Add-on Modules → Install Module** and paste the Command Dock manifest URL from the [README](../README.md#install).
2. For Ember worlds, also install **Command Dock: Ember**.
3. Open your Crucible world, go to **Game Settings → Manage Modules**, check **Command Dock** (and **Command Dock: Ember** if installed), and click **Save Module Settings**.

![Module Management with Command Dock and Command Dock: Ember enabled](images/01-module-settings.png)

Once the world reloads, the dock appears in the lower-left corner of the screen. If no hero is shown, select a token you own or assign a character to your user.

## 2. Module settings

Open **Game Settings → Configure Settings → Command Dock**. The GM controls which parts of Command Dock are available in the world, and each user can hide parts the GM has enabled:

| Setting | Who | What it does |
| --- | --- | --- |
| **Components: Dock HUD** | GM | Turns the dock on or off for the whole world. |
| **Components: Show Dock HUD** | Each user | Hides the dock for you only. |
| **Components: Party panel** / **Show Party panel** | GM / each user | Same pair for the Party Panel. |
| **Components: Encounter Tray** / **Show Encounter Tray** | GM / each user | Same pair for the Encounter Tray. |
| **Components: Macro bar** / **Show Macro bar** | GM / each user | Same pair for the Macro Bar. |
| **Components: Token Hover** / **Show Token Hover** | GM / each user | Same pair for token hover summaries. |
| **Components: Dice Panel** / **Show Dice Panel** | GM / each user | Same pair for the Dice Panel. |

![Command Dock component settings in Configure Settings](images/02-components-settings.png)

Other useful settings in the same list:

- **Dock Follows**: which actor the dock shows (controlled token, your assigned character, or the active combatant).
- **Dock Placement** and **Dock Scale**: where the dock sits and how large it is.
- **Rich Dock Tooltips**: show description, cost, range, reaction, and why an action cannot be used.
- **Dim Unaffordable Actions**: dim actions and shortcuts the hero cannot currently pay for.
- **Macro Bar Number Keys**: let keys 1–0 trigger macro bar slots while the dock is shown. Off by default so it does not clash with the Foundry hotbar.
- **Hit, Miss, and Degree Bands**: add Hit/Miss and degree-of-success bands to Crucible chat cards.
- **Dock Theme** (Command Dock: Ember): Ember, or Neutral Crucible for a plain palette.

## 3. The dock at a glance

![The Command Dock with a hero loaded](images/03-dock-overview.png)

From left to right:

- **Hero picker and lock** (top): choose which hero the dock shows. The lock button keeps that hero on the dock even when you select another token.
- **Side rail** (far left): buttons to open the actor sheet, open **Extras** (attributes, conditions, and import tools), open the **Party Panel**, and, for the GM with Command Dock: Ember, open the **Ember Builder Importer**.
- **Portrait**: the hero's art and name, with **Health**, **Wounds**, **Morale**, and **Madness**. Left-click a resource to increase it and right-click to decrease it (owners and the GM). You can also drop an item onto the portrait to add it to the hero, or drop a condition to apply it.
- **Stats bar**: **DEF** (Physical Defense), **STRIDE**, and **HEAL** (Healing Threshold).
- **Abilities and defenses**: STR, TOU, DEX, WIS, PRE, INT, and the FORT, REF, and WILL defenses. Click one to roll it.
- **Resource pips**: **AP** (Action Points), **Focus**, and **Heroism**. Left-click adds a point and right-click removes one. **Delay** appears below when Crucible offers it.
- **Panel tabs**: the row of icons above the shortcut grid opens the **Attacks**, **Actions**, **Skills**, **Gear**, and **Extras** drawers.
- **Shortcut slots**: the 3×6 grid on the right. Drag an action, skill, or item from a drawer onto a slot for one-click use. Right-click a slot to clear it.
- **Macro Bar**: the numbered row 1–0 along the bottom (see [Macro Bar](#8-macro-bar)).

## 4. The Action Drawer

Click the **Actions** tab to open the Action Drawer. It lists everything the hero can do, grouped into **Default Actions**, **Talents & Spells**, **Talents**, **Reactions**, and **Spells**.

![The Action Drawer listing default actions, talents, and spells](images/04-action-drawer.png)

- Click an entry to use it. Crucible opens its normal roll or cast dialog when one is needed.
- Cost chips on the right show what an action costs, such as `2A`, `1A R`, `3A FOCUS`, or `3A HEROISM`.
- With **Dim Unaffordable Actions** on, entries the hero cannot currently pay for are dimmed.
- Use the search box at the top right to filter a long list, and the **×** to close the drawer.
- **Saved Spells (optional, with Emberwright):** when **Command Dock: Ember** and **Emberwright** are both active and the hero has saved spells, a **Saved Spells** group appears automatically in the Action Drawer with rune icons and compact cost chips (`3A 1F`, `2A 1F`). Click a row to cast through Crucible's cast dialog, or hover to see cost, range, effect, defense/target, description, and Moderate-defense odds.
- Drag any entry (including Emberwright saved spells from this drawer or from the Hero sheet Spellbook) onto a shortcut slot to keep it handy.

The **Attacks** tab works the same way for weapons, with a **Strike** button on each.

## 5. Gear and conditions

Click the **Gear** tab to see weapons, armor, and carried equipment.

![The Gear drawer showing equipped items and a carried toolkit](images/05-gear-conditions.png)

- Click **Equip** or **Unequip** to change what the hero is wearing or holding.
- For stacked items, use **−** and **+** to change the quantity.
- Click an item's name to use it.

Active conditions appear in two places: as icons on the portrait, and in the **Extras** drawer under **Conditions**, next to the hero's attributes. Click a condition to remove it if you are the GM or an owner of the hero. Timed conditions show how long they have left, such as "2 Rounds" or "This Round".

## 6. Tooltips

Hover over an action, talent, spell, shortcut, or macro to see its details before you commit.

![A rich tooltip for a reaction, showing its description and rules](images/06-tooltip.png)

With **Rich Dock Tooltips** on, the tooltip shows the description, cost, range, whether it is a reaction, and, if the hero cannot use it, why (for example, not enough Action Points or Focus, not equipped, or out of uses).

## 7. Party Panel

Click the party icon on the side rail to open the **Party Panel**.

![The Party Panel with travel pace, party actions, and members](images/07-party-panel.png)

- The **Pace** chip shows the current travel pace. Click it to cycle paces when the party allows it. Land, Water, and Air speeds are listed beside it.
- **Open Party Sheet** opens the Crucible party actor.
- **Group Recover** and **Group Rest** run Recover or Rest for the party.
- Under **Members**, each hero shows Health and Morale. Use the arrow to open that hero's sheet, or the target icon to show that hero on the dock.

## 8. Macro Bar

The Macro Bar is the numbered row along the bottom of the dock, with slots **1** through **0**.

![The dock with the numbered Macro Bar along the bottom](images/08-macro-bar.png)

1. Drag a macro from the Macro Directory onto a slot. You can also drag an action, skill, item, or Emberwright saved spell (`emberwright.spell`) from a drawer or the Hero sheet Spellbook; Command Dock creates a macro (or shortcut) with the rune's icon and casts it through Emberwright when clicked.
2. Click a slot to run it. If **Macro Bar Number Keys** is enabled, press 1–0 instead.
3. Drag a filled slot onto another slot to swap them.
4. Right-click a slot to clear it.

Macro bindings are saved per hero and per user, so each player keeps their own layout.

## 9. Encounter Tray

The **Encounter Tray** sits at the top right of the screen, left of the sidebar. Show or hide it with the **Toggle Encounter Tray** scene control or **Shift+T**.

![The Encounter Tray with group actions, skill and save requests, and a hero row](images/09-encounter-tray.png)

- **Group Recover** and **Group Rest** apply to the whole party.
- The GM can ask for rolls: choose a **Skill** and click **Request skill**, or choose a **Save** (Fortitude, Reflex, or Willpower), enter a **DC**, and click **Request save**.
- Each row shows the actor's portrait, Health and Morale bars, DEF, and the three defenses. The buttons on the right **Target**, **Ping**, and **Open actor sheet** for that actor.
- While combat is running, the tray switches to initiative order with round number, health, and hidden markers. Players see a read-only strip of the party.

## 10. Dice Panel

The Dice Panel sits above the chat box in the sidebar.

![The Dice Panel above the chat controls, with Hit and Miss bands on recent rolls](images/10-dice-panel.png)

- Click **d4**, **d6**, **d8**, **d10**, **d12**, **d20**, or **3d8** to roll it and post the result to chat.
- **Shift+click** dice to build a formula, then click a die without Shift to roll it.
- **Ctrl+click** to whisper the roll to the GM.

The Hit/Miss bands above the panel come from the **Hit, Miss, and Degree Bands** setting.

## 11. Token hover

When **Token Hover** is enabled, hover over a token on the canvas to see a short summary:

- **Heroes you own, and everything for the GM**: Health and Morale as numbers, such as `22/22`.
- **Other creatures**: Health and Morale as status words instead of exact numbers.
- **Conditions**: the names of active conditions.
- **Distance**: the distance from your selected token (or your assigned character's token) to the hovered token.

With **Hover Distance Line** on, a line is drawn from your token to the hovered token. **Hover Distance Line**, **Enemy Hover As Words**, and the **Health Status Words** and **Morale Status Words** lists are in the Command Dock settings.

## 12. Ember Builder Importer

The importer comes with **Command Dock: Ember** and is available to the GM. Open it with the **Import** button at the top of the **Actors** directory, or with the import button on the dock's side rail.

![The Ember Builder Importer with the Actors directory Import button](images/12-builder-importer.png)

1. In the Ember Character Builder, export the hero as JSON.
2. Paste the JSON into the box, or choose a file under **Upload JSON file**. A Crucible hero actor export also works.
3. Click **Preview** to check the name, ancestry, background, talents, equipment, and runes.
4. Click **Create new hero** to add a new actor, or **Update <hero name>** to update the hero currently shown on the dock.

If the importer is turned off in the Command Dock: Ember settings, turn **Ember Builder Importer** back on.

---

Command Dock and Command Dock: Ember are made by [Greywolf Games](https://greywolfgames.net). Found an issue? Report it on [GitHub](https://github.com/TravelingTheCosmere/ember-crucible-toolkit/issues).
