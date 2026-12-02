# Special Move Trainer — Build Specification

**Version** 1.0 · **Date** 2026-08-19 · **Target** Browser-based web app (single page, offline-capable)
**Audience** An engineer or coding AI implementing the app from scratch.

---

## 1. What this program is

Special Move Trainer is a **flashcard drill for fighting-game inputs**. It picks a move at random, tells you its name, shows you what the move actually is, shows you which buttons to press on *your own controller*, then blanks the screen and does it again. Forever, or until you stop it.

The whole thing is a metronome for muscle memory. You sit with your stick or pad in your lap, the app calls out `SHORYUKEN`, and a second later your controller's exact button layout lights up on screen with the direction in one color and the attack buttons in another. You press it. The screen clears. A new move comes.

It runs in **two modes**, and the difference is the difference between a poster and a coach:

- **Visual mode** is the pure slideshow described above. No controller, no setup, nothing to get wrong — prop it next to your game and let it call moves at you while you practice them in training mode.
- **Interactive mode** listens to your controller, and it starts listening *the moment the name appears*. If you know the move, you do it right there, on the name alone — and the app skips straight to the next one. The answer panels become something you only see when you were too slow. §4.7.

Four things make it more than a slideshow:

1. **The speed slider.** One control scales the entire cycle from a lazy study pace to a punishing drill.
2. **The screen composer.** You choose which panels appear and in what order — name only, name → buttons, description → name → buttons, whatever trains the thing you're weak at. Reading the name and recalling the input is a different exercise from seeing the input and recalling the name.
3. **The AI-generated button overlay.** You hand the app a photograph of your controller. An AI vision pass finds every button on the face, traces their real shapes, and builds a vector overlay that sits pixel-perfect on top of your photo. Then it lights them up. You are not looking at a generic diagram of somebody else's stick — you are looking at *your* stick, glowing.
4. **Answering early.** In Interactive mode, being right makes the drill go faster. Nothing else in the app is a score.

Section 6 covers the overlay in full detail. It is the hardest part of the build and the part most worth getting right.

---

## 2. Vocabulary

| Term | Meaning |
|---|---|
| **Move** | One drillable entry. Has an identity, a name, a description, and a required button set. |
| **Panel** | One full-screen view in the cycle: Name, Description, or Buttons. |
| **Cycle** | One complete pass: the configured panels for a single move, plus the blank gap at the end. |
| **Beat** | The base time unit. All durations are multiples of the beat; the speed slider scales the beat. |
| **Layout Profile** | A photo of a controller plus the twelve traced physical button shapes derived from it. |
| **Slot** | One of sixteen named positions: twelve **physical** (found in the photo) and four **aliases** that point at physical ones. |
| **Binding** | The link from a *physical* Slot to an actual gamepad button index reported by the browser. Aliases are not bound; they are assigned (§7.5). |
| **Facing** | Which way the character is pointing. Decides whether logical *forward* lights the left or the right direction button (§3.7). |
| **Mode** | Visual (timer only, no input) or Interactive (controller judged from the first panel). §4.7. |

---

## 3. Move model

### 3.1 The shape of a move

Every move — built-in or user-added — is the same record:

```jsonc
{
  "id": "SPECIAL_F_H",         // stable, machine-generated, never shown to the user
  "class": "SPECIAL",          // SPECIAL | NORMAL | SUPER | CUSTOM
  "direction": "F",            // N | F | D | B | LOW | UP | CUSTOM string
  "strength": "H",             // L | M | H | UNIQUE
  "name": "Dragon Punch",      // user-editable, max 20 characters
  "description": "Anti-air, invincible on frame 1. Whiff punishable.",
  "buttons": {
    "primary":   ["DIR_F"],                // logical direction — lights in Color A
    "secondary": ["SPECIAL", "STRENGTH_H"] // the attack inputs — light in Color B
  },
  "enabled": true,             // is it in the drill pool?
  "weight": 1.0,               // relative frequency when weighting is on
  "builtIn": true              // built-ins can be renamed but not deleted, only disabled
}
```

Three rules that fall out of the design and must be enforced everywhere:

- **The strength button is always pressed simultaneously with the special button.** A move never lights a strength button alone. When `class` is `SPECIAL` and `strength` is `L`/`M`/`H`, `secondary` always contains both the special slot and a strength slot, and the Buttons panel lights them at the same instant with no stagger. Never animate them in sequence — the whole point is that they are one press. The single exception is `strength: "UNIQUE"` — see §3.6.
- **Direction and attack are visually distinct.** Direction inputs always render in Color A; attack inputs always render in Color B. This holds even for neutral moves, where the direction set is empty and only Color B appears.
- **Directions are stored logically, resolved physically.** A move records `DIR_F`, not `DIR_RIGHT` — see §3.7.

### 3.2 The twelve base specials

The core grid is **direction × strength**, all of `class: SPECIAL`:

| | Light | Medium | Heavy |
|---|---|---|---|
| **Neutral** | `SPECIAL_N_L` | `SPECIAL_N_M` | `SPECIAL_N_H` |
| **Forward** | `SPECIAL_F_L` | `SPECIAL_F_M` | `SPECIAL_F_H` |
| **Down** | `SPECIAL_D_L` | `SPECIAL_D_M` | `SPECIAL_D_H` |
| **Back** | `SPECIAL_B_L` | `SPECIAL_B_M` | `SPECIAL_B_H` |

All twelve ship with empty names and descriptions. Until the user fills one in, the Name panel falls back to a generated label — `Forward Special H` — rendered in a dimmer, italic style so it is obvious it is a placeholder and not something the user typed. The drill still works out of the box with zero configuration; naming is an enhancement, not a prerequisite.

### 3.3 The five named extras

These ship pre-populated as examples of what the catalog can hold beyond the base grid, and to prove the model handles non-special classes and non-L/M/H strengths:

| Name | Class | Direction | Strength | Notes |
|---|---|---|---|---|
| `Low Sweep` | NORMAL | Down | Medium | A normal, not a special. Lights the attack button without a special-motion input. |
| `Uppercut` | NORMAL | Low | Heavy | Uses the `LOW` direction token — see the note below. |
| `Kick` | NORMAL | Neutral | Medium | No direction lights at all; Color A stays dark. |
| `50 Super` | SUPER | Neutral | Unique | `strength: "UNIQUE"` — supers do not take an L/M/H modifier. |
| `100 Super` | SUPER | Forward | Unique | Same, with a forward direction. |

> **Open question, flagged not guessed.** `Uppercut` was specified as *low heavy*. `LOW` is treated here as a direction token distinct from `DOWN` — the intuition being that `DOWN` means "the down input is part of the motion" while `LOW` means "performed from a crouch." If those are the same thing in the user's mental model, merge `LOW` into `DOWN` and nothing else in the spec changes. The `direction` field is deliberately an **open enum**, not a closed one, so adding, renaming, or merging direction tokens is a data edit and never a code change.

