// setups-wide.js — MORE OF THE EVERYDAY ONES, found by asking for things nobody had asked for: a plank out over the edge of
// a roof, blocks in a line on their strings, a string that will break, the angle a shot was fired at, somebody drifting
// away from somebody. Entries as js/scene/setups-more.js reads them; every number must find its place.

import { bodyIn } from './setups-line.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x), RAD = Math.PI / 180, root = (x) => (x >= 0 ? [Math.sqrt(x)] : []);
const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);
const E = (says, vars, f, what, roots) => ({ says, vars, f, what, ...(roots ? { roots } : {}) }), F = (of, sym, dir, kind = 'force') => ({ of, sym, kind, dir });
const WORDED = /\btwice\b|\bdoubles?d?\b|\btripled?\b|\bhalf\b|\ba (?:third|quarter|tenth)\b|per ?cent|%|proportional|\bvar(?:ies|iable|ying)\b|\bgraph\b|show that|\bin terms of\b/;
const not = (s) => new RegExp(`${WORDED.source}|\\b(?:${s})`), asked = (t) => t.slice(Math.max(0, t.search(/\b(?:find|calculate|what|when|how|determine|work out|where|at what)\b/)));

/**
 * Which of two bodies is the one at rest (0 or 1), and so which the one speed is said of. By how it is said, not by what is
 * nearest: "an astronaut at rest catches a 2 kg ball moving at 7 m/s" has the ball's mass nearer to "at rest".
 */
export function stillOne(t, ms, speed, rest) {
  const which = [...t.slice(Math.max(0, rest - 60), rest).split(/[.;]/).at(-1).matchAll(/\b(first|former|second|other|latter)\b/g)].at(-1)?.[1]; if (which) return /first|former/.test(which) ? 0 : 1;
  // ("a stationary truck": what comes next; and "a truck at rest, of mass": the same)
  if (/\b(?:an?|the|another|his|her|its|onto|into|with|hits?)\s+(?:initially\s+)?$/.test(t.slice(0, rest)) && /^(?:stationary|still)\s+(?!and\b|when\b)[\da-z]/.test(t.slice(rest))) return rest < ms[0] ? 0 : 1;
  if (speed < ms[1]) return speed < ms[0] && rest > ms[0] && rest < ms[1] ? 0 : rest < ms[0] && speed > ms[0] ? (/\b(?:an?|the)\s(?:[^.]|[.](?=[0-9]))*$/.test(t.slice(rest, speed)) ? 1 : 0) : 1;
  return rest < ms[1] ? 0 : 1;
}

