# Gemini Deep Research, round 1 (30 Dec 2026)

Fixing Unreliable LLM-to-Mechanics Scene Generation on Free Tiers

Your app does not need a bigger model to draw arbitrary A-level mechanics problems correctly; it needs to stop asking a small, free model to carry responsibilities that belong to deterministic code. Across recent research on LLM-to-3D and LLM-to-simulation systems, the same breakthrough repeats: narrow the model's job to structured intent and parameter extraction, enforce strict schemas, ground missing dimensions and physical constants in an external catalog before solving, and isolate scene rendering from past-paper templates
. Under that architecture, the three failures you saw this week become structurally preventable—missing mass is auto-filled from a real-world priors table with a visible assumption chip, unified forces drive the same 3D scene and 2D free-body overlay instead of falling back to an unrelated card, and a lightweight intent router resets context cleanly whenever a student changes topic.   

Every recommendation below operates strictly within free-tier constraints as of late December 2026: Gemini API free-tier models (including the zero-output-token Gemini Decision 1 API), Cloudflare Workers AI's 10,000 free Neurons per day, and in-browser WebGPU models via Transformers.js v3 or WebLLM
. One evidence caveat applies up front: while recent research thoroughly covers LLM-to-3D scene layout, procedural CAD, constrained decoding, and visual verification, no dedicated public benchmark for UK A-level messy-prompt mechanics translation or Three.js animated-trajectory camera framing appeared in the reviewed literature. Where direct empirical numbers are absent, this report distinguishes verified research findings from practical engineering design choices.   

1. Diagnosing the Failures and What Transfers from Research

All three bugs stem from letting generation gaps propagate silently to the wrong fallback layer. The table below maps each failure directly to its architectural root cause and the research-backed pattern that eliminates it.

Observed failure	Root architectural cause	Research-backed fix
"Propeller plane takeoff, 3000 N" left mass unknown, failed repair, and asked the student for numbers	No external priors catalog; solver requires complete parameters before returning a playable scene	

