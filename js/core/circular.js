// circular.js — a particle moving in a horizontal circle on the end of a string
// from a fixed point A above the circle's centre: a conical pendulum. The string
// is inextensible, or elastic (then its tension is λx ⁄ l by Hooke's law).
// Vertically nothing moves: T cos θ = m g. Horizontally the string's pull is the
// force towards the centre: T sin θ = m ω² r, with r = L sin θ, so T = m ω² L.
// Any one of the angle, the angular speed, the speed, the tension, the radius or
// the depth of the circle below A fixes the rest. (CAIE 9709/51 Jun 2017 Q6.)
//
// Circular motion: Phase 3 of the mechanics build plan.
//
// CONVENTION. θ the string's angle to the vertical; ω in rad s⁻¹; L = AP the
// string's length as it hangs (stretched, if elastic).
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const D2R = Math.PI / 180;

/**
 * @param k { m, L, theta, omega, v, T, r, h, l0, lam, g }
 *   m the mass; L the length AP; one of: theta (°, to the vertical), omega, v, T, r, h (the circle's depth below A);
 *   or, for an elastic string, l0 its natural length and lam its modulus (the tension then follows from L)
 */
export function solveCircular(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  if (!(have(k.m) && k.m > 0)) return fail('Still needed: the particle’s mass.');
  if (!(have(k.L) && k.L > 0)) return fail('Still needed: the length AP of the string.');
  const { m, L } = k, elasticStr = have(k.l0) || have(k.lam);
  const givens = ['theta', 'omega', 'v', 'T', 'r', 'h'].filter((x) => have(k[x]));
  if (elasticStr && givens.length) return fail('An elastic string’s tension follows from its stretch: give nothing else about the motion.');
  if (!elasticStr && givens.length !== 1) return fail(givens.length ? 'Give only one of the angle, the angular speed, the speed, the tension, the radius and the depth: one fixes the rest.' : 'Still needed: one of the angle, the angular speed, the speed, the tension, the radius or the depth below A.');
  const rows = [];
  let T, cos;
  if (elasticStr) {
    if (!(have(k.l0) && k.l0 > 0 && have(k.lam) && k.lam > 0)) return fail('For an elastic string give both its natural length and its modulus.');
    if (!(L > k.l0)) return fail('The string must be stretched to hold the particle: AP is more than the natural length.');
    T = snap((k.lam * (L - k.l0)) / k.l0);
    rows.push({ f: M`T = (lambda x)/l`, s: M`T = (${d(k.lam)} * ${d(snap(L - k.l0))})/${d(k.l0)}`, r: M`T = ${d(T)} [N]` });
    cos = (m * g) / T;
  } else {
    const gv = givens[0];
    if (!(k[gv] > 0)) return fail('That is a positive number.');
    if (gv === 'theta') { if (!(k.theta < 90)) return fail('The angle to the vertical is less than 90°.'); cos = Math.cos(k.theta * D2R); }
    if (gv === 'T') { T = k.T; cos = (m * g) / T; }
    if (gv === 'omega') cos = g / (k.omega ** 2 * L);
    if (gv === 'r') { if (!(k.r < L)) return fail('The radius is less than the string’s length.'); cos = Math.sqrt(1 - (k.r / L) ** 2); }
    if (gv === 'h') { if (!(k.h < L)) return fail('The circle is less far below A than the string is long.'); cos = k.h / L; }
    if (gv === 'v') {
      // v² = g L sin²θ ⁄ cos θ: solve for cos θ (it rises steadily as the angle opens)
      const f0 = (c) => g * L * (1 - c * c) / c - k.v ** 2; let lo = 1e-9, hi = 1;
      for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (f0(mid) > 0) lo = mid; else hi = mid; }
      cos = (lo + hi) / 2;
    }
  }
  if (!(cos > 0 && cos < 1)) return fail(cos >= 1 ? (elasticStr ? 'At that stretch the string pulls less than the weight: it cannot hold the particle up and pull it round.' : 'Too little: the string cannot hold the particle up and pull it round — it would hang straight down.') : 'No angle does that.');
  const theta = snap(Math.acos(cos) / D2R), sin = Math.sqrt(1 - cos * cos);
  if (T == null) T = snap((m * g) / cos);
  const omega = snap(Math.sqrt(T / (m * L))), r = snap(L * sin), v = snap(omega * r), h = snap(L * cos), period = snap((2 * Math.PI) / omega);
  const byOmega = !elasticStr && have(k.omega) && !have(k.T);
  if (byOmega) {
    // ω given: across first gives the tension, then up and down gives the angle — nothing used before it is found
    rows.push({ f: M`T sin theta = m omega^2 (L sin theta), "so" T = m omega^2 L`, s: M`T = ${d(m)} * ${d(k.omega)}^2 * ${d(L)}`, r: M`T = ${d(T)} [N]` });
    rows.push({ f: M`T cos theta = m g`, s: M`${d(T)} cos theta = ${d(m)} * ${d(g)}`, r: M`theta = ${d(theta)}°` });
  } else {
    rows.push({ f: M`T cos theta = m g`, s: M`${d(T)} cos theta = ${d(m)} * ${d(g)}`, r: M`theta = ${d(theta)}°` });
    rows.push({ f: M`T sin theta = m omega^2 (L sin theta), "so" T = m omega^2 L`, s: M`${d(T)} = ${d(m)} omega^2 * ${d(L)}`, r: M`omega = ${d(omega)} [rad s^-1]` });
  }
  rows.push({ f: M`v = r omega`, s: M`v = ${d(r)} * ${d(omega)}`, r: M`v = ${d(v)} [m s^-1]` });
  const KE = snap(0.5 * m * v * v), EPE = elasticStr ? snap((k.lam * (L - k.l0) ** 2) / (2 * k.l0)) : null;
  if (elasticStr) rows.push({ f: M`"the difference:" 1/2 m v^2 "and" (lambda x^2)/(2l)`, s: M`${d(KE)} - ${d(EPE)}`, r: M`${d(snap(Math.abs(KE - EPE)))} [J]` });
  const notes = [
    `The string, at ${M`${d(theta)}°`} to the vertical, pulls with ${M`${d(T)} [N]`}: its upward part holds up the weight, and its part towards the centre turns the particle round a circle of radius ${M`${d(r)} [m]`}, ${M`${d(h)} [m]`} below A.`,
    `It goes round at ${M`${d(omega)} [rad s^-1]`}, ${M`${d(v)} [m s^-1]`}: once every ${M`${d(period)} [s]`}.`,
  ];
  const derived = [`${M`theta = ${d(theta)}°`}`, `${M`omega = ${d(omega)} [rad s^-1]`}`, `${M`T = ${d(T)} [N]`}`, `${M`v = ${d(v)} [m s^-1]`}`];
  const tMax = snap(Math.min(Math.max(2 * period, 3), 12));
  const f = { kind: 'circular', m, L, theta, omega, T, r, v, h, period, KE, EPE, elastic: elasticStr, l0: k.l0, tMax, tFlight: tMax,
    phi: (t) => omega * t, pos: (t) => omega * t, vel: () => v, acc: () => snap(omega * omega * r), tMid: snap(period / 4), params: { u: 0, theta: 0, h: 0, g } };
  return { ok: true, mode: 'circular', theta, omega, T, r, v, h, period, KE, EPE, diffE: EPE != null ? snap(Math.abs(KE - EPE)) : null, rows, notes, derived, f };
}

/** The working: resolve vertically, then towards the centre. */
export function circularWorking(s) {
  if (!s?.ok) return [];
  return [{ title: 'Round the circle', rows: s.rows, note: 'Vertically nothing moves, so the string’s upward part balances the weight. Towards the centre the string’s horizontal part is the force that keeps it going round: m ω² r, or m v² ⁄ r.' }];
}
