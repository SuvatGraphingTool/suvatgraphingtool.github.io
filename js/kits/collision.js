// kits/collision.js — two particles colliding directly on a line, wired for the
// app: momentum conserved, one more fact (a speed after, coalescing, or the
// coefficient of restitution), the impulses, the kinetic energy lost, and a
// braking force afterwards. The engine is js/core/collision.js, the stage
// js/render/collision.js. See design/components.md.

import { solveCollision, collisionWorking } from '../core/collision.js';
import * as stage from '../render/collision.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const sf = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });

export const collision = {
  id: 'collision',
  verb: 'Collide',
  flat: true,   // its own stage, side on (js/render/stage3.js)
  voice: {
    h: 'A direct collision',
    sub: 'Two particles move along one line and collide. Give the masses, both velocities just before (the way A moves positive), and one more fact about after: a velocity, that they move off together, or the coefficient of restitution.',
  },
  fields: [
    fld('mA', 'A', 'Mass of A (kg)', 'Blank, with both velocities after: found.'),
    fld('uA', 'A', 'A’s velocity before (m s⁻¹)', 'Its way is positive.', false),
    fld('vA', 'A', 'A’s velocity after (m s⁻¹)', 'Negative if it bounces back.'),
    fld('mB', 'B', 'Mass of B (kg)', ''),
    fld('uB', 'B', 'B’s velocity before (m s⁻¹)', 'Negative if it moves towards A.', false),
    fld('vB', 'B', 'B’s velocity after (m s⁻¹)', ''),
    fld('e', 'C', 'Coefficient of restitution', 'Between 0 and 1.'),
    { key: 'coalesce', col: 'C', label: 'They move off together', type: 'choice', optional: true, options: [{ v: 'yes', label: 'yes' }] },
    fld('brake', 'C', 'Afterwards, a braking force (N)', 'On one of them, until it stops.'),
    { key: 'brakeOn', col: 'C', label: 'Braking', type: 'choice', optional: true, options: [{ v: 'A', label: 'A' }, { v: 'B', label: 'B' }] },
  ],
  cols: { A: 'Particle A', B: 'Particle B', C: 'The collision' },
  rows: [],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid'], extras: ['energy'], bounce: true },

  resolveAxis: 'along',
  resolveFrom: 'the point of collision',
  resolveWords: { pos: 'the way A moved at first', neg: 'back the other way', plus: 'The way A moved at first', line: 'along the line' },
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; return o; },
  solve: solveCollision,
  working: (solved) => collisionWorking(solved),
  render: stage.render,

  hud(f, t) {
    return {
      left: [
        { k: 'A’s velocity', v: num(f.velA(t), 2), unit: 'm s⁻¹', hue: 'vel' },
        { k: 'B’s velocity', v: num(f.velB(t), 2), unit: 'm s⁻¹', hue: 'vel' },
        { k: 'Total momentum', v: num(f.mA * f.velA(t) + f.mB * f.velB(t), 2), unit: 'kg m s⁻¹' },
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }],
    };
  },

  /* Both along the line: positions, velocities (a jump at the collision), accelerations (only while braked). */
  graphs(f, t, P) {
    const pt = [{ t: f.tc, y: 0, color: P.mark, label: 'collision' }];
    return [
      { canvas: 'g-s', title: 'Displacement–time', unit: 'm', tMax: f.tMax, t, series: [{ label: 'A', tag: T`s_A`, fn: f.xA, color: P.disp, dash: [6, 4] }, { label: 'B', tag: T`s_B`, fn: f.xB, color: P.second, dash: [6, 4] }], points: pt },
      { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t, series: [{ label: 'A', tag: T`v_A`, fn: f.velA, color: P.vel, dash: [6, 4], breaks: [f.tc] }, { label: 'B', tag: T`v_B`, fn: f.velB, color: P.second, dash: [6, 4], breaks: [f.tc] }] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t, series: [{ label: 'A', tag: T`a_A`, fn: f.accA, color: P.acc, dash: [6, 4] }, { label: 'B', tag: T`a_B`, fn: f.accB, color: P.second, dash: [6, 4] }] },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    return {
      eyebrow: s.f.coalesce ? 'They coalesce' : `e = ${sf(s.e)}`,
      title: s.f.coalesce ? `They move off together at ${sf(s.vA)} m s⁻¹.` : `A leaves at ${sf(s.vA)} m s⁻¹, B at ${sf(s.vB)} m s⁻¹.`,
      body: s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
