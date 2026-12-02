# Patch Notes — Rivals Combat Visualizer

---

## v0.037 — 14 May 2026

### Systems Overhaul — New Implements, Collision Model, Options Dropdown

See [patch-notes-0.037-systems-overhaul.md](patch-notes/patch-notes-0.037-systems-overhaul.md) for full technical detail on all systems below.

- **SOI / Falloff sliders removed from hero edit panel** — the Sphere of Influence and Falloff Range rows are gone; range is now driven entirely by the selected ability's `range_type` data. The radius drag handle on the canvas was removed as well. `seSoi`, `seFalloffToggle`, and all associated listeners nulled out.
- **Two collision types distinguished** — LOS collision (walls + pillars + optionally enemy heroes) is now separate from physical placement collision (walls + windows + pillars + restricted + pit + optionally enemy heroes). Windows block standing but do not block LOS.
- **Enemy LOS blocking** (`simOptEnemyLOS`, default on) — `nearestColliderHit` gained a `selfTeam` param; when enabled, enemy hero bodies cast shadows in range circles using ray-sphere intersection (`nearestEnemyHeroHit`). `buildInfluencePolygon` and `buildFocusWedge` pass `t.team`.
- **Enemy physical collision** (`simOptEnemyCollision`, default on) — `placementAllowed` calls `circleHitsEnemyHero` when placing a player to block placement on top of an enemy body.
- **New implement: Floor** (slot 06) — flat open terrain layer; warm dark fill, hairline paper border. Does not block LOS or placement. Renders below elevated layers.
- **New implement: Pit** (slot 07 alt, right-click Restricted) — sunken hazard; near-black with diagonal cross-hatch and X icon. Blocks placement like Restricted, does not block LOS.
- **Restricted restructured** — moved from the elevated/stairs group into its own standalone palette slot (07) with Pit as the right-click alternate.
- **New implement: Reveal** (slot 08) — marks cells that show the floor below at 70% opacity in simulation (vs default 30%). Near-invisible in design mode (faint dashed vermillion border). Implemented via a second ghost render pass (`renderFloorGhostRevealBoost`) using boost alpha `(0.70 - base) / (1 - base)`.
- **Shift+resize aspect-ratio lock for image overlays** — holding Shift while dragging a resize corner preserves the original w/h ratio.
- **Measure tool added to design screen** — the same measure line that exists in simulation is now available in design mode via a "Measure" button in the topbar-right. Toggling it arms a click-drag line that persists until the mode is deactivated.
- **Options dropdown in simulation topbar** — a dropdown button between Save and Main Index controls five display/rules toggles: Team ring on heroes (off), Enemies block LOS (on), Enemy collision (on), Hide Highlighter zones (off), Show range circles (on). The Ranges button was removed from the Layers statusbar section and is now exclusively inside Options.
- **Shift-drag rectangle fill extended** to all terrain tile tools (previously restricted-only). `state.rectFill.tool` now tracks which type to fill.
- **Palette count badge** updated `06 → 08`. Key binding `7=floor`, `8=restricted`, `9=reveal` added.

---

## v0.036 — 13 May 2026

### Image Overlay Z-Order Rework, Per-Layer Opacity Slider, Palette Reorder

- **Image overlays now render below the design layers** — `drawImageOverlays` was split into an early `drawImageOverlaysImages` pass (bitmap pixels) and a late `drawImageOverlaysHandles` pass (dashed bbox + corner handles), so walls, windows, pillars, restricted markers, the highlight wash, and zone labels all draw on top of the image while selection handles remain visible above the design geometry. See [patch-notes-0.036-image-z-order-and-opacity.md](patch-notes/patch-notes-0.036-image-z-order-and-opacity.md) for the new draw pipeline.
- **Per-layer opacity slider added** to each image-layer row in the construction sidebar — a small 44×10 px range input between the file name and the `+`/`×` buttons drives `o.opacity` (0..1, clamped) and repaints on input. See [patch-notes-0.036-image-z-order-and-opacity.md](patch-notes/patch-notes-0.036-image-z-order-and-opacity.md) for DOM, event wiring, and persistence details.
- **`opacity` persisted across save / load / undo** — new overlays seed at `0.70` (pre-0.036 baseline); the field rides through `captureSnapshot`/`buildStudyPayload` and rehydrates with the same fallback so older saves load cleanly.
- **Erase moved to Implements slot 02** — palette order is now Wall (01), Erase (02), Elevated (03), Pillar (04), Jump Pad (05). Tool `data-tool`/`id` bindings unchanged.
- Footer/options-modal version bumped `0.035` → `0.036`.

---

## v0.035 — 13 May 2026

### Design Palette Empty-Space Deselect (Image Overlays)

- Clicking the open/empty area of the construction left sidebar (`#palette-terrain`) now clears the active image overlay selection — refreshes the layer-list visuals and the canvas so handles/bounding box disappear. Clicks on tool buttons, the Highlight Overlay toggle, the Add Image button, and the image-layer rows themselves are excluded so existing controls keep their behaviour.
- Mirrors the v0.034 sim-palette hero deselect behaviour for the design mode's image-overlay layer system.
- Footer/options-modal version bumped `0.034` → `0.035`.

---

## v0.034 — 13 May 2026

### Sim Sidebar Empty-Space Deselect

- Clicking the open/empty area of the simulation left sidebar (`#sim-palette`) now clears the active hero selection — closes the hero popout, closes the edit panel, and refreshes the team list visuals. Clicks on hero rows, the Add Hero button, the Place-on A/B toggle, the roster popover, and other interactive controls inside the palette are excluded so they keep their existing behaviour.
- Prevents the Place-on team toggle from silently re-teaming a previously-selected hero when the user only meant to set the default team for the next placement.
- Footer/options-modal version bumped `0.033` → `0.034`.

---

## v0.033 — 13 May 2026

### Image Overlay Selection & Button Behaviour

- **Add Image button auto-hides once a layer exists** — `renderImageLayersList` now sets `display:none` on `#img-layer-add-btn` whenever `state.imageOverlays.length > 0`; the per-row `+` button takes over as the entry point for subsequent images. The button reappears when all image layers are deleted.
- **Canvas click no longer selects or deselects image overlays** — the selection-by-canvas-click and deselection-by-empty-click blocks have been removed from the `sceneCanvas` mousedown handler; image overlays can only be selected via their sidebar row. Drag and resize interactions are unaffected once a layer is already selected via the sidebar.

---

## v0.032 — 13 May 2026

### Stepped Falloff Rings & Artificial-80m Smooth Fade

- **Falloff overlay-tinting bug repaired** — heroes with primary falloff used to draw their SOI with a hard-coded gradient hue (desaturated paper neutral, from v0.030) that ignored the Team and Role overlay states. Toggling Team or Role no longer left those heroes paper-coloured: the SOI now derives its base hue from the overlay every frame, so a Team A falloff hero reads blue, a Duelist falloff hero reads vermillion, and so on. See [patch-notes-0.032-falloff-rings.md](patch-notes/patch-notes-0.032-falloff-rings.md) for the full pipeline.
- **Stepped-ring system replaces the v0.030 gradient** — the smooth radial gradient between `falloffStart` and `falloffEnd` is gone. In its place, the renderer draws one discrete shaded ring per 5 % of damage lost across the falloff window. Each ring is darkened from the bright-standard aura colour by a fixed `FALLOFF_DARKEN_PER_5PCT = 0.05` step (5 % closer to black per 5 % damage lost), so the per-step darkening is identical between heroes regardless of total ring count. Adam Warlock (40 % loss) gets 8 rings; Phoenix (25 % loss) gets 5; Scarlet Witch (10 % loss) gets 2; Black Widow / Moon Knight / Magik (50 % loss) get 10. The full per-hero table lives in [patch-notes-0.032-falloff-rings.md](patch-notes/patch-notes-0.032-falloff-rings.md).
- **Single-gradient implementation, no overdraw** — rings are baked into one `createRadialGradient` call with paired `addColorStop` entries at nearly-identical fractions (the inner stop carries a `+0.00001` epsilon) to force hard transitions. This produces clean step boundaries without the alpha-overdraw artefacts that layered semi-transparent disks would suffer, and the whole figure is filled in one `ctx.fill()` against the collision-clipped polygon path so walls cut the rings exactly as they cut every other SOI shape.
- **Floor-shade tail** — for heroes whose `maxRange` exceeds `falloffEnd` (every falloff hero except Magik and Scarlet Witch), the region from `falloffEnd` to `maxRange` fills with the same shade as the outermost ring — visually communicating "damage no longer degrades past this distance; it stays at the floor". The outline at the polygon edge is stroked at this floor shade.
- **`primaryFalloffInfo` returns `lossPct`** — the helper now parses `falloffMinDmg` (e.g. `'60%'` → 60) and adds `lossPct: 100 − minDmg` to its return descriptor. The renderer divides this by `FALLOFF_STEP_PCT = 5` and rounds to derive the ring count.
- **Artificial-80m heroes get a smooth bright→invisible fade** — heroes whose primary has no falloff window but whose only published range is 80 m (Deadpool Strategist, Hawkeye, Mantis, Namor, Peni Parker, Rocket Raccoon, Squirrel Girl, Loki — flagged via a new `isArtificialEightyMeter(h)` helper) now render a continuous radial gradient from the bright-standard aura colour at the centre to fully transparent at 80 m. No rings, no outline — the visual is intended to dissolve at the rim, signalling that the precise range of the underlying AOE/sphere/no-range attack is undefined.
- **`isArtificialEightyMeter(h)` helper added** — returns `true` when the primary has no `falloffStart`/`falloffEnd` and its `maxRange` or `range` parses to ~80 m. Drives the smooth-fade render path.
- **`desaturateColor` retained but unused** — the v0.030 hue-stripping helper is no longer called by `drawSingleThreat`. The function itself is kept in the file with a comment noting its deprecation in case future work needs a luminance-to-paper-ramp mapping.
- **Aura base-colour and bright-standard alpha consolidated** — the same `(auraBase, auraFillAlpha, auraStrokeAlpha)` triple is now computed once at the top of the SOI render block and re-used by all three render paths (stepped rings, smooth fade, flat). The flat fallback branch produces the identical visual it produced in v0.031 (same Team A/B RGB constants, same role-colour table, same neutral fallback).
- Footer/options-modal version bumped `0.031` → `0.032`.

