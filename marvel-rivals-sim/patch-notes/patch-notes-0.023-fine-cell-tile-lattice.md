# Patch 0.023 — Fine-Cell Tile Lattice (deep dive)

This note explains the new terrain-tile storage and rendering system introduced
in v0.023, so a future agent reading the source can reconstruct *why* it looks
the way it does.

## The problem v0.023 fixes

Before this patch, terrain tiles (Elevated, Stairs, Restricted) used two
incompatible storage formats:

- **Full-cell tiles** (paint scale ≥ 5 m) were stored with integer base-cell
  keys like `"4,7"` and rendered through `buildObstacleClusters`, which does a
  BFS over 4-neighbours so adjacent tiles fuse into a single cluster — uniform
  fill, a shared pattern, a single icon at the centroid.
- **Sub-cell tiles** (paint scale 2.5 m or 1.25 m) were stored with a different
  format: `"<float bx>,<float by>,<float size>"` (e.g. `"4.5000,7.5000,0.5000"`).
  `buildObstacleClusters` explicitly rejected any key with three parts, so
  these tiles never participated in clustering. The renderers walked them
  separately as isolated flat-filled squares with their own borders. Two
  sub-cell tiles painted side-by-side rendered as two squares with a visible
  seam, never as one cluster, and never picked up the cluster-style pattern.

The two formats also did not interoperate: a 5 m tile next to a 2.5 m tile
could not merge because they lived in different key namespaces.

## The fix — a single canonical lattice

Every terrain tile is now stored in **fine-cell** coordinates: a fixed lattice
of 1.25 m squares, matching `GRID_LEVELS[0].m` (the finest snap level). The
relevant constants are at the top of the SHARED CLUSTER BUILDER block:

```js
const FINE_CELL_M  = 1.25;           // metres per fine cell
const FINE_PER_BASE = 4;             // fine cells per 5 m base cell
const FINE_CELL_F  = 1 / FINE_PER_BASE;
```

A painted tile of size `size` base cells at `(bx, by)` is decomposed by
`baseRectToFine` into an integer rectangle of fine cells:

| Paint scale | Tile in fine cells |
|-------------|--------------------|
| 1.25 m      | 1 × 1              |
| 2.5  m      | 2 × 2              |
| 5    m      | 4 × 4              |
| 10   m      | 8 × 8              |
| 20   m      | 16 × 16            |

Each fine cell is stored as a separate entry in `state.obstacles` with key
`"fx,fy"` (integer fine indices). `placeObstacle` writes the whole rectangle;
`eraseAt` deletes the whole rectangle.

### Why this fixes combining

`buildObstacleClusters` now walks fine-cell neighbours. Because every tile of
every scale is *just* a rectangle of fine cells, adjacency is a property of
fine cells, not tiles. Two 2.5 m tiles side by side share a 2-cell edge in
fine-cell space — the BFS crosses it without noticing. A 2.5 m tile next to a
5 m tile likewise merges because they overlap on the same lattice. Painting
the same area three times at three different scales produces the same Map
content as painting it once at the largest scale.

The returned cluster shape is `{ cluster: Set<"fx,fy">, minFx, minFy, maxFx,
maxFy, centroidFx, centroidFy }` — all coordinates are integer fine cells, all
distances are derivable in metres via `FINE_CELL_M`.

### Backward compatibility

Saved files carry an explicit `obstaclesVersion` flag (currently `2`) on both
the top-level `design` payload and each entry of the per-floor `floors` map.
`migrateObstaclesIfNeeded(map, version)` is the single entry point used by
`hydrateStudyPayload`:

- If `version === OBSTACLES_VERSION` (the flag is present), the map passes
  through unchanged — the keys are already fine-cell.
- Otherwise `migrateLegacyObstacles` rewrites every legacy entry: `"bx,by"`
  pairs become a 4×4 fine-cell block, and `"bx,by,sz"` entries become the
  corresponding rectangle.

Undo/redo (`restoreSnapshot`) never migrates — its snapshots come from live
state, which is already v2. New placements via `placeObstacle` always write
the new format directly, so once a file is migrated it stays migrated.

## Pattern density: scale-aware, zoom-independent

The shared helper `clusterPatternMetrics(clusterSize)` derives a single set of
pattern parameters from a cluster's fine-cell count:

