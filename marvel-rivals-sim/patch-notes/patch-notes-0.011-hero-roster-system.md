# Patch v0.011 — Hero Roster System

Companion detail file for the v0.011 entry in `PATCH_NOTES.md`. The patch introduces the roster-and-hero abstraction that every later patch (Number 2 in v0.012, the team sidebar / popout in v0.016, the role overlay in v0.020) builds on top of. This document captures the v0.011 baseline so a fresh reader can understand how a Simulation-page entity goes from "row in a JS file" to "selected instance on the canvas."

---

## 1. External roster file (`heroes.js`)

The list of heroes is no longer hard-coded in `index.html`. It now lives in a sibling `heroes.js` script loaded before the inline script via `<script src="heroes.js"></script>`. The file publishes three globals on `window`:

- `window.HERO_DEFAULTS` — frozen object holding the fallback attribute set. At v0.011 the canonical defaults are `color: '#cdc4b0'`, `influenceM: 7`, `falloffM: null`, `focusAngleDeg: 103`, `class: 'tank'`, `type: 'melee'`.
- `window.HEROES` — an array of hero records. Each entry MUST carry `id` (stable string key) and `name` (display name). Anything else falls back to `HERO_DEFAULTS`. The v0.011 roster ships with a single entry, `Number 1`: `color: '#6fa055'` (medium green), `influenceM: 8`, `falloffM: null`, `focusAngleDeg: 103`, `class: 'tank'`, `type: 'melee'`.
- `window.heroById(id)` — convenience lookup that returns `Object.assign({}, HERO_DEFAULTS, found)`, so the caller never has to special-case a sparse entry.
- `window.rosterAlphabetised()` — returns a shallow-copied roster sorted A→Z by `name` (case-insensitive). The Add Hero dropdown is driven exclusively by this helper, so the order of entries inside `heroes.js` is presentation-irrelevant.

The roster file is treated as read-only at runtime — instance edits never mutate it.

## 2. Entity factory and legacy backfill

Two helpers in the inline script wrap roster access:

- `heroLookup(id)` mirrors `window.heroById` but tolerates the file not being loaded yet.
- `entityFromHero(heroId, x, y, collision)` is the single place where a placed-on-canvas entity is materialised. It assigns the entity a fresh `id` from `state.nextThreatId`, copies the hero's defaults onto it (`color`, `influenceM`, `falloffM`, `focusAngleDeg`, `heroClass`, `heroType`), tags it with `heroId` and `heroName`, and stamps `type: 'player'` for save-file compatibility with pre-roster builds. The `class` field is renamed to `heroClass` on the entity because `class` is a JavaScript reserved-ish identifier and the prior code path used `type` for the legacy 'player' tag.
- `backfillHeroFields(t)` is the load-time migration shim. Any stored threat that came from a pre-roster save (no `heroId`, no `color`, no `heroClass`, etc.) gets filled with `HERO_DEFAULTS`. This is also called inside `refreshSimEditPanel` so a freshly-selected legacy entity renders into the panel without crashing.

Save/load survives transparently: `buildStudyPayload` already spreads `state.threats.map(t => ({...t}))`, so every new field is captured. On hydrate, each threat is run through `backfillHeroFields` and the new `state.placingHeroId` / `state.simEditOpen` flags are reset to neutral.

## 3. Roster palette (replaces the Threats section)

The `<div class="sim-cat" data-cat="threats">` block — previously the only category in the sim palette, with a single `Player` item — was removed. Its replacement is a `.sim-roster` container with:

- `Roster` heading (mono index `01`, mono small-caps label, hairline divider).
- Three typographic action rows: `#roster-add` (Add Hero), `#roster-edit` (Edit Selected), `#roster-remove` (Remove). Edit / Remove are `disabled` whenever nothing is selected.
- The pre-existing `Collision` mini-toggle (now nested inside the roster section instead of being its own category body).

Action rows reuse the design system's vertical-stamp hover treatment (`::before` `scaleY(0→1)` in `--stamp`, plus indent-shift on hover). The Add Hero row gets an `.open` class while either the dropdown is showing OR a placement is currently armed — both cases ask the palette to surface the row visually.

## 4. Add Hero dropdown

