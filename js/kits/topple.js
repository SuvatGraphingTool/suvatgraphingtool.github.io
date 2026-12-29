// kits/topple.js — a block, a solid of revolution or any prism on one face, on a
// rough plane or a floor, wired for the app: does it slide or topple first, and
// at what angle or force? The engine is js/core/topple.js (with js/core/com.js
// for a body built of pieces), the stage js/render/topple.js. See
// design/components.md.

import { solveTopple, toppleWorking } from '../core/topple.js';
import * as stage from '../render/topple.js';
import { M, T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });
const SHAPE = [{ v: 'hemisphere', label: 'solid hemisphere' }, { v: 'cone', label: 'solid cone' }, { v: 'cylinder', label: 'solid cylinder' }];
const piece = (n) => [
  { key: `p${n}shape`, col: 'S', label: `Piece ${n}`, type: 'choice', optional: true, options: SHAPE },
  fld(`p${n}r`, 'S', `Piece ${n}: radius (m)`, ''),
  fld(`p${n}h`, 'S', `Piece ${n}: height (m)`, 'A cone or a cylinder.'),
  { key: `p${n}side`, col: 'S', label: `Piece ${n}: side of O`, type: 'choice', optional: true, options: [{ v: 'up', label: 'up' }, { v: 'down', label: 'down' }] },
  { key: `p${n}op`, col: 'S', label: `Piece ${n}`, type: 'choice', optional: true, options: [{ v: 'add', label: 'added' }, { v: 'remove', label: 'cut away' }] },
  fld(`p${n}rho`, 'S', `Piece ${n}: density, relative to the rest`, 'Blank: 1.'),
];
const corner = (n) => [fld(`x${n}`, 'X', `Corner ${n}: x (m)`, n === 1 ? 'Along the base.' : ''), fld(`y${n}`, 'X', `Corner ${n}: y (m)`, n === 1 ? 'Up from the base; the base is y = 0.' : '')];

