// collision.js — two particles moving along one line collide directly.
// Momentum is conserved: mA uA + mB uB = mA vA + mB vB. With one more fact —
// one speed after, that they coalesce, or the coefficient of restitution e
// (Newton's law: vB − vA = e(uA − uB)) — both speeds after are fixed. Each one's
// impulse is m(v − u), equal and opposite. Then the one-step links the papers
// add: a constant braking force on one afterwards, to rest (SUVAT), and how far
// apart they are then; the kinetic energy lost.
// (Edexcel 6677 M1 Nov 2002 Q6; Jun 2003 Q2.)
//
// Momentum and collisions, and restitution, are Phase 2 of the mechanics build
// plan.
//
// CONVENTION. Along the line, A's way at the start positive (to the right on the
// stage). Velocities are signed. A is on the left, B on the right.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const sb = (x) => (x < 0 ? `(${d(x)})` : d(x));
const co = (x) => (x === 1 ? '' : x === -1 ? '-' : d(x));   // a coefficient: 1 m_A is m_A
/** How long the stage shows them closing before they meet (s). */
export const APPROACH = 1.6;

/**
 * @param k { mA, mB, uA, uB, vA, vB, e, coalesce, brake, brakeOn, g }
 *   masses (kg); velocities before (uA, uB) and after (vA, vB), signed, A's way at the start positive
 *   e        the coefficient of restitution (0 to 1);  coalesce 'yes' when they move off together
 *   brake    a constant force (N) braking one of them afterwards, until it is at rest;  brakeOn 'A' or 'B'
 *   A mass may be left blank when both speeds after are given: momentum then gives it.
 */
