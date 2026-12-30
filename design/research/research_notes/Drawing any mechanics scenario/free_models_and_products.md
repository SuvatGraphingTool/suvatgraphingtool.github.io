# Free models, infrastructure and prior products for "read any mechanics question and draw it" (researched 30 Dec 2026)

Scope note: SUVAT's worker today references `@cf/google/gemma-4-26b-a4b-it` and Gemini `2.5-flash-lite`, `3.1-flash-lite`, `3.5-flash-lite`, `3.6-flash`, `3.8-flash` (grep of `worker/`, 30 Dec 2026). The findings below bear directly on whether those routes are allowed for an under-18, UK audience.

## 1. Gemini API free tier (models, limits, structured output, vision, data terms, under-18, UK/EEA, Deep Research)

### Takeaway
The Gemini API's own terms (effective 23 Mar 2026) say the API may not be used in a service "directed towards or likely to be accessed by" under-18s. They also say apps offered to users in the UK, EEA or Switzerland must use **Paid Services only**. Free-tier prompts are used for training and may be read by human reviewers. So for SUVAT, a UK site used by A-level students, the Gemini free tier is ruled out by the terms. Even the paid tier appears to be barred by the under-18 clause. The free models and their prices are known, but Google no longer publishes per-model free RPD for text models; the numbers live only on the AI Studio dashboard.