export const topple = {
  id: 'topple',
  verb: 'Push',
  flat: true,   // its own stage (js/render/topple.js)
  voice: {
    h: 'Slide or topple?',
    sub: 'A body stands on one face on a rough plane (or a floor): a block, a solid built of pieces, or any prism given by its corners. Tilt the plane, or push it with a force: it stays, slides, or topples — the engine says which comes first, and at what angle or force.',
  },
  fields: [
    { key: 'body', col: 'B', label: 'The body', type: 'choice', optional: true, default: 'block', options: [{ v: 'block', label: 'a block' }, { v: 'solid', label: 'a solid of pieces' }, { v: 'prism', label: 'a prism, by its corners' }] },
    fld('w', 'B', 'A block: its width along the base (m)', ''),
    fld('h', 'B', 'and its height (m)', ''),
    fld('r', 'B', 'A solid: the radius of its base (m)', 'With its centre’s height, or its pieces below.'),
    fld('yG', 'B', 'Its centre of mass above the base (m)', 'If the paper gives it.'),
    fld('W', 'B', 'Its weight (N)', 'Blank: forces come out as multiples of W.'),
    fld('m', 'B', 'Or its mass (kg)', ''),
    ...piece(1), ...piece(2), ...piece(3),
    fld('baseAt', 'S', 'The face it stands on: its place on the axis from O (m)', 'Up positive, like the pieces.'),
    fld('baseR', 'S', 'and that face’s radius (m)', 'Blank: the widest piece.'),
    ...corner(1), ...corner(2), ...corner(3), ...corner(4), ...corner(5), ...corner(6),
    fld('alpha', 'F', 'The plane’s angle (°)', 'Blank or 0: a floor.'),
    fld('mu', 'F', 'Coefficient of friction μ', 'Blank: rough enough that it never slides.'),
    { key: 'find', col: 'F', label: 'Find', type: 'choice', optional: true, options: [{ v: 'tilt', label: 'the angle it goes at' }, { v: 'P', label: 'the force it goes at' }, { v: 'check', label: 'whether it stays' }] },
    fld('P', 'F', 'A force P (N)', 'Blank, to find it.'),
    fld('kP', 'F', 'Or P as a multiple of the weight', ''),
    fld('beta', 'F', 'Its direction: degrees above the horizontal, uphill (°)', '0: horizontal, towards the upper edge; 90: straight up.'),
    fld('Px', 'F', 'Where it acts: x along the base (m)', 'From the lower edge.'),
    fld('Py', 'F', 'and y, its height above the base (m)', ''),
  ],
  cols: { B: 'The body', S: 'A solid of pieces', X: 'A prism, by its corners', F: 'The plane and the force' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid', 'velocity'], extras: ['energy'], bounce: true },

  resolveAxis: 'along',
  resolveFrom: 'the lower edge',
  resolveWords: { pos: 'up the plane', neg: 'down the plane', plus: 'Up the plane', line: 'along the plane' },
  read(v) {
    const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; o.g = v.g;
    if (o.body === 'prism') { const pts = []; for (let n = 1; n <= 6; n++) if (typeof v[`x${n}`] === 'number' && typeof v[`y${n}`] === 'number') pts.push([v[`x${n}`], v[`y${n}`]]); o.pts = pts; }
    if (o.find == null && (typeof o.beta === 'number')) o.find = typeof o.P === 'number' || typeof o.kP === 'number' ? 'check' : 'P';
    return o;
  },
  solve: solveTopple,
  working: (solved) => toppleWorking(solved),
  render: stage.render,

  hud(f, t) {
    const c = f.ctrl(t), going = f.breaks && t > f.t1;
    const left = f.tilt
      ? [{ k: 'The plane’s angle', v: num(c, 1), unit: '°' }]
      : [{ k: 'The force', v: num(c, 2), unit: f.W == null ? `× ${M`W`}` : 'N' }];
    if (!f.tilt && f.force) { const R = f.force.R(c); left.push({ k: 'Normal reaction', v: num(R, 2), unit: f.W == null ? `× ${M`W`}` : 'N' }); }
    return { left, right: [{ k: 'Time', v: num(t, 2), unit: 's' }, { k: 'Now', v: going ? (f.kindGo === 'topple' ? 'toppling' : 'sliding') : 'standing', unit: '' }] };
  },

  /* While it stands: the control rising, the friction it needs against its limits, and where R acts against the base's two edges. */
  graphs(f, t, P) {
    const D2R = Math.PI / 180, Wn = f.Wn, tc = (tt) => Math.min(tt, f.t1);
    const R = (tt) => (f.tilt ? Wn * Math.cos(f.ctrl(tc(tt)) * D2R) : f.force.R(f.ctrl(tc(tt))));
    const Fr = (tt) => (f.tilt ? Wn * Math.sin(f.ctrl(tc(tt)) * D2R) : f.force.F(f.ctrl(tc(tt))));
    const sx = (tt) => { if (f.tilt) return f.xG - f.yG * Math.tan(f.ctrl(tc(tt)) * D2R); const v = f.force.s(f.ctrl(tc(tt))); return v ?? 0; };
    const fs = [{ label: 'needed', tag: T`F`, fn: Fr, color: P.ink }];
    if (f.mu != null) fs.push({ label: 'most up', tag: T`mu R`, fn: (tt) => f.mu * R(tt), color: P.mark }, { label: 'most down', tag: T`-mu R`, fn: (tt) => -f.mu * R(tt), color: P.mark });
    const u = f.W == null ? `× ${T`W`}` : 'N';
    return [
      f.tilt ? { canvas: 'g-s', title: 'The plane’s angle–time', unit: '°', tMax: f.tMax, t, series: [{ label: 'angle', tag: T`alpha`, fn: (tt) => f.ctrl(tt), color: P.ink }] }
        : { canvas: 'g-s', title: 'The force–time', unit: u, tMax: f.tMax, t, series: [{ label: 'the force', tag: T`P`, fn: (tt) => f.ctrl(tt), color: P.ink }] },
      { canvas: 'g-v', title: 'Friction up the plane, and its limits', unit: u, tMax: f.tMax, t, series: fs },
      { canvas: 'g-a', title: 'Where R acts, from the lower edge', unit: 'm', tMax: f.tMax, t, series: [{ label: 'R acts at', tag: T`s`, fn: sx, color: P.disp }, { label: 'lower edge', tag: '0', fn: () => 0, color: P.mark }, { label: 'upper edge', tag: T`b`, fn: () => f.b, color: P.mark }] },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    const title = s.mode === 'tilt' ? (s.first === 'slide' ? `It slides first, at ${sf(s.aSlide)}°.` : s.first === 'both' ? `It slides and topples together, at ${sf(s.aTop)}°.` : `It topples at ${sf(s.aTop)}°.`)
      : !s.feasible ? 'No push in that direction keeps it standing.' : s.Pmax != null ? `It ${s.hiBy === 'lift' ? 'lifts off' : ['upper', 'lower'].includes(s.hiBy) ? 'topples' : 'slides'} at ${s.f.W == null ? T`P = ${sf(s.Pmax)} W` : `${T`P = ${sf(s.Pmax)}`} N`}.` : 'Nothing in that direction makes it go.';
    return { eyebrow: 'Slide or topple', title, body: s.notes.map((x) => `<p>${x}</p>`).join(''), real: true };
  },
};
