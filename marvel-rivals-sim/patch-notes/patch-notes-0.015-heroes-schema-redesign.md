# Patch v0.015 — Heroes Schema Redesign & Full Roster Expansion

Companion detail file for the v0.015 entry in `PATCH_NOTES.md`. This patch is a breaking internal redesign of the `heroes.js` data schema. No simulation behaviour changed — only what is stored on each hero and how it is structured. Any subsequent patch that reads hero data (ability-driven SOI in v0.016, role overlay in v0.020, etc.) builds on the schema introduced here.

---

## 1. What was removed from the schema

The v0.013 / v0.014 schema carried five fields that no longer exist on any roster entry:

| Removed field | Former purpose | Why removed |
|---|---|---|
| `influenceM` | Sphere-of-influence radius derived from primary range | Approximation; v0.016 derives SOI from selected ability data instead |
| `falloffM` | Outer falloff ring radius | Same — now embedded in `primary.falloffEnd` as a raw string |
| `focusAngleDeg` | Focus-wedge angle default (always 103) | Unused constant; no per-hero meaning |
| `class` | Alias for Role used by the dropdown | Replaced by `role` which uses the game's own terminology |
| `type` (flat, string) | Alias for Playstyle | Replaced by `type` as an array (see §3) |

`HERO_DEFAULTS` was stripped to a single field: `color: '#cdc4b0'`. The old defaults (`influenceM: 7`, `falloffM: null`, `focusAngleDeg: 103`, `class: 'tank'`, `type: 'melee'`) are gone entirely.

The two placeholder heroes — `number-1` and `number-2` — were also deleted.

---

## 2. Top-level hero shape

Every entry now carries these flat fields:

```
id       — stable kebab-case string; used for lookups and save files
name     — display name; must be unique; the roster dropdown alphabetises by this
color    — hex colour applied to the placed body in the simulation view
hp       — integer base health pool; display only, no sim behaviour yet
role     — 'Vanguard' | 'Duelist' | 'Strategist'; drives role overlay color (v0.020+)
playstyle — 'Melee' | 'Ranged' | 'Midrange'; display only
type     — array of combat archetype strings, e.g. ['Poke'], ['Dive', 'Brawl']
```

`role`, `playstyle`, `type`, and `hp` carry no simulation behaviour at this patch — they are stored so future patches can read them without a data migration.

---

## 3. The `primary` object

Every hero has a `primary` sub-object representing their main attack. Fields vary by hero archetype; none are required by the schema. All are display-only.

**Fields present on most heroes:**

| Key | Type | Example |
|---|---|---|
| `name` | string | `'Quantum Magic'` |
| `type` | string | `'Damage'`, `'Damage/Healing'` |
| `dmg` | number or string | `60` or `'26 per slash'` |
| `rof` | number or string | `2`, `'0.83 rps'` |
| `ammo` | number or string | `15`, `'Infinite'` |
| `crit` | boolean | `true`, `false` |
| `range` | string | `'7m'`, `'4.5m'` |
| `falloffStart` | string | `'20m'` |
| `falloffEnd` | string | `'40m'` |
| `falloffMinDmg` | string | `'60%'` |

**Conditional / archetype-specific fields:**