### 3.4 Names and descriptions

- **Name: hard cap of 20 characters.** Enforced at the input field itself, with a live counter that turns amber at 17 and red at 20. The cap exists because the Name panel renders in a very large display face and long strings would either wrap ugly or force a font-size reflow mid-drill. Do not silently truncate on save — block the 21st keystroke.
- **Description: soft cap of 140 characters.** Long enough for a real note ("*meaty on wakeup, minus 2 on block, cancels into super*"), short enough to read at speed. Past 140 the counter turns amber but saving is still allowed; the Description panel then shrinks its type rather than clipping.
- Both fields accept plain text only. No markup, no line breaks — a description is one continuous sentence.

### 3.5 The catalog editor

A single screen reachable from a **Moves** button in the top bar. It has two regions:

**Region 1 — the base grid.** A 4×3 table matching §3.2, each cell an inline card with a name field, a description field, an enable checkbox, and a small button-set preview. Editing is inline and saves on blur; there is no separate save button and no modal. Above the grid, a row of bulk controls: *Enable all* / *Disable all* / *Enable this row* / *Enable this column*, so a user drilling only heavies can isolate them in one click.

**Region 2 — additional moves.** A list below the grid holding the five named extras and anything else the user adds. An **+ Add move** button appends a blank row with: name, description, class picker, direction picker (a combo box that offers existing tokens and accepts new ones), strength picker, and a button-set builder. Custom moves get a delete control; built-ins get disable instead.

The button-set builder is a compact rendering of the user's own Layout Profile at thumbnail size. Click a button to toggle it into the set; a modifier-click or a small A/B toggle decides whether it lands in `primary` (direction) or `secondary` (attack). This means the user defines "what buttons is this move" **by pointing at their actual controller**, not by picking from a dropdown of abstract names. If no Layout Profile exists yet, fall back to a plain list of the sixteen slot names.

### 3.6 Unique-strength moves

`strength: "UNIQUE"` marks a move that does not take an L/M/H modifier — the two supers are the shipped examples. For these, the simultaneity rule is **relaxed, not removed**: the app does not force a strength slot into `secondary`, and the user defines the button set explicitly in the builder. Whatever set they define still lights simultaneously.

The two shipped supers default to `SPECIAL` + `STRENGTH_L` + `STRENGTH_H` — the special button plus the light and heavy attacks together, on the common convention that a super is a multi-button macro rather than a strength variant. If that is wrong for the user's game it is a few clicks in the builder, and it is a default rather than a rule precisely because super inputs vary more between games than anything else in the catalog.

### 3.7 Direction resolution and side switching

Move records store **logical** directions — `DIR_N`, `DIR_F`, `DIR_D`, `DIR_B`, `DIR_LOW`, `DIR_UP`. The Layout Profile stores **physical** slots — `DIR_UP`, `DIR_DOWN`, `DIR_LEFT`, `DIR_RIGHT`. A resolver sits between them:

| Logical | Facing Right | Facing Left |
|---|---|---|
| `DIR_F` | `DIR_RIGHT` | `DIR_LEFT` |
| `DIR_B` | `DIR_LEFT` | `DIR_RIGHT` |
| `DIR_D`, `DIR_LOW` | `DIR_DOWN` | `DIR_DOWN` |
| `DIR_UP` | `DIR_UP` | `DIR_UP` |
| `DIR_N` | *(nothing lights)* | *(nothing lights)* |

Facing is a drill-level setting with three values:

- **Facing right** *(default)* — the side you spend most of your practice on.
- **Facing left** — mirrored. Everything else in the app is identical.
- **Random per move** — the resolver flips a coin each cycle and a small facing indicator (`▶` / `◀`) appears in the panel corner. This is genuinely the hardest and most useful mode, because mirroring inputs on side switch is where execution falls apart in real matches, and no other feature of the trainer exercises it.

Keeping directions logical is what makes this possible without duplicating the catalog. A move is *forward special heavy* regardless of which way the character is pointing; only the render changes.

**Custom direction tokens.** Because the direction enum is open (§3.3), a user can invent a token the table above doesn't cover. When they do, the picker asks one question — *"which physical buttons is this, and does it mirror on side switch?"* — and stores the answer as a resolution rule alongside the token. Mirroring tokens store a left/right pair; non-mirroring tokens store a single set. This is a data record, not a code branch, so the resolver handles a token invented tomorrow the same way it handles `DIR_F`. Diagonal tokens (`DIR_DF`, `DIR_DB`) fall out of this for free: two physical slots, mirrored.

---

## 4. The drill cycle

### 4.1 Panels

Three panel types. Each is full-screen, high contrast, centered, and readable across a room.

| Panel | Content | Typography |
|---|---|---|
| **NAME** | The move's name, or its generated placeholder | Largest element on screen. Target ~14vw, clamped, auto-shrinking to fit the 20-char worst case on a narrow window. |
| **DESCRIPTION** | The move's description | Roughly one third the size of NAME. Max line length ~28ch so the eye doesn't have to track. |
| **BUTTONS** | The Layout Profile with the move's buttons lit | Fills the viewport with the controller image, letterboxed to preserve aspect ratio. |

**Empty-panel rule.** A panel with nothing to show is **skipped, and one adjacent GAP goes with it** — the following GAP if there is one, otherwise the preceding one. This keeps the invariant of §4.2 exactly true in every case: GAPs never run back to back, and a GAP never immediately precedes BLANK. The cycle shortens by the panel's weight plus one beat, except when the skipped panel was the *only* panel, in which case the cycle is just BLANK and the drill advances to the next move. The only panel that can be empty is DESCRIPTION (a move with no description written). Log a one-time non-blocking hint the first time it happens: "*3 moves have no description — the Description panel is being skipped for them.*"

**BUTTONS is never empty.** With no Layout Profile configured, or with a required slot unassigned, the panel renders the required inputs as large text badges (`FORWARD` · `SPECIAL` · `HEAVY`) in the same two colors. It always shows and always spends its time. This is deliberate: the default preset is Name → Buttons, so a first-run user who has not yet uploaded a photo must still get a working drill.

### 4.2 The state machine

```
                    ┌──────────────────────────────────┐
                    │                                  │
  IDLE ──start──▶ SELECT ──▶ SHOW(panel[0]) ──▶ GAP ──▶ SHOW(panel[1]) ──▶ GAP ──▶ … 
                    ▲                                                              │
                    │                                                              ▼
                    └────────────────────── BLANK ◀────────────────────────────────┘
```

