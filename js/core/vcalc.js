// vcalc.js — a particle in a plane whose position, velocity or acceleration is
// a vector of polynomials in t: variable acceleration in i and j.
//
// The exam family (Edexcel 9MA0/03, AQA 7357/3, OCR H240/03): "at time t
// seconds the velocity of P is v = (3t² − 4)i + (2t − 5)j m s⁻¹". Differentiate
// each component to go down from r to v to a; integrate each, with one constant
// vector fixed by where (or how fast) it is at one instant, to come back up.
// Then what the papers ask: the velocity, speed, acceleration or force at a
// time; when it is moving parallel to i, to j or to a given vector; when it is
// due north (or any compass point) of O; when its speed is a value; its least
// speed; how far it is from O.
//
// Built on the two engines it joins: js/core/calculus.js (the polynomials, one
// line at a time) and js/core/plane.js (i and j, the compass, how a vector is
// written). Here the acceleration is not constant, so neither SUVAT nor the
// vector forms of plane.js apply: every answer is one component equation, or
// one relation between the two, solved for t — the way the mark schemes do it.
//
// "PARALLEL TO" a vector means either way along it (the mark schemes accept a
// velocity pointing the opposite way); "moving north-east" means that way only.
// A moment at rest has no direction: it is never a time of "moving parallel".
//
// CONVENTION. Metres, seconds, kilograms; i east, j north; t ≥ 0.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap, rat } from './numeric.js';
import { at, der, integ, polySrc, roots } from './calculus.js';
import { COMPASS, vsrc } from './plane.js';
import { M, T, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const sgn = (x) => (x < 0 && d(x) !== '0' ? `(${tc(x)})` : tc(x));
const HI = 100;                                        // roots are looked for in 0 ≤ t ≤ HI
const NAME = { r: 'position', v: 'velocity', a: 'acceleration' };
const UNIT = { r: 'm', v: 'm s^-1', a: 'm s^-2' };

// ── polynomials, c[i] the coefficient of t^i
const trimP = (c) => { const o = c.map(snap); while (o.length > 1 && Math.abs(o[o.length - 1]) < 1e-12) o.pop(); return o.length ? o : [0]; };
const padd = (a, b) => trimP(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + (b[i] ?? 0)));
const pscale = (a, k) => trimP(a.map((x) => x * k));
const pmul = (a, b) => { const o = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y; })); return trimP(o); };
const zero = (c) => c.every((x) => Math.abs(x) < 1e-12);

/** A time as the paper writes it: 2/3, not 0.6667 — a whole number or 3 s.f. otherwise. */
export const tc = (x) => { const r = rat(x, 12); return r && r.q > 1 && Math.abs(Number(x.toFixed(3)) - x) > 1e-9 ? `${r.p}/${r.q}` : d(x); };


/** Two components' sources joined as a vector: (3t^2 - 4) vec(i) + (2t - 5) vec(j), 6t vec(i) - 2 vec(j), t^2 vec(j). */
function vjoin(sx, sy) {
  const one = (s, e) => {
    if (s === '0') return null;
    if (/[+-]/.test(s.slice(1))) return { neg: false, body: `(${s}) vec(${e})` };
    const neg = s.startsWith('-'), body = neg ? s.slice(1) : s;
    return { neg, body: `${body === '1' ? '' : `${body} `}vec(${e})` };
  };
  const parts = [one(sx, 'i'), one(sy, 'j')].filter(Boolean);
  if (!parts.length) return '0';
  return parts.map((q, i) => (i === 0 ? `${q.neg ? '-' : ''}${q.body}` : `${q.neg ? '-' : '+'} ${q.body}`)).join(' ');
}
/** The vector (X)i + (Y)j of polynomials in t, as notation source. */
export const vpoly = (X, Y) => vjoin(polySrc(X), polySrc(Y));
/** The same with a time put in for t, as a mark scheme shows it substituted: (3(2)^2 - 4) vec(i) + (2(2) - 5) vec(j). */
const vsub = (X, Y, t) => { const put = (c) => { const s = polySrc(c); return s === '0' ? s : s.replace(/t/g, `(${d(t)})`); }; return vjoin(put(X), put(Y)); };
/** A constant vector as the paper writes it, thirds as fractions: 8i − 28/3 j. */
const vsrcF = ({ x, y }) => {
  const one = (c, e) => (Math.abs(c) < 1e-12 ? '' : Math.abs(Math.abs(c) - 1) < 1e-12 ? `vec(${e})` : `${tc(Math.abs(c))} vec(${e})`);
  const a = one(x, 'i'), b = one(y, 'j');
  if (!a && !b) return '0';
  if (!a) return `${y < 0 ? '-' : ''}${b}`;
  if (!b) return `${x < 0 ? '-' : ''}${a}`;
  return `${x < 0 ? '-' : ''}${a} ${y < 0 ? '-' : '+'} ${b}`;
};
/** A constant vector, bracketed when it has two parts: (3i − 2j), 4j. */
const vb = (v) => { const s = vsrcF(v); return / [+-] /.test(s) ? `(${s})` : s; };

/** Every real root of c in [−HI, HI]: exact up to a quadratic (so close or double roots are never lost
    or listed twice), searched and polished above that. An identically zero c gives null. */