A new `.roster-popover` element lives at `top: 108px; left: 256px` (just to the right of the palette). It is hidden by default (`opacity: 0; transform: translateX(-8px); pointer-events: none`) and animates in via `opacity` + `translateX` on `cubic-bezier(0.22, 1, 0.36, 1)` over 220 ms when `.open` is added.

Contents:

- `.roster-popover-head` with a mono small-caps `Select Hero` label.
- `<input id="roster-search">` — placeholder "Filter roster…", sits on `--ink-recess` with a hairline border.
- `<div id="roster-list">` — rebuilt by `renderRosterList(query)`. Each `<button class="roster-row">` carries a `.rr-swatch` (10×10 px filled with `hero.color`), a `.rr-name` (IBM Plex 13 px), and a `.rr-cls` (mono small-caps with the hero's class).
- `<div id="roster-empty">` — shown when filtering returns zero matches.

Interactions (driven by the helpers `setRosterOpen`, `renderRosterList`, `pickHero`):

- Clicking `#roster-add` while no placement is armed toggles the dropdown open/closed. Clicking it while a placement IS armed disarms it instead of re-opening the dropdown.
- Opening the dropdown auto-focuses the search field (deferred 30 ms so the open animation can begin first), clears the previous query, and resets the highlighted index.
- Typing in the search field re-renders the list immediately via a case-insensitive `name.includes(query)` filter and resets the highlighted index to 0.
- Arrow keys cycle the `.focused` row through the visible matches. Enter picks the focused row (or the first match if none is focused). Escape closes the dropdown.
- Mousing over a row also moves the focused state to that row.
- Clicking a row, or hitting Enter on it, calls `pickHero(heroId)` which closes the dropdown and then calls `armPlacement(heroId)`.
- A document-level `mousedown` listener dismisses the dropdown when the user clicks outside both the popover and the Add Hero button.

## 5. Placement loop

State changes:

- `state.placingHeroId` — the id of the hero whose defaults the next click will instantiate. `null` when not armed.
- `state.placingThreatType` — retained as a `'player' | null` flag so the existing cursor / ghost / hover code paths still trigger; it tracks `placingHeroId` 1:1.

`armPlacement(heroId)` sets both flags, clears the current selection, refreshes the palette's armed styling, and refreshes the edit panel state. `disarmPlacement()` clears both. `simResetTransient()` (called on screen transitions and similar resets) now clears the new flags and also closes the roster dropdown.

`ghostThreatForHover()` now reads from the armed hero's defaults instead of the old `SIM.SOI_DEFAULT_M` / `SIM.FOCUS_ANGLE_DEFAULT_DEG` constants, so the hover preview correctly anticipates the hero you're about to place — including its body color. The canvas mousedown handler that previously assembled a hard-coded `{ id, type: 'player', x, y, influenceM, focusAngleDeg, focusDirectionDeg, collision }` literal now calls `entityFromHero(state.placingHeroId, snap.x, snap.y, collision)` and pushes the result.

## 6. Rendering

`drawSingleThreat(ctx, t, bp, ox, oy, isSelected)`:

- The 2 m core fill is now `t.color || '#cdc4b0'` (with `lightenColor(baseFill, 0.18)` when selected) instead of the previous fixed paper-tones. The dark hairline outline and the vermillion selection halo are unchanged.
- When `t.falloffM` is a positive number, a dashed outer ring is drawn at radius `mToCells(t.falloffM) * bp` centred on the entity. The stroke is `colorWithAlpha(t.color, isSelected ? 0.7 : 0.45)` so the ring reads as "the same character, further out". When `t.falloffM` is `null` (Hero 1's default) the ring is skipped entirely.

Two small color utilities were added next to the renderer: `colorWithAlpha(hex, alpha)` parses `#rgb` / `#rrggbb` into an `rgba()` string, and `lightenColor(hex, amount)` lerps a color toward white. Both fail closed to safe defaults if given garbage.

## 7. Selection no longer auto-opens the edit panel

State change: `state.simEditOpen` is a new boolean independent from `state.selectedThreatId`. It is the single source of truth for whether the right-side edit panel is visible.

`setSimEditOpen(open)` is the only function that flips the visibility. It refuses to open while nothing is selected (`open && state.selectedThreatId != null`), toggles the panel's `.open` class and `aria-hidden`, and adds an `.open` class to the Edit Selected button so the palette reflects the panel state.

`refreshSimEditPanel()` always runs on selection changes, but its early-return is now keyed on `state.simEditOpen`:

- It always updates the palette's collision toggle and the `disabled` state of Edit / Remove based on whether something is selected.
- If nothing is selected OR `state.simEditOpen` is false, it removes the panel's `.open` class and returns. Selection alone no longer populates the panel.
- If both conditions are met, it backfills the entity through `backfillHeroFields(t)` and binds every field (sphere, falloff, focus angle, body colour, class, type, collision, header label).

User flow as a result:

- Clicking an entity selects it (vermillion halo on the canvas, palette Edit/Remove enabled) but does NOT pop the panel.
- The user clicks `Edit Selected` in the palette to reveal it.
- Clicking `Edit Selected` again, the panel's `↩ Close` link, or pressing Escape closes the panel without dropping the selection. Right-click and pressing Enter still both deselect entirely and close the panel.

## 8. Expanded edit panel

The selected-instance panel grew from three rows (Sphere, Focus Angle, Collision) to six:

- **Sphere of Influence** — `<input id="se-soi" type="range" min="1" max="40" step="0.5">`. Unchanged behaviour.
- **Falloff Range** — `<input id="se-falloff" type="range" min="1" max="60" step="0.5" disabled>` paired with a `<button id="se-falloff-toggle">` showing `Blank` / `Set`. When the toggle is in the Blank state (`aria-pressed="true"`) the slider is disabled and `t.falloffM` is `null`; flipping the toggle adopts the slider's current value (default 12 m) into `t.falloffM` and enables editing. The `.se-val` readout shows `—` when blank, else the formatted metres.
- **Focus Angle** — `<input id="se-angle" type="range" min="5" max="355" step="1">`. Default range value bumped from `100` to `103` to match the new hero default.
- **Body Colour** — `<input id="se-color" type="color">` styled to fit the dossier aesthetic (`--ink-recess` background, hairline border). The `.se-val` row shows the uppercase canonical `#RRGGBB`. Changes write `normalizeHex(value)` to `t.color` so the canvas always paints from a clean hex.
- **Class & Type** — `<input id="se-class">` and `<input id="se-type">` text fields side-by-side in a two-column `.se-row-fields` grid. Free-form strings; they bind to `t.heroClass` / `t.heroType` and have no simulation behaviour yet — they exist so the user can label and later filter on roles before the system that consumes them is built. The panel's `.se-super` "kind" label uppercases `t.heroType` so the panel header reads e.g. `MELEE · No. 01` for Hero 1.
- **Collision** — `mini-toggle`, unchanged in behaviour, still mirrored by the palette-side toggle.

`formatM(m)` now tolerates `null` (returns `—`) so the falloff field can declare blankness in the readout. `normalizeHex(c)` coerces `#rgb` / `#RRGGBB` / nonsense into a canonical lowercase `#rrggbb`.

## 9. Front-page version label

The masthead footer's right column flipped from `Prototype · v1.0` to `Prototype · v0.011`. This is the labelled "real_version" string the project convention asks for; later patches increment it from here.

## 10. Inputs to the next patches

- v0.012 added "Number 2" — that change is a single new entry pushed onto `window.HEROES` in `heroes.js`, no JS changes required, because v0.011 already built `renderRosterList` against `rosterAlphabetised()`.
- v0.016's hero popout reads `t.heroId` / `t.heroName` / per-ability data — fields that v0.011 introduced into the entity shape via `entityFromHero`. v0.016 extends `heroes.js` with `hp`, `role`, `playstyle`, `primary`, `secondary`, `abilities[]`, etc., but the wiring contract (the entity carries a `heroId`, the popout looks the hero up via `heroLookup`) is the v0.011 contract.
- v0.020's role overlay also reads per-entity hero data through the same lookup path.

The variable-naming conventions used throughout (`influenceM`, `falloffM`, `focusAngleDeg`, `heroClass`, `heroType`, `heroId`, `heroName`) are documented in `variable_naming_system.md`.
