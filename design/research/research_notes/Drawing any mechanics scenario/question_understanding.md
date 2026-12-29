# Question understanding: free-text mechanics problems to a structured, machine-checkable scene (research notes, 30 Dec 2026)

Scope: the "understanding" step only. That means turning a student's sentence into a structured description of who moves, relative to what, from where, in which phases, and what is asked, using free or cheap LLMs. All calculation stays in the deterministic engine. Each entry is dated where the date matters. Several of the most relevant papers are 2026 preprints with no peer review, and that is flagged where it applies.

## 1. Published work that parses physics problems into formal representations, and what it reports

### Takeaway
The best-matching published systems all use the same split. An LLM extracts a typed scene or variable description. A deterministic solver or checker turns that into geometry or numbers. A verifier loop feeds violations back. That split beats end-to-end generation by a wide margin: PhyDrawGen, LivePhys, the kinematics autoformalisation work, and the declarative-equations work all show it. Direct "write the simulation code" approaches score poorly (SimuScene's best model reaches 21.5%) and often encode the wrong physics while still running (41-60% of runnable outputs in MooseBench).

### Cited Findings
**Closest analogue to SUVAT: PhyDrawGen (arXiv 2605.30512, May 2026, preprint)**
- Three-stage neuro-symbolic pipeline. (1) An LLM extracts a typed scene graph from the problem text. (2) A deterministic solver converts the graph into a Planar Straight-Line Graph that encodes force balance, optical paths and field topologies. (3) A fine-tuned Qwen-VL model runs a propose-verify loop that fixes constraint violations. — [arXiv abstract](https://arxiv.org/abs/2605.30512)
- The scene graph has 6 node classes (Object, Surface, Action, Force, Spatial, Constraint) and 6 edge relations (Acts_On, Contacts, Interacts_With, Applies_To, Spatially_At, Constrained_By). **The LLM does not produce Force and Constraint nodes: the deterministic solver instantiates them.** — [PhyDrawGen HTML](https://arxiv.org/html/2605.30512v1)
- Extraction uses GPT-4o at temperature 0, with a five-step chain-of-thought prompt and a self-check step before the JSON is emitted. The correction loop uses a LoRA-fine-tuned Qwen2.5-VL-3B, capped at 5 iterations. — [PhyDrawGen HTML](https://arxiv.org/html/2605.30512v1)
- Benchmark: 1,449 problems across mechanics, optics and electromagnetism. On standard problems, PhyDrawGen scores VCSR (constraint satisfaction) 94.7% against GPT-5-image 79.7%, Gemini 2.5 Flash 73.7% and Gemini 3 Pro 57.9%. Label correctness is 77.9% against 47.1/31.8/41.2%. Mean angular error is 0.4° against 2.2-3.6°. On one human-judged metric (H-V1), Gemini 3 Pro scores higher: 89.5% against 78.9%. — [PhyDrawGen HTML](https://arxiv.org/html/2605.30512v1)
- Ablation (n=32): the five-step chain-of-thought prompt beats a single prompt for extraction. VCSR rises from 58.8% to 80.8% and angular error falls from 9.6° to 2.4°. The single prompt was slightly better on labels (56.2% against 52.0%). — [PhyDrawGen HTML](https://arxiv.org/html/2605.30512v1)
- Stated failure modes: limited to 2D planar scenes; when geometry is underspecified the LLM leaves structure out, and the 5-iteration loop may not repair it; tension (60%) and applied-force (70%) are the weakest force types. — [PhyDrawGen HTML](https://arxiv.org/html/2605.30512v1)
- Image-diffusion models often get force directions and arrow angles wrong in physics diagrams. — [PhyDrawGen abstract via search](https://arxiv.org/abs/2605.30512)

**LivePhys (arXiv 2607.20990, Jul 2026, preprint): textbook problem plus diagram to an interactive Matter.js simulation**
- Pipeline: segmentation with SAM and OCR grounding of the diagram, then an MLLM (GPT-4o; the authors say the framework does not depend on the model) with chain-of-thought prompting fills a structured intermediate representation, then the deterministic Matter.js engine runs it. — [LivePhys PDF](https://arxiv.org/pdf/2607.20990)
- The IR records entities, their properties (mass, position, shape) and inter-body relations (contact, support). It maps implicit phrases to values, e.g. "smooth surface" to µ = 0 and "free fall" to a = g. Unspecified quantities ("length L") are kept as symbolic variables and exposed as sliders. — [LivePhys PDF](https://arxiv.org/pdf/2607.20990)
- On 50 textbook mechanics problems (executability / spatial accuracy / interaction fidelity): GPT-4o direct 78/46/60%; Claude 3.5 Sonnet 82/48/64%; Gemini 1.5 Pro 76/42/58%; LivePhys 94/92/90%. The baselines "often generate syntactically valid code" but get the layout wrong (overlaps, unstable configurations). — [LivePhys PDF](https://arxiv.org/pdf/2607.20990)
- Weak evidence: only 50 problems, scored pass/fail by two of the authors.

**Kinematics autoformalisation (arXiv 2509.21840, Sep 2025)**
- 20 undergraduate kinematics problems (Irodov, OpenStax, MIT 8.01SC). The LLM writes a differential-game-logic model, and KeYmaera X plus symbolic execution check whether it recovers the textbook answer. Best-of-5 success: GPT-4o 20%, GPT-4.1 45%, o3 70%. Zero-shot GPT-4o solved none. — [arXiv HTML](https://arxiv.org/html/2509.21840v1)
- Loop: few-shot (up to 4 solved examples plus a list of common syntax mistakes). Parser errors are turned into short feedback strings, and the model revises up to 3 times using repair examples and its own failed attempts. A semantic check then requires the model to be equivalent to the reference solution. — [arXiv HTML](https://arxiv.org/html/2509.21840v1)
- No model solved six problems. The hard cases were a three-phase motion with time-dependent acceleration, optimisation problems, and non-polynomial dynamics. Other modelling errors: a displacement modelled as a non-negative distance, and textbook answers that depend on unstated assumptions (e.g. velocity stays positive). The paper also notes that every problem has many valid formal representations, which makes grading hard. — [arXiv HTML](https://arxiv.org/html/2509.21840v1)

**Declarative variables plus a symbolic solver (He-Yueya et al., arXiv 2304.09102, 2023)**
- The LLM writes variables and equations, and SymPy solves them. Accuracy is comparable to PAL (program-aided) on GSM8K and about 20 points absolute higher than PAL on the harder ALGEBRA set. — [arXiv](https://arxiv.org/abs/2304.09102)

**Generating code directly: SimuScene (arXiv 2602.10840, Feb 2026)**
- 7,659 scenarios (334 human-verified test) across 52 concepts. Across 10 LLMs, the best model reached only 21.5% Avg@8 at producing simulation code that both runs and is visually faithful. RL with VLM-judged video rewards improved results, but the abstract gives no gain figures. — [arXiv](https://arxiv.org/abs/2602.10840)

**"Runs but solves the wrong physics" (arXiv 2605.09360, May 2026)**
- MooseBench (220 cases): 41-60% of runnable LLM-generated inputs solve a different problem from the reference, and the newest model tested had a 68% violation rate. The gap persists even when the model first writes out the specification it means to implement. — [arXiv](https://arxiv.org/abs/2605.09360)
- The fix is a deterministic verifier that reads the encoded equations from the input and compares them with the intended ones. It accepted all 962 physics-preserving rewrites and flagged 1,286 of 1,313 physics-changing mutations. Caveat: when the "intended spec" is the model's own reading of the question, the verifier passes that misreading straight through. — [arXiv](https://arxiv.org/abs/2605.09360)
- Solver2System (arXiv 2611.21964, Nov 2026): across 8 open-weight models, models favour some representations when code, equations and natural language conflict, and they can be "right for the wrong reasons". Running the code improved validity judgements. — [arXiv](https://arxiv.org/abs/2611.21964)

**Benchmarks that measure solving, not parsing**
- PhysReason (ACL 2025): 1,200 problems. The best models (DeepSeek-R1, Gemini-2.0-Flash-Thinking, o3-mini-high) score below 60%, falling from about 75% on knowledge items to about 32% on hard ones. Step-level grading found four bottlenecks: theorem application, **physics process understanding**, calculation, and **condition analysis**. — [arXiv](https://arxiv.org/html/2502.12054v2); [ACL Anthology](https://aclanthology.org/2025.acl-long.811)
- PHYBench: 500 problems, from high school to olympiad level, graded by expression edit distance. — [arXiv](https://arxiv.org/pdf/2504.16074)
- PhysQA (2023): over 1,000 junior-high physics word problems. GPT-3.5 solved 49.3% zero-shot and 73.2% when shown similar solved problems. — [arXiv](https://arxiv.org/abs/2309.08182)
- SeePhys: even the strongest visual reasoners score below 60% on physics diagrams. — [arXiv](https://arxiv.org/abs/2505.19099)
- MechAgents (Ni and Buehler, 2023; Extreme Mechanics Letters 2024) uses multi-agent plan, formulate, code, execute and critique for elasticity FEM. It is engineering mechanics, not word problems, and has no parsing-accuracy figure. — [arXiv](https://arxiv.org/abs/2311.08166)
- Physics Reasoner: three stages, problem analysis (extract known variables), formula retrieval, guided reasoning. — [arXiv](https://arxiv.org/html/2412.13791v1)

### Inferences
- The task SUVAT needs (text to a structured scene, then a deterministic engine) has been measured: PhyDrawGen, LivePhys and the autoformalisation paper all do it. All three show that the extraction step is the bottleneck, and that a checker which feeds errors back recovers a lot of it.
- PhyDrawGen's choice to keep forces and constraints out of the LLM's output and derive them in the solver maps directly onto SUVAT rule 4. The LLM should say what is there and what happens. The engine should derive release velocity, frame-added velocity, impact point and so on.
- PhysReason's "process understanding" and "condition analysis" bottlenecks match what SUVAT sees: misreading who moves, and where things start.
- No benchmark found measures "relative-motion / frame-of-reference parsing" specifically. SUVAT would need to build its own test set.

### Gaps
- No public numbers for how accurately small or free models (Gemma, Gemini Flash-Lite) extract physics scene graphs. Every extraction result found uses GPT-4o-class or stronger models.
- Whether PhyDrawGen's code and data are released could not be confirmed (the page text was cut off).
- PhysGen, LLMPhy, SimLM and MMPhyBench/UGPhysics were not examined in depth; SimLM (arXiv 2312.14215) reports that simulator augmentation helps on harder inverse problems ([arXiv](https://arxiv.org/html/2312.14215v2)).

## 2. Representing frames of reference, attachments, phases, events, unknowns and givens

### Takeaway
No published standard schema covers relative frames, attachments, phases and events together for word problems. The closest published schemas are PhyDrawGen's typed nodes and edges (objects, surfaces, actions, spatial relations, constraints), LivePhys's entities, properties, relations and symbolic variables, and dGL's hybrid programs, which handle multi-phase motion as sequenced ODE segments. A SUVAT schema has to be designed, and the literature suggests what goes in it.

### Cited Findings
- PhyDrawGen's typed scene graph separates Objects and Surfaces, Actions (what happens), Spatial relations (Spatially_At), Contacts and Constraints. Edges are typed by domain. — [PhyDrawGen HTML](https://arxiv.org/html/2605.30512v1)
- LivePhys records inter-body relations (contact, support) and maps implicit phrases to parameters ("smooth" to µ = 0, "free fall" to a = g). It keeps unspecified quantities as symbolic tokens, which is a givens/unknowns split. — [LivePhys PDF](https://arxiv.org/pdf/2607.20990)
- The dGL formalisation writes multi-phase motion as hybrid programs: sequential discrete assignments plus continuous ODE segments. Three-phase motions were among the problems most often failed. The authors say the choice of frame or coordinate system decides whether the problem stays tractable. — [arXiv HTML](https://arxiv.org/html/2509.21840v1)
- Declarative approach: the LLM names variables and states relations (equations) and does not compute. — [arXiv](https://arxiv.org/abs/2304.09102)

### Inferences (design proposal grounded in the above; not itself a published result)
- **Bodies and carriers.** Every body has an optional `carried_by` (car, train, lift, crane hook) or `attached_to` (string, rod, crane cable). A thrown or released body starts with its carrier's velocity, and **the engine adds it, not the LLM**. "Thrown out of the window of a car at 20 m/s" becomes body ball, carried_by car (v = 20 m/s along the road), launch relative to carrier (sideways, or as stated). The engine composes ground-frame velocity = carrier + relative. "Man on a train throws a ball straight up" becomes launch relative to train, vertical. The engine gives a parabola in the ground frame and a straight line in the train frame, and both views can be drawn.
- **Phases as an ordered list.** Each phase has a motion type from the registry (attached-circular, projectile, constant-acceleration line, rest), and an ending event (release at angle θ / top of swing, hits ground, reaches height, time t, meets other body). The state carries across phases automatically. Crane swing then release: phase 1 attached_circular (pivot, radius), ending "release at top"; phase 2 projectile. The engine computes the release velocity from the circular phase.
- **Events as first-class items** (release, impact, collision, sound arrival). "Stone down a well, splash heard 3 s later" becomes phase 1 freefall ending at the water, plus a signal event: sound travels up at 330 m/s. The constraint is t_fall + t_sound = 3. The engine solves for depth.
- **Givens, unknowns and asked are separate lists**, each pointing at a slot (body.phase.quantity). The asked list is what the working panel must answer. This makes "what is asked" checkable, which is a stated SUVAT failure.
- **Ground anchors for "where things start":** reference-point enums (top of cliff, ground level, window height h above road), not free coordinates. Coordinates are derived by the engine, as in PhyDrawGen.

### Gaps
- No paper found evaluates LLM accuracy on frame-of-reference or relative-motion extraction specifically. This is a real hole in the literature, not just in this search.

## 3. Prompting and decoding methods that improve faithfulness for small or free models

### Takeaway
The best-supported recipe has four parts: (a) let the model reason or paraphrase freely first, then fill the schema; (b) constrain the final JSON with a schema and enums; (c) show retrieved, similar worked examples; (d) run a deterministic validator and feed its errors back for a bounded number of repairs, with sampling or voting on top if the budget allows. JSON-only output with no room to reason can hurt reasoning accuracy, though the size of that effect is disputed.

### Cited Findings
**Schema and constrained decoding**
- "Let Me Speak Freely?" (Tam et al., EMNLP 2024 Industry): stricter format constraints generally hurt reasoning, with JSON mode worst on GSM8K, Last Letter and Shuffled Objects. On classification tasks JSON mode was competitive or better. — [arXiv](https://arxiv.org/abs/2408.02442v2); [ACL Anthology](https://aclanthology.org/2024.emnlp-industry.91)
- Disputed: the dottxt rebuttal argues structured generation does not hurt when prompted well. An independent replication found that structured output matched or beat free text for LLaMA3-8B but not for GPT-4o-mini. — [dottxt blog](https://blog.dottxt.ai/say-what-you-mean.html); [Castillo replication](https://dylancastillo.co/posts/say-what-you-mean-sometimes.html)
- "Thinking Before Constraining" (arXiv 2601.07525, Jan 2026): free reasoning followed by constrained JSON from the same model, against free text followed by a separate parser. Examples: Gemma2-9B DDXPlus 22.9 to 50.1; LLaMA3-8B Shuffled Objects 27.0 to 39.0; Gemma2-9B GSM8K 86.5 to 86.9. Failure mode on small models: Qwen3-1.7B on GSM8K fell from 73.8 to 59.0 because it opened `{` too early. Cost is about 10-20 extra tokens. — [arXiv HTML](https://arxiv.org/html/2601.07525v1)
- Gemini structured output guarantees schema-valid JSON but **not semantically correct values**, and the docs say to validate in application code. Supported: enum, anyOf (oneOf is treated as anyOf), $ref, minItems/maxItems, minimum/maximum. Ignored or stripped: allOf, conditional required, minLength/maxLength, uniqueItems. Large or deeply nested schemas can be rejected with 400 INVALID_ARGUMENT. Advice: flatten nesting, reduce optional fields and unions, write clear descriptions. — [Gemini structured output docs](https://aistudio.google.com/docs/structured-output)
- Workers AI JSON mode (`response_format: json_schema`, OpenAI-compatible) is listed only for some models: llama-3.3-70b-instruct-fp8-fast, llama-3-8b, llama-3.1-8b, hermes-2-pro-mistral-7b, deepseek-coder-6.7b, deepseek-r1-distill-qwen-32b. It does **not guarantee compliance** and can return "JSON Mode couldn't be met". It does not support streaming. — [Cloudflare docs](https://developers.cloudflare.com/workers-ai/features/json-mode/)

**Chain-of-thought and plan-then-fill for extraction**
- PhyDrawGen: a five-step chain-of-thought plus self-check before the JSON raised extraction-driven constraint satisfaction from 58.8% to 80.8% (n=32). — [PhyDrawGen HTML](https://arxiv.org/html/2605.30512v1)

**Few-shot with similar examples**
- PhysQA: GPT-3.5 went from 49.3% zero-shot to 73.2% when shown similar solved problems. — [arXiv](https://arxiv.org/abs/2309.08182)
- Autoformalisation: zero-shot GPT-4o failed every problem; few-shot with solved examples and a list of common mistakes made it work. — [arXiv HTML](https://arxiv.org/html/2509.21840v1)
- Semantic parsing: retrieving exemplars whose *outputs* resemble a draft prediction (Generate-and-Retrieve) gave state-of-the-art low-resource results. Diversity of structures in the demonstrations matters for compositional generalisation. NAACL 2024 found that demonstrations helped Codex but could distract weaker models. — [COLING 2022](https://aclanthology.org/2022.coling-1.438); [NAACL 2024](https://aclanthology.org/2024.naacl-long.19.pdf)

**Validator feedback and repair loops**
- Autoformalisation: parser errors turned into short feedback strings, up to 3 revisions, best-of-5 sampling; o3 reached 70%. — [arXiv HTML](https://arxiv.org/html/2509.21840v1)
- PhyDrawGen: the propose-verify loop with a fine-tuned 3B VLM recovered VCSR from 48.8% to 61.7% on perturbed inputs (clean ceiling 68.0%), with 78% converging within 5 iterations. — [PhyDrawGen HTML](https://arxiv.org/html/2605.30512v1)
- A verifier is only as good as its spec: checked against the model's own misreading, it passes the error through. — [arXiv 2605.09360](https://arxiv.org/abs/2605.09360)

**Self-consistency and voting**
- Text-to-SQL: majority vote over *execution results*, not over the generated text, beats plain self-consistency (SQLPrompt). Execution-similarity MBR lets smaller models match larger ones (Query and Conquer). Gains level off past some number of samples. — [SQLPrompt](https://ar5iv.labs.arxiv.org/html/2311.02883); [Query and Conquer](https://arxiv.org/html/2503.24364v1)
- Plain self-consistency only works when answers are closed-form and unique; Universal Self-Consistency addresses free-form outputs. — [USC](https://arxiv.org/pdf/2311.17311)

### Inferences
- For SUVAT, "vote on execution" means: sample 3-5 recipes, have the engine run each one, and group them by the engine's outputs (trajectory, asked values). Choose the largest group. Two recipes that differ in wording but give the same motion count as agreement. This is cheap because the engine is local and deterministic.
- The order that best fits the evidence: (1) the model paraphrases the situation in a fixed plain-English template ("Who moves: … Relative to: … Starts at: … Phases: … Ends when: … Asked: …"); (2) it fills the schema under constrained decoding, with enums for registry pieces; (3) the engine validates, and errors go back as short strings (max 2-3 repairs); (4) optionally vote across samples on engine outputs. Step 1 gives the model room to reason, which addresses the Let-Me-Speak-Freely concern. Step 3 is the part the literature shows matters most.
- Keep the schema flat and enum-heavy for Gemini; nested anyOf/allOf is ignored or rejected. Do not rely on Workers AI JSON mode for Gemma: Gemma is not on the supported list (as of the docs fetched today), so validate and repair in code.
- Retrieve 3-6 worked examples (question to recipe) from SUVAT's own library of 52+ past-paper scenarios, chosen for similar structure rather than similar wording. This is the closest analogue to the PhysQA few-shot gain.

### Gaps
- No direct measurement found of paraphrase-then-structure ("two-pass") for physics specifically. The evidence is indirect (Thinking Before Constraining, PhyDrawGen's chain-of-thought ablation).
- No numbers for Gemma or Gemini Flash-Lite on any physics extraction task.

## 4. When fine-tuning a small model is worth it

### Takeaway
Reports from 2025-2026, mostly preprints and vendor case studies, consistently show that small models (1-7B) fine-tuned on synthetic data from a stronger teacher can match or beat the teacher on narrow structured-extraction tasks. Some used as few as 100-1,000 examples per task, and fine-tuning also fixes JSON validity. Nothing physics-specific was found. The case for SUVAT is plausible but unproven.

### Cited Findings
- Atos / Red Hat (Oct 2026, vendor case study): GPT-4.1 generated synthetic training data; a fine-tuned 1B model beat GPT-4.1 on the task. Fine-tuned Phi-4 Mini and Qwen2.5-7B reached 99% JSON validity against GPT-4.1's 96%, up from about 1% for untuned Phi-4 Mini. — [Red Hat Developer](https://developers.redhat.com/articles/2026/10/27/smaller-model-sharper-insights-how-atos-approached-structured-outputs)
- Extract-0 (preprint): a 7B model trained on 280,128 synthetic examples scored 0.573 mean reward against GPT-4.1's 0.457 on 1,000 extraction tasks (the authors' own benchmark). — [arXiv](https://arxiv.org/html/2509.22906v1)
- ETLCH (preprint): a 1B LLaMA with LoRA on 100-1,000 samples per task for JSON and knowledge-graph extraction beat strong baselines on most metrics. — [arXiv](https://arxiv.org/pdf/2509.08381v1)
- ScrapeGraphAI-100k (preprint): Qwen3-1.7B distilled from GPT-5-nano labels reached key F1 0.8866 against 0.8915 for a 30B reference. — [arXiv](https://arxiv.org/pdf/2602.15189)
- Sub-1B on-device distillation (2026 preprint): whether a small model is good enough depends on the field, giving a per-field routing map rather than a blanket verdict. Results also depend on which teacher is used. — [arXiv](https://arxiv.org/pdf/2607.08268)
- PhyDrawGen fine-tuned only a 3B VLM *verifier*, not the extractor, and supervised fine-tuning lifted correction from 48.8% to 61.7%. — [PhyDrawGen HTML](https://arxiv.org/html/2605.30512v1)
- SimuScene: RL with VLM-judged video rewards improved text-only LLMs at physics animation code (no figures in the abstract). — [arXiv](https://arxiv.org/abs/2602.10840)

### Inferences
- Fine-tuning becomes worth it once (a) the schema is stable, (b) there is an engine-validated synthetic set, and (c) prompting with retrieval and repair plateaus. SUVAT already has a strong teacher available (Claude on the Max plan, or Gemini Pro) and a deterministic engine that can **filter the teacher's labels**: keep only recipes that run and reproduce the mark-scheme answers. That gives clean data of the kind the extraction papers used. Order of magnitude from the reports above: hundreds to a few thousand pairs per schema version.
- A LoRA-tuned Gemma or Qwen of 1-4B could run free in-browser (WebGPU) or on Workers AI if Cloudflare supports LoRA adapters for that model. Worth checking, but not verified here.

### Gaps
- No physics word-problem extraction fine-tune with reported accuracy was found.
- Whether Workers AI serves custom LoRA adapters for Gemma was not verified in this pass.

## 5. How commercial tutors and tools parse problems

### Takeaway
Little is public. Wolfram|Alpha says outright that it cannot parse arbitrary word problems. Photomath relies on human-curated solutions matched to textbook problems. No vendor documents a general physics-scene parser.

### Cited Findings
- Wolfram|Alpha handles a narrow class of word problems (objects gained, lost or exchanged). A Wolfram community post says it does not have the capability of parsing arbitrary word problems, and names NLP plus "chaining" computations as the obstacles. — [Wolfram blog](https://blog.wolframalpha.com/?p=19273); [Wolfram Community](https://community.wolfram.com/groups/-/m/t/256266)
- Photomath Plus covers word problems for many English textbooks with solutions written by "a team of highly skilled mathematicians and math educators". Scans it cannot match are queued for humans. — [Photomath help](https://support.google.com/photomath/answer/14334648?hl=en)
- The classic academic framing (MIT, 2014) treats word problems as semantic parsing into equation templates. — [MIT News](https://news.mit.edu/2014/computer-system-automatically-solves-word-problems-0502)

### Inferences
- Commercial tools lean on curated libraries plus matching, which is what SUVAT's past-paper library already is. A hybrid approach is consistent with industry practice: retrieve the nearest library scenario, then let the LLM adapt its parameters or phases.

### Gaps
- Nothing public was found on how Khanmigo, Socratic or Brainly parse physics problems; they appear to be general LLM chat. This was not searched in depth.
