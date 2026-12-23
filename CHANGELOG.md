# Changelog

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
