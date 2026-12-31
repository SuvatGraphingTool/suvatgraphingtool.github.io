// scene/sketch.js — a question the course engine has no stages for, read as a SKETCH
// and still drawn: never "that is not something I draw" (the user, 31 Dec).
//
// A sketch is what a student would draw on paper: the things, the arrows on them
// (forces, velocities, accelerations, fields), the quantities the question gives,
// and the laws that tie them. The laws (js/scene/laws.js) find every number the
// question fixes; what it does not fix is said, never made up (rule 4). A thing
// that moves — in a line with a steady acceleration, or round a circle — is
// played, from the numbers found.
//
// sketch = {
//   g?: 9.8,
//   things:     [{ id, is, on?: 'floor|table|slope|air|space|water|string|track', angle?: slope ° }],
//   quantities: [{ sym, of?, value: number | "?", unit?, say?, assumed?: "why this value" }],
//   laws:       [{ law, of?, bind?: { letter: sym | "sym@thing" } }],
//   arrows:     [{ of, sym, kind: 'force|velocity|acceleration|impulse|momentum', dir, say? }],
//   field?:     { kind: 'magnetic|electric|gravitational', dir: 'into|out|up|down|left|right', sym? },
//   motion?:    [{ of, kind: 'line|circle|still', dir?, u?, a?, v?, r?, for? }],   (u, a, v, r: symbols of that thing)
//   asks:       [{ sym, of? }]
// }
// dir: 'right|left|up|down|into|out' or degrees anticlockwise from the right.

import { massOf } from './set.js';
import { LAWS, solveLaws, keyOf } from './laws.js';
import { SETUPS } from './setups.js';
import { MORE } from './setups-more.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const DIRS = { right: 0, left: 180, up: 90, down: 270, forward: 0, back: 180, backward: 180 };
const KINDS = new Set(['force', 'velocity', 'acceleration', 'impulse', 'momentum', 'displacement']);

/** units a symbol is usually in, when the sketch does not say */
const UNIT_OF = { F: 'N', W: 'N', R: 'N', T: 'N', P: 'W', m: 'kg', a: 'm s^-2', g: 'm s^-2', v: 'm s^-1', u: 'm s^-1', s: 'm', h: 'm', x: 'm', d: 'm', r: 'm', l: 'm',
  t: 's', E: 'J', I: 'N s', p: 'kg m s^-1', k: 'N m^-1', mu: '', e: '', theta: '°', M: 'N m', q: 'C', B: 'T', omega: 'rad s^-1', rho: 'kg m^-3', V: 'm^3', A: 'm^2', lambda: 'N' };
const defaultUnit = (sym) => unitOf(sym);
export const unitOf = (sym, given) => (typeof given === 'string' ? given : UNIT_OF[String(sym).replace(/_?\d+$/, '').replace(/^([A-Za-z]+).*$/, '$1')] ?? UNIT_OF[String(sym)[0]] ?? '');

/** where a direction points, in degrees anticlockwise from the right; into/out are across the page */
export function angleOf(dir) {
  if (fin(dir)) return dir;
  const d = String(dir || '').toLowerCase().trim();
  if (d in DIRS) return DIRS[d];
  const n = Number(d.replace(/°$/, ''));
  return fin(n) ? n : null;
}

