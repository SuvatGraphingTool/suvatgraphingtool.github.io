// moondrop.js — a hammer and a feather let go together where there is no air:
// they fall side by side and land together.
//
// Apollo 15, 2 August 1971, at Hadley–Apennine: David Scott held out a 1.32 kg
// geological hammer and a falcon's feather, about 1.6 m above the surface, and
// let both go. They reached the ground at the same moment.
//
// Why: each one's weight is mg, and the same m is what resists being moved, so
// a = mg ÷ m = g for both — the mass cancels. With no air there is no other
// force. So this is one free fall, twice: h = ½gT².
//
// The same drop at the Earth's g is solved beside it, for the comparison: on
// Earth, in a vacuum, the pair would also land together, only sooner.
//
// CONVENTION. Up is positive, from the ground; the heights are of each
// object's lowest point.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x, p = 3) => num(x, p, { trim: true });
/** Three significant figures, for two weights that may be thousands of times apart. */
const sig = (x) => num(x, Math.max(0, 2 - Math.floor(Math.log10(Math.abs(x) || 1))), { trim: true });
export const EARTH = 9.81;
/** g at the surface of each, m s⁻²: the Moon, Mars, the Earth. */
export const WORLDS = [1.62, 3.71, 9.81];

/**
 * @param k { h: the height they are let go from; mh, mf: the hammer's and the feather's mass, kg;
 *            g: the acceleration of free fall where they are (1.62, the Moon) }
 */
export function solveMoondrop(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  if (have(k.g) && !(k.g > 0)) return fail('Give g as a positive number: with no gravity they stay where they are let go.');
  const g = have(k.g) ? k.g : 1.62;
  if (!have(k.h)) return fail('Give the height they are let go from.');
  if (!(k.h > 0)) return fail('They are let go above the ground: give the height as a positive number.');
  const mh = have(k.mh) ? k.mh : 1.32, mf = have(k.mf) ? k.mf : 0.003;
  if (!(mh > 0 && mf > 0)) return fail('Give each mass as a positive number of kilograms.');
  const h = k.h;
  const T = snap(Math.sqrt((2 * h) / g)), v = snap(g * T);
  const TE = snap(Math.sqrt((2 * h) / EARTH)), vE = snap(EARTH * TE);
  const times = snap(T / TE);
  const onEarth = Math.abs(g - EARTH) < 1e-9;
  const Wh = snap(mh * g), Wf = snap(mf * g);
  const ratio = snap(Math.max(mh, mf) / Math.min(mh, mf));     // how many times heavier the heavier one is

  const each = [
    { f: M`a = F/m = (mg)/m`, s: M`a = (${d(mh)} × ${d(g)}) / ${d(mh)}`, r: M`a = ${d(g)} [m s^-2]` },
    { f: M`a = F/m = (mg)/m`, s: M`a = (${d(mf, 4)} × ${d(g)}) / ${d(mf, 4)}`, r: M`a = ${d(g)} [m s^-2]` },
  ];
  const fall = [
    { f: M`s = ut + 1/2 at^2`, s: M`${d(h)} = 0 × T + 1/2 × ${d(g)} × T^2`, r: M`T = ${d(T)} [s]` },
    { f: M`v = u + at`, s: M`v = 0 + ${d(g)} × ${d(T)}`, r: M`v = ${d(v, 2)} [m s^-1]` },
  ];
  const earth = [
    { f: M`s = ut + 1/2 at^2`, s: M`${d(h)} = 0 × T + 1/2 × ${d(EARTH)} × T^2`, r: M`T = ${d(TE)} [s]` },
    { f: M`v = u + at`, s: M`v = 0 + ${d(EARTH)} × ${d(TE)}`, r: M`v = ${d(vE, 2)} [m s^-1]` },
  ];
  const notes = [
    `The hammer weighs ${M`${sig(Wh)} [N]`} here and the feather ${M`${sig(Wf)} [N]`}, but each force has its own mass to move: ${M`a = (mg)/m = g`}, for both. The mass cancels.`,
    `From ${M`${d(h)} [m]`} at ${M`g = ${d(g)} [m s^-2]`} the fall takes ${M`${d(T)} [s]`}, and they land together at ${M`${d(v, 2)} [m s^-1]`}.`,
    onEarth
      ? 'This is the Earth’s g: with the air taken away, as in a vacuum chamber, they land together here too.'
      : `At the Earth’s ${M`${d(EARTH)} [m s^-2]`}, with no air, the same drop takes ${M`${d(TE)} [s]`}, and they still land together. Here it takes ${M`${d(times, 2)}`} times as long.`,
  ];
  const derived = [M`T = ${d(T)} [s]`, M`v = ${d(v, 2)} [m s^-1]`];
  const y = (t) => Math.max(0, h - 0.5 * g * t * t);
  const f = {
    kind: 'moondrop', tMax: T, tFlight: T, T, v, h, g, mh, mf, TE, vE, times, onEarth,
    y, speed: (t) => g * Math.min(t, T), fallen: (t) => h - y(t),
    yEarth: (t) => Math.max(0, h - 0.5 * EARTH * t * t), speedEarth: (t) => EARTH * Math.min(t, TE),
    pos: (t) => ({ x: 0, y: y(t) }), vel: (t) => ({ x: 0, y: -g * Math.min(t, T) }),
    params: { u: 0, theta: -90, h, g }, bounces: 0, segments: [], horiz: null, kineticEnergy: () => 0, momentum: () => 0,
    path(n = 60, tEnd = T) { const o = []; for (let i = 0; i <= n; i++) { const t = (i / n) * tEnd; o.push({ t, x: 0, y: y(t) }); } return o; },
  };
  return { ok: true, mode: 'moondrop', f, T, v, h, g, mh, mf, TE, vE, times, onEarth, Wh, Wf, ratio, each, fall, earth, notes, derived, params: f.params,
    convention: 'Up is positive, measured from the ground.' };
}

export function moondropWorking(r) {
  if (!r?.ok) return [];
  return [
    { title: 'Each one’s acceleration', rows: r.each, note: 'The hammer, then the feather. The only force on each is its weight, mg, and it is divided by the same m: the mass cancels, whatever it is.' },
    { title: 'The fall', rows: r.fall, note: 'Let go, not thrown, so u = 0. One line for both, because both have the same acceleration.' },
    ...(r.onEarth ? [] : [{ title: 'The same drop at the Earth’s g', rows: r.earth, note: 'With no air: the pair drawn faintly beside them.' }]),
  ];
}