Pre-solve catalog lookup (like CRAFT's NopSCADlib RAG) plus deterministic real-world defaults tagged as assumptions

Takeoff rendered as a flat 2D force diagram or unrelated past-paper card with no plane/runway	Split pipeline (motion DSL vs sketch force-law path) plus unsafe fallback to static template cards	

Unified scene IR containing both motion phases and forces (F = ma), paired with procedural geometry fallbacks

"Ball thrown off a truck on a highway" drew a parcel in a park; follow-ups inherited a cliff and speeds	Unconstrained string matching on unknown object tokens and unconditional state carry-over across turns	

Explicit turn-level intent gate (NEW_SCENE vs PATCH), catalog alias matching, and node-level scene patching

  
Which LLM-to-3D and Simulation Ideas Transfer to Free Small Models

Systems that ask an LLM to emit unconstrained rendering scripts—such as SceneCraft and 3D-GPT generating Blender Python code, or Text-to-CadQuery emitting Python CAD code—rely on heavyweight desktop runtimes, multimodal frontier models, or fine-tuned weights
. What transfers cleanly to a free browser app is the decomposition around the model, summarized below.   

System / paper	Core mechanism	What transfers to a small free model in the browser
Mind's Eye (arXiv:2210.05359)	

Text-to-code LM front-end coupled to MuJoCo physics simulator; smaller LMs matched models 100× larger on physical reasoning

	Keep all kinematics and dynamics inside your deterministic browser engine; never let the LLM compute numbers
Holodeck & Holodeck 2.0 (arXiv:2508.05899)	

JSON object parsing plus relational spatial constraints (on, above, near, face to) solved by a DFS solver

	Have the LLM pick symbolic relations instead of guessing raw 3D coordinates
3D-GPT (arXiv:2310.12945)	

Multi-agent pipeline; its Conceptualization Agent raised CLIP score from 21.51 to 30.30 and cut failure rate from 3.6% to 0.8%

	Insert a short enrichment/restatement pass before parameter filling to flesh out terse student prompts
Infinigen & Infinigen-Sim (CVPR 2023; arXiv:2505.10755)	

Rule-based procedural geometry and articulated joints exported to simulators with verifiable axes

	Build parametric Three.js asset factories in code so wheels, props, ropes, and runways share exact contact axes
CRAFT (arXiv:2611.00076)	

Zero-shot JSON IR decoupling planning from OpenSCAD code, RAG dimension lookup (NopSCADlib), and 6-view VLM check loop

	Ground missing dimensions from a catalog before solving and verify renders in a bounded visual loop
ProCAD (arXiv:2602.03045)	

Audits under-specified or inconsistent prompts before code generation

	Catch missing/conflicting parameters deterministically before rendering, resolving omissions via defaults
Proc3D (arXiv:2601.12234)	

Procedural Compact Graph (PCG) exposing node-level parameters for real-time targeted edits

	Apply minimal key-path patches on follow-up edits instead of regenerating the entire scene JSON
LayoutGPT (arXiv:2023)	

In-context demonstrations and "text-based inpainting" for attribute binding (though raw layout prompts neglect physics)

	Retrieve relevant worked examples to improve attribute binding, while leaving physics placement to code
  

On dedicated physics word-problem solvers specifically, the reviewed literature contains only peripheral references (such as math verifier training) rather than direct benchmarks of messy mechanics-to-simulation parsing
, so solver-specific accuracy gains should be measured directly on your own test suite.   

Your Realistic Free-Tier Model Budget (December 2026)

Treating free tiers as interchangeable chat endpoints wastes scarce request quotas because limits and strengths vary sharply by task. Pairing a structured generator with a zero-output classifier unlocks substantially more throughput per minute.

Provider / runtime	Notable free-tier options (Dec 2026)	Reported limits & caveats	Best role in your pipeline
Gemini API (AI Studio free tier)	

Gemini 3.8 Flash, 3.6 Flash, 3.5 Flash-Lite, 3.1 Flash-Lite, Gemini 4 Hydrogen, Gemini Helium, Gemma 4

	

An industry guide cites 5 RPM (3.8 Flash) to 15 RPM (Flash-Lite) on Free tier; community tracking cited in a developer blog puts 3.x Flash around 10 RPM / 1,500 RPD (unconfirmed by Google); no billing fallback on HTTP 429

	Primary complex JSON scene extraction and multi-pass enrichment
Gemini Decisions API (gemini-decision-1)	

Free-tier input, zero billed output tokens (launched Nov 2026)

	

200 RPM, 50,000 TPM, 10,000 RPD; accepts text, images, video, audio, PDFs; returns yes/no probabilities, pick-one (2–255 options), or scale scores; up to 1,000 questions per shared input
. Caveat: Google notes free-tier data improves its products, and availability is not guaranteed for every account

	Routing (NEW_SCENE vs PATCH), object-class mapping, and visual critique checks
Cloudflare Workers AI	

@cf/meta/llama-3.3-70b-instruct-fp8-fast, @cf/meta/llama-3.1-8b-instruct, @cf/deepseek-ai/deepseek-r1-distill-qwen-32b, others

	

A pricing guide cites 10,000 free Neurons/day; official docs confirm JSON Mode (json_schema), no streaming, and an error if complex schemas cannot be met

	Fast backup/fallback JSON extractor and simple parameter patching
In-browser (WebGPU)	

Quantized LLMs and embedding models via Transformers.js v3 and WebLLM

	

Zero server cost, cached after first download, best WebGPU support in Chrome and Edge

	Nearest-example retrieval embeddings, synonym/typo matching, and offline fallback
  

Note that official Gemini pricing docs show paid-tier rates for Gemini 3.8 Flash and 3.6 Flash doubling on January 1, 2027 (from $0.75/$3.75 to $1.50/$7.50 per 1M input/output tokens), though both remain listed on the free tier subject to project limits
. Always verify live quotas in AI Studio and log whether a 429 hits RPM, TPM, or RPD
.   

2. Designing a Reliable Intermediate Representation for Small Models

For small free models, a strictly typed, flat JSON intermediate representation (IR) is far safer than free-form generated JavaScript. Free-form programs invite hallucinated APIs, silent unit errors, and runtime crashes that burn through your repair budget. At the same time, constrained decoding alone will not solve your bugs: Chavan (2026) showed that while constrained decoding eliminates structural syntax failures in small LLMs, it reveals a "scale-dependent semantic gap"—models reliably emit valid JSON keys while still assigning wrong physics types, missing masses, or mismatched objects
.   

To close that semantic gap on a small model, decompose translation into five lightweight stages modeled on 3D-GPT and CRAFT rather than one monolithic prompt
:   

Intent and reset gate (Decisions API): Use gemini-decision-1 to classify whether the prompt is a new problem, a follow-up patch to the active scene, or a conceptual question about the current animation, while also selecting the dominant environment (runway, highway, cliff, slope, horizontal_ground, air_only, water) and entity archetypes from your finite catalog
. One API call can answer dozens of checks over the same shared prompt tokens
.   

Restate and decompose (lightweight LLM pass): Ask the model for a brief normalized restatement before filling numbers: explicit entities, ordered motion phases (e.g., takeoff_roll → climb), stated forces, and stated quantities with original units.

Nearest-example retrieval (in-browser embeddings): Store 40–80 gold-standard, verified JSON IR scenes spanning core A-level mechanics archetypes (projectiles, inclined planes, connected pulleys, takeoff/acceleration, collisions, vertical circles, suvat chases). Embed the student prompt in-browser with Transformers.js v3 and inject only the top 2–3 nearest worked examples
. Targeted examples improve attribute binding far more than a bloated static few-shot prompt
.   

Constrained schema fill: Call Gemini structured output or Cloudflare Workers AI JSON Mode (type: "json_schema") with a shallow, discriminated-union schema where unknown numbers are explicitly nullable (never guessed as 0 or "unknown" strings)
.   

Deterministic hydration and priors resolution (pure browser JS): Before the physics engine runs, a deterministic hydrator validates every unit (converting km/h, mph, kN, g, tonnes to SI), enforces sign conventions, replaces every null value using your Real-World Priors Table, and runs sanity checks (non-negative mass, friction opposing motion).

Mandatory Real-World Priors Table

Never allow the pipeline to fail or ask the student for a missing number when a plausible physical default exists. Inspired by CRAFT's component catalog grounding
, maintain a deterministic lookup table covering common mechanics entities and surfaces. The values below are illustrative starting defaults for you to calibrate against UK A-level textbook norms:   

Entity / archetype	Default mass	Typical dimension (L × W × H)	Typical speed / thrust / drag priors	Fallback class if subtype unseen
propeller_plane	1,100 kg	8.3 m × 11.0 m × 2.7 m	Thrust 3,000 N (range 2.5–4.0 kN); takeoff ~30 m/s; rolling μ = 0.03	aircraft_generic
jet_airliner	65,000 kg	38 m × 35 m × 12 m	Thrust 200,000 N; takeoff ~75 m/s; rolling μ = 0.02	aircraft_generic
car / saloon	1,400 kg	4.5 m × 1.8 m × 1.45 m	Highway 30 m/s; driving force 4,000 N; μ = 0.7	vehicle_generic
truck / lorry	12,000 kg	10.0 m × 2.5 m × 3.4 m	Highway 25 m/s; flatbed launch height 1.4 m	vehicle_generic
ball (sports)	0.45 kg	0.22 m diameter	Launch speed 12 m/s; drag Cd = 0.47	sphere_generic
parcel / box	5.0 kg	0.5 m × 0.4 m × 0.4 m	Sliding μ = 0.35 (rough surface), 0.0 (smooth)	box_generic
person / cyclist	75 kg / 85 kg	1.75 m tall	Walking 1.4 m/s, sprinting 8 m/s, cycling 10 m/s	capsule_figure
rocket (model / orbital)	2.0 kg / 50,000 kg	1.0 m / 40 m tall	Thrust-to-weight ratio > 1.3 (derived if thrust missing)	cylinder_nosecone

Tag every parameter in the hydrated scene with its provenance: "prompt" (explicitly stated by the student), "prior" (filled from the table), or "derived" (computed from other fields). On the propeller plane prompt ("initial force of 3000 N from the engine"), the hydrator accepts thrust = 3000 N ("prompt"), fills mass = 1100 kg ("prior"), computes rolling resistance R_roll = 0.03 × 1,100 × 9.81 ≈ 324 N ("derived"), and immediately simulates a = (3,000 − 323.73) / 1,100 ≈ 2.43 m/s²—no stalled repairs, no asking the student for numbers.

Regarding self-consistency voting: majority voting across multiple parallel samples helps small models, but sending 5 completions per query exhausts Gemini Flash's 5–15 RPM free-tier ceiling almost instantly
. Use 1 structured call + deterministic validation, reserving a single retry or a gemini-decision-1 tie-breaker only when the validator flags a semantic conflict.   

3. Unifying Forces and Motion in One Physics-Driven Scene

Your second failure—showing a flat 2D force diagram or past-paper card instead of a plane on a runway—occurs because motion problems and force problems run through separate pipelines. In classical mechanics, they are one model: net force determines acceleration via 
𝐹
=
𝑚
𝑎
F=ma, and integrating acceleration yields velocity and position.

Retire the separate sketch path as a top-level rendering destination. Embed forces directly inside each entity's motion phases in a single unified JSON IR. Even static equilibrium problems (blocks on ramps, pulley systems, hanging weights) become a phase with zero initial velocity and live force vectors rendered on the same 3D geometry.

A unified entity-phase schema needs five compact blocks: body (id, visualType, massKg with provenance, SI geometry, and initialState); track (setting, surfaceAngleDeg, frictionMu, extentMeters); forces[] (each specifying type such as thrust, drag_quadratic, drag_linear, friction_kinetic, friction_static, tension, weight, normal, lift, or spring, plus magnitude or coefficient formula, direction mode such as body_forward, along_surface, oppose_velocity, world_down, or surface_normal, and active condition); transitions[] (deterministic event triggers such as speed_reaches(30), hits_ground(), or time_elapsed(5)); and presentation-only UI toggles (show3D, show2DSideView, showForceArrows, showGraphs).

When a student types "a plane taking off from the runway, initial force of 3000 N from the engine, propeller plane", the unified solver integrates:

𝑎
(
𝑡
)
=
𝐹
thrust
−
𝜇
𝑚
𝑔
−
𝑘
𝑣
(
𝑡
)
2
𝑚
a(t)=
m
F
thrust
	​

−μmg−kv(t)
2
	​

during the ground roll until 
𝑣
(
𝑡
)
≥
𝑣
takeoff
v(t)≥v
takeoff
	​

, then transitions into a climb phase with lift balancing weight. The 3D renderer animates the propeller plane rolling down a marked runway, the 2D side view draws the exact same coordinates overlaid with scaled force arrows (Thrust, Weight, Normal, Friction/Drag), and the graphs plot 
𝑠
(
𝑡
)
s(t), 
𝑣
(
𝑡
)
v(t), and 
𝑎
(
𝑡
)
a(t) from that single pre-solved frames[t] array. Past-paper cards become strictly opt-in reference examples rather than a fallback canvas.

4. Handling Ambiguity, Typos, and Follow-Up Edits Without Stale State

Three concrete rules eliminate the parcel-in-a-park mismatch and cliff/speed leakage across follow-up chat messages:

Hard turn-level routing before parsing: Never pass the previous scene JSON into the extractor prompt unconditionally. On each message, run a gemini-decision-1 check (or a local heuristic + Decision fallback) asking whether the input is (a) modifying the active scene, (b) asking a conceptual/numerical question about the active scene, or (c) describing a brand-new unrelated physics problem
. When (c) wins—such as moving from a cliff problem to a ball thrown off a truck—clear the active scene state completely so no legacy cliffs, masses, or speeds can leak in.   

Assume-and-disclose instead of blocking (ProCAD adaptation): ProCAD demonstrates the value of auditing prompts for omitted or conflicting specs before generation
. In a student-facing learning app, however, halting to ask clarifying questions kills momentum. Instead, auto-fill every omitted parameter from the Real-World Priors Table, render the animation immediately, and show compact editable assumption pills beneath the viewport (e.g., Mass: 1,100 kg (assumed) · Takeoff speed: 30 m/s (assumed) · μ: 0.03 (assumed)). Editing any pill re-runs only the browser physics engine in milliseconds with zero LLM calls. For genuine contradictions (such as "dropped from rest at 20 m/s"), apply a deterministic precedence rule and show a non-blocking banner.   

Node-level patching for follow-ups (Proc3D adaptation): When the router selects PATCH_CURRENT (e.g., "make the truck twice as fast" or "add headwind of 200 N"), ask the model for a minimal patch list ({ op, path, value }) targeting specific entity or phase fields rather than regenerating the entire scene JSON
. Merge deterministically, re-validate, and re-solve so untouched objects and forces are never accidentally dropped.   

Fuzzy entity normalization for typos and messy English: Student phrasing ("proppeler plain", "lorry", "motorway", "tarmac", "chucking a ball") breaks exact-match dictionary lookups. Pair a local synonym/alias table with a gemini-decision-1 pick-one call (supporting 2–255 predefined options in one zero-output-token request) to map noisy nouns directly to canonical catalog IDs
. That stops "truck" + "highway" from silently degrading to "parcel" + "park".   

5. Rendering Never-Seen Objects Well in Zero-Build Three.js

To draw attractive, recognizable scenes in pure browser Three.js with no build step, avoid trusting either brittle exact-match asset loaders or live text-to-3D generation. Use a three-tier rendering stack so every object looks intentional and accurately scaled.

Tier 1: Parametric / Procedural Three.js Builders (Core Backbone)

Following Infinigen's rule-based philosophy
, write compact ES-module procedural factory functions using native THREE.ExtrudeGeometry, LatheGeometry, CylinderGeometry, and runtime <canvas> textures for crisp markings. High-leverage builders for A-level mechanics include marked asphalt runways (threshold piano keys, centerline dashes, grass verge), multi-lane highways (dashed lines, hard shoulder, guardrails), inclined ramps with protractor arcs, cliffs with rock strata and ground/water below, propeller planes (tapered wings, tailplane, spinning prop tied to thrust), jet airliners, saloon cars, flatbed/box trucks, cyclists, grooved pulley rigs with dynamic taut ropes, helical springs (TubeGeometry stretched by extension 
𝑥
x), and striped spheres so spin is visible.   

Normalize every builder to SI meters, bottom-center origin (y = 0 at contact surface), and a consistent local forward axis—preventing floating wheels, sunken vehicles, and reversed thrust arrows.

Tier 2: Curated CC0 Asset Libraries (Visual Polish)

For richer props and silhouettes, fetch lightweight .glb models from curated CC0 (public domain, no attribution required) libraries:

Kenney 3D kits: Clean, consistent stylized packs; inspected Kenney GLB exports sit with bottom-center origin, Y-up, vertex colors, and compact file sizes (for example, 48 KB / 1,207 triangles on a sample Food kit model)
.   

Quaternius: Hundreds of free low-poly CC0 3D models covering vehicles, props, and environments
.   

KayKit: Stylized CC0 character and prop packs in glTF/GLB format
.   

Poly Pizza: Lists 10,700–10,800+ free models with glTF/OBJ downloads and a v1.1 public API (limits/terms not verified in the reviewed guide); filter strictly for CC0, because older Google Poly archive items on the site are mostly CC-BY requiring attribution
.   

ambientCG: Over 2,000 CC0 PBR materials (asphalt, grass, concrete, wood, metal) and HDRIs for instant lighting and surface realism
.   

Wrap every loaded GLB in a normalization helper that measures THREE.Box3(), scales uniformly to the physics body's SI dimensions, shifts the pivot so box.min.y === 0, and rotates to your canonical forward axis.

Tier 3: Free Text-to-3D Reality Check

Do not run live text-to-3D generation inside a free browser app. Here is how the major free/open options compare as of 2026:

Tool / model	License & UK caveat	Speed / hardware	Browser runtime viability
TripoSR	

MIT license (unrestricted)

	

<0.5 s on A100, ~6 GB VRAM (CPU fallback); image-only input, no direct text

	Offline/build-time asset baking only (needs GPU server or local prep)
TRELLIS	

Open weights; image-to-3D and text-to-3D; exports mesh, Gaussians, NeRF

	

Heavy diffusion pipeline; requires dedicated GPU

	Offline asset library expansion only
Hunyuan3D	

Strong free PBR textures, but community license excludes EU/UK regions

	

10–25 s on 6–16 GB VRAM (shape vs paint)

	

Avoid for UK distribution without separate Tencent Cloud terms

Meshy (free plan)	

Free plan outputs CC BY 4.0 with monthly credit limits

	

Cloud API (<60 s), no GPU needed

	Suitable only for manually pre-generating rare static props
  

Whenever an exotic object (e.g., "hovercraft", "trebuchet") lacks a dedicated builder or CC0 GLB, render a clean generic fallback silhouette (styled primitive assembly + text label badge + contact shadow). Never fall back to an unrelated object class or a past-paper card.

Automatic Camera Framing for Animations

Because the physics engine pre-solves the full trajectory before playback, compute the trajectory union Box3 across all sampled frames 
𝑡
∈
[
0
,
𝑇
]
t∈[0,T] expanded by each body's bounding box. Set the 2D orthographic side view frustum directly to the padded (x, y) span of that union box so the entire motion stays visible. For the 3D perspective view, handle extreme aspect ratios (such as a 1,000 m runway with an 8 m plane) with two modes: a default chase camera tracking the primary moving body at an oblique angle sized to roughly 6 × bodyLength (so runway markings convey speed), plus a one-click full-trajectory overview computed from the union bounding sphere (
𝑑
=
𝑟
/
sin
⁡
(
fov
/
2
)
×
1.25
d=r/sin(fov/2)×1.25).

