# Architecture and Research Report for Arbitrary A-Level Mechanics Visualization in SUVAT

Building a "draw anything" pipeline for SUVAT requires shifting from a flat JSON recipe tied to fixed engines toward a neuro-symbolic three-stage architecture: an LLM translates free-text, image, or voice questions into a typed, multi-phase Scene Intermediate Representation (IR); a deterministic piecewise analytical engine solves the kinematics and dynamics across linked phases; and a declarative constraint-based renderer (inspired by Penrose and Bluefish) lays out sprites, frames, vectors, and non-overlapping labels on your existing 2D canvas and three.js stages
. Published evidence strongly favours this separation: LLMs remain error-prone on multi-step physics calculations, sign errors, and numerical drift, yet perform substantially better when grounded with one or more similar worked problems in the prompt and paired with deterministic solvers and iterative error-checking
.   

For your zero-cost, under-18 UK audience constraint, the late-2026 free-tier landscape sets three hard boundaries. First, Hugging Face Inference Providers no longer offers free inference credits for free accounts as of October–November 2026, leaving Cloudflare Workers AI (10,000 free Neurons/day) and rate-limited Google Gemini Developer API free tiers (with a December 2026 third-party summary reporting 5 RPM for Gemini 3.8 Flash and 15 RPM for Flash-Lite) for zero-cost server inference
. Second, free-tier Gemini API prompts may be used by Google to improve its products, which creates a UK GDPR and ICO Children's Code compliance risk if student photos, names, or personal text pass through unstripped
. Third, modern SVG foundation models (StarVector, OmniSVG, LLM4SVG, Chat2SVG) and image-to-3D generators (such as Hunyuan3D 2.1 in Holodeck 2.0) require GPUs unavailable on free serverless APIs; unseen objects should therefore be resolved via CC0/MIT/ISC curated icon libraries, procedural parametric canvas generators, and offline batch-precomputed SVGs sanitized with DOMPurify
.   

Several items requested in the brief lack strong primary evidence in the retrieved literature—notably empirical UK A-level mechanics semantic-parsing benchmarks covering nested moving frames, quantitative 2D camera-framing rules for extreme scale ratios (such as a 2 m person on a 500 m cliff), Algodoo and AI-tutor internal architectures, Sketchfab CC0 asset metadata, and Chromebook WebGPU latency benchmarks for in-browser models. Each gap is flagged explicitly below so your build plan distinguishes verified findings from engineering judgment.

1. Understanding Mechanics Word Problems

Turning arbitrary mechanics prose into a checkable physics model is fundamentally a semantic parsing and problem-formulation task, not a problem-solving task. In PhysQA (a dataset of roughly 1,000 junior-high physics word problems), Ding and Cen found that zero-shot GPT-3.5 achieved only 49.3% total accuracy (50.7% on kinematics, 45.9% on mechanics), and supplying textbook paragraphs as context produced no aggregate gain (49.3%)
. By contrast, supplying just one retrieved similar problem jumped accuracy to 73.2% (75.9% kinematics, 64.0% mechanics; a 23.9 percentage-point gain), with three similar problems scoring 71.9%
. For SUVAT, the operational implication is immediate: replacing static system-prompt rules with few-shot retrieval over your 75 existing hand-built past-paper scenarios (paired with their validated IR outputs) is the highest-leverage parsing upgrade available.   

Model capability gaps also matter when pairing Workers AI with Gemini Flash. Evaluation on PhysicsQA found accuracy gaps of 12.16 percentage points between GPT-4o and Llama-3-70B, and 13.24 percentage points between GPT-4o and Gemma-2-27B, confirming that smaller open-weight models struggle more with complex physical calculations and multi-step relations
. Because SUVAT enforces the hard rule that only the engine calculates, the LLM must never be asked to compute derived velocities, landing times, or frame-transformed totals. Instead, it should emit raw declared quantities, explicit reference-frame relationships, and symbolic phase triggers—mirroring MechAgents (Ni & Buehler, MIT, Extreme Mechanics Letters 2024, arxiv:2311.08166), where specialized LLM roles formulate domain geometry, boundary conditions, and code while a deterministic solver (FEniCS in their case) performs every calculation and feeds back critique
.   

Approach	Key Mechanism	Primary Source / Evidence	Implication for SUVAT
Few-shot retrieval of similar problems	Retrieve 1–3 closest worked examples and their target IR	

PhysQA: 49.3% zero-shot to 73.2% with 1 similar problem (+23.9 pp)

	Retrieve nearest scenarios from your 75 past-paper recipes/IRs before calling the LLM
Multi-agent / role-split formulation	Separate planner, formulator, critic, and deterministic executor	

MechAgents: multi-agent division of labor outperforms 2-agent self-correction

	Split into cheap Parser → deterministic Validator → Repair call (only on validation error)
Error-localized refinement	Deterministic check pinpoints the first invalid step before retry	

PhysicsQA Scorecomp
; CEUR-WS Vol-4279 Paper-162 hybrid loop (up to 6 revisions)

	Feed exact validator errors (e.g. "missing frame parent for ball") back to the LLM
Structured scene-graph + constraint solver	LLM extracts scene graph; PSLG solver enforces geometry	

PhyDrawGen outlines this pipeline in its table of contents

	

Useful conceptual blueprint, though detailed schema/benchmark results were unavailable in retrieved text

Symbolic tool cross-checking	Pair LLM with deterministic algebra/unit checks	

Noted for sign errors (+ΔU vs -ΔU) and hallucinated constants

	Enforce dimensional analysis and sign checks in JS code after parsing
  

Where evidence is weak: No independent benchmark was found comparing constrained JSON-schema decoding versus free-form prompting specifically for A-level mechanics reference-frame extraction (for instance, distinguishing "thrown vertically upwards relative to the train" from "relative to the ground"). Similarly, no published dataset or accuracy figure was found for small fine-tuned browser-sized parsers (<3B params) on UK A-level mechanics questions. Treat constrained JSON decoding and a deterministic schema validator as essential software-engineering safeguards rather than empirically benchmarked accuracy guarantees.

Critical Ambiguities Your Parser Schema Must Capture

A flat recipe JSON fails on SUVAT's hardest scenarios because it omits who measures velocity and what triggers a phase change. Every parsed question should require explicit fields for four elements that LLMs otherwise conflate: observer frame (each velocity carries relativeTo: "world" | bodyId), initial attachment (whether a body starts free, resting on a surface, or attachedTo a moving carrier), event triggers (release, impact, maxHeight, springContact, collision, soundArrival), and requested unknowns (so the stage highlights the target quantity and suppresses spoilers until played). For "stone dropped down a well, splash heard 3 s later", the parser must emit two sequential coupled phases: downward free-fall of the stone until y == -d, followed by upward constant-speed propagation of a sound wave (v_sound ≈ 330–343 m/s, explicitly flagged as an assumed constant if omitted) until y == 0, with the unknown d and total-time constraint t_fall + t_sound = 3 s.

2. A General Scene Language for A-Level Mechanics

Designing an IR general enough for "anything in A-level mechanics" yet strict enough to validate is directly analogous to Penrose (Ye et al., CMU, SIGGRAPH 2020; MIT licence)
. Penrose separates every diagram into three composable files: a Domain schema (types, functions, and predicates), a Substance program (the specific objects and relationships in one problem), and a Style specification (mapping abstract objects to visual marks plus hard ensure and soft encourage constraints)
. Bluefish extends this idea by relaxing the component model into first-class persistent spatial and structural relations
.   

For SUVAT, your existing engine registry already functions as an implicit, overly narrow Domain. Generalizing it into a declarative Mechanics Scene IR (JSON validated strictly in ES modules) lets the same core engine compose novel combinations without writing a bespoke engine per past-paper question. Unlike Holodeck 2.0 (JSON layouts driving reference-image and 3D object generation)
 or PhysGen (ECCV 2024, sim.yaml driving Pymunk rigid-body video compositing)
, SUVAT's IR must preserve exact analytical parameters so the output agrees with A-level mark schemes rather than approximate pixel-space stepping.   

Core Primitives of the SUVAT Scene IR

