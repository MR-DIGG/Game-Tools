# Visual Design System — Rivals Combat Visualizer

This document specifies the visual language for this project. Follow it precisely. Every section below is a constraint, not a suggestion. If a rule conflicts with a default reflex, prefer the rule.

---

## 1. The Brief — Read This First

**Concept.** This project's visual identity is a *strategic-studies dossier filed in a bureau archive*. Think: a leather-bound case file under low warm light, opened on an architect's drafting board. The interface is a typeset document the user navigates, not a control panel they operate.

**The one memorable thing.** A serif display title set against ruled headers, numbered list-actions, and monospace technical labels — like a journal masthead. The user should feel they've opened a printed document, not booted up a SaaS app.

**Avoid at all costs:**
- SaaS dashboard aesthetics (rounded cards, soft shadows, blue accents)
- Cyberpunk neon (glowing cyan, magenta, electric blue, hot pink)
- Material Design (elevation shadows, ripple effects, FAB buttons)
- Generic "modern minimal" using Inter, Roboto, or system-ui as primary
- Decorative iconography (icons next to every label, accent-colored icon boxes)
- Glassmorphism overuse (blur effects everywhere)

If your output reads like any of the above, you've failed the brief.

---

## 2. Typography — Three Voices, Always

Type carries the entire identity. Use exactly three fonts. Each has a strict role.

**Display & editorial accents — `Instrument Serif`**
A modern serif with print weight. Used for: the primary product title, page headlines inside modals, the magnification readout (the one big number), italic captions and quotes, and the standout "primary" action in a list. Always renders in `font-weight: 400` — the design weight is in the serif itself, not bolding. Reach for italic when the word is connective or decorative ("Combat *Visualizer*", "Options *& Settings*"). Tight tracking on large sizes: `letter-spacing: -0.015em` to `-0.028em`.

**Body & controls — `IBM Plex Sans`**
The neutral working font. Used for: action labels, option labels, description paragraphs, hint text. Weight 400 by default; 500 sparingly for emphasis. Body sizes 13–15px. Line-height 1.55–1.7 for paragraphs.

**Labels, codes, technical readouts — `JetBrains Mono`**
The "indexed" voice. Used for: every uppercase small-caps label (BUREAU OF STRATEGIC SYSTEMS, MAGNIFICATION, IMPLEMENTS), all numbered indices (01, 02, 03), all coordinates and tabular numbers, all project codes (R-0001, SHEET 01), key bindings, file references, and modal section numbers (No. 01, No. 02). Weight 400 or 500. Size 10–11px. **Always uppercase, always with generous tracking: `letter-spacing: 0.18em` to `0.32em`.** This wide tracking is non-negotiable — it's what makes the mono labels feel stamped rather than typed.

**Loading.** Always preconnect to Google Fonts and load all three families. Provide system fallbacks: `Georgia` for serif, sans-serif for Plex, `ui-monospace, monospace` for Mono. Never substitute another font for any of these three.

**Forbidden fonts.** Inter, Roboto, Arial, system-ui, Space Grotesk, Helvetica Neue, Manrope, Geist, Satoshi. Do not use them anywhere.

**Hierarchy is built from contrast across multiple axes, not size alone.** A 28px serif italic readout reads as more important than a 14px sans label not just because it's bigger but because it's serif, italic, tabular-numbered, and isolated by whitespace. Never create hierarchy with `font-weight: bold` as the only signal.

---

## 3. Color — Warm Dossier Palette, One Accent

Use exactly these hex values. Do not introduce new colors. Do not adjust them "slightly."

```
--paper:        #e8e2d4   /* primary text — warm cream, not white */
--paper-dim:    #b8b0a0   /* secondary text */
--paper-fade:   #7a7468   /* tertiary text, mono labels */
--paper-ghost:  #4a463e   /* near-invisible, dividers */
--ink:          #15130e   /* base background — warm near-black */
--ink-rise:     #1c1a14   /* raised surfaces (modal panels) */
--ink-recess:   #100e0a   /* recessed surfaces (toggle wells) */
--rule:         rgba(232, 226, 212, 0.12)   /* hairline divider */
--rule-strong:  rgba(232, 226, 212, 0.28)   /* section divider */
--stamp:        #c8492e   /* THE accent — vermillion */
--stamp-fade:   rgba(200, 73, 46, 0.45)
--stamp-wash:   rgba(200, 73, 46, 0.08)
```

**Rules for the accent (`--stamp`).** Maximum two uses per screen. The accent is a *stamp*, not a decoration. Valid uses: a single state marker (filled square on the active mode tag), an active-list indicator (filled square next to the selected tool), the underline that reveals on the most important hover target, an attention border on a notice that requires attention (the "Awaiting Logic" badge). Invalid uses: hover backgrounds on every button, icon tinting, gradient stops, default text color, every interactive element. If you find yourself adding `--stamp` to a third element on a screen, remove it from two of them first.

**Surface hierarchy is conveyed through `--ink`, `--ink-rise`, `--ink-recess` — never through shadows.** A modal panel sits on `--ink-rise` with a 1px left border in `--rule-strong`. A toggle well is `--ink-recess`. Do not use `box-shadow` to express elevation.