6. Render-Then-Critique Loops and Automated Messy-Prompt Benchmarks

CRAFT, SceneAssistant, and CADCodeVerify all show that visual verification catches geometric and semantic errors—missing objects, clipping, wrong backgrounds—that JSON schema checks miss
. Running visual critique on 5–15 RPM free-tier chat models was previously impractical
, but Gemini Decision 1 (gemini-decision-1) allows 200 RPM / 10,000 RPD on its free tier, accepts image inputs, and evaluates multiple yes/no checks over a single image with zero billed output tokens
.   

A lightweight free-tier render-then-critique loop runs in three steps:

Capture three compact snapshots (t = 0, t = 0.5 T, t = T) from the 3D canvas and 2D side view via canvas.toDataURL('image/jpeg', 0.6) and stitch them into one small contact sheet to save image tokens.

Send that single contact sheet plus the original messy prompt to gemini-decision-1 with a binary checklist: Is the primary requested object clearly visible and recognizable? Does the background setting match the prompt? Is the main object grounded without floating or clipping off-screen? Are force/velocity arrows legible?

Only if a check drops below threshold (e.g., p < 0.65), run 1 targeted repair (re-mapping the catalog archetype or switching camera zoom to overview mode). Avoid unbounded loops on free tiers.

To prevent regressions, build an automated benchmark borrowing ProCAD's prompt-perturbation pipeline and Text2CAD-Bench's decoupled metrics
. Assemble 300 prompts (100 clean UK A-level mechanics problems across kinematics, forces, pulleys, projectiles, collisions, and circles, plus 200 perturbed variants covering omitted parameters, British slang/typos like "lorry", "motorway", "3kN", conflicting numbers, and mid-chat topic switches—expandable to 500 later). Score three independent dimensions: executability / zero-fallback rate (% producing a solved, animated 3D scene without asking the student for numbers), physics and dimensional fidelity (unit conversions, sign conventions, non-negative mass, sensible defaults), and intent and visual match (canonical entity ID, environment ID, zero leaked state from prior turns, and gemini-decision-1 contact-sheet pass rate). Run deterministic hydration/solver checks on every commit (0 API calls) and run the full LLM + visual suite nightly within free-tier pacing.   

