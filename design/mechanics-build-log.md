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

## Phase 1 · forces — next

Topics 4–9 of the map: variable acceleration, Newton's laws (a general resolver), friction
on slopes at the point of slipping, connected particles and pulleys, statics of a particle,
moments.
