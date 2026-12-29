// kits/resisted.js — a particle against a resistance that grows with its speed
// (kv, kv², or both), falling, thrown upwards, or on the level with or without a
// driving force, wired for the app: the variables separated and integrated, the
// terminal speed. The engine is js/core/resisted.js, the stage
// js/render/resisted.js. See design/components.md.

import { solveResisted, resistedWorking } from '../core/resisted.js';
import * as stage from '../render/resisted.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const p2 = (x) => (Math.abs(x) >= 0.1 || x === 0 ? num(x, 2) : num(Number(x.toPrecision(3)), 6, { trim: true }));
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export const resisted = {
  id: 'resisted',
  verb: 'Let go',
  flat: true,   // its own stage (js/render/resisted.js)
  voice: {
    h: 'Against a resistance kv',
    sub: 'A particle falls, is thrown upwards, or moves on the level against a resistance that grows with its speed — kv, kv², or both — with or without a driving force. Separate the variables: the speed at any time, the time and distance to any speed, the terminal speed.',
  },
  fields: [
    fld('m', 'P', 'Its mass (kg)', '', false),
    { key: 'setting', col: 'P', label: 'It', type: 'choice', optional: true, default: 'fall', options: [{ v: 'fall', label: 'falls' }, { v: 'up', label: 'is thrown up' }, { v: 'level', label: 'moves on the level' }] },
    fld('u0', 'P', 'Its speed at the start (m s⁻¹)', 'Blank: from rest.'),
    fld('alpha', 'P', 'Along a smooth slope at (°)', 'Blank: straight down or up.'),
    fld('h', 'P', 'The height it falls to the ground (m)', 'Blank: no ground in the question.'),
    fld('k1', 'R', 'The resistance: k in kv (N per m s⁻¹)', ''),
    fld('k2', 'R', 'and k in kv² (N per m² s⁻²)', 'Give one, or both.'),
    fld('D', 'R', 'A driving force forwards (N)', 'Blank: none.'),
    fld('tAsk', 'Q', 'The speed at the time (s)', ''),
    fld('vAsk', 'Q', 'The time and distance to the speed (m s⁻¹)', ''),
    fld('xAsk', 'Q', 'The speed after the distance (m)', ''),
    { key: 'landAt', col: 'Q', label: 'It lands', type: 'choice', optional: true, default: 'h', options: [{ v: 'h', label: 'after the height' }, { v: 'v', label: 'at that speed' }] },
  ],
  cols: { P: 'The particle', R: 'The resistance', Q: 'Asked' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid'], extras: ['energy'], bounce: true },

  resolveAxis: 'along',
  resolveFrom: 'where it starts',
  resolveWords: { pos: 'the way it starts moving', neg: 'back', plus: 'The way it starts moving', line: 'along the line' },
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; o.g = v.g; if (v.landAt === 'v' || v.landAtV) o.landAtV = true; return o; },
  solve: solveResisted,
  working: (solved) => resistedWorking(solved),
  render: stage.render,

  hud(f, t) {
    const up = f.setting === 'up', v = f.vel(t);
    return {
      left: [
        { k: up ? 'Height above the start' : 'Distance', v: num(f.pos(t), 2), unit: 'm', hue: 'disp' },
        { k: up ? (v >= 0 ? 'Speed, going up' : 'Speed, coming down') : 'Speed', v: num(Math.abs(v), 2), unit: 'm s⁻¹', hue: 'vel' },
        { k: 'Acceleration', v: p2(f.acc(t)), unit: 'm s⁻²', hue: 'acc' },
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }, { k: 'Resistance', v: num(f.res(t), 2), unit: 'N' }],
    };
  },

  graphs(f, t, P) {
    const dash = f.setting === 'level' || (f.alpha && f.alpha < 45) ? [6, 4] : null;
    const vs = [{ label: f.setting === 'up' ? 'velocity, up positive' : 'speed', tag: T`v`, fn: f.vel, color: P.vel, dash }];
    if (f.V != null) vs.push({ label: 'terminal speed', tag: T`V`, fn: () => f.V, color: P.mark });
    const pts = f.tAsk != null && f.tAsk <= f.tMax ? [{ t: f.tAsk, y: f.vel(f.tAsk), color: P.mark, label: 'asked' }] : f.tTop != null ? [{ t: f.tTop, y: 0, color: P.mark, label: 'top' }] : [];
    return [
      { canvas: 'g-s', title: f.setting === 'up' ? 'Height–time' : 'Distance–time', unit: 'm', tMax: f.tMax, t, series: [{ label: 'distance', tag: T`x`, fn: f.pos, color: P.disp, dash }] },
      { canvas: 'g-v', title: f.setting === 'up' ? 'Velocity–time' : 'Speed–time', unit: 'm s⁻¹', tMax: f.tMax, t, series: vs, points: pts },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t, series: [{ label: 'acceleration', tag: T`a`, fn: f.acc, color: P.acc, dash }] },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    const title = s.vAtT != null ? `${sf(Math.abs(s.vAtT))} m s⁻¹ when the paper asks.` : s.tAtV != null ? `${sf(s.tAtV)} s to reach that speed.` : s.H != null ? `Up ${sf(s.H)} m, back at ${sf(s.vBack)} m s⁻¹.` : s.V != null ? `It tends to ${sf(s.V)} m s⁻¹.` : s.xStop != null ? `It never quite stops — ${sf(s.xStop)} m at most.` : 'It slows for ever.';
    return { eyebrow: 'A resistance that grows with speed', title, body: s.notes.map((x) => `<p>${x}</p>`).join(''), real: true };
  },
};
