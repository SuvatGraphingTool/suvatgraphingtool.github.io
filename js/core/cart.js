// cart.js — the ballistic cart: a ball fired straight up from a cart that is
// rolling along a track comes back down into the cart.
//
// The lecture demonstration (PIRA 1D60.10). The cart rolls at a steady v; as
// it passes a gate it fires a ball straight up at u, as the cart sees it. In
// the room the ball therefore leaves with the cart's v across as well, and
// nothing acts on it across, so it keeps that v. Up and down it is a throw
// from the ground: back to the height it left after T = 2u/g, having risen
// u²/2g. In that time the ball has gone vT across — and so has the cart.
//
// It only works while the cart keeps its velocity. If the cart is slowing
// (a strip of felt on the track: a < 0), the ball does not slow with it, and
// lands ½|a|T² ahead.
//
// CONVENTION. x along the track from the gate, in the cart's direction; y up
// from the height the ball leaves at. t = 0 as it leaves.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x, p = 3) => num(x, p, { trim: true });

/**
 * @param k { v: the cart's speed as it passes the gate; u: the ball's speed straight up, from the cart;
 *            a: the cart's acceleration after the gate (0; negative on felt); funnel: half the funnel's width (0.04); g }
 */
export function solveCart(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  if (have(k.g) && !(k.g > 0)) return fail('Give g as a positive number: with no gravity the ball never comes back down.');
  const g = have(k.g) ? k.g : 9.81;
  if (!have(k.v)) return fail('Give the cart’s speed as it passes the gate.');
  if (k.v < 0) return fail('The cart rolls forwards along the track: give its speed as 0 or more.');
  if (!have(k.u)) return fail('Give the speed the ball is fired up at.');
  if (!(k.u > 0)) return fail('The ball is fired upwards: give its speed as a positive number.');
  // a cart that is not moving has nothing to slow: felt or not, it stays where it is
  const v = k.v, u = k.u, a = have(k.a) && k.v > 0 ? k.a : 0;
  const funnel = have(k.funnel) ? k.funnel : 0.04;
  if (!(funnel > 0)) return fail('Give the funnel’s half-width as a positive number of metres.');
  const T = snap((2 * u) / g), H = snap((u * u) / (2 * g));
  const xb = snap(v * T);
  // the cart: steady, or slowing to rest and staying there, or speeding up
  const tStop = a < 0 ? v / -a : Infinity;
  const cartX = (t) => (t < tStop ? v * t + 0.5 * a * t * t : (v * v) / (2 * -a));
  const cartV = (t) => (t < tStop ? v + a * t : 0);
  const cartA = (t) => (t < tStop ? a : 0);
  const xc = snap(cartX(T));
  const gap = snap(xb - xc);                      // + the ball lands ahead of the cart
  const caught = Math.abs(gap) <= funnel + 1e-9;
  const verdict = caught ? 'caught' : gap > 0 ? 'ahead' : 'behind';
  const stops = tStop < T;

  const updown = [
    { f: M`s = ut + 1/2 at^2`, s: M`0 = ${d(u)} × T - 1/2 × ${d(g)} × T^2`, r: M`T = (2u)/g = ${d(T)} [s]` },
    { f: M`v^2 = u^2 + 2as`, s: M`0 = ${d(u)}^2 - 2 × ${d(g)} × H`, r: M`H = ${d(H)} [m]` },
  ];
  const across = [
    { f: M`s = vt`, s: M`x_b = ${d(v)} × ${d(T)}`, r: M`x_b = ${d(xb)} [m]` },
    a === 0
      ? { f: M`s = vt`, s: M`x_c = ${d(v)} × ${d(T)}`, r: M`x_c = ${d(xc)} [m]` }
      : stops
        ? { f: M`v^2 = u^2 + 2as`, s: M`0 = ${d(v)}^2 + 2 × (${d(a)}) × x_c`, r: M`x_c = ${d(xc)} [m]` }
        : { f: M`s = ut + 1/2 at^2`, s: M`x_c = ${d(v)} × ${d(T)} + 1/2 × (${d(a)}) × ${d(T)}^2`, r: M`x_c = ${d(xc)} [m]` },
    { f: M`x_b - x_c`, s: M`${d(xb)} - ${d(xc)}`, r: M`${d(gap)} [m]` },
  ];
  const cm = (x) => M`${d(Math.abs(x) * 100, 1)} [cm]`;
  const notes = [
    `Fired up at ${M`${d(u)} [m s^-1]`}, the ball is back at the height it left after ${M`${d(T)} [s]`}, having risen ${M`${d(H)} [m]`}. The cart’s speed is nowhere in that.`,
    `Across, nothing acts on the ball, so it keeps the ${M`${d(v)} [m s^-1]`} it left with and travels ${M`${d(xb)} [m]`}.`,
    v === 0
      ? 'The cart is at rest and stays there, so the ball comes straight back down into it.'
      : a === 0
      ? `The cart, also at a steady ${M`${d(v)} [m s^-1]`}, travels the same ${M`${d(xc)} [m]`}: it is underneath when the ball comes down.`
      : stops
        ? `The cart slows at ${M`${d(-a)} [m s^-2]`} and has stopped, after ${M`${d(xc)} [m]`}, before the ball is back: the ball lands ${cm(gap)} ${gap > 0 ? 'ahead of' : 'behind'} it.`
        : `The cart ${a < 0 ? `slows at ${M`${d(-a)} [m s^-2]`}` : `speeds up at ${M`${d(a)} [m s^-2]`}`} and travels ${M`${d(xc)} [m]`}: the ball lands ${cm(gap)} ${gap > 0 ? 'ahead of' : 'behind'} it${caught ? ', still inside the funnel' : ''}.`,
  ];
  const derived = [M`T = ${d(T)} [s]`, M`H = ${d(H)} [m]`];
  const ball = (t) => ({ x: v * t, y: Math.max(0, u * t - 0.5 * g * t * t) });
  const f = {
    kind: 'cart', tMax: T, tFlight: T, T, H, v, u, a, g, funnel, xb, xc, gap, caught, verdict, stops, tStop,
    ball, cartX, cartV, cartA, rel: (t) => v * t - cartX(t), up: (t) => u - g * t,
    pos: ball, vel: (t) => ({ x: v, y: u - g * t }), accel: () => ({ x: 0, y: -g }),
    params: { u: Math.hypot(u, v), theta: (Math.atan2(u, v) * 180) / Math.PI, h: 0, g }, bounces: 0, segments: [], horiz: null, kineticEnergy: () => 0, momentum: () => 0,
    path(n = 80, tEnd = T) { const o = []; for (let i = 0; i <= n; i++) { const t = (i / n) * tEnd; o.push({ t, ...ball(t) }); } return o; },
  };
  return { ok: true, mode: 'cart', f, T, H, v, u, a, g, funnel, xb, xc, gap, caught, verdict, stops, updown, across, notes, derived, params: f.params,
    convention: 'Across is measured along the track from the gate; up from the height the ball leaves at.' };
}

export function cartWorking(r) {
  if (!r?.ok) return [];
  return [
    { title: 'Up and down', rows: r.updown, note: 'Back at the height it left, so s = 0 for the whole flight; and at the top its upward speed is 0. Neither line has the cart in it.' },
    { title: 'Across: the ball, then the cart', rows: r.across,
      note: r.a === 0 ? 'The same speed for the same time: the same distance. The gap between them is nothing.' : 'The ball keeps its speed across; the cart does not. The gap is how far apart they are when the ball comes down.' },
  ];
}
