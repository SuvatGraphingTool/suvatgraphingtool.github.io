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
// One of the twelve (js/scenarios.js) is read flat, as the reader returns it: { "scenario": "arc", "h": 0, "u": 25,
// "angleDegrees": 40 }, checked through toApp and the screen's own solver. A refusal is { "understood": false, "note" }
// (not a motion question) or { "scenario": "other", "note" } (motion, but nothing here sets it up). "Show me one"
// is { "scenario": a library id, "example": true }, with no boxes: the app plays that scenario's own exam numbers.
// The design is in design/model/README.md. Nothing here calls a model: the teacher that writes recipes for new
// questions is a separate, paid step, and the reader's allowance is shared with the live site.

import fs from 'node:fs';
import path from 'node:path';
import { LIBRARY } from '../js/library.js';
import { KITS } from '../js/kits/index.js';
import { SCENARIOS } from '../js/scenarios.js';
import { toApp, APP_SCENARIOS } from '../js/core/question.js';
import { solveLaunch } from '../js/core/solve.js';
import { solveRoad } from '../js/core/road.js';
import { solveDescent } from '../js/core/descent.js';
import { flight, timeAbove } from '../js/core/projectile.js';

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

/**
 * One of the twelve (js/scenarios.js), read flat as the reader returns it ({ "scenario": "arc", "u": 25, … }):
 * dropped into the app's screen by toApp, then solved by the engine that screen uses, exactly as a student's
 * typing would be. A height line is held to the flight reaching it; a target, to the shot's aim reaching it.
 */
function solveTwelve(out) {
  const { scenario, ...fields } = out;
  const r = toApp({ understood: true, confidence: 'high', summary: '', scenario, ...fields });
  if (!r.ok) return { ok: false, reason: r.error };
  const sc = SCENARIOS.find((x) => x.id === r.id);
  if (sc.road) return solveRoad({ s: r.given.s, u: r.given.u, v: r.given.v, a: r.given.g, t: r.given.t, mark: r.mark, at: r.at, nth: r.nth?.n, sNth: r.nth?.s, fromRest: r.fromRest });
  if (sc.descent) {
    const d = r.descent;
    if (r.h == null || ['tOpen', 'aChute', 'vTerm'].some((k) => d[k] == null)) return { ok: false, reason: 'a parachute drop needs its height, when it opens, its deceleration and its steady speed' };
    return solveDescent({ h: r.h, g: r.given.g, ...d });
  }
  const k = { ...r.given, theta: r.theta, h: r.h };
  if (sc.noAngle) { k.u = 0; delete k.theta; }
  if (sc.lockAngle) k.theta = sc.params.theta;
  if (sc.id === 'monkey') {
    const T = r.markers.target;
    if (!T || k.u == null) return { ok: false, reason: 'the hunter needs the monkey and the speed of the shot' };
    k.theta = Math.atan2(T.y - (k.h ?? sc.params.h), T.x) * 180 / Math.PI;
    if (k.h == null) k.h = sc.params.h;
  }
  const solved = solveLaunch(k, { noAngle: sc.noAngle, lockAngle: sc.lockAngle || sc.id === 'monkey' });
  if (solved.ok && r.markers.heightLine != null) {
    solved.above = timeAbove(flight(solved.params), r.markers.heightLine);
    if (!(solved.above.above > 0)) return { ok: false, reason: 'it never reaches the height line' };
  }
  return solved;
}

/** Not a question the app can set up: the reader says so (understood false), or it is motion none of them fit. */
const isRefusal = (o) => ((o?.understood === false && o.scenario === undefined) || (o?.scenario === 'other' && o.understood === undefined)) && typeof o.note === 'string' && o.note.trim().length > 0
  && Object.keys(o).every((k) => ['understood', 'scenario', 'note'].includes(k));

/** Does the engine solve this recipe, and give the paper's answer when one is named? */
export function verify(pair) {
  const out = pair?.output;
  if (isRefusal(out)) return pair.paper ? 'a refusal has no answer' : null;
  let solved;
  if (APP_SCENARIOS.includes(out?.scenario)) {
    if (out.boxes) return 'one of the twelve is read flat, not in boxes';
    try { solved = solveTwelve(out); } catch (e) { return `engine threw: ${e.message}`; }
  } else {
    const s = LIBRARY.find((x) => x.id === out?.scenario);
    if (!s) return 'no such scenario';
    const K = KITS[s.kit];
    if (!K) return 'no kit';
    // "show me one", "can you do vectors?": { scenario, example: true } and no boxes — the app plays the scenario's own numbers
    if (out.example === true && (out.boxes || !s.example)) return 'an example request carries no boxes';
    // a kit that asks which g the paper uses gets the student's choice in the app (js/ai/gchoice.js) when the
    // question states none: the recipe leaves g out, and the check stands the kit's first g in for that choice
    const boxes = { ...(out.example === true ? s.example : out.boxes) };
    if (Array.isArray(K.g) && boxes.g == null) boxes.g = K.g[0];
    try { solved = K.solve(K.read(boxes)); } catch (e) { return `engine threw: ${e.message}`; }
  }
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
  const all = read(), out = process.argv[3] || '.';
  // hold out whole scenarios' pairs in turn, so the test set has papers the model never saw (one in ten);
  // a refusal belongs to no scenario, so one refusal in ten is held out instead
  const ref = all.filter((r) => isRefusal(r.output)), rows = all.filter((r) => !isRefusal(r.output));
  const ids = [...new Set(rows.map((r) => r.output.scenario))].sort();
  const held = new Set(ids.filter((_, i) => i % 10 === 9));
  const test = [...rows.filter((r) => held.has(r.output.scenario)), ...ref.filter((_, i) => i % 10 === 9)];
  const train = [...rows.filter((r) => !held.has(r.output.scenario)), ...ref.filter((_, i) => i % 10 !== 9)];
  fs.writeFileSync(path.join(out, 'train.jsonl'), train.map((r) => JSON.stringify(r)).join('\n') + '\n');
  fs.writeFileSync(path.join(out, 'test.jsonl'), test.map((r) => JSON.stringify(r)).join('\n') + '\n');
  process.stderr.write(`train ${train.length}, test ${test.length} (held out: ${[...held].join(', ')}, and ${test.length - rows.filter((r) => held.has(r.output.scenario)).length} refusals)\n`);
} else {
  process.stderr.write('usage: recipe-dataset.mjs seed | check < pairs.jsonl | split [dir] < kept.jsonl\n');
  process.exit(2);
}
