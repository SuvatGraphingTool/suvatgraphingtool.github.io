// kits/vcircle.js — a particle round a vertical circle on a string, a rod or a
// wire, inside a smooth sphere or cylinder, or over the top of a smooth sphere,
// wired for the app: energy for the speed, Newton's second law towards the
// centre for the force, where it leaves the circle and the flight after. The
// engine is js/core/vcircle.js, the stage js/render/vcircle.js. See
// design/components.md.

import { solveVcircle, vcircleWorking } from '../core/vcircle.js';
import * as stage from '../render/vcircle.js';
import { M, T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const p2 = (x) => (Math.abs(x) >= 0.1 || x === 0 ? num(x, 2) : num(Number(x.toPrecision(3)), 6, { trim: true }));
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export const vcircle = {
  id: 'vcircle',
  verb: 'Swing',
  flat: true,   // its own stage (js/render/vcircle.js)
  voice: {
    h: 'Round a vertical circle',
    sub: 'A particle on a string, a rod or a smooth wire, inside a smooth sphere or cylinder, or over the top of a smooth sphere. Energy gives its speed anywhere; the force towards the centre gives the tension or reaction — and where it goes slack, leaves the surface, or goes right round.',
  },
  fields: [
    { key: 'hold', col: 'C', label: 'It is', type: 'choice', optional: true, default: 'string', full: true, options: [{ v: 'string', label: 'on a string' }, { v: 'rod', label: 'on a light rod' }, { v: 'bead', label: 'a bead on a wire' }, { v: 'inside', label: 'inside a smooth sphere' }, { v: 'outside', label: 'on top of a smooth sphere' }] },
    fld('a', 'C', 'The radius a (m)', 'The string’s length, or the sphere’s radius.', false),
    fld('m', 'C', 'Its mass (kg)', 'Blank: forces come out as multiples of m g.'),
    { key: 'ground', col: 'C', label: 'The sphere', type: 'choice', optional: true, options: [{ v: 'sphere', label: 'rests on the floor' }, { v: 'hemisphere', label: 'is a hemisphere, flat face down' }] },
    fld('th0', 'S', 'Where it starts: its angle (°)', "From the vertical chosen in 'Angles measured from'."),
    { key: 'from', col: 'S', label: 'Angles measured from the vertical', type: 'choice', optional: true, options: [{ v: 'down', label: 'downwards' }, { v: 'up', label: 'upwards' }] },
    { key: 'dir', col: 'S', label: 'Moving', type: 'choice', optional: true, options: [{ v: 'up', label: 'up the circle' }, { v: 'down', label: 'down the circle' }] },
    fld('u0', 'S', 'Its speed then (m s⁻¹)', 'Blank: from rest.'),
    fld('uk', 'S', 'Or its speed as √(k a g): k', 'For a paper that gives it in a and g.'),
    fld('thAsk', 'Q', 'The speed and force at the angle (°)', 'From the same vertical.'),
    fld('Tq', 'Q', 'Or where the tension or reaction is (N)', ''),
    fld('Tqmg', 'Q', 'Or where it is this many times m g', ''),
    { key: 'release', col: 'Q', label: 'There', type: 'choice', optional: true, options: [{ v: 'stay', label: 'it carries on' }, { v: 'cut', label: 'it comes off' }] },
  ],
  cols: { C: 'The circle', S: 'The start', Q: 'Asked' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid'], extras: ['energy'], bounce: true },

  resolveAxis: 'up',
  resolveFrom: 'the lowest point',
  resolveWords: { pos: 'upwards', neg: 'downwards', plus: 'Up', line: 'vertical' },
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; o.release = v.release === 'cut'; o.g = v.g; return o; },
  solve: solveVcircle,
  working: (solved) => vcircleWorking(solved),
  render: stage.render,

  hud(f, t) {
    const free = f.tLeave != null && t > f.tLeave, F = f.forceAt(t);
    const name = f.hold === 'string' || f.hold === 'rod' ? 'Tension' : 'Reaction';
    return {
      left: [
        { k: f.ground === 'hemisphere' ? 'Height above the floor' : 'Height above the lowest point', v: num(Math.abs(f.pos(t)) < 5e-4 ? 0 : f.pos(t), 2), unit: 'm', hue: 'disp' },
        { k: 'Speed', v: num(f.speed(t), 2), unit: 'm s⁻¹', hue: 'vel' },
        { k: free ? 'Acceleration (free)' : 'Acceleration', v: p2(f.acc(t)), unit: 'm s⁻²', hue: 'acc' },
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }, free ? { k: name, v: f.released ? 'none' : 'none: off the circle', unit: '' } : f.m ? { k: name, v: num(F * f.m, 2), unit: 'N' } : { k: name, v: num(F / f.g, 2), unit: `× ${M`m g`}` }],
    };
  },

  graphs(f, t, P) {
    const Fn = (tt) => (f.m ? f.forceAt(tt) * f.m : f.forceAt(tt) / f.g);
    const pts = f.tLeave != null ? [{ t: f.tLeave, y: Fn(f.tLeave), color: P.mark, label: f.released ? 'comes off' : f.outside ? 'leaves' : f.hold === 'string' ? 'slack' : 'leaves' }] : [];
    return [
      { canvas: 'g-s', title: f.ground === 'hemisphere' ? 'Height above the floor–time' : 'Height above the lowest point–time', unit: 'm', tMax: f.tMax, t, series: [{ label: 'height', tag: T`h`, fn: f.pos, color: P.disp }] },
      { canvas: 'g-v', title: 'Speed–time', unit: 'm s⁻¹', tMax: f.tMax, t, series: [{ label: 'speed', tag: T`v`, fn: f.speed, color: P.vel }] },
      { canvas: 'g-a', title: f.m ? (f.hold === 'string' || f.hold === 'rod' ? 'Tension–time' : 'Reaction–time') : 'Force ⁄ m g–time', unit: f.m ? 'N' : '', tMax: f.tMax, t, series: [{ label: 'force', tag: f.hold === 'string' || f.hold === 'rod' ? T`T` : T`R`, fn: Fn, color: P.ink }], points: pts },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    const title = s.fate === 'complete' ? 'It goes right round.' : s.fate === 'swing' ? 'It swings back: it never gets round.' : s.fate === 'release' ? (s.f.hold === 'string' ? 'Off the string, a projectile.' : 'Off the circle, a projectile.') : s.land != null ? `It leaves at ${T`cos theta = ${sf(s.cosLeave)}`} and lands ${sf(s.land)} m away.` : s.cosLeave != null ? `It leaves the circle at ${T`cos theta = ${sf(s.cosLeave)}`}.` : 'Balanced at the top.';
    return { eyebrow: 'A vertical circle', title, body: s.notes.map((x) => `<p>${x}</p>`).join(''), real: true };
  },
};
