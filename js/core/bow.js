// bow.js — an arrow shot at an apple that stays where it is: it leaves along
// the line it was aimed on and falls away from that line all the way there.
//
// The other half of the monkey and the hunter. Aim straight at a target that
// drops as you shoot and you hit it, because it falls as far as the shot
// does. Aim straight at a target that stays put and you pass underneath, by
// exactly the distance the shot fell on the way: ½gT², where T is the time it
// took to cross. So the aim has to be that far above.
//
// An archer looses an arrow at speed u, from a height h, at an angle θ above
// the horizontal, at the end wall of a barn D away. An apple hangs on the
// wall at height H. Across, nothing acts: D = u cos θ × T. The aim line meets
// the wall at h + D tan θ; the arrow meets it ½gT² lower.
//
// CONVENTION. x across from the archer towards the barn, y up from the
// ground. The arrow is its point.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x, p = 3) => num(x, p, { trim: true });
const RAD = Math.PI / 180;
/** An angle to substitute: bracketed when it is below the horizontal. */
const ang = (x) => (x < 0 ? `(${d(x, 2)}°)` : `${d(x, 2)}°`);

/** The flatter of the two aims that put the arrow on a point H up a wall D away: degrees, or null if none does. */
export function aimFor({ u, D, H, h, g }) {
  const A = (g * D * D) / (2 * u * u), disc = D * D - 4 * A * (H - h + A);
  if (disc < 0) return null;
  return Math.atan((D - Math.sqrt(disc)) / (2 * A)) / RAD;
}

/**
 * @param k { u: the arrow's speed off the string; D: how far the wall is; H: the apple's height on it;
 *            h: the height the arrow leaves at (1.4); theta: the aim, degrees above the horizontal
 *            (blank: find the aim that hits); r: the apple's radius (0.045); top: the wall's height (6.5); g }
 */
