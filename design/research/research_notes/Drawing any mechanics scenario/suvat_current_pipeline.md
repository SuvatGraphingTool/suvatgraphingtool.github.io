# SUVAT today: how a mechanics question becomes an animated picture, and where it breaks

Audited read-only on 30 Dec 2026, from the `redesign` worktree at 3031d24. Paths are relative to the repo root,
`/home/tr/Projects/SUVAT-new/.claude/worktrees/redesign`. A "source" here is a file and line, not a URL.
For question 4, no live AI was called. Each prompt was given a plausible reader output (marked *hyp*), then sent
through the real deterministic code: the Worker's post-processing, `fromReading`, `composeSensibly`, and the kit's
`solve`, all run in Node. The script is `/tmp/claude-1001/s/014163827974/scratchpad/trace.mjs`, and its output is
quoted below.

## Q1. The pipeline: text → reading → recipe → engine → stage

### Takeaway
The pipeline has three stages. First, one LLM call (Gemma or Gemini, raced) fills a fixed, flat JSON form: a scenario id
from a closed list of 15, plus given numbers. Second, about 20 deterministic regex passes in the Worker and on the client
rewrite that form, choosing a library scenario or a composed "recipe". Third, a closed set of engines solves the numbers,
and a fixed renderer for each engine plays the result. The model never describes geometry, frames of reference, or a
sequence of physical phases. It only chooses among the shapes the app already has.

### Cited Findings
- **Client → Worker.** `js/ai/ask.js:316-321` sends the photo, PDF or text to the Worker with `readQuestion`/`readText` (`js/ai/capture.js`, `READER`). The Worker answers on `POST /extract` (`worker/src/index.js:64`). `POST /draw` is a separate route that draws an object icon (`worker/src/index.js:60-62`). — [worker/src/index.js](worker/src/index.js)
- **Models.** The defaults are `@cf/google/gemma-4-26b-a4b-it, gemini-3.5-flash-lite, gemini-3.1-flash-lite, gemini-3.8-flash:low, gemini-3.6-flash`. They are raced, and a second model is asked if the first has not answered after 4.5 s (`HEDGE_MS`), with a 25 s deadline (`worker/src/index.js:20,29,37,259`). Settings are temperature 0 and `thinkingLevel: 'minimal'`. The output is JSON mime with **no responseSchema**, because "Handed the schema, Flash-Lite answered every question with the same four fields" (`worker/src/index.js:153-167`). — [worker/src/index.js](worker/src/index.js)
- **Rate limits.** 40 calls per IP per day and 6 per minute (`worker/src/index.js:27-28`). The memory file notes about 20 free calls a day per model. — [worker/src/index.js](worker/src/index.js)
- **The prompt.** `systemPrompt()` (`worker/src/schema.js:102-344`) does several things:
  - It states "THE RULE: the model reads, it does not calculate" (`schema.js:3-8`).
  - It gives the model 15 scenario ids to choose from: `up, arc, dropped, down, platform-down, platform, platform-angle, time-above, parachute, bullet, monkey, road, library, compose, other` (`schema.js:19-22`).
  - It defines a flat field list: u, v, t, s, angleDegrees, ratio…, h, g, a, heightLine, targetX/Y, tOpen/aChute/vTerm, library, boxes, recipe, parts, asks, below, who, sender (`schema.js:24-92`).
  - It embeds two catalogues: the Past-paper library (`LIBRARY_GUIDE`) and the composer catalogue (`COMPOSE_GUIDE`), which `tools/compose-catalogue.mjs` generates from `js/compose/registry.js` (`worker/src/compose.js`). — [worker/src/schema.js](worker/src/schema.js)
- **Prompt focus.** For typed questions, `focusFor` sends every library scenario as one line and only about 6 of them in full, ranked by word overlap (`worker/src/focus.js:27,65,122`; `index.js:149-152`). If the model picks a scenario it was only shown as one line, the Worker asks once more with that scenario in full (`index.js:183-190`). — [worker/src/focus.js](worker/src/focus.js)
- **Fit check.** `misfit` flags three things: a number placed in a box of the wrong kind, a number the question never gave, and a speed or angle that is never used. If it finds any, the model is asked once more with feedback, and whatever still fails is stripped out (`worker/src/fit.js:126-160`; `index.js:195-209`). For `compose` readings the "unused" rule is switched off (`fit.js:150-153`: `room` is null for compose). — [worker/src/fit.js](worker/src/fit.js)
- **Worker post-processing.** The reading passes through `fromRest(namedPlace(toComposed(toPlace(toFigure(ownWord(x))))))` (`worker/src/index.js:212`). `toPlace` is itself a chain of 17 regex passes (`worker/src/place.js:346-348`). Examples:
  - A launch from a named cliff, tower, bridge, well, board or balloon becomes library `from-a-height` (`place.js:22-28, 623-652`).
  - "heard … speed of sound" becomes the `heard`/`cSound` boxes (`place.js:137-145`).
  - `toComposed` moves library `pair-vertical` and `bounce` readings that name a place onto composed scenes (`composeplace.js:38-71`).
  - `namedPlace` makes the student's own place word override the model's backdrop (`composeplace.js:93-112`).
  - `fromRest` sets u = 0 when the question says the thing was let go (`composeplace.js:119-136`). — [worker/src/place.js](worker/src/place.js), [worker/src/composeplace.js](worker/src/composeplace.js)