```js
const sideM   = sqrt(clusterSize) * FINE_CELL_M;
const spacingM = clamp(0.55 + 0.22 * sideM, 1.0, 6.5);     // metres
const strokeM  = clamp(spacingM * 0.13,     0.08, 0.55);   // metres
```

Each renderer converts those metres to pixels via `bp / 5` (pixels per metre,
since one base cell is 5 m painted at `bp` pixels). This means:

- A 1.25 m solo tile (cluster size 1) gets ~0.77 m line spacing — dense.
- A 5 m solo tile (cluster size 16) gets ~1.43 m spacing — moderate.
- A 20 m tile (cluster size 256) gets ~4.07 m spacing — sparse.
- A 50 × 50 m field (cluster size ~1600) saturates at the 6.5 m clamp.

Stroke weight grows with spacing, so larger areas are drawn with *fewer*,
*thicker* lines — exactly what the brief asked for.

Because metres are the unit, zoom does not change pattern density relative to
the world. Two 5 m tiles look identical at 30 px/cell and at 100 px/cell, just
larger on screen.

## Geometry helpers used by every renderer

All three terrain renderers (`renderElevated`, `renderStairs`,
`renderRestricted`) share four geometry primitives that operate on fine-cell
clusters in pixel space:

- `clusterPatternMetrics(size)` → `{ sideM, spacingM, strokeM }` (above)
- `clusterPixelBounds(cluster, bp, ox, oy)` → AABB in pixels for clip + loop
- `clipToCluster(ctx, cluster, bp, ox, oy)` — sets a Path2D clip mask covering
  every fine cell in the cluster, with a 0.3 px overlap to avoid sub-pixel
  seams between adjacent fine cells.
- `traceClusterOutline(ctx, cluster, bp, ox, oy)` — builds the outer border
  path by emitting only those edges where IN ≠ OUT (so internal edges between
  two cluster cells are skipped — the cluster looks like one shape).

The base fills inside each renderer paint per-fine-cell with the same 0.3 px
overlap (`fcp + 0.6` width and height), which is what makes two 2.5 m tiles
visually fuse instead of showing a hairline gap.

## Tool palette change

Elevated, Stairs, and Restricted are now three alternates of the same palette
button (slot 02, `tool-btn-elevated`). The `TOOL_PAIR_GROUPS` array now lists
`['elevated', 'stairs', 'restricted']` as a single group, and the
`TOOL_PAIRS[t].pair` field rotates through the group cyclically. The existing
right-click variant picker (`openToolPairMenu`) renders all three options;
pressing key **2** cycles through them in order. The standalone Stairs button
was removed, so the palette is now 5 visible slots (Wall, Terrain, Pillar,
Erase, Jump Pad) plus the hidden Erase Zone — the heading count reads `06`.

The direct-tool key map now binds key **3** to Elevated (the default variant
of the terrain tool) and key **5** to Erase; Jump Pad moves from key **7** to
key **6**. Key **2** continues to mean "cycle variant of the current paired
tool."

## Touched call sites

- `placeObstacle`, `eraseAt` — rewritten to use the fine-cell rect.
- `buildObstacleClusters` — BFS in fine-cell space.
- `renderElevated`, `renderStairs`, `renderRestricted` — fine-cell + metric
  pattern density + shared helpers.
- `renderFloorGhost` — ghost layer paints per fine cell.
- `circleHitsRestricted` — iterates fine cells inside the AABB and computes
  closest-point to a 1.25 m square.
- Hover preview branch — single combined branch for the three variants, using
  `clusterPatternMetrics` on the would-be single-tile fine-cell count.
- `parseObstacleKey`, `isSubCellKey` — retained as no-op compatibility shims.
- `migrateObstaclesMap` — new; called in three load sites.

## What is unchanged

- Walls, windows, pillars, items, and zones still use their existing storage
  and rendering paths. Zones still distinguish their own `"bx,by,sz"` sub-cell
  keys via `paintZoneAt` / `eraseZoneAt` / `renderZones`; that path was not
  touched.
- `state.subCellFactor` is preserved on save/load for older files but unused.
- The `parseObstacleKey` signature still returns `{ bx, by, sz }` so any
  remaining external caller compiles; for new fine-cell keys it returns the
  base-cell coords of that single fine cell with `sz = 0.25`.
