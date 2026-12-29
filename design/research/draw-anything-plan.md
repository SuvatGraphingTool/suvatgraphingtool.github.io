# Draw anything — every pipeline, and the plan

30 Dec 2026. The goal, in the user's words: "we give it a random scenario and it draws it to
perfection in accordance with the engine and calculations" — very high accuracy, drawn
beautifully, in the site's own 3D, behind the loading screen. The way there: **build every
pipeline, give it prompt after prompt, see where it fails, fix that, and go again.**

## The seven reports this comes from

Each is kept as written; nothing here replaces them.

| Tag | Report | File |
|---|---|---|
| **G** | Gemini Deep Research | [draw-anything-gemini-report.md](draw-anything-gemini-report.md) |
| **A** | Audit of SUVAT's own pipeline (traced in code) | [notes/suvat_current_pipeline.md](research_notes/Drawing%20any%20mechanics%20scenario/suvat_current_pipeline.md) |
| **Q** | Understanding the question | [notes/question_understanding.md](research_notes/Drawing%20any%20mechanics%20scenario/question_understanding.md) |
| **S** | A general scene language | [notes/scene_language.md](research_notes/Drawing%20any%20mechanics%20scenario/scene_language.md) |
| **O** | Drawing objects never seen | [notes/unseen_objects.md](research_notes/Drawing%20any%20mechanics%20scenario/unseen_objects.md) |
| **V** | Checking the picture | [notes/verification.md](research_notes/Drawing%20any%20mechanics%20scenario/verification.md) |
| **F** | Free models, terms, and products | [notes/free_models_and_products.md](research_notes/Drawing%20any%20mechanics%20scenario/free_models_and_products.md) |

**Where everyone agrees (G, S, Q, V, F):** the AI describes, the engine calculates, a solver
lays out. Systems that let the model write coordinates or simulation code do badly
(Holodeck: model-written layout no better than random; SimuScene: 21.5% physically right;
LivePhys: 92% when the model fills a structure an engine runs, 42–48% when it writes the
sim). The closest prior art, PhyDrawGen (2026), is exactly this shape and reaches 94.7%.

**Where today stands (A):** of nine hard prompts, 2 right, 1 wrong number (the well), 6 with
the key physics silently dropped (car window, train, skier's slope, spring, pendulum
collision, goat onto bus). The reader can only pick one of 4 composable engines and fill
numbers; nothing describes frames, phases, surfaces or attachments.

---

## Every pipeline we could build

### Understanding the question

| # | Pipeline | From | Verdict |
|---|---|---|---|
| U1 | Today: flat recipe + ~20 regex rewrites | A | Keep as the last fallback |
| U2 | **Restate, then structure**: the model first says in a fixed template who moves, relative to what, where it starts, the phases, what ends each, what is asked; then fills the schema | Q | Build — up to +27 points for small models |
| U3 | **Retrieved examples**: the 3–6 most similar solved scenes put in the prompt | Q, G, F | Build — PhysQA 49→73% |
| U4 | **Engine checks, error sent back, 1–3 repairs** | Q, S, G | Build — PhyDrawGen 58.8→80.8% |
| U5 | **Self-consistency**: several readings, keep the one the engine agrees with most | Q | Build (cheap where calls allow) |
| U6 | **Cache first**: the browser embeds the question (transformers.js) and finds a precomputed solved scene | F | Build — free, instant, no AI call |
| U7 | **Fine-tuned small model**, distilled from Claude, labels kept only if the engine reproduces them | Q, F | Build once the schema settles |
| U8 | In-browser model (Gemini Nano / WebLLM), opt-in | F, G | Try — most school laptops can't run it |
| U9 | Model writes the simulation code itself | S, Q, F | Build only as a comparison baseline: evidence says it fails |

### The scene and the engine