---

## v0.031 — 13 May 2026

### Image Overlay Layer System

- **Image overlays added to the Design canvas** — a new "Image Overlay" system allows any number of transparent reference images (PNG, JPG, WEBP, etc.) to be placed on the design canvas. Images are visible only in Design mode and are never rendered in Simulation. See [patch-notes-0.031-image-overlay-system.md](patch-notes/patch-notes-0.031-image-overlay-system.md) for the full system description.
- **"Add Image" button in the Layers section** — the Terrain palette's Layers section now contains a `+ Add Image` button with a `PNG · JPG · WEBP` hint line beneath it. Clicking it opens a native file-picker restricted to image types; the chosen file is read as a data URL and a new overlay entry is created centred in the current viewport at a default width of 20 base cells with a proportionally scaled height.
- **Layer rows in the sidebar** — each image overlay gets its own row in the palette below the Add Image button. Each row has: a `◉`/`○` visibility toggle on the left; the file name as a label; a `+` button (hover-revealed) to add another image; a `×` button (hover-revealed, turns vermillion) to delete the layer. The active (selected) row shows the vermillion left-bar indicator consistent with the zone-row design.
- **Overlay selection and manipulation** — clicking a layer row selects it (`state.selectedImageOverlayId`). Only the selected overlay shows its interaction handles and can be manipulated; unselected overlays are purely visual. Clicking empty canvas space deselects the active overlay.
- **Drag to reposition** — when an overlay is selected, hovering over its body changes the cursor to `move`. Pressing and dragging translates the overlay in world-space (base-cell units) so it pans and zooms in lock-step with all design geometry.
- **Corner handles to resize** — four vermillion squares (10 × 10 px) are drawn at the overlay's corners when selected. Dragging a corner resizes the overlay while keeping the opposite corner fixed: NW drag keeps SE fixed, NE keeps SW fixed, SW keeps NE fixed, SE keeps NW fixed. Size is clamped to a minimum of 1 base cell in each dimension.
- **Transparent rendering** — overlays are drawn at 70 % opacity with `ctx.globalAlpha = 0.70`, making the design grid and terrain geometry readable beneath the reference image. A dashed bounding box and a centre crosshair are drawn on top when the overlay is selected.
- **Layers count badge** — the `Layers` heading badge (`id="layers-count"`) dynamically reflects 1 (Highlight) + the number of image overlays via `syncLayersCount()`.
- **Save / load support** — `buildStudyPayload` serialises each overlay's layout data (`id`, `name`, `visible`, `dataUrl`, `wx`, `wy`, `ww`, `wh`) into `design.imageOverlays`. `hydrateStudyPayload` restores them, rebuilding `HTMLImageElement` objects from the stored data URLs. `state.nextImageOverlayId` is also persisted so IDs never collide across save/load cycles.
- **Undo / redo support** — `captureSnapshot` snapshots the overlay array (without the non-serialisable `img` elements); `restoreSnapshot` reconstructs `img` objects from the stored `dataUrl` values and calls `renderImageLayersList()` to sync the sidebar.
- **No Simulation bleed** — the `drawImageOverlays` call in `drawScene` is gated on `!isSimMode`. The Simulation canvas never receives the overlay draw calls.
- Footer/options-modal version bumped `0.030` → `0.031`.

---

## v0.030 — 13 May 2026

### Falloff Fixes, Middle-Click Pan, Ranges Toggle, Literal Space Perimeter

- **Falloff gradient hue removed** — `drawSingleThreat` no longer renders the primary-falloff gradient in the hero's authored colour. A new `desaturateColor(hex)` helper maps the hero colour's perceived luminance onto the design-system warm paper ramp (`--paper-ghost #4a463e` → `--paper #e8e2d4`), so the gradient reads as range-zone information rather than team identity. The `innerColor` is now `desaturateColor(heroColor)` and `outerColor` is `darkenColor(innerColor, 0.45)`.
- **Falloff reference rings respect wall collision** — the two thin rings drawn at `falloffStart` and `falloffEnd` distances were previously full arcs that ignored wall geometry. The falloff branch now opens an inner `ctx.save()`, rebuilds the collision-clipped polygon path, calls `ctx.clip()`, draws the rings (which are then masked to the polygon interior), and calls `ctx.restore()` before drawing the outer polygon outline. Rings now terminate at the same wall boundaries as the gradient fill.
- **Middle-click drag pans the simulation board** — a `e.button === 1` branch was added to `simCanvas.addEventListener('mousedown', …)` above the existing `button !== 0` guard. Pressing the scroll wheel starts a `kind: 'pan'` drag tagged with `fromMiddleClick: true`; the existing mousemove pan handler drives the offset as usual. On mouseup the `fromMiddleClick` flag prevents Camera mode's `grab` cursor from applying when it wasn't active. A companion `auxclick` listener with `e.preventDefault()` suppresses the browser's autoscroll anchor icon.
- **Ranges layer toggle added to Simulation bottom bar** — a new `sim-tool-btn active` button labeled **Ranges** (`id="sim-tool-ranges"`) was added to `sim-statusbar-mid-layers`. State: `state.showRanges = true` (default ON). Clicking the button calls `setSimTool('ranges')` which flips `state.showRanges`. In `drawSingleThreat`, the SOI polygon render block is gated on `state.showRanges !== false` and the outer dashed falloff ring is gated identically — toggling Ranges off removes all range circles while keeping hero body dots visible. `refreshSimToolButtons` syncs the `active` class.
- **Literal space mode redesigned — union perimeter only** — `renderLiteralSpace` was rebuilt. Instead of drawing individual circle outlines, it now computes the true outer perimeter of the merged SOI union using an inflate-deflate technique on two offscreen canvases: `oc1` (filled union at 11 % alpha for the territory wash) and `oc2` (each circle inflated by 2 px, then `destination-out` at the original radius to remove all interior — leaving only the border-ring pixels of the outer perimeter, blitted at 55 % alpha). Where circles overlap, their shared internal boundary disappears from `oc2`, producing a single clean outline around the team's combined footprint. See [patch-notes-0.030-sim-improvements.md](patch-notes/patch-notes-0.030-sim-improvements.md) for the inflate-deflate algorithm detail.
- Footer/options-modal version bumped `0.029` → `0.030`.

---

## v0.029 — 13 May 2026

### Per-Ability Collision Toggles

- **Each ability now has its own independent collision toggle** — the shared `t.collision` flag that previously linked every ability's toggle to one another has been replaced by `t.abilityCollision`, an object mapping each ability key (`'primary'`, `'secondary'`, `'0'`, `'1'`, etc.) to its own boolean. Toggling collision on one ability no longer affects any other ability on the same hero.
- **`buildAbilityCollisionMap(h, defaultCollision)`** — new helper that constructs the per-ability map from hero data at placement time. If an ability object in `heroes.js` carries `collisionDefault: false`, that ability's slot is seeded `false` regardless of the entity default; all other abilities inherit `state.simCollisionDefault` (the placement-time default).
- **`effectiveCollision(t)`** — new helper that returns the collision state for whichever ability is currently selected on a threat (`t.abilityCollision[t.selectedAbility]`). Falls back to `t.collision` for ghost threats and legacy entities that pre-date this patch, then to `true`. Used by `buildInfluencePolygon`, `buildFocusWedge`, the focus-direction axis draw, `refreshSimEditPanel`, `seCollision`, and the `data-collision-type` palette handler everywhere `t.collision` was read before.
- **`syncPopoutCollisionToggles(t)`** — signature changed from `(isOn: boolean)` to `(t: entity)`. Now updates each `.ability-collision-toggle` button independently by reading its `data-collision-key` attribute against `t.abilityCollision`, so each button reflects its own ability's state rather than a shared flag.
- **`data-collision-key` attribute added to each toggle button** — during `renderHeroPopout`, each ability's collision toggle button now carries `data-collision-key="<abilityKey>"` so `syncPopoutCollisionToggles` and click handlers can address them individually.
- **Collision toggle click handler decoupled** — the per-ability click handler inside `renderHeroPopout` now writes only to `t.abilityCollision[abilityKey]`. It syncs `seCollision` and the palette button only when the toggled ability is the currently selected one, so the edit panel and palette always reflect the active ability's state.
- **`seCollision` and `data-collision-type` handlers updated** — both now write to `t.abilityCollision[t.selectedAbility]` (via `effectiveCollision`) and call `syncPopoutCollisionToggles(t)` instead of the old scalar version.
- **`selectAbilityForThreat` now syncs seCollision and palette** — when the user switches to a different ability in the popout, `seCollision` and the palette collision button immediately update to reflect that ability's own collision state.
- **`backfillHeroFields` initialises `abilityCollision` for legacy saves** — if a loaded threat lacks `abilityCollision`, it is rebuilt from the hero's authored `collisionDefault` fields (via `buildAbilityCollisionMap`) using the legacy `t.collision` value as the fallback default. This ensures old saves open correctly.
- **Adam Warlock — Soul Bond and Karmic Revival default to collision off** — `collisionDefault: false` added to both ability objects in `heroes.js`. New Adam Warlock placements start with those two abilities' collision toggles in the off position; `Quantum Magic` (primary) and `Avatar Life Stream` remain at the entity default (on).
- **`collisionDefault` added to `skipKeys`** — the new hero-data field is excluded from the rendered data-row list in the ability expand panel so it never appears as a visible stat row.
- Footer/options-modal version bumped `0.028` → `0.029`.

