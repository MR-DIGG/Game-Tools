# Patch v0.019 — Scale / Zoom Decoupling (Detail)

## Problem

All terrain implement visual sizes were coupled to `baseCellPx` (the zoom level) through the formula `bp × state.groupSize`. `groupSize` was computed from `baseCellPx` and only compensated in one direction: when zooming **out** (bp < 32), `groupSize` doubled to offset the shrinking pixel size, keeping `bp × groupSize ≈ 32`. But when zooming **in** past bp = 32 (entering the fine 2.5 m grid), `groupSize` stayed at 1 — so `bp × groupSize` grew linearly without bound. At bp = 64 (200% zoom), walls were twice as thick and jump pads were twice as large as at the standard scale. There was no scale concept independent of zoom.

---

## New Architecture

### `state.mapScaleIdx`

A new integer state field, `mapScaleIdx` (default `2`), indexes into the existing `GRID_LEVELS` array:

```
GRID_LEVELS = [
  { m: 1.25, f: 0.25 },   // idx 0
  { m: 2.5,  f: 0.5  },   // idx 1
  { m: 5,    f: 1    },   // idx 2  ← default
  { m: 10,   f: 2    },   // idx 3
  { m: 20,   f: 4    },   // idx 4
  { m: 40,   f: 8    },   // idx 5
  { m: 80,   f: 16   },   // idx 6
]
```

`f` is the fractional number of base cells (1 base cell = 5 m) per scale grid square. At the default `idx=2`, `f=1` (one base cell per square). At `idx=1`, `f=0.5` (half a base cell = 2.5 m squares).

A derived constant used throughout rendering is `scaleF = GRID_LEVELS[state.mapScaleIdx].f`.

---

### `computeGroupSize()` — decoupled from zoom

Old signature: `computeGroupSize(baseCellPx)` — derived from the zoom value.  
New signature: `computeGroupSize()` — derives from `state.mapScaleIdx`.

```js
function computeGroupSize() {
  if (!state.options.lod) return 1;
  const f = GRID_LEVELS[state.mapScaleIdx].f;
  return (f > 1) ? Math.round(f) : 1;
}
```

`groupSize` is now `max(1, round(scaleF))`. For scales coarser than 5 m (f > 1), cells group accordingly (e.g. idx=3 → groupSize=2 for 10 m). For scales equal to or finer than 5 m (f ≤ 1), groupSize = 1. The zoom handlers still call `updateGroupSize()` but the function ignores `baseCellPx`.

---

### Implement Sizing — `bp × scaleF` replaces `bp × groupSize`

Every rendering formula that previously used `bp × state.groupSize` as a scale reference now uses `bp × scaleF`:

| Function | Formula before | Formula after |
|---|---|---|
| `renderWalls` — line weight | `max(2, bp × gs × 0.10)` | `max(2, bp × scaleF × 0.10)` |
| `renderWalls` — vertex cap radius | `max(1, bp × gs × 0.06)` | `max(1, bp × scaleF × 0.06)` |
| `renderWindows` — line weight | `max(1.5, bp × gs × 0.07)` | `max(1.5, bp × scaleF × 0.07)` |
| `renderWindows` — dash interval | `max(3, bp × 0.22)` | `max(3, bp × scaleF × 0.22)` |
| `renderItems` — circle radius | `ITEM_RADIUS_CELLS × bp` | `ITEM_RADIUS_CELLS × bp × scaleF` |
| `renderItems` — stroke / inner mark | `bp × 0.04 / 0.025` | `bp × scaleF × 0.04 / 0.025` |
| `renderFloorGhost` — wall / window | same as renderWalls/renderWindows above | same fix |
| `drawHoverPreview` — wall dot | `max(3, bp × gs × 0.08)` | `max(3, bp × scaleF × 0.08)` |
| `drawHoverPreview` — wall ring | `max(8, bp × gs × 0.22)` | `max(8, bp × scaleF × 0.22)` |
| `drawHoverPreview` — item radius | `ITEM_RADIUS_CELLS × bp` | `ITEM_RADIUS_CELLS × bp × scaleF` |
| `drawStraightPreview` | `max(2, bp × gs × 0.10)` | `max(2, bp × scaleF × 0.10)` |
| `drawDiagonalPreview` | same as straight preview | same fix |

