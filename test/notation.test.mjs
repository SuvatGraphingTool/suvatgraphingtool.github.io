// notation.test.mjs — proves the maths is set as maths. Run with:
//     node test/notation.test.mjs
//
// Two halves, and the second is the one that matters.
//
//   1. The notation module itself: given this source, print exactly this.
//   2. A SWEEP of everything the app can actually put on screen — every
//      equation, every rearrangement, every substitution, every row of the
//      working, over a spread of scenarios — checked against a blacklist of
//      programmer's maths. If anybody ever writes (v^2 - u^2)/(2a) straight
//      into a string that reaches a student, this is what catches it.
//
// Adding a formula? You do not need to add a test. Add it through M`` and the
// sweep covers it. Add it as a raw string and the sweep fails. That is the
// whole point of the file.

import fs from 'node:fs';
import { mathHTML, mathText, num, signed } from '../js/notation.js';
import { EQUATIONS, solve } from '../js/core/suvat.js';
import { flight, derivation, timeAbove } from '../js/core/projectile.js';
import { solveLaunch } from '../js/core/solve.js';
import { buildWorking, resolveAt, obstacleCheck } from '../js/working.js';
import { solveDescent, descentWorking, resolveDescent } from '../js/core/descent.js';
import { descentPanes, plotSpec, PRE_SAY } from '../js/render/drop.js';
import { SCENARIOS, GROUPS } from '../js/scenarios.js';
import { toApp } from '../js/core/question.js';
import { readoutHTML, solutionHTML, proseHTML } from '../js/ai/readout.js';
import { trajectory } from '../js/core/trajectory.js';
import { solveRoad, roadWorking } from '../js/core/road.js';
import { readBlueprint, solveBoard } from '../js/board/blueprint.js';
import { solvePair, pairWorking } from '../js/core/pair.js';
import { solveJourney, journeyWorking } from '../js/core/journey.js';
import { solveOvertake, overtakeWorking } from '../js/core/overtake.js';
import { solvePlane, planeWorking } from '../js/core/plane.js';
import { solveTarget, targetWorking } from '../js/core/target.js';
import { solveHeight } from '../js/core/height.js';
import { solveCatch } from '../js/core/catch.js';
import { solveTrip } from '../js/core/trip.js';
import { solveTwoPlane } from '../js/core/twoplane.js';
import { solveBounce, bounceWorking } from '../js/core/bounce.js';
import { KITS } from '../js/kits/index.js';
import { resolveKit } from '../js/kitresolve.js';
import { LIBRARY } from '../js/library.js';
import { EXPERIMENTS } from '../js/experiments.js';
import { WONDERS } from '../js/wonders.js';
import { LABS } from '../js/labs.js';
import { givenHTML, answersHTML, workingHTML, noteHTML } from '../js/board/frames.js';

// THE SAME SWEEP, IN ARABIC. Run a second time with SUVAT_LANG=ar (the end of this
// file does it): everything the app can display, turned Arabic as the page turns
// it, must hold no Latin letter, no hyphen minus and no computer maths. Only the
// digits stay. The groups that test the English table sit out.
const ARABIC_RUN = process.env.SUVAT_LANG === 'ar';
if (ARABIC_RUN) {
  const { useDictionary } = await import('../js/i18n.js');
  const { default: AR, GENERIC } = await import('../js/i18n/ar.js');
  useDictionary('ar', AR, GENERIC);
}
const { localizeHTML } = await import('../js/i18n.js');
const ENGLISH_ONLY = /^(Unicode output|HTML output|Numbers|Nothing that can hold|The four panes say|The scenarios say)/;
const latinLeft = new Set();
if (ARABIC_RUN && process.env.SWEEP_OUT) globalThis.__i18nMissed = new Set();

let pass = 0, fail = 0;

function is(actual, expected, label) {
  if (actual === expected) { pass++; console.log(`  ok   ${label}`); }
  else { fail++; console.log(`  FAIL ${label}\n         got  ${actual}\n         want ${expected}`); }
}
function ok(cond, label, detail) {
  if (cond) { pass++; console.log(`  ok   ${label}`); }
  else { fail++; console.log(`  FAIL ${label}${detail ? `\n         ${detail}` : ''}`); }
}
function group(name, fn) {
  if (ARABIC_RUN && ENGLISH_ONLY.test(name)) return;
  console.log(`\n${name}`); fn();
}

/* == 1 · the notation itself ========================================== */

group('Unicode output: the source reads one way, the screen another', () => {
  const THIN = '\u2009';   // the gap between implicit factors
  is(mathText('v = u + at'), 'v = u + at', 'the simplest one is untouched');
  is(mathText('v^2 = u^2 + 2as'), 'v² = u² + 2as', 'powers become superscripts');
  is(mathText('(v^2 - u^2)/(2a)'), '(v² − u²)⁄2a', 'a fraction slash, not a solidus');
  is(mathText('sqrt(u^2 + 2gh)'), '√(u² + 2gh)', 'a radical sign');
  is(mathText('u sin theta'), `u${THIN}sin${THIN}θ`, 'Greek by name, function upright');
  is(mathText('u sin theta t'), `u${THIN}sin${THIN}θ${THIN}t`, 'separate symbols get air between them');
  is(mathText('cos^2 theta'), `cos²${THIN}θ`, 'a squared trig function');
  is(mathText('9.81 [m s^-2]'), '9.81 m s⁻²', 'units carry negative indices');
  is(mathText('x <= y != z ~= w -> q'), 'x ≤ y ≠ z ≈ w → q', 'relations are real symbols');
  is(mathText('v = +-sqrt(u^2 + 2as)'), 'v = ±√(u² + 2as)', 'plus-or-minus');
  is(mathText('t = h/abs(u sin theta)'), `t = h⁄|u${THIN}sin${THIN}θ|`, 'the size of a quantity');
  is(mathText('35°'), '35°', 'degrees sit tight against the number');
  is(mathText('1.2e5'), '1.2 × 10⁵', 'standard form, not exponent notation');
  is(mathText('2a'), '2a', 'a numeral binds to what follows it');
  is(mathText('3 - -5'), '3 − (−5)', 'two signs in a row are bracketed, never doubled');
});

group('HTML output: the structures Unicode cannot draw', () => {
  const frac = mathHTML('(v^2 - u^2)/(2a)');
  ok(frac.includes('m-frac') && frac.includes('m-fnum') && frac.includes('m-fden'),
     'a fraction is stacked over a bar, not written along one line');
  ok(mathHTML('sqrt(u^2 + 2gh)').includes('m-rad'),
     'a radical gets a vinculum, so the radicand needs no brackets');
  ok(mathHTML('u_y = 0').includes('<sub'), 'subscripts are real subscripts');
  ok(mathHTML('v = u + at').includes('<i class="m-var">v</i>'),
     'quantities are italic — ISO 80000-2');
  const trig = mathHTML('u sin theta');
  ok(trig.includes('<span class="m-fn">sin</span>') && !trig.includes('<i class="m-var">sin</i>'),
     'function names are upright, so sin is not s times i times n');
  ok(mathHTML('9.81 [m s^-2]').includes('class="m-unit"'),
     'units are upright too — m is a metre, not a variable');
  ok(!mathHTML('a < b').includes('<b'), 'angle brackets in the source are escaped');
});

group('Numbers', () => {
  is(num(-9.81), '−9.81', 'a minus sign, not a hyphen');
  is(num(9.8, 2, { trim: true }), '9.8', 'trailing zeros can be trimmed');
  is(num(Infinity), '∞', 'infinity');
  is(num(-Infinity), '−∞', 'and negative infinity');
  is(num(123456.7), '1.235 × 10⁵', 'large values go to standard form');
  is(num(0.00001234), '1.234 × 10⁻⁵', 'and small ones');
  is(signed(-9.81), '(−9.81)', 'a negative being substituted gets brackets');
  is(signed(9.81), '9.81', 'a positive one does not');
});

/* == 2 · the sweep ==================================================== */