A complete A-level mechanics IR covering SUVAT, projectiles, forces, moments, circular motion, energy/springs, and collisions requires seven typed collections:

Frames (frames[]): A tree rooted at "world" (inertial ground frame). Each moving frame specifies a parent ID and deterministic trajectory (e.g. car moving at constant vx = 20 m/s, train accelerating at a, or plane cruising at y = 500 m, vx = 80 m/s).

Bodies (bodies[]): Point particles or rigid bodies (with mass m, optional radius/length for moments and rolling, visual asset key/fallback tag, and initial state {x, y, vx, vy, θ, ω} always tagged with relativeTo frame ID).

Surfaces and Terrain (surfaces[]): Piecewise parametric segments—horizontal ground, cliff plateau plus drop, well shaft (y < 0), inclined plane at angle θ (smooth or rough with μ), ski ramp lip, or vertical wall.

Constraints, Joints, and Force Elements (links[]): inextensibleString (optionally routed over a pulley vertex), rigidRod / pivot (fixed or moving, for pendulums, cranes, and moments beams), spring (rest length l0, stiffness k, attach point), and rail / track.

Phases (phases[]): Ordered or branching kinematic/dynamic modes (constantAccel, projectile, circularArc, onIncline, attached, springContact, soundWave, stationary), each declaring active bodies, active links, governing model type, and a declarative exit condition (until).

Discrete Events (events[]): Zero-duration transitions fired at phase exits: detach(body, frame) (computing world-frame handoff velocity 
𝑣
world
=
𝑣
frame
+
𝑣
rel
v
world
	​

=v
frame
	​

+v
rel
	​

 inside the engine), elasticCollision / inelasticCollision (coefficient of restitution e), bounce, impulse, or emitSignal (for sound delay).

Annotations and Query (ask, labels[]): Identifies requested unknowns (range, landing point relative to train, splash depth, tension, max height) and given quantities, driving visual highlighting and a spoiler-free initial state.

Mapping Hard Scenarios Into One Composable IR
User Scenario	Frames & Bodies	Surfaces & Links	Composed Phase Chain & Events
Ball thrown from car window at 20 m/s	world → car (vx = 20); ball (relativeTo: "car")	Flat ground y = 0	Phase 1: attached → Event detach (v_world = v_car + v_throw) → Phase 2: projectile until y = 0
Crane swings car off cliff, releases at top	world; car (mass m), boom pivot on cliff edge	Cliff plateau + drop; rigidRod radius r	Phase 1: circularArc until θ = top → Event detach (v_world tangent) → Phase 2: projectile until y = 0
Stone dropped down well, splash heard 3 s later	world; stone, splashSound	Ground y = 0, vertical well shaft to -d	Phase 1: constantAccel (-g) until y = -d → Event emitSignal → Phase 2: soundWave (+c) until y = 0; solver enforces t1 + t2 = 3
Man on moving train throws ball straight up	world → train (vx = u); ball (vx = 0, vy = v0 rel. to train)	Train floor / ground	Event detach keeps v_world.x = u → Phase 2: projectile until y = y_hand; camera switch to train frame shows vertical line
Parcel dropped from plane (80 m/s, 500 m)	world → plane (vx = 80, y = 500); parcel (v_rel = 0)	Ground y = 0	Event detach → Phase 2: projectile until y = 0
Skier leaves 20° ramp, lands on 30° slope	world; skier	ramp (20°) + landingSlope (30° down from lip)	Phase 1: projectile (θ = +20°) until intersection y_proj(x) == y_slope(x)
Two trains approach on one track	world; trainA (vx = +uA), trainB (vx = -uB)	Single horizontal track	Phase 1: constantAccel for both until x_A == x_B (or braking stop)
Block slides down rough ramp into spring	world; block (m)	Rough incline (μ) + flat ground + spring (k, l0)	Phase 1: onIncline until y = 0 → Phase 2: constantAccel until springContact → Phase 3: springContact (SHM / energy)
Pendulum bob released, hits second bob	world; bobA, bobB	Two rigidRod / inextensibleString links from ceiling pivots	Phase 1: circularArc for bobA until distance == 0 → Event collision(e) → Phase 2: coupled circularArc for both
Analytical Phase Solver vs. Browser Physics Engines

While Rapier (Rust/WASM+SIMD, free and open-source)
 substantially outperforms pure-JavaScript engines such as Planck.js, Matter.js, and nape-js in step-time benchmarks because it runs compiled code
, iterative impulse solvers introduce small positional drift, timestep-dependent restitution errors, and approximate energy loss on rough inclines and springs—risking disagreement with analytical mark schemes. Keep your piecewise exact analytical solver as the primary engine (solving closed-form quadratic/SHM/circular equations at each phase boundary and coupled constraints like well depth via root-finding), reserving Rapier or Planck.js strictly as an optional visual fallback for multi-body chaotic scenes outside the core syllabus.   

3. Drawing Objects Never Seen Before

Your current fallback ladder (curated icon set → LLM-drawn SVG sanitized and cached → labelled rounded shape) is well aligned with 2024–2026 vector-generation research under free-only, school-safe, consistent-style constraints.

Option	Representative Tools / Libraries	Licence	Style Consistency	Safety / Moderation	Runtime Cost (Free Only)	Fit for SUVAT
Curated 2D icon / vector packs	

Kenney Game Icons
, Fluent Emoji (1,594 emojis)
, Phosphor, Lucide, IconPark, Game-icons.net

	

CC0 (Kenney), MIT (Fluent, Phosphor), ISC (Lucide), Apache-2.0 (IconPark), CC BY 3.0 (Game-icons)

	

High within a family; mixed across packs

	Very high (static pre-vetted assets)	$0 (static bundle/CDN)	Primary tier for common props and vehicles
CC BY-SA icon collections	

Iconify sets carrying CC BY-SA 4.0 (collections metadata)

	

CC BY-SA 4.0 (attribution + share-alike)

	Good	High	$0	Secondary (verify share-alike obligations before shipping)
Parametric / procedural canvas figures	First-party JS generators (drawVehicle, drawPerson, drawSpring, drawBeam)	First-party	Strongest match with your 80 hand-drawn figures	Very high (code-only)	$0	Best long-term fix for entities needing rotation, joints, or poses
LLM-written SVG (live API)	Gemini 3.8 Flash / Flash-Lite or Gemma 4 26B generating basic geometric primitives	App-owned output (verify API terms)	Medium (prompt style sheet helps; needs QC)	

Requires strict DOMPurify SVG allowlist

	$0 within free quotas	Fallback + cache (generate once, store normalized SVG)
Dedicated SVG foundation models	

StarVector-1B/8B (CVPR 2025, arxiv:2312.11556)
; LLM4SVG (CVPR 2025)
; OmniSVG (NeurIPS 2025, arxiv:2504.06263)
; Chat2SVG
; SVGDreamer++ (T-PAMI 2025)

	

StarVector: Apache-2.0
; SVGDreamer++: MIT
; LLM4SVG/OmniSVG: verify repo

	

High on icons/diagrams (StarVector-8B: 0.984 DinoScore on SVG-Icons, 0.959 on SVG-Diagrams)

	Pre-vetted if run offline	

Not viable live on free tier (needs GPU; HF free credits ended
)

	Offline / batch precomputation only
Text-to-image → vectorise	

Raster image generator + VTracer, Potrace, or AutoTrace

	Vectorisers open-source (verify per tool)	

Good for flat silhouettes (VTracer: 0.954 SVG-Stack, 0.981 SVG-Emoji)

	High after SVG sanitization	

Image APIs (e.g. Gemini Nano Banana 3) not supported on free tier

	Offline-only if paired with CC0/local raster images
Free 3D asset libraries / text-to-3D (three.js)	

Quaternius (low-poly)
, Poly Haven (PBR/HDRIs/models)
, Objaverse-XL (71K deduplicated CC-BY 4.0 objects)

	

CC0 (Quaternius, Poly Haven)
; CC-BY 4.0 (Objaverse subset)

	High within Quaternius low-poly pack; Poly Haven is hyperreal (style clash)	Pre-vetted static GLB/GLTF	

