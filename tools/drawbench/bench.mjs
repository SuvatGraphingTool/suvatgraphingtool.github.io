// bench.mjs — every test prompt through the reader (js/scene/reader.js) and the engine.
//   node tools/drawbench/bench.mjs --model gemini-flash-lite-latest --n 80 --seed 1 [--only claude] [--conc 3]
// Writes design/research/prompts/bench/<stamp>-<model>.json and prints a tally by outcome and error code.
import fs from 'node:fs';
import path from 'node:path';
import { ask } from './ask.mjs';
import { read } from '../../js/scene/reader.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const model = arg('model', 'gemini-flash-lite-latest'), N = Number(arg('n', 60)), seed = Number(arg('seed', 1)), conc = Number(arg('conc', 3)), only = arg('only', null), ids = arg('ids', null);
const dir = 'design/research/prompts';
let all = JSON.parse(fs.readFileSync(`${dir}/all.json`, 'utf8')).concat(JSON.parse(fs.readFileSync(`${dir}/claude.json`, 'utf8')).map((x, i) => ({ ...x, id: `c${String(i + 1).padStart(3, '0')}` })));
all = all.concat(JSON.parse(fs.readFileSync(`${dir}/forum.json`, 'utf8')).map((x, i) => ({ ...x, id: `f${String(i + 1).padStart(3, '0')}` })));
// forces on moving things, from the student's propeller plane (30 Dec)
all = all.concat(JSON.parse(fs.readFileSync(`${dir}/forces.json`, 'utf8')).map((x, i) => ({ ...x, id: `n${String(i + 1).padStart(3, '0')}` })));
// one question per A-level mechanics archetype, so "draws anything" is measured topic by topic (30 Dec)
all = all.concat(JSON.parse(fs.readFileSync(`${dir}/archetypes.json`, 'utf8')).map((x, i) => ({ ...x, id: `a${String(i + 1).padStart(3, '0')}` })));
if (only) all = all.filter((x) => x.source === only);
if (ids) { const want = new Set(ids.split(',')); all = all.filter((x) => want.has(x.id)); }
// a fixed shuffle, so runs can be compared
let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const pick = all.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]).slice(0, N);

const out = [];
let next = 0;
async function worker() {
  while (next < pick.length) {
    const x = pick[next++];
    const t0 = Date.now();
    let r;
    try { r = await read(x.text, (p) => ask(model, p, { json: !model.startsWith('@cf/'), temperature: 0.2, maxTokens: 6000 }), { repairs: 2 }); }
    catch (e) { r = { ok: false, errors: [{ code: 'model-error', hint: String(e.message).slice(0, 200) }] }; }
    const row = { id: x.id, source: x.source, text: x.text, ms: Date.now() - t0, ok: r.ok, partial: !!r.partial, kind: r.reply?.scene ? 'scene' : r.reply?.sketch ? 'sketch' : null, sketch: r.reply?.sketch, outside: r.outside || null, rounds: r.rounds,
      restate: r.reply?.restate, scene: r.reply?.scene, errors: r.errors, answers: r.result?.answers?.map((a) => ({ q: a.ask.q, at: a.ask.at, thing: a.ask.thing, value: a.value, unit: a.unit })), assumed: r.result?.assumed };
    out.push(row);
    const tag = r.outside ? `OUT(${r.outside.kind})` : r.ok ? `${r.partial ? 'PART' : 'OK'}${r.rounds ? `+${r.rounds}` : ''} ${r.reply?.scene ? '3D' : '2D'}` : `FAIL ${r.errors?.map((e) => e.code).join(',')}`;
    console.log(`${String(out.length).padStart(3)} ${x.id} ${tag.padEnd(28)} ${x.text.slice(0, 90)}`);
  }
}
await Promise.all(Array.from({ length: conc }, worker));
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
fs.mkdirSync(`${dir}/bench`, { recursive: true });
const file = `${dir}/bench/${stamp}-${model.replace(/[@/]/g, '_')}.json`;
fs.writeFileSync(file, JSON.stringify(out, null, 1));
const tally = {}; for (const r of out) { const k = r.outside ? 'outside' : r.ok ? (r.partial ? 'drawn, some asks not found' : r.rounds ? 'ok after repair' : 'ok') : 'failed'; tally[k] = (tally[k] || 0) + 1; }
const codes = {}; for (const r of out) if (!r.ok) for (const e of r.errors || []) codes[e.code] = (codes[e.code] || 0) + 1;
console.log('\n', JSON.stringify(tally), '\n', JSON.stringify(codes), '\n', file);
