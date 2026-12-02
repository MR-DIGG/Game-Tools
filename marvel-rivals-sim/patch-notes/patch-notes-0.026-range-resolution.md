# v0.026 — Roster Range Resolution

## 1. Background

v0.025 introduced the primary-falloff gradient renderer and flagged 17 heroes whose primary attacks didn't fit the canonical `maxRange + falloffStart + falloffEnd` pattern. v0.026 walks through every one of those heroes and applies the author's resolution decisions, then formalises two new schema conventions that came out of the process:

1. The **two-mode primary** pattern (primary + secondary as swappable attack modes).
2. The **`dataOnly` archival sub-object** for fields the visualiser intentionally ignores.

The visualiser code itself only changed in one place: `renderHeroPopout`'s `skipKeys` set gained `'dataOnly'`. Every other behaviour fell out of the v0.025 system unchanged.

## 2. New Authored Primaries

### 2.1 Storm — Wind Blade

```js
primary: {
  name: 'Wind Blade',
  type: 'Damage',
  desc: 'Launch forward-piercing Wind Blades.',
  casting: 'Projectile that fires in a straight trajectory',
  projSpeed: '150m/s',
  dmg: '55 per round',
  maxRange: '80m',
  falloffStart: '15m',
  falloffEnd: '30m',
  falloffMinDmg: '60%',
  rof: '2 rps',
  ammo: 12,
  crit: false,
  special: 'Wind Blade pierces through enemies',
}
```

Standard ranged falloff hero. The renderer paints the v0.025 gradient automatically: solid Storm-grey-blue inside 15 m, gradient transition 15→30 m, dark band 30→80 m.

### 2.2 Wolverine — Savage Claw

```js
primary: {
  name: 'Savage Claw',
  type: 'Damage',
  desc: '…',
  casting: 'Melee',
  dmg: '15 per strike',
  percentageDmg: "1.5% of target's Max HP per strike, +0.057% per Rage point",
  range: '3.5m',
  interval: 'Hits 1–3: 0.27s/hit; hit 4: 0.84s from hit 3',
}
```

No falloff, no maxRange — a clean melee primary. `extractFirstRangeMFromObj` picks `range: '3.5m'`, so the placed Wolverine entity gets an `influenceM` of 3.5 m. The new `percentageDmg` field is preserved as-is; it's display-only.

## 3. The Two-Mode Primary Pattern

Some heroes have a "primary" that's really two attacks the player swaps between in-game. The visualiser handles this by filing the two modes as `primary` and `secondary`. The popout already supports radio-selection between `primary`, `secondary`, and each numbered ability — so the user can switch the SOI live without any new UI.

### 3.1 Captain America

```js
primary: {
  name: 'Sentinel Strike — Melee',
  range: '4m',  …
},
secondary: {
  name: 'Sentinel Strike — Shield Throw',
  range: '25m',
  projSpeed: '60m/s',
  ricochets: 4,
  ammo: '4 throws',  …
},
abilities: [
  { name: 'Vibranium Energy Saw', key: 'E', range: '25m', … },
],
```

Placing Captain America gets you a 4 m SOI by default (the melee mode is `primary`). Picking the Shield Throw row in the popout expands the SOI to 25 m. Picking the new Vibranium Energy Saw ability also gives 25 m.

### 3.2 Spider-Man

```js
primary: {
  name: 'Spider-Power — Punches',
  range: '3m',  …
},
secondary: {
  name: 'Spider-Power — Flying Kick',
  range: '4m',  …
},
```

Punches by default (3 m); Flying Kick when selected (4 m).

### 3.3 Authoring guidance

Use this pattern when **both** of the following are true:
- The hero has two distinct attack modes that share a "family name" (Sentinel Strike, Spider-Power).
- The two modes have meaningfully different ranges, so the SOI needs to swap when the user picks one.

Don't use it when the modes only differ on a single stat — Black Widow's scoped/unscoped damage uses the inline-suffix pattern instead (`PRIMARY_DMG_SCOPED`, `PRIMARY_FALLOFF_MODE: 'unscoped only'`) because the range is the same in both modes.

## 4. The `dataOnly` Archival Sub-object

### 4.1 Motivation

For heroes whose source data has a real number we don't want to render, the choice was: rename the key (ugly), delete the key (loses data), or move it to a sub-object the renderer skips. Option 3 won.

### 4.2 Spec

```js
primary: {
  name: 'X',
  // … active fields the renderer reads …
  maxRange: '80m',
  dataOnly: {
    // … fields the renderer ignores. Same key names as the active set so a
    // reader can mentally substitute them in if they want the "raw" data.
  },
}
```

The renderer's behaviour:
- `extractFirstRangeMFromObj` iterates `Object.keys(obj)` for the keys `maxRange`, `range`, and any `*Range`. It does NOT recurse into `dataOnly`, so the archived `range` inside `dataOnly` is unreachable.
- `primaryFalloffInfo` reads `p.falloffStart` / `p.falloffEnd` / `p.maxRange` directly off the primary. It does NOT recurse into `dataOnly`, so the archived falloff values are unreachable.
- `renderHeroPopout` builds rows from `Object.entries(item.obj).filter(([k]) => !skipKeys.has(k))`. `'dataOnly'` was added to `skipKeys`, so the sub-object never appears as a row.