$0 (static host); live text-to-3D (e.g. Hunyuan3D 2.1 in Holodeck 2.0
) needs GPU

	Best for three.js: Quaternius low-poly CC0 pack; Sketchfab CC0 metadata was not verified in retrieved sources
  

Two research caveats are decisive here. First, the StarVector authors explicitly note that their models "will not work for natural images or illustrations"—they are trained specifically for icons, logotypes, technical diagrams, graphs, and charts
. Second, hybrid diffusion-guided methods such as Chat2SVG and SVGDreamer++ improve path regularity
 but rely on GPU-heavy optimization unavailable on free serverless APIs. For live student queries, the practical zero-cost chain is: existing 80 hand-drawn figures → procedural parametric template → bundled CC0/MIT/ISC icon pack → moderated SVG cache → optional single LLM geometric-primitive SVG generation sanitized with DOMPurify
 → immediate labelled rounded shape anchored at the true contact point.   

For an under-18 school audience, never promote an unmoderated student-triggered SVG straight into a shared global cache, because prompt injection or inappropriate wording could affect subsequent users. Hash the normalized noun/label, run DOMPurify
 plus a strict geometric element/attribute allowlist (rejecting <script>, <foreignObject>, <image>, event handlers, and external URLs), and require a safety review or batch vetting before promoting a generated asset from a local session to the global library.   

4. Layout, Scale Handling, and Staging

A mechanically exact animation still fails pedagogically if projectiles vanish into single pixels or force arrows collide. Drawing on visual-cognition principles reviewed for diagramming languages (arxiv:2412.03310), strong physics diagrams apply Gestalt principles—Proximity, Figure-Ground, Continuity (smooth trajectory arcs), and Common Fate (objects moving inside a shared frame move visually as a unit)—while avoiding spatial Stroop conflicts, where arrow geometry contradicts text labels
. Your existing rule (colour = quantity, dash = direction) aligns directly with pre-attentive encoding to reduce extraneous cognitive load
.   

Extreme Scale Ratios (e.g. 2 m Person on a 500 m Cliff)

Evidence gap: No primary benchmark in the retrieved sources evaluates scale-compression rules specifically for secondary-school mechanics animations. Three engineering safeguards keep scenes both legible and honest without falsifying calculations. First, compute every trajectory, intersection, and contact point in true metres inside the engine, enforcing a minimum visual sprite height in screen pixels anchored precisely at the body's physical contact point (foot, wheel base, or centre of mass, marked by a dot when enlarged). Second, whenever a sprite is rendered larger than true scale, show a subtle "not to scale (icon)" badge or zoom inset around the launch/impact point so students never mistake an enlarged car roof for the release height h = 500 m. Third, use two-pass camera framing: fit the viewport to the full analytical trajectory plus margins for ≥13 px labels, and for extreme aspect ratios (such as a narrow deep well d = 45 m or a 500 m vertical plane drop) widen shafts horizontally as a cutaway (keeping vertical metre ticks exact) or offer a follow-camera with a mini-map inset.

Showing Moving Reference Frames

The "man on a moving train throws a ball straight up" and "ball thrown from a car moving at 20 m/s" questions expose the core conceptual hurdle of relative motion. Drive a single Frame Toggle (View from: Ground | Car / Train) straight from the Scene IR's frames[] tree. In the Ground frame, render the world-frame parabola plus a faint dashed Common Fate vertical alignment line tracking above the carrier's current x(t) position, showing that the ball stays above the thrower's hand. In the Carrier frame, subtract the carrier's position vector from every body and scroll the ground backdrop backward at -v_frame(t); the ball's path collapses to a straight vertical line, letting students compare both observers directly.

Non-Colliding Labels and Vector Placement

Cartographic Point-Feature Label Placement (PFLP) algorithms address SUVAT's exact challenge of keeping ≥13 px text, force vectors, and dimensions legible (research overview; Graph Drawing handbook)
. Because a mechanics frame typically holds only 6–20 labels, a fast two-stage solver suffices:   

Priority Greedy pass (Christensen et al., 1995
): Rank labels by importance (ask target > given dimensions > vector labels > secondary annotations) and score candidate radial boxes (plus perpendicular vector offsets) against placed labels, sprites, and shafts
.   

Simulated annealing or force-directed polish (only if overlaps remain)
: Apply a short repulsion-vector loop nudging overlapping labels apart
, or lightweight simulated annealing accepting worse moves with probability 
exp
⁡
(
−
Δ
𝐸
/
𝑇
)
exp(−ΔE/T) as temperature 
𝑇
T cools
. Solve offsets once per camera zoom or keyframe rather than every animation frame so text stays visually stable at 60 fps, adding a thin 1 px leader line and subtle backdrop halo when a label is pushed outward.   

5. Verification Loops and Automated Correctness

When an LLM participates in scene construction, visual plausibility does not guarantee physical correctness. Render-in-the-Loop shows the benefit of feeding rendered intermediate canvases back into an MLLM rather than generating SVG code blindly, tracking pixel delta 
Δ
(
𝐼
𝑡
−
1
,
𝐼
^
𝑡
)
Δ(I
t−1
	​

,
I
^
t
	​

) across drawing steps
. Similarly, CEUR-WS Vol-4279 Paper-162 combines explicit diagram mapping, deterministic difference detection, and targeted feedback over up to six revision rounds
. However, a key caveat applies to all VLM screenshot critics: as documented in security and architecture reviews of vision-language models, VLMs produce approximate coordinates, approximate counts, and hallucinations on small or rotated images—and any text rendered inside a screenshot enters the same token stream as instructions, requiring allowlists and code-level verification
.   

Verification Layer	What It Checks	Where It Runs	Cost / Speed	Reliability
1. JSON Schema & Type Validator	Acyclic frame tree, known phase types, unit consistency, non-negative mass/stiffness, valid relativeTo refs	Browser & Worker (pure JS)	$0	Deterministic
2. Physics Invariant Checker	Energy conservation (conservative phases), momentum conservation at collisions, real t > 0 roots, finite bounding box, target unknown computed	Browser (pure JS, inside engine)	$0	Deterministic
3. Render & Layout Audit	Label bounding-box overlaps, text <13 px violations, clipped sprites, NaN canvas coordinates	Browser / headless Playwright in CI	$0	Deterministic
4. VLM Screenshot Critic (offline / advisory)	Semantic alignment against question prose ("is the stone falling down a well?", "does the skier hit a downward 30° slope?")	Offline CI / build-time or rare "Report wrong drawing" trigger	Consumes free-tier RPM	

Advisory only (coordinate hallucination risk
)

5. Automated Regression Suite	Extend your 75 past-paper scenarios and ~7,000 tests with golden IR fixtures and mark-scheme tolerances	Local / CI	$0	Deterministic
  

Do not run a live VLM screenshot loop on every student query: it consumes scarce free-tier RPM quotas, adds latency, and risks overwriting a correct deterministic layout based on VLM spatial hallucination
. Run Layers 1–3 synchronously on every query (allowing at most one targeted Worker repair call carrying the exact Layer 1–2 error message), and keep the VLM critic strictly for offline QA sweeps. PhyDrawGen outlines a similar three-part evaluation split in its table of contents—Hough-CSR, VCSR, LblCSR, and Blind judge
—though its exact metric definitions were unavailable in the retrieved text
.   

6. System Architecture, Free-Tier Quotas, and Privacy Compliance

Free LLM hosting tightened materially during 2026. Plan SUVAT's live runtime around verified late-2026 limits rather than older blog figures:

Provider / Runtime	Free-Tier Allowance (Late 2026)	Key Models Available Free	Hard Operational Limits & Gotchas	Privacy / UK Under-18 Impact

Google Gemini Developer API

	

Free tier on select models; exact active limits shown per project in AI Studio (public static table removed)

	

Gemini 4 Hydrogen, Gemini 3.8 Flash, Gemini 3.5 Flash-Lite, Gemini 3.1 Flash-Lite

	

A December 2026 third-party summary (Activepieces) reports 5 RPM (3.8 Flash) and 15 RPM (Flash-Lite)
. Earlier April 2026 published figures (SessionWatcher) recorded 250 RPD (2.5 Flash) / 1,000 RPD (2.5 Flash-Lite)
. RPD resets midnight Pacific Time
. Some countries return 400 FAILED_PRECONDITION
.

	

