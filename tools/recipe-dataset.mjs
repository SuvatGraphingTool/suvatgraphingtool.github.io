#!/usr/bin/env node
// recipe-dataset.mjs — the question → recipe pairs a small reader model is
// trained on, every one of them checked by the app's own engines first.
//
//   node tools/recipe-dataset.mjs seed  > seed.jsonl       the library's own pairs (its paraphrases, its numbers)
//   node tools/recipe-dataset.mjs check < pairs.jsonl > kept.jsonl
//        keeps only the pairs whose recipe the engine solves (and, where the pair says what the paper's answer
//        is, gives that answer); says on stderr how many were thrown away and why
//   node tools/recipe-dataset.mjs split < kept.jsonl       writes train.jsonl and test.jsonl beside it, one past paper in ten held out
//
// A pair is one JSON line: { "input": the question, in words, "output": { "scenario": a library id, "boxes": {…} },
// "paper"?: { "find": a path into the solution, "value": the mark scheme's number, "tol"? } }.
// The design is in design/model/README.md. Nothing here calls a model: the teacher that writes recipes for new
// questions is a separate, paid step, and the reader's allowance is shared with the live site.

import fs from 'node:fs';
import path from 'node:path';
import { LIBRARY } from '../js/library.js';
import { KITS } from '../js/kits/index.js';

const mode = process.argv[2];
const read = () => fs.readFileSync(0, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
// a path as the library writes one: 'meet.t', 'f.startOf(3)', 'answers.0.value'
const dig = (o, p) => String(p).split('.').reduce((x, k) => {
  if (x == null) return x;
  const call = /^(\w+)\(([^)]*)\)$/.exec(k);
  if (call) return typeof x[call[1]] === 'function' ? x[call[1]](...call[2].split(',').filter(Boolean).map(Number)) : undefined;
  if (Array.isArray(x) && !/^\d+$/.test(k)) return x.find((e) => [e?.key, e?.name, e?.id, e?.kind].includes(k));
  return x[k];
}, o);
/** Half the last place the paper gives: 0.11 is within 0.005. */
const halfPlace = (v) => { const t = String(v), i = t.indexOf('.'); return i < 0 ? 0.5 : 0.5 * 10 ** -(t.length - i - 1); };

/** Does the engine solve this recipe, and give the paper's answer when one is named? */
export function verify(pair) {
  const s = LIBRARY.find((x) => x.id === pair?.output?.scenario);
  if (!s) return 'no such scenario';
  const K = KITS[s.kit];
  if (!K) return 'no kit';
  let solved;
  try { solved = K.solve(K.read({ ...pair.output.boxes })); } catch (e) { return `engine threw: ${e.message}`; }
  if (!solved?.ok) return `engine refused: ${String(solved?.reason || '').replace(/<[^>]+>/g, '').slice(0, 80)}`;
  if (pair.paper) {
    const v = dig(solved, pair.paper.find), want = pair.paper.value, tol = pair.paper.tol ?? Math.max(halfPlace(want), Math.abs(want) * 1e-9);
    if (typeof v !== 'number' || Math.abs(v - want) > tol) return `answer ${v} is not the paper's ${want}`;
  }
  return null;
}

if (mode === 'seed') {
  // each scenario's own question (its card line and its parts, in our own words) with its first paper's boxes,
  // and each further answer with the boxes of its own paper
  for (const s of LIBRARY) {
    if (!s.example) continue;
    const asks = (s.parts || []).filter((p) => p.ask).map((p) => p.ask.replace(/\$/g, ''));
    const first = (s.parts || []).find((p) => p.paper != null && typeof p.find === 'string');
    const pair = { input: `${s.sub[0].toUpperCase()}${s.sub.slice(1)} ${asks.join(' ')}`.trim(), output: { scenario: s.id, boxes: s.example },
      ...(first ? { paper: { find: first.find, value: first.paper, tol: first.tol } } : {}) };
    process.stdout.write(`${JSON.stringify(pair)}\n`);
    for (const a of s.answers || []) {
      if (!a.example || !a.say) continue;
      process.stdout.write(`${JSON.stringify({ input: `${s.name}: ${a.say}.`, output: { scenario: s.id, boxes: a.example }, ...(a.paper != null && typeof a.find === 'string' ? { paper: { find: a.find, value: a.paper, tol: a.tol } } : {}) })}\n`);
    }
  }
} else if (mode === 'check') {
  const why = new Map(); let kept = 0, all = 0;
  for (const p of read()) { all++; const bad = verify(p); if (bad) { const k = bad.split(':')[0]; why.set(k, (why.get(k) || 0) + 1); } else { kept++; process.stdout.write(`${JSON.stringify(p)}\n`); } }
  process.stderr.write(`kept ${kept} of ${all}${why.size ? `; thrown away: ${[...why].map(([k, n]) => `${n} ${k}`).join(', ')}` : ''}\n`);
} else if (mode === 'split') {
  const rows = read(), out = process.argv[3] || '.';
  // hold out whole scenarios' pairs in turn, so the test set has papers the model never saw (one in ten)
  const ids = [...new Set(rows.map((r) => r.output.scenario))].sort();
  const held = new Set(ids.filter((_, i) => i % 10 === 9));
  fs.writeFileSync(path.join(out, 'train.jsonl'), rows.filter((r) => !held.has(r.output.scenario)).map((r) => JSON.stringify(r)).join('\n') + '\n');
  fs.writeFileSync(path.join(out, 'test.jsonl'), rows.filter((r) => held.has(r.output.scenario)).map((r) => JSON.stringify(r)).join('\n') + '\n');
  process.stderr.write(`train ${rows.filter((r) => !held.has(r.output.scenario)).length}, test ${rows.filter((r) => held.has(r.output.scenario)).length} (held out: ${[...held].join(', ')})\n`);
} else {
  process.stderr.write('usage: recipe-dataset.mjs seed | check < pairs.jsonl | split [dir] < kept.jsonl\n');
  process.exit(2);
}
