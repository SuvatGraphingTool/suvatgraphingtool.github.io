// scene/laws.js — the laws of mechanics (and the few beyond it a student may ask
// for), and a solver that finds every quantity they fix from the ones given.
//
// The draw-anything reader never says "that is not something I draw" (the user,
// 31 Dec: "we don't say no, we can't do that — we just don't say that"). A question
// the course engine (engine.js) has no stages for — a jelly hit with a 20 N force,
// a charged particle in a magnetic field, two particles over a pulley — is read as a
// SKETCH: the things in it, the quantities the question gives (by symbol, per thing),
// and the laws that tie them together. This file works out the rest, exactly; the
// model never computes (rule 4: only js/core and js/scene calculate).
//
// Every law is written with no division, as a polynomial in each of its quantities,
// of degree two at most ("a r = v²", not "a = v²/r"): so any ONE unknown in a law is
// found exactly, from the law's value at three points, whichever quantity it is.
// Where a quantity has two roots, both are kept and the one the question means is
// chosen by sign (a time, a mass, a distance, a speed's size are never negative).

import { expandSetup } from './setups.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
export const G_NEWTON = 6.674e-11;

/**
 * The laws. Each: its quantities (the law's own letters), the equation as f = 0,
 * and how it is written for a student (source for js/notation.js).
 * A sketch binds a law's letters to its own quantities: { law, of, bind? }.
 */