Critical risk: Free-tier prompts may be used by Google to improve products
. Paid billing prevents training use
.

Cloudflare Workers AI

	

10,000 Neurons/day free

	

Catalog varies; a June 2026 directory lists Gemma 4 26B (MoE, ~4B active params) for Workers AI's free quota
 (check live catalog before pinning)

	

Cloudflare retired older models on November 20, 2026 (HTTP 410 Gone, error code 5028)
. Paid plan minimum is $5/mo + $0.011 per 1,000 Neurons
.

	Edge-native with your existing Worker; verify current CF data-retention settings.

Hugging Face Inference Providers

	

No free tier (free monthly credits ended October–November 2026; HTTP 402 without paid credits or $9/mo PRO)

	

None free via router API

	

ZeroGPU still offers 5 min/day (RTX Pro 6000 Blackwell) on up to 2 Gradio Spaces for verified accounts >30 days old
 — offline experiments only.

	

Router forwards to third-party sub-processors, each with its own GDPR terms
.

In-Browser (WebLLM / transformers.js)

	Unlimited ($0 server cost)	

Small quantized models (e.g. Llama 3.2 1B via WebGPU)

	Large initial download; no independent school-Chromebook performance benchmark was retrieved.	Strongest privacy: zero data leaves device. Optional opt-in fallback only.
  

UK Children's Code (ICO Age Appropriate Design Code): A-level students (ages 16–18) fall under the UK statutory definition of a child (under 18) in section 123 of the DPA 2018
. While purely free, non-remunerated services may fall outside the narrow Information Society Service (ISS) definition
, UK schools using edtech remain bound by UK GDPR and expect alignment with the Code's 15 standards: best interests of the child, data minimisation, high privacy by default, child-friendly transparency, geolocation/profiling off by default, and third-party vendor due diligence
. Because Gemini's free tier may use prompts to improve Google products
, SUVAT should maintain zero accounts/cookies/tracking, crop photographed questions tightly to text/diagrams with an explicit student warning to exclude faces or names, strip personal identifiers in the Worker before forwarding text, and publish a concise plain-English privacy notice written for 16–18-year-olds.   

Component-by-Component Architecture
Component	Runs Where	Primary Tech	Free Alternative / Fallback
Question input (text / voice / photo)	Browser	HTML form, Web Speech API / camera crop UI	Text-only fallback
Few-shot retriever (top-3 similar problems)	Browser or Worker	Lightweight TF-IDF / BM25 index over 75+ past-paper templates	Keyword tag matcher
Semantic Parser (Question → Scene IR JSON)	Cloudflare Worker	

Gemini 3.1/3.5 Flash-Lite (higher free RPM) with retrieved examples; escalate to 3.8 Flash on complex/image questions

	

Workers AI (current Gemma/open model within 10k Neurons/day)

Schema & Physics Validator + Repair	Browser (pure ES module)	Strict JSON validator + dimensional/sign checks	1× targeted Worker repair call carrying exact error message
Piecewise Analytical Physics Engine	Browser (pure ES module)	Closed-form phase solvers (constantAccel, projectile, circularArc, onIncline, springContact, soundWave) + coupled event solver	

Optional Rapier WASM fallback only for non-syllabus multi-body piles

Asset Resolver (figures, icons, SVGs)	Browser + Static CDN / KV	

80 hand-drawn figures → procedural JS templates → Kenney/Phosphor/Lucide/Fluent icons → cached sanitized SVGs (DOMPurify)

	Labelled rounded box with true physics contact dot
Scene Layout, Framing & Label Solver	Browser (pure ES module)	

True-scale world coordinates + two-pass camera + PFLP Greedy/force-directed labeler

	Fixed leader-line stack on narrow viewports
Renderer (2D + 3D)	Browser	

Existing 2D Canvas stage + three.js with Quaternius CC0 low-poly models

	2D canvas default on low-GPU devices
Offline Batch Precomputation	Dev machine / CI (build-time)	

Gemini Batch API (separate enqueued-token limits: 3M for 3.8 Flash, 10M for Flash-Lite
) to pre-parse public past papers and generate/vet SVG nouns

	

Local StarVector-1B/8B
 or VTracer
 if GPU available

  

Bulk offline precomputation via the Batch API can permanently compile public past-paper questions into verified Scene IR fixtures, pre-generate and vet a 300–500 noun SVG pack, and expand your few-shot retrieval index. What it cannot cover is a student inventing a novel combination live or photographing a teacher's handwritten worksheet—which is precisely what the generalized Scene IR, piecewise engine, and retrieval-augmented parser handle.

7. Prioritised Build Plan and Comparison With Existing Tools

Mainstream free physics tools avoid arbitrary free-text parsing altogether. PhET (University of Colorado Boulder, 175 interactive simulations across 133 languages) achieves exceptional pedagogical clarity by hand-building dedicated, research-tested parameterized simulations
—analogous to your 75 past-paper scenarios. Desmos separates a declarative math engine from 2D/3D canvas rendering
. GeoGebra builds interactive mechanics applets (projectiles, circular/elliptical orbits, rolling, elastic/inelastic collisions) via a constraint-based geometric construction graph
. Primary architectural documentation for Algodoo and commercial AI tutors that draw arbitrary mechanics animations was not present in the retrieved sources, so no implementation claims are made for them here. SUVAT's differentiator is combining PhET-style clarity with automated composition into a deterministic, GeoGebra-like graph of physics phases.   

Priority	Milestone	Concrete Scope & Example Unlocked	Main Failure Mode & Mitigation
P0 (Biggest Gain)	Scene IR v1 + Piecewise Phase Engine + Frame Tree	Replace fixed engine selection with composable frames[], phases[], events[], and detach(body, frame). Unlocks: car window throw, moving train throw, plane parcel drop, crane release at top, skier ramp-to-slope, and well sound delay.	Wrong velocity handoff between frames. Mitigate with mandatory relativeTo field + unit tests verifying 
𝑣
world
=
𝑣
frame
+
𝑣
rel
v
world
	​

=v
frame
	​

+v
rel
	​

 and exact mark-scheme matches across all 75 existing scenarios.
P1	Retrieval-Augmented Parser + Deterministic Validator/Repair	

Index your 75 existing scenarios as few-shot retrieval examples (informed by PhysQA's +23.9 pp gain
). Switch Worker to schema-validated IR output with 1× error-localized repair loop; guard model IDs against Workers AI deprecations
.

	5 RPM Gemini saturation during classroom spikes. Route simple queries to Workers AI, cache normalized prompt hashes, and fall back gracefully to manual parameter sliders.
P2	Frame-Toggle Camera + Scale Indicator + PFLP Labeler	

Add View from: Ground / Carrier toggle (dashed Common Fate guide
), not to scale (icon) badge when enlarged, and Greedy + force-directed label placement keeping all text ≥13 px
.

	Labels jumping during animation. Solve offsets on keyframes/zoom events with smooth damping; add 1 px leader lines.
P3	Curated CC0/MIT Assets + Procedural Props + DOMPurify SVG Cache	

Bundle Kenney (CC0)
, Phosphor/Lucide (MIT/ISC)
, and Quaternius low-poly CC0 GLBs
. Add procedural JS templates for vehicles/pendulums/beams/springs. Gate LLM SVG fallback behind DOMPurify
 and local-first caching before human review.

	Style mismatch or unsafe SVG injection. Prefer procedural templates and one icon family first; strip all non-shape SVG tags/attributes.
P4	Offline Batch QA & Past-Paper Expansion	

Use Gemini Batch API
 to pre-compile hundreds of public past papers and run headless Playwright screenshot sweeps with an offline VLM semantic critic.

	Silent regression on novel edge cases. Convert every confirmed failure into a permanent fixture in your ~7,000-test suite.
P5 (Optional)	Privacy-First Local Parser Experiment	

Benchmark transformers.js / WebLLM (1B–3B quantized model)
 opt-in for students on capable laptops wanting 100% offline parsing.

	Slow downloads / crashes on school Chromebooks. Keep strictly behind an opt-in toggle.
  