7. Prioritised Top-10 Build Plan

The table below ranks the ten highest-impact changes to maximize "draws anything correctly" inside your current free-tier, browser-engine, Three.js architecture.

Rank	Change	Failure modes eliminated	Effort	Primary success metric
1	Real-World Priors Table + clickable assumption pills	Missing mass/speed dead ends & nagging students	Low (1–2 days)	0% fallback to asking students for numbers on incomplete prompts
2	Hard NEW_SCENE vs PATCH turn router (gemini-decision-1)	Cliff/speed leakage across unrelated follow-ups	Low (1 day)	>98% clean state reset on topic-switch test set
3	Unified Motion + Forces IR (retire separate card/sketch destination)	Takeoff rendered as flat 2D card with no plane	Medium (4–5 days)	100% of force problems animate in 3D + synced 2D FBD
4	Canonical alias table + pick-one entity/setting classifier	"Truck on highway" → "parcel in park" mismatches	Low (1–2 days)	>95% top-1 entity & environment match on messy nouns
5	Constrained JSON Schema IR + shallow discriminated unions	Broken JSON, wasted repair rounds, unit errors	Medium (2–3 days)	First-pass schema validity >98% (Gemini & CF Workers AI)
6	Parametric Three.js builders (runway, highway, aircraft, vehicles)	Missing/poor visuals for common mechanics scenes	Medium (4–6 days)	Recognizable procedural scene for top 25 A-level archetypes
7	Automatic trajectory Box3 framing + chase/overview camera toggle	Tiny specks on runways, clipped projectiles	Low (1–2 days)	Main subject stays inside frame across [0, T] with 0% clipping
8	In-browser RAG over 50 verified worked JSON IR scenes	Semantic drift on multi-phase or pulley problems	Medium (2–3 days)	Measured jump in exact force/phase structure match on benchmark
9	Contact-sheet visual critique via gemini-decision-1	Silent wrong renders, floating/missing assets	Low–Med (2 days)	>85% defect detection recall on deliberately broken renders
10	300-prompt automated messy-prompt + perturbation benchmark	Regressions when editing prompts or switching models	Medium (2–3 days)	Continuous tracking of executability, physics, & visual scores
Concrete Implementation and Measurement Steps