export const LAWS = {
  // Newton
  newton2:   { vars: ['F', 'm', 'a'], f: (q) => q.F - q.m * q.a, says: 'F = ma', what: 'resultant force = mass × acceleration' },
  weight:    { vars: ['W', 'm', 'g'], f: (q) => q.W - q.m * q.g, says: 'W = mg', what: 'weight' },
  friction:  { vars: ['F', 'mu', 'R'], f: (q) => q.F - q.mu * q.R, says: 'F = mu R', what: 'friction at its limit' },
  resultant: { vars: ['R', 'P', 'Q'], f: (q) => q.R - (q.P - q.Q), says: 'R = P - Q', what: 'two forces along one line, opposite ways' },
  sum:       { vars: ['R', 'P', 'Q'], f: (q) => q.R - (q.P + q.Q), says: 'R = P + Q', what: 'two forces along one line, the same way' },
  resolve:   { vars: ['X', 'F', 'theta'], f: (q) => q.X - q.F * Math.cos(q.theta * Math.PI / 180), says: 'X = F cos(theta)', what: 'a force resolved along a direction θ from it', deg: ['theta'] },
  resolve_sin: { vars: ['X', 'F', 'theta'], f: (q) => q.X - q.F * Math.sin(q.theta * Math.PI / 180), says: 'X = F sin(theta)', what: 'a force resolved across a direction θ from it', deg: ['theta'] },
  incline:   { vars: ['W', 'm', 'g', 'theta'], f: (q) => q.W - q.m * q.g * Math.sin(q.theta * Math.PI / 180), says: 'W = mg sin(theta)', what: 'weight down an incline at θ', deg: ['theta'] },
  normal:    { vars: ['R', 'm', 'g', 'theta'], f: (q) => q.R - q.m * q.g * Math.cos(q.theta * Math.PI / 180), says: 'R = mg cos(theta)', what: 'normal reaction on an incline at θ', deg: ['theta'] },
  // the five equations of motion
  suvat_v:   { vars: ['v', 'u', 'a', 't'], f: (q) => q.v - q.u - q.a * q.t, says: 'v = u + at', what: 'constant acceleration' },
  suvat_s:   { vars: ['s', 'u', 'a', 't'], f: (q) => q.s - q.u * q.t - 0.5 * q.a * q.t * q.t, says: 's = ut + (1/2)at^2', what: 'constant acceleration' },
  suvat_v2:  { vars: ['v', 'u', 'a', 's'], f: (q) => q.v * q.v - q.u * q.u - 2 * q.a * q.s, says: 'v^2 = u^2 + 2as', what: 'constant acceleration' },
  suvat_avg: { vars: ['s', 'u', 'v', 't'], f: (q) => 2 * q.s - (q.u + q.v) * q.t, says: 's = (1/2)(u + v)t', what: 'constant acceleration' },
  suvat_end: { vars: ['s', 'v', 'a', 't'], f: (q) => q.s - q.v * q.t + 0.5 * q.a * q.t * q.t, says: 's = vt - (1/2)at^2', what: 'constant acceleration' },
  // momentum, impulse, collisions
  momentum:  { vars: ['p', 'm', 'v'], f: (q) => q.p - q.m * q.v, says: 'p = mv', what: 'momentum' },
  impulse:   { vars: ['I', 'F', 't'], f: (q) => q.I - q.F * q.t, says: 'I = Ft', what: 'impulse of a steady force' },
  change:    { vars: ['I', 'm', 'v', 'u'], f: (q) => q.I - q.m * (q.v - q.u), says: 'I = mv - mu', what: 'impulse = change in momentum' },
  conserve:  { vars: ['m1', 'u1', 'm2', 'u2', 'v1', 'v2'], f: (q) => q.m1 * q.u1 + q.m2 * q.u2 - q.m1 * q.v1 - q.m2 * q.v2, says: 'm_1 u_1 + m_2 u_2 = m_1 v_1 + m_2 v_2', what: 'momentum is conserved' },
  restitution: { vars: ['e', 'u1', 'u2', 'v1', 'v2'], f: (q) => q.e * (q.u1 - q.u2) - (q.v2 - q.v1), says: 'v_2 - v_1 = e(u_1 - u_2)', what: 'Newton’s law of restitution' },
  // energy, work, power
  ke:        { vars: ['E', 'm', 'v'], f: (q) => 2 * q.E - q.m * q.v * q.v, says: 'E = (1/2)mv^2', what: 'kinetic energy' },
  gpe:       { vars: ['E', 'm', 'g', 'h'], f: (q) => q.E - q.m * q.g * q.h, says: 'E = mgh', what: 'gravitational potential energy' },
  epe:       { vars: ['E', 'k', 'x'], f: (q) => 2 * q.E - q.k * q.x * q.x, says: 'E = (1/2)kx^2', what: 'elastic energy' },
  epe_lambda: { vars: ['E', 'lambda', 'x', 'l'], f: (q) => 2 * q.E * q.l - q.lambda * q.x * q.x, says: 'E = (lambda x^2)/(2l)', what: 'elastic energy, by the modulus' },
  energy:    { vars: ['E1', 'E2', 'W'], f: (q) => q.E2 - q.E1 - q.W, says: 'E_2 = E_1 + W', what: 'energy at the end = energy at the start + work done on it' },
  work:      { vars: ['W', 'F', 's'], f: (q) => q.W - q.F * q.s, says: 'W = Fs', what: 'work done by a steady force along its line' },
  power:     { vars: ['P', 'F', 'v'], f: (q) => q.P - q.F * q.v, says: 'P = Fv', what: 'power of a driving force' },
  rate:      { vars: ['P', 'W', 't'], f: (q) => q.P * q.t - q.W, says: 'P = W/t', what: 'power, as work done each second' },
  // springs and strings
  hooke:     { vars: ['T', 'k', 'x'], f: (q) => q.T - q.k * q.x, says: 'T = kx', what: 'Hooke’s law' },
  hooke_lambda: { vars: ['T', 'lambda', 'x', 'l'], f: (q) => q.T * q.l - q.lambda * q.x, says: 'T = (lambda x)/l', what: 'Hooke’s law, by the modulus' },
  // circles
  centripetal: { vars: ['a', 'v', 'r'], f: (q) => q.a * q.r - q.v * q.v, says: 'a = v^2/r', what: 'acceleration towards the centre' },
  angular:   { vars: ['v', 'omega', 'r'], f: (q) => q.v - q.omega * q.r, says: 'v = omega r', what: 'speed round a circle' },
  rpm:       { vars: ['omega', 'N'], f: (q) => 60 * q.omega - 2 * Math.PI * q.N, says: 'omega = (2 pi N)/60', what: 'N turns a minute, as an angular speed' },
  period:    { vars: ['T', 'r', 'v'], f: (q) => q.T * q.v - 2 * Math.PI * q.r, says: 'T = (2 pi r)/v', what: 'the time for one turn' },
  // turning
  moment:    { vars: ['M', 'F', 'd'], f: (q) => q.M - q.F * q.d, says: 'M = Fd', what: 'moment of a force about a point' },
  // beyond mechanics, when a student asks
  gravitation: { vars: ['F', 'm1', 'm2', 'r'], f: (q) => q.F * q.r * q.r - G_NEWTON * q.m1 * q.m2, says: 'F = (G m_1 m_2)/r^2', what: 'Newton’s law of gravitation' },
  electric:  { vars: ['F', 'q', 'E'], f: (q) => q.F - q.q * q.E, says: 'F = qE', what: 'force on a charge in an electric field' },
  magnetic:  { vars: ['F', 'q', 'v', 'B'], f: (q) => q.F - q.q * q.v * q.B, says: 'F = qvB', what: 'force on a charge moving across a magnetic field' },
  gyro:      { vars: ['r', 'm', 'v', 'q', 'B'], f: (q) => q.r * q.q * q.B - q.m * q.v, says: 'r = (mv)/(qB)', what: 'radius of a charge’s circle in a magnetic field' },
  pressure:  { vars: ['p', 'F', 'A'], f: (q) => q.p * q.A - q.F, says: 'p = F/A', what: 'pressure' },
  density:   { vars: ['rho', 'm', 'V'], f: (q) => q.rho * q.V - q.m, says: 'rho = m/V', what: 'density' },
};