/** what is wrong with a sketch, in codes the reader can be sent back with */
export function checkSketch(sk) {
  const errors = [];
  const err = (code, path, hint) => errors.push({ code, path, hint });
  if (!sk || typeof sk !== 'object') { err('no-sketch', 'sketch', 'Give the sketch as an object: things, quantities, laws, arrows, asks.'); return errors; }
  const things = Array.isArray(sk.things) ? sk.things : [];
  if (!things.length) err('no-things', 'sketch.things', 'Name at least one thing in it: {"id","is"}.');
  const ids = new Set(things.map((t) => t?.id).filter(Boolean));
  const qs = Array.isArray(sk.quantities) ? sk.quantities : [];
  qs.forEach((q, i) => {
    if (!q || typeof q.sym !== 'string' || !q.sym) err('bad-quantity', `sketch.quantities[${i}]`, 'Each quantity has a "sym" (F, m, a, v, u, t, s, T, R, mu, theta, B, q, r…).');
    else if (q.of && !ids.has(q.of)) err('unknown-thing', `sketch.quantities[${i}].of`, `There is no thing called “${q.of}”.`);
    if (q && q.value !== '?' && !fin(q.value)) err('bad-value', `sketch.quantities[${i}].value`, 'A value is a number, or "?" for one the question asks for.');
  });
  (Array.isArray(sk.laws) ? sk.laws : []).forEach((L, i) => {
    if (!LAWS[L?.law] && !SETUPS[L?.law]) err('unknown-law', `sketch.laws[${i}]`, `“${L?.law}” is not a law here. Use one of: ${Object.keys(LAWS).join(', ')}.`);
    if (L?.of && !ids.has(L.of)) err('unknown-thing', `sketch.laws[${i}].of`, `There is no thing called “${L.of}”.`);
  });
  (Array.isArray(sk.arrows) ? sk.arrows : []).forEach((a, i) => {
    if (!a || !ids.has(a.of)) err('unknown-thing', `sketch.arrows[${i}].of`, `An arrow is on a thing: “${a?.of}” is not one.`);
    if (a && !KINDS.has(a.kind)) err('bad-arrow', `sketch.arrows[${i}].kind`, `An arrow is a ${[...KINDS].join(', ')}.`);
    if (a && a.dir != null && angleOf(a.dir) == null && !['into', 'out'].includes(String(a.dir))) err('bad-dir', `sketch.arrows[${i}].dir`, 'A direction is right, left, up, down, into, out, or degrees anticlockwise from the right.');
  });
  return errors;
}

/** "v2 is v1": a quantity given as another one's name is that one, wherever it is written */
function sameAs(sk) {
  const qs = Array.isArray(sk?.quantities) ? sk.quantities : [], to = new Map();
  for (const q of qs) if (typeof q?.value === 'string' && /^[a-zA-Z]+_?\d+(?:@\w+)?$/.test(q.value)) { const [sym, of] = q.value.split('@'), o = qs.find((x) => x !== q && x?.sym === sym && (!of || x.of === of)); if (o) to.set(q, o); }
  if (!to.size) return sk;
  const swap = (sym, of) => { for (const [a, b] of to) if (a.sym === sym && (!of || !a.of || a.of === of)) return b; return null; }, bound = (s) => { const [sym, of] = String(s).split('@'), b = swap(sym, of); return b ? (b.of ? `${b.sym}@${b.of}` : b.sym) : s; };
  const point = (x) => { const b = x && swap(x.sym, x.of); return b ? { ...x, sym: b.sym, ...(b.of ? { of: b.of } : {}) } : x; };
  return { ...sk, quantities: qs.filter((q) => !to.has(q)), laws: (sk.laws || []).map((L) => (L?.bind ? { ...L, bind: Object.fromEntries(Object.entries(L.bind).map(([k, s]) => [k, bound(s)])) } : L)), asks: Array.isArray(sk.asks) ? sk.asks.map(point) : sk.asks };
}

/**
 * Solve a sketch: every quantity the laws fix, the answers to its asks, what it took
 * as assumed, and how each thing moves.
 * @returns {{ ok: true, answers, assumed, steps, values, motion, unknown } | { ok: false, errors }}
 */
