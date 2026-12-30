// setups.js — the standard arrangements of mechanics, whole: a load over a pulley, a ladder on a wall, a bend, a
// conical pendulum, a seesaw, a car and its trailer, a lift, a lamp on two ropes, a mass on an elastic string.
//
// A small model picks the right laws for these and then wires them up wrongly: the normal reaction taken as zero, both
// components of a tension resolved with cos. Each arrangement always has the same equations, so here they are written
// once, checked once (test/setups.test.mjs), and used two ways:
//   · by name, as one law of a sketch: { "law": "pulley_table", "bind": { "m1": "m@P", "m2": "m@Q" } };
//   · straight from the words, no model asked, when the question is plainly one of them AND every number in it has
//     been given a place. One number left over and the question is somebody else's: it goes to the reader as before.
//
// The equations are solved by js/scene/laws.js like any others. Nothing here is a worked answer.

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const RAD = Math.PI / 180, sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD), tan = (d) => Math.tan(d * RAD);
/** one equation: how it is written, its letters, f = 0, what it says; roots: a letter it is not a polynomial in */
const E = (says, vars, f, what, roots) => ({ says, vars, f, what, ...(roots ? { roots } : {}) });
const angle = (x) => (x > 0 ? [Math.atan(x) / RAD] : []);

export const SETUPS = {
  pulley: { what: 'two loads hanging over a smooth pulley', letters: ['m1', 'm2', 'g', 'a', 'T'], eqs: [
    E('m_2 g - T = m_2 a', ['m2', 'g', 'T', 'a'], (q) => q.m2 * q.g - q.T - q.m2 * q.a, 'the heavier load going down'),
    E('T - m_1 g = m_1 a', ['m1', 'g', 'T', 'a'], (q) => q.T - q.m1 * q.g - q.m1 * q.a, 'the lighter load going up')] },
  pulley_table: { what: 'm1 on a table (mu, 0 if smooth), joined over a pulley to m2 hanging', letters: ['m1', 'm2', 'mu', 'g', 'R', 'F', 'a', 'T'], eqs: [
    E('R = m_1 g', ['R', 'm1', 'g'], (q) => q.R - q.m1 * q.g, 'the load on the table, up and down'),
    E('F = mu R', ['F', 'mu', 'R'], (q) => q.F - q.mu * q.R, 'friction at its limit'),
    E('m_2 g - T = m_2 a', ['m2', 'g', 'T', 'a'], (q) => q.m2 * q.g - q.T - q.m2 * q.a, 'the hanging load'),
    E('T - F = m_1 a', ['T', 'F', 'm1', 'a'], (q) => q.T - q.F - q.m1 * q.a, 'the load on the table, along it')] },
  pulley_slope: { what: 'm1 on a slope at theta (mu, 0 if smooth), joined over a pulley at the top to m2 hanging, m2 going down', letters: ['m1', 'm2', 'theta', 'mu', 'g', 'R', 'F', 'a', 'T'], eqs: [
    E('R = m_1 g cos(theta)', ['R', 'm1', 'g', 'theta'], (q) => q.R - q.m1 * q.g * cos(q.theta), 'the load on the slope, across it'),
    E('F = mu R', ['F', 'mu', 'R'], (q) => q.F - q.mu * q.R, 'friction at its limit'),
    E('m_2 g - T = m_2 a', ['m2', 'g', 'T', 'a'], (q) => q.m2 * q.g - q.T - q.m2 * q.a, 'the hanging load'),
    E('T - F - m_1 g sin(theta) = m_1 a', ['T', 'F', 'm1', 'g', 'theta', 'a'], (q) => q.T - q.F - q.m1 * q.g * sin(q.theta) - q.m1 * q.a, 'the load on the slope, up it')] },
  tow: { what: 'a driving force D on m1 pulling m2 behind it on the level, resistances R1 and R2, tension T in the bar', letters: ['D', 'm1', 'm2', 'R1', 'R2', 'a', 'T'], eqs: [
    E('D - R_1 - T = m_1 a', ['D', 'R1', 'T', 'm1', 'a'], (q) => q.D - q.R1 - q.T - q.m1 * q.a, 'the one in front'),
    E('T - R_2 = m_2 a', ['T', 'R2', 'm2', 'a'], (q) => q.T - q.R2 - q.m2 * q.a, 'the one behind')] },
  lift: { what: 'a load m held or stood on by a force T, accelerating upwards at a (negative: downwards)', letters: ['m', 'g', 'a', 'T', 'W'], eqs: [
    E('W = mg', ['W', 'm', 'g'], (q) => q.W - q.m * q.g, 'its weight'),
    E('T - W = ma', ['T', 'W', 'm', 'a'], (q) => q.T - q.W - q.m * q.a, 'up and down')] },
  two_ropes: { what: 'a weight held still by two ropes at theta1 and theta2 to the VERTICAL', letters: ['m', 'g', 'W', 'theta1', 'theta2', 'T1', 'T2'], eqs: [
    E('W = mg', ['W', 'm', 'g'], (q) => q.W - q.m * q.g, 'its weight'),
    E('T_1 sin(theta_1) = T_2 sin(theta_2)', ['T1', 'theta1', 'T2', 'theta2'], (q) => q.T1 * sin(q.theta1) - q.T2 * sin(q.theta2), 'side to side'),
    E('T_1 cos(theta_1) + T_2 cos(theta_2) = W', ['T1', 'theta1', 'T2', 'theta2', 'W'], (q) => q.T1 * cos(q.theta1) + q.T2 * cos(q.theta2) - q.W, 'up and down')] },
  ladder: { what: 'a uniform ladder at theta to the ground, rough ground, smooth wall: N at the wall, R and F at the ground', letters: ['m', 'g', 'W', 'L', 'theta', 'N', 'R', 'F', 'mu'], eqs: [
    E('W = mg', ['W', 'm', 'g'], (q) => q.W - q.m * q.g, 'its weight'),
    E('R = W', ['R', 'W'], (q) => q.R - q.W, 'up and down'),
    E('N L sin(theta) = W (L/2) cos(theta)', ['N', 'W', 'theta'], (q) => q.N * tan(q.theta) - q.W / 2, 'moments about its foot', { theta: (q) => angle(q.W / (2 * q.N)) }),
    E('F = N', ['F', 'N'], (q) => q.F - q.N, 'side to side'),
    E('F = mu R', ['F', 'mu', 'R'], (q) => q.F - q.mu * q.R, 'friction at its limit')] },
  bend: { what: 'round a level bend of radius r at speed v, held by friction at its limit', letters: ['v', 'r', 'mu', 'g'], eqs: [
    E('mu g = v^2/r', ['mu', 'g', 'v', 'r'], (q) => q.mu * q.g * q.r - q.v * q.v, 'friction, mu m g, gives the force towards the centre, m v²/r')] },
  banked: { what: 'round a bend banked at theta with no sideways friction', letters: ['v', 'r', 'theta', 'g'], eqs: [
    E('tan(theta) = v^2/(rg)', ['theta', 'v', 'r', 'g'], (q) => q.r * q.g * tan(q.theta) - q.v * q.v, 'R cos θ = mg and R sin θ = mv²/r, divided', { theta: (q) => angle((q.v * q.v) / (q.r * q.g)) })] },
  conical: { what: 'a conical pendulum: string L at theta to the vertical, circle of radius r at speed v', letters: ['m', 'g', 'L', 'theta', 'r', 'v', 'omega', 'T', 'period'], eqs: [
    E('r = L sin(theta)', ['r', 'L', 'theta'], (q) => q.r - q.L * sin(q.theta), 'the circle it goes round', { theta: (q) => (q.r < q.L ? [Math.asin(q.r / q.L) / RAD] : []) }),
    E('T cos(theta) = mg', ['T', 'theta', 'm', 'g'], (q) => q.T * cos(q.theta) - q.m * q.g, 'up and down', { theta: (q) => (q.m * q.g < q.T ? [Math.acos((q.m * q.g) / q.T) / RAD] : []) }),
    E('v^2 = r g tan(theta)', ['v', 'r', 'g', 'theta'], (q) => q.v * q.v - q.r * q.g * tan(q.theta), 'towards the centre, T sin θ = mv²/r', { theta: (q) => angle((q.v * q.v) / (q.r * q.g)) }),
    E('v = omega r', ['v', 'omega', 'r'], (q) => q.v - q.omega * q.r, 'speed round the circle'),
    E('v t = 2 pi r', ['period', 'v', 'r'], (q) => q.period * q.v - 2 * Math.PI * q.r, 'one turn')] },
  hanging_elastic: { what: 'a load at rest on an elastic string, natural length l, modulus lambda, extension x', letters: ['m', 'g', 'T', 'lambda', 'l', 'x'], eqs: [
    E('T = mg', ['T', 'm', 'g'], (q) => q.T - q.m * q.g, 'at rest'),
    E('T = (lambda x)/l', ['T', 'lambda', 'x', 'l'], (q) => q.T * q.l - q.lambda * q.x, 'Hooke’s law')] },
  hanging_spring: { what: 'a load at rest on a spring of stiffness k, extension x', letters: ['m', 'g', 'T', 'k', 'x'], eqs: [
    E('T = mg', ['T', 'm', 'g'], (q) => q.T - q.m * q.g, 'at rest'),
    E('T = kx', ['T', 'k', 'x'], (q) => q.T - q.k * q.x, 'Hooke’s law')] },
  seesaw: { what: 'forces F1 and F2 either side of a pivot, at d1 and d2, in balance', letters: ['F1', 'd1', 'F2', 'd2'], eqs: [
    E('F_1 d_1 = F_2 d_2', ['F1', 'd1', 'F2', 'd2'], (q) => q.F1 * q.d1 - q.F2 * q.d2, 'the moments balance')] },
  climb: { what: 'a mass m raised a height h in a time t: work W, power P', letters: ['m', 'g', 'h', 'W', 't', 'P'], eqs: [
    E('W = mgh', ['W', 'm', 'g', 'h'], (q) => q.W - q.m * q.g * q.h, 'work done against gravity'),
    E('P = W/t', ['P', 'W', 't'], (q) => q.P * q.t - q.W, 'power, the work done each second')] },
};

