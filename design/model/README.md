# The recipe model

A small model that reads a mechanics question and writes the recipe the app plays:
which scenario (engine) and the numbers in its boxes. It never draws and
never calculates; the engines do (CLAUDE.md rule 4). Plan: "SUVAT mechanics build
plan", section "The recipe model".

## What is here

| File | What it is |
|---|---|
| `tools/recipe-dataset.mjs` | `seed` writes the library's own pairs; `check` keeps only pairs the engine solves (and gives the paper's answer, where one is named); `split` holds out whole scenarios for the test set |
| `seed.jsonl` | the pairs from the library: each scenario’s own question (its card line and parts, in our words) and each further answer’s paper |
| `written/*.mjs` | the pairs written by hand (by Claude, in-session, 29 Dec 2026): each file prints JSONL, and works out every paper answer it states from the textbook formula, never from the engine |
| `kept.jsonl` | everything the engines accept: the seed's pairs and the written ones |
| `train.jsonl`, `test.jsonl` | about nine in ten to train; the rest held out as whole scenarios the model never sees, and one refusal in ten |

Rebuild after adding a file to `written/`:

```bash
{ node tools/recipe-dataset.mjs seed; for f in design/model/written/*.mjs; do node "$f"; done; } | node tools/recipe-dataset.mjs check > design/model/kept.jsonl
```

```bash
node tools/recipe-dataset.mjs split design/model < design/model/kept.jsonl
```

## A pair

`{ "input": question, "output": recipe, "voice"?: who is asking, "paper"?: { "find", "value", "tol"? } }`

The output is what the reader already returns (`worker/src/schema.js`), so a trained model drops
in where Gemini is called. Five shapes:

| Output | When | Checked by |
|---|---|---|
| `{ "scenario": "from-a-height", "boxes": {…} }` | a Past-paper library scenario, its GIVEN values keyed as its boxes | the scenario's kit: `read` then `solve` |
| `{ "scenario": "arc", "h": 0, "u": 25, "angleDegrees": 40 }` | one of the twelve, read flat with the reader's own field names (`ratioFn`/`ratioNum`/`ratioDen`, `belowHorizontal`, `heightLine`, `a`, `atMidpoint`, `nthSecond`/`sInSecond`, `tOpen`/`aChute`/`vTerm`, `targetX`/`targetY`, …) | `toApp`, then the solver that scenario's screen uses (`solveLaunch`, `solveRoad`, `solveDescent`); a height line must be reached |
| `{ "scenario": "vectors-ij", "example": true }` | "show me one", "can you do vectors?": no boxes | the scenario's own example numbers |
| `{ "understood": false, "note": … }` | not a motion question: chat, another subject, nothing readable, or harm. The note is the reply, in words | its shape |
| `{ "scenario": "other", "note": … }` | motion, but nothing in the app sets it up (orbits, rotation, waves, relativity…) — never anything the mechanics plan still means to build | its shape |

The reader converts as it reads: km/h to m/s, cm to m, grams to kg, Arabic-Indic digits to plain numbers.
g appears only when the question states it; when it does not, the app uses the student's choice
(`js/ai/gchoice.js`), so `check` stands the kit's first g in for it (9.81 for the twelve). A value the question asks for is never in the recipe.
A motion question with a number missing is not a refusal: the reader returns what it has and the app asks.

`paper` names a path into the engine's solution (`f.range`, `params.a`, `meet.x`, …) and the answer worked
out independently; the engine must agree to within half the last place given (or `tol`).

## The voices

| Voice | What it is |
|---|---|
| `exam` | exam-board wording — AQA, Edexcel, OCR, OCR MEI, CAIE 9709, WJEC — with parts (a), (b), (i), (ii) and "show that" |
| `plain` | an everyday question from an adult ("how far does a ball go if I kick it at 20 m/s") |
| `child` | a curious eight-year-old (a teddy off the bunk bed, a toy car, a trampoline) |
| `teacher` | a teacher setting a task for a class |
| `messy` | phone-typed or spoken: typos, no units, numbers in words, no punctuation |
| `esl` | non-native English phrasing, and questions written in Arabic |
| `distractor` | numbers that do not belong in the recipe: a mass in a kinematics question, the time of day, a page number, a second object |

The seed's 138 pairs carry no voice: they are the library's own wording.

## Counts

29 Dec 2026: **1025 pairs** in `kept.jsonl`, 889 of them with a paper answer the engine agrees with
(887 written, 138 from the seed; every written pair passed `check`). Split: **902 train, 123 test** — held out
whole: catch-it, dropped, into-soft-ground, over-a-pulley, platform, take-off, two-on-a-road and
wall-in-a-letter, and 6 of the 65 refusals.

| Kind | Pairs | With a paper answer | exam | plain | child | teacher | messy | esl | distractor | seed |
|---|---|---|---|---|---|---|---|---|---|---|
| library | 728 | 691 | 233 | 61 | 58 | 58 | 62 | 59 | 59 | 138 |
| the twelve | 202 | 198 | 60 | 28 | 21 | 17 | 30 | 28 | 18 | 0 |
| show me one | 30 | 0 | 0 | 11 | 4 | 3 | 8 | 4 | 0 | 0 |
| not a motion question | 37 | 0 | 0 | 22 | 2 | 1 | 10 | 2 | 0 | 0 |
| motion, no scenario | 28 | 0 | 12 | 11 | 3 | 0 | 1 | 1 | 0 | 0 |
| **all** | **1025** | **889** | **305** | **133** | **88** | **79** | **111** | **94** | **77** | **138** |

Every library scenario has about ten written pairs on top of its seed (from-a-height 30), **except thirteen
that have only the seed's one or two**: stage-by-stage, do-they-collide, two-moments, xt-graph,
robots-closest, two-up-letters, two-trains, past-the-posts, vt-graph, past-two-marks, thrown-towards,
under-the-ceiling, boundary-catch (the session writing them was stopped). Write `written/lib-b-05.mjs`
for them next. Of the twelve, road has 50, arc 27, up 25, dropped 20, platform 17, time-above 14,
platform-angle 12, down 10, platform-down 9, parachute 9, bullet 5, monkey 4. Eight of the `esl` pairs
are written in Arabic.

The split holds out whole scenarios, so dropped and platform are in the test set only: for the run
that ships, train on all of `kept.jsonl` once the test has been scored.

## The steps still to run (they need the user)

1. **Distil.** With distil labs (`distil auth` first: it was not logged in on 28 Dec 2026), a
   small open model (1–4 billion parameters) is fine-tuned on `train.jsonl`, its task described
   by the reader's own catalogue (`worker/src/library.js`, `LIBRARY_GUIDE`) as the job description.
   The input field is `input`; the output is `output` as JSON; `voice` and `paper` are for us.
   distil labs can grow the set further from these as seeds (its synthetic step); every pair it
   writes goes through `check` before training.
2. **Test against Gemini** on `test.jsonl` and on the held-out papers: the share of recipes the
   engine accepts, and the share that give the mark scheme's answers. Ship only if as good or better.
3. **Serve it with a fallback**: a recipe that fails `check` goes to Gemini instead.

Each phase of the mechanics plan adds scenarios, so the model is retrained after each one; a new
scenario needs its own `written/` file of about ten pairs, in the voices above.

What the recipe does not carry yet: `parts`, `asks`, `who`, `summary` and `title` (the reader returns
them, and the app uses them for the chat and the parts' buttons). A model trained on these pairs
reads the situation; the rest still comes from Gemini, or from a second pass of the same data.