export function solveSketch(sk0) {
  const sk = sameAs(sk0);
  // masses (or lengths, speeds) given as a letter — "masses m and 2m": solve at m = 1 and m = 2; an answer that
  // does not change does not depend on m, one that doubles is so much times m, and is said so
  const LET = /^\s*(\d+(?:\.\d+)?)?\s*\*?\s*([a-zA-Z])\s*(?:\/\s*(\d+(?:\.\d+)?))?\s*$/;
  const L = (sk?.quantities || []).map((q) => typeof q?.value === 'string' && q.value !== '?' && LET.exec(q.value)?.[2]).find(Boolean);
  if (!L) return solveFixed(sk);
  const at = (x) => ({ ...sk, quantities: sk.quantities.map((q) => {
    const m = typeof q?.value === 'string' && LET.exec(q.value);
    return m && m[2] === L ? { ...q, value: (m[1] ? +m[1] : 1) * x / (m[3] ? +m[3] : 1), per: L } : q;
  }) });
  const r1 = solveFixed(at(1)), r2 = solveFixed(at(2));
  if (!r1.ok || !r2.ok) return r1;
  const close = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  const answers = r1.answers.map((a, i) => {
    const b = r2.answers[i];
    if (!a.ok || !b?.ok || close(a.value, b.value)) return a;
    if (close(b.value, 2 * a.value)) return { ...a, times: L };
    return { ...a, ok: false, value: null, why: `it depends on ${L}` };
  });
  return { ...r1, answers, letter: L };
}

