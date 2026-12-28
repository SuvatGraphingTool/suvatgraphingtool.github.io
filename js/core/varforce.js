// varforce.js — a particle on a line acted on by a force that changes with its
// displacement x: a polynomial in x and a term in e^(−kx), plus the weight's part
// down a slope. Newton's second law in the form the papers use, v dv/dx = F ⁄ m,
// integrates exactly: ½v² = ∫ F ⁄ m dx + C, the constant from one known speed —
// at the start, at a point, or the greatest speed (where F = 0). Then the speed
// anywhere, where it is fastest, where it stops. (CAIE 9709/51 Jun 2016 Q3;
// 9709/51 Nov 2018 Q4.)
//
// Variable force and resisted motion: Phase 3 of the mechanics build plan. A
// resistance that grows with x is a term of the polynomial, negative; the forces
// as given hold while it moves the positive way, so the motion shown ends where
// it stops.
//
// CONVENTION. x from O, the way it moves positive; forces in that direction positive.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap, rat } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const D2R = Math.PI / 180;
const cf = (x) => { const r = rat(x, 12); return r && r.q > 1 ? `${Math.abs(r.p)}/${r.q}` : d(Math.abs(x)); };

/** a polynomial (with an exponential term) as notation source, highest power first */
function src(c, B, k, v = 'x') {
  const parts = [];
  for (let i = c.length - 1; i >= 0; i--) {
    if (Math.abs(c[i]) < 1e-12) continue;
    const pw = i === 0 ? '' : i === 1 ? v : `${v}^${i}`, one = Math.abs(Math.abs(c[i]) - 1) < 1e-12 && i > 0;
    parts.push({ neg: c[i] < 0, body: one ? pw : `${cf(c[i])}${pw ? (rat(c[i], 12)?.q > 1 ? ` ${pw}` : pw) : ''}` });
  }
  if (B && Math.abs(B) > 1e-12) parts.push({ neg: B < 0, body: `${Math.abs(Math.abs(B) - 1) < 1e-12 ? '' : `${cf(B)} `}e^{-${k === 1 ? '' : d(k)}${v}}` });
  if (!parts.length) return '0';
  return parts.map((p, j) => (j === 0 ? (p.neg ? `-${p.body}` : p.body) : `${p.neg ? ' - ' : ' + '}${p.body}`)).join('');
}

/**
 * @param k { m, alpha, c0, c1, c2, B, kk, u0 | xc,vc | vmax, xAsk, g }
 *   m the mass; alpha a slope down which it moves (the weight's part m g sin α is added to the force)
 *   the force F(x) = c0 + c1 x + c2 x² + B e^(−kk x)  (N), positive the way it moves
 *   one known speed: u0 at x = 0, or vc at x = xc, or vmax its greatest speed
 *   xAsk a displacement the paper asks the speed at
 */