function realRoots(c) {
  c = trimP(c);
  if (zero(c)) return null;
  const n = c.length - 1;
  if (n === 0) return [];
  if (n === 1) return [snap(-c[0] / c[1])];
  if (n === 2) {
    const [C, B, A] = c, disc = B * B - 4 * A * C, tol = 1e-12 * Math.max(1, B * B, Math.abs(4 * A * C));
    if (disc < -tol) return [];
    if (Math.abs(disc) <= tol) return [snap(-B / (2 * A))];
    const q = -0.5 * (B + Math.sign(B || 1) * Math.sqrt(disc));
    return [...new Set([snap(q / A), snap(C / q)])].sort((a, b) => a - b);
  }
  const dc = der(c), out = [];
  for (let t of roots(c, -HI, HI)) {
    for (let i = 0; i < 30; i++) { const fd = at(dc, t); if (Math.abs(fd) < 1e-14) break; const nt = t - at(c, t) / fd; if (!isFinite(nt) || Math.abs(nt - t) > 1e-3) break; t = nt; }
    t = snap(t);
    if (!out.some((u) => Math.abs(u - t) < 1e-6)) out.push(t);
  }
  return out.sort((a, b) => a - b);
}
/** The roots of c for t ≥ 0 (in [0, HI]); an identically zero c has every t. */
const rootsFrom0 = (c) => { const all = realRoots(c); return all === null ? null : all.filter((t) => t >= -1e-9 && t <= HI).map((t) => snap(Math.max(0, t))); };
/** The roots before the start, which a mark scheme rejects in words. */
const rootsBefore0 = (c) => (realRoots(c) ?? []).filter((t) => t < -1e-9);

/** c made the way a student would write it = 0: a positive leading term, common factors out. */
function tidy(c) {
  c = trimP(c);
  const lead = c[c.length - 1], whole = (x) => Math.abs(x - Math.round(x)) < 1e-9;
  if (c.every(whole)) {
    const gcd = (a, b) => (b ? gcd(b, a % b) : a), g = c.map((x) => Math.abs(Math.round(x))).filter(Boolean).reduce(gcd, 0) || 1;
    return c.map((x) => snap(Math.round(x) / g * Math.sign(lead)));
  }
  const byLead = c.map((x) => x / lead);
  return byLead.every(whole) ? byLead.map((x) => snap(Math.round(x))) : c.map((x) => snap(x * Math.sign(lead)));
}
/** a factor t − r, as written */
const factor = (r) => (Math.abs(r) < 1e-12 ? 't' : r > 0 ? `(t - ${tc(r)})` : `(t + ${tc(-r)})`);
/**
 * The rows that solve cond = 0 as a mark scheme does: the equation rearranged (and factorised when it
 * factorises into whole numbers), then its roots, with any before t = 0 rejected in words.
 * `shown` is how the relation was last written; the rearranged row is left out when it would only repeat it.
 */
function solveRows(cond, shown) {
  const t = tidy(cond), src = `${polySrc(t)} = 0`, out = [];
  const same = Array.isArray(shown) && trimP(shown).length === t.length && trimP(shown).every((x, i) => Math.abs(x - t[i]) < 1e-12);
  const all = realRoots(t) ?? [], pos = all.filter((x) => x >= -1e-9 && x <= HI), neg = all.filter((x) => x < -1e-9);
  let fac = null;
  if (t.length === 3 && Math.abs(t[2] - 1) < 1e-12) {
    const rr = realRoots(t), whole = (x) => Math.abs(x - Math.round(x)) < 1e-9;
    if (rr && rr.length === 2 && rr.every(whole)) fac = Math.abs(rr[0]) < 1e-12 ? `t${factor(rr[1])} = 0` : Math.abs(rr[1]) < 1e-12 ? `t${factor(rr[0])} = 0` : `${factor(rr[1])}${factor(rr[0])} = 0`;
    else if (rr && rr.length === 1 && whole(rr[0])) fac = `${factor(rr[0])}^2 = 0`;
  }
  const res = pos.length ? M`t = ${pos.map(tc).join(', ')}` : M`"no" t >= 0`;
  if (!same) out.push({ f: '', s: M`${src}`, r: fac ? '' : res });
  if (fac) out.push({ f: '', s: M`${fac}`, r: res });
  if (!out.length) return { rows: [], res, neg };
  for (const x of neg) out.push({ f: M`t = ${tc(x)}`, s: '', r: 'before the start: rejected' });
  return { rows: out, res, neg };
}
/** where c > 0 for t ≥ 0, in words: "for t > 2", "for 0 ≤ t < 2", "for 1 < t < 3", "at every moment" */
function whereAbove(c) {
  const cuts = (rootsFrom0(c) ?? []).filter((x) => x > 1e-9), pts = [0, ...cuts, Infinity], spans = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], mid = b === Infinity ? a + 1 : (a + b) / 2;
    if (at(c, mid) > 1e-12) spans.push([a, b]);
  }
  if (!spans.length) return { never: true, words: 'never' };
  if (spans.length === 1 && spans[0][0] === 0 && spans[0][1] === Infinity && at(c, 0) > 1e-12) return { all: true, words: 'at every moment' };
  const one = ([a, b]) => (b === Infinity ? M`t > ${tc(a)}` : a === 0 && at(c, 0) > 1e-12 ? M`0 <= t < ${tc(b)}` : M`${tc(a)} < t < ${tc(b)}`);
  return { spans, words: `for ${spans.map(one).join(' and ')}` };
}
/** a component to be squared: bracketed unless it is a bare number ≥ 0 or t itself */
const sqP = (c) => { const s = polySrc(c); return /^[0-9.]+$|^t$/.test(s) ? s : `(${s})`; };

