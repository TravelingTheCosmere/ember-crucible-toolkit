# Parity audit — Ember & Crucible Toolkit v0.1.11

Compared against PF2e HUD 2.57.1 and Cosmere Layout Interface Toolkit 1.13.1.
The Cosmere 1.16.0 release archive was not available from the published download URL (HTTP 404), so 1.13.1 is the Cosmere baseline.

## Mounting and z-index

PF2e HUD and Cosmere mount their chrome on `#interface` or `document.body`, not inside `#ui-bottom`. Mounting inside `#ui-bottom` clipped the left-edge column because that container is a horizontal flex row. v0.1.11 mounts `#ect-dock` on `#interface`, with `document.body` as the fallback, and keeps `position: fixed` for bottom-left, bottom-center, and left-edge placement.

## Flyouts, tooltips, and focus

Both reference modules clamp flyouts to the viewport and put a tooltip on every icon button. The dock now clamps flyout coordinates with an 8px margin and adds `data-tooltip` on the actor lock control. Keyboard focus uses the existing `:focus-visible` outline.

## Art, resources, and typography

Missing actor art falls back to the prototype token, then `icons/svg/mystery-man.svg`. Resource bars with a zero maximum render at 0% instead of `NaN`. Dock text stays at or above 11px at scale 1.0, using Signika with a 1.25 line height.

## Hooks and player views

Refresh hooks now include `canvasTearDown`, `updateScene`, `combatStart`, and `createCombatant`, and they register once. Non-GM actor pickers list owned heroes only. The importer button is limited to the GM.

## Import and export

Builder imports now keep currency, resources, signara, and archetype. Ability bases above 3, including Intellect 5, are preserved. Foundry actor round trips keep flags, ownership, relative art paths, and HUD shortcut flags.

Foundry hero exports store `system.resources.morale.value`. The importer writes that value onto the target actor. Crucible then derives `morale.max` from Presence and Toughness and clamps the current value to that maximum. A source hero showing Morale 24 can therefore land at 22 on a different actor whose derived maximum is 22. The HUD reads `resources.morale.value`, not the maximum. Health is derived the same way from Toughness.

## Scene, Group Move, and Vistas

Strike requires a viewed scene. If `canvas.scene` is missing, the HUD notifies the player instead of opening Crucible's disabled action dialog. The dock stays mounted on `#interface` when Group Move or a Vista hides `#ui-bottom`, and party Recover, Rest, and pace controls remain available.
