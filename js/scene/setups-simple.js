// setups-simple.js — THE SHORTEST QUESTIONS THERE ARE, the ones a GCSE paper opens with and nobody thinks to test: a power
// for so long, a force for so long, the driving force of an engine, the two parts of a force, forces along the compass, a
// weight on a spring, how strong gravity is. Entries as js/scene/setups-more.js reads them; every number finds its place.

import { bodyIn } from './setups-line.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), RAD = Math.PI / 180, root = (x) => (x >= 0 ? [Math.sqrt(x)] : []);
const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);
const E = (says, vars, f, what, roots) => ({ says, vars, f, what, ...(roots ? { roots } : {}) }), F = (of, sym, dir, kind = 'force') => ({ of, sym, kind, dir });
const WORDED = /\btwice\b|\bdoubles?d?\b|\btripled?\b|\bhalf\b|\ba (?:third|quarter|tenth)\b|per ?cent|%|proportional|\bvar(?:ies|iable|ying)\b|\bgraph\b|show that|\bin terms of\b|\bthen\b|efficien/;
const not = (s) => new RegExp(`${WORDED.source}|\\b(?:${s})`), known = (g) => Object.values(g).filter(fin).length;
const settle = (g, asks, n) => { const k = asks.filter((s) => s && !fin(g[s])); return known(g) === n && k.length ? k : null; };
const asked = (t) => t.slice(Math.max(0, t.search(/\b(?:find|calculate|what|how|determine|work out)\b/)));
const MACHINE = /\b(motor|engine|drill|pump|crane|fan|kettle|heater|winch|treadmill|lawnmower|washing machine|toaster|bulb|lamp|mixer|robot|cyclist|runner|athlete|swimmer|rower|weightlifter|horse|car|train|lorry)\b/;

