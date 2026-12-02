# v0.025 — Primary-Falloff Gradient System & Role Canonicalisation

## 1. Background

Through v0.020 → v0.024 the visualiser treated a hero's sphere of influence (SOI) as a single radius (`influenceM`) drawn either as a flat neutral wash, a team-tinted wash, or a role-tinted wash, with an optional dashed outer ring when a per-instance `falloffM` was set. The per-hero falloff data in `heroes.js` (`falloffStart`, `falloffEnd`, `falloffMinDmg`) existed in the data file but did not influence the canvas — only ability-selection used it indirectly. v0.025 wires that data into the render.

In parallel, the legacy word *class* (and its three legacy values *tank*, *damage*, *support*) had been slowly leaking through the codebase under the renamed alias `heroClass`. The MarvelRivals roster uses Roles (Vanguard / Duelist / Strategist), so v0.025 finishes the renaming and removes "Class" from every UI surface.

## 2. Roles, Not Classes

### 2.1 The three canonical roles

```
Vanguard    — front-line / damage-soak
Duelist     — primary damage dealer
Strategist  — heal / utility
```

These are the only legal values for `hero.role` in `heroes.js`. Legacy keywords are mapped on read:

| Legacy term | Canonical role |
|---|---|
| `tank`      | Vanguard |
| `damage`    | Duelist |
| `dps`       | Duelist |
| `support`   | Strategist |

### 2.2 Two new helpers

In `index.html`, near the SIM Hero Helpers block:

```js
function normalizeRoleString(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return 'Hero';
  if (s.includes('vanguard') || s.includes('tank'))      return 'Vanguard';
  if (s.includes('strategist') || s.includes('support')) return 'Strategist';
  if (s.includes('duelist') || s.includes('damage') || s.includes('dps')) return 'Duelist';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function heroRoleOf(h) {
  if (!h) return 'Hero';
  return normalizeRoleString(h.role || h.class);
}
```

Every UI surface that previously read `t.heroClass` / `h.role.replace(/support/gi, 'Strategist')` now goes through `heroRoleOf(h)` (for hero defs) or reads `t.heroRole` directly (for placed entities).

### 2.3 Entity field rename: `heroClass → heroRole`

`entityFromHero(heroId, x, y, collision)` now writes `heroRole: normalizeRoleString(h.role)` instead of `heroClass: (h.role || h.class || 'hero').replace(...)`. The `backfillHeroFields(t)` migration runs at study-load and on every refresh of the edit panel; for any saved entity that lacks `t.heroRole`, it reads from the chain `t.heroRole || t.heroClass || t.class || t.role` and writes the canonical role back, then deletes the legacy `heroClass` and `class` keys.

### 2.4 Edit panel cleanup

The right-side Hero Edit panel lost three rows:

1. **Body Colour** — was an `<input type="color">` that wrote to `t.color`. Removed because the central body circle now reads exclusively from `heroLookup(t.heroId).color`. The associated CSS rules for `.se-color` are kept (no `.se-color` element renders any more, but the rules are harmless dead style).
2. **Class** — a free-text field that wrote to `t.heroClass`. Removed entirely.
3. **Type** — a free-text field that wrote to `t.heroType`. Removed entirely. The panel header still calls itself `(t.heroRole).toUpperCase()` which is now the canonical role name.

The DOM lookups `seColor`, `seColorVal`, `seClass`, `seType` are now `const … = null` stubs so any leftover reference in the file degrades to a noop rather than throwing.

### 2.5 Hero popout stats grid

Order is now **Role → Playstyle → Type → HP**, matching the user's specification. Array-valued playstyle/type (e.g. `playstyle: ['Ranged', 'Point Blank']`) are joined with `, ` for display. Role is read through `heroRoleOf(h)` so legacy authoring still renders correctly.

## 3. Primary-Falloff Gradient

### 3.1 Data-side invariant