Shipping P0 and P1 first—before adopting SVG foundation models or expanding 3D assets—directly resolves both core weaknesses in your brief: the engine stops refusing novel multi-stage scenarios (because phases compose), and the parser stops confusing reference frames (because every velocity carries an explicit observer and retrieves analogous worked examples).

Sources used in the report
tools.next.gr
Using LLMs to Generate Physics Problems and Solutions | AI Tutorial
Opens in a new window
arxiv.org
Bluefish: Composing Diagrams with Declarative Relations - arXiv
Opens in a new window
github.com
GitHub - penrose/penrose: Create beautiful diagrams just by typing
Opens in a new window
arxiv.org
Using Large Language Model to Solve and Explain Physics Word
Opens in a new window
github.com
lamm-mit/MechAgents: Agent-based LLM modeling of mechanics
Opens in a new window
openreview.net
Improving Physics Reasoning in Large Language Models Using
Opens in a new window
safeguard.sh
Vision Language Models (VLMs) In Depth: Architecture to Security
Opens in a new window
activepieces.com
Gemini API Rate Limits: Free and Paid Tiers (2026) - Activepieces
Opens in a new window
imisofts.com
Cloudflare Workers AI Pricing: 10,000 Free Neurons a Day - imisofts
Opens in a new window
huggingface.co
Pricing and Billing - Hugging Face
Opens in a new window
klymentiev.com
Hugging Face Inference API Free Tier 2026: Gone, What It Costs Now
Opens in a new window
scriptrun.ai
Gemini API Rate Limits in 2026: Tiers, Resets and 429 Fixes
Opens in a new window
bilt.me
Google AI Studio pricing (2026): free limits & API rates - Bilt.me
Opens in a new window
ico.org.uk
Introduction to the Age appropriate design code | ICO
Opens in a new window
arxiv.org
Holodeck 2.0: Vision‑Language‑Guided 3D World Generation with
Opens in a new window
omnisvg.github.io
OmniSVG: A Unified Scalable Vector Graphics Generation Model
Opens in a new window
github.com
GitHub - joanrod/star-vector: StarVector is a foundation model for
Opens in a new window
etkot.fi
Licenses - Etkot
Opens in a new window
github.com
DOMPurify - a DOM-only, super-fast, uber-tolerant XSS sanitizer for
Opens in a new window
app.cinevva.com
Free Game Icons | Cinevva
Opens in a new window
researchgate.net
MechAgents: Large language model multi-agent collaborations can
Opens in a new window
arxiv.org
MechAgents: Large language model multi-agent collaborations can
Opens in a new window
arxiv.org
MechAgents: Large language model multi-agent collaborations can
Opens in a new window
ceur-ws.org
LLM-Assisted Semantic Assessment of Entity–Relationship
Opens in a new window
arxiv.org
PhyDrawGen: Physically Grounded Diagram Generation from ... - arXiv
Opens in a new window
penrose.cs.cmu.edu
from mathematical notation to beautiful diagrams - Penrose
Opens in a new window
penrose.cs.cmu.edu
From Mathematical Notation to Beautiful Diagrams - Penrose
Opens in a new window
penrose.cs.cmu.edu
From Mathematical Notation to Beautiful Diagrams ... - Penrose
Opens in a new window
github.com
PhysGen: Rigid-Body Physics-Grounded Image-to-Video ... - GitHub
Opens in a new window
github.com
physgen.md - Physics-Controllable-Generation-Handbook - GitHub
Opens in a new window
arxiv.org
PhysGen: Rigid-Body Physics-Grounded Image-to-Video Generation
Opens in a new window
rapier.rs
Rapier physics engine | Rapier
Opens in a new window
napejs.org
2D Physics Benchmarks — nape-js vs Matter.js vs Planck.js vs Rapier
Opens in a new window
microsoft.com
Fluent Emoji Gallery - تنزيل وتثبيت على Windows - Microsoft
Opens in a new window
github.com
icon-sets/collections.md at master - GitHub
Opens in a new window
arxiv.org
StarVector: Generating Scalable Vector Graphics Code from Images
Opens in a new window
arxiv.org
Generating Scalable Vector Graphics Code from Images and Text
Opens in a new window
github.com
ximinng/LLM4SVG: [CVPR 2025] Official implementation for ... - GitHub
Opens in a new window
arxiv.org
OmniSVG: A Unified Scalable Vector Graphics Generation Model
Opens in a new window
arxiv.org
Chat2SVG: Vector Graphics Generation with Large Language
Opens in a new window
github.com
ximinng/SVGDreamerV2: [T-PAMI 2025] Official ... - GitHub
Opens in a new window
starvector.github.io
StarVector
Opens in a new window
aistudio.google.com
Rate limits - Gemini API | Google AI Studio
Opens in a new window
quaternius.com
Quaternius • Free Game Assets
Opens in a new window
polyhaven.com
Poly Haven
Opens in a new window
objaverse.allenai.org
A Universe of 10M+ 3D Objects - Objaverse-XL
Opens in a new window
arxiv.org
Grounded Language Design for Lightweight Diagramming for ... - arXiv
Opens in a new window
researchgate.net
(PDF) Automatic 2D Label Placement - ResearchGate
Opens in a new window
en.wikipedia.org
Automatic label placement - Wikipedia
Opens in a new window
cs.brown.edu
Labeling Algorithms - Brown CS
Opens in a new window
eecs.harvard.edu
An Empirical Study of Algorithms for Point-Feature Label Placement
Opens in a new window
arxiv.org
Render-in-the-Loop: Vector Graphics Generation via Visual Self
Opens in a new window
sessionwatcher.com
Gemini Rate Limits Explained – RPM, RPD, TPM & Free vs Paid Tiers
Opens in a new window
cloudflare.com
Pricing - Cloudflare
Opens in a new window
developers.cloudflare.com
Planned model deprecations on Workers AI · Changelog
Opens in a new window
freeaiapi.org
Free Gemma 4 26B API (2026) — Providers & Limits
Opens in a new window
developersdigest.tech
Is Hugging Face Inference Providers free? - Developers Digest
Opens in a new window
ayautomate.com
Inference API: No Longer Free on Hugging Face (Nov 2026)
Opens in a new window
activepieces.com
Hugging Face Inference API Pricing: A 2026 Guide - Activepieces
Opens in a new window
youtube.com
I Replaced My AI Server With A Browser Tab (WebGPU 2026 Setup)
Opens in a new window
privacylaws.com
final-age-appropriate-design-code-of-practice.pdf
Opens in a new window
ico.org.uk
Age appropriate design: a code of practice for online services - ICO
Opens in a new window
sprintlaw.co.uk
Children's Code: Age-Appropriate Design for UK - Sprintlaw
Opens in a new window
trustarc.com
Complying with The UK Age-Appropriate Design Code: A Must for
Opens in a new window
phet.colorado.edu
PhET: Free online physics, chemistry, biology, earth science and
Opens in a new window
desmos.com
Desmos | Beautiful free math.
Opens in a new window
geogebra.org
Physics Simulations - GeoGebra
Opens in a new window
geogebra.org
GeoGebra - the world's favorite, free math tools used by over 100
Opens in a new window
Sources browsed but not used
semanticscholar.org
Using Large Language Model to Solve and Explain Physics Word
Opens in a new window
scitepress.org
Diagrams Using Advanced NLP and LLM - SciTePress
Opens in a new window
github.com
Awesome-3D-Scene-Generation - hzxie - GitHub
Opens in a new window
arxiv.org
Physics-guided Layout for Text-to-3D Compositional Scene ... - arXiv
Opens in a new window
arxiv.org
Instruction-Aligned and Reasoning-Driven Text-to-SVG Generation
Opens in a new window
polyhaven.com
License - Poly Haven
Opens in a new window
polyhaven.com
All Assets - Poly Haven
Opens in a new window
discuss.ai.google.dev
Limits of Free Tier (API vs AI studio) - Google AI Developers Forum
Opens in a new window
developersdigest.tech
Is the Gemini API free? Free tier limits and data terms (2026)
Opens in a new window
discuss.ai.google.dev
Limits of Free Tier (API vs AI studio) - #5 by chunduriv - Gemini API
Opens in a new window
ico.org.uk
Children's code guidance and resources | ICO
Opens in a new window
evalian.co.uk
The ICO's Age-Appropriate Design Code (Children's Code) - Evalian
Opens in a new window
childrenscommissioner.gov.uk
Protecting children's digital privacy with the Age Appropriate Design
Opens in a new window
youtube.com
Children's code explained - YouTube
Opens in a new window
researchgate.net
Chat2SVG: Vector Graphics Generation with Large Language
Opens in a new window
arxiv.org
Rendering-Aware Reinforcement Learning for Vector Graphics
Opens in a new window
arxiv.org
Instruction-Aligned and Reasoning-Driven Text-to-SVG Generation
Opens in a new window
github.com
pinn.md - Physics-Controllable-Generation-Handbook - GitHub
Opens in a new window
github.com
rigid-body-simulation · GitHub Topics
Opens in a new window
stevenlsw.github.io
PhysGen: Rigid-Body Physics-Grounded Image-to-Video Generation
Opens in a new window
github.com
PhysicsGen - GitHub
Opens in a new window
arxiv.org
PhysGen3D: Crafting a Miniature Interactive World from a Single
Opens in a new window
arxiv.org
Physically Grounded 3D Shape Generation for Industrial Design
Opens in a new window
researchgate.net
Diagram of the greedy simulated annealing algorithm - ResearchGate
Opens in a new window
pure.ul.ie
Simulated annealing as a pre-processing step for force-directed
Opens in a new window
metacto.com
Hugging Face Pricing 2026: Is It Free? Complete Cost Breakdown
Opens in a new window
huggingface.co
Pricing - Hugging Face
Opens in a new window
spheron.network
Hugging Face Inference Endpoints Pricing 2026: Cost vs Renting
Opens in a new window
huggingface.co
Inference Providers - Hugging Face
Opens in a new window
github.com
xhorizon: A python package for the explicit computation and ... - GitHub
Opens in a new window
arxiv.org
The Construction and Application of Penrose Diagrams, with ... - arXiv
Opens in a new window
github.com
white-hole-shadow - CosmoVlad - GitHub
Opens in a new window
arxiv.org
A Nearest-Neighbor Hard-Core Model on a Penrose Graph - arXiv
Opens in a new window
arxiv.org
Algorithms for the explicit computation of Penrose diagrams - arXiv
Opens in a new window
arxiv.org
Proof of the Penrose Conjecture for Maximally Parameterized Initial
Opens in a new window
arxiv.org
Penrose Tiled Low-Rank Compression and Section-Wise Q&A Fine
Opens in a new window
arxiv.org
The Construction and Application of Penrose Diagrams, with ... - arXiv
Opens in a new window
arxiv.org
Vectorizing Complex Diagrams in SVG with Vision-Language Models
Opens in a new window
autofigure.org
Vision-Language Model (VLM) Multimodal Architecture - AutoFigure
Opens in a new window
sketchvlm.github.io
SketchVLM
Opens in a new window
researchgate.net
Generating Scalable Vector Graphics Code from Images and Text
Opens in a new window
penrose.cs.cmu.edu
Penrose
Opens in a new window
github.com
Example diagrams - penrose - GitHub
Opens in a new window
github.com
GitHub - penrose/penrose at danmackinlay.name
Opens in a new window
penrose.cs.cmu.edu
Using Penrose
Opens in a new window
penrose.cs.cmu.edu
Announcing Penrose 3.0
Opens in a new window
github.com
penrose-diagrams · GitHub Topics
Opens in a new window
skyzhao1223.github.io
free assets with license details for creators - GitHub Pages
Opens in a new window
github.com
free-for-creators/README.zh-CN.md at main - GitHub
Opens in a new window
Show thinking
Scoping the Research Pillars
I am structuring my investigation into an A-level mechanics web application around several core foundational areas. Rather than looking at just physics simulations, I need to understand the entire pipeline: parsing physics word problems, translating concepts into visual scenes, rendering high-quality scalable graphics, ensuring visual layout quality, and navigating crucial regulatory standards for educational tools.
Balancing Technical and Practical Constraints
A significant challenge I need to resolve is how to build an advanced AI-driven tool while keeping operational costs low and complying with strict legal guidelines. I will be looking closely at the capabilities of client-side models alongside free tier API limits, all while ensuring the application meets strict data privacy codes designed to protect under-18 users in an educational setting.
Initiating Broad Discovery
My immediate next step is to cast a wide net acrossacademic literature, open-source repositories, and developer documentation. I am going to look into physics diagram generation techniques, domain-specific languages for scene layout, vector graphic generation models, physics engines, and the current landscape of free-tier AI hosting options to build a comprehensive knowledge base.
arxiv.org
Using Large Language Model to Solve and Explain Physics Word
semanticscholar.org
Using Large Language Model to Solve and Explain Physics Word
github.com
lamm-mit/MechAgents: Agent-based LLM modeling of mechanics
tools.next.gr
Using LLMs to Generate Physics Problems and Solutions | AI Tutorial
researchgate.net
MechAgents: Large language model multi-agent collaborations can
arxiv.org
MechAgents: Large language model multi-agent collaborations can
arxiv.org
MechAgents: Large language model multi-agent collaborations can
scitepress.org
Diagrams Using Advanced NLP and LLM - SciTePress
openreview.net
Improving Physics Reasoning in Large Language Models Using
ceur-ws.org
LLM-Assisted Semantic Assessment of Entity–Relationship
arxiv.org
Holodeck 2.0: Vision‑Language‑Guided 3D World Generation with
github.com
Awesome-3D-Scene-Generation - hzxie - GitHub
arxiv.org
Physics-guided Layout for Text-to-3D Compositional Scene ... - arXiv
omnisvg.github.io
OmniSVG: A Unified Scalable Vector Graphics Generation Model
arxiv.org
OmniSVG: A Unified Scalable Vector Graphics Generation Model
arxiv.org
Instruction-Aligned and Reasoning-Driven Text-to-SVG Generation
quaternius.com
Quaternius • Free Game Assets
polyhaven.com
Poly Haven
polyhaven.com
License - Poly Haven
polyhaven.com
All Assets - Poly Haven
Synthesizing AI Physics and Visual Frameworks
My initial exploration surfaced promising patterns for automating physics visualizations and word problem resolution. Frameworks like MechAgents highlight how multi-agent collaboration can dynamically translate mechanics problems into computational scripts with iterative error correction. Meanwhile, modern visual generation architectures like Holodeck 2.0 and OmniSVG demonstrate strong capabilities in mapping textual intent to structured 3D layouts and vector graphics via vision-language pipelines. Combining these approaches with openly licensed asset repositories such as Poly Haven and Quaternius provides a viable pathway for building high-fidelity, zero-cost scenes.
Resolving Gaps in Runtime Feasibility
While the theoretical foundations for automated parsing and scene generation are becoming clear, a significant gap remains regarding concrete deployment constraints. I still lack verified data on free-tier inference quotas, serverless compute limits, and the viability of client-side browser runtimes like WebGPU on constrained educational hardware such as Chromebooks. Without these baselines, it is impossible to select a sustainable engine or ensure automated verification loops stay within budget.
Refining Research Focus on Platform Limits
To bridge these gaps efficiently, I am adjusting my exploration strategy to focus tightly on smaller, more targeted batches of topics. Next, I will investigate current API free-tier limits, edge compute quotas, and in-browser physics and inference stacks to establish hard technical boundaries before returning to automated layout and compliance considerations.
aistudio.google.com
Rate limits - Gemini API | Google AI Studio
discuss.ai.google.dev
Limits of Free Tier (API vs AI studio) - Google AI Developers Forum
activepieces.com
Gemini API Rate Limits: Free and Paid Tiers (2026) - Activepieces
scriptrun.ai
Gemini API Rate Limits in 2026: Tiers, Resets and 429 Fixes
sessionwatcher.com
Gemini Rate Limits Explained – RPM, RPD, TPM & Free vs Paid Tiers
developersdigest.tech
Is the Gemini API free? Free tier limits and data terms (2026)
bilt.me
Google AI Studio pricing (2026): free limits & API rates - Bilt.me
discuss.ai.google.dev
Limits of Free Tier (API vs AI studio) - #5 by chunduriv - Gemini API
imisofts.com
Cloudflare Workers AI Pricing: 10,000 Free Neurons a Day - imisofts
cloudflare.com
Pricing - Cloudflare
spheron.network
Hugging Face Inference Endpoints Pricing 2026: Cost vs Renting
huggingface.co
Inference Providers - Hugging Face
youtube.com
I Replaced My AI Server With A Browser Tab (WebGPU 2026 Setup)
Identifying AI Model Privacy Risks
I uncovered exact details on current free-tier Gemini models, including the Flash and Hydrogen lines, and their rate limits. However, synthesizing this data revealed a critical compliance trap: prompts submitted via the free tier may be used to improve the provider's products. For an application targeting UK A-level students under 18, this presents a major hurdle regarding student data privacy regulations.
Bridging Technical Gaps
While I have a clearer picture of the AI API landscape, I still have significant gaps across the core building blocks of the application. I need to gather specifics on regulatory requirements for minors, client-side JavaScript physics engines for event-driven mechanics, vector graphic generation models alongside safe sanitization methods, and open-licensed 2D asset libraries for building scenes.
Expanding into Regulations and Tooling
My next step is to broaden my investigation into these missing technical and legal areas. I will examine the UK's Age Appropriate Design Code in the context of educational technology, evaluate modern web-based physics engines, assess SVG generation and security standards, catalogue open-source clipart libraries, and review the capabilities of existing interactive physics simulators and diagramming tools.
ico.org.uk
Introduction to the Age appropriate design code | ICO
ico.org.uk
Age appropriate design: a code of practice for online services - ICO
sprintlaw.co.uk
Children's Code: Age-Appropriate Design for UK - Sprintlaw
ico.org.uk
Children's code guidance and resources | ICO
privacylaws.com
final-age-appropriate-design-code-of-practice.pdf
trustarc.com
Complying with The UK Age-Appropriate Design Code: A Must for
evalian.co.uk
The ICO's Age-Appropriate Design Code (Children's Code) - Evalian
childrenscommissioner.gov.uk
Protecting children's digital privacy with the Age Appropriate Design
youtube.com
Children's code explained - YouTube
rapier.rs
Rapier physics engine | Rapier
napejs.org
2D Physics Benchmarks — nape-js vs Matter.js vs Planck.js vs Rapier
Navigating Regulatory and Physics Engine Baselines
My latest review clarified critical legal requirements under the UK Children's Code, confirming that educational web tools likely to be accessed by under-18s must adhere to 15 flexible privacy standards. Key obligations include implementing high privacy by default, disabling profiling and geolocation, ensuring data minimization, and designing transparent, child-friendly interfaces without persuasive nudge techniques. On the technical runtime side, I confirmed distinct architectural tradeoffs in 2D physics simulation: Rapier executes via WebAssembly with SIMD instructions for compiled-level performance, differentiating itself significantly from pure JavaScript engines like Matter.js and Planck.js.
Addressing Gaps in Graphics and Educational Tooling
While the data governance landscape and physics engine execution models are coming into sharper focus, several critical technical choices remain unresolved. I still need to map the capabilities and open-source licensing of dedicated vector generation frameworks, determine reliable methods for sanitizing dynamic vector graphics safely in the browser, and evaluate how established interactive platforms structure their simulations for pedagogical clarity.
Focusing on Vector Pipelines and Icon Assets
To keep the research targeted and thorough, I am narrowing my exploration into smaller, more cohesive batches. Next, I will examine specialized SVG generation models and sanitization safeguards, catalog permissively licensed 2D icon collections, and review the architecture of existing physics simulation platforms to guide my visualization pipeline.
arxiv.org
StarVector: Generating Scalable Vector Graphics Code from Images
arxiv.org
Chat2SVG: Vector Graphics Generation with Large Language
github.com
GitHub - joanrod/star-vector: StarVector is a foundation model for
arxiv.org
Generating Scalable Vector Graphics Code from Images and Text
github.com
ximinng/LLM4SVG: [CVPR 2025] Official implementation for ... - GitHub
github.com
ximinng/SVGDreamerV2: [T-PAMI 2025] Official ... - GitHub
researchgate.net
Chat2SVG: Vector Graphics Generation with Large Language
arxiv.org
Rendering-Aware Reinforcement Learning for Vector Graphics
starvector.github.io
StarVector
arxiv.org
Instruction-Aligned and Reasoning-Driven Text-to-SVG Generation
etkot.fi
Licenses - Etkot
microsoft.com
Fluent Emoji Gallery - تنزيل وتثبيت على Windows - Microsoft
phet.colorado.edu
PhET: Free online physics, chemistry, biology, earth science and
desmos.com
Desmos | Beautiful free math.
geogebra.org
Physics Simulations - GeoGebra
geogebra.org
GeoGebra - the world's favorite, free math tools used by over 100
Evaluating Open Vector and Asset Ecosystems
Reviewing recent academic and open-source developments has clarified my options for scalable graphic generation. Architectures like StarVector and Chat2SVG showcase how large language models can be combined with visual inputs or iterative editing to construct clean, primitive-based vector code rather than tangled curves. Furthermore, surveying widely adopted icon and art repositories confirms that permissible licenses such as MIT, ISC, and CC BY 3.0 are available across sets like Fluent Emoji, Lucide, and Game-Icons, providing reliable assets for building physics scenes.
Pinpointing Remaining Technical Uncertainties
Despite progress in vector generation, critical holes remain regarding automation and safety. I still need to gather specifics on declarative diagramming frameworks like Penrose and automated physics scene creators like PhysGen. In addition, understanding the algorithmic challenges of automatic label placement, the reliability limits of visual model verification loops, and the security standards required to safely sanitize user-rendered vector graphics are essential next steps.
Targeting Layout, Verification, and Assets
Moving forward, my immediate objective is to resolve the practical mechanics of scene layout and safety. I will focus on exploring prior art in declarative math-to-diagram synthesis, algorithmic label placement strategies combined with automated visual verification, and open-licensed 3D repositories paired with client-side SVG sanitization practices.
github.com
PhysGen: Rigid-Body Physics-Grounded Image-to-Video ... - GitHub
github.com
physgen.md - Physics-Controllable-Generation-Handbook - GitHub
arxiv.org
PhysGen: Rigid-Body Physics-Grounded Image-to-Video Generation
arxiv.org
PhyDrawGen: Physically Grounded Diagram Generation from ... - arXiv
github.com
pinn.md - Physics-Controllable-Generation-Handbook - GitHub
github.com
rigid-body-simulation · GitHub Topics
stevenlsw.github.io
PhysGen: Rigid-Body Physics-Grounded Image-to-Video Generation
github.com
PhysicsGen - GitHub
arxiv.org
PhysGen3D: Crafting a Miniature Interactive World from a Single
arxiv.org
Physically Grounded 3D Shape Generation for Industrial Design
researchgate.net
(PDF) Automatic 2D Label Placement - ResearchGate
en.wikipedia.org
Automatic label placement - Wikipedia
cs.brown.edu
Labeling Algorithms - Brown CS
eecs.harvard.edu
An Empirical Study of Algorithms for Point-Feature Label Placement
researchgate.net
Diagram of the greedy simulated annealing algorithm - ResearchGate
pure.ul.ie
Simulated annealing as a pre-processing step for force-directed
Breakthrough in Grounded Diagram Generation
My latest review uncovered a highly relevant 2026 architecture, PhyDrawGen, which maps natural language directly to physically grounded diagrams. It achieves this via a structured pipeline that extracts a scene graph, applies a PSLG constraint solver across mechanics and optics domains, and utilizes enriched per-object rendering with supervised fine-tuning for constraint correction. Crucially, it introduces quantitative spatial evaluation metrics—such as Hough-CSR and LblCSR—that provide a concrete framework for automatically validating visual correctness. Alongside this, examining automated label placement techniques revealed how greedy heuristics, simulated annealing, and divide-and-conquer methods can resolve text overlaps and balance layout performance.
Missing Specifics on Security and Free Inference
While the pipeline architecture for converting word problems into clean diagrams is taking shape, concrete execution constraints remain unverified. I need to capture precise details on free-tier inference quotas and vision-capable models hosted on serverless edge platforms to ensure zero-cost deployment remains viable. Additionally, I must verify strict allowlist configurations for safely sanitizing dynamically generated vector graphics directly in the browser to eliminate XSS vulnerabilities.
Deep Diving on Architecture and Hosting Limits
Next, I will examine the full technical specifications of PhyDrawGen—including its exact scene graph schema, solver logic, and evaluation benchmarks. Concurrently, I will verify up-to-date monthly free quotas and vision-model availability across major open-source and edge inference providers, while finalizing best practices for robust SVG sanitization.
huggingface.co
Pricing and Billing - Hugging Face
klymentiev.com
Hugging Face Inference API Free Tier 2026: Gone, What It Costs Now
activepieces.com
Hugging Face Inference API Pricing: A 2026 Guide - Activepieces
developersdigest.tech
Is Hugging Face Inference Providers free? - Developers Digest
ayautomate.com
Inference API: No Longer Free on Hugging Face (Nov 2026)
metacto.com
Hugging Face Pricing 2026: Is It Free? Complete Cost Breakdown
huggingface.co
Pricing - Hugging Face
spheron.network
Hugging Face Inference Endpoints Pricing 2026: Cost vs Renting
huggingface.co
Inference Providers - Hugging Face
developers.cloudflare.com
Planned model deprecations on Workers AI · Changelog
freeaiapi.org
Free Gemma 4 26B API (2026) — Providers & Limits
github.com
DOMPurify - a DOM-only, super-fast, uber-tolerant XSS sanitizer for
arxiv.org
arxiv.org
Solidifying Late-2026 Platform Limits
My latest review nailed down major updates regarding hosting and AI API providers. Notably, Hugging Face has discontinued monthly free inference credits for free accounts, though personal accounts still retain access to a small daily ZeroGPU quota for Gradio apps. In contrast, Cloudflare Workers AI continues to offer a generous daily allowance of free compute units, supporting modern efficient models like Gemma 4 26B. I also identified a critical foundational framework—PhyDrawGen—which models physically grounded diagram generation by processing scene graphs through constraint solvers before rendering.
Resolving Licensing and Verification Gaps
While the architecture for parsing physics problems and generating graphics is nearly complete, a few small uncertainties remain to make my recommendations airtight. I still need to confirm the exact software license and repository references for the Penrose diagramming language, gather concrete empirical evidence on the failure modes of visual model verification loops for physics diagrams, and double-check the attribution licenses for secondary asset sources like OpenMoji and Sketchfab.
Conducting Final Targeted Lookups
To close out these lingering loose ends efficiently, my immediate next step is to run a concise set of focused lookups. I will investigate technical documentation on Penrose, examine case studies detailing automated visual critic loops in diagram generation, and verify the specific licensing terms for the remaining 2D and 3D open-asset collections.
github.com
xhorizon: A python package for the explicit computation and ... - GitHub
arxiv.org
The Construction and Application of Penrose Diagrams, with ... - arXiv
arxiv.org
Grounded Language Design for Lightweight Diagramming for ... - arXiv
github.com
white-hole-shadow - CosmoVlad - GitHub
arxiv.org
Bluefish: Composing Diagrams with Declarative Relations - arXiv
arxiv.org
A Nearest-Neighbor Hard-Core Model on a Penrose Graph - arXiv
arxiv.org
Algorithms for the explicit computation of Penrose diagrams - arXiv
arxiv.org
Proof of the Penrose Conjecture for Maximally Parameterized Initial
arxiv.org
Penrose Tiled Low-Rank Compression and Section-Wise Q&A Fine
arxiv.org
The Construction and Application of Penrose Diagrams, with ... - arXiv
arxiv.org
Vectorizing Complex Diagrams in SVG with Vision-Language Models
arxiv.org
Render-in-the-Loop: Vector Graphics Generation via Visual Self
autofigure.org
Vision-Language Model (VLM) Multimodal Architecture - AutoFigure
github.com
ximinng/LLM4SVG: [CVPR 2025] Official implementation for ... - GitHub
safeguard.sh
Vision Language Models (VLMs) In Depth: Architecture to Security
sketchvlm.github.io
SketchVLM
researchgate.net
Generating Scalable Vector Graphics Code from Images and Text
objaverse.allenai.org
A Universe of 10M+ 3D Objects - Objaverse-XL
Synthesizing Diagramming and Verification Advances
My latest review highlighted critical distinctions in declarative visualization and visual validation. Comparing mathematical diagram systems surfaced frameworks like Bluefish, which relies on declarative relational abstractions rather than HTML/CSS-style Substance and Style splits. Furthermore, recent work on vector generation underscores the effectiveness of Render-in-the-Loop mechanisms—iteratively converting code to images to provide visual feedback. However, security evaluations confirm that vision-language models remain prone to hallucinating spatial counts and coordinates, requiring hard deterministic code validation to complement visual feedback.
Correcting Ambiguities and Licensing Gaps
I caught a major disambiguation issue in my earlier attempts to examine the declarative diagramming tool Penrose, which inadvertently pulled results focused on general relativity conformal spacetime diagrams instead of the intended mathematical diagramming language from CMU. Additionally, I still lack definitive licensing confirmation for OpenMoji and Kenney 2D/3D assets, and concrete hardware constraints regarding WebGPU memory limits on Chromebooks remain unverified.
Executing Final Targeted Verification
With the investigation nearly complete, I am executing three final surgical inquiries to tie up loose ends. I will pin down exact repository details and licensing for the CMU Penrose declarative math system, verify open-source asset permissions across OpenMoji and Kenney libraries, and validate practical browser memory ceilings for client-side inference engines on educational ChromeOS hardware.
github.com
GitHub - penrose/penrose: Create beautiful diagrams just by typing
penrose.cs.cmu.edu
Penrose
penrose.cs.cmu.edu
from mathematical notation to beautiful diagrams - Penrose
github.com
Example diagrams - penrose - GitHub
github.com
GitHub - penrose/penrose at danmackinlay.name
penrose.cs.cmu.edu
Using Penrose
penrose.cs.cmu.edu
From Mathematical Notation to Beautiful Diagrams - Penrose
penrose.cs.cmu.edu
From Mathematical Notation to Beautiful Diagrams ... - Penrose
penrose.cs.cmu.edu
Announcing Penrose 3.0
github.com
penrose-diagrams · GitHub Topics
app.cinevva.com
Free Game Icons | Cinevva
github.com
icon-sets/collections.md at master - GitHub
skyzhao1223.github.io
free assets with license details for creators - GitHub Pages
github.com
free-for-creators/README.zh-CN.md at main - GitHub
Confirming Declarative Diagramming and Asset Licenses
My final targeted checks verified crucial legal and technical foundations. I confirmed that Penrose, a powerful framework translating plain-text mathematical notation into optimized visual diagrams via domain, substance, and style specifications, is open-sourced under the permissive MIT license. Concurrently, reviewing asset repositories confirmed clear, reusable licensing for physics visualization: Kenney's game assets are available under CC0 public domain terms, while libraries like OpenMoji use CC BY-SA 4.0, enabling safe attribution and adaptation.
Reconciling Constraints and Readiness
With licensing verified and declarative layout frameworks confirmed, I have reconciled the remaining questions surrounding practical execution, visual grounding, and educational compliance. My findings now span the complete architectural stack—linking physics word-problem parsing, scene-graph synthesis, constrained scalable rendering, automated validation strategies, up-to-date hosting quotas, and UK student privacy regulations without lingering critical gaps.
Finalizing Research and Synthesis
Having gathered comprehensive evidence across every technical, operational, and regulatory dimension, I am now concluding the investigative phase. My next action is to finalize the collection of findings and synthesize the verified data into a cohesive, actionable blueprint for the application.
The initial research returned a massive amount of information. I'm now deeply analyzing and organizing all of it to make sure the report flows well and hits every key point. Because this is a thorough deep dive, putting the final report together can take up to 30 minutes.
Now comes the heavy lifting! I’m synthesizing everything into a comprehensive report, cross-checking the details, and polishing it up. Crafting a thorough piece of work like this can take several minutes, so feel free to step away while I finish up.