/** a setup named as a law, as its equations; its own unbound letters stay its own */
export function expandSetup(L) {
  const S = SETUPS[L?.law]; if (!S) return null;
  return S.eqs.map((def) => ({ ...L, def, law: L.law, bind: Object.fromEntries(def.vars.map((v) => [v, L.bind?.[v]]).filter(([, to]) => to != null)) }));
}

/* ── straight from the words ────────────────────────────────────────────── */

const UNITS = [
  [/^(?:m\s*\/\s*s\s*(?:\^?2|²)|m\s*s\s*(?:\^?[-−]2|⁻²))/, 'acc', 1], [/^(?:km\s*\/\s*h|kmh|kph)\b/, 'speed', 1 / 3.6], [/^mph\b/, 'speed', 0.44704], [/^(?:m\s*\/\s*s|m\s*s\s*(?:\^?[-−]1|⁻¹)|metres? per second|meters? per second)/, 'speed', 1],
  [/^rad(?:ians?)?\s*(?:\/\s*s|s\s*⁻¹|per second)/, 'omega', 1], [/^(?:N\s*\/\s*m|N\s*m\s*(?:\^?[-−]1|⁻¹))/, 'stiff', 1], [/^N\s*\/\s*kg/, 'acc', 1],
  [/^(?:kg|kilograms?)\b/, 'mass', 1], [/^(?:tonnes?|t)\b/, 'mass', 1000], [/^(?:grams?|g)\b/, 'mass', 0.001], [/^(?:kN)\b/, 'force', 1000], [/^(?:N|newtons?)\b/, 'force', 1],
  [/^(?:kW)\b/, 'power', 1000], [/^(?:W|watts?)\b/, 'power', 1], [/^(?:J|joules?)\b/, 'energy', 1], [/^(?:°|degrees?|deg)/, 'angle', 1],
  [/^(?:cm|centimetres?)\b/, 'length', 0.01], [/^(?:mm)\b/, 'length', 0.001], [/^(?:km)\b/, 'length', 1000], [/^(?:m|metres?|meters?)\b/, 'length', 1], [/^(?:s|secs?|seconds?)\b/, 'time', 1], [/^(?:min|minutes?)\b/, 'time', 60],
];
/** every number in the words: { v in SI, kind, pre, post }, the words either side of it */
export function numbersOf(text) {
  const out = [];
  for (const m of text.matchAll(/(?<![\w.])(\d+(?:\.\d+)?|\.\d+)(?![\d.]*\d)/g)) {
    const i = m.index, j = i + m[0].length, rest = text.slice(j).replace(/^[\s ]+/, '');
    const u = UNITS.find(([re]) => re.test(rest));
    out.push({ v: +m[1] * (u ? u[2] : 1), kind: u ? u[1] : null, pre: text.slice(Math.max(0, i - 60), i).toLowerCase(), post: rest.slice(0, 60).toLowerCase(), i });
  }
  return out;
}