export const WIDE = {
  raised_work: { what: 'a mass m raised a height h in a time t: work done E, power P', letters: { m: ['kg', 'mass'], g: ['m s^-2', 'gravity'], W: ['N', 'weight'], h: ['m', 'height'], t: ['s', 'time'], E: ['J', 'work done'], P: ['W', 'power'] }, eqs: [
    E('W = mg', ['W', 'm', 'g'], (q) => q.W - q.m * q.g, 'its weight'), E('E = Wh', ['E', 'W', 'h'], (q) => q.E - q.W * q.h, 'the work done against gravity'), E('P = E/t', ['P', 'E', 't'], (q) => q.P * q.t - q.E, 'work done each second')],
  has: /\b(?:lift(?:s|ed|ing)?|rais(?:e|es|ed|ing)|climb(?:s|ed|ing)?|hoist(?:s|ed|ing)?|carr(?:y|ies|ied|ying)|(?:runs?|walks?|goes) up|pull(?:s|ed)? up)\b/, not: not('slope|°|ramp|friction|resist\\w*|accelerat\\w*|speeds?|velocity|tension|efficien\\w*|efficiency|kinetic|every|water|pump|along|horizontal\\w*|then|pulley'), read: ({ q, t }) => {
    const ask = asked(t), g = { m: q.take('mass'), h: q.take('length'), t: q.take('time'), P: q.take('power'), E: q.take('energy') }, W = fin(g.m) ? undefined : q.take('force'); if (fin(W)) return null;
    const asks = [/power/.test(ask) && 'P', /work|energy/.test(ask) && 'E', /how long|\btime\b/.test(ask) && 't', /how high|height|how far/.test(ask) && 'h', /\bmass\b|how heavy/.test(ask) && 'm'].filter((k) => k && !fin(g[k])), n = Object.values(g).filter(fin).length; if (!asks.length || n < 2 || n > 3 || (!fin(g.t) && asks.includes('P'))) return null;
    return { given: g, asks, things: [['A', /\b(?:climb|runs? up|walks? up|goes up)/.test(t) ? 'person' : bodyIn(t, 'crate'), 'air']], arrows: [F('A', 'W', 'down')] }; } },

  drift_apart: { what: 'm1 and m2 at rest push off from each other: m2 goes at v2, m1 the other way at v1; D apart after a time t', letters: { m1: ['kg'], m2: ['kg'], v1: ['m s^-1', 'speed of the other'], v2: ['m s^-1', 'speed of the first'], t: ['s', 'time'], D: ['m', 'distance apart'] }, eqs: [
    E('m_1 v_1 = m_2 v_2', ['m1', 'v1', 'm2', 'v2'], (q) => q.m1 * q.v1 - q.m2 * q.v2, 'momentum: none before, so equal and opposite after'), E('D = (v_1 + v_2)t', ['D', 'v1', 'v2', 't'], (q) => q.D - (q.v1 + q.v2) * q.t, 'both going, opposite ways')],
  has: /\b(?:push(?:es)?|pushed)\b(?:[^.]|[.](?=[0-9]))*\b(?:apart|off|away|each other)\b/, not: not('slope|friction|resist|height|angle|°|spring|wall'), read: ({ q, t }) => {
    if (q.count('mass') !== 2 || q.count('speed') !== 1 || !/how far apart|distance (?:between|apart)/.test(t)) return null; const a = q.take('mass'), b = q.take('mass'), v = q.take('speed'), T = q.take('time'); if (!(T > 0) || a === b && /lighter|heavier/.test(t)) return null;
    const second = /\b(?:heavier|larger|bigger)\b/.test(t) ? b > a : /\b(?:lighter|smaller)\b/.test(t) ? b < a : /\bsecond\b/.test(t), [m1, m2] = second ? [a, b] : [b, a], is = /skater/.test(t) ? 'skater' : bodyIn(t, 'person');
    return { given: { m1, m2, v2: v, t: T }, of: { m1: 'A', m2: 'B' }, asks: ['D', 'v1'], things: [['A', is, 'floor'], ['B', is, 'floor']], arrows: [F('A', 'v1', 'left', 'velocity'), F('B', 'v2', 'right', 'velocity')] }; } },

spring_gun: { what: 'a spring of stiffness k squashed by x sends off a mass m along the level: energy E in it, speed v', letters: { m: ['kg', 'mass'], k: ['N m^-1', 'stiffness'], x: ['m', 'compression'], E: ['J', 'energy stored'], v: ['m s^-1', 'speed as it leaves the spring'] }, eqs: [
    E('E = (1/2)k x^2', ['E', 'k', 'x'], (q) => q.E - 0.5 * q.k * q.x * q.x, 'stored in the spring', { x: (q) => root((2 * q.E) / q.k) }), E('E = (1/2)m v^2', ['E', 'm', 'v'], (q) => q.E - 0.5 * q.m * q.v * q.v, 'all of it kinetic as it leaves', { v: (q) => root((2 * q.E) / q.m) })],
  has: /\bspring\b/, not: not('hang\\w*|slope|elastic string|oscillat\\w*|period|friction|rough|resist\\w*|vertical\\w*|upwards?|height|how high|falls?|lands?|angle|°|distance|how far|trolleys|two|table'), read: ({ q, t }) => {
    if (!/compress|squash|pushed (?:in|back)/.test(t) || !/fires?|fired|launch|shoots?|released|let go|pushes|sends?/.test(t)) return null; const m = q.take('mass'), k = q.take('stiff'), x = q.take('length'), v = q.take('speed'); if (![m, k].every((a) => a > 0) || fin(x) === fin(v)) return null; const ask = asked(t);
    return { given: { m, k, x, v }, asks: [!fin(v) && /speed|velocity|how fast/.test(ask) && 'v', !fin(x) && /compress|squash/.test(ask) && 'x', /energy/.test(ask) && 'E'].filter(Boolean), things: [['A', bodyIn(t.replace(/\ba spring\b/, 'it'), 'ball'), 'table']], arrows: [F('A', 'v', 'right', 'velocity')] }; } },

  cable_strut: { what: 'a weight W at the end of a level strut held up by a cable at theta to the horizontal: tension T, thrust C along the strut', letters: { W: ['N', 'weight'], m: ['kg', 'mass'], g: ['m s^-2'], theta: ['°', 'angle of the cable'], T: ['N', 'tension in the cable'], C: ['N', 'thrust in the strut'] }, eqs: [
    E('W = mg', ['W', 'm', 'g'], (q) => q.W - q.m * q.g, 'its weight'), E('T sin(theta) = W', ['T', 'theta', 'W'], (q) => q.T * sin(q.theta) - q.W, 'up and down, where the cable, the strut and the load meet'), E('C = T cos(theta)', ['C', 'T', 'theta'], (q) => q.C - q.T * cos(q.theta), 'along the strut')],
  has: /\b(?:strut|bracket|light rod|light beam|boom)\b/, not: not('uniform|hinge|friction|accelerat|two cables|vertical strut|to the (?:wall|vertical)'), read: ({ q, t }) => {
    if (!/cable|rope|chain|wire|string|tie/.test(t) || !/horizontal (?:light )?(?:strut|bracket|rod|beam|boom)/.test(t)) return null; const th = q.take('angle'), m = q.take('mass'), W = fin(m) ? undefined : q.take('force'); if (!(th > 0 && th < 90) || (!fin(m) && !fin(W))) return null;
    return { given: { theta: th, m, W }, spare: fin(m) ? null : { m: W / 9.8 }, asks: ['T', 'C'], things: [['A', bodyIn(t, (/\b(sign|lamp|lantern|basket|bell|flower basket|load)\b/.exec(t) || [])[1] || 'sign'), 'strut']], arrows: [F('A', 'W', 'down'), F('A', 'T', 180 - th), F('A', 'C', 'right')] }; } },

    sent_off: { what: 'a mass m sent off from rest by an average force F over a distance s: energy E given to it, speed v', letters: { m: ['kg', 'mass'], F: ['N', 'average force'], s: ['m', 'distance it acts over'], E: ['J', 'energy given'], v: ['m s^-1', 'speed it leaves at'] }, eqs: [
    E('E = Fs', ['E', 'F', 's'], (q) => q.E - q.F * q.s, 'the work done on it'), E('E = (1/2)m v^2', ['E', 'm', 'v'], (q) => q.E - 0.5 * q.m * q.v * q.v, 'all of it kinetic', { v: (q) => root((2 * q.E) / q.m) })],
  has: /\b(?:bow|arrow|catapult|crossbow|barrel|gun|rifle|cannon|dart|sling|slingshot|javelin|shot)\b/, not: not('slope|friction|resist|height|vertically|angle|°|block|target|recoil|time|seconds|above'), read: ({ q, t }) => {
    if (!/force/.test(t) || !/leaves?|leaving|fired|launched|released|thrown|speed/.test(t)) return null; const m = q.take('mass'), P = q.take('force'), s = q.take('length'), v = q.take('speed'); if (!(m > 0) || !(s > 0) || fin(P) === fin(v)) return null; const ask = asked(t);
    return { given: { m, F: P, s, v }, asks: [!fin(v) && /speed|velocity|how fast/.test(ask) && 'v', !fin(P) && /force/.test(ask) && 'F', /energy|work/.test(ask) && 'E'].filter(Boolean), things: [['A', /arrow|\bbow\b/.test(t) ? 'arrow' : bodyIn(t, 'ball'), 'air']], arrows: [F('A', 'F', 'right'), F('A', 'v', 'right', 'velocity')] }; } },

  run_between: { what: 'on a smooth track from a height h1 at speed u to a height h2: speed v there', letters: { u: ['m s^-1', 'speed at the first'], h1: ['m', 'first height'], h2: ['m', 'second height'], g: ['m s^-2'], v: ['m s^-1', 'speed there'] }, eqs: [
    E('v^2 = u^2 + 2g(h_1 - h_2)', ['v', 'u', 'g', 'h1', 'h2'], (q) => q.v * q.v - q.u * q.u - 2 * q.g * (q.h1 - q.h2), 'energy: what it loses in height it gains in speed', { v: (q) => root(q.u * q.u + 2 * q.g * (q.h1 - q.h2)), u: (q) => root(q.v * q.v - 2 * q.g * (q.h1 - q.h2)) })],
  has: /\b(?:roller-?\s?coaster|track|slide|skate\w*|half-?\s?pipe|hill|toboggan|cart|ride)\b/, not: not('friction (?!is (?:negligible|ignored))|rough|resist|°|angle|loop|radius|time|seconds|force|power|average|landing|lands|leaves|kinetic'), read: ({ q, t }) => {
    if (!/smooth|frictionless|no friction|friction is (?:negligible|ignored)|ignor\w* friction/.test(t) || !/above the (?:ground|bottom)|height|high/.test(t) || q.count('length') !== 2) return null; q.take('mass'); const h1 = q.take('length'), h2 = q.take('length'), s = q.take('speed'), u = fin(s) ? s : /from rest|at rest|stationary|released/.test(t) ? 0 : undefined; if (!fin(u) || u * u + 2 * 9.8 * (h1 - h2) < 0 || !/speed|velocity|how fast/.test(asked(t))) return null;
    return { given: { u, h1, h2 }, asks: ['v'], things: [['A', /roller/.test(t) ? 'roller coaster car' : bodyIn(t, 'child'), 'track']], arrows: [F('A', 'v', 'right', 'velocity')] }; } },

  blocks_in_line: { what: 'm1, m2 and m3 in a line on a smooth level surface, joined by strings, m1 in front pulled by P: acceleration a, tension T1 behind m1, T2 in front of m3', letters: { m1: ['kg', 'mass in front'], m2: ['kg', 'mass in the middle'], m3: ['kg', 'mass at the back'], P: ['N', 'pulling force'], a: ['m s^-2', 'acceleration'], T1: ['N', 'tension behind the front one'], T2: ['N', 'tension in front of the last'] }, eqs: [
    E('P = (m_1 + m_2 + m_3)a', ['P', 'm1', 'm2', 'm3', 'a'], (q) => q.P - (q.m1 + q.m2 + q.m3) * q.a, 'all of them together'), E('P - T_1 = m_1 a', ['P', 'T1', 'm1', 'a'], (q) => q.P - q.T1 - q.m1 * q.a, 'the one in front'), E('T_2 = m_3 a', ['T2', 'm3', 'a'], (q) => q.T2 - q.m3 * q.a, 'the last one')],
  has: /\b(?:joined|connected|attached|linked|tied)\b/, not: not('pulley|slope|plane inclined|inclined|rough|friction(?!less)|resist|hang|vertical|collid|tow-?bar|car|train|engine|°'), read: ({ q, t }) => {
    if (!/\bthree\b/.test(t) || !/smooth|frictionless/.test(t) || !/string|rope|cord/.test(t) || q.count('mass') < 3) return null; const P = q.take('force'), a = q.take('mass'), b = q.take('mass'), c = q.take('mass'), d = q.take('mass'); if (!(P > 0) || ![a, b, c].every((x) => x > 0) || d === b) return null;
    // (which end is pulled: said by its mass; else the last named goes in front, as it is mostly drawn)
    const front = d === a ? 'a' : 'c', [m1, m2, m3] = front === 'a' ? [a, b, c] : [c, b, a], ask = asked(t); if (fin(d) && d !== a && d !== c) return null; if (!fin(d)) return null;
    return { given: { m1, m2, m3, P }, asks: [/accelerat/.test(ask) && 'a', /tension/.test(ask) && 'T1', /tension/.test(ask) && 'T2'].filter(Boolean), things: [['A', bodyIn(t, 'block'), 'table']], arrows: [F('A', 'P', 'right')] }; } },

  over_edge: { what: 'a uniform plank (length L, mass m) lying on a flat roof with a length o out over the edge, a mass M a distance x out along it as it is about to tip', letters: { L: ['m', 'length of the plank'], m: ['kg', 'mass of the plank'], g: ['m s^-2'], o: ['m', 'length over the edge'], M: ['kg', 'mass on it'], x: ['m', 'how far out it can go'] }, eqs: [
    E('Mg x = mg(L/2 - o)', ['M', 'x', 'm', 'L', 'o', 'g'], (q) => q.M * q.x - q.m * (q.L / 2 - q.o), 'moments about the edge, the instant it tips: the roof pushes nowhere else')],
  has: /\b(?:overhang\w*|sticks? out|projects?|extends?|protrud\w*|over the (?:edge|side)|beyond the edge)\b/, not: not('support|hinge|rope|string|°|angle|bolt|held|slid'), read: ({ q, t }) => {
    if (!/\b(?:plank|beam|board|rod|scaffold|ruler)\b/.test(t) || !/\b(?:tips?|tipping|topples?|tilt\w*|balance|overturn\w*)\b/.test(t)) return null; const m = q.take('mass'), M = q.take('mass'); if (![m, M].every((x) => x > 0)) return null;
    const o = q.take('length', /(?:overhang\w*|out|project\w*|extends?|protrud\w*|over|beyond)(?:[^.,]|[.](?=[0-9])){0,40}$/), L = q.take('length'); if (!(L > 0) || !(o > 0) || o >= L / 2) return null; const x = (m * (L / 2 - o)) / M; if (x > o) return null;   // (it never tips: somebody else's question)
    return { given: { L, m, o, M }, asks: ['x'], things: [['A', 'plank', 'roof'], ['B', (/\b(cat|dog|man|woman|boy|girl|child|builder|person|squirrel|pigeon|worker|painter|pirate|monkey|penguin|student|bird)\b/.exec(t) || [])[1] || 'person', 'plank']], arrows: [] }; } },

  string_limit: { what: 'a mass m whirled on a string of length r in a level circle on or over a smooth surface: the string bears a tension F and no more, so the greatest speed v (omega radians a second)', letters: { m: ['kg', 'mass'], r: ['m', 'length of the string'], F: ['N', 'greatest tension'], v: ['m s^-1', 'greatest speed'], omega: ['rad s^-1', 'greatest angular speed'] }, eqs: [
    E('F = (m v^2)/r', ['F', 'm', 'v', 'r'], (q) => q.F - (q.m * q.v * q.v) / q.r, 'the tension is all that turns it', { v: (q) => root((q.F * q.r) / q.m) }), E('v = r omega', ['v', 'r', 'omega'], (q) => q.v - q.r * q.omega, 'round the circle')],
  has: /\bhorizontal circle\b/, not: not('vertical|cone|conical|°|angle|hanging|friction|rough|elastic|revolutions?'), read: ({ q, t }) => {
    if (!/string|rope|cord|chain|wire/.test(t) || !/break|snap|greatest|maximum|withstand|bear/.test(t)) return null; const m = q.take('mass'), r = q.take('length'), T = q.take('force'); if (![m, r, T].every((x) => x > 0)) return null; const ask = asked(t);
    return { given: { m, r, F: T }, asks: [/angular/.test(ask) ? 'omega' : /speed|how fast|velocity/.test(ask) && 'v'].filter(Boolean), things: [['A', (/\b(stone|ball|conker|bucket|yo-?yo|hammer|key|shoe|toy plane|cat|sock|rock|bead|apple|teddy bear|bob)\b/.exec(t) || [])[1] || bodyIn(t, 'stone'), 'string']], arrows: [F('A', 'F', 'left')], motion: [{ of: 'A', kind: 'circle', r: 'r', v: 'v' }] }; } },

  round_fast: { what: 'round a circle of radius r at a speed v: acceleration a to the centre, once round in T', letters: { v: ['m s^-1', 'speed'], r: ['m', 'radius'], a: ['m s^-2', 'acceleration to the centre'], T: ['s', 'time for one turn'] }, eqs: [E('a = v^2/r', ['a', 'v', 'r'], (q) => q.a - (q.v * q.v) / q.r, 'towards the centre', { v: (q) => root(q.a * q.r) }), E('T = (2 pi r)/v', ['T', 'r', 'v'], (q) => q.T - (2 * Math.PI * q.r) / q.v, 'once round')],
  has: /\b(?:orbit\w*|satellite|circles)\b/, not: not('mass|force|electron|above the|height|altitude|energy|escape|vertical'), read: ({ q, t }) => {
    const v = q.take('speed'), r = q.take('length'); if (!(v > 0) || !(r > 0)) return null; const ask = asked(t); return { given: { v, r }, asks: [/accelerat/.test(ask) && 'a', /period|how long|\btime\b/.test(ask) && 'T'].filter(Boolean), things: [['A', bodyIn(t, 'satellite'), 'space']], arrows: [F('A', 'v', 'up', 'velocity')], motion: [{ of: 'A', kind: 'circle', r: 'r', v: 'v' }] }; } },

  range_angle: { what: 'something fired at u over level ground lands R away: the angle theta it was fired at, or the steeper one phi', letters: { u: ['m s^-1', 'speed it is fired at'], R: ['m', 'range'], g: ['m s^-2'], theta: ['°', 'angle to the horizontal'], phi: ['°', 'or, steeper'] }, eqs: [
    E('sin(2theta) = (gR)/u^2', ['theta', 'g', 'R', 'u'], (q) => sin(2 * q.theta) - (q.g * q.R) / (q.u * q.u), 'the range on the level, R = u² sin 2θ/g', { theta: (q) => { const s = (q.g * q.R) / (q.u * q.u); return s <= 1 ? [Math.asin(s) / RAD / 2] : []; } }), E('phi = 90 - theta', ['phi', 'theta'], (q) => q.phi + q.theta - 90, 'the other angle with the same range')],
  has: /\b(?:fired|kicked|hit|thrown|launched|projected|struck|shot)\b/, not: not('cliff|above|below|slope|tower|wall|building|mass|force|vertically|height|bounce|wind|°'), read: ({ q, t }) => {
    if (!/\bangle/.test(asked(t)) || !/lands?|range|away|horizontal (?:ground|distance)/.test(t)) return null; const u = q.take('speed'), R = q.take('length'); if (!(u > 0) || !(R > 0) || (9.8 * R) / (u * u) > 1) return null; return { given: { u, R }, asks: ['theta', 'phi'], things: [['A', bodyIn(t, 'ball'), 'air']], arrows: [F('A', 'u', 45, 'velocity')] }; } },

  onto_higher: { what: 'something sent off at u at theta comes down on ground h higher than where it started: time t, x along', letters: { u: ['m s^-1', 'speed it is sent off at'], theta: ['°', 'angle to the horizontal'], g: ['m s^-2'], h: ['m', 'how much higher it lands'], t: ['s', 'time in the air'], x: ['m', 'horizontal distance'] }, eqs: [
    E('h = u sin(theta) t - (1/2)g t^2', ['h', 'u', 'theta', 't', 'g'], (q) => q.h - q.u * sin(q.theta) * q.t + (q.g * q.t * q.t) / 2, 'up, and coming down on to it', { t: (q) => { const w = q.u * sin(q.theta), d = w * w - 2 * q.g * q.h; return d >= 0 ? [(w + Math.sqrt(d)) / q.g] : []; }, theta: () => [], u: () => [] }), E('x = u cos(theta) t', ['x', 'u', 'theta', 't'], (q) => q.x - q.u * cos(q.theta) * q.t, 'along, at a steady speed')],
  has: /\b(?:higher than|above (?:the (?:tee|point|level|place)|where))\b/, not: not('mass|force|wind|slope|wall|clears?|cliff|vertically|greatest|maximum'), read: ({ q, t }) => {
    if (!/\blands?\b|reach/.test(t)) return null; const u = q.take('speed'), th = q.take('angle'), h = q.take('length'), w = u * sin(th); if (!(u > 0) || !(th > 0 && th < 90) || !(h > 0) || w * w <= 2 * 9.8 * h) return null; const ask = asked(t);
    return { given: { u, theta: th, h }, asks: [/how far|distance|range/.test(ask) && 'x', /how long|\btime\b/.test(ask) && 't'].filter(Boolean), things: [['A', /golf/.test(t) ? 'golf ball' : bodyIn(t, 'ball'), 'air']], arrows: [F('A', 'u', th, 'velocity')] }; } },
};

