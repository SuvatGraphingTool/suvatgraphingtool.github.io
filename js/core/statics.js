// statics.js — a particle in equilibrium: resolve in two directions, two
// equations, two unknowns. Two settings the papers keep returning to:
//
//   strings  a weight held by two light strings at their own angles (a string
//            may run over a smooth pulley to a hanging weight, which is then its
//            tension): the two tensions.
//   plane    a particle on a rough plane, held by a force at an angle to the
//            plane (along it, horizontal, or a string at an angle), on the point
//            of moving up or of sliding down: the normal reaction, and the force
//            or the coefficient of friction. And without the force: does it stay?
//
// (Edexcel 6677 M1 Jan 2007 Q1; CAIE 9709/41 Jun 2017 Q3; Edexcel 6677 M1
// Jan 2005 Q4; Edexcel 6677 M1 Jan 2003 Q5.)
//
// Statics of a particle and friction at the point of slipping are topics of
// Phase 1 of the mechanics build plan. On a plane the stage ramps the force up
// (staging): friction holds the particle all the way, changing size and even
// direction, until it reaches μR at the limit the paper describes.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const D2R = Math.PI / 180;
/** How long the stage takes to ramp the force (s). */
export const RAMP = 4;

/**
 * @param k { mode, W | m, a1, a2, fromVertical, pulleys, alpha | tanA, mu, P, theta, horiz, state, find, g }
 *   strings: a1, a2 the left and right strings' angles to the horizontal (or to the vertical, fromVertical: 'yes');
 *            pulleys: 'yes' when each runs over a smooth pulley to a hanging weight
 *   plane:   alpha (or tanA) the plane's angle; mu; P the force, theta its angle above the plane (0: along it, up),
 *            or horiz 'yes' for a horizontal force; state 'up' (on the point of moving up) or 'down' (about to slide down);
 *            find 'P' or 'mu' (the other unknown is always R)
 */
export function solveStatics(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  if (!(g > 0)) return fail('g is the size of the acceleration due to gravity: a positive number.');
  if (have(k.W) && have(k.m)) return fail('Give the weight or the mass, not both.');
  const W = have(k.W) ? k.W : have(k.m) ? snap(k.m * g) : null;
  if (!(W > 0)) return fail('Still needed: the particle’s weight, or its mass.');
  const mode = k.mode === 'plane' ? 'plane' : k.mode === 'strings' ? 'strings' : null;
  if (!mode) return fail('Say which: a weight held by two strings, or a particle on a rough plane.');
  return mode === 'strings' ? strings(k, W, g, fail) : plane(k, W, g, fail);
}

function strings(k, W, g, fail) {
  if (!have(k.a1) || !have(k.a2)) return fail('Still needed: the angle of each string.');
  const vert = k.fromVertical === 'yes', a1 = vert ? 90 - k.a1 : k.a1, a2 = vert ? 90 - k.a2 : k.a2;
  if (!(a1 >= 0 && a1 <= 90 && a2 >= 0 && a2 <= 90)) return fail('Each angle is between 0 and 90°.');
  const s = Math.sin((a1 + a2) * D2R);
  if (a1 === 90 && a2 === 90) return fail('Two vertical strings share the weight in any way at all: the laws do not fix each tension.');
  if (!(s > 1e-9) || (a1 === 0 && a2 === 0)) return fail('Two horizontal strings cannot hold a weight up.');
  const T1 = snap((W * Math.cos(a2 * D2R)) / s), T2 = snap((W * Math.cos(a1 * D2R)) / s);
  const lab = k.pulleys === 'yes' ? ['A', 'B'] : ['T_1', 'T_2'];
  const ang = (a) => (vert ? `cos ${d(90 - a)}°` : `sin ${d(a)}°`), angH = (a) => (vert ? `sin ${d(90 - a)}°` : `cos ${d(a)}°`);
  const rows = [
    { f: M`"horizontally:" ${lab[0]} ${vert ? 'sin' : 'cos'} alpha_1 = ${lab[1]} ${vert ? 'sin' : 'cos'} alpha_2`, s: M`${lab[0]} ${angH(a1)} = ${lab[1]} ${angH(a2)}`, r: '' },
    { f: M`"vertically:" ${lab[0]} ${vert ? 'cos' : 'sin'} alpha_1 + ${lab[1]} ${vert ? 'cos' : 'sin'} alpha_2 = W`, s: M`${lab[0]} ${ang(a1)} + ${lab[1]} ${ang(a2)} = ${d(W)}`, r: '' },
    { f: M`"solving together"`, s: '', r: M`${lab[0]} = ${d(T1)} [N], ${lab[1]} = ${d(T2)} [N]` },
  ];
  const notes = [`The two strings pull with ${M`${d(T1)} [N]`} and ${M`${d(T2)} [N]`}: horizontally their pulls cancel, and vertically together they hold up the weight of ${M`${d(W)} [N]`}.`];
  if (k.pulleys === 'yes') notes.push('Each string runs over a smooth pulley to a hanging weight, so its tension is that weight all along it.');
  const f = { kind: 'statics', mode: 'strings', W, a1, a2, T1, T2, vert, pulleys: k.pulleys === 'yes', lab, tMax: 2, tFlight: 2, tMid: 1,
    pos: () => 0, vel: () => 0, acc: () => 0, params: { u: 0, theta: 0, h: 0, g } };
  return { ok: true, mode: 'statics', T1, T2, P: T1, Q: T2, rows, notes, derived: [`${M`${lab[0]} = ${d(T1)} [N]`}`, `${M`${lab[1]} = ${d(T2)} [N]`}`], f };
}