- **Client routing.** `readOne` (`js/app.js:3776-3800`) sends the reading one of four ways:
  1. If `fromReading(x)` returns a recipe, the scene is composed. This happens when what moves is not a ball, or when a place, carrier, launcher or sender is named, or with "blank" launches that have no numbers (`js/compose/recipe.js:587-674`). The result goes to `applyComposed` (`app.js:4019`).
  2. `scenario: 'library'` goes to `applyLibrary` (`app.js:3849`).
  3. `scenario: 'compose'` goes to `applyComposed`.
  4. Anything else goes to `toApp` (`js/core/question.js:234`), which refuses any id outside the twelve with "not one of the situations this playground can set up yet" (`question.js:247-249`). — [js/app.js](js/app.js), [js/core/question.js](js/core/question.js)
- **Recipe check.** `check()` (`js/compose/recipe.js:60-262`) holds a recipe to the registry:
  - the engine must exist and be `ready`;
  - the backdrop must exist;
  - the number of objects must match the engine;
  - each figure must be drawable in the engine's view;
  - each number key must be one of the engine's boxes;
  - plus sign and range rules: h ≥ 0, |θ| ≤ 90, 0 ≤ e ≤ 1.
  
  It also picks effects, a carrier (only on backdrop `air`), a launcher (only for engine `projectile`, not on `air`) and a sender. — [js/compose/recipe.js](js/compose/recipe.js)
- **Compose and repair.** `compose()` (`recipe.js:326-424`) wraps the engine's existing kit (`KITS[E.kit]`) and swaps in the composed stage `js/render/composed.js` as its `render`. `composeKindly` calls `mend` to fix a recipe that was refused (`recipe.js:448-497`). `composeSensibly` then applies "common sense" from `js/compose/sense.js` (`recipe.js:502-528`): when the student hands it over ("I don't know"), values the engine cannot run without are filled from word heights (window or roof 6 m, rooftop 30 m, table 0.8 m) and defaults (u = 20 m/s, θ = 45°) (`sense.js:13-30`). — [js/compose/sense.js](js/compose/sense.js)
- **Library fallback.** If a library scenario cannot solve after "assume", `applyLibrary` fills the gaps with the **paper's own example numbers** and tells the student so (`app.js:3858-3864`). — [js/app.js](js/app.js)
- **The engine is called through the kit.** The kit interface is `read(values) → solve(input) → {ok, f, …}`, `render(canvas, cam, opts)`, `hud`, `working`, graphs, `ending` (`design/components.md:29-62`). For the projectile engine, the kit is `js/kits/height.js` and its solve is `solveHeight` (`js/core/height.js:109`), which uses `solveLaunch` (`js/core/solve.js:49`) and `flight`/`timeAbove` (`js/core/projectile.js:32,167`). — [design/components.md](design/components.md)
- **The stage.** `js/render/composed.js:80` `render()` lays the backdrop art (`PLACE_ART` from `places.js`, `heights.js`, `scenery.js`), the figures (`figures.js`, `vehicles.js`, `animals.js`, `athletes.js`), launchers, carriers and effects at one scale in both directions, and plays them on the engine's own clock (`composed.js:1-26`). Carriers on `air` move across at the launch speed v0.x above the object (`composed.js:559-570`). — [js/render/composed.js](js/render/composed.js)
- **The whiteboard.** `BOARD_PROMPT` (`schema.js:378-422`) returns frames, notes and up to two `others`. It is restricted to "the twelve only: never use scenario library or compose" (`schema.js:421-422`). `js/board/blueprint.js:12-15,88-151` solves each object with `solveLaunch`, `solveRoad` or `solveDescent` only. — [js/board/blueprint.js](js/board/blueprint.js)
- **3D.** `openScene(recipe, box)` (`js/render/scene3d.js`) builds a 3D scene from the same recipe or a library scenario. `js/render/recipe3d.js:1-14,20-53` maps about 57 backdrops onto about a dozen 3D settings and about 77 figures onto about a dozen 3D movers. Anything unlisted falls back to a field and a parcel. `js/render/stage3.js` stands any scenario up in 3D by reading its movers through `objectsOf` (`js/kitresolve.js:150`), but leaves top-down (i/j, map, river) scenarios flat. — [js/render/recipe3d.js](js/render/recipe3d.js), [js/render/stage3.js](js/render/stage3.js)

### Inferences
- The model's whole expressive power is "choose a card and fill its boxes". All understanding of the scene lives in roughly 20 regex passes (`place.js`, `composeplace.js`, `registry.js` WORDS/placeIn/carrierIn/launcherIn, `sense.js`). These passes exist because small models kept getting things wrong (the comments in the code quote the user's bug reports), and each one patches one wording. This is the structural reason unusual prompts fail: no part of the pipeline represents *what physically happens* as data.
- The "engine calculates" guarantee (rule 4) holds well. Every number the composer shows comes from a tested kit `solve`. A general system should keep this split, model for structure and engine for numbers, but give the model a much richer structural vocabulary.