/** "parallel to" a vector, or a compass direction, from the boxes. */
function direction(k) {
  const only = k.dirOnly === 'yes' || k.dirOnly === true;
  if (k.par === 'i' || k.par === 'j') {
    const e = k.par, x = e === 'i' ? 1 : 0, y = 1 - x;
    return only ? { x, y, either: false, word: `in the direction ${M`vec ${e}`}`, plain: `in the direction ${T`vec ${e}`}`, src: `vec(${e})` }
      : { x, y, either: true, word: `parallel to ${M`vec ${e}`}`, plain: `parallel to ${T`vec ${e}`}`, src: `vec(${e})` };
  }
  if (have(k.parx) || have(k.pary)) {
    const x = have(k.parx) ? k.parx : 0, y = have(k.pary) ? k.pary : 0;
    if (Math.hypot(x, y) < 1e-12) return { zero: true };
    const src = vsrc({ x, y }), shown = / /.test(src) ? `(${src})` : src;
    if (only) return { x, y, either: false, word: `in the direction ${M`${shown}`}`, plain: `in the direction ${T`${shown}`}`, src };
    return { x, y, either: true, word: `parallel to ${M`${shown}`}`, plain: `parallel to ${T`${shown}`}`, src };
  }
  if (k.moving && COMPASS[k.moving]) { const c = COMPASS[k.moving]; return { ...c, either: false, word: c.word, plain: c.word, src: null }; }
  return null;
}

/** k·x as a student writes it: x, −x, 2x, with x bracketed when it has terms. */
const times = (k, x) => (Math.abs(k - 1) < 1e-12 ? x : Math.abs(k + 1) < 1e-12 ? `-${x}` : `${d(k)}${x}`);
/** k times a polynomial, as a student writes it: 2(3t^2 - 4), −(2t − 5), 6t — never a doubled sign. */
const timesP = (k, c) => {
  const s = polySrc(c), many = /[+-]/.test(s.slice(1));
  if (!many || Math.abs(Math.abs(k) - 1) < 1e-12) return polySrc(pscale(c, k));
  return `${d(k)}(${s})`;
};

/**
 * @param k { kind, i0..i4, j0..j4, rt, rx, ry, vt, vx, vy, m, tAsk, par, parx, pary, moving, due, speed, least, tEnd }
 *   kind     'r', 'v' or 'a': which the paper gives as a vector of polynomials in t
 *   iN, jN   its i and j parts' coefficients of t^N (N = 0…4); blank is 0
 *   rx, ry   where it is (i and j parts, m) at t = rt (blank: rt = 0); with none, at O when t = 0
 *   vx, vy   its velocity at t = vt — needed when the acceleration is given
 *   m        its mass (kg): the force at a time, F = m a
 *   tAsk     a time the paper asks about: r, v, the speed, a, |a|, the force, the distance from O
 *   par      'i' or 'j', or parx, pary a vector: when it is moving parallel to it (either way)
 *   moving   a compass key (N, NE, …): when it is moving that way
 *   due      a compass key: when it is due that way of O
 *   speed    a speed (m s⁻¹): when it has it;  least  'yes': its least speed, and when
 *   dirOnly  'yes': the vector parx, pary is a direction it moves in, that way only ("in the direction −i − j")
 *   accPar   'i' or 'j': when its acceleration is parallel to it (perpendicular to the other)
 *   tFrom, tTo  two times: the vector AB from where it is at the first to where it is at the second
 *   tEnd     the end of the motion shown
 */