---

## v0.028 — 13 May 2026

### Space Visualization Layer

- **Space layer added to bottom bar** — a new `sim-tool-btn` labeled **Space** (`id="sim-tool-space-overlay"`) sits in `sim-statusbar-mid-layers` alongside Focus, Team, and Role. Clicking it toggles `state.spaceOverlay`. The layer is independent of all other overlays and renders beneath individual hero aura circles (called from `drawScene` before `renderThreats`). Team colours match the Team overlay exactly: Team A blue `(74, 128, 212)`, Team B amber `(200, 170, 58)`.
- **Space mode subcategory tag** — a `.space-mode-tag` button (`id="sim-space-mode"`) sits inline to the right of the Space button. It displays the current mode (Classic / Average / Literal) and cycles through all three on each click. The tag gains class `layer-on` when the overlay is active, brightening the label text. Styled in JetBrains Mono 9px with a left hairline border separator.
- **Classic mode** — `renderClassicSpace`: heroes are first clustered via `spaceConnectedComponents` (40 m proximity threshold, BFS). Each cluster with 3+ members gets a **convex hull** filled at 10% alpha and stroked at 50% alpha. 2-member clusters get a connecting line; 1-member clusters get a small dashed ring. A 3 px dot marks every hero position. See [patch-notes-0.028-space-layer.md](patch-notes/patch-notes-0.028-space-layer.md) for the full algorithm.
- **Average mode** — `renderAverageSpace`: computes each team's centroid, finds the midpoint of the connecting segment, then draws a **perpendicular bisector** through that midpoint as the territorial border. Each canvas half is flood-filled with the corresponding team colour at 8% alpha. The dividing line is a dashed hairline; centroid positions are marked with small dashed rings. See [patch-notes-0.028-space-layer.md](patch-notes/patch-notes-0.028-space-layer.md).
- **Literal mode** — `renderLiteralSpace`: renders the **union of all SOI circles** per team. Each team writes its heroes' influence circles to an offscreen canvas (solid fill, same colour), then blits that canvas to the main canvas at 11% alpha — producing a seam-free merged fill. Individual circle outlines are drawn on the main canvas at 40% alpha. See [patch-notes-0.028-space-layer.md](patch-notes/patch-notes-0.028-space-layer.md).
- **Helpers added** — `convexHullPoints(pts)` (Graham scan), `spaceConnectedComponents(members, maxDistM)` (BFS clustering), `refreshSpaceModeTag()` (syncs label and `layer-on` class).
- Footer/options-modal version bumped `0.027` → `0.028`.

---

## v0.027 — 13 May 2026

### Crit Indicator Symbol & Collision Toggle Relocation

- **Crit symbol `★` added to ability headers** — any `primary`, `secondary`, or ability entry in `heroes.js` that carries `crit: true` now renders a small `★` glyph (`.ability-crit-mark`) inline after the ability name in the hero popout's ability list. The glyph is styled in `--stamp-fade` at 9px JetBrains Mono so it reads as a quiet but clearly intentional mark rather than decoration. The `crit` key was added to the popout's `skipKeys` set, so the raw `crit: true / false` boolean no longer appears as a data row in the expanded body — the symbol is the sole indicator.
- **Collision toggle relocated from hero-level to per-ability expand panel** — the `#hp-collision` button and its `.hp-collision-row` wrapper have been removed from the hero popout's static HTML. A collision toggle row (`.ability-collision-row`) is now injected at the bottom of every ability's `.ability-item-body` during `renderHeroPopout`. Because the collision toggle is always present, `hasBody` is now unconditionally `true` — every ability has an expand button, regardless of whether it also has data rows or a description. The collision row is styled using the existing `.adr-key` label treatment with a `mini-toggle` button, separated from data rows by a hairline `--rule` top border.
- **`syncPopoutCollisionToggles(isOn)` helper added** — a new function that queries all `.ability-collision-toggle` buttons inside `#ability-list` and syncs their `on` class to the given state. This ensures that toggling collision from *any* of the expanded ability panels, from the Edit Details panel (`#se-collision`), or from the palette `[data-collision-type]` handler keeps all visible toggles in sync without requiring a full popout re-render. All three toggle paths (`seCollision`, `data-collision-type` handler, and the per-ability click handler inside `renderHeroPopout`) now call `syncPopoutCollisionToggles` after updating `t.collision`.
- **`hpCollision` binding removed** — the `const hpCollision = document.getElementById('hp-collision')` constant and its associated `if (hpCollision) { ... }` event-listener block were deleted. The element no longer exists in the DOM.
- Footer/options-modal version bumped `0.026` → `0.027`.

---

## v0.026 — 13 May 2026

### Roster Range Resolution Pass

- **Storm gains a primary** — `Wind Blade`: straight-trajectory projectile, 55 dmg/round, 2 rps, 12 ammo, falloff window 15→30 m at 60 % floor, `maxRange: '80m'`. Storm placements now render the primary-falloff gradient automatically.
- **Wolverine gains a primary** — `Savage Claw`: melee, 3.5 m reach, 15 dmg/strike base + a percentage-damage rider (`1.5% of target Max HP + 0.057% per Rage point`). No falloff, no gradient — just a small SOI matching the claw reach.
- **Captain America — two-mode primary + new ability** — `Sentinel Strike` split into `primary` (Melee, 4 m) and `secondary` (Shield Throw, 25 m with 4 ricochets, 60 m/s projectile). The hero popout's existing radio selector swaps between the two modes and the SOI updates to match. A new ability — `Vibranium Energy Saw` (E) — was added: single-cast projectile, 80 m/s, 25 m max, 3 ricochets, dmg 70 with a 20 % per-ricochet reduction, 6 s cooldown.
- **Spider-Man — two-mode primary** — `Spider-Power` split into `primary` (Punches, 3 m, 25 dmg) and `secondary` (Flying Kick, 4 m, 40 dmg). Same swap mechanic as Captain America. The "after 2 punches → flying kick" gameplay flow is preserved as a `special` note inside the primary.
- **Loki — new ability + range refile** — added `Doppelganger` (E): Targeted, 30 m, 2 charges @ 12 s each. The primary `Mystical Missile` was refiled — `maxRange: '80m'` is now its sole effective range, and the in-game 3 m-sphere AOE plus the 0.5–2.5 m sub-falloff are preserved in a new `dataOnly: {}` archival sub-object (see [patch-notes-0.026-range-resolution.md](patch-notes/patch-notes-0.026-range-resolution.md)).
- **Open-question heroes resolved** — Deadpool (Strategist), Hawkeye, Mantis, and Namor each gained `range: '80m'` as their only published range (per user "no range → 80 m" rule). Rocket Raccoon and Peni Parker received `maxRange: '80m'` and had their on-impact sphere data moved into `dataOnly`. Squirrel Girl received the same treatment, with her 0–3 m internal-explosion falloff also relocated into `dataOnly` so the gradient renderer ignores it. Magneto received `maxRange: '25m'` with no falloff (the on-impact 1→3 m sphere expansion was moved into `dataOnly`). Magik gained `maxRange: '6.5m'` matching her falloffEnd — the gradient now terminates at the sword's reach instead of running out to 80 m. Scarlet Witch gained `maxRange: '20m'` matching her falloffEnd, for the same reason. Winter Soldier received the standard `maxRange: '80m'` and is rendered as a normal ranged-with-falloff hero; the on-impact cone field stays as `rangeField` / `dmgField` data. White Fox gained an explicit `range: '35m'` so the renderer reads the direct-fire range rather than walking the key list and risking the bounce range.
- **`dataOnly` archival sub-object — new schema convention** — primary attacks may now publish a nested `dataOnly: {}` containing fields the renderer intentionally ignores. `renderHeroPopout` adds `'dataOnly'` to its `skipKeys` set so the sub-object never renders as a literal `[object Object]` row. This is the canonical way to preserve in-game data that doesn't fit the visualiser's linear range model. See [patch-notes-0.026-range-resolution.md](patch-notes/patch-notes-0.026-range-resolution.md) for the full convention spec and the per-hero rationale table.
- **`variable_naming_system.md` updated** — three new sections: the **two-mode primary** pattern (primary + secondary) is documented alongside the older inline-suffix pattern; the **`dataOnly` archival sub-object** is documented as a first-class convention with usage guidance; the **falloff invariants** section gained a clause covering the maxRange-anchored-to-falloffEnd case used by Magik / Scarlet Witch. The abilities table gained an `ABILITY_#_KEY` row to document the new `key` field (used by Vibranium Energy Saw and Doppelganger).
- **No renderer changes were needed** — every behaviour above falls out of the v0.025 system. `extractFirstRangeMFromObj` already prefers `maxRange` over `range`, `primaryFalloffInfo` already reads `maxRange` and treats `falloffEnd <= maxRange` correctly (Magik/Scarlet Witch get the collapsed-tail render automatically), and the popout/ability-selector already swaps SOI between primary / secondary / abilities. The only code change was adding `'dataOnly'` to `skipKeys` in `renderHeroPopout`.
- Footer/options-modal version bumped `0.025` → `0.026`.

