// kits/moondrop.js — Hammer and feather, wired for the app: two things of very
// different mass let go together where there is no air. The engine is
// js/core/moondrop.js; the stage, and the rig the student works it with,
// js/render/moondrop.js. This file says which boxes to show, reads them, and
// lays out what the engine answered (rule 4).

import { solveMoondrop, moondropWorking, WORLDS, EARTH } from '../core/moondrop.js';
import * as stage from '../render/moondrop.js';
import { cover } from '../render/covers.js';
import { M, num } from '../notation.js';

export const moondrop = {
  id: 'moondrop',
  verb: 'Hold them out',
  voice: {
    h: 'How high, and how heavy?',
    sub: 'A hammer and a feather are let go together, with no air. Give the height. Change either mass as much as you like: it is the one thing that makes no difference. g is the Moon’s unless you say otherwise.',
  },
  fields: [
    { key: 'h', col: 'D', label: 'Let go from this height (m)', hint: 'On the stage, take hold of them and lift.' },
    { key: 'mh', col: 'M', label: 'The hammer’s mass (kg)', placeholder: '1.32', optional: true, hint: 'Apollo 15’s was 1.32 kg.' },
    { key: 'mf', col: 'M', label: 'The feather’s mass (kg)', placeholder: '0.003', optional: true, hint: 'Taken as 3 g. The mission’s own figure for it is not reliable; change it and nothing else changes.' },
  ],
  cols: { D: 'The drop', M: 'The two of them' },
  rows: [],
  g: WORLDS,
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid', 'ticks', 'path'], extras: ['energy'], bounce: true },
  settle: 1.1,

  hand: stage.hand,
  busy: () => stage.pending() || stage.rig.phase === 'falling',

  resolveEnds: true,
  resolveEndWords: 'They are on the ground: the engine follows them no further.',
  resolveObjects: (f) => [
    { name: 'The hammer', pos: (t) => f.y(t), vel: (t) => -f.speed(t), acc: () => -f.g, axis: 'vertical', from: 'the ground' },
    { name: 'The feather', pos: (t) => f.y(t), vel: (t) => -f.speed(t), acc: () => -f.g, axis: 'vertical', from: 'the ground' },
  ],

  read(v) { return { h: v.h, mh: v.mh, mf: v.mf, g: v.g }; },
  solve: solveMoondrop,
  working: (s) => moondropWorking(s),
  render: stage.render,

  hud(f, t) {
    const tt = stage.pending() ? 0 : t;
    return {
      left: [
        { k: 'Height, both', v: num(f.y(tt), 2), unit: 'm', hue: 'disp' },
        { k: 'Speed, both', v: num(f.speed(tt), 2), unit: 'm s⁻¹', hue: 'vel' },
      ],
      right: [{ k: 'Time', v: num(tt, 2), unit: 's' }],
    };
  },

  /* Straight down: solid (rule 2). The pair at the Earth's g is the second
     object's colour, as a second object is everywhere. */
  graphs(f, t, P) {
    const tt = stage.pending() ? 0 : t, two = !f.onEarth;
    return [
      { canvas: 'g-s', title: 'Height–time', unit: 'm', tMax: f.tMax, t: tt, series: [
        ...(two ? [{ label: 'at the Earth’s g', tag: 'E', fn: (x) => f.yEarth(x), color: P.second, dash: null }] : []),
        { label: 'hammer and feather', tag: 'h', fn: (x) => f.y(x), color: P.disp, dash: null }] },
      { canvas: 'g-v', title: 'Speed–time', unit: 'm s⁻¹', tMax: f.tMax, t: tt, series: [
        ...(two ? [{ label: 'at the Earth’s g', tag: 'E', fn: (x) => f.speedEarth(x), color: P.second, dash: null }] : []),
        { label: 'hammer and feather', tag: 'v', fn: (x) => f.speed(x), color: P.vel, dash: null }] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t: tt, series: [
        ...(two ? [{ label: 'the Earth’s g', tag: 'E', fn: () => EARTH, color: P.second, dash: null }] : []),
        { label: 'g here', tag: 'g', fn: () => f.g, color: P.acc, dash: null }] },
    ];
  },

  thumb: () => cover('moondrop'),

  /* Let's see what happened (js/recap.js): let go, half way down, landed. */
  recap(s) {
    const f = s.f, m = (x) => M`${num(x, 2)} [m]`, sec = (t) => M`${num(t, 2)} [s]`;
    const row = (t) => [sec(t), { v: m(f.fallen(t)), hot: true }, { v: m(f.fallen(t)), hot: true }, M`${num(f.speed(t), 2)} [m s^-1]`];
    const nums = (t) => [f.fallen(t), f.fallen(t), f.speed(t)];
    return {
      cols: ['Time', 'Hammer: fallen', 'Feather: fallen', 'Speed of each'],
      units: ['m', 'm', 'm s^-1'],
      beats: [
        { t: 0, h: 'Let go together', say: `The hammer has ${num(s.ratio, 0)} times the feather’s mass, so gravity pulls on it ${num(s.ratio, 0)} times as hard.`, row: row(0), nums: nums(0) },
        { t: f.T / 2, h: 'Half way down', say: 'But it also has that many times as much mass to get moving. Weight divided by mass comes to g for both.', eq: M`a = (mg)/m = g`, row: row(f.T / 2), nums: nums(f.T / 2) },
        { t: f.T, h: 'Down, together', say: 'There is no air to hold the feather back, so the same acceleration from the same height takes the same time.',
          eq: M`t = sqrt((2h)/g) = ${num(f.T, 2)} [s]`, row: row(f.T), nums: nums(f.T) },
      ],
    };
  },

  ending(s) {
    return {
      eyebrow: `From ${M`${num(s.h, 2, { trim: true })} [m]`}, at ${M`g = ${num(s.g, 2, { trim: true })} [m s^-2]`}`,
      title: `Together, after ${num(s.T, 2)} s.`,
      body: (s.ratio > 1.0001 ? `<p>One has ${M`${num(s.ratio, s.ratio < 10 ? 1 : 0, { trim: true })}`} times the mass of the other, and it made no difference at all.</p>` : '') + s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
  },
};