The net effect: `dataOnly` is invisible at runtime but is preserved verbatim in the file. Anyone reading the file gets the full picture.

### 4.3 Per-hero application

| Hero | What moved to `dataOnly` | Why |
|---|---|---|
| **Loki** | `range: '3m sphere'`, `falloffStart: '0.5m'`, `falloffEnd: '2.5m'`, `falloffMinDmg: '80%'` | 3 m AOE + sub-falloff doesn't fit the linear gradient model. |
| **Magneto** | `dmgField: '40 at center, 50% at 3m radius'`, `range: '1m sphere on impact, expanding to 3m sphere at max distance (25m)'` | On-impact explosion is non-modelled; primary uses a clean 25 m envelope. |
| **Peni Parker** | `range: '1.5m sphere'` | On-impact sphere is non-modelled; primary uses 80 m envelope. |
| **Rocket Raccoon** | `range: '5m sphere'` | On-impact heal sphere is non-modelled; primary uses 80 m envelope. |
| **Squirrel Girl** | `range: '3m sphere'`, `falloffStart: '0m'`, `falloffEnd: '3m'`, `falloffMinDmg: '70%'` | Internal 0–3 m falloff inside an explosion sphere — non-modelled. Primary uses 80 m envelope. |

### 4.4 Heroes NOT using `dataOnly`

For Magik and Scarlet Witch, the source data fits the visualiser model — they just use a non-80 m envelope. So their falloff stays in the active fields, with `maxRange` anchored to `falloffEnd`:

- **Magik**: `maxRange: '6.5m'`, `falloffStart: '4.5m'`, `falloffEnd: '6.5m'`. The gradient renders inside a 6.5 m circle.
- **Scarlet Witch**: `maxRange: '20m'`, `falloffStart: '10m'`, `falloffEnd: '20m'`. The gradient renders inside a 20 m circle. The cylinder shape (`range: '3m radius × 20m cylinder'`) is preserved as the descriptive `range` field, which the popout displays but the renderer ignores.

These produce a "collapsed-tail" gradient: the outer flat band has zero width because `eFrac == 1.0` in the gradient stops calculation. The renderer's existing `Math.min(1, fallInfo.endM / fallInfo.maxRangeM)` clamp handles this correctly.

## 5. Heroes That Got a Plain `range` Field

Per the user rule "heroes without listed range get 80 m":

| Hero | Primary | Before | After |
|---|---|---|---|
| **Deadpool (Strategist)** | Dual Desert Eagles (Strategist) | no range | `range: '80m'` |
| **Hawkeye** | Piercing Arrow | no range | `range: '80m'` |
| **Mantis** | Life Energy Blast | no range | `range: '80m'` |
| **Namor** | Trident of Neptune | no range | `range: '80m'` |

None of these have falloff data, so no gradient renders. They get a flat 80 m team/role/neutral aura.

## 6. White Fox — Direct Range Wins

White Fox's primary had two range fields (`rangeDirect: '35m'`, `rangeBounce: '6m'`). The v0.025 helper would walk the keys and pick whichever appeared first — fragile. v0.026 adds an explicit `range: '35m'` at the top of the primary so the helper hits exact-match priority (step 2 of `extractFirstRangeMFromObj`) and never walks the suffixed keys. `rangeDirect` and `rangeBounce` are kept for reference; they're shadowed by the explicit `range`.

## 7. Moon Knight — No Change Needed

Moon Knight already had `maxRange: '80m'` from v0.025 and a standard 30–50 m falloff window. The `bounceRange: '7m'` field is reachable by step 3 of the helper, but step 1 (maxRange) hits first, so the bounce range never gets picked up as the SOI. No edits required.

## 8. Renderer-side Change

```js
const skipKeys = new Set(['name', 'desc', 'tag', 'dataOnly']);
```

Added `'dataOnly'` to the popout's `skipKeys` set. Without this, the popout would render a literal row reading "Data Only: [object Object]" for every primary that uses the new convention. With it, the sub-object is invisible at runtime — exactly the archival behaviour the convention requires.

## 9. Verification Pointers

After this patch, sanity checks a future agent (or reader) can run:

- Place a Storm entity — should show the v0.025 gradient with stops at 15/80 and 30/80.
- Place a Wolverine entity — should show a flat 3.5 m SOI, no gradient.
- Place Captain America, open the popout, click `Sentinel Strike — Shield Throw` — SOI should grow from 4 m to 25 m. Click back to `Sentinel Strike — Melee` — SOI shrinks back to 4 m.
- Place Spider-Man, open the popout, click `Spider-Power — Flying Kick` — SOI grows from 3 m to 4 m.
- Place Magik — gradient should render inside a 6.5 m circle (the gradient's outer band collapses to zero width at `eFrac = 1.0`).
- Place Loki, open the popout — should see Mystical Missile as the primary, Doppelganger as an ability row. No `dataOnly` row anywhere.
- Place Squirrel Girl — should see an 80 m SOI with no gradient (the falloff is archived).
