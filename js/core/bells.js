// bells.js — Galileo's inclined plane with bells: a ball let go down a slope
// strikes a row of bells, and the rhythm they make is the law of fall.
//
// The apparatus in the Museo Galileo (inv. 1041, early nineteenth century):
// a long grooved beam at a gentle angle, small bells hung over the groove,
// and a pendulum to keep time. Let the ball go from rest and it covers
// s = ½at², so by the first, second, third and fourth beat it has gone 1, 4,
// 9 and 16 units: bells at those marks ring a steady beat, and the gaps
// between them run 1, 3, 5, 7 — the odd numbers. Bells spaced evenly ring
// faster and faster instead.
//
// THE MODEL. A particle on a smooth slope, as at A-level: a = g sin θ. (A
// real ball rolls, and a = (5/7) g sin θ: every time is longer by the same
// factor, so the rhythm is unchanged. That is said on the ending card.)
//
// CONVENTION. Distances are along the plane from where the ball is let go,
// down the slope positive.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x, p = 3) => num(x, p, { trim: true });
const RAD = Math.PI / 180;
export const KEYS = ['b1', 'b2', 'b3', 'b4'];
/** How nearly equal the gaps must be to be called a steady beat: within 6% of their mean. */
export const EVEN = 0.06;

/** Where the four bells go on a plane L long: evenly, or at the squares. */
export const spacing = (L, kind) => (kind === 'squares' ? [1, 4, 9, 16].map((n) => snap((L * n) / 16)) : [1, 2, 3, 4].map((n) => snap((L * n) / 4)));

/**
 * @param k { theta: the slope's angle, degrees; L: the plane's length; b1..b4: each bell's distance
 *            down it (blank: by `spacing`, 'even' or 'squares'); g }
 */
