# Verifying that an AI-composed scene correctly depicts a mechanics question (research notes, 30 Dec 2026)

Scope: (a) render → vision-model critique → repair loops, (b) automatic test generation and evaluation of text-to-scene systems, (c) using the engine itself as a verifier. Free to run. About 17 searches and fetches. Where a figure comes from one preprint or a third-party page, that is said.

## 1. Published self-refinement loops for generated visuals, and how reliable VLM judges are

### Takeaway
Render, critique and repair loops do work for generated graphics. SceneCraft, MatPlotAgent and DeTikZify all report gains. The best-supported design is **constraints first, then render**: the LLM writes relations and a solver places the objects (Holodeck), not free pixel critique. VLM judges are weak on the things SUVAT most needs. They struggle with fine geometry such as touching or crossing lines, with physical dynamics and with object correspondence. They also carry documented biases. Free-form critique can make already-good figures worse.

### Cited Findings
- **SceneCraft (ICML 2024).** An LLM planner builds a scene graph of spatial constraints, and an LLM writes Blender Python. An inner loop renders the scene, a vision-LLM reviewer critiques the render and edits the script, and the cycle repeats. An outer loop gathers repeated functions into a reusable skill library ("library learning"), so the system improves without fine-tuning. It reports a 45.1% and 40.9% CLIP-score improvement over BlenderGPT. — [SceneCraft, arXiv 2403.01248](https://arxiv.org/html/2403.01248v1); [PMLR v235](https://proceedings.mlr.press/v235/hu24g.html)
- **Follow-ups to SceneCraft.** LL3M (2025) adds a critic agent that compares renders with the prompt, and a separate *verification agent* that checks each suggested fix was actually applied. A 2026 planner–actor–critic framework feeds a structured critique back into a to-do list. — [LL3M, arXiv 2508.08228](https://arxiv.org/html/2508.08228v1); [arXiv 2601.05016](https://arxiv.org/html/2601.05016v1)
- **Holodeck (CVPR 2024).** GPT-4 does not place objects. It proposes *spatial relational constraints*, and a solver works out the layout. In human rankings of top-down layouts (judged on out-of-bounds placement, collisions, reachable space and realism), the constraint method beat the alternatives, including an LLM that writes absolute coordinates (LayoutGPT-style), in bathrooms, bedrooms and living rooms. Kitchens were a tie. Holodeck 2.0 (2025) uses VLMs to derive constraints iteratively and is evaluated by humans and CLIP. — [Holodeck, arXiv 2312.09067](https://arxiv.org/html/2312.09067v2); [Holodeck 2.0, arXiv 2508.05899](https://arxiv.org/html/2508.05899v2)
- **MatPlotAgent (2024).** A code agent writes the plot and a multimodal "visual agent" critiques the rendered draft. On MatPlotBench, adding the visual agent raised GPT-4 from 48.86 to 56.73 and GPT-3.5 from 38.03 to 43.48. The paper's table captions disagree on whether GPT-4V or Gemini Pro Vision was the critic. PlotGen (2025) notes that it struggles where exact numbers and label alignment matter. — [MatPlotAgent, arXiv 2402.11453](https://arxiv.org/html/2402.11453v3); [PlotGen, arXiv 2502.00988](https://arxiv.org/html/2502.00988v1)
- **"When Visual Critique Helps and Hurts" (single author, 28 Nov 2026).** Free-form critique mixes what the model saw with what it wants to change, and can call a plot mostly correct while missing a wrong value mapping. A two-stage *structured* critic ("first describe the figure, then turn the diagnosis into repair instructions") raised mean rubric scores on all three backbones. Only the Gemini 3 Flash gain was statistically clear, though. The gains came from low-scoring or broken figures, and **already-strong figures were damaged by over-editing**. — [arXiv 2611.38442](https://arxiv.org/abs/2611.38442) (new single-author preprint, so weak evidence)
- **DeTikZify (NeurIPS 2024 spotlight).** It turns figures and sketches into TikZ, compiles them, and uses its own vision encoder's similarity between the target and the compiled output as the reward for an MCTS search. No extra training is needed, and it beat Claude 3 and GPT-4V. The slides say it was still improving after 10 minutes of search. — [arXiv 2405.15306](https://arxiv.org/abs/2405.15306v3); [NeurIPS slides](https://neurips.cc/media/neurips-2024/Slides/94474.pdf); [RLSF blog](https://jonasbelouadi.github.io/blog/2025/rlsf)
- **VLMs miss fine geometry.** On BlindTest (2024 models), VLMs counted intersections between two line plots at about 41–76% against a 33% chance rate. They decided whether two circles overlap or touch at about 73–93%. The overall average was 58.07% (best: Sonnet-3.5 at 77.84%). Accuracy reached nearly 100% once the shapes were well separated. The authors compare it to "a person with myopia". — [VLMs are blind, arXiv 2407.06581](https://arxiv.org/html/2407.06581v4)
- **VLMs are weak on physical dynamics.** PhysBench (ICLR 2025) has 10,002 video, image and text items. Most of the 75 VLMs tested score about 40%, and the best (GPT-4o) scores 49.49%, far below humans. The weakest areas are scene understanding and physics-based dynamics. The PhysAgent add-on, which pairs the VLM with vision tools, gave +18.4% for GPT-4o. — [PhysBench, arXiv 2501.16411](https://arxiv.org/pdf/2501.16411)
- **Spatial benchmarks agree.** SpatiaLab (ICLR 2026) and Tri-Bench (Dec 2025) find systematic failures in depth, occlusion and 3D geometry. Tri-Bench finds models read the 3D world as 2D projections, with a bias towards the majority class. An occlusion and reflection benchmark (2026) found accuracy fall from 53–97% to 6–45% under occlusion and below 7% for reflections. — [arXiv 2602.03916](https://arxiv.org/html/2602.03916); [Tri-Bench, arXiv 2512.08860](https://arxiv.org/html/2512.08860v1); [arXiv 2605.20448](https://arxiv.org/html/2605.20448)
- **Judges are biased.** FRAME (EMNLP 2025) shows that visual manipulations reliably sway LVLM judges of text-to-image output. Chain-of-thought and debiasing prompts reduce some biases but do not remove them. VIABLE (2026 preprint) found the best judge (GPT-5.4) only 52.6% accurate at diagnosing single failures, with 94.2% self-preference. Qwen3-VL-8B showed 87.8% self-preference. VIABLE warns that a judge can be "reproducible while reproducibly wrong". MM-JudgeBias (ACL 2026) calls compositional bias systemic, even in reasoning models. — [Fooling the LVLM Judges, arXiv 2505.15249](https://arxiv.org/html/2505.15249v2); [VIABLE, arXiv 2605.31351](https://arxiv.org/html/2605.31351); [MM-JudgeBias, ACL 2026](https://aclanthology.org/2026.acl-long.1162.pdf); [Seeing Isn't Believing, arXiv 2604.21523](https://arxiv.org/pdf/2604.21523)

### Inferences
- For SUVAT, Holodeck's lesson matters more than SceneCraft's. The LLM should emit *relations* such as "ball starts at the car window", "ball inherits the car's velocity" and "camera follows car". Deterministic code should resolve these into positions and velocities. The vision critic is then a last check for problems only a picture shows (scale, overlap, legibility, "does this look like a car"). It is not the main way physics errors get caught.
- The structures most likely to be wrong in SUVAT scenes are a ball touching a car window, a trajectory crossing a wall top, and contact with the ground. These are exactly where BlindTest and the SimuScene judge errors (see section 3) show VLMs failing. Checks of that kind should be done by the engine numerically (section 4), not by a VLM.
- Use the structured "describe, then prescribe" critic, and only call it when a cheap check has already flagged a problem. If every scene goes through the critic, the evidence predicts good scenes will be over-edited. LL3M's separate "was the fix applied" check is cheap and worth copying.
- SceneCraft's outer loop maps onto SUVAT's existing kits and registry. Fixes that keep recurring should become new kit pieces or rules, not new prompts.

### Gaps
- I did not verify LLM4SVG, Chat2SVG, VisProg, Sketch-of-Thought or a "visual self-refine" paper in this pass, so nothing about them is cited here.
- I found no study of VLM judges on *educational physics diagrams* or animated 2D canvases specifically. The reliability figures above come from natural images, plots, triangles and simulation videos.
- None of the bias figures cover Gemini 3 Flash or Gemma 3 as judges on diagram content.

## 2. Free vision models that could act as the critic, and their limits

### Takeaway
The free options are thin and change month to month. The official Google rate-limit page (fetched 30 Dec 2026) lists **no free-tier limits for any Flash, Flash-Lite or Gemma model**. Community reports say Flash free quota fell to 20 requests per day, which matches the app's own "20/day" note. Cloudflare Workers AI gives 10,000 neurons per day, which is roughly a hundred-odd small vision calls, and that allowance is shared with the live site. A judge you can rely on at scale therefore has to be local (Qwen-VL class) or a build-time run on the Max plan, not a per-student API call.

### Cited Findings
- Google's rate-limit page (now redirected to aistudio.google.com/docs/rate-limits, with no date) lists free limits only for models such as Gemini Live and Transcribe. **No free limits appear for Flash, Flash-Lite or Gemma.** It says limits "are not guaranteed", apply per project, and are tighter for preview models. Daily quotas reset at midnight Pacific. — [AI Studio rate limits](https://aistudio.google.com/docs/rate-limits); [older docs copy](https://ai.google.dev/gemini-api/docs/rate-limits)
- A developer-forum thread reports the free Flash limit cut from 250 to 20 requests per day. It is undated in the search snippet. A third-party guide claims 1,500 RPD. **These sources conflict**, and the official page is silent. — [Google AI forum](https://discuss.ai.google.dev/t/do-they-really-think-we-wouldnt-notice-a-92-free-tier-quota/111262); [third-party guide](https://fast.io/resources/gemini-daily-limit/)
- **Workers AI** gives 10,000 free neurons per day, reset at 00:00 UTC, after which calls fail. Image inputs are turned into tokens for billing. Models priced in neurons per million input/output tokens:
  - `@cf/meta/llama-3.2-11b-vision-instruct`: 4,410 / 61,493
  - `@cf/google/gemma-3-12b-it`: 31,371 / 50,560
  - `@cf/meta/llama-4-scout-17b-16e-instruct`: 24,545 / 77,273
  - `@cf/mistralai/mistral-small-3.1-24b-instruct`: 31,876 / 50,488

  The pricing page does not say which of these accept images. Only Llama 3.2 Vision has "vision" in its name. — [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- **Qwen3-VL on OpenRouter** looks paid (30B-A3B: $0.13/M in, $0.52/M out). A third-party site lists a free Qwen 2.5 VL 72B at 20 requests per minute and 50 per day, which may be stale. — [OpenRouter Qwen3-VL 30B](https://openrouter.ai/models/qwen/qwen3-vl-30b-a3b-instruct); [free-llm.com](https://free-llm.com/models/openrouter/qwen-2-5-vl-72b-instruct-free-)
- **Qwen is a credible open judge.** Qwen2.5-VL-72B was the best of the VLM judges SimuScene tested, agreeing with humans 87.8% of the time (human–human agreement was 87%). Soft-TIFA with Qwen3-VL-8B as the VQA model reached 94.5% AUROC on GenEval 2, against 92.4% for VQAScore and 91.6% for TIFA. — [SimuScene, arXiv 2602.10840](https://arxiv.org/html/2602.10840); [Soft-TIFA, arXiv 2512.16853](https://arxiv.org/html/2512.16853v1)

### Inferences
- Rough budget, my own arithmetic and not measured: one Gemma-3-12B call with about 2,000 input tokens (image plus prompt) and 300 output tokens costs about 63 + 15 ≈ 80 neurons. That is about 125 calls per day if the whole allowance were free. The live question reader shares this allowance, and the project note caps local QA at 30 calls per day. So Workers AI vision cannot carry a critique loop per student.
- In practice: (1) run the VLM critic **offline, at build time**, through Claude on the Max plan, or a local Qwen3-VL-8B or 32B if the laptop has a GPU (not checked); (2) online, use only the deterministic checks in section 4, plus at most one optional VLM call when the deterministic checks are unsure.
- In-browser VLMs (for example SmolVLM or Qwen-VL on WebGPU) were not researched here. On BlindTest-type evidence, small models would be weaker still at contact and overlap judgements.

### Gaps
- I could not get an official current free RPD for Gemini 3 Flash or Flash-Lite with images. Check AI Studio's per-project quota page while logged in.
- I could not confirm which Workers AI models accept images, beyond Llama 3.2 Vision.
- I did not check what hardware the user has for local Qwen3-VL.

## 3. Question-decomposition evaluation, rule checks from the scene IR, and physics consistency

### Takeaway
The standard method is: break the text into atomic yes/no questions arranged as a dependency graph (DSG), then answer them against the render. Its best physics-video version, SimuScene, reaches about human-level agreement with a 72B open VLM. Its main failure modes are object correspondence, qualitative dynamics and things out of frame. SUVAT can answer most of those questions **from its own scene IR and the engine's trajectories**, without looking at pixels at all. The VLM is only needed for questions that are purely about appearance.

### Cited Findings
- **DSG (ICLR 2024).** An LLM turns the prompt into atomic tuples (entities, attributes, relations), builds a DAG of dependencies between them, and writes one question per node. A VQA model answers them. If a parent question is answered "no", its children are skipped, which avoids contradictory answers. The score is the mean over the questions answered. DSG-1k (1,060 prompts) and the code are public. It was built to fix hallucinated, duplicated and contradictory questions in TIFA and VPEval. — [DSG, arXiv 2310.18235](https://arxiv.org/html/2310.18235v4); [github.com/j-min/dsg](https://github.com/j-min/dsg)
- **Which metric to trust depends on the task.** A 2025 study of 12 metrics on T2I-CompBench++ found VQAScore best on 2D spatial relations and DSG best on 3D spatial relations, with no single metric consistently best. GenAI-Bench (1,600 prompts) has a spatial-relation category, and VQAScore (CLIP-FlanT5) was state of the art there. — [Evaluating the Evaluators, arXiv 2509.21227](https://arxiv.org/html/2509.21227v2); [GenAI-Bench, arXiv 2406.13743](https://arxiv.org/pdf/2406.13743v3.pdf)
- **SimuScene (Feb 2026)** applies question decomposition to physics. GPT-4o wrote the visual verification questions, and DeepSeek-R1 checked that they covered the motion. The code is run and rendered to video, and Qwen2.5-VL-72B answers each question true or false. A scene passes only if **every** answer is true. The judge agreed with humans 87.8% of the time, against 69.1% for a text-only LLM judge. Of the 252 times the judge and humans disagreed, the causes were object correspondence (36%), qualitative dynamics (35%), motion out of frame (19%), contact or suspension (6%) and direction (4%). — [SimuScene, arXiv 2602.10840](https://arxiv.org/html/2602.10840)
- **Rubric judges vs simpler metrics.** SimBench (PyChrono digital twins) found a rubric-based judge tracked Pass@1 better than compile-only or text-similarity metrics. — [SimBench, arXiv 2408.11987](https://arxiv.org/pdf/2408.11987)

### Inferences
- **A SUVAT version of DSG, which needs no VLM for most checks.** From the student's text, a strong model (offline) or the reader (online) produces atomic, typed assertions. For example:
  - `exists(car)`, `exists(ball)`
  - `moving(car, +x, 20 m/s)`
  - `starts_at(ball, car.window)`, `height(car.window) ≈ 1.2 m`
  - `released_at(ball, t=0)`, `initial_velocity(ball) = car.velocity + throw_velocity`
  - `frame(ground)`, `lands_on(ball, ground)`

  Each assertion is checked against the compiled recipe and the engine's sampled trajectory, as in DSG with parents gating children. Only appearance questions go to a VLM, such as "is the car drawn as a car?", "do labels overlap?" or "is the ball visible at release?".
- **IR rule checks** for the failure types the brief lists:
  - *Wrong thing moving*: the set of bodies with non-zero velocity must match the set of movers in the text.
  - *Wrong starting point*: the attachment graph must place the ball's position at t=0 within ε of the anchor.
  - *Moving frame ignored*: if A is attached to B and released, then v_A(0) = v_B(0) + v_rel. Assert this numerically from the engine, at the frame either side of release.
  - *Absurd scale*: compare each object's bounding size with a table of real sizes (car about 4.5 m, ball about 0.2 m, person about 1.7 m), within a tolerance.
  - *Label overlap*: intersect the label bounding boxes the layout code already knows. This is better than reading a screenshot.
- **Physics consistency checks the engine can run on itself:**
  - Energy and momentum: KE + PE stays constant with no drag.
  - The horizontal component of a projectile stays constant in the ground frame.
  - Changing frame by a Galilean boost leaves the relative motion unchanged.
  - Collision times agree with the drawn contact frame.
  - Values shown on screen match `js/core` output, which rule 4 already requires.
- SimuScene's "out of frame" (19%) and "object correspondence" (36%) judge errors match SUVAT's risks of a camera that does not follow and a misidentified mover. Both are cheaper and more reliable to check from the IR (camera bounds contain the trajectory; the mover's id matches the text entity) than from pixels.

### Gaps
- I did not fetch TIFA, VIEScore or VPEval directly. They are mentioned only via secondary sources above.
- I found no published work on question decomposition for *exam-style mechanics* text specifically.

## 4. Building a benchmark of unusual mechanics scenarios, and offline versus online verification

### Takeaway
Synthetic generation by a strong model, with a second model checking coverage, is now the standard way to get thousands of physics scenarios. SimuScene built 7,659 this way and tests on 334. Frontier models still only pass about 21.5% of first attempts when writing whole simulations themselves, which supports SUVAT's design: the model writes a recipe and the engine computes. Verification should be mostly offline (benchmark and regression gate at build time), with cheap deterministic checks online.

### Cited Findings
- **How SimuScene was built.** 7,659 synthetic scenarios across 5 domains and 52 concepts (7,325 train, 334 test). GPT-4o combined basic setups with extra conditions and wrote the questions, and DeepSeek-R1 reviewed coverage. Best frontier Avg@8 was 21.5% (DeepSeek-R1-0528). GPT-5-medium reached 59.9% Pass@8. An RL-trained 32B model reached 36.9% Avg@8 and 72.2% Pass@8, with the render-and-VLM verdict as its reward. Most models' code ran and rendered, but "few match the described dynamics". — [SimuScene, arXiv 2602.10840](https://arxiv.org/html/2602.10840)
- VisPhyWorld (2026) argues that executable simulation code is a more testable measure of physical understanding than text answers, and names PhyGenBench among recent physics-video benchmarks. — [VisPhyWorld, arXiv 2602.13294](https://arxiv.org/pdf/2602.13294v2)
- An earlier study of LLMs writing research-grade simulations (REBOUND, MESA, Dedalus) found frequent physics and coding errors. — [arXiv 2312.02091](https://arxiv.org/pdf/2312.02091)
- **Benchmark sizes for reference.** DSG-1k has 1,060 prompts, GenAI-Bench 1,600, PhysBench 10,002 items, SimuScene's test set 334, and SpatiaLab 1,400 questions. — sources as cited above.

### Inferences
- **A benchmark sized for SUVAT**, in three layers:
  1. **Gold set, about 150–300.** The 75 past-paper scenarios already checked against mark schemes, plus textbook and "unusual" variants written by hand with the expected IR assertions.
  2. **Synthetic set, about 1,000–3,000.** Use Claude on the Max plan to combine primitives (movers: car, train, lift, boat, conveyor, crane, aircraft; actions: throw, drop, release, launch, collide; frames: ground or moving; settings: cliff, bridge, ramp). Have a second pass write the atomic assertions, as SimuScene does.
  3. **Adversarial set.** Phrasings designed to cause the known failures: "thrown *backwards* from the train", "dropped from a *rising* lift", "relative to the car".

  SimuScene's 334-scenario test set suggests a few hundred is enough to rank pipeline variants.
- **Metrics:**
  - Strict all-assertions-pass rate (SimuScene style).
  - Per-category pass rate: frame, start, mover, scale, layout.
  - Engine-consistency pass rate.
  - Over-edit rate: how often a scene that was correct got worse after a repair. This is from arXiv 2611.38442.
  - On a sample of about 50 per release, a human-vs-judge agreement figure, so judge reliability is measured and not assumed.
- **Offline vs online:**
  - At build time / CI, run the whole benchmark through the reader, then the IR assertions, then the engine checks, then a headless render, then the structured VLM critic (Claude or local Qwen-VL). Turn every recurring fix into a kit, rule or prompt example (SceneCraft's outer loop).
  - Per student, run only the deterministic IR and engine checks, which cost nothing and take milliseconds. If a check fails, repair automatically by sending the failed assertion back to the reader once. Do not add a VLM call, given the 20-RPD and 10k-neuron ceilings.

### Gaps
- I did not verify the PhysGen (ECCV 2024, image-to-video physics), PhyBench or Physion papers in this pass. Only PhysBench and SimuScene are cited first-hand.
- I found no published guidance on how many scenarios are needed for statistically meaningful comparisons in *this* domain. The sizes above are by analogy.
- I did not measure the real pass rate of SUVAT's current reader or composer on unusual scenarios. That is the first thing a gold set would tell us.