The effect: at any zoom level, implements are visually proportional to the **selected scale's grid cell**, not to the raw pixel-per-base-cell value.

---

### Snapping — scale-aware step

All snapping functions now derive their grid step from `scaleF` instead of `groupSize` or the hardcoded `0.5`:

**`vertexFromMouse`** — walls snap to scale vertices:
```js
const step = (mode === 'free') ? 1 : scaleF;
const bx = Math.round(wx / step) * step;
```

**`cellFromMouse`** — cell-based tools (Elevated, Restricted, Stairs, Erase) snap to scale cells:
```js
if (scaleF < 1) {
  // Fine scale: fractional cell snap (e.g. step=0.5 for 2.5 m)
  const bx = Math.floor(wx / scaleF) * scaleF;
  return { bx, by, size: scaleF, ... };
}
// Coarse scale: integer groupSize snap
const gs = Math.round(scaleF);
```
Sub-cell placements (`size < 1`) are stored as float-key format `"bx.toFixed(4),by.toFixed(4),sz"` — the existing sub-cell path in `placeObstacle` already handled this.

**`pillarSnapFromMouse`** — vertex snap uses `scaleF` as the grid step; fine snap uses `min(scaleF, 0.5)`:
```js
if (mode === 'fine') {
  const step = Math.min(scaleF, 0.5);
  return { x: round(wx/step)*step, ... };
}
// 'vertexes':
return { x: round(wx/scaleF)*scaleF, ... };
```

**`buildFreehandPath` / `buildStraightPath`** — wall chain segments now step by `scaleF` per edge (e.g. 0.5 base cells at the 2.5 m scale, 2 base cells at the 10 m scale). Floating-point drift is avoided by rounding each accumulated position to 6 decimal places after each step.

**Item placement** (`jumppad`, `healthpack`) — snap step changed from hardcoded `0.5` to `scaleF`.

---

### Pillar footprint — scale-aware

`placePillar` now uses `scaleF` as the footprint base instead of `groupSize`. In vertex-snap mode a pillar fills 85% of one scale cell:
```js
const footprint = (mode === 'vertexes') ? scaleF : 1;
const sizeBase = 0.85 * footprint;
```
This keeps the pillar proportionally sized to whatever scale is active at placement time, matching the wall and item behavior.

---

### Grid primary highlight

In `drawScene`, the primary grid level (the one drawn at the highest opacity, `0.060`) was previously `primaryGridIndex(bp)` — automatically chosen as the finest grid with ≥ 32 px spacing. It is now `state.mapScaleIdx` — the user-selected scale. Surrounding levels follow the same ±2-step opacity table, so sub-grid and super-grid lines remain visible as context at reduced opacity.

---

### Scale Selector UI

The scale indicator badge in the construction footer (`#scale-indicator`) was converted from a passive `<span>` to an interactive `<button>`. Right-click (or left-click) opens a popover listing all 7 scale options.

**HTML:** Badge changed to `<button class="scale-badge" id="scale-indicator">`. A `<div class="snap-popover scale-popover" id="scale-popover">` was added adjacent to the existing snap popover.

**CSS:** `button.scale-badge` inherits from the existing `.scale-badge` geometry rules and adds `background: none; border: none; cursor: pointer`. A `.sc-caret` `▾` glyph sits at the trailing edge and brightens when the popover is open. `.scale-popover` inherits all `.snap-popover` styles (dark background, border, `snap-opt` rows with dot indicators).

**JS:** `setMapScale(idx)` sets `state.mapScaleIdx`, calls `updateGroupSize()`, `updateScaleDisplay()`, and redraws. `openScalePopover` / `closeScalePopover` follow the same pattern as the existing snap popover. A second `document.mousedown` dismiss listener closes the scale popover when clicking outside.

**`syncZoomUI`** no longer updates the scale label (that value is now set only by `updateScaleDisplay()`), so zoom and scale indicators are fully independent.

---

### Persistence

`mapScaleIdx` is written to the design payload under key `mapScaleIdx` and restored in `hydrateStudyPayload`. Old saves without the key default to `2` (5 m) on load.