| State | What happens | Duration |
|---|---|---|
| `IDLE` | Nothing running. Start button visible. | — |
| `SELECT` | Randomizer picks the next move. No render change; the screen is still blank from the previous cycle. | 0ms |
| `SHOW(panel)` | The panel renders, fading in over 120ms. | `beat × panelWeight ÷ speed` |
| `GAP` | Screen holds the panel but dims it to ~15% opacity — a visible beat of "think about it" that isn't a hard cut. | `beat × 1.0 ÷ speed` |
| `BLANK` | Full black. The move is over. This is the rest between reps. | `beat × 1.0 ÷ speed` |
| `PAUSED` | Enterable from any state. Freezes the timer, dims the screen to 40%, shows "PAUSED". Resuming continues the current state's remaining time — it does not restart it. | — |
| `RESOLVED` | Interactive mode only. Entered the moment a correct input is matched, from any `SHOW` or `GAP`. Cancels all remaining panels for this move, flashes confirmation, and falls through to a shortened `BLANK` of 0.5 beats. §4.7. | ~150ms |

The **GAP between panels** is what the original brief called "pauses for a second." It is not dead time; it is the recall window. Dimming rather than blanking preserves context — the user can still see the name they are trying to recall the input for, but the screen has visibly changed state, which is the cue that time is passing.

**GAP placement, stated once and definitively:** a GAP follows every panel *except the last one in the cycle* — no point dimming immediately before going black. So the cycle for a configured order of *n* panels is:

```
panel[0] → GAP → panel[1] → GAP → … → panel[n-1] → BLANK
```

which is *n* panel durations, *n−1* GAPs, and one BLANK. For the default Name → Buttons that is `1.0 + 1.0 + 2.0 + 1.0 = 5.0 beats`.

### 4.3 Timing model

One base constant, one per-panel weight, one global speed multiplier:

```
duration_ms = BEAT_MS × weight[state] ÷ speed
```

| Constant | Default | Rationale |
|---|---|---|
| `BEAT_MS` | 1000 | "Pauses for a second" — the brief's literal ask, at 1× speed. |
| `weight.NAME` | 1.0 | A name is read in a glance. |
| `weight.DESCRIPTION` | 1.5 | Prose takes longer than a label. |
| `weight.BUTTONS` | 2.0 | The user is not just reading this panel, they are *performing* it. |
| `weight.GAP` | 1.0 | The recall beat. |
| `weight.BLANK` | 1.0 | The rest. |

Weights are exposed in an **Advanced timing** disclosure inside Settings — collapsed by default, because the speed slider is meant to be the only control most users touch.

### 4.4 The speed slider

A single horizontal slider, always visible on the drill screen, positioned at the bottom edge where it won't compete with the panels.

Position `s` runs 0–100. Speed is **logarithmic** — each equal drag doubles or halves the pace — so that the control feels linear to a human even though the underlying range spans 16×:

```
speed = 0.25 × 16 ^ (s ÷ 100)
```

which is to say: the slider spans two octaves either side of centre, from a quarter speed at the far left to quadruple at the far right, passing through exactly 1.0× at the midpoint.

| Slider | Speed | Full cycle @ Name→Buttons (5 beats) | Feel |
|---|---|---|---|
| 0 | 0.25× | 20s | Study pace. Reading, not drilling. |
| 25 | 0.5× | 10s | Deliberate. |
| **50** | **1.0×** | **5s** | The default. |
| 75 | 2.0× | 2.5s | Drill pace. |
| 100 | 4.0× | 1.25s | Reflex test. Uncomfortable on purpose. |

Behavior details that matter:

- **Speed changes apply immediately, mid-state.** Do not wait for the next cycle. If the user is 400ms into a 1000ms panel and doubles the speed, the panel should have 100ms left, not 500ms. Implement by tracking elapsed *fraction* rather than absolute remaining milliseconds: on a speed change, recompute `remaining = (1 - elapsedFraction) × newDuration`.
- The current multiplier renders as a small `1.0×` readout beside the slider so the setting is reproducible session to session.
- The slider is keyboard-operable (arrows = ±1, shift+arrows = ±10) and the drill screen also accepts `[` and `]` as speed down/up, so the user can adjust without looking away or letting go of the stick with more than one hand.

### 4.5 Randomizer

Default mode is **shuffle bag**, not naive random. Fill a bag with every enabled move, shuffle, deal from it, refill when empty. This guarantees even coverage — with naive random over 17 moves, a user can genuinely go 60 reps without seeing one of them, which feels broken even though it isn't.

Three modes in Settings:

| Mode | Behavior |
|---|---|
| **Shuffle bag** *(default)* | Every enabled move appears once per bag. On refill, reshuffle and, if the first card of the new bag equals the last card of the old one, swap it with the second. Prevents the only back-to-back repeat the bag can produce. |
| **Pure random** | Uniform pick, with a hard no-immediate-repeat rule. |
| **Weighted** | Pick proportional to `weight`. The Moves editor exposes weight as a 1–5 star control; a move the user keeps dropping gets starred up and comes around more often. |

