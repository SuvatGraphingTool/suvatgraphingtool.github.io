// elastic.js — a particle on a light elastic string fixed at O, moving along a
// line through O: hanging below it (a bungee) or on a smooth plane at an angle.
// Hooke's law gives the tension, T = λx ⁄ l, while the string is stretched, and
// none while it is slack. Energy: elastic potential energy λx² ⁄ 2l. The
// greatest speed is where the tension balances the weight's part along the
// line; the turning points are where the energy is all potential. While the
// string stays taut the motion is simple harmonic about that balance point, with
// ω² = λ ⁄ (m l): its period and amplitude follow. (CAIE 9709/51 Jun 2018 Q5.)
//
// Elastic strings and simple harmonic motion: Phase 3 of the mechanics build plan.
// The motion is integrated (RK4) as well, so a string that goes slack — part
// SHM, part free motion under gravity — is followed exactly too.
//
// CONVENTION. Distance d from O along the line, away from O (down) positive;
// the extension is x = d − l when d > l. g down; α the line's angle to the
// horizontal (90° when it hangs).
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const D2R = Math.PI / 180;

/**
 * @param k { m, lam, l, alpha, d0 | E0, u0 | K0, dir, g, tEnd }
 *   m mass; lam the modulus λ (N); l the natural length (m); alpha the line's angle (blank: hanging, 90°)
 *   d0 its distance from O at the start (m), or E0 the elastic potential energy then (J, with d0 > l)
 *   u0 its speed at the start, or K0 its kinetic energy then (J); dir 'up' (towards O) or 'down' (away)
 */
