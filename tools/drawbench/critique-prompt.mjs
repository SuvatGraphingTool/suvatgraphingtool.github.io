// Ask several models to attack the reader prompt (js/scene/reader.js). Writes design/research/prompts/critique/<model>.md
import fs from 'node:fs';
import { ask } from './ask.mjs';
import { readerPrompt } from '../../js/scene/reader.js';

const all = JSON.parse(fs.readFileSync('design/research/prompts/all.json', 'utf8')).concat(JSON.parse(fs.readFileSync('design/research/prompts/claude.json', 'utf8')));
const pick = []; for (let i = 0; i < all.length && pick.length < 18; i += Math.ceil(all.length / 18)) pick.push(all[i].text);
const P = readerPrompt('<<THE STUDENT QUESTION GOES HERE>>');
const ASK = `Below is a prompt that makes a language model turn a student's mechanics question into a JSON scene, which a deterministic physics engine then runs and draws. The model must never calculate; it names things and relations.

Be a harsh, expert reviewer (prompt engineering + A-level mechanics). For the prompt below:
1. List the 12 most likely ways a model following it will produce a WRONG scene (wrong frame of reference, wrong stage order, wrong sign of an angle, invented numbers, misread "relative to", wrong piece, missed units, wrong ask...). For each: a concrete student question that triggers it, what the model would wrongly write, and the exact fix to the prompt.
2. Where the schema itself cannot express common A-level situations, list them (concrete examples), and propose the smallest schema addition for each.
3. Rewrite any instructions that are ambiguous. Propose 3 more worked examples (question + exact JSON reply) that would teach the hardest cases.
4. Try these real test questions mentally and say which would fail and why:
${pick.map((t, i) => `  ${i + 1}. ${t}`).join('\n')}

Be specific and terse. No praise.

=== THE PROMPT ===
${P}`;

const MODELS = [['@cf/openai/gpt-oss-120b', 'gpt-oss'], ['gemini-3.5-flash', 'gemini35'], ['@cf/meta/llama-4-scout-17b-16e-instruct', 'llama4'], ['gemma-4-31b-it', 'gemma31'], ['gemini-3.8-flash', 'gemini38']];
const res = await Promise.allSettled(MODELS.map(async ([m, name]) => {
  const t0 = Date.now(); const text = await ask(m, ASK, { temperature: 0.4, maxTokens: 12000 });
  fs.writeFileSync(`design/research/prompts/critique/${name}.md`, `# ${m} on the reader prompt\n\n${text}\n`);
  return `${name}: ${text.length} chars, ${((Date.now() - t0) / 1000).toFixed(0)} s`;
}));
for (const r of res) console.log(r.status === 'fulfilled' ? r.value : 'FAILED ' + String(r.reason?.message).slice(0, 200));