| # | Pipeline | From | Verdict |
|---|---|---|---|
| E1 | Today: one recipe, one engine | A | Fallback |
| E2 | **Scene IR**: frames (a tree from the ground: car, train, plane), bodies (each velocity says relative to what), surfaces (ground, cliff, slope, well, ramp, bus roof), links (string, rod, spring, pulley), **phases** each ending on an engine-computed event (released, leaves edge, hits surface or body, string taut), events (detach adds the carrier's velocity, collide with e, bounce, sound sent) and asks | G, S, Q | **The core — build first** |
| E3 | **Piecewise phase engine** reusing js/core's ~75 tested engines (cart, vcircle, collision, slide, elastic, stages, chain…) plus the new physics: landing on a slope or raised surface, a spring compressed, sound delay | G, A | **Build first, with E2** |
| E4 | Numeric engine (Rapier / Matter.js) for things off the syllabus | G | Try as a fallback, never for marks |
| E5 | Relations → solver layout (the model says "on the cliff edge", code places it) | S, V, G | Build |
| E6 | Degrade gracefully: drop decoration → generic figure → plain ground → nearest scenario, with a note | S | Build |

### Drawing it

| # | Pipeline | From | Verdict |
|---|---|---|---|
| D1 | The 77 hand-drawn figures, 57 places | A | Keep, first rung |
| D2 | **Parametric families** (~8: wheeled vehicle, legged creature, crane/boom/tower, aircraft/balloon, boat, block/ball, ramp/building, spring/rope); the model gives parameters, never SVG | O, G | Build — consistent style, safe |
| D3 | Open icon sets via Iconify (Tabler, Phosphor MIT; Lucide ISC; Material, Noto Apache; Fluent MIT) | O, G | Build as a rung |
| D4 | **SVG drawn offline by Claude in the house style**, checked, committed; the live LLM drawing stays the capped last resort | O | Build — a pack of hundreds of nouns |
| D5 | OmniSVG at build time (needs a 16 GB GPU) | O | Try if a GPU is available |
| D6 | Text-to-image (FLUX on Workers AI) then trace to vector | O | Try, for organic shapes |
| D7 | **3D**: CC0 models (Kenney, Quaternius), plus extrude/lathe of the 2D figures; TRELLIS at build time | O, G | Build CC0 + extrude; TRELLIS if a GPU |
| L1 | **Layout**: camera fitted to the engine's paths, "not to scale" badge with an inset at each event, a scale bar, "view from the car" toggle, labels that never collide | S, G | Build |

### Checking it

| # | Pipeline | From | Verdict |
|---|---|---|---|
| V1 | **Engine as verifier**: typed checks from the question — `starts_at(ball, car.window)`, `v_ball = v_car + v_throw`, the right things move, sizes from a real-size table, label boxes don't overlap | V, S | **Build — on every request** |
| V2 | Vision critic (Claude offline; Workers AI vision) only after V1 flags something | V | Build offline — judges are weak on physics (PhysBench 49%) |
| V3 | Question-by-question checking (DSG): the question split into yes/no facts, each checked on the render | V | Build into the harness |
| V4 | **Benchmark**: ~200 gold scenes (the 75 papers + variants), 1–3k synthetic unusual ones, an adversarial set aimed at frames | V | Build |
| V5 | Every failure becomes a permanent test | G | Always |

### Models and money

| # | Route | From | Verdict |
|---|---|---|---|
| H1 | Workers AI (Gemma 4) for the live reader: 10k neurons/day, ~230–400 calls | F | Main live route |
| H2 | Gemini API free tier | F | **Terms bar services likely used by under-18s, and UK users must be on paid** — move the live reader off it; fine for the owner's own offline work |
| H3 | Claude (Max plan) offline: build the cache, the SVG pack, the synthetic benchmark, the critic | F, O, V | Build |

---

## The plan — it runs until anything can be drawn

Each phase ships to the main site (redesign → PR → main, dev site redeployed) with every test
passing, and the loop of phase 5 never stops: prompt, fail, fix, repeat.

**Phase 0 — quick wins (A).** The well: a sound delay by default when the question says
"heard" (c = 340 m/s, said as assumed). Turn the unused-number check on for composed scenes so
a dropped 30° is caught. A car window is not a 6 m house window. Let the reader reach the
ballistic cart and the vertical-circle release.

**Phase 1 — Scene IR and the phase engine (E2, E3, V1).** `js/scene/`: the IR as data, a
validator with error codes a model can repair from, and a phase engine that chains js/core's
engines and adds landing on a slope or raised surface, a spring compressed, sound delay,
detach from a moving frame, collision between phases. The nine prompts are its first tests,
each against a hand calculation; all 75 past papers must still match their mark schemes.

**Phase 2 — drawing the IR, 2D and 3D (L1, E5, E6).** The composed stage and the 3D stage
read the IR: moving carriers, surfaces of any angle, links, phases; the camera fitted to the
engine's paths; "view from the car"; scale badge and insets; the loading screen already in
front of it.

**Phase 3 — the reader writes the IR (U2, U3, U4, U5, H1).** Restate-then-structure,
retrieved examples, the engine's errors sent back, readings compared. The old recipe stays
as the fallback (U1).

**Phase 4 — objects never seen (D2, D3, D4, D7).** Parametric families, the icon sets, a
Claude-drawn SVG pack in the house style, CC0 3D models and extruded 2D figures.

**Phase 5 — the loop (V2–V5, U9 as a baseline).** A growing benchmark of unusual prompts.
Each round: run them all, look at every failure (understanding, physics, picture), fix the
reader, the engine or the drawing, add the failure as a test, ship. Then a new batch of
stranger prompts.

**Phase 6 — the cache (U6, H3).** Claude precomputes a large library of solved, engine-checked
scenes; the browser finds the nearest one for free.

**Phase 7 — a small model of our own (U7).** Distilled once the IR has settled, if prompting
has stopped improving.

**Phase 8 — try the rest (U8, E4, D5, D6).** In-browser models, the numeric engine, OmniSVG,
image-to-vector — each measured on the benchmark, kept only if it wins.

## What would help from the user

- **Testing the reader without spending the live site's allowance**: a Workers AI token from
  the *personal* Cloudflare account (its own free 10k neurons/day), or a free Gemini key from
  aistudio.google.com for offline testing only. Phases 0–2 don't need either.
- **The Gemini terms**: a decision on moving the live reader to Workers AI only.