Build the Real-World Priors Hydrator (pre-solver): Create priors.js mapping ~40 canonical entity IDs and ~10 surface types to SI mass, dimensions, default speeds, typical forces, and friction coefficients. Allow nullable numeric fields in the LLM schema, fill every null with source: "prior", and display clickable assumption pills beneath the viewport that mutate the IR and re-solve locally in milliseconds. Measure: Run 100 under-specified prompts and confirm 0% stall or ask the student for numbers.

Add a Hard Turn Router via gemini-decision-1: Send a one-line summary of the active scene plus the new message to the Decisions API pick-one endpoint (NEW_SCENE, PATCH_CURRENT, EXPLAIN_CURRENT)
. On NEW_SCENE, wipe active state before building the extractor prompt. Measure: Test 50 paired follow-ups (25 topic switches, 25 incremental edits); target >98% routing accuracy and 0 leaked parameters.   

Merge Forces and Motion into One Unified Schema: Add forces[] inside each phase of your main motion IR (thrust, drag, friction, normal, weight, lift, tension). Drive the 3D animation, 2D side-view force overlay, and graphs from the single frames[t] array produced by your browser solver, and disable automatic fallback to static past-paper cards. Measure: Confirm 100% of your existing force/pulley/circle test cases render both live 3D motion and synced 2D force arrows.

Add Canonical Entity and Setting Classification: Replace direct string matching against asset loaders with finite enums (environmentId, entityVisualId), pairing a local typo/alias map (plain/plane → propeller_plane, motorway → highway) with a gemini-decision-1 pick-one call
. Measure: Score entity and environment F1 on 100 messy British-English prompts with deliberate typos; target >95%.   

Enforce Flat Constrained Schemas Across Free Backends: Define a shallow JSON Schema (additionalProperties: false) for both Gemini structured output and Cloudflare Workers AI JSON Mode (@cf/meta/llama-3.3-70b-instruct-fp8-fast fallback)
. Keeping the schema flat avoids wasting small-model capacity on deep nesting and prevents Cloudflare's JSON Mode couldn't be met error
. Measure: Track first-pass JSON parse + validator pass rate; target >98% valid before repair round 1.   

Ship Parametric Three.js Builders and Normalized CC0 Assets: Write zero-build ES-module factories with runtime canvas textures for runways, highways, cliffs, ramps, propeller planes, jet airliners, cars, trucks, balls, and pulley rigs. Pair them with CC0 GLB props from Kenney, Quaternius, and KayKit normalized to SI meters with bottom-center pivots
. Measure: Track the share of benchmark prompts hitting a dedicated builder or CC0 asset versus a generic silhouette (target >85% coverage; 0% unrelated objects).   

Implement Pre-Solved Trajectory Camera Framing: Compute the Box3 union over [0, T] plus a default chase camera scaled to body length for long-distance scenes (like a runway roll), and bind the 2D orthographic view to the padded (x, y) bounds. Measure: Project primary-object bounding corners into NDC space across 5 keyframes per benchmark scene; target 0% off-screen clipping.

Deploy In-Browser Example Retrieval (RAG): Precompute embeddings for 50 verified JSON IR examples using a compact Transformers.js v3 embedding model cached in WebGPU/browser storage
, injecting only the top 2–3 matches into the extractor prompt instead of a fixed few-shot list. Measure: A/B test static few-shot vs top-3 retrieved examples on multi-phase and pulley prompts for exact force-list and phase-count match.   

Wire Up Single-Pass Contact-Sheet Visual Critique: Stitch t = 0, t = 0.5 T, and t = T into one compact JPEG canvas and run 4–5 binary defect checks via gemini-decision-1
. On failure, execute one targeted repair (re-classify archetype or switch camera to overview). Measure: Inject 30 deliberately broken renders (hidden object, wrong background, clipped camera) and confirm >85% defect detection recall.   

Automate the 300-Prompt Messy Regression Suite: Build a runner combining 100 clean UK A-level questions with 200 perturbed variants (omitted variables, British slang, typos, unit mixes, topic-switching follow-ups), reporting ProCAD-style perturbation survival and Text2CAD-Bench-style decoupled metrics
. Measure: Gate every prompt or schema update against this suite so fixes never silently regress takeoff, projectiles, or follow-up edits.   

