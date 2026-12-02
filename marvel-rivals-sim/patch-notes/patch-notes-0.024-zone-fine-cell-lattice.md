# Patch 0.024 — Zones on the Fine-Cell Lattice (deep dive)

This note covers the v0.024 port of the design-highlighter Zone system to the
same canonical fine-cell lattice that terrain tiles already use (v0.023). The
problem this patch fixes is identical in shape to the obstacle problem: zone
tiles painted at 2.5 m or 1.25 m did not combine with adjacent tiles. The
solution is identical in shape too — replace a dual key-format storage with
one canonical lattice of 1.25 m fine cells.

## The problem v0.024 fixes

Before this patch, `state.zoneAssignments` used two incompatible key formats,
mirroring the pre-v0.023 obstacle layer:

- **Full-cell zones** (paint scale ≥ 5 m) were stored with integer base-cell
  keys like `"4,7"`. `renderZones` clustered these via a per-zone BFS over
  4-neighbours so adjacent base cells in the same zone fused into one shape —
  one outline, one label.
- **Sub-cell zones** (paint scale 2.5 m or 1.25 m) were stored with three-part
  float keys like `"4.5000,7.5000,0.5000"` (`bx`, `by`, `sz` in base cells).
  `renderZones` had a separate branch for sub-cell keys that drew each entry as
  an isolated rectangle with its own outline. Sub-cell keys never entered the
  cluster BFS.

That dual path produced exactly the same failure modes for zones that the
obstacle layer had:

- Two 2.5 m zone tiles painted side-by-side rendered as two squares with
  visible seams between them, never as one cluster.
- A 2.5 m zone tile painted next to a 5 m zone tile of the same zone could
  not merge — the two formats were not interoperable, the BFS only walked
  full-cell keys, and the sub-cell branch only walked sub-cell keys.
- The "solo squares get no label" rule in `renderZoneLabels` operated only on
  the full-cell side of the cache, so sub-cell clusters never received zone
  labels at all (the cache only held full-cell clusters).

## The fix — same fine-cell lattice as obstacles

`state.zoneAssignments` now stores every painted fine cell with key
`"fx,fy"` (integer fine indices, same as `state.obstacles`). The constants
`FINE_CELL_M = 1.25`, `FINE_PER_BASE = 4`, and `FINE_CELL_F = 0.25` are
shared with the obstacle layer, as is the `baseRectToFine` helper.

`paintZoneAt(bx, by, size)` now uses one code path for every scale:

```js
function paintZoneAt(bx, by, size) {
  if (state.selectedZoneId == null) return;
  const { fx0, fy0, fsz } = baseRectToFine(bx, by, size);
  for (let dx = 0; dx < fsz; dx++) {
    for (let dy = 0; dy < fsz; dy++) {
      state.zoneAssignments.set((fx0 + dx) + ',' + (fy0 + dy), state.selectedZoneId);
    }
  }
}
```

`eraseZoneAt` mirrors it. A 5 m brush writes a 4×4 fine-cell block, a 2.5 m
brush a 2×2 block, a 1.25 m brush a single fine cell, a 10 m brush an 8×8
block, etc. — all in the same lattice.

### Why this fixes combining

`renderZones` is now a single code path:

```js
const cellsByZone = new Map();
state.zoneAssignments.forEach((zid, key) => {
  if (!cellsByZone.has(zid)) cellsByZone.set(zid, new Set());
  cellsByZone.get(zid).add(key);
});
cellsByZone.forEach((cells, zid) => {
  // BFS each zone bucket over fine-cell 4-neighbours
  // … emit per-cluster fill (with seam overlap) and outer-edge outline
});
```

Because every zone tile of every scale is just one or more fine cells in the
same Map, adjacency is BFS over `(fx±1, fy±1)`. A 2.5 m tile next to a 5 m
tile shares fine-cell edges with it. Painting the same area three times at
three different scales produces the same Map content as painting it once at
the largest scale.

### Seam-free fill

The base-fill loop paints each fine cell with a 0.3 px overlap on every side
(`fcp + 0.6` width and height starting at `cellX − 0.3`). At fractional zoom
two adjacent fine cells would otherwise show a hairline gap between them due
to canvas sub-pixel rendering; the overlap closes that seam and the cluster
reads as one shape. The outline traversal still uses the cluster's own
`cells.has(neighbour)` check, so internal edges between two cluster cells are
never stroked — the outline is the true cluster boundary.

### Zone label cluster math

`renderZoneLabels` already pulled cluster data out of `_zoneClustersCache`. It
now interprets that data as fine-cell coordinates:

- The "displayed cell" the user perceives at the current LOD is `state.groupSize`
  base cells = `state.groupSize * FINE_PER_BASE` fine cells. The
  "solo-square suppression" check buckets cluster cells by
  `Math.floor(fx / gsFine) * gsFine` and only renders a label if the cluster
  spans more than one displayed cell.
- The centroid sums `fx + 0.5`, `fy + 0.5` and divides by `cluster.length`,
  giving the centroid in fine-cell units. The pixel centroid is
  `centroid * fcp + offset` where `fcp = bp * FINE_CELL_F`.
- The bounding-box `minDim` (used to size the label font) is measured in fine
  cells and multiplied by `fcp` to get pixels, so the font scale still tracks
  the visible extent of the cluster.

Because labels were previously only emitted for full-cell clusters, this is
also where sub-cell zone clusters gain a label they never had before.

## Backward compatibility — version flag + migrator

Saved files now carry an explicit `zoneAssignmentsVersion: 2` flag on the
top-level design payload and on each entry of the per-floor `floors` map.
`migrateZoneAssignmentsIfNeeded(map, version)`:

- Passes already-v2 maps through unchanged.
- For legacy maps (no flag), calls `migrateLegacyZoneAssignments`, which
  expands `"bx,by"` (integer base-cell) entries into 4×4 fine-cell blocks
  and `"bx,by,sz"` (float base origin + float size) entries into the
  corresponding rectangle.

The migrator is called from `hydrateStudyPayload` at the top level and inside
the per-floor loop. `restoreSnapshot` (undo/redo) does not migrate — its
snapshots come from live state, which is already v2. The `addFloor` path
creates an empty `Map()` and needs no migration.

## What is unchanged

- Zone metadata (`state.zones` — id/name/color) and selection
  (`state.selectedZoneId`, `state.nextZoneId`) are not touched.
- The Highlighter palette is unchanged — same two tools (`highlight`,
  `erase-zone`), same right-click → `eraseZoneAt`, same hover preview.
- Zone removal (`removeZone(id)`) still iterates `state.zoneAssignments`
  comparing values, not keys, so it is format-agnostic and works without
  modification.
- The simulation transparency controls (`simZoneOpacity`) continue to flow
  through `renderZones` unchanged.

## Touched call sites

- `paintZoneAt`, `eraseZoneAt` — rewritten as fine-cell rectangle ops.
- `renderZones` — single code path, BFS over fine cells, seam-overlap fills.
- `renderZoneLabels` — coordinate interpretation switched from base cells to
  fine cells; `gs` and `bp` accounting updated.
- `buildStudyPayload` — emits `zoneAssignmentsVersion: 2` (top-level + per
  floor).
- `hydrateStudyPayload` — routes top-level and per-floor zone Maps through
  `migrateZoneAssignmentsIfNeeded`.
- New helpers: `ZONE_ASSIGNMENTS_VERSION`, `migrateLegacyZoneAssignments`,
  `migrateZoneAssignmentsIfNeeded`.