### Gaps
- I did not trace `js/parts/` (multi-part questions) or `js/ai/ask.js` UI states beyond the call sites.
- I did not check live model behaviour. The readings in Q4 are hypotheses.

## Q2. The full vocabulary today

### Takeaway
The composer is wide in looks: 57 backdrops, 77 figures plus "any object" via icons and AI drawings, 6 carriers,
7 launchers and 30 effects. It is narrow in physics: **4 ready engines**, all constant-g point-particle motion (one launch,
two launches from one height, two on one vertical line, a bouncing ball). Separately, the Past-paper library has 75
scenarios, each with its own engine and stage. Those cover forces, friction, pulleys, collisions, circles, SHM, i/j vectors
and graphs, but each is a fixed situation with fixed boxes, and none can be combined with another.

### Cited Findings
- **Counts.** Run from `js/compose/registry.js`: **57 backdrops, 77 figures, 6 carriers, 7 launchers, 30 effects**. The engines are `projectile`, `twin`, `pair` and `bounce` (ready), plus `stages`, `overtake` and `plane` (registered with `ready: false`, so they are refused: "the composed stage does not draw it yet", `recipe.js:65`). The generated catalogue lists `COMPOSE_ENGINES = ["projectile","twin","pair","bounce"]` (`worker/src/compose.js`). — [js/compose/registry.js](js/compose/registry.js)
- **Backdrops** (`registry.js:29-87`): cliff, tower, bridge, house, ground, sea, road, rails, orchard, hall, board, table, well, mountain, forest, harbour, city, moon (g 1.62), snow, desert, pier, site (a building site with a tower crane, *as scenery*), mars (g 3.71), canyon, waterfall, lighthouse, highjump, rugby, pitch, golf, stadium, ship, dam, playground, beach, room, planet, court, arena, castle, runway, garden, farm, cricket, lake, island, skatepark, circus, polar, oilrig, treehouse, fairground, carpark, volcano, mineshaft, quarry, air.
  - Each backdrop has a `place`, a `below` surface, an optional `edge` (launched from its top), and optional `belows`, `only` and `g`.
  - Every backdrop is a *flat level surface* with an optional raised launch point. — [js/compose/registry.js](js/compose/registry.js)
- **Figures** (`registry.js:95-181`):
  - Vehicles: car, lorry, train, cyclist, runner, motorcycle, bus, tractor, monsterTruck, snowmobile, speedboat, jetski, skier, snowboarder, horse.
  - About 40 thrown props: ball, stone, particle, the sports balls, phone, book, hammer, javelin, discus, egg, bullet, brick, coconut, bottle, can, key, pencil, water, and others.
  - Animals: cat, dog, monkey, frog, grasshopper, flea, bird, kangaroo, squirrel, rabbit, penguin, goat, dolphin, fish.
  - Also diver (any person), skateboarder, parcel, sandbag, bucket, rocket, firework, arrow, plus ship and robot (plan view only).
  - Each figure has a real size `m`, a minimum pixel size `min`, its `views`, and flags `thrown`, `animal` and `swims`. — [js/compose/registry.js](js/compose/registry.js)
- **Any other object.** It comes down a ladder: hand-built figure → curated icon (`js/compose/icons.json`: 305 icons, 916 words) → an AI drawing from `POST /draw` (Gemini, cached in D1, at most 25 new drawings a day site-wide and 5 an hour per IP; `worker/src/draw.js:1-34`) → a labelled rounded shape (`js/compose/things.js:1-16`, `pictures.js:1-11`). "An object is never refused." — [js/compose/things.js](js/compose/things.js), [worker/src/draw.js](worker/src/draw.js)
- **Carriers** (backdrop `air` only): balloon, helicopter, plane, drone, bird, cloud (`registry.js:193-200`). **Launchers** (engine `projectile` only, not on `air`): cannon, ramp, catapult, rifle, hose, ball machine, trampoline (`registry.js:203-211`). — [js/compose/registry.js](js/compose/registry.js)
- **Effects** (`registry.js:227-261`): splash, dust, ring, flash, crater, snow, divot, sparks, confetti, smoke, splat, crack, leaves, sand, mud, catch, skid, bubbles, net, burst, kick, rustle, shockwave, chalk, plus six automatic material landings (shatter, squish, clang, thud, splinters, flutter). They are cosmetic: "the engine's numbers do not change, no rebound is claimed" (`registry.js:252-254`). — [js/compose/registry.js](js/compose/registry.js)
- **Engine boxes** (`registry.js:269-340`):
  - `projectile`: h, u, theta, v, s, t, tTop, level, g. One object.
  - `twin`: h, A.u/A.theta/A.t0, B.u/B.theta/B.t0, g. Two objects from one height.
  - `pair`: A.h/A.u/A.t0, B.h/B.u/B.t0, g. One vertical line; a whitelist of ball-like figures only; solid ground only.
  - `bounce`: start (drop/down/up), h, U, V, w, H, e, n ≤ 6, y, T, stop, axis, g. Ball figures only.
  
  The answer keys are `PROJECTILE_ANSWERS`, `PAIR_ANSWERS`, `BOUNCE_ANSWERS` and `TWIN_ANSWERS` (`registry.js:344-399`). — [js/compose/registry.js](js/compose/registry.js)
