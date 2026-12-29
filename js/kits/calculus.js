// kits/calculus.js — variable acceleration: a particle on a straight line whose
// displacement, velocity or acceleration is a polynomial in t, wired for the
// app. The engine is js/core/calculus.js (differentiate, integrate with a
// constant, when at rest, the least or greatest velocity, how far it travels),
// the stage js/render/calculus.js. See design/components.md.

import { solveCalculus, calculusWorking } from '../core/calculus.js';
import * as stage from '../render/calculus.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const p2 = (x) => (Math.abs(x) >= 0.1 || x === 0 ? num(x, 2) : num(Number(x.toPrecision(3)), 6, { trim: true }));
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export const calculus = {
  id: 'calculus',
  verb: 'Run',
  flat: true,   // its own stage, side on (js/render/stage3.js)
  voice: {
    h: 'Variable acceleration',
    sub: 'A particle moves on a straight line, and its displacement, velocity or acceleration is a polynomial in t. Choose which, give its coefficients — or leave some blank and give values at chosen times to find them — and where it is at one moment.',
  },
  fields: [
    { key: 'kind', col: 'G', label: 'The paper gives', type: 'choice', options: [{ v: 's', label: 'the displacement s' }, { v: 'v', label: 'the velocity v' }, { v: 'a', label: 'the acceleration a' }] },
    fld('c0', 'G', 'The number on its own', 'With conditions below, a blank box is unknown; type 0 for a power not there.'),
    fld('c1', 'G', 'The coefficient of t', ''),
    fld('c2', 'G', 'The coefficient of t²', ''),
    fld('c3', 'G', 'The coefficient of t³', ''),
    fld('c4', 'G', 'The coefficient of t⁴', ''),
    fld('k1t', 'K', 'Its value is known at t = (s)', 'To find an unknown coefficient.'),
    fld('k1v', 'K', 'its value then', ''),
    fld('k2t', 'K', 'And at t = (s)', ''),
    fld('k2v', 'K', 'its value then', ''),
    fld('s0t', 'K', 'It is at a known place at t = (s)', 'Blank: at O when t = 0.'),
    fld('s0', 'K', 'its displacement from O then (m)', ''),
    fld('v0t', 'K', 'Its velocity is known at t = (s)', 'Needed when the acceleration is given.'),
    fld('v0', 'K', 'that velocity (m s⁻¹)', ''),
    fld('tAsk', 'K', 'A time the paper asks about (s)', ''),
    fld('tEnd', 'K', 'Show the motion until t = (s)', 'Blank: long enough to show what matters.'),
  ],
  cols: { G: 'The polynomial', K: 'What else the paper says' },
  rows: [],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid'], extras: ['energy'], bounce: true },

  resolveAxis: 'along',
  resolveFrom: 'O',
  resolveWords: { pos: 'away from O, the positive way', neg: 'back the other way', plus: 'The positive way', line: 'along the line' },
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; return o; },
  solve: solveCalculus,
  working: (solved) => calculusWorking(solved),
  render: stage.render,

  hud(f, t) {
    return {
      left: [
        { k: 'Displacement from O', v: num(f.pos(t), 2), unit: 'm', hue: 'disp' },
        { k: 'Velocity', v: num(f.vel(t), 2), unit: 'm s⁻¹', hue: 'vel' },
        { k: 'Acceleration', v: p2(f.acc(t)), unit: 'm s⁻²', hue: 'acc' },
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }],
    };
  },

  /* s, v and a against t: each a polynomial; the instants at rest ringed on v. */
  graphs(f, t, P) {
    const rest = f.rest.map((r) => ({ t: r, y: 0, color: P.mark }));
    const turn = f.turning.map((x) => ({ t: x.t, y: x.v, color: P.mark }));
    return [
      { canvas: 'g-s', title: 'Displacement–time', unit: 'm', tMax: f.tMax, t, series: [{ label: 'from O', tag: T`s`, fn: f.pos, color: P.disp, dash: [6, 4] }], points: f.rest.map((r) => ({ t: r, y: f.pos(r), color: P.mark })) },
      { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t, series: [{ label: 'velocity', tag: T`v`, fn: f.vel, color: P.vel, dash: [6, 4] }], points: [...rest, ...turn] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t, series: [{ label: 'acceleration', tag: T`a`, fn: f.acc, color: P.acc, dash: [6, 4] }] },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    return {
      eyebrow: 'Variable acceleration',
      title: `${s.rest.length ? `At rest when t = ${s.rest.map((x) => sf(x)).join(' and ')} s` : 'Never at rest'}${s.distAsked ? `; ${sf(s.dist)} m travelled` : ''}.`,
      body: s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