// quantities that are a size, never below zero: of two roots, the one that is not negative
const SIZE = new Set(['m', 'm1', 'm2', 't', 'T', 'r', 'R', 'W', 'mu', 'k', 'lambda', 'l', 'g', 'E', 'E1', 'E2', 'A', 'V', 'rho', 'p_', 'd', 'h', 'e', 'B', 'omega']);
const isSize = (sym) => SIZE.has(sym) || SIZE.has(String(sym).replace(/_?\d+$/, ''));

/** the roots of the law in one unknown, exactly: it is a polynomial of degree ≤ 2 in it */
function rootsIn(law, known, x) {
  const at = (v) => law.f({ ...known, [x]: v });
  if (law.roots?.[x]) return law.roots[x](known);
  // a law in an angle is P − Q·cos θ or P − Q·sin θ: two values of it fix P and Q, and the angle is the inverse
  if (law.deg?.includes(x)) {
    const cos = /cos/.test(law.says), f0 = at(0), f90 = at(90);
    const P = cos ? f90 : f0, Q = cos ? f90 - f0 : f0 - f90;
    if (Math.abs(Q) < 1e-14) return [];
    const s = P / Q;
    if (!(s >= -1 - 1e-9 && s <= 1 + 1e-9)) return [];
    const c = Math.max(-1, Math.min(1, s));
    return [(cos ? Math.acos(c) : Math.asin(c)) * 180 / Math.PI];
  }
  const f0 = at(0), f1 = at(1), fm = at(-1);
  const a = (f1 + fm) / 2 - f0, b = (f1 - fm) / 2, c = f0;
  const scale = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), 1e-300);
  if (Math.abs(a) <= 1e-12 * scale) {
    if (Math.abs(b) <= 1e-14 * scale) return [];
    return [-c / b];
  }
  const D = b * b - 4 * a * c;
  if (D < -1e-12 * b * b) return [];
  const s = Math.sqrt(Math.max(0, D)), qq = -0.5 * (b + Math.sign(b || 1) * s);
  const r = [qq / a, qq !== 0 ? c / qq : -b / (2 * a)];
  // of two roots: the ones not below zero first, the smaller first (the first time it is there), then the rest
  return [...new Set(r.map((v) => +v.toPrecision(15)))].sort((p, q) => (p < 0) - (q < 0) || (p < 0 ? q - p : p - q));
}