- **The projectile engine's places** (`js/core/height.js:27-95`): about 50 PLACES. Each gives only the words used in the working ("hits the sea") and flags `level`, `vertical` (well, balloon) and `carried` (balloon). Everything lands on a horizontal plane h below the launch. — [js/core/height.js](js/core/height.js)
- **The library.** 75 scenarios (`js/library.js`, exported `LIBRARY`), each with its own kit in `js/kits/` (`js/kits/index.js:` `KITS`). Examples: pair-vertical, journey-stages, two-on-a-road, vectors-ij, over-the-wall, bounce, from-a-height, parachute-stages, over-a-pulley, a-direct-collision, on-an-elastic-string, round-a-vertical-circle, down-a-rough-slope, drop-or-ramp, down-and-across, slope-and-drop, with-air-resistance, against-a-resistance-kv, centre-of-mass, ladder-against-a-wall, slide-or-topple, variable-acceleration, vectors-in-t. Experiments (`js/experiments.js`), such as ballistic-cart and hammer-and-feather, add kits (`cart`, `moondrop`, `bow`, `LAB_KITS`) that the reader **cannot reach**: there are 0 mentions of cart or ballistic in `worker/src/library.js` and `schema.js`. — [js/library.js](js/library.js), [js/kits/index.js](js/kits/index.js)
- **3D.** About 12 settings (`js/render/sets3d/`: cart, castle, coast, desert, field, jungle, moon, range, sea, workshop) and models (`js/render/models3d/`: figure, monkey, ship, tower, truck), through `PLACE3`/`FIGURE3` (`recipe3d.js:20-53`). `kits3d.js` stands ten mechanics kits up in 3D over `parts3d.js` (bench, pulley, masses, blocks, cord, wedge, plank, air track, trucks, car, road, clamp stand, bob, plinth). The 3D view uses three.js from `vendor/three`. — [js/render/kits3d.js](js/render/kits3d.js), [js/render/parts3d.js](js/render/parts3d.js)

### Inferences
- The vocabulary is organised by *noun* (places, things, effects). The physics is organised by *exam card*. Nothing sits between them: no "body", "surface", "constraint", "contact" or "phase" that could be put together freely. Adding a backdrop costs one registry line plus art, but adding a *kind of motion* costs a new engine, kit and stage.
- The library's 75 engines already cover most of A-level mechanics as standalone pieces. They are much richer than the 4 composer engines, but only reachable as whole fixed cards.

### Gaps
- I did not list each library kit's boxes. `LIBRARY_GUIDE` in `worker/src/library.js` has them all, generated by `tools/reader-catalogue.mjs`.

## Q3. Hard limits: what cannot be expressed at all

### Takeaway
A composed scene can only be "one or two point particles under constant g, launched from a point h above a horizontal
plane in a static backdrop, plus an optional bounce". Any situation that needs one of the following is structurally
impossible today. Usually the scene still gets drawn by silently dropping the part that does not fit.
- a moving reference frame
- a landing surface that is not horizontal or is higher than the launch
- a sequence of different physical phases
- a contact force, a constraint or a collision between bodies
- a static obstacle or target object that the student names

