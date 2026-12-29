# A checkable scene language for animated mechanics scenes, and prior art for LLM scene composition

Researched 2026-12-30. Sixteen tool calls: arXiv abstracts and HTML, the Box2D docs, and project pages. Where a claim comes from my own knowledge of a tool's documentation and was not re-fetched this session, it is marked *(docs, not re-fetched)*. Several 2026 papers could only be read at abstract level, and this is flagged where it matters.

## 1. Prior art in diagram and scene languages: which features matter?

### Takeaway
Every successful system separates what exists and how it relates (a typed, relational description) from how it looks and where it goes (a style or solver layer). Penrose does this as Domain, Substance and Style. Physics formats (Box2D, MJCF) add the vocabulary a mechanics IR needs: body kinds, joints with springs and limits, and contact or sensor events. None of them models phases, meaning a change of governing law over time, as a first-class concept. SUVAT has to add that itself.

### Cited findings
- **Penrose's three layers.** Penrose has three parts. *Substance* is a DSL that "mimics the declarativeness of mathematical notation". *Style* "specifies the visual semantics of the notation", like HTML and CSS. *Domain* defines "the types of objects, predicates, and functions that comprise diagrams in this domain". Sources: [Ni, Ye, Sunshine, Aldrich, Crane, "SUBSTANCE and STYLE", CMU RI (2017)](https://ri.cmu.edu/publications/substance-and-style-domain-specific-languages-for-mathematical-diagrams); [Penrose reference docs](https://penrose.cs.cmu.edu/docs/ref/).
- **The same split, read again.** A later reading describes the three as "the domain specifies the rules of the mathematical object… the substance specifies the instance… the style specifies how the object should be visualized". Source: [Grounded Language Design for Lightweight Diagramming for Formal Methods, arXiv 2412.03310 (Dec 2024)](https://arxiv.org/pdf/2412.03310).
- **An LLM agent on top of Penrose.** Feynman (arXiv 2603.12597, Mar 2026) is an LLM agent that writes "simple declarative programs" that are "rendered by the Penrose diagramming system". Penrose's optimisation-based rendering keeps the visual semantics fixed while randomising layout. Feynman iterates on visual feedback and was used to make more than 100k diagram–caption pairs. The abstract does not say how Substance or Style are generated. Source: [Feynman, arXiv 2603.12597](https://arxiv.org/abs/2603.12597).
- **Bluefish: relations instead of components.** Bluefish (2023, v4 July 2024) builds diagrams from "declarative, composable, and extensible diagram fragments" called relations. A relation "does not have sole ownership of its children and does not need to fully specify their layout". The scene graph becomes a compound graph holding both hierarchy and adjacency. Its gallery includes physics diagrams. Source: [Bluefish, arXiv 2307.00146](https://arxiv.org/abs/2307.00146).
- **Scenic: scenes as distributions.** Scenic is a probabilistic programming language whose programs describe distributions over scenes of physical objects and agents. Objects are built from "syntactically-independent specifiers which can be combined in arbitrary ways". Hard and soft constraints are stated declaratively, and scenes are sampled. Sources: [Scenic, PLDI 2019, arXiv 1809.09310](https://arxiv.org/pdf/1809.09310); [journal version, Machine Learning (2023)](https://link.springer.com/article/10.1007/s10994-021-06120-5). Scenic's later versions add dynamic behaviours and temporal requirements over a simulation *(docs, not re-fetched)*.
- **Box2D body kinds.** Box2D v3 has three body kinds:
  - *static*: does not move, infinite mass;
  - *kinematic*: moves at a set velocity and ignores forces. This is exactly a "carrier" such as a car moving at constant speed;
  - *dynamic*: fully simulated.

  Source: [Box2D simulation docs](https://box2d.org/documentation/md_simulation.html).
- **Box2D shapes.** The shapes are circle, polygon or box, and one-sided chain segments, which can be open chains or loops. Chain segments are the natural form for ground profiles and slopes. Source: [Box2D docs](https://box2d.org/documentation/md_simulation.html).
- **Box2D joints.** The joint set is:
  - *distance*: constant separation, and can be made soft as a spring-damper with hertz and damping ratio. This covers a string, a rod or a spring;
  - *revolute*: a hinge, with limits and a motor. This covers a pendulum pivot or a crane arm;
  - *prismatic*: sliding on an axis, with limits and a motor. This covers a bead on a wire or a block in a groove;
  - *weld*: locks all relative motion. This covers "rigidly attached to the vehicle until released";
  - *wheel*: axis, suspension and motor;
  - *motor*;
  - *filter*: no constraint, only disables collision.

  The section read does not include a rope or pulley joint. Source: [Box2D docs](https://box2d.org/documentation/md_simulation.html).
- **Box2D events.** Box2D reports begin-touch, end-touch and hit contact events after each step. Sensor shapes report overlaps without a collision response. Fast shapes can tunnel through a moving sensor, so ray or shape casts are needed for reliable detection. Source: [Box2D docs](https://box2d.org/documentation/md_simulation.html).
- **MuJoCo MJCF** *(docs, not re-fetched)*. MJCF is a nested body tree with joints (hinge, slide, ball, free), geoms for collision, sites for named points, tendons, and equality constraints that weld or connect bodies. Spatial tendons can wrap and route through sites, which is how pulley-like routing is expressed. Text2Sim (2026) has a coding agent write MJCF/XML for articulated objects, with the body hierarchy, joints, collision geometry and actuators. Sources: [MuJoCo XML reference](https://mujoco.readthedocs.io/en/stable/XMLreference.html); [Text2Sim, arXiv 2609.36593](https://arxiv.org/pdf/2609.36593v1).
- **Manim, USD and glTF** *(docs, not re-fetched)*.
  - Manim structures a video as a `Scene` with a `construct()` method: mobjects are added, then `play()` runs animations in sequence. Time is a script of animation calls, not a physics clock ([Manim docs](https://docs.manim.community/en/stable/)).
  - glTF and USD are node hierarchies with transforms and keyframe animation channels. They store results, not laws ([glTF 2.0 spec](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)).

### Inferences
- **The feature set a SUVAT IR needs**, mapped to prior art:
  - **Bodies** as particles or rigid bodies with a visual "skin": Box2D body or shape, MJCF body or geom.
  - **Frames**: a world frame plus moving frames carried by a body. This matches the MJCF nested body tree, or a Box2D kinematic body as the parent.
  - **Surfaces**: ground profile, incline, wall, rough or smooth with μ. These are Box2D chain segments.
  - **Connectors**: string or rod (distance joint), spring (soft distance joint with stiffness k), hinge or pivot (revolute), track (prismatic), attachment (weld). A pulley needs its own type, since Box2D's v3 docs do not cover it in the section read and MJCF uses tendons.
  - **Events**: contact, leaving an edge, reaching a height or angle, release at a time. These are Box2D contact and sensor events, used here as engine-computed roots rather than simulated steps.
  - **Phases**: missing from all of them, so SUVAT must add it.
- **Two-layer split to copy from Penrose.** Copy the Domain/Substance/Style split directly:
  - *Domain* is SUVAT's registry of types: body kinds, connector kinds, phase kinds and the parameters each needs.
  - *Substance* is what the LLM writes: an instance with typed references.
  - *Style* is SUVAT's renderer: skins, backdrops, colours, and the existing house rules on colour, dash and the 13 px floor.

  The LLM should never write Style.
- **Box2D as a vocabulary, not as the computer.** Box2D-style stepped simulation is the wrong engine for SUVAT. Rule 4 says the engine calculates in closed form, and stepped contact has tunnelling and approximation issues. Its vocabulary is still the right checklist for the IR.

### Gaps
- No primary-source detail was found on PhET's or Algodoo's internal model or scene file formats. They were not checked this session.
- SceneScript (Meta, 2024) was not reached within the tool budget.
- PhyDrawGen's actual "typed scene graph" schema is in the full paper, which was not read (see section 2).

## 2. LLM scene layout and composition: how is the LLM constrained, how good are results, what fails?

### Takeaway
The consistent finding is that the LLM should output symbols and relations, and a deterministic solver should output numbers. In the Holodeck ablation, asking the LLM directly for absolute coordinates scored about the same as random placement. Iterative loops that feed solver or renderer failures back to the LLM are now standard, but self-repair gains are modest unless the feedback is precise.

### Cited findings
- **Holodeck (CVPR 2024): constraints in, solver out.** GPT-4 proposes relational constraints and a solver lays out the scene. The constraint vocabulary:
  - *global*: edge, middle
  - *distance*: near, far
  - *position*: in front of, side of, above, on top of
  - *alignment*: center aligned
  - *rotation*: face to

  Source: [Holodeck, arXiv 2312.09067](https://arxiv.org/html/2312.09067v2).
- **Holodeck's solvers.**
  - *DFS solver*: the LLM picks an anchor object, and the other objects are placed on a grid. Collisions and staying inside the room are hard constraints; the rest are soft. It runs for 30 s and returns the layout that satisfies the most constraints.
  - *MILP solver* (Gurobi): all constraints are hard except near and far, which go in the objective.

  Source: [Holodeck](https://arxiv.org/html/2312.09067v2).
- **Holodeck layout ablation (mean reciprocal rank, higher is better).**

  | Layout method | MRR |
  |---|---|
  | Constraint-based | 0.706 |
  | Edge | 0.645 |
  | Random | 0.369 |
  | Absolute LLM coordinates | 0.364 |

  The paper says absolute coordinates from the LLM cause out-of-bounds errors and collisions. Source: [Holodeck](https://arxiv.org/html/2312.09067v2).
- **Holodeck's other results and failures.** Humans preferred Holodeck over ProcTHOR overall 64.4% of the time. Failures: complex layouts such as restaurants, assets missing from the library (for example a dental x-ray machine), soft constraints silently violated when no feasible layout exists, stereotyped objects, and a cost of about $0.20 and 3 minutes per room. Source: [Holodeck](https://arxiv.org/html/2312.09067v2).
- **Holodeck 2.0 (Aug 2025).** It reuses constraints plus solver. Its DFS solver reports which objects' constraints failed, and this goes back to the LLM to regenerate constraints in a loop. Source: [Holodeck 2.0, arXiv 2508.05899](https://arxiv.org/pdf/2508.05899). Only search-result text was seen; the full PDF was too large to fetch.
- **SceneCraft (ICML 2024, Google).** An LLM planner builds a scene graph of spatial relations. A coder turns the relations into numerical constraints for a solver. A vision LLM reviewer critiques the render and edits the script, in an inner loop. An outer loop does "library learning", compiling common script functions into a reusable library. In the ablation, removing the relation graph dropped constraint satisfaction from 48.3 to 19.4 (one column of Table 1). Sources: [SceneCraft, arXiv 2403.01248](https://arxiv.org/html/2403.01248v1); [PMLR v235](https://proceedings.mlr.press/v235/hu24g.html).
- **LayoutGPT (NeurIPS 2023).** It prompts the LLM with in-context demonstrations written in a "style sheet language", which is CSS-like. Its 2D layouts improved text-to-image results by 20–40%, and its 3D indoor layouts were comparable to supervised methods. The abstract lists no failure cases. Source: [LayoutGPT, arXiv 2305.15393](https://arxiv.org/abs/2305.15393).
- **LayoutVLM (CVPR 2025).** A VLM produces two "mutually reinforcing" representations from visually marked images: numeric poses and spatial relations. These feed a *differentiable optimisation* "to ensure physical plausibility", with self-consistent decoding. Fine-tuning on layouts extracted from scene datasets improves results. Comparison numbers were not read. Source: [LayoutVLM, arXiv 2412.02193](https://arxiv.org/abs/2412.02193).
- **PhyDrawGen (May 2026, under review at EMNLP 2026).** This is the closest prior art to SUVAT's problem. An LLM extracts a *typed scene graph* from physics problem text. A *deterministic solver* turns it into a planar straight-line graph encoding "force balance, optical paths, and field topologies as exact geometric primitives". A fine-tuned Qwen-VL runs a "propose-verify loop to iteratively correct any constraint violations". On a 1,449-problem benchmark across mechanics, optics and EM, it reportedly outperforms GPT-5-image, Gemini 2.5 Flash and Gemini 3 Pro. Image models "hallucinate force vectors, ignore conservation laws, and violate geometric constraints". Abstract only: no numbers, schema or limitations were seen. Source: [PhyDrawGen, arXiv 2605.30512](https://arxiv.org/abs/2605.30512).
- **SimuScene (Feb 2026, v2 Aug 2026).** LLMs write Python that renders physics animations for 52 concepts. A VLM judges each video against 4–12 yes/no questions, and Qwen2.5-VL-72B agreed with humans 87.8% of the time. Results:
  - The best Avg@8 was only 21.5% (DeepSeek-R1-0528). Pass@8 reached 59.9% (GPT-5-medium).
  - Most code runs, fewer produce a playable video, and fewer still match the physics.
  - The large gap between Avg@8 and Pass@8 shows inconsistency across attempts.

  Source: [SimuScene, arXiv 2602.10840](https://arxiv.org/html/2602.10840v2).
- **Text2Sim (2026).** An agentic text-to-simulation pipeline. Coding agents write MJCF for articulated objects and call text-to-3D for other objects; the Genesis engine produces video. Details beyond the search snippet were not read because the PDF was too large. Source: [Text2Sim, arXiv 2609.36593](https://arxiv.org/pdf/2609.36593v1).
- **Kinematics autoformalisation.** On a 20-problem kinematics autoformalisation benchmark, o3 reached 70% top-5 accuracy with few-shot prompting and *parser feedback*. This is from the search summary only and was not verified. Source: [arXiv 2509.21840](https://www.arxiv.org/pdf/2509.21840).

### Inferences
- **Free-form code is the wrong layer.** SimuScene's roughly 21% average correctness for LLM-written animation code is strong evidence against letting the LLM write simulation or render code. A constrained IR plus a trusted engine is the approach that works: Holodeck, SceneCraft, PhyDrawGen.
- **What the LLM is good and bad at.** The LLM is good at *picking types and relations*, for example "ball starts at the car's window", "slope begins where the ramp ends", "spring at the foot of the ramp". It is bad at numbers it was not given and at geometry. The SUVAT IR should therefore carry only:
  - numbers stated in the question;
  - relational placement ("at the end of", "on", "attached to");

  and every coordinate should be derived.
- **Learn from use, not only from prompts.** SceneCraft's library learning maps onto SUVAT's existing kits and recipes. Recipes that validate and play could be harvested as few-shot exemplars, a growing library that improves the prompt without fine-tuning.
- **Optional VLM check.** A propose-verify loop with a VLM judge, as in PhyDrawGen and SimuScene, is a possible extra check on the rendered frame. The free-tier call budget is tight (about 20–30 reader calls a day per project notes), so deterministic checks should do most of the work.

### Gaps
- Numbers for LayoutVLM against LayoutGPT, Holodeck and I-Design were not read.
- PhyDrawGen's schema and error analysis were not read.
- No paper was found that measures LLM accuracy at choosing *mechanics models*, such as recognising that "thrown from a moving car" means a velocity frame added to the throw. This is the core skill SUVAT needs, and there is no benchmark for it.

## 3. Modelling multi-phase motion, engine composition and moving frames

### Takeaway
I found no direct source in this pass. The standard formalism for "circular, then projectile on release" or "slide, then spring" is a *hybrid automaton*: discrete modes, each with continuous dynamics, joined by guarded transitions whose reset maps carry the state across. Simulators express the pieces (joints, welds, contact events) but leave phase sequencing to user code. The design below is my inference, not a cited finding.

### Cited findings
- **Building blocks exist; phases do not.** Box2D offers weld (attached), revolute (swinging), and soft distance (spring) joints, plus contact and sensor events after each step. Switching phases, for example destroying a weld on release, is done by user code between steps, and fast bodies can miss sensors. Source: [Box2D docs](https://box2d.org/documentation/md_simulation.html).
- **Time in Scenic and Manim.** Scenic expresses scenarios as constraints plus sampled scenes, with dynamic behaviours added in later versions *(docs, not re-fetched)* ([Scenic](https://arxiv.org/pdf/1809.09310)). Manim's time is a sequence of `play()` calls, not physical time *(docs, not re-fetched)* ([Manim docs](https://docs.manim.community/en/stable/)).

### Inferences
These are proposed design, not evidence.

- **A phase list with typed transitions.** Model a scene as a *phase list*, which is a hybrid automaton. Each phase names:
  - a closed-form engine kind: `carried` (moves with a frame), `free_flight` (constant g), `on_surface` (slides on a line with μ, possibly driven), `circular` (on a string or rod about a pivot), `spring` (SHM-like contact with a spring), `rest`;
  - the bodies it governs;
  - its exit event: `at_time t`, `released_at {angle | time}`, `leaves_edge`, `hits {surface | body}`, `reaches {height | speed | compression}`, `string_taut`, `comes_to_rest`.

  Each transition has a *reset rule*:
  - `inherit` (position and velocity carried over);
  - `add_relative` (throw velocity added to the carrier's velocity, which covers "thrown from a moving car");
  - `restitution e` (a bounce);
  - `momentum` (collision with a second body).

  The engine computes each event time by root-finding in closed form and passes the end state on as the next initial state. The LLM never writes a time it was not given.
- **The example scenarios as phases.**

  | Scenario | Phases |
  |---|---|
  | "Ball from a moving car's window" | `carried(frame=car, v=…)` → `released_at t=0` with `add_relative(throw)` → `free_flight` → `hits ground` |
  | "Crane swings a car and releases it" | `circular(pivot=crane_tip, L)` → `released_at angle θ` with `inherit` (tangential velocity) → `free_flight` |
  | "Block slides down a rough ramp into a spring" | `on_surface(incline, μ)` → `reaches end` → `on_surface(flat)` → `hits spring` → `spring(k)` → `comes_to_rest` or `rebounds` |
  | "Skier leaves a ramp and lands on a slope" | `on_surface(ramp)` → `leaves_edge` → `free_flight` → `hits surface(slope line)`. The landing point solves a quadratic against a line, not y = 0. |
  | "Pendulum bob hits a second bob" | `circular` → `hits body` → `momentum(e)` → two bodies, each in `circular` or `free_flight` |

- **Frames as first-class objects.** Each frame has an origin path given by an engine phase. Any body can be placed "in" a frame. "View from the vehicle" is then a camera option that subtracts the frame's motion: the renderer draws relative positions. Because the engine already returns world-frame states, the relative view is a subtraction and needs no extra physics. The pair, overtake and plane engines in `js/core/` are already partial examples of this.
- **Reuse the existing engines.** Composition can call SUVAT's existing closed-form engines per phase: `projectile.js` for free flight, `road.js` and `stages.js` for straight-line phases, `plane.js` for a constant vector acceleration. New phase kinds need new closed-form engines:
  - circular, including the slack-string condition;
  - spring (energy method, or SHM for horizontal contact);
  - incline with friction;
  - collision.

### Gaps
- No primary source on hybrid automata was fetched in this pass. The formalism is standard (Alur and Henzinger, 1990s) but uncited here.
- No prior system was found that composes closed-form kinematics engines through typed phases for education. This may be a novel contribution, or a search gap.
- No source was found on how A-level exam boards draw relative-velocity "view from the vehicle" scenes.

## 4. Validation: schema, semantics, physical consistency, repair messages, graceful degradation

### Takeaway
Use layered validation, where each layer returns machine-readable errors that name the path and the fix. Repair works only when the feedback is precise: self-repair with vague feedback gives modest gains. Holodeck 2.0 and PhyDrawGen both loop solver or verifier failures back to the model. Degrade in a fixed order rather than failing.

### Cited findings
- **Self-repair in code generation.** Olausson et al. (ICLR 2024) found that once its cost is counted, self-repair gives "often modest" gains that vary across data subsets and are sometimes absent. It is "bottlenecked by the model's ability to provide feedback". Using stronger-model feedback gave much larger gains, and human programmer feedback raised the number of repaired programs by 1.58×. Source: [Is Self-Repair a Silver Bullet for Code Generation?, arXiv 2306.09896](https://arxiv.org/abs/2306.09896).
- **Solver failures named back to the LLM.** In Holodeck 2.0, the solver names the objects whose constraints failed, and this is returned to the LLM to regenerate constraints. Source: [Holodeck 2.0](https://arxiv.org/pdf/2508.05899).
- **Visual propose-verify loop.** PhyDrawGen corrects constraint violations with a visual propose-verify loop. Source: [PhyDrawGen](https://arxiv.org/abs/2605.30512).
- **Silent failure is a real risk.** In Holodeck, soft constraints can silently be violated when no feasible layout exists, so the scene "works" but is wrong. Source: [Holodeck](https://arxiv.org/html/2312.09067v2).
- **Parser feedback helps.** Parser feedback was part of the best kinematics autoformalisation setup (search summary only). Source: [arXiv 2509.21840](https://www.arxiv.org/pdf/2509.21840).

### Inferences
- **Validation layers for the SUVAT IR**, run in order and stopping at the first failing layer:
  1. **Schema**: JSON Schema with enums from the registry. This is already done today for backdrops and figures.
  2. **Reference integrity**: every body, frame, surface and pivot that is referenced exists, and every phase governs existing bodies.
  3. **Type rules**: for example, `circular` needs a pivot plus a string or rod length; `spring` needs k plus natural length or compression; `on_surface` needs a surface; `hits surface` needs a surface on the path.
  4. **Givens check**: each engine phase has enough knowns to be solved, reusing `solve.js`, which already returns "a reason why not".
  5. **Physical dry run**: the engine runs the phase chain. Every exit event must actually occur before t_max, for example "ball never reaches the slope" or "string goes slack before release angle". The state must stay finite, and bodies must not start inside surfaces.
  6. **Consistency with the question**: the numbers in the IR equal the numbers in the text, and any "show that" value matches the engine. The library's existing mark-scheme tests do this.
- **Error format.** Each error is `{code, path, message, hint, allowed?}`. For example: `{code:"EVENT_UNREACHABLE", path:"phases[2].exit", message:"free_flight never hits surface 'slope' (passes 3.1 m above its end)", hint:"extend the slope or change the exit to hits ground"}`. Feeding back only the first layer's errors, with the allowed values, keeps the repair prompt short. Cap it at one or two repair rounds, because of Olausson's modest-gains finding and the free-tier call budget.
- **Degradation ladder.** When repair fails, degrade in this order:
  1. drop decorative items;
  2. swap an unknown skin for a generic figure (ball, block, person, vehicle silhouette);
  3. swap an unknown backdrop for a neutral ground;
  4. collapse unsupported phases into the nearest supported ones, for example drawing a crane swing as a release from a given point at a given velocity;
  5. fall back to the nearest existing scenario, with a visible note saying what was simplified.

  The engine never invents a number to make a phase fit.

### Gaps
- No quantitative study was found of how much schema-level structured output, such as JSON-mode or constrained decoding on free Gemini or Workers AI models, cuts invalid recipes for this kind of nested IR. The project notes report that a schema broke Gemini Flash-Lite, which suggests a smaller schema or a two-step "classify, then fill" prompt.

## 5. Layout, scale, camera, labels and timing

### Takeaway
Weak evidence. None of the papers found addresses the mechanics-specific problem of a 2 m person against a 500 m cliff. Penrose, Bluefish and Holodeck support the general principle: state the layout as relations and let a solver place things. The specific techniques below are my inferences from conventional figure practice, not cited findings.

### Cited findings
- **Optimised layout.** Penrose lays out through optimisation over Style constraints, and adds controlled randomness while keeping the semantics. Sources: [Feynman / Penrose, arXiv 2603.12597](https://arxiv.org/abs/2603.12597); [Penrose docs](https://penrose.cs.cmu.edu/docs/ref/).
- **Relational placement.** Bluefish's relations place things relative to each other without owning or fully specifying the layout. This suits labels and vectors attached to moving bodies. Source: [Bluefish, arXiv 2307.00146](https://arxiv.org/abs/2307.00146).
- **Coordinates are derived, not proposed.** Holodeck shows that coordinates proposed by the LLM collide and go out of bounds (MRR 0.364, against 0.706 for solver layout). Source: [Holodeck](https://arxiv.org/html/2312.09067v2).

### Inferences
- **Camera from the engine.** Fit the main view to the bounding box of the engine-computed trajectories, with margins, and never to LLM numbers.
- **Mixed scales.** When a body's size is below a threshold fraction of the scene's extent (about 1/40, to be tuned), do two things. First, draw the figure enlarged at its anchor with a small "not to scale" tag. Second, add an **inset or zoom-to-event**: a magnified panel or camera push-in around the launch and landing events, whose times come from the engine. Add a scale bar to every view.
- **Broken axes and compressed backdrops.** Use these only for the static backdrop, such as a cliff of 500 m. The trajectory itself must stay true to scale so the drawn parabola is honest.
- **Labels and vectors.** Attach them by relation (`label_of body`, `vector_at body`), and place them with a greedy candidate-position search that avoids the trajectory polyline and other labels. Keep the 13 px floor and the colour and dash rule.
- **Timing.** Playback timing comes only from engine phase times. Slow-motion around events reuses the existing `pace` logic, which already has tests.

### Gaps
- No literature was found on automatic multi-scale insets for physics animation, or on label placement for moving vectors. Map-labelling literature exists but was not searched in this budget.
- No source was found that evaluates "not to scale" conventions for students.
