// kits/wonder.js — the experiments beyond SUVAT (js/wonders.js), each wired for the app as a kit: the boxes it shows,
// what it reads, and how what the engine (js/core/wonders.js) answered is laid out (rule 4). The stage and the hand
// that works it are js/render/wonder.js.

import { WONDER_SOLVERS } from '../core/wonders.js';
import { WONDERS } from '../wonders.js';
import * as stage from '../render/wonder.js';
import { cover } from '../render/covers.js';
import { num } from '../notation.js';

const UNIT = { 'm s^-1': 'm s⁻¹', 'm s^-2': 'm s⁻²', 'rad s^-1': 'rad s⁻¹', 'kg m^2': 'kg m²', 'kg m^2 s^-1': 'kg m² s⁻¹', 'kg m s^-1': 'kg m s⁻¹' };

function wonderKit(spec) {
  const solver = WONDER_SOLVERS[spec.wonder];
  return {
    id: `wonder-${spec.wonder}`,
    verb: 'Run it',
    voice: { h: 'Change the numbers, then run it.', sub: 'These are the numbers this experiment starts from. Change any of them and run it again.' },
    fields: spec.fields.map((f) => ({ col: 'X', hint: '', ...f })),
    cols: { X: 'The experiment' },
    rows: [],
    g: [9.8, 9.81, 10],
    hides: { shows: ['apex', 'ruler', 'range', 'grid', 'ticks', 'path'], extras: ['energy'], bounce: true },
    settle: 1.0,

    hand: stage.hand,
    coming: stage.coming,          // (its place is still on its way: the Start button waits for it)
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
        left: f.tiles ? f.tiles(tt) : f.vals(tt).slice(0, phone ? 2 : 3).map((x, i) => ({ k: f.cols[i + 1], v: num(x, f.dp?.[i] ?? 1) + (f.units[i] === '°' ? '°' : ''), unit: f.units[i] === '°' ? '' : UNIT[f.units[i]] || f.units[i], hue: /s\^-1/.test(f.units[i]) ? 'vel' : 'disp' })),
        right: [{ k: 'Time', v: num(f.clock ? f.clock(tt) : tt, f.clock ? f.clockDp || 2 : 2), unit: 's' }],
      };
    },

    /* What the engine gives to plot (f.graph): three, each { label, fn } in its quantity's hue. */
    graphs(f, t, P) {
      const tt = stage.pending() ? 0 : t, G = f.graph, U = f.graphUnits || ['m', 'm s⁻¹', 'm s⁻²'], N = f.graphNames || ['Height–time', 'Speed–time', 'Acceleration–time'];
      const one = (id, k, i, hue) => ({ canvas: id, title: N[i], unit: U[i], tMax: f.tMax, t: tt, series: (G[k] || []).map((s, j) => ({ label: s.label, tag: `${k}${j}`, fn: s.fn, color: j ? P.second : hue, dash: null })) });
      return [one('g-s', 's', 0, P.disp), one('g-v', 'v', 1, P.vel), one('g-a', 'a', 2, P.acc)];
    },

    thumb: () => cover(`wonder:${spec.wonder}`),

    ending(s) {
      return { eyebrow: spec.name, title: s.title, body: s.notes.map((x) => `<p>${x}</p>`).join(''), real: true };
    },
    // (formula, numbers, answer and then why, a step at a time: the numbers are in the steps, so there is no table of them as well)
    recap: (s) => ({ title: s.title, because: s.f.because, beats: s.beats.map(({ t, h, say, eq }) => ({ t, h, say, eq })), uses: s.f.uses, asks: s.f.asks }),
  };
}

export const WONDER_KITS = Object.fromEntries(WONDERS.map((s) => [`wonder-${s.wonder}`, wonderKit(s)]));
