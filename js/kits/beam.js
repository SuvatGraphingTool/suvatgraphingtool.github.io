// kits/beam.js — a plank resting on two supports, with a particle and a person
// on it, wired for the app. The engine is js/core/beam.js (resolve vertically,
// take moments: two equations, two unknowns), the stage js/render/beam.js. See
// design/components.md.

import { solveBeam, beamWorking } from '../core/beam.js';
import * as stage from '../render/beam.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const sf = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });

export const beam = {
  id: 'beam',
  verb: 'Walk',
  flat: true,   // its own stage, side on (js/render/stage3.js)
  voice: {
    h: 'A plank on two supports',
    sub: 'A plank rests horizontally on two supports, with a particle and a person on it. Resolve vertically and take moments: give everything you know, choose the one thing to find, and say what you know about the reactions.',
  },
  fields: [
    fld('L', 'P', 'Length of the plank AB (m)', '', false),
    fld('W', 'P', 'Its weight (N)', 'Or its mass below.'),
    fld('m', 'P', 'Or its mass (kg)', ''),
    fld('G', 'P', 'Its centre of mass, from A (m)', 'Blank: a uniform plank, at the middle.'),
    fld('c', 'S', 'Support C, from A (m)', 'Blank: at A.'),
    fld('d', 'S', 'Support D, from A (m)', 'Blank: at B.'),
    fld('RC', 'S', 'The reaction at C (N)', 'If the paper gives it.'),
    fld('RD', 'S', 'The reaction at D (N)', 'If the paper gives it.'),
    { key: 'cond', col: 'S', label: 'Or what the paper says about them', type: 'choice', optional: true, options: [{ v: 'equal', label: 'equal' }, { v: 'ratio', label: 'the reaction at C is k times that at D' }, { v: 'ratioD', label: 'the reaction at D is k times that at C' }, { v: 'tiltC', label: 'about to tilt about C' }, { v: 'tiltD', label: 'about to tilt about D' }] },
    fld('ratio', 'S', 'k, for a ratio of the reactions', ''),
    fld('w', 'L', 'A particle on it: its weight (N)', 'A rock, a box.'),
    fld('mw', 'L', 'Or its mass (kg)', ''),
    fld('b', 'L', 'Where it is, from A (m)', 'Blank: at B.'),
    fld('mp', 'L', 'A person on it: their mass (kg)', 'They walk along it on the stage.'),
    fld('wp', 'L', 'Or their weight (N)', ''),
    fld('p', 'L', 'Where they stand, from A (m)', ''),
    { key: 'find', col: 'L', label: 'The one thing to find', type: 'choice', optional: true, options: [{ v: 'p', label: 'where the person stands' }, { v: 'w', label: 'the particle’s weight' }, { v: 'b', label: 'where the particle is' }, { v: 'c', label: 'where C is' }, { v: 'd', label: 'where D is' }, { v: 'L', label: 'the length' }, { v: 'W', label: 'the plank’s weight' }, { v: 'G', label: 'the centre of mass' }] },
  ],
  cols: { P: 'The plank', S: 'The supports', L: 'On it' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid', 'velocity'], extras: ['energy'], bounce: true },

  resolveAxis: 'along',
  resolveFrom: 'A',
  resolveWords: { pos: 'towards B', neg: 'towards A', plus: 'Towards B', line: 'along the plank' },
  read(v) { return { L: v.L, W: v.W, m: v.m, G: v.G, c: v.c, d: v.d, RC: v.RC, RD: v.RD, cond: v.cond, ratio: v.ratio, w: v.w, mw: v.mw, b: v.b, mp: v.mp, wp: v.wp, p: v.p, find: v.find, g: v.g }; },
  solve: solveBeam,
  working: (solved) => beamWorking(solved),
  render: stage.render,

  hud(f, t) {
    const R = f.reactions(t);
    return {
      left: [
        { k: 'Reaction at C', v: num(R.RC, 1), unit: 'N' },
        { k: 'Reaction at D', v: num(R.RD, 1), unit: 'N' },
        ...(f.person ? [{ k: 'The person, from A', v: num(f.where(t), 2), unit: 'm', hue: 'disp' }] : []),
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }],
    };
  },

  /* The reactions as the person walks (or as the particle is put down), and where they are. */
  graphs(f, t, P) {
    const RC = (x) => f.reactions(x).RC, RD = (x) => f.reactions(x).RD;
    const mC = (x) => f.W * (f.G - f.c) + (f.placed(x) ? (f.w || 0) * (f.b - f.c) : 0) + (f.person ? f.wp * (f.where(x) - f.c) : 0);
    const pts = f.tTip != null ? [{ t: f.tTip, y: 0, color: P.mark, label: 'tips' }] : f.tP != null ? [{ t: f.tP, y: RC(f.tP), color: P.mark }] : [];
    return [
      { canvas: 'g-s', title: 'Reactions–time', unit: 'N', tMax: f.tMax, t, series: [{ label: 'at C', tag: T`R_C`, fn: RC, color: P.ink }, { label: 'at D', tag: T`R_D`, fn: RD, color: P.second }], points: pts },
      { canvas: 'g-v', title: f.person ? 'The person, from A–time' : 'Nothing moves', unit: 'm', tMax: f.tMax, t, series: [{ label: 'from A', tag: T`x`, fn: f.pos, color: P.disp, dash: [6, 4] }] },
      { canvas: 'g-a', title: 'Moment of the weights about C–time', unit: 'N m', tMax: f.tMax, t, series: [{ label: 'about C', tag: T`M`, fn: mC, color: P.ink }] },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    const f = s.f;
    return {
      eyebrow: f.tilt ? 'On the point of tilting' : f.tTip != null ? 'Walked until it tipped' : 'In equilibrium',
      title: f.find ? `${{ p: 'The person stands', w: 'The particle weighs', b: 'The particle is', c: 'C is', d: 'D is', L: 'The plank is', W: 'The plank weighs', G: 'The centre of mass is' }[f.find]} ${sf(f.X)} ${['w', 'W'].includes(f.find) ? 'N' : 'm'}${['p', 'b', 'c', 'd', 'G'].includes(f.find) ? ' from A' : f.find === 'L' ? ' long' : ''}.` : `The supports push up with ${sf(s.RC)} N and ${sf(s.RD)} N.`,
      body: s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
