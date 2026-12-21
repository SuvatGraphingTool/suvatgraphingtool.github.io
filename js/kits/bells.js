// kits/bells.js — Galileo's bells, wired for the app: a ball let go down a
// slope under four bells the student places. The engine is js/core/bells.js;
// the stage, and the rig the student works it with, js/render/bells.js. This
// file says which boxes to show, reads them, and lays out what the engine
// answered (rule 4).

import { solveBells, bellsWorking, KEYS } from '../core/bells.js';
import * as stage from '../render/bells.js';
import { cover } from '../render/covers.js';
import { M, num } from '../notation.js';

const d2 = (x) => num(x, 2);
const bell = (key, n) => ({ key, col: 'B', label: `Bell ${n}: distance down the plane (m)`, placeholder: 'by the spacing', optional: true, hint: '' });

export const bells = {
  id: 'bells',
  verb: 'Set it up',
  voice: {
    h: 'Where do the bells hang?',
    sub: 'A ball is let go from rest at the top of a smooth slope and rings each bell as it passes. Give the slope, and either choose a spacing or type each bell’s distance. On the stage the bells can be dragged.',
  },
  fields: [
    { key: 'theta', col: 'P', label: 'The slope’s angle to the horizontal (°)', hint: 'Galileo kept it gentle, so the ball was slow enough to time.' },
    { key: 'L', col: 'P', label: 'The plane’s length (m)', hint: '' },
    { key: 'spacing', col: 'P', type: 'choice', label: 'The spacing', default: 'even',
      options: [{ v: 'even', label: 'Evenly spaced' }, { v: 'squares', label: 'Galileo’s: 1, 4, 9, 16' }],
      hint: 'Used for any bell whose own box is blank.' },
    ...KEYS.map((k, i) => bell(k, i + 1)),
  ],
  cols: { P: 'The plane', B: 'The bells' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid', 'ticks', 'path'], extras: ['energy'], bounce: true },
  settle: 1.2,

  hand: stage.hand,
  busy: () => stage.rig.phase === 'armed' || stage.rig.phase === 'rolling',

  resolveEnds: true,
  resolveEndWords: 'It is at the foot of the plane: the engine follows it no further.',
  resolvePart: '',
  resolveWords: { pos: 'going down the slope', neg: 'going up the slope', plus: 'Down the slope', line: 'along the slope' },
  resolveObjects: (f) => [
    { name: 'The ball', pos: (t) => f.along(t), vel: (t) => f.speed(t), acc: () => f.a, axis: 'along', from: 'where it was let go' },
  ],

  read(v) { return { theta: v.theta, L: v.L, spacing: v.spacing, b1: v.b1, b2: v.b2, b3: v.b3, b4: v.b4, g: v.g }; },
  solve: solveBells,
  working: (s) => bellsWorking(s),
  render: stage.render,

  hud(f, t) {
    const tt = stage.pending() ? 0 : t;
    const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 560px)').matches;
    const rung = f.bells.filter((b) => tt >= b.t - 1e-9).length;
    return {
      left: [
        { k: 'Down the plane', v: num(f.along(tt), 2), unit: 'm', hue: 'disp' },
        { k: 'Speed', v: num(f.speed(tt), 2), unit: 'm s⁻¹', hue: 'vel' },
        ...(phone ? [] : [{ k: 'Bells rung', v: String(rung), unit: 'of 4' }]),
      ],
      right: [{ k: 'Time', v: num(tt, 2), unit: 's' }],
    };
  },

  /* Along the slope, neither across nor up: solid (rule 2). The s–t curve is
     the parabola the bells are sampling. */
  graphs(f, t, P) {
    const tt = stage.pending() ? 0 : t;
    return [
      { canvas: 'g-s', title: 'Distance down the plane–time', unit: 'm', tMax: f.tMax, t: tt, series: [
        { label: 'down the plane', tag: 's', fn: (x) => f.along(x), color: P.disp, dash: null }] },
      { canvas: 'g-v', title: 'Speed–time', unit: 'm s⁻¹', tMax: f.tMax, t: tt, series: [
        { label: 'speed', tag: 'v', fn: (x) => f.speed(x), color: P.vel, dash: null }] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t: tt, series: [
        { label: 'g sin θ', tag: 'a', fn: () => f.a, color: P.acc, dash: null }] },
    ];
  },

  thumb: () => cover('bells'),

  ending(s) {
    const title = { even: 'A steady beat.', faster: 'Faster and faster.', slower: 'Slower and slower.', uneven: 'An uneven beat.' }[s.verdict];
    const lead = s.verdict === 'even'
      ? '<p>The bells are where the squares put them, and the ear hears it at once: equal times, unequal distances.</p>'
      : s.verdict === 'faster'
        ? '<p>The ball is speeding up, so each stretch between bells takes less time than the one before. Equal distances do not take equal times.</p>'
        : '<p>Counted from the knock as the ball is let go, the gaps are not equal. Move the bells until they are, or press Galileo’s spacing.</p>';
    return {
      eyebrow: `Bells at ${s.bells.map((b) => M`${d2(b.s)} [m]`).join(', ')}`,
      title,
      body: lead + s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