/** laws that share unknowns, solved at once: every one must be linear in them; true if anything was found */
function together(bound, values, steps) {
  const live0 = bound.filter((B) => !B.dead && B.def.vars.some((v) => !values.has(B.map[v])));
  const U0 = [...new Set(live0.flatMap((B) => B.def.vars.map((v) => B.map[v]).filter((k) => !values.has(k))))];
  const lineOf = (B, U) => {
    const f = (x) => { const q = {}; for (const v of B.def.vars) { const k = B.map[v]; q[v] = values.has(k) ? values.get(k).value : x[U.indexOf(k)] ?? 0; } return B.def.f(q); };
    const z = U.map(() => 0), f0 = f(z), row = U.map((_, j) => { const e = z.slice(); e[j] = 1; return f(e) - f0; });
    // linear, or it is not for this: f(2e) and f(e_i + e_j) as a line would have them
    const lin = U.every((_, j) => { const e = z.slice(); e[j] = 2; return Math.abs(f(e) - f0 - 2 * row[j]) < 1e-9 * (1 + Math.abs(f0) + Math.abs(row[j])); })
      && U.every((_, i) => U.every((__, j) => { if (j <= i) return true; const e = z.slice(); e[i] = 1; e[j] = 1; return Math.abs(f(e) - f0 - row[i] - row[j]) < 1e-9 * (1 + Math.abs(f0)); }));
    return lin ? { a: row, b: -f0, B } : null;
  };
  // the laws that are linear in what they do not know, solved together; a law that is not (v² = u² + 2as) waits
  // until they have given it all but one of its letters
  const live = live0.filter((B) => lineOf(B, U0));
  const U = [...new Set(live.flatMap((B) => B.def.vars.map((v) => B.map[v]).filter((k) => !values.has(k))))];
  if (U.length < 2 || live.length < U.length || U.length > 8) return false;
  const rows = live.map((B) => lineOf(B, U));
  // Gaussian elimination with pivoting, on as many rows as there are unknowns that are independent
  const n = U.length, A = rows.map((r) => [...r.a, r.b]);
  let rank = 0;
  for (let c = 0; c < n && rank < A.length; c++) {
    let piv = rank; for (let r = rank + 1; r < A.length; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    if (Math.abs(A[piv][c]) < 1e-12) return false;
    [A[rank], A[piv]] = [A[piv], A[rank]];
    for (let r = 0; r < A.length; r++) if (r !== rank) { const k = A[r][c] / A[rank][c]; for (let cc = c; cc <= n; cc++) A[r][cc] -= k * A[rank][cc]; }
    rank++;
  }
  if (rank < n) return false;
  const laws = live.map((B) => B.L.law);
  U.forEach((k, j) => {
    const value = A[j][n] / A[j][j];
    values.set(k, { value, from: 'together' });
    steps.push({ law: 'together', says: live.map((B) => B.def.says).join(';  '), what: `${laws.length} equations solved together`, sym: k.split('@')[0], of: k.split('@')[1] || null, value });
  });
  return true;
}

/** a quantity's key: its symbol and whose it is */
export const keyOf = (sym, of) => (of ? `${sym}@${of}` : sym);

/**
 * Solve a sketch's quantities.
 * @param quantities  [{ sym, of?, value: number | '?' | undefined, unit?, say?, assumed? }]
 * @param laws        [{ law, of?, bind?: { lawLetter: sym or "sym@thing" } }]
 * @param g           gravity, if a law needs it and no quantity gives it
 * @returns {{ ok, values: Map key→{value, also?, from?}, steps: [{ law, says, sym, of, value, also? }], unknown: [keys], errors: [] }}
 */
export function solveLaws(quantities = [], laws0 = [], { g = 9.8 } = {}) {
  const errors = [];
  const values = new Map(), wanted = new Set();
  // a letter bound to a number ("u": 0) is that number; to a sum ("F": "W_B - T") a quantity of its own, tied by its sum
  // (a whole arrangement named as one law, js/scene/setups.js, is its equations)
  const extra = [], laws = (Array.isArray(laws0) ? laws0 : []).flatMap((L) => expandSetup(L) || [L]).map((L) => {
    if (!L?.bind || typeof L.bind !== 'object') return L;
    const bind = { ...L.bind };
    for (const [v, to0] of Object.entries(bind)) {
      // (a number written as a word, "R": "0", is that number)
      const to = typeof to0 === 'string' && /^\s*[-−]?\d+(?:\.\d+)?\s*$/.test(to0) ? Number(to0.replace('−', '-')) : to0;
      if (fin(to)) { bind[v] = `#${to}`; values.set(`#${to}`, { value: to, std: true }); continue; }
      if (typeof to !== 'string' || !/[A-Za-z_][\w@]*\s*[-+]|[-+]\s*[A-Za-z_\d]/.test(to.trim().replace(/^-/, '0-'))) continue;
      const terms = [...to.replace(/\s+/g, '').matchAll(/([+-]?)(\d*\.?\d*)\*?([A-Za-z_][\w@]*)/g)].map((m) => ({ c: (m[1] === '-' ? -1 : 1) * (m[2] ? +m[2] : 1), name: m[3] }));
      if (!terms.length || terms.map((t) => `${t.c}${t.name}`).join('').length < 2) continue;
      const name = `(${to.replace(/\s+/g, '')})`;
      bind[v] = name;
      const vars = ['R', ...terms.map((_, i) => `x${i}`)];
      extra.push({ law: `sum of ${name}`, bind: Object.fromEntries([['R', name], ...terms.map((t, i) => [`x${i}`, t.name])]),
        def: { vars, f: (q) => q.R - terms.reduce((a, t, i) => a + t.c * q[`x${i}`], 0), says: `${name.slice(1, -1)}`, what: 'as the question puts it' } });
    }
    return { ...L, bind };
  });
  for (const q of quantities) {
    if (!q || typeof q.sym !== 'string') continue;
    const k = keyOf(q.sym, q.of);
    if (fin(q.value)) values.set(k, { value: q.value, given: !q.assumed, assumed: q.assumed || null });
    else wanted.add(k);
  }
  // each law with its letters bound to quantities
  const declared = new Set(quantities.filter((q) => q && typeof q.sym === 'string').map((q) => keyOf(q.sym, q.of)));
  // every name a law is bound to (an in-between quantity such as W1 or F2, never declared), and a thing's number
  const named = new Set([...laws, ...extra].flatMap((L) => Object.values(L?.bind || {}).filter((x) => typeof x === 'string')));
  const things = [...new Set([...quantities.map((q) => q?.of), ...laws.map((L) => L?.of)].filter(Boolean))];
  const suffixOf = (of) => {
    if (!of) return null;
    const d = /(\d+)$/.exec(of)?.[1]; if (d) return d;
    // (the digits on its own mass, "m1 of A"; else its place among the things, A → 1, B → 2)
    const q = quantities.find((x) => x?.of === of && /^m\d+$/.test(x.sym || '')); if (q) return q.sym.slice(1);
    const i = things.indexOf(of); return i >= 0 && things.length > 1 ? String(i + 1) : null;
  };
  const bound = [];
  [...laws, ...extra].forEach((L, i) => {
    const def = L?.def || LAWS[L?.law];
    if (!def) { errors.push({ code: 'unknown-law', path: `sketch.laws[${i}]`, hint: `“${L?.law}” is not a law here. Use one of: ${Object.keys(LAWS).join(', ')}.` }); return; }
    const map = {};
    for (const v of def.vars) {
      // a bound name is taken as written ("T" is the T of no one thing, shared; "W@B" is B's weight);
      // a letter left unbound is the law's thing's own (its m, its a)
      const to = L.bind?.[v];
      map[v] = typeof to === 'string' && to ? to.replace(/@$/, '') : keyOf(v, L.of);
      // a name that is no quantity's, where one quantity is plainly meant: "m" for the lift's m, "W@lift" for a W of no
      // one thing — the law's own thing's first, else the only quantity of that letter (a small model's loose binding)
      if (!declared.has(map[v])) {
        const sym = map[v].split('@')[0], own = keyOf(sym, L.of), bare = keyOf(sym);
        const all = [...declared].filter((k) => k.split('@')[0] === sym);
        // (a thing's numbered letters, as small models write them: the m1 of thing "m1" or "A1" is its m; W1 its weight)
        const k = suffixOf(L.of);
        const numbered = k && !/\d$/.test(sym) ? [keyOf(`${sym}${k}`, L.of), keyOf(`${sym}${k}`), `${sym}${k}`].find((n) => declared.has(n) || named.has(n)) : null;
        map[v] = declared.has(own) ? own : declared.has(bare) ? bare : numbered || (all.length === 1 ? all[0] : map[v]);
      }
      // g, when no quantity is g: the planet's, or Earth's
      if (v === 'g' && !values.has(map[v])) values.set(map[v], { value: g, std: true });
    }
    bound.push({ def, map, L, i });
  });
  const steps = [];
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (const B of bound) {
      const missing = B.def.vars.filter((v) => !values.has(B.map[v]));
      if (missing.length !== 1) continue;
      const x = missing[0], known = {};
      for (const v of B.def.vars) if (v !== x) known[v] = values.get(B.map[v]).value;
      let r = rootsIn(B.def, known, x).filter(fin);
      // (true whatever the last letter is: at a steady speed v = u + at holds for any t. It says nothing, and nothing is wrong)
      if (!r.length) { const at = (y) => B.def.f({ ...known, [x]: y }), size = Math.max(1, ...Object.values(known).map(Math.abs)); if (Math.abs(at(1.37)) < 1e-9 * size && Math.abs(at(4.91)) < 1e-9 * size) { B.dead = true; continue; } }
      if (isSize(x.replace(/\d+$/, '')) || isSize(B.map[x].split('@')[0])) r = r.filter((v) => v >= -1e-12).map((v) => Math.abs(v) < 1e-12 ? 0 : v);
      if (!r.length) { errors.push({ code: 'no-solution', path: `sketch.laws[${B.i}]`, hint: `${B.def.says}: no ${B.map[x]} fits the other values — check them.` }); B.dead = true; continue; }
      const [value, ...also] = r;
      values.set(B.map[x], { value, also: also.length ? also : undefined, from: B.L.law });
      steps.push({ law: B.L.law, says: B.def.says, what: B.def.what, sym: B.map[x].split('@')[0], of: B.map[x].split('@')[1] || null, value, also: also.length ? also : undefined });
      moved = true;
    }
    if (moved) continue;
    // stuck with laws that share their unknowns (two particles over a pulley: a and T in both): together, as one
    // linear system, when every law left is linear in what it does not know
    if (!together(bound, values, steps)) break;
  }
  // a law with every quantity known: it must hold, or the question's numbers disagree
  for (const B of bound) {
    if (B.dead || B.def.vars.some((v) => !values.has(B.map[v]))) continue;
    const q = {}; for (const v of B.def.vars) q[v] = values.get(B.map[v]).value;
    const res = B.def.f(q), size = Math.max(...B.def.vars.map((v) => Math.abs(q[v])), 1);
    if (Math.abs(res) > 1e-6 * size * size) errors.push({ code: 'disagrees', path: `sketch.laws[${B.i}]`, hint: `${B.def.says} does not hold for the numbers given: one of them is not what the question says, or this law is not the one that applies.` });
  }
  const unknown = [...wanted].filter((k) => !values.has(k));
  return { ok: !errors.length, values, steps, unknown, errors };
}
