// kits/ruler.js — Catch the ruler, wired for the app: the ruler-drop test of
// a reaction time. The engine is js/core/ruler.js; the stage, and the rig the
// student works it with, js/render/ruler.js. This file says which boxes to
// show, reads them, and lays out what the engine answered (rule 4).

import { solveRuler, rulerWorking, LENGTHS } from '../core/ruler.js';
import * as stage from '../render/ruler.js';
import { cover } from '../render/covers.js';
import { M, num } from '../notation.js';

export const ruler = {
  id: 'ruler',
  verb: 'Drop it',
  voice: {
    h: 'Where did you catch it?',
    sub: 'A ruler let go from rest falls further the longer you take. Leave the reading blank to catch it yourself on the stage, or type the reading from a real ruler: where your fingers closed on it, in centimetres from its zero.',
  },
  fields: [
    { key: 's', col: 'R', label: 'Caught at (cm)', placeholder: 'catch it yourself', optional: true,
      hint: 'Blank: you catch it on the stage. Or type a reading: about 20 cm is what most people manage with a real ruler.' },
    { key: 'L', col: 'R', type: 'choice', label: 'The ruler', default: '100',
      options: LENGTHS.map((x) => ({ v: String(x), label: `${x} cm` })),
      hint: 'A longer ruler gives a slower catch somewhere to land.' },
  ],
  cols: { R: 'The ruler' },
  rows: [],
  g: [9.8, 9.81, 10],
  hides: { shows: ['components', 'apex', 'ruler', 'range', 'grid', 'ticks', 'path'], extras: ['energy'], bounce: true },
  settle: 0.9,

  hand: stage.hand,
  busy: () => stage.pending(),

  resolveEnds: true,
  resolveEndWords: 'It is caught here: the engine follows it no further.',
  resolveObjects: (f) => [
    { name: 'The ruler', pos: (t) => f.fallen(t), vel: (t) => f.speed(t), acc: () => f.g, axis: 'down', from: 'where it was let go' },
  ],

  read(v) { return { s: v.s, L: v.L == null ? undefined : Number(v.L), g: v.g }; },
  solve: solveRuler,
  // the working is for a catch: until there is one, there is nothing of the student's to work from
  working: (s) => (stage.pending() ? [] : rulerWorking(s)),
  render: stage.render,

  hud(f, t) {
    const live = stage.pending() && stage.rig.phase !== 'live';
    const tt = live ? 0 : t;
    return {
      left: [
        { k: 'Fallen', v: num(f.fallen(tt) * 100, 1), unit: 'cm', hue: 'disp' },
        { k: 'Speed', v: num(f.speed(tt), 2), unit: 'm s⁻¹', hue: 'vel' },
      ],
      right: [{ k: 'Time', v: num(tt, 3), unit: 's' }],
    };
  },

  /* Straight down, so solid (rule 2). The curve is the lesson: the distance
     climbs faster and faster while the speed climbs steadily. */
  graphs(f, t, P) {
    const tt = stage.pending() && stage.rig.phase !== 'live' ? 0 : t;
    return [
      { canvas: 'g-s', title: 'Distance fallen–time', unit: 'm', tMax: f.tMax, t: tt, series: [
        { label: 'fallen', tag: 's', fn: (x) => f.fallen(x), color: P.disp, dash: null }] },
      { canvas: 'g-v', title: 'Speed–time', unit: 'm s⁻¹', tMax: f.tMax, t: tt, series: [
        { label: 'speed', tag: 'v', fn: (x) => f.speed(x), color: P.vel, dash: null }] },
      { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t: tt, series: [
        { label: 'g', tag: 'g', fn: () => f.g, color: P.acc, dash: null }] },
    ];
  },

  thumb: () => cover('ruler'),

  ending(s) {
    const band = { quick: 'Quick. About 0.2 s is typical with a real ruler, and a little more on a screen.',
      typical: 'About what most people manage: 0.2 s with a real ruler, a little more on a screen.',
      slow: 'On the slow side: about 0.2 s is typical with a real ruler, a little more on a screen, and it comes down with practice.' }[s.band];
    if (s.caught && s.band === 'guess') return {
      eyebrow: `Caught at ${M`${num(s.scm, 1, { trim: true })} [cm]`}`,
      title: `${num(s.t, 3)} s: too quick to be a reaction.`,
      body: '<p>Nobody reacts to something they see in under a tenth of a second. That catch was made before the drop was seen: a guess that came off. Try again, and wait for it.</p>' + s.notes.slice(0, 2).map((x) => `<p>${x}</p>`).join(''),
      real: true,
    };
    return s.caught ? {
      eyebrow: `Caught at ${M`${num(s.scm, 1, { trim: true })} [cm]`}`,
      title: `${num(s.t, 3)} s to react.`,
      body: `<p>${band}</p>` + s.notes.map((x) => `<p>${x}</p>`).join(''),
      real: true,
    } : {
      eyebrow: 'Not caught',
      title: `Slower than ${num(s.t, 3)} s.`,
      body: s.notes.map((x) => `<p>${x}</p>`).join('') + '<p>Try again, or pick a longer ruler on the values screen: it gives a slower catch somewhere to land.</p>',
      real: true,
    };
  },
};