/** a reader of one question: take(kind, near) hands out a number once; left() is how many were never taken */
function taker(text) {
  const all = numbersOf(text).map((n) => ({ ...n }));
  const take = (kind, near = null, side = 'pre') => {
    const list = all.filter((n) => !n.used && (kind == null ? n.kind == null : n.kind === kind));
    const hit = near ? list.find((n) => near.test(side === 'both' ? `${n.pre} # ${n.post}` : side === 'post' ? n.post : n.pre)) : list[0];
    if (!hit) return undefined;
    hit.used = true; return hit.v;
  };
  const count = (kind) => all.filter((n) => !n.used && n.kind === kind).length;
  return { take, count, left: () => all.filter((n) => !n.used).length };
}

const RECIPES = [
  // [setup, the words it must have, the words it must not, how its numbers are read, what is on show]
  ['pulley_slope', /pulley/, /accelerat\w+ of the pulley|two pulleys|third|breaks|same (?:height|level)|\bmoves? up|lift/, (q, t) => {
    if (!/slope|incline|inclined|plane/.test(t) || !/hang/.test(t) || /horizontal (?:table|plane|surface)/.test(t)) return null;
    const m1 = q.take('mass'), m2 = q.take('mass'), theta = q.take('angle'); return { m1, m2, theta, mu: friction(q, t) }; }, (v) => ({ things: [['A', 'particle', 'slope', v.theta], ['B', 'particle', 'air']], ask: ['a', 'T'] })],
  ['pulley_table', /pulley/, /two pulleys|third|breaks|slope|incline/, (q, t) => {
    if (!/table|horizontal|bench|surface|desk|shelf/.test(t) || !/hang/.test(t)) return null;
    // (the one on the table is the one named with it)
    const a = q.take('mass'), b = q.take('mass'), first = t.search(/table|bench|desk|surface/) < t.search(/hang/); return { m1: first ? a : b, m2: first ? b : a, mu: friction(q, t) }; }, () => ({ things: [['A', 'particle', 'table'], ['B', 'particle', 'air']], ask: ['a', 'T'] })],
  ['pulley', /pulley/, /two pulleys|third|breaks|slope|incline|table|rough|friction/, (q) => { const a = q.take('mass'), b = q.take('mass'); return { m1: Math.min(a, b), m2: Math.max(a, b) }; }, () => ({ things: [['A', 'particle', 'string'], ['B', 'particle', 'string']], ask: ['a', 'T'] })],
  ['tow', /\b(?:tow\w*|trailer|caravan|tow-?bar|carriage|truck)\b/, /slope|incline|hill|breaks|disconnect|decelerat|brak|power|\bkw\b/, (q, t) => {
    const m1 = q.take('mass'), m2 = q.take('mass'), D = q.take('force', /driv\w+ force|engine|thrust|tractive|force (?:of|is)?\s*$/); let R1 = q.take('force'), R2 = q.take('force'); if (!/resist|friction|drag/.test(t)) { R1 ??= 0; R2 ??= 0; } return { m1, m2, D, R1, R2 }; }, () => ({ things: [['A', 'car', 'floor'], ['B', 'trailer', 'floor']], ask: ['a', 'T'] })],
  ['two_ropes', /\b(?:two|2|both|each)\b[^.]*\b(?:ropes?|strings?|cables?|wires?|chains?)\b|\b(?:ropes?|strings?|cables?|wires?|chains?)\b[^.]*\b(?:each|both|two)\b/, /accelerat|circle|swing|elastic|\bbeam\b|\bplank\b|\brod\b|\bpulley|\bbreaks/, (q, t) => {
    const m = q.take('mass'), W = m == null ? q.take('force') : undefined, a1 = q.take('angle'), a2 = q.take('angle') ?? (/\beach\b|\bboth\b|same angle/.test(t) ? a1 : undefined);
    const flat = /(?:to|with|above|below) the (?:horizontal|ceiling)/.test(t); if (!flat && !/(?:to|with|from) the vertical/.test(t)) return null; const f = (x) => (x == null ? x : flat ? 90 - x : x);
    return { ...(m == null ? { W } : { m }), theta1: f(a1), theta2: f(a2) }; }, (v) => ({ things: [['A', 'load', 'string']], ask: ['T1', 'T2'], arrows: [['T1', 90 + v.theta1], ['T2', 90 - v.theta2]] })],
  ['ladder', /\bladder\b/, /\brough (?:vertical )?wall|man|woman|person|climb|painter|builder|stands?|hinge|\bhouse\b.*mass .*mass/, (q, t) => {
    if (!/smooth/.test(t) || /smooth (?:horizontal )?(?:ground|floor)/.test(t)) return null;
    const L = q.take('length'), m = q.take('mass'), W = m == null ? q.take('force') : undefined, th = q.take('angle'), mu = q.take(null, /friction/); if (th == null && mu == null) return null;
    return { L, ...(m == null ? { W } : { m }), ...(th != null ? { theta: /(?:to|with) the (?:wall|vertical)/.test(t) ? 90 - th : th } : {}), ...(mu != null ? { mu } : {}) }; }, (v) => ({ things: [['A', 'ladder', 'floor', v.theta]], ask: ['F', 'N', 'R', 'mu', 'theta'] })],
  ['banked', /\bbank(?:ed)?\b/, /friction (?:is|of|between|coefficient)|coefficient|slip/, (q) => ({ v: q.take('speed'), r: q.take('length'), theta: q.take('angle'), some: 2, spare: q.take('mass') }), () => ({ things: [['A', 'car', 'track']], ask: ['theta', 'v', 'r'], circle: true })],
  ['bend', /\b(?:bend|corner|roundabout|round a (?:level |flat |horizontal )?(?:circular|curve)|turntable|roundabout)\b/, /bank|vertical|hill|bridge|string|decelerat|brak/, (q, t) => { if (!/friction|slip|skid|slid/.test(t)) return null; return { v: q.take('speed'), r: q.take('length'), mu: q.take(null, /friction|μ|\bmu\b/), some: 2, spare: q.take('mass') }; }, () => ({ things: [['A', 'car', 'track']], ask: ['mu', 'v', 'r'], circle: true })],
  ['conical', /conical|horizontal circle/, /bank|smooth (?:table|horizontal)|on a (?:rough|smooth)|bowl|cone\b|two strings|vertical circle|elastic|turntable|table/, (q, t) => {
    if (!/string|cord|rope|pendulum|cable|chain/.test(t)) return null;
    const m = q.take('mass'), r = q.take('length', /radius/), L = q.take('length'), th = q.take('angle'), v = q.take('speed'), w = q.take('omega');
    return { m, r, L, theta: th == null ? th : /(?:to|with|below) the horizontal/.test(t) ? 90 - th : th, v, omega: w, some: 2 }; }, (x) => ({ things: [['A', 'ball', 'string']], ask: ['v', 'T', 'r', 'theta', 'omega', 'period'], circle: true })],
  ['hanging_elastic', /elastic/, /released|dropped|falls|jump|bungee|speed|oscillat|slope|incline|table|\bpulled\b|two strings|energy|greatest/, (q, t) => {
    if (!/hang|suspend|equilibrium|ceiling|attached/.test(t)) return null;
    const l = q.take('length', /natural length/), x = q.take('length', /exten\w+|stretch\w*/), lambda = q.take('force', /modulus/), m = q.take('mass'); return { l, x, lambda, m, some: 3 }; }, () => ({ things: [['A', 'particle', 'string']], ask: ['x', 'lambda', 'm', 'T'] })],
  ['hanging_spring', /spring/, /released|dropped|falls|jump|speed|oscillat|slope|incline|compress|launch|fired|energy|collid|hits/, (q, t) => { if (!/hang|suspend|hung/.test(t)) return null; return { m: q.take('mass'), k: q.take('stiff'), x: q.take('length', /exten\w+|stretch\w*/), some: 2 }; }, () => ({ things: [['A', 'load', 'string']], ask: ['x', 'k', 'm', 'T'] })],
  ['seesaw', /\b(?:see-?saw|pivot|balance[sd]?)\b/, /uniform|\bplank\b.*mass|\bbeam\b.*mass|third|accelerat|heavy (?:plank|beam)/, (q, t) => {
    const w = q.count('force') === 2 ? 'force' : q.count('mass') === 2 ? 'mass' : null; if (!w || q.count('length') !== 1) return null;
    // (whose distance is given: the one it comes after)
    const at = t.search(/\d[\d.]*\s*(?:m|cm|metres?|meters?)\b(?!\s*\/)/), ws = [...t.matchAll(/\d[\d.]*\s*(?:n\b|newtons?|kg)/g)].map((m) => m.index), second = ws[1] < at && ws.length === 2;
    const a = q.take(w), b = q.take(w), d = q.take('length'); return second ? { F1: b, F2: a, d1: d, masses: w === 'mass' } : { F1: a, F2: b, d1: d, masses: w === 'mass' }; }, () => ({ things: [['A', 'child', 'floor'], ['B', 'child', 'floor']], ask: ['d2'] })],
  ['climb', /\bpower\b/, /slope|incline|resist|driving|friction|efficien|speed|m\/s\b|horizontal/, (q, t) => { if (!/stairs|climb|lift|raise|steps|hoist|ladder|rope/.test(t)) return null; return { m: q.take('mass'), h: q.take('length'), t: q.take('time') }; }, () => ({ things: [['A', 'person', 'air']], ask: ['P', 'W'] })],
];
function friction(q, t) { const mu = q.take(null, /friction|μ|\bmu\b/); return mu ?? (/rough/.test(t) ? undefined : 0); }

