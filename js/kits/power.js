// kits/power.js — work, energy and power: a vehicle driven at a power against a
// resistance, on a level road or a hill, wired for the app. The engine is
// js/core/power.js (D = P ⁄ v and Newton's second law; the engine cut; the
// work–energy principle), the stage js/render/power.js. See design/components.md.

import { solvePower, powerWorking } from '../core/power.js';
import * as stage from '../render/power.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const p2 = (x) => (Math.abs(x) >= 0.1 || x === 0 ? num(x, 2) : num(Number(x.toPrecision(3)), 6, { trim: true }));
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export const power = {
  id: 'power',
  verb: 'Drive',
  flat: true,   // its own stage (js/render/stage3.js)
  voice: {
    h: 'Driven at a power',
    sub: 'A vehicle’s engine works at a rate P against a resistance, on a level road or a hill: the driving force is P ⁄ v. Give what you know, choose the one to find; or, over a stretch, use the work–energy principle for the work against the resistance.',
  },
  fields: [
    fld('m', 'V', 'Its mass (kg)', '', false),
    fld('PkW', 'V', 'The engine’s power (kW)', ''),
    fld('R', 'V', 'The resistance (N)', ''),
    fld('v', 'V', 'Its speed (m s⁻¹)', ''),
    fld('a', 'V', 'Its acceleration then (m s⁻²)', 'Blank: a steady speed.'),
    { key: 'find', col: 'V', label: 'Find', type: 'choice', optional: true, options: [{ v: 'P', label: 'the power' }, { v: 'v', label: 'the speed' }, { v: 'a', label: 'the acceleration' }, { v: 'R', label: 'the resistance' }] },
    fld('alpha', 'H', 'The hill’s angle (°)', 'Blank: a level road.'),
    fld('sinA', 'H', 'Or its sin α', ''),
    { key: 'dir', col: 'H', label: 'It goes', type: 'choice', optional: true, options: [{ v: 'up', label: 'up the hill' }, { v: 'down', label: 'down the hill' }] },
    { key: 'coast', col: 'H', label: 'Then the engine is cut', type: 'choice', optional: true, options: [{ v: 'yes', label: 'yes' }] },
    fld('eT', 'E', 'Over a stretch lasting (s)', 'For the work against the resistance.'),
    fld('eU', 'E', 'its speed at the start (m s⁻¹)', ''),
    fld('eV', 'E', 'its speed at the end (m s⁻¹)', ''),
    fld('eD', 'E', 'the distance (m)', ''),
  ],
  cols: { V: 'The vehicle', H: 'The road', E: 'Work and energy' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid'], extras: ['energy'], bounce: true },

  resolveAxis: 'along',
  resolveFrom: 'where it starts',
  resolveWords: { pos: 'along the road', neg: 'back', plus: 'Along the road', line: 'along the road' },
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; o.g = v.g; return o; },
  solve: solvePower,
  working: (solved) => powerWorking(solved),
  render: stage.render,
  lapse: (f) => (f.tMax > 14 ? f.tMax / 12 : 1),

  hud(f, t) {
    const cut = f.tCut != null && t >= f.tCut, v = f.vel(t);
    return {
      left: [
        { k: 'Distance', v: num(f.pos(t), 1), unit: 'm', hue: 'disp' },
        { k: 'Speed', v: num(v, 2), unit: 'm s⁻¹', hue: 'vel' },
        { k: 'Acceleration', v: p2(f.acc(t)), unit: 'm s⁻²', hue: 'acc' },
      ],
      right: [{ k: 'Time', v: num(t, 1), unit: 's' }, { k: 'Driving force', v: cut || !f.P || v < 0.05 ? '0' : num(f.P / v, 0), unit: 'N' }],
    };
  },

  graphs(f, t, P) {
    const cut = f.tCut != null ? [{ t: f.tCut, y: f.vel(f.tCut), color: P.mark, label: 'cut' }] : [];
    return [
      { canvas: 'g-s', title: 'Displacement–time', unit: 'm', tMax: f.tMax, t, series: [{ label: 'along the road', tag: T`s`, fn: f.pos, color: P.disp, dash: f.hill ? null : [6, 4] }] },
      { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t, series: [{ label: 'speed', tag: T`v`, fn: f.vel, color: P.vel, dash: f.hill ? null : [6, 4] }], points: cut },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t, series: [{ label: 'acceleration', tag: T`a`, fn: f.acc, color: P.acc, dash: f.hill ? null : [6, 4], breaks: f.tCut != null ? [f.tCut] : [] }] },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    return {
      eyebrow: s.WR != null ? 'Work and energy' : 'Power',
      title: s.WR != null ? `${sf(s.WR)} J of work against the resistance.` : s.coastS != null ? `With the engine cut it stops ${sf(s.coastS)} m on.` : s.find === 'a' ? (s.a >= 0 ? `An acceleration of ${sf(s.a)} m s⁻².` : `A deceleration of ${sf(-s.a)} m s⁻².`) : s.find === 'R' ? `A resistance of ${sf(s.R)} N.` : `${sf(s.PkW)} kW at ${sf(s.v)} m s⁻¹.`,
      body: s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
