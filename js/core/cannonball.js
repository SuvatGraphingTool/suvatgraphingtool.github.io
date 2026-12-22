// cannonball.js — a human cannonball: fired from a cannon, a projectile, and
// the net has to be standing where the range says before the cannon is fired.
//
// The barrel is L long and points θ above the horizontal. Inside it the flyer
// goes from rest to the speed u it leaves with: v² = u² + 2as gives the
// acceleration, and it is several times g. From the muzzle, a height h above
// the ground, it is a projectile: up at u sin θ, across at u cos θ. The net
// is stretched level at a height n. The flight comes back down to the net's
// height once, at one distance from the muzzle, and the middle of the net
// belongs there. Put it anywhere else by more than half its length and the
// flight carries on to the ground.
//
// CONVENTION. x across from the muzzle, y up from the ground. The flyer is a
// particle.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x, p = 3) => num(x, p, { trim: true });
const RAD = Math.PI / 180;

/**
 * @param k { u: the speed leaving the barrel; theta: the barrel's angle, degrees; h: the muzzle's height (4, or as much more as the barrel needs);
 *            n: the net's height (3); d: how far from the muzzle the middle of the net is (blank: find it);
 *            half: half the net's length (4); L: the barrel's length (6); g }
 */
export function solveCannonball(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  if (have(k.g) && !(k.g > 0)) return fail('Give g as a positive number: with no gravity the flyer never comes down.');
  const g = have(k.g) ? k.g : 9.81;
  if (!have(k.u)) return fail('Give the speed the flyer leaves the barrel at.');
  if (!(k.u > 0)) return fail('The cannon fires: give the speed as a positive number.');
  if (!have(k.theta)) return fail('Give the angle the barrel points at, above the horizontal.');
  if (!(k.theta > 0 && k.theta < 90)) return fail('The barrel points up and forwards: an angle between 0° and 90°.');
  const n = have(k.n) ? k.n : 3, half = have(k.half) ? k.half : 4, L = have(k.L) ? k.L : 6;
  if (!(n > 0)) return fail('The net is stretched above the ground: give its height as a positive number.');
  if (!(half > 0)) return fail('Give half the net’s length as a positive number of metres.');
  if (!(L > 0)) return fail('Give the barrel’s length as a positive number of metres.');
  const u = k.u, theta = k.theta;
  // the barrel stands on the ground behind its muzzle: the muzzle is at least its rise up
  const rise0 = L * Math.sin(theta * RAD);
  const h = have(k.h) ? k.h : Math.max(4, Math.ceil((rise0 + 0.1) * 10) / 10);
  if (!(h > 0)) return fail('The muzzle is above the ground: give its height as a positive number.');
  if (h < rise0 - 1e-9) return fail(`A barrel ${d(L)} m long at ${d(theta)}° rises ${d(rise0, 2)} m from breech to muzzle: the muzzle cannot be lower than that. Raise it, shorten the barrel, or lower the angle.`);
  if (n > h + 1e-9) return fail(`The net is stretched no higher than the muzzle, ${d(h)} m up: lower the net, or raise the muzzle.`);
  const vx = u * Math.cos(theta * RAD), vy = u * Math.sin(theta * RAD);
  const top = snap(h + (vy * vy) / (2 * g)), tTop = snap(vy / g), xTop = snap(vx * tTop);
  // down to the net's height, and (if nothing catches it) to the ground
  const Tn = snap((vy + Math.sqrt(vy * vy + 2 * g * (h - n))) / g), xn = snap(vx * Tn);
  const Tg = snap((vy + Math.sqrt(vy * vy + 2 * g * h)) / g), xg = snap(vx * Tg);
  const given = have(k.d);
  if (given && !(k.d > 0)) return fail('The net stands in front of the cannon: give its distance as a positive number.');
  if (given && k.d - half < 1 - 1e-9) return fail(`The net’s near end would be at the cannon’s mouth or behind it: give its middle as at least ${d(half + 1)} m from the muzzle.`);
  const dist = given ? k.d : xn;
  // judged to the centimetre, so that what is printed and what is decided are the same numbers
  const cmOf = (x) => Math.round(x * 100);
  const miss = given ? cmOf(xn - dist) / 100 : 0;            // + it comes down beyond the middle of the net
  const caught = cmOf(Math.abs(miss)) <= cmOf(half);
  const verdict = !given ? 'find' : caught ? 'net' : miss > 0 ? 'long' : 'short';
  const middle = caught && Math.abs(miss) < 0.05;            // near enough the middle to be called it
  // where a net can stand, for a hand that moves one: clear of the cannon, and far enough out to be too far
  const stand = [half + 3, Math.floor((xg + half + 5) * 10) / 10];
  // and where one opens: somewhere a guess might put it, and not a catch
  const near = Math.round(xn * 0.62);
  const guess = near >= stand[0] && xn - near > half + 1 ? near : Math.min(stand[1], Math.ceil(xn + half + 3));
  const T = caught ? Tn : Tg, land = caught ? xn : xg;
  const vyEnd = snap(vy - g * T), speed = snap(Math.hypot(vx, vyEnd)), below = snap(-Math.atan2(vyEnd, vx) / RAD);
  // how far outside the net it comes down, measured from the nearer end, at the net's height
  const outside = caught ? 0 : (cmOf(Math.abs(miss)) - cmOf(half)) / 100;
  // in the barrel: from rest to u in L
  const aB = snap((u * u) / (2 * L)), tB = snap((2 * L) / u), gs = snap(aB / g);

  const barrel = [
    { f: M`v^2 = u^2 + 2as`, s: M`${d(u)}^2 = 0^2 + 2 × a × ${d(L)}`, r: M`a = ${d(aB, 1)} [m s^-2]` },
    { f: M`s = 1/2 (u + v)t`, s: M`${d(L)} = 1/2 × (0 + ${d(u)}) × t`, r: M`t = ${d(tB)} [s]` },
  ];
  const parts = [
    { f: M`u_x = u cos theta`, s: M`${d(u)} cos ${d(theta)}°`, r: M`u_x = ${d(vx, 2)} [m s^-1]` },
    { f: M`u_y = u sin theta`, s: M`${d(u)} sin ${d(theta)}°`, r: M`u_y = ${d(vy, 2)} [m s^-1]` },
  ];
  const rise = n - h;
  const flight = [
    { f: M`s = ut + 1/2 at^2`, s: M`${d(rise)} = ${d(vy, 2)} × T - 1/2 × ${d(g)} × T^2`, r: M`T = ${d(Tn)} [s]` },
    { f: M`x = u_x T`, s: M`x = ${d(vx, 2)} × ${d(Tn)}`, r: M`x = ${d(xn, 1)} [m]` },
    { f: M`v^2 = u^2 + 2as`, s: M`0 = ${d(vy, 2)}^2 - 2 × ${d(g)} × s`, r: M`s = ${d(top - h, 2)} [m]` },
    { f: M`"top" = h + s`, s: M`${d(h)} + ${d(top - h, 2)}`, r: M`${d(top, 1)} [m] "up"` },
  ];
  const lands = !given ? [] : caught ? [
    { f: M`x - d`, s: M`${d(xn, 2)} - ${d(dist, 2)}`, r: M`${d(miss, 2)} [m]` },
  ] : [
    { f: M`x - d`, s: M`${d(xn, 2)} - ${d(dist, 2)}`, r: M`${d(miss, 2)} [m]` },
    { f: M`s = ut + 1/2 at^2`, s: M`${d(-h)} = ${d(vy, 2)} × T - 1/2 × ${d(g)} × T^2`, r: M`T = ${d(Tg)} [s]` },
    { f: M`x = u_x T`, s: M`x = ${d(vx, 2)} × ${d(Tg)}`, r: M`x = ${d(xg, 1)} [m]` },
  ];
  // a metre or more to one place; less than that to the centimetre, so that a near thing is never printed as nothing
  const m1 = (x) => M`${d(Math.abs(x), Math.abs(x) < 1 ? 2 : 1)} [m]`;
  const notes = [
    `In the barrel the flyer goes from rest to ${M`${d(u)} [m s^-1]`} in ${M`${d(L)} [m]`}: an acceleration of ${M`${d(aB, 1)} [m s^-2]`}, ${d(gs, 1)} times g, for ${M`${d(tB)} [s]`}.`,
    `It leaves ${M`${d(h)} [m]`} up at ${M`${d(theta)}°`}, rises to ${M`${d(top, 1)} [m]`}, and is back down at the net’s height, ${M`${d(n)} [m]`}, after ${M`${d(Tn)} [s]`}, ${M`${d(xn, 1)} [m]`} from the muzzle.`,
    !given
      ? `So the middle of the net belongs ${M`${d(xn, 1)} [m]`} from the muzzle. The net is ${M`${d(2 * half)} [m]`} long: that is all the room there is for error.`
      : caught
        ? `With its middle at ${M`${d(dist, 1)} [m]`}, the net is under it: it lands ${middle ? 'in the middle' : `${m1(miss)} ${miss > 0 ? 'beyond' : 'short of'} the middle`}, at ${M`${d(speed, 1)} [m s^-1]`}.`
        : `With its middle at ${M`${d(dist, 1)} [m]`}, the net is ${miss > 0 ? 'too near' : 'too far'}: the flight comes down to its height ${m1(outside)} ${miss > 0 ? 'beyond its far end' : 'short of its near end'}, and carries on to the ground ${M`${d(xg, 1)} [m]`} from the muzzle.`,
  ];
  const derived = [M`T = ${d(Tn)} [s]`, M`x = ${d(xn, 1)} [m]`];
  const at = (t) => Math.min(Math.max(t, 0), T);
  const pos = (t) => { const q = at(t); return { x: vx * q, y: Math.max(caught ? n : 0, h + vy * q - 0.5 * g * q * q) }; };
  const f = {
    kind: 'cannonball', tMax: T, tFlight: T, T, u, theta, h, n, half, L, g, vx, vy, top, tTop, xTop, Tn, xn, Tg, xg,
    given, dist, miss, caught, middle, verdict, outside, land, speed, below, vyEnd, aB, tB, gs, stand, guess,
    pos, vel: (t) => ({ x: vx, y: vy - g * at(t) }), accel: () => ({ x: 0, y: -g }),
    up: (t) => vy - g * at(t), tilt: (t) => Math.atan2(vy - g * at(t), vx) / RAD, speedAt: (t) => Math.hypot(vx, vy - g * at(t)),
    // the flight if nothing caught it, all the way to the ground: where the net can be judged against
    free: (t) => { const q = Math.min(Math.max(t, 0), Tg); return { x: vx * q, y: Math.max(0, h + vy * q - 0.5 * g * q * q) }; },
    params: { u, theta, h, g }, bounces: 0, segments: [], horiz: null, kineticEnergy: () => 0, momentum: () => 0,
    path(m = 80, tEnd = T) { const o = []; for (let i = 0; i <= m; i++) { const t = (i / m) * tEnd; o.push({ t, ...pos(t) }); } return o; },
  };
  return { ok: true, mode: 'cannonball', f, T, u, theta, h, n, half, L, g, vx, vy, top, tTop, Tn, xn, Tg, xg,
    given, dist, miss, caught, middle, verdict, outside, land, speed, below, aB, tB, gs, stand, guess,
    barrel, parts, flight, lands, notes, derived, params: f.params,
    convention: 'Across is measured from the muzzle, up from the ground. The angle is above the horizontal.' };
}

export function cannonballWorking(r) {
  if (!r?.ok) return [];
  return [
    { title: 'In the barrel', rows: r.barrel, note: 'From rest to the speed it leaves at, along the barrel’s length. The acceleration is taken as constant.' },
    { title: 'The two parts of the launch', rows: r.parts, note: 'Across dashed, up solid. From here on they are worked separately.' },
    { title: 'Down to the net’s height', rows: r.flight,
      note: r.n < r.h ? 'Up is positive, so the net, lower than the muzzle, is a negative displacement. The quadratic has one positive root. The last two lines are the top of the flight.'
        : 'The net is level with the muzzle, so the displacement is 0. T = 0 is the moment it leaves; the other root is when it is back. The last two lines are the top of the flight.' },
    ...(r.lands.length ? [{ title: r.caught ? 'Where in the net' : 'Past the net, to the ground', rows: r.lands,
      note: r.caught ? 'Positive: beyond the middle of the net. Inside half its length either way, it is caught.' : 'More than half the net’s length from its middle: nothing catches it, and the same flight carries on to the ground.' }] : []),
  ];
}
