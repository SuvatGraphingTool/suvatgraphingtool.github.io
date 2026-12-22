// kits/bow.js — Aim above the apple, wired for the app: an arrow shot at an
// apple on a barn wall. The engine is js/core/bow.js; the stage, and the rig
// the student works it with, js/render/bow.js. This file says which boxes to
// show, reads them, and lays out what the engine answered (rule 4).

import { solveBow, bowWorking } from '../core/bow.js';
import * as stage from '../render/bow.js';
import { cover } from '../render/covers.js';
import { M, num } from '../notation.js';

const d2 = (x) => num(x, 2);

export const bow = {
  id: 'bow',
  verb: 'Take aim',
  voice: {
    h: 'How fast is the arrow, how far is the barn, and where is it aimed?',
    sub: 'An archer shoots at an apple hung on the end wall of a barn. Give the arrow’s speed, the distance and the apple’s height. Leave the aim blank to have the engine find the one that hits.',
  },
  fields: [
    { key: 'u', col: 'A', label: 'The arrow’s speed off the string (m s⁻¹)', hint: '30 is a light bow. A modern hunting bow is two or three times that.' },
    { key: 'theta', col: 'A', label: 'The aim, above the horizontal (°)', optional: true, hint: 'Blank: find the aim that hits. On the stage, hold and move to set this.' },
    { key: 'h', col: 'A', label: 'The height the arrow leaves at (m)', placeholder: '1.4', optional: true, hint: '' },
    { key: 'D', col: 'B', label: 'The distance to the barn (m)', hint: '' },
    { key: 'H', col: 'B', label: 'The apple’s height on the wall (m)', hint: '' },
    { key: 'r', col: 'B', label: 'The apple’s radius (m)', placeholder: '0.045', optional: true, hint: 'How near its middle counts as a hit.' },
  ],
  cols: { A: 'The arrow', B: 'The apple' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['apex', 'ruler', 'range', 'grid', 'ticks', 'path'], extras: ['energy'], bounce: true },
  settle: 1.0,

  hand: stage.hand,
  busy: () => stage.pending() || stage.rig.phase === 'flying',

  resolveEnds: true,
  resolveEndWords: 'The arrow has arrived: the engine follows it no further.',
  resolveFrom: 'the archer',

  read(v) { return { u: v.u, theta: v.theta, h: v.h, D: v.D, H: v.H, r: v.r, g: v.g }; },
  solve: solveBow,
  working: (s) => bowWorking(s),
  render: stage.render,

  hud(f, t) {
    const tt = stage.pending() ? 0 : t;
    const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 560px)').matches;
    const p = f.pos(tt);
    return {
      left: [
        { k: 'Fallen below its aim', v: d2(f.fallen(tt)), unit: 'm', hue: 'disp' },
        { k: 'Across', v: d2(p.x), unit: 'm', hue: 'disp' },
        ...(phone ? [] : [{ k: 'Height', v: d2(p.y), unit: 'm', hue: 'disp' }]),
      ],
      right: [{ k: 'Time', v: num(tt, 2), unit: 's' }],
    };
  },

  /* Across dashed, up solid (rule 2). The grey line on the first graph is the
     height of the aim line at the same moment: the gap under it is the fall. */
  graphs(f, t, P) {
    const tt = stage.pending() ? 0 : t;
    return [
      { canvas: 'g-s', title: 'Displacement–time', unit: 'm', tMax: f.tMax, t: tt, series: [
        { label: 'across', tag: 'x', fn: (x) => f.pos(x).x, color: P.disp, dash: [6, 4] },
        { label: 'height', tag: 'y', fn: (x) => f.pos(x).y, color: P.disp, dash: null },
        { label: 'the aim line', tag: 'aim', fn: (x) => f.aimed(x).y, color: P.muted, dash: null }] },
      { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t: tt, series: [
        { label: 'across', tag: 'x', fn: () => f.vx, color: P.vel, dash: [6, 4] },
        { label: 'up', tag: 'y', fn: f.up, color: P.vel, dash: null }] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t: tt, series: [
        { label: 'across', tag: 'x', fn: () => 0, color: P.acc, dash: [6, 4] },
        { label: 'up', tag: 'y', fn: () => -f.g, color: P.acc, dash: null }] },
    ];
  },

  thumb: () => cover('bow'),

  /* Let's see what happened (js/recap.js): let go, half way, arrived. */
  recap(s) {
    const f = s.f, m = (x) => M`${num(x, 2)} [m]`, sec = (t) => M`${num(t, 2)} [s]`;
    const row = (t) => [sec(t), m(f.aimed(t).y), m(f.pos(t).y), { v: m(f.fallen(t)), hot: true }];
    const nums = (t) => [f.aimed(t).y, f.pos(t).y, f.fallen(t)];
    return {
      cols: ['Time', 'Aim line: height', 'Arrow: height', 'Fallen below its aim'],
      units: ['m', 'm', 'm'],
      beats: [
        { t: 0, h: 'Let go', say: `The arrow leaves along its aim line at ${M`${d2(f.u)} [m s^-1]`}. With no gravity it would stay on that line all the way.`, row: row(0), nums: nums(0) },
        { t: f.T / 2, h: 'Half way', say: 'It is already below the line. It starts to fall the instant it is let go, however fast it is moving across.', eq: M`s = 1/2 gt^2`, row: row(f.T / 2), nums: nums(f.T / 2) },
        { t: f.T, h: s.short ? 'Down in the grass' : 'At the barn', say: s.short ? 'It fell to the ground before it had crossed the yard.'
          : `After ${sec(f.T)} it is ${m(f.drop)} below where it was pointed. ${s.hit ? 'The aim was above the apple by that much.' : s.straight ? 'Pointed straight at the apple, that is how far under it goes.' : 'For a hit, the aim has to be above the apple by the fall.'}`,
          eq: M`1/2 gT^2 = ${num(f.drop, 2)} [m]`, row: row(f.T), nums: nums(f.T) },
      ],
    };
  },

  ending(s) {
    const title = s.verdict === 'short' ? 'Into the grass.'
      : s.hit ? 'Through the apple.'
      : `${num(Math.abs(s.miss), 2)} m ${s.miss < 0 ? 'under' : 'over'} the apple.`;
    const lead = s.verdict === 'short'
      ? '<p>The arrow came down before it reached the barn. It falls from the moment it leaves the string, whichever way it is pointed.</p>'
      : s.hit && s.straight
      ? '<p>From this close, at this speed, the arrow falls less than the apple’s own radius on the way, so the straight aim is near enough. Move the archer back, or slow the arrow, and it is not.</p>'
      : s.hit
      ? '<p>The arrow was never going to follow its aim. It left along that line and fell away from it all the way across, so the aim had to be above the apple by the fall.</p>'
      : s.straight
      ? '<p>You aimed straight at it, and the arrow left along that line. But an arrow is a projectile like any other: from the moment it is let go it falls, and by the time it had crossed the yard it was that far below where it was pointed.</p>'
      : s.miss < 0 && s.aimOff < 0
      ? '<p>The aim was below the apple, and the arrow fell further below that.</p>'
      : s.miss < 0
      ? '<p>Above the apple, but not by enough. A higher aim is also a slightly longer flight, so the arrow falls a little further than it did on the straight shot.</p>'
      : '<p>Too much. The aim was above the apple by more than the arrow falls on the way.</p>';
    return {
      eyebrow: `An arrow at ${M`${d2(s.u)} [m s^-1]`}, an apple ${M`${num(s.D, 1, { trim: true })} [m]`} away`,
      title,
      body: lead + s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