export const SIMPLE = {
  power_time: { what: 'a power P for a time t: the energy E transferred (or the work done)', letters: { P: ['W', 'power'], E: ['J', 'energy transferred'], t: ['s', 'time'] }, eqs: [E('E = Pt', ['E', 'P', 't'], (q) => q.E - q.P * q.t, 'so much each second')],
    has: /\bpower\b|\bk?W\b|watts?|kilowatts?|\benergy\b|\bwork\b/i, not: not('mass|kg|force|speed|height|slope|lifts?|raises?|climbs?|velocity|spring|kinetic|potential|resist\\w*|friction|current|volt\\w*|temperature|distance|cost'), read: ({ q, t, ask }) => {
      const g = { P: q.take('power'), E: q.take('energy'), t: q.take('time') }, asks = settle(g, [/power/.test(ask) && 'P', /energy|\bwork\b/.test(ask) && 'E', /how long|\btime\b/.test(ask) && 't'], 2);
      return asks && { given: g, asks: asks.slice(0, 1), says: { E: /\bwork\b/.test(t) ? 'work done' : 'energy transferred' }, things: [['A', MACHINE.exec(t)?.[1] || 'motor', 'floor']], arrows: [] }; } },

  engine_force: { what: 'an engine of power P driving at a steady speed v: its driving force D, equal to all that resists it', letters: { P: ['W', 'power'], D: ['N', 'driving force'], v: ['m s^-1', 'speed'] }, eqs: [E('P = Dv', ['P', 'D', 'v'], (q) => q.P - q.D * q.v, 'force × speed')],
    has: /\bpower\b|\bk?W\b/i, not: not('mass|kg|accelerat\\w*|slope|hill|°|incline|lifts?|raises?|climbs?|vertical\\w*|height|energy|seconds?|\\d s\\b'), read: ({ q, t, ask }) => {
      const g = { P: q.take('power'), D: q.take('force'), v: q.take('speed') }, asks = settle(g, [/power/.test(ask) && 'P', /\bforce\b|resist|friction|\bdrag\b/.test(ask) && 'D', /speed|velocity|how fast/.test(ask) && 'v'], 2);
      return asks && { given: g, asks: asks.slice(0, 1), says: { D: /driving|engine/.test(ask) || !/resist|drag/.test(t) ? 'driving force' : 'resistance' }, things: [['A', bodyIn(t, 'car'), 'road']], arrows: [F('A', 'D', 'right'), F('A', 'v', 'right', 'velocity')] }; } },

  push_time: { what: 'a force F for a time t: the impulse I it gives', letters: { F: ['N', 'force'], t: ['s', 'time'], I: ['N s', 'impulse'] }, eqs: [E('I = Ft', ['I', 'F', 't'], (q) => q.I - q.F * q.t, 'force × the time it acts')],
    has: /\bimpulse\b|change (?:in|of) (?:its )?momentum/, not: not('mass|kg|speed|velocity|m\\/s|rebounds?|bounces?|resist\\w*'), read: ({ q, t, ask }) => {
      const g = { F: q.take('force'), t: q.take('time'), I: q.take('impulse') ?? q.take('momentum') }, asks = settle(g, [/impulse|momentum/.test(ask) && 'I', /\bforce\b/.test(ask) && 'F', /how long|\btime\b/.test(ask) && 't'], 2);
      return asks && { given: g, asks: asks.slice(0, 1), things: [['A', bodyIn(t, 'ball'), 'floor']], arrows: [F('A', 'F', 'right')] }; } },

  given_impulse: { what: 'a mass m given an impulse I: its speed goes from u to v', letters: { m: ['kg', 'mass'], u: ['m s^-1', 'speed before'], v: ['m s^-1', 'speed after'], I: ['N s', 'impulse'] }, eqs: [E('I = mv - mu', ['I', 'm', 'v', 'u'], (q) => q.I - q.m * (q.v - q.u), 'the change in its momentum')],
    has: /\bimpulse\b/, not: not('rebounds?|bounces?|opposite|back|wall|°|height|falls?|dropped|string|collid\\w*|collision|two|force|time|angle|right angles|perpendicular'), read: ({ q, t, ask }) => {
      if (q.count('mass') !== 1 || q.count('speed') > 2) return null; const rest = /\bat rest\b|stationary|from rest/.test(t), m = q.take('mass'), I = q.take('impulse'), v1 = q.take('speed'), v2 = q.take('speed'); if (rest && fin(v2)) return null;
      const g = { m, I, ...(rest ? { u: 0, v: v1 } : { u: v1, v: v2 }) }, asks = settle(g, [/impulse/.test(ask) && 'I', /speed|velocity|how fast/.test(ask) && 'v', /\bmass\b/.test(ask) && 'm'], 3); if (!asks) return null;
      return { given: g, asks: asks.slice(0, 1), things: [['A', bodyIn(t, 'ball'), 'floor']], arrows: [F('A', 'v', 'right', 'velocity')] }; } },

  weight_on_spring: { what: 'a weight W hanging at rest on a spring of stiffness k, extension x', letters: { W: ['N', 'weight'], T: ['N', 'pull of the spring'], k: ['N m^-1', 'stiffness'], x: ['m', 'extension'] }, eqs: [E('T = W', ['T', 'W'], (q) => q.T - q.W, 'at rest'), E('T = kx', ['T', 'k', 'x'], (q) => q.T - q.k * q.x, 'Hooke’s law')],
    has: /\bspring\b/, not: not('mass|kg|original|natural|length of|oscillat\\w*|speed|two springs|parallel|series|slope|energy|limit|lift'), read: ({ q, t, ask }) => {
      if (!/hang|hung|suspend|weight|load/.test(t) || q.count('length') > 1) return null; const g = { W: q.take('force'), k: q.take('stiff'), x: q.take('length') }, asks = settle(g, [/spring constant|stiff/.test(ask) && 'k', /weight|load|force/.test(ask) && 'W', /exten|stretch|how far/.test(ask) && 'x'], 2);
      return asks && { given: g, asks: asks.slice(0, 1), things: [['A', bodyIn(t, 'load'), 'string']], arrows: [F('A', 'T', 'up'), F('A', 'W', 'down')] }; } },

  gravity_here: { what: 'something of mass m weighing W: the strength of gravity gf where it is', letters: { m: ['kg', 'mass'], W: ['N', 'weight'], gf: ['N kg^-1', 'gravitational field strength'] }, eqs: [E('W = m g_f', ['W', 'm', 'gf'], (q) => q.W - q.m * q.gf, 'newtons on each kilogram')],
    has: /gravitational field strength|strength of gravity|acceleration (?:of free fall|due to gravity)|value of g\b|\bfind g\b/, not: not('height|speed|time|falls?|dropped|orbit\\w*|radius|pendulum'), read: ({ q, t }) => {
      const g = { m: q.take('mass'), W: q.take('force') }; if (known(g) !== 2) return null; return { given: g, asks: ['gf'], things: [['A', bodyIn(t, 'rock'), 'floor']], arrows: [F('A', 'W', 'down')] }; } },

  force_parts: { what: 'a force F at theta to the horizontal, in two parts: Fx along and Fy up', letters: { F: ['N', 'force'], theta: ['°', 'angle to the horizontal'], Fx: ['N', 'horizontal component'], Fy: ['N', 'vertical component'] }, eqs: [E('F_x = F cos(theta)', ['Fx', 'F', 'theta'], (q) => q.Fx - q.F * cos(q.theta), 'the part along'), E('F_y = F sin(theta)', ['Fy', 'F', 'theta'], (q) => q.Fy - q.F * sin(q.theta), 'the part up')],
    has: /\bcomponents?\b|\bresolve\b/, not: not('mass|kg|slope|plane|incline|resultant|equilibrium|two forces|three|friction|speed|velocity|bearing|weight|normal'), read: ({ q, t, ask }) => {
      if (q.count('force') !== 1 || q.count('angle') !== 1) return null; const F0 = q.take('force'), a = q.take('angle'), th = /to the vertical/.test(t) ? 90 - a : a, H = /horizontal(?:ly)? (?:and|component|part)|component (?:along|in) the horizontal|horizontal and vertical/.test(ask), V = /vertical(?:ly)? (?:and|component|part)|and vertical/.test(ask); if (!(th > 0 && th < 90)) return null;
      return { given: { F: F0, theta: th }, asks: H === V ? ['Fx', 'Fy'] : H ? ['Fx'] : ['Fy'], things: [['A', bodyIn(t, 'block'), 'floor']], arrows: [F('A', 'F', th), F('A', 'Fx', 'right'), F('A', 'Fy', 'up')] }; } },

  velocity_parts: { what: 'a velocity V at theta to the horizontal, in two parts: Vx along and Vy up', letters: { V: ['m s^-1', 'speed'], theta: ['°', 'angle to the horizontal'], Vx: ['m s^-1', 'horizontal component'], Vy: ['m s^-1', 'vertical component'] }, eqs: [E('V_x = V cos(theta)', ['Vx', 'V', 'theta'], (q) => q.Vx - q.V * cos(q.theta), 'the part along'), E('V_y = V sin(theta)', ['Vy', 'V', 'theta'], (q) => q.Vy - q.V * sin(q.theta), 'the part up')],
    has: /\bcomponents?\b|\bresolve\b/, not: not('mass|kg|slope|plane|force|time|height|far|range|after|wind|river|bearing|north|east|collid\\w*'), read: ({ q, t }) => {
      if (q.count('speed') !== 1 || q.count('angle') !== 1) return null; const V = q.take('speed'), a = q.take('angle'), th = /to the vertical/.test(t) ? 90 - a : a; if (!(th > 0 && th < 90)) return null;
      return { given: { V, theta: th }, asks: ['Vx', 'Vy'], things: [['A', bodyIn(t, 'ball'), 'air']], arrows: [F('A', 'V', th, 'velocity'), F('A', 'Vx', 'right', 'velocity'), F('A', 'Vy', 'up', 'velocity')] }; } },

  compass_forces: { what: 'two forces F1 and F2 at right angles along the compass: their resultant R at an angle beta to F1', letters: { F1: ['N', 'first force'], F2: ['N', 'second force'], R: ['N', 'resultant'], beta: ['°', 'angle to the first force'] }, eqs: [E('R^2 = F_1^2 + F_2^2', ['R', 'F1', 'F2'], (q) => q.R * q.R - q.F1 * q.F1 - q.F2 * q.F2, 'at right angles', { R: (q) => root(q.F1 * q.F1 + q.F2 * q.F2) }), E('tan(beta) = F_2/F_1', ['beta', 'F1', 'F2'], (q) => Math.tan(q.beta * RAD) - q.F2 / q.F1, 'its direction', { beta: (q) => [Math.atan2(q.F2, q.F1) / RAD] })],
    has: /\bresultant\b/, not: not('mass|kg|speed|velocity|three|bearing|°|accelerat\\w*|north-?(?:east|west)|south-?(?:east|west)'), read: ({ q, t }) => {
      const d = [...t.matchAll(/\b(north|south|east|west|up|down|left|right|upwards|downwards)\b(?! angles?)/g)].map((m) => ({ no: 90, up: 90, so: 270, do: 270, ea: 0, ri: 0, we: 180, le: 180 })[m[1].slice(0, 2)]); if (d.length !== 2 || q.count('force') !== 2 || (Math.abs(d[0] - d[1]) % 180) !== 90) return null;
      const g = { F1: q.take('force'), F2: q.take('force') }, R = ((d[1] - d[0] + 540) % 360) - 180, b = Math.atan2(g.F2, g.F1) / RAD; return { given: g, asks: ['R', 'beta'], things: [['A', bodyIn(t, 'block'), 'floor']], arrows: [F('A', 'F1', d[0]), F('A', 'F2', d[1]), F('A', 'R', d[0] + Math.sign(R) * b)] }; } },

  work_slant: { what: 'a force F at theta to the way something goes, over a distance s: work done E', letters: { F: ['N', 'force'], theta: ['°', 'angle to the way it goes'], s: ['m', 'distance'], E: ['J', 'work done'] }, eqs: [E('E = Fs cos(theta)', ['E', 'F', 's', 'theta'], (q) => q.E - q.F * q.s * cos(q.theta), 'only the part of the force along the way it goes')],
    has: /\bwork\b/, not: not('mass|kg|slope|plane|incline|hill|ramp|friction|resist\\w*|power|seconds?|speed|vertical|lift|height'), read: ({ q, t, ask }) => {
      const g = { F: q.take('force'), theta: q.take('angle'), s: q.take('length'), E: q.take('energy') }, asks = settle(g, [/\bwork\b/.test(ask) && 'E', /\bforce\b|tension|pull/.test(ask) && 'F', /how far|distance/.test(ask) && 's'], 3); if (!asks || !fin(g.theta)) return null;
      return { given: g, asks: asks.slice(0, 1), things: [['A', /\b(?:pulls?|pulling|pushes|pushing|drags?|dragging|tows?|towing) (?:an?|the|his|her|their) (?:heavy |loaded )?([a-z]+)/.exec(t)?.[1] || bodyIn(t, 'block'), 'floor']], arrows: [F('A', 'F', g.theta)] }; } },

  skids: { what: 'a mass m stopped from speed v: the work E done on it to take all its kinetic energy', letters: { m: ['kg', 'mass'], v: ['m s^-1', 'speed at first'], E: ['J', 'work done'] }, eqs: [E('E = (1/2)m v^2', ['E', 'm', 'v'], (q) => q.E - 0.5 * q.m * q.v * q.v, 'all its kinetic energy', { v: (q) => root((2 * q.E) / q.m) })],
    has: /\bwork\b|energy (?:is )?(?:lost|transferred|dissipated)/, not: not('slope|°|hill|height|distance|force of|power|metres|falls?|collid\\w*'), read: ({ q, t, ask }) => {
      if (!/\b(?:halt|stops?|stopped|rest|stopping|standstill)\b/.test(t) || /from rest/.test(t) || q.count('length') || q.count('time') || q.count('force')) return null; const g = { m: q.take('mass'), v: q.take('speed'), E: q.take('energy') }, asks = settle(g, [/\bwork\b|energy/.test(ask) && 'E', /speed|how fast/.test(ask) && 'v'], 2);
      return asks && { given: g, asks: asks.slice(0, 1), says: { E: /friction/.test(t) ? 'work done by friction' : /brak/.test(t) ? 'work done by the brakes' : 'work done' }, things: [['A', bodyIn(t, 'car'), 'road']], arrows: [F('A', 'v', 'right', 'velocity')] }; } },

  rests_on: { what: 'a mass m at rest on a level table or floor: its weight W, and the normal reaction N that balances it', letters: { m: ['kg', 'mass'], g: ['m s^-2', 'gravity'], W: ['N', 'weight'], N: ['N', 'normal reaction'] }, eqs: [E('W = mg', ['W', 'm', 'g'], (q) => q.W - q.m * q.g, 'its weight'), E('N = W', ['N', 'W'], (q) => q.N - q.W, 'at rest, so the two balance')],
    has: /normal (?:contact )?(?:reaction|force)|\breaction\b|push of the (?:table|floor)|contact force/, not: not('slope|°|incline|lift|accelerat\\w*|pull\\w*|push(?:es|ed|ing)|string|rope|wall|ladder|supports?|friction|speed|on top|stack\\w*|two|height|circle|bend|bridge'), read: ({ q, t }) => {
      if (!/\b(?:rests?|resting|sits?|sitting|stands?|standing|lies|lying|placed|stationary|at rest)\b/.test(t) && !/\bon (?:a|the|her|his) (?:[a-z]+ )?(?:table|desk|shelf|bench|worktop|floor|counter)\b/.test(t)) return null; const g = { m: q.take('mass'), W: undefined }; if (!fin(g.m)) g.W = q.take('force'); if (known(g) !== 1) return null; const on = /\b(table|desk|shelf|bench|worktop)\b/.test(t) ? 'table' : 'floor';
      return { given: g, asks: ['N'], things: [['A', /\bbags? of ([a-z]+)/.exec(t)?.[0] || bodyIn(t, 'block'), on]], arrows: [F('A', 'W', 'down'), F('A', 'N', 'up')] }; } },

  opposed: { what: 'two forces the opposite way to each other, F1 the larger and F2 the smaller: their resultant R', letters: { F1: ['N', 'larger force'], F2: ['N', 'smaller force'], R: ['N', 'resultant, the larger force’s way'] }, eqs: [E('R = F_1 - F_2', ['R', 'F1', 'F2'], (q) => q.R - (q.F1 - q.F2), 'one against the other')],
    has: /\bresultant\b|\bnet force\b|overall force/, not: not('mass|kg|°|accelerat\\w*|speed|velocity|three|equilibrium|north|south|east|west|right angles|perpendicular'), read: ({ q, t }) => {
      if (!/opposite|\bleft\b[^]*\bright\b|\bright\b[^]*\bleft\b|forwards?[^]*(?:backwards?|resist|drag|friction)|(?:resist|drag|friction)[^]*forwards?|against each other|tug of war|thrust[^]*(?:drag|resist)|driving[^]*(?:drag|resist|friction)/.test(t) || q.count('force') !== 2) return null;
      const a = q.take('force'), b = q.take('force'); return { given: { F1: Math.max(a, b), F2: Math.min(a, b) }, asks: ['R'], things: [['A', bodyIn(t, /people|team|children|boys|girls|dogs|tug/.test(t) ? 'rope' : 'block'), 'floor']], arrows: [F('A', 'F1', 'right'), F('A', 'F2', 'left')] }; } },

  lands_with: { what: 'a mass m come down a height h from rest: kinetic energy Ek as it lands, speed v', letters: { m: ['kg', 'mass'], g: ['m s^-2', 'gravity'], h: ['m', 'height'], Ep: ['J', 'potential energy at the start'], Ek: ['J', 'kinetic energy as it lands'], v: ['m s^-1', 'speed as it lands'], p: ['kg m s^-1', 'momentum as it lands'] }, eqs: [E('p = mv', ['p', 'm', 'v'], (q) => q.p - q.m * q.v, 'mass times speed'), E('E_p = mgh', ['Ep', 'm', 'g', 'h'], (q) => q.Ep - q.m * q.g * q.h, 'the energy its height gives it'), E('E_k = E_p', ['Ek', 'Ep'], (q) => q.Ek - q.Ep, 'falling, all of it becomes kinetic energy'), E('E_k = (1/2)m v^2', ['Ek', 'm', 'v'], (q) => q.Ek - 0.5 * q.m * q.v * q.v, 'its speed', { v: (q) => root((2 * q.Ek) / q.m) })],
    has: /kinetic energy|how much energy|potential energy|\bgpe\b|\bmomentum\b/, not: not('slope|°|resist\\w*|friction|bounces?|rebounds?|collides?|impulse|sticks?|spring|thrown|m\\/s|pendulum|swings?|string|rises|ramp|slides?|lost|loses|power|parachut\\w*'), read: ({ q, t }) => {
      if (!/\b(?:falls?|dropped|drops?|jumps? (?:off|down|from)|steps? off|falling|leaps? off|lands?)\b/.test(t) || q.count('length') !== 1) return null; const g = { m: q.take('mass'), h: q.take('length') }; if (known(g) !== 2) return null;
      return { given: g, asks: [/potential|\bgpe\b/.test(asked(t)) && 'Ep', (/kinetic/.test(asked(t)) || !/potential|\bgpe\b|momentum/.test(asked(t))) && 'Ek', /momentum/.test(asked(t)) && 'p', /speed|how fast|velocity/.test(asked(t)) && 'v'].filter(Boolean), things: [['A', bodyIn(t, 'ball'), 'air']], arrows: [F('A', 'v', 'down', 'velocity')] }; } },
};

