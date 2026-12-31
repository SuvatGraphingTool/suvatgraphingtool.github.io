// kits/lab.js — the twenty experiments of js/labs.js, each wired for the app
// as a kit. One engine file (js/core/labs.js) and one stage (js/render/lab.js)
// serve them all, so a kit here is made from its entry, not written out: the
// boxes it shows, what it reads, and how what the engine answered is laid out
// (rule 4).

import { LAB_SOLVERS } from '../core/labs.js';
import { LABS } from '../labs.js';
import * as stage from '../render/lab.js';
import { cover } from '../render/covers.js';
import { num } from '../notation.js';

const UNIT = { 'm s^-1': 'm s⁻¹', 'm s^-2': 'm s⁻²' };

function labKit(spec) {
  const solver = LAB_SOLVERS[spec.lab];
  return {
    id: `lab-${spec.lab}`,
    verb: 'Run it',
    voice: { h: 'Change the numbers, then run it.', sub: 'These are the numbers this experiment starts from. Change any of them and run it again.' },
    fields: spec.fields.map((f) => ({ col: 'X', hint: '', ...f })),
    cols: { X: 'The experiment' },
    rows: [],
    g: [9.8, 9.81, 10],
    hides: { shows: ['apex', 'ruler', 'range', 'grid', 'ticks', 'path'], extras: ['energy'], bounce: true },
    settle: 1.0,

    hand: stage.hand,
    busy: () => stage.pending() || stage.rig.phase === 'running',

    resolveEnds: true,
    resolveEndWords: 'It is over: the engine follows it no further.',
    resolveFrom: 'the start',

    read(v) { const o = { g: v.g }; for (const f of spec.fields) o[f.key] = v[f.key]; return o; },
    solve(k) {
      const r = solver(k);
      if (r.ok) r.f.ui = { chips: spec.chips || [], prompt: spec.you };
      return r;
    },
    working: (s) => (s.ok && s.work.length ? [{ title: 'The working', rows: s.work, note: '' }] : []),
    render: stage.render,

    hud(f, t) {
      const tt = stage.pending() ? 0 : t;
      const phone = typeof matchMedia === 'function' && matchMedia('(max-width: 560px)').matches;
      return {
        left: f.vals(tt).slice(0, phone ? 2 : 3).map((x, i) => ({ k: f.cols[i + 1], v: num(x, f.dp?.[i] ?? 1) + (f.units[i] === '°' ? '°' : ''), unit: f.units[i] === '°' ? '' : UNIT[f.units[i]] || f.units[i], hue: /s\^-1/.test(f.units[i]) ? 'vel' : 'disp' })),
        right: [{ k: 'Time', v: num(tt, 2), unit: 's' }],
      };
    },

    /* Across dashed, up solid (rule 2); the second mover in the second hue. */
    graphs(f, t, P) {
      const tt = stage.pending() ? 0 : t;
      const of = (pick, base) => f.bodies.slice(0, 3).flatMap((b) => {
        const across = !!(b.vx || b.ax), up = !!(b.vy || b.ay), color = b.second ? P.second : base;
        return [
          ...(across ? [{ label: b.name, tag: `${b.key}x`, fn: (x) => pick(b, x).x, color, dash: [6, 4] }] : []),
          ...(up ? [{ label: b.name, tag: `${b.key}y`, fn: (x) => pick(b, x).y, color, dash: null }] : []),
        ];
      });
      const start = (b) => b.pos(0);
      return [
        { canvas: 'g-s', title: 'Displacement–time', unit: 'm', tMax: f.tMax, t: tt, series: of((b, x) => ({ x: b.pos(x).x - start(b).x, y: b.pos(x).y - start(b).y }), P.disp) },
        { canvas: 'g-v', title: 'Velocity–time', unit: 'm s⁻¹', tMax: f.tMax, t: tt, series: of((b, x) => b.vel(x), P.vel) },
        { canvas: 'g-a', title: 'Acceleration–time', unit: 'm s⁻²', tMax: f.tMax, t: tt, series: of((b, x) => (x >= b.t0 && x < b.tEnd ? { x: b.ax || 0, y: b.ay || 0 } : { x: 0, y: 0 }), P.acc) },
      ];
    },

    thumb: () => cover(`lab:${spec.lab}`),

    ending(s) {
      return { eyebrow: spec.name, title: s.title, body: s.notes.map((x) => `<p>${x}</p>`).join(''), real: true };
    },
    recap: (s) => ({ title: s.title, cols: s.cols, units: s.units, beats: s.beats }),
  };
}

export const LAB_KITS = Object.fromEntries(LABS.map((s) => [`lab-${s.lab}`, labKit(s)]));