export function solveBow(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  if (have(k.g) && !(k.g > 0)) return fail('Give g as a positive number: with no gravity the arrow would fly straight along its aim.');
  const g = have(k.g) ? k.g : 9.81;
  if (!have(k.u)) return fail('Give the arrow’s speed as it leaves the string.');
  if (!(k.u > 0)) return fail('The arrow is shot towards the barn: give its speed as a positive number.');
  if (!have(k.D)) return fail('Give the distance from the archer to the barn.');
  if (!(k.D > 0)) return fail('The barn is in front of the archer: give its distance as a positive number.');
  if (!have(k.H)) return fail('Give the apple’s height above the ground.');
  const h = have(k.h) ? k.h : 1.4, r = have(k.r) ? k.r : 0.045, top = have(k.top) ? k.top : 6.5;
  if (!(h >= 0.5 && h <= 2.2)) return fail('The arrow leaves from the archer’s bow hand: give that height as something between 0.5 m and 2.2 m.');
  if (!(r > 0)) return fail('Give the apple’s radius as a positive number of metres.');
  if (!(k.H > 0 && k.H < top)) return fail(`The apple hangs on the barn’s end wall, which is ${d(top)} m high: give its height as something between 0 and that.`);
  const u = k.u, D = k.D, H = k.H;
  const sight = snap(Math.atan2(H - h, D) / RAD);           // straight at the apple
  const need = aimFor({ u, D, H, h, g });                    // the aim that hits it
  const given = have(k.theta);
  if (!given && need == null) return fail(`At ${d(u)} m s⁻¹ the arrow cannot reach the apple from ${d(D)} m, however it is aimed: give it more speed, or move the archer closer.`);
  const theta = given ? k.theta : snap(need);
  if (!(theta >= -45 && theta <= 45)) return fail('This is a shot at a wall, not up into the sky: give an aim between −45° and 45°.');
  const vx = u * Math.cos(theta * RAD), vy = u * Math.sin(theta * RAD), tn = Math.tan(theta * RAD);
  const Tw = D / vx, yW = h + D * tn - 0.5 * g * Tw * Tw;
  if (yW > top) return fail('Aimed that high the arrow clears the barn altogether: give a lower aim.');
  const short = !(yW > 0);
  // into the grass before it gets there, or into the wall
  const T = snap(short ? (vy + Math.sqrt(vy * vy + 2 * g * h)) / g : Tw);
  const reach = snap(short ? vx * T : D);                    // how far across it gets
  const shortBy = snap(D - reach);                           // and how far short of the barn that is
  const y = short ? 0 : snap(yW);                            // the height it arrives at
  const drop = snap(0.5 * g * T * T);                        // how far below its aim line it has fallen
  const aimH = snap(h + D * tn);                             // where the aim line meets the wall
  const aimOff = snap(aimH - H);                             // + aimed above the apple
  const miss = short ? null : snap(y - H);                   // + over the apple, − under it
  const hit = !short && Math.abs(miss) <= r + 1e-9;
  const verdict = !given ? 'find' : short ? 'short' : hit ? 'hit' : miss < 0 ? 'under' : 'over';
  const straight = Math.abs(aimOff) <= 0.08;                // aimed straight at it, as near as a hand can
  const centre = hit && Math.abs(miss) < 0.005;              // through its middle
  const missCm = hit ? Math.round(Math.abs(miss) * 100) : null;
  const vyEnd = snap(vy - g * T), speed = snap(Math.hypot(vx, vyEnd)), below = snap(-Math.atan2(vyEnd, vx) / RAD);
  // the aim that hits: its angle, how far above the apple that points, and how long the arrow then takes
  const needT = need == null ? null : snap(D / (u * Math.cos(need * RAD)));
  const needOff = need == null ? null : snap(h + D * Math.tan(need * RAD) - H);
  // the highest a hand may aim: the arrow still meets the wall under its top, and the aim that hits is always within reach
  const overTop = aimFor({ u, D, H: top - 0.05, h, g });
  const aimTop = overTop == null ? h + D : Math.min(h + D, h + D * Math.tan(overTop * RAD));
  const aimMax = snap(Math.min(aimTop, Math.max(top - 0.2, need == null ? 0 : H + needOff + 0.5)));

  const cm = (x) => M`${d(Math.abs(x) * 100, 0)} [cm]`;
  const across = short ? [
    { f: M`s = ut + 1/2 at^2`, s: M`${d(-h)} = ${d(u)} sin ${ang(theta)} × T - 1/2 × ${d(g)} × T^2`, r: M`T = ${d(T)} [s]` },
    { f: M`x = u cos theta × T`, s: M`x = ${d(u)} cos ${ang(theta)} × ${d(T)}`, r: M`x = ${d(reach, 2)} [m]` },
  ] : [
    { f: M`x = u cos theta × T`, s: M`${d(D)} = ${d(u)} cos ${ang(theta)} × T`, r: M`T = ${d(T)} [s]` },
  ];
  // (the last line is worked from the two above it as they are printed, so the three agree by hand)
  const r2 = (x) => Math.round(x * 100) / 100;
  const fall = short ? [
    { f: M`"fallen below its aim" 1/2 gT^2`, s: M`1/2 × ${d(g)} × ${d(T)}^2`, r: M`${d(drop, 2)} [m]` },
  ] : [
    { f: M`"aimed at" h + D tan theta`, s: M`${d(h)} + ${d(D)} tan ${ang(theta)}`, r: M`${d(aimH, 2)} [m]` },
    { f: M`"fallen below it" 1/2 gT^2`, s: M`1/2 × ${d(g)} × ${d(T)}^2`, r: M`${d(drop, 2)} [m]` },
    { f: M`"arrives at" h + D tan theta - 1/2 gT^2`, s: M`${d(aimH, 2)} - ${d(drop, 2)}`, r: M`${d(r2(r2(aimH) - r2(drop)), 2)} [m]` },
  ];
  const aimRows = need == null ? [] : [
    { f: M`D = u cos theta × T`, s: M`${d(D)} = ${d(u)} cos ${ang(need)} × T`, r: M`T = ${d(needT)} [s]` },
    { f: M`1/2 gT^2`, s: M`1/2 × ${d(g)} × ${d(needT)}^2`, r: M`${d(needOff, 2)} [m] "above the apple"` },
  ];
  const where = verdict === 'short' ? `comes down in the grass ${M`${d(shortBy, 2)} [m]`} short of the barn`
    : hit ? (centre ? 'goes through the middle of the apple' : `hits the apple, ${cm(miss)} ${miss > 0 ? 'above' : 'below'} its middle`)
    : `goes into the wall ${M`${d(Math.abs(miss), 2)} [m]`} ${miss < 0 ? 'under' : 'over'} the apple`;
  const aimWords = Math.abs(aimOff) < 0.02 ? 'straight at the apple' : `${M`${d(Math.abs(aimOff), 2)} [m]`} ${aimOff > 0 ? 'above' : 'below'} the apple`;
  const notes = [
    short
      ? `At ${M`${d(u)} [m s^-1]`}, aimed ${aimWords}, the arrow is in the air for ${M`${d(T)} [s]`} and gets ${M`${d(reach, 2)} [m]`} across.`
      : `At ${M`${d(u)} [m s^-1]`} the arrow takes ${M`${d(T)} [s]`} to cross the ${M`${d(D)} [m]`} to the barn.`,
    `In that time it falls ${M`1/2 gT^2 = ${d(drop, 2)} [m]`} below the line it was aimed along: as far as a thing dropped from rest falls in that time.`,
    `Aimed ${aimWords}, it ${where}.`,
    need == null
      ? 'At this speed no aim reaches the apple.'
      : verdict === 'find' || hit
        ? `An aim ${M`${d(needOff, 2)} [m]`} above the apple, ${M`${d(need, 2)}°`} above the horizontal, goes through its middle: as far above as the arrow falls on the way.`
        : `To hit, aim ${M`${d(needOff, 2)} [m]`} above the apple, ${M`${d(need, 2)}°`} above the horizontal: the arrow then takes ${M`${d(needT)} [s]`} and falls exactly that far.`,
  ];
  const derived = [M`T = ${d(T)} [s]`, M`1/2 gT^2 = ${d(drop, 2)} [m]`];
  const at = (t) => Math.min(Math.max(t, 0), T);
  const pos = (t) => { const q = at(t); return { x: vx * q, y: Math.max(0, h + vy * q - 0.5 * g * q * q) }; };
  const f = {
    kind: 'bow', tMax: T, tFlight: T, T, u, D, H, h, r, top, g, theta, sight, need, needOff, needT, given, straight, centre, missCm, aimMax,
    vx, vy, reach, shortBy, y, drop, aimH, aimOff, miss, hit, short, verdict, speed, below, vyEnd,
    pos, vel: (t) => ({ x: vx, y: vy - g * at(t) }), accel: () => ({ x: 0, y: -g }),
    // along the aim line at the same moment, how far the arrow has fallen below it, and which way it points
    aimed: (t) => ({ x: vx * at(t), y: h + vy * at(t) }), fallen: (t) => 0.5 * g * at(t) * at(t),
    up: (t) => vy - g * at(t), tilt: (t) => Math.atan2(vy - g * at(t), vx) / RAD, speedAt: (t) => Math.hypot(vx, vy - g * at(t)),
    params: { u, theta, h, g }, bounces: 0, segments: [], horiz: null, kineticEnergy: () => 0, momentum: () => 0,
    path(n = 80, tEnd = T) { const o = []; for (let i = 0; i <= n; i++) { const t = (i / n) * tEnd; o.push({ t, ...pos(t) }); } return o; },
  };
  return { ok: true, mode: 'bow', f, T, u, D, H, h, r, top, g, theta, sight, need, needOff, needT, given, straight, centre, missCm, aimMax,
    reach, shortBy, y, drop, aimH, aimOff, miss, hit, short, verdict, speed, below,
    across, fall, aimRows, notes, derived, params: f.params,
    convention: 'Across is measured from the archer towards the barn, up from the ground. Angles are above the horizontal.' };
}

export function bowWorking(r) {
  if (!r?.ok) return [];
  return [
    { title: r.short ? 'How long it flies' : 'Across: the time to the barn', rows: r.across,
      note: r.short ? 'It comes down before it reaches the barn, so the time comes from the fall to the ground.' : 'Nothing acts across, so the arrow keeps the across part of its speed all the way.' },
    { title: 'Down: how far it falls below its aim', rows: r.fall,
      note: 'With no gravity it would follow the aim line. Gravity takes it below that line by the same distance as a thing dropped from rest for the same time.' },
    ...(r.aimRows.length ? [{ title: 'Where to aim', rows: r.aimRows, note: 'Above the apple by the fall. A higher aim is a slightly longer flight, so the fall is worked out at the aim that hits.' }] : []),
  ];
}