---

## v0.025 — 13 May 2026

### Roles Replace Classes; Primary-Falloff Gradient System

- **"Class" terminology purged** — the runtime no longer uses the word *class* (or its legacy values *tank* / *support* / *damage*) anywhere in entity state, the edit panel, the team sidebar, the Add-Hero dropdown, the hero popout, or the canvas Role overlay. The canonical roles are exactly three: **Vanguard**, **Duelist**, **Strategist**. New helpers `normalizeRoleString(raw)` and `heroRoleOf(h)` (in `index.html` near the SIM hero helpers block) canonicalise any input — `'tank' → 'Vanguard'`, `'support' → 'Strategist'`, `'damage' → 'Duelist'` — so legacy save files load without crashing and any future `class:` authored in heroes.js is silently upgraded. Entity field renamed `heroClass → heroRole`; `backfillHeroFields(t)` migrates old saves by reading `t.heroRole || t.heroClass || t.class || t.role` and writing the canonical role back, then deleting the legacy keys.
- **Hero edit menu cleaned** — the right-side Edit panel lost its Body Colour row, its Class text field, and its Type text field. The panel header's "kind" label now reads the hero's role (`VANGUARD` / `DUELIST` / `STRATEGIST`) instead of an editable type string. The role/playstyle/type/HP stats remain visible — but now exclusively in the hero popout, where they're read-only from `heroes.js`. The popout stats grid is now ordered Role → Playstyle → Type → HP (was HP → Role → Playstyle → Type) and renders array-valued playstyle/type fields by joining with `, `.
- **Base circle locked to authored hero colour** — `drawSingleThreat` resolves the body fill from `heroLookup(t.heroId).color`, not the per-instance `t.color`. Even when Team or Role overlay shades the outer aura, the central 2 m core stays the hero's canonical colour. The per-entity colour-picker that previously let users override this is gone; `t.color` is still read as a fallback for the dashed falloff ring so save-file compatibility is preserved.
- **Primary-falloff gradient render** — when a hero's primary publishes `falloffStart`, `falloffEnd`, and (by new convention) `maxRange: '80m'`, the SOI is drawn as a screen-space radial gradient: solid hero-colour inside `falloffStart`, transitioning to a 45%-darkened shade between `falloffStart` and `falloffEnd`, then clamped to the darker shade out to `maxRange`. Two thin reference rings mark the `falloffStart` and `falloffEnd` boundaries; the outer outline traces the collision-clipped polygon so walls still cut the aura. The gradient is only rendered while the threat's `selectedAbility` is `'primary'` — picking an ability in the popout reverts to the flat Team/Role/neutral aura that ability uses. See [patch-notes-0.025-falloff-gradient.md](patch-notes/patch-notes-0.025-falloff-gradient.md) for the full system description.
- **`extractFirstRangeMFromObj` now prefers `maxRange`** — the helper that drives `influenceM` at placement time and on ability swap now reads `maxRange` first, then `range`, then any `*Range` key, then `falloffStart`. This means any hero whose primary has falloff automatically reports an 80 m sphere of influence on placement, matching the new gradient envelope.
- **Heroes.js falloff invariant** — sixteen heroes whose primary attack has falloff received `maxRange: '80m'` inserted ahead of `falloffStart` (Adam Warlock, Black Widow, Deadpool Vanguard, Deadpool Duelist, Doctor Strange, Elsa Bloodstone, Hela, Human Torch, Jeff the Shark, Luna Snow, Moon Knight, Phoenix, Psylocke, Star-Lord, The Punisher, Ultron). New canonical-field rule documented in `variable_naming_system.md`: *any* primary with `falloffStart` + `falloffEnd` must also publish `maxRange: '80m'`. Seventeen further heroes have primaries with ranges that don't fit the canonical pattern (missing range, multiple range fields, falloff on melee, AOE-only impacts, or no primary at all) — those were left unmodified and are flagged in the implementation questions at the end of the v0.025 review.
- **`variable_naming_system.md` updated** — the conditional-fields table for primaries gained a `PRIMARY_MAX_RANGE` row, the *Naming decisions* list gained a `MAX_RANGE` rationale, and a new *Falloff invariants* section documents the three-key rule (`falloffStart`, `falloffEnd`, `maxRange: '80m'`) the visualiser depends on. The ROLE entry was rewritten to enumerate the three canonical roles and note the legacy-mapping behaviour.
- **`heroLookup` (and downstream renderers) re-read every frame** — `drawSingleThreat` calls `heroLookup(t.heroId)` once at the top and reuses the result for HP, body colour, and falloff lookup. This means future edits to `heroes.js` propagate to the canvas without needing to re-place entities.
- Helpers added: `normalizeRoleString`, `heroRoleOf`, `primaryFalloffInfo`, `darkenColor`. Helpers removed (effectively): the per-entity body-colour input pipeline (`seColor`, `seColorVal` set to `null` stubs; `seClass`, `seType` likewise; the three `input` listeners that wrote to `t.heroClass` / `t.heroType` / `t.color` were deleted).
- Footer/options-modal version bumped `0.024` → `0.025`.

### Open Questions for Next Patch

A list of heroes whose primary range/falloff didn't fit the standard pattern is filed in [patch-notes-0.025-falloff-gradient.md](patch-notes/patch-notes-0.025-falloff-gradient.md) under "Open Questions". Each entry names the hero, the primary, and what's ambiguous about it. They were intentionally left unchanged in this patch.

---

## v0.024 — 13 May 2026

### Zones Adopt the Fine-Cell Lattice
- The design-highlighter zone layer now stores every assigned tile in the same canonical 1.25 m fine-cell lattice that terrain tiles adopted in v0.023. Keys are `"fx,fy"` integer fine indices in `state.zoneAssignments`; a 5 m brush writes a 4×4 fine-cell block, a 2.5 m brush a 2×2 block, a 1.25 m brush a single fine cell, a 10 m brush an 8×8 block. Zone tiles painted at any mix of scales now combine into a single cluster — one outline, one label — because adjacency is just "shares a fine-cell edge". See [patch-notes-0.024-zone-fine-cell-lattice.md](patch-notes/patch-notes-0.024-zone-fine-cell-lattice.md) for the full system description.
- `paintZoneAt` and `eraseZoneAt` collapsed from two-branch (`size < 1` vs full-cell) to a single fine-cell rectangle op via the shared `baseRectToFine` helper. The legacy three-part `"bx,by,sz"` sub-cell key format is gone from new writes.
- `renderZones` replaced its sub-cell-vs-full-cell split with a single code path: bucket every assignment by zone id, BFS each bucket over fine-cell 4-neighbours, then paint each cluster (each fine cell drawn with a 0.3 px overlap so adjacent cells fuse without sub-pixel seams) and stroke only its outer edges.
- `renderZoneLabels` updated to interpret cluster coordinates as fine cells: the "displayed-cell" bucket size becomes `state.groupSize * FINE_PER_BASE`, the centroid uses `fcp = bp * FINE_CELL_F` for pixel mapping, and the font-size driver multiplies the cluster's fine-cell extent by `fcp`. Sub-cell clusters now receive zone labels — previously they were invisible to the label pass because the label cache only held full-cell clusters.
- Backward compatibility: saved files now carry `zoneAssignmentsVersion: 2` on the design payload and each per-floor record. `migrateZoneAssignmentsIfNeeded(map, version)` passes through already-v2 maps and rewrites legacy `"bx,by"` / `"bx,by,sz"` keys into fine-cell rectangles on load. Called from `hydrateStudyPayload` top-level and per-floor; `restoreSnapshot` skips migration since undo/redo snapshots are already live v2.
- Added zone-side helpers: `ZONE_ASSIGNMENTS_VERSION`, `migrateLegacyZoneAssignments`, `migrateZoneAssignmentsIfNeeded`. Helpers live next to the obstacle equivalents and share `baseRectToFine`, `FINE_PER_BASE`, and `FINE_CELL_F`.
- Footer/options-modal version bumped `0.023` → `0.024`.

