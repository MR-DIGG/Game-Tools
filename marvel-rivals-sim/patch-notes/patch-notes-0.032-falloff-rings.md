# v0.032 — Stepped Falloff Rings & Artificial-80m Smooth Fade

## 1. Why this patch exists

Between v0.025 and v0.030 the visualiser drew falloff information as a smooth
radial gradient inside the SOI polygon. v0.025 used the hero's authored colour
for the gradient; v0.030 replaced that with a desaturated paper-ramp colour so
the gradient would read as range information rather than team identity.

Both approaches share the same defect: the falloff render path hard-codes its
own hue and **ignores the Team and Role overlay states**. Toggling Team or Role
on the bottom bar should tint the SOI of every hero to the relevant team/role
colour, but heroes with falloff stayed paper-coloured no matter what — the
overlay simply did not reach them. v0.032 repairs the inconsistency.

The repair also takes the opportunity to switch the visual language from a
continuous gradient to a **stepped ring** system, which encodes the actual
damage-loss math more legibly: one ring per 5 % of damage lost, with a
consistent darkening step between heroes so that "two rings dark" means the
same thing on Phoenix as it does on Adam Warlock.

## 2. Render pipeline

The SOI render block in `drawSingleThreat` now runs in two phases. Phase 1
resolves a base aura colour and an alpha pair from the overlay state; phase 2
chooses one of three render paths based on the hero's primary.

### 2.1 Phase 1 — Resolve overlay colour

```
state.roleOverlay  → auraBase = roleToAuraColor(t.heroRole)
                     auraFillAlpha = 0.10 (0.18 selected)
                     auraStrokeAlpha = 0.50 (0.80 selected)

state.teamOverlay  → auraBase = (t.team === 'B') ? '#C8AA3A' : '#4A80D4'
                     auraFillAlpha = 0.09 (0.16 selected)
                     auraStrokeAlpha = 0.46 (0.75 selected)

(neither)          → auraBase = '#B8B0A0'
                     auraFillAlpha = 0.05 (0.10 selected)
                     auraStrokeAlpha = 0.28 (0.50 selected)
```

These three triples are the same `(fill, stroke)` values the old non-falloff
branch used. They are the **bright standard**: the shade a melee character
fills their entire SOI with.

### 2.2 Phase 2 — Choose render path

`primaryFalloffInfo(heroDef)` returns `{ startM, endM, maxRangeM, lossPct }`
when the primary defines `falloffStart` + `falloffEnd`, and `null` otherwise.
`isArtificialEightyMeter(heroDef)` returns true when the primary has no falloff
window but its `maxRange` or `range` is 80 m.

```
fallInfo truthy            → stepped falloff rings   (§3)
artificial80 truthy        → smooth bright→invisible (§4)
otherwise                  → flat bright-standard fill (unchanged from v0.030)
```

Both falloff branches are gated on `showPrimaryFalloff` (i.e. the threat's
`selectedAbility` is `'primary'` or empty). Selecting a different ability in
the hero popout falls back to the flat path with the ability's own `influenceM`.

## 3. Stepped falloff rings

### 3.1 The math

```
numRings = round(lossPct / 5)
ringWidthM = (endM − startM) / numRings
ring i (1 ≤ i ≤ numRings):
  inner radius = startM + (i − 1) · ringWidthM
  outer radius = startM + i · ringWidthM
  shade        = darkenColor(auraBase, i · 0.05)
```

So each ring is `5 %` of the damage-loss window, and is shaded `5 %` darker
than the ring inside it. This makes the darkening step a property of the
*system*, not the *hero* — two rings dark on Phoenix (75 % min damage) reads
the same as two rings dark on Adam Warlock (60 % min damage) even though the
total ring count differs.

### 3.2 How it's drawn

The rings are baked into a **single radial gradient** that runs from `r=0` to
`r=mToCells(maxRangeM) × bp` (pixels). Hard step transitions are produced by
adding two `addColorStop` calls at nearly-identical fractional positions:

```js
const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rMaxPx);

// Inner solid band (bright standard, full damage)
grad.addColorStop(0,     colorWithAlpha(auraBase, auraFillAlpha));
grad.addColorStop(sFrac, colorWithAlpha(auraBase, auraFillAlpha));

// One pair of stops per ring — same colour both ends, tiny epsilon
// on the inner stop seeds the next-darker shade right at the boundary.
for (let i = 1; i <= numRings; i++) {
  const r0 = sFrac + (i − 1) · ringFracW + 0.00001;
  const r1 = sFrac + i · ringFracW;
  const shade = darkenColor(auraBase, i × 0.05);
  grad.addColorStop(r0, colorWithAlpha(shade, auraFillAlpha));
  grad.addColorStop(r1, colorWithAlpha(shade, auraFillAlpha));
}

// Tail at floor shade out to maxRange (same shade as last ring)
const floorShade = darkenColor(auraBase, numRings × 0.05);
grad.addColorStop(1, colorWithAlpha(floorShade, auraFillAlpha));
```

The single gradient fill avoids alpha-overdraw artefacts that layered disks
would suffer. The fill is then taken by `ctx.fill()` against the
collision-clipped polygon path that was just constructed at the top of the
render block, so walls still cut the falloff rings exactly as they cut every
other SOI shape.

A single outline at the floor shade is stroked over the polygon to mark the
outer edge.

### 3.3 Per-hero ring count

The table below enumerates every hero whose primary feeds `primaryFalloffInfo`
in the current roster.