export function solveVcalc(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const kind = ['r', 'v', 'a'].includes(k.kind) ? k.kind : null;
  if (!kind) return fail('Say which the paper gives as a vector in t: the position r, the velocity v or the acceleration a.');
  const read = (p) => [0, 1, 2, 3, 4].map((n) => (have(k[`${p}${n}`]) ? k[`${p}${n}`] : 0));
  const GX = trimP(read('i')), GY = trimP(read('j'));
  if (zero(GX) && zero(GY)) return fail(`Give the ${NAME[kind]}: the coefficients of its ${M`vec i`} and ${M`vec j`} parts.`);
  for (const key of ['rt', 'vt', 'tAsk', 'tEnd']) if (have(k[key]) && k[key] < 0) return fail('A time is 0 or more.');
  if (have(k.m) && !(k.m > 0)) return fail('A mass is more than 0.');

  // ── r, v and a, each a pair of polynomials
  const rows = [];
  const G = vpoly(GX, GY);
  rows.push({ f: M`vec ${kind} = ${G}`, s: '', r: '' });
  let RX, RY, VX, VY, AX, AY, assumedO = false;
  const rt = have(k.rt) ? k.rt : 0, given0 = have(k.rx) || have(k.ry);
  const r0 = { x: have(k.rx) ? k.rx : 0, y: have(k.ry) ? k.ry : 0 };
  /** integrate (X, Y) with the constant vector fixed by (X, Y)(t0) = val: the three rows a mark scheme wants */
  const up = (X, Y, t0, val, big, small, C) => {
    const IX = integ(X, 0), IY = integ(Y, 0);
    const iv = { x: snap(at(IX, t0)), y: snap(at(IY, t0)) }, c = { x: snap(val.x - iv.x), y: snap(val.y - iv.y) };
    rows.push({ f: M`vec ${big} = int vec ${small} dt`, s: M`vec ${big} = ${vpoly(IX, IY)} + vec ${C}`, r: '' });
    rows.push(t0 === 0 && Math.hypot(iv.x, iv.y) < 1e-12
      ? { f: M`t = 0, vec ${big} = ${vb(val)}`, s: M`vec ${C} = ${vb(val)}`, r: '' }
      : { f: M`t = ${d(t0)}, vec ${big} = ${vb(val)}`, s: M`${vb(iv)} + vec ${C} = ${vb(val)}`, r: M`vec ${C} = ${vb(c)}` });
    const OX = padd(IX, [c.x]), OY = padd(IY, [c.y]);
    rows.push({ f: M`"so"`, s: M`vec ${big} = ${vpoly(OX, OY)}`, r: '' });
    return [OX, OY];
  };
  if (kind === 'r') {
    [RX, RY] = [GX, GY]; VX = trimP(der(RX)); VY = trimP(der(RY)); AX = trimP(der(VX)); AY = trimP(der(VY));
    rows.push({ f: M`vec v = (d vec r)/(dt)`, s: M`vec v = ${vpoly(VX, VY)}`, r: '' });
    rows.push({ f: M`vec a = (d vec v)/(dt)`, s: M`vec a = ${vpoly(AX, AY)}`, r: '' });
  } else if (kind === 'v') {
    [VX, VY] = [GX, GY]; AX = trimP(der(VX)); AY = trimP(der(VY));
    rows.push({ f: M`vec a = (d vec v)/(dt)`, s: M`vec a = ${vpoly(AX, AY)}`, r: '' });
    assumedO = !given0;
    [RX, RY] = up(VX, VY, rt, r0, 'r', 'v', 'c');
  } else {
    if (!(have(k.vx) || have(k.vy))) return fail('From the acceleration, the velocity needs a constant vector: give its velocity at one time.');
    [AX, AY] = [GX, GY];
    const vt = have(k.vt) ? k.vt : 0;
    [VX, VY] = up(AX, AY, vt, { x: have(k.vx) ? k.vx : 0, y: have(k.vy) ? k.vy : 0 }, 'v', 'a', 'c');
    assumedO = !given0;
    [RX, RY] = up(VX, VY, rt, r0, 'r', 'v', 'd');
  }
  if (zero(VX) && zero(VY)) return fail('Its velocity is zero at every time: it never moves.');
  const pos = (t) => ({ x: snap(at(RX, t)), y: snap(at(RY, t)) });
  const vel = (t) => ({ x: snap(at(VX, t)), y: snap(at(VY, t)) });
  const acc = (t) => ({ x: snap(at(AX, t)), y: snap(at(AY, t)) });
  const len = (v) => snap(Math.hypot(v.x, v.y));

  // ── the questions, each one component equation or one relation, solved for t
  const answers = [], groups = [], notes = [];
  const restT = (() => { const a = rootsFrom0(VX), b = rootsFrom0(VY); if (!a) return b ?? []; if (!b) return a; return a.filter((t) => b.some((u) => Math.abs(u - t) < 1e-7)); })();
  const atRest = (t) => restT.some((u) => Math.abs(u - t) < 1e-7);
  const keyTimes = [];

  // at a time
  let ask = null;
  if (have(k.tAsk)) {
    const t = k.tAsk, r = pos(t), v = vel(t), a = acc(t), s = len(v), am = len(a), dist = len(r);
    const g = { title: `The moment asked, ${M`t = ${d(t)} [s]`}`, rows: [
      { f: M`vec v = ${vpoly(VX, VY)}`, s: M`${vsub(VX, VY, t)}`, r: M`vec v = ${vb(v)} [m s^-1]` },
      { f: M`abs(vec v) = sqrt(v_x^2 + v_y^2)`, s: M`sqrt(${sgn(v.x)}^2 + ${sgn(v.y)}^2)`, r: M`${d(s)} [m s^-1]` },
      { f: M`vec a = ${vpoly(AX, AY)}`, s: M`${vsub(AX, AY, t)}`, r: M`vec a = ${vb(a)} [m s^-2]` },
      { f: M`abs(vec a) = sqrt(a_x^2 + a_y^2)`, s: M`sqrt(${sgn(a.x)}^2 + ${sgn(a.y)}^2)`, r: M`${d(am)} [m s^-2]` },
      // where it is, only when the paper fixes where it starts: a place taken for the picture is not an answer
      ...(assumedO ? [] : [
        { f: M`vec r = ${vpoly(RX, RY)}`, s: M`${vsub(RX, RY, t)}`, r: M`vec r = ${vb(r)} [m]` },
        { f: M`abs(vec r) = sqrt(x^2 + y^2)`, s: M`sqrt(${sgn(r.x)}^2 + ${sgn(r.y)}^2)`, r: M`${d(dist)} [m]` },
      ]),
    ] };
    let F = null, Fm = null;
    if (have(k.m)) {
      F = { x: snap(k.m * a.x), y: snap(k.m * a.y) }; Fm = len(F);
      g.rows.push({ f: M`vec F = m vec a`, s: M`${d(k.m)}${vb(a)}`, r: M`vec F = ${vb(F)} [N]` });
      g.rows.push({ f: M`abs(vec F) = sqrt(F_x^2 + F_y^2)`, s: M`sqrt(${sgn(F.x)}^2 + ${sgn(F.y)}^2)`, r: M`${d(Fm)} [N]` });
    }
    // the direction of motion: the angle with i, and the bearing
    const ang = s > 1e-12 ? snap(Math.atan2(v.y, v.x) * 180 / Math.PI) : null;
    const bearing = ang == null ? null : snap(((90 - ang) % 360 + 360) % 360);
    groups.push(g);
    ask = { t, r: assumedO ? null : r, v, a, speed: s, accMag: am, dist: assumedO ? null : dist, F, Fmag: Fm, angle: ang, bearing };
    answers.push({ ok: true, kind: 'at', t, times: [t] });
    keyTimes.push(t);
    notes.push(`At ${M`t = ${d(t)} [s]`} it is ${assumedO ? '' : dist < 1e-12 ? 'at O, ' : `at ${M`${vb(r)} [m]`}, `}moving at ${M`${d(s)} [m s^-1]`}${s < 1e-12 ? ' — at rest' : ''}, with an acceleration of size ${M`${d(am)} [m s^-2]`}${Fm != null ? `: a resultant force of ${M`${d(Fm)} [N]`}` : ''}.`);
  }

  // moving parallel to a vector, or a compass direction
  let par = null;
  const D = direction(k);
  if (D?.zero) return fail('A direction is not the zero vector.');
  if (D) {
    // q v_x − p v_y = 0: the velocity's parts in the vector's ratio
    const cond = padd(pscale(VX, D.y), pscale(VY, -D.x));
    const rel = D.x === 0 ? { f: M`v_x = 0`, s: M`${polySrc(VX)} = 0`, poly: VX, why: `${D.word}, it has no ${M`vec i`} component` }
      : D.y === 0 ? { f: M`v_y = 0`, s: M`${polySrc(VY)} = 0`, poly: VY, why: `${D.word}, it has no ${M`vec j`} component` }
      : Math.abs(D.x - D.y) < 1e-12 ? { f: M`v_x = v_y`, s: M`${polySrc(VX)} = ${polySrc(VY)}`, why: `${D.word}, its two components are equal` }
      : Math.abs(D.x + D.y) < 1e-12 ? { f: M`v_x = -v_y`, s: M`${polySrc(VX)} = ${polySrc(pscale(VY, -1))}`, why: `${D.word}, its two components are equal and opposite` }
      : { f: M`${times(D.y, 'v_x')} = ${times(D.x, 'v_y')}`, s: M`${timesP(D.y, VX)} = ${timesP(D.x, VY)}`, why: `${D.word}, its two components are in the same ratio as that vector's` };
    const all = rootsFrom0(cond);
    const g = { title: `Moving ${D.word}`, rows: [{ f: M`vec v = ${vpoly(VX, VY)}`, s: '', r: '' }] };
    if (all === null) {
      g.rows.push({ f: rel.f, s: rel.s, r: M`"true for every" t` });
      // along one line all the time: but "parallel to" asks only that it moves; "in the direction" asks which way
      const way = D.either ? null : whereAbove(padd(pscale(VX, D.x), pscale(VY, D.y)));
      const moving = whereAbove(padd(pmul(VX, VX), pmul(VY, VY)));
      if (way) g.rows.push({ f: M`vec v dot (${D.src ? D.src : vsrc(D)}) > 0`, s: '', r: way.words });
      par = { always: true, times: [], t: null, when: way ? way.words : moving.words, never: !!way?.never };
      notes.push(way ? (way.never ? `It moves along one line, but never ${D.word}: always the other way.` : `It moves along one line, ${D.word} ${way.words}${way.all ? '' : '; the rest of the time it moves the other way, or is at rest'}.`)
        : `Its velocity is ${D.word} at every moment it is moving${restT.length ? ` (it is at rest at ${restT.map((t) => M`t = ${tc(t)} [s]`).join(' and ')})` : ''}: it moves along one line.`);
    } else {
      const ok = [], rejected = [];
      for (const t of all) {
        const v = vel(t);
        if (atRest(t)) { rejected.push({ t, why: 'at rest' }); continue; }
        if (!D.either && v.x * D.x + v.y * D.y < 0) { rejected.push({ t, why: 'the opposite way' }); continue; }
        ok.push(t);
      }
      const sol = solveRows(cond, rel.poly);
      g.rows.push({ f: rel.f, s: rel.s, r: sol.rows.length ? '' : sol.res }, ...sol.rows);
      for (const x of rejected) g.rows.push({ f: M`t = ${tc(x.t)}`, s: M`vec v = ${vb(vel(x.t))}`, r: x.why === 'at rest' ? 'at rest: no direction' : 'moving the opposite way' });
      for (const t of ok) { const v = vel(t); g.rows.push({ f: M`t = ${tc(t)}`, s: M`vec v = ${vsub(VX, VY, t)} = ${vb(v)}`, r: M`abs(vec v) = ${d(len(v))} [m s^-1]` }); }
      if (ok.length) { const a = acc(ok[0]); g.rows.push({ f: M`"then" vec a = ${vpoly(AX, AY)}`, s: M`${vsub(AX, AY, ok[0])}`, r: M`vec a = ${vb(a)} [m s^-2]` }); }
      par = { always: false, times: ok, t: ok[0] ?? null, rejected: rejected.map((x) => x.t), v: ok.length ? vel(ok[0]) : null, a: ok.length ? acc(ok[0]) : null, speed: ok.length ? len(vel(ok[0])) : null };
      keyTimes.push(...ok, ...rejected.map((x) => x.t));
      if (ok.length) answers.push({ ok: true, kind: 'moving', t: ok[0], times: ok, D });
      notes.push(ok.length ? `It is moving ${D.word} when ${ok.map((t) => M`t = ${tc(t)} [s]`).join(' and ')}: ${rel.why}${rejected.length ? `; at ${rejected.map((x) => M`t = ${tc(x.t)}`).join(' and ')} the equation holds but it is ${rejected[0].why === 'at rest' ? 'at rest, with no direction' : 'moving the opposite way'}` : ''}.`
        : `It is never moving ${D.word}${rejected.length ? `: where the equation holds it is ${rejected[0].why === 'at rest' ? 'at rest' : 'moving the opposite way'}` : ''}.`);
    }
    groups.push(g);
  }

  // due a compass direction of O
  let due = null;
  if (k.due && COMPASS[k.due]) {
    const C = COMPASS[k.due];
    const cond = padd(pscale(RX, C.y), pscale(RY, -C.x));
    const rel = C.x === 0 ? { f: M`x = 0`, s: M`${polySrc(RX)} = 0`, poly: RX } : C.y === 0 ? { f: M`y = 0`, s: M`${polySrc(RY)} = 0`, poly: RY }
      : C.x === C.y ? { f: M`x = y`, s: M`${polySrc(RX)} = ${polySrc(RY)}` } : { f: M`x = -y`, s: M`${polySrc(RX)} = ${polySrc(pscale(RY, -1))}` };
    const all = rootsFrom0(cond);
    const g = { title: `Due ${C.word} of O`, rows: [{ f: M`vec r = ${vpoly(RX, RY)}`, s: '', r: '' }] };
    if (all === null) {
      g.rows.push({ f: rel.f, s: rel.s, r: M`"true for every" t` });
      const side = whereAbove(padd(pscale(RX, C.x), pscale(RY, C.y)));
      g.rows.push({ f: M`vec r dot ${vb(C)} > 0`, s: '', r: side.words });
      due = { always: true, times: [], when: side.words, never: !!side.never };
      notes.push(side.never ? `It stays on one line through O, but never on its ${C.word} side.` : `It moves along a line through O, and is due ${C.word} of O ${side.words}${side.all ? '' : '; otherwise it is at O or on the other side'}.`);
    } else {
      const ok = [], rej = [];
      for (const t of all) { const r = pos(t); if (len(r) < 1e-9) rej.push({ t, why: 'at O' }); else if (r.x * C.x + r.y * C.y < 0) rej.push({ t, why: 'the other side' }); else ok.push(t); }
      const sol = solveRows(cond, rel.poly);
      g.rows.push({ f: rel.f, s: rel.s, r: sol.rows.length ? '' : sol.res }, ...sol.rows);
      for (const x of rej) g.rows.push({ f: M`t = ${tc(x.t)}`, s: M`vec r = ${vb(pos(x.t))}`, r: x.why === 'at O' ? 'at O itself' : `due ${COMPASS[Object.keys(COMPASS).find((q) => COMPASS[q].x === -C.x && COMPASS[q].y === -C.y)].word} of O` });
      for (const t of ok) { const r = pos(t); g.rows.push({ f: M`t = ${tc(t)}`, s: M`vec r = ${vb(r)}`, r: M`${d(len(r))} [m] "from O"` }); }
      due = { always: false, times: ok, t: ok[0] ?? null, dist: ok.length ? len(pos(ok[0])) : null };
      keyTimes.push(...ok, ...rej.map((x) => x.t));
      if (ok.length) answers.push({ ok: true, kind: 'due', t: ok[0], times: ok, D: { ...C } });
      notes.push(ok.length ? `It is due ${C.word} of O when ${ok.map((t) => M`t = ${tc(t)} [s]`).join(' and ')}, ${M`${d(due.dist)} [m]`} from O${ok.length > 1 ? ' the first time' : ''}.` : `It is never due ${C.word} of O.`);
    }
    groups.push(g);
  }

  // the acceleration parallel to i or to j (perpendicular to the other): one component of a is zero
  let accPar = null;
  if (k.accPar === 'i' || k.accPar === 'j') {
    const c = k.accPar === 'i' ? AY : AX, other = k.accPar === 'i' ? AX : AY;
    const all = rootsFrom0(c);
    const g = { title: `The acceleration parallel to ${M`vec ${k.accPar}`}`, rows: [{ f: M`vec a = ${vpoly(AX, AY)}`, s: '', r: '' }] };
    if (all === null) { g.rows.push({ f: M`a_${k.accPar === 'i' ? 'y' : 'x'} = 0`, s: '', r: M`"true for every" t` }); accPar = { always: true, t: null, times: [] }; }
    else {
      const ok = all.filter((t) => Math.abs(at(other, t)) > 1e-9), zeroA = all.filter((t) => Math.abs(at(other, t)) <= 1e-9);
      const sol = solveRows(c, c);
      g.rows.push({ f: M`a_${k.accPar === 'i' ? 'y' : 'x'} = 0`, s: M`${polySrc(c)} = 0`, r: sol.rows.length ? '' : sol.res }, ...sol.rows);
      for (const t of zeroA) g.rows.push({ f: M`t = ${tc(t)}`, s: M`vec a = 0`, r: 'no acceleration then: no direction' });
      for (const t of ok) g.rows.push({ f: M`t = ${tc(t)}`, s: M`vec a = ${vb(acc(t))} [m s^-2]`, r: '' });
      accPar = { always: false, t: ok[0] ?? null, times: ok };
      keyTimes.push(...ok);
      if (ok.length) answers.push({ ok: true, kind: 'accel', t: ok[0], times: ok, axis: k.accPar });
      notes.push(ok.length ? `Its acceleration is parallel to ${M`vec ${k.accPar}`} (perpendicular to ${M`vec ${k.accPar === 'i' ? 'j' : 'i'}`}) when ${ok.map((t) => M`t = ${tc(t)} [s]`).join(' and ')}.` : `Its acceleration is never parallel to ${M`vec ${k.accPar}`}.`);
    }
    groups.push(g);
  }

  // from one time to another: the vector AB between where it is at each
  let AB = null;
  if (have(k.tFrom) && have(k.tTo)) {
    if (k.tFrom < 0 || k.tTo < 0) return fail('A time is 0 or more.');
    const a = pos(k.tFrom), b = pos(k.tTo), v = { x: snap(b.x - a.x), y: snap(b.y - a.y) };
    AB = { x: v.x, y: v.y, size: len(v), from: k.tFrom, to: k.tTo };
    groups.push({ title: `From ${M`t = ${d(k.tFrom)}`} to ${M`t = ${d(k.tTo)}`}`, rows: [
      { f: M`vec r = ${vpoly(RX, RY)}`, s: '', r: '' },
      { f: M`t = ${d(k.tFrom)}`, s: M`${vsub(RX, RY, k.tFrom)}`, r: M`vec(OA) = ${vb(a)} [m]` },
      { f: M`t = ${d(k.tTo)}`, s: M`${vsub(RX, RY, k.tTo)}`, r: M`vec(OB) = ${vb(b)} [m]` },
      { f: M`vec(AB) = vec(OB) - vec(OA)`, s: M`${vb(b)} - ${vb(a)}`, r: M`vec(AB) = ${vb(v)} [m]` },
      { f: M`abs(vec(AB)) = sqrt(x^2 + y^2)`, s: M`sqrt(${sgn(v.x)}^2 + ${sgn(v.y)}^2)`, r: M`${d(AB.size)} [m]` },
    ] });
    keyTimes.push(k.tFrom, k.tTo);
    notes.push(`From ${M`t = ${d(k.tFrom)} [s]`} to ${M`t = ${d(k.tTo)} [s]`} its displacement is ${M`${vb(v)} [m]`}, ${M`${d(AB.size)} [m]`} in a straight line.`);
  }

  // a speed: |v|² = S², a polynomial
  let sp = null;
  if (have(k.speed)) {
    if (!(k.speed >= 0)) return fail('A speed is 0 or more.');
    const S = k.speed, sq = padd(padd(pmul(VX, VX), pmul(VY, VY)), [-S * S]);
    const all = rootsFrom0(sq) ?? [];
    const sq2 = [zero(VX) ? null : `${sqP(VX)}^2`, zero(VY) ? null : `${sqP(VY)}^2`].filter(Boolean).join(' + ');
    const sol = solveRows(sq, null);
    const g = { title: `A speed of ${M`${d(S)} [m s^-1]`}`, rows: [
      { f: M`v^2 = v_x^2 + v_y^2`, s: M`${sq2} = ${d(S)}^2`, r: '' }, ...sol.rows,
    ] };
    sp = { S, times: all, t: all[0] ?? null };
    keyTimes.push(...all);
    if (all.length) answers.push({ ok: true, kind: 'speed', t: all[0], times: all, S, vc: true });
    notes.push(all.length ? `Its speed is ${M`${d(S)} [m s^-1]`} when ${all.map((t) => M`t = ${tc(t)} [s]`).join(' and ')}.` : `Its speed is never ${M`${d(S)} [m s^-1]`}.`);
    groups.push(g);
  }

  // the least speed: where d(|v|²)/dt = 2(v_x a_x + v_y a_y) = 0
  let least = null;
  if (k.least === 'yes' || k.least === true) {
    const dot = padd(pmul(VX, AX), pmul(VY, AY));
    const cands = (rootsFrom0(dot) ?? []).filter((t) => t > 1e-9);
    const vals = [{ t: 0, s: len(vel(0)) }, ...cands.map((t) => ({ t, s: len(vel(t)) }))];
    const best = vals.reduce((m, x) => (x.s < m.s - 1e-12 ? x : m), vals[0]);
    const g = { title: 'The least speed', rows: [
      { f: M`(d)/(dt)(v^2) = 2(v_x a_x + v_y a_y) = 0`, s: M`(${polySrc(VX)})(${polySrc(AX)}) + (${polySrc(VY)})(${polySrc(AY)}) = 0`, r: zero(dot) ? M`"true for every" t` : '' },
      ...(zero(dot) ? [] : solveRows(dot, null).rows.filter((x) => x.r !== 'before the start: rejected')),
      { f: M`"least at" t = ${tc(best.t)}`, s: M`vec v = ${vb(vel(best.t))}`, r: M`abs(vec v) = ${d(best.s)} [m s^-1]` },
    ] };
    least = { t: best.t, speed: best.s };
    keyTimes.push(best.t);
    answers.push({ ok: true, kind: 'least', t: best.t, times: [best.t] });
    notes.push(zero(dot) ? `Its speed never changes: ${M`${d(best.s)} [m s^-1]`} at every moment.` : `Its least speed is ${M`${d(best.s)} [m s^-1]`}, at ${M`t = ${tc(best.t)} [s]`}${best.t === 0 ? ', at the start' : ''}.`);
    if (zero(dot)) least.constant = true;
    groups.push(g);
  }

  // ── the motion shown: what matters, with room after
  if (have(k.tEnd) && !(k.tEnd > 0)) return fail('The end of the motion shown is after t = 0.');
  const marks = [...keyTimes, rt, have(k.vt) ? k.vt : 0].filter((x) => x > 0);
  const tMax = have(k.tEnd) ? k.tEnd : snap(Math.min(HI, Math.max(3, (marks.length ? Math.max(...marks) : 2.5) * 1.25)));
  for (const a of answers) a.times = a.times.filter((t) => t <= tMax + 1e-9);

  const head = rows.splice(0);
  const steps = [{ title: kind === 'r' ? 'Differentiate' : kind === 'v' ? 'Differentiate and integrate' : 'Integrate twice', rows: head,
    note: `Each component on its own: differentiate ${M`vec r`} to get ${M`vec v`}, and ${M`vec v`} to get ${M`vec a`}; integrate to come back, with a constant vector fixed by one known value.${assumedO ? ` The paper gives no starting point: for the picture it is taken at ${M`O`} when ${M`t = ${d(rt)}`}, and no position is given as an answer.` : ''}` }, ...groups];
  notes.unshift(`${kind === 'r' ? 'Differentiating the position' : kind === 'v' ? 'The velocity is given; differentiating and integrating it' : 'Integrating the acceleration twice'} gives ${M`vec r`}, ${M`vec v`} and ${M`vec a`} as vectors of polynomials in ${M`t`}${AX.length > 1 || AY.length > 1 ? ': the acceleration changes, so SUVAT does not apply.' : ': the acceleration is constant here, so SUVAT in i and j would do as well.'}`);
  if (restT.length && !D) notes.push(`It is at rest when ${restT.map((t) => M`t = ${tc(t)} [s]`).join(' and ')}: both components of ${M`vec v`} are zero.`);

  const f = {
    kind: 'vcalc', given: kind, RX, RY, VX, VY, AX, AY, accVaries: AX.length > 1 || AY.length > 1, assumedO, tMax, tFlight: tMax, tMid: snap(tMax / 2), answers,
    r0: pos(0), pos, r: pos, vel, accel: acc, accAt: acc,
    speed: (t) => len(vel(t)), dist: (t) => len(pos(t)), accMag: (t) => len(acc(t)),
    t1: answers[0]?.t ?? null,
    path(n = 200, tEnd = tMax) { const out = []; for (let i = 0; i <= n; i++) { const t = (i / n) * tEnd; out.push({ t, ...pos(t) }); } return out; },
    params: { u: len(vel(0)), a: len(acc(0)), g: 0, h: 0, theta: 0 }, bounces: 0, segments: [], horiz: null, kineticEnergy: () => 0, momentum: () => 0,
  };
  const derived = [M`vec v = ${vpoly(VX, VY)}`, M`vec a = ${vpoly(AX, AY)}`];
  if (kind !== 'r') derived.push(M`vec r = ${vpoly(RX, RY)}`);
  return {
    ok: true, mode: 'vcalc', kind, steps, notes, derived, f, assumedO, rest: restT,
    ask, speedAsk: ask?.speed ?? null, accAsk: ask?.accMag ?? null, distAsk: ask?.dist ?? null, forceAsk: ask?.Fmag ?? null,
    par, tPar: par?.t ?? null, aPar: par?.a ?? null, vPar: par?.v ?? null, speedPar: par?.speed ?? null, accPar, tAccPar: accPar?.t ?? null, AB, due, tDue: due?.t ?? null, sp, tSpeed: sp?.t ?? null, least, leastSpeed: least?.speed ?? null, tLeast: least?.t ?? null,
    rows: steps.flatMap((s) => s.rows),
    // the vector answers, typeset whole, for a part that asks for a vector (js/parts: expr)
    html: {
      aPar: par?.a ? M`vec a = ${vb(par.a)} [m s^-2]` : null, vPar: par?.v ? M`vec v = ${vb(par.v)} [m s^-1]` : null,
      AB: AB ? M`vec(AB) = ${vb(AB)} [m]` : null, r: ask?.r ? M`vec r = ${vb(ask.r)} [m]` : null, v: ask ? M`vec v = ${vb(ask.v)} [m s^-1]` : null, F: ask?.F ? M`vec F = ${vb(ask.F)} [N]` : null,
    },
  };
}

/** The working: differentiate or integrate, then one step for each question asked. */
export function vcalcWorking(s) {
  if (!s?.ok) return [];
  return s.steps;
}