export function solveBells(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  if (have(k.g) && !(k.g > 0)) return fail('Give g as a positive number: with no gravity the ball stays where it is put.');
  const g = have(k.g) ? k.g : 9.81;
  const theta = have(k.theta) ? k.theta : 6;
  if (!(theta > 0 && theta < 90)) return fail('The slope’s angle is between 0° and 90°: at 0° the ball does not move.');
  const L = have(k.L) ? k.L : 4;
  if (!(L > 0)) return fail('Give the plane’s length as a positive number of metres.');
  const kind = k.spacing === 'squares' ? 'squares' : 'even';
  const def = spacing(L, kind);
  const raw = KEYS.map((key, i) => ({ key, s: have(k[key]) ? k[key] : def[i] }));
  for (const b of raw) {
    if (!(b.s > 0)) return fail('Each bell is some way down the plane: give its distance as a positive number.');
    if (b.s > L + 1e-9) return fail(`The plane is ${d(L)} m long: a bell cannot hang ${d(b.s)} m down it.`);
  }
  const a = snap(g * Math.sin(theta * RAD));
  const bells = raw.map((b) => ({ ...b, t: snap(Math.sqrt((2 * b.s) / a)), v: snap(Math.sqrt(2 * a * b.s)) })).sort((p, q) => p.s - q.s);
  bells.forEach((b, i) => { b.order = i + 1; });
  const gaps = bells.map((b, i) => snap(b.t - (i ? bells[i - 1].t : 0)));
  const mean = gaps.reduce((x, y) => x + y, 0) / gaps.length;
  const spread = (Math.max(...gaps) - Math.min(...gaps)) / mean;
  const even = spread <= EVEN;
  const falling = gaps.every((x, i) => !i || x < gaps[i - 1] - 1e-9), rising = gaps.every((x, i) => !i || x > gaps[i - 1] + 1e-9);
  const verdict = even ? 'even' : falling ? 'faster' : rising ? 'slower' : 'uneven';
  const T = snap(Math.sqrt((2 * L) / a)), vEnd = snap(a * T);
  // the beat a steady rhythm would have on this plane, and where its bells hang
  const beat = snap(T / 4), squares = spacing(L, 'squares');
  const steps = squares.map((s, i) => snap(s - (i ? squares[i - 1] : 0)));

  const slope = [{ f: M`ma = mg sin theta`, s: M`a = ${d(g)} sin ${d(theta)}°`, r: M`a = ${d(a)} [m s^-2]` }];
  const rings = bells.map((b) => (
    { f: M`s = ut + 1/2 at^2`, s: M`${d(b.s)} = 0 + 1/2 × ${d(a)} × t^2`, r: M`t_${b.order} = ${d(b.t)} [s]` }));
  const between = gaps.map((x, i) => (
    { f: i ? M`t_${i + 1} - t_${i}` : M`t_1 - 0`, s: i ? M`${d(bells[i].t)} - ${d(bells[i - 1].t)}` : M`${d(bells[0].t)} - 0`, r: M`${d(x)} [s]` }));
  const steady = squares.map((s, i) => (
    { f: M`s = 1/2 at^2`, s: M`s_${i + 1} = 1/2 × ${d(a)} × (${i + 1} × ${d(beat)})^2`, r: M`s_${i + 1} = ${d(s)} [m]` }));
  const say = { even: 'a steady beat', faster: 'faster and faster', slower: 'slower and slower', uneven: 'an uneven beat' }[verdict];
  const notes = [
    `Down a smooth slope at ${M`${d(theta)}°`} the ball speeds up at ${M`g sin theta = ${d(a)} [m s^-2]`}.`,
    `The bells ring at ${bells.map((b) => M`${d(b.t)} [s]`).join(', ')}: ${say}. The gaps, counted from the knock as the ball is let go, are ${gaps.map((x) => M`${d(x)} [s]`).join(', ')}.`,
    even
      ? `The distance goes as the square of the time, so a steady beat needs the bells at 1 : 4 : 9 : 16 down the plane. The gaps between them then run 1 : 3 : 5 : 7, the odd numbers.`
      : `For a steady beat of ${M`${d(beat)} [s]`} on this plane the bells go at ${squares.map((s) => M`${d(s)} [m]`).join(', ')}: in the ratio 1 : 4 : 9 : 16, because the distance goes as the square of the time.`,
    `It reaches the foot of the plane after ${M`${d(T)} [s]`}, moving at ${M`${d(vEnd, 2)} [m s^-1]`}.`,
  ];
  const derived = [M`a = ${d(a)} [m s^-2]`, M`T = ${d(T)} [s]`];
  const cs = Math.cos(theta * RAD), sn = Math.sin(theta * RAD);
  const along = (t) => Math.min(L, 0.5 * a * t * t);
  const f = {
    kind: 'bells', tMax: T, tFlight: T, T, a, g, theta, L, bells, gaps, even, verdict, beat, squares, steps, vEnd, spread,
    along, speed: (t) => a * Math.min(t, T),
    pos: (t) => ({ x: along(t) * cs, y: -along(t) * sn }), vel: (t) => ({ x: a * t * cs, y: -a * t * sn }),
    params: { u: 0, theta: -theta, h: L * sn, g }, bounces: 0, segments: [], horiz: null, kineticEnergy: () => 0, momentum: () => 0,
    path(n = 60, tEnd = T) { const o = []; for (let i = 0; i <= n; i++) { const t = (i / n) * tEnd; o.push({ t, x: along(t) * cs, y: -along(t) * sn }); } return o; },
  };
  return { ok: true, mode: 'bells', f, a, T, theta, L, g, bells, gaps, even, verdict, beat, squares, steps, vEnd, spread,
    slope, rings, between, steady, notes, derived, params: f.params,
    convention: 'Distances are measured down the plane from where the ball is let go.' };
}

export function bellsWorking(r) {
  if (!r?.ok) return [];
  return [
    { title: 'The slope', rows: r.slope, note: 'On a smooth slope the only force along it is the weight’s component, mg sin θ.' },
    { title: 'When each bell rings', rows: r.rings, note: 'From rest, so u = 0: each bell’s distance down the plane gives its time.' },
    { title: 'The gaps, from the knock of letting go', rows: r.between, note: r.even ? 'Equal, to within a few hundredths: a steady beat.' : 'What you hear is the knock as the ball is let go, then each bell. Equal gaps would be a steady beat.' },
    { title: 'Where a steady beat puts them', rows: r.steady, note: 'One, two, three and four beats: the distances are 1, 4, 9 and 16 times the first, and the steps between them 1, 3, 5, 7 times it.' },
  ];
}