---

## v0.023 — 13 May 2026

### Unified Terrain Tile System
- All three terrain tile variants (Elevated, Stairs, Restricted) are now alternates of a single palette tool. Right-click the slot or press key `2` to cycle through them; the standalone Stairs button is gone. `TOOL_PAIR_GROUPS` now defines `['elevated', 'stairs', 'restricted']` as one group, and `TOOL_PAIRS[t].pair` rotates cyclically through the group instead of binary-flipping. Palette slot 02 (`tool-btn-elevated`) is the shared anchor.
- Palette renumbered: 01 Wall, 02 Terrain, 03 Pillar, 04 Erase, 05 Jump Pad; heading count `07` → `06`. Direct-key map updated: `1=Wall`, `3=Elevated`, `4=Pillar`, `5=Erase`, `6=Jump Pad` (Stairs dedicated key removed; `2` still cycles variants).
- Replaced the two-format obstacle storage ("bx,by" full-cell + "bx,by,sz" sub-cell) with a single canonical **fine-cell lattice** keyed `"fx,fy"`, 1.25 m per cell. Every painted tile of every scale becomes an integer rectangle of fine cells (5 m → 4×4, 2.5 m → 2×2, 10 m → 8×8, etc.), so the BFS cluster builder treats adjacency uniformly across scales — tiles painted at different scales now combine into one cluster, share one outline, one pattern, and one icon. See [patch-notes-0.023-fine-cell-tile-lattice.md](patch-notes/patch-notes-0.023-fine-cell-tile-lattice.md) for the full system description.
- Pattern density (line spacing + stroke weight) is now derived from the cluster's extent in **metres**, not pixels — driven by the shared helper `clusterPatternMetrics(size)`. Spacing is clamped to `[1.0 m, 6.5 m]` and grows with √(area in fine cells), so larger fields show fewer, thicker lines and small tiles stay legible. Zoom no longer alters relative pattern density.
- Added shared cluster geometry helpers used by every terrain renderer: `clusterPixelBounds`, `clipToCluster`, and `traceClusterOutline`. Base fills paint each fine cell with a 0.3 px overlap so adjacent fine cells fuse seamlessly under fractional zoom, and the cluster clip mask carries the same overlap.
- Backward compatibility: saved files now carry an `obstaclesVersion: 2` flag on the design payload and each per-floor record. `migrateObstaclesIfNeeded(map, version)` passes through already-v2 maps and only rewrites legacy "bx,by" / "bx,by,sz" keys (called from `hydrateStudyPayload`, top-level + per-floor). `restoreSnapshot` skips migration entirely since undo/redo snapshots are always live v2 state. New placements via `placeObstacle` always write the new format directly.
- `circleHitsRestricted` now iterates fine cells inside the circle's AABB and checks against 1.25 m squares instead of base cells — placement-collision rules still work at every scale.
- Hover preview for the three terrain variants is now a single branch that uses `clusterPatternMetrics` against the would-be single-tile fine-cell count, so the preview density already matches what a placed tile will look like in isolation.
- `parseObstacleKey` and `isSubCellKey` were kept as compatibility shims — `isSubCellKey` always returns `false` now (every stored key is the same shape), and `parseObstacleKey` returns `{ bx, by, sz: 0.25, fx, fy }` for new-format keys so any external caller still compiles.
- Footer/options-modal version bumped `0.022` → `0.023`.

---

## v0.022 — 13 May 2026

### Options Modal Metadata System
- Created two new metadata variables: `Filed` (set to `'12 May 2026'`) and `Compiled` (automatically generated from the current date using `new Date()` and month name lookup). These are now the single source of truth for the options modal's Filed and Compiled dates.
- Updated the options modal's footer Build label from `v<BUILD_VERSION>` to `v<real_version>`, displaying the actual app version (currently `v0.022`) instead of the system version.
- Updated the options modal metadata section (lines marked `<b>Filed</b>` and `<b>Compiled</b>`) to use `<span>` elements (`#filed-display` and `#compiled-display`) that are dynamically populated by the INIT section. Dates are no longer hardcoded.
- Removed one red stamp-square from the front page header's `ident-right` section; the header now displays a single stamp-square followed by the build date.

---

## v0.021 — 13 May 2026

### Front Page Header Restructure
- Added `BUILD_DATE` JS constant (`'13 May 2026'`) near the top of the script block as the single source of truth for the build date. The INIT section stamps this value into a `#build-date-label` span in the masthead's `ident-right` as `"Build 13 May 2026"`, displayed in JetBrains Mono alongside the two vermillion stamp-squares.
- Removed the `version-corner` fixed-position element (which previously showed `Build / S-8.1` in the upper-right) along with its CSS (`.version-corner`, `.version-corner .vc-label`). The build date is now part of the masthead header row instead.
- Added `"S - 8 . 0"` as a literal text string (no variable) directly inside `ident-left`, inline after the `<b>Bureau of Strategic Systems</b>` element. Styled with `.systems-ver` class at `color: var(--paper-ghost)` so it reads as a tertiary annotation against the header label.
- Footer version bumped from `v0.020` → `v0.021`; Filed date updated to `13 May 2026`.

---

## v0.020 — 13 May 2026

### Hero Roster Registration Fix
- Added `getRosterData()` helper that first attempts `window.rosterAlphabetised()` (defined in `heroes.js`) then falls back to sorting `window.HEROES` directly. The `renderRosterList` function now calls this helper instead of inlining the lookup, making the Add Hero dropdown resilient to cases where `heroes.js` hasn't registered on `window` yet at call time.
- Added a document-level click delegation fallback to the `roster-add` binding: if `getElementById('roster-add')` returned null at script parse time, the `handleRosterAddClick` handler is still reachable via event bubbling. Direct binding remains preferred when the element is found.

### Bottom Bar Center Split
- Redesigned the `sim-statusbar` from a 3-column grid (`auto 1fr auto`) to a **4-column grid** (`auto 1fr 1fr auto`). The former single `sim-statusbar-mid` was replaced by two columns: `sim-statusbar-mid-layers` (left-center) housing layer toggles and `sim-statusbar-mid-tools` (right-center) housing Camera and Measure. Each section carries a `.sim-mid-label` — a 9 px JetBrains Mono uppercase label in `--paper-ghost`. The columns are separated by a `1px var(--rule-strong)` border. See [patch-notes-0.020-overlay-layers.md](patch-notes/patch-notes-0.020-overlay-layers.md) for full layout spec.

### Team Overlay Layer
- Added `state.teamOverlay` (default `true`) and **Team** toggle (`id="sim-tool-team-overlay"`) in the Layers section. When active, entity aura circles render in Team A blue `(74, 128, 212)` or Team B amber `(200, 170, 58)` — identical to the prior unconditional behavior. When inactive, auras fall back to a neutral paper-dim tone `(184, 176, 160)`. Activating Team overlay clears Role overlay. See [patch-notes-0.020-overlay-layers.md](patch-notes/patch-notes-0.020-overlay-layers.md) for the rendering branch logic.

### Role Overlay Layer
- Added `state.roleOverlay` (default `false`) and **Role** toggle (`id="sim-tool-role-overlay"`) in the Layers section. When active, aura circles render in a role-coded color via `roleToAuraColor(roleStr)`: Vanguard → steel-blue `#6B7FA8`, Duelist → vermillion `#C8492E`, Strategist → sage-teal `#6A9E8F`. Role overlay takes priority over Team overlay; the two are mutually exclusive via `setSimTool`. See [patch-notes-0.020-overlay-layers.md](patch-notes/patch-notes-0.020-overlay-layers.md) for the full system including state, rendering, toggle behavior, and color helper.

### Item Size Locking
Jumppad and healthpack items now lock their visual size to the scale level active at the moment of placement — the same approach pillars already used via `sizeBase`. Zooming or changing the map scale after placement no longer resizes already-placed items. Existing items without a stored scale fall back to the current scale for backward compatibility.

### Wall & Window Thickness Fix
Removed `scaleF` from line *thickness* in all wall and window rendering paths (`renderWalls`, `renderWindows`, `renderFloorGhost`, `drawStraightPreview`, `drawDiagonalPreview`, and hover dot previews). Thickness is now fixed at the 5 m baseline regardless of the active scale. Line *length* still tracks zoom naturally via vertex positions × base cell pixels.

### Zone Painting Scale Fix
Sub-cell zones (scale < 5 m) now paint and erase correctly. Zones at scales below the base cell use a `"bx,by,sz"` float key format and render at `sz × bp` pixel size. Full-cell zones continue to use the integer `"bx,by"` key format and cluster-render as before. `paintZoneAt`, `eraseZoneAt`, and `renderZones` were all updated to handle both formats.

### Tool Pair Restructure
In Design Terrain, `Restricted` is now the right-click alternate of `Elevated` (sharing button `02` / key `3`). `Stairs` became its own standalone palette button (`03` / key `5`). Key `5` was formerly mapped to `Restricted`; `Restricted` is now only reachable via right-click swap from `Elevated`.

