// ruler.js — the ruler-drop test: a falling ruler is a clock.
//
// The school practical (and PIRA 1C30.55): one person holds a ruler by its
// top, another waits with finger and thumb open at its zero. It is let go
// without warning and caught. It fell from rest, so the length that passed
// through the fingers is s in s = ½gt², and the time taken to react is
// t = √(2s/g). About 20 cm is 0.2 s; a whole metre rule is 0.45 s.
//
// The distance goes as the SQUARE of the time: caught twice as far down is
// not twice as slow, only √2 times.
//
// What is done with the time is one more line of SUVAT, at constant speed: a
// car at v covers vt before its driver has reacted at all.
//
// CONVENTION. Down is positive, from where the ruler's zero started, at rest.
// The reading is in centimetres, as the ruler is; the engine works in metres.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x, p = 3) => num(x, p, { trim: true });

/** Speeds a driver knows, in m s⁻¹: 30 and 70 miles an hour. */
export const ROADS = [{ mph: 30, v: 13.4 }, { mph: 70, v: 31.3 }];
/** Quicker than this, seconds, is not a reaction to seeing it drop. */
export const GUESS = 0.1;
/** Rulers a classroom has, in centimetres. */
export const LENGTHS = [30, 50, 100];

/**
 * @param k { s: where it was caught, cm from the ruler's zero (blank: it fell right through);
 *            L: the ruler's length, cm (50); g }
 */
export function solveRuler(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  if (have(k.g) && !(k.g > 0)) return fail('Give g as a positive number: with no gravity the ruler does not fall.');
  const g = have(k.g) ? k.g : 9.81;
  const Lcm = have(k.L) ? k.L : 100;
  if (!(Lcm >= 10 && Lcm <= 200)) return fail('Give the ruler’s length in centimetres, from 10 to 200.');
  const caught = have(k.s);
  if (caught && !(k.s > 0)) return fail('Give the reading where it was caught as a positive number of centimetres: at 0 it has not fallen at all.');
  if (caught && k.s > Lcm + 1e-9) return fail(`The ruler is ${d(Lcm)} cm long: it cannot be caught at ${d(k.s)} cm. A reading past its end means it fell right through; leave the box blank for that.`);
  const scm = caught ? k.s : Lcm;
  const s = scm / 100, L = Lcm / 100;
  const t = snap(Math.sqrt((2 * s) / g));
  const v = snap(g * t);
  const tAll = snap(Math.sqrt((2 * L) / g));
  const roads = ROADS.map((r) => ({ ...r, dist: snap(r.v * t) }));
  // twice as far down is not twice as slow: the same fall, twice as long
  const twice = { scm: 2 * scm, t: snap(Math.sqrt((4 * s) / g)) };

  const clock = [
    { f: M`s = ut + 1/2 at^2`, s: M`${d(s)} = 0 × t + 1/2 × ${d(g)} × t^2`, r: M`t^2 = ${d((2 * s) / g, 4)}` },
    { f: M`t = sqrt(2s/g)`, s: M`t = sqrt((2 × ${d(s)})/${d(g)})`, r: M`t = ${d(t)} [s]` },
  ];
  const speed = [
    { f: M`v = u + at`, s: M`v = 0 + ${d(g)} × ${d(t)}`, r: M`v = ${d(v, 2)} [m s^-1]` },
  ];
  const wheel = roads.map((r) => (
    { f: M`s = vt`, s: M`s = ${d(r.v)} × ${d(t)}`, r: M`s = ${d(r.dist, 1)} [m]` }));
  // nobody reacts to what they see in under a tenth of a second: quicker than that was a guess
  const band = t < GUESS ? 'guess' : t < 0.18 ? 'quick' : t <= 0.3 ? 'typical' : 'slow';
  const notes = [
    caught
      ? `Caught at ${M`${d(scm, 1)} [cm]`}: the ruler fell ${M`${d(s)} [m]`} from rest, which takes ${M`${d(t)} [s]`}. That is the time it took to react.`
      : `It fell right through: all ${M`${d(Lcm)} [cm]`} went past in ${M`${d(t)} [s]`}, so the reaction took longer than that.`,
    `By then it was moving at ${M`${d(v, 2)} [m s^-1]`}.`,
    `The distance goes as the square of the time, so a fall twice as far, ${M`${d(twice.scm, 1)} [cm]`}, takes ${M`${d(twice.t)} [s]`}: not twice as long, only ${M`sqrt(2)`} times.`,
    `A car at 30 miles an hour (${M`${d(ROADS[0].v)} [m s^-1]`}) travels ${M`${d(roads[0].dist, 1)} [m]`} in that time, before its driver has done anything; at 70 (${M`${d(ROADS[1].v)} [m s^-1]`}), ${M`${d(roads[1].dist, 1)} [m]`}.`,
  ];
  const derived = [M`t = ${d(t)} [s]`, M`v = ${d(v, 2)} [m s^-1]`];
  const fallen = (tt) => 0.5 * g * tt * tt;
  const f = {
    kind: 'ruler', tMax: t, tFlight: t, t, g, s, scm, L, Lcm, v, caught, tAll, band, roads,
    fallen, speed: (tt) => g * tt,
    pos: (tt) => ({ x: 0, y: -fallen(tt) }), vel: (tt) => ({ x: 0, y: -g * tt }),
    params: { u: 0, theta: -90, h: L, g }, bounces: 0, segments: [], horiz: null, kineticEnergy: () => 0, momentum: () => 0,
    path(n = 60, tEnd = t) { const o = []; for (let i = 0; i <= n; i++) { const tt = (i / n) * tEnd; o.push({ t: tt, x: 0, y: -fallen(tt) }); } return o; },
  };
  return { ok: true, mode: 'ruler', f, t, v, s, scm, Lcm, g, caught, tAll, band, roads, twice, clock, speed, wheel, notes, derived, params: f.params,
    convention: 'Down is positive, measured from where the ruler’s zero started, at rest.' };
}

export function rulerWorking(r) {
  if (!r?.ok) return [];
  return [
    { title: 'The fall is the clock', rows: r.clock,
      note: r.caught
        ? 'It starts from rest, so u = 0 and the length that went through the fingers is s. Only t is left to find.'
        : 'It was not caught, so this is the time the whole ruler took to pass: the reaction was slower than this.' },
    { title: 'How fast it was moving', rows: r.speed, note: 'From rest, at g, for that long.' },
    { title: 'The same time, at the wheel', rows: r.wheel,
      note: 'At a steady speed the distance is speed times time: how far a car goes at 30 and at 70 miles an hour before its driver has even begun to brake.' },
  ];
}

/** The reading a reaction of t seconds leaves on the ruler, in centimetres: what the stage shows as it falls. */
export const readingAt = (t, g = 9.81) => 50 * g * t * t;
