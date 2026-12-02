# Patch Notes Detail — v0.020 · Overlay Layer System & Bottom Bar Redesign

---

## Bottom Bar Center Split

The `sim-statusbar` footer element previously used a 3-column grid (`auto 1fr auto`), with a single `sim-statusbar-mid` div containing Focus, Measure, and Camera as one undifferentiated group.

The grid was changed to **4 columns** (`auto 1fr 1fr auto`):

| Column | Class | Contents |
|---|---|---|
| 1 (auto) | `sim-statusbar-left` | Snap button |
| 2 (1fr) | `sim-statusbar-mid-layers` | Layers section — Focus, Team, Role |
| 3 (1fr) | `sim-statusbar-mid-tools` | Tools section — Measure, Camera |
| 4 (auto) | `sim-statusbar-right` | Coordinate readout |

Each mid section carries a `.sim-mid-label` span — a 9px JetBrains Mono uppercase label ("Layers" / "Tools") rendered in `--paper-ghost`. The two sections are visually divided by a `1px var(--rule-strong)` right-border on the layers column and a `1px var(--rule)` left-border on the layers column's left edge.

---

## Overlay Layer System

### State

Two new boolean state variables control aura coloring:

```javascript
state.teamOverlay = true;   // ON by default — matches prior team-colour behavior
state.roleOverlay = false;  // OFF by default
```

These are declared in the sim-layer state block alongside `state.focusMode`. They are **not serialised to save files** — they are treated as transient UI preferences that reset to defaults on each session.

### Rendering — `drawSingleThreat`

The sphere-of-influence polygon (`buildInfluencePolygon`) previously had its fill/stroke hardcoded to Team A blue or Team B amber unconditionally. The logic is now:

1. **Role overlay active** — calls `roleToAuraColor(t.heroClass)` and passes the result through `colorWithAlpha()` at fill opacity `0.10`/`0.18` and stroke opacity `0.50`/`0.80` (normal/selected).
2. **Team overlay active** — Team A → blue `(74, 128, 212)`, Team B → amber `(200, 170, 58)`, same opacity values as the original code.
3. **Neither active** — neutral paper-dim `(184, 176, 160)` at reduced opacity (`0.05`/`0.10` fill, `0.28`/`0.50` stroke).

### Role Color Helper — `roleToAuraColor(roleStr)`

Maps a hero's `heroClass` string to a canvas color:

| Role | Color | Hex |
|---|---|---|
| Vanguard | Muted steel-blue | `#6B7FA8` |
| Duelist | Stamp-vermillion | `#C8492E` |
| Strategist | Sage-teal | `#6A9E8F` |
| (unknown) | Paper-dim fallback | `#b8b0a0` |

The match is case-insensitive substring (`roleStr.toLowerCase().includes(...)`).

### Toggle Behavior — `setSimTool`

Both overlays are wired into the existing `setSimTool(name)` dispatcher:

- `'team-overlay'` — toggles `state.teamOverlay`; if turning ON, clears `state.roleOverlay`.
- `'role-overlay'` — toggles `state.roleOverlay`; if turning ON, clears `state.teamOverlay`.

The two overlays are **mutually exclusive**: activating one automatically deactivates the other. This is enforced in `setSimTool`, not in `drawSingleThreat`, so the render path only ever sees one active at a time.

### Buttons

Two new `sim-tool-btn` buttons were added to the `sim-statusbar-mid-layers` div:

- `id="sim-tool-team-overlay"` — initialised with class `active` (since `state.teamOverlay` defaults to `true`)
- `id="sim-tool-role-overlay"` — no initial `active` class

`refreshSimToolButtons()` was updated to sync both buttons' `active` class from state on every `setSimTool` call.
