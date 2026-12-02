# v0.036 — Image Overlay Z-Order Rework & Per-Layer Opacity

This patch reorders how image overlays render relative to the design layers and adds a per-overlay opacity control to each sidebar row.

## Z-order rework

`drawImageOverlays(ctx)` previously rendered both the bitmap pixels and the selection indicators (dashed bounding box, vermillion corner handles, centre crosshair) in a single pass — and that pass ran AFTER all design-layer rendering in `drawScene`. The net effect: the image always sat on top of every design feature, hiding walls, pillars, restricted markers, and the highlight wash beneath it.

The new pipeline splits this into two passes:

1. **`drawImageOverlaysImages(ctx)`** — iterates `state.imageOverlays`, draws each visible overlay's bitmap at its current `globalAlpha` (per-layer opacity, defaulting to `0.70`). Nothing else. Called BEFORE the design-layer block in `drawScene` (immediately after the floor-ghost block).
2. **`drawImageOverlaysHandles(ctx)`** — iterates the same array but only draws the dashed bounding box, four vermillion corner handles, and centre crosshair for the overlay matching `state.selectedImageOverlayId`. Called AFTER all design layers, items, and (in sim mode) threats — so the user can always see the handles even when design geometry has been drawn on top of the image.

The legacy `drawImageOverlays(ctx)` symbol is preserved as a shim that simply calls the two new passes in the original order, in case any external caller still references it.

### New visual contract

After v0.036, the design canvas draws in this order:

1. Background gradient + grid + origin crosshair
2. Other-floor ghost layers
3. **Image overlay bitmaps** ← NEW POSITION
4. Elevated / Restricted / Stairs
5. Zone wash (highlight layer) + zone labels
6. Pillars / Walls / Windows
7. Items (jump pads / health packs)
8. **Image overlay selection handles** ← NEW POSITION
9. Hover preview / placement ghosts / measurement line

This means walls, windows, pillars, restricted markers, the highlight wash, zone labels, items, and the origin crosshair all render on top of the image — which is the user-facing contract requested for this patch.

## Per-layer opacity slider

The construction sidebar's image-layer row now contains a fifth grid column dedicated to a small `<input type="range">` opacity control.

### DOM

The row's grid template changed from `18px 1fr 16px 16px` to `18px 1fr 44px 16px 16px`. The new column holds an `.layer-opacity` slider with `min="0"`, `max="1"`, `step="0.01"`, and `value=o.opacity` (or `0.70` if undefined). The slider is 44 px wide × 1 px tall with a 2 × 10 px vertical thumb in `var(--paper)`, sized to fit inline without disrupting the row's visual rhythm.

### Event wiring

- `onmousedown` and `onclick` stop propagation so dragging the slider does not also trigger the row's click handler (which would select/deselect the overlay).
- `oninput` calls `setImageOverlayOpacity(o.id, e.target.value)`, which:
  - Clamps the value to `[0, 1]` via `Math.max(0, Math.min(1, Number(value)))`.
  - Writes the clamped value to `o.opacity` on the overlay object.
  - Calls `drawScene(false)` to repaint.

### Persistence

- **New overlay creation (`addImageOverlay`)** seeds `opacity: 0.70`, matching the pre-0.036 hard-coded baseline.
- **Snapshot / undo / redo (`captureSnapshot` + `restoreSnapshot`)** — the snapshot's `imageOverlays.map(...)` now includes `opacity` with the `(typeof o.opacity === 'number') ? o.opacity : 0.70` fallback. `restoreSnapshot` spreads the snapshot object via `{ ...o, img }`, so the opacity field rides along automatically.
- **Study file (`buildStudyPayload` + `hydrateStudyPayload`)** — the design.imageOverlays serialisation includes `opacity`; the hydrator reads it with the same `0.70` fallback so old saves that pre-date this patch still load cleanly.

## Implements palette reorder

The construction-mode Implements palette's tool buttons reorder to:

| Slot | Tool     | data-tool |
| ---- | -------- | --------- |
| 01   | Wall     | wall      |
| 02   | Erase    | erase     |
| 03   | Elevated | elevated  |
| 04   | Pillar   | pillar    |
| 05   | Jump Pad | jumppad   |

Only the `<span class="num">` labels and the source order of the `<button>` elements changed. Each tool's `data-tool` attribute, `id`, internal name span, and JS bindings are unchanged.
