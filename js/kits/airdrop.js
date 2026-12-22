// kits/airdrop.js — The supply drop, wired for the app: a crate let go from an
// aircraft flying level. The engine is js/core/airdrop.js; the stage, and the
// rig the student works it with, js/render/airdrop.js. This file says which
// boxes to show, reads them, and lays out what the engine answered (rule 4).

import { solveAirdrop, airdropWorking } from '../core/airdrop.js';
import * as stage from '../render/airdrop.js';
import { cover } from '../render/covers.js';
import { M, num } from '../notation.js';

const m1 = (x) => num(x, 1, { trim: true });

export const airdrop = {
  id: 'airdrop',
  verb: 'Fly in',
  voice: {
    h: 'How fast, how high — and when do you let go?',
    sub: 'An aircraft flies level towards a camp and lets a crate go. Give its speed and its height. Leave the last box blank to let the crate go yourself on the stage, or type how far before the target it is let go.',
  },
  fields: [
    { key: 'v', col: 'A', label: 'The aircraft’s speed (m s⁻¹)', hint: 'A slow supply plane flies at about 35 m s⁻¹.' },
    { key: 'h', col: 'A', label: 'Its height above the ground (m)', hint: '' },
    { key: 'd', col: 'C', label: 'Let go this far before the target (m)', placeholder: 'let it go yourself', optional: true,
      hint: 'Blank: you let it go on the stage. A negative number is after passing the target.' },
    { key: 'zone', col: 'C', label: 'The drop zone’s radius (m)', placeholder: '12', optional: true, hint: 'How near counts as landing on it.' },
  ],
  cols: { A: 'The aircraft', C: 'The crate' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['apex', 'ruler', 'range', 'grid', 'ticks', 'path'], extras: ['energy'], bounce: true },
  settle: 1.0,

  hand: stage.hand,
  busy: () => stage.pending() || stage.rig.phase === 'falling',

  resolveEnds: true,
  resolveEndWords: 'It lands here: the engine follows it no further.',
  resolveFrom: 'where it was let go',

  read(v) { return { v: v.v, h: v.h, d: v.d, zone: v.zone, g: v.g }; },
  solve: solveAirdrop,
  // until the crate is away there is no drop of the student's to work from
  working: (s) => (stage.pending() ? [] : airdropWorking(s)),
  render: stage.render,

  hud(f, t) {
    const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 560px)').matches;
    if (stage.pending()) {
      const to = -stage.rig.x;
      return { left: [
        { k: to >= 0 ? 'Aircraft to the target' : 'Aircraft past the target', v: num(Math.abs(to), 0), unit: 'm', hue: 'disp' },
        { k: 'Its speed', v: num(f.v, 1), unit: 'm s⁻¹', hue: 'vel' },
        ...(phone ? [] : [{ k: 'Its height', v: num(f.h, 0), unit: 'm', hue: 'disp' }]),
      ], right: [{ k: 'Time', v: num(0, 2), unit: 's' }] };
    }
    const p = f.pos(t);
    return { left: [
      { k: p.x <= 0 ? 'Crate to the target' : 'Crate past the target', v: num(Math.abs(p.x), 1), unit: 'm', hue: 'disp' },
      { k: 'Its height', v: num(Math.max(0, p.y), 1), unit: 'm', hue: 'disp' },
      ...(phone ? [] : [{ k: 'Its speed', v: num(f.speedAt(t), 1), unit: 'm s⁻¹', hue: 'vel' }]),
    ], right: [{ k: 'Time', v: num(t, 2), unit: 's' }] };
  },

  /* Across dashed, down solid (rule 2): the across line is straight and the
     down one curves, which is the whole experiment on one graph. */
  graphs(f, t, P) {
    const tt = stage.pending() ? 0 : t;
    return [
      { canvas: 'g-s', title: 'Distance–time', unit: 'm', tMax: f.tMax, t: tt, series: [
        { label: 'across', tag: 'x', fn: f.across, color: P.disp, dash: [6, 4] },
        { label: 'fallen', tag: 'y', fn: f.fallen, color: P.disp, dash: null }] },
      { canvas: 'g-v', title: 'Speed–time', unit: 'm s⁻¹', tMax: f.tMax, t: tt, series: [
        { label: 'across', tag: 'x', fn: () => f.v, color: P.vel, dash: [6, 4] },
        { label: 'down', tag: 'y', fn: f.down, color: P.vel, dash: null }] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t: tt, series: [
        { label: 'across', tag: 'x', fn: () => 0, color: P.acc, dash: [6, 4] },
        { label: 'down', tag: 'y', fn: () => f.g, color: P.acc, dash: null }] },
    ];
  },

  thumb: () => cover('airdrop'),

  /* Let's see what happened (js/recap.js): let go, half way down, landed. */
  recap(s) {
    const f = s.f, m = (x) => M`${num(x, 1)} [m]`, sec = (t) => M`${num(t, 2)} [s]`;
    const row = (t) => [sec(t), m(f.fallen(t)), { v: m(f.across(t)), hot: true }, { v: m(f.across(t)), hot: true }];
    const nums = (t) => [f.fallen(t), f.across(t), f.across(t)];
    return {
      cols: ['Time', 'Crate: fallen', 'Crate: across', 'Aircraft: across'],
      units: ['m', 'm', 'm'],
      beats: [
        { t: 0, h: 'Let go', say: `The crate leaves with the aircraft’s ${M`${num(f.v, 1, { trim: true })} [m s^-1]`} across, and no speed downwards at all.`, row: row(0), nums: nums(0) },
        { t: f.T / 2, h: 'Half way down', say: 'Nothing pushes it across, so it keeps that speed. It is still directly under the aircraft.', row: row(f.T / 2), nums: nums(f.T / 2) },
        { t: f.T, h: 'Landed', say: `It fell for ${sec(f.T)}, and in that time carried ${m(f.carry)} across. So that is how far before the target it has to be let go.`,
          eq: M`x = vT = ${num(f.v, 1, { trim: true })} × ${num(f.T, 2)} = ${num(f.carry, 1)} [m]`, row: row(f.T), nums: nums(f.T) },
      ],
    };
  },

  ending(s) {
    const v = s.verdict;
    const title = v === 'find' ? `Let go ${m1(s.carry)} m before the target.`
      : v === 'hit' ? (Math.abs(s.miss) < 0.05 ? 'On the mark.' : 'In the drop zone.')
      : v === 'long' ? `${m1(s.miss)} m too far.` : `${m1(-s.miss)} m short.`;
    const why = s.overhead
      ? `<p>Letting go over the camp feels right, and it put the crate ${M`${m1(s.miss)} [m]`} beyond it: the crate does not drop straight down, it carries on across at the aircraft’s speed for as long as it is falling.</p>`
      : v === 'short' ? '<p>Let go too early: it came down before it had carried across to the camp.</p>'
      : v === 'long' ? '<p>Let go too late: it was still carrying across when it passed over the camp.</p>' : '';
    return {
      eyebrow: v === 'find' ? 'Where to let it go' : `Let go ${s.rel >= 0 ? `${M`${m1(s.rel)} [m]`} before the target` : `${M`${m1(-s.rel)} [m]`} past the target`}`,
      title,
      body: why + s.notes.map((x) => `<p>${x}</p>`).join('')
        + (v === 'long' || v === 'short' ? `<p>It needed letting go ${M`${m1(s.carry)} [m]`} before the target.</p>` : ''),
      real: true,
    };
  },
};