### Cited Findings
- **One flat landing plane, never above the launch.** `check()` refuses h < 0 ("The height it starts at is above what it lands on", `recipe.js:150`). `height.js` treats everything as landing on `Pl.below` at height 0 (`height.js:27-95,109-250`). There is no engine box for a slope angle or a raised landing surface. `level` is only "a height a part asks about" (`registry.js:280`), drawn as a bar or hoop on a few backdrops (`compose-log.md`, batches 31-32). — [js/compose/recipe.js](js/compose/recipe.js)
- **No moving frame or relative velocity.** Carriers exist only on backdrop `air` (`recipe.js:226-235`). Vehicles are only ever *movers* (`FIGURES`), never a platform something leaves from. The ballistic cart (`js/core/cart.js`: "a ball fired straight up from a cart that is rolling along a track") is an experiment kit that the reader catalogue does not contain. The library's `wind`, `river`, `twoplane` and `course` engines do relative velocity, but only in plan view with i/j. — [js/core/cart.js](js/core/cart.js), [js/compose/recipe.js](js/compose/recipe.js)
- **No sequence of phases across engines.** A recipe has exactly one `engine` (`recipe.js:63`). Multi-phase motion exists only inside individual library engines: `runout` (slope then flat), `tank` (fall then liquid), `sink`, `descent`/`jump` (parachute), `rocket` (burn then free), `vcircle` (circle then release then projectile), `chain`/`journey` (SUVAT stages on one line). None of these is reachable from a recipe. — [js/core/vcircle.js](js/core/vcircle.js) lines 1-17, [js/core/runout.js](js/core/runout.js)
- **Only 2 objects; they interact only by meeting.** Engine object counts are [1,1] or [2,2] (`registry.js:270-337`). `pair` only "meets" on a vertical line, and `twin` is two independent flights. Momentum collisions exist only in the library (`collision.js`: 1D, `e`), with no composer link. — [js/compose/registry.js](js/compose/registry.js)
- **No springs, no pendulums as composer pieces, no energy.** There is no "spring" anywhere in `js/core` (grep: 0 files). `elastic.js` is an elastic *string* (Hooke, bungee or plane). The vertical circle is library-only. — [js/core/elastic.js](js/core/elastic.js)
- **No static props or obstacles named by the student.** The recipe has no field for a wall, bus, net or target that the motion must reach or clear. That exists only in library engines (`target.js`: wall, net, tree, target; `clears.js`; `flighttime.js`) or as fixed art in a backdrop (rugby posts, high-jump bar, hoop). — [js/core/target.js](js/core/target.js)
- **No sound, drag or other non-g influences in the composer.** `height.js` *does* handle "heard after T with sound at c" (`height.js:117-127`). Drag is library-only (`airdrag.js`, `resisted.js`). — [js/core/height.js](js/core/height.js)
- **Silent truncation, not refusal.** The prompt tells the model never to say it cannot draw something (`schema.js:105-111`). `sense.js` fills missing values. `applyLibrary` fills in the paper's example numbers (`app.js:3858-3864`). `misfit`'s "unused number" rule is off for compose (`fit.js:150-153`). Together these mean a question's unrepresentable parts are usually dropped without any warning. — [worker/src/schema.js](worker/src/schema.js), [worker/src/fit.js](worker/src/fit.js)
- **The whiteboard is narrower still.** It draws only the twelve (`schema.js:421-422`; `blueprint.js:12-15`). — [js/board/blueprint.js](js/board/blueprint.js)
- **3D is lossy.** About 57 backdrops collapse into about 12 settings and about 77 figures into about 12 movers, with a field and a parcel as the fallback (`recipe3d.js:5-11`). — [js/render/recipe3d.js](js/render/recipe3d.js)

### Inferences
- The missing pieces for "draw anything" are, in priority order:
  1. a *scene graph*: bodies, static props, surfaces of any angle and height, and moving platforms or frames;
  2. *phases with events*: release, leave a surface, hit, compress, sound;
  3. *interactions*: collision and constraint;
  4. a reader that outputs that graph instead of a card id.
- The engines for many individual phases already exist (Q5).

### Gaps
- I did not test what `mend()` does to every kind of refused recipe. I only read its intent (`recipe.js:441-484`).

## Q4. The nine prompts, traced through the code

### Takeaway
Two of the nine are drawn correctly: the plane drop fully, and the crane drop accidentally right after the release. One
(the well) is drawn but numerically wrong unless the question states the speed of sound. Six lose the defining physics
without saying so, or end up at "not one of the situations this playground can set up yet".

### Cited Findings
Each case below gives the *hyp* reading and then the result of the real code (trace script output).

1. **"A ball is thrown out of the window of a car moving at 20 m/s."**
   - `whoIn` gives the ball.
   - `placeIn` gives null, because the house regex excludes "window **of**" (`registry.js:634-640`).
   - *Hyp A* is `{scenario:'platform', u:20}`. This goes to the twelve's platform scene: a person throws the ball horizontally at 20 m/s from a platform, the height is asked for, and **no car is drawn**. The car's speed becomes the ball's launch speed.
   - *Hyp B* is compose `{backdrop:'road', engine:'projectile', u:20, theta:0}`. With "assume", `sense.js` reads "window" as **6 m** (`sense.js:30`, a house window), and the stage draws a 6 m wall on a road (`composed.js:103,1233`). That solves to T = 1.106 s and 22.1 m out.
   - There is no way to give the ball's own throw velocity plus the car's velocity, because there is no moving frame. — [trace]; [js/compose/sense.js](js/compose/sense.js)
2. **"A crane swings a car off a cliff and lets go at the top of the swing."**
   - `placeIn` maps "crane" to the backdrop `site` (building-site scenery), but the model's `cliff` stands because the student named it (`composeplace.js:93-112`).
   - `fromRest` sees "lets go" and sets u = 0, θ = −90.
   - With "assume", h is set to 40 m ("I've used 40 m for the crane"). The car drops straight down from the cliff edge into the sea, with splash and bubbles: T = 2.856 s, v = 28.0 m/s.
   - That is *physically right at the turning point* (v = 0 there), but **the crane and the swing are not drawn**.
   - If the release were mid-swing, the velocity would be tangential and could not be expressed.
   - `vcircle.js` has string, then `release`, then a projectile flight (`vcircle.js:1-17,180-214`; kit box `release`), but only as a library card, and its flight ends at the circle's lowest level or the floor (`vcircle.js:206-208`), not 40 m below at the sea. — [trace]; [js/core/vcircle.js](js/core/vcircle.js)