// Programmer's maths, every form of it. A string that reaches a student may
// contain none of these.
const BANNED = [
  { re: /\^/,                  why: 'a caret instead of a superscript' },
  { re: /\bsqrt\b/,            why: 'the word sqrt instead of a radical sign' },
  { re: /\*/,                  why: 'an asterisk instead of a multiplication sign' },
  { re: /\//,                  why: 'a slash instead of a fraction bar' },
  { re: /<=|>=|!=|~=/,         why: 'a two-character comparison instead of one symbol' },
  { re: /-\s*\d|\d\s*-/,       why: 'a hyphen where a minus sign belongs' },
  { re: /\b(?:theta|alpha|beta|lambda|omega|sigma)\b/, why: 'a Greek letter spelled out' },
  { re: /\be[+-]\d/,           why: "a programmer's exponent, e+5" },
  { re: /_[A-Za-z0-9]/,        why: 'an underscore instead of a subscript' },
  { re: /\+-|\+\/-/,           why: 'plus-or-minus typed out' },
  { re: /->|-->/,              why: 'an arrow typed out' },
  { re: /\bInfinity\b|\bNaN\b|\bundefined\b/, why: 'a raw JavaScript value' },
];

const BANNED_AR = [{ re: /[A-Za-z]/, why: 'a Latin letter in Arabic mode' }, ...BANNED];

// The notation module emits markup. Tags become spaces rather than vanishing,
// so stripping them can never fuse two tokens into a word that reads clean.
const visible = (html) => String(html)
  .replace(/<[^>]*>/g, ' ')
  .replace(/&[a-z]+;/g, ' ');

function check(label, html, bag) {
  if (html == null) return;
  if (ARABIC_RUN) {
    const said = visible(localizeHTML(html));
    const bad = BANNED_AR.find((b) => b.re.test(said.replace(/م\/ث|كم\/س/g, '')));
    if (bad) { latinLeft.add(said.replace(/\s+/g, ' ').trim()); bag.push(`${label}: ${bad.why}\n           ${said.replace(/\s+/g, ' ').trim()}`); }
    return;
  }
  const text = visible(html);
  for (const b of BANNED) {
    if (b.re.test(text)) bag.push(`${label}: ${b.why}\n           ${text.replace(/\s+/g, ' ').trim()}`);
  }
}

group('Every one of the five, typeset', () => {
  const bag = [];
  for (const eq of EQUATIONS) check(`equation ${eq.id}`, eq.tex, bag);
  ok(bag.length === 0, "the five equations carry no programmer's maths", bag.join('\n         '));
  ok(EQUATIONS.every((e) => String(e.tex).includes('class="m"')),
     'and every one of them is typeset, not a bare string');
});

group("The solver's working, over every rearrangement it can reach", () => {
  // Three knowns at a time, across enough combinations that each of the five
  // equations gets rearranged for each of its variables at least once.
  const COMBOS = [
    { u: 0, a: 9.81, t: 3 },      { u: 0, v: 27, t: 8 },     { u: 5, v: 15, a: 2 },
    { v: 12, a: -9.81, t: 1.5 },  { u: 20, a: -9.81, s: 0 }, { s: 100, u: 0, t: 4 },
    { s: -40, v: -28, a: -9.81 }, { s: 12, u: 3, v: 9 },     { u: -4, v: 4, t: 2 },
    { s: 0, u: 14, a: -9.81 },    { s: 45, a: 2, t: 5 },     { u: 1e6, a: -9.81, t: 2 },
    { s: 1e-5, u: 0, a: 9.81 },   { v: 0, a: -9.81, s: 10 },
  ];
  const bag = [];
  let steps = 0;
  for (const c of COMBOS) {
    const r = solve(c);
    if (!r.ok) continue;
    for (const st of r.steps) {
      steps++;
      check('formula', st.formula, bag);
      check('rearranged', st.rearranged, bag);
      check('substitution', st.substitution, bag);
      if (st.warning) check('warning', st.warning, bag);
    }
  }
  ok(steps > 20, `the sweep reaches the solver (${steps} steps)`);
  ok(bag.length === 0, 'nothing the solver shows is written as code', bag.join('\n         '));
});

group('The working panel, across the scenarios it is written for', () => {
  const CASES = [
    { u: 25, theta: 40, h: 0, g: 9.81 },      // the simple arc
    { u: 25, theta: 40, h: 32, g: 9.81 },     // off a cliff
    { u: 14, theta: 90, h: 0, g: 9.81 },      // straight up
    { u: 0, theta: -90, h: 80, g: 9.81 },     // dropped
    { u: 18, theta: -35, h: 40, g: 9.81 },    // thrown down at an angle
    { u: 20, theta: 0, h: 25, g: 1.62 },      // horizontal, on the Moon
    { u: 12, theta: 60, h: 5, g: 0 },         // no field at all
    { u: 30, theta: 20, h: 100, g: 24.79 },   // Jupiter, and a long drop
  ];
  const bag = [];
  let rows = 0;
  for (const p of CASES) {
    const f = flight(p);
    for (const t of [0, 0.4, f.tFlight / 2, f.tFlight]) {
      if (!isFinite(t)) continue;
      for (const st of buildWorking(f, t)) {
        check('step title', st.title, bag);
        if (st.note) check('step note', st.note, bag);
        for (const r of st.rows) {
          rows++;
          check('formula', r.f, bag);
          check('substitution', r.s, bag);
          if (r.r) check('result', r.r, bag);
        }
      }
      // the resolve card: both blocks, all three rows of each
      const R = resolveAt(f, t);
      for (const b of [R.velocity, R.displacement]) {
        for (const part of [b.x, b.y, b.r]) {
          check('resolve formula', part.formula, bag);
          check('resolve substitution', part.sub, bag);
          check('resolve note', part.note, bag);
        }
      }
      check('convention', R.convention, bag);
    }
    for (const st of derivation(f)) {
      check('derivation title', st.title, bag);
      for (const L of st.lines) { check('derivation', L.tex, bag); check('derivation', L.sub, bag); }
    }
    check('obstacle', obstacleCheck(f, { x: 30, height: 8 }).text, bag);
  }
  ok(rows > 100, `the sweep reaches the working panel (${rows} rows)`);
  ok(bag.length === 0, 'nothing in the working is written as code', bag.join('\n         '));
});

group('Whatever the engine says back on screen two', () => {
  const INPUTS = [
    [{ u: 25, g: 9.81, s: 60 }, {}],
    [{ u: 25, g: 9.81, t: 3 }, {}],
    [{ s: 100, t: 4, g: 9.81, h: 12 }, {}],
    [{ u: 20, v: 30, h: 25.51 }, {}],
    [{ g: 9.81, h: 80 }, { noAngle: true }],
    [{ u: 14, g: 9.81 }, { lockAngle: true, theta: 90 }],
    [{ u: 14, g: 9.81, s: 10 }, { lockAngle: true, theta: 90 }],   // refused
    [{ u: 5 }, {}],                                                // refused
    [{ u: 25, g: 9.81, s: 60, t: 9 }, {}],                         // contradictory
    [{ v: 30, t: 2, g: 9.81 }, {}],
  ];
  const bag = [];
  let said = 0;
  for (const [input, opts] of INPUTS) {
    const r = solveLaunch(input, opts);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    if (r.convention) check('convention', r.convention, bag);
    if (r.moment) check('moment', r.moment.text, bag);
  }
  ok(said > 15, `the sweep reaches the engine's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing the engine says is written as code', bag.join('\n         '));
});


group('The Past-paper library: over the wall, everything it says', () => {
  const K = KITS.target;
  const INPUTS = [
    { g: 9.8, u: 28, d: 40, H: 20, kind: 'point', find: 'theta' },
    { g: 9.8, u: 35, d: 100, H: 20, kind: 'tree', find: 'theta', flag: 130, pick: 'flat' },
    { g: 9.8, d: 38.4, H: 3, kind: 'face', find: 'time', T: 2.4 },
    { g: 9.8, h0: 2, d: 20, H: 0.75, kind: 'point', find: 'apex', top: 3 },
    { g: 9.8, d: 20, H: 2, kind: 'point', find: 'apex', top: 5 },
    { g: 9.8, h0: 2.4, ux: 30, uy: -1.4, tAt: 0.4, H: 0.9, kind: 'net' },
    { g: 9.8, h0: 5, ux: 14, uy: 0, H: 2, d: 5, kind: 'wall' },
    { g: 9.8, h0: 5, ux: 14, uy: 0, H: 2, kind: 'wall' }, { g: 9.8, u: 2, theta: 10, H: 3, kind: 'net' },
    { g: 9.8, u: 20, theta: 30, d: 50, H: 3, kind: 'face' }, { g: 9.8, u: 20, d: 30, H: 9.3833, find: 'theta' },
    { g: 9.8, u: 35, d: 100, H: 20, kind: 'tree', find: 'theta', flag: 130 }, { g: 9.8, u: 20, theta: 30, d: 30, H: 6, kind: 'net', flag: 50 },
    { g: 9.8, theta: 30, d: 40, H: 20, find: 'u', kind: 'wall' },
    { g: 9.8, theta: -20, u: 12, h0: 10, d: 5, H: 4, kind: 'tree' },
    { g: 10, u: 20, theta: 30, d: 30, H: 6, kind: 'net' },
    { g: 9.81, u: 10, theta: 30, d: 30, H: 6, kind: 'point', flag: 5 },
    { g: 9.8, u: 10, theta: 45 },
    { g: 9.8, u: 10, d: 40, H: 20, find: 'theta' }, { g: 9.8, theta: 30, d: 40, H: 30, find: 'u' },
    { g: 9.8, u: 5, d: 40, H: 2, find: 'theta' }, {}, { g: 9.8, u: 10, theta: 45, ux: 3 },
  ];
  const bag = [];
  let said = 0;
  for (const k of INPUTS) {
    const r = solveTarget(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    for (const st of targetWorking(r)) {
      check('title', st.title, bag);
      for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      if (st.note) check('note', st.note, bag);
    }
    if (r.ok) {
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) {
        const h = K.hud(r.f, t);
        for (const b of [...h.left, ...h.right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
      }
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(said > 150, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: from a cliff or a tower, everything it says', () => {
  const K = KITS.height;
  const INPUTS = [
    { place: 'tower', h: 49, u: 14.7, theta: 90, g: 9.8 }, { place: 'tower', h: 17.5, v: 28, theta: 90, g: 9.8, level: 19 },
    { place: 'cliff', h: 25, s: 100, theta: 45, g: 9.8 }, { place: 'cliff', h: 40, u: 15, theta: 0, g: 9.81, level: -10 },
    { place: 'cliff', h: 40, u: 15, theta: -30, g: 10 }, { place: 'tower', h: 30, u: 0, theta: -90, g: 9.8, level: 5 },
    { place: 'cliff', h: 60, t: 5, theta: 20, g: 9.8 }, { g: 9.8, h: 0, u: 5, theta: 0 }, {},
    { place: 'tower', theta: 90, tTop: 2.5, t: 7, g: 9.8 }, { place: 'cliff', h: 10, theta: 35, tTop: 1.5, g: 9.8, level: 3 },
  ];
  const bag = [];
  let said = 0;
  for (const k of INPUTS) {
    const r = solveHeight(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    if (r.ok) {
      for (const st of K.working(r, r.f.tMax / 2)) {
        check('title', st.title, bag);
        for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
        if (st.note) check('note', st.note, bag);
      }
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) for (const b of [...K.hud(r.f, t).left, ...K.hud(r.f, t).right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(said > 100, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: thrown, chased and caught, everything it says', () => {
  const K = KITS.catcher;
  const INPUTS = [
    { g: 9.8, h: 1.8, u: 14, theta: 60, yc: 0.3, c: { t0: 0.2 }, find: 'a' }, { g: 9.8, h: 1.8, u: 14, theta: 60, yc: 0.3, c: { t0: 0.2, a: 6.34 } },
    { g: 9.8, h: 1.8, u: 14, theta: 60, yc: 0.3, c: { a: 8 }, find: 't0' }, { g: 10, h: 0, u: 20, theta: 45, yc: 1, c: { a: 2, t0: 0.5 }, find: 'u' },
    { g: 9.81, h: 2, u: 10, theta: 30, yc: 0.5, c: { t0: 0, u: 1, a: 1 } }, { g: 9.8, u: 14, theta: 60, yc: 30, find: 'a' }, {},
  ];
  const bag = [];
  let said = 0;
  for (const k of INPUTS) {
    const r = solveCatch(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); } if (st.note) check('note', st.note, bag); }
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) for (const b of [...K.hud(r.f, t).left, ...K.hud(r.f, t).right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(said > 60, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: there and back, everything it says', () => {
  const K = KITS.trip;
  const INPUTS = [
    { segs: [{ who: 'car', v: 15, t: 6 }, { who: 'car', v: 15, t: 11 }, { who: 'car', v: 0, t: 2 }, { who: 'foot', u: -2, v: -2, t: 20 }, { who: 'foot', u: 0, v: 0 }, { who: 'foot', u: 5, v: 5 }], T: 60, back: 4 },
    { segs: [{ v: 4, t: 2 }, { v: 4, t: 3 }, { v: 0, t: 2 }, { u: -3, v: -3, t: 4 }] }, { segs: [{ v: 2.5, t: 0.4 }, { v: -1, t: 1.4 }] },
    { segs: [{ v: 5, t: 2 }, { u: 0, v: 0 }], T: 1 }, {},
  ];
  const bag = [];
  let said = 0;
  for (const k of INPUTS) {
    const r = solveTrip(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); } if (st.note) check('note', st.note, bag); }
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) for (const b of [...K.hud(r.f, t).left, ...K.hud(r.f, t).right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(said > 60, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: a parachute jump, everything it says', () => {
  const K = KITS.jump;
  const bag = [];
  let said = 0;
  for (const k of [{ g: 10, D: 550, t1: 3, a2: 12, t2: 2 }, { g: 9.8, T: 60, v1: 40, a2: 10, v2: 5 }, { g: 9.81, D: 1000, t1: 4, a2: 8, v2: 6 }, { g: 10, D: 10, t1: 3, a2: 12, t2: 2 }, { g: 10, t1: 3 }, { g: 10, t1: 3, a2: 12, t2: 2 }, { g: 10, a2: 12 }, {}]) {
    const r = K.solve(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); } if (st.note) check('note', st.note, bag); }
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) for (const b of [...K.hud(r.f, t).left, ...K.hud(r.f, t).right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(said > 30, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: two ships, everything it says', () => {
  const K = KITS.twoplane;
  const bag = [];
  let said = 0;
  for (const k of [{ units: 'km', A: { r0: { x: 2, y: -8 }, v: { x: -4, y: 8 } }, B: { r0: { x: 18, y: 12 }, v: { x: -6, y: -8 } }, at: { due: 'W', apart: 5 } },
    { units: 'km', A: { r0: { x: 9, y: 10 }, v: { x: 9, y: -2 } }, B: { r0: { x: 1, y: 4 }, v: { x: 4, y: 8 } }, at: { apart: 10, due: 'NE' } },
    { units: 'm', A: { r0: { x: 20, y: -17 }, v: { x: -6, y: 7 } }, B: { r0: { x: -8, y: 9 }, w: { x: 1, y: 2 } }, find: 'p', at: { due: 'SW', bOfA: true, dueT: 4 } },
    { units: 'm', A: { v: { x: 0, y: 3 } }, B: { r0: { x: 5, y: 0 }, v: { x: 0, y: 0 } }, at: { due: 'W', apart: 2 } }, {}]) {
    const r = K.solve(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); } if (st.note) check('note', st.note, bag); }
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(said > 30, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: three models, everything it says', () => {
  const K = KITS.models;
  const bag = [];
  for (const k of [{ u: 25, D: 48, a: 6, limit: 13, react: 0.2 }, { u: 30, D: 100, a: 4, limit: 20, react: 0.5 }, { u: 25, D: 10, a: 6, limit: 13, react: 0.2 }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: off the bench, everything it says', () => {
  const K = KITS.bench;
  const bag = [];
  for (const k of [{ look: 'foil', g: 9.81, d: 0.5, tGap: 0.14, drop: 0.08 }, { g: 9.81, d: 0.5, tGap: 0.14, drop: 0.0961 }, { g: 9.81, d: 0.5, u: 3 }, { look: 'table', g: 9.8, H: 0.8, R: 1.2 },
    { look: 'table', g: 9.8, H: 0.8, u: 2 }, { g: 9.81, u: 1, H: 0.1, d: 2 }, { g: 9.81, d: 0.5 }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: over the wall in a letter, everything it says', () => {
  const K = KITS.clears;
  const bag = [];
  for (const k of [{ g: 9.8, P: 1, Q: 0.5, beyond: 3, u: 54.6 }, { g: 9.8, P: 1, Q: 0.5, beyond: 3, a: 70.2 }, { g: 9.81, P: 2, Q: 0.7, beyond: 1.3, u: 30 }, { g: 9.8, P: 1, Q: 0.5, beyond: 3 }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: stage by stage, everything it says', () => {
  const K = KITS.chain;
  const bag = [];
  for (const k of [{ stages: [{ u: 20, v: 12, s: 640 }, { s: 1820, t: 70 }] }, { stages: [{ u: 18, a: 0, t: 0.5 }, { v: 0 }], S: 38 }, { stages: [{ u: 0, a: 1.5, t: 4 }, { a: 0, t: 6 }, { v: 0, s: 10 }] },
    { stages: [{ u: 4, a: -2, t: 5 }] }, { stages: [{ u: 20, v: 12, s: 640, t: 30 }] }, { stages: [{ u: 5 }, { a: 0 }] }, { stages: [{ u: 0, a: 1, t: 4 }, { a: 0 }], T: 3 }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: do they collide, everything it says', () => {
  const K = KITS.collide;
  const bag = [];
  for (const k of [{ A: { u: { x: 4, y: 2 }, a: { x: -0.4 } }, B: { r0: { x: 11.2 }, u: { x: 0.4, y: 0.6 }, a: { y: 0.2 } }, at: 10 },
    { A: { u: { x: 4, y: 2 }, a: { x: -0.4 } }, B: { r0: { x: 11 }, u: { x: 0.4, y: 0.6 }, a: { y: 0.2 } } }, { A: { u: { x: 2 } }, B: { r0: { x: 10 }, a: { x: -1 } } },
    { A: { r0: { x: -3, y: 1 }, u: { y: -2 } }, B: { a: { x: 1, y: -1 } } }, { A: { u: { x: 1 } }, B: { u: { x: 1 } } }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: known from two moments, everything it says', () => {
  const K = KITS.snapshots;
  const bag = [];
  for (const k of [{ u: { x: 2, y: -3 }, at2: { kind: 'r', t: 2, v: { x: 7, y: -10 } }, a2: { x: 4, y: 8.8 }, ask: { dir: 'NE', t: 3 } },
    { u: { x: -1, y: 4 }, tu: 1, at2: { kind: 'v', t: 4, v: { x: 5, y: -8 } }, ask: { t: 3.5 } }, { a: { x: 1.5, y: -2 }, at2: { kind: 'r', t: 2, v: { x: 7, y: -10 } }, ask: { dir: 'SE' } },
    { u: { x: 1 }, a: { x: 1 }, ask: { dir: 'W' } }, { u: { x: 1 }, a: { x: 1 }, at2: { kind: 'v', t: 2, v: { x: 3 } } }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: the displacement–time graph, everything it says', () => {
  const K = KITS.xtgraph;
  const bag = [];
  for (const k of [{ x0: 5, speed: 4, pts: [{ x: 5 }, { t: 3, x: 0 }, { t: 5, x: 0 }, { t: 7, x: -8 }, { t: 10, x: 4 }], tail: { c0: -96, c1: 20, c2: -1, speed: 4 }, ask: { ts: [2, 8, 9] } },
    { x0: 0, pts: [{ t: 2, x: 4 }, { t: 4, x: 0 }], ask: { ts: [2, 3] } }, { x0: 0, pts: [{ t: 2, x: 4 }], tail: { c0: 0, c1: 1, c2: 0 } },
    { x0: 0, speed: 2, pts: [{ t: 2, x: 4 }, { x: 4 }, { t: 6, x: 0 }], tail: { c0: 0, c1: 0, c2: 0 } }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: two robots, everything it says', () => {
  const K = KITS.robots;
  const bag = [];
  for (const k of [{ R: { r0: { x: -2, y: 1 }, r1: { x: 9, y: 23 }, t1: 11 }, S: { r0: { x: 25, y: 25 }, v: { x: -1, y: -1 } }, side: 50 },
    { R: { r0: { x: 0, y: 0 }, v: { x: 1, y: 0 } }, S: { r0: { x: -5, y: 0 }, v: { x: -1, y: 0 } } }, { R: { r0: { x: 0, y: 0 }, v: { x: 1, y: 1 } }, S: { r0: { x: 3, y: 0 }, v: { x: 1, y: 1 } } },
    { R: { r0: { x: 20, y: 0 }, v: { x: 1, y: 0 } }, S: { r0: { x: -20, y: 10 }, v: { x: 2, y: 0 } } }, { R: { r0: { x: 30, y: 0 }, v: { x: 1 } }, S: { r0: {}, v: {} } }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: two thrown up in letters, everything it says', () => {
  const K = KITS.letters;
  const bag = [];
  for (const k of [{ k: 0.5 }, { k: 0.5, U: 14, g: 9.8 }, { k: 1, when: 'after', c: 0.5 }, { k: 0.25 }, { k: 0 }, { k: 2, when: 'after', c: 1.5, U: 10, g: 10 }, { k: 1, when: 'after', c: 2 }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: two trains, everything it says', () => {
  const K = KITS.twotrains;
  const bag = [];
  const A = { stages: [{ kind: 'up', t: 30, a: 2 / 3 }, { kind: 'hold', t: 120 }, { kind: 'down', t: 30, v: 0 }] };
  for (const k of [{ A, B: { stages: [{ kind: 'up', t: 90 }, { kind: 'down', t: 90, v: 0 }] }, ask: { t: 96 } }, { A, B: { stages: [{ kind: 'up', t: 60 }, { kind: 'hold', t: 60 }, { kind: 'down', t: 60, v: 0 }] }, ask: { t: 40 } },
    { A: { stages: [{ kind: 'up', t: 30, a: 1 }, { kind: 'down', t: 30, v: 0 }] }, B: { stages: [{ kind: 'up', t: 90 }, { kind: 'down', t: 90, v: 0 }] } }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: past the posts, everything it says', () => {
  const K = KITS.posts;
  const bag = [];
  for (const k of [{ gaps: [{ s: 76, t: 4 }, { s: 219, t: 6 }] }, { gaps: [{ s: 76, t: 4 }], u: 12 }, { gaps: [{ s: 76, t: 4 }], a: 3.5 }, { gaps: [{ s: 100, t: 4 }, { s: 60, t: 4 }] },
    { gaps: [{ s: 76, t: 4 }, { s: 219, t: 6 }, { s: 100, t: 2 }] }, { gaps: [{ s: 10, t: 4 }, { s: 1, t: 6 }] }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: the velocity–time graph, everything it says', () => {
  const K = KITS.vtgraph;
  const bag = [];
  for (const k of [{ v0: 0, pts: [{ t: 4, v: -2 }, { t: 6, v: 2 }, { t: 11, v: 2 }, { t: 13, v: -4 }, { t: 16, v: -4 }, { t: 20, v: 0 }], ask: { t: 12 } },
    { v0: 2, pts: [{ t: 4, v: 2 }] }, { v0: 0, pts: [{ t: 4, v: 4 }, { t: 8, v: -4 }], ask: { s: 3 } }, { v0: 0, pts: [{ t: 4, v: 2 }, { t: 3, v: 0 }] }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: falling past two marks, everything it says', () => {
  const K = KITS.marks;
  const bag = [];
  for (const k of [{ mode: 'letters', k: 3 }, { mode: 'letters', k: 1.5 }, { g: 9.8, h: 2, t: 0.2 }, { g: 9.8, vM: 5, vN: 8, H: 10 }, { g: 9.81, vN: 12, t: 0.5 },
    { g: 9.8, vM: 5, vN: 4 }, { mode: 'letters', k: 1 }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: thrown towards each other, everything it says', () => {
  const K = KITS.towards;
  const bag = [];
  for (const k of [{ g: 9.8, A: { u: 24.5, theta: 30 }, B: { u: 24.5, theta: 30, t0: 1 }, range: true }, { g: 9.8, A: { u: 20, theta: 40 }, B: { u: 15, theta: 50 }, D: 30 },
    { g: 9.8, A: { u: 10, theta: 45 }, B: { u: 10, theta: 45 }, D: 100 }, { g: 9.8, A: { u: 10, theta: 45, h: 2 }, B: { u: 12, theta: 30, h: 1, t0: 0.5 }, D: 12 }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: under the ceiling, everything it says', () => {
  const K = KITS.ceiling;
  const bag = [];
  for (const k of [{ g: 9.8, h: 0.9, top: 10.9 }, { g: 9.8, h: 0.9, u: 14, C: 11.5 }, { g: 9.8, h: 0.9, u: 16, C: 11.5 }, { g: 9.8, u: 14, C: 10 }, { g: 9.8, u: 14, top: 10 }, {}]) {
    const r = K.solve(k);
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: up a rough slope, everything it says', () => {
  const K = KITS.rough, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000' };
  const bag = [];
  for (const k of [{ u: 12, alpha: 10, mu: 0.4, m: 0.8, g: 10 }, { u: 6, alpha: 30, mu: 0.2 }, { u: 5, alpha: 30, mu: 0, m: 2 }, { u: 5, alpha: 1, mu: 0 },
    { u: 5, alpha: 45, mu: 1, m: 1 }, { u: -3, alpha: 10, mu: 0.2 }, { u: 5, alpha: 95, mu: 0.2 }, { u: 5, alpha: 10, mu: -1 }, { u: 5, alpha: 10, mu: 0.2, m: 0 }, {}]) {
    const r = K.solve({ g: 9.8, ...k });
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tTop * 0.5, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: down the slope and across the flat, everything it says', () => {
  const K = KITS.runout, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000' };
  const bag = [];
  for (const k of [{ alpha: 30, L: 3, m: 0.5, F2: 1, vAsk: 2.5, g: 10 }, { look: 'ramp', alpha: 20, u: 10, vB: 8, dB: 5, m: 10 }, { alpha: 20, mu1: 0.2, L: 10, mu2: 0.3 },
    { alpha: 20, u: 5, mu1: 0.6, L: 2, mu2: 0.3 }, { alpha: 10, mu1: 0.5, L: 3, mu2: 0.2 }, { alpha: 30, L: 3 }, { alpha: 30, L: 3, mu2: 0.2, vAsk: 99 }, { alpha: 95 }, {}]) {
    const r = K.solve(K.read({ g: 9.8, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tB, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: dropped, or slid down a ramp, everything it says', () => {
  const K = KITS.dropramp, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000', second: '#000' };
  const bag = [];
  for (const k of [{ h: 2.5, thetaV: 60, mu: 0.2, m: 2 }, { h: 2.5, theta: 30 }, { h: 2.5, theta: 10, mu: 0.3 }, { h: 2.5, theta: 30, thetaV: 60 }, { h: 2.5 }, { h: 10, theta: 45, mu: 0.5, m: 5 }, { h: -1, theta: 30 }, {}]) {
    const r = K.solve(K.read({ g: 9.8, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMax / 2, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: a catch on the boundary, everything it says', () => {
  const K = KITS.boundary, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000', second: '#000' };
  const bag = [];
  const base = { u: 23.8, theta: 50, d: 55, L: 3, m: 0.14 };
  for (const k of [base, { ...base, u: 26 }, { ...base, u: 20 }, { ...base, m: undefined }, { ...base, d: 10 }, { ...base, L: 0 }, { ...base, theta: 90 }, { ...base, u: -1 }, { ...base, d: -5 }, { ...base, m: -2 }, {}]) {
    const r = K.solve(K.read({ g: 9.81, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : []), ...(r.verdictHTML ? [r.verdictHTML] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMax / 2, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  // the label and the hint are two elements on the page, each its own run
  for (const f of K.fields) { check('box', f.label, bag); check('hint', f.hint, bag); }
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: with and without air resistance, everything it says', () => {
  const K = KITS.airdrag, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000', second: '#000' };
  const bag = [];
  for (const k of [{ h: 15, m: 0.5, R: 0.9 }, { h: 15, a: 8 }, { h: 15, m: 0.5, v: 15.5 }, { h: 15, v: 15.5 }, { h: 15, m: 0.5, R: 5 }, { h: 15, v: 20 }, { h: 15, R: 0.9 }, { h: 15, m: 0.5, R: 0 }, { h: 40, u: 3, m: 2, R: 4 }, {}]) {
    const r = K.solve(K.read({ g: 9.8, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMax / 2, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: up a rough slope, timed, everything it says', () => {
  const K = KITS.slopegates, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000', second: '#000' };
  const bag = [];
  for (const k of [{ theta: 3 }, {}, { theta: 10 }, { t2: 3 }, { theta: 0.5 }, { d1: 1, t1: 1, d2: 3, t2: 1 }, { d1: 1, t1: 1, d2: 3, t2: 1, theta: 5 }, { d1: 0 }, { t1: -1 }]) {
    const r = K.solve(K.read({ d1: 0.8, t1: 0.6, d2: 0.8, t2: 1, g: 10, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMax / 2, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: two travellers, one bicycle, everything it says', () => {
  const K = KITS.bicycle, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000', second: '#000' };
  const bag = [];
  const base = { 'A.ride': 20, 'A.rideT': 1, 'A.walk': 5, 'B.walk': 4, 'B.ride': 15 };
  for (const k of [{}, { 'A.rideT': null, 'A.rideD': 20 }, { 'B.walk': 25 }, { 'A.walk': 15 }, { 'B.walk': 20 }, { 'A.ride': -3 }, { 'A.rideD': 20 }, { 'A.rideT': null }, { 'B.ride': 30, 'A.walk': 6.5 }]) {
    const r = K.solve(K.read({ ...base, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMax / 2, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: down the slope and straight down, everything it says', () => {
  const K = KITS.slopedrop, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000', second: '#000' };
  const bag = [];
  for (const k of [{ u: 4.9, a: 4.9 }, { u: 4.9, theta: 30 }, { u: 5, theta: 30, w: 1 }, { u: 0, a: 4.9 }, { u: 5, theta: 30, w: 3 }, { u: 5, a: 12 }, { u: 5, a: 4.9, theta: 40 }, { u: 5 }, { u: -2, a: 3 }, { u: 3, theta: 89 }]) {
    const r = K.solve(K.read({ g: 9.8, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMax / 2, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: a change of course, everything it says', () => {
  const K = KITS.course, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000' };
  const bag = [];
  const base = { units: 'km', t0: 1200, 'r0.x': 16, 'r0.y': 5, 'v1.x': -2.5, 'v1.y': 6, tHit: 1500, tc: 1400, sp2: 5, dir2: 'N', due: 'E', T: 1600 };
  for (const k of [{}, { due: 'NE' }, { due: 'W' }, { sp2: null, dir2: null, 'v2.x': -3, 'v2.y': -1 }, { t0: null, tHit: 3, tc: 2, T: 4 }, { tHit: null, 'R.x': 2, 'R.y': -4 }, { tc: 1600 }, { tc: 1475 }, { units: 'm' }, { dir2: 'SW' }, { 'v1.x': 0, 'v1.y': 0 }, { 'r0.x': 0, 'r0.y': 0, sp2: null, dir2: null, 'v2.x': 5, 'v2.y': 0 }, { t0: 2200, tHit: null, 'R.x': 8.5, 'R.y': 23, tc: 2300, sp2: 0.5, T: null }, { 'r0.x': 10, 'r0.y': 0, 'v1.x': -1, 'v1.y': 0, tHit: null, 'R.x': 0, 'R.y': 0, tc: null, sp2: null, dir2: null, t0: null, T: null }]) {
    const r = K.solve(K.read({ ...base, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMax / 2, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: the last stretch of a fall, everything it says', () => {
  const K = KITS.lastfall, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000' };
  const bag = [];
  for (const k of [{ p: 35, dv: 10, g: 10 }, { p: 25, tau: 1 }, { p: 20, k: 2 }, { p: 35, dv: 10, u: 5 }, { p: 5, tau: 3 }, { p: 35, dv: 10, tau: 1 }, { look: 'cliff', p: 12, dv: 4 }, { p: 1, dv: 0.001 }, {}]) {
    const r = K.solve(K.read({ g: 9.8, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMid, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: into the water, everything it says', () => {
  const K = KITS.tank, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000' };
  const bag = [];
  for (const k of [{ h: 5, D: 4, m: 3, aL: 5.5, g: 10 }, { h: 5, D: 4, m: 3, R: 13.5 }, { h: 2, D: 6, m: 0.5, R: 8 }, { h: 0, u: 3, D: 2, aL: -1 }, { h: 1, D: 2, m: 2, R: 19.6 },
    { look: 'lab', h: 0.5, D: 0.8, m: 0.05, R: 0.3 }, { h: 5, D: 4, m: 3, R: 13.5, aL: 5.5 }, { h: 5, D: 4, R: 13.5 }, { h: 5, D: 4, m: 3, aL: 12 }, { h: 0, D: 4, m: 3, aL: 5 }, {}]) {
    const r = K.solve(K.read({ g: 9.8, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMid, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: up the hill and down it, everything it says', () => {
  const K = KITS.drive, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000', second: '#000' };
  const bag = [];
  for (const k of [{ m: 1250, D: 1200, R: 350, sinA: 0.05, s: 100, g: 10 }, { way: 'up', look: 'lorry', m: 12000, R: 7500, h: 25, s: 500, u: 24, v: 16 }, { way: 'up', m: 12000, D: 9660, h: 25, s: 500, u: 24, v: 16 },
    { way: 'down', m: 900, D: 400, alpha: 6, s: 80, u: 5 }, { m: 1250, D: 500, R: 350, sinA: 0.05, s: 100 }, { way: 'up', m: 1000, D: 300, R: 200, alpha: 5, s: 200, u: 10 },
    { m: 1250, R: 350, sinA: 0.05, s: 100, v: 10 }, { m: 1250, D: 1200, sinA: 1.2, s: 100 }, { way: 'up', m: 100, R: 900, h: 5, s: 50, u: 2, v: 10 }, {}]) {
    const r = K.solve(K.read({ g: 9.8, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMid, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: pulled by a rope, everything it says', () => {
  const K = KITS.rope, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000' };
  const bag = [];
  for (const k of [{ m: 30, mu: 0.2, theta: 20, T: 150, v: 12 }, { m: 78, mu: 0.25, tanA: 5 / 12, a: 0.5, v: 3 }, { m: 2, mu: 0.6, alpha: 20, T: 18, v: 1 },
    { m: 10, mu: 0.3, T: 60, v: 4 }, { m: 30, mu: 0.2, theta: 80, T: 400, v: 12 }, { m: 30, mu: 0.2, T: 50, v: 12 }, { m: 30, mu: 0, T: 150, v: 12 }, { m: 30, mu: 0.2, T: 150 }, {}]) {
    const r = K.solve(K.read({ g: 9.8, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tRel / 2, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: the lift, its cable and its floor, everything it says', () => {
  const K = KITS.cable, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000' };
  const bag = [];
  for (const k of [{ a1: 2, V: 3, t3: 2.5, D: 27, M: 120, m: 80 }, { a1: 2, V: 3, t3: 2.5, D: 27, M: 120 }, { a1: 1, t1: 3, t2: 4, a3: 1.5, M: 500, m: 60 },
    { a1: 2, V: 3, t3: 0.2, D: 27, M: 120, m: 80 }, { a1: 2, V: 3, t3: 2.5, D: 27 }, { a1: 2, V: 3, t3: 2.5, D: 27, M: 120, m: -5 }, {}]) {
    const r = K.solve(K.read({ g: 9.8, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: down a rough slope, everything it says', () => {
  const K = KITS.slide, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000' };
  const bag = [];
  for (const k of [{ look: 'slipway', alpha: 15, s: 50, v: 12.6, m: 800 }, { look: 'roof', alpha: 30, mu: 0.4, s: 3 }, { look: 'plane', alpha: 30, s: 2.7, t: 3, m: 0.8 },
    { alpha: 30, mu: 0, t: 2, m: 1 }, { alpha: 30, mu: 0.6, s: 3 }, { alpha: 10, s: 5, t: 1 }, { alpha: 30, mu: 0.2, s: 3, t: 2 }, { alpha: 30, s: 3 }, { alpha: 95, mu: 0.1, s: 2 }, { alpha: 30, mu: -1, s: 2 }, {}]) {
    const r = K.solve(K.read({ g: 9.8, ...k }));
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tMax / 2, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) check('graph', `${gr.title} ${gr.unit}`, bag);
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: into soft ground, everything it says', () => {
  const K = KITS.sink, P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000' };
  const bag = [];
  for (const k of [{ h: 1.5, H: 25.6, m: 0.6, depth: 0.025 }, { h: 17.5, vL: 28, y: 19, m: 4, R: 5000 }, { h: 0, u: 10, m: 1, R: 100 }, { h: 5, u: 0, y: -5, m: 1, R: 100 },
    { h: 5, u: 10, y: 0, m: 1, R: 100 }, { h: 5, u: 10, y: -2, m: 1, R: 100 }, { h: 2, u: 5, y: 40, m: 1, R: 20 }, { h: 1, H: 0, depth: 0.1 }, { h: 10, vL: -14, m: 1, R: 100 },
    { h: 1, u: 1, m: 1, R: 9.81 }, { h: 2, u: 5, m: 1, R: 5 }, { h: 1.5, u: 5, H: 2, m: 1, R: 100 }, {}]) {
    const r = K.solve({ g: 9.8, ...k });
    for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) check('said', x, bag);
    if (r.ok) {
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check('ending', x, bag);
      for (const tt of [0, r.f.tLand * 0.5, r.f.tLand + r.f.tSink * 0.5, r.f.tMax]) for (const row of K.hud(r.f, tt).left) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
      for (const gr of K.graphs(r.f, r.f.tMax, P)) { check('graph', `${gr.title} ${gr.unit}`, bag); if (gr.note) check('graph note', gr.note, bag); }
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('What Ask Suvat says it read, and what the engine made of it', () => {
  const READINGS = [
    { scenario: 'platform-angle', h: 25, s: 100, g: 9.8, angle: { degrees: 45 }, asks: ['speed of projection'] },
    { scenario: 'arc', u: 35, angle: { ratio: { fn: 'tan', num: 3, den: 4 } }, asks: ['greatest height'] },
    { scenario: 'arc', u: 20, angle: { ratio: { fn: 'sin', num: 3, den: 5 } } },
    { scenario: 'arc', u: 20, angle: { ratio: { fn: 'cos', num: 4, den: 5 } } },
    { scenario: 'platform-down', h: 25, u: 25, angle: { degrees: 30, belowHorizontal: true } },
    { scenario: 'up', apexAboveLaunch: 10 },
    { scenario: 'dropped', h: 45, t: 3.03 },
    { scenario: 'parachute', h: 100, tOpen: 3, aChute: 25, vTerm: 6 },
    { scenario: 'arc', angle: { degrees: 30 } },                         // not enough
    { scenario: 'time-above', h: 0, u: 19.6, g: 9.8, angleDegrees: 90, heightLine: 14.7 },
    { scenario: 'up', h: 0, u: 10, heightLine: 50 },                     // never that high
    { scenario: 'road', v: 34, t: 10, s: 240, atMidpoint: true },
    { scenario: 'road', u: 20, a: -4, t: 3, atDisplacement: 30 },
    { scenario: 'road', s: 240 },                                         // not enough
  ];
  const bag = [];
  let said = 0;
  for (const x of READINGS) {
    const r = toApp({ understood: true, confidence: 'low', summary: 'A ball.', ...x });
    const sc = SCENARIOS.find((s) => s.id === r.id);
    const k = { ...r.given, theta: r.theta, h: r.h };
    if (sc.noAngle) { k.u = 0; delete k.theta; }
    if (sc.lockAngle) k.theta = sc.params.theta;
    const solved = sc.descent ? null
      : sc.road ? solveRoad({ s: r.given.s, u: r.given.u, v: r.given.v, a: r.given.g, t: r.given.t, mark: r.mark })
      : solveLaunch(k, { noAngle: sc.noAngle, lockAngle: sc.lockAngle });
    said++;
    let above = null;
    if (solved?.ok && r.markers.heightLine != null) {
      above = { line: r.markers.heightLine, ...timeAbove(flight(solved.params), r.markers.heightLine) };
    }
    check('readout', readoutHTML(r, { name: sc.name, solved, above }), bag);
  }
  ok(said === READINGS.length, `the sweep reaches every kind of reading (${said})`);
  ok(bag.length === 0, 'nothing on the card is written as code', bag.join('\n         '));
});

group('Along a straight road: everything the engine says, and the working', () => {
  const INPUTS = [
    { s: 240, v: 34, t: 10, mark: 'mid' }, { u: 20, v: 0, s: 50 }, { u: 12, a: 0, t: 5, mark: 30 },
    { u: 5, a: -2, t: 8 }, { s: 240, v: 34, t: 10, u: 15 }, { s: 240, v: 34, t: 10, u: 14 },
    { s: 240, v: 34 }, { u: 20, a: -4, s: 60 }, { u: 10, a: -2, t: -1 },
  ];
  const bag = [];
  let said = 0;
  for (const k of INPUTS) {
    const r = solveRoad(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    if (r.moment) { said++; check('moment', r.moment.text, bag); }
    for (const st of roadWorking(r)) {
      check('title', st.title, bag);
      for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      if (st.note) check('note', st.note, bag);
    }
  }
  ok(said > 25, `the sweep reaches the road's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing on the road is written as code', bag.join('\n         '));
});

group('The Past-paper library: two in one vertical line, everything it says', () => {
  const K = KITS.pair;
  const INPUTS = [
    { A: { h: 0, u: 20 }, B: { h: 40, u: 0, t0: 1 }, g: 10 },
    { A: { h: 0, u: 12 }, B: { h: 0, u: 20, t0: 2 }, g: 10 },
    { A: { h: 0, u: 30 }, B: { h: 15, u: 0 }, g: 10 },
    { A: { h: 0, u: 20 }, B: { h: 3, u: 0, t0: 5 }, g: 9.8 },       // reached while held
    { A: { h: 0, u: 5 }, B: { h: 40, u: 0, t0: 3 }, g: 10 },        // never together
    { A: { h: 0, u: 5 }, B: { h: 2, u: 30 }, g: 9.81 },             // never meet
    { A: { h: 0, u: 5 }, B: { h: 2, u: 9 }, g: 0 },                 // no gravity
    { A: { h: 2.5, u: -4.5 }, B: { h: 0, u: 14.7, t0: 0.25 }, g: 9.81 },
    { A: { h: 0, u: 20 }, B: { h: 0, u: 20 }, g: 10 },              // refused
    { A: { h: 0, u: 10 }, B: { h: 20, u: 0 }, g: 10 },              // level only on the ground
    { A: { h: 10, u: 0, t0: 5 }, B: { h: 0, u: 5 }, g: 10 },        // one lands while the other is held up
    { A: { h: 5, u: 0, t0: 10 }, B: { h: 20, u: 0 }, g: 10 },       // a negative root rejected
    { A: { h: 0, u: 5 }, B: { h: 20, u: 5 }, g: 0 },                // nothing lands
    { A: { h: 0, u: 4 }, B: {}, g: 9.8 },                           // missing
  ];
  const bag = [];
  let said = 0;
  for (const k of INPUTS) {
    const r = solvePair(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    if (r.moment) { said++; check('moment', r.moment.text, bag); }
    for (const st of pairWorking(r)) {
      check('title', st.title, bag);
      for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      if (st.note) check('note', st.note, bag);
    }
    if (r.ok) {
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) {
        const h = K.hud(r.f, t);
        for (const b of [...h.left, ...h.right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
      }
    }
  }
  for (const f of K.fields) check('box', `${f.label}<br>${f.hint}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  for (const s of LIBRARY) check('card', `${s.name} ${s.sub} ${s.note}`, bag);
  ok(said > 60, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: a journey in stages, everything it says', () => {
  const K = KITS.journey;
  const INPUTS = [
    { a1: 0.5, a3: 0.25, T: 300, D: 6300, at: { t: 250, s: 3150, v: 10 } },
    { V: 25, T: 700, D: 15000, rel: { kind: 't3=k*t1', k: 4 }, at: { t: 572 } },
    { V: 25, T: 180, D: 3300, rel: { kind: 'a3=k*a1', k: 2 } },
    { a1: 0.3, t1: 80, a3: 0.5, D: 4800 },
    { t1: 60, t3: 30, T: 270, D: 4500, at: { s: 2250, v: 5 } },
    { V: 15, a3: 2.5, D: 885, rel: { kind: 't1=k*t2', k: 1 / 3 } },
    { V: 22, t1: 30, T: 120, D: 2145 },
    { V: 30, a1: 0.5, a3: 0.25, T: 300, D: 6300 },
    { a1: 1, a3: 1, T: 20, D: 100, at: { v: 10 } },
    { V: 30, a1: 0.5, a3: 0.25, T: 300, D: 6000 },
    { a1: 0.5, a3: 0.25, T: 100, D: 6300 },
    { V: 10, T: 20 },
    { a1: 0.5, a3: 0.25, T: 300, D: 6300, at: { t: 400, s: 9000, v: 40 } },
    // in stages, starting and ending at speed
    { u: 20, stages: [{ kind: 'hold', t: 25 }, { kind: 'down', v: 8, a: 0.4 }, { kind: 'hold', t: 60 }, { kind: 'up', v: 20 }], D: 1960, at: { t: 100, s: 1000, v: 10 } },
    { u: 0, stages: [{ kind: 'up', v: 5, t: 4 }, { kind: 'hold', t: 60 }, { kind: 'down', t: 20 }], T: 84, D: 400, at: { t: 64, s: 400, v: 4.5 } },
    { u: 10, stages: [{ kind: 'up', a: 0.5, t: 20 }, { kind: 'down', v: 0, a: 1 }], at: { t: 30 } },
    { u: 0, stages: [{ kind: 'up', a: 2 }, { kind: 'hold', t: 10 }, { kind: 'up', a: 1, t: 5 }, { kind: 'down', v: 0, a: 3 }], D: 500 },
    { u: 0, stages: [{ kind: 'up', t: 10 }, { kind: 'down', v: 0, t: 30 }], D: 400, rel: { kind: 'a', x: 1, y: 2, k: 3 } },
    { u: 5, stages: [{ kind: 'down', v: 8, t: 4 }] },
    { stages: [{ kind: 'up' }, { kind: 'hold' }] },
    { u: 0, stages: [{ kind: 'up', v: 10, t: 5 }, { kind: 'hold', t: 1 }], rel: { kind: 't', x: 1, y: 1, k: 2 } },
  ];
  const bag = [];
  let said = 0;
  for (const k of INPUTS) {
    const r = solveJourney(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    for (const st of journeyWorking(r)) {
      check('title', st.title, bag);
      for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      if (st.note) check('note', st.note, bag);
    }
    if (r.ok) {
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) {
        const h = K.hud(r.f, t);
        for (const b of [...h.left, ...h.right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
      }
    }
  }
  const vals = { n: '4', k1: 'up', k2: 'hold', k3: 'down', k4: 'up' };
  for (const f of [...K.fields, ...K.rows(vals).flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}<br>${f.aria || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
  for (const r of K.rows(vals)) check('row', `${r.title} ${r.hint || ''}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(said > 150, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: two on one road, everything it says', () => {
  const K = KITS.lanes;
  const INPUTS = [
    { A: { u: 20, V: 8, tau: 30 }, B: { u: 12 } },
    { A: { a: 22 / 30, V: 22 }, B: { t0: 10 }, find: 'B.a', line: 990 },
    { A: { a: 0.8, V: 4 }, B: { a: 1 }, find: 'B.tau', line: 100 },
    { A: { V: 4, tau: 5 }, B: { a: 1 }, find: 'B.V', line: 100 },
    { A: { u: 10 }, B: { t0: 5, a: 2 } },
    { A: { u: 30, a: -2, V: 10 }, B: { u: 15, x0: -50 } },
    { A: { u: 20 }, B: { u: 10 } },
    { A: { u: 10 }, B: { u: 2, a: 0.5, t0: 3 }, find: 'B.V', line: 400 },
    { A: { u: 10 }, B: { a: 1 }, find: 'B.a', at: 20 },
    { A: { u: 10, a: 1, V: 20, tau: 10 }, B: { u: 5 } },
    { A: { u: 10 }, B: { a: 1 }, find: 'B.a' },
    { A: { u: 0 }, B: { u: 5 } },
    { A: { u: 40, ends: true }, B: { u: 30, hold: 25, ends: true }, find: 'A.hold', line: 975, where: 'rail' },
    { A: { u: 25, ends: true }, B: { u: 20, hold: 25, ends: true }, find: 'A.hold', line: 800 },
    { A: { u: 40, hold: 2, ends: true }, B: { u: 30, hold: 25, ends: true }, line: 975 },
    { A: { u: 40, ends: true }, B: { u: 30, hold: 25, ends: true }, find: 'A.V', line: 975 },
    { A: { u: 40, ends: true }, B: { u: 30, hold: 25, ends: true }, find: 'A.a', line: 975 },
    { A: { u: 40, ends: true }, B: { u: 30, hold: 25, ends: true }, find: 'A.hold', line: 2000 },
    { A: { u: 20, a: -1, V: 0 }, B: { u: 10 }, find: 'A.hold', line: 300 },
    { A: { u: 40, a: -1, ends: true }, B: { u: 30, hold: 25, ends: true }, find: 'A.V', line: 975 },
  ];
  const bag = [];
  let said = 0;
  for (const k of INPUTS) {
    const r = solveOvertake(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    for (const st of overtakeWorking(r)) {
      check('title', st.title, bag);
      for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      if (st.note) check('note', st.note, bag);
    }
    if (r.ok) {
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) {
        const h = K.hud(r.f, t);
        for (const b of [...h.left, ...h.right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
      }
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(said > 150, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: moving in a plane, everything it says', () => {
  const K = KITS.plane;
  const INPUTS = [
    { u: { x: -1, y: 3 }, a: { x: 0.1, y: -0.2 }, at: { due: 'E', moving: 'SE', t: 5 } },
    { r0: { x: 13.6, y: 0 }, u: { x: 6, y: 2.4 }, a: { x: -0.8, y: 0.1 }, at: { moving: 'NW', due: 'NE' } },
    { u: { x: -2, y: 2 }, a: { x: 4, y: -5 }, at: { t: 2, y: -4.5, x: 3, speed: 5 } },
    { vT: { x: 6, y: 0 }, T: 4, a: { x: 3, y: -2 }, at: { t: 0 } },
    { u: { x: 1, y: 0 }, a: { x: 0, y: 1 }, at: { moving: 'W', due: 'S', speed: 0.5 } },
    { u: { x: 1, y: 1 } }, { a: { x: 1, y: 0 } },
    { u: { x: 0, y: 0 }, a: { x: 3, y: -3 }, at: { moving: 'SE', due: 'NW' } },
    { u: { x: 2, y: -2 }, a: { x: -1, y: 1 }, at: { moving: 'NW', due: 'SE' } },
    { u: { x: 3, y: 4 }, a: { x: 0, y: 0 }, at: { speed: 5, x: 0 } },
    { u: { x: -1, y: 2 }, a: { x: 1, y: 0 }, at: { par: { x: 1, y: 1 } } },
    { r0: { x: 5, y: 0 }, u: { x: 1, y: 0 }, a: { x: 0, y: 0 }, at: { due: 'E', speed: 2 } },
  ];
  const bag = [];
  let said = 0;
  for (const k of INPUTS) {
    const r = solvePlane(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    for (const st of planeWorking(r)) {
      check('title', st.title, bag);
      for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      if (st.note) check('note', st.note, bag);
    }
    if (r.ok) {
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) {
        const h = K.hud(r.f, t);
        for (const b of [...h.left, ...h.right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
      }
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(said > 100, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: a ball that bounces, everything it says', () => {
  const K = KITS.bounce;
  const INPUTS = [
    { start: 'drop', h: 2, H: 1.5, g: 9.8, axis: 'down', y: 1 },
    { start: 'down', h: 2.5, U: 24, w: 10, y: 1, stop: 'y', g: 9.8 },
    { start: 'down', h: 2.5, V: 25, w: 10, y: 1, stop: 'y', g: 9.8, axis: 'down' },
    { start: 'up', h: 10, U: 5, e: 0.5, n: 4, y: 3, g: 9.8 },
    { start: 'up', h: 0, U: 9.8, w: 4.9, g: 9.8, n: 3, y: 4.9 },
    { start: 'drop', V: 14, e: 1 / 3, g: 10, n: 6 },
    { start: 'down', h: 2, U: 5, V: 7.2, w: 3, g: 9.81 },
    { start: 'drop', h: 2, H: 3, g: 9.8 }, { start: 'down', U: 5, V: 4, w: 2, g: 9.8 },
    { start: 'down', h: 20, V: 5, w: 2, g: 9.8 }, { start: 'drop', h: 2, w: 3, g: 9.8, y: 1, stop: 'y' },
    { start: 'drop', h: 2, H: 1.5, g: 9.8, y: 3 }, { start: 'drop', h: 2, g: 9.8 },
  ];
  const bag = [];
  let said = 0;
  for (const k of INPUTS) {
    const r = solveBounce(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    if (r.moment) { said++; check('moment', r.moment.text, bag); }
    if (r.convention) check('convention', r.convention, bag);
    for (const x of r.extras || []) check('extra', `${x.label} ${x.unit}`, bag);
    for (const st of bounceWorking(r)) {
      check('title', st.title, bag);
      for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
      if (st.note) check('note', st.note, bag);
    }
    if (r.ok) {
      const e = K.ending(r);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) {
        const h = K.hud(r.f, t);
        for (const b of [...h.left, ...h.right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
      }
    }
  }
  for (const f of [...K.fields, ...K.rows.flatMap((r) => r.fields)]) check('box', `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
  check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
  ok(said > 150, `the sweep reaches the scenario's own words (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: resisted, round a vertical circle, slide or topple, everything they say', () => {
  const r2 = Math.SQRT2, prism = [[0, 0], [0.6 * r2, 0], [0.6 * r2, 0.6 * r2], [0.2 * r2, r2], [-0.1 * r2, 0.7 * r2], [0.3 * r2, 0.3 * r2]];
  const CASES = {
    resisted: [
      { m: 0.2, setting: 'fall', k1: 0.8, u0: 0, tAsk: 0.6, g: 10 }, { m: 0.6, setting: 'fall', k1: 3, u0: 0, vAsk: 1.95, g: 10 },
      { m: 0.6, setting: 'level', k1: 3, u0: 1.95, g: 10 }, { m: 0.5, setting: 'level', D: 50, k2: 2, u0: 3, tAsk: 0.05 },
      { m: 0.5, setting: 'up', k1: 0.5, u0: 20, g: 10 }, { m: 0.5, setting: 'up', k2: 0.05, u0: 20, g: 10, tAsk: 2 },
      { m: 0.5, setting: 'level', k2: 0.5, u0: 3, xAsk: 2 }, { m: 1, setting: 'fall', k1: 0.5, k2: 0.1, u0: 0, tAsk: 1, xAsk: 3, vAsk: 4 },
      { m: 1, setting: 'fall', k1: 2, u0: 10, vAsk: 6, g: 10 }, { m: 1, setting: 'fall', k1: 2, u0: 10, vAsk: 4, g: 10 },
      { m: 1, setting: 'fall', k1: 2, u0: 0, h: 3, g: 10 }, { m: 1, setting: 'fall', k1: 2, u0: 0, vAsk: 5, g: 10 },
      { m: 1, setting: 'level', k1: 2, u0: 3, vAsk: 0 }, { m: 1, setting: 'up', alpha: 30, k1: 1, u0: 5, g: 9.8 }, {},
    ],
    vcircle: [
      { a: 0.5, hold: 'outside', th0: 0, from: 'up', uk: 0.25, g: 9.8 }, { a: 1, hold: 'string', th0: 0, uk: 9, g: 1, m: 1 },
      { a: 1, hold: 'inside', th0: 90, dir: 'down', uk: 7, g: 1 }, { a: 1, hold: 'string', th0: 36.87, uk: 3, dir: 'up', g: 1 },
      { a: 1, hold: 'string', th0: 90, uk: 1 / 3, dir: 'down', g: 1, Tqmg: 11 / 6, release: true },
      { a: 1, hold: 'rod', th0: 0, u0: 3, g: 9.8, m: 0.5 }, { a: 1, hold: 'rod', th0: 0, u0: 7, g: 9.8, m: 0.5, thAsk: 180 },
      { a: 1, hold: 'string', th0: 0, u0: 3, g: 9.8, m: 0.5 }, { a: 1, hold: 'bead', th0: 0, uk: 4, g: 9.8 },
      { a: 1, hold: 'string', th0: 180, u0: 1, g: 9.8 }, { a: 1, hold: 'outside', th0: 0, u0: 5, g: 9.8 },
      { a: 1, hold: 'outside', th0: 10, u0: 0, g: 9.8, ground: 'hemisphere', dir: 'down' }, { a: 1, hold: 'inside', th0: 0, u0: 4, g: 9.8, m: 2 }, {},
    ],
    topple: [
      { body: 'prism', pts: prism, W: 21, alpha: 45, beta: 0, Px: 0.6 * r2, Py: 0.6 * r2, find: 'P' },
      { body: 'prism', pts: prism, W: 21, alpha: 45, beta: 0, Px: 0.6 * r2, Py: 0.6 * r2, find: 'P', mu: 0.787 },
      { body: 'solid', p1shape: 'cylinder', p1r: 0.3, p1h: 0.4, p1side: 'down', p2shape: 'cone', p2r: 0.3, p2h: 0.4, p2side: 'up', baseAt: -0.4, alpha: 0, beta: 60, Px: 0.3, Py: 0.8, find: 'P' },
      { body: 'solid', p1shape: 'cylinder', p1r: 2, p1h: 6, p2shape: 'cone', p2r: 1, p2h: 4, p2op: 'remove', baseAt: 6, find: 'tilt' },
      { body: 'solid', p1shape: 'cylinder', p1r: 3, p1h: 5, p1side: 'down', p2shape: 'hemisphere', p2r: 3, p2rho: 2, baseAt: -5, find: 'tilt' },
      { body: 'block', w: 0.4, h: 1, mu: 0.5, find: 'tilt', alpha: 20 }, { body: 'block', w: 0.4, h: 1, mu: 0.3, find: 'tilt', alpha: 25 },
      { body: 'block', w: 0.4, h: 1, mu: 0.5, W: 100, alpha: 0, beta: 0, Px: 0, Py: 0.9, find: 'P' },
      { body: 'block', w: 0.4, h: 1, mu: 0.5, W: 100, alpha: 0, beta: 0, Px: 0, Py: 0.2, find: 'P' },
      { body: 'block', w: 0.4, h: 1, mu: 0.5, W: 100, alpha: 0, beta: 0, Px: 0, Py: 0.9, P: 30 },
      { body: 'block', w: 0.4, h: 1, mu: 0.2, W: 100, alpha: 30, beta: 30, Px: 0.4, Py: 0.5, find: 'P' }, {},
    ],
  };
  const bag = [];
  let said = 0;
  for (const [id, inputs] of Object.entries(CASES)) {
    const K = KITS[id];
    for (const k of inputs) {
      const r = K.solve(k);
      for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) { said++; check(`${id} said`, x, bag); }
      if (!r.ok) continue;
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) check(`${id} row`, x, bag); }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check(`${id} ending`, x, bag);
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) { const h = K.hud(r.f, t); for (const c of [...h.left, ...h.right]) { check(`${id} hud`, c.k, bag); check(`${id} hud`, `${c.v} ${c.unit || ''}`, bag); } }
    }
    // (the boxes' labels name their symbols in Latin, like every kit of 28 Dec: they are held to the notation in English)
    if (!ARABIC_RUN) for (const f of [...K.fields, ...(K.rows || []).flatMap((r) => r.fields)]) check(`${id} box`, `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
    if (!ARABIC_RUN) check(`${id} voice`, `${K.voice.h} ${K.voice.sub}`, bag);
  }
  ok(said > 60, `the sweep reaches what the three engines say (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('The Past-paper library: the breadth topics of 29 Dec, everything they say', () => {
  const CASES = {
    vcalc: [
      { kind: 'v', i0: -4, i2: 3, j0: -5, j1: 2, tAsk: 2, par: 'i', m: 0.5, rx: 1, ry: 2 },
      { kind: 'r', i1: 6, i2: -1, j0: 4, j2: 1, due: 'N', tAsk: 3, speed: 10 },
      { kind: 'a', i1: 6, j0: -4, vt: 0, vx: 2, vy: 3, rt: 1, rx: 0, ry: 5, least: 'yes', parx: 1, pary: -1 },
      { kind: 'v', i0: 2, j0: 3, moving: 'NE' }, { kind: 'v', i1: 1, j1: 2, par: 'j' }, { kind: 'r', i2: 1, j2: -1, due: 'SE', least: 'yes' },
      { kind: 'v', i0: -2, i1: 1, j0: 1, j1: -0.5, par: 'i', tAsk: 0 }, { kind: 'a' }, {},
    ],
    ladder: [
      { setup: 'ladder', L: 4, m: 25, mp: 75, xp: 2.8, mu: 11 / 25, find: 'theta' }, { setup: 'ladder', L: 5, m: 18, mp: 60, xp: 3, tanT: 4 / 3, find: 'mu' },
      { setup: 'ladder', L: 2, W: 10, muW: 1 / 3, tanT: 5 / 3, find: 'mu' }, { setup: 'ladder', L: 6, m: 1, top: 'rail', AC: 5, hRail: 4 },
      { setup: 'ladder', L: 4, m: 20, alpha: 30, mu: 0.2, find: 'check' }, { setup: 'ladder', L: 4, m: 25, mp: 75, theta: 60, mu: 0.4, muW: 0.2, find: 'x' },
      { setup: 'hinge', L: 1.5, m: 3, c: 0.5, hC: -0.5 }, { setup: 'hinge', L: 4, m: 5, phi: 25, beta: 40 }, { setup: 'hinge', L: 2, m: 1, mp: 3, beta: 36.87, Tmax: 49 },
      { setup: 'ladder', L: 4 }, { setup: 'hinge', L: 2, m: 1, beta: 0 },
    ],
  };
  const bag = [];
  let said = 0;
  for (const [id, inputs] of Object.entries(CASES)) {
    const K = KITS[id];
    for (const k of inputs) {
      const r = K.solve(k);
      for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : [])]) { said++; check(`${id} said`, x, bag); }
      if (!r.ok) continue;
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) { said++; check(`${id} row`, x, bag); } }
      const e = K.ending(r); for (const x of [e.eyebrow, e.title, e.body]) check(`${id} ending`, x, bag);
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) { const h = K.hud(r.f, t); for (const c of [...h.left, ...h.right]) { check(`${id} hud`, c.k, bag); check(`${id} hud`, String(c.v), bag); if (c.unit) check(`${id} hud`, c.unit, bag); } }
    }
    if (!ARABIC_RUN) for (const f of [...K.fields, ...(K.rows || []).flatMap((r) => r.fields)]) check(`${id} box`, `${f.label}<br>${f.hint || ''}<br>${(f.options || []).map((o) => o.label).join('<br>')}`, bag);
    if (!ARABIC_RUN) check(`${id} voice`, `${K.voice.h} ${K.voice.sub}`, bag);
  }
  ok(said > 60, `the sweep reaches what the new engines say (${said} lines)`);
  ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
});

group('What Ask Suvat\'s Solve switch shows: the engine\'s working, laid out', () => {
  const bag = [];
  let rows = 0;
  const add = (steps, moment) => {
    const h = solutionHTML(steps, { moment });
    rows += (h.match(/ro-step-row/g) || []).length;
    check('solution', h, bag);
  };
  for (const [k, o] of [[{ u: 25, theta: 45, g: 9.81 }, {}], [{ u: 28, theta: 45, h: 25, g: 9.8 }, {}],
                        [{ g: 9.81, h: 80 }, { noAngle: true }], [{ u: 14, g: 9.81, h: 0 }, { lockAngle: true, theta: 90 }]]) {
    const r = solveLaunch(o.lockAngle ? { ...k, theta: o.theta } : k, o);
    if (r.ok) add(buildWorking(trajectory(r.params), trajectory(r.params).tMax), r.moment);
  }
  const road = solveRoad({ s: 240, v: 34, t: 10, mark: 'mid' });
  add(roadWorking(road), road.moment);
  const chute = solveDescent({ h: 100, g: 9.81, tOpen: 3, aChute: 25, vTerm: 6 });
  if (chute.ok) add(descentWorking(chute.f, chute.f.tMax), null);
  ok(rows > 15, `the sweep reaches every row of the worked solutions (${rows})`);
  ok(bag.length === 0, 'nothing in a worked solution is written as code', bag.join('\n         '));
  // and the model's own prose, from Search, comes out set as maths
  const said = proseHTML('So v^2 = u^2 + 2as, and t = sqrt(2h / g) * 1 when h <= 5 and a = -9.81.');
  ok(!/\^|sqrt|\*|<=| \/ | -9/.test(said.replace(/<[^>]+>/g, '')), 'a search answer has its code-maths set properly');
});

group('The parachute, which is the one motion with three accelerations', () => {
  // Every phase's working, every phase's resolve card, and the engine's own
  // words about a descent — swept exactly as the single-acceleration ones are.
  const CASES = [
    { h: 100, g: 9.81, tOpen: 3, aChute: 25, vTerm: 6 },     // the card's own numbers
    { h: 1000, g: 9.81, tOpen: 12, aChute: 30, vTerm: 5 },   // a real jump height
    { h: 60, g: 9.81, tOpen: 3, aChute: 3, vTerm: 6 },       // lands still slowing
    { h: 400, g: 1.62, tOpen: 14, aChute: 8, vTerm: 4 },     // on the Moon
    { h: 50, g: 9.81, tOpen: 9, aChute: 25, vTerm: 6 },      // refused: never opens
    { h: 100, g: 9.81, tOpen: 0.2, aChute: 25, vTerm: 6 },   // refused: nothing to slow
    { h: 100, g: 0, tOpen: 3, aChute: 25, vTerm: 6 },        // refused: no field
    { h: 100 },                                              // refused: not enough
  ];
  const bag = [];
  let rows = 0, said = 0;
  for (const k of CASES) {
    const r = solveDescent(k);
    for (const x of r.derived || []) { said++; check('derived', x, bag); }
    for (const x of r.notes || []) { said++; check('note', x, bag); }
    if (r.reason) { said++; check('reason', r.reason, bag); }
    if (!r.ok) continue;
    check('convention', r.convention, bag);
    for (const p of r.phases) {
      check('phase name', p.name, bag);
      check('phase sub', p.sub, bag);
      check('phase note', p.note, bag);
      for (const row of p.rows) { rows++; check('phase formula', row.f, bag); check('phase substitution', row.s, bag); }
    }
    for (const t of [0, k.tOpen / 2, k.tOpen, r.tMax / 2, r.tMax]) {
      for (const st of descentWorking(r.f, t)) {
        check('step title', st.title, bag);
        check('step note', st.note, bag);
        for (const row of st.rows) {
          rows++;
          check('formula', row.f, bag); check('substitution', row.s, bag);
          if (row.r) check('result', row.r, bag);
        }
      }
      const R = resolveDescent(r.f, t);
      for (const b of [R.velocity, R.displacement]) {
        for (const part of [b.x, b.y, b.r]) {
          if (!part) continue;
          check('resolve formula', part.formula, bag);
          check('resolve substitution', part.sub, bag);
          check('resolve note', part.note, bag);
        }
      }
      check('resolve convention', R.convention, bag);
    }
  }
  ok(rows > 60, `the sweep reaches the descent's working (${rows} rows)`);
  ok(said > 10, `and the words it says back (${said} lines)`);
  ok(bag.length === 0, "no programmer's maths in a parachute drop", bag.join('\n         '));
});


/* == 3 · the sinks ==================================================== */

// Typeset maths is markup. A sink that receives it must use innerHTML, because
// textContent prints the tags at the student — which is exactly the bug this
// group exists to catch, having already happened once. Any element below may
// carry an equation; none of them may be filled with textContent.
const MATH_SINKS = [
  'solve-msg',     // what the engine worked out, and why it cannot
  'notes',         // its assumptions
  'working',       // the working panel
  'res-title',     // the resolve card
  'res-blocks',
  'done-note',     // the landing card
  'done-five',
  'done-extra',
  'exdone-body',   // the range exhibit's ending
  'mode-say',      // which motion is being solved
  'theta-say',     // how the angle was recovered, and the other one
  'at-t-hint',     // the question card: which instant, and what it is doing
  'at-v-hint',
  'at-picks',
  't-read',        // the one clock the four panes share
];

group('Nothing that can hold an equation is filled with textContent', () => {
  const src = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

  // `const msg = $('solve-msg')` means `msg.textContent` is the same offence,
  // so resolve the aliases before looking for it.
  const alias = new Map();
  for (const m of src.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*\$\(\s*'([^']+)'\s*\)/g)) {
    alias.set(m[1], m[2]);
  }

  const offences = [];
  for (const m of src.matchAll(/(?:\$\(\s*'([^']+)'\s*\)|([A-Za-z_$][\w$]*))\s*\.textContent\s*=/g)) {
    const id = m[1] ?? alias.get(m[2]);
    if (id && MATH_SINKS.includes(id)) {
      offences.push(`#${id} is filled with textContent — it can hold an equation`);
    }
  }
  ok(offences.length === 0, 'every maths sink in app.js takes innerHTML', offences.join('\n         '));

  // And the sinks have to still exist, or the list above is quietly dead.
  // Some are in the markup and some are built by app.js — the angle panel is
  // only there for scenarios that have an angle to show — so look in both.
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const gone = MATH_SINKS.filter((id) => !html.includes(`id="${id}"`) && !src.includes(`id="${id}"`));
  ok(gone.length === 0, 'and every one of them still exists',
     gone.length ? `found in neither index.html nor app.js: ${gone.join(', ')}` : '');
});

/* == 2b · the pane window =============================================
   Four panes replace the single view for the parachute drop, and every string
   in them reaches a student: the pane titles, the convention in each corner,
   the sentence under each one, the unit the cursor's readout carries, and the
   area the v–t pane quotes. The pane list is pure data (js/render/drop.js), so
   it can be swept exactly as the working panel and the engine's own words are.

   The corners are where this matters most. Each says what the pane is in,
   including the sign convention — "m s⁻² · downwards positive" — and a unit
   typed as `m s^-2` rather than set through js/notation.js would put a caret
   in front of every student who opens this scenario. */
group('The four panes say it as maths, or they say it in words', () => {
  const CASES = [
    { h: 140, g: 9.81, tOpen: 3, aChute: 25, vTerm: 6 },
    { h: 1000, g: 9.81, tOpen: 12, aChute: 30, vTerm: 5 },
    { h: 60, g: 9.81, tOpen: 3, aChute: 3, vTerm: 6 },        // lands still slowing
    { h: 400, g: 1.62, tOpen: 14, aChute: 8, vTerm: 4 },      // the Moon
  ];
  const bag = [];
  let said = 0;
  for (const k of CASES) {
    const r = solveDescent(k);
    if (!r.ok) continue;
    for (const p of descentPanes(r.f)) {
      for (const key of ['title', 'tab', 'aria', 'corner', 'say', 'unit']) {
        if (p[key] == null) continue;
        said++;
        check(`pane ${p.id} ${key}`, p[key], bag);
      }
      for (const b of p.rules || []) check(`pane ${p.id} rule`, b.name, bag);
      if (p.kind !== 'plot') continue;
      // the live spec, at both ends of the flight and in the middle of it,
      // and through the pre-roll when the pane has no curve to draw yet
      for (const [t, pre] of [[0, null], [k.tOpen, null], [r.tMax / 2, null], [r.tMax, null], [0, 0.9]]) {
        const spec = plotSpec(p, r.f, t, pre);
        said++;
        check(`pane ${p.id} cursor unit`, spec.tick, bag);
        check(`pane ${p.id} shaded area`, spec.shadeSay, bag);
        check(`pane ${p.id} pre-roll`, spec.pre, bag);
      }
    }
  }
  check('the pre-roll line', PRE_SAY, bag);
  ok(said > 60, `the sweep reaches every pane (${said} strings)`);
  ok(bag.length === 0, "no programmer's maths in the window", bag.join('\n         '));
});


/* == 3 · the prose the scenarios carry ================================
   Every word in scenarios.js is displayed — the card note, the subtitle, the
   intro card, the ending. It is as much "something the app can put on screen"
   as any equation is, and until this ran, the bullet card had been telling
   students about `u_y = 0` in the clear.

   Prose is not an equation, so this does not ask it to go through M``. It
   only asks that if a quantity DOES appear, it appears the way the rest of
   the site writes it. */
group('The scenarios say it in words, or they say it properly', () => {
  const bag = [];
  const look = (label, v) => {
    if (typeof v === 'string') check(label, v, bag);
    else if (Array.isArray(v)) v.forEach((x, i) => look(`${label}[${i}]`, x));
    else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        if (typeof x === 'function') continue;        // `second.from` is code, not prose
        if (k === 'id' || k === 'group' || k === 'backdrop' || k === 'card') continue;
        look(`${label}.${k}`, x);
      }
    }
  };
  for (const sc of SCENARIOS) look(sc.id, sc);
  for (const g of GROUPS) look(`group ${g.id}`, g);
  ok(bag.length === 0, 'no programmer\'s maths anywhere in the scenario prose',
     bag.join('\n         '));
});

group('The whiteboard: every frame it builds, for every kind of board', () => {
  // The frames are HTML strings (js/board/frames.js), so the sweep reads
  // them exactly as the board puts them up — given, answered and worked,
  // for each scenario the reader can name, and with values missing.
  const bag = [];
  let frames = 0;
  const BOARDS = [
    { scenario: 'arc', u: 20, angleDegrees: 35, h: 0 },
    { scenario: 'arc', u: 35, ratioFn: 'tan', ratioNum: 3, ratioDen: 4, h: 0,
      others: [{ label: 'B', scenario: 'arc', u: 35, angleDegrees: 53.13 }] },
    { scenario: 'platform', h: 30, u: 12 },
    { scenario: 'platform-angle', h: 25, angleDegrees: 45, s: 100, g: 9.8 },
    { scenario: 'platform-down', h: 25, u: 10, angleDegrees: 30, belowHorizontal: true },
    { scenario: 'dropped', h: 45 },
    { scenario: 'up', u: 14 },
    { scenario: 'down', h: 45, u: 5 },
    { scenario: 'time-above', u: 19.6, angleDegrees: 90, heightLine: 14.7 },
    { scenario: 'parachute', h: 1200, tOpen: 4, aChute: 20, vTerm: 5 },
    { scenario: 'bullet', u: 300, h: 1.5 },
    { scenario: 'monkey', u: 22, h: 1.5, targetX: 10, targetY: 9 },
    { scenario: 'monkey', u: 4, h: 1.5, targetX: 30, targetY: 9 },
    { scenario: 'road', u: 25, v: 0, s: 40 },
    { scenario: 'road', v: 34, t: 10, s: 240, atMidpoint: true },
    { scenario: 'arc', u: 20 },                       // not enough: it says what is missing
    { scenario: 'road', u: 20 },
  ];
  for (const b of BOARDS) {
    const bp = readBlueprint({ understood: true, confidence: 'high', summary: 'A test.', title: 'Test',
                               notes: ['Ignore air resistance. Use v^2 = u^2 + 2as and take a = -9.81.'], ...b });
    const board = solveBoard(bp);
    board.objects.forEach((o, i) => {
      for (const [name, h] of [['given', givenHTML(o, i, new Set(['u']))], ['answers', answersHTML(o)], ['working', workingHTML(o)]]) {
        frames++; check(`board ${b.scenario} ${name}`, h, bag);
      }
    });
    for (const n of bp.notes) { frames++; check(`board ${b.scenario} note`, noteHTML(n), bag); }
  }
  ok(frames > 60, `the sweep reaches every frame the board builds (${frames})`);
  ok(bag.length === 0, 'nothing on the whiteboard is written as code', bag.join('\n         '));
});

{
  const { intent, settle, builtReply, own } = await import('../js/board/talk.js');
  group('The whiteboard, talking: every reply it can give, swept', () => {
    // Suvat's own lines, the model's words tidied, and the reply to every kind
    // of board, with the engine's number in it (js/board/talk.js).
    const bag = [];
    let n = 0;
    const said = (label, r) => { n++; check(`talk ${label}`, r.html, bag); };
    for (const w of ['hey', 'how are you', 'thanks', 'bye', 'what can you do?', 'clear the board', 'open it', 'fit']) {
      const it = intent(w, { hasBoard: false });
      if (it.reply) said(w, it.reply);
    }
    // (in Arabic the reader writes Arabic: worker/src/schema.js ARABIC_NOTE)
    said('model', settle({ ok: true, extraction: { understood: false, note: ARABIC_RUN
      ? 'قرب سطح الأرض تساوي جـ نحو 9.81 م/ث²، لذا ع^2 = ع₀^2 + 2*ت*ف و ت = -9.81.'
      : 'Near the ground g is about 9.81 m/s^2, so v^2 = u^2 + 2*a*s with a = -9.81.' } }).reply);
    said('nothing', settle({ ok: true, extraction: { understood: false } }).reply);
    said('error', settle({ ok: false, error: 'network', message: 'No response from the reader. Type the numbers in instead.' }).reply);
    for (const line of ['Board cleared.', 'Here’s the whole board.', 'Opening it as a full scenario.', 'Stopped.',
                        'Nothing on the board runs yet. Fill in the missing numbers first.',
                        'The microphone is blocked. Allow it for this site, or type instead.']) said(line, own(line));
    for (const x of [{ scenario: 'arc', u: 20, angleDegrees: 35, h: 0 }, { scenario: 'dropped', h: 45 },
                     { scenario: 'platform-down', h: 25, u: 10, angleDegrees: 30, belowHorizontal: true },
                     { scenario: 'parachute', h: 1200, tOpen: 4, aChute: 20, vTerm: 5 },
                     { scenario: 'road', u: 25, v: 0, s: 40 }, { scenario: 'monkey', u: 22, h: 1.5, targetX: 10, targetY: 9 },
                     { scenario: 'arc', u: 20 }]) {
      const bp = readBlueprint({ understood: true, confidence: 'high', summary: 'A test.', title: ARABIC_RUN ? 'تجربة' : 'Test', ...x });
      said(`built ${x.scenario}`, builtReply(bp, solveBoard(bp)));
    }
    ok(n > 20, `the sweep reaches every reply (${n})`);
    ok(bag.length === 0, 'nothing the whiteboard says is written as code', bag.join('\n         '));
  });
}

{
  const { walk } = await import('../js/parts/parts.js');
  const { stripHTML, workingCardHTML } = await import('../js/parts/strip.js');
  group('A question in parts: every strip and every part card, swept', () => {
    const bag = [];
    let n = 0;
    for (const s of LIBRARY.filter((x) => x.parts)) {
      const K = KITS[s.kit];
      const runs = walk((b) => K.solve(K.read(b)), s.example, s.parts);
      runs.forEach((r, k) => {
        if (!r?.solved?.ok) return;
        n++;
        check(`parts ${s.id} (${r.part.label})`, stripHTML(s.parts, runs, k, K.working(r.solved, r.moment.t)), bag);
        check(`parts ${s.id} (${r.part.label}) card`, workingCardHTML(r), bag);
      });
      check(`parts ${s.id}`, stripHTML(s.parts, runs, -1, []), bag);
    }
    ok(n > 60, `the sweep reaches every part (${n})`);
    ok(bag.length === 0, 'nothing in a part is written as code', bag.join('\n         '));
  });
}

/* ── the composer: a scene Ask Suvat put together from the app's pieces ──
   Everything it can show — the engine kit's words in each place's own, the
   readouts it renames, the ending it rewrites, the veil's steps and every
   refusal — swept like the rest. */
{
  const { compose, check: checkRecipe, fromReading } = await import('../js/compose/recipe.js');
  const { steps } = await import('../js/compose/reveal.js');
  group('The composer: every place, every refusal, everything it says', () => {
    const bag = [];
    let said = 0;
    const base = { engine: 'projectile', objects: [{ figure: 'car' }] };
    const RECIPES = [
      { ...base, backdrop: 'cliff', numbers: { h: 40, u: 15, theta: 0 } },
      { ...base, backdrop: 'bridge', objects: [{ figure: 'cyclist' }], numbers: { h: 12, u: 7, theta: -10, level: -5 } },
      { ...base, backdrop: 'house', objects: [{ figure: 'ball' }], numbers: { h: 8, u: 10, theta: 30, level: 2 } },
      { ...base, backdrop: 'ground', objects: [{ figure: 'ball' }], numbers: { h: 0, u: 20, theta: 35 } },
      { ...base, backdrop: 'road', objects: [{ figure: 'motorcycle' }], numbers: { h: 0, u: 20, theta: 25, g: 9.8 } },
      { ...base, backdrop: 'sea', objects: [{ figure: 'ball' }], numbers: { h: 0, u: 12, theta: 50 } },
      { ...base, backdrop: 'hall', objects: [{ figure: 'ball' }], numbers: { h: 1.5, u: 9, theta: 60 } },
      { ...base, backdrop: 'orchard', objects: [{ figure: 'ball' }], numbers: { h: 4, u: 0, theta: 0 } },
      { ...base, backdrop: 'tower', objects: [{ figure: 'stone' }], numbers: { u: 15, theta: 90, t: 6 } },
      { ...base, backdrop: 'ground', objects: [{ figure: 'ball' }], numbers: { u: 10, theta: 90, t: 1.5 } },
      { ...base, backdrop: 'board', objects: [{ figure: 'diver' }], numbers: { h: 10, u: 7, theta: 90 } },
      { ...base, backdrop: 'cliff', below: 'ground', objects: [{ figure: 'ball' }], numbers: { h: 50, u: 8, theta: 90 } },
      { ...base, backdrop: 'table', objects: [{ figure: 'coin' }], numbers: { h: 0.8, u: 2, theta: 0 } },
      { ...base, backdrop: 'well', objects: [{ figure: 'bucket' }], numbers: { h: 20, u: 0, theta: -90 } },
      { ...base, backdrop: 'ground', objects: [{ figure: 'rocket' }], numbers: { h: 0, u: 40, theta: 80 } },
      { ...base, backdrop: 'bridge', below: 'road', objects: [{ figure: 'stone' }], numbers: { h: 12, u: 5, theta: 0 } },
      { ...base, backdrop: 'air', objects: [{ figure: 'parcel' }], numbers: { h: 80, u: 0, theta: -90 } },
      { ...base, backdrop: 'air', objects: [{ figure: 'parcel' }], numbers: { u: 0, theta: -90 } },
      { ...base, backdrop: 'road', objects: [{ figure: 'skateboarder' }], numbers: { h: 2, u: 4, theta: 0 } },
      { ...base, backdrop: 'ground', objects: [{ figure: 'rocket' }], numbers: { h: 0, u: 30, theta: 80 } },
      { engine: 'pair', backdrop: 'tower', objects: [{ figure: 'ball' }, { figure: 'stone' }], numbers: { 'A.h': 0, 'A.u': 20, 'B.h': 40, 'B.u': 0, 'B.t0': 1, g: 10 } },
      { engine: 'twin', backdrop: 'cliff', objects: [{ figure: 'car' }, { figure: 'stone' }], numbers: { h: 40, 'A.u': 15, 'A.theta': 0, 'B.u': 0, 'B.theta': -90, 'B.t0': 1 } },
      { engine: 'twin', backdrop: 'tower', objects: [{ figure: 'ball' }, { figure: 'ball' }], numbers: { h: 30, 'A.u': 20, 'A.theta': 30, 'B.u': 20, 'B.theta': 60 } },
      { engine: 'pair', backdrop: 'house', objects: [{ figure: 'ball' }, { figure: 'ball' }], numbers: { 'A.h': 8, 'A.u': -3, 'B.h': 0, 'B.u': 12 } },
      { engine: 'bounce', backdrop: 'house', objects: [{ figure: 'ball' }], numbers: { start: 'drop', h: 6, e: 0.7, n: 3 } },
      { engine: 'bounce', backdrop: 'hall', objects: [{ figure: 'ball' }], numbers: { start: 'up', h: 1.2, U: 5, e: '1/2', n: 2, y: 1 } },
    ];
    for (const R of RECIPES) {
      const c = compose(R);
      if (!c.ok) { said++; check('refused', c.reason, bag); continue; }
      const K = c.kit, r = K.solve(K.read(c.boxes));
      check('voice', `${K.voice.h} ${K.voice.sub}`, bag);
      for (const x of steps(c.scenario.recipe)) { said++; check('veil', x.say, bag); }
      for (const x of [...(r.derived || []), ...(r.notes || []), r.reason]) if (x) { said++; check('engine', x, bag); }
      if (!r.ok) continue;
      for (const st of K.working(r, r.f.tMax / 2)) {
        check('title', st.title, bag);
        for (const row of st.rows) { said++; for (const x of [row.f, row.s, row.r]) if (x) check('row', x, bag); }
        if (st.note) check('note', st.note, bag);
      }
      const e = K.ending(r, c.scenario.ending);
      for (const x of [e.eyebrow, e.title, e.body]) { said++; check('ending', x, bag); }
      for (const t of [0, r.f.tMax / 2, r.f.tMax]) for (const b of [...K.hud(r.f, t).left, ...K.hud(r.f, t).right]) { said++; check('hud', `${b.k} ${b.v} ${b.unit}`, bag); }
      for (const x of c.scenario.ending.why.flat()) { said++; check('why', x, bag); }
    }
    const no = { ...base, backdrop: 'cliff', numbers: { h: 40 } };
    for (const R of [{ ...no, backdrop: 'atlantis' }, { ...no, engine: 'warp' }, { ...no, objects: [{ figure: 'ship' }] }, { ...no, numbers: { h: -150000 } },
      { ...no, numbers: { mass: 3 } }, { ...no, numbers: { h: 'x' } }, { ...no, numbers: { theta: 120 } }, { ...no, objects: [] }, { ...no, engine: 'plane' },
      { ...no, backdrop: 'ground', numbers: { h: 0, u: 5, theta: -20 } }, { ...no, backdrop: 'orchard', numbers: { h: 3 } }]) { said++; check('refusal', checkRecipe(R).reason, bag); }
    for (const x of [
      { understood: true, scenario: 'library', library: 'from-a-height', summary: 'A person jumps off a 10 m board.', boxes: { place: 'board', h: 10, u: 7, theta: 90 }, who: 'person', assumed: ['angle'] },
      { understood: true, scenario: 'dropped', h: 80, summary: 'A parcel is dropped from a helicopter.', who: 'parcel' },
      { understood: true, scenario: 'up', h: 0, u: 30, who: 'rocket' },
    ]) for (const n of fromReading(x).notes) { said++; check('reply note', n, bag); }
    ok(said > 150, `the sweep reaches the composer's own words (${said} lines)`);
    ok(bag.length === 0, 'nothing in it is written as code', bag.join('\n         '));
  });
}

group('The experiments: everything each one says', () => {
  // each experiment's own numbers, then the values a student's hand or the values screen can give it
  const RUNS = {
    'hammer-and-feather': [{}, { h: 0.9 }, { h: 1.6, g: 9.81 }, { h: 1.6, g: 3.71 }, { h: 30, mh: 5, mf: 5 }, { h: 0 }, { mh: -1 }, { g: 0 }],
    'ballistic-cart': [{}, { a: -0.6 }, { v: 0 }, { v: 2, a: 0.5 }, { v: 0.3, a: -0.6 }, { a: -0.01 }, { v: -1 }, { u: 0 }, { u: 6, v: 2.5, g: 1.62 }, { funnel: 0 }],
    'aim-above-the-apple': [{}, { theta: 3.18 }, { theta: 3.32 }, { theta: 1.5 }, { theta: 8.87 }, { theta: 8.7 }, { theta: 8.4 }, { theta: 12 }, { theta: -3 }, { theta: 0 }, { theta: 40 }, { theta: 95 }, { u: 8 }, { u: 8, theta: 10 }, { u: 13, theta: 40 },
      { u: 0 }, { D: -1 }, { H: 9 }, { h: 0 }, { h: 4 }, { r: 0 }, { g: 0 }, { u: 60, D: 50, H: 1.2, h: 1.6, g: 1.62 }, { u: 60, D: 5, H: 1.5, theta: 1.15 }, { u: 20 }],
  };
  const P = { disp: '#000', vel: '#000', acc: '#000', mark: '#000', second: '#000' };
  const bag = []; let said = 0;
  for (const e of EXPERIMENTS) {
    const K = KITS[e.kit];
    for (const x of [e.name, e.sub, e.you, e.claim, e.note, e.place, e.ending.close, e.ending.realTitle, e.ending.realLead, e.ending.caveat, ...e.ending.why.flat()]) { said++; check('card', x, bag); }
    for (const f of K.fields) { check('box', `${f.label}<br>${f.hint || ''}<br>${f.placeholder || ''}`, bag); for (const o of f.options || []) check('choice', o.label, bag); }
    for (const x of [K.voice.h, K.voice.sub, K.verb, ...Object.values(K.cols), K.resolveEndWords, K.resolveFrom]) check('voice', x, bag);
    // one of the twenty (js/labs.js): its own numbers, then every value its chips offer, and what it refuses
    const lab = LABS.find((x) => x.id === e.id);
    const labRuns = lab ? [{}, ...(lab.chips || []).flatMap((c) => c.values.map((v) => ({ [c.key]: v }))), { g: 0 }, { [lab.fields[0].key]: -1 },
      ...(lab.lab === 'atwood' ? [{ m1: 0.5 }] : lab.lab === 'odd' ? [{ h: 10 }] : lab.lab === 'gap' || lab.lab === 'after' ? [{ tau: 9 }] : lab.lab === 'twoangles' ? [{ a: 60 }] : lab.lab === 'bestangle' ? [{ theta: 120 }] : lab.lab === 'after' ? [{ w: 10.5, h: 20 }] : [])] : null;
    // one of those beyond SUVAT (js/wonders.js): the same, from its own chips
    const wonder = WONDERS.find((x) => x.id === e.id), wonderRuns = wonder ? [{}, ...(wonder.chips || []).flatMap((c) => c.values.map((v) => ({ [c.key]: v }))), { g: 0 }, { [wonder.fields[0].key]: -1 }, { [wonder.fields[0].key]: 999 }] : null;
    for (const k of RUNS[e.id] || labRuns || wonderRuns || [{}]) {
      const r = K.solve(K.read({ ...e.example, ...k }));
      for (const x of [...(r.derived || []), ...(r.notes || []), ...(r.reason ? [r.reason] : []), r.convention]) { said++; check('said', x, bag); }
      if (!r.ok) continue;
      for (const st of K.working(r)) { check('title', st.title, bag); check('note', st.note, bag); for (const row of st.rows) for (const x of [row.f, row.s, row.r]) if (x) { said++; check('row', x, bag); } }
      const end = K.ending(r, e.ending); for (const x of [end.eyebrow, end.title, end.body]) { said++; check('ending', x, bag); }
      if (K.recap) { const rc = K.recap(r); for (const x of [rc.because || '', ...(rc.cols || []), ...rc.beats.flatMap((b) => [b.h, b.say, b.eq || '', ...(b.row || []).map((c) => (typeof c === 'object' ? c.v : c))])]) { said++; check('recap', x, bag); } }
      for (const x of [...(r.f.uses || []).flatMap((u) => [u.f, u.at]), ...(r.f.asks || []).flatMap((q) => [q.q, q.a])]) { said++; check('ask', x, bag); }
      for (const tt of [0, r.f.tMax / 2, r.f.tMax]) {
        const H = K.hud(r.f, tt); for (const row of [...H.left, ...H.right]) check('hud', `${row.k} ${row.v} ${row.unit}`, bag);
        const R = resolveKit(K, r, r.f, tt);
        check('resolve', `${R.note}<br>${R.tUnit || ''}`, bag);
        for (const b of R.blocks) for (const q of b.rows) { said++; check('resolve', `${b.name}<br>${q.name}<br>${q.unit}<br>${q.formula}<br>=<br>${q.sub}<br>${q.note}`, bag); }
      }
      for (const gr of K.graphs(r.f, r.f.tMax, P)) { check('graph', `${gr.title} ${gr.unit}`, bag); for (const sr of gr.series) check('series', sr.label, bag); }
    }
  }
  ok(EXPERIMENTS.length >= 5 && said > 500, `the sweep reaches every experiment (${EXPERIMENTS.length}, ${said} lines)`);
  ok(bag.length === 0, 'nothing an experiment says is written as code', [...new Set(bag)].join('\n         '));
});

group('Resolve on a library stage: every card it can show', () => {
  const bag = []; let said = 0;
  for (const e of LIBRARY) {
    const K = KITS[e.kit], r = K.solve(K.read(e.example || {}));
    if (!r.ok) continue;
    for (const t of [0, r.f.tMax / 2, r.f.tMax]) {
      const R = resolveKit(K, r, r.f, t);
      check('resolve', `${R.note}<br>${R.tUnit || ''}`, bag);
      for (const b of R.blocks) for (const q of b.rows) { said++; check('resolve', `${b.name}<br>${q.name}<br>${q.unit}<br>${q.formula}<br>=<br>${q.sub}<br>${q.note}`, bag); }
    }
  }
  ok(said > 300, `the sweep reaches every row (${said})`);
  ok(bag.length === 0, 'nothing on the card is written as code', bag.join('\n         '));
});

console.log(`\n${pass} passed, ${fail} failed\n`);
if (ARABIC_RUN) {
  if (process.env.SWEEP_OUT) (await import('node:fs')).writeFileSync(process.env.SWEEP_OUT, [...(globalThis.__i18nMissed || latinLeft)].join('\n'));
  process.exit(fail ? 1 : 0);
}
// a look-alike is not a letter: ᵧ (U+1D67) is a Greek subscript gamma, not a y, and a γ is a different
// quantity. Unicode has no subscript y, so a canvas says "vertical" (design/notation.md). Nowhere in js/.
if (!process.env.SUVAT_LANG) {
  const fsx = await import('node:fs'), px = await import('node:path');
  const root = new URL('../js/', import.meta.url).pathname, hits = [];
  const walkJs = (d) => { for (const e of fsx.readdirSync(d, { withFileTypes: true })) { const f = px.join(d, e.name); if (e.isDirectory()) walkJs(f); else if (f.endsWith('.js') && fsx.readFileSync(f, 'utf8').includes('\u1D67')) hits.push(px.relative(root, f)); } };
  walkJs(root);
  ok(!hits.length, `no Greek subscript gamma standing in for a subscript y${hits.length ? `: ${hits.join(', ')}` : ''}`);
}
// and the whole sweep again, in Arabic
const { spawnSync } = await import('node:child_process');
const again = spawnSync(process.execPath, [new URL(import.meta.url).pathname], { env: { ...process.env, SUVAT_LANG: 'ar' }, encoding: 'utf8', maxBuffer: 1 << 28 });
const tail = (again.stdout || '').trim().split('\n');
for (const l of tail.filter((x) => x.startsWith('  FAIL')).slice(0, 40)) console.log(`arabic${l}`);
console.log(`In Arabic: ${tail.at(-1)}`);
process.exit(fail || again.status ? 1 : 0);
