// kits/pulley.js — two particles joined over a fixed smooth pulley, wired for
// the app. Each hangs, or lies on a table or a face of a wedge, smooth or
// rough. The engine is js/core/pulley.js (Newton's second law for each along
// its own line, one tension, one acceleration; then the one left alone when the
// other meets the floor); the stage js/render/pulley.js. See design/components.md.

import { solvePulley, pulleyWorking } from '../core/pulley.js';
import * as stage from '../render/pulley.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = false) => ({ key, col, label, placeholder: '—', hint, optional });
const p2 = (x) => (Math.abs(x) >= 0.1 || x === 0 ? num(x, 2) : num(Number(x.toPrecision(3)), 6, { trim: true }));
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export const pulley = {
  id: 'pulley',
  verb: 'Release',
  flat: true,   // its own stage, side on; not the generic 3D place (js/render/stage3.js)
  voice: {
    h: 'Over a pulley',
    sub: 'Two particles joined by a light inextensible string over a fixed smooth pulley — each hanging, on a table or on a face of a wedge — released from rest. Give the masses and where each one is; if the one that falls meets the floor, how far it falls or how long it takes.',
  },
  fields: [
    fld('mA', 'A', 'Mass of A (kg)', ''),
    fld('alphaA', 'A', 'A’s plane, its angle (°)', 'Blank: A hangs. 0: a table.', true),
    fld('mB', 'B', 'Mass of B (kg)', ''),
    fld('alphaB', 'B', 'B’s plane, its angle (°)', 'Blank: B hangs. 0: a table.', true),
    fld('mu', 'S', 'Coefficient of friction', 'Blank: smooth.', true),
    fld('h', 'S', 'How far the falling one goes before it meets the floor (m)', 'Blank: it never meets the floor.', true),
    fld('tFloor', 'S', 'Or how long it takes to reach the floor (s)', 'Then the distance is found.', true),
    fld('s', 'S', 'A distance each has moved, for the speed then (m)', '', true),
    fld('hUp', 'S', 'The rising one’s height above the floor at the start (m)', 'For its greatest height.', true),
  ],
  cols: { A: 'Particle A', B: 'Particle B', S: 'The rest' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid'], extras: ['energy'], bounce: true },

  resolveAxis: 'along',
  resolveFrom: 'where it started',
  resolveWords: { pos: 'towards the pulley', neg: 'away from the pulley', plus: 'Towards the pulley', line: 'along its own line' },
  read(v) { return { mA: v.mA, mB: v.mB, alphaA: v.alphaA, alphaB: v.alphaB, mu: v.mu, h: v.h, tFloor: v.tFloor, s: v.s, hUp: v.hUp, g: v.g }; },
  solve: solvePulley,
  working: (solved) => pulleyWorking(solved),
  render: stage.render,

  hud(f, t) {
    const who = f.up || 'A';
    return {
      left: [
        { k: `${who} towards the pulley`, v: num(f.pos(t), 2), unit: 'm', hue: 'disp' },
        { k: `${who}’s velocity`, v: num(f.vel(t), 2), unit: 'm s⁻¹', hue: 'vel' },
        { k: 'Acceleration', v: p2(f.acc(t)), unit: 'm s⁻²', hue: 'acc' },
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }, { k: 'Tension', v: f.T == null ? '—' : num(f.taut(t) || !f.moves ? f.T : 0, 2), unit: f.T == null ? '' : 'N' }],
    };
  },

  /* The one that rises, along its own line towards the pulley: the acceleration changes when the other meets the floor. */
  graphs(f, t, P) {
    const who = f.up || 'A', cut = f.t1 != null ? [f.t1] : [], dash = f[who].alpha === 0 ? [6, 4] : null;
    const pts = f.t1 != null ? [{ t: f.t1, y: f.pos(f.t1), color: P.mark, label: 'floor' }] : [];
    return [
      { canvas: 'g-s', title: 'Displacement–time', unit: 'm', tMax: f.tMax, t, series: [{ label: `${who}, towards the pulley`, tag: T`s`, fn: f.pos, color: P.disp, dash }], points: pts },
      { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t, series: [{ label: `${who}’s velocity`, tag: T`v`, fn: f.vel, color: P.vel, dash }], points: f.t1 != null ? [{ t: f.t1, y: f.vel(f.t1), color: P.mark }] : [] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t, series: [{ label: 'acceleration', tag: T`a`, fn: f.acc, color: P.acc, dash, breaks: cut }] },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    const f = s.f;
    return {
      eyebrow: f.moves ? (f.t1 != null ? 'To the floor, then alone' : 'Released together') : 'Held',
      title: f.moves ? `They move at ${sf(s.a)} m s⁻² with a tension of ${sf(s.T)} N.` : 'Friction holds them: neither moves.',
      body: s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