3. **"A man on a moving train throws a ball straight up."**
   - If the model leaves `who` out, `whoIn` returns **"train"** (the first noun in the sentence that is not a person), which would make the train the projectile.
   - With *hyp* who=ball and `up`: `fromReading` (a named sender) composes on backdrop **`ground`**, not rails. The man is drawn, the train is not. No speed is given, so the solver fails ("Three of the five… you have two"), or with "assume" u = 20 m/s and the ball goes straight up and down at x = 0, out = 0.
   - The train's velocity, and the ground-frame parabola that is the whole point of the question, cannot be expressed.
   - `js/core/cart.js` (the ballistic cart experiment) models exactly this but cannot be reached from the reader. — [trace]; [js/core/cart.js](js/core/cart.js)
4. **"A stone is dropped down a well and the splash is heard 3 s later."**
   - `toPlace` matches "down a well" (`place.js:24`) and gives `from-a-height`, place `well`.
   - The sound split only runs if the question *states* the speed of sound (regex `c`, `place.js:137-145`). Without that, the 3 s stays as the fall time t and the engine gives **h = 44.1 m**, which is wrong because the sound's travel time is ignored.
   - If the reader puts it in `heard` with no `cSound`, the solve fails ("Still needed: how high…"), or with "assume" `sense` fills h = 20 m and **the heard time is discarded** (trace: T = 2.02 s, h = 20).
   - With cSound = 340 the engine gives h = 40.69 m, T = 2.88 s (`height.js:117-127`), so the engine can do it. Only the default speed of sound and the reading are missing. — [trace]; [js/core/height.js](js/core/height.js)
5. **"A parcel is dropped from a plane flying horizontally at 80 m/s, 500 m up." (Works.)**
   - *Hyp* `{scenario:'platform', h:500, u:80, who:'parcel'}`.
   - `fromReading` (`lifted`: `carrierIn` finds the plane) gives backdrop `air`, carrier `plane`, θ = 0.
   - The solve gives T = 10.10 s, 807.7 m, v = 127.3 m/s.
   - The plane is drawn tracking above the parcel at v0.x and flies on after the landing (`composed.js:559-570`).
   - This is the one relative-velocity case that works, because "the carrier's velocity = the object's launch velocity" happens to be how the projectile engine already sees it. — [trace]; [js/render/composed.js](js/render/composed.js)
6. **"A skier leaves a 20° ramp and lands on a 30° slope."**
   - *Hyp* compose snow, launcher ramp, θ = 20.
   - Nothing can hold the 30° landing slope. Because misfit's unused rule is off for compose, "30" is silently dropped.
   - With "assume" the run is h = 0 and u = 20, and the skier lands on *flat* snow at 26.2 m.
   - `slopedrop.js` (meeting on a slope) is a different situation. No engine in `js/core` lands a projectile on an incline. — [trace]; [worker/src/fit.js](worker/src/fit.js)
7. **"A block slides down a rough ramp into a spring."**
   - `whoIn` returns null ("block" has no figure) and `launcherIn` finds "ramp".
   - `focusFor` sends in full: from-a-height, drop-or-ramp, slide-or-topple, up-a-rough-slope, down-a-rough-slope, force-that-changes, down-and-across.
   - The likeliest reading is library `down-a-rough-slope` (`slide`), or `other`. If `slide`, no numbers are given, so with "assume" the **paper's example (a lifeboat on a slipway) fills the boxes** (`app.js:3858-3864`).
   - The spring is lost: `js/core` has no spring or compression engine. If `other`, the app shows "not one of the situations this playground can set up yet" (`question.js:247-249`). — [trace]; [js/app.js](js/app.js)
8. **"A pendulum bob is released and hits a second bob."**
   - `whoIn` returns null.
   - Focus offers round-a-vertical-circle, bounce, over-a-pulley, and others.
   - The physics needs vcircle (energy down the arc) followed by collision (1D momentum and e). Both engines exist (`vcircle.js`, `collision.js`), but no recipe can chain them.
   - The likely outcome is `other` (refused), or one of the two cards on its own with its example numbers. — [trace]; [js/core/collision.js](js/core/collision.js)
9. **"A goat jumps off a trampoline onto a bus."**
   - goat: exact figure. trampoline: launcher.
   - *Hyp* compose ground, trampoline, no numbers. With "assume": h = 0, u = 20, θ = 45° (two notes), lands on the ground 40.8 m away, with no dust (mat rule, `recipe.js:200`).
   - **The bus cannot be a static landing surface above the start.** h < 0 is refused, there is no prop field, and `bus` exists only as a *moving* figure.
   - The goat is drawn as itself and the trampoline animates (`compose-log.md`, batch 30). — [trace]; [js/compose/recipe.js](js/compose/recipe.js)

### Inferences
- The failures follow from the same structural limits as Q3:
  - moving frame: cases 1 and 3;
  - inclined or raised landing: cases 6 and 9;
  - multi-phase chains: cases 2, 7 and 8;
  - a missing physical constant (default speed of sound): case 4.
- In nearly every case the app still shows *something* plausible. That is worse for teaching than a clear "this part is not modelled" note, because the student sees a confident, wrong scene.
- Quick wins that need no new architecture:
  - default `cSound` = 340 (or ask for it) whenever "heard" appears;
  - turn misfit's unused-number check on for compose;
  - expose `cart` (ball from a moving vehicle) and `vcircle` with release to the reader;
  - stop `sense.js` using a house-window height for a vehicle window.

