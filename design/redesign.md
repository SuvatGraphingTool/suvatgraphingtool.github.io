# The redesign — hand-off

An experiment the user asked for on 1 November 2026: the whole app redone in
the spirit of linear.app "with a bit of our taste". It lives apart from the
real sites and they decide later which parts, if any, go back to `ai`.

## Where it lives

| | |
|---|---|
| Branch | `redesign` (worktree `.claude/worktrees/redesign`) |
| Live | https://suvat-redesign.suvatgraphingtool.workers.dev |
| Deploy | `scripts/deploy-redesign.sh` — committed `redesign` only, after every suite |
| Sync from ai | `scripts/sync-redesign.sh` — merges `origin/ai` in a detached worktree, tests, pushes, deploys |
| Push | `GH_TOKEN=$(gh auth token -u SuvatGraphingTool)` — the default gh account gets 403 |

- Redesign work goes on `redesign` **only**. Never on `ai` or `main` unless the user says so.
- Two sessions push this branch: **always `git fetch` and merge `origin/redesign` before pushing.**
- Ask Suvat works here because the redesign address is in `ALLOWED_ORIGINS` in
  `worker/wrangler.toml` **on `ai`** (commit dd96dce). If Ask Suvat ever stops
  answering here, check that line survived first.

## What was built, and where

- **`css/tokens.css`** — rewritten. Inter for the interface, Merriweather still
  the maths. Near-black night (the default) and clean day. 4 px spacing scale,
  radii 6 / 10 / 14, motion tokens (`--spring`, `--spring-soft`, `--dur-1..4`).
  The scene tokens (sky, stadium) re-lit to match. **Physics hues unchanged.**
- **`css/shell.css`** — the redesign's component layer, loaded **last**, so it
  is the final word on every control. The older CSS files are still there and
  still do the inner layout of pieces it doesn't redraw.
- **`js/shell.js`** — the sidebar's views (`data-view` = home / scenarios /
  library on `#app`), breadcrumbs, the step track, the ⌘K command menu, the
  shortcuts sheet, toasts, offline notice, phone drawer, speed popover. It
  **presses the app's own buttons** (a scenario from ⌘K is the real card,
  clicked) and calculates nothing (rule 4).
- **`js/board/ink.js`** — drawing on the whiteboard: hand / pen / highlighter /
  arrow / eraser, undo/redo, ink stored in board coordinates (pans and zooms
  with the frames), kept in localStorage `suvat-board-ink-v1`.
- **`js/app.js`**, small edits only: `launch()` goes straight to `runFlight()`
  (the "How fast?" dialog is gone, its DOM is kept hidden because app.js still
  references it); `syncRate()` also updates the speed popover's scale;
  `applyTheme()` writes `#theme-label`; the theme switch runs in a View
  Transition; default theme is dark; `initShell()` at the end.
- **`index.html`** — the header became the sidebar + top bar; every id app.js
  wires to was kept. The pane layout picker (`#lay`) moved into the Display
  panel, playback speed into the transport bar.

## The design rules it keeps

1. **Chrome is monochrome.** The primary button is ink (white on night, black
   on day), never orange. Switches, chips, the play button: ink. This is the
   house rule in `design/theme.js` — an orange control next to an orange
   velocity line stops reading as a control.
2. **The orange is the brand's only.** The logo, Ask Suvat, the focus ring, the
   current-step dot. Nothing else.
3. **Logos.** The main logo is the orange tile with a white arc ending in a ball
   (`#logo` symbol, also the favicon). The Spark (`#spark`) is the AI's mark,
   used for Ask Suvat only, always the star alone: no tile, no glow, a transparent backdrop (the user, 7 Nov). The wordmark is **SUVAT**, in capitals (the user, 1 Nov; before that it was
   "suvat", and before that "suvat ai"). The tab reads "<where you are> | SUVAT",
   e.g. "Whiteboard | SUVAT", set in js/shell.js crumbs().
4. **Type over decoration.** Big headings tight (−0.03 em), body open (1.6).
   13 px is still the floor everywhere (rule 3).
5. **Every press answers.** Buttons sink (`scale(.965)`, 80 ms in) and spring
   back; toggles travel on `--spring`; floating things spring in.
6. **Frosted glass only on what floats** over moving content (top bar, HUD,
   popovers, dialogs). Everything else is hairline borders.
7. Use **`--frost`** for chrome glass. **Never redefine `--glass`** — the canvas
   scenes read it for windows.

## Bringing in a ship from `ai`

New library scenarios, stages and kits inherit the theme through the tokens and
usually need nothing. Restyle when a ship adds or changes **chrome** (CSS,
cards, dialogs, the parts strip, Ask Suvat replies, the composer). Do it in
`css/shell.css`, not in the older files, so `ai`'s next merge doesn't conflict.

Then: every `test/*.test.mjs`, `node tools/modulepreload.mjs` if modules
changed, fetch + merge `origin/redesign`, push, `scripts/deploy-redesign.sh`,
and check the live bytes match the commit.

