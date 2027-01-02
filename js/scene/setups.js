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

import { otherwise, AFTER, BEFORE } from './setups-asked.js';
import { untrapped, weighed, refuses } from './traps.js';
import { hurried } from './hurried.js';
import { placedOne, inTow, whose } from './whose.js';
import { inPlain, relaxed, isRoped } from './setups-paper.js';
import { looser, stillOne } from './setups-wide.js';
import { inUnits } from './units.js';
import { tidied, oneUnit, gravityOn } from './tidy.js';
import { standIns, named, ownName } from './standin.js';
import { solveSketch } from './sketch.js';
import { spelt, plainly } from './plainly.js';
import { MORE_SETUPS, moreFrom } from './setups-more.js';
import { breakingFrom, crashes, lastly } from './setups-break.js';
import { stagesFrom, otherWords, namesRight } from './setups-stages.js';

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
    E('v^2 = L g sin(theta) tan(theta)', ['v', 'L', 'g', 'theta'], (q) => q.v * q.v - q.L * q.g * sin(q.theta) * tan(q.theta), 'the two together', { theta: (q) => { const c = (q.v * q.v) / (q.L * q.g); return [Math.acos((-c + Math.sqrt(c * c + 4)) / 2) / RAD]; } }),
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
  pull: { what: 'a load m on level ground pulled by P at theta above the horizontal (mu, 0 if smooth)', letters: ['m', 'P', 'theta', 'mu', 'g', 'R', 'F', 'a'], eqs: [
    E('R = mg - P sin(theta)', ['R', 'm', 'g', 'P', 'theta'], (q) => q.R - q.m * q.g + q.P * sin(q.theta), 'up and down: the pull takes some of the weight'),
    E('F = mu R', ['F', 'mu', 'R'], (q) => q.F - q.mu * q.R, 'friction at its limit'),
    E('P cos(theta) - F = ma', ['P', 'theta', 'F', 'm', 'a'], (q) => q.P * cos(q.theta) - q.F - q.m * q.a, 'along the ground')] },
  slope_pull: { what: 'a load m on a slope at theta (mu, 0 if smooth) pulled up it by T along the slope, accelerating up it at a (0: steady or at rest)', letters: ['m', 'theta', 'mu', 'g', 'R', 'F', 'T', 'a'], eqs: [
    E('R = mg cos(theta)', ['R', 'm', 'g', 'theta'], (q) => q.R - q.m * q.g * cos(q.theta), 'across the slope'),
    E('F = mu R', ['F', 'mu', 'R'], (q) => Math.abs(q.F) - q.mu * q.R, 'friction at its limit, down the slope (below zero: up it)', { F: (q) => [q.mu * q.R, -q.mu * q.R], mu: (q) => [Math.abs(q.F) / q.R], R: (q) => [Math.abs(q.F) / q.mu] }),
    E('T - F - mg sin(theta) = ma', ['T', 'F', 'm', 'g', 'theta', 'a'], (q) => q.T - q.F - q.m * q.g * sin(q.theta) - q.m * q.a, 'up the slope')] },
  beam: { what: 'a uniform beam (mass m, length L) level on supports at x1 and x2 from its left end, and a load of mass M at x3 (0 if none): reactions R1, R2', letters: ['m', 'g', 'W', 'L', 'x1', 'x2', 'M', 'x3', 'R1', 'R2'], eqs: [
    E('W = mg', ['W', 'm', 'g'], (q) => q.W - q.m * q.g, 'the beam’s weight, at its middle'),
    E('R_1 + R_2 = W + Mg', ['R1', 'R2', 'W', 'M', 'g'], (q) => q.R1 + q.R2 - q.W - q.M * q.g, 'up and down'),
    E('R_2(x_2 - x_1) = W(L/2 - x_1) + Mg(x_3 - x_1)', ['R2', 'x2', 'x1', 'W', 'L', 'M', 'g', 'x3'], (q) => q.R2 * (q.x2 - q.x1) - q.W * (q.L / 2 - q.x1) - q.M * q.g * (q.x3 - q.x1), 'moments about the first support')] },
  vertical_circle: { what: 'a full vertical circle of radius r on a string, just taut at the top: speed v at the top, u at the bottom', letters: ['v', 'u', 'r', 'g'], eqs: [
    E('v^2 = rg', ['v', 'r', 'g'], (q) => q.v * q.v - q.r * q.g, 'at the top, with no tension left: mg = mv²/r'),
    E('u^2 = v^2 + 4gr', ['u', 'v', 'g', 'r'], (q) => q.u * q.u - q.v * q.v - 4 * q.g * q.r, 'energy, from the bottom to the top')] },
  floor_grip: { what: 'a load resting on the floor of a vehicle, held only by friction mu: the greatest acceleration a it can keep up with', letters: ['a', 'mu', 'g'], eqs: [
    E('a = mu g', ['a', 'mu', 'g'], (q) => q.a - q.mu * q.g, 'friction, mu m g, is all that moves it')] },
  two_forces: { what: 'two forces F1 and F2 on one thing with an angle phi between them: their resultant R, at alpha to F1', letters: ['F1', 'F2', 'phi', 'R', 'alpha'], eqs: [
    E('R^2 = F_1^2 + F_2^2 + 2F_1 F_2 cos(phi)', ['R', 'F1', 'F2', 'phi'], (q) => q.R * q.R - q.F1 * q.F1 - q.F2 * q.F2 - 2 * q.F1 * q.F2 * cos(q.phi), 'the two added as arrows', { phi: (q) => { const c = (q.R * q.R - q.F1 * q.F1 - q.F2 * q.F2) / (2 * q.F1 * q.F2); return Math.abs(c) <= 1 ? [Math.acos(c) / RAD] : []; } }),
    E('R sin(alpha) = F_2 sin(phi)', ['R', 'alpha', 'F2', 'phi'], (q) => q.R * sin(q.alpha) - q.F2 * sin(q.phi), 'its angle to the first', { alpha: (q) => { const x = (q.F2 * sin(q.phi)) / q.R; return Math.abs(x) <= 1 ? [Math.asin(x) / RAD] : []; } })] },
  combine: { what: 'm1 at u1 and m2 at u2 (right positive) meet and go on together at v', letters: ['m1', 'u1', 'm2', 'u2', 'v'], eqs: [
    E('m_1 u_1 + m_2 u_2 = (m_1 + m_2)v', ['m1', 'u1', 'm2', 'u2', 'v'], (q) => q.m1 * q.u1 + q.m2 * q.u2 - (q.m1 + q.m2) * q.v, 'momentum is conserved')] },
  ...MORE_SETUPS,
};

/** a setup named as a law, as its equations; its own unbound letters stay its own */
export function expandSetup(L) {
  const S = SETUPS[L?.law]; if (!S) return null;
  // (a letter bound to 0 is a force that is not there: its term leaves the equation as it is written)
  const none = Object.entries(L.bind || {}).filter(([, to]) => to === 0).map(([k]) => k), said = (def) => { const gone = none.filter((k) => def.vars.includes(k) && new RegExp(`\\s[-+] ${k}(?![\\w_(^])`).test(def.says)); return gone.length ? { ...def, says: gone.reduce((s, k) => s.replace(new RegExp(`\\s[-+] ${k}(?![\\w_(^])`), ''), def.says) } : def; };
  return S.eqs.map(said).map((def) => ({ ...L, def, law: L.law, bind: Object.fromEntries(def.vars.map((v) => [v, L.bind?.[v]]).filter(([, to]) => to != null)) }));
}

/* ── straight from the words ────────────────────────────────────────────── */