Any primary attack that publishes both `falloffStart` and `falloffEnd` **must** also publish `maxRange: '80m'`. This is the canonical envelope for a falloff weapon: full damage holds up to `falloffStart`, scales down through the `falloffStart → falloffEnd` window, then clamps to `falloffMinDmg` from `falloffEnd` out to `maxRange = 80m`.

In v0.025 the following 16 heroes received `maxRange: '80m'` inserted directly before `falloffStart` in their `primary{}`:

```
Adam Warlock           Doctor Strange         Luna Snow
Black Widow            Elsa Bloodstone        Moon Knight
Deadpool (Vanguard)    Hela                   Phoenix
Deadpool (Duelist)     Human Torch            Psylocke
                       Jeff the Shark         Star-Lord
                                              The Punisher
                                              Ultron
```

### 3.2 Renderer-side logic

`primaryFalloffInfo(h)` (new) inspects a hero definition and returns either:

```js
{ startM: 20, endM: 40, maxRangeM: 80 }   // numeric metres
```

or `null` when the primary lacks one of the three keys. In `drawSingleThreat`, the descriptor is consulted once per draw call:

```js
const heroDef = heroLookup(t.heroId);
const showPrimaryFalloff = (!t.selectedAbility || t.selectedAbility === 'primary');
const fallInfo = showPrimaryFalloff ? primaryFalloffInfo(heroDef) : null;
```

If `fallInfo` is truthy, the SOI polygon is filled with a canvas radial gradient anchored at the entity's screen-space centre, ranging from `0` to `mToCells(maxRangeM) × bp` pixels:

```
stop 0                          → colorWithAlpha(heroColor, aIn)
stop falloffStart / maxRange   → colorWithAlpha(heroColor, aIn)
stop falloffEnd   / maxRange   → colorWithAlpha(darkenColor(heroColor, 0.45), aOut)
stop 1                          → colorWithAlpha(darkenColor(heroColor, 0.45), aOut)
```

With `aIn = 0.18` (`0.26` when selected) and `aOut = 0.10` (`0.16` when selected). The "inner" shade is the hero's authored colour; the "outer" shade is that colour darkened 45 % toward black via the new `darkenColor(hex, amount)` helper.

After the fill, two thin reference rings are drawn at the `falloffStart` and `falloffEnd` distances so the viewer can read where the gradient stops are even at small zoom. Finally, the collision-clipped polygon outline is stroked in the outer (darker) shade so walls visibly cut the aura, just like the non-gradient render path.

### 3.3 Influence-radius wiring

The polygon shape continues to come from `buildInfluencePolygon(t)`, which uses `t.influenceM`. The new behaviour: when an entity is placed and its primary has falloff, `extractFirstRangeMFromObj(h.primary)` returns the parsed `maxRange` value (80 m) — because `maxRange` is now the first key the helper inspects, ahead of `range`. So a falloff hero's placed entity gets `influenceM = 80` automatically, and the polygon is built at 80 m radius. The gradient stops then map the falloff window onto a fraction of that 80 m circle.

### 3.4 What stays the same

- The collision clipping in `buildInfluencePolygon` is unchanged. The gradient is a fill applied to the same polygon, so walls still cut the aura at the same place.
- The Focus wedge (red cone visible when Focus mode is on) is unaffected.
- The dashed `t.falloffM` outer ring is unaffected — it's a separate per-instance manual control that coexists with the gradient.
- Ability selection still works: picking an ability other than Primary in the hero popout sets `t.selectedAbility` to the ability key, which suppresses the gradient (`showPrimaryFalloff` becomes false) and falls back to the flat Team/Role/neutral aura coloured by that ability's range.

## 4. Base Circle Locked to Hero Colour

```js
const baseFill = (heroDef && heroDef.color) || t.color || '#cdc4b0';
```

The 2 m central body circle reads `heroDef.color` first, with `t.color` as a fallback only for save-file compatibility. The Team and Role overlays only shade the outer aura — they never alter the body fill. Selection still lightens the body by 18 % toward white (`lightenColor(baseFill, 0.18)`), unchanged.