### Cited Findings
- Terms effective **March 23, 2026**: "You must be 18 years of age or older to use the APIs." The Services may not be used in a service "directed towards or is likely to be accessed by individuals under the age of 18." — [Gemini API Additional Terms](https://aistudio.google.com/docs/terms)
- Same terms: apps made available to users in the EEA, Switzerland or the UK must use only Paid Services ("You may use only Paid Services when making API Clients available to users in the European Economic Area", with the same restriction for CH and UK). For those users, paid-tier data terms apply to all services. — [Gemini API Additional Terms](https://aistudio.google.com/docs/terms)
- Unpaid Services: Google "uses the content you submit … and any generated responses to provide, improve, and develop" its products. "Human reviewers may read, annotate, and process your API input and output." "Do not submit sensitive, confidential, or personal information to the Unpaid Services." — [Gemini API Additional Terms](https://aistudio.google.com/docs/terms)
- The pricing page (fetched 30 Dec 2026) lists these models as **"Free of charge" on the Free tier**, with the free tier marked as used to improve products: Gemini Helium, Gemini 4 Hydrogen, Gemini 3.8 Flash, Gemini 3.6 Flash, Gemini 3 Flash Preview, Gemini 3.5 Flash-Lite, Gemini 3.1 Flash-Lite and Gemini 2.5 Flash-Lite. These have **no free tier**: Gemini Carbon, Gemini Neon and Gemini 3.1 Pro Preview. — [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- Paid prices per 1M tokens, input / output:
  - 3.1 Flash-Lite: $0.25 / $1.50
  - 3.5 Flash-Lite: $0.30 / $2.50
  - 2.5 Flash-Lite: $0.10 / $0.40
  - 3.6 and 3.8 Flash: $0.75 / $3.75 through 31 Dec 2026, then $1.50 / $7.50 from 1 Jan 2027
  - 3.1 Pro Preview: $2.00 / $12.00 (prompts up to 200k tokens)

  — [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- The rate-limits page (no date) gives **no free-tier RPM/TPM/RPD for any text model (Flash, Flash-Lite, Pro, Gemma)**. It points to the AI Studio dashboard instead. Other notes on that page:
  - "Rate limits are applied per project, not per API key."
  - RPD resets at midnight Pacific.
  - "Rate limits are more restricted for experimental and preview models."
  - Free tier needs an active project, and "some projects need verification."
  - The free-tier figures it does list are for other models: Gemini Decision 1/2 at 200 RPM / 10,000 RPD, Gemini Live 1 at 5 RPM / 20 RPD, and Nano Banana 3 and Lyria 4 "not supported" on Free.

  — [Rate limits](https://aistudio.google.com/docs/rate-limits.md.txt)
- A developer forum post reports a Flash free-tier daily limit cut from 250 RPD to 20 RPD (undated in the results). This matches SUVAT's own memory note of a "20/day free limit". — [Google AI forum](https://discuss.ai.google.dev/t/do-they-really-think-we-wouldnt-notice-a-92-free-tier-quota/111262)
- **Deep Research via API**: Google's announcement says Deep Research and Deep Research Max launched in public preview "via paid tiers" of the Gemini API, through the Interactions API. No source confirms free-tier access. — [Google blog: Deep Research Max](https://blog.google/innovation-and-ai/models-and-research/gemini-models/next-generation-gemini-deep-research/); [Interactions API GA](https://blog.google/innovation-and-ai/technology/developers-tools/interactions-api-general-availability)
- Third-party estimate of about $1–3 per Deep Research task (unverified against Google's pricing). — [tokencost.app](https://tokencost.app/blog/gemini-deep-research-agent-cost)
- A forum post says Interactions API data is retained for 1 day on the free tier and 55 days on paid. — [Google AI forum](https://discuss.ai.google.dev/t/deep-research-agent-api-questions-for-rate-limitsand-costs/111904)

### Inferences
- Reading the terms literally, SUVAT's current Gemini free-tier calls break two clauses: under-18 audience, and UK users on unpaid services. The paid tier fixes the UK and data-training clauses but **not** the under-18 clause. A lawyer should read this, but on the face of it Gemini (free or paid, via AI Studio) is not a clean production route for a student-facing app. Vertex AI has separate enterprise terms, but those are paid.
- Gemini remains fine for **offline** work done by the owner, who is an adult: precomputing scenarios or running Deep Research in the consumer Gemini app. The constraint applies to what end-users' prompts are sent to.
- Structured output and vision were not re-verified on the pages fetched. Both are long-standing Gemini API features, but this is a gap for the late-2026 model list.

### Gaps
- Exact free RPD/RPM for 3.x Flash / Flash-Lite as of Dec 2026: not published in the docs, only on the dashboard.
- Whether Vertex AI or Google Workspace for Education terms allow under-18 use of Gemini models through an API: not researched.
- The odd model names (Carbon, Neon, Helium, Hydrogen) appear on the pricing page as fetched. I could not confirm which one is which generation.

## 2. Cloudflare Workers AI (free allocation, models, JSON mode, vision, AI Gateway caching)

### Takeaway
Workers AI gives **10,000 Neurons a day free** (reset 00:00 UTC). Gemma 4 26B-A4B is cheap in Neurons, supports vision and function calling, and has a 256k context. That is roughly 200–400 reader calls a day free, depending on prompt length. Cloudflare's documented JSON Mode covers only a handful of older models. AI Gateway caching is exact-match only, so it helps only for identical requests.

### Cited Findings
- Free allocation: 10,000 Neurons/day. Above that requires Workers Paid at $0.011 per 1,000 Neurons. Resets at 00:00 UTC. Page modified 2026-12-23. — [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- Neurons per 1M tokens, input / output — [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/):
  - gemma-4-26b-a4b-it: 9,091 / 27,273
  - gemma-3-12b-it: 31,371 / 50,560
  - qwen3-30b-a3b-fp8: 4,625 / 30,475
  - gpt-oss-20b: 18,182 / 27,273
  - gpt-oss-120b: 31,818 / 68,182
  - llama-4-scout-17b-16e: 24,545 / 77,273
  - llama-3.3-70b-fp8-fast: 26,668 / 204,805
  - mistral-small-3.1-24b: 31,876 / 50,488
  - qwen3.8-27b: 40,909 / 290,909
  - llama-3.2-11b-vision: 4,410 / 61,493
- Several DeepSeek, Kimi, GLM and Inkling models need a paid billing method. — [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- Gemma 4 26B-A4B on Workers AI: Vision supported, function calling supported, 256,000-token context. It has a `response_format` parameter, but the page does not state JSON-schema support. — [Model page](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/)
- JSON Mode (page modified 2026-09-14) is listed only for these models:
  - llama-3.3-70b-fp8-fast
  - llama-3-8b
  - llama-3.1-8b
  - hermes-2-pro-mistral-7b
  - deepseek-coder-6.7b
  - deepseek-r1-distill-qwen-32b

  It "doesn't support streaming", and schema adherence isn't guaranteed: it can return the error "JSON Mode couldn't be met". — [JSON Mode](https://developers.cloudflare.com/workers-ai/features/json-mode/)
- AI Gateway caching (modified 2026-12-24):
  - The cache key is a SHA-256 of provider, endpoint, model, auth header and the full body, so matching is exact only. Semantic caching is "planned".
  - TTL runs from 60 seconds to 1 month, and caching is off by default.
  - It works only for text and image responses.

  — [AI Gateway caching](https://developers.cloudflare.com/ai-gateway/features/caching/)

### Inferences
- Rough budget, my own arithmetic from the table above: a Gemma 4 call with about 3,000 input and 600 output tokens costs about 27 + 16 = 43 Neurons, so about 230 calls/day. Trimmed to about 1,500 in and 400 out, it costs about 25 Neurons, so about 400 calls/day. This is shared with the live site.
- Exact-match caching is nearly useless for free-text questions. A cache of your own, keyed on a normalised question or an embedding, is needed (see §5).
- I found no Cloudflare clause barring under-18 *end users* of a Workers AI-backed app. This was not specifically checked, so it is listed as a gap.

### Gaps
- Latency figures for Gemma 4 on Workers AI: not found.
- Whether Gemma 4's `response_format` enforces a JSON schema: not documented on the model page.
- Cloudflare Workers AI terms on minors and on data use: not fetched.

## 3. Other free API routes (Hugging Face, Groq, Cerebras, OpenRouter, Mistral)

### Takeaway
None of these is a strong production route for a free under-18 app:
- **Hugging Face**: no free inference credits for free accounts.
- **OpenRouter**: free models are capped at 50 requests a day, or 1,000 a day after a one-off purchase of $10 in credits.
- **Groq and Cerebras**: generous on paper, but the figures come from third-party compilations.
- **Mistral's free tier**: requires opting in to training use and a phone number.

Data and age terms for these were not verified.

### Cited Findings
- Hugging Face Inference Providers: **Free users get no monthly credits**, so use requires buying credits. PRO users get $2/month. hf-inference now focuses mostly on CPU models such as embeddings and BERT (as of July 2025). — [HF pricing docs](https://huggingface.co/docs/inference-providers/pricing)
- OpenRouter: accounts that have bought fewer than 10 credits get 50 `:free` requests/day; buying at least 10 raises this to 1,000/day. The cap is 20 RPM on free models. — [OpenRouter FAQ / limits](https://openrouter.ai/docs/api-reference/limits); [TrueFoundry](https://www.truefoundry.com/blog/openrouter-rate-limits-your-free-tier-depends-on-what-youve-already-paid)
- Groq free tier: llama-3.1-8b-instant at 30 RPM, 14,400 requests/day and 500,000 tokens/day ("copied from their docs on 2026-05-30"). Other sources say about 1,000 RPD for larger models. Groq's terms forbid circumventing free-tier limits. — [OpenRouter blog comparison](https://openrouter.ai/blog/tutorials/free-llm-apis-compared/); [Groq legal](https://console.groq.com/docs/legal/archive)
- Cerebras: sources conflict between "1M tokens/day free, 14,400 RPD" and a credits-only model. — [wetheflywheel](https://wetheflywheel.com/en/ai-model-access/free-llm-api-tiers-2026/); [OmniRoute FREE_TIERS](https://raw.githubusercontent.com/diegosouzapw/OmniRoute/main/docs/reference/FREE_TIERS.md)
- Mistral La Plateforme free tier: about 1B tokens/month at about 2 RPM. It requires opting in to training-data use and a phone number. — [free-llm-api-resources](https://www.mintlify.com/cheahjs/free-llm-api-resources/guides/choosing-provider); [OpenRouter blog](https://openrouter.ai/blog/tutorials/free-llm-apis-compared/)

### Inferences
- Groq (8B at 14,400/day) could serve as an overflow reader if its terms allow minors. Free tiers that train on prompts, such as Mistral and most OpenRouter `:free` models, look unsuitable for children's inputs.

### Gaps
- Age, training and data terms for Groq, Cerebras and OpenRouter free models: not verified from primary pages (search found no age clause).

## 4. In-browser models (Chrome Prompt API / Gemini Nano, WebLLM, transformers.js)

### Takeaway
Chrome's Prompt API (Gemini Nano) is now on the open web from Chrome 148, with JSON-schema `responseConstraint` and image input. Its hardware bar is high (more than 4 GB VRAM, or 16 GB RAM and 4 cores, plus 22 GB free disk). It does not run on ordinary Chromebooks, only Chromebook Plus, so typical school laptops are mostly excluded. WebLLM and transformers.js run small models over WebGPU with JSON mode (WebLLM), at about 60–90 tok/s on Apple M-series. Speed on low-end school hardware is undocumented.

### Cited Findings
- Prompt API (page updated **Oct 21, 2026**):
  - Available on the **web from Chrome 148**, and in extensions from Chrome 138.
  - The model is Gemini Nano, downloaded per first use, with size varying.
  - Hardware: GPU with more than 4 GB VRAM, *or* 16 GB+ RAM and 4+ cores; at least 22 GB free on the profile volume (the model is removed below 10 GB); an unmetered connection for the download.
  - OS: Windows 10/11, macOS 13+, Linux, and ChromeOS on Chromebook Plus only. "Chrome for Android, iOS, and ChromeOS on non-Chromebook Plus devices are not yet supported."
  - Structured output through a JSON Schema in `responseConstraint`.
  - `expectedInputs` accepts image input; output is text only.
  - Languages: en, ja, es, de, fr.
  - Not available in Web Workers.

  — [Chrome Prompt API docs](https://developer.chrome.com/docs/ai/prompt-api)
- WebLLM supports "state-of-the-art JSON mode structured generation", including custom JSON schema through its JSON Playground. Function calling is WIP. Prebuilt families include Llama 3, Phi 3, Gemma-2B, Mistral-7B and Qwen2 (0.5/1.5/7B); version `^0.2.89` appears in the README. — [web-llm GitHub](https://github.com/mlc-ai/web-llm)
- WebLLM paper: a 4-bit 3B model at about 90 tok/s on an Apple M3 laptop. — [arXiv 2412.15803](https://arxiv.org/html/2412.15803v2)
- Transformers.js v4 (9 Feb 2026, preview): GPT-OSS 20B q4f16 at about 60 tok/s on an M4 Pro Max, with offline support. — [HF blog](https://huggingface.co/blog/transformersjs-v4)
- A September 2026 tutorial lists WebLLM 0.2.85 and Transformers.js 4.3.0 as current, with 66.8 tok/s on an M3 Pro from a single anecdotal run. — [Pinggy](https://pinggy.io/amp/blog/run_llm_in_browser_webgpu/)
- "Llamas on the Web" (May 2026): LlamaWeb is reportedly 54–69% faster in decode than WebLLM and Transformers.js. It says those two use about 41–49% more memory (a competitor's claim). — [arXiv 2605.20706](https://arxiv.org/html/2605.20706)

### Inferences
- In-browser LLMs are a **progressive enhancement** at best. They work for students with a decent laptop or a Chromebook Plus, but cannot be the default reader for a school Chromebook fleet.
- A tiny in-browser **embedding** model is far more practical for retrieval (see §5). Its download is tens of MB, not GB.
- Gemini Nano through Chrome carries no stated age restriction on the docs page, and the data stays on the device. That matters for an under-18 audience.

### Gaps
- Benchmarks on low-end Intel/Celeron Chromebooks or integrated-GPU Windows laptops: none found.
- Gemini Nano's quality at extracting structured mechanics scenes: no evidence.

## 5. Precompute-and-cache with a strong model, retrieval, fine-tuning

### Takeaway
The best-evidenced pattern in recent research is "LLM writes a structured scene, a deterministic solver enforces physics, a checker critiques the render, and curated 'debug cards' (distilled expertise) are retrieved". That maps directly onto SUVAT: the engine calculates, so precomputed exemplars and rules become retrieval context. For an offline library made with Claude, then nearest-case retrieval with an in-browser embedding model, I found architectural precedent but no primary source specific to it.

### Cited Findings
- **Text2Sim** (arXiv 2609.36593, submitted 29 Sep 2026; CMU, Tsinghua and Genesis AI):
  - What it does: text goes in, and an executable Genesis simulation comes out.
  - Agents: a Planner; four Writers (Scene, Body, Action and Render); and a Critic that judges code, logs, metrics and **rendered frames**, then returns pass/repair/cannot-judge.
  - Loop: generate, execute, critique, repair, with up to 30 attempts.
  - "Debug Cards": distilled from 99 SIGGRAPH demos, each mapping symptom to cause to check to repair. Only the Planner retrieves them.
  - Ablation: Debug Cards raised the physical score from 91.34 to 95.32 and the visual score from 63.50 to 70.23, and also improved the baseline agents.
  - Result: 95.32 physical versus 88.60 for the best baseline (Claude-Opus-5).
  - The paper argues that "a program can run without error and still show the wrong physical event."
  - Code, cards and 141 cases are promised for release.

  — [arXiv 2609.36593](https://arxiv.org/html/2609.36593v1)
- **PhyDrawGen** (2026): an LLM extracts a scene graph, a deterministic solver enforces force balance and conservation, and a fine-tuned VLM checks the diagram. A 73% cut in diagram-creation time is claimed by a secondary article (unverified; the primary page returned 429). — [awesomepapers](https://awesomepapers.io/ai-for-science/papers/2605.30512); [AI Herald](https://artificialintelligenceherald.com/ai/phydrawgen-physics-diagram-generation-neuro-symbolic-2026)
- **TheoremExplainAgent**: a planner plus a coding agent generate Manim videos, covering physics among 240 theorems. Success rate is 93.8% with o3-mini, but "most of the videos produced exhibit minor issues with visual element layout." **PhysicsSolutionAgent** (Jan 2026) uses RAG over Manim docs and reports "key limitations in reliable Manim code generation". — [arXiv 2502.19400](https://arxiv.org/html/2502.19400v2); [arXiv 2601.13453](https://arxiv.org/abs/2601.13453)
- Free fine-tuning or hosting of a small model: Hugging Face gives free accounts no inference credits ([HF pricing](https://huggingface.co/docs/inference-providers/pricing)). Workers AI's free Neurons can serve the base models listed in §2. No free fine-tune-and-host route was confirmed.

### Inferences
- What Claude (Max plan) can precompute offline:
  - (a) A large library of question-to-scene-JSON pairs, validated by SUVAT's engine and tests.
  - (b) A "debug card" or rule library, in the style of Text2Sim, mapping phrasings to scene conventions: "thrown from a moving car means the initial velocity is the car's velocity plus the throw velocity", "crane lifting means a stage with constant acceleration", and so on.
  - (c) Few-shot exemplars chosen per query by retrieval.
  - (d) A fine-tuning set for a small model, if a free host is found later.
- Retrieval at runtime: embed every cached question once, offline, and ship the vectors as static JSON. In the browser, embed the student's question with a small transformers.js sentence model. Then either serve the nearest cached scene directly, with no LLM call, or pass its top-k as few-shot context to the Workers AI reader. This cuts LLM calls and keeps everything free. The design is my own inference from §2 and §4; no source tested this for physics.
- What a cache cannot cover: genuinely novel combinations ("a crane swinging a car while a ball is thrown from it"). For those the live LLM must compose pieces. The Text2Sim and PhyDrawGen evidence says to keep a deterministic validator and a render-critic loop in that path. The critic could be offline or occasional, because a VLM critic on every request would blow the free budget.
- Text2Sim's finding that "it ran" is not the same as "it is physically right" argues for automated checks in SUVAT's tests. For example: the projectile leaves the car with the car's velocity, and the frame of reference is stated.

### Gaps
- No primary source on accuracy of embedding-based nearest-case retrieval for physics word problems.
- PhyDrawGen's primary paper (arXiv 2605.30512) was not read (HTTP 429); its details are second-hand.
- Free small-model fine-tuning: not researched in depth. Kaggle and Colab free GPUs are plausible for training, but unverified here.

## 6. Prior products and what to learn

### Takeaway
The mainstream tools are either hand-built simulations (PhET, Algodoo and similar) or solvers (Wolfram, Photomath). The only mainstream tutor that generates diagrams is Khanmigo, whose interactive diagrams are made with Gemini. Text-to-simulation research tools exist, but student-facing ones are unvalidated. No product found does "any A-level mechanics question to an engine-correct animated scene".

### Cited Findings
- **Khanmigo**: with Google.org, it now generates **interactive diagrams** in maths and science using Gemini, and responds to what students do with them (vendor claim). — [Khan Academy blog](https://blog.khanacademy.org/?p=22106)
- **Photomath**: a camera solver whose coverage includes physics; reviews say it "struggles with word problems". **Wolfram|Alpha** is recommended for calculation-heavy physics. Reviewers warn that tools "overlook a condition in a word problem" or give convincing wrong explanations. — [Taskade review](https://www.taskade.com/blog/ai-homework-helpers.md); [dev.to roundup](https://dev.to/b1fe7066aefjbingbong/best-ai-tutoring-apps-for-students-2026-3608)
- **Scholarly AI 3D Physics Model Generator (Beta)**: writes labelled three.js models, and its own page says they are not validated simulations. — [Scholarly](https://scholarly.so/tools/ai-3d-physics-model-generator)
- **ai-physics-sim-generator** (GitHub, single developer): text to rigid-body, fluid and cloth sims; claims are unverified. — [GitHub](https://github.com/Mortalclesack/ai-physics-sim-generator)
- **AR physics from a prompt** (arXiv 2607.24709, July 2026): 29 students used structured prompts to generate browser AR physics sims. — [arXiv](https://arxiv.org/abs/2607.24709)

### Inferences
- What to learn:
  - Khanmigo shows that LLM-generated interactive diagrams are now a mainstream expectation.
  - The validation gap that Scholarly and the reviewers admit is SUVAT's opening: an engine that guarantees the numbers.
  - The successful research systems all separate *description* (LLM) from *physics* (solver) and add a *visual critic*.

### Gaps
- PhET, Algodoo, Physion, oPhysics and GeoGebra: no 2026 sources were gathered in this pass (search returned nothing on PhET). Their known character, hand-authored sims with no text input, comes from general knowledge and is not cited here.
- Whether any AI product (for example ChatGPT's interactive math visuals) reliably handles relative-motion mechanics, such as a ball thrown from a moving car: no evidence found.