**No blue. No teal. No cyan. No green.** Not as accents, not as semantic indicators. If you need a warning or error state later, sample a warmer tone from a real ramp (e.g. an amber `#d89c4a`) — never reach for default `#22c55e` green or `#3b82f6` blue.

---

## 4. Shape Language — Zero by Default

**Border radius: `0` everywhere.** This is the rule. Every button, every panel, every input, every modal, every toggle, every badge has square corners.

**Permitted exceptions, all intentional:**
- The pillar marker in the tool palette (circle, because pillars are round)
- The vermillion origin dot drawn on the canvas (3px square — still square)
- The page itself, where it bleeds to the viewport edge

If you have to ask whether something should be rounded, the answer is no.

**Edges and dividers.** The interface is built from hairlines, not shadows.
- `1px solid var(--rule)` for incidental dividers (between list rows)
- `1px solid var(--rule-strong)` for section dividers (under headers, around modal panels)
- Never use 2px or thicker borders except for the vermillion vertical indicator that appears on hover (`width: 2px`/`3px` and `background: var(--stamp)`)

---

## 5. Spacing — Asymmetric, Rhythmic, Never Uniform

Use 4px as the base unit. But never use the same spacing twice in a row when it can be varied with purpose.

**Asymmetric padding is mandatory on signature components.** A masthead header has more padding-bottom than padding-top because it's anchored to a rule. A modal has `padding: 44px 48px 28px 44px` — not `padding: 32px` everywhere. The action list has `padding: 22px 12px 22px 4px` on each row to leave room for the hover indicator on the left.

**Rhythm.** Dense rows (the tool palette, with 15px vertical padding per row) should sit near generous open space (the canvas itself). The construction view's left palette is tight; the canvas is the breath. Don't try to give every region the same density.

**Grouping.** Related things touch (the project code components separated only by a slash-divider). Unrelated things have a ruled line and 22px+ between them. Whitespace is the primary grouping mechanism — never use boxes to group.

---

## 6. Component Patterns — Use These, Reject Others

**Action list (replaces button rows).** A vertically stacked list of rows separated by hairlines. Each row has three columns: a mono-numbered index (`01`, `02`, `03`), the label, and an arrow glyph (`→` or `⟶`). On hover, a vermillion vertical bar appears on the left (`transform: scaleY` from 0), the row's color shifts to `--paper`, and the arrow translates right. The primary action in the list renders its label in 28–30px Instrument Serif italic — making it dominant through type contrast, not button chrome.

**Numbered tool list (replaces icon palette).** A vertical list of rows. Each row: `01` index in mono, name in 12px uppercase letter-spaced 0.22em, small 9px square marker on the right. Active state fills the marker with `--stamp` and the index with `--stamp`. Indent the active row 8px and show a vertical vermillion bar 16px to its left.

**Topbar with three-column grid.** `grid-template-columns: 1fr auto 1fr`. Left: back link + project code. Center: a mode tag (small filled square + uppercase mono label). Right: forward action or secondary nav. Topbar gets a subtle gradient fade-to-transparent at the bottom and a 1px rule at its base.

**Project code (replaces breadcrumbs).** Mono text in the form `[STAMP]-0001 / Sheet 01 / Construction`. The case number is colored `--stamp`. Divider slashes are `--paper-ghost`. The current mode is `--paper`. All uppercase, letter-spacing 0.16em.

**Marginal notes.** Vertical text in the page margins set in mono, rotated `writing-mode: vertical-rl` + `transform: rotate(180deg)`. Use them to show issue number, file date, volume — like a print magazine's margin.

**Side-pinned modal panel (replaces centered card modals).** Modals slide in from the right as a full-height panel on `--ink-rise` with a `--rule-strong` left border. Width `min(460px, 92vw)`. They animate in with `transform: translateX(28px) → 0` and `opacity: 0 → 1` on a `cubic-bezier(0.22, 1, 0.36, 1)` curve over 360ms. Close control is a typographic "× Close" link in the top-right of the panel, not an X icon button.

**Sheet/file reference callout.** Bottom-right corner of a working canvas. Large serif italic label (e.g., "Sheet 01") above a mono small-caps subtitle ("Field Study · Scale 1 : 1"). Right-aligned.

**Transport controls (replaces button rows for media playback).** A single horizontal strip bordered top and bottom with `--rule-strong`. Each control is a mono small-caps label preceded by a small glyph (`▶`, `»`, `↺`). The primary control's glyph is colored `--stamp`. Buttons are separated by a 1px right border, no border on the last child. No rounded corners, no background fills, no gaps.

**Typographic link (replaces secondary buttons).** Mono small-caps text with an arrow glyph, no button chrome. Hover state reveals a 1px vermillion underline using `transform: scaleX(0) → 1` with `transform-origin` swapping from right to left on hover-out vs hover-in.