const SAY = { a: 'acceleration', T: 'tension', T1: 'tension in the first rope', T2: 'tension in the second rope', F: 'friction', N: 'push of the wall', R: 'push of the ground', mu: 'coefficient of friction', theta: 'angle', v: 'speed', r: 'radius', omega: 'angular speed', period: 'time for one turn', x: 'extension', lambda: 'modulus of elasticity', k: 'stiffness', m: 'mass', d2: 'distance of the second from the pivot', P: 'power', W: 'work done', D: 'driving force' };
const UNIT = { a: 'm s^-2', T: 'N', T1: 'N', T2: 'N', F: 'N', N: 'N', R: 'N', R1: 'N', R2: 'N', D: 'N', mu: '', theta: '°', theta1: '°', theta2: '°', v: 'm s^-1', r: 'm', L: 'm', l: 'm', x: 'm', omega: 'rad s^-1', period: 's', lambda: 'N', k: 'N m^-1', m: 'kg', m1: 'kg', m2: 'kg', d1: 'm', d2: 'm', F1: 'N', F2: 'N', P: 'W', h: 'm', t: 's', g: 'm s^-2' };
/** how a question asks for each */
const ASKS = { a: /accelerat/, T: /\btension|\bpull in|force in the (?:tow|string|rope|cable)/, F: /friction(?:al)? force|\bfriction\b(?! is)/, N: /(?:wall)[^.]*(?:reaction|force)|(?:reaction|force)[^.]*wall/, R: /(?:reaction|normal|push)[^.]*(?:ground|floor)/, mu: /coefficient|\bmu\b|μ/, theta: /\bangle\b/, v: /\bspeed\b|how fast/, r: /\bradius\b/, omega: /angular (?:speed|velocity)/, period: /\bperiod\b|one (?:complete )?(?:revolution|turn|circle)/, x: /extension|stretch|extend/, lambda: /modulus/, k: /stiffness|spring constant/, m: /\bmass\b/, P: /\bpower\b/, W: /\bwork\b/ };
const LAST = (t) => { const s = t.split(/(?<=[.?!])\s+/).filter((x) => /\b(?:find|calculate|work out|determine|what|how|show|state)\b/.test(x)); return s.length ? s.join(' ') : t; };