export function solveCollision(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  if (!have(k.uA) || !have(k.uB)) return fail('Still needed: both velocities just before the collision (signed: the way A moves is positive).');
  let { mA, mB } = k;
  const given = [have(k.vA), have(k.vB), have(k.e), k.coalesce === 'yes'].filter(Boolean).length;
  const massFind = !have(mA) || !have(mB);
  if (massFind) {
    if (!have(mA) && !have(mB)) return fail('Still needed: the masses.');
    if (have(k.e) || k.coalesce === 'yes') return fail('With both velocities after given, the coefficient of restitution follows from them: leave it out.');
    if (!(have(k.vA) && have(k.vB))) return fail('To find a mass, give both velocities after the collision.');
  } else if (given !== 1) return fail(given ? 'Give only one more fact about after the collision: one velocity, or that they coalesce, or the coefficient of restitution.' : 'Still needed: one fact about after the collision — one velocity after, that they coalesce, or the coefficient of restitution.');
  if ((have(mA) && !(mA > 0)) || (have(mB) && !(mB > 0))) return fail('Each mass is a positive number of kilograms.');
  const close = k.uA - k.uB;
  if (!(close > 0)) return fail('As given they never meet: A must be moving towards B faster than B moves away from it.');
  const rows = [];
  let vA, vB;
  const P0 = (a, b) => snap(a * k.uA + b * k.uB);
  if (massFind) {
    vA = k.vA; vB = k.vB;
    if (!have(mA)) { mA = snap((mB * (vB - k.uB)) / (k.uA - vA)); rows.push({ f: M`m_A u_A + m_B u_B = m_A v_A + m_B v_B`, s: M`${co(k.uA)}m_A + ${d(mB)} * ${sb(k.uB)} = ${co(vA)}m_A + ${d(mB)} * ${sb(vB)}`, r: M`m_A = ${d(mA)} [kg]` }); }
    else { mB = snap((mA * (k.uA - vA)) / (vB - k.uB)); rows.push({ f: M`m_A u_A + m_B u_B = m_A v_A + m_B v_B`, s: M`${d(mA)} * ${sb(k.uA)} + ${co(k.uB)}m_B = ${d(mA)} * ${sb(vA)} + ${co(vB)}m_B`, r: M`m_B = ${d(mB)} [kg]` }); }
    if (!(mA > 0 && mB > 0) || !isFinite(mA) || !isFinite(mB)) return fail('No positive mass gives those velocities: momentum would not be conserved.');
  } else {
    const Pin = P0(mA, mB);
    const lhs = `${d(mA)} * ${sb(k.uA)} + ${d(mB)} * ${sb(k.uB)}`;
    if (k.coalesce === 'yes') {
      vA = vB = snap(Pin / (mA + mB));
      rows.push({ f: M`m_A u_A + m_B u_B = (m_A + m_B)v`, s: M`${lhs} = ${d(snap(mA + mB))}v`, r: M`v = ${d(vA)} [m s^-1]` });
    } else if (have(k.vA)) {
      vA = k.vA; vB = snap((Pin - mA * vA) / mB);
      rows.push({ f: M`m_A u_A + m_B u_B = m_A v_A + m_B v_B`, s: M`${lhs} = ${d(mA)} * ${sb(vA)} + ${d(mB)}v_B`, r: M`v_B = ${d(vB)} [m s^-1]` });
    } else if (have(k.vB)) {
      vB = k.vB; vA = snap((Pin - mB * vB) / mA);
      rows.push({ f: M`m_A u_A + m_B u_B = m_A v_A + m_B v_B`, s: M`${lhs} = ${d(mA)}v_A + ${d(mB)} * ${sb(vB)}`, r: M`v_A = ${d(vA)} [m s^-1]` });
    } else {
      const e = k.e; if (!(e >= 0 && e <= 1)) return fail('The coefficient of restitution is between 0 and 1.');
      // momentum, and Newton's law of restitution: vB − vA = e(uA − uB)
      vA = snap((Pin - mB * e * close) / (mA + mB)); vB = snap(vA + e * close);
      rows.push({ f: M`m_A u_A + m_B u_B = m_A v_A + m_B v_B`, s: M`${lhs} = ${d(mA)}v_A + ${d(mB)}v_B`, r: '' });
      rows.push({ f: M`v_B - v_A = e(u_A - u_B)`, s: M`v_B - v_A = ${d(e)} * ${d(close)}`, r: M`v_A = ${d(vA)}, v_B = ${d(vB)} [m s^-1]` });
    }
  }
  // what physics allows: B cannot be left behind by A, and no energy is made
  if (vA > vB + 1e-9) return fail(`After the collision A would still be moving faster than B towards it (${M`v_A = ${d(vA)}`}, ${M`v_B = ${d(vB)}`}): it would pass through B. Those numbers cannot happen.`);
  const e = snap((vB - vA) / close);
  if (e > 1 + 1e-9) return fail(`Those speeds would need a coefficient of restitution of ${M`${d(e)}`}, more than 1: the collision would make kinetic energy.`);
  if (!have(k.e) && k.coalesce !== 'yes') rows.push({ f: M`e = (v_B - v_A)/(u_A - u_B)`, s: M`e = (${d(vB)} - ${sb(vA)})/(${d(k.uA)} - ${sb(k.uB)})`, r: M`e = ${d(e)}` });
  const IA = snap(mA * (vA - k.uA)), IB = snap(mB * (vB - k.uB));
  rows.push({ f: M`I = m(v - u) "on B"`, s: M`I = ${d(mB)}(${d(vB)} - ${sb(k.uB)})`, r: M`${d(Math.abs(IB))} [N s]` });
  const KE0 = snap(0.5 * mA * k.uA ** 2 + 0.5 * mB * k.uB ** 2), KE1 = snap(0.5 * mA * vA ** 2 + 0.5 * mB * vB ** 2), lost = snap(KE0 - KE1);
  rows.push({ f: M`"kinetic energy lost" = 1/2 m_A u_A^2 + 1/2 m_B u_B^2 - (1/2 m_A v_A^2 + 1/2 m_B v_B^2)`, s: M`${d(KE0)} - ${d(KE1)}`, r: M`${d(lost)} [J]` });

  // ── afterwards: a braking force on one of them, to rest (SUVAT), and the other at its steady speed
  let brake = null;
  if (have(k.brake)) {
    if (!(k.brake > 0)) return fail('A braking force is a positive number of newtons.');
    const together = k.coalesce === 'yes', on = together ? 'A and B' : k.brakeOn === 'B' ? 'B' : 'A', m = together ? mA + mB : on === 'A' ? mA : mB, v = on === 'B' ? vB : vA, other = on === 'B' ? vA : vB;
    if (Math.abs(v) < 1e-12) return fail(`${on} is at rest after the collision: there is nothing to brake.`);
    const dec = snap(k.brake / m), t = snap(Math.abs(v) / dec), s = snap((v * v) / (2 * dec)), sOther = snap(Math.abs(other) * t);
    const apart = snap(Math.abs(Math.sign(other) * sOther - Math.sign(v) * s));
    brake = { on, together, dec, t, s, sOther: together ? null : sOther, apart: together ? null : apart };
    rows.push({ f: M`F = ma`, s: M`${d(k.brake)} = ${d(m)}a`, r: M`a = ${d(dec)} [m s^-2] "against it"` });
    rows.push({ f: M`v^2 = u^2 + 2as`, s: M`0 = ${d(Math.abs(v))}^2 - 2 * ${d(dec)}s`, r: M`s = ${d(s)} [m]` });
    rows.push({ f: M`v = u + at`, s: M`0 = ${d(Math.abs(v))} - ${d(dec)}t`, r: M`t = ${d(t)} [s]` });
    if (!together) rows.push({ f: M`"the other, steady:" s = vt`, s: M`s = ${d(Math.abs(other))} * ${d(t)}`, r: `${M`${d(sOther)} [m]`}, then ${M`${d(apart)} [m]`} apart` });
  }

  // ── the motion on the stage: closing for APPROACH seconds, meeting at x = 0, then apart
  const tc = APPROACH, after = brake ? Math.max(brake.t, 1.5) + 0.6 : 2.2, tMax = snap(tc + after);
  const lin = (u, v, braked) => (t) => {
    if (t <= tc) return u * (t - tc);
    const s = t - tc;
    if (!braked) return v * s;
    const tt = Math.min(s, brake.t); return v * tt - 0.5 * Math.sign(v) * brake.dec * tt * tt;
  };
  const linV = (u, v, braked) => (t) => (t < tc ? u : !braked ? v : t - tc < brake.t ? v - Math.sign(v) * brake.dec * (t - tc) : 0);
  const bA = brake && (brake.together || brake.on === 'A'), bB = brake && (brake.together || brake.on === 'B');
  const xA = lin(k.uA, vA, bA), xB = lin(k.uB, vB, bB);
  const velA = linV(k.uA, vA, bA), velB = linV(k.uB, vB, bB);
  const accA = (t) => (bA && t > tc && t - tc < brake.t ? -Math.sign(vA) * brake.dec : 0);
  const accB = (t) => (bB && t > tc && t - tc < brake.t ? -Math.sign(vB) * brake.dec : 0);

  const notes = [
    `Momentum before, ${M`${d(P0(mA, mB))} [kg m s^-1]`}, is momentum after: ${k.coalesce === 'yes' ? `they move off together at ${M`${d(vA)} [m s^-1]`}` : `A moves off at ${M`${d(vA)} [m s^-1]`} and B at ${M`${d(vB)} [m s^-1]`}`}${vA < 0 ? ' (A has bounced back)' : ''}.`,
    `Each pushes on the other with the same impulse, ${M`${d(Math.abs(IB))} [N s]`}, in opposite directions. The coefficient of restitution is ${M`e = ${d(e)}`}${e === 1 ? ': perfectly elastic, so no kinetic energy is lost.' : `${e === 0 ? ': they coalesce' : ''}; ${M`${d(lost)} [J]`} of kinetic energy is lost.`}`,
  ];
  if (brake) notes.push(brake.together ? `Braked together by ${M`${d(k.brake)} [N]`}, they stop in ${M`${d(brake.s)} [m]`}, after ${M`${d(brake.t)} [s]`}.` : `Braked by ${M`${d(k.brake)} [N]`}, ${brake.on} stops in ${M`${d(brake.s)} [m]`}, after ${M`${d(brake.t)} [s]`}; the other has gone ${M`${d(brake.sOther)} [m]`} by then, ${M`${d(brake.apart)} [m]`} away.`);
  const derived = [`${M`v_A = ${d(vA)}`}`, `${M`v_B = ${d(vB)}`}`, `${M`I = ${d(Math.abs(IB))} [N s]`}`, `${M`e = ${d(e)}`}`];

  const f = {
    kind: 'collision', mTot: snap(mA + mB), pBefore: P0(mA, mB), pAfter: snap(mA * vA + mB * vB), mA, mB, uA: k.uA, uB: k.uB, vA, vB, e, IA, IB, KE0, KE1, lost, brake, tc, tMax, tFlight: tMax, coalesce: k.coalesce === 'yes',
    xA, xB, velA, velB, accA, accB, pos: xA, vel: velA, acc: accA, posA: xA, posB: xB, tMid: tc, tStop: brake ? snap(tc + brake.t) : null,
    params: { u: 0, theta: 0, h: 0, g: 9.8 },
  };
  return { ok: true, mode: 'collision', vA, vB, v: vB, speedA: Math.abs(vA), speedB: Math.abs(vB), e, I: Math.abs(IB), IstartA: snap(mA * Math.abs(k.uA)), lost, mA, mB,
    brakeS: brake?.s ?? null, brakeT: brake?.t ?? null, apart: brake?.apart ?? null, rows, notes, derived, f };
}

/** The working: momentum, then what follows. */
export function collisionWorking(s) {
  if (!s?.ok) return [];
  return [{ title: 'Momentum is conserved', rows: s.rows, note: 'In a direct collision the only forces along the line are the two particles’ pushes on each other: equal and opposite, so the total momentum is the same just before and just after. The way A moves at first is positive.' }];
}