| Key | When used |
|---|---|
| `interval` | Melee — time between hits rather than rounds-per-second |
| `projSpeed` | Projectile weapons where travel time matters |
| `dmgScoped` | Scoped-only damage (e.g. Black Widow's rifle) |
| `falloffMode` | When falloff applies only in a specific mode (`'unscoped only'`) |
| `casting` | Channeled or special-cast weapons (`'Channeled'`, `'Cylindrical spell field'`) |
| `meleeDmg` / `shieldDmg` | Split-mode weapons (Captain America's Sentinel Strike) |
| `dmgMin` / `dmgMid` / `dmgMax` | Energy-scaled weapons (Emma Frost's Telepathic Pulse) |
| `special` | One-line note for mechanics that don't fit a standard field |

Naming conventions for all keys follow `variable_naming_system.md` — camelCase in JS, corresponding to the `ALL_CAPS_SNAKE_CASE` field names defined in the document.

---

## 4. The `secondary` object

Applies only to heroes with a distinct alternate attack weapon (currently only Blade). Shape mirrors `primary`. At v0.015, only `id: 'blade'` carries a `secondary`:

```js
secondary: {
  name: "Hunter's Shotgun",
  type: 'Damage',
  initialDmg: 45,
  initialRange: '8m',
  initialSpeed: '180m/s',
  shrapnelCount: 11,
  shrapnelDmg: '8 per hit',
  shrapnelSpeed: '150m/s',
  falloffStart: '15m',
  falloffEnd: '30m',
  falloffMinDmg: '50%',
},
```

---

## 5. The `abilities` array

Each hero that has documented abilities carries an `abilities` array of objects. Order follows the original data source. Fields within each ability object are all optional — only those that apply to the specific ability are present.

**Common fields:**

| Key | Meaning |
|---|---|
| `name` | Ability display name |
| `tag` | `'Ultimate'` or `'Passive'` — omitted for normal abilities |
| `desc` | Plain-English description (1–2 sentences) |
| `dmg` | Damage value or expression |
| `heal` | Healing value |
| `hot` | Healing over time |
| `dot` | Damage over time |
| `range` | Effective range; shape is embedded in the value string (`'35m sphere'`, `'10m sphere'`) |
| `duration` | How long the effect lasts |
| `cd` | Cooldown |
| `cost` | Energy/ult charge cost |
| `special` | One-line note for unique mechanics |

**Ability-specific fields (unique to one hero or mechanic):**

| Key | Hero | Meaning |
|---|---|---|
| `revivalHp` | Adam Warlock / Karmic Revival | HP percentage restored on revival |
| `selfHeal` | Adam Warlock / Avatar Life Stream | Heal applied to Adam when bouncing |
| `bounces` | Adam Warlock / Avatar Life Stream | Number of chain bounces |
| `maxSharedDmg` | Adam Warlock / Soul Bond | Damage cap before link breaks |
| `hitDmg` | Angela / Divine Judgement | Damage on initial dive hit |
| `zoneRadius`, `zoneHeight`, `zoneShape` | Angela, Black Cat | Zone geometry |
| `speedBoost` | Angela / Divine Judgement, Gambit / Royal Flush | Movement speed bonus |
| `bonusHpSelf`, `bonusHpAllies`, `bonusHpMax` | Angela / Divine Judgement | Bonus health granted per hit |
| `fortuneCost` | Black Cat / Mento-Fish | Fortune resource cost |
| `projSpeed` | Black Cat / Mento-Fish | Projectile travel speed |
| `slow` | Black Cat / Mento-Fish | Slow percentage applied |
| `rangeLength`, `rangeWidth`, `rangeHeight`, `rangeShape`, `angle` | Black Panther / Bast's Descent | Cuboid range geometry |
| `kickDmg`, `kickRange`, `flyingKickDmg`, `flyingKickRange` | Black Widow / Edge Dancer | Two-part kick combo values |
| `stun` | Black Widow / Edge Dancer | Stun duration |
| `window` | Black Widow / Edge Dancer | Follow-up window duration |
| `rampTime`, `blindRangeStart`, `blindRangeMin`, `furyRecovery` | Daredevil / Let the Devil Out | Ramping blind/damage parameters |
| `soulDuration` | Doctor Strange / Eye of Agamotto | How long separated Souls persist |
| `instantHeal`, `dmgBoost`, `dmgInterval`, `ultAccel` | Gambit / Ragin' Royal Flush | Buff parameters |

---

## 6. The 16-hero roster at v0.015

| id | Name | Role | Playstyle |
|---|---|---|---|
| `adam-warlock` | Adam Warlock | Strategist | Ranged |
| `angela` | Angela | Vanguard | Melee |
| `black-cat` | Black Cat | Duelist | Melee |
| `black-panther` | Black Panther | Duelist | Melee |
| `black-widow` | Black Widow | Duelist | Ranged / Point Blank |
| `blade` | Blade | Duelist | Midrange / Melee |
| `captain-america` | Captain America | Vanguard | Melee |
| `cloak-and-dagger` | Cloak & Dagger | Strategist | Midrange |
| `daredevil` | Daredevil | Duelist | Melee |
| `deadpool-strategist` | Deadpool (Strategist) | Strategist | Midrange |
| `deadpool-vanguard` | Deadpool (Vanguard) | Vanguard | Midrange |
| `deadpool-duelist` | Deadpool (Duelist) | Duelist | Midrange |
| `doctor-strange` | Doctor Strange | Vanguard | Midrange |
| `elsa-bloodstone` | Elsa Bloodstone | Duelist | Midrange |
| `emma-frost` | Emma Frost | Vanguard | Midrange |
| `gambit` | Gambit | Strategist | Midrange |

Deadpool's three entries share the same `color: '#E05B5E'` and `id` prefix; they are treated as distinct roster entries with different HP, role, and primary stats.

---

## 7. `variable_naming_system.md`

A new `variable_naming_system.md` was created in the project root alongside `DESIGN_SYSTEM.md`. It documents the `ALL_CAPS_SNAKE_CASE` naming conventions used in the raw hero data text format (the format heroes are authored in before being transcribed into JS objects): prefix namespacing (`HERO`, `PRIMARY`, `SECONDARY`, `ABILITY_#`), abbreviation rules (`DMG`, `CD`, `ROF`, `HP`, `HOT`, `DOT`), conditional field inclusion, mode-suffix patterns (`PRIMARY_MELEE_DMG`, `PRIMARY_SHIELD_DMG`), and ability-specific qualifier patterns (`ABILITY_#_BONUS_HP_SELF`, `ABILITY_#_BONUS_HP_ALLIES`). The document was provided by the project author and transcribed verbatim.

---

## 8. What was not changed

- `window.heroById(id)` — logic unchanged; still returns `Object.assign({}, HERO_DEFAULTS, found)`.
- `window.rosterAlphabetised()` — logic unchanged; still sorts `window.HEROES` A→Z by `name`.
- The `<script src="heroes.js">` load order in `index.html` — unchanged.
- Simulation rendering, entity placement, and save/load — unchanged. The new fields on hero roster entries are ignored by all v0.015 runtime code.
