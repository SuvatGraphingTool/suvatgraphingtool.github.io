// explain.test.mjs — the reader's explain mode (worker/src/index.js explainAnswer), with the models stood in for.
// Run: node test/explain.test.mjs
import { explainAnswer } from '../worker/src/index.js';
import { EXPLAIN_PROMPT } from '../worker/src/schema.js';

let pass = 0, fail = 0;
const ok = (c, label) => (c ? (pass++, console.log(`  ok   ${label}`)) : (fail++, console.log(`  FAIL ${label}`)));
const contents = [{ role: 'user', parts: [{ text: 'The demonstration ended: … The student asks: why?' }] }];
const body = async (res) => ({ status: res.status, ...(await res.json()) });
const realFetch = globalThis.fetch;

console.log('\nAsk Suvat about an experiment');
{
  // Gemma on Cloudflare answers first, in prose, and is not asked for JSON or given a search tool
  let seen = null;
  const env = { MODELS: '@cf/google/gemma,gemini-lite', AI: { run: async (model, o) => { seen = { model, o }; return { choices: [{ message: { content: ' Because both fall at the same rate. ' } }] }; } } };
  const r = await body(await explainAnswer(env, contents, {}, 'en'));
  ok(r.status === 200 && r.ok === true && r.answer === 'Because both fall at the same rate.' && r.model === '@cf/google/gemma', 'the first model\'s words come back, trimmed');
  ok(seen.o.messages[0].role === 'system' && seen.o.messages[0].content.startsWith('You are Suvat') && seen.o.messages[1].content.includes('why?') && !('response_format' in seen.o), 'it is given the explain prompt and the question, and not asked for JSON');

  // Cloudflare's day is spent: Gemini is asked next, without a search tool
  let sent = null;
  globalThis.fetch = async (url, init) => { sent = { url, body: JSON.parse(init.body) }; return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { text: 'It only falls.' }] } }] }), { status: 200 }); };
  const env2 = { MODELS: '@cf/google/gemma,gemini-lite:low', GEMINI_API_KEY: 'k', AI: { run: async () => { throw new Error('4006: daily free allocation used'); } } };
  const r2 = await body(await explainAnswer(env2, contents, {}, 'en'));
  ok(r2.ok && r2.answer === 'It only falls.' && r2.model === 'gemini-lite', 'when the first has used its day the next one answers, its thinking left out');
  ok(sent.url.includes('/models/gemini-lite:generateContent') && !('tools' in sent.body) && sent.body.system_instruction.parts[0].text.startsWith('You are Suvat'), 'Gemini is asked without search');

  // every model fails: a plain message, and a status the page treats as busy
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'quota' } }), { status: 429 });
  const r3 = await body(await explainAnswer({ MODELS: 'gemini-lite', GEMINI_API_KEY: 'k' }, contents, {}, 'en'));
  ok(r3.status === 429 && r3.error === 'busy' && /could not answer/.test(r3.message) && !r3.answer, 'when none can answer it says so plainly');
  globalThis.fetch = realFetch;

  ok(/at most four short sentences/.test(EXPLAIN_PROMPT) && /Use only the numbers in the message/.test(EXPLAIN_PROMPT) && /Never \^/.test(EXPLAIN_PROMPT), 'the prompt keeps it short, to the engine\'s numbers, and set as maths');
}
console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