/**
 * The sketch of a question that is plainly one of these, or null. Every number must have found its place.
 * @returns {{ sketch, setup } | null}
 */
export function setupFrom(words) {
  const text = String(words || '').replace(/[ ]/g, ' ').trim();
  if (text.length < 25 || text.length > 700 || /\b(?:part|hence|given that)\b[^.]*\([a-d]\)|\([bcd]\)|\bin terms of\b|\bshow that\b/i.test(text)) return null;
  // (g said in the question is g, and no one else's number)
  let g = 9.8; const rest = text.replace(/\bg\s*(?:=|is|as|to be)\s*(\d+(?:\.\d+)?)\s*(?:m\s*\/\s*s\s*(?:\^?2|²)|m\s*s\s*(?:\^?[-−]2|⁻²)|N\s*\/\s*kg)?/i, (m, v) => { g = +v; return ' '; });
  const t = rest.toLowerCase();
  for (const [name, has, not, readIt, show] of RECIPES) {
    if (!has.test(t) || not.test(t)) continue;
    const q = taker(rest); let v = null;
    try { v = readIt(q, t); } catch { v = null; }
    if (!v || q.left()) continue;
    const { some, spare, masses, ...vals } = v, S = SETUPS[name], letters = Object.entries(vals).filter(([k, x]) => S.letters.includes(k));
    const known = letters.filter(([, x]) => fin(x)), missing = letters.filter(([, x]) => !fin(x)).map(([k]) => k);
    if (some ? known.length < some : missing.some((k) => k !== 'L')) continue;
    const given = Object.fromEntries(known), look = show(given), asked = LAST(t);
    if (name === 'conical' && !('m' in given)) { if (ASKS.T.test(asked)) continue; }
    // (nothing moves if the hanging load cannot beat friction or the slope: a question for the reader)
    if (/^pulley_/.test(name) && !(given.m2 > given.m1 * ((given.mu || 0) * (given.theta ? cos(given.theta) : 1) + (given.theta ? sin(given.theta) : 0)))) continue;
    let asks = look.ask.filter((k) => !(k in given) && (!ASKS[k] || ASKS[k].test(asked)));
    if (name === 'two_ropes') asks = ['T1', 'T2']; if (name === 'seesaw') asks = ['d2'];
    if (!asks.length) continue;
    const spareM = spare != null ? [{ sym: 'm', value: spare, unit: 'kg', say: 'mass' }] : [];
    const ids = look.things.map((x) => x[0]), of = (k) => (/^m1$/.test(k) ? ids[0] : /^m2$/.test(k) ? ids[1] : null);
    const quantities = [...Object.entries(given).map(([k, x]) => ({ sym: of(k) ? 'm' : k, ...(of(k) ? { of: of(k) } : {}), value: x, unit: masses && /^F/.test(k) ? 'kg' : UNIT[k], ...(SAY[k] ? { say: SAY[k] } : {}) })), ...spareM, ...asks.map((k) => ({ sym: k, value: '?', unit: UNIT[k], say: SAY[k] || k }))];
    if (S.letters.includes('g')) quantities.push({ sym: 'g', value: g, unit: 'm s^-2', say: 'gravity' });
    const noMass = name === 'conical' && !('m' in given); if (noMass) quantities.push({ sym: 'm', value: 1, unit: 'kg', say: 'mass', assumed: 'it does not change the answer' });
    const bind = Object.fromEntries(S.letters.map((k) => [k, of(k) ? `m@${of(k)}` : k]));
    const down = (id, sym) => ({ of: id, sym, kind: 'force', dir: 'down' }), arrows = [];
    if (/^pulley/.test(name)) { arrows.push({ of: 'A', sym: 'T', kind: 'force', dir: name === 'pulley' ? 'up' : 'right' }, { of: 'B', sym: 'T', kind: 'force', dir: 'up' }, { of: 'B', sym: 'a', kind: 'acceleration', dir: 'down' }); }
    else if (name === 'tow') arrows.push({ of: 'A', sym: 'D', kind: 'force', dir: 'right' }, { of: 'A', sym: 'T', kind: 'force', dir: 'left' }, { of: 'B', sym: 'T', kind: 'force', dir: 'right' }, { of: 'A', sym: 'a', kind: 'acceleration', dir: 'right' });
    else if (name === 'ladder') arrows.push(down('A', 'W'), { of: 'A', sym: 'R', kind: 'force', dir: 'up' }, { of: 'A', sym: 'F', kind: 'force', dir: 'right' }, { of: 'A', sym: 'N', kind: 'force', dir: 'left' });
    else if (name === 'two_ropes') arrows.push(down('A', 'W'), ...look.arrows.map(([sym, dir]) => ({ of: 'A', sym, kind: 'force', dir })));
    else if (/^hanging/.test(name)) arrows.push({ of: 'A', sym: 'T', kind: 'force', dir: 'up' });
    else if (name === 'conical') arrows.push({ of: 'A', sym: 'T', kind: 'force', dir: 90 }, { of: 'A', sym: 'v', kind: 'velocity', dir: 'right' });
    else if (name === 'seesaw') arrows.push(down('A', 'F1'), down('B', 'F2'));
    else if (name === 'climb') arrows.push({ of: 'A', sym: 'W', kind: 'force', dir: 'up' });
    else arrows.push({ of: 'A', sym: 'v', kind: 'velocity', dir: 'right' });
    return { setup: name, sketch: { g, things: look.things.map(([id, is, on, a]) => ({ id, is, on, ...(fin(a) ? { angle: a } : {}) })), quantities, laws: [{ law: name, bind }],
      arrows, motion: look.circle ? [{ of: 'A', kind: 'circle', r: 'r', v: 'v' }] : [], asks: asks.map((sym) => ({ sym })) } };
  }
  return null;
}
