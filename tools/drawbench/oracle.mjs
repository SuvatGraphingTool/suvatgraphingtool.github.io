// oracle.mjs — is a bench result RIGHT, not just runnable? A second model solves each question by hand,
// independently, and its numbers are compared with the engine's.
//   node tools/drawbench/oracle.mjs <bench.json> [--model @cf/openai/gpt-oss-120b] [--n 40]
// Writes <bench>.oracle.json: per prompt, agree / disagree / unclear, with both sets of numbers.
import fs from 'node:fs';
import { ask, firstJSON } from './ask.mjs';

const file = process.argv[2];
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const model = arg('model', '@cf/openai/gpt-oss-120b'), N = Number(arg('n', 40)), conc = Number(arg('conc', 3));
const rows = JSON.parse(fs.readFileSync(file, 'utf8')).filter((r) => r.ok && !r.outside && r.answers?.length).slice(0, N);

const P = (r) => `Solve this A-level mechanics question carefully, by hand, with the standard model (particles, no air resistance, g = 9.8 m/s² unless the question says otherwise). Where the question leaves a number out, use these the app assumed: ${(r.assumed || []).join('; ') || 'none'}.

QUESTION: ${r.text}

Then reply with ONLY a JSON object: {"answers": [{"what": "short description", "value": number, "unit": "..."}], "doubts": "anything ambiguous"}. Give every quantity the question asks for, as numbers.`;

const near = (a, b) => Math.abs(a - b) <= Math.max(0.02 * Math.abs(b), 0.02);
const out = []; let next = 0;
async function work() {
  while (next < rows.length) {
    const r = rows[next++];
    let o = null;
    try { o = firstJSON(await ask(model, P(r), { temperature: 0, maxTokens: 6000, json: !model.startsWith('@cf/') })); } catch (e) { o = { error: e.message }; }
    const theirs = (o?.answers || []).map((a) => Number(a.value)).filter(Number.isFinite);
    const ours = r.answers.map((a) => a.value).filter(Number.isFinite);
    const matched = ours.filter((v) => theirs.some((t) => near(v, t) || near(Math.abs(v), Math.abs(t))));
    const verdict = !theirs.length ? 'unclear' : matched.length === ours.length ? 'agree' : matched.length ? 'partly' : 'disagree';
    out.push({ id: r.id, verdict, text: r.text, restate: r.restate, ours: r.answers, theirs: o?.answers, doubts: o?.doubts, assumed: r.assumed, scene: r.scene });
    console.log(`${r.id} ${verdict.padEnd(9)} ours ${ours.map((v) => +v.toPrecision(4)).join(', ')} | theirs ${theirs.map((v) => +v.toPrecision(4)).join(', ')}`);
  }
}
await Promise.all(Array.from({ length: conc }, work));
fs.writeFileSync(file.replace(/\.json$/, '.oracle.json'), JSON.stringify(out, null, 1));
const t = {}; for (const r of out) t[r.verdict] = (t[r.verdict] || 0) + 1; console.log(JSON.stringify(t));
