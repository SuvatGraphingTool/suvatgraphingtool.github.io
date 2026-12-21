// airdrop.js — a crate let go from an aircraft flying level: it keeps the
// aircraft's velocity, so it stays under it all the way down.
//
// The textbook's plane and package. An aircraft flies level at v, a height h
// above flat ground, towards a target. A crate is let go (not thrown): its
// velocity at that instant is the aircraft's, v across and nothing down.
// Down, it is a drop from rest: h = ½gT². Across, nothing acts on it, so it
// carries on at v and covers vT. It lands vT beyond where it was let go — and
// the aircraft, also at v, is directly overhead as it does.
//
// So to land on the target it must be let go vT BEFORE the target. Letting go
// overhead, which is what everyone does first, overshoots by exactly vT.
//
// CONVENTION. x across, in the direction of flight, from the target; y up
// from the ground. `d` is how far before the target it is let go (negative:
// after passing it).
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x, p = 3) => num(x, p, { trim: true });
const RAD = Math.PI / 180;

/**
 * @param k { v: the aircraft's speed; h: its height; d: let go this far before the target
 *            (blank: find where it should be); zone: the drop zone's radius (12); g }
 */
export function solveAirdrop(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  if (have(k.g) && !(k.g > 0)) return fail('Give g as a positive number: with no gravity the crate never comes down.');
  const g = have(k.g) ? k.g : 9.81;
  if (!have(k.v)) return fail('Give the aircraft’s speed.');
  if (!(k.v > 0)) return fail('The aircraft is flying towards the target: give its speed as a positive number.');
  if (!have(k.h)) return fail('Give the height the aircraft flies at.');
  if (!(k.h > 0)) return fail('The aircraft is above the ground: give its height as a positive number.');
  const zone = have(k.zone) ? k.zone : 12;
  if (!(zone > 0)) return fail('Give the drop zone’s radius as a positive number of metres.');
  const v = k.v, h = k.h;
  const T = snap(Math.sqrt((2 * h) / g));
  const carry = snap(v * T);                       // how far it travels across as it falls
  const given = have(k.d);
  const rel = given ? k.d : carry;                 // let go this far before the target
  const miss = snap(carry - rel);                  // + beyond the target, − short of it
  const hit = Math.abs(miss) <= zone + 1e-9;
  const verdict = !given ? 'find' : hit ? 'hit' : miss > 0 ? 'long' : 'short';
  // let go over the camp itself: the first thing everyone tries
  const overhead = given && !hit && Math.abs(rel) <= zone + 1e-9;
  const vy = snap(g * T), speed = snap(Math.hypot(v, vy)), below = snap(Math.atan2(vy, v) / RAD);

  const fall = [
    { f: M`s = ut + 1/2 at^2`, s: M`${d(h)} = 0 × T + 1/2 × ${d(g)} × T^2`, r: M`T = ${d(T)} [s]` },
  ];
  const across = [
    { f: M`s = vt`, s: M`x = ${d(v)} × ${d(T)}`, r: M`x = ${d(carry, 1)} [m]` },
  ];
  const lands = given ? [
    { f: M`"beyond the target" = x - d`, s: M`${d(carry, 1)} - ${rel < 0 ? `(${d(rel, 1)})` : d(rel, 1)}`, r: M`${d(miss, 1)} [m]` },
  ] : [
    { f: M`d = x`, s: M`d = ${d(carry, 1)}`, r: M`d = ${d(carry, 1)} [m]` },
  ];
  const end = [
    { f: M`v = u + at`, s: M`v_y = 0 + ${d(g)} × ${d(T)}`, r: M`v_y = ${d(vy, 1)} [m s^-1]` },
    { f: M`sqrt(v_x^2 + v_y^2)`, s: M`sqrt(${d(v)}^2 + ${d(vy, 1)}^2)`, r: M`${d(speed, 1)} [m s^-1]` },
    { f: M`tan theta = v_y / v_x`, s: M`tan theta = ${d(vy, 1)} / ${d(v)}`, r: M`theta = ${d(below, 1)}°` },
  ];
  const where = verdict === 'hit' ? (Math.abs(miss) < 0.05 ? 'on the mark' : `${M`${d(Math.abs(miss), 1)} [m]`} ${miss > 0 ? 'beyond' : 'short of'} the mark, inside the drop zone`)
    : verdict === 'long' ? `${M`${d(miss, 1)} [m]`} beyond the target`
    : verdict === 'short' ? `${M`${d(-miss, 1)} [m]`} short of the target` : '';
  const notes = [
    `From ${M`${d(h)} [m]`} the crate takes ${M`${d(T)} [s]`} to fall, however fast the aircraft is flying.`,
    `In that time it carries on across at the aircraft’s ${M`${d(v)} [m s^-1]`} and covers ${M`${d(carry, 1)} [m]`}: it lands that far beyond where it was let go, with the aircraft directly overhead.`,
    given
      ? `Let go ${rel >= 0 ? `${M`${d(rel, 1)} [m]`} before the target` : `${M`${d(-rel, 1)} [m]`} after passing the target`}, it lands ${where}.`
      : `So to land on the target it must be let go ${M`${d(carry, 1)} [m]`} before it.`,
    `It lands at ${M`${d(speed, 1)} [m s^-1]`}, ${M`${d(below, 1)}°`} below the horizontal.`,
  ];
  const derived = [M`T = ${d(T)} [s]`, M`x = ${d(carry, 1)} [m]`];
  const pos = (t) => ({ x: -rel + v * t, y: h - 0.5 * g * t * t });
  const f = {
    kind: 'airdrop', tMax: T, tFlight: T, T, v, h, g, zone, rel, carry, miss, hit, verdict, given, overhead, vy, speed, below,
    across: (t) => v * t, fallen: (t) => 0.5 * g * t * t, down: (t) => g * t, speedAt: (t) => Math.hypot(v, g * t),
    pos, vel: (t) => ({ x: v, y: -g * t }), accel: () => ({ x: 0, y: -g }),
    plane: (t) => ({ x: -rel + v * t, y: h }),
    landX: miss,
    params: { u: v, theta: 0, h, g }, bounces: 0, segments: [], horiz: null, kineticEnergy: () => 0, momentum: () => 0,
    path(n = 80, tEnd = T) { const o = []; for (let i = 0; i <= n; i++) { const t = (i / n) * tEnd; o.push({ t, ...pos(t) }); } return o; },
  };
  return { ok: true, mode: 'airdrop', f, T, v, h, g, zone, rel, carry, miss, hit, verdict, given, overhead, vy, speed, below,
    fall, across, lands, end, notes, derived, params: f.params,
    convention: 'Across is measured from the target in the direction of flight, up from the ground.' };
}

export function airdropWorking(r) {
  if (!r?.ok) return [];
  return [
    { title: 'Down: a drop from rest', rows: r.fall, note: 'It is let go, not thrown: it has no speed downwards to begin with, so u = 0 for the fall. The aircraft’s speed is not in this line at all.' },
    { title: 'Across: nothing slows it', rows: r.across, note: 'No force acts across, so it keeps the aircraft’s velocity for the whole fall and stays under the aircraft.' },
    { title: r.given ? 'Where it lands' : 'Where to let go', rows: r.lands,
      note: r.given ? 'Positive: beyond the target. Negative: short of it.' : 'The distance before the target is the distance it carries across.' },
    { title: 'As it lands', rows: r.end, note: 'The two parts of its velocity, then their size and direction. Dashed is across, solid is down.' },
  ];
}
