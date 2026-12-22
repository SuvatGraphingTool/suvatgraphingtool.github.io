// kits/cart.js — The cart that catches its own ball, wired for the app: a ball
// fired straight up from a cart rolling along a track. The engine is
// js/core/cart.js; the stage, and the rig the student works it with,
// js/render/cart.js. This file says which boxes to show, reads them, and lays
// out what the engine answered (rule 4).

import { solveCart, cartWorking } from '../core/cart.js';
import * as stage from '../render/cart.js';
import { cover } from '../render/covers.js';
import { M, num } from '../notation.js';

const d2 = (x) => num(x, 2);

export const cart = {
  id: 'cart',
  verb: 'Set it on the track',
  voice: {
    h: 'How fast is the cart, and how hard is the ball fired?',
    sub: 'A cart rolls along a level track and fires a ball straight up as it passes a gate. Give the cart’s speed and the ball’s. Leave the cart’s acceleration at 0 for a smooth track; a negative number is the cart slowing.',
  },
  fields: [
    { key: 'v', col: 'C', label: 'The cart’s speed at the gate (m s⁻¹)', hint: 'On the stage, pull the cart back against the plunger to set this.' },
    { key: 'a', col: 'C', label: 'The cart’s acceleration after the gate (m s⁻²)', placeholder: '0', optional: true, hint: '0: a smooth track. −0.6: a strip of felt.' },
    { key: 'u', col: 'B', label: 'The ball’s speed straight up, from the cart (m s⁻¹)', hint: '' },
    { key: 'funnel', col: 'B', label: 'Half the funnel’s width (m)', placeholder: '0.04', optional: true, hint: 'How near counts as landing in it.' },
  ],
  cols: { C: 'The cart', B: 'The ball' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['apex', 'ruler', 'range', 'grid', 'ticks', 'path'], extras: ['energy'], bounce: true },
  settle: 1.0,

  hand: stage.hand,
  busy: () => stage.pending() || stage.rig.phase === 'flying',

  resolveEnds: true,
  resolveEndWords: 'The ball is down: the engine follows it no further.',
  resolveFrom: 'the gate',
  resolveObjects: (f) => [
    { name: 'The ball', pos: (t) => f.ball(t), vel: (t) => f.vel(t), acc: () => ({ x: 0, y: -f.g }) },
    { name: 'The cart', pos: (t) => ({ x: f.cartX(t), y: 0 }), vel: (t) => ({ x: f.cartV(t), y: 0 }), acc: (t) => f.cartA(t), axis: 'along', from: 'the gate' },
  ],

  read(v) { return { v: v.v, u: v.u, a: v.a, funnel: v.funnel, g: v.g }; },
  solve: solveCart,
  working: (s) => cartWorking(s),
  render: stage.render,

  hud(f, t) {
    const tt = stage.pending() ? 0 : t;
    const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 560px)').matches;
    const b = f.ball(tt);
    return {
      left: [
        { k: 'Ball, along the track', v: d2(b.x), unit: 'm', hue: 'disp' },
        { k: 'Cart, along the track', v: d2(f.cartX(tt)), unit: 'm', hue: 'disp' },
        ...(phone ? [] : [{ k: 'Ball, above the funnel', v: d2(b.y), unit: 'm', hue: 'disp' }]),
      ],
      right: [{ k: 'Time', v: num(tt, 2), unit: 's' }],
    };
  },

  /* Across dashed, up solid (rule 2). On the first graph the ball's and the
     cart's lines along the track lie on top of each other: that is the result. */
  graphs(f, t, P) {
    const tt = stage.pending() ? 0 : t;
    return [
      { canvas: 'g-s', title: 'Displacement–time', unit: 'm', tMax: f.tMax, t: tt, series: [
        { label: 'cart, along', tag: 'c', fn: (x) => f.cartX(x), color: P.second, dash: [6, 4] },
        { label: 'ball, along', tag: 'x', fn: (x) => f.v * x, color: P.disp, dash: [6, 4] },
        { label: 'ball, up', tag: 'y', fn: (x) => f.ball(x).y, color: P.disp, dash: null }] },
      { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t: tt, series: [
        { label: 'cart, along', tag: 'c', fn: (x) => f.cartV(x), color: P.second, dash: [6, 4] },
        { label: 'ball, along', tag: 'x', fn: () => f.v, color: P.vel, dash: [6, 4] },
        { label: 'ball, up', tag: 'y', fn: f.up, color: P.vel, dash: null }] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t: tt, series: [
        { label: 'cart, along', tag: 'c', fn: f.cartA, color: P.second, dash: [6, 4] },
        { label: 'ball, along', tag: 'x', fn: () => 0, color: P.acc, dash: [6, 4] },
        { label: 'ball, up', tag: 'y', fn: () => -f.g, color: P.acc, dash: null }] },
    ];
  },

  thumb: () => cover('cart'),

  /* Let's see what happened (js/recap.js): at the gate, at the top, back down. */
  recap(s) {
    const f = s.f, m = (x) => M`${num(x, 2)} [m]`, sec = (t) => M`${num(t, 2)} [s]`;
    const row = (t) => [sec(t), { v: m(f.ball(t).x), hot: true }, { v: m(f.cartX(t)), hot: true }, m(f.ball(t).y)];
    const nums = (t) => [f.ball(t).x, f.cartX(t), f.ball(t).y];
    return {
      cols: ['Time', 'Ball: along the track', 'Cart: along the track', 'Ball: height'],
      units: ['m', 'm', 'm'],
      beats: [
        { t: 0, h: 'At the gate', say: `As the cart passes the gate, its launcher fires the ball straight up at ${M`${d2(f.u)} [m s^-1]`}. The ball was already moving along with the cart at ${M`${d2(f.v)} [m s^-1]`}, and firing it upwards takes none of that away.`, row: row(0), nums: nums(0) },
        { t: f.T / 2, h: 'At the top', say: `Its upward speed has run out, ${m(f.H)} above the funnel. Along the track nothing has slowed it. ${f.a === 0 ? 'It is still exactly over the cart.' : 'The cart has changed speed, and is no longer underneath.'}`, row: row(f.T / 2), nums: nums(f.T / 2) },
        { t: f.T, h: 'Back down', say: f.caught && f.a === 0 ? 'Ball and cart went the same distance along the track in the same time. Seen from the cart, the ball only went up and came down.'
          : f.caught ? 'The cart changed speed a little, and not by enough to take the funnel out from under the ball.'
          : 'The ball kept its speed along the track. The cart did not, so the funnel was not there.',
          eq: M`x = vT = ${d2(f.v)} × ${num(f.T, 2)} = ${num(f.xb, 2)} [m]`, row: row(f.T), nums: nums(f.T) },
      ],
    };
  },

  ending(s) {
    const cm = num(Math.abs(s.gap) * 100, 1);
    const title = s.caught ? 'Back in the funnel.' : `${cm} cm ${s.gap > 0 ? 'ahead of' : 'behind'} the cart.`;
    const lead = s.v === 0
      ? '<p>With the cart at rest this is only a ball thrown straight up, and it comes straight back down. Send the cart off and the same thing happens, seen from the cart.</p>'
      : s.caught && s.a === 0
      ? '<p>The ball never stopped moving along with the cart. It only looked as if it went straight up, to someone riding on the cart; from the room it flew in an arc, and the cart kept pace underneath.</p>'
      : s.caught ? '<p>The cart changed its speed a little, and not by enough to carry the funnel out from under the ball.</p>'
      : '<p>The ball kept the speed it left with. The cart did not, so it was not underneath any more. This is the limit of the rule: it needs the cart’s velocity to stay the same.</p>';
    return {
      eyebrow: `Cart at ${M`${d2(s.v)} [m s^-1]`}, ball fired up at ${M`${d2(s.u)} [m s^-1]`}`,
      title,
      body: lead + s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