/** "a stone falls for 3 s: how far, how fast": a fall by its time, as a scene from the height that takes it so long */
export function fallsFor(t, raw, { taker, g = 9.8 }) {
  if (!/\bfalls?\b|\bfalling\b|\bdropped\b|\bfell\b/.test(t) || /m\/s|mass|kg|°|slope|thrown|projected|resistance|terminal|parachut|balloon|helicopter|later|another|second (?:stone|ball)|sound|heard|splash|during|last|water|bounc|total/.test(t)) return null;
  const far = /\b(?:falls?|falling|fell)(?: freely)?(?: from rest)?(?: through| a distance of| for| a height of)? ([\d.]+) ?m\b/.exec(t); if (far && /speed|velocity|how fast|how long|\btime\b/.test(asked(t))) { const q0 = taker(raw), h = q0.take('length'), who0 = bodyIn(t, 'stone'); if (!(h > 0) || q0.left()) return null; const as = [/how long|\btime\b/.test(asked(t)) && { q: 'time', thing: who0, at: { distance: h } }, /speed|velocity|how fast/.test(asked(t)) && { q: 'speed', thing: who0, at: { distance: h } }].filter(Boolean), more = /before|then|until|bungee|rope|parachute/.test(t) ? 1.35 : 1; return { setup: 'falls_by', scene: { course: [{ piece: 'ground', is: 'grass' }], things: [{ id: who0, is: who0, start: more > 1 ? { air: +(h * more).toFixed(4) } : { at: 'ground.start', height: h }, launch: { speed: 0, dir: 'down' } }], asks: more > 1 ? as : as.map((a) => ({ ...a, at: 'lands' })) } }; }
  const q = taker(raw); if (q.count('time') !== 1 || q.count('length')) return null; const T = q.take('time'); if (!(T > 0) || q.left()) return null;
  const ask = t.slice(Math.max(0, t.search(/\b(?:find|calculate|what|how|determine|work out)\b/))), who = bodyIn(t, 'stone');
  const asks = [/how far|distance|how (?:high|deep|tall)|height|depth/.test(ask) && { q: 'drop', thing: who, at: { time: T } }, /speed|velocity|how fast/.test(ask) && { q: 'speed', thing: who, at: { time: T } }].filter(Boolean); if (!asks.length) return null;
  return { setup: 'falls_for', scene: { course: [{ piece: 'ground', is: 'floor' }], things: [{ id: who, is: who, start: { at: 'ground.start', height: +(0.5 * g * T * T).toFixed(4) }, launch: { speed: 0, dir: 'down' } }], asks } };
}