**Components you must NOT use:** rounded cards with shadow, pill buttons, FABs, hamburger menus, icon-prefixed labels where the icon doesn't navigate, accent-colored icon boxes, badge chips with rounded fills, drop shadows for elevation, gradient backgrounds for buttons, "ghost" buttons with rounded outlines, segmented control pills.

---

## 7. Interaction & Motion — Restrained, Surgical

**No hover lifts.** No `transform: scale(...)` on hover. No `box-shadow` appearing on hover. No `translateY(-2px)` on hover.

**Permitted hover behaviors:**
- Color shift: secondary text → primary text on link hover (`--paper-dim` → `--paper`)
- Indent shift: a list row indents 4–8px on hover via `padding-left`
- Vertical bar reveal: a 2–3px vermillion bar appears on the left of the hovered row via `transform: scaleY(0) → 1`
- Underline reveal: a 1px vermillion underline grows on the typographic link via `transform: scaleX(0) → 1`, origin shifts on hover-out
- Arrow translation: arrow glyphs translate 4–12px to the right on hover
- Toggle slide: the thumb slides across with `cubic-bezier(0.22, 1, 0.36, 1)` over 220ms

**Transition timing.** Use specific durations for specific properties — never `transition: all`. Common durations: 160ms (color shifts on small elements), 180–200ms (color shifts on rows), 220–280ms (transforms), 360ms (modal panel slide-in). Use easing curves intentionally: `ease` for color, `cubic-bezier(0.22, 1, 0.36, 1)` for transforms and reveals.

**Page-enter choreography.** Use a stagger animation on the main menu's hero stack. Each child rises (`translateY(10px) → 0` + `opacity: 0 → 1`) with a 90ms delay between siblings, over 700ms on `cubic-bezier(0.22, 1, 0.36, 1)`. This is the single piece of choreography in the app — do not add stagger to other views.

**The simulation badge enter.** When entering simulation mode, the info block fades up after a 220ms delay over 380ms. This is the only delayed-reveal in working views.

**No spinners.** If content can appear without loading state, let it appear.

---

## 8. Canvas & Drawing Surface

The construction grid is rendered on a 2D canvas with these rules:

- Background: radial gradient from `#1a1812` at center to `#0e0c08` at edge — warm paper-under-light, not flat black
- Minor grid lines: `rgba(232, 226, 212, 0.06)`, 1px, every cell
- Major grid lines: `rgba(232, 226, 212, 0.14)`, 1px, every 5 cells
- Origin marker: vermillion crosshair (`rgba(200, 73, 46, 0.55)`) with a 3×3px filled dot at the origin point — the *only* color on the canvas itself
- Obstacle palette uses warm paper-toned colors (`#cdc4b0`, `#968d78`, `#6f6755`, `#e8e2d4`) so placed objects read as drafted forms on paper, not glowing tech blocks
- Hover preview for placement: 35% opacity preview of the obstacle + 1px outline in `rgba(232, 226, 212, 0.55)`
- Hover preview for erase: four small corner tick marks in vermillion at the cell corners — drafted/architectural feel, not a full bounding box

Never use `--stamp` for obstacle colors. The accent stays for UI signaling only.

---

## 9. Voice — How Text is Written

Copy reinforces the dossier aesthetic.

- The product is filed under a case number (`R-0001`) and exists on a "sheet" (`Sheet 01`), not in a "project" or "workspace"
- Sections are numbered with prefixes: `No. 01`, `No. 02`, `№01`
- Dates are written in full: `Filed 12 May 2026`, not `5/12/26`
- Modal subtitles use "Preferences · No. 02" or "Colophon · No. 03" — bureaucratic indexing
- Headers read as document headings, not UI labels: "A Pre-Engagement Study" beats "Welcome to the simulator"
- Italics carry editorial weight: write "The field, *as constructed*." not "Your built field"
- Use the em-dash and the middle-dot generously: `—`, `·`
- Use the figure-dash for ranges: `Vol. I`
- Mode labels are nouns, not verbs: "Construction" and "Simulation", not "Build" and "Run"

---

## 10. Verification Checklist

Before declaring any UI work complete, answer all of these. If any answer is "no," revise.

1. Are there exactly three fonts used, with Instrument Serif on at least one display element, JetBrains Mono on every label and code, and IBM Plex Sans on body copy?
2. Does the vermillion accent appear at most twice on the current screen?
3. Is every corner square (excluding the documented pillar/origin exceptions)?
4. Are all dividers hairlines (1px) — and are there no `box-shadow` rules anywhere?
5. Does at least one element use deliberately asymmetric padding?
6. Is hierarchy built from at least two axes of contrast (size + font, weight + tracking, color + isolation), not size alone?
7. Are hover effects limited to color shifts, indent shifts, bar reveals, underline reveals, and arrow translations — with no scale or shadow changes?
8. Is at least one number on the screen set in 24px+ Instrument Serif (the "one big number" moment)?
9. Would a designer with taste look at this and identify at least three intentional decisions that distinguish it from a default Tailwind/shadcn output?
10. Does the screen feel like a typeset page from an archived document, not like an app interface?

If all ten are yes, ship it.