### Gaps
- The model's actual choices for these prompts are unverified. Running them against the live reader costs the shared free allowance (≤30 calls a day, per memory), so I did not.

## Q5. Engines in js/core reusable as building blocks

### Takeaway
`js/core` already holds about 75 analytic engines with worked "working" output. As phase solvers they cover most of what a
general system needs. The reusable core is `suvat.js`/`solve.js` (the five equations, from any three values),
`projectile.js`/`height.js` (a 2D launch to a level), `trajectory.js` (a flight with bounces), and a set of single-phase
force models. What is missing is an orchestrator that chains them by state hand-off (position and velocity at an event)
and treats each phase's frame and landing surface as parameters.

### Cited Findings
Each entry is a file in `js/core/`, from its header comment.

**Kinematics.**
- `suvat.js`: the five equations, with a solver that shows its working.
- `solve.js`: `solveLaunch`, from whatever the student knows (`solve.js:49`).
- `numeric.js`: snap and fractions.
- `projectile.js`: the idealised projectile. `flight({u,theta,h,g})`, `timeAbove`, `heightForTime`, `optimumAngle`, `timeAtSpeed` (`projectile.js:32-301`).
- `trajectory.js`: a flight with bounces.
- `height.js`: launch from a height, including landing speed and range, sound-delay timing and level crossings.
- `intercept.js`: monkey and hunter.
- `target.js`: passing a point, a wall, a net or a tree, or hitting a target.
- `clears.js`, `flighttime.js`, `heightrange.js`, `ceiling.js`, `roof.js`, `marks.js`, `lastfall.js`: projectile variants.

**Multiple bodies and stages.**
- `pair.js`: two on one vertical line with different start times (`solvePair`, `pair.js:115`).
- `twin.js`: two from one height (`solveTwin`).
- `towards.js`: two thrown towards each other.
- `letters.js`, `together.js`, `apples.js`.
- `stages.js`, `chain.js`, `journey.js`: SUVAT stages on one line, with the end state carried to the next stage. This is a ready *phase-chaining pattern* for 1D.
- `overtake.js`, `twotrains.js`, `posts.js`: two on one road.
- `catch.js`: a thrown ball and a chaser.
- `bridge.js`: a thrown ball meets a runner.

**Frames and vectors.**
- `plane.js`: constant acceleration in i/j.
- `force.js`: F = ma in i/j.
- `vcalc.js`, `calculus.js`: polynomial (variable) acceleration.
- `twoplane.js`, `robots.js`, `collide.js`, `snapshots.js`, `course.js`.
- `river.js` (a boat in a current) and `wind.js` (air velocity plus wind): relative-velocity sums.
- `cart.js`: a ball launched from a moving cart (a moving frame).

