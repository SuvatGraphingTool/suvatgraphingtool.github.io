# Mechanics build log

The plan: "SUVAT mechanics build plan" (Claude Docs, https://claude.ai/artifact/PtxRsamSA5gyvwmkPvGASX).
SUVAT grows from projectiles to all of A-level mechanics, one engine and one kit of
pieces per topic, with Ask Suvat writing a recipe that places those pieces.

On 28 December 2026 the user approved every phase, to be built without stopping.
This file is where each session picks up: what is done, what is next, what is
waiting on the user.

## Waiting on the user

- **Deploy.** `scripts/deploy-redesign.sh` needs `wrangler login` (not logged in on 28 Dec).
  Everything below is pushed to `origin/redesign` but not on the dev site until then.
- **Training the recipe model.** distil labs is not logged in (`distil auth`), and
  training is a paid, one-off step: the dataset is prepared, the training is the user's go.
- **The Phase 0 gate** (five teachers using it in class) is a real-world test only the user can run.

## Phase 0 · into 3D — done 28 Dec

| Piece | Where | What it does |
|---|---|---|
| The five shots | `js/render/shots.js`, `test/shots.test.mjs` | establish (wide as it begins), follow, the moment (closer, the clock slowed to ×0.3 at most), flatten (square-on, the paper's view, when it is over). A pure function of t |
| Wired into the 3D camera | `js/render/world3d.js` `aim` | the film holds the camera until the student drags, zooms or presses Wide view |
| Slowed clock | `js/app.js` (one factor in the clock step), `js/render/stage3.js` `slow` | only while the 3D stage is on show and the camera is the film's |
| Said on the stage | `js/render/lab.js` | a chip: "Slow motion ×0.8", then "Side view, as on the paper" |
| Recipe format v1 | `js/compose/registry.js` `DIRECTION`, `directionOf`; `js/compose/recipe.js` | every checked recipe carries `v: 1` and `direction: { time, slow }`, held to fixed lists; what the reader leaves out is chosen from the title, so scenes vary and a scene is always shot the same way |
| The hour in 3D | `js/render/world3d.js` | a composed scene's `direction.time` picks the light (day, evening, sunset, dusk) |
| Recipe cache, in the browser | `js/ai/memo.js`, `js/ai/capture.js`, `test/memo.test.mjs` | a fresh typed question asked again within 14 days is answered from this browser: no reader call |

Not done in Phase 0, on purpose: a cache in the Worker (shared by every student) needs a
`worker/` deploy, which changes the live site. It is written up as the next Worker change
for the user to approve.

## Phase 1 · forces — done 28 Dec

| Topic | Library id | Engine | Papers |
|---|---|---|---|
| Connected particles, pulleys | `over-a-pulley` | `js/core/pulley.js` | CAIE 9709/42 J19 Q5, /43 N18 Q5, /41 J18 Q7, /41 J17 Q7 |
| Moments | `plank-on-two-supports` | `js/core/beam.js` | Edexcel M1 J03 Q1, J07 Q2, N02 Q4 |
| Variable acceleration | `variable-acceleration` | `js/core/calculus.js` (+ `int` in js/notation.js) | CAIE 9709/41 J18 Q4, J17 Q6 |
| Statics, limiting friction | `held-in-equilibrium` | `js/core/statics.js` | Edexcel M1 J07 Q1, J05 Q4, J03 Q5; CAIE /41 J17 Q3 |

Newton's laws in general were already covered (force, rope, cable, slide, rough, drive).

## Phase 2 · momentum and energy — done 28 Dec

| Topic | Library id | Engine | Papers |
|---|---|---|---|
| Momentum, collisions, restitution | `a-direct-collision` | `js/core/collision.js` | Edexcel M1 N02 Q6, J03 Q2 |
| Work, energy, power | `driven-at-a-power` | `js/core/power.js` | CAIE 9709/41 J18 Q6, /43 N18 Q6 |

## Phase 3 · Further Maths — done 28 Dec

| Topic | Library id | Engine | Papers |
|---|---|---|---|
| Elastic strings, SHM | `on-an-elastic-string` | `js/core/elastic.js` | CAIE 9709/51 J18 Q5 |
| Circular motion | `round-a-horizontal-circle` | `js/core/circular.js` | CAIE 9709/51 J17 Q6 |
| Centres of mass | `centre-of-mass` | `js/core/com.js` | CAIE 9709/51 J17 Q3 |
| Variable force, resisted motion | `force-that-changes` | `js/core/varforce.js` | CAIE 9709/51 J16 Q3, N18 Q4 (a resistance that varies with x; one that varies with v is not built) |

Not built in Phase 3: vertical circles, the "particle on a table through a hole" setting,
toppling and suspension angles for centres of mass, a resistance kv, orbits (Physics only).

## The recipe model — dataset ready, training waits on the user

`tools/recipe-dataset.mjs` and `design/model/` (README there): engine-checked pairs from
the library, split into train and test by whole scenarios. The teacher step (thousands more questions) and the distil labs
training are paid steps for the user to start.

## Every engine is held to its papers

`node test/mechanics.test.mjs` checks every paper answer above, and the critics' cases.