## Gotchas already paid for

- `.icon-btn` / `.tbtn` set `display`, so a bare `.x { display:none }` declared
  earlier loses. Hide with a more specific selector (`.top .menu-btn`).
- Anything merely faded still catches the pointer: hide with `visibility`
  (see `.bd-empty`), or drags won't pan.
- `preview_start` reads the **main** checkout's `.claude/launch.json`. Run
  `node dev-server.mjs 4188` from this worktree in the background and open
  `http://localhost:4188` by URL.
- Browser-pane screenshots often lag a frame behind a click; trust a
  `javascript_tool` read of the state over the picture.
- The browser's policy check sometimes refuses the live `workers.dev` address;
  fall back to comparing the live bytes with `curl`.

## Open

- On `ai`: a composed scene with no parts shows "This question has no parts.
  Each one stops the motion…" in the parts strip.
- Whiteboard ink is per browser (localStorage); there is no sync or export yet.

## A second look, on trial: Scoreboard

Asked for on 22 December 2026, out of five candidates: the stadium's own board.
White on black (black on white by day), square corners, heavy two-pixel rules,
Barlow with Barlow Condensed for display, and the readouts over the stage set
large as the score.

- **Where it is on.** `data-look="scoreboard"` on the root, set before the first
  paint by a script in `index.html`. On by default **only on the dev site**
  (suvat-redesign…workers.dev). Anywhere, `?look=scoreboard` or `?look=floodlit`
  picks one and is remembered in `localStorage` (`suvat-look`). So merging
  `redesign` into `main` does not change the look students see.
- **Where it lives.** Role values at the foot of `css/tokens.css`; the little
  that roles cannot say in the last section of `css/shell.css`. With the look
  off, none of it applies and its two faces are not fetched.
- **What it keeps.** The physics hues, the scene and the status colours are
  untouched (rule 2). Chrome is still ink on surface. Text steps are one pixel
  up, because Barlow stands smaller than Inter: the floor is 14, never under 13
  (rule 3).
- **Capitals are for the chrome's own fixed words only** (Home, Launch,
  Display). Never a scenario's name, a readout, a box label or working: a is not
  A and m is not M (rule 1). `.m` is exempt from capitals and tracking. Arabic
  gets neither capitals nor tracking and keeps its own faces.
- **To make it the site's look**, drop the host test in `index.html`. **To end
  the trial**, delete that script and the two CSS sections.

## A third look: Meridian, the mature one (28 December 2026)

Asked for as "a totally new look, distilled from this design system — more
mature, more pleasing to the eye — and a landing page like a multi-million-dollar
company's". Now the **default on the dev site** (it replaces Scoreboard there);
`?look=scoreboard` and `?look=floodlit` (the usual look) still pick the others,
and localhost stays on the usual look unless `?look=meridian`.

- **The system.** The same roles, re-voiced: a warm paper day (#F6F4EF) and a
  deep blue-black night (#0A0B0E); Inter throughout (Fraunces was tried for display and
  dropped the same day, at the user's word: "I don't like the font"); the hero is
  the rotating headline again, the sayings sliding up into place;
  the exam boards' strip shows `assets/landing/boards/<id>.svg` when one is there;
  corners 6 / 8 / 10 / 14 / 20 and pills for the primary actions; depth from
  layered shadow (`--shadow-md`, `--shadow-lg`) instead of lines; a faint light
  (`--aura-1`, `--aura-2`) behind each screen that can never be read as a
  quantity. Tokens at the foot of `css/tokens.css`, contrast measured there.
- **What it keeps.** Chrome in ink; the orange for the brand, Ask Suvat and the
  focus ring only (the hero's one italic word is the brand's orange); the physics
  hues, scenes and statuses untouched (rule 2); 13 px floor (rule 3); maths keeps
  its own faces (rule 1); Arabic keeps its own faces and gets the whole landing
  translated.
- **The landing.** Home, in this look only (`.lp` in `index.html`, hidden in the
  other looks): its own bar, the hero and the Ask box, the boards the library
  draws on, a real frame of the 3D stage, the experiments, twelve topics (each
  opens Past papers searched for it), how it works, a showcase of five real
  stages, the numbers (the scenario count is read from the library), a closing
  call and a footer. On a wide screen Home is full-bleed: the sidebar becomes a
  drawer (the landing's menu button opens it) and the app's top bar steps aside;
  on a phone the app's own bar stays. Every link presses the app's own control
  (`data-goto`, `data-press`, `data-ask-focus`, `data-lib-q`, in `js/shell.js`).
  No testimonials, logos or figures that are not the app's own.
- **The pictures** in `assets/landing/` are frames of the app itself (the 3D
  stage headless, the stages from `tools/stageshot`), as small JPEGs; redraw them
  when a stage changes.
- **To make it everyone's look**, drop the host test in `index.html`. **To end
  it**, delete the script branch, the two CSS sections and the `.lp` markup.
