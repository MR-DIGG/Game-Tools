# Patch Notes v0.037 — Systems Overhaul · Full Detail

Filed 14 May 2026

---

## 1. SOI / Falloff UI Removal

The "Sphere of Influence" slider (`se-row-soi`) and "Falloff Range" row (`se-row-falloff`) were removed from the simulation hero edit panel. Before this patch, a user could manually drag these sliders to override the hero's range value. This is no longer correct — the canonical range is always the first range value published by the selected ability, resolved through `influenceMForAbilityKey()`. Removing the sliders means the displayed range always reflects the ability data rather than a stale manual override.

**References nulled:** `seRowSoi`, `seRowFalloff`, `seSoi`, `seSoiVal`, `seFalloff`, `seFalloffVal`, `seFalloffToggle` are all set to `null` at declaration. Their event listeners and `refreshSimEditPanel` update calls were removed. The ability-selection function `selectAbilityForThreat()` no longer needs to sync a slider.

**Radius handle removed:** `drawSelectionHandles` previously drew a square drag-handle at `(t.x + rCells, t.y)` that allowed mouse-dragging the SOI radius. This handle — and its corresponding `findHandleAt` detection branch and `simDrag.kind === 'radius'` drag handler — were all removed. Only the rotation handle (focus-direction wedge, shown in Focus mode) remains.

---

## 2. Two Collision Types: LOS vs Physical

### LOS-Blocking Collision (walls + pillars + optionally enemy heroes)
`nearestColliderHit(ox, oy, dx, dy, maxT, selfTeam)` gained a new `selfTeam` parameter. When `state.simOptEnemyLOS` is `true` and `selfTeam` is non-null, the function also calls `nearestEnemyHeroHit(ox, oy, dx, dy, best, selfTeam)` and takes the closer hit.

`nearestEnemyHeroHit` uses the ray-sphere intersection formula to find the closest enemy hero body along the ray. Hero bodies use `SIM.PLAYER_DIAM_M / 2` as their radius. Same-team heroes are skipped. Both `buildInfluencePolygon` and `buildFocusWedge` now pass `t.team` as the `selfTeam` argument so enemy blocking is applied during polygon construction. The focus-direction axis line also passes `t.team`.

### Physical Placement Collision (walls + windows + pillars + restricted + pit + optionally enemy heroes)
`placementAllowed(type, cx, cy, collisionOn)` gained two additional checks:

- `circleHitsAnyWindow(cx, cy, rCells)` — mirrors `circleHitsAnyWall` but iterates `state.windows`. Windows now block physical placement of heroes.
- `circleHitsEnemyHero(cx, cy, rCells, selfTeam)` — called only when `type === 'player'` and `state.simOptEnemyCollision` is `true`. Checks if the placement circle overlaps any enemy hero body.

`circleHitsRestricted` was updated to also match `'pit'` cells since Pit has the same placement-blocking behavior as Restricted.

---

## 3. New Implements: Floor, Pit, Reveal

### Tool Pair System Restructure
`TOOL_PAIR_GROUPS` changed from `['elevated','stairs','restricted']` (one 3-way group) to two separate binary groups: `['elevated','stairs']` and `['restricted','pit']`. Restricted is now its own standalone palette slot (button id `tool-btn-restricted`, num `07`) with Pit as its right-click alternate.

`TOOL_PAIRS` primaryBtn/nameEl overrides updated accordingly. `selectTool` terrain-tool list extended to include `'pit'`, `'floor'`, `'reveal'`. Key bindings: `7=floor`, `8=restricted/pit`, `9=reveal`. Palette count badge updated `06 → 08`.

### Floor (`data-tool="floor"`, id `tool-btn-floor`, num 06)
A flat, open terrain layer. Visually: warm dark fill `rgba(74,70,64,0.55)` with a faint paper-toned hairline border. Does **not** block LOS. Does **not** block physical placement. Renders below Elevated/Stairs in the draw order so it reads as a lower plane. Ghost layer (other floors): rendered at `#3a3630`.

