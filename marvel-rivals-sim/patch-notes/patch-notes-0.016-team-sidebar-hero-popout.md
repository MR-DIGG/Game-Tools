# Patch Notes Detail — v0.016: Team Sidebar & Hero Data Popout

---

## System 1: Team A / B Sidebar Sections

The `sim-palette` aside was restructured. The old Roster section (which contained Edit and Remove buttons alongside the collision toggle) was stripped down to just an **Add Hero** button and a **Place on** team toggle (`A` / `B`). Below the roster header, two new `<div class="sim-team-section">` blocks were added — one for Team Alpha (`id="team-section-a"`) and one for Team Bravo (`id="team-section-b"`). Each section has a header row with a colored badge, a label, and a live entity count (`id="team-count-a"` / `team-count-b"`), plus an empty `<div class="sim-team-list">` drop zone.

**`renderTeamLists()`** rebuilds both list containers on every call. It filters `state.threats` by `t.team` (defaulting `'A'`), updates the count labels, then calls `buildList(container, threats)` for each team. `buildList` clones the container node (to flush stale event listeners), fills it with entity rows or a "No heroes placed." placeholder, then wires drag-and-drop. Each entity row (`.sim-team-entity`) is `draggable = true`, carries a color swatch and hero name, and fires `selectThreatFromSidebar(t.id)` on click. The `dragstart` handler writes `t.id` to `dataTransfer`; the list container's `drop` handler reads that id, updates `threat.team`, and calls `renderTeamLists()` + `drawScene(true)`. The `data-drop-team` attribute (`'A'` or `'B'`) on the cloned container is re-applied after cloning since `cloneNode(false)` copies attributes from the original HTML element.

**`selectThreatFromSidebar(threatId)`** sets `state.selectedThreatId`, calls `refreshSimEditPanel()`, opens the hero popout via `openHeroPopout(threatId)`, re-renders team lists (to update the selected-row highlight), and redraws.

`renderTeamLists()` is called from: entity placement (canvas mousedown), canvas entity-click, `seDelete`, `rosterRemoveBtn`, keyboard Delete/Backspace, `simResetTransient()`, `setSimTeam()` (when a selected entity's team is changed via the toggle), and the init `requestAnimationFrame` block.

---

## System 2: Hero Data Popout Panel

A new `<div class="hero-popout" id="hero-popout">` panel was added to the HTML, positioned absolutely at `left: 232px; top: 56px; bottom: 56px; width: 282px`. It slides in from the left via a CSS `transform: translateX(-8px)` + `opacity: 0` → `translateX(0)` + `opacity: 1` transition triggered by adding the `.open` class. The panel contains:

- **Close button** (`#hp-close`) — calls `closeHeroPopout()`
- **Header** — role label (`#hp-super`, includes a stamp-square), hero name (`#hp-name`), and stats grid (`#hp-stats`) showing HP, Role, Playstyle, Type
- **Abilities section** — a section label and `<div id="ability-list">` populated by `renderHeroPopout()`
- **Collision row** — a `mini-toggle` button (`#hp-collision`) with a label and hint
- **Actions row** — `#hp-remove` and `#hp-edit-details` buttons

**`openHeroPopout(threatId)`** / **`closeHeroPopout()`** manage `state.heroPopoutOpen` and `state.heroPopoutThreatId`, and add/remove the `.open` class + `aria-hidden` attribute on the element.

**`renderHeroPopout(t)`** calls `heroLookup(t.heroId)`, populates the header fields (with `support → Strategist` substitution on role strings), then rebuilds `#ability-list`. The ability list is constructed from the hero's `primary`, optional `secondary`, and `abilities[]` array — in that order. Each entry becomes an `.ability-item` div. The `.ability-item-head` row holds a radio-dot (`.ability-radio`), a label, an optional tag chip, and an expand button (`.ability-expand`) if data rows exist. The item for `t.selectedAbility` receives the `.checked` class. Clicking the head (not the expand button) calls `selectAbilityForThreat(t.id, item.key)`. Clicking the expand button toggles `.expanded` on the item div, revealing `.ability-item-body` which lists filtered data rows via `.ability-data-row` key/value pairs (keys `name`, `desc`, `tag` are excluded). The collision toggle state is synced to `!!t.collision` at the end of the function.

`closeHeroPopout()` is called from: `hp-close` click, `hp-remove` click, `seDelete`, `rosterRemoveBtn`, keyboard Delete/Backspace, keyboard Escape (checked before placement disarm), empty canvas click, and `simResetTransient()`.

---

## System 3: Ability Selection → influenceM

**`extractFirstRangeMFromObj(obj)`** extracts the first numeric metre value from an attack/ability object. Search order: (1) the exact `range` key, (2) any other key whose name contains `'range'` (case-insensitive), (3) `falloffStart` as a fallback. The matched string value is parsed with `/\d+(?:\.\d+)?/` to strip unit suffixes like `'35m sphere'` or `'20m'`.

**`influenceMForAbilityKey(heroId, abilityKey)`** resolves which object to pass to `extractFirstRangeMFromObj`. For `'primary'` it uses `h.primary`; for `'secondary'` it uses `h.secondary`; for numeric string keys it indexes into `h.abilities[]`. If no range value is found it falls back to `SIM.SOI_DEFAULT_M` (7 m).

**`selectAbilityForThreat(threatId, abilityKey)`** sets `t.selectedAbility = abilityKey`, recomputes `t.influenceM = influenceMForAbilityKey(t.heroId, abilityKey)`, re-renders the popout (to update the `.checked` item), syncs the SOI slider in the edit panel if it is open (`seSoi.value`, `seSoiVal.textContent`), and redraws.

`entityFromHero` was updated to initialize `t.selectedAbility = 'primary'` and to set the initial `t.influenceM` from `extractFirstRangeMFromObj(h.primary)` when a primary exists (falling back to `SIM.SOI_DEFAULT_M`). `backfillHeroFields` adds the same `selectedAbility` default for entities loaded from older saves.

---

## CSS additions (`.hero-popout` system)

Key layout rules:
- `.hero-popout` — `position: absolute; top: 56px; left: 232px; width: 282px; bottom: 56px; z-index: 220; overflow-y: auto; background: var(--dark-2); border-right: 1px solid var(--rule-strong); transform: translateX(-8px); opacity: 0; pointer-events: none; transition: transform 0.15s, opacity 0.15s`
- `.hero-popout.open` — `transform: none; opacity: 1; pointer-events: auto`
- `.ability-item` — block with a border-bottom separator; `.checked` variant shows stamp-colored radio dot and a left accent bar
- `.ability-item-body` — hidden by default; `.expanded > .ability-item-body` — `display: block`
- `.hp-collision-row` — flex row between collision label/hint and the `mini-toggle` button
