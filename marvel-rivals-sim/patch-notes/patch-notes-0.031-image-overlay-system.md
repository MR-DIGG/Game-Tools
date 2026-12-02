# Patch Notes 0.031 — Image Overlay System

## Overview

The image overlay system lets a user drop any number of transparent reference images (PNG, JPG, WEBP, GIF, BMP, SVG) directly onto the Design canvas. Overlays pan and zoom with the grid, are only visible in Design mode, and can be repositioned and resized with mouse handles — all without touching the terrain data.

---

## State

```js
state.imageOverlays        // Array of overlay objects (see schema below)
state.selectedImageOverlayId  // Number | null — which overlay is active
state.nextImageOverlayId   // Auto-increment ID counter
state.imgDragState         // Active drag descriptor (see below), or null
```

### Overlay object schema

| Field | Type | Description |
|-------|------|-------------|
| `id` | Number | Unique integer, assigned from `nextImageOverlayId` |
| `name` | String | Display name (default: filename without extension) |
| `visible` | Boolean | Whether the overlay renders |
| `dataUrl` | String | Base-64 data URL of the image |
| `img` | HTMLImageElement | Live element created from `dataUrl`; not serialised |
| `wx` | Number | World-space X of top-left corner (base-cell units) |
| `wy` | Number | World-space Y of top-left corner (base-cell units) |
| `ww` | Number | World-space width (base-cell units) |
| `wh` | Number | World-space height (base-cell units) |

### Drag state schema

```js
{
  kind: 'move' | 'resize',
  overlayId: Number,
  corner: 'nw' | 'ne' | 'sw' | 'se',  // resize only
  startMx, startMy,   // canvas-pixel position at drag start
  startWx, startWy,   // overlay top-left in world coords at drag start
  startWw, startWh,   // overlay dimensions in world coords at drag start
}
```

---

## Coordinate System

World coordinates are in **base-cell units** (1 base cell = 5 m at default scale). Converting between pixel space and world space:

```
pixel_x = wx * baseCellPx + offset.x
wx      = (pixel_x - offset.x) / baseCellPx
```

Because overlays store their geometry in base-cell units, panning (`offset` changes) and zooming (`baseCellPx` changes) automatically move and scale overlays without any per-frame update to the overlay data.

---

## Rendering (`drawImageOverlays`)

Called from `drawScene` when `!isSimMode`, after all terrain layers but before the hover preview.

1. For each overlay where `visible === true` and `img.complete && img.naturalWidth > 0`:
   - Compute pixel rect via `overlayPixelRect(o)`.
   - Draw with `ctx.globalAlpha = 0.70` so the design grid shows through.
2. If the overlay is selected (`id === state.selectedImageOverlayId`):
   - Draw a dashed bounding box (`rgba(232,226,212,0.55)`).
   - Draw four vermillion (` #c8492e`) 10 × 10 px corner squares with a light outline.
   - Draw a small centre crosshair (`rgba(232,226,212,0.40)`).

---

## Mouse Interaction

### mousedown (sceneCanvas)

Priority: image overlay interaction is checked **before** terrain tool handling.

1. If `selectedImageOverlayId` is set:
   - `hitTestOverlayHandle(r, mx, my)` — 10 px + 3 px margin; if hit, begin **resize** drag.
   - `hitTestOverlayBody(r, mx, my)` — if inside rect, begin **move** drag.
2. If no selected overlay matched, walk all visible overlays top-to-bottom; if any hit, **select** it and consume the event.
3. If no overlay was hit and one was previously selected, **deselect** it, then fall through to normal terrain-tool handling.

### mousemove (sceneCanvas)

Early exit: if `state.imgDragState` is non-null, apply the drag transform and `return` (skip all terrain hover logic).

**Move drag:**  
```
o.wx = startWx + (mx - startMx) / baseCellPx
o.wy = startWy + (my - startMy) / baseCellPx
```

**Resize drag (corner `se` example — NW corner fixed):**  
```
o.ww = max(1, startWw + dwx)
o.wh = max(1, startWh + dwy)
// wx, wy unchanged — NW stays put
```

Each corner variant keeps the opposite corner stationary by adjusting both position and size together.

**Cursor update:** when not dragging, if the selected overlay is hovered, the cursor is set to the appropriate resize/move cursor. Otherwise it reverts to `crosshair`.

### mouseup / mouseleave (sceneCanvas)

Both clear `state.imgDragState` and restore the cursor to `crosshair` (or `grab` if Space is held).

---

## Sidebar UI

### "Add Image" button

Sits below the Highlight Overlay toggle in the Layers section. Clicking triggers `openImageFilePicker`, which creates a hidden `<input type="file" accept="image/*">`, injects it into the DOM, fires `.click()`, reads the selected file as a data URL via `FileReader`, creates an `HTMLImageElement`, then calls `addImageOverlay(dataUrl, name, img)`.

### Layer rows (`renderImageLayersList`)

Rebuilds `#img-layers-list` from `state.imageOverlays`. Each row:

| Column | Content |
|--------|---------|
| Left | `◉` / `○` visibility toggle |
| Centre | Filename label (truncates with `text-overflow: ellipsis`) |
| Right–1 | `+` button (hover-revealed) — opens file picker to add another image |
| Right–2 | `×` button (hover-revealed, turns vermillion) — calls `deleteImageOverlay(id)` |

The active row shows the design-system vermillion left-bar indicator (same as zone rows). The `hidden-layer` CSS class dims the row to 38 % opacity when `visible === false`.

### Layers count badge

`syncLayersCount()` updates `#layers-count` to `String(1 + imageOverlays.length).padStart(2, '0')`, called from `renderImageLayersList` on every change.

---

## Save / Load

`buildStudyPayload` writes each overlay as a plain object (excluding the `img` element) under `design.imageOverlays`. `hydrateStudyPayload` reconstructs `img` elements from the stored `dataUrl` values.

Saved files with no `imageOverlays` key (legacy saves) default to an empty array — backward compatible.

---

## Undo / Redo

`captureSnapshot` includes `imageOverlays` (without `img`) and `nextImageOverlayId`. `restoreSnapshot` rebuilds the `img` elements, clears `selectedImageOverlayId`, and calls `renderImageLayersList()` to sync the sidebar.
