# Drawing objects the app has never seen: 2D and 3D, one house style, free (research notes, 30 Dec 2026)

Scope: how a free web app (SUVAT) can draw an arbitrary named object (piano, crane, monster truck, goat, trebuchet...) attractively and consistently in canvas/SVG and three.js. The current chain is ~80 hand-drawn figures, then a curated icon set, then a one-off LLM-written SVG (allowlisted, cached, max 25 new a day), then a labelled rounded shape. Evidence was gathered with about 17 searches and fetches. Where a fact comes from an aggregator or a vendor's own benchmark, it is flagged.

## 1. Text-to-SVG: state of the art, open weights, free hosting, house style

### Takeaway
Open specialist text-to-SVG models now exist with permissive weights: OmniSVG is Apache-2.0, 4B parameters, needs a ~16 GB GPU and takes 8–40 s per icon. StarVector is Apache-2.0 but built for image-to-SVG, and its authors say it does not handle illustrations. Benchmarks say frontier LLMs still beat open models at writing SVG, and no source shows any of them holding a consistent house style without help. For a free app, the strongest route is to keep a frontier or free-tier LLM, constrain it hard (a fixed palette, primitive vocabulary, side-view template and few-shot exemplars), normalise its output afterwards, and generate each object once and cache it.

### Cited Findings
- **OmniSVG** (Fudan/StepFun, arXiv 2504.06263, accepted to NeurIPS 2025):
  - Built on Qwen2.5-VL with an SVG tokenizer, and introduces the MMSVG-Bench benchmark — [arXiv](https://arxiv.org/html/2504.06263v3); [project](https://omnisvg.github.io).
  - Weights, inference code and the HF demo were released 22 July 2025 — [omnisvg weights released](https://rits.shanghai.nyu.edu/ai/omnisvg-weights-released/).
  - The OmniSVG1.1_4B card gives: Apache-2.0 licence for the model, but the MMSVG dataset is CC BY-NC-SA 4.0. It is fine-tuned from Qwen2.5-VL-3B-Instruct and needs ~16 GB of GPU memory. Inference takes ~4 s for 256 tokens, 8.7 s for 512, 18 s for 1024, 37.5 s for 2048 and 83 s for 4096. It does text-to-SVG and image-to-SVG, ranging "from simple icons to intricate anime characters". There is an HF Spaces demo, and the card was updated 2 Dec 2025 — [HF card](https://huggingface.co/OmniSVG/OmniSVG1.1_4B).
- **StarVector** (CVPR 2025, preprint late 2023):
  - Trained on the SVG-Stack dataset (2M+ SVGs). Its SVG-Bench covers image-to-SVG, text-to-SVG and diagrams — [CVPR paper](https://openaccess.thecvf.com/content/CVPR2025/papers/Rodriguez_StarVector_Generating_Scalable_Vector_Graphics_Code_from_Images_and_Text_CVPR_2025_paper.pdf).
  - The starvector-8b-im2svg card is Apache-2.0, and no inference provider hosts it — [HF card](https://huggingface.co/starvector/starvector-8b-im2svg).
  - The repo warns that the models "will not work for natural images or illustrations". Text2svg training configs exist, but I found no published text2svg checkpoint — [GitHub README](https://raw.githubusercontent.com/joanrod/star-vector/main/README.md).
  - A secondary source says to check the upstream StarCoder licence too (unverified) — [dev.co](https://dev.co/ai/frameworks/star-vector).
  - The OmniSVG authors argue that StarVector's split image-encoder/LLM design weakens text alignment. This is their own claim, not an independent test — [OmniSVG paper](https://arxiv.org/html/2504.06263v3).
- **Chat2SVG** (arXiv 2411.16602, v2 Nov 2025): an LLM first writes a template from basic geometric primitives, then an image diffusion model guides the refinement of detail. The authors claim better visual fidelity, path regularity and semantic alignment — [arXiv](https://arxiv.org/html/2411.16602v1).
- **Reason-SVG** (arXiv 2505.24499, v2 April 2026): its "Drawing-with-Thought" method has the model write a design rationale before the SVG. It is trained by SFT and then RL with a hybrid reward, and ships the SVGX-DwT-10k dataset — [arXiv](https://arxiv.org/html/2505.24499v1).
- **SVGThinker** (arXiv 2509.24299) is a related method that reasons before drawing — [arXiv](https://arxiv.org/html/2509.24299v1).
- **Benchmarks of frontier models:**
  - SVGenius (June 2025) has 2,377 queries and tested 22 models zero-shot. Claude-3.7-Sonnet slightly beat Gemini-2.0-Flash on most generation columns — [arXiv](https://arxiv.org/abs/2506.03139); [site](https://zju-real.github.io/SVGenius).
  - SGP-GenBench (Sept 2025) found that frontier proprietary models "substantially outperform" open-source ones, and that SVG skill tracks general coding ability — [arXiv](https://arxiv.org/html/2509.05208v1).
  - Graphic-Design-Bench (2026) compared Claude-Opus-4.6, GPT-5.4 and Gemini-3.1 on SVG. In one example GPT-5.4 reproduced a chart best (SSIM 0.90 against 0.83 and 0.78). The paper also found precise SVG repair still hard — [arXiv](https://arxiv.org/pdf/2604.04192).
  - A Nov 2025 community comparison ran 30 creative prompts on 9 models. Gemini 3.0 Pro drew the best steam engine and Claude Sonnet 4.5 the best excavator. This is qualitative only — [Simon Willison](https://simonwillison.net/2025/Nov/25/llm-svg-generation-benchmark/).
- I did not get confirmed details on LLM4SVG, SVGDreamer, IconShop or SVGen in this pass: no licence, weights or hosting found.

### Inferences
- OmniSVG is the only open, permissively licensed text-to-SVG model I found that is clearly usable. Its ~16 GB GPU need rules out Workers AI and in-browser use. It could run at build time on a free Colab or Kaggle GPU (T4 has 16 GB, which is borderline), or through the demo Space, which is subject to Space quotas. Note that its training data is NC-licensed: the model weights are Apache-2.0, but expect an "anime/icon" look rather than the SUVAT house style.
- StarVector is the wrong tool for text-to-object. Its use would be image-to-SVG at build time, as a cleaner alternative to potrace or VTracer for flat raster icons.
- The Chat2SVG pattern ("LLM writes primitives, then refine") matches what SUVAT already does. The cheap and free part is the LLM primitive template. The diffusion refinement is GPU-heavy and also pulls the result away from a flat house style, so skipping it suits a consistent look.
- Ways to get a consistent house style (my synthesis; no single source covers all of them):
  - Give a fixed side-view frame: ground line at y = 0, facing right, a 100-unit box.
  - Allow a closed palette of 6–8 named tokens, and map any colour the model emits to the nearest token in the server-side allowlist pass.
  - Set one stroke width with round joins and no gradients, filters or text.
  - Include 3–5 few-shot exemplars cut from SUVAT's own ~80 figures.
  - Ask for an explicit "parts list then draw" step (the Reason-SVG and DwT idea), which should help with odd objects such as a trebuchet.
  - Post-process: SVGO-style path simplification, rounding coordinates, a min/max path count, and re-fitting the result to the frame.
  - Run a frontier LLM as judge on the rendered PNG. Gemini's free tier can see images; check quota.
- Because the benchmarks say frontier models beat open ones, generating offline with the strongest LLM the user has (the Claude Max plan, at build time) and committing the SVGs is likely to give higher quality than any free runtime model. It is free in money, because it runs on the existing plan.

### Gaps
- There is no independent head-to-head of OmniSVG against frontier LLMs on text-to-SVG for side-view objects.
- I did not confirm whether a free HF ZeroGPU Space for OmniSVG is reliably available, or what its daily quota is.
- I found no source that measures style consistency across many generated SVGs from any method.

## 2. Open icon, clipart and emoji sets: licence, coverage, search, side-view suitability

### Takeaway
Iconify gives one search API across ~280 sets and over 200k icons, each set under its own licence. The permissive sets (Tabler MIT, Phosphor MIT, Lucide ISC, Material Symbols Apache-2.0, Fluent Emoji MIT, Noto Apache-2.0) are big but are UI glyphs or front-facing emoji, not side-view mechanics props. Copyleft or attribution sets (OpenMoji CC BY-SA, game-icons CC BY 3.0, Twemoji CC-BY 4.0) need credits, and OpenMoji also needs share-alike.

### Cited Findings
- **Iconify**:
  - "Showing 280 icon sets" — [icon-sets.iconify.design](https://icon-sets.iconify.design/).
  - The docs claim over 200,000, and in another place over 275,000, open source icons — [GitHub API](https://github.com/iconify/api); [icon data](https://iconify.design/docs/icons/icon-data).
  - The API code is MIT, but each icon set carries its own licence — [GitHub](https://github.com/iconify/api).
  - `/search?query=` takes a limit and a prefix filter. Search is only on the public servers unless you set `ENABLE_SEARCH_ENGINE=true` when self-hosting — [docs](https://iconify.design/docs/api/search.html).
- **Counts and licences** from the Iconify catalogue, fetched 30 Dec 2026 — [icon-sets.iconify.design](https://icon-sets.iconify.design/):

  | Set | Icons | Licence |
  |---|---|---|
  | Tabler | 7,056 | MIT |
  | Lucide | 2,212 | ISC |
  | Phosphor | 9,072 | MIT |
  | Material Symbols | 15,828 | Apache-2.0 |
  | Solar | 10,152 | CC BY 4.0 |
  | Streamline | 3,000 | CC BY 4.0 |
  | Mingcute | 4,526 | Apache-2.0 |
  | IconPark | ~2.6k outline | Apache-2.0 |
  | OpenMoji | 4,551 | CC BY-SA 4.0 |

- **Fluent Emoji**: MIT, about 3,126 (3D/colour) and 3,145 (flat) icons. This comes from an aggregator directory — [allsvgicons](https://www.allsvgicons.com/collections/emoji/).
- **Noto Emoji**: the graphics are Apache-2.0 and the fonts are OFL — [googlefonts/noto-emoji](https://github.com/googlefonts/noto-emoji); [Mozilla bug](https://bugzilla.mozilla.org/show_bug.cgi?id=1824298).
- **Twemoji**: sources conflict. Artwork is CC-BY 4.0 and code is MIT according to one source — [twemoji-color-font LICENSE](https://raw.githubusercontent.com/13rac1/twemoji-color-font/main/LICENSE.md). It is listed as MIT by another — [Emojipedia shop](https://shop.emojipedia.org/pages/licenses). CC-BY 4.0 for the art is the safer reading.
- **OpenMoji**: graphics CC BY-SA 4.0, so remixes must use the same licence, and a credit line is required. The code is LGPL-3.0 — [OpenMoji FAQ](https://openmoji.org/faq); [npm](https://www.npmjs.com/package/openmoji).
- **game-icons.net**: CC BY 3.0, credit required ("Icons made by {author}. Available on game-icons.net") — [about](https://game-icons.net/about.html).
- **Openclipart**: said to be CC0, but only from a secondhand OpenGameArt page. I did not reach Openclipart itself — [OpenGameArt](https://opengameart.org/content/game-icons).

### Inferences
- Emoji sets (Fluent, Noto, Twemoji, OpenMoji) cover many nouns a question might name: goat, piano, hot-air balloon, crane (the bird). But emoji are mostly front or three-quarter views in their own strong styles. Mixing sets breaks the single house style, so pick one set as the fallback look. Fluent Emoji Flat (MIT) or Noto (Apache) avoid both the share-alike and the attribution burden.
- UI sets (Tabler, Phosphor, Lucide) have a single consistent stroke style and are trivially recolourable. That makes them the best fit for a monochrome house style at small sizes, but they have few mechanics props and mostly icon-like front views.
- A build-time step could run "noun → Iconify search → pick from allowlisted licence prefixes → recolour to palette → cache".
- Using these icons as image input, the LLM can redraw an icon in side view in the house style.

### Gaps
- Exact current counts for Fluent Emoji, Noto, Twemoji and game-icons came from aggregators, or were cut off on the Iconify page.
- I measured no side-view share for any set. It would need sampling: for example, query 50 vehicle nouns and count side views.

## 3. Parametric and procedural figure generators

### Takeaway
I found no ready-made open-source 2D side-view generator for vehicles, people or animals that fits. Prior art is mostly commercial Blender add-ons (3D), or ad-hoc scripts. The evidence here is weak, so building a few parametric families in-house is the practical route.

### Cited Findings
- **Cargen**, a procedural car collection for Blender, is commercial — [Superhive](https://superhivemarket.com/products/cargen-car-generator-for-blender?search_id=51703428).
- A free procedural NPR car generator built with Blender Geometry Nodes exists. I did not confirm its licence — [Blender Artists](https://blenderartists.org/t/procedural-npr-car-generator/1645186).
- **track-generator** (PyPI) turns XML parameters into SVG road tracks. It is a structural reference only — [PyPI](https://pypi.org/project/track-generator/0.5.4).
- The Chat2SVG paper's premise is that objects decompose into "basic geometric primitives" that an LLM can lay out — [arXiv](https://arxiv.org/html/2411.16602v1).

### Inferences (no source; my estimate, flag as such)
- A small number of parametric families would cover most nouns in mechanics questions. The LLM's job then becomes choosing a family and filling parameters as JSON, which is safe, consistent and checkable, instead of writing free SVG. Candidate families:
  - wheeled vehicle: body profile, wheel count and size, cab, cargo, boom
  - legged animal or person: quadruped or biped, proportions, pose
  - boom, arm or tower: crane, trebuchet, catapult, ladder
  - box or container: crate, piano, fridge
  - round or ball-like object
  - aircraft or balloon
  - boat
  - ramp, cliff or building
- This mirrors SUVAT's existing "composer: recipes checked against the registry" design (CLAUDE.md, js/compose/). The project memory notes the quadruped family already exists in the composer.
- Coverage can only be estimated by tagging past-paper nouns. I did not find a dataset of the objects named in A-level mechanics questions.

### Gaps
- There is no open 2D parametric vehicle or animal generator with a known licence.
- There is no measured coverage figure for a set of parametric families.

## 4. Free 3D assets and free text- or image-to-3D for three.js

### Takeaway
CC0 low-poly packs (Kenney, Quaternius, part of Poly Pizza) give a consistent style and load directly as glTF in three.js. Poly Pizza has 7k+ models, but most of them need attribution. Objaverse-XL is huge, but its licences are per-object and mixed, and it is inconsistent in style. Generative 3D is now fast but needs a 24 GB GPU: TRELLIS.2 is MIT and takes ~3 s on an H100. Hunyuan3D is excluded in the UK by its own licence, and Stable Fast 3D has a revenue-capped licence. None of these run on Workers AI or in a browser, so generative 3D is a build-time-only option.

### Cited Findings
- **Poly Pizza**: "over 7000 hand picked creative commons and public domain models all in a low poly style" — [Poly Pizza fact sheet](https://poly.pizza/docs/press). It is mostly CC-BY with a CC0 subset, so check licences per model — [cinevva guide](https://app.cinevva.com/guides/free-3d-model-sites) (aggregator). Downloads are GLB and it has an API — [tessl](https://tessl.io/registry/skills/github/jasonkneen/tiny-world-builder/poly-pizza-api) (third party).
- **Quaternius**: CC0, available as GLTF/GLB/FBX. **Kenney**: CC0, though some packs may need export to glTF — [cinevva](https://app.cinevva.com/guides/game-assets-guide) (aggregator; check kenney.nl and quaternius.com directly).
- **Objaverse-XL**:
  - The dataset as a whole is ODC-By v1.0, and each object has its own licence — [HF dataset card](https://huggingface.co/datasets/allenai/objaverse-xl).
  - Sources: ~56% GitHub, 35% Thingiverse, 8% Sketchfab, under 1% Polycam and Smithsonian. Polycam objects are for non-commercial academic use only — [arXiv](https://ar5iv.labs.arxiv.org/html/2307.05663).
- **Sketchfab** lets cultural institutions, the Smithsonian among them, dedicate their scans to CC0 — [Sketchfab blog](https://sketchfab.com/blogs/community/sketchfab-launches-public-domain-dedication-for-3d-cultural-heritage).
- **TRELLIS.2**:
  - The 4B model is MIT, but its pipeline needs DINOv3 under Meta's DINOv3 licence. It is image-to-3D only and outputs PBR meshes up to 1536³ — [HF card](https://huggingface.co/microsoft/trellis.2-4b); [NVIDIA model card](https://build.nvidia.com/microsoft/trellis.2/modelcard).
  - It takes ~3 s at 512³, ~17 s at 1024³ and ~60 s at 1536³ on an H100. It needs at least 24 GB of GPU memory and is tested on Linux only — [project page](https://microsoft.github.io/TRELLIS.2).
  - Text-to-3D comes from the original TRELLIS text models (342M and 1.1B) — [NVIDIA](https://build.nvidia.com/microsoft/trellis/modelcard).
  - TRELLIS v1 is MIT — [creativeainews](https://www.creativeainews.com/articles/best-open-source-ai-3d-models-2026/) (aggregator).
- **Hunyuan3D 2.x** uses the Tencent Community Licence, which "does not apply in the EU, UK and South Korea" — [creativeainews](https://www.creativeainews.com/articles/best-open-source-ai-3d-models-2026/) (aggregator; check Tencent's licence text). Demo Spaces exist — [HF Space](https://huggingface.co/spaces/kp-forks/Hunyuan3D-2/blob/main/hy3dgen/__init__.py).
- **Stable Fast 3D** uses the Stability AI Community Licence: free under $1M a year in revenue, after registration — [pixazo](https://www.pixazo.ai/blog/best-open-source-3d-model-generation-apis) (aggregator); [HF Space](https://huggingface.co/spaces/stabilityai/stable-fast-3d/tree/main).
- I did not check TripoSR or InstantMesh in this pass.

### Inferences
- **The UK matters.** SUVAT's users are UK A-level students, and the Hunyuan3D licence explicitly excludes the UK. Treat Hunyuan3D as unusable.
- **Recommended 3D chain:**
  1. Curated CC0 Kenney and Quaternius packs, for one consistent low-poly style.
  2. CC0 or CC-BY Poly Pizza models, chosen at build time, with an attribution list.
  3. Build-time image-to-3D from the house-style 2D figure, using TRELLIS.2 on borrowed GPU time. Results need decimation and flat recolouring to match the low-poly look.
  4. Otherwise, extrude or lathe the 2D SVG figure into a three.js mesh. This is cheap, deterministic and always on-style.
- Generative 3D at runtime is not free. A 24 GB GPU is not available on Workers AI, in a browser or on a free CPU Space.

### Gaps
- I have no evidence on how well TRELLIS.2 output can be stylised to flat low-poly.
- I did not verify free-GPU Space quotas or how long a TRELLIS or Hunyuan Space queue takes.
- I did not confirm TripoSR (MIT, as far as I know) or InstantMesh licences or timings.

## 5. Text-to-image, then vectorise

### Takeaway
Workers AI runs FLUX.1-schnell inside the free 10,000-neurons-a-day allowance. By my arithmetic that is roughly 200 small images a day if nothing else used the allowance, but SUVAT's question reader shares the same allowance. Tracing flat raster art with VTracer (colour) or potrace (one colour) works well on clean, enlarged PNGs. The result is only as consistent as the raster style, and anti-aliased or JPEG input degrades it.

### Cited Findings
- **Workers AI FLUX.1-schnell** costs ~4.80 neurons per 512×512 tile and 9.60 neurons per step. The free plan includes 10,000 neurons a day, reset at 00:00 UTC, and Workers Paid charges $0.011 per 1,000 neurons above that — [Cloudflare pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/); [model page](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell).
- **VTracer** handles colour images with a fast linear pipeline, works best on lossless PNG, and is hurt by JPEG noise — [GitHub](https://github.com/visioncortex/vtracer). Potrace is black-and-white only — [Wikipedia comparison](https://www.wikipedia.org/wiki/Comparison_of_raster_to_vector_conversion_software).
- An independent small-logo test found that enlarging before tracing raised every tracer to at least 95% fidelity. VTracer was the weakest on tiny inputs, and mkbitmap followed by potrace did well — [dev.to](https://dev.to/dudko-dev/upscale-a-small-logo-before-you-trace-it-i-measured-it-895).
- open-vectorizer claims better flat-art accuracy than VTracer. This is a self-published benchmark — [GitHub](https://github.com/vardirhq/open-vectorizer).

### Inferences
- The cost of one 512×512 image at 4 steps is 4.8 + 4 × 9.6 ≈ 43 neurons, which gives about 230 images a day in theory. My arithmetic is unverified against real metering.
- The project memory says the reader allowance is capped at about 30 calls a day, so a FLUX fallback would compete with the live site's question reader. That makes it a build-time or batch tool rather than a runtime one.
- The pipeline "FLUX with a flat-sticker, side-view, palette prompt → upscale → VTracer → palette snap → SVGO" is likely to beat a raw LLM SVG on organic shapes such as a goat or a vase. It is likely to lose on mechanical structure such as a crane or trebuchet, where an LLM or a parametric family keeps proportions and parts editable.

### Gaps
- I found no study of style consistency for text-to-image-then-trace across many objects.
- I did not confirm FLUX.1-schnell output licence terms as hosted on Cloudflare; the model itself is published as Apache-2.0, but verify this.

## 6. Moderation and safety for under-18s; generate-once caching

### Takeaway
Workers AI offers only the text Llama Guard 3 (8B). Llama Guard 3 Vision exists elsewhere, but Meta says it is not meant as a standalone image classifier. For SVG, the most reliable safety control is structural: allowlisted tags, a palette and parametric JSON, plus a text check on the noun before generating. Human or LLM review happens once per object, because each object is generated once and cached for everyone.

### Cited Findings
- Workers AI hosts `@cf/meta/llama-guard-3-8b` for content-safety classification — [Cloudflare](https://developers.cloudflare.com/workers-ai/models/llama-guard-3-8b/).
- Llama Guard 3 Vision is "not meant to be used as an image safety classifier"; it classifies multimodal prompts and responses. It covers 13 MLCommons hazard categories — [arXiv](https://arxiv.org/html/2411.10414v1); [Replicate readme](https://replicate.com/meta/llama-guard-3-11b-vision/readme).
- Llama Guard 4 (12B) is described as a dense multimodal safety classifier — [NVIDIA](https://docs.api.nvidia.com/nim/reference/meta-llama-guard-4-12b).

### Inferences
- **Layered approach:**
  1. Run Llama Guard 3 8B (free on Workers AI) on the noun and the prompt before generating.
  2. Generate with constrained output: an SVG allowlist, or parametric JSON.
  3. Rasterise and judge with a vision LLM once, at cache time.
  4. Promote objects to the shared cache only after the check, and keep a denylist.
- The existing "max 25 new a day, cached for everyone" design already limits exposure. Moving generation to build time, with a Max-plan LLM and human spot checks, removes runtime risk entirely for every object already in the catalogue.

### Gaps
- I found no published child-safety evaluation for generated vector art, and no specific under-18 guidance for generated imagery in UK education. That would need a separate search, for example of the DfE guidance on generative AI in education.