function solveFixed(sk) {
  const errors = checkSketch(sk);
  if (errors.length) return { ok: false, errors };
  const g = fin(sk.g) ? sk.g : 9.8;
  const qs = sk.quantities || [];
  const solved = solveLaws(qs, sk.laws || [], { g });
  // (an arrangement's own letters keep its own units: the V of a journey is a speed, not a volume)
  const own = MORE[(sk.laws || []).find((L) => MORE[L?.law])?.law]?.letters, unitOf = (sym, given) => (typeof given === 'string' ? given : own?.[sym] ? own[sym][0] : defaultUnit(sym));
  if (solved.errors.length) return { ok: false, errors: solved.errors };
  const V = solved.values, val = (sym, of) => V.get(keyOf(sym, of)) ?? V.get(keyOf(sym));
  const meta = new Map(qs.map((q) => [keyOf(q.sym, q.of), q]));
  // (1200 − 1200 left as 2e−13: nothing, beside the other numbers in its own unit)
  { const by = {}, un = (k) => unitOf(k.split('@')[0], meta.get(k)?.unit) || ''; for (const [k, v] of solved.values) by[un(k)] = Math.max(by[un(k)] || 0, Math.abs(v.value)); for (const [k, v] of solved.values) if (v.value !== 0 && Math.abs(v.value) < 1e-13 * by[un(k)]) v.value = 0; }
  // what the question asks: its "?"s and its asks, each found or said to be not fixed
  const want = [...qs.filter((q) => q.value === '?').map((q) => ({ sym: q.sym, of: q.of })), ...(Array.isArray(sk.asks) ? sk.asks : [])]
    .filter((a, i, all) => a && all.findIndex((b) => b && b.sym === a.sym && ((b.of || null) === (a.of || null) || !b.of || !a.of)) === i);
  const answers = want.map((a) => {
    const v = val(a.sym, a.of), m = meta.get(keyOf(a.sym, a.of));
    const base = { ask: { q: m?.say || a.say || a.sym, thing: a.of || null, sym: a.sym }, unit: unitOf(a.sym, m?.unit) };
    return v ? { ...base, ok: true, value: v.value, also: v.also } : { ...base, ok: false, value: null, why: 'the question does not give enough to fix it' };
  });
  const errs = answers.filter((a) => !a.ok).map((a) => ({ code: 'unfixed', path: `asks ${a.ask.sym}${a.ask.thing ? `@${a.ask.thing}` : ''}`,
    hint: `Nothing fixes ${a.ask.sym}${a.ask.thing ? ` of ${a.ask.thing}` : ''}: add the law that ties it to what is given (the LAWS list), check each law's letters are bound to the right quantities, or, if the question truly leaves a quantity out, give it a sensible value with "assumed": "why".` }));
  if (errs.length) {
    // NEVER ASK FOR A NUMBER: a mass the question leaves out takes a typical one for what the thing is, said as
    // assumed (a 5 kg box, a 1500 kg car, a particle 1 kg), and the laws run again — once
    if (!sk._filled) {
      const has = (id) => qs.some((q) => q?.of === id && /^m\d*$/.test(q.sym || ''));
      const add = (sk.things || []).filter((t) => t?.id && !has(t.id) && (sk.laws || []).some((L) => L?.of === t.id && (LAWS[L.law]?.vars || SETUPS[L.law]?.letters || []).includes('m')))
        .map((t) => { const m = massOf(t.is) ?? massOf(t.id) ?? 1; return { sym: 'm', of: t.id, value: m, unit: 'kg', say: 'mass', assumed: `typical for ${/^[aeiou]/i.test(t.is || '') ? 'an' : 'a'} ${t.is || 'thing like it'} (not given)` }; });
      if (add.length) { const again = solveSketch({ ...sk, quantities: [...qs, ...add], _filled: true }); if (again.ok) return again; }
    }
    return { ok: false, errors: errs, partial: { answers, steps: solved.steps } };
  }
  const nameOf = (id) => { const t = (sk.things || []).find((x) => x.id === id); return t?.is || id; };
  const assumed = qs.filter((q) => q.assumed && fin(q.value)).map((q) => `${q.say || q.sym}${q.of ? ` of the ${nameOf(q.of)}` : ''} = ${q.value}${unitOf(q.sym, q.unit) ? ` ${unitOf(q.sym, q.unit).replace('^-1', '⁻¹').replace('^-2', '⁻²')}` : ''}: ${q.assumed}`);
  if ((sk.laws || []).some((L) => (LAWS[L.law]?.vars || SETUPS[L.law]?.letters || []).includes('g')) && !fin(sk.g) && !qs.some((q) => q.sym === 'g')) assumed.push('g = 9.8 m s⁻²'); if (sk.gOn && fin(sk.g)) assumed.push(`g on ${sk.gOn} = ${sk.g} m s⁻²`);
  // how each thing moves, in numbers: a line from u with a, or a circle of radius r at speed v
  const motion = (Array.isArray(sk.motion) ? sk.motion : []).map((mo) => {
    if (!mo?.of) return null;
    const n = (s, d) => { const v = s != null ? val(s, mo.of) : null; return v ? v.value : d; };
    if (mo.kind === 'circle') { const r = n(mo.r ?? 'r', null), v = n(mo.v ?? 'v', null); return r > 0 && v ? { of: mo.of, kind: 'circle', r, v, dir: mo.dir === 'clockwise' ? -1 : 1 } : null; }
    if (mo.kind === 'line') return { of: mo.of, kind: 'line', u: n(mo.u ?? 'u', 0), a: n(mo.a ?? 'a', 0), dir: angleOf(mo.dir) ?? 0, for: fin(mo.for) ? mo.for : n('t', null) };
    return { of: mo.of, kind: 'still' };
  }).filter(Boolean);
  // the arrows, each with its size where one is known
  const arrows = (sk.arrows || []).map((a) => { const v = val(a.sym, a.of); return { ...a, value: v ? v.value : null, unit: unitOf(a.sym, (meta.get(keyOf(a.sym, a.of)) ?? meta.get(keyOf(a.sym)))?.unit), angle: angleOf(a.dir) }; });
  const values = [...V].map(([k, v]) => { const [sym, of] = k.split('@'); return { sym, of: of || null, value: v.value, also: v.also, given: !!v.given, assumed: v.assumed || null, unit: unitOf(sym, meta.get(k)?.unit), from: v.from || null }; });
  return { ok: true, sketch: true, setup: (sk.laws || []).find((L) => SETUPS[L?.law])?.law || null, answers, assumed, steps: solved.steps, values, motion, arrows, things: sk.things, field: sk.field || null, unknown: solved.unknown };
}