**Forces and contact.**
- `slide.js` (down a rough slope), `rough.js` (projected up a rough slope), `runout.js` (slope, then rough flat: **two phases**), `slopegates.js`, `dropramp.js`, `slopedrop.js`.
- `rope.js` (pulled by a rope, then released), `pulley.js` (two masses on a pulley, hanging or on planes), `cable.js` (a lift's tension).
- `drive.js`, `power.js`, `hill.js`: driving force and resistance on an incline.
- `statics.js`, `ladder.js`, `beam.js`, `topple.js`, `com.js`: equilibrium, moments, centre of mass.
- `impulse.js`: I = m(v − u).
- `collision.js`: 1D momentum with e or coalescing.

**Resistance, media, oscillation, rotation.**
- `airdrag.js` (constant R), `resisted.js` (kv and kv²), `varforce.js` (F(x), with v dv/dx).
- `tank.js` (fall, then through a liquid), `sink.js` (fall, then into soft ground), `descent.js` (parachute, 3 phases), `rocket.js` (burn, then free).
- `elastic.js`: an elastic string with Hooke, SHM and slack phases integrated with RK4.
- `vcircle.js`: a vertical circle on a string, rod, bead, inside or outside, with **a leave or release followed by projectile flight**.
- `circular.js`: a conical pendulum.

All of these: — [js/core/](js/core/) (header comments of each file, listed with line counts in this audit)

### Inferences
- These would make good *phase solvers* for a "scene to phases" system. Each needs a common state interface (`{t, pos, vel}` in, `{events, pos(t), vel(t)}` out) so that one phase's end state seeds the next. `objectsOf` (`js/kitresolve.js:150`) already pulls `pos`/`vel`/`acc` functions out of many engines' `f`. That is a de facto common output format to build on.
- The nine prompts map onto existing engines like this:
  - car window and train: `cart`/`projectile` with a frame offset;
  - crane: `vcircle` (release), then `height`;
  - well: `height` (heard, cSound);
  - plane: `height` (air);
  - skier: `projectile` plus a new "land on an incline" event;
  - block and spring: `slide`, then a new spring-compression phase (energy);
  - pendulum bobs: `vcircle`, then `collision`;
  - goat: `projectile` plus a new "landing surface at height H, length L" event.
- Only two new physics pieces are needed for these nine: an incline or raised-surface landing event, and a spring (compression) phase. The rest is orchestration.

### Gaps
- I did not check whether each engine's `f` exposes `pos(t)`/`vel(t)` uniformly. `stage3.js` comments say top-down engines are not yet supported in 3D.

## Q6. Existing tests and tools for an evaluation harness

### Takeaway
There is already a strong *offline, deterministic* harness. It has engine-checked recipe datasets (1025 pairs, train/test
split with whole scenarios held out), registry and recipe tests, a Node canvas-to-PNG renderer that needs no browser,
headless-browser screenshot recipes, and 3D shots. What it lacks is a set of "unusual scenario" prompts with expected
*structure*, not just numbers, and an automatic visual or semantic judge.

### Cited Findings
- **Composer tests.** `node test/compose.test.mjs` gave 476 ok and 0 FAIL in this audit. It holds recipes to the registry, checks refusals by their reasons, checks that the engine agrees with hand-worked answers (car off a 40 m cliff: T = 20/7 s), and covers `fromReading` conversions such as hailstone from a cloud and goat off a rock (`test/compose.test.mjs:1-60,316-322`). — [test/compose.test.mjs](test/compose.test.mjs)
- **Library and whiteboard tests.** `test/library.test.mjs` gave 3595 ok and 0 FAIL: every library scenario against its mark schemes. `test/blueprint.test.mjs` gave 32 ok. Others are `test/fit.test.mjs` (reading fits the question), `test/focus.test.mjs` (the right scenario is in the focused catalogue), `test/anything.test.mjs` (an object is never refused), `test/sense.test.mjs`, `test/question.test.mjs` and `test/notation.test.mjs` (no computer maths on screen). — [test/](test/)
- **Recipe dataset.** `tools/recipe-dataset.mjs`:
  - `seed` writes the library's own question/recipe pairs;
  - `check` keeps only pairs the engine solves, and where the pair names it, the paper's answer within tolerance;
  - `split` holds out whole scenarios for the test set (`tools/recipe-dataset.mjs:1-20`).
  
  The data in `design/model/` is 1025 kept pairs (889 with a paper answer), split 902 train and 123 test. Voices are exam, plain, child, teacher, messy, esl (8 in Arabic) and distractor. Refusals are `understood:false` (37) and `other` (28) (`design/model/README.md`). — [design/model/README.md](design/model/README.md)
- **Planned but not done.** Steps 1-3 in the README are distilling a 1-4 B model with distil labs, scoring it against Gemini on `test.jsonl`, and serving it with Gemini as a fallback. **The pairs do not carry parts, asks, who, summary or title**, and **there are no compose-recipe pairs**: the five output shapes are library, the twelve, example, `understood:false` and `other` (`design/model/README.md`). — [design/model/README.md](design/model/README.md)
- **Stageshot.** `tools/stageshot/shot.mjs <kit> <name> '<json>'` draws one frame of any kit's stage to SVG and PNG **with no browser**, through `canvas2svg.mjs` and `svg2png.py` (Rsvg). It can run the kit's hand and step time (`tools/stageshot/shot.mjs:1-40`). Memory notes this is the after-23:00 route because of the browser curfew. — [tools/stageshot/shot.mjs](tools/stageshot/shot.mjs)
- **Browser tools.** `tools/verify/shoot.mjs` runs headless Chromium (playwright) against `dev-server.mjs`, from recipe scripts in `tools/verify/recipes/*.mjs`. A shot that logs a console error fails (`tools/verify/README.md`). `tools/shot3d.mjs` takes a picture of the 3D stage from a given yaw, pitch, zoom and time (`tools/shot3d.mjs:1-12`). — [tools/verify/README.md](tools/verify/README.md)
- **Catalogue generators.** `tools/compose-catalogue.mjs` and `tools/reader-catalogue.mjs` generate the prompt catalogues from the registry and library, so prompt and code cannot drift. — [worker/src/compose.js](worker/src/compose.js) header

### Inferences
- A harness for "draw anything" could be built from these parts:
  1. a prompt set of unusual scenarios: the nine above, plus more written in the `design/model/written/*.mjs` style, each stating expected *structure* (bodies, frame, phases, landing surface) and the hand-worked numbers;
  2. a structural check: does the produced recipe or scene graph contain each required element? This is cheap and deterministic, like `check`;
  3. a numeric check through the existing kits, as `recipe-dataset.mjs check` already does;
  4. `stageshot` PNGs at key times (release, apex, impact), scored by a vision model as judge;
  5. the existing refusal pairs, to test that genuinely unsupported motion is *flagged* rather than silently truncated.
- The 1025 checked pairs are a ready few-shot or fine-tuning base for any new reader. A new scene-graph output format would need its own pairs, and could be bootstrapped by converting these pairs mechanically.

### Gaps
- I did not run `tools/stageshot` here. The audit was read-only, and the PNG step needs python gi/Rsvg, which I did not check.
- I did not open `test/anything.test.mjs` or `test/sense.test.mjs` beyond their headers.
