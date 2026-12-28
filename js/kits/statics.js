// kits/statics.js — a particle in equilibrium, wired for the app: a weight on
// two strings, or a particle on a rough plane held at the point of moving. The
// engine is js/core/statics.js (resolve in two directions), the stage
// js/render/statics.js. See design/components.md.

import { solveStatics, staticsWorking } from '../core/statics.js';
import * as stage from '../render/statics.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const sf = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });
const yes = [{ v: 'yes', label: 'yes' }];

export const statics = {
  id: 'statics',
  verb: 'Hold',
  flat: true,   // its own stage, side on (js/render/stage3.js)
  voice: {
    h: 'Held in equilibrium',
    sub: 'A particle in equilibrium: a weight held by two strings, or a particle on a rough plane held by a force, on the point of moving. Resolve in two directions; two equations, two unknowns.',
  },
  fields: [
    { key: 'mode', col: 'A', label: 'What holds it', type: 'choice', options: [{ v: 'strings', label: 'two strings' }, { v: 'plane', label: 'a rough plane and a force' }] },
    fld('W', 'A', 'Its weight (N)', 'Or its mass below.'),
    fld('m', 'A', 'Or its mass (kg)', ''),
    fld('a1', 'S', 'The left string’s angle (°)', 'To the horizontal.'),
    fld('a2', 'S', 'The right string’s angle (°)', 'To the horizontal.'),
    { key: 'fromVertical', col: 'S', label: 'Angles measured from the vertical', type: 'choice', optional: true, options: yes },
    { key: 'pulleys', col: 'S', label: 'Each string runs over a pulley to a hanging weight', type: 'choice', optional: true, options: yes },
    fld('alpha', 'P', 'The plane’s angle (°)', ''),
    fld('tanA', 'P', 'Or its tan α', ''),
    fld('mu', 'P', 'Coefficient of friction', 'Leave empty to find it.'),
    fld('P', 'P', 'The force (N)', 'Leave empty to find it.'),
    fld('theta', 'P', 'The force’s angle above the plane (°)', 'Blank: along the plane, up it.'),
    { key: 'horiz', col: 'P', label: 'The force is horizontal', type: 'choice', optional: true, options: yes },
    { key: 'state', col: 'P', label: 'It is on the point of', type: 'choice', optional: true, options: [{ v: 'up', label: 'moving up' }, { v: 'down', label: 'sliding down' }] },
    { key: 'find', col: 'P', label: 'Find', type: 'choice', optional: true, options: [{ v: 'P', label: 'the force' }, { v: 'mu', label: 'the coefficient of friction' }] },
  ],
  cols: { A: 'The particle', S: 'Two strings', P: 'A rough plane' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid', 'velocity'], extras: ['energy'], bounce: true },

  resolveAxis: 'along',
  resolveFrom: 'where it rests',
  resolveWords: { pos: 'up the plane', neg: 'down the plane', plus: 'Up the plane', line: 'along the plane' },
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; o.g = v.g; return o; },
  solve: solveStatics,
  working: (solved) => staticsWorking(solved),
  render: stage.render,

  hud(f, t) {
    if (f.mode === 'strings') return { left: [{ k: f.pulleys ? 'Weight A' : 'Tension, left', v: num(f.T1, 2), unit: 'N' }, { k: f.pulleys ? 'Weight B' : 'Tension, right', v: num(f.T2, 2), unit: 'N' }], right: [] };
    return {
      left: [{ k: 'The force', v: num(f.Pt(t), 2), unit: 'N' }, { k: 'Normal reaction', v: num(f.Rt(t), 2), unit: 'N' }, { k: 'Friction, up the plane', v: num(f.Ft(t), 2), unit: 'N' }],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }],
    };
  },

  /* On a plane: the force as it is ramped, the friction it needs, and the most friction there is. */
  graphs(f, t, P) {
    if (f.mode === 'strings') return [
      { canvas: 'g-s', title: 'The two tensions', unit: 'N', tMax: f.tMax, t, series: [{ label: 'left', tag: T`${f.lab[0]}`, fn: () => f.T1, color: P.ink }, { label: 'right', tag: T`${f.lab[1]}`, fn: () => f.T2, color: P.second }] },
      { canvas: 'g-v', title: 'The weight', unit: 'N', tMax: f.tMax, t, series: [{ label: 'weight', tag: T`W`, fn: () => f.W, color: P.ink }] },
      { canvas: 'g-a', title: 'Nothing moves', unit: 'm s⁻²', tMax: f.tMax, t, series: [{ label: 'acceleration', tag: T`a`, fn: () => 0, color: P.acc }] },
    ];
    const lim = (x) => f.mu * f.Rt(x);
    return [
      { canvas: 'g-s', title: 'The force–time', unit: 'N', tMax: f.tMax, t, series: [{ label: 'the force', tag: T`P`, fn: f.Pt, color: P.ink }], points: [{ t: f.tMid, y: f.to, color: P.mark, label: 'limit' }] },
      { canvas: 'g-v', title: 'Friction up the plane, and its limits–time', unit: 'N', tMax: f.tMax, t, series: [{ label: 'needed', tag: T`F`, fn: f.Ft, color: P.ink }, { label: 'most up', tag: T`mu R`, fn: lim, color: P.mark, dash: [4, 4] }, { label: 'most down', tag: T`-mu R`, fn: (x) => -lim(x), color: P.mark, dash: [4, 4] }] },
      { canvas: 'g-a', title: 'Normal reaction–time', unit: 'N', tMax: f.tMax, t, series: [{ label: 'reaction', tag: T`R`, fn: f.Rt, color: P.ink }] },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    const f = s.f;
    return {
      eyebrow: f.mode === 'strings' ? 'Two strings' : `On the point of ${f.state === 'up' ? 'moving up' : 'sliding down'}`,
      title: f.mode === 'strings' ? `The tensions are ${sf(f.T1)} N and ${sf(f.T2)} N.` : f.find === 'P' ? `It takes a force of ${sf(f.P)} N.` : `The coefficient of friction is ${sf(f.mu)}.`,
      body: s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
