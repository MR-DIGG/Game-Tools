# Hero Data Variable Naming Conventions
## Core Philosophy
The goal was to make every variable self-describing with no ambiguity, while keeping names as short as possible without sacrificing clarity. Any person (or system) reading the raw text file should be able to understand what a variable holds without referencing any external documentation.
Two competing pressures were balanced throughout:
- **Compression** — fewer characters, no redundant words
- **Legibility** — the name should parse instantly on first read
When these two pressures conflicted, legibility won.
---
## Structure: Prefix Namespacing
Every variable is prefixed by its logical group. This creates implicit structure without requiring nested brackets or indentation.
| Prefix | What it covers |
|---|---|
| `HERO` | Top-level identity fields |
| `PRIMARY` | The hero's main attack |
| `SECONDARY` | An alternate attack (e.g. Blade's shotgun alongside his sword) |
| `ABILITY_#` | Numbered abilities in order of appearance |
The prefix acts as the "namespace." This means you can scan a block and immediately know which weapon or ability a stat belongs to, even out of context.
---
## Hero-Level Fields
These are flat and unambiguous by design. No prefix needed beyond `HERO` for the name itself — the remaining fields are universal enough to stand alone.
```
HERO: Adam Warlock
COLOR: #D0A460
HP: 250
ROLE: Strategist
PLAYSTYLE: Ranged
TYPE: Poke
```
- `HP` over `HEALTH` — universally understood abbreviation, saves characters
- `ROLE` — the game's own terminology. There are exactly three: **Vanguard**, **Duelist**, **Strategist**. Legacy authoring may have used "tank" / "damage" / "support" — those are not valid in the file format and are mapped on read (`tank → Vanguard`, `support → Strategist`, `damage → Duelist`). New entries must use the canonical names.
- `PLAYSTYLE` — describes movement/engagement range (Melee/Ranged/Midrange/Point Blank). Allowed as a single string or as an array when a hero spans two styles.
- `TYPE` — describes combat archetype (Poke/Brawl/Dive). Allowed as a single string or an array when a hero blends two archetypes. Kept separate from PLAYSTYLE because they describe different axes.
---
## Primary and Secondary Attacks
The primary attack block needed to handle several different weapon archetypes — rifles, melee, channeled beams, shotguns — without a different schema for each. The solution was a fixed core set of fields, with optional fields added only when relevant.
### Core fields (always present if applicable)
| Variable | Reasoning |
|---|---|
| `PRIMARY_NAME` | Full weapon name for identification |
| `PRIMARY_TYPE` | Damage / Healing / Damage+Healing |
| `PRIMARY_DMG` | Base damage value |
| `PRIMARY_ROF` | Rate of fire; abbreviated to ROF, universally understood |
| `PRIMARY_AMMO` | Clip/magazine size |
| `PRIMARY_CRIT` | Yes/No; simple boolean flag |
| `PRIMARY_RANGE` | Max effective range |
### Conditional fields (added only when the weapon has that property)
| Variable | When used |
|---|---|
| `PRIMARY_MAX_RANGE` | The outer reach of a falloff weapon. **Always paired with falloff fields.** By project convention, every falloff primary publishes `PRIMARY_MAX_RANGE: 80m` — the falloff curve dictates effectiveness inside that envelope, and damage is clamped to `FALLOFF_MIN_DMG` from the end of the falloff window outward to 80 m. |
| `PRIMARY_FALLOFF_START` | The inner edge of the falloff window — full damage holds up to this distance. |
| `PRIMARY_FALLOFF_END` | The outer edge of the falloff window — at and beyond this distance damage is clamped to `FALLOFF_MIN_DMG`. |
| `PRIMARY_FALLOFF_MIN_DMG` | The floor damage at and beyond `FALLOFF_END` (expressed as a percentage of base, e.g. `60%`). |
| `PRIMARY_FALLOFF_MODE` | Used when falloff only applies in certain modes (e.g. Black Widow unscoped only). |
| `PRIMARY_INTERVAL` | Melee weapons that express rate as time-between-hits rather than rounds-per-second. |
| `PRIMARY_PROJ_SPEED` | Projectile weapons where travel time is meaningful. |
| `PRIMARY_SPECIAL` | One-line note for mechanics that don't fit any standard field. |
### Naming decisions
- `ROF` not `FIRE_RATE` — shorter, standard gaming abbreviation
- `DMG` not `DAMAGE` — saves 4 characters, used consistently everywhere
- `FALLOFF_START/END` not `FALLOFF_BEGIN_DISTANCE/FALLOFF_END_DISTANCE` — the word "distance" is implied by context
- `MIN_DMG` not `MINIMUM_DAMAGE_AT_MAX_FALLOFF` — the suffix on `FALLOFF_` already carries the context
- `AMMO` not `MAGAZINE_SIZE` or `CLIP` — shortest unambiguous term
- `MAX_RANGE` not `EFFECTIVE_RANGE` / `OUTER_RANGE` / `RANGE_MAX` — pairs naturally with `RANGE` (inner / full-damage) versus `MAX_RANGE` (outer envelope)

### Falloff invariants

Whenever a primary attack publishes `FALLOFF_START` and `FALLOFF_END`, three things hold:

1. `MAX_RANGE` is always present. The default value is **80m** (the canonical outer envelope for a ranged falloff weapon). When the falloff window itself defines the weapon's maximum reach — for instance a melee weapon with falloff (Magik's Soulsword) or a cylindrical spell field that terminates at falloffEnd (Scarlet Witch's Chaos Control) — `MAX_RANGE` is anchored to `FALLOFF_END` instead of 80m. The anchor choice is per-hero; the rule is "whichever value matches the in-fiction reach of the weapon."
2. `FALLOFF_END <= MAX_RANGE` — past the falloff window, damage stays at `FALLOFF_MIN_DMG` until `MAX_RANGE`. When the two are equal, the gradient's outer band collapses to zero width and the SOI ends exactly at `FALLOFF_END`.
3. The visualiser renders the influence circle at `MAX_RANGE` and shades it as a radial gradient: solid hero colour inside `FALLOFF_START`, transitioning to a darker shade between `FALLOFF_START` and `FALLOFF_END`, then holding that darker shade out to `MAX_RANGE`. The renderer reads exactly these three keys (`falloffStart`, `falloffEnd`, `maxRange`) — any additional `range` field on the primary is informational only.

### The `dataOnly` archival sub-object

When a hero's source data carries fields that the visualiser intentionally does not model (e.g. an on-impact AOE radius, an internal sub-3m falloff window, or a multi-stage range expansion), those fields live in a nested `dataOnly: {}` sub-object inside the primary. The renderer skips the entire sub-object (it is in the popout's `skipKeys` set), so the data is preserved for archival/future use without leaking into the SOI calculation.

