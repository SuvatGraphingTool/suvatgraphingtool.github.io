// kits/circular.js — circular motion: a conical pendulum on an inextensible or
// an elastic string, wired for the app. The engine is js/core/circular.js
// (T cos θ = mg, T sin θ = m ω² r), the stage js/render/circular.js. See
// design/components.md.

import { solveCircular, circularWorking } from '../core/circular.js';
import * as stage from '../render/circular.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export const circular = {
  id: 'circular',
  verb: 'Swing',
  flat: true,   // its own stage (js/render/stage3.js)
  voice: {
    h: 'Round a horizontal circle',
    sub: 'A particle on a string from a fixed point A goes round a horizontal circle below it: a conical pendulum. Give its mass, the length AP, and one thing about the motion — or, for an elastic string, its natural length and modulus.',
  },
  fields: [
    fld('m', 'P', 'Its mass (kg)', '', false),
    fld('L', 'P', 'The length AP (m)', 'As it is while it goes round.', false),
    fld('theta', 'M', 'The string’s angle from straight down (°)', 'Give one of these.'),
    fld('omega', 'M', 'Or the angular speed (rad s⁻¹)', ''),
    fld('v', 'M', 'Or its speed (m s⁻¹)', ''),
    fld('T', 'M', 'Or the tension (N)', ''),
    fld('r', 'M', 'Or the circle’s radius (m)', ''),
    fld('h', 'M', 'Or how far the circle is below A (m)', ''),
    fld('l0', 'S', 'An elastic string: its natural length (m)', 'Then nothing about the motion.'),
    fld('lam', 'S', 'and its modulus λ (N)', ''),
  ],
  cols: { P: 'The particle', M: 'The motion', S: 'An elastic string' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid'], extras: ['energy'], bounce: true },

  resolveAxis: 'along',
  resolveFrom: 'where it starts',
  resolveWords: { pos: 'round the circle', neg: 'back round', plus: 'Round the circle', line: 'round the circle' },
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; o.g = v.g; return o; },
  solve: solveCircular,
  working: (solved) => circularWorking(solved),
  render: stage.render,

  hud(f, t) {
    return {
      left: [
        { k: 'Angle turned', v: num((f.phi(t) * 180) / Math.PI, 0), unit: '°', hue: 'disp' },
        { k: 'Speed', v: num(f.v, 2), unit: 'm s⁻¹', hue: 'vel' },
        { k: 'Acceleration to the centre', v: num(f.omega ** 2 * f.r, 2), unit: 'm s⁻²', hue: 'acc' },
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }, { k: 'Tension', v: num(f.T, 2), unit: 'N' }],
    };
  },

  graphs(f, t, P) {
    return [
      { canvas: 'g-s', title: 'Angle turned–time', unit: 'rad', tMax: f.tMax, t, series: [{ label: 'angle', tag: T`theta`, fn: f.phi, color: P.disp, dash: [6, 4] }], points: [{ t: f.period, y: 2 * Math.PI, color: P.mark, label: 'once round' }].filter((p) => p.t <= f.tMax) },
      { canvas: 'g-v', title: 'Speed–time', unit: 'm s⁻¹', tMax: f.tMax, t, series: [{ label: 'speed', tag: T`v`, fn: () => f.v, color: P.vel, dash: [6, 4] }] },
      { canvas: 'g-a', title: 'Acceleration towards the centre–time', unit: 'm s⁻²', tMax: f.tMax, t, series: [{ label: 'towards the centre', tag: T`a`, fn: () => f.omega ** 2 * f.r, color: P.acc, dash: [6, 4] }] },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    return { eyebrow: 'A conical pendulum', title: `${sf(s.omega)} rad s⁻¹ at ${sf(s.theta)}° to the vertical.`, body: s.notes.map((x) => `<p>${x}</p>`).join(''), real: true };
  },
};
