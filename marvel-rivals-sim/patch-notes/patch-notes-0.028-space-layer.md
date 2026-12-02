# Patch Notes — v0.028 — Space Layer System

## Overview

The Space layer is a new bottom-bar toggle (alongside Focus, Team, Role) that visualises how each team occupies the field. Three sub-modes — **Classic**, **Average**, and **Literal** — each compute a different geometric interpretation of territorial space. The layer is independent of the Team/Role overlays (all three can be active simultaneously). Team colours match the existing Team overlay palette exactly: Team A = blue `(74, 128, 212)`, Team B = amber `(200, 170, 58)`.

---

## UI — Bottom Bar Control

A `sim-tool-btn` labeled **Space** (`id="sim-tool-space-overlay"`) was added to `sim-statusbar-mid-layers` immediately after the Role overlay button. Clicking it toggles `state.spaceOverlay` on/off (same toggle pattern as Team/Role).

Directly to the right of the Space button sits a **mode subcategory tag** (`id="sim-space-mode"`, class `space-mode-tag`). It displays the current mode name (Classic, Average, or Literal). Clicking the tag cycles through the three modes in order: Classic → Average → Literal → Classic. The tag also gains the class `layer-on` whenever `state.spaceOverlay` is true, which brightens its value text to match the active state.

The `.space-mode-tag` CSS is a minimal inline button styled to match the dossier language: JetBrains Mono 9px, letter-spacing 0.22em, uppercase. A left hairline border visually separates it from the Space toggle button. Its `.v` element holds the mode name; `.caret ▾` is a visual hint that the value cycles.

---

## State

```
state.spaceOverlay = false   // layer on/off; default off
state.spaceMode = 'classic'  // 'classic' | 'average' | 'literal'
```

`SPACE_MODES = ['classic', 'average', 'literal']` is a module-level constant used by the mode-cycling click handler.

---

## Rendering

`renderSpaceLayer(ctx, W, H)` is the top-level dispatcher. It is called from `drawScene` **before** `renderThreats`, so the space geometry sits beneath individual hero aura circles. It partitions `state.threats` into Team A and Team B, then delegates to one of three mode renderers based on `state.spaceMode`.

---

## Classic Mode — `renderClassicSpace`

**Goal:** draw the largest filled polygon possible for each team, subject to a 40 m maximum edge length.

**Algorithm:**

1. **Connected components** — `spaceConnectedComponents(members, 40)` groups heroes into clusters where every hero in a cluster is reachable from every other via a chain of edges each shorter than 40 m. BFS over all pairs; distance is Euclidean in world cells × `SIM.M_PER_CELL`. Each cluster is processed independently, so two groups of heroes separated by > 40 m each get their own shape.

2. **Shape per cluster:**
   - 1 member → small dashed ring (3 px radius, dashed `[3,3]`) — no shape can be drawn.
   - 2 members → straight connecting line (1.5 px stroke).
   - 3+ members → **convex hull** via `convexHullPoints` (Graham scan). The hull is the mathematically largest non-self-intersecting polygon through the member positions. Filled at 10% alpha, stroked at 50% alpha.

3. **Member dots** — a 3 px filled dot is drawn at every member's position regardless of cluster size, to mark the original point placement.

**`convexHullPoints(pts)`** — Graham scan: finds the bottom-most pivot, sorts remaining points by polar angle, then builds the upper hull by discarding right turns (cross product ≤ 0). Returns the hull vertices in CCW order.

---

## Average Mode — `renderAverageSpace`

**Goal:** divide the canvas at the perpendicular bisector of the line connecting the two team centroids.

**Algorithm:**

1. Compute Team A centroid `(ax, ay)` and Team B centroid `(bx, by)` by averaging all member world positions.
2. Find the midpoint `(mx, my)` of the segment A → B.
3. The direction vector from A to B is `(dx, dy)` (normalised to unit vector `(ndx, ndy)`). This vector is **perpendicular to the dividing line** — it is the normal of the border.
4. The dividing line passes through `(mx, my)` in direction `(−ndy, ndx)` (the perpendicular to the A→B direction).
5. Each half of the canvas is filled with the corresponding team colour at 8% alpha using a large quad (10 000 px extent from the midpoint in screen space, which covers any viewport).
6. The dividing line itself is drawn as a dashed hairline `rgba(232, 226, 212, 0.22)` across the full canvas.
7. Each centroid is marked with a small dashed ring (1.5 px, radius 5 px, dashed `[3,3]`).

If both teams have zero heroes (or if the centroids are coincident within 0.001 cells), the function returns early and draws nothing.

---

## Literal Mode — `renderLiteralSpace`

**Goal:** visualise the union of all currently-displayed SOI (sphere of influence) circles for each team.

**Algorithm:**

1. For each team, create an **offscreen `<canvas>`** at the same pixel dimensions as the main canvas.
2. Fill each hero's SOI circle (`t.influenceM` metres radius) on the offscreen canvas as a solid `rgb(r, g, b)` fill. Because all fills share the same colour with no alpha, overlapping circles merge seamlessly — the offscreen canvas records pure union coverage.
3. Blit the offscreen canvas onto the main canvas at `globalAlpha = 0.11`. This gives a clean, alpha-correct union fill with no overlap seams.
4. On the main canvas (after restoring `globalAlpha = 1`), draw the outline of each individual SOI circle at `rgba(r, g, b, 0.40)` 1.5 px stroke — these show the individual boundaries within the merged area.

The SOI radius comes from `mToCells(t.influenceM || 10)`, the same value used by `buildInfluencePolygon`. This means Literal space exactly mirrors what the hero range circles show (wall collision excluded — Literal uses raw circles, not the collision-clipped polygon, for simplicity).

---

## `refreshSpaceModeTag()`

A small helper that syncs the `#sim-space-mode` button label and `layer-on` class to the current state. Called from `refreshSimToolButtons` (which runs after every tool toggle and on screen entry) and from `setSimTool('space-overlay')`.

---

## Files Changed

- `index.html` — CSS, HTML, state, rendering functions, toolbar wiring
- `PATCH_NOTES.md` — entry added
- `patch-notes-0.028-space-layer.md` — this file