Sources used in the report
arxiv.org
Mind's Eye: Grounded Language Model Reasoning through ... - arXiv
Opens in a new window
arxiv.org
Constrained Decoding Eliminates Structural Failures in Small LLMs
Opens in a new window
arxiv.org
Corrective and Robust Multi-Agent Framework for Text-to-Parametric
Opens in a new window
arxiv.org
3D-GPT: Procedural 3D Modeling with Large Language Models - arXiv
Opens in a new window
klymentiev.com
Gemini API Free Tier 2026: Gemini 4 Hydrogen Free, Limits, Models
Opens in a new window
kingy.ai
Gemini Decision: Price, Rate Limits and What It Can't Do - Kingy AI
Opens in a new window
imisofts.com
Cloudflare Workers AI Pricing: 10,000 Free Neurons a Day - imisofts
Opens in a new window
buttondown.com
WebGPU & On-Device AI in 2026: Running LLMs and Transformers
Opens in a new window
arxiv.org
Infinigen-Sim: Procedural Generation of Articulated Simulation Assets
Opens in a new window
arxiv.org
Proc3D: Procedural 3D Generation and Parametric Editing of ... - arXiv
Opens in a new window
raw.githubusercontent.com
An LLM Agent for Synthesizing 3D Scenes as Blender Code - GitHub
Opens in a new window
arxiv.org
Text-to-CadQuery: A New Paradigm for CAD Generation with ... - arXiv
Opens in a new window
arxiv.org
Mind's Eye: Grounded Language Model Reasoning through ... - arXiv
Opens in a new window
arxiv.org
Holodeck 2.0: Vision‑Language‑Guided 3D World Generation with
Opens in a new window
arxiv.org
Holodeck 2.0: Vision‑Language‑Guided 3D World Generation with
Opens in a new window
liner.com
3D-GPT: Procedural 3D Modeling with Large Language Models - Liner
Opens in a new window
medium.com
Revolutionizing 3D Asset Modeling in the Metaverse Era with 3D-GPT
Opens in a new window
cvpr.thecvf.com
Infinite Photorealistic Worlds Using Procedural Generation
Opens in a new window
arxiv.org
Proactive Agents for Robust Text-to-CAD Generation - arXiv
Opens in a new window
layoutgpt.github.io
LayoutGPT
Opens in a new window
ijcai.org
Verifiable PDE Reasoning and Modeling with Neurosymbolics - IJCAI
Opens in a new window
geotoolbox.ai
Gemini API Pricing in 2026: Every Model, Tier, and Hidden Cost
Opens in a new window
activepieces.com
Gemini API Rate Limits: Free and Paid Tiers (2026) - Activepieces
Opens in a new window
developers.cloudflare.com
JSON Mode · Cloudflare Workers AI docs
Opens in a new window
community.openai.com
Transformers.js + WebGPU: Run a local LLM in your browser
Opens in a new window
flatkey.ai
Gemini API Pricing (December 2026): Free Tier and Current Rates
Opens in a new window
ai.google.dev
Gemini Developer API pricing - Gemini API | Google AI Studio
Opens in a new window
meshy.ai
Poly Pizza Alternatives: Free Low Poly 3D Models (2026) - Meshy
Opens in a new window
getcarve.app
Pizza – Free CC0 3D Model (GLB) - Carve
Opens in a new window
quaternius.com
Quaternius • Free Game Assets
Opens in a new window
poly.pizza
Poly Pizza: Free 3D models for everyone
Opens in a new window
ambientcg.com
ambientCG - Free Textures, HDRIs and Models
Opens in a new window
ambientcg.com
Pizza 002 - ambientCG
Opens in a new window
triposr.org
Best Free Image-to-3D Model in 2026: TripoSR vs Hunyuan3D vs
Opens in a new window
trellis3d.co
Hunyuan3D AI Generator: Text & Image to 3D in 10s | Trellis 3D
Opens in a new window
meshy.ai
Meshy vs Hunyuan3D: Best AI 3D Model Generator in 2026
Opens in a new window
arxiv.org
A Visual Feedback Agent for Open-Vocabulary 3D Scene Generation
Opens in a new window
arxiv.org
Generating CAD Code with Vision-Language Models for 3D Designs
Opens in a new window
openreview.net
A Benchmark for LLM-based Text-to-Parametric CAD Generation
Opens in a new window
Sources browsed but not used
github.com
A curated list of awesome Indoor Scene Synthesis papers - GitHub
Opens in a new window
github.com
Awesome-3D-Scene-Generation - hzxie - GitHub
Opens in a new window
yueyang.ai
Holodeck: Language Guided Generation of 3D Embodied AI
Opens in a new window
arxiv.org
A Code-Centric Multi-Agent Framework for Image-to-3D Scene
Opens in a new window
github.com
xdlbw/Awesome-3D-Object-and-Scene-Generation - GitHub
Opens in a new window
arxiv.org
Infinite Photorealistic Worlds using Procedural Generation - arXiv
Opens in a new window
researchgate.net
(PDF) Infinite Photorealistic Worlds using Procedural Generation
Opens in a new window
arxiv.org
Infinite Photorealistic Worlds using Procedural Generation - arXiv
Opens in a new window
arxiv.org
Photorealistic Indoor Scenes using Procedural Generation - arXiv
Opens in a new window
arxiv.org
Open-Ended Photorealistic 3D Worlds Through Procedural Generation
Opens in a new window
aistudio.google.com
Rate limits - Gemini API | Google AI Studio
Opens in a new window
note.com
Can AI agents run for $0/month on Cloudflare's free tier? CPU 10ms
Opens in a new window
arxiv.org
[2505.06507] Text-to-CadQuery: Automating CAD Model Generation
Opens in a new window
arxiv.org
Text-to-CadQuery: A New Paradigm for CAD Generation with ... - arXiv
Opens in a new window
researchgate.net
(PDF) Text-to-CadQuery: A New Paradigm for CAD Generation with
Opens in a new window
scilit.com
Text-to-CadQuery: Automating CAD Model Generation From ... - Scilit
Opens in a new window
arxiv.org
ExpConCAD: Experience-Guided Text-to-CAD Generation ... - arXiv
Opens in a new window
arxiv.org
Text2CAD-Bench: A Benchmark for LLM-based Text-to-Parametric
Opens in a new window
arxiv.org
3D-GPT: Procedural 3D Modeling with Large Language Models - arXiv
Opens in a new window
chuny1.github.io
3D-GPT: 3D MODELING WITH LARGE LANGUAGE MODELS
Opens in a new window
semanticscholar.org
3D-GPT: Procedural 3D Modeling with Large Language Models
Opens in a new window
huggingface.co
Collections - Hugging Face
Opens in a new window
youtube.com
3D-GPT: Procedural 3D Modeling with Large Language Models
Opens in a new window
bohrium.com
Zishan Qin - Scholar - Bohrium
Opens in a new window
researchgate.net
SceneAssistant: A Visual Feedback Agent for Open-Vocabulary 3D
Opens in a new window
tldr.takara.ai
SceneAssistant: A Visual Feedback Agent for Open-Vocabulary 3D
Opens in a new window
youtube.com
Three.js Orthographic Camera - Interactive 3D Graphics - YouTube
Opens in a new window
poly.pizza
CC0 - Download free 3D models - Poly Pizza
Opens in a new window
cgtrader.com
Low-poly Pizza 3D Models – Free & Premium Downloads | CGTrader
Opens in a new window
poly.pizza
Large Building - Free 3D Model By Kenney - Poly Pizza
Opens in a new window
cc0-textures.com
Pizza 004 – Free CC0 PBR Texture | ambientCG
Opens in a new window
ambientcg.com
Category: Pizza | ambientCG
Opens in a new window
triposr.org
TripoSR AI Text to 3D Model Generator
Opens in a new window
tripo3d.ai
Tripo AI 3D model Generator | Text & Images to 3D in Seconds
Opens in a new window
trellis2.com
Hunyuan3D v3.1 Pro - TRELLIS 2 Image-to-3D Generator
Opens in a new window
Show thinking
Exploring Breakthroughs in Web Physics Simulations
I am embarking on a research journey to identify implementable breakthroughs for a free web application that translates natural English into interactive physics simulations and 3D animations. A critical constraint of this project is relying solely on free-tier AI models and client-side processing to ensure accessibility and zero cost for users.
Identifying Key Technical Challenges
To make this feasible, I need to bridge several major gaps. The biggest challenges involve accurately converting unstructured text descriptions into deterministic mathematical models, ensuring smaller AI models can reliably output strictly formatted code or structured data, and finding lightweight visual assets that work directly in the browser without heavy processing requirements.
Gathering Foundational Research and Constraints
My immediate plan is to gather foundational literature and current technical limits. I will be looking into recent advancements in AI-driven 3D scene generation, neuro-symbolic physics solvers, and techniques for forcing reliable outputs from small language models. Alongside this, I need to map out the exact late-2026 specifications for free-tier AI services and curate viable collections of open-source 3D assets.
arxiv.org
Holodeck 2.0: Vision‑Language‑Guided 3D World Generation with
arxiv.org
Holodeck 2.0: Vision‑Language‑Guided 3D World Generation with
github.com
A curated list of awesome Indoor Scene Synthesis papers - GitHub
github.com
Awesome-3D-Scene-Generation - hzxie - GitHub
layoutgpt.github.io
LayoutGPT
raw.githubusercontent.com
An LLM Agent for Synthesizing 3D Scenes as Blender Code - GitHub
arxiv.org
A Visual Feedback Agent for Open-Vocabulary 3D Scene Generation
yueyang.ai
Holodeck: Language Guided Generation of 3D Embodied AI
arxiv.org
A Code-Centric Multi-Agent Framework for Image-to-3D Scene
github.com
xdlbw/Awesome-3D-Object-and-Scene-Generation - GitHub
arxiv.org
Infinite Photorealistic Worlds using Procedural Generation - arXiv
arxiv.org
Infinigen-Sim: Procedural Generation of Articulated Simulation Assets
cvpr.thecvf.com
Infinite Photorealistic Worlds Using Procedural Generation
researchgate.net
(PDF) Infinite Photorealistic Worlds using Procedural Generation
arxiv.org
Infinite Photorealistic Worlds using Procedural Generation - arXiv
arxiv.org
Mind's Eye: Grounded Language Model Reasoning through ... - arXiv
arxiv.org
Photorealistic Indoor Scenes using Procedural Generation - arXiv
arxiv.org
Open-Ended Photorealistic 3D Worlds Through Procedural Generation
ijcai.org
Verifiable PDE Reasoning and Modeling with Neurosymbolics - IJCAI
quaternius.com
Quaternius • Free Game Assets
Emerging 3D Scene Generation Frameworks
Synthesizing recent academic developments reveals a strong trend toward combining vision-language models with procedural generation and iterative feedback loops. Frameworks like Holodeck 2.0 and SceneCraft leverage large reasoning models to decompose text into structured spatial constraints and executable code, using visual feedback to iteratively refine object placement and style. Meanwhile, systems like Infinigen-Sim demonstrate the power of fully procedural asset generation, allowing for precise parametric control over articulated parts and physical properties.
Gaps in Implementation and Physics Grounding
While high-level 3D scene synthesis pipelines are well-documented, there are significant information gaps regarding the practical deployment constraints for lightweight or free-tier applications. Specifically, I lack detailed metrics on constrained decoding for small local models, free-tier API limitations for structured JSON outputs, and the integration of neuro-symbolic physics word problem solvers for grounded simulations.
Next Steps for Technical Deep-Dive
To bridge these knowledge gaps, I am shifting focus toward gathering specific technical specifications and benchmarks. My upcoming actions will revolve around investigating free-tier API limits and structured output capabilities across cloud providers, evaluating constrained decoding libraries for small models, exploring local web-based inference options, and researching specialized frameworks for text-to-CAD and render-then-critique visual verification loops.
aistudio.google.com
Rate limits - Gemini API | Google AI Studio
activepieces.com
Gemini API Rate Limits: Free and Paid Tiers (2026) - Activepieces
flatkey.ai
Gemini API Pricing (December 2026): Free Tier and Current Rates
ai.google.dev
Gemini Developer API pricing - Gemini API | Google AI Studio
klymentiev.com
Gemini API Free Tier 2026: Gemini 4 Hydrogen Free, Limits, Models
kingy.ai
Gemini Decision: Price, Rate Limits and What It Can't Do - Kingy AI
geotoolbox.ai
Gemini API Pricing in 2026: Every Model, Tier, and Hidden Cost
imisofts.com
Cloudflare Workers AI Pricing: 10,000 Free Neurons a Day - imisofts
note.com
Can AI agents run for $0/month on Cloudflare's free tier? CPU 10ms
arxiv.org
Constrained Decoding Eliminates Structural Failures in Small LLMs
arxiv.org
[2505.06507] Text-to-CadQuery: Automating CAD Model Generation
arxiv.org
Text-to-CadQuery: A New Paradigm for CAD Generation with ... - arXiv
arxiv.org
Text-to-CadQuery: A New Paradigm for CAD Generation with ... - arXiv
arxiv.org
Corrective and Robust Multi-Agent Framework for Text-to-Parametric
researchgate.net
(PDF) Text-to-CadQuery: A New Paradigm for CAD Generation with
arxiv.org
Proactive Agents for Robust Text-to-CAD Generation - arXiv
scilit.com
Text-to-CadQuery: Automating CAD Model Generation From ... - Scilit
openreview.net
A Benchmark for LLM-based Text-to-Parametric CAD Generation
arxiv.org
ExpConCAD: Experience-Guided Text-to-CAD Generation ... - arXiv
arxiv.org
Text2CAD-Bench: A Benchmark for LLM-based Text-to-Parametric
arxiv.org
Mind's Eye: Grounded Language Model Reasoning through ... - arXiv
arxiv.org
3D-GPT: Procedural 3D Modeling with Large Language Models - arXiv
arxiv.org
3D-GPT: Procedural 3D Modeling with Large Language Models - arXiv
chuny1.github.io
3D-GPT: 3D MODELING WITH LARGE LANGUAGE MODELS
liner.com
3D-GPT: Procedural 3D Modeling with Large Language Models - Liner
semanticscholar.org
3D-GPT: Procedural 3D Modeling with Large Language Models
arxiv.org
Proc3D: Procedural 3D Generation and Parametric Editing of ... - arXiv
medium.com
Revolutionizing 3D Asset Modeling in the Metaverse Era with 3D-GPT
huggingface.co
Collections - Hugging Face
youtube.com
3D-GPT: Procedural 3D Modeling with Large Language Models
bohrium.com
Zishan Qin - Scholar - Bohrium
developers.cloudflare.com
JSON Mode · Cloudflare Workers AI docs
arxiv.org
A Visual Feedback Agent for Open-Vocabulary 3D Scene Generation
researchgate.net
SceneAssistant: A Visual Feedback Agent for Open-Vocabulary 3D
tldr.takara.ai
SceneAssistant: A Visual Feedback Agent for Open-Vocabulary 3D
arxiv.org
Generating CAD Code with Vision-Language Models for 3D Designs
youtube.com
Three.js Orthographic Camera - Interactive 3D Graphics - YouTube
poly.pizza
Poly Pizza: Free 3D models for everyone
meshy.ai
Poly Pizza Alternatives: Free Low Poly 3D Models (2026) - Meshy
poly.pizza
CC0 - Download free 3D models - Poly Pizza
cgtrader.com
Low-poly Pizza 3D Models – Free & Premium Downloads | CGTrader
getcarve.app
Pizza – Free CC0 3D Model (GLB) - Carve
poly.pizza
Large Building - Free 3D Model By Kenney - Poly Pizza
cc0-textures.com
Pizza 004 – Free CC0 PBR Texture | ambientCG
ambientcg.com
ambientCG - Free Textures, HDRIs and Models
ambientcg.com
Pizza 002 - ambientCG
ambientcg.com
Category: Pizza | ambientCG
triposr.org
Best Free Image-to-3D Model in 2026: TripoSR vs Hunyuan3D vs
trellis3d.co
Hunyuan3D AI Generator: Text & Image to 3D in 10s | Trellis 3D
triposr.org
TripoSR AI Text to 3D Model Generator
meshy.ai
Meshy vs Hunyuan3D: Best AI 3D Model Generator in 2026
tripo3d.ai
Tripo AI 3D model Generator | Text & Images to 3D in Seconds
trellis2.com
Hunyuan3D v3.1 Pro - TRELLIS 2 Image-to-3D Generator
buttondown.com
WebGPU & On-Device AI in 2026: Running LLMs and Transformers
community.openai.com
Transformers.js + WebGPU: Run a local LLM in your browser
Evaluating Free 3D Assets and Client-Side AI
I have identified viable zero-cost avenues for visual assets and browser-based intelligence. Platforms like Poly Pizza and Kenney offer extensive, public-domain 3D models in web-friendly formats, removing licensing hurdles. Additionally, recent advancements in WebGPU and local inference libraries now allow quantized language models and embeddings to run directly on client hardware, ensuring complete privacy and zero server expenses.
Weighing Open-Source 3D Generation Trade-offs
When considering on-demand 3D generation, I am navigating significant trade-offs between hardware demands, speed, and licensing. While options like Hunyuan3D deliver superior PBR texturing, they come with restrictive geographic licensing and heavy GPU requirements. Conversely, lightweight open-source alternatives like TripoSR offer unrestricted licenses and rapid reconstruction on modest setups, making them more practical for a broadly accessible pipeline despite simpler mesh outputs.
Investigating Visual Feedback Loops for Scene Generation
To improve the reliability of automated 3D layout creation, I am next examining recent research on visual feedback agents for open-vocabulary scene generation. I want to extract concrete implementations of render-then-critique loops, evaluate their success metrics, and understand common spatial failure modes to inform my web simulation architecture.
Synthesizing Findings into a Concrete Plan
I have gathered a wealth of insights concerning advanced 3D scene generation frameworks, procedural assets, neuro-symbolic physics modeling, and the current landscape of free-tier AI models. While the theoretical architectures are solid, translating these concepts into a actionable application requires consolidating late-2026 API limitations, open-source asset repositories, and client-side processing techniques into a cohesive strategy.
Finalizing the Research Phase
With the investigative phase concluded and the information space thoroughly mapped, I am transitioning to the synthesis stage. I have amassed enough technical citations, repository details, and implementation facts to resolve the primary gaps surrounding zero-cost, browser-based physics simulations.
Generating the Actionable Blueprint
My next action is to consolidate all accumulated findings into a technically rigorous and deeply grounded final report. This documentation will detail the core methodologies, integrate current API constraints, and establish a prioritized top-10 implementation roadmap for building the application.
The initial research returned a massive amount of information. I'm now deeply analyzing and organizing all of it to make sure the report flows well and hits every key point. Because this is a thorough deep dive, putting the final report together can take up to 30 minutes.
Now comes the heavy lifting! I’m synthesizing everything into a comprehensive report, cross-checking the details, and polishing it up. Crafting a thorough piece of work like this can take several minutes, so feel free to step away while I finish up.