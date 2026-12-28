# The recipe model

A small model that reads a mechanics question and writes the recipe the app plays:
which library scenario (engine) and the numbers in its boxes. It never draws and
never calculates; the engines do (CLAUDE.md rule 4). Plan: "SUVAT mechanics build
plan", section "The recipe model".

## What is here

| File | What it is |
|---|---|
| `tools/recipe-dataset.mjs` | `seed` writes the library's own pairs; `check` keeps only pairs the engine solves (and gives the paper's answer, where one is named); `split` holds out whole scenarios for the test set |
| `seed.jsonl` | the pairs from the library: each scenario’s own question (its card line and parts, in our words) and each further answer’s paper |
| `kept.jsonl` | the ones the engines accept (two whose answers are objects, not numbers, are dropped) |
| `train.jsonl`, `test.jsonl` | about nine in ten to train; the rest held out as whole scenarios the model never sees |

A pair: `{ "input": question, "output": { "scenario": id, "boxes": {…} }, "paper"?: { "find", "value", "tol"? } }`.
The output is exactly what the reader already returns for a library question
(`worker/src/schema.js`), so a trained model drops in where Gemini is called.

## The steps still to run (they need the user)

1. **More questions.** About 140 pairs are far too few: aim for a few thousand. A large teacher model
   (Gemini Pro or Claude) writes new questions for every scenario — new numbers, new settings,
   the wording of each exam board — and a recipe for each. This is a paid step and must not
   spend the live reader's allowance (`feedback-reader-budget`): run it with its own key.
2. **Check every one.** `node tools/recipe-dataset.mjs check < teacher.jsonl > kept.jsonl`.
   Only what the engine solves is kept. Where the teacher also states the answer, the engine
   must agree with it.
3. **Split.** `node tools/recipe-dataset.mjs split design/model < kept.jsonl`.
4. **Distil.** With distil labs (`distil auth` first: it was not logged in on 28 Dec 2026), a
   small open model (1–4 billion parameters) is fine-tuned on `train.jsonl`, its task described
   by the reader's own catalogue (`worker/src/library.js`, `LIBRARY_GUIDE`) as the job description.
5. **Test against Gemini** on `test.jsonl` and on the held-out papers: the share of recipes the
   engine accepts, and the share that give the mark scheme's answers. Ship only if as good or better.
6. **Serve it with a fallback**: a recipe that fails `check` goes to Gemini instead.

Each phase of the mechanics plan adds scenarios, so the model is retrained after each one.