| Hero | Window | Min dmg | Rings | Ring width |
|---|---|---|---|---|
| Adam Warlock        | 20 → 40 m | 60 % | 8  | 2.5 m |
| Black Widow         | 10 → 20 m | 50 % | 10 | 1.0 m |
| Deadpool (Vanguard) | 15 → 30 m | 50 % | 10 | 1.5 m |
| Deadpool (Duelist)  | 18 → 30 m | 80 % | 4  | 3.0 m |
| Doctor Strange      | 10 → 20 m | 80 % | 4  | 2.5 m |
| Elsa Bloodstone     | 20 → 30 m | 70 % | 6  | 1.667 m |
| Hela                | 18 → 30 m | 70 % | 6  | 2.0 m |
| Human Torch         | 15 → 20 m | 60 % | 8  | 0.625 m |
| Jeff the Shark      | 15 → 30 m | 65 % | 7  | 2.143 m |
| Luna Snow           | 20 → 40 m | 70 % | 6  | 3.333 m |
| Magik               | 4.5 → 6.5 m | 50 % | 10 | 0.2 m |
| Moon Knight         | 30 → 50 m | 50 % | 10 | 2.0 m |
| Phoenix             | 10 → 30 m | 75 % | 5  | 4.0 m |
| Psylocke            | 15 → 30 m | 70 % | 6  | 2.5 m |
| Scarlet Witch       | 10 → 20 m | 90 % | 2  | 5.0 m |
| Star-Lord           | 10 → 25 m | 65 % | 7  | 2.143 m |
| Storm               | 15 → 30 m | 60 % | 8  | 1.875 m |
| The Punisher        | 20 → 40 m | 85 % | 3  | 6.667 m |
| Ultron              | 20 → 30 m | 75 % | 5  | 2.0 m |
| Winter Soldier      | 20 → 40 m | 70 % | 6  | 3.333 m |

Magik and Scarlet Witch have `maxRange` anchored to `falloffEnd` (6.5 m and
20 m respectively), so they have no "tail" beyond the last ring — the
gradient ends exactly at the outermost ring boundary. Every other hero has
the standard 80 m envelope and a tail held at the floor shade.

## 4. Artificial-80m smooth fade

`isArtificialEightyMeter(h)` is true for primaries with:

```
falloffStart == null  &&  falloffEnd == null  &&
(maxRange or range)  matches /^80(?:\.0+)?\s*m/
```

The current roster heroes this catches are: Deadpool (Strategist), Hawkeye,
Mantis, Namor, Peni Parker, Rocket Raccoon, Squirrel Girl, Loki. Each of
these was given an 80 m envelope by v0.026 because their real in-game primary
is an AOE / sphere / no-range attack and the visualiser needed *some* circle
to draw.

The render path:

```js
const rMaxPx = mToCells(80) × bp;
const grad   = ctx.createRadialGradient(cx, cy, 0, cx, cy, rMaxPx);
grad.addColorStop(0, colorWithAlpha(auraBase, auraFillAlpha));  // bright standard
grad.addColorStop(1, 'rgba(0,0,0,0)');                           // invisibly dark
ctx.fillStyle = grad;
ctx.fill();
// No outline — the visual is intended to dissolve at the rim.
```

This produces a continuous fade from the bright standard at the centre to
fully transparent at 80 m. There are no rings and no hard steps — visually
signalling "the exact range of this attack is undefined; treat the SOI as a
field of effect that fades into uncertainty". Crucially, the outer outline
is omitted because a stroked perimeter would re-impose the hard boundary
the fade is meant to deny.

## 5. Helpers added & touched

| Name | Status | Purpose |
|---|---|---|
| `primaryFalloffInfo(h)`        | updated | Now also returns `lossPct = 100 − falloffMinDmg %`, used to derive ring count. |
| `isArtificialEightyMeter(h)`   | new     | Detects no-falloff primaries whose only published range is 80 m. |
| `desaturateColor(hex)`         | dead    | No longer called by the renderer. Retained as a utility; comment notes deprecation. |
| `darkenColor(hex, amount)`     | reused  | Now called per-ring with `i · 0.05` to walk the shade ramp. |

## 6. Compatibility & invariants preserved

- The collision-clipped influence polygon is built by `buildInfluencePolygon(t)`
  exactly as before; both new render paths fill *that* polygon, so wall cuts
  behave identically across falloff, artificial-80m, and flat heroes.
- The dashed per-instance `t.falloffM` outer ring (an unrelated authored field)
  still draws on top of the SOI at its original alpha and dash pattern.
- The Focus wedge, the hero body circle, the HP→diameter scaling, and the
  selection halo are all unchanged.
- Selecting a non-primary ability still suppresses both falloff render paths
  via `showPrimaryFalloff` and falls through to the flat bright-standard fill.
- The Ranges toggle still hides the whole SOI when off.

## 7. Tuning knobs

The two magic numbers live at the top of the stepped-ring branch in
`drawSingleThreat`:

```js
const FALLOFF_STEP_PCT       = 5;     // one ring per N % of damage lost
const FALLOFF_DARKEN_PER_5PCT = 0.05; // each ring is this much darker than the last
```

If a future patch wants finer rings, drop `FALLOFF_STEP_PCT` to 2.5 (every
2.5 %); the visual will gain twice as many rings per hero. If the contrast
between bands feels too subtle, raise `FALLOFF_DARKEN_PER_5PCT` to 0.06 or
0.07 — at 0.10 you exit the displayable range for high-loss heroes (10
rings × 0.10 = 100 %, i.e. the floor band reaches pure black).
