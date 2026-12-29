// kits/ladder.js — a rod at rest under forces that are not parallel, wired for
// the app: a ladder against a wall (smooth or rough) or on a rail, on rough
// ground; and a rod hinged to a wall, held by a string or a strut. The engine is
// js/core/ladder.js, the stage js/render/ladder.js. See design/components.md.

import { solveLadder, ladderWorking } from '../core/ladder.js';
import * as stage from '../render/ladder.js';
import { T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export const ladder = {
  id: 'ladder',
  verb: 'Climb',
  flat: true,   // its own stage (js/render/ladder.js)
  voice: {
    h: 'A ladder, or a rod hinged to a wall',
    sub: 'A ladder rests on rough ground against a wall (or on a rail); a rod is hinged to a wall and held by a string or a strut. Resolve twice and take moments: the friction it needs, the angle or the place it slips at, or the string’s force and the hinge’s.',
  },
  fields: [
    { key: 'setup', col: 'R', label: 'It is', type: 'choice', optional: true, default: 'ladder', full: true, options: [{ v: 'ladder', label: 'a ladder against a wall' }, { v: 'hinge', label: 'a rod hinged to a wall' }] },
    fld('L', 'R', 'Its length AB (m)', '', false),
    fld('m', 'R', 'Its mass (kg)', 'Or its weight, below.'),
    fld('W', 'R', 'Or its weight (N)', ''),
    fld('xG', 'R', 'Its centre of mass, from A (m)', 'Blank: uniform, at the middle.'),
    fld('mp', 'R', 'A person or load on it: mass (kg)', ''),
    fld('wp', 'R', 'or its weight (N)', ''),
    fld('xp', 'R', 'Where it is, from A (m)', 'Blank, to find how far up it can go.'),
    fld('theta', 'D', 'The ladder’s angle with the ground (°)', ''),
    fld('alpha', 'D', 'Or its angle with the wall (°)', ''),
    fld('tanT', 'D', 'Or tan of its angle with the ground', 'A fraction is fine: for tan θ = 4⁄3, type it as a fraction.'),
    { key: 'top', col: 'D', label: 'Its top rests', type: 'choice', optional: true, options: [{ v: 'wall', label: 'against a wall' }, { v: 'rail', label: 'on a smooth rail' }] },
    fld('AC', 'D', 'On a rail: AC, from the foot to the rail (m)', ''),
    fld('hRail', 'D', 'and the rail’s height (m)', 'Or the angle, above.'),
    fld('mu', 'D', 'Coefficient of friction at the ground', 'Blank, to find the least it needs.'),
    fld('muW', 'D', 'Coefficient of friction at the wall', 'Blank: a smooth wall.'),
    { key: 'find', col: 'D', label: 'Find', type: 'choice', optional: true, options: [{ v: 'mu', label: 'the least μ' }, { v: 'theta', label: 'the angle it slips at' }, { v: 'x', label: 'how far up it can go' }, { v: 'check', label: 'whether it stays' }] },
    fld('phi', 'H', 'The rod’s angle above the horizontal (°)', 'Blank: horizontal.'),
    fld('c', 'H', 'The string is fixed at D, this far from A (m)', 'Blank: at B.'),
    { key: 'hold', col: 'H', label: 'Held from D by', type: 'choice', optional: true, default: 'string', options: [{ v: 'string', label: 'a string (pulls)' }, { v: 'strut', label: 'a strut (pushes)' }] },
    fld('beta', 'H', 'Its angle with the rod (°)', 'A string above the rod, a strut below it.'),
    fld('hC', 'H', 'Or its wall point C, this high above A (m)', 'Below A (a strut): negative.'),
    fld('Tmax', 'H', 'The most it can take (N)', 'To find how far out the load can go.'),
  ],
  cols: { R: 'The rod', D: 'A ladder', H: 'A hinged rod' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid', 'velocity'], extras: ['energy'], bounce: true },

  resolveAxis: 'along',
  resolveFrom: 'A',
  resolveWords: { pos: 'up the rod, from A', neg: 'back towards A', plus: 'From A', line: 'along the rod' },
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; o.g = v.g; return o; },
  solve: solveLadder,
  working: (solved) => ladderWorking(solved),
  render: stage.render,

  hud(f, t) {
    const F = f.forcesAt(Math.min(t, f.t1));
    if (f.setup === 'hinge') return {
      left: [
        ...(f.wp > 0 ? [{ k: 'The load, from A', v: num(f.xAt(t), 2), unit: 'm', hue: 'disp' }] : []),
        { k: f.thrust ? 'Thrust in the strut' : 'Tension in the string', v: num(Math.abs(F.T), 1), unit: 'N' },
        { k: 'Hinge, horizontal', v: num(Math.abs(F.X), 1), unit: 'N' },
        { k: 'Hinge, vertical', v: num(F.Y, 1), unit: 'N' },
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }],
    };
    return {
      left: [
        ...(f.wp > 0 ? [{ k: 'The person, up from A', v: num(f.xAt(t), 2), unit: 'm', hue: 'disp' }] : []),
        { k: 'Friction at the ground', v: num(F.F, 1), unit: 'N' },
        { k: 'Normal reaction, ground', v: num(F.R, 1), unit: 'N' },
        f.top === 'rail' ? { k: 'The rail’s force', v: num(F.N, 1), unit: 'N' } : { k: 'The wall’s push', v: num(F.S, 1), unit: 'N' },
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }, { k: 'Now', v: f.stays === false && t > f.t1 ? 'slipping' : f.slips && t >= f.t1 - 1e-6 ? 'about to slip' : 'holding', unit: '' }],
    };
  },

  /* While the person climbs (the load slides out): where they are, and the forces the equilibrium needs at each instant. */
  graphs(f, t, P) {
    const Fo = (tt) => f.forcesAt(Math.min(tt, f.t1));
    const where = { canvas: 'g-s', title: f.setup === 'hinge' ? 'The load’s place–time' : 'How far up–time', unit: 'm', tMax: f.tMax, t, series: [{ label: 'from A', tag: T`x`, fn: f.xAt, color: P.disp }] };
    if (f.setup === 'hinge') return [where,
      { canvas: 'g-v', title: f.thrust ? 'Thrust–time' : 'Tension–time', unit: 'N', tMax: f.tMax, t, series: [{ label: f.thrust ? 'thrust' : 'tension', tag: f.thrust ? T`P` : T`T`, fn: (tt) => Math.abs(Fo(tt).T), color: P.ink }] },
      { canvas: 'g-a', title: 'The hinge’s force–time', unit: 'N', tMax: f.tMax, t, series: [{ label: 'horizontal', tag: T`X`, fn: (tt) => Math.abs(Fo(tt).X), color: P.ink, dash: [6, 4] }, { label: 'vertical', tag: T`Y`, fn: (tt) => Fo(tt).Y, color: P.ink }] }];
    const fs = [{ label: 'needed', tag: T`F`, fn: (tt) => Fo(tt).F, color: P.ink }];
    if (f.mu != null) fs.push({ label: 'most', tag: T`mu R`, fn: (tt) => f.mu * Fo(tt).R, color: P.mark });
    return [where,
      { canvas: 'g-v', title: 'Friction at the ground, and its limit', unit: 'N', tMax: f.tMax, t, series: fs },
      { canvas: 'g-a', title: 'The reactions–time', unit: 'N', tMax: f.tMax, t, series: [{ label: 'ground', tag: T`R`, fn: (tt) => Fo(tt).R, color: P.ink }, { label: f.top === 'rail' ? 'rail' : 'wall', tag: f.top === 'rail' ? T`N` : T`S`, fn: (tt) => (f.top === 'rail' ? Fo(tt).N : Fo(tt).S), color: P.ink, dash: [6, 4] }] }];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    const title = s.setup === 'hinge'
      ? (s.xmax != null ? (s.xmax >= s.f.L ? `The ${s.what} holds with the load at the end.` : `The load can go ${sf(s.xmax)} m out before the ${s.what} gives way.`) : `${s.thrust ? 'Thrust' : 'Tension'} ${sf(s.T)} N; the hinge pushes with ${sf(s.Rh)} N.`)
      : s.find === 'theta' ? `It is on the point of slipping at ${sf(s.theta)}° to the ground.`
      : s.find === 'x' ? (s.x >= s.f.L ? 'The person can climb right to the top.' : `The person can climb ${sf(s.x)} m before it slips.`)
      : s.stays === false ? (s.xSlip > 0 ? `It slips when the person is ${sf(s.xSlip)} m up.` : `It slips: it needs μ ≥ ${sf(s.muNeed)}.`) : s.stays ? `It stays: it needs only μ ≥ ${sf(s.muNeed)}.` : `On the point of slipping, μ = ${sf(s.muNeed)}.`;
    return { eyebrow: s.setup === 'hinge' ? 'A hinged rod' : 'A ladder', title, body: s.notes.map((x) => `<p>${x}</p>`).join(''), real: true };
  },
};