export function solveElastic(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  if (!(have(k.m) && k.m > 0)) return fail('Still needed: the particle’s mass.');
  if (!(have(k.lam) && k.lam > 0)) return fail('Still needed: the modulus of elasticity λ, a positive number of newtons.');
  if (!(have(k.l) && k.l > 0)) return fail('Still needed: the natural length of the string.');
  const alpha = have(k.alpha) ? k.alpha : 90;
  if (!(alpha >= 0 && alpha <= 90)) return fail('The line’s angle to the horizontal is from 0 (a smooth horizontal table) to 90° (hanging).');
  const { m, lam, l } = k, sa = alpha === 90 ? 1 : Math.sin(alpha * D2R), Wd = snap(m * g * sa);
  const rows = [];
  let d0;
  if (have(k.d0) && have(k.E0)) return fail('Give its distance from O or the elastic energy at the start, not both.');
  if (have(k.E0)) { if (!(k.E0 >= 0)) return fail('An energy is 0 or more.'); const x0 = Math.sqrt((2 * k.E0 * l) / lam); d0 = snap(l + x0); rows.push({ f: M`E = (lambda x^2)/(2l)`, s: M`${d(k.E0)} = (${d(lam)}x^2)/(2 * ${d(l)})`, r: M`x = ${d(snap(x0))} [m], OA = ${d(d0)} [m]` }); }
  else if (have(k.d0)) { if (!(k.d0 >= 0)) return fail('A distance from O is 0 or more.'); d0 = k.d0; }
  else return fail('Still needed: where it starts — its distance from O, or the elastic energy in the string then.');
  let u0 = 0;
  if (have(k.u0) && have(k.K0)) return fail('Give its speed or its kinetic energy at the start, not both.');
  if (have(k.K0)) { if (!(k.K0 >= 0)) return fail('An energy is 0 or more.'); u0 = Math.sqrt((2 * k.K0) / m); rows.push({ f: M`1/2 m u^2 = ${d(k.K0)}`, s: '', r: M`u = ${d(snap(u0))} [m s^-1]` }); }
  else if (have(k.u0)) { if (!(k.u0 >= 0)) return fail('A speed is 0 or more.'); u0 = k.u0; }
  const v0 = k.dir === 'up' ? -u0 : u0;            // down (away from O) positive

  // ── where it balances: the tension equals the weight's part along the line
  const xe = snap((Wd * l) / lam), de = snap(l + xe);
  const flat = Wd === 0;                            // on a smooth horizontal table nothing pulls along the line but the string
  if (!flat) rows.push({ f: M`(lambda x)/l = m g${alpha === 90 ? '' : ' sin alpha'} "where it balances"`, s: M`(${d(lam)}x)/${d(l)} = ${d(Wd)}`, r: M`x = ${d(xe)} [m]` });
  // ── energy from the start: KE + EPE − (height gained) is the same everywhere (heights along the line × sin α)
  // stretched either side of O: past O by more than l the string is taut again, pulling back towards O
  const EPE = (dd) => (Math.abs(dd) > l ? (lam * (Math.abs(dd) - l) ** 2) / (2 * l) : 0);
  const E = 0.5 * m * v0 * v0 + EPE(d0) - Wd * d0;   // potential energy of height: −Wd × d (lower is further down)
  const vAt = (dd) => { const K = E - EPE(dd) + Wd * dd; return K > 0 ? Math.sqrt((2 * K) / m) : 0; };
  const vmax = snap(vAt(de));
  rows.push({ f: M`1/2 m v^2 = 1/2 m u^2 + (lambda x_0^2)/(2l) - (lambda x^2)/(2l) ${d0 > de ? '- m g ' + (alpha === 90 ? '' : 'sin alpha ') + '(d_0 - d)' : '+ m g ' + (alpha === 90 ? '' : 'sin alpha ') + '(d - d_0)'}`, s: M`1/2 * ${d(m)}v^2 = ${d(snap(0.5 * m * v0 * v0))} + ${d(snap(EPE(d0)))} - ${d(snap(EPE(de)))} ${d0 > de ? '-' : '+'} ${d(Wd)} * ${d(snap(Math.abs(d0 - de)))}`, r: M`v_max = ${d(vmax)} [m s^-1]` });
  if (flat) rows[rows.length - 1] = { f: M`1/2 m v^2 = 1/2 m u^2 + (lambda x_0^2)/(2l) "at the natural length"`, s: M`1/2 * ${d(m)}v^2 = ${d(snap(0.5 * m * v0 * v0))} + ${d(snap(EPE(d0)))}`, r: M`v_max = ${d(vmax)} [m s^-1]` };

  // ── the turning points, exactly: taut, ½mv² = E + W d − λ(d − l)² ⁄ 2l is a quadratic in the extension;
  //    slack (nearer O than l), it is E + W d, zero at d = −E ⁄ W
  const tidy = (x) => (Math.abs(x) < 1e-9 ? 0 : snap(x));
  const qa = lam / (2 * l), qc = -(E + Wd * l), disc = Wd * Wd - 4 * qa * qc;
  if (!(disc >= 0)) return fail('These numbers do not give a motion: check them.');
  const xLow = (Wd + Math.sqrt(disc)) / (2 * qa), xHigh = (Wd - Math.sqrt(disc)) / (2 * qa);
  const lowest = tidy(l + xLow);
  const KatL = E + Wd * l;                                  // the kinetic energy (½mv²) as it passes the natural length
  // past the natural length towards O: slack, it rises freely (or, on a table, coasts) — and if that carries it more
  //    than l beyond O the string is taut again on the far side: E − W(l + y) − λy² ⁄ 2l = 0 for the stretch y there
  let beyond = false, highest;
  if (KatL > 1e-12) {
    const free = Wd > 0 ? -E / Wd : -Infinity;
    if (free >= -l) highest = tidy(free);
    else { beyond = true; const y = (-Wd + Math.sqrt(Wd * Wd + 4 * qa * (E - Wd * l))) / (2 * qa); highest = tidy(-(l + y)); }
  } else highest = tidy(l + xHigh);
  const slackTop = highest < l;
  // ── SHM while taut: ω² = λ ⁄ (m l), about the balance point
  const w = Math.sqrt(lam / (m * l)), period = snap((2 * Math.PI) / w), amp = snap(lowest - de), still = Math.abs(lowest - de) < 1e-6;
  rows.push({ f: M`omega^2 = lambda/(m l)`, s: M`omega^2 = ${d(lam)}/(${d(m)} * ${d(l)})`, r: slackTop ? M`omega = ${d(snap(w))} "while taut"` : M`T = (2 pi)/omega = ${d(period)} [s], "amplitude" ${d(amp)} [m]` });

  // ── the motion, integrated (RK4): taut, Hooke; slack, only the weight's part
  const acc = (dd) => (Wd - (dd > l ? (lam * (dd - l)) / l : dd < -l ? (lam * (dd + l)) / l : 0)) / m;
  const tEnd = have(k.tEnd) && k.tEnd > 0 ? k.tEnd : snap(Math.min(12, Math.max(2.4, 2 * period * (slackTop ? 1.6 : 1))));
  const N = 4000, dt = tEnd / N, ds = [d0], vs = [v0];
  for (let i = 0; i < N; i++) {
    const x = ds[i], v = vs[i];
    const k1x = v, k1v = acc(x), k2x = v + (dt / 2) * k1v, k2v = acc(x + (dt / 2) * k1x), k3x = v + (dt / 2) * k2v, k3v = acc(x + (dt / 2) * k2x), k4x = v + dt * k3v, k4v = acc(x + dt * k3x);
    ds.push(x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x)); vs.push(v + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v));
  }
  const look = (arr) => (t) => { const c = Math.min(Math.max(t, 0), tEnd), i = Math.min(N - 1, Math.floor(c / dt)), u = (c - i * dt) / dt; return arr[i] + (arr[i + 1] - arr[i]) * u; };
  const dist = look(ds), vel = look(vs), accT = (t) => acc(dist(t));
  // the first instant it passes the balance point (greatest speed), and the first turn
  let tMaxSpeed = null, tTurn = null;
  for (let i = 1; i <= N; i++) { if (tMaxSpeed == null && (ds[i - 1] - de) * (ds[i] - de) <= 0 && i > 1) tMaxSpeed = snap(i * dt); if (tTurn == null && vs[i - 1] * vs[i] < 0) tTurn = snap(i * dt); }

  const notes = [
    flat ? `On the smooth table nothing pulls along the line but the string: it is fastest at the natural length, ${M`${d(l)} [m]`} from O, at ${M`${d(vmax)} [m s^-1]`}.`
      : `The string balances the weight${alpha === 90 ? '' : '’s part along the plane'} at an extension of ${M`${d(xe)} [m]`}, ${M`${d(de)} [m]`} from O: it is fastest there, ${M`${d(vmax)} [m s^-1]`}.`,
    still ? (flat ? 'Started at rest with the string unstretched, it stays where it is.' : 'Started at the balance point and at rest, it stays there: the tension and the weight cancel.') : `It turns ${M`${d(lowest)} [m]`} from O and again ${highest < 0 ? `${M`${d(-highest)} [m]`} beyond O` : `${M`${d(highest)} [m]`} from O`}${slackTop ? (flat ? ': nearer O than the natural length the string is slack, and there it moves at a steady speed' : ': nearer O than the natural length the string is slack, and there it moves freely under gravity alone') : ''}${beyond ? `, where it has gone more than the natural length past O and the string is taut again on that side` : ''}.`,
    ...(beyond && alpha === 90 ? ['Hanging from O, it can only go past O if nothing is there: if O is a point on a ceiling, it hits the ceiling first.'] : []),
    slackTop ? `While the string is taut the motion is simple harmonic, ${M`omega = ${d(snap(w))} [rad s^-1]`}, but not all the way: the slack part breaks it.` : `The string stays taut, so the motion is simple harmonic about the balance point: period ${M`${d(period)} [s]`}, amplitude ${M`${d(amp)} [m]`}.`,
  ];
  const derived = [`${M`x_e = ${d(xe)} [m]`}`, `${M`v_max = ${d(vmax)} [m s^-1]`}`, ...(slackTop ? [] : [`${M`T = ${d(period)} [s]`}`])];
  const f = { kind: 'elastic', m, lam, l, alpha, sa, d0, v0, de, xe, lowest, highest, slackTop, w, period, amp, vmax, tMax: tEnd, tFlight: tEnd,
    pos: dist, vel, acc: accT, dist, tension: (t) => { const dd = Math.abs(dist(t)); return dd > l ? (lam * (dd - l)) / l : 0; }, tMid: tMaxSpeed ?? snap(tEnd / 2), tMaxSpeed, tTurn, params: { u: 0, theta: 0, h: 0, g } };
  return { ok: true, mode: 'elastic', OA: d0, d0, xe, de, vmax, lowest, highest, period: slackTop ? null : period, amp: slackTop ? null : amp, omega: snap(w), rows, notes, derived, f };
}

/** The working: Hooke's law and energy. */
export function elasticWorking(s) {
  if (!s?.ok) return [];
  return [{ title: 'Hooke’s law and energy', rows: s.rows, note: 'Tension λx ⁄ l while stretched, none while slack. Energy is conserved: kinetic, elastic (λx² ⁄ 2l) and the energy of height together are the same all the way. Away from O is positive.' }];
}