### Elevated / Stairs / Restricted Cluster Rendering
All three terrain obstacle types were redesigned from per-cell rendering to connected-cluster rendering using a shared BFS helper (`buildObstacleClusters`).

- **Elevated** — grey (`#7a7570`) fill across the whole connected area, overlaid with a horizontal line pattern whose density scales with `√(cluster area)`. Exposed bottom and right edges receive a shadow gradient; top edges a light highlight. A mountain icon renders at the cluster centroid and scales with area.
- **Stairs** — dark blue-violet (`#2e3557`) fill with `↘` diagonal stripes clipped to the cluster shape. Top edges are highlighted. An upward arrow icon renders at the centroid.
- **Restricted** — semi-transparent red fill with cross-hatch (both `↘` and `↙` diagonals) clipped to cluster shape, a red cluster border, and an X icon at the centroid.

Sub-cell tiles of each type render as a simplified version of the same style (flat fill + top edge stroke) without the cluster pattern overhead.

### Hover Preview Updates
Hover previews for Elevated, Stairs, and Restricted now reflect the new visual styles — grey fill with faint horizontal lines, dark blue-violet with diagonal stripes, and semi-transparent cross-hatch respectively — rather than the old gradient/solid fills.

### Stairs Palette Mark
The Stairs tool button mark now shows the dark blue-violet (`#2e3557`) base color with a diagonal stripe overlay, matching the in-canvas rendering.

---

## v0.019 — 13 May 2026

### Scale / Zoom Decoupling
- Introduced `state.mapScaleIdx` (default `2` = 5 m), an integer index into `GRID_LEVELS` that is the single source of truth for the map's working scale. Zoom (`baseCellPx`) now controls visual magnification only — it no longer influences implement sizes, snapping step, or primary grid selection.
- `computeGroupSize()` was rewritten to derive from `state.mapScaleIdx` rather than `baseCellPx`. For scales coarser than 5 m (`f > 1`) `groupSize` = `round(f)`; for 5 m and finer `groupSize` = 1. All existing zoom-path calls to `updateGroupSize()` are retained but now have no effect on scale.
- All implement visual-size formulas that previously used `bp × state.groupSize` as their scale reference now use `bp × scaleF` where `scaleF = GRID_LEVELS[state.mapScaleIdx].f`. This applies to wall line weight and vertex caps, window line weight and dash intervals, item circle radius and stroke, floor-ghost wall/window rendering, wall/item hover dot previews, and straight/diagonal wall previews. See [patch-notes-0.019-scale-zoom-decoupling.md](patch-notes/patch-notes-0.019-scale-zoom-decoupling.md) for the full before/after formula table.
- All snapping functions now step by `scaleF` instead of a hardcoded value or `groupSize`: `vertexFromMouse`, `cellFromMouse` (with sub-cell branch for `scaleF < 1`), `pillarSnapFromMouse`, `buildFreehandPath`, `buildStraightPath`, and item placement. Wall chain edges are `scaleF` base cells long per segment; float drift is eliminated by rounding accumulated positions to 6 decimal places per step.
- Pillar footprint in `placePillar` and its hover preview uses `scaleF` as its base instead of `groupSize`, so pillar physical size tracks the active scale at placement time.
- Primary grid highlight in `drawScene` changed from auto-computed `primaryGridIndex(bp)` to `state.mapScaleIdx` — the user-chosen scale is always the brightest grid level, independent of zoom.
- Added scale selector to the construction footer: the passive `scale-badge` span was converted to a `<button>`, a `scale-popover` div was added, and `setMapScale(idx)` / `openScalePopover` / `closeScalePopover` were wired to right-click and left-click. The badge label is driven by `updateScaleDisplay()`, independent of `syncZoomUI`. `mapScaleIdx` is saved and restored in study JSON; old saves without the key default to index 2 (5 m).

---

## v0.018 — 12 May 2026

### Snap Refinement, Right-Click Tool Menu, Bottom Bar Overhaul, Grid Redesign, Scale Indicator

**Jumppad / Healthpack Snap Modes**
- `snapModeFor('jumppad')` and `snapModeFor('healthpack')` now return either `'free'` or `'fine'`, selectable from the snap popover. `free` places the item at raw world-space coordinates (no rounding at all); `fine` snaps to the 2.5 m half-cell grid (`step = 0.5` base cells). Both mousedown placement and the hover-circle preview resolve position with the same branch, so the preview always matches where the item will land.

**Right-Click Tool-Pair Context Menu (replaces M2 alt buttons)**
- Removed the `.tool-alt-btn` HTML elements that previously sat inside `.tool.has-alt` palette buttons. In their place, right-clicking any paired palette button (wall, elevated, jumppad) opens a floating `.tool-pair-menu` popover built dynamically from `TOOL_PAIRS[toolName].group`. Each option in the popover renders the tool's display name and a dot indicator; the active variant's dot is filled. Clicking an option calls `selectTool(name)` and closes the menu. The menu is dismissed by any mousedown outside it. The popover is positioned to the right of the anchor button using `getBoundingClientRect`.
- CSS classes added: `.tool-pair-menu`, `.tpm-title`, `.tpm-opt`, `.tpm-dot` (open state toggled via `.tool-pair-menu.open`).

**Bottom Bar Overhaul**
- Stripped the `zoom-strip` footer to three columns only: zoom-left (`Magnification` label + zoom-value percentage), zoom-slider-wrap ([ − ] button, range slider, [ + ] button), zoom-right (scale badge, snap indicator, coords readout).
- Removed from the footer entirely: `.lod-tag` LOD indicator, `.floor-trans-wrap` transparency slider, `.subcell-toggle` sub-cell resolution toggle. Floor transparency was relocated into the floor-selector dropdown (generated by `renderFloorDropdown` when more than one floor exists). The subcell UI toggle is gone; `state.subCellFactor` is retained in state and save/load for backward compatibility but is no longer driven by any UI control.

**Multi-Level Grid System**
- Replaced the old single-level grid draw with a multi-level system driven by the `GRID_LEVELS` array (seven levels: 1.25 m, 2.5 m, 5 m, 10 m, 20 m, 40 m, 80 m; each stores metres `m` and fraction of a base cell `f`). `primaryGridIndex(bp)` scans from finest to coarsest and returns the index of the first level whose pixel spacing (`f × bp`) is ≥ 32 px — this is the primary (brightest) grid level. At the default 100% zoom (bp = 32), the primary is the 5 m level.
- `drawScene` iterates all levels; any level whose pixel spacing falls below 10 px is skipped. Levels within ±2 of primary receive opacity from a fixed table (`−2: 0.018`, `−1: 0.032`, `0: 0.060`, `+1: 0.095`, `+2: 0.055`); levels outside that window are omitted. This produces a graceful fade: zooming in reveals 2.5 m then 1.25 m lines; zooming out promotes 10 m then 20 m lines to primary.

**Scale Indicator**
- Added a `.scale-badge` element (`#scale-indicator`) in the zoom-right section of the footer. The inner `#scale-indicator-val` span is updated by `syncZoomUI` on every zoom change via `primaryGridMeters(bp)`, displaying `"1 sq = Xm"` where X is the primary grid level's metre value at current zoom.

---

## v0.017 — 12 May 2026

### Multi-Floor Ghost, Sub-Cell Snapping, Tool Pairs, Stairs, Jump Pad / Health Pack

**Multi-Floor Ghost Rendering**
- Added `renderFloorGhost(ctx, fid, W, H, alpha)` — called in `drawScene` for every non-active floor before terrain renders. The function loads the target floor's saved state from `state.floors[fid]`, temporarily swaps the active collections (obstacles, walls, windows, items, zones), calls the existing render pipeline at reduced opacity (`ctx.globalAlpha = alpha`), then restores state. This lets the user see other floors as a translucent underlay while editing the active floor. `state.floorTransparency` (0–1, default 0.25) controls the alpha and is saved in the study payload.

**Stairs Renderer**
- Added `renderStairs(ctx, W, H)` — called in `drawScene` after `renderRestricted`. Uses the shared `buildObstacleClusters` BFS helper to group all `'stairs'` fine-cell keys into connected clusters, then renders each cluster with a dark blue-violet (`#2e3557`) base fill, `↘` diagonal stripe pattern clipped to the cluster shape, a top-edge highlight, and an upward arrow `↑` icon at the cluster centroid scaled with `√(cluster area)`. Sub-cell tiles render a simplified flat-fill version.

**Sub-Cell Obstacle Storage**
- `placeObstacle(bx, by, type, size)` and `eraseAt(bx, by, size)` updated to generate the canonical sub-cell key format (`"bx.toFixed(4),by.toFixed(4),sz.toFixed(4)"`) when `size < 1`. Keys for full-cell tiles remain `"bx,by"` integers. The `isSubCellKey` helper distinguishes the two formats so renderers and the BFS cluster builder can handle each correctly.

**Sub-Cell Snapping (cellFromMouse / vertexFromMouse)**
- `cellFromMouse` gained a sub-cell branch: when `state.subCellFactor > 1`, the step is `1 / subCellFactor` base cells and the returned `bx`/`by` are rounded to that grid. `vertexFromMouse` uses the same step for wall vertex placement. `size` in the returned object reflects the sub-cell fraction so `placeObstacle` writes the correct key format automatically.

