// kits/elastic.js — a particle on a light elastic string fixed at O, hanging
// or on a smooth plane, wired for the app: Hooke's law, elastic energy, the
// greatest speed, the turning points, and simple harmonic motion while the
// string is taut. The engine is js/core/elastic.js, the stage
// js/render/elastic.js. See design/components.md.

import { solveElastic, elasticWorking } from '../core/elastic.js';
import * as stage from '../render/elastic.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const p2 = (x) => (Math.abs(x) >= 0.1 || x === 0 ? num(x, 2) : num(Number(x.toPrecision(3)), 6, { trim: true }));
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export const elastic = {
  id: 'elastic',
  verb: 'Let go',
  flat: true,   // its own stage (js/render/stage3.js)
  voice: {
    h: 'On an elastic string',
    sub: 'A particle on a light elastic string fixed at O, hanging below it or on a smooth plane. Give the string (its natural length and modulus) and how the particle starts: it goes to and fro, simple harmonic while the string is taut.',
  },
  fields: [
    fld('m', 'P', 'Its mass (kg)', '', false),
    fld('d0', 'P', 'Its distance from O at the start (m)', ''),
    fld('E0', 'P', 'Or the elastic energy then (J)', ''),
    fld('u0', 'P', 'Its speed at the start (m s⁻¹)', 'Blank: let go from rest.'),
    fld('K0', 'P', 'Or its kinetic energy then (J)', ''),
    { key: 'dir', col: 'P', label: 'Moving', type: 'choice', optional: true, options: [{ v: 'up', label: 'towards O' }, { v: 'down', label: 'away from O' }] },
    fld('l', 'S', 'Natural length (m)', '', false),
    fld('lam', 'S', 'Modulus of elasticity λ (N)', '', false),
    fld('alpha', 'S', 'The plane’s angle (°)', 'Blank: it hangs.'),
  ],
  cols: { P: 'The particle', S: 'The string' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid'], extras: ['energy'], bounce: true },

  resolveAxis: 'down',
  resolveFrom: 'O',
  resolveWords: { pos: 'away from O', neg: 'towards O', plus: 'Away from O', line: 'along the string' },
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; o.g = v.g; return o; },
  solve: solveElastic,
  working: (solved) => elasticWorking(solved),
  render: stage.render,

  hud(f, t) {
    return {
      left: [
        { k: 'Distance from O', v: num(f.dist(t), 3), unit: 'm', hue: 'disp' },
        { k: 'Velocity, away from O', v: num(f.vel(t), 2), unit: 'm s⁻¹', hue: 'vel' },
        { k: 'Acceleration', v: p2(f.acc(t)), unit: 'm s⁻²', hue: 'acc' },
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }, { k: 'Tension', v: num(f.tension(t), 2), unit: 'N' }],
    };
  },

  graphs(f, t, P) {
    const pts = f.tMaxSpeed != null ? [{ t: f.tMaxSpeed, y: f.vel(f.tMaxSpeed), color: P.mark, label: 'fastest' }] : [];
    const dash = f.alpha === 90 ? null : null;
    return [
      { canvas: 'g-s', title: 'Distance from O–time', unit: 'm', tMax: f.tMax, t, series: [{ label: 'from O', tag: T`d`, fn: f.dist, color: P.disp, dash }, { label: 'natural length', tag: T`l`, fn: () => f.l, color: P.muted }] },
      { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t, series: [{ label: 'away from O', tag: T`v`, fn: f.vel, color: P.vel, dash }], points: pts },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t, series: [{ label: 'acceleration', tag: T`a`, fn: f.acc, color: P.acc, dash }] },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    return {
      eyebrow: s.period != null ? 'Simple harmonic' : 'Taut, then slack',
      title: s.f.alpha === 0 ? `Fastest at ${sf(s.vmax)} m s⁻¹, at the string’s natural length.` : `Fastest at ${sf(s.vmax)} m s⁻¹, where the string balances the weight${s.f.alpha === 90 ? '' : '’s part'}.`,
      body: s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
