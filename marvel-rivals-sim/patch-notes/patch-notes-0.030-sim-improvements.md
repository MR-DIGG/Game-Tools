# Patch Notes — v0.030 — Simulation Improvements

## 1. Literal Space Mode — Inflate-Deflate Union Perimeter

### Background

The v0.028 Literal mode rendered all SOI circles as filled shapes merged on an offscreen canvas (clean union fill at 11 % alpha), then stroked each individual circle's outline at 40 % alpha on the main canvas. The result showed the merged territory fill correctly but also displayed internal arc segments where circles overlapped — visually noisier than intended and not representing the actual *boundary* of the team's combined footprint.

### New Goal

Take the union of all one team's range circles and draw only the outer perimeter of that union — the line a player would trace if they walked around the edge of the team's combined influence zone. Internal boundaries between overlapping circles should be invisible.

### Algorithm — Inflate-Deflate on Offscreen Canvas

Two offscreen canvases are built per render call:

**`oc1` — filled union** (unchanged from v0.028)

Every hero's SOI circle is drawn as a solid `rgb(r, g, b)` fill. Because all circles share the same colour and source-over compositing merges identically-coloured pixels, overlapping circles blend into a single seamless filled shape. Blitted to the main canvas at `globalAlpha = 0.11` for the territory wash.

**`oc2` — perimeter ring only (inflate → deflate)**

```
Step A  Fill each circle at radius + borderW (2 px) with source-over.
        Result: inflated union filled solid.

Step B  Set globalCompositeOperation = 'destination-out'.
        Fill each circle at original radius.
        destination-out erases any pixel that the circle covers.
        Result: the interior of each original circle is punched out.
```

What remains in `oc2` after Step B:

- Pixels inside circle A's 2 px inflation ring but **outside** circle A's original radius, AND **outside** all other circles' original radii → on the outer perimeter of A ✓
- Pixels inside circle A's 2 px inflation ring but **inside** another circle B's original radius → erased by B's Step B pass → gone ✓

The erase-by-overlap property is the key: any part of A's ring that falls inside another circle's original extent is removed, because that area is interior to the union rather than on the boundary. This automatically produces the correct outer perimeter regardless of how many circles overlap.

**Result `oc2`:** a 2 px border-ring around the outer contour of the entire team union, with no interior circle boundaries.

Blitted to main canvas at `globalAlpha = 0.55` for a clearly visible perimeter stroke.

### Correctness Proof (Single Overlap Case)

Circles A (center `(0,0)`, radius 10) and B (center `(14,0)`, radius 10), `borderW = 2`:

- Right side of A's inflated ring (12 ≥ d_A ≥ 10 from A, d_B < 10 from B): erased by B's pass → invisible ✓
- Left side of A's inflated ring (12 ≥ d_A ≥ 10, d_B ≥ 10): kept → outer boundary of A ✓
- Right side of B's inflated ring (12 ≥ d_B ≥ 10, d_A < 10): erased by A's pass → invisible ✓
- Left side of B's inflated ring (12 ≥ d_B ≥ 10, d_A ≥ 10): kept → outer boundary of B ✓
- The small arc segment on each circle where neither is inside the other → kept → outer perimeter of the union ✓

### Visual Result

- Territory fill: soft team-colour wash (same alpha as before — 11 %)
- Perimeter: single continuous line tracing the outer edge of the union (55 % alpha)
- No individual circle outlines visible
- No internal seams where circles overlap

### Performance

Two offscreen canvas allocations of `W × H` pixels per team per frame. For a typical viewport (≈1600 × 900) and ≤ 6 heroes per team, the per-frame cost is well within the 60 Hz budget. The offscreen canvases are created fresh each frame (not cached); canvas allocation is fast and avoids stale-state bugs.

---

## 2. Falloff Gradient Changes

### Hue Removal

The primary-falloff gradient previously used the hero's authored colour as both the inner stop and the outer stop (darkened 45 %). This caused the gradient to carry the hero's team-identity hue, competing with the Team/Role overlays.

`desaturateColor(hex)` converts the hero colour's perceived luminance (using the standard BT.709 weights: `0.2126R + 0.7152G + 0.0722B`) to a point on the design system's warm paper ramp: `--paper-ghost #4a463e` at luminance 0 → `--paper #e8e2d4` at luminance 255. The result is always a warm neutral that reads as "range information" rather than "hero identity."

### Ring Collision Clipping

Reference rings at `falloffStart` and `falloffEnd` are now drawn inside a `ctx.save()` / `ctx.clip()` / `ctx.restore()` block that uses the collision-clipped polygon as its clip region. The clip is established by rebuilding the polygon path from `poly` and calling `ctx.clip()` before the arc draws. After `ctx.restore()` (which undoes the clip), the outer polygon outline is drawn normally against the full canvas. This mirrors the same collision geometry that clips the gradient fill.

---

## 3. Middle-Click Pan

`simCanvas.mousedown` previously guarded all logic with `if (e.button !== 0) return`. A new block before this guard checks `e.button === 1`:

```js
if (e.button === 1) {
  e.preventDefault();          // suppress browser autoscroll anchor
  state.simDrag = {
    kind: 'pan',
    panStart: { x: e.clientX - state.offset.x, y: e.clientY - state.offset.y },
    fromMiddleClick: true,
  };
  simCanvas.style.cursor = 'grabbing';
  return;
}
```

The existing mousemove `kind === 'pan'` branch drives the offset the same way it does for Camera-mode left-drag. On `mouseup`, the `fromMiddleClick` flag prevents the Camera mode `grab` cursor from being set when the user wasn't in Camera mode. An `auxclick` listener (`e.button === 1`) calls `e.preventDefault()` to block the browser from following any middle-clicked element as a link.

---

## 4. Ranges Layer Toggle

`state.showRanges = true` (default ON). The Ranges button sits in `sim-statusbar-mid-layers` as a `sim-tool-btn active` button (`id="sim-tool-ranges"`). `setSimTool('ranges')` flips the boolean; `refreshSimToolButtons` keeps the `active` class in sync.

In `drawSingleThreat`, two blocks are gated:

1. `if (poly.length > 1 && state.showRanges !== false)` — the entire SOI aura polygon (fill + falloff gradient + reference rings + outline).
2. `if (t.falloffM != null && t.falloffM > 0 && state.showRanges !== false)` — the outer dashed falloff ring.

When Ranges is off, hero body dots remain visible (the core circle draw at the bottom of `drawSingleThreat` is unaffected), the focus wedge remains visible (separate block), and selection handles remain visible (rendered after the threat loop in `renderThreats`).