### Pit (`data-tool="pit"`, id `tool-btn-restricted` via pair, num 07 alt)
Sunken hazard terrain. Visually: near-black fill `rgba(10,8,5,0.82)` with faint diagonal cross-hatch `rgba(232,226,212,0.10)` and a pale paper-border. Central X icon in `rgba(232,226,212,0.55)`. Blocks physical placement (same logic as Restricted). Does **not** block LOS. Ghost layer: `#0e0c09`.

### Reveal (`data-tool="reveal"`, id `tool-btn-reveal`, num 08)
Marks cells on the current floor that should show the floor below at 70% opacity in simulation mode instead of the default `state.floorTransparency` (30%). In design mode: very faint vermillion tint + dashed border so cells are identifiable without visual noise. In simulation mode: a second ghost render pass `renderFloorGhostRevealBoost` re-renders only 'reveal'-tagged cells at boost alpha `(0.70 - base) / (1 - base)`. The boost pass fills cells with `#cdc4b0` (neutral paper-tone) so the revealed floor reads as a "clearer view" of the level below.

'reveal' is skipped in `renderFloorGhost` (`ghostTypes` set) since it is a current-floor concept. The boost pass is only invoked in sim mode.

---

## 4. Shift+Resize Aspect-Ratio Lock (Image Overlays)

When holding Shift while dragging a corner resize handle, the image overlay preserves its original aspect ratio. Implementation: before the resize logic, compute `aspectRatio = ds.startWw / ds.startWh`. When `shiftLock = e.shiftKey && ds.startWh > 0`, derive `rawWh = rawWw / aspectRatio` after clamping `rawWw`. This applies to all four corners (nw, ne, sw, se).

---

## 5. Measure Tool in Design Screen

A `Measure` button (`id="design-measure-btn"`) was added to the design topbar-right area. Clicking toggles `state.designMeasureMode`. In this mode, left-click on the canvas starts a measurement line (`state.designMeasureLine = {x1,y1,x2,y2}`); dragging updates x2/y2; mouseup finalizes it. The line persists until the mode is toggled off.

`renderDesignMeasureLine(ctx)` is called from `drawScene(false)` and mirrors `renderMeasureLine` but reads `state.designMeasureLine`. Distance is computed in base cells × 5 m/cell (design grid uses 5 m base cells, not the simulation cell conversion). Label format: Instrument Serif italic number + JetBrains Mono "METRES" unit, offset perpendicular to the line.

---

## 6. Options Dropdown in Simulation Topbar

A dropdown button ("Options ▾", id `sim-options-btn`) was added to the simulation topbar-right, between Save and Main Index. Clicking toggles an `aria-hidden` panel (`sim-options-dropdown`) that shows five labeled toggle rows:

| Toggle | State Key | Default |
|--------|-----------|---------|
| Team ring on heroes | `simOptTeamRing` | off |
| Enemies block LOS | `simOptEnemyLOS` | on |
| Enemy collision | `simOptEnemyCollision` | on |
| Hide Highlighter zones | `simOptHideZones` | off |
| Show range circles | `state.showRanges` | on |

The "Ranges" button was removed from the Layers section of the sim statusbar; range visibility is now controlled exclusively through the Options dropdown. `refreshSimToolButtons` updated to remove the ranges button reference.

`showZones` in `drawScene` now checks `!state.simOptHideZones` (in sim mode) in addition to the existing design-mode gate.

**Team ring rendering:** When `state.simOptTeamRing` is on, `drawSingleThreat` draws a 2px colored circle at `coreR + 3px` — amber `rgba(200,170,58,0.90)` for Team B, blue `rgba(74,128,212,0.90)` for Team A. The selection ring offsets outward by 3px when the team ring is also shown.

---

## 7. Shift+Rect Extended to All Tile Tools

The shift-drag rectangle fill (previously restricted-only) was extended to all terrain tile tools: `elevated`, `stairs`, `restricted`, `pit`, `floor`, `reveal`. `state.rectFill` now stores `tool: state.tool` so `drawRectFillPreview` and the mouseup handler know which type to fill. Each tool has its own preview color in `drawRectFillPreview`.