**Tool Pairs System**
- Introduced `TOOL_PAIR_GROUPS` — an array of variant arrays (`['wall','window']`, `['elevated','stairs']`, `['jumppad','healthpack']`). From it, `TOOL_PAIRS` is built programmatically: each tool name maps to `{ pair, group, primaryBtn, nameEl }` where `pair` is the next variant (cycling for groups of 3), `primaryBtn` is the palette button id that hosts the slot, and `nameEl` is the `<span>` inside that button whose text changes to reflect the active variant.
- `selectTool(name)` was updated to look up `TOOL_PAIRS[name]`: it marks the `primaryBtn` active (not the raw `data-tool` button), sets `data-tool` on it to `name`, and sets `nameEl.textContent` to `TOOL_DISPLAY_NAME[name]`. This means the palette always shows the correct label for whatever variant is active.
- Keyboard key `2` swaps to the `.pair` of the currently active paired tool. Alt-click (`M2`) buttons on the palette buttons directly called `selectTool(pair)`.

**Jump Pad & Health Pack**
- Added `placeItem(x, y, type)` — stores `{ type, x, y, floor, scaleF }` into `state.items` keyed `"x,y,floor"`. `scaleF` is locked to `GRID_LEVELS[state.mapScaleIdx].f` at placement time so item visual size doesn't change when zoom or scale changes later.
- `renderItems` iterates `state.items`, filters to the current floor, and draws each as a circle of radius `ITEM_RADIUS_CELLS × bp × itemScaleF`: jump pads in green with a spring icon, health packs in red with a cross icon. Legacy items without `scaleF` fall back to the current scale.
- Mousedown placement branches for `'jumppad'` and `'healthpack'` call `placeItem` using a snap step of 0.5 base cells (2.5 m), matching the `'fine'` snap mode introduced in v0.018.
- Hover previews for both tools draw the item circle at the snapped position before placement.

**Save / Load Integration**
- `buildStudyPayload` serialises `state.items` (as an array of objects), `state.floorTransparency`, and `state.subCellFactor` into the design JSON. `hydrateStudyPayload` restores all three, with safe defaults for older saves that lack these keys. Per-floor save/load via `saveCurrentFloorToFloors` / `loadFloorFromFloors` also copies `items` into the floor record so each floor carries its own item set.

---

## v0.016 — 13 May 2026

### Team Sidebar, Hero Popout Panel & Ability-Driven SOI

- **Team A / B sidebar sections** — The sim palette's Roster section was stripped to just an Add Hero button and a "Place on" team toggle (A / B). Two new `sim-team-section` blocks were added below: Team Alpha and Team Bravo, each with a colored badge, live entity count, and a `sim-team-list` drop zone. `renderTeamLists()` rebuilds both lists from `state.threats` on every relevant state change, rendering draggable entity rows (color swatch + hero name). Clicking a row selects the entity and opens the hero popout; dragging a row to the opposite list fires a `drop` handler that updates `threat.team` and re-renders. See [patch-notes-0.016-team-sidebar-hero-popout.md](patch-notes/patch-notes-0.016-team-sidebar-hero-popout.md) for full system detail.

- **Hero data popout panel** — A new `.hero-popout` panel was added at `left: 232px`, sliding in alongside the palette. It opens automatically on entity placement and canvas/sidebar entity selection, and shows: role label + hero name in a styled header, a stats grid (HP, Role, Playstyle, Type), an Attacks & Abilities accordion, a Collision toggle, and Remove / Edit Details action buttons. `renderHeroPopout(t)` rebuilds the ability list from the hero's `primary`, `secondary`, and `abilities[]` in order; each entry has a radio-dot (only one checked at a time), an expand button revealing filtered data rows, and a tag chip where applicable. Closing paths include the × Close button, Escape key (checked before placement disarm), empty canvas click, entity deletion, and `simResetTransient()`. See [patch-notes-0.016-team-sidebar-hero-popout.md](patch-notes/patch-notes-0.016-team-sidebar-hero-popout.md) for full system detail.

- **Collision toggle relocated** — The per-entity collision toggle was removed from the Roster sidebar section and now lives in the hero popout (`#hp-collision`). It reads and writes `t.collision` for the currently open entity and syncs the edit panel's `seCollision` toggle.

- **Ability selection drives `influenceM`** — `extractFirstRangeMFromObj(obj)` parses the first numeric metre value from any attack object's range-related keys (priority: `range` → any key containing `'range'` → `falloffStart`). `influenceMForAbilityKey(heroId, abilityKey)` uses this to resolve the SOI radius for a given hero + ability selection. `selectAbilityForThreat(threatId, abilityKey)` updates `t.selectedAbility`, recomputes `t.influenceM`, re-renders the popout to reflect the new checked state, and syncs the SOI slider in the edit panel. Entities are initialized with `selectedAbility: 'primary'` and `influenceM` derived from the hero's primary attack range at placement time.

- **Support → Strategist** — All runtime role string displays in the roster list, entity factory, backfill helper, and hero popout header apply `.replace(/support/gi, 'Strategist')`.

- Version bumped `0.015` → `0.016`.

---

## v0.015 — 13 May 2026

### Heroes Schema Redesign & Full Roster Expansion

- **`heroes.js` completely rewritten** — The v0.014 schema (inherited from v0.011) was replaced with a richer nested structure. `HERO_DEFAULTS` is now a single field (`color: '#cdc4b0'`); all old defaults (`influenceM`, `falloffM`, `focusAngleDeg`, `class`, `type`) are gone. The two placeholder entries (`number-1`, `number-2`) were deleted. Every hero now carries flat identity fields (`id`, `name`, `color`, `hp`, `role`, `playstyle`, `type`) plus nested `primary{}`, optional `secondary{}`, and optional `abilities[]`. All fields are display-only at this patch with no simulation behaviour except color. See [patch-notes-0.015-heroes-schema-redesign.md](patch-notes/patch-notes-0.015-heroes-schema-redesign.md) for the full schema spec, field-by-field breakdown, and the complete 16-hero roster table.
- **Nine new heroes added** — Cloak & Dagger, Daredevil, Deadpool (Strategist), Deadpool (Vanguard), Deadpool (Duelist), Doctor Strange, Elsa Bloodstone, Emma Frost, and Gambit were added alongside the seven heroes from v0.014. All three Deadpool variants share `color: '#E05B5E'` and are stored as distinct entries (`deadpool-strategist`, `deadpool-vanguard`, `deadpool-duelist`) with different HP, role, and primary stats. Total roster: 16 entries.
- **Full raw data now stored** — Every field from the hero data source is transcribed into the JS object. Previously, per-ability stats and secondary attacks were discarded; they now live in `primary{}` / `secondary{}` / `abilities[]`. Ability objects carry fields such as `tag` (`'Ultimate'`, `'Passive'`), `desc`, `range`, `cd`, `cost`, `dmg`, `heal`, `hot`, `dot`, and ability-specific keys (e.g. `revivalHp`, `zoneShape`, `shrapnelCount`, `ultAccel`). No fields are normalised or approximated — values are stored as authored in the source data.
- **`variable_naming_system.md` created** — Documents the `ALL_CAPS_SNAKE_CASE` naming conventions used when authoring hero data in the raw text format: prefix namespacing, abbreviation rules, conditional field inclusion, mode-suffix patterns, and ability-specific qualifier patterns. Saved alongside `DESIGN_SYSTEM.md` in the project root.
- Footer version bumped `0.014` → `0.015`.

---

## v0.014 — 13 May 2026

### Initial Marvel Heroes Roster Import

