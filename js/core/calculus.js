// calculus.js — a particle on a straight line whose displacement, velocity or
// acceleration is a polynomial in t: variable acceleration. Differentiate to go
// from s to v to a; integrate, with a constant fixed by where (or how fast) it is
// at one instant, to go back. Then what the papers ask: when it is at
// instantaneous rest, its least or greatest velocity, where it is at a time, how
// far it travels. A polynomial whose coefficients are unknown is fixed by values
// the paper gives at chosen times. (CAIE 9709/41 Jun 2018 Q4; 9709/41 Jun 2017 Q6.)
//
// Variable acceleration is a topic of its own (the mechanics build plan, Phase 1):
// no SUVAT here, because a is not constant.
//
// CONVENTION. Metres and seconds; along the line, one way positive. t ≥ 0.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap, rat } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const NAMES = { s: 'displacement', v: 'velocity', a: 'acceleration' };
const UNIT = { s: 'm', v: 'm s^-1', a: 'm s^-2' };
/** The letters for coefficients a paper leaves unknown, in order of the power of t. */
const UNKNOWN = ['q', 'r', 'k', 'n', 'p'];

/** c[i] is the coefficient of t^i. */
export const at = (c, t) => c.reduce((s, ci, i) => s + ci * t ** i, 0);
export const der = (c) => c.slice(1).map((ci, i) => snap(ci * (i + 1)));
export const integ = (c, C = 0) => [C, ...c.map((ci, i) => snap(ci / (i + 1)))];

/** A coefficient as the paper writes it: a whole number, a small fraction, or 3 s.f. */
function coef(x) {
  const r = rat(x, 12);
  if (r && r.q === 1) return `${Math.abs(r.p)}`;
  if (r) return `${Math.abs(r.p)}/${r.q}`;
  return d(Math.abs(x));
}
/** The polynomial as notation source, highest power first: "3t^2 - 8t + 4". Coefficients may be letters (unknown). */
export function polySrc(c, names = []) {
  const parts = [];
  for (let i = c.length - 1; i >= 0; i--) {
    const nm = names[i];
    if (!nm && Math.abs(c[i]) < 1e-12) continue;
    const neg = !nm && c[i] < 0, pw = i === 0 ? '' : i === 1 ? 't' : `t^${i}`;
    let body = nm ? `${nm}${pw ? ` ${pw}` : ''}` : i > 0 && Math.abs(Math.abs(c[i]) - 1) < 1e-12 ? pw : `${coef(c[i])}${pw ? (rat(c[i], 12)?.q > 1 ? ` ${pw}` : pw) : ''}`;
    parts.push({ neg, body });
  }
  if (!parts.length) return '0';
  return parts.map((p, j) => (j === 0 ? (p.neg ? `-${p.body}` : p.body) : `${p.neg ? ' - ' : ' + '}${p.body}`)).join('');
}

/** A time as the paper writes it: 2/3, not 0.6667. */
const tc = (x) => { const r = rat(x, 12); return r && r.q > 1 && Math.abs(Number(x.toFixed(3)) - x) > 1e-9 ? `${r.p}/${r.q}` : d(x); };

