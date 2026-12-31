// setups-short.js — QUESTIONS OF ONE LINE, asked in a hurry: up a river and down it, the push that just starts something
// moving, a box on a rope across a floor, a satellite whose time round is known. And the letters alone: "u=5 a=2 t=10
// find v". Entries as js/scene/setups-more.js reads them; every number finds its place.

import { bodyIn } from './setups-line.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const E = (says, vars, f, what, roots) => ({ says, vars, f, what, ...(roots ? { roots } : {}) }), F = (of, sym, dir, kind = 'force') => ({ of, sym, kind, dir });
const WORDED = /\btwice\b|\bdoubles?d?\b|\bhalf\b|per ?cent|%|proportional|\bgraph\b|show that|\bin terms of\b|\befficien/;
const not = (s) => new RegExp(`${WORDED.source}|\\b(?:${s})`);
const AFLOAT = ['boat', 'canoe', 'kayak', 'ferry', 'raft', 'barge', 'rowing boat', 'duck', 'swimmer'];

export const SHORT = {
  up_and_down: { what: 'a speed u through the water, the river running at c: speed A over the ground upstream and B downstream; over a distance d, the time t1 up and t2 down, T there and back', letters: { u: ['m s^-1', 'speed through the water'], c: ['m s^-1', 'speed of the current'], A: ['m s^-1', 'speed upstream'], B: ['m s^-1', 'speed downstream'], d: ['m', 'distance each way'], t1: ['s', 'time upstream'], t2: ['s', 'time downstream'], T: ['s', 'time there and back'] }, eqs: [
    E('A = u - c', ['A', 'u', 'c'], (q) => q.A - q.u + q.c, 'against the current'), E('B = u + c', ['B', 'u', 'c'], (q) => q.B - q.u - q.c, 'with the current'), E('t_1 = d/A', ['t1', 'd', 'A'], (q) => q.t1 * q.A - q.d, 'the way up'), E('t_2 = d/B', ['t2', 'd', 'B'], (q) => q.t2 * q.B - q.d, 'the way down'), E('T = t_1 + t_2', ['T', 't1', 't2'], (q) => q.T - q.t1 - q.t2, 'both ways')],
    has: /\b(?:river|stream|current|canal)\b/, not: not('across|bank|opposite|bearing|angle|°|mass|kg|force|volts?|amps?|electric|steer|north|south|east|west|wide|later|meet'), read: ({ q, t, ask }) => {
      if (!/\bup ?stream\b|\bdown ?stream\b|against the (?:current|flow|stream)|with the (?:current|flow|stream)|there and back/.test(t)) return null;
      const FLOW = /(?:flow(?:s|ing)?|runs?|running|current)\b[^.\d]{0,30}$/, c = q.take('speed', FLOW) ?? q.take('speed', /^\S+\s*(?:\S+\s+)?(?:current|flow)/, 'post'), g = { c }, up = /up ?stream|against the/, dn = /down ?stream|\bwith the/;
      if (/(?:still|calm) water|through the water|in the water|\bspeed of [\d.]+|\bcan (?:do|go|row|swim|travel|move)\b/.test(t)) g.u = q.take('speed'); else return null;
      const d = q.take('length'); if (fin(d)) g.d = d; if (!fin(g.c) || !fin(g.u) || !(g.u > g.c) || !(g.c > 0)) return null;
      const time = fin(d) && /\bhow long\b|\btimes?\b/.test(ask), both = /there and back|and back|round trip|total/.test(t), asks = time ? (both ? ['T'] : [up.test(ask) && 't1', dn.test(ask) && 't2'].filter(Boolean)) : /speed|velocity|how fast/.test(ask) ? [up.test(ask) && 'A', dn.test(ask) && 'B'].filter(Boolean) : []; if (!asks.length) return null;
      return { given: g, asks, things: [['A', AFLOAT.find((w) => t.includes(w)) || (/swim/.test(t) ? 'swimmer' : 'boat'), 'water']], arrows: [F('A', 'u', 'right', 'velocity'), F('A', 'c', 'right', 'velocity')] }; } },

  just_moves: { what: 'a mass m at rest on the rough level, pushed harder and harder until it is on the point of moving: friction F at its greatest, mu N, the least push P that moves it', letters: { m: ['kg', 'mass'], g: ['m s^-2', 'gravity'], N: ['N', 'normal reaction'], mu: ['', 'coefficient of friction'], F: ['N', 'greatest friction'], P: ['N', 'least force that moves it'] }, eqs: [
    E('N = mg', ['N', 'm', 'g'], (q) => q.N - q.m * q.g, 'up and down'), E('F = mu N', ['F', 'mu', 'N'], (q) => q.F - q.mu * q.N, 'friction at its greatest'), E('P = F', ['P', 'F'], (q) => q.P - q.F, 'on the point of moving, the forces along the floor balance')],
    has: /coefficient of (?:static )?friction|\bmu\b|μ/, not: not('slope|hill|incline\\w*|ramp|plane inclined|°|angle|wall|string|pulley|accelerat\\w*|speed|velocity|ladder|bend|lorry|truck|turntable|spring|deceler\\w*|stops?'), read: ({ q, t, ask }) => {
      const gone = /(?:least|minimum|smallest|just|how (?:big|hard|much|large)|needed|need(?:s)? to|required|have to)\b/.test(t) && /\bmov(?:e|es|ing)\b|\bslid(?:e|es|ing)\b|\bbudge\b|\bshift\b|\bstart/.test(t), full = /(?:maximum|greatest|limiting|largest|biggest|most) (?:possible )?(?:value of (?:the )?)?friction/.test(ask); if (!gone && !full) return null;
      const m = q.take('mass'), P = q.take('force'), mu = q.take(null), g = { ...(fin(m) ? { m } : {}), ...(fin(P) ? { P } : {}), ...(fin(mu) ? { mu } : {}) }; if (Object.keys(g).length !== 2 || (fin(mu) && !(mu > 0 && mu < 2))) return null;
      const want = full ? 'F' : ['P', 'mu', 'm'].find((k) => !fin(g[k])); if (want === 'P' && !/force|push|pull|how hard/.test(ask)) return null; if (want === 'mu' && !/coefficient|\bmu\b|μ/.test(ask)) return null; if (want === 'm' && !/\bmass\b|heav/.test(ask)) return null;
      return { given: g, asks: [want], things: [['A', bodyIn(t, 'block'), /\b(?:table|desk|bench|worktop|counter)\b/.test(t) ? 'table' : 'floor']], arrows: [F('A', 'P', 'right'), F('A', 'F', 'left')] }; } },

  roped_level: { what: 'a mass m pulled along the level by a level rope, tension T, against a resistance F: acceleration a; the reaction N of the ground', letters: { m: ['kg', 'mass'], T: ['N', 'tension in the rope'], F: ['N', 'resistance'], a: ['m s^-2', 'acceleration'], g: ['m s^-2', 'gravity'], N: ['N', 'normal reaction'] }, eqs: [E('T - F = ma', ['T', 'F', 'm', 'a'], (q) => q.T - q.F - q.m * q.a, 'along the ground'), E('N = mg', ['N', 'm', 'g'], (q) => q.N - q.m * q.g, 'up and down')],
    has: /\b(?:rope|string|cable|chain|tow ?bar)\b/, not: not('slope|hill|incline\\w*|ramp|°|angle|pulley|hang\\w*|lift|crane|vertical\\w*|upwards?|downwards?|trailer|caravan|water ?-?ski\\w*|coefficient|μ|\\bmu\\b|circle|swing\\w*|breaks?|snaps?|energy|power|work done|barge|trucks?|carriages?|two|three|joined|connected'), read: ({ q, t, ask }) => {
      if (!/pull|drag|tow|haul/.test(t)) return null; const m = q.take('mass'), a = q.take('acc'), Fr = q.take('force', /(?:friction\w*|resist\w*|drag)\b(?:[^.]|[.](?=[0-9])){0,40}$/) ?? q.take('force', /^\S+\s*(?:\S+\s+){0,3}(?:friction|resist)/, 'post'), T = q.take('force'); const g = { m, a, T, F: Fr ?? (/smooth|no (?:friction|resistance)/.test(t) ? 0 : undefined) }, k = Object.entries(g).filter(([, x]) => fin(x)); if (k.length !== 3) return null;
      const want = ['T', 'a', 'F', 'm'].find((s) => !fin(g[s])), says = { T: /tension|force|pull/, a: /accel/, F: /friction|resist/, m: /mass/ }[want]; if (!says.test(ask)) return null;
      return { given: Object.fromEntries(k), ...(Fr === undefined && g.F === 0 ? { zero: ['F'] } : {}), asks: [want], says: /friction/.test(t) ? { F: 'friction' } : {}, things: [['A', bodyIn(t, 'box'), 'floor']], arrows: [F('A', 'T', 'right'), ...(g.F === 0 ? [] : [F('A', 'F', 'left')])] }; } },

  through: { what: 'a train L long at a steady speed v right through a tunnel (over a bridge, past a platform) D long: the front goes s = L + D in a time t', letters: { L: ['m', 'length of the train'], D: ['m', 'length it passes'], s: ['m', 'distance the front goes'], v: ['m s^-1', 'speed'], t: ['s', 'time taken'] }, eqs: [E('s = L + D', ['s', 'L', 'D'], (q) => q.s - q.L - q.D, 'until its back is clear, the front goes the length of the place and of the train'), E('s = vt', ['s', 'v', 't'], (q) => q.s - q.v * q.t, 'at a steady speed')],
    has: /\b(?:tunnel|bridge|platform|station|viaduct)\b/, not: not('accelerat\\w*|from rest|to rest|two trains|another|mass|kg|force|height|high|brak\\w*|deceler\\w*'), read: ({ q, t, ask }) => {
      if (!/\btrain|\btram\b/.test(t) || !/completely|entirely|right through|wholly|clear|whole train|pass|totally|fully|all the way/.test(t)) return null;
      const PL = '(?:tunnel|bridge|platform|station|viaduct)', D = q.take('length', new RegExp(`\\b${PL}\\b(?: (?:which|that) is| is| of length| whose length is| has a length of| with a length of|,)? ?$`)) ?? q.take('length', new RegExp(`^\\S+\\s*(?:\\S+\\s+)?(?:long |-?long )?${PL}\\b`), 'post'), Lt = q.take('length'), v = q.take('speed'), T = q.take('time'), g = Object.fromEntries(Object.entries({ L: Lt, D: D ?? undefined, v, t: T }).filter(([, x]) => fin(x)));
      if (Object.keys(g).length !== 3 || Object.values(g).some((x) => !(x > 0))) return null; const want = ['t', 'v', 'D', 'L'].find((k) => !fin(g[k])), says = { t: /how long|\btime\b|when/, v: /speed|velocity|how fast/, D: /length|how long|long is/, L: /length|how long|long is/ }[want]; if (!says.test(ask)) return null;
      return { given: g, asks: [want, ...(want === 't' ? ['s'] : [])], things: [['A', 'train', 'track']], arrows: [F('A', 'v', 'right', 'velocity')] }; } },

  orbit_timed: { what: 'a satellite in a circular orbit of radius r, once round in a time T: speed v, acceleration a to the middle', letters: { r: ['m', 'radius of the orbit'], T: ['s', 'time for one orbit'], v: ['m s^-1', 'speed'], a: ['m s^-2', 'acceleration to the middle'] }, eqs: [E('v = (2 pi r)/T', ['v', 'r', 'T'], (q) => q.v * q.T - 2 * Math.PI * q.r, 'once round, in the time for one orbit'), E('a = v^2/r', ['a', 'v', 'r'], (q) => q.a * q.r - q.v * q.v, 'to the middle')],
    has: /\b(?:satellites?|space station|iss|moon|orbits?|orbiting)\b/, not: not('electron|above|height|altitude|energy|escape|mass|kg|force|two satellites'), read: ({ q, t, ask }) => {
      const T = q.take('time'), r = q.take('length'), v = q.take('speed'), g = Object.fromEntries(Object.entries({ T, r, v }).filter(([, x]) => fin(x))); if (Object.keys(g).length !== 2 || (fin(r) && !(r > 1e5))) return null;
      const asks = [!fin(v) && /speed|velocity|how fast/.test(ask) && 'v', !fin(T) && /period|how long|\btime\b/.test(ask) && 'T', !fin(r) && /radius|how far|distance/.test(ask) && 'r', /accelerat/.test(ask) && 'a'].filter(Boolean); if (!asks.length) return null;
      return { given: g, asks, things: [['A', bodyIn(t, 'satellite'), 'space']], arrows: [F('A', 'v', 'up', 'velocity')], ...(fin(r) && fin(v) ? { motion: [{ of: 'A', kind: 'circle', r: 'r', v: 'v' }] } : {}) }; } },
};