/** does it stop in time? the braking distance, and what is left of the road in front of what it must not hit */
export function shortOf(raw, taker) {
  const t = raw.toLowerCase(); if (!/\b(?:brak\w*|decelerat\w*|slows?)\b/.test(t) || !/\b(?:ahead|in front|away)\b/.test(t) || !/will (?:he|she|it|they|the \w+)|does (?:he|she|it|the \w+)|stopping distance|how (?:far|close)|before/.test(t) || /mass|force|friction|think|reaction|°|slope|hill|two |another/.test(t)) return null;
  const q = taker(raw), v = q.take('speed'), a = q.take('acc'), D = q.take('length', null) ?? undefined; if (!(v > 0) || !(a > 0) || !(D > 0) || q.left()) return null; const who = (/\b(lorry|van|bus|motorbike|motorcyclist|cyclist|train|tram|taxi|truck|tractor|scooter|skater)\b/.exec(t) || [, 'car'])[1], what = (/\b(wall|deer|tree|cat|dog|sheep|cow|barrier|gate|lorry|bus|cone|fallen tree|level crossing|junction|red light|traffic lights?|crossing|hedgehog|duck|badger|fox|child)\b(?=(?:[^.]|[.](?=[0-9]))*\b(?:ahead|in front|away)\b)/.exec(t) || [])[1]; if (!what || what === who || (v * v) / (2 * a) >= D) return null;
  const goal = /wall|tree|barrier|gate|cone|lorry|bus/.test(what); return { setup: 'stops_short', scene: { course: [{ piece: 'ground', is: 'road', ...(goal ? { length: D } : {}) }, ...(goal ? [{ piece: 'box', is: what, gap: 0, height: /tree/.test(what) ? 5 : /cone/.test(what) ? 0.7 : /wall|barrier|gate/.test(what) ? 1.6 : 3, length: /lorry|bus/.test(what) ? 9 : 0.5 }] : [])], things: [{ id: who, is: who, start: { at: 'ground.start' }, moves: { speed: v }, story: [{ do: 'drive', accel: -a, until: 'stops', name: 'braking' }] }], asks: [{ q: 'distance', thing: who, at: 'stops' }] } };
}