/** The real roots of c in [lo, hi], by sampling and bisection (exact enough for a stage and the papers' 3 s.f.). */
export function roots(c, lo, hi) {
  const out = [], N = 2000, f = (t) => at(c, t), scale = Math.max(1, ...c.map(Math.abs));
  const T = (i) => lo + ((hi - lo) * i) / N, F = [];
  for (let i = 0; i <= N; i++) F.push(f(T(i)));
  for (let i = 0; i <= N; i++) {
    if (Math.abs(F[i]) < 1e-12 * scale) { out.push(T(i)); continue; }
    if (i > 0 && F[i - 1] * F[i] < 0 && Math.abs(F[i - 1]) >= 1e-12 * scale) {        // a sign change: bisect
      let a = T(i - 1), b = T(i), fa = F[i - 1];
      for (let k = 0; k < 80; k++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
      out.push((a + b) / 2);
    }
    // a root it only touches (a double root): a dip of |f| between samples, refined, and kept if it reaches zero
    if (i > 1 && Math.abs(F[i - 1]) < Math.abs(F[i - 2]) && Math.abs(F[i - 1]) < Math.abs(F[i]) && F[i - 2] * F[i] > 0) {
      let a = T(i - 2), b = T(i);
      for (let k = 0; k < 120; k++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; if (Math.abs(f(m1)) < Math.abs(f(m2))) b = m2; else a = m1; }
      const tm = (a + b) / 2; if (Math.abs(f(tm)) < 1e-9 * scale) out.push(tm);
    }
  }
  return [...new Set(out.map((x) => snap(Math.round(x * 1e9) / 1e9)))].sort((a, b) => a - b);
}

/**
 * @param k { kind, c0..c4, k1t, k1v, k2t, k2v, k3t, k3v, s0t, s0, v0t, v0, tAsk, tEnd }
 *   kind     's', 'v' or 'a': which one the paper gives as a polynomial in t
 *   c0..c4   its coefficients, of 1, t, t², t³, t⁴. With conditions given, a blank one is unknown; without, it is 0
 *   kNt, kNv the given quantity's value at a time, to fix unknown coefficients (as many as are blank)
 *   s0t, s0  where it is at one time (blank: at the origin when t = 0) — the constant when integrating to s
 *   v0t, v0  its velocity at one time — needed when the acceleration is given
 *   tAsk     a time the paper asks about;  tEnd  the end of the motion shown (blank: chosen to show what matters)
 */
export function solveCalculus(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const kind = ['s', 'v', 'a'].includes(k.kind) ? k.kind : null;
  if (!kind) return fail('Say which the paper gives as a polynomial in t: the displacement, the velocity or the acceleration.');
  const raw = [k.c0, k.c1, k.c2, k.c3, k.c4];
  const conds = [[k.k1t, k.k1v], [k.k2t, k.k2v], [k.k3t, k.k3v]].filter(([t, v]) => have(t) || have(v));
  if (conds.some(([t, v]) => !have(t) || !have(v))) return fail('Each condition needs both a time and a value.');
  if (conds.some(([t]) => t < 0)) return fail('A time is 0 or more.');
  let top = 4; while (top > 0 && !have(raw[top]) && !(conds.length && raw.slice(0, top).every(have) === false && false)) top--;
  // with conditions, a blank box is unknown: only up to the highest power the paper uses (the highest box typed or blank before typed ones)
  const typedTop = raw.reduce((m, x, i) => (have(x) ? i : m), -1);
  const unknownIdx = conds.length ? raw.map((x, i) => (!have(x) ? i : -1)).filter((i) => i >= 0 && (i <= Math.max(typedTop, conds.length - 1 + (typedTop < 0 ? 0 : 0)) || i < conds.length + Math.max(0, typedTop + 1))) : [];
  const unk = conds.length ? unknownIdx.slice(0, conds.length) : [];
  if (conds.length && unk.length !== conds.length) return fail(`${conds.length} ${conds.length > 1 ? 'conditions fix' : 'condition fixes'} ${conds.length} unknown ${conds.length > 1 ? 'coefficients' : 'coefficient'}: leave that many coefficient boxes empty, and type 0 for a power that is not there.`);
  const c = raw.map((x) => (have(x) ? x : 0));
  const names = [];
  const rowsGiven = [];
  if (unk.length) {
    unk.forEach((i, j) => { names[i] = UNKNOWN[j]; });
    // the conditions are linear in the unknowns: Σ c_i t^i = value
    const A = conds.map(([t, v]) => [...unk.map((i) => t ** i), v - c.reduce((s, ci, i) => (unk.includes(i) ? s : s + ci * t ** i), 0)]);
    const n = unk.length;
    for (let col = 0; col < n; col++) {
      let piv = col; for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
      if (Math.abs(A[piv][col]) < 1e-12) return fail('These conditions do not fix the unknown coefficients: give values at different times.');
      [A[col], A[piv]] = [A[piv], A[col]];
      for (let r = 0; r < n; r++) if (r !== col) { const f0 = A[r][col] / A[col][col]; for (let cc = col; cc <= n; cc++) A[r][cc] -= f0 * A[col][cc]; }
    }
    unk.forEach((i, j) => { c[i] = snap(A[j][n] / A[j][j]); });
    for (const [t, v] of conds) {
      // the paper's way: lowest power first, each unknown with its power of t worked out ("2q + 4r = 4")
      const terms = c.map((ci, i) => (unk.includes(i) ? `${Math.abs(t ** i - 1) < 1e-12 ? '' : d(t ** i)}${names[i]}` : Math.abs(ci * t ** i) > 1e-12 ? d(ci * t ** i) : null)).filter(Boolean);
      rowsGiven.push({ f: M`${kind}(${d(t)}) = ${d(v)}`, s: M`${terms.join(' + ').replace(/\+ -/g, '- ')} = ${d(v)}`, r: '' });
    }
    rowsGiven.push({ f: M`"so"`, s: unk.map((i, j) => M`${UNKNOWN[j]} = ${d(c[i])}`).join(', '), r: M`${kind} = ${polySrc(c)}` });
  }
  while (c.length > 1 && Math.abs(c[c.length - 1]) < 1e-12) c.pop();

  // ── s, v and a as polynomials
  const rows = [...rowsGiven];
  let S, V, A2;
  const s0t = have(k.s0t) ? k.s0t : 0, s0 = have(k.s0) ? k.s0 : 0;
  if (have(k.s0t) && k.s0t < 0) return fail('A time is 0 or more.');
  if (kind === 's') { S = c; V = der(S); A2 = der(V); rows.push({ f: M`v = (ds)/(dt)`, s: M`v = ${polySrc(V)}`, r: '' }); rows.push({ f: M`a = (dv)/(dt)`, s: M`a = ${polySrc(A2)}`, r: '' }); }
  if (kind === 'v') {
    V = c; A2 = der(V);
    rows.push({ f: M`a = (dv)/(dt)`, s: M`a = ${polySrc(A2)}`, r: '' });
    const I = integ(V, 0), C = snap(s0 - at(I, s0t)); S = [C, ...I.slice(1)];
    rows.push({ f: M`s = int v dt`, s: M`s = ${polySrc(I.slice(0))} + C`, r: '' });
    rows.push({ f: M`s(${d(s0t)}) = ${d(s0)}`, s: M`${d(snap(at(I, s0t)))} + C = ${d(s0)}`, r: M`C = ${d(C)}` });
  }
  if (kind === 'a') {
    if (!have(k.v0)) return fail('From the acceleration, the velocity needs a constant: give its velocity at one time.');
    A2 = c; const v0t = have(k.v0t) ? k.v0t : 0;
    const Iv = integ(A2, 0), Cv = snap(k.v0 - at(Iv, v0t)); V = [Cv, ...Iv.slice(1)];
    rows.push({ f: M`v = int a dt`, s: M`v = ${polySrc(Iv)} + C_1`, r: '' });
    rows.push({ f: M`v(${d(v0t)}) = ${d(k.v0)}`, s: M`${d(snap(at(Iv, v0t)))} + C_1 = ${d(k.v0)}`, r: M`C_1 = ${d(Cv)}` });
    const Is = integ(V, 0), Cs = snap(s0 - at(Is, s0t)); S = [Cs, ...Is.slice(1)];
    rows.push({ f: M`s = int v dt`, s: M`s = ${polySrc(Is)} + C_2`, r: '' });
    rows.push({ f: M`s(${d(s0t)}) = ${d(s0)}`, s: M`${d(snap(at(Is, s0t)))} + C_2 = ${d(s0)}`, r: M`C_2 = ${d(Cs)}` });
  }
  const sOf = (t) => at(S, t), vOf = (t) => at(V, t), aOf = (t) => at(A2, t);
  if (V.every((x) => Math.abs(x) < 1e-12)) return fail('Its velocity is zero at every time: it never moves.');

  // ── the span shown: what matters, with room after
  const probe = roots(V, 0, 60), turn = roots(A2.length ? A2 : [0], 0, 60).filter(() => A2.some((x) => Math.abs(x) > 1e-12));
  const marks = [...probe, ...turn, ...conds.map(([t]) => t), s0t, ...(have(k.tAsk) ? [k.tAsk] : [])].filter((x) => x > 0);
  if (have(k.tEnd) && !(k.tEnd > 0)) return fail('The end of the motion shown is after t = 0.');
  const tMax = have(k.tEnd) ? k.tEnd : snap(Math.min(30, Math.max(3, (marks.length ? Math.max(...marks) : 2) * 1.3)));
  if (have(k.tAsk) && (k.tAsk < 0 || k.tAsk > tMax)) return fail('The time asked about is within the motion shown.');

  // ── at rest, the turning velocity, the distance travelled
  const rest = roots(V, 0, tMax);
  rows.push({ f: M`v = 0 "at instantaneous rest"`, s: M`${polySrc(V)} = 0`, r: rest.length ? M`t = ${rest.map(tc).join(', ')}` : 'never, in this time' });
  const tv = A2.some((x) => Math.abs(x) > 1e-12) ? roots(A2, 0, tMax) : [];
  const turning = tv.map((t) => ({ t: snap(t), v: snap(vOf(t)) }));
  if (turning.length) rows.push({ f: M`a = 0 "for the least or greatest velocity"`, s: M`${polySrc(A2)} = 0`, r: turning.map((x) => M`t = ${tc(x.t)}, v = ${tc(x.v)}`).join('; ') });
  const cuts = [0, ...rest.filter((x) => x > 0 && x < tMax), tMax];
  let dist = 0; for (let i = 1; i < cuts.length; i++) dist += Math.abs(sOf(cuts[i]) - sOf(cuts[i - 1]));
  dist = snap(dist);
  const ask = have(k.tAsk) ? { t: k.tAsk, s: snap(sOf(k.tAsk)), v: snap(vOf(k.tAsk)), a: snap(aOf(k.tAsk)) } : null;
  if (ask) rows.push({ f: M`"at" t = ${d(ask.t)}`, s: M`s = ${d(ask.s)}, v = ${d(ask.v)}, a = ${d(ask.a)}`, r: '' });
  // the distance only when the paper names the span (tEnd): the span chosen to show the motion is not a question
  if (have(k.tEnd)) {
    const sv = cuts.map((t) => snap(sOf(t))), br = (x) => (x < 0 ? `(${d(x)})` : d(x));
    rows.push({ f: M`"the displacement at each turn"`, s: M`${cuts.map((t, i) => `s(${tc(t)}) = ${d(sv[i])}`).join(', ')}`, r: '' });
    rows.push({ f: M`"distance travelled, from" t = 0 "to" ${d(tMax)}`, s: M`${cuts.slice(1).map((t, i) => `abs(${br(sv[i + 1])} - ${br(sv[i])})`).join(' + ')}`, r: M`${d(dist)} [m]` });
  }

  // the least and greatest velocity over the motion shown: at a turning point of v, or at an end
  const cand = [...turning.map((x) => x.v), snap(vOf(0)), snap(vOf(tMax))];
  const vMin = turning.length ? Math.min(...cand) : null, vMax = turning.length ? Math.max(...cand) : null;
  const notes = [
    `${{ s: 'Differentiating the displacement gives', v: 'The velocity is given; differentiating it gives', a: 'Integrating the acceleration twice gives' }[kind]} every one of ${M`s`}, ${M`v`} and ${M`a`} as a polynomial in ${M`t`}${A2.length > 1 ? ': the acceleration is not constant, so SUVAT does not apply.' : ': here the acceleration is constant, so SUVAT would do as well.'}`,
    rest.length ? `It is at instantaneous rest when ${rest.map((x) => M`t = ${d(x)} [s]`).join(' and ')}${rest.some((x) => x > 0 && x < tMax && vOf(x - 1e-4) * vOf(x + 1e-4) < 0) ? ', turning round where its velocity changes sign' : ''}.` : 'It is never at rest in this time.',
  ];
  if (turning.length) notes.push(`Its velocity is least or greatest where ${M`a = 0`}: ${turning.map((x) => M`v = ${d(x.v)} [m s^-1]`).join(', ')}.`);
  if (have(k.tEnd)) notes.push(`From ${M`t = 0`} to ${M`t = ${d(tMax)} [s]`} it travels ${M`${d(dist)} [m]`}, and ends ${M`${d(snap(Math.abs(sOf(tMax) - sOf(0))))} [m]`} from where it started.`);
  const derived = [`${M`v = ${polySrc(V)}`}`, `${M`a = ${polySrc(A2)}`}`, ...(rest.length ? [`at rest at ${rest.map((x) => M`t = ${d(x)}`).join(', ')}`] : [])];

  const f = {
    kind: 'calculus', given: kind, S, V, A: A2, rest, turning, tMax, tFlight: tMax, dist, ask,
    pos: sOf, vel: vOf, acc: aOf, s0: snap(sOf(0)), tMid: snap(tMax / 2), tRest: rest[0] ?? null,
    params: { u: 0, theta: 0, h: 0, g: 9.8 },
  };
  return {
    ok: true, mode: 'calculus', distAsked: have(k.tEnd), V, A: A2, S, vStart: snap(vOf(0)), rest, restLast: rest.at(-1) ?? null, restFirst: rest[0] ?? null, vMin, vMax, dist, s0: snap(sOf(0)), dist0: snap(Math.abs(sOf(0))),
    sAsk: ask?.s ?? null, vAsk: ask?.v ?? null, aAsk: ask?.a ?? null, coefs: unk.map((i) => c[i]), rows, notes, derived, f,
  };
}

/** The working: what is given, then differentiate or integrate, then what the paper asks. */
export function calculusWorking(s) {
  if (!s?.ok) return [];
  return [{ title: 'Differentiate and integrate', rows: s.rows, note: 'Velocity is the rate of change of displacement, and acceleration the rate of change of velocity: differentiate to go down, integrate to come back, with a constant fixed by one known value.' }];
}