Example (Loki's Mystical Missile — 3m sphere + 0.5–2.5m falloff is non-standard):
```
PRIMARY_MAX_RANGE: 80m              # what the visualiser uses
PRIMARY_DATA_ONLY:                  # preserved but not rendered
  RANGE: 3m sphere
  FALLOFF_START: 0.5m
  FALLOFF_END: 2.5m
  FALLOFF_MIN_DMG: 80%
```

When to use `dataOnly` vs. just omitting the field: prefer `dataOnly` when the underlying game data has a real value that we deliberately ignore for visualisation reasons. Prefer omission when the field simply doesn't apply (the hero doesn't have falloff at all). The distinction matters because the file is also a reference document — a reader should be able to recover the in-game numbers from `dataOnly` without consulting an external source.
### Weapons with two damage modes
When a weapon has two distinct attack modes, there are two valid patterns depending on whether the modes are meant to be selected separately in the visualiser:

**Inline-suffix pattern** — used when the modes share most stats and only differ on a single field (e.g. Red Room Rifle scoped vs. unscoped, where falloff applies in only one mode). The mode is appended as a suffix:
```
PRIMARY_DMG_SCOPED: 120
PRIMARY_FALLOFF_MODE: unscoped only
```

**Primary + secondary pattern** — used when the modes are independently swappable and have different ranges (e.g. Sentinel Strike's melee vs. shield throw, Spider-Power's punches vs. flying kick). The two modes are stored as the hero's `primary{}` (mode 1) and `secondary{}` (mode 2). The hero popout's radio selector lets the user pick which mode drives the sphere of influence, so the SOI updates to match the active mode. Example (Captain America):
```
PRIMARY_NAME: Sentinel Strike — Melee
PRIMARY_RANGE: 4m
SECONDARY_NAME: Sentinel Strike — Shield Throw
SECONDARY_RANGE: 25m
SECONDARY_RICOCHETS: 4
```
The two modes share the same display "family name" (`Sentinel Strike`) but are otherwise independent records. Pick this pattern whenever the visualiser needs to draw two different SOI sizes for the same hero.
### Weapons with multiple timing values
When attack intervals differ per hit in a combo sequence, they are indexed:
```
PRIMARY_INTERVAL_MELEE_HIT1: 0.4s
PRIMARY_INTERVAL_MELEE_HIT2: 0.5s
```
The suffix pattern is `_[MODE]_HIT[N]` — readable as plain English when sounded out.
---
## Abilities
Abilities are the most variable part of the schema, since each hero has a unique kit. The approach was to number them sequentially (`ABILITY_1`, `ABILITY_2`, etc.) and use consistent suffixes for stats that appear across multiple heroes.
### Fixed fields (used on every ability)
| Variable | Reasoning |
|---|---|
| `ABILITY_#_NAME` | Full ability name |
| `ABILITY_#_DESC` | One to two sentence plain-English description |
| `ABILITY_#_KEY` | (Optional) The in-game keyboard key bound to the ability (`E`, `LSHIFT`, `F`, …). Stored as a literal one-or-two-character string. Used when the source data explicitly publishes a key binding. |
### Common optional fields
| Variable | Meaning |
|---|---|
| `ABILITY_#_DMG` | Damage dealt |
| `ABILITY_#_HEAL` | Healing dealt |
| `ABILITY_#_HOT` | Healing over time (HOT = standard MMO abbreviation) |
| `ABILITY_#_DOT` | Damage over time |
| `ABILITY_#_RANGE` | Effective range; shape appended if non-standard (e.g. `35m sphere`, `8m radius × 2m cylinder`) |
| `ABILITY_#_DURATION` | How long the effect lasts |
| `ABILITY_#_CD` | Cooldown; abbreviated universally in gaming |
| `ABILITY_#_COST` | Energy/resource cost to activate |
| `ABILITY_#_SPECIAL` | Catch-all for unique mechanics that don't fit a standard field |
| `ABILITY_#_TAG` | Flags special ability types: `Ultimate`, `Passive` |
### Naming decisions
- `CD` not `COOLDOWN` — saves 6 characters, universally understood
- `HOT` / `DOT` — standard gaming/MMO shorthand; unambiguous in context
- `TAG` — used instead of creating separate boolean flags like `IS_ULTIMATE: Yes` or `IS_PASSIVE: Yes`; a single TAG field handles both and is extensible
- `DESC` not `DESCRIPTION` — consistent abbreviation pattern
- Zone shapes are embedded in the range value rather than given a separate field (`ABILITY_1_RANGE: 35m sphere`) because the shape and size are inseparable for comprehension
### Ability-specific fields
When an ability has a stat unique to that mechanic, a descriptive suffix is added rather than forcing it into a generic field:
```
ABILITY_1_REVIVAL_HP: 30% max
ABILITY_1_SLOW: 35%
ABILITY_1_SPEED_BOOST: 35%
ABILITY_1_BONUS_HP_SELF: 50 per hit
ABILITY_1_BONUS_HP_ALLIES: 25 per hit
ABILITY_1_BONUS_HP_MAX: 200
```
The pattern is always `ABILITY_#_[WHAT_IT_AFFECTS]_[QUALIFIER]`. The qualifier is only added when needed to distinguish two related values (e.g. `_SELF` vs `_ALLIES`, `_START` vs `_END`).
---
## General Rules
1. **ALL_CAPS_SNAKE_CASE** throughout — consistent, scan-friendly, no ambiguity about word boundaries
2. **Abbreviate only when the abbreviation is unambiguous** — `DMG`, `CD`, `ROF`, `HP`, `HOT`, `DOT`, `PROJ` are all standard gaming vocabulary; `FALLOFF_MIN_DMG` is readable even without prior context
3. **Omit fields that don't apply** — no placeholder nulls or N/A values; absence means not applicable
4. **Units live in the value, not the key** — `PRIMARY_RANGE: 20m` not `PRIMARY_RANGE_METERS: 20`; keeps keys shorter and values self-contained
5. **Qualifiers go at the end of the key** — `PRIMARY_DMG_SCOPED` not `PRIMARY_SCOPED_DMG`; the most important word (`DMG`) comes first, the qualifier narrows it
