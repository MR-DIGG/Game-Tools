# Game Tools: rules for this repo

This repo is a static GitHub Pages site (plain HTML/CSS/JS, served from the `main` branch root) that hosts small, independent video game tools. The root `index.html` is the hub page that links to each tool.

## Rules

1. **Text and data only.** No official art, logos, character portraits, sprites, icons or screenshots from any game. Character, item and move names as plain text are fine. Nintendo / The Pokémon Company is especially strict, so `pokemon-sleep-cooking/` stays text-only. Before committing any image, look at it; if it is game art, a screenshot, or a commercial product/brand image, leave it out and tell the owner.
2. **Each tool is self-contained in its own folder.** No shared build step, no frameworks, no bundler. `hub.css` is only for the hub page; tools must never link to it or to anything outside their own folder (CDN libraries and web fonts are OK).
3. **Don't refactor working tools unless asked.** Fix only what is needed (for example relative paths). No unrequested rewrites, reformatting or "improvements".
4. **The repo is public** (since 2026-12-02) and served by GitHub Pages. Keep personal details (real names, emails, local file paths) out of committed files.
5. **Tool-level CLAUDE.md files still apply** inside their folder (for example `marvel-rivals-sim/CLAUDE.md`: bump `real_version` by 0.001 per patch, append to `PATCH_NOTES.md`, put detailed notes in `patch-notes/`, follow `DESIGN_SYSTEM.md` and `variable_naming_system.md`).

## Adding a tool

- Create `<tool-name>/index.html` (kebab-case folder name) with everything it needs inside that folder.
- Add a card to the root `index.html` and a row to the table in `README.md`.

## Not in this repo (on purpose)

- Mono lives in the separate Storm desktop toolkit (with Dusk and Ward).
- Space Cadet Pinball recreation (built from decompiled Microsoft data, stays private), ASCII Forest (a toy), Cube Move Tracer (not a video game), Multiplay (video player).