export function solveVarforce(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  if (!(have(k.m) && k.m > 0)) return fail('Still needed: the particle’s mass.');
  const m = k.m, sa = have(k.alpha) ? Math.sin(k.alpha * D2R) : 0;
  if (have(k.alpha) && !(k.alpha > 0 && k.alpha < 90)) return fail('The slope’s angle is between 0 and 90°.');
  const c = [(have(k.c0) ? k.c0 : 0) + snap(m * g * sa), have(k.c1) ? k.c1 : 0, have(k.c2) ? k.c2 : 0].map(snap);
  const B = have(k.B) ? k.B : 0, kk = have(k.kk) ? k.kk : 1;
  if (B && !(kk > 0)) return fail('The exponential’s rate k is a positive number.');
  if (c.every((x) => x === 0) && !B) return fail('Still needed: the force on it.');
  const a = c.map((x) => snap(x / m)), Ba = snap(B / m);                 // acceleration = F ⁄ m
  const acc = (x) => a[0] + a[1] * x + a[2] * x * x + Ba * Math.exp(-kk * x);
  // ∫ a dx, with no constant
  // as the working writes it: the exponential's own term, so the constant is the paper's
  const Gs = [0, a[0], a[1] / 2, a[2] / 3].map(snap), GB = snap(-Ba / kk);
  const G = (x) => a[0] * x + (a[1] * x * x) / 2 + (a[2] * x ** 3) / 3 + GB * Math.exp(-kk * x);
  const rows = [];
  rows.push({ f: M`m v (dv)/(dx) = F`, s: M`${d(m)} v (dv)/(dx) = ${src(c, B, kk)}`, r: M`v (dv)/(dx) = ${src(a, Ba, kk)}` });
  rows.push({ f: M`1/2 v^2 = int (${src(a, Ba, kk)}) dx`, s: M`1/2 v^2 = ${src(Gs, GB, kk)} + C`, r: '' });
  // where a = 0 (the greatest speed, if the force changes sign there)
  let xs = null;
  { let prev = acc(0); for (let i = 1; i <= 20000; i++) { const x = (i * 50) / 20000, cur = acc(x); if (prev * cur <= 0 && prev > 0) { let lo = x - 50 / 20000, hi = x; for (let j = 0; j < 80; j++) { const mid = (lo + hi) / 2; if (acc(mid) > 0) lo = mid; else hi = mid; } xs = snap((lo + hi) / 2); break; } prev = cur; } }
  // the constant from the known speed
  let C;
  if (have(k.vmax)) {
    if (xs == null) return fail('The force never changes from forwards to backwards, so the speed has no greatest value to give.');
    C = k.vmax ** 2 / 2 - G(xs);
    rows.push({ f: M`a = 0 "for the greatest speed"`, s: M`${src(a, Ba, kk)} = 0`, r: M`x = ${d(xs)} [m]` });
    rows.push({ f: M`1/2 * ${d(k.vmax)}^2 = ${d(snap(G(xs)))} + C`, s: '', r: M`C = ${d(snap(C))}` });
  } else if (have(k.xc) && have(k.vc)) {
    C = k.vc ** 2 / 2 - G(k.xc);
    rows.push({ f: M`x = ${d(k.xc)}, v = ${d(k.vc)}`, s: M`1/2 * ${d(k.vc)}^2 = ${d(snap(G(k.xc)))} + C`, r: M`C = ${d(snap(C))}` });
  } else {
    const u0 = have(k.u0) ? k.u0 : 0; if (!(u0 >= 0)) return fail('A speed is 0 or more.');
    C = (u0 * u0) / 2 - G(0);
    rows.push({ f: M`x = 0, v = ${d(u0)}`, s: M`1/2 * ${d(u0)}^2 = ${d(snap(G(0)))} + C`, r: M`C = ${d(snap(C))}` });
  }
  const K = (x) => G(x) + C;                    // ½ v²
  if (K(0) < -1e-9) return fail('With that speed it could not have been at O: the energy there would be negative.');
  const v0 = Math.sqrt(Math.max(0, 2 * K(0)));
  if (v0 < 1e-9 && acc(0) <= 0) return fail('From rest, the force at O does not push it the positive way: it never sets off.');
  rows.push({ f: M`x = 0`, s: '', r: M`v = ${d(snap(v0))} [m s^-1] "at the start"` });
  // where it stops (½v² reaches 0 again)
  let xStop = null;
  { let prev = K(1e-6); for (let i = 1; i <= 40000; i++) { const x = (i * 100) / 40000, cur = K(x); if (cur <= 0 && prev > 0) { let lo = x - 100 / 40000, hi = x; for (let j = 0; j < 80; j++) { const mid = (lo + hi) / 2; if (K(mid) > 0) lo = mid; else hi = mid; } xStop = snap((lo + hi) / 2); break; } prev = cur; } }
  let vAsk = null;
  if (have(k.xAsk)) {
    if (!(k.xAsk >= 0)) return fail('The displacement asked about is 0 or more.');
    if (xStop != null && k.xAsk > xStop) return fail(`It stops at ${M`x = ${d(xStop)} [m]`}, before it gets there.`);
    vAsk = snap(Math.sqrt(Math.max(0, 2 * K(k.xAsk))));
    rows.push({ f: M`x = ${d(k.xAsk)}`, s: M`1/2 v^2 = ${d(snap(K(k.xAsk)))}`, r: M`v = ${d(vAsk)} [m s^-1]` });
  }
  const vmax = xs != null && (xStop == null || xs < xStop) ? snap(Math.sqrt(2 * K(xs))) : null;
  if (xStop != null) rows.push({ f: M`v = 0`, s: '', r: M`x = ${d(xStop)} [m] "where it stops"` });

  // ── the motion in time (RK4 on x'' = a(x)), until it stops or has gone far enough to show
  const xEnd = xStop ?? Math.max(k.xAsk ?? 0, xs ?? 0, 1) * 1.6;
  const N = 3000; let tEnd = 0; const T = [0], X = [0], V = [v0];
  { let x = 0, v = v0, dt = 0.002;
    for (let i = 0; i < 200000 && x < xEnd - 1e-9; i++) {
      if (v < 1e-6 && acc(x) <= 0) break;
      const k1x = v, k1v = acc(x), k2x = v + (dt / 2) * k1v, k2v = acc(x + (dt / 2) * k1x), k3x = v + (dt / 2) * k2v, k3v = acc(x + (dt / 2) * k2x), k4x = v + dt * k3v, k4v = acc(x + dt * k3x);
      x += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x); v += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      if (v < 0) { v = 0; }
      tEnd += dt; T.push(tEnd); X.push(x); V.push(v);
      if (tEnd > 60) break;
    }
  }
  tEnd = snap(Math.max(tEnd, 0.5));
  const at = (arr) => (t) => { const c0 = Math.min(Math.max(t, 0), T.at(-1)); let lo = 0, hi = T.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (T[mid] <= c0) lo = mid; else hi = mid; } const u = T[hi] > T[lo] ? (c0 - T[lo]) / (T[hi] - T[lo]) : 0; return arr[lo] + (arr[hi] - arr[lo]) * u; };
  const pos = at(X), vel = at(V);
  void N;
  const notes = [
    `Newton’s second law, as ${M`v (dv)/(dx) = F/m`}, integrates in ${M`x`}: ${M`1/2 v^2 = ${src(Gs, GB, kk)} + ${d(snap(C))}`}.`,
    `It starts at ${M`${d(snap(v0))} [m s^-1]`}${vmax != null ? `, is fastest where the force is zero, ${M`x = ${d(xs)} [m]`}, at ${M`${d(vmax)} [m s^-1]`}` : ''}${xStop != null ? `, and stops at ${M`x = ${d(xStop)} [m]`}` : ''}.`,
  ];
  const derived = [`${M`v_0 = ${d(snap(v0))} [m s^-1]`}`, ...(vAsk != null ? [`${M`v = ${d(vAsk)} [m s^-1]`} at ${M`x = ${d(k.xAsk)}`}`] : []), ...(vmax != null ? [`${M`v_max = ${d(vmax)}`}`] : [])];
  const f = { kind: 'varforce', m, sa, c, B, kk, a, Ba, acc: (t) => acc(pos(t)), accX: acc, force: (x) => m * acc(x), xs, xStop, vmax, v0: snap(v0), tMax: tEnd, tFlight: tEnd, pos, vel, tMid: snap(tEnd / 2), xEnd, alpha: have(k.alpha) ? k.alpha : 0, params: { u: 0, theta: 0, h: 0, g } };
  return { ok: true, mode: 'varforce', v0: snap(v0), vAsk, vmax, xs, xStop, rows, notes, derived, f };
}

/** The working: v dv/dx = F ⁄ m, integrated with its constant. */
export function varforceWorking(s) {
  if (!s?.ok) return [];
  return [{ title: 'The acceleration in terms of distance', rows: s.rows, note: 'When the force depends on where the particle is, write the acceleration as v dv/dx and integrate in x. One known speed fixes the constant. The way it moves is positive.' }];
}