/* ── the letters alone ── */
const UNIT = { s: 'm', d: 'm', x: 'm', h: 'm', u: 'm/s', v: 'm/s', a: 'm/s^2', t: 's', m: 'kg', f: 'N' };
const NAME = { s: 'the distance travelled', u: 'the initial speed', v: 'the final speed', a: 'the acceleration', t: 'the time taken' };
/** "u=5 a=2 t=10 find v": the five equations' own letters and nothing else, said as the motion they are of. A number with no
 *  unit is in the units those letters are always in. Anything else on the line, and it is left alone. */
export function lettersAlone(s) {
  const got = {}, U = /^(?:m ?\/ ?s ?(?:\^?2|²|\/ ?s)|m ?s ?(?:\^?-2|⁻²)|m ?\/ ?s|m ?s ?(?:\^?-1|⁻¹)|metres?|meters?|secs?|seconds?|kg|m|s|n)(?![a-z]|\s*=)/i; let rest = String(s).replace(/^\s*(?:suvat|f ?= ?ma|kinematics|mechanics|equations? of motion)(?: question| problem)?\s*[:,-]?\s*/i, '')
    .replace(/^\s*(?:an? |the )?[a-z]+ (?:has|with|where|moves with|goes with)\s+(?=[suvatmf]\s*=)/i, '')
    .replace(/\b(?:initial|starting|start) (?:velocity|speed)\b/gi, 'u').replace(/\bfinal (?:velocity|speed)\b/gi, 'v').replace(/\bacceleration\b/gi, 'a').replace(/\b(?:distance|displacement)\b/gi, 's').replace(/\btime(?: taken)?\b/gi, 't').replace(/\bmass\b/gi, 'm').replace(/\bforce\b/gi, 'f').replace(/\b([suvatmf]) (?:of )?(?=[-−]?\d)/g, '$1=');
  const list = /\b(s|u|v|a|t|m|f)\s*(?:=|:|\bis\b)\s*([-−–]?\d+(?:\.\d+)?)\s*/gi; let out = '', at = 0;
  for (let m; (m = list.exec(rest));) { const after = rest.slice(list.lastIndex), un = U.exec(after)?.[0] || '', k = m[1].toLowerCase(); if (k in got) return s; got[k] = [m[2].replace(/[−–]/, '-'), un || UNIT[k]]; out += rest.slice(at, m.index); at = list.lastIndex + un.length; list.lastIndex = at; }
  const n = Object.keys(got).length; if (n < 2) return s; out += rest.slice(at); let left = out.toLowerCase().replace(/[,;.?!]/g, ' ');
  const wants = /(?:\b(?:find|calculate|calc|work out|solve for|get|what is|whats|determine)\b\s*)((?:(?:the|value|of|and|&)\s+)*[suvatfm]\b(?:\s*(?:and|&)?\s*(?:the )?[suvatfm]\b)*)|\b([suvatfm])\s*=\s*(?=$|\s)/.exec(left); if (!wants) return s;
  left = left.replace(wants[0], ' ').replace(/\b(?:and|if|given|when|with|please|pls|the)\b/g, ' ').trim(); if (left) return s;
  const ask = [...new Set((wants[1] || wants[2]).replace(/\b(?:the|value|of|and)\b|&/g, ' ').match(/\b[suvatfm]\b/g) || [])].filter((k) => !(k in got)); if (!ask.length) return s;
  const q = (k) => `${got[k][0]} ${got[k][1]}`, Q = (k) => NAME[k] || { f: 'the force', m: 'its mass' }[k];
  if (Object.keys(got).concat(ask).every((k) => 'fma'.includes(k))) return `A block${got.m ? ` of mass ${q('m')}` : ''} on a smooth floor is pushed by a horizontal force${got.f ? ` of ${q('f')}` : ''}${got.a ? ` and accelerates at ${q('a')}` : ''}. Find ${ask.map(Q).join(' and ')}.`;
  if (Object.keys(got).concat(ask).some((k) => !'suvat'.includes(k)) || n !== 3) return s;
  // (slowing down is a deceleration, and said as one; anything else the other way is a motion of its own, and left alone)
  const less = (k) => got[k] && +got[k][0] < 0, slow = less('a'); if (less('u') || less('v') || less('s') || less('t') || (slow && got.u && !(+got.u[0] > 0))) return s; const by = slow ? `${-got.a[0]} ${got.a[1]}` : got.a && q('a');
  const stops = got.v && +got.v[0] === 0; if (stops && got.u && !got.a) return `A particle moving at ${q('u')} slows down uniformly to rest${got.t ? ` in ${q('t')}` : ''}${got.s ? ` in a distance of ${q('s')}` : ''}. Find ${ask.map((k) => (k === 'a' ? 'the deceleration' : Q(k))).join(' and ')}.`;
  return `A particle moves in a straight line with ${[got.u && `initial speed ${q('u')}`, got.v && `final speed ${q('v')}`, got.a && `${slow ? 'deceleration' : 'acceleration'} ${by}`].filter(Boolean).join(' and ')}${got.t ? ` for ${q('t')}` : ''}${got.s ? ` over a distance of ${q('s')}` : ''}. Find ${ask.map(Q).join(' and ')}.`;
}