const UNITS = [
  [/^km\s*\/\s*s²/, 'acc', 1000], [/^cm\s*\/\s*s²/, 'acc', 0.01], [/^mm\s*\/\s*s²/, 'acc', 1e-3], [/^km\s*\/\s*s\b/, 'speed', 1000], [/^cm\s*\/\s*s\b/, 'speed', 0.01], [/^mm\s*\/\s*s\b/, 'speed', 1e-3], [/^m\s*\/\s*min/, 'speed', 1 / 60], [/^knots?\b/, 'speed', 0.514444], [/^kN\s*\/\s*m\b/, 'stiff', 1000], [/^N\s*\/\s*cm\b/, 'stiff', 100], [/^N\s*\/\s*mm\b/, 'stiff', 1000], [/^kN\s*m\b/, 'moment', 1000], [/^g\s*\/\s*cm³/, 'density', 1000], [/^MPa\b/, 'pressure', 1e6], [/^MJ\b/, 'energy', 1e6], [/^hours?\b/, 'time', 3600],
  [/^(?:m\s*\/\s*s\s*(?:\^?2|²)|m\s*s\s*(?:\^?[-−]2|⁻²))/, 'acc', 1], [/^(?:km\s*\/\s*h|kmh|kph)\b/, 'speed', 1 / 3.6], [/^mph\b/, 'speed', 0.44704], [/^(?:m\s*\/\s*s|m\s*s\s*(?:\^?[-−]1|⁻¹)|metres? per second|meters? per second)/, 'speed', 1],
  [/^(?:rpm\b|rev(?:olution)?s?\s*(?:per|\/|a)\s*min)/, 'rpm', 1], [/^rev(?:olution)?s?\s*(?:per|\/|a)\s*s/, 'rpm', 60],
  [/^rad(?:ians?)?\s*(?:\/\s*s|s\s*⁻¹|per second)/, 'omega', 1], [/^(?:N\s*\/\s*m|N\s*m\s*(?:\^?[-−]1|⁻¹))/, 'stiff', 1], [/^(?:N\s*m|newton[- ]met(?:re|er)s?)\b/, 'moment', 1], [/^N\s*\/\s*kg/, 'acc', 1],
  [/^(?:kg|kilograms?)\s*(?:\/\s*m|m\s*(?:\^?[-−]|⁻)|per cubic)/, 'density', 1], [/^(?:Pa|pascals?)\b/, 'pressure', 1], [/^kPa\b/, 'pressure', 1000], [/^(?:m²|m\^2|square met)/, 'area', 1], [/^cm²|^cm\^2/, 'area', 1e-4], [/^(?:Hz|hertz)\b/, 'freq', 1], [/^kJ\b/, 'energy', 1000],
  [/^kg\s*m\s*(?:\/\s*s|s\s*(?:\^?[-−]1|⁻¹))/, 'momentum', 1], [/^(?:kg|kilograms?)\b/, 'mass', 1], [/^(?:tonnes?|t)\b/, 'mass', 1000], [/^(?:grams?|g)\b/, 'mass', 0.001], [/^(?:mg|milligrams?)\b(?!\s*(?:sin|cos))/, 'mass', 1e-6], [/^(?:N\s*s|newton[- ]seconds?)\b/, 'impulse', 1], [/^(?:kN)\b/, 'force', 1000], [/^(?:N|newtons?)\b/, 'force', 1],
  [/^(?:m³|m\^3|cubic met)/, 'volume', 1], [/^(?:cm³|cm\^3|cc\b|cubic cent|ml\b)/, 'volume', 1e-6], [/^(?:litres?|liters?)\b/, 'volume', 1e-3], [/^MW\b/, 'power', 1e6], [/^(?:kW)\b/, 'power', 1000], [/^(?:W|watts?)\b/, 'power', 1], [/^(?:J|joules?)\b/, 'energy', 1], [/^(?:°|degrees?|deg)/, 'angle', 1],
  [/^(?:cm|centimetres?)\b/, 'length', 0.01], [/^(?:mm)\b/, 'length', 0.001], [/^(?:km)\b/, 'length', 1000], [/^(?:m|metres?|meters?)\b/, 'length', 1], [/^(?:ms|milliseconds?)\b(?!\s*[-−⁻^])/, 'time', 1e-3], [/^(?:s|secs?|seconds?)\b/, 'time', 1], [/^(?:min|minutes?)\b/, 'time', 60], [/^days?\b/, 'time', 86400],
];
/** every number in the words: { v in SI, kind, pre, post }, the words either side of it */
export function numbersOf(text) {
  const out = [];
  for (const m of text.matchAll(/(?<![\w.])(\d{1,3}(?:[, \u00a0]\d{3})+(?!\d)|\d+(?:\.\d+)?|\.\d+)(?![\d.]*\d)/g)) {
    const i = m.index, j = i + m[0].length, rest = text.slice(j).replace(/^[\s ]+/, '');
    const u = UNITS.find(([re]) => re.test(rest));
    out.push({ raw: +m[1].replace(/[, \u00a0]/g, ''), v: +m[1].replace(/[, \u00a0]/g, '') * (u ? u[2] : 1), kind: u ? u[1] : null, pre: text.slice(Math.max(0, i - 60), i).toLowerCase(), post: rest.slice(0, 60).toLowerCase(), i });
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
  /** the next unused number of a kind, with the words either side of it */
  const next = (kind) => { const n = all.find((x) => !x.used && x.kind === kind); if (n) n.used = true; return n || null; };
  return { take, next, count, left: () => all.filter((n) => !n.used).length };
}

/** let go from rest, and its speed asked after so many seconds: { t }, or nothing */
const after = (q, t) => (/from rest|released|let go/.test(t) && /\bspeed|velocity|how fast/.test(t) && q.count('time') === 1 ? { t: q.take('time', /\bafter\s*$|\blater\s*$|\bwhen\b[^.]*$/) } : {});
const RECIPES = [
  // [setup, the words it must have, the words it must not, how its numbers are read, what is on show]
  ['pulley_slope', /pulley/, /accelerat\w+ of the pulley|two pulleys|third|breaks|same (?:height|level)|\bmoves? up|lift/, (q, t) => {
    if (!/slope|incline|inclined|plane/.test(t) || !/hang/.test(t) || /horizontal (?:table|plane|surface)/.test(t)) return null;
    // (the first on the slope, the second hanging: whichever is named first)
    const nA = q.next('mass'), nB = q.next('mass'), hung = (n) => { if (!n) return false; const s = n.post.split(/\d|[.;](?!\d)/)[0], h = s.search(/\bhang/), p = s.search(/\b(?:plane|slope|incline|ramp|wedge)\b/); return h >= 0 ? p < 0 || h < p : p < 0 && /\bhanging (?:particle|mass|block|load|weight|object|bucket)[^.\d]*$/.test(n.pre); }, turn = hung(nA) && !hung(nB), m1 = (turn ? nB : nA)?.v, m2 = (turn ? nA : nB)?.v;
    const theta = q.take('angle'); return { m1, m2, theta, mu: friction(q, t), ...after(q, t) }; }, (v) => ({ things: [['A', 'particle', 'slope', v.theta], ['B', 'particle', 'air']], ask: ['a', 'T', ...(v.t ? ['v'] : [])] })],
  ['pulley_table', /pulley/, /two pulleys|third|breaks|slope|incline/, (q, t) => {
    if (!/table|horizontal|bench|surface|desk|shelf|\b(?:trolley|glider|cart|level (?:track|surface|ground)|track)\b/.test(t) || !/hang|\bfall/.test(t)) return null;
    // (the one on the table is the one named with it)
    const a = q.take('mass'), b = q.take('mass'), first = t.search(/table|bench|desk|surface|trolley|glider|cart\b/) < t.search(/hang|\bfall/); const F = /friction/.test(t) && !/coefficient|μ|\bmu\b/.test(t) && q.count('force') === 1 ? q.take('force') : undefined; if (F != null) return { m1: first ? a : b, m2: first ? b : a, F }; return { m1: first ? a : b, m2: first ? b : a, mu: friction(q, t) }; }, () => ({ things: [['A', 'particle', 'table'], ['B', 'particle', 'air']], ask: ['a', 'T'] })],
  ['pulley', /pulley/, /two pulleys|third|breaks|slope|incline|table|rough|friction|\b(?:trolley|glider|cart|bench|desk|shelf|track|air track)\b/, (q) => { const a = q.take('mass'), b = q.take('mass'); return { m1: Math.min(a, b), m2: Math.max(a, b) }; }, () => ({ things: [['A', 'particle', 'string'], ['B', 'particle', 'string']], ask: ['a', 'T'] })],
  ['tow', /\b(?:tow\w*|trailer|caravan|tow-?bar|carriage|truck)\b|\b(?:pulls?|pulling|drags?|hauls?)\b(?:[^.]|[.](?=[0-9]))*\b(?:barge|boat|sledge|sled|cart|wagon|plough|log|sleigh)\b/, /\bpush(?:es|ed|ing)\b|slope|incline|hill|breaks|disconnect|decelerat|brak|power|\bkw\b/, (q, t) => {
    // (each number to the vehicle it is said of: "a caravan of mass 800 kg is towed by a car of mass 1200 kg", "300 N on the caravan and 500 N on the car")
    const { front, back } = inTow(t), mA = q.next('mass'), mB = q.next('mass'), hA = mA && whose(mA, front, back), hB = mB && whose(mB, front, back), pair = new RegExp(`\\b(${back.source}|${front.source}) and (?:the |a |its )?(?:${back.source}|${front.source})\\b[^.\\d]{0,24}\\bmass(?:es)?\\b`).exec(t)?.[1], turned = hA ? hA === 'back' : hB ? hB === 'front' : pair ? back.test(pair) : false, [m1, m2] = (turned ? [mB, mA] : [mA, mB]).map((n) => n?.v);
    const D = q.take('force', /driv\w+ force|engine|thrust|tractive|force (?:of|is)?\s*$/), rA = q.next('force'), rB = q.next('force'), listed = new RegExp(`\\b(?:acts? on|acting on|resist\\w*[^.\\d]{0,24} (?:to|of|on|for)) (?:the |a )?(${back.source}|${front.source}) (?:and|&) (?:the |a |its )?(?:${back.source}|${front.source})\\b`).exec(t)?.[1], kA = rA && whose(rA, front, back), kB = rB && whose(rB, front, back), swap = rA && (kA && kA !== kB ? kA === 'back' : kB && kA !== kB ? kB === 'front' : listed && rB ? back.test(listed) : turned && rB ? true : false);
    let [R1, R2] = (swap ? [rB, rA] : [rA, rB]).map((n) => n?.v ?? undefined); if (!/resist|friction|drag/.test(t) || /\bno (?:other )?(?:resist|friction)|(?:resist\w*|friction) (?:is|are|can be|may be) (?:negligible|ignored|neglected)|ignor\w* (?:any |all )?(?:resist|friction)|without (?:any )?(?:resist|friction)|smooth/.test(t)) { R1 ??= 0; R2 ??= 0; } const a = D == null ? q.take('acc') : null; return { m1, m2, ...(a > 0 ? { a } : { D }), R1, R2 }; }, () => ({ things: [['A', 'car', 'floor'], ['B', 'trailer', 'floor']], ask: ['a', 'T', 'D'] })],
  ['two_ropes', /\b(?:two|2|both|each)\b(?:[^.]|[.](?=[0-9]))*\b(?:ropes?|strings?|cables?|cords?|wires?|chains?)\b|\b(?:ropes?|strings?|cables?|cords?|wires?|chains?)\b(?:[^.]|[.](?=[0-9]))*\b(?:each|both|two)\b/, /accelerat|circle|swing|elastic|\bbeam\b|\bplank\b|\brod\b|\bpulley|\bbreaks|\bguy(?: ?(?:ropes?|wires?|lines?))?\b/, (q, t) => {
    // ("a tension of 80 N in each" is what a rope pulls with, and not what hangs from them)
    if (/\btensions?(?: (?:of|is|in each(?: [a-z]+)? is))? [\d.]+ ?k?n\b/.test(t) && !/\bweigh(?:t|s|ing)\b|\bmass\b/.test(t)) return null;
    const m = q.take('mass'), W = m == null ? q.take('force') : undefined, a1 = q.take('angle');
    // (one of them level: "one horizontal and the other at 60° to the horizontal"; and "the tension in each" says nothing of the angles)
    const own = t.replace(/(?:to|with|from|above|below) the (?:horizontal|vertical|ceiling)/g, (m) => '_'.repeat(m.length)), i0 = own.search(/\bhorizontal(?:ly)?\b(?! (?:force|beam|bar|ceiling|rod|support))/), level = i0 >= 0 && !/held horizontally|horizontal (?:force|ceiling|beam)/.test(own);
    if (/\bhorizontal force\b/.test(t)) return null; const a2 = q.take('angle') ?? (level ? null : /\b(?:the other|one (?:string|rope|cable|wire|cord|chain)?)\b(?=[^.]*°)|\bthe other (?:is|at|makes)\b/.test(t) ? undefined : /\beach\b|\bboth\b|same angle/.test(t) ? a1 : undefined);
    const flat = /(?:to|with|above|below) the (?:horizontal|ceiling)/.test(t); if (!flat && !/(?:to|with|from) the vertical/.test(t)) return null; const f = (x) => (x == null ? x : flat ? 90 - x : x);
    if (/\b(?:rope|wire|cable|string)\b(?:[^.]|[.](?=[0-9]))* long\b/.test(t)) q.take('length'); /* (how long it is does not come into it) */ if (a2 === null) { const first = i0 < t.search(/[\d.]+ ?°/); return { ...(m == null ? { W } : { m }), theta1: first ? 90 : f(a1), theta2: first ? f(a1) : 90 }; } return { ...(m == null ? { W } : { m }), theta1: f(a1), theta2: f(a2) }; }, (v) => ({ things: [['A', 'load', 'string']], ask: ['T1', 'T2'], arrows: [['T1', 90 + v.theta1], ['T2', 90 - v.theta2]] })],
  ['ladder', /\bladder\b/, /\brough (?:vertical )?wall|man|woman|person|climb|painter|builder|stands?|hinge|\bhouse\b.*mass .*mass/, (q, t) => {
    if (!/smooth/.test(t) || /smooth (?:horizontal )?(?:ground|floor)/.test(t)) return null;
    const out = q.take('length', /^(?:m|metres?|cm)\b\s*(?:away |out )?from (?:the|a) (?:(?:foot|base|bottom) of the )?(?:\w+ ){0,2}wall/, 'post'), up = q.take('length', /reach\w*(?:[^.]|[.](?=[0-9])){0,24}$|(?:resting|leaning|leans|rests) against(?:[^.]|[.](?=[0-9]))*(?:at a (?:point|height)(?:[^.]|[.](?=[0-9])){0,10})$/), L = q.take('length'), m = q.take('mass'), W = m == null ? q.take('force') : undefined, th = q.take('angle') ?? (L > out ? Math.acos(out / L) / RAD : L > up ? Math.asin(up / L) / RAD : undefined), mu = q.take(null, /friction/); if (th == null && mu == null) return null;
    return { L, ...(m == null ? { W } : { m }), ...(th != null ? { theta: /(?:to|with) the (?:wall|vertical)/.test(t) ? 90 - th : th } : {}), ...(mu != null ? { mu } : {}) }; }, (v) => ({ things: [['A', 'ladder', 'floor', v.theta]], ask: ['F', 'N', 'R', 'mu', 'theta'] })],
  ['banked', /\bbank(?:ed)?\b/, /friction (?:is|of|between|coefficient)|coefficient|slip/, (q) => ({ v: q.take('speed'), r: q.take('length'), theta: q.take('angle'), some: 2, spare: q.take('mass') }), () => ({ things: [['A', 'car', 'track']], ask: ['theta', 'v', 'r'], circle: true })],
  ['bend', /\b(?:bend|corner|roundabout|round a (?:level |flat |horizontal )?(?:circular|curve)|turntable|roundabout)\b/, /bank|vertical|hill|bridge|string|decelerat|brak|angular|rad ?\/|revol/, (q, t) => { if (!/friction|slip|skid|slid/.test(t)) return null; return { v: q.take('speed'), r: q.take('length'), mu: q.take(null, /friction|μ|\bmu\b/), some: 2, spare: q.take('mass') }; }, () => ({ things: [['A', 'car', 'track']], ask: ['mu', 'v', 'r'], circle: true })],
  ['conical', /conical|horizontal circle/, /bank|smooth (?:table|horizontal)|on a (?:rough|smooth)|bowl|cone\b|two strings|vertical circle|elastic|turntable|table|(?:ignor|neglect)\w* (?:its|the|his|her) weight|weight (?:is|can be|may be) (?:ignored|neglected|negligible)/, (q, t) => {
    if (!/string|cord|rope|pendulum|cable|chain/.test(t)) return null;
    const m = q.take('mass'), r = q.take('length', /radius/), L = q.take('length'), th = q.take('angle'), v = q.take('speed'), w = q.take('omega');
    return { m, r, L, theta: th == null ? th : /(?:to|with|below) the horizontal/.test(t) ? 90 - th : th, v, omega: w, some: 2 }; }, (x) => ({ things: [['A', 'ball', 'string']], ask: ['v', 'T', 'r', 'theta', 'omega', 'period'], circle: true })],
  ['hanging_elastic', /elastic/, /released|dropped|falls|jump|bungee|speed|oscillat|slope|incline|table|\bpulled\b|two strings|energy|greatest/, (q, t) => {
    if (!/hang|suspend|equilibrium|ceiling|attached/.test(t)) return null;
    const l = q.take('length', /natural length/), x = q.take('length', /exten\w+|stretch\w*/), lambda = q.take('force', /modulus/), m = q.take('mass'); return { l, x, lambda, m, some: 3 }; }, () => ({ things: [['A', 'particle', 'string']], ask: ['x', 'lambda', 'm', 'T'] })],
  ['hanging_spring', /spring/, /released|dropped|falls|jump|speed|oscillat|slope|incline|compress|launch|fired|energy|collid|hits/, (q, t) => { if (!/hang|suspend|hung/.test(t)) return null; return { m: q.take('mass'), k: q.take('stiff'), x: q.take('length', /exten\w+|stretch\w*/), some: 2 }; }, () => ({ things: [['A', 'load', 'string']], ask: ['x', 'k', 'm', 'T'] })],
  ['seesaw', /\b(?:see-?saw|pivot|balance[sd]?)\b/, /uniform|\bmark\b|\bplank\b.*mass|\bbeam\b.*mass|third|accelerat|heavy (?:plank|beam)/, (q, t) => {
    const w = q.count('force') === 2 ? 'force' : q.count('mass') === 2 ? 'mass' : null; if (!w || q.count('length') !== 1) return null;
    // (whose distance is given: the one it comes after)
    const at = t.search(/\d[\d.]*\s*(?:m|cm|metres?|meters?)\b(?!\s*\/)/), ws = [...t.matchAll(/\d[\d.]*\s*(?:n\b|newtons?|kg)/g)].map((m) => m.index);
    // (the length of the seesaw itself, and one of them at its end: half of it from the pivot in the middle; the length alone places nobody)
    const whole = /(?:see-?saw|plank|beam|board)\b(?: which| that| is| has| with| a| an| of)* (?:total )?(?:length|\d[\d.]*\s*(?:m|cm|metres?|meters?) long)|\d[\d.]*[ -]?(?:m|cm|metres?|meters?)(?:[- ]long)? (?:see-?saw|plank|beam|board)|length of the (?:see-?saw|plank|beam|board)/.test(t), end = t.search(/\b(?:at|on) (?:one|the|an|its|the (?:left|right|other)) end\b/); if (whole && (end < 0 || (!/see-?saw/.test(t) && !/centre|center|middle|midpoint/.test(t)))) return null;
    const said = placedOne(t, ws, whole ? end : at), second = said != null ? said === 1 : whole ? ws[1] < end && ws.length === 2 : ws[1] < at && ws.length === 2;
    const a = q.take(w), b = q.take(w), d0 = q.take('length'), d = whole ? d0 / 2 : d0; return second ? { F1: b, F2: a, d1: d, masses: w === 'mass' } : { F1: a, F2: b, d1: d, masses: w === 'mass' }; }, () => ({ things: [['A', 'child', 'floor'], ['B', 'child', 'floor']], ask: ['d2'] })],
  ['climb', /\bpower\b/, /slope|incline|resist|driving|friction|efficien|speed|m\/s\b|horizontal/, (q, t) => { if (!/stairs|climb|lift|raise|steps|hoist|ladder|rope/.test(t)) return null; return { m: q.take('mass'), h: q.take('length'), t: q.take('time') }; }, () => ({ things: [['A', 'person', 'air']], ask: ['P', 'W'] })],
  ['slope_pull', /(?:slope|incline|inclined|plane|ramp|hill)\b/, /pulley|horizontal force|horizontally|speed of|m\/s\b(?!²)|\bpower\b|\bkw\b|released|slides|thrown|projected|above the (?:slope|plane)|(?<!parallel )to the (?:slope|plane)|down the|comes to|aeroplane|airplane|collid|just (?:about|starts)|equilibrium|on the point/, (q, t) => {
    if (!/\b(?:rope|string|cable|chain|pulled|pushed|hauled|dragged|winch\w*|force parallel)\b/.test(t) || !/\bup\b/.test(t)) return null;
    const m = q.take('mass'), theta = q.take('angle'), a = q.take('acc') ?? (/constant speed|steady speed|constant velocity|uniform speed|steadily/.test(t) ? 0 : undefined), T = q.take('force');
    if ((a == null) === (T == null)) return null; return { m, theta, mu: friction(q, t), ...(a != null ? { a } : { T }) }; }, (v) => ({ things: [['A', 'box', 'slope', v.theta]], ask: ['T', 'a', 'R', 'F'], arrows: [['T', v.theta], ['R', 90 + v.theta]] })],
  ['pull', /\b(?:horizontal|level|floor|ground|table|surface)\b/, /pulley|slope|(?<!\b(?:rope|string|cable|cord|chain|force|wire)(?: which)?(?: is)? )incline|\bramp|hill|\bwall|wind|thrown|kick|project|fired|m\/s\b(?!²)|below the horizontal|downward|equilibrium|\btwo\b|work done|\bpower\b|\bkw\b|on the point|just|least|greatest|ladder/, (q, t) => {
    if (!/\b(?:pull\w*|drag\w*|tow\w*|haul\w*|rope|string|force)\b/.test(t) || !/(?:above|to|with) the horizontal/.test(t)) return null;
    // (what is pushed at an angle to the level is pushed down into the ground, not lifted off it: setups-seventh.js pushed_down)
    if (/\b(?:push\w*|shov\w*|along the handle|down the handle)\b/.test(t) && !/\babove the horizontal|\bupwards?\b|\b(?:pull\w*|drag\w*|tow\w*|haul\w*|rope|string|cable|cord|chain)\b/.test(t)) return null;
    const m = q.take('mass'), P = q.take('force'), theta = q.take('angle'); let a = q.take('acc'); if (theta == null) return null;
    const mu = friction(q, t); if ((P == null || mu == null) && a == null && /\b(?:constant|steady|uniform) (?:speed|velocity)|steadily/.test(t)) a = 0; if ([P, a, mu].filter((x) => x == null).length !== 1) return null; return { m, theta, ...(P != null ? { P } : {}), ...(a != null ? { a } : {}), ...(mu != null ? { mu } : {}), some: 4 }; }, (v) => ({ things: [['A', 'box', 'floor']], ask: ['a', 'R', 'F', 'mu', 'P'], arrows: [['P', v.theta], ['R', 90]] })],
  ['beam', /(?<!\bnon-? ?)\buniform\b(?:[^.]|[.](?=[0-9]))*\b(?:plank|beam|rod|bar|pole|bridge|shelf|bench|board|girder|log|branch)\b/, /ladder|\bwall\b|hinge|tilt|on the point|rope|string|cable|\bangle\b|°|non-? ?uniform|smooth peg|accelerat/, (q, t, raw) => beamOf(q, raw), (v) => ({ things: [['A', 'plank', 'supports']], ask: ['R1', 'R2'] })],
  ['vertical_circle', /vertical circle/, /\bmass\b.*tension|rod\b|bridge|loop|projected|given a speed|horizontal|hump/, (q, t) => { if (!/\b(?:least|minimum|smallest|slowest|just)\b/.test(t) || !/string|rope|cord|chain|swung|whirled|bucket/.test(t)) return null; return { r: q.take('length'), some: 1, spare: q.take('mass') }; }, () => ({ things: [['A', 'ball', 'string']], ask: ['v', 'u'], circle: true })],
  ['floor_grip', /\b(?:lorry|truck|van|bus|train|car|trailer|coach|pick-?up)\b/, /slope|incline|hill|bend|corner|circle|m\/s\b(?!²)|\bheight\b|tow/, (q, t) => { if (!/(?:slip|slid|mov)/.test(t) || !/friction/.test(t)) return null; if (/(?:find|calculate|what|determine)(?:[^.]|[.](?=[0-9]))*coefficient|coefficient of (?:static )?friction (?:is )?(?:needed|required)/.test(t) && q.count('acc') === 1 && !/skids?|mass of the (?:car|van|lorry|truck)/.test(t)) { const a = q.take('acc'); return { a, spare: q.take('mass') }; } if ( !/(?:greatest|maximum|largest|most)\b(?:[^.]|[.](?=[0-9]))*(?:accel|decel|retard)|(?:accel|decel|retard)\w*(?:[^.]|[.](?=[0-9]))*(?:greatest|maximum|largest)/.test(t)) return null; return { mu: q.take(null, /friction|μ|\bmu\b/), spare: q.take('mass') }; }, () => ({ things: [['A', 'parcel', 'floor']], ask: ['a'] })],
  ['two_forces', /\bresultant\b/, /equilibrium|three|mass|accelerat|slope|bearing|north|south|east|west|resist|friction/, (q, t) => {
    // ("the angle it makes with the 24 N force": measured from that one)
    const to = q.count('force') === 3 ? /\b(?:with|to|from|and) the (?:force of )?([\d.]+) ?n(?:ewton)? ?force\b|\b(?:with|to|from|and) the force of ([\d.]+) ?n\b/.exec(t) : null; let a0 = null; if (to) { a0 = +(to[1] ?? to[2]); const [x1, x2, x3] = [q.take('force'), q.take('force'), q.take('force')]; if (x3 !== a0 || (x1 !== a0 && x2 !== a0)) return null; const x = q.take('angle'), phi = x != null ? (/between|to each other|at an angle of/.test(t) ? x : undefined) : /right angles|perpendicular/.test(t) ? 90 : undefined; return { F1: a0, F2: x1 === a0 ? x2 : x1, phi }; }
    const n = q.count('force'), F1 = q.take('force'), F2 = q.take('force') ?? (/\beach\b|\bequal\b|\bboth\b/.test(t) ? F1 : undefined); if (n > 2 || F2 == null) return null;
    const x = q.take('angle'), sides = /either side|each side|\beach\b(?:[^.]|[.](?=[0-9]))*°(?:[^.]|[.](?=[0-9]))*(?:direction (?:of|in which)|line of motion|centre ?line|line of travel|forward)/.test(t); if (sides && F1 !== F2) return null;
    const phi = x != null ? (sides ? 2 * x : /between|to each other|at an angle of/.test(t) ? x : undefined) : /right angles|perpendicular/.test(t) ? 90 : undefined; return { F1, F2, phi }; }, (v) => ({ things: [['A', 'load', 'floor']], ask: ['R', 'alpha'], arrows: [['F1', v.F1 === v.F2 ? v.phi / 2 : 0], ['F2', v.F1 === v.F2 ? -v.phi / 2 : v.phi], ['R', v.F1 === v.F2 ? 0 : Math.atan2(v.F2 * sin(v.phi), v.F1 + v.F2 * cos(v.phi)) / RAD]] })],
  ['combine', /\b(?:sticks?|stuck|coalesce\w*|embeds?|embedded|grabs?|couples?|coupled|joins?|joined|join together|lock\w* together|combine\w*|move off together|moves? (?:off |on )?together|picks? up|jumps? (?:on|onto|into)|hugs?|catches|holds? on(?:to)?|cling\w*)\b/, /height|friction|slope|incline|pendulum|swing|how far|distance|energy|impulse|string|rope|restitution|vertical|falls|dropped|accelerat|bounc|rebound|\bramp|\bhill\b|how high|\bthen\b/, (q, t) => {
    if (q.count('mass') !== 2 || (q.count('speed') === 1 && AFTER.test(t) && BEFORE.test(t.slice(Math.max(0, t.search(/\b(?:find|calculate|what|how|determine|work out)\b/)))))) return null; const at = (re) => [...t.matchAll(re)].map((m) => m.index), ms = at(/\d[\d.]*\s*(?:kg|g|tonnes?|grams?)\b/g), vs = at(/\d[\d.]*\s*(?:m\s*\/\s*s|km\s*\/\s*h|mph)/g), rest = at(/at rest|stationary|standing still|not moving|\bstill\b/g);
    const m1 = q.take('mass'), m2 = q.take('mass'), n = q.count('speed'), a = q.take('speed'), b = q.take('speed');
    if (n === 1 && rest.length) { const still = stillOne(t, ms, vs[0], rest[0]) === 0; return { m1: still ? m2 : m1, m2: still ? m1 : m2, u1: a, u2: 0 }; }
    if (n === 2 && vs[0] > ms[0] && (vs[0] < ms[1] || vs[1] > ms[1])) return { m1, m2, u1: a, u2: /opposite|towards (?:each other|one another|it|him|her|the first)|head-?on|other way|coming the other/.test(t) ? -b : /same (?:direction|way|line)|ahead|behind|catches up|in front|the back of|from behind|rear/.test(t) ? b : undefined };
    return null; }, () => ({ things: [['A', 'block', 'floor'], ['B', 'block', 'floor']], ask: ['v'], after: true })],
];
/** a uniform beam on two supports, its points named by letters: where each is, from the left end */
function beamOf(q, raw) {
  const beam = /\b(?:plank|beam|rod|bar|pole|bridge|shelf|bench|board|girder|log|branch)\s+([A-Z])([A-Z])\b/.exec(raw);
  // (one support at an end, the other so far from it, and nothing on it)
  if (/\bsupports?|trestles?\b/i.test(raw) && /\b(?:one )?at (?:one end|its left(?:-hand)? end|the left(?:-hand)? end|(?:the )?end A|A)\b(?:[^.]|[.](?=[0-9]))*?\band (?:one |another |the other )?(?:(?:at )?a (?:point|distance) )?[\d.]+ ?m (?:from|along from) (?:A|that end|it|the same end|the left(?:-hand)? end)\b/.test(raw)) { const d = q.take('length', /\band (?:one |another |the other )?(?:(?:at )?a (?:point|distance) )?$/i), L = q.take('length'), m = q.take('mass'), W = fin(m) ? undefined : q.take('force', /weigh/i); return fin(d) && fin(L) && d > 0 && d <= L && (fin(m) || fin(W)) ? { ...(fin(m) ? { m } : { W }), L, x1: 0, x2: d, M: 0, x3: 0 } : null; }
  if (!beam) return null;
  const [, A, B] = beam, sup = /\bsupports?\b(?:[^.]|[.](?=[0-9]))*?\bat\s+([A-Z])\s+and\s+(?:(?:the other|one|another)\s+)?(?:at\s+)?([A-Z])\b/.exec(raw) || /\bat\s+([A-Z])\s+and\s+(?:one\s+)?(?:at\s+)?([A-Z])\b/.exec(raw); if (!sup || !/support|trestle|pivot|rests? on/.test(raw)) return null;
  const L = q.take('length', /(?:length|long)[^=]*$/) ?? q.take('length', /^m?e?t?r?e?s? ?long/, 'post'), W = /\bweight(?: of)? [\d.]+ ?N\b/i.test(raw) && !/\d ?kg\b/.test(raw) && raw.match(/\d ?N\b/g).length === 1 ? q.take('force', /weigh/i) : undefined, m = fin(W) ? undefined : q.take('mass'); if (!fin(L) || (!fin(m) && !fin(W))) return null;
  const at = { [A]: 0, [B]: L };
  for (const [, P, Q] of raw.matchAll(/\b([A-Z])([A-Z])\s*(?:=|is|to be)\s*\d/g)) { const d = q.take('length', new RegExp(`${P}${Q}\\s*(?:=|is|to be)\\s*$`, 'i')); if (!fin(d)) return null; if (P in at) at[Q] = P === B ? L - d : at[P] + d; else if (Q in at) at[P] = Q === A ? d : at[Q] - d; else return null; }
  let M = q.take('mass'), x3; if (M != null) { const w = /\b(?:stands?|sits?|placed|put|rests?|attached|hangs?|hung)\b(?:[^.]|[.](?=[0-9]))*?\bat\s+([A-Z])\b/.exec(((i) => raw.slice(Math.max(0, i - 60, raw.lastIndexOf('. ', i) + 1)))(raw.search(/\d[\d.]*\s*kg(?![\s\S]*\d\s*kg)/))); x3 = w && at[w[1]]; const mid = /\b(?:middle|centre|midpoint|mid-point)\b/.test(raw) ? L / 2 : null, d = fin(x3) ? null : q.take('length'); x3 ??= mid ?? (fin(d) ? (new RegExp(`from ${B}\\b`).test(raw) ? L - d : new RegExp(`from ${A}\\b`).test(raw) ? d : undefined) : undefined); } else { M = 0; x3 = 0; }
  let x1 = at[sup[1]], x2 = at[sup[2]]; if (![x1, x2, x3].every(fin) || x1 === x2) return null;
  if (x1 > x2) [x1, x2] = [x2, x1]; return { ...(fin(W) ? { W } : { m }), L, x1, x2, M, x3 };
}
function friction(q, t) { const mu = q.take(null, /friction|μ|\bmu\b/); return mu ?? (/rough/.test(t) || (/\bfriction(?!less)|\bresist/.test(t) && !/\bsmooth|frictionless|\bno (?:friction|resist)|without friction|(?:ignor|neglect|neglig)\w*/.test(t)) ? undefined : 0); }   // (friction spoken of is friction there is)

const SAY = { a: 'acceleration', T: 'tension', T1: 'tension in the first rope', T2: 'tension in the second rope', F: 'friction', N: 'push of the wall', R: 'push of the ground', mu: 'coefficient of friction', theta: 'angle', v: 'speed', r: 'radius', omega: 'angular speed', period: 'time for one turn', x: 'extension', lambda: 'modulus of elasticity', k: 'stiffness', m: 'mass', d2: 'distance of the second from the pivot', P: 'power', W: 'work done', u: 'speed at the bottom', R1: 'reaction at the first support', R2: 'reaction at the second support', alpha: 'angle to the first force', phi: 'angle between the forces', u1: 'speed of the first', u2: 'speed of the second', D: 'driving force' };
const UNIT = { u: 'm s^-1', u1: 'm s^-1', u2: 'm s^-1', alpha: '°', phi: '°', x1: 'm', x2: 'm', x3: 'm', M: 'kg', a: 'm s^-2', T: 'N', T1: 'N', T2: 'N', F: 'N', N: 'N', R: 'N', R1: 'N', R2: 'N', D: 'N', mu: '', theta: '°', theta1: '°', theta2: '°', v: 'm s^-1', r: 'm', L: 'm', l: 'm', x: 'm', omega: 'rad s^-1', period: 's', lambda: 'N', k: 'N m^-1', m: 'kg', m1: 'kg', m2: 'kg', d1: 'm', d2: 'm', F1: 'N', F2: 'N', P: 'W', h: 'm', t: 's', g: 'm s^-2' };
/** how a question asks for each */
const ASKS = { a: /accelerat/, T: /\btension|\bpull in|force in the (?:tow|string|rope|cable)/, F: /friction(?:al)? force|\bfriction\b(?! is)/, N: /(?:wall)(?:[^.]|[.](?=[0-9]))*(?:reaction|force)|(?:reaction|force)(?:[^.]|[.](?=[0-9]))*wall/, R: /(?:reaction|normal|push)(?:[^.]|[.](?=[0-9]))*(?:ground|floor)|normal (?:contact )?(?:reaction|force)|\breaction\b/, mu: /coefficient|\bmu\b|μ/, theta: /\bangle\b/, v: /\bspeed\b|how fast/, r: /\bradius\b/, omega: /angular (?:speed|velocity)/, period: /\bperiod\b|one (?:complete )?(?:revolution|turn|circle)/, x: /extension|stretch|extend/, lambda: /modulus/, k: /stiffness|spring constant/, m: /\bmass\b/, P: /\bpower\b/, W: /\bwork\b/ };
const LAST = (t) => { const s = t.split(/(?<=[.?!])\s+/).filter((x) => /\b(?:find|calculate|work out|determine|what|how|show|state)\b/.test(x)); return s.length ? s.join(' ') : t; };

/**
 * The sketch of a question that is plainly one of these, or null. Every number must have found its place.
 * @returns {{ sketch, setup } | null}
 */
/** a fall or a throw, its mass said and not needed: said without it */
const massless = (t) => (/\b(?:force|weigh\w*|energy|work|power|momentum|impulse|tension|friction|coefficient|resist\w*|drag|newtons?|joules?|N|kN|J|mass (?:is|of the))\b/.test(t) || (t.match(/\d ?(?:kg|g|tonnes?)\b/g) || []).length !== 1 ? t : t.replace(/,? (?:of|has a|with a|whose) (?:total )?mass (?:of |is )?[\d.,]+ ?(?:kg|g|tonnes?)\b,?/i, '').replace(/\b[\d.,]+ ?(?:kg|g|tonnes?) /i, ''));

/* where it happens, when the words say: a dolphin leaps out of the sea and not out of a field; a crane's load hangs from its hook before it falls */
const SWIMS = /\b(?:dolphin|whale|orca|porpoise|salmon|shark|fish|seal|marlin|manta ray|penguin)s?\b/i;
/** one thing in the air, called a ball or a stone for want of its name: the name the words do give it */
function trueName(s, words) {
  const T = s?.scene?.things; if (!T || T.length !== 1) return s; const is = T[0].is, w = ` ${words.toLowerCase().replace(/\s+/g, ' ')}`; if (!/^(?:ball|stone)$/.test(is) || new RegExp(`\\b${is}s?\\b`).test(w)) return s;
  const got = /\b(?:hose|fire engine|water (?:pistol|gun|cannon)|pumps? water|jet of water)\b/.test(w) ? 'jet of water' : (/\bdropped ([a-z]+)(?= (?:to|fall|take))/.exec(w) || /\b([a-z]+) (?:is |was )?dropped\b/.exec(w) || /\b(?:flings|throws|hurls|tosses|lobs|drops|kicks) (?:an?|the|his|her|its) ([a-z]+)\b/.exec(w) || /\b(?:an?|the) ([a-z]+) (?:thrown|skims|jumps|drops|falls|steps|dives|leaps|to fall)\b/.exec(w))?.[1];
  if (!got || /^(?:it|object|particle|body|thing|something|mass|is|was|then|and|when|which|that|water|trapdoor)$/.test(got)) return s;
  const from = T[0].id, id = got.replace(/ /g, '_'), re = JSON.stringify(s.scene).replaceAll(`"${from}"`, `"${id}"`).replaceAll(`"is":"${id}"`, `"is":"${got}"`); s.scene = JSON.parse(re); return s;
}
function placed(s0, words) {
  const s = trueName(ownName(s0, words), words), S = s?.scene;
  // (so high above the water: water is what is under it)
  if (S?.course?.length === 1 && S.course[0].piece === 'ground' && !S.course[0].length && /\b(?:above|into|hits?|reach(?:es)?|enters?|lands? (?:in|on)) the (?:water|sea|lake|river|pond|ocean)\b/i.test(words) && !/\b(?:bridge|bank|beach|shore|sand)\b/i.test(words)) { const T0 = S.things?.[0], h = S.things?.length === 1 && T0.start?.height; if (h > 0 && h < 12) { S.course = [{ piece: 'cliff', height: h, is: 'pier' }, { piece: 'water' }]; const { height: _h, ...st } = T0.start; T0.start = { ...st, at: 'cliff.edge' }; } else S.course = [{ piece: 'water', id: 'ground' }]; }
  // (somebody diving off a board or a platform is over a pool)
  if (S?.course && /\b(?:diver|dives?|diving)\b/i.test(words) && !/\b(?:sky|cliff|sea|lake|river|goalkeeper|keeper|hawk|falcon|eagle|gannet|plane)\b/i.test(words) && /\b(?:platform|board)\b/i.test(words)) S.course = S.course.map((p) => (p.piece === 'ground' && !p.length ? { piece: 'water', is: 'pool' } : p)); if (!S?.course || !S.things?.length) return s; const floor = S.course.length === 1 && S.course[0].piece === 'ground' ? S.course[0] : null;
  if (floor && SWIMS.test(words) && /\b(?:leaves?|leaps?|jumps?|breach\w*|shoots?|bursts?|launch\w*)\b/i.test(words) && /\b(?:water|sea|ocean|surface|river|lake|pool)\b/i.test(words)) { S.course[0] = { piece: 'water' }; for (const t of S.things) if (/^ground/.test(t.start?.at || '')) t.start = { ...t.start, at: t.start.at.replace('ground', 'water') }; }
  for (const t of S.things) if (floor && /\bcrane\b(?:[^.]|[.](?=[0-9]))*\b(?:drops?|releases?|lets?|loses?|slips?)\b|\b(?:slips?|falls?|drops?) (?:off|from) (?:a|the) crane\b/i.test(words) && t.start?.at === 'ground.start' && t.start.height > 0 && !(t.launch?.speed > 0)) { t.start = { air: t.start.height }; delete t.launch; }
  return s;
}
const DOWN_FOR = /\b(?:how long|how much time|time)\b(?:(?! and |in the air)[^.?])*\b(?:(?:coming|going|falling|fall|travelling) (?:back )?down(?: again)?(?: for)?(?=\s*[?.]|\s+from (?:the|its) (?:top|highest|greatest|maximum)\b)|falling(?: for)?(?=\s*[?.])|(?:from|after) (?:the|its) (?:top|highest point|greatest height|maximum height)(?: (?:back )?(?:down )?to (?:the )?(?:ground|floor|water|sea|hand|thrower|bottom))?)\s*[?.]|\b(?:how long|time)\b(?:(?! and |in the air)[^.?])*\b(?:from (?:the|its) (?:top|highest point|greatest height|maximum height)) (?:back )?(?:down )?to\b/i;
const UP_FOR = /\b(?:how long|how much time|after how (?:long|many seconds)|when|time)\b(?:(?! and |in the air)[^.?])*\b(?:(?:going|go|travelling|moving) (?:up|upwards?)|rising|rises?|climb(?:ing|s)?|on (?:its|the|her|his) way up|(?:starts?|begins?) (?:to )?(?:fall(?:ing)?|com(?:e|ing) (?:back )?down|drop(?:ping)?|descend(?:ing)?)|turns? (?:round|around|back)|reach(?:es)? (?:its|the|his|her) (?:highest point|top|greatest height|maximum height)|(?:momentarily|instantaneously) (?:at rest|stationary|stops?|comes? to rest))(?: for)?\s*[?.]/i;
/** the part of a flight asked about: how long it is going up for, how long coming down (not the whole time it is in the air) */
function partOf(s, words) {
  const asks = s?.scene?.asks; if (!asks) return s; const up = UP_FOR.test(words), down = !up && DOWN_FOR.test(words); if (!up && !down) return s;
  for (const a of asks) { const L = (s.scene.things || []).find((q) => q.id === a.thing)?.launch; if (a.q === 'time' && a.at === 'lands' && !a.from && L && (L.dir === 'up' || L.angle > 0)) { if (up) a.at = 'top'; else a.from = 'top'; } }
  return s;
}
export function setupFrom(words) {
  const s = setupAs(words); if (s) return namesRight(s, words);
  // (two stages, one after the other, which nothing above reads; then the same question said another way: setups-stages.js)
  const two = stagesFrom(plainOf(words), taker); if (two) return namesRight(two, words);
  const other = otherWords(words), again = other && (setupAs(other) || stagesFrom(plainOf(other), taker)); return again ? namesRight(again, words) : null;
}
const plainOf = (words) => oneUnit(tidied(inUnits(spelt(String(words || '')).replace(/[\u00a0\u2009\u202f]/g, ' '))).text, true);
function setupAs(words) {
  const said = String(words || ''), plain = () => plainOf(said);
  // (something breaks in it, and when is said: js/scene/setups-break.js, in the same plain words as the rest)
  return (/window|wall|glass|greenhouse|explod|burst|pops?\b|blows? up|goes off|detonat/i.test(said) ? breakingFrom(plain()) : null) || crashes(partOf(readFrom(words), said), said) || lastly(plain());
}
function readFrom(words) {
  // (on the Moon, and not told how hard things fall there: as they do on the Moon, and said to be taken so)
  const far = gravityOn(words); if (far) { const s = setupOf(`${String(words).trim().replace(/([^.?!])$/, '$1.')} Take g = ${far.g} m/s².`); for (const k of ['scene', 'sketch']) if (s?.[k]) s[k].gOn = far.on; return s; }
  return setupOf(words);
}
function setupOf(words) {
  // (every reading starts from the same plain words: tidy.js)
  const { text: said, g } = tidied(inUnits(spelt(String(words || '')).replace(/[\u00a0\u2009\u202f]/g, ' '))), one = madeFrom(said, g); if (one && !one.bad) return placed(one, said);
  // (typed in a hurry: "2 cars", "doesnt", "whats". Tried only when the words as they stand come to nothing)
  const neat = hurried(said), units = (x) => inUnits(spelt(x)), two = neat === said ? null : madeFrom(units(neat), g);
  if (!two || two.bad) { const si = oneUnit(units(neat), true), three = si === neat ? null : madeFrom(si, g); if (three && !three.bad) return placed(three, si);
    // (one word in it that no rule knows: read with an everyday word of its kind, and its own name put back)
    if (!one && !two) for (const s of standIns(units(neat))) { const r = madeFrom(s.text, g); if (r && !r.bad) return placed(named(r, s), said); }
    return placed(one, said); }
  if (two.sketch) restSaid(two, said, neat); return placed(two, neat);
}
function madeFrom(words, g0 = null) {
  const text = otherwise(untrapped(words)).trim();
  if (text.length < 25 || text.length > 700 || /\b(?:part|hence|given that)\b(?:[^.]|[.](?=[0-9]))*\([a-d]\)|\([bcd]\)|\bin terms of\b(?! g\b)|\bshow that\b/i.test(text) || (/\bin terms of g\b/i.test(text) && !/\d ?m ?(?:\/ ?s|s⁻¹|s\^-1)/.test(text))) return null;
  // (g said in the question is g, and no one else's number)
  let g = g0 || 9.8; const rest = text.replace(/\bg\s*(?:=|is|as|to be)\s*(\d+(?:\.\d+)?)\s*(?:m\s*\/\s*s\s*(?:\^?2|²)|m\s*s\s*(?:\^?[-−]2|⁻²)|N\s*\/\s*kg)?/i, (m, v) => { g = +v; return ' '; });
  // (6.4 × 10²³ is one number, not two)
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'; const plain = rest.replace(/(\d(?:\.\d+)?)e([+-]?\d{1,2})(?![\w.])/gi, '$1 × 10^$2').replace(/(\d+(?:\.\d+)?)\s*(?:×|x|\*)\s*10\s*(?:\^?\s*\(?([-−]?\d{1,2})\)?(?!\d)|(⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]{1,2}))/g, (m, a, n, s) => { const k = n != null ? +n.replace('−', '-') : +[...s].map((c) => (c === '⁻' ? '-' : SUP.indexOf(c))).join(''), x = +a * 10 ** k; return Math.abs(k) > 30 ? m : k < 0 ? x.toFixed(Math.min(20, -k + 6)).replace(/0+$/, '') : BigInt(Math.round(x)).toString(); });
  // (as it stands; then with its ways of saying things loosened; then said over as a book would say it)
  // (what lets it go has to be in the picture: a crane's sack is the reader's, with its crane)
  const bar = /\b(?:crane|helicopter|balloon|drone)\b/i.test(plain) ? ['lands_with', 'falls_by', 'falls_for'] : [], said = inPlain(plain), one = fromPlain(said, g, bar); if (one && !one.bad) return one;
  const tried = new Set([said]), again = (t) => { if (tried.has(t)) return null; tried.add(t); const s = fromPlain(t, g, bar); return s?.bad ? null : s; }; const loose = looser(relaxed(said)), long = plainly(said); let two = again(loose) || again(long) || again(looser(relaxed(long))) || again(massless(said)) || again(massless(long)) || again(weighed(said, g)) || one;
  // (held by ropes and not by trestles: what they pull with is a tension)
  if (two?.setup === 'beam' && isRoped(said)) for (const q of two.sketch?.quantities || []) if (/^R[12]$/.test(q.sym)) q.say = `tension in the ${q.sym === 'R1' ? 'first' : 'second'} rope`;
  if (two?.sketch) restSaid(two, said, long);
  return two;
}
/** a start from rest the question never said is said to be assumed */
function restSaid(two, said, long) {
  if (/\bfrom rest\b/i.test(long) && !/\brest\b|\b(?:0|zero|nought) ?(?:to|-)/i.test(said)) for (const q of two.sketch.quantities) if (q.sym === 'u' && q.value === 0) q.assumed = 'it is taken to start from rest';
}
/** the first reading that comes out: one whose laws give no answer (a number put on the wrong letter, a letter left out) is passed over and the next one tried */
function fromPlain(rest, g, bar = []) {
  const skip = new Set(bar); let first = null;
  for (let i = 0; i < 5; i++) { const s = pickOne(rest, g, skip); if (!s) return first; if (!s.sketch) return s; let ok = false; try { ok = solveSketch(s.sketch).ok; } catch { ok = false; } if (ok) return s; first ||= { ...s, bad: true }; skip.add(s.setup); }
  return first;
}
function pickOne(rest, g, skip) {
  const t = rest.toLowerCase();
  for (const [name, has, not, readIt, show] of RECIPES) {
    if (skip.has(name) || !has.test(t) || refuses(not, t)) continue;
    const q = taker(rest); let v = null;
    try { v = readIt(q, t, rest); } catch { v = null; }
    if (!v || q.left()) continue;
    const { some, spare, masses, ...vals } = v, S = SETUPS[name], letters = Object.entries(vals).filter(([k, x]) => S.letters.includes(k) || (k === 't' && fin(x)));
    const known = letters.filter(([, x]) => fin(x)), missing = letters.filter(([, x]) => !fin(x)).map(([k]) => k);
    if (some ? known.length < some : missing.some((k) => k !== 'L')) continue;
    const given = Object.fromEntries(known), look = show(given), asked = LAST(t);
    if (name === 'conical' && !('m' in given)) { if (ASKS.T.test(asked)) continue; }
    // (nothing moves if the hanging load cannot beat friction or the slope: a question for the reader)
    if (/^pulley_/.test(name) && !(given.m2 > given.m1 * ((given.mu || 0) * (given.theta ? cos(given.theta) : 1) + (given.theta ? sin(given.theta) : 0)))) continue;
    let asks = look.ask.filter((k) => !(k in given) && (!ASKS[k] || (name === 'pull' && k === 'P' ? /force|tension|\bpull/ : ASKS[k]).test(asked)));
    if (name === 'two_ropes') asks = ['T1', 'T2']; if (name === 'seesaw') asks = ['d2']; if (name === 'beam') asks = ['R1', 'R2']; if (name === 'combine') asks = ['v']; if (name === 'floor_grip') asks = [given.a == null ? 'a' : 'mu'];
    if (name === 'vertical_circle') asks = /\bbottom\b|\blowest\b/.test(asked) ? ['u'] : ['v']; if (name === 'two_forces') asks = /direction|\bangle\b/.test(asked) ? ['R', 'alpha'] : ['R'];
    if (name === 'slope_pull' && 'a' in given) asks = ['T'];
    if (!asks.length) continue;
    const word = (k) => (name === 'tow' && /^R[12]$/.test(k) ? (k === 'R1' ? 'resistance on the one in front' : 'resistance on the one behind') : name === 'pull' && k === 'P' ? 'pull' : name === 'pull' || name === 'slope_pull' ? { R: 'normal reaction', T: 'pull up the slope', F: 'friction' }[k] || SAY[k] : name === 'beam' && k === 'W' ? 'weight' : name === 'two_forces' && k === 'R' ? 'resultant' : name === 'combine' && k === 'v' ? 'speed together' : name === 'vertical_circle' && k === 'v' ? 'speed at the top' : SAY[k]);
    const spareM = spare != null ? [{ sym: 'm', value: spare, unit: 'kg', say: 'mass' }] : [];
    const ids = look.things.map((x) => x[0]), of = (k) => (/^m1$/.test(k) ? ids[0] : /^m2$/.test(k) ? ids[1] : null);
    const quantities = [...Object.entries(given).map(([k, x]) => ({ sym: of(k) ? 'm' : k, ...(of(k) ? { of: of(k) } : {}), value: x, unit: masses && /^F/.test(k) ? 'kg' : name === 'pull' && k === 'P' ? 'N' : UNIT[k], ...(word(k) ? { say: word(k) } : {}) })), ...spareM, ...asks.map((k) => ({ sym: k, value: '?', unit: name === 'pull' && k === 'P' ? 'N' : name === 'climb' && k === 'W' ? 'J' : UNIT[k], say: word(k) || k }))];
    if (S.letters.includes('g')) quantities.push({ sym: 'g', value: g, unit: 'm s^-2', say: 'gravity' });
    if (given.t > 0 && asks.includes('v') && /^pulley/.test(name)) quantities.push({ sym: 'u', value: 0, unit: 'm s^-1', say: 'speed at first' });
    const noMass = name === 'conical' && !('m' in given); if (noMass) quantities.push({ sym: 'm', value: 1, unit: 'kg', say: 'mass', assumed: 'it does not change the answer' });
    const bind = Object.fromEntries(S.letters.map((k) => [k, of(k) ? `m@${of(k)}` : k]));
    const down = (id, sym) => ({ of: id, sym, kind: 'force', dir: 'down' }), arrows = [];
    if (/^pulley/.test(name)) { arrows.push({ of: 'A', sym: 'T', kind: 'force', dir: name === 'pulley' ? 'up' : 'right' }, { of: 'B', sym: 'T', kind: 'force', dir: 'up' }, { of: 'B', sym: 'a', kind: 'acceleration', dir: 'down' }); }
    else if (name === 'tow') arrows.push({ of: 'A', sym: 'D', kind: 'force', dir: 'right' }, { of: 'A', sym: 'T', kind: 'force', dir: 'left' }, { of: 'B', sym: 'T', kind: 'force', dir: 'right' }, { of: 'A', sym: 'a', kind: 'acceleration', dir: 'right' });
    else if (name === 'ladder') arrows.push(down('A', 'W'), { of: 'A', sym: 'R', kind: 'force', dir: 'up' }, { of: 'A', sym: 'F', kind: 'force', dir: 'right' }, { of: 'A', sym: 'N', kind: 'force', dir: 'left' });
    else if (name === 'combine') arrows.push({ of: 'A', sym: 'u1', kind: 'velocity', dir: 'right' }, ...(given.u2 ? [{ of: 'B', sym: 'u2', kind: 'velocity', dir: 'right' }] : []), { of: 'A', sym: 'v', kind: 'velocity', dir: 'right' });
    else if (name === 'beam') arrows.push(down('A', 'W'), { of: 'A', sym: 'R1', kind: 'force', dir: 'up' }, { of: 'A', sym: 'R2', kind: 'force', dir: 'up' });
    else if (name === 'floor_grip') arrows.push({ of: 'A', sym: 'a', kind: 'acceleration', dir: 'right' });
    else if (look.arrows && name !== 'two_ropes') arrows.push(...look.arrows.map(([sym, dir]) => ({ of: 'A', sym, kind: 'force', dir })), ...(/pull/.test(name) && !(given.a === 0) ? [{ of: 'A', sym: 'a', kind: 'acceleration', dir: name === 'pull' ? 'right' : given.theta }] : []));
    else if (name === 'two_ropes') arrows.push(down('A', 'W'), ...look.arrows.map(([sym, dir]) => ({ of: 'A', sym, kind: 'force', dir })));
    else if (/^hanging/.test(name)) arrows.push({ of: 'A', sym: 'T', kind: 'force', dir: 'up' });
    else if (name === 'conical') arrows.push({ of: 'A', sym: 'T', kind: 'force', dir: 90 }, { of: 'A', sym: 'v', kind: 'velocity', dir: 'right' });
    else if (name === 'seesaw') arrows.push(down('A', 'F1'), down('B', 'F2'));
    else if (name === 'climb') arrows.push({ of: 'A', sym: 'W', kind: 'force', dir: 'up' });
    else arrows.push({ of: 'A', sym: 'v', kind: 'velocity', dir: 'right' });
    return { setup: name, sketch: { g, things: look.things.map(([id, is, on, a]) => ({ id, is, on, ...(fin(a) ? { angle: a } : {}) })), quantities, laws: [{ law: name, bind }, ...(given.t > 0 && asks.includes('v') && /^pulley/.test(name) ? [{ law: 'suvat_v', bind: { v: 'v', u: 'u', a: 'a', t: 't' } }] : [])],
      arrows, motion: look.circle ? [{ of: 'A', kind: 'circle', r: 'r', v: 'v' }] : [], asks: asks.map((sym) => ({ sym })) } };
  }
  return moreFrom(rest, { g, taker, last: LAST, skip });
}
