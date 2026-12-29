// kits/vcalc.js — variable acceleration in i and j: a particle in a plane whose
// position, velocity or acceleration is a vector of polynomials in t, wired for
// the app. The engine is js/core/vcalc.js (on js/core/calculus.js and
// js/core/plane.js), the stage js/render/vcalc.js (on js/render/vectors.js).
// See design/components.md.

import { solveVcalc, vcalcWorking, tc } from '../core/vcalc.js';
import { COMPASS, vsrc } from '../core/plane.js';
import * as stage from '../render/vcalc.js';
import { M, T, num } from '../notation.js';

const fld = (key, col, label, hint, optional = true) => ({ key, col, label, placeholder: '—', hint, optional });
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });
const POW = ['the number on its own', `the coefficient of ${M`t`}`, `the coefficient of ${M`t^2`}`, `the coefficient of ${M`t^3`}`, `the coefficient of ${M`t^4`}`];
const comp = (p) => [0, 1, 2, 3, 4].map((n) => fld(`${p}${n}`, p.toUpperCase(), `${M`vec ${p}`} part: ${POW[n]}`, n === 0 ? (p === 'i' ? `For ${M`(3t^2 - 4)vec(i)`}: −4 here and 3 for ${M`t^2`}.` : 'Blank is 0.') : ''));
const compass = (key, label, hint) => ({ key, col: 'Q', type: 'choice', optional: true, label, hint,
  options: Object.entries(COMPASS).map(([v, c]) => ({ v, label: c.word.replace(/^./, (x) => x.toUpperCase()) })) });

