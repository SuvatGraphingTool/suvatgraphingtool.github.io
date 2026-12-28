// kits/varforce.js — a particle pushed along a line by a force that changes
// with its displacement, wired for the app: v dv/dx = F ⁄ m integrated exactly.
// The engine is js/core/varforce.js, the stage js/render/varforce.js. See
// design/components.md.

import { solveVarforce, varforceWorking } from '../core/varforce.js';
import * as stage from '../render/varforce.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const p2 = (x) => (Math.abs(x) >= 0.1 || x === 0 ? num(x, 2) : num(Number(x.toPrecision(3)), 6, { trim: true }));
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export const varforce = {
  id: 'varforce',
  verb: 'Push',
  flat: true,
  voice: {
    h: 'A force that changes with distance',
    sub: 'A particle moves along a line (level, or down a smooth slope) under a force that depends on its displacement x from O: c₀ + c₁x + c₂x² + B e^(−kx). A resistance is a negative term. Give one speed you know.',
  },
  fields: [
    fld('m', 'P', 'Its mass (kg)', '', false),
    fld('alpha', 'P', 'The slope’s angle (°)', 'Blank: level. Its weight’s part down the slope is added.'),
    fld('c0', 'F', 'The force: the constant (N)', 'The way it moves is positive; a resistance is negative.'),
    fld('c1', 'F', 'The coefficient of x', ''),
    fld('c2', 'F', 'The coefficient of x²', ''),
    fld('B', 'F', 'B, in B e^(−kx)', ''),
    fld('kk', 'F', 'k, in B e^(−kx)', 'Blank: 1.'),
    fld('u0', 'K', 'Its speed at O (m s⁻¹)', 'Blank: from rest.'),
    fld('xc', 'K', 'Or its speed is known at x = (m)', ''),
    fld('vc', 'K', 'that speed (m s⁻¹)', ''),
    fld('vmax', 'K', 'Or its greatest speed (m s⁻¹)', ''),
    fld('xAsk', 'K', 'The speed is asked at x = (m)', ''),
  ],
  cols: { P: 'The particle', F: 'The force F(x)', K: 'One speed' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid'], extras: ['energy'], bounce: true },
  resolveAxis: 'along',
  resolveFrom: 'O',
  resolveWords: { pos: 'the way it moves', neg: 'back', plus: 'The way it moves', line: 'along the line' },
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; o.g = v.g; return o; },
  solve: solveVarforce,
  working: (solved) => varforceWorking(solved),
  render: stage.render,
  hud(f, t) {
    return {
      left: [{ k: 'Displacement from O', v: num(f.pos(t), 3), unit: 'm', hue: 'disp' }, { k: 'Velocity', v: num(f.vel(t), 2), unit: 'm s⁻¹', hue: 'vel' }, { k: 'Acceleration', v: p2(f.acc(t)), unit: 'm s⁻²', hue: 'acc' }],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }, { k: 'Force', v: num(f.force(f.pos(t)), 2), unit: 'N' }],
    };
  },
  graphs(f, t, P) {
    const dash = f.alpha ? null : [6, 4];
    return [
      { canvas: 'g-s', title: 'Displacement–time', unit: 'm', tMax: f.tMax, t, series: [{ label: 'from O', tag: T`x`, fn: f.pos, color: P.disp, dash }] },
      { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t, series: [{ label: 'velocity', tag: T`v`, fn: f.vel, color: P.vel, dash }] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t, series: [{ label: 'acceleration', tag: T`a`, fn: f.acc, color: P.acc, dash }] },
    ];
  },
  thumb: () => stage.thumb(),
  ending(s) { return { eyebrow: 'A variable force', title: s.vAsk != null ? `${sf(s.vAsk)} m s⁻¹ where the paper asks.` : s.vmax != null ? `Fastest at ${sf(s.vmax)} m s⁻¹.` : `It starts at ${sf(s.v0)} m s⁻¹.`, body: s.notes.map((x) => `<p>${x}</p>`).join(''), real: true }; },
};