## 5. HP → Diameter Scaling (unchanged, verified)

```js
const _heroHp = (heroDef && heroDef.hp) ? heroDef.hp : 250;
const _heroDiamM = 1.0 + Math.min(Math.max(_heroHp - 250, 0), 500) / 500;
const coreR = mToCells(_heroDiamM / 2) * bp;
```

This system was inherited from v0.024. It maps 250 HP → 1.0 m diameter, then linearly to 750 HP → 2.0 m diameter, with anything past 750 HP clamped to 2.0 m. v0.025 only changed the lookup source (now reads through the cached `heroDef`) but the math is identical.

## 6. Open Questions

The following 17 heroes have primaries whose range data didn't fit the canonical pattern. They were **intentionally left unchanged** in v0.025 — to resolve them, the author needs to decide:

### 6.1 No primary at all

- **Storm** — only an ability list, no `primary{}` block. Should her primary be derived from one of the abilities, or filed under a separate "no primary" category?
- **Wolverine** — same situation. No primary block at all.

### 6.2 No range field of any kind

- **Deadpool (Strategist)** — `Dual Desert Eagles (Strategist)` has dmg/heal/rof/ammo but no range and no falloff. What is its effective range?
- **Hawkeye** — `Piercing Arrow` is a charged projectile with `ammo: 'Infinite'` and no range field. Should it default to 80 m, or another value?
- **Mantis** — `Life Energy Blast` has dmg/projSpeed/rof/ammo but no range or falloff. What is its effective range?
- **Namor** — `Trident of Neptune` is an arced projectile with `ammo: 'Infinite'` and no range/falloff.

### 6.3 Multiple range fields (which is the primary?)

- **Captain America** — `Sentinel Strike` has `meleeRange: '4m'` and `shieldRange: '25m'`. Which drives the visualiser SOI?
- **Spider-Man** — `Spider-Power` has `rangePunch: '3m'` and `rangeKick: '4m'`.
- **White Fox** — `Yeowoo Guseul` has `rangeDirect: '35m'` and `rangeBounce: '6m'`.

### 6.4 Falloff on an unusual range

- **Loki** — `Mystical Missile` has `range: '3m sphere'` (an impact AOE) plus falloff `0.5m → 2.5m`. The falloff window is shorter than the range field, which doesn't fit the standard model.
- **Magik** — `Soulsword` is a melee weapon (`range: '6.5m'`) with falloff `4.5m → 6.5m`. Should a melee weapon get the 80 m envelope?
- **Scarlet Witch** — `Chaos Control` is a cylindrical spell field (`range: '3m radius × 20m cylinder'`) with falloff `10m → 20m`. The falloff window extends past the authored range field.
- **Winter Soldier** — `Roterstern` has a projectile (`projSpeed: '180m/s'`) that generates an on-impact field (`rangeField: '5m radius cone, 90° angle'`), plus `falloffStart: '20m'` / `falloffEnd: '40m'`. Should the SOI use the projectile range or the on-impact field range?

### 6.5 AOE / sphere-only primaries (no projectile range)

- **Magneto** — `Iron Volley` has range expressed as a behavioural description: `'1m sphere on impact, expanding to 3m sphere at max distance (25m)'`. The numeric range needs decomposing.
- **Peni Parker** — `Cyber-Web Cluster` has `range: '1.5m sphere'`. Is the SOI the 1.5 m impact sphere, or the projectile travel distance (unstated)?
- **Rocket Raccoon** — `Repair Mode` is a heal-only projectile with `range: '5m sphere'` and no falloff. Should heal-primaries get a different default treatment?
- **Squirrel Girl** — `Burst Acorn` has `range: '3m sphere'` (explosion only) plus falloff `0m → 3m` *inside* the explosion. There is no published projectile-travel range.

Once these decisions are made, the next patch can apply the canonical `maxRange: '80m'` rule (or a per-hero override) and the gradient renderer will pick them up automatically.
