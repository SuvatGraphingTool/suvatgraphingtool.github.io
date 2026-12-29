# Gemini Deep Research prompt — "draw anything"

Written 30 Dec 2026, 01:10, to run in Gemini Deep Research at 06:00 when the browser
curfew lifts. The report comes back to design/research/draw-anything-report.md, and the
plan is made from it together — nothing is built before then.

---

I am building SUVAT, a free web app for A-level (UK, ages 16–18) mechanics: projectiles,
SUVAT, forces, moments, circular motion, collisions. A student types, photographs or says
ANY mechanics question, and the app must (1) understand exactly what physical situation is
meant, (2) draw that situation as a clear, attractive animated scene, and (3) play the
motion from a deterministic physics engine, so that every number shown and every moment in
the animation is the engine's calculation — never the AI's.

Research, in depth and with sources, how to build a system that can draw *any* such
scenario correctly, including ones no one has seen before. Examples of the range:

- "A ball is thrown out of the window of a car moving at 20 m/s" — a moving reference
  frame: the ball's velocity relative to the ground is the car's plus the throw.
- "A crane swings a car off a cliff and lets go at the top of the swing."
- "A stone is dropped down a well and the splash is heard 3 s later" (sound delay).
- "A man on a moving train throws a ball straight up — where does it land?"
- "A parcel is dropped from a plane flying horizontally at 80 m/s, 500 m up."
- "A skier leaves a ramp angled at 20° and lands on a slope inclined at 30°."
- "Two trains approach each other on one track"; "a block slides down a rough ramp into
  a spring"; "a pendulum bob is released and hits a second bob".

## What already exists (so build on it, don't replace it)

- A static site (HTML, CSS, ES modules, no build step) plus a Cloudflare Worker that
  calls an LLM (Workers AI Gemma, Gemini Flash on the free tier) to read the question.
- The LLM answers with a small JSON "recipe": which backdrop (cliff, harbour, stadium…,
  ~40), which figures (car, footballer, piano…, ~80 hand-drawn canvas figures), which
  launcher or carrier (cannon, ramp, plane, helicopter…), which engine (one launch under
  gravity; two launched; two on a vertical line; a bounce; stages on a line…), and the
  numbers the question gives. Code checks the recipe against a registry of pieces and
  refuses anything not in it; a composed 2D canvas stage then lays the pieces out to
  scale and plays them on the engine's times. Some scenes are also rendered in three.js.
- For an object with no figure: a curated icon set → an SVG drawn once by an LLM, put
  through a strict allowlist and cached for everyone → a labelled rounded shape.
- 75 hand-built past-paper scenarios, each with its own engine, stage and mark-scheme
  tests. ~7,000 automated tests.
- Hard rules: maths is typeset properly; colour = quantity, dash = direction; only the
  engine calculates; text ≥ 13 px; everything free (no paid APIs, students' data kept
  minimal, under-18 users).

The weakness: anything outside the registry's pieces and the handful of engines is drawn
badly or not at all, and the reader sometimes misunderstands the situation (who moves
relative to what, where things start, what is asked).

## What I want from the research

1. **Understanding the question.** Best current methods for turning free-text physics
   word problems into a structured, checkable representation: semantic parsing to a
   domain-specific language or scene graph, frames of reference, entities, constraints,
   events (release, impact, collision), unknowns. Prompting, constrained decoding /
   JSON-schema output, self-consistency, verifier loops, small fine-tuned models.
   Published work and benchmarks on physics word-problem understanding (e.g. diagram
   generation for physics problems, MechAgents, PhysicsQA-style datasets).
2. **A general scene language.** How to design an intermediate representation general
   enough for "anything" in A-level mechanics yet strict enough to check: bodies, frames,
   joints/strings/pulleys/springs, surfaces, phases of motion, attachments ("ball inside a
   moving car"), and how the engine composes phases (release from a crane = circular then
   projectile). Prior art: Penrose (diagrams from math notation), physics simulators'
   scene formats, PhysGen / text-to-simulation papers, Holodeck / SceneCraft / LayoutGPT
   (LLM scene layout), program synthesis of scenes.
3. **Drawing objects never seen before.** Options, compared on quality, consistency of
   style, safety and cost (free only): curated open icon/clipart libraries with licences;
   LLM-written SVG (state of the art: StarVector, LLM4SVG, OmniSVG, SVGDreamer, Chat2SVG);
   procedural/parametric figures (a "vehicle" or "person" generator with parameters);
   text-to-image then vectorise; free text-to-3D or 3D asset libraries (Poly Haven,
   Kenney, Quaternius, Sketchfab CC0, Objaverse) for three.js; caching and moderation
   for a school audience.
4. **Layout and staging.** Putting the pieces together so it reads clearly: scale
   handling when a 2 m person stands on a 500 m cliff, camera framing in 2D and 3D,
   showing a moving frame (car and ball both moving; option to view from the car),
   labels and vectors that don't collide, animation timing from the engine.
5. **Making sure it is right.** Verification loops: render → screenshot → a vision model
   checks the picture against the question; the engine checks physical consistency;
   automatic test generation from past papers; how to evaluate "drawn to perfection".
6. **Architecture.** A component-by-component design (it may need several models and
   technologies), with alternatives for each component, what runs in the browser vs the
   Worker vs offline at build time, and what can be precomputed in bulk by a strong model
   now and cached (and what that cannot cover). Free-tier limits of Gemini API, Workers AI,
   Hugging Face, and in-browser models (WebLLM, transformers.js) as of late 2026.
7. **A prioritised build plan**: what to build first for the biggest gain, with concrete
   examples, failure modes, and how existing products (e.g. PhET, Algodoo, physics diagram
   generators, AI tutors that draw) handle the same problem.

Please give specific tools, papers, repositories, model names and licences, with links,
and say where the evidence is weak.