- **Seven heroes added to `heroes.js`** — Adam Warlock, Angela, Black Cat, Black Panther, Black Widow, Blade, and Captain America were written into `window.HEROES` using the schema established in v0.011. Each entry carried: `id` (kebab-case), `name`, `color` (per the hero's canonical hex), `hp`, `class` (mapped from Role), `type` (mapped from Playstyle), `focusAngleDeg: 103` (default), `influenceM` (derived from primary attack range), and `falloffM` (derived from falloff end distance where applicable; `null` for pure-melee heroes).
- **Color as the sole active field** — All fields beyond `id`, `name`, and `color` were stored for future use only. The only observable effect was that each hero appeared in the Add Hero dropdown with its correct color swatch, and placed entities rendered in that color on the canvas. The `rosterAlphabetised()` helper already wired in v0.011 made all seven heroes immediately searchable and selectable in the simulation's roster popover with no further JS changes.
- **`influenceM` mapping rationale** — Ranged heroes (Adam Warlock, Black Widow) used their damage-falloff-start distance as `influenceM` so the inner SOI ring approximated their full-damage range on the canvas. Melee heroes used their literal attack reach. This approximation was superseded in v0.015 (field removed) and v0.016 (SOI derived from selected ability data).
- Footer version bumped `0.013` → `0.014`.

---

## v0.012 — 12 May 2026

### Number 2, Window Tool, Team Toggle, Solid Palette, Zoom Extension, Title Redesign

- **Number 2 added to `heroes.js`** — Orange body (`#e8893a`), `influenceM: 60`, `falloffM: 20`, `class: 'damage'`, `type: 'long'`. The hero roster was already wired to the Add Hero dropdown via `rosterAlphabetised()` → `window.HEROES`; adding Number 2 to the array made it available in the UI with no further JS changes needed.

- **Title redesign** — The front-page `<h1>` was restructured into three stacked typographic layers: "Rivals" at full display size, a `<span class="dt-combat">` beneath it in italic Instrument Serif at `0.38em` for "Combat", and a `<span class="dt-viz">` below that in JetBrains Mono all-caps at `0.155em` with wide letter-spacing (`0.38em`) for "VISUALIZER". The separate `.display-sub` div was removed; all three words are now children of a single `<h1>`.

- **Solid left palette bar** — `.palette` (Design) and `.sim-palette` (Simulation) were restyled from transparent overlays to full-height opaque bars: `top: 56px; bottom: 56px; left: 0; background: rgba(16, 14, 10, 0.94); border-right: 1px solid var(--rule-strong)`. Width expanded from 200 px to 232 px. The `.help-strip` was shifted from `left: 32px` to `left: 248px` and the roster popover from its previous position to `top: 56px; left: 240px` to clear the wider bar.

- **Team A / B toggle** — A `<div class="sim-item-meta" data-meta-for="player">` row containing two `.team-btn` buttons (A = blue `rgba(74,128,212,…)`, B = amber `rgba(200,170,58,…)`) was added to the sim-palette beneath the collision row. `state.simTeamDefault` tracks the active team; newly placed entities inherit it via `entityFromHero`. `setSimTeam(team)` updates the default, backfills the currently selected entity's `.team`, repaints influence polygons in the matching team color, and syncs button active states via `syncTeamButtons()`. `backfillHeroFields` defaults legacy entities to `team: 'A'`.

- **Window tool** — A sixth terrain tool ("Window", keyboard `2`) was added to the Design palette; the old keys 2–5 shifted to 3–6. Windows are stored in `state.windows` (a separate `Set` from `state.walls`) using the same `canonicalEdge` key format. `addEdgeForTool(x1, y1, x2, y2, tool)` routes strokes to the correct set based on `state.wallToolActive`. `renderWindows` draws them as dashed strokes in a lighter paper tone. Critically, `state.windows` is **not** iterated by `nearestWallHit()`, so windows are transparent to influence-polygon ray-casting and do not block line-of-sight. `windows` is included in snapshot capture/restore and in `buildStudyPayload` / `hydrateStudyPayload`.

- **Extended zoom + 1.25 m sub-grid** — `SLIDER_MAX` raised from `80` to `256` (up to 800 % magnification). When `groupSize === 1` and `baseCellPx >= 48`, `drawScene` draws a secondary grid at `0.25 × baseCellPx` pitch (1.25 m per sub-division) in `rgba(232, 226, 212, 0.028)`. `syncZoomUI` reflects the sub-grid state in the scale indicator: `"1 sub-sq = 1.25m"` when the sub-grid is visible, `"1 sq = 5m"` otherwise.

- Version bumped `v0.011` → `v0.012`.

---

## v0.011 — 12 May 2026

### Hero Roster System, External Edit Button, Add-Hero Dropdown

- **External hero roster (`heroes.js`)** — The list of placeable heroes was moved out of the inline script into a sibling `heroes.js` file loaded via `<script src="heroes.js">` before the main script. The file publishes `window.HEROES` (array of hero records), `window.HERO_DEFAULTS` (frozen fallback attribute set), `window.heroById(id)` (returns a defaults-merged clone), and `window.rosterAlphabetised()` (A→Z by display name, case-insensitive). The roster ships at v0.011 with a single entry: `Number 1` — `color: '#6fa055'` (medium green), `influenceM: 8`, `falloffM: null`, `focusAngleDeg: 103`, `class: 'tank'`, `type: 'melee'`. See [patch-notes-0.011-hero-roster-system.md](patch-notes/patch-notes-0.011-hero-roster-system.md) for the full system description.

- **Threats section → Roster palette** — The `.sim-cat[data-cat="threats"]` block (with its single Player item) was removed from the Simulation page. In its place sits a `.sim-roster` container with three typographic action rows: `#roster-add` (Add Hero), `#roster-edit` (Edit Selected), and `#roster-remove`. Edit / Remove are `disabled` whenever nothing is selected. The Collision mini-toggle was preserved as a nested row inside the new roster section. Action rows reuse the design-system vertical-stamp hover treatment (`::before` `scaleY(0→1)` in `--stamp` plus indent-shift on hover).

- **Add Hero dropdown** — A new side-pinned `.roster-popover` panel was added at `top: 108px; left: 256px`, animating in via `opacity` + `translateX(-8px → 0)` on `cubic-bezier(0.22, 1, 0.36, 1)` over 220 ms. It contains a `#roster-search` filter field on `--ink-recess`, a `#roster-list` populated by `renderRosterList(query)` (each row carrying a colored swatch + hero name + mono-small-caps class), and a `#roster-empty` "No match." fallback. The list reads from `rosterAlphabetised()` so the order of entries inside `heroes.js` is presentation-irrelevant. Arrow keys cycle the focused row, Enter picks (defaulting to the first match if nothing is focused), Escape closes; a document-level mousedown listener dismisses the popover on outside clicks. Picking a hero calls `pickHero(heroId)` → `setRosterOpen(false)` → `armPlacement(heroId)`.

- **Per-hero defaults flow** — Two new helpers wrap the roster: `heroLookup(id)` (tolerates the roster file not being loaded yet) and `entityFromHero(heroId, x, y, collision)`, the single factory for canvas-placed entities. The factory copies the hero's defaults onto the entity (`color`, `influenceM`, `falloffM`, `focusAngleDeg`, `heroClass`, `heroType`) and tags it with `heroId` and `heroName`. `type: 'player'` is preserved as a save-file compatibility shim. `ghostThreatForHover()` was rewritten to pull defaults through the same path so the hover preview anticipates the hero's color and ranges. The canvas mousedown handler now calls `entityFromHero(state.placingHeroId, snap.x, snap.y, collision)` instead of assembling an entity literal with the old `SIM.SOI_DEFAULT_M` / `SIM.FOCUS_ANGLE_DEFAULT_DEG` constants.

- **External Edit button (selection no longer auto-opens the panel)** — New state flag `state.simEditOpen` was introduced as the single source of truth for whether the right-side edit panel is visible, independent of `state.selectedThreatId`. The new `setSimEditOpen(open)` helper is the only place that flips visibility; it refuses to open when nothing is selected. `refreshSimEditPanel()` was rewritten so it always updates the palette's Edit / Remove `disabled` state and the collision toggle's sync, but only populates panel fields when `state.simEditOpen` is true. Clicking an entity therefore selects it (vermillion halo on the canvas, Edit / Remove become clickable in the palette) without surfacing any side panel — the user must click `Edit Selected` to reveal it. Closing paths: the `Edit Selected` toggle, the panel's `↩ Close` link, and Escape all close the panel while keeping the selection intact; Enter, right-click, and empty-canvas click deselect entirely and close.

- **Expanded edit panel** — Three rows became six. Sphere and Focus Angle were retained (Focus Angle's default range value moved `100` → `103` to match the new hero default). A new Falloff Range row pairs a disabled slider with a `Blank` / `Set` toggle: blank stores `t.falloffM = null` and reads `—` in the value cell; flipping to Set adopts the slider's current value (default 12 m) and enables editing. Body Colour adds a styled `<input type="color">` with the canonical uppercase `#RRGGBB` shown in the value cell. Class and Type are free-form text inputs in a two-column `.se-row-fields` grid; they bind to `t.heroClass` / `t.heroType` and have no simulation behaviour yet (the panel header's "kind" label uppercases `t.heroType`, so the panel reads e.g. `MELEE · No. 01` for Hero 1). Collision is unchanged. New helpers: `colorWithAlpha(hex, alpha)`, `lightenColor(hex, amount)`, `normalizeHex(c)`; `formatM(m)` now tolerates `null`.

- **Canvas rendering honours per-hero attributes** — `drawSingleThreat` now fills the 2 m core in `t.color || '#cdc4b0'` (with `lightenColor(baseFill, 0.18)` when selected) instead of the previous fixed paper-tones. When `t.falloffM` is a positive number it draws a dashed outer ring at `mToCells(t.falloffM) * bp` in `colorWithAlpha(t.color, isSelected ? 0.7 : 0.45)`; when `t.falloffM` is `null` (Hero 1's default) the ring is skipped entirely.

- **Legacy save backfill** — `backfillHeroFields(t)` was added as a load-time migration shim. `hydrateStudyPayload` runs each restored threat through it, filling missing `heroId`, `heroName`, `heroClass`, `heroType`, `color`, `falloffM`, and `focusAngleDeg` from `HERO_DEFAULTS`. The function is also called inside `refreshSimEditPanel` so a freshly-selected legacy entity binds into the new fields without crashing. `simResetTransient()` was extended to clear `placingHeroId` and `simEditOpen` and to close the roster dropdown on screen transitions.

- Front-page version label flipped from `Prototype · v1.0` to `Prototype · v0.011`.

---

## v0.001 — 12 May 2026

Initial prototype release.