/** thrown at an angle from so high up: where it is a while later */
export function whereAfter(raw, taker) {
  const t = raw.toLowerCase(); if (!/\bafter\b/.test(t) || !/°|degrees/.test(t) || !/horizontal/.test(t) || !/height of|above the (?:ground|floor)|from (?:a )?height/.test(t) || !/\b(?:thrown|throws?|kicked|hit|launched|projected|fired|tossed|shot)\b/.test(t) || /mass|force|wind|bounc|two |wall|slope|cliff|tower|building|table|window|greatest|maximum|below/.test(t)) return null;
  const q = taker(raw), v = q.take('speed'), th = q.take('angle'), h = q.take('length'), T = q.take('time'); if (!(v > 0) || !(th > 0 && th < 90) || !(h > 0) || !(T > 0) || q.left()) return null; const w = v * sin(th); if (h + w * T - 4.9 * T * T <= 0) return null; const ask = asked(t), who = bodyIn(t, 'ball'), at = { time: T };
  const asks = [/height|how high/.test(ask) && { q: 'height', thing: who, at, from: 'ground' }, /how far|horizontal distance/.test(ask) && { q: 'distance', thing: who, at, from: 'ground.start' }, /speed|velocity|how fast/.test(ask) && { q: 'speed', thing: who, at }].filter(Boolean); if (!asks.length) return null;
  return { setup: 'where_after', scene: { course: [{ piece: 'ground', is: 'grass' }], things: [{ id: who, is: who, start: { at: 'ground.start', height: h }, launch: { speed: v, angle: th } }], asks } };
}