Regardless of mode: if **zero** moves are enabled, the drill refuses to start and surfaces "*No moves enabled — turn some on in Moves*" rather than starting an empty loop. If **one** move is enabled, no-repeat rules are suspended (they'd deadlock).

### 4.6 Screen composer — panel order and subset

A dedicated section in Settings, and the feature that makes this a trainer rather than a reference.

**The control:** a vertical drag-and-drop list of the three panels, each with a toggle. Order in the list is order in the cycle. Toggled-off panels drop to a dimmed "not shown" area beneath the active list. A live preview strip above shows the resulting cycle as a row of labeled boxes with proportional widths, GAPs and BLANK included, with the total in beats and in seconds at the current speed — so the user can see at a glance that Description → Buttons is a 5.5-beat cycle (1.5 + 1.0 + 2.0 + 1.0) before they run it.

**Presets**, offered as one-click chips because they encode actual training intents:

| Preset | Order | What it trains |
|---|---|---|
| **Recall** | Name → Buttons | See the name, remember the input. The default. |
| **Reverse** | Buttons → Name | See the input, name the move. Catches users who know motions but not their own notation. |
| **Study** | Name → Description → Buttons | Full context. Slow speeds. |
| **Speed** | Buttons only | Pure execution. No reading. Pairs with high slider positions. |
| **Blind** | Name only | Maximum difficulty — no confirmation at all. |

Constraints: at least one panel must be active; attempting to disable the last one is a no-op with a brief shake animation on the toggle. Any order of any subset is otherwise legal, including orders that seem odd (Description → Name) — do not second-guess the user.

### 4.7 Run modes — Visual and Interactive

The same drill runs in two modes. They share every panel, every timing rule, every move in the catalog. The only difference is whether the controller is listened to. A segmented toggle on the Drill screen switches between them, and switching mid-session is allowed — it takes effect at the start of the next cycle.

#### Visual mode *(default)*

A pure slideshow. The app runs on its timer and nothing else. No gamepad is polled, no input is read, nothing can be pressed wrong. Name, pause, answer, pause, blank, repeat, forever.

This is the mode the program was originally described as, and it is the default for a reason: **it requires nothing.** No controller, no mapping, no photo, no configuration of any kind. Open the page, press start, and you are drilling. It is also the only mode that works when the app is not the focused window — which matters more than it sounds, because the realistic use of Visual mode is on a second monitor, a tablet, or a phone propped against the monitor bezel **while the user is actually in training mode in their game.** The trainer calls a move, the user does it in-game, the trainer calls another. The app never needs to know whether they got it right; the game already told them.

Visual mode implies:

- Gamepad polling is off entirely. No input latency cost, no battery drain, no accidental input while the user is playing something else.
- No pass/fail feedback, no stats, no scoring. Nothing to succeed or fail at.
- The cycle is strictly deterministic — every cycle takes exactly the duration §4.3 says it does. Useful for pacing a warmup to a fixed number of minutes.
- Keyboard shortcuts still work, so the user can still skip, repeat, or change speed.

#### Interactive mode

The controller becomes part of the loop, and **the input window opens on the very first panel** — while the name is still on screen, before the answer has been shown.

This is the whole idea. The user reads `DRAGON PUNCH`, and if they know it, they perform it *right then*, on the name alone. Get it right and the app skips the rest of the cycle immediately: the remaining panels are cancelled, a brief confirmation flashes, and the next move comes up. The Buttons panel stops being a lesson and becomes **the answer you only see when you were too slow.**

That produces a difficulty curve that adjusts itself with no settings at all. Moves you know are answered during the name and take a fraction of a cycle. Moves you don't know run their full length and show you the buttons. The drill spends its time on your weaknesses automatically, and the session speeds up as you improve — which is a far better progress signal than any score, because you *feel* it.

**The cycle in Interactive mode:**

| Event | Response |
|---|---|
| Correct input, any time from the first panel onward | Lit buttons (or the name, if Buttons hasn't shown) flash white for ~150ms. All remaining panels are cancelled. A shortened BLANK of 0.5 beats runs, then the next move. |
| Wrong input | A brief red edge vignette. The cycle continues on its normal timer — so the answer still arrives when it was going to. No penalty, no lockout, no reset. |
| Nothing pressed | The cycle runs to its full length exactly as in Visual mode, and the user sees the answer. Non-response is not failure; it is how you learn the move. |
| Correct input *after* the Buttons panel already appeared | Still counts, still advances early, but is recorded separately as **assisted** — you got it right, but you were reading it, not recalling it. |

**Options** in Settings, all off by default because the mode is meant to work well with none of them touched:

- **Reveal on error** — a wrong input immediately jumps to the Buttons panel instead of waiting. Faster correction, less recall pressure.
- **Require release** — the required set must be pressed *from neutral*, so holding a button down through several cycles cannot register repeatedly. Recommended for any mode using a lever.
- **No early answer** — suppress the Buttons panel entirely and let the cycle time out into BLANK with no reveal. Maximum difficulty; pairs with the Blind preset.
- **Time limit** — a thin progress bar drains across the top over the cycle's length, so the pressure is visible rather than a surprise.

**Scoring** is per-session and per-move: attempts, hits, assisted hits, and mean reaction time measured **from the first panel's appearance to the correct press**. This is the number that matters, because it is measuring recall latency, not reading speed. The pause screen shows the table sorted by slowest, and the slowest three get a **Drill these** button that builds a temporary weighted pool. §7.4 covers the input-matching mechanics.

**Requirements and graceful degradation.** Interactive mode needs bindings for the slots each move requires (§7.2) — it does *not* need a Layout Profile, since it works fine against the text-badge fallback. If no gamepad is present, offer a **keyboard fallback**: arrow keys for directions, and a row of letter keys for attacks, mapped in the same wizard. This is worth building rather than dismissing — a lot of practice happens on a laptop with no controller in reach, and drilling *which button, in which combination* is still real work even when the fingers are wrong.

If a move has an unbound required slot, that move is silently skipped in Interactive mode and a one-time notice names it. Never present a move the user has no way to answer.

---

## 5. Layout Profile — the data

Before the AI pipeline, here is what it has to produce.

```jsonc
{
  "profileId": "uuid",
  "label": "My Hitbox",
  "image": {
    "blobRef": "idb://layouts/uuid.jpg",  // original, unmodified
    "rectifiedRef": "idb://layouts/uuid.rect.jpg",
    "homography": [[...],[...],[...]],    // 3×3, original → rectified
    "aspectRatio": 1.7778
  },
  "buttons": [
    {
      "slot": "ATK_4",                    // a PHYSICAL slot only, or null if unassigned
      "shape": {
        "kind": "circle",                 // circle | ellipse | roundedRect | polygon
        "cx": 0.412, "cy": 0.630, "r": 0.048
      },
      "path": "M 0.460 0.630 A 0.048 ...", // normalized SVG path, always emitted
      "confidence": 0.94,
      "source": "detected"                // detected | adjusted | manual
    }
    // ... up to 12 entries, one per PHYSICAL button.
    // The four alias slots never appear here — they have no geometry of
    // their own, they point at one of these (§7.5).
  ],
  "colors": { "primary": "#4CC9F0", "secondary": "#F72585", "idle": "#3A3A3E" }
}
```

**All geometry is normalized to 0–1** against the rectified image's width and height. Never store pixels. This is what lets the overlay scale from a 200px thumbnail in the move editor to a 4K fullscreen panel with zero drift, and lets a profile survive the user replacing their photo with a higher-resolution one.

**Every shape carries both a primitive and a path.** The primitive (`kind` + parameters) is what the editing UI manipulates — dragging a circle's radius is easy, dragging an arbitrary polygon is not. The `path` is what renders. They are kept in sync: editing the primitive regenerates the path. For `kind: "polygon"`, the primitive *is* the point list and the path is its direct serialization.

### 5.1 The sixteen slots

| # | Slot ID | Group | Typical physical button |
|---|---|---|---|
| 1 | `DIR_UP` | Direction | Up / stick up |
| 2 | `DIR_DOWN` | Direction | Down |
| 3 | `DIR_LEFT` | Direction | Left |
| 4 | `DIR_RIGHT` | Direction | Right |
| 5 | `ATK_1` | Attack | Top-row 1 |
| 6 | `ATK_2` | Attack | Top-row 2 |
| 7 | `ATK_3` | Attack | Top-row 3 |
| 8 | `ATK_4` | Attack | Top-row 4 |
| 9 | `ATK_5` | Attack | Bottom-row 1 |
| 10 | `ATK_6` | Attack | Bottom-row 2 |
| 11 | `ATK_7` | Attack | Bottom-row 3 |
| 12 | `ATK_8` | Attack | Bottom-row 4 |
| 13 | `STRENGTH_L` | Alias | Points at whichever ATK slot is Light |
| 14 | `STRENGTH_M` | Alias | Points at whichever ATK slot is Medium |
| 15 | `STRENGTH_H` | Alias | Points at whichever ATK slot is Heavy |
| 16 | `SPECIAL` | Alias | Points at whichever ATK slot is the special/macro button |

Slots 13–16 are **aliases, not separate physical buttons.** They resolve to one of `ATK_1`–`ATK_8` via the Role Assignment screen (§7.5), which the user sets once. This is the mechanism that lets a move be defined abstractly as *forward + special + heavy* and still light the correct two physical buttons on any controller. It also means changing which physical button is Heavy re-lights every heavy move instantly, with no edit to any move record.

Physical slots to detect in the image: **twelve** (4 directions + 8 attacks). The remaining four are logical. A controller with fewer than twelve physical buttons — a six-button pad, a leverless with only four attacks — simply leaves the extra `ATK_*` slots unassigned; nothing breaks, and moves referencing an unassigned slot render that portion of the prompt as a small text badge instead of a light.

---

## 6. AI layout generation — photo in, lit overlay out

**This is the heart of the program.** The user takes a picture of their controller. The app hands that picture to an AI vision pass, and gets back a precisely traced shape for every physical button — twelve on a standard stick, per §5.1 — registered to the photo and ready to light up. Nothing about this step should require the user to trace anything by hand, click a dozen times, or understand what a homography is. They upload a photo; a few seconds later their controller is glowing on screen.

The pipeline has six stages. Stages 1–4 are automatic. Stage 5 is a confirmation the user can accept with one click. Stage 6 is render.

### Stage 1 — Ingest and normalize

Accept JPEG, PNG, WebP, or HEIC (convert HEIC client-side). Downscale a working copy so the longest edge is 1600px — plenty for detecting 24mm and 30mm buttons, small enough to keep the vision call fast and cheap. Detection runs on the working copy.

**Keep the original at full resolution and store it.** Once the deck quad is known (Stage 2), apply the same homography to the *original*, not the working copy, and store that full-resolution rectified image as the profile's render source. So: detect on the small one, display the big one. A user with a 12MP phone photo gets a crisp fullscreen panel, and because every stored coordinate lives in the rectified frame, no inverse transform is ever needed at render time. The original is retained only so detection can be re-run later against a different rectification.

Reject and explain, rather than silently failing, on: images under 400px on the long edge, animated formats, and files over 20MB.

### Stage 2 — Plane detection and rectification

Phone photos of a controller sitting on a desk are shot at an angle. Every downstream step is easier on a flat, head-on image, and the geometry stored in the profile must be angle-independent so the same profile can be re-rendered later.

1. Ask the vision model, in the same call as Stage 3, for the four corners of the controller's top deck in image coordinates — the quadrilateral bounding the button field.
2. Compute the homography from that quad to an axis-aligned rectangle whose aspect ratio matches the quad's estimated real proportions (average the two opposite side-length ratios).
3. Warp. Store both the rectified image and the 3×3 matrix.

If the returned quad is degenerate — self-intersecting, near-zero area, or with an interior angle outside 45°–135° — **skip rectification entirely**, set the homography to identity, and carry on with the original image. A slightly skewed overlay that is correctly registered beats a catastrophically warped one. Surface this quietly in the confirmation UI: "*Couldn't flatten the perspective — the overlay will still line up, but a straighter-on photo would look better.*"

### Stage 3 — AI button detection

A single structured vision call does the semantic work. The prompt is explicit about the output contract, and the response is schema-validated:

> Analyze this photograph of a fighting-game controller. Return, as JSON: (a) `deckQuad`, the four corners of the controller's face; (b) `buttons`, an array of every distinct pressable input visible — round arcade buttons, square or pill-shaped keys, d-pad segments, analog sticks, and menu buttons. For each: a tight bounding box in normalized image coordinates, an estimated outline as either a circle, an ellipse, a rounded rectangle, or a polygon of up to 24 points; a `role` guess of `direction`, `attack`, `menu`, or `unknown`; a `label` if any legend is printed on or beside the button; and a `confidence` from 0 to 1. Order the array top-to-bottom, then left-to-right. Do not include decorative artwork, screws, cable ports, or logos.

The model is good at *semantics* — knowing that this cluster of four is the direction group, that the circle in the corner is Start and not an attack, that the printed `MP` legend means something. It is comparatively weak at *sub-pixel geometry*. So the AI output is treated as a strong prior, not as final truth, and Stage 4 refines it.

**Retry policy:** if the response fails schema validation or returns fewer than four buttons, retry once with the image contrast-boosted (CLAHE, clip 2.0, 8×8 tiles) and the prompt appended with "the previous attempt found too few buttons; look carefully for buttons that blend into the deck color." A second failure drops through to the classical fallback (§6.1).

### Stage 4 — Geometric refinement

Each AI-proposed button gets snapped to real pixel edges. For each candidate, crop a patch 1.6× the proposed bounding box and:

1. **Edge map.** Grayscale → bilateral filter (preserves the button rim while killing deck texture and JPEG noise) → Canny with thresholds set from the patch's own median intensity (`lo = 0.66×med`, `hi = 1.33×med`), which adapts to a black stick and a white one without tuning.
2. **Fit by kind.**
   - *Circle/ellipse:* Hough circle transform constrained to a radius window of ±30% around the AI's proposal, then a least-squares ellipse fit to the winning circle's supporting edge pixels. Real arcade buttons photographed at an angle are ellipses, not circles, and the difference is visible at full-screen size.
   - *Rounded rect:* find the largest contour, fit a rotated `minAreaRect`, then estimate corner radius from the mean deviation between the contour and the rect corners.
   - *Polygon:* largest contour → Douglas–Peucker simplification with ε = 1.2% of the patch diagonal → cap at 24 points.
3. **Accept or reject the refinement.** Compute IoU between the refined shape and the AI's proposal. Accept if ≥ 0.55 and mark `source: "detected"`. Below that, keep the AI's shape unrefined and drop its confidence by 0.2 — a large disagreement usually means the edge detector locked onto a shadow or a legend, and the AI's semantic guess is the more trustworthy one.

Then two global consistency passes, which are where most of the real accuracy comes from:

- **Radius clustering.** Physical controllers use a small number of discrete button sizes — commonly two (30mm main, 24mm aux). 1-D k-means the accepted radii with k ∈ {1,2,3}, pick k by silhouette score, then pull each radius toward its cluster centroid by 60%. This corrects the one button whose rim was in shadow and came back 15% small, and it is the single cheapest fix for an overlay that looks *almost* right.
- **Grid regularization.** Fightstick attack buttons sit on arcs or rows, not at random. Fit a line (or a low-curvature quadratic) through each detected row via RANSAC and nudge each center up to 2% of image height toward the fit. Only apply where the fit residual is low; a genuinely irregular layout must not be forced into a grid it doesn't have.

### Stage 5 — Slot assignment and confirmation

**Automatic assignment** first:

- Buttons the AI tagged `direction`, or that form a cross/plus arrangement, or that sit left of the deck's horizontal midpoint on a lever-less layout, become `DIR_*`. Within the group, assign by geometry: topmost is Up, bottommost is Down, and so on. A detected analog stick or lever maps to all four `DIR_*` slots at once and renders as a single shape with a directional arrow drawn inside it when lit.
- Remaining buttons sort into `ATK_1`–`ATK_8` by row-then-column, top row first, left to right, in the rectified frame.
- If the AI returned printed legends (`LP`, `MK`, `A`, `1`), use them to seed the strength aliases directly — an `HP` legend sets `STRENGTH_H` before the user is ever asked.

**Then the confirmation screen**, which is not optional but is designed to be a single click when things went well. The rectified photo fills the screen with the detected shapes drawn over it, each labeled with its assigned slot and tinted by confidence — solid for high, hatched for anything under 0.7 so the eye goes straight to the shaky ones. The user can:

- **Drag** a shape to move it, **drag its handles** to resize, **click a vertex** to adjust a polygon.
- **Click a shape then click a slot** in the sidebar list to reassign. Slots already taken show their current owner.
- **Delete** a false positive (the app found a screw head).
- **Draw** a missed button with a circle or polygon tool. Manual shapes get `source: "manual"`, `confidence: 1.0`.
- **Re-run detection** with a different photo without losing already-confirmed assignments where shapes overlap ≥ 0.7 IoU.

A status line reads honestly: "*Found 12 buttons, 10 with high confidence. Check the 2 hatched ones.*" Big green **Looks right** button. That is the whole interaction, and for a decent photo of a standard stick it should genuinely be one click.

**Never block the drill on this.** If the user abandons the confirmation screen, save whatever state exists. The BUTTONS panel degrades to a text prompt (`FORWARD + SPECIAL + HEAVY`) and everything else in the app works normally.

### 6.1 Fallback: no AI available

If the vision service is unreachable, or the user is offline, or two attempts failed, run a purely classical detector so the feature never hard-fails:

Grayscale → CLAHE → bilateral filter → Hough circles across three radius bands (2–5%, 5–9%, 9–14% of image width) → non-max suppression at 0.3 IoU → keep the top 12 by accumulator score → cluster into rows → assign slots by position. No semantic understanding, so no legend reading and no direction/attack distinction — everything lands in the confirmation screen as `unknown` and the user assigns roles manually. Meaningfully worse, entirely usable, and it means the app works on a plane.

### 6.2 Rendering the lit overlay

The BUTTONS panel is a single SVG whose `viewBox` is `0 0 1000 {1000/aspectRatio}`, containing:

1. `<image>` — the **rectified, full-resolution** controller photo (never the original; the stored geometry is in the rectified frame and mixing the two is exactly the misregistration this whole pipeline exists to prevent). Desaturated to ~25% and dimmed to ~45% brightness. This is deliberate: the photo is context, the lights are the message. A full-brightness photo makes low-confidence overlay misregistration obvious and makes the lit buttons harder to pick out.
2. **Idle layer** — every unlit button, filled `colors.idle` at 35% opacity with a 1.5px stroke at 55%. Present but recessive. The greyed buttons matter; they are what make the lit ones read as *selected* rather than merely *drawn*.
3. **Lit layer** — the move's buttons, drawn last so they sit on top:
   - `primary` (direction) → `colors.primary`. **Ring style:** a heavy 5px stroke at 100% with the fill held down at 30%, so a direction reads as an outlined target.
   - `secondary` (attack) → `colors.secondary`. **Fill style:** a solid 85% fill inside a double ring (a 3px stroke plus a second 1.5px stroke offset outward by 4px), so an attack reads as a filled, pressed button.
   - The two styles differ in shape as well as hue on purpose — see the accessibility note at the end of this section. They are not the same treatment in two colors.
   - Both get a glow: an SVG `<filter>` with `feGaussianBlur` at stdDeviation 8 composited under the shape, plus a CSS `drop-shadow` in the same hue for the outer bloom.
   - A slow 1.6s ease-in-out opacity pulse between 0.85 and 1.0. Subtle. It should read as *live*, not as *blinking*.
4. **Fallback badges** — for any required slot with no assigned shape, a rounded text chip in the panel's lower third reading the slot name in the appropriate color.

**Simultaneity is a hard rule.** All lit buttons appear on the same animation frame. The strength button and the special button never stagger, never sequence, never trail. If a future version adds motion inputs (quarter-circles), those animate as a directional trail in Color A while the attack buttons still appear as one simultaneous flash at the end.

**Accessibility.** Two colors alone excludes red-green colorblind users, so the two roles differ in *three* ways: hue, stroke style (direction = solid ring, attack = solid fill with a double ring), and an optional always-on text label under each lit button. The default palette (`#4CC9F0` cyan / `#F72585` magenta) is distinguishable under deuteranopia and protanopia; both colors are user-editable in Settings with a live contrast preview. Respect `prefers-reduced-motion` by disabling the pulse and the panel fades.

---

## 7. Controller integration

The program should not just *describe* buttons — it should know the user's actual controller.

### 7.1 Detection and polling

Browser Gamepad API. Listen for `gamepadconnected` / `gamepaddisconnected`. Poll inside the existing animation-frame loop; do not add a second timer. **Polling runs only in Interactive mode and on the Controller screen** — in Visual mode it is skipped entirely, per §4.7. Cache `navigator.getGamepads()` once per frame — it allocates a fresh array on every call and calling it per-button in a hot loop is a real, measurable cost.

Browsers will not report a gamepad until it has been interacted with. Show "*Press any button on your controller*" while waiting, and never treat a silent gamepad as an absent one.

### 7.2 The mapping wizard

Reached from **Settings → Controller → Map buttons**. **Twelve steps** — one per physical slot. The four alias slots (`STRENGTH_L/M/H`, `SPECIAL`) are not bound here; they are assigned in Role Assignment (§7.5) because they point at other slots rather than at gamepad indices.

1. The user's own Layout Profile renders on screen. The slot being mapped **lights up in Color B** — the same visual language as the drill, so the wizard teaches the overlay while it configures it.
2. Prompt: "Press the button that lights up."
3. Capture the first gamepad button index whose `pressed` is true or whose `value` exceeds 0.5, held across two consecutive frames (debounce against contact bounce and against analog triggers drifting past threshold).
4. Conflict check: if that index is already bound, offer *Reassign* (steal it, clearing the old slot) or *Cancel*.
5. **Skip** and **Back** are always available. Skipping leaves the slot unbound, which is legal.

**Axes.** Analog sticks report axes, not buttons. During direction mapping, also watch axes; an axis crossing ±0.5 binds as `{ type: "axis", index: 0, sign: -1 }`. Default deadzone 0.35, adjustable 0.1–0.7 with a live visual readout so the user can dial out a worn stick's drift. D-pads report as buttons on some browsers and as a hat axis on others — support both, and detect which by watching what actually fires.

**Presets** for common controllers (Xbox, DualSense, Hitbox, generic XInput), offered as a starting point at the top of the wizard with an "*or map manually*" link. A preset fills all twelve bindings in one click; the user then only fixes what's wrong.

### 7.3 Live input readout

A small always-available panel (toggled with `G`) showing every mapped slot as a dot that lights when pressed, plus raw axis values. This is the diagnostic. When a binding is wrong, this is how the user finds out in three seconds instead of being confused for ten minutes.

### 7.4 Input matching — the mechanics behind Interactive mode

This section defines *how* an input is judged. **When** it is judged, and what happens as a result, is §4.7. In Visual mode none of this runs at all.

- **Window.** The window opens the instant the cycle's **first** panel appears — whatever that panel is — and closes at the end of BLANK, right before the next move is selected. It deliberately covers the entire cycle including the rest period, so that a late-but-correct input still counts and so that no preset can produce a window too short to be fair. (A window tied to the BUTTONS panel would collapse to a single panel's length in the Speed preset — 500ms at 4.0× — and would defeat the whole point of answering during the name.)
- **Match.** The pressed set must equal the move's resolved required set: every required slot down simultaneously within a **4-frame / ~66ms tolerance** — the same leniency real fighting games grant for multi-button presses, and non-negotiable, since no human presses three buttons on the same frame — and no *extra* mapped button down. Unmapped buttons are ignored entirely.
- **Resolution order.** Match against the *resolved physical* set: logical directions resolved through the current facing (§3.7), aliases resolved through Role Assignment (§7.5). The user presses physical buttons; matching happens in physical space.
- **Debounce.** A slot counts as pressed once its state has held for two consecutive frames, same as the mapping wizard. Prevents contact bounce and analog-trigger jitter from registering as an attempt.
- **One attempt per cycle.** The first complete non-matching set that settles counts as the attempt and locks; further input in that cycle is ignored. Without this, mashing eventually hits every combination and every move scores as correct.
- **Reaction time** is measured from first-panel appearance to the frame the correct set completes. If the Buttons panel had already been shown, the hit is tagged *assisted* and tracked separately.

Requires complete bindings for the move's required slots. A Layout Profile is *not* required — matching works fine against the text-badge fallback.

### 7.5 Role assignment

The four alias slots need owners, and this is the screen that gives them owners. It is small — four dropdowns — but it is load-bearing, because it is what lets a move be defined abstractly as *forward + special + heavy* and still light the right two physical buttons on any controller in the world.

| Alias | Answers the question | Default |
|---|---|---|
| `STRENGTH_L` | Which button is Light? | `ATK_1` |
| `STRENGTH_M` | Which button is Medium? | `ATK_2` |
| `STRENGTH_H` | Which button is Heavy? | `ATK_3` |
| `SPECIAL` | Which button is the special / macro? | `ATK_4` |

Each dropdown lists `ATK_1`–`ATK_8` and, if a Layout Profile exists, highlights the corresponding button on a thumbnail as the user hovers each option. If the AI read printed legends off the photo in Stage 5 (`LP`, `MK`, `HP`), these arrive pre-filled and the user's job is to glance and confirm.

Changing an alias re-lights every move that uses it, immediately, with no per-move edit. Two aliases may not point at the same physical slot; attempting it swaps them rather than erroring. This screen lives under **Controller**, sits directly beneath the mapping wizard, and is also linked from the Moves editor, since that is where a user is most likely to realise the assignment is wrong.

---

## 8. Screens

| Screen | Purpose |
|---|---|
| **Drill** | The main event. Panels, speed slider, Visual/Interactive toggle, start/pause, minimal chrome that auto-hides after 3s of no mouse movement. |
| **Moves** | The catalog editor. §3.5. |
| **Layout** | Photo upload, AI detection, confirmation/adjust. §6. |
| **Controller** | Mapping wizard, role assignment, live readout, deadzone. §7. |
| **Settings** | Screen composer, randomizer mode, facing mode, Interactive options, colors, advanced timing, import/export. |
| **Stats** | Per-move accuracy and reaction time, Interactive mode only. Reachable from pause. |

Keyboard shortcuts on the Drill screen, all single-key so they work with one hand on the stick: `Space` start/pause, `→` skip to next move, `←` repeat the current move, `[` `]` speed, `V` toggle Visual/Interactive, `G` gamepad readout, `Esc` back to menu, `F` fullscreen.

One caution: in Interactive mode with keyboard fallback active, drill shortcuts and answer keys share a keyboard. Reserve the arrow keys and the mapped letter row for answering, and move skip/repeat to `.` and `,` while that fallback is on. A user should never skip a move by trying to answer it.

---

## 9. Persistence

- **Settings, move catalog, bindings** → `localStorage`, one namespaced key, written debounced at 300ms.
- **Layout Profile images** → IndexedDB as blobs. Never localStorage; a phone photo will blow the quota instantly.
- **Export** → a single `.smt.json` file containing everything, with images inlined as base64 data URIs. This is how a user backs up, moves to another machine, or shares a fully-configured profile for a specific character with a friend.
- **Import** → validate against schema version, migrate if older, and always ask before overwriting an existing profile.
- **Schema version field on everything.** Bump on breaking change, write a migration, never silently drop unknown fields — forward compatibility means a newer export opened in an older build degrades instead of corrupting.

---

## 10. Edge cases

| Case | Required behavior |
|---|---|
| No moves enabled | Refuse to start, explain why, link to Moves. |
| One move enabled | Run it; suspend no-repeat rules. |
| Move has no description, Description panel active | Skip the panel, don't spend its time. |
| No Layout Profile, Buttons panel active | Render slot names as text badges. Never blank. |
| AI detects fewer than 4 buttons | Retry once with contrast boost, then classical fallback, then manual draw. |
| AI detects more than 12 physical buttons | Keep the 12 highest-confidence, list the rest in the confirmation screen as "*possible extras*" the user can promote. |
| Photo is portrait / extreme aspect | Letterbox, never crop or stretch. Warn if the ratio is outside 0.5–2.5. |
| Gamepad disconnects mid-drill | Toast notification, drill continues, Interactive mode falls back to Visual behavior until reconnect — it does not stop or error. |
| Interactive mode selected, no gamepad and no keyboard fallback configured | Offer the keyboard fallback inline; if declined, fall back to Visual and say so. Never present an unanswerable drill. |
| Move has an unbound required slot, Interactive mode | Skip that move in the pool, name it once in a notice. It stays available in Visual mode. |
| Correct input arrives during the flash of a previous correct input | Ignore. One resolution per cycle. |
| Button held down across cycles | With *Require release* on, does not re-register. With it off, may register immediately on the next cycle — documented, not a bug, and the reason the option exists. |
| Two gamepads connected | Bind to the first that sent input; a switcher lives in Controller settings. |
| Window resizes / rotates mid-panel | Re-layout without restarting the timer. Normalized geometry makes this free. |
| Tab backgrounded | Auto-pause on `visibilitychange`. rAF throttling would otherwise desync every timer. |
| Speed changed mid-panel | Recompute from elapsed fraction, per §4.4. |
| Name exactly 20 chars | Must fit the largest panel size at 1280×720 without wrapping. Test with `WWWWWWWWWWWWWWWWWWWW`. |

---

## 11. Build order

| Phase | Deliverable | Done when |
|---|---|---|
| **1 — Core loop (Visual mode)** | State machine, timing, speed slider, 17 built-in moves, all three panels — with BUTTONS in its text-badge form | A user can run the default Name → Buttons preset in Visual mode at any speed with zero configuration, no photo, and no controller. |
| **2 — Catalog & composer** | Moves editor, role assignment, direction resolution, panel ordering, presets, randomizer modes | Every text-side feature in §3 and §4 works and persists. |
| **3 — Layout AI** | Upload, vision call, refinement, confirmation UI, lit overlay replacing the text badges | A photo of a stick becomes a working glowing overlay in under 10 seconds, one click of confirmation. |
| **4 — Controller** | Gamepad detection, mapping wizard, live readout | Every physical button is bound and visible in the readout. |
| **5 — Interactive mode** | Mode toggle, input matching, early resolution, keyboard fallback, stats, drill-these | Answering during the name skips the rest of the cycle; the app can name your three worst moves. |

Phases 1 and 2 are a complete, shippable product on their own — Visual mode, fully working, which is the entire program as originally described. Phase 3 is what makes it feel like magic. Phases 4 and 5 are what turn a flashcard deck into a trainer.

---

## 12. Acceptance criteria

**Cycle**
1. With Name → Buttons at 1.0×, one full cycle takes 5.0s ± 100ms (NAME 1.0 + GAP 1.0 + BUTTONS 2.0 + BLANK 1.0). With Name → Description → Buttons it takes 7.5s ± 100ms.
2. Moving the slider from 50 to 100 mid-panel shortens the *current* panel, not just the next one.
3. Over 200 cycles in shuffle-bag mode with 17 moves enabled, every move appears between 11 and 12 times and no move appears twice in a row.
4. Disabling all but one move produces continuous repeats of that move with no error.

**Catalog**
5. The name field physically will not accept a 21st character.
6. In a Name → Description → Buttons order, a move with an empty description runs a 5.0s cycle rather than 7.5s — the panel's 1.5 beats *and* its trailing GAP's 1.0 beat are both dropped, and two GAPs never run consecutively.
7. Reassigning which physical button is `STRENGTH_H` in Role Assignment immediately changes the lit buttons for all heavy moves, with no per-move edit.
8. Switching facing from right to left swaps which physical button lights for every `DIR_F` and `DIR_B` move, and changes nothing else.

**Layout**
9. A clear, well-lit photo of a standard 8-button fightstick yields ≥ 11 of 12 physical buttons correctly detected and correctly slot-assigned before any manual adjustment.
10. Every detected shape's centroid falls within 3% of image width of the true button center.
11. The overlay stays registered to the photo across window resize, fullscreen, and thumbnail rendering — same normalized coordinates, no drift. Confirm the render source is the rectified full-resolution image, not the original, by checking that a deliberately angled photo produces a flat-looking panel.
12. Killing network access still produces a usable layout via the classical fallback.
13. Deleting a detected shape and drawing a replacement produces a shape indistinguishable in behavior from a detected one.

**Controller**
14. The mapping wizard binds all 12 physical slots on an XInput pad without a single mis-detection, using two-frame debounce. It presents exactly 12 steps, not 16.
15. Unplugging the controller mid-drill does not interrupt the drill.

**Modes**
16. In Visual mode, `navigator.getGamepads()` is never called and no input can alter the cycle. A full 20-cycle run takes exactly 20 × the configured cycle duration.
17. In Interactive mode, pressing the correct combination **while the Name panel is still showing** cancels every remaining panel and advances after a 0.5-beat BLANK — the Buttons panel is never displayed.
18. The same correct combination pressed during BLANK still counts, and is recorded as a hit.
19. A correct combination pressed after the Buttons panel appeared is recorded as *assisted*, not as a clean hit.
20. Pressing a correct combination *plus* one extra mapped button registers as wrong, and the cycle continues on its normal timer.
21. Mashing every button for a full cycle produces at most one recorded attempt, and that attempt is wrong.
22. Switching Visual → Interactive mid-session takes effect on the next cycle, not the current one.
23. Unplugging the gamepad in Interactive mode silently degrades to Visual behavior; replugging restores it.

**General**
24. Full state survives a hard refresh, including the layout image.
25. Export → clear all data → import restores an identical app.
26. `prefers-reduced-motion` disables the pulse and all panel fades.
27. At 4.0× speed in Interactive mode, no dropped frames on a mid-range laptop.

---

## Appendix A — Open questions

1. **`LOW` vs `DOWN` as directions.** §3.3. Merge or keep separate — a data decision, no code impact.
2. **Description character cap.** Set at 140 as a soft limit; the brief's "max 20 character" may have been intended to cover both fields. Trivially changed in one constant.
3. **"Sixteen buttons."** Read as **12 physical** (4 directions + 8 attacks) that the AI detects in the photo, plus **4 logical aliases** (Light, Medium, Heavy, Special) that point at physical slots. That is the reading the whole spec is built on. If instead sixteen *physical* buttons were meant, raise the slot count and the detection cap — both are single constants, and nothing else in the design changes.
4. **`50 Super` / `100 Super` classed as `SUPER`.** The brief described them as "neutral special unique" and "forward special unique." They are modelled here as `class: SUPER` with `strength: UNIQUE`, on the reading that "unique" means "not an L/M/H variant." If they are meant to be ordinary specials that simply take no strength modifier, change `class` to `SPECIAL` — behavior is identical either way, since §3.6 keys off `strength`, not `class`. Their default button set (§3.6) is likewise a convention, not a fact about the user's game.
5. **Motion inputs.** The current model treats a special as *direction held + special button*, which is how modern-control and macro-button layouts work. If classical motions (236, 623, 41236) are wanted, they extend the `primary` field from a set to an ordered sequence and add a trail animation — the data model already tolerates this without a breaking change.
6. **Audio.** No sound is specified anywhere, and there is deliberately no mute shortcut. A tick on panel change and a distinct tone on correct input would let users drill *without watching the screen*, which is arguably the highest-value form of this trainer — you cannot look at a monitor mid-match. Worth considering for Phase 5; it would also need a mute key and a volume control added to Settings.