export const vcalc = {
  id: 'vcalc',
  verb: 'Run',
  flat: true,   // its own stage, from above (js/render/vcalc.js)
  voice: {
    h: 'Variable acceleration in i and j',
    sub: `A particle moves in a plane, and the paper gives its position, velocity or acceleration as a vector in ${M`t`}: ${M`(3t^2 - 4)vec(i) + (2t - 5)vec(j)`}. Give each part's coefficients, where it is at one moment, and what the paper asks.`,
  },
  fields: [
    { key: 'kind', col: 'I', label: 'The paper gives', type: 'choice', options: [{ v: 'r', label: 'the position r' }, { v: 'v', label: 'the velocity v' }, { v: 'a', label: 'the acceleration a' }] },
    ...comp('i'), ...comp('j'),
    fld('rt', 'K', 'It is at a known place at t = (s)', 'Blank: at O when t = 0.'),
    fld('rx', 'K', `that place: its ${M`vec i`} part (m)`, ''),
    fld('ry', 'K', `and its ${M`vec j`} part (m)`, ''),
    fld('vt', 'K', 'Its velocity is known at t = (s)', 'Needed when the acceleration is given.'),
    fld('vx', 'K', `that velocity: its ${M`vec i`} part (m s⁻¹)`, ''),
    fld('vy', 'K', `and its ${M`vec j`} part (m s⁻¹)`, ''),
    fld('m', 'K', 'Its mass (kg)', 'For the force at a time.'),
    fld('tAsk', 'Q', 'A time the paper asks about (s)', 'Its velocity, speed, acceleration, force and place then.'),
    { key: 'par', col: 'Q', type: 'choice', optional: true, label: 'When it is moving parallel to', options: [{ v: 'i', label: M`vec i` }, { v: 'j', label: M`vec j` }] },
    fld('parx', 'Q', `Or parallel to a vector: its ${M`vec i`} part`, `For ${M`vec(i) + 2vec(j)`}: 1 here …`),
    fld('pary', 'Q', `and its ${M`vec j`} part`, '… and 2 here.'),
    { key: 'dirOnly', col: 'Q', type: 'choice', optional: true, label: 'That vector is', options: [{ v: 'yes', label: 'the way it moves (in the direction of)' }], hint: 'Blank: parallel to it, either way.' },
    { key: 'accPar', col: 'Q', type: 'choice', optional: true, label: 'When its acceleration is parallel to', options: [{ v: 'i', label: M`vec i` }, { v: 'j', label: M`vec j` }], hint: `Perpendicular to ${M`vec i`} is parallel to ${M`vec j`}.` },
    compass('moving', 'When it is moving', 'That way only.'),
    compass('due', 'When it is due … of O', 'It is in that direction from O.'),
    fld('speed', 'Q', 'When its speed is (m s⁻¹)', ''),
    { key: 'least', col: 'Q', type: 'choice', optional: true, label: 'Its least speed', options: [{ v: 'yes', label: 'find it' }] },
    fld('tFrom', 'Q', 'From A, where it is at t = (s)', 'The vector AB between two moments.'),
    fld('tTo', 'Q', 'to B, where it is at t = (s)', ''),
    fld('tEnd', 'Q', 'Show the motion until t = (s)', 'Blank: long enough to show what matters.'),
  ],
  cols: { I: 'The i part', J: 'The j part', K: 'What else the paper says', Q: 'What the paper asks' },
  rows: [],
  hides: { shows: ['apex', 'ruler', 'range', 'grid'], extras: ['energy'], bounce: true },

  resolveAxis: 'ij',
  resolveBearing: true,   // i east, j north
  read(v) { const o = {}; for (const f of this.fields) o[f.key] = v[f.key]; return o; },
  solve: solveVcalc,
  working: (solved) => vcalcWorking(solved),
  render: stage.render,

  hud(f, t) {
    const r = f.r(t), v = f.vel(t), a = f.accAt(t);
    return {
      left: [
        { k: f.assumedO ? 'From where it started' : 'Position', v: T`${vsrc(r, 2)}`, unit: 'm', hue: 'disp' },
        { k: 'Velocity', v: T`${vsrc(v, 2)}`, unit: 'm s⁻¹', hue: 'vel' },
        { k: 'Speed', v: num(f.speed(t), 2), unit: 'm s⁻¹', hue: 'vel' },
        { k: 'Acceleration', v: T`${vsrc(a, 2)}`, unit: 'm s⁻²', hue: 'acc' },
      ],
      right: [{ k: 'Time', v: num(t, 2), unit: 's' }],
    };
  },

  /* Each graph has its two components: the i part dashed, the j part solid (rule 2). */
  graphs(f, t, P) {
    // a time asked about the motion is ringed on r and v; one about the acceleration, on a
    const rings = (f.answers || []).filter((a) => a.ok && a.kind !== 'accel').flatMap((a) => a.times);
    const aRings = (f.answers || []).filter((a) => a.ok && (a.kind === 'accel' || a.kind === 'at')).flatMap((a) => a.times);
    const pair = (fx, fy, c) => [
      { label: 'i part', tag: T`vec(i)`, fn: fx, color: c, dash: [6, 4] },
      { label: 'j part', tag: T`vec(j)`, fn: fy, color: c, dash: null },
    ];
    const pts = (fn, list = rings) => list.flatMap((ta) => [{ t: ta, y: fn(ta).x, color: P.mark }, { t: ta, y: fn(ta).y, color: P.mark }]);
    return [
      { canvas: 'g-s', title: 'Position–time', unit: 'm', tMax: f.tMax, t, series: pair((tt) => f.r(tt).x, (tt) => f.r(tt).y, P.disp), points: pts(f.r) },
      { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t, series: pair((tt) => f.vel(tt).x, (tt) => f.vel(tt).y, P.vel), points: pts(f.vel) },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t, series: pair((tt) => f.accAt(tt).x, (tt) => f.accAt(tt).y, P.acc), points: pts(f.accAt, aRings) },
    ];
  },

  thumb: () => stage.thumb(),

  ending(s) {
    const tt = (x) => tc(x).replace('/', '⁄');
    const mv = s.f.answers.find((a) => a.kind === 'moving'), du = s.f.answers.find((a) => a.kind === 'due');
    const title = s.par?.t != null && mv ? `Moving ${mv.D.plain} at t = ${tt(s.par.t)} s, at ${sf(s.f.speed(s.par.t))} m s⁻¹.`
      : s.par?.always ? (s.par.never ? 'Along one line, but never that way.' : 'Along one line throughout.')
      : s.due?.t != null && du ? `Due ${du.D.word} of O at t = ${tt(s.due.t)} s, ${sf(s.due.dist)} m away.`
      : s.least ? (s.least.constant ? `A steady ${sf(s.least.speed)} m s⁻¹ throughout.` : `Least speed ${sf(s.least.speed)} m s⁻¹, at t = ${tt(s.least.t)} s.`)
      : s.sp?.t != null ? `${sf(s.sp.S)} m s⁻¹ at t = ${tt(s.sp.t)} s.`
      : s.accPar?.t != null ? `Its acceleration is along one axis at t = ${tt(s.accPar.t)} s.`
      : s.ask ? `At t = ${sf(s.ask.t)} s: ${sf(s.ask.speed)} m s⁻¹, accelerating at ${sf(s.ask.accMag)} m s⁻².`
      : s.AB ? `From t = ${tt(s.AB.from)} s to t = ${tt(s.AB.to)} s: ${sf(s.AB.size)} m apart.`
      : 'Its path, from where it starts.';
    return { eyebrow: 'Variable acceleration in i and j', title, body: s.notes.map((x) => `<p>${x}</p>`).join(''), real: true };
  },
};
