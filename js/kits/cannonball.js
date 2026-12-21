// kits/cannonball.js — The human cannonball, wired for the app: a test dummy
// fired from a circus cannon at a net. The engine is js/core/cannonball.js;
// the stage, and the rig the student works it with, js/render/cannonball.js.
// This file says which boxes to show, reads them, and lays out what the
// engine answered (rule 4).

import { solveCannonball, cannonballWorking } from '../core/cannonball.js';
import * as stage from '../render/cannonball.js';
import { cover } from '../render/covers.js';
import { M, num } from '../notation.js';

const d1 = (x) => num(x, 1);
/** A distance in a sentence: a metre or more to one place, less than that to the centimetre. */
const near = (x) => num(x, Math.abs(x) < 1 ? 2 : 1);

export const cannonball = {
  id: 'cannonball',
  verb: 'Set up the shot',
  voice: {
    h: 'How fast does the cannon fire, at what angle, and where is the net?',
    sub: 'A cannon fires a test dummy at a net stretched level above the ground. Give the speed it leaves the barrel at and the barrel’s angle. Leave the net’s distance blank to have the engine find where it belongs.',
  },
  fields: [
    { key: 'u', col: 'C', label: 'The speed leaving the barrel (m s⁻¹)', hint: '' },
    { key: 'theta', col: 'C', label: 'The barrel’s angle, above the horizontal (°)', hint: '' },
    { key: 'h', col: 'C', label: 'The muzzle’s height (m)', placeholder: '4', optional: true, hint: 'Blank: 4 m, or as much more as the barrel needs to stand on the ground.' },
    { key: 'L', col: 'C', label: 'The barrel’s length (m)', placeholder: '6', optional: true, hint: 'For the acceleration inside it.' },
    { key: 'd', col: 'N', label: 'The middle of the net, from the muzzle (m)', optional: true, hint: 'Blank: find where it belongs. On the stage, drag the net to set this.' },
    { key: 'n', col: 'N', label: 'The net’s height (m)', placeholder: '3', optional: true, hint: 'No higher than the muzzle.' },
    { key: 'half', col: 'N', label: 'Half the net’s length (m)', placeholder: '4', optional: true, hint: 'How far from its middle is still caught.' },
  ],
  cols: { C: 'The cannon', N: 'The net' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['apex', 'ruler', 'range', 'grid', 'ticks', 'path'], extras: ['energy'], bounce: true },
  settle: 1.0,

  hand: stage.hand,
  busy: () => stage.pending() || stage.rig.phase === 'flying',

  resolveEnds: true,
  resolveEndWords: 'The flight is over: the engine follows it no further.',
  resolveFrom: 'the muzzle',

  read(v) { return { u: v.u, theta: v.theta, h: v.h, L: v.L, d: v.d, n: v.n, half: v.half, g: v.g }; },
  solve: solveCannonball,
  working: (s) => cannonballWorking(s),
  render: stage.render,

  hud(f, t) {
    const tt = stage.pending() ? 0 : t;
    const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 560px)').matches;
    const p = f.pos(tt);
    return {
      left: [
        { k: 'Across, from the muzzle', v: d1(p.x), unit: 'm', hue: 'disp' },
        { k: 'Height', v: d1(p.y), unit: 'm', hue: 'disp' },
        ...(phone ? [] : [{ k: 'Speed', v: d1(f.speedAt(tt)), unit: 'm s⁻¹', hue: 'vel' }]),
      ],
      right: [{ k: 'Time', v: num(tt, 2), unit: 's' }],
    };
  },

  /* Across dashed, up solid (rule 2). */
  graphs(f, t, P) {
    const tt = stage.pending() ? 0 : t;
    return [
      { canvas: 'g-s', title: 'Displacement–time', unit: 'm', tMax: f.tMax, t: tt, series: [
        { label: 'across', tag: 'x', fn: (x) => f.pos(x).x, color: P.disp, dash: [6, 4] },
        { label: 'height', tag: 'y', fn: (x) => f.pos(x).y, color: P.disp, dash: null }] },
      { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t: tt, series: [
        { label: 'across', tag: 'x', fn: () => f.vx, color: P.vel, dash: [6, 4] },
        { label: 'up', tag: 'y', fn: f.up, color: P.vel, dash: null }] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t: tt, series: [
        { label: 'across', tag: 'x', fn: () => 0, color: P.acc, dash: [6, 4] },
        { label: 'up', tag: 'y', fn: () => -f.g, color: P.acc, dash: null }] },
    ];
  },

  thumb: () => cover('cannonball'),

  ending(s) {
    const title = s.caught ? 'In the net.' : `${near(s.outside)} m ${s.miss > 0 ? 'beyond' : 'short of'} the net.`;
    const lead = s.caught
      ? '<p>The net was standing where the flight comes back down to its height. None of that was luck: from the speed and the angle, the place is known before the cannon is fired.</p>'
      : s.miss > 0
      ? '<p>The net was too near. The dummy went over it still above its height, and came down beyond the far end.</p>'
      : '<p>The net was too far. The dummy was already below its height before it got there.</p>';
    return {
      eyebrow: `Out of the barrel at ${M`${num(s.u, 1, { trim: true })} [m s^-1]`}, ${M`${num(s.theta, 1, { trim: true })}°`} above the horizontal`,
      title,
      body: lead + s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
