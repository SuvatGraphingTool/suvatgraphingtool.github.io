// kits/com.js — the centre of mass of a body made of standard pieces on one
// axis, wired for the app. The engine is js/core/com.js (Σ W x ⁄ Σ W, a piece cut
// away negative; or one piece's weight from the centre of the whole), the stage
// js/render/com.js. See design/components.md.

import { solveCom, comWorking } from '../core/com.js';
import * as stage from '../render/com.js';
import { num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });
const SHAPE = [{ v: 'hemisphere', label: 'solid hemisphere' }, { v: 'cone', label: 'solid cone' }, { v: 'cylinder', label: 'solid cylinder' }, { v: 'semicircle', label: 'semicircular lamina' }, { v: 'rectangle', label: 'rectangular lamina' }, { v: 'particle', label: 'particle' }];
const piece = (n) => [
  { key: `p${n}shape`, col: `P${n}`, label: 'Shape', type: 'choice', optional: n > 1, options: SHAPE },
  fld(`p${n}r`, `P${n}`, 'Radius, or half-width (m)', ''),
  fld(`p${n}h`, `P${n}`, 'Height (m)', 'A cone, a cylinder, a rectangle; a particle’s distance from O.'),
  { key: `p${n}side`, col: `P${n}`, label: 'Side of O', type: 'choice', optional: true, options: [{ v: 'up', label: 'up' }, { v: 'down', label: 'down' }] },
  { key: `p${n}op`, col: `P${n}`, label: 'Added or cut away', type: 'choice', optional: true, options: [{ v: 'add', label: 'added' }, { v: 'remove', label: 'cut away' }] },
  fld(`p${n}W`, `P${n}`, 'Its own weight (N)', 'Blank: of the one material. −1: the weight to find.'),
];

export const com = {
  id: 'com',
  verb: 'Balance',
  flat: true,
  voice: {
    h: 'Centre of mass',
    sub: 'A body made of up to three standard pieces on one axis — hemispheres, cones, cylinders, laminae, particles — each added or cut away, with its flat face at O. Find the centre of mass of the whole, or the weight of one piece from it.',
  },
  fields: [...piece(1), ...piece(2), ...piece(3),
    fld('Wuni', 'G', 'The weight of the one-material part (N)', 'As it stands, after anything cut away.'),
    { key: 'find', col: 'G', label: 'Find', type: 'choice', optional: true, options: [{ v: 'X', label: 'the centre of mass' }, { v: 'W', label: 'a piece’s weight' }] },
    fld('X', 'G', 'The centre of the whole from O (m)', 'Up positive; to find a weight.'),
  ],
  cols: { P1: 'Piece 1', P2: 'Piece 2', P3: 'Piece 3', G: 'The whole' },
  rows: [],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid', 'velocity'], extras: ['energy'], bounce: true },
  resolveAxis: 'vertical',
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; return o; },
  solve: solveCom,
  working: (solved) => comWorking(solved),
  render: stage.render,
  hud(f) { return { left: [{ k: 'Centre of mass from O', v: num(f.X, 3), unit: 'm', hue: 'disp' }], right: f.Wfound != null ? [{ k: 'Weight found', v: num(f.Wfound, 2), unit: 'N' }] : [] }; },
  graphs(f, t, P) {
    return [
      { canvas: 'g-s', title: 'Centre of mass from O', unit: 'm', tMax: f.tMax, t, series: [{ label: 'G', tag: 'G', fn: () => f.X, color: P.disp }] },
      { canvas: 'g-v', title: 'Nothing moves', unit: 'm s⁻¹', tMax: f.tMax, t, series: [{ label: 'velocity', tag: 'v', fn: () => 0, color: P.vel }] },
      { canvas: 'g-a', title: 'Nothing moves', unit: 'm s⁻²', tMax: f.tMax, t, series: [{ label: 'acceleration', tag: 'a', fn: () => 0, color: P.acc }] },
    ];
  },
  thumb: () => stage.thumb(),
  ending(s) { return { eyebrow: 'Centre of mass', title: s.W != null ? `The piece weighs ${sf(s.W)} N.` : `G is ${sf(s.absX)} m from O.`, body: s.notes.map((x) => `<p>${x}</p>`).join(''), real: true }; },
};