/** said another way again: a bank that slopes is a slope, a cord over a nail is two cords, a lift going down descends */
export const looser = (s) => s.replace(/\bneeds (?:a speed of |to reach |to be (?:moving|travelling) at )?((?:[^.]|[.](?=[0-9])){1,18}?) to (?:take off|lift off)\b/gi, 'starts from rest and takes off at $1').replace(/\b(?:its|the|a) runway is ((?:[^.]|[.](?=[0-9])){1,14}?)(?: metres)? long\b/gi, (m, d) => `It runs along a distance of ${d}`).replace(/\b(?:least|minimum|smallest) (acceleration|deceleration)(?: (?:it|he|she|they) needs?| needed| required)?/gi, '$1')
  .replace(/^(?=[^]*\b(?:lift|elevator)\b)(?=[^]*\b(?:tension|cable)\b)(?![^]*\b(?:scales?|passenger|man|woman|person|boy|girl|child|student|inside|carr(?:y|ies|ying)|contains?|containing|crate|box|parcel|stands?)\b)[^]*$/i, (all) => all.replace(/\b(?:goods |passenger )?(?:lift|elevator)\b(?! cage)/gi, 'lift cage'))
  .replace(/\bhow many met(?:re|er)s of [a-z]+ can (?:he|she|it|they) clear(?: if (?:he|she|it|they) lands? at the same (?:height|level))?/gi, 'How far does it go before it lands').replace(/\bleaves a ramp at\b(?=(?:[^.]|[.](?=[0-9]))*(?:degrees|°) to the horizontal)/gi, 'is launched at')
  .replace(/\b(?:[a-z-]+ )?(?:bank|driveway|drive|lawn|field|street|path|track|gangway|chute|gully|bridge|road|lane|dune|glacier|slipway|roof|board|tray)(?: (?:sloping|which slopes|that slopes|slanting|tilted|sloped)(?: down)?)? at (?:an angle of )?/gi, 'slope inclined at ')
  .replace(/\blift of (?:total )?mass\b(?=(?:[^.]|[.](?=[0-9]))*\b(?:down|descend\w*)\b)/gi, 'lift cage of mass').replace(/\b(lift cage(?:[^.]|[.](?=[0-9]))*?)\b(?:going|moving|travelling) down(?:wards)?\b/gi, '$1descending')
  .replace(/\bby a (cord|string|wire|rope|chain)\b(?: (?:over|looped over|passing over) (?:a|the) (?:nail|hook|peg))?((?:[^.]|[.](?=[0-9]))*\.) Each (?:half|side|part) of the \1\b/gi, (m, c, rest) => `by two strings${rest} Each string`).replace(/\bfrom a (?:nail|hook|peg) (by two)/gi, '$1');
