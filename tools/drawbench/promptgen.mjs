// promptgen.mjs — ask many models to invent unusual mechanics scenarios for the draw-anything bench.
//   node tools/drawbench/promptgen.mjs [count-per-model]
// Writes design/research/prompts/<model>.json and merges all into design/research/prompts/all.json (deduplicated).
import fs from 'node:fs';
import path from 'node:path';
import { ask, firstJSON } from './ask.mjs';

const N = Number(process.argv[2] || 40);
const OUT = path.resolve('design/research/prompts');
fs.mkdirSync(OUT, { recursive: true });

const BRIEF = (n, seed) => `You are helping test an app that reads ANY mechanics question a 16-18 year old UK A-level student might type, understands the physical situation exactly, and animates it with a deterministic physics engine (constant-acceleration motion, projectiles under uniform g, friction on slopes, springs and elastic strings, pulleys, collisions with restitution, circular motion, moments, relative velocity, simple air-free models; no fluids, no rotation of extended bodies beyond moments).

Invent ${n} test prompts that would BREAK a naive system. Be wildly varied and inventive — think outside the box — while every one stays solvable with A-level mechanics. Mix these kinds (and invent kinds I have not listed):
- moving reference frames: things thrown or dropped from or inside moving vehicles, trains, lifts, boats, conveyor belts, escalators, planes, a person walking on a moving bus
- chains of stages: swing then release then fly; slide down then across then into a spring; drive then brake then skid; bounce then roll; fall then sound comes back up
- strange objects and places: a goat, a piano, a fridge, a watermelon, a drone, a crane, a trebuchet, a zip line, a water slide, a skate ramp, Mars, the Moon, a cruise ship, a multistorey car park, a volcano, a lift shaft
- two or more bodies interacting: catching, overtaking, meeting, colliding, one chasing another, one dropped as another is thrown up
- surfaces that are not flat ground: landing on a slope, on a roof, on a moving truck, in a well, over a wall, through a window, onto a trampoline
- awkward wording: casual teen texting ("yo so my mate lobs a phone out the bus window lol how far does it go"), missing numbers, extra irrelevant details, imperial units, numbers in words, questions asked backwards (given where it lands, find the speed), multi-part (a)(b)(c)
- exam style, word for word as a board would write it (Edexcel/AQA/OCR), with "Take g = 9.8 m s^-2"
- traps: things that look like projectiles but are not, a ball thrown "straight up" from a moving thing, "dropped" vs "thrown", speeds relative to the vehicle vs the ground
Variety seed: ${seed}. No two prompts alike. Do not solve them.

Return ONLY a JSON array of objects: {"text": the prompt exactly as a student would type it, "tags": [short tags], "stages": a short list of the physical stages, "trap": what would trip a naive system}.`;

const MODELS = [
  ['gemini-3.8-flash', 'gemini'], ['gemini-3.5-flash', 'gemini35'], ['gemini-flash-lite-latest', 'gemini-lite'], ['gemma-4-31b-it', 'gemma31'],
  ['@cf/openai/gpt-oss-120b', 'gpt-oss'], ['@cf/openai/gpt-oss-20b', 'gpt-oss-20b'], ['@cf/qwen/qwen3.8-27b', 'qwen'],
  ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', 'llama'], ['@cf/meta/llama-4-scout-17b-16e-instruct', 'llama4'],
  ['@cf/mistralai/mistral-small-3.1-24b-instruct', 'mistral'], ['@cf/google/gemma-4-26b-a4b-it', 'gemma'],
].filter(([, name]) => process.argv.includes('--again') || !fs.existsSync(path.join(OUT, `${name}.json`)));

const results = await Promise.allSettled(MODELS.map(async ([model, name], i) => {
  const t0 = Date.now();
  const text = await ask(model, BRIEF(N, `${name}-${i * 7919}`), { json: model.startsWith('gemini'), temperature: 1, maxTokens: 16000 });
  let arr = firstJSON(text);
  if (arr && !Array.isArray(arr)) arr = arr.prompts || arr.items || Object.values(arr).find(Array.isArray) || null;
  if (!Array.isArray(arr)) throw new Error(`no JSON array from ${name}: ${text.slice(0, 200)}`);
  arr = arr.filter((x) => x && typeof x.text === 'string' && x.text.length > 12).map((x) => ({ ...x, source: name }));
  fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(arr, null, 1));
  return { name, n: arr.length, ms: Date.now() - t0 };
}));
for (const r of results) console.log(r.status === 'fulfilled' ? `${r.value.name}: ${r.value.n} prompts in ${(r.value.ms / 1000).toFixed(0)} s` : `FAILED: ${String(r.reason?.message || r.reason).slice(0, 300)}`);

// merge everything there is, deduplicated by wording
const all = [], seen = new Set();
for (const f of fs.readdirSync(OUT).filter((f) => f.endsWith('.json') && f !== 'all.json')) {
  for (const x of JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8'))) {
    const k = x.text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 90);
    if (seen.has(k)) continue; seen.add(k); all.push(x);
  }
}
all.forEach((x, i) => { x.id = `p${String(i + 1).padStart(4, '0')}`; });
fs.writeFileSync(path.join(OUT, 'all.json'), JSON.stringify(all, null, 1));
console.log(`all.json: ${all.length} prompts`);