function plane(k, W, g, fail) {
  if (have(k.alpha) && have(k.tanA)) return fail('Give the plane’s angle or its tangent, not both.');
  const alpha = have(k.alpha) ? k.alpha : have(k.tanA) ? Math.atan(k.tanA) / D2R : null;
  if (!(alpha > 0 && alpha < 90)) return fail('Still needed: the plane’s angle to the horizontal, between 0 and 90°.');
  const horiz = k.horiz === 'yes', theta = horiz ? -alpha : have(k.theta) ? k.theta : 0;
  if (!(theta > -90 && theta < 90)) return fail('The force’s angle to the plane is between −90° and 90°.');
  const state = k.state === 'down' ? 'down' : k.state === 'up' ? 'up' : null;
  if (!state) return fail('Say which limit it is at: on the point of moving up the plane, or of sliding down.');
  const find = k.find === 'mu' ? 'mu' : 'P';
  if (find === 'P' && !have(k.mu)) return fail('Still needed: the coefficient of friction.');
  if (find === 'mu' && !have(k.P)) return fail('Still needed: the size of the force.');
  if (find === 'P' && have(k.P)) return fail('The force is the one to find: leave its box empty.');
  const sa = Math.sin(alpha * D2R), ca = Math.cos(alpha * D2R), st = Math.sin(theta * D2R), ct = Math.cos(theta * D2R);
  const Wd = snap(W * sa), Wn = snap(W * ca), up = state === 'up' ? 1 : -1;
  let P, mu, R, F;
  if (find === 'P') {
    mu = k.mu; if (!(mu >= 0)) return fail('A coefficient of friction is 0 or more.');
    const den = ct + up * mu * st;
    if (!(den > 1e-12)) return fail(state === 'up' ? 'No force at that angle can bring it to that limit: pulling harder presses it into the plane, and friction grows as fast as the pull along it.' : 'No force at that angle holds it there: pulling harder lifts it off the plane faster than it holds it up the slope, and friction is lost.');
    P = snap((Wd + up * mu * Wn) / den);
    if (!(P > 0)) return fail(state === 'down' ? 'Friction alone holds it there: it does not need a force to stop it sliding down.' : 'No positive force does that.');
  } else {
    P = k.P; if (!(P > 0)) return fail('The force is a positive number of newtons.');
  }
  R = snap(Wn - P * st);
  if (R < 0) return fail('A force that big at that angle would lift it off the plane.');
  if (find === 'mu') {
    F = snap(up * (P * ct - Wd));                       // the friction the limit needs, against the way it would move
    if (F < 0) return fail(state === 'up' ? 'With that force it would slide down, not move up: friction acts up the plane. Check the limit the paper describes.' : 'With that force it would be pushed up, not slide down. Check the limit the paper describes.');
    mu = R > 0 ? snap(F / R) : Infinity;
  } else F = snap(mu * R);

  const Ps = find === 'P' ? 'P' : d(P), beta = Math.abs(theta);
  const pc = theta === 0 ? Ps : `${Ps} cos ${d(beta)}°`, pcF = theta === 0 ? 'P' : horiz ? 'P cos alpha' : 'P cos theta';
  const perp = theta === 0 ? { f: M`R = W cos alpha`, s: M`R = ${d(W)} cos ${d(alpha)}°` }
    : theta > 0 ? { f: M`R + P sin theta = W cos alpha`, s: M`R + ${Ps} sin ${d(beta)}° = ${d(W)} cos ${d(alpha)}°` }
    : { f: horiz ? M`R = W cos alpha + P sin alpha` : M`R = W cos alpha + P sin beta "(the force at beta below the plane)"`, s: M`R = ${d(W)} cos ${d(alpha)}° + ${Ps} sin ${d(beta)}°` };
  const rows = [
    { ...perp, r: M`R = ${d(R)} [N]` },
    state === 'up' ? { f: M`${pcF} = W sin alpha + F`, s: M`${pc} = ${d(W)} sin ${d(alpha)}° + F`, r: find === 'mu' ? M`F = ${d(F)} [N]` : '' }
      : { f: M`${pcF} + F = W sin alpha`, s: M`${pc} + F = ${d(W)} sin ${d(alpha)}°`, r: find === 'mu' ? M`F = ${d(F)} [N]` : '' },
    { f: M`F = mu R`, s: find === 'P' ? M`F = ${d(mu)} R` : M`${d(F)} = mu * ${d(R)}`, r: find === 'P' ? M`P = ${d(P)} [N]` : M`mu = ${d(mu)}` },
  ];
  const fword = state === 'up' ? 'down the plane' : 'up the plane';
  // without the force: does friction hold it?
  const stays = mu >= sa / ca - 1e-12;
  rows.push({ f: M`W sin alpha <= mu W cos alpha "to stay without the force"`, s: M`${d(Wd)} ${stays ? '<=' : '>'} ${d(snap(mu * Wn))}`, r: stays ? 'it stays at rest' : 'it slides down' });

  // the stage's ramp: the force grows (or, about to slide down, shrinks) between the two limits; friction holds it, then is at its most
  const Plim = (st0) => { const u = st0 === 'up' ? 1 : -1, den = ct + u * mu * st; return den > 1e-12 ? snap((Wd + u * mu * Wn) / den) : Infinity; };
  const Pup = Plim('up'), Pdown = Math.max(0, Plim('down'));
  const from = state === 'up' ? Math.min(Pdown, P) : Math.min(Number.isFinite(Pup) ? Pup : P * 1.6, P * 1.6), to = P;
  const Pt = (t) => from + (to - from) * Math.min(1, Math.max(0, t / RAMP));
  const Rt = (t) => snap(Wn - Pt(t) * st);
  const Ft = (t) => snap(Wd - Pt(t) * ct);          // up the plane positive: what friction must give to hold it
  const tMax = RAMP + 1;
  const notes = [
    `The plane pushes back with ${M`R = ${d(R)} [N]`}, the weight’s part across it${theta === 0 ? '' : theta > 0 ? ' less the force’s part lifting it' : ' and the force’s part pressing it in'}.`,
    find === 'P' ? `On the point of ${state === 'up' ? 'moving up' : 'sliding down'}, friction is at its most, ${M`mu R = ${d(F)} [N]`} ${fword}: it needs a force of ${M`${d(P)} [N]`}.` : `On the point of ${state === 'up' ? 'moving up' : 'sliding down'}, friction is ${M`${d(F)} [N]`} ${fword}, all it can give: ${M`mu = ${d(mu)}`}.`,
    stays ? `Without the force it stays at rest: it needs only ${M`${d(Wd)} [N]`} of friction, and can have ${M`${d(snap(mu * Wn))} [N]`}.` : `Without the force it would slide down: it would need ${M`${d(Wd)} [N]`} of friction, and can have only ${M`${d(snap(mu * Wn))} [N]`}.`,
  ];
  const f = { kind: 'statics', mode: 'plane', W, alpha, theta, horiz, mu, P, R, F, state, find, stays, Pup, Pdown, from, to, Pt, Rt, Ft, tMax, tFlight: tMax, tMid: RAMP,
    pos: () => 0, vel: () => 0, acc: () => 0, params: { u: 0, theta: 0, h: 0, g } };
  return { ok: true, mode: 'statics', P, R, F, mu, X: P, T: P, stays, rows, notes, derived: [`${M`R = ${d(R)} [N]`}`, find === 'P' ? `${M`P = ${d(P)} [N]`}` : `${M`mu = ${d(mu)}`}`], f };
}

/** The working: resolve in two directions, then solve. */
export function staticsWorking(s) {
  if (!s?.ok) return [];
  return [{ title: s.f.mode === 'strings' ? 'Resolve horizontally and vertically' : 'Resolve across the plane and along it', rows: s.rows, note: s.f.mode === 'strings' ? 'In equilibrium the forces balance in every direction: take two at right angles. Two equations, two tensions.' : `Across the plane nothing moves; along it, on the point of ${s.f.state === 'up' ? 'moving up, friction acts down the plane' : 'sliding down, friction acts up the plane'} and is at its greatest, μR.` }];
}
