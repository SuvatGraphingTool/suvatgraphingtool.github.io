// experiments.test.mjs — the experiments. Run with: node test/experiments.test.mjs
//
// Each one's engine against a hand calculation, each verdict it can give, and
// the rule that makes it an experiment: it opens set and waiting, and the
// student's own action is what gives it a number and starts the clock. The
// notation sweep over everything they say is in test/notation.test.mjs.

import fs from 'node:fs';
import path from 'node:path';
import { EXPERIMENTS } from '../js/experiments.js';
import { SCENARIOS, byId } from '../js/scenarios.js';
import { LIBRARY } from '../js/library.js';
import { KITS } from '../js/kits/index.js';
import { cover } from '../js/render/covers.js';
import { OWN_PATH } from '../js/render/tracks.js';
import { solveRuler, readingAt } from '../js/core/ruler.js';
import { solveAirdrop } from '../js/core/airdrop.js';
import { solveBells, spacing, EVEN } from '../js/core/bells.js';
import { solveMoondrop } from '../js/core/moondrop.js';
import { solveCart } from '../js/core/cart.js';
import * as rulerStage from '../js/render/ruler.js';
import * as dropStage from '../js/render/airdrop.js';
import * as bellStage from '../js/render/bells.js';
import * as moonStage from '../js/render/moondrop.js';
import * as cartStage from '../js/render/cart.js';
import { solveBow, aimFor } from '../js/core/bow.js';
import { solveCannonball } from '../js/core/cannonball.js';
import * as bowStage from '../js/render/bow.js';
import * as cannonStage from '../js/render/cannonball.js';
import { KITS as ALL_KITS } from '../js/kits/index.js';
/** The numbers in a typeset line, in order. */
const numbers = (html) => (String(html).replace(/<[^>]+>/g, ' ').replace(/−/g, '-').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);

let pass = 0, fail = 0;
const ok = (c, label, more = '') => (c ? (pass++, console.log(`  ok   ${label}`)) : (fail++, console.log(`  FAIL ${label}${more ? `\n         ${more}` : ''}`)));
const near = (a, b, tol = 1e-3) => Math.abs(a - b) <= tol;
const ROOT = path.resolve(import.meta.dirname, '..');

console.log('\nThe list');
{
  ok(EXPERIMENTS.length === 7, `seven built since the first two (${EXPERIMENTS.length})`);
  ok(new Set(EXPERIMENTS.map((e) => e.id)).size === EXPERIMENTS.length, 'every id is its own');
  ok(EXPERIMENTS.every((e) => !SCENARIOS.some((s) => s.id === e.id) && !LIBRARY.some((s) => s.id === e.id)), 'none is one of the twelve, and none is in the library');
  ok(SCENARIOS.length === 12, 'the twelve are still twelve');
  ok(EXPERIMENTS.every((e) => byId(e.id) === e), 'each is found by the same door as every scenario');
  for (const e of EXPERIMENTS) {
    const K = KITS[e.kit];
    ok(!!K && !!K.hand, `${e.id}: a kit with a hand (${e.kit})`);
    ok(e.hands === true && !!e.you && !!e.claim && !!e.place && e.you.split(' ').length <= 4, `${e.id}: says what the student does, in a few words (“${e.you}”)`);
    ok(/^<svg[^>]*viewBox="0 0 320 180"/.test(cover(e.cover)) && cover(e.cover) !== cover('none-such') || e.cover === 'ruler', `${e.id}: has a cover of its own`);
    const r = K.solve(K.read(e.example));
    ok(r.ok && r.f.tMax > 0 && isFinite(r.f.tMax), `${e.id}: its own numbers give a motion (${r.f?.tMax?.toFixed(3)} s)`);
    ok(['reset', 'pointer', 'press', 'step', 'look'].every((m) => typeof K.hand[m] === 'function'), `${e.id}: the hand can be set, pressed, stepped and looked past`);
    ok(e.ending?.why?.length >= 3 && !!e.ending.caveat && !!e.ending.realTitle, `${e.id}: says where it stops being the real thing`);
    ok(OWN_PATH.has(e.id), `${e.id}: draws what its own motion leaves`);
    ok(K.hides?.bounce === true, `${e.id}: offers no bounce`);
  }
  for (const id of ['monkey', 'bullet']) ok(!!byId(id).you && !!byId(id).claim && cover(id).includes('<svg'), `${id}: the first two have a cover and say what the student does`);
  for (const e of [byId('monkey'), byId('bullet'), ...EXPERIMENTS]) ok(e.claim.split(/\s+/).length <= 9 && /\.$/.test(e.claim), `${e.id}: its punchline is short (“${e.claim}”)`);
  const plan = fs.readFileSync(path.join(ROOT, 'design/experiments.md'), 'utf8');
  for (const e of EXPERIMENTS) ok(plan.includes(e.name.replace('’', '’')) || plan.includes(e.name.split(' ').slice(-1)[0]), `${e.id}: is in the plan`);
}

console.log('\nCatch the ruler');
{
  const r = solveRuler({ s: 19.62, L: 50, g: 9.81 });
  ok(r.ok && near(r.t, 0.2) && near(r.v, 1.962), 'caught at 19.62 cm: 0.200 s, moving at 1.962 m s⁻¹', `${r.t} ${r.v}`);
  ok(near(r.twice.t / r.t, Math.SQRT2) && near(r.twice.scm, 39.24), 'twice as far down is √2 times as long');
  ok(near(r.roads[0].dist, 13.4 * 0.2) && near(r.roads[1].dist, 31.3 * 0.2), 'a car’s distance in that time, at each speed');
  const all = solveRuler({ L: 50, g: 9.81 });
  ok(all.ok && !all.caught && near(all.t, Math.sqrt(1 / 9.81)), 'not caught: the whole rule’s time, 0.319 s');
  ok(solveRuler({ s: 3 }).band === 'guess' && solveRuler({ s: 10 }).band === 'quick' && solveRuler({ s: 30 }).band === 'typical' && solveRuler({ s: 60 }).band === 'slow', 'a guess (under a tenth of a second), quick, typical and slow');
  ok(solveRuler({}).Lcm === 100 && near(solveRuler({}).t, Math.sqrt(2 / 9.81)), 'a metre rule unless told otherwise: 0.452 s to fall through');
  ok(/fall twice as far/.test(solveRuler({ s: 80 }).notes.join(' ')) && !/down the ruler/.test(solveRuler({ s: 80 }).notes.join(' ')), 'twice the distance is said of a fall, not of a ruler it would run off');
  ok(!solveRuler({ s: 60, L: 50 }).ok && !solveRuler({ s: 0 }).ok && !solveRuler({ s: -3 }).ok && !solveRuler({ g: 0 }).ok && !solveRuler({ L: 5 }).ok, 'a reading past the end, none, a negative one, no gravity and a ruler too short are refused');
  ok(near(readingAt(0.2, 9.81), 19.62) && near(solveRuler({ s: readingAt(0.25) }).t, 0.25), 'the reading a time leaves gives that time back');
  ok(near(solveRuler({ s: 20, g: 1.62 }).t, Math.sqrt(0.4 / 1.62)), 'on the Moon the same reading is a longer time');
  // the rig
  const R = rulerStage.rig, H = rulerStage.hand;
  const boxes = { L: '50' }; let started = 0, done = 0;
  const ctx = { get values() { return { ...boxes }; }, solved: all, t: 0, playing: false, rate: 1,
    set(v) { for (const [k, x] of Object.entries(v)) { if (x == null) delete boxes[k]; else boxes[k] = x; } return true; }, start() { started++; }, finish() { done++; } };
  ok(H.reset(ctx, 'card') === true && R.phase === 'armed', 'it opens armed');
  ok(H.press(ctx) && R.phase === 'waiting', 'Ready starts the wait');
  ok(H.press(ctx) && R.phase === 'early' && started === 0, 'a press before it drops is too soon, and nothing starts');
  H.reset(ctx, 'replay'); H.press(ctx);
  ok(R.wait >= 1.2 && R.wait <= 3.5, `the wait cannot be anticipated (${R.wait.toFixed(2)} s this time)`);
  H.step(R.wait + 0.01, ctx);
  ok(R.phase === 'live' && started === 1 && H.live(), 'then it is let go: the clock starts, in real seconds');
  R.t0 -= 200;                                   // a fifth of a second later
  H.press(ctx);
  ok(R.phase === 'caught' && done === 1 && near(boxes.s, readingAt(0.2), 0.6), `the press catches it, and the reading goes in the box (${boxes.s} cm)`);
  boxes.s = 18;
  ok(H.reset(ctx, 'launch') === false, 'a reading typed on the values screen is played as it is');
  H.reset(ctx, 'card');
  ok(boxes.s === undefined && R.phase === 'armed', 'and a fresh attempt clears the last reading');
}

console.log('\nThe supply drop');
{
  const r = solveAirdrop({ v: 35, h: 120, g: 9.81 });
  const T = Math.sqrt(240 / 9.81);
  ok(r.ok && near(r.T, T) && near(r.carry, 35 * T) && r.verdict === 'find', 'left blank: the fall’s time and the release that hits', `${r.T} ${r.carry}`);
  const over = solveAirdrop({ v: 35, h: 120, d: 0, g: 9.81 });
  ok(over.verdict === 'long' && near(over.miss, 35 * T) && over.overhead, 'let go overhead: beyond the target by the whole carry');
  ok(!solveAirdrop({ v: 35, h: 120, d: 60 }).overhead && !solveAirdrop({ v: 35, h: 120, d: -80 }).overhead && solveAirdrop({ v: 35, h: 120, d: 3.6 }).overhead && !solveAirdrop({ v: 35, h: 120, d: 35 * T }).overhead, '“over the camp” only when it was: not 60 m before, not 80 m past, not a hit');
  ok(near(over.f.speedAt(2), Math.hypot(35, 19.62)) && near(over.f.down(2), 19.62) && near(over.f.fallen(2), 19.62), 'its speed, and how far and how fast it has fallen, are the engine’s');
  ok(solveAirdrop({ v: 35, h: 120, d: 35 * T }).verdict === 'hit' && solveAirdrop({ v: 35, h: 120, d: 35 * T + 11 }).verdict === 'hit' && solveAirdrop({ v: 35, h: 120, d: 35 * T + 13 }).verdict === 'short', 'on the mark, inside the zone, and short');
  ok(near(solveAirdrop({ v: 70, h: 120 }).T, T) && near(solveAirdrop({ v: 70, h: 120 }).carry, 70 * T), 'twice the speed: the same fall, twice the carry');
  const p = over.f.pos(over.T), q = over.f.plane(over.T);
  ok(near(p.x, q.x) && near(p.y, 0) && near(over.f.pos(1).x, over.f.plane(1).x), 'the crate is under the aircraft all the way down');
  ok(near(r.speed, Math.hypot(35, 9.81 * T)) && near(r.below, Math.atan2(9.81 * T, 35) * 180 / Math.PI), 'its speed and direction as it lands');
  ok(!solveAirdrop({ h: 120 }).ok && !solveAirdrop({ v: 35 }).ok && !solveAirdrop({ v: 0, h: 1 }).ok && !solveAirdrop({ v: 3, h: -1 }).ok && !solveAirdrop({ v: 3, h: 1, zone: 0 }).ok, 'no speed, no height and no zone are refused');
  const R = dropStage.rig, H = dropStage.hand;
  const boxes = { v: 35, h: 120 }; let started = 0;
  const ctx = { get values() { return { ...boxes }; }, get solved() { return solveAirdrop(boxes); }, t: 0, playing: false, rate: 1,
    set(v) { for (const [k, x] of Object.entries(v)) { if (x == null) delete boxes[k]; else boxes[k] = x; } return true; }, start() { started++; } };
  ok(H.reset(ctx, 'card') === true && R.phase === 'approach' && R.x < -r.carry, 'it opens with the aircraft on its way in, well short of the release');
  H.step(1, ctx); const x0 = R.x; H.step(1, ctx);
  ok(near(R.x - x0, 35), 'the run-in is at the aircraft’s own speed');
  R.x = -150; H.press(ctx);
  ok(R.phase === 'falling' && boxes.d === 150 && started === 1, 'the press gives one number, how far before the target, and starts the clock');
  boxes.d = 100;
  ok(H.reset(ctx, 'launch') === true && R.phase === 'auto', 'a distance typed on the values screen is flown to and let go there');
  R.pause = 0; started = 0; for (let i = 0; i < 400 && R.phase === 'auto'; i++) H.step(0.05, ctx);
  ok(R.phase === 'falling' && near(R.x, -100) && started === 1, 'at exactly that distance');
}

console.log('\nGalileo’s bells');
{
  const a = 9.81 * Math.sin(6 * Math.PI / 180);
  const even = solveBells({ theta: 6, L: 4, g: 9.81 });
  ok(even.ok && near(even.a, a) && near(even.T, Math.sqrt(8 / a)) && even.verdict === 'faster', 'evenly spaced: faster and faster', `${even.a} ${even.T} ${even.verdict}`);
  ok(even.gaps.every((g, i) => !i || g < even.gaps[i - 1]) && near(even.bells[0].t, Math.sqrt(2 / a)), 'each gap shorter than the one before');
  const sq = solveBells({ theta: 6, L: 4, spacing: 'squares' });
  ok(sq.verdict === 'even' && sq.gaps.every((g) => near(g, sq.beat)) && near(sq.beat, sq.T / 4), 'at 1 : 4 : 9 : 16, a steady beat of a quarter of the run');
  ok(spacing(4, 'squares').join() === '0.25,1,2.25,4' && sq.steps.join() === '0.25,0.75,1.25,1.75', 'the bells at the squares, the steps between them the odd numbers');
  ok(solveBells({ b1: 0.26, b2: 1.01, b3: 2.24, b4: 4 }).verdict === 'even' && solveBells({ b1: 0.4, b2: 1, b3: 2.25, b4: 4 }).verdict !== 'even', `near enough is steady (within ${EVEN * 100} in 100), and a bell well out is not`);
  ok(solveBells({ b1: 3.9, b2: 3.95, b3: 3.98, b4: 4 }).verdict === 'faster' && solveBells({ b1: 0.05, b2: 0.3, b3: 1.4, b4: 4 }).verdict === 'slower', 'crowded at the foot is faster and faster; spread further than the squares, slower and slower');
  const mixed = solveBells({ b1: 3, b2: 1, b3: 2, b4: 0.5 });
  ok(mixed.ok && mixed.bells.map((b) => b.s).join() === '0.5,1,2,3' && mixed.bells.map((b) => b.key).join() === 'b4,b2,b3,b1', 'bells dragged past each other ring in the order they hang');
  const steep = solveBells({ theta: 30, L: 2, spacing: 'squares' });
  ok(near(steep.a, 4.905) && steep.verdict === 'even', 'any slope: the squares are still a steady beat');
  ok(!solveBells({ theta: 0 }).ok && !solveBells({ theta: 90 }).ok && !solveBells({ b1: 9 }).ok && !solveBells({ b2: 0 }).ok && !solveBells({ L: 0 }).ok, 'a level plane, a wall, a bell off the plane or at its top, and no plane are refused');
  const R = bellStage.rig, H = bellStage.hand;
  const boxes = { theta: 6, L: 4 }; let started = 0;
  const ctx = { get values() { return { ...boxes }; }, get solved() { return solveBells(boxes); }, t: 0, playing: false, rate: 1,
    set(v) { for (const [k, x] of Object.entries(v)) { if (x == null) delete boxes[k]; else boxes[k] = x; } return true; }, start() { started++; } };
  ok(H.reset(ctx, 'card') === true && R.phase === 'armed', 'it opens with the ball held');
  R.hits.chips = [{ id: 'squares', x: 0, y: 0, w: 10, h: 10 }];
  H.pointer('down', 5, 5, null, ctx);
  ok(boxes.spacing === 'squares' && solveBells(boxes).verdict === 'even', 'Galileo’s spacing is one press away');
  R.hits.chips = []; R.hits.bells = [{ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 300, y: 100 }, { x: 400, y: 100 }];
  R.axis = { x0: 0, y0: 100, cs: 1, sn: 0, k: 100 };
  H.pointer('down', 200, 100, null, ctx); H.pointer('move', 150, 100, null, ctx); H.pointer('up', 150, 100, null, ctx);
  ok(boxes.b2 === 1.5 && boxes.b1 === 0.25 && boxes.spacing === undefined && R.drag === null, 'dragging a bell gives the engine that bell’s distance, and keeps the others where they were');
  ok(H.press(ctx) && R.phase === 'rolling' && started === 1, 'and lifting the peg starts the clock');
}

console.log('\nHammer and feather');
{
  const r = solveMoondrop({ h: 1.6 });
  ok(r.ok && r.g === 1.62 && near(r.T, Math.sqrt(3.2 / 1.62)) && near(r.v, 1.62 * r.T), 'on the Moon from 1.6 m: 1.405 s', `${r.T}`);
  ok(near(r.TE, Math.sqrt(3.2 / 9.81)) && near(r.times, Math.sqrt(9.81 / 1.62)), 'the same drop at the Earth’s g, and how many times as long the Moon’s is');
  ok(near(solveMoondrop({ h: 1.6, mh: 500, mf: 0.0001 }).T, r.T) && near(solveMoondrop({ h: 1.6, mh: 0.01, mf: 90 }).T, r.T), 'whatever the two masses, the same time');
  ok(near(r.Wh, 1.32 * 1.62) && near(r.ratio, 440), 'each one’s weight, and how many times the mass');
  ok(near(r.f.y(r.T), 0) && near(r.f.y(0), 1.6) && r.f.yEarth(r.TE + 0.2) === 0, 'both reach the ground and stay there');
  ok(solveMoondrop({ h: 1.6, g: 9.81 }).onEarth && solveMoondrop({ h: 1.6, g: 9.81 }).notes.join(' ').includes('vacuum'), 'at the Earth’s own g it says so');
  ok(!solveMoondrop({}).ok && !solveMoondrop({ h: 0 }).ok && !solveMoondrop({ h: 1, g: 0 }).ok && !solveMoondrop({ h: 1, mf: 0 }).ok, 'no height, no gravity and no mass are refused');
  const R = moonStage.rig, H = moonStage.hand;
  const boxes = { h: 1.6, g: 1.62 }; let started = 0;
  const ctx = { get values() { return { ...boxes }; }, get solved() { return solveMoondrop(boxes); }, t: 0, playing: false, rate: 1,
    set(v) { Object.assign(boxes, v); return true; }, start() { started++; } };
  ok(H.reset(ctx, 'card') === true && R.phase === 'armed', 'it opens with both held out');
  R.hits = [{ x: 100, y: 100 }, { x: 300, y: 100 }]; R.map = { gy: 500, k: 200 };
  H.pointer('down', 100, 100, null, ctx);
  ok(R.phase === 'held' && started === 0, 'taking hold does not let go');
  H.pointer('move', 100, 140, null, ctx);
  ok(boxes.h === 1.8, 'lifting gives the engine the height');
  H.pointer('move', 100, -400, null, ctx);
  ok(boxes.h === moonStage.REACH[1], 'no higher than an arm can reach');
  H.pointer('up', 100, 120, null, ctx);
  ok(R.phase === 'falling' && started === 1, 'and letting go of the pointer lets go of them');
}

console.log('\nThe cart that catches its own ball');
{
  const r = solveCart({ v: 1.2, u: 3.2, g: 9.81 });
  ok(r.ok && near(r.T, 6.4 / 9.81) && near(r.H, 3.2 * 3.2 / 19.62) && near(r.xb, 1.2 * r.T), 'up at 3.2 m s⁻¹: 0.652 s in the air, 0.522 m high', `${r.T} ${r.H}`);
  ok(r.gap === 0 && r.verdict === 'caught', 'a steady cart is underneath when it comes down');
  ok([0, 0.4, 2.5, 9].every((v) => solveCart({ v, u: 3.2 }).verdict === 'caught' && near(solveCart({ v, u: 3.2 }).T, r.T)), 'at any speed, and the time in the air is the same');
  const felt = solveCart({ v: 1.2, u: 3.2, a: -0.6 });
  ok(felt.verdict === 'ahead' && near(felt.gap, 0.3 * felt.T * felt.T), 'on felt: ahead of the cart by ½|a|T²', `${felt.gap}`);
  const stop = solveCart({ v: 0.3, u: 3.2, a: -0.6 });
  ok(stop.stops && near(stop.xc, 0.075) && near(stop.gap, 0.3 * stop.T - 0.075), 'a cart that has stopped before the ball is back stays stopped');
  ok(solveCart({ v: 0, u: 3.2, a: -0.6 }).gap === 0 && solveCart({ v: 0, u: 3.2, a: -0.6 }).a === 0 && /at rest/.test(solveCart({ v: 0, u: 3.2 }).notes[2]), 'a cart at rest stays at rest, felt or not, and the ball comes straight back to it');
  ok(solveCart({ v: 1.2, u: 3.2, a: 0.6 }).verdict === 'behind' && solveCart({ v: 1.2, u: 3.2, a: -0.01 }).verdict === 'caught', 'a cart speeding up leaves it behind; a little friction is forgiven by the funnel');
  ok([0.1, 0.3, 0.5].every((t) => near(r.f.rel(t), 0)) && near(felt.f.rel(felt.T), felt.gap), 'as the cart sees it: straight up and down, unless the cart slows');
  ok(!solveCart({ u: 3 }).ok && !solveCart({ v: 1 }).ok && !solveCart({ v: -1, u: 3 }).ok && !solveCart({ v: 1, u: 0 }).ok, 'no speeds, a cart going backwards and a ball not fired are refused');
  const R = cartStage.rig, H = cartStage.hand;
  const boxes = { v: 1.2, u: 3.2 }; let started = 0;
  const ctx = { get values() { return { ...boxes }; }, get solved() { return solveCart(boxes); }, t: 0, playing: false, rate: 1,
    set(v) { Object.assign(boxes, v); return true; }, start() { started++; } };
  ok(H.reset(ctx, 'card') === true && R.phase === 'armed', 'it opens against the plunger');
  R.hits.cart = { x: 300, y: 300 }; R.map = { k: 400 };
  H.pointer('down', 300, 300, null, ctx); H.pointer('move', 240, 300, null, ctx);
  ok(R.phase === 'pulled' && near(R.pull, 0.15), 'pulling it back compresses the plunger');
  H.pointer('up', 240, 300, null, ctx);
  ok(R.phase === 'rollin' && boxes.v === 1.5 && started === 0, 'letting go gives the engine the speed, and the clock has not started');
  for (let i = 0; i < 200 && R.phase === 'rollin'; i++) H.step(0.02, ctx);
  ok(R.phase === 'flying' && started === 1 && R.x === 0, 'it starts as the cart reaches the gate');
  H.reset(ctx, 'replay'); R.hits.chips = [{ id: 'felt', x: 0, y: 0, w: 10, h: 10 }];
  H.pointer('down', 5, 5, null, ctx);
  ok(boxes.a < 0 && solveCart(boxes).verdict === 'ahead', 'felt on the track is one press away, and the ball then lands ahead');
}

console.log('\nAim above the apple');
{
  const base = { u: 30, D: 18, H: 2.4, g: 9.81 };
  const sight = Math.atan2(1, 18) * 180 / Math.PI;
  const r = solveBow({ ...base, theta: sight });
  const T = 18 / (30 * Math.cos(sight * Math.PI / 180));
  ok(r.ok && near(r.T, T) && near(r.drop, 0.5 * 9.81 * T * T) && near(r.sight, sight), 'aimed straight at it from 18 m at 30 m s⁻¹: 0.601 s, and 1.77 m of fall', `${r.T} ${r.drop}`);
  ok(r.verdict === 'under' && r.straight && near(r.miss, -r.drop) && near(r.y, 2.4 - r.drop), 'so it goes into the wall that far under the apple');
  ok([-2, 0, 3, 7.5, 11].every((th) => { const q = solveBow({ ...base, theta: th }); return q.short || near(q.y, q.aimH - q.drop, 1e-9); }), 'however it is aimed, it arrives ½gT² below where it was aimed');
  const find = solveBow(base);
  ok(find.verdict === 'find' && find.hit && near(find.miss, 0, 1e-6) && near(find.needOff, 0.5 * 9.81 * find.needT ** 2), 'the aim that hits is above the apple by the fall at that aim', `${find.need} ${find.needOff}`);
  ok(near(aimFor({ u: 30, D: 18, H: 2.4, h: 1.4, g: 9.81 }), find.need) && solveBow({ ...base, theta: find.need }).verdict === 'hit', 'and given back to the engine as an aim, it hits');
  const second = solveBow({ ...base, r: 0.045, theta: Math.atan2(2.4 + r.drop - 1.4, 18) * 180 / Math.PI });
  ok(second.hit && Math.abs(second.miss) < 0.045, 'aim above by what the first shot fell, and the second is in the apple', `${second.miss}`);
  ok(solveBow({ ...base, theta: 12 }).verdict === 'over' && solveBow({ ...base, theta: 8.4 }).verdict === 'under', 'too much aim goes over, too little still under');
  const short = solveBow({ ...base, theta: -3 });
  ok(short.verdict === 'short' && short.reach < 18 && short.y === 0 && short.miss === null && near(short.f.pos(short.T).y, 0, 1e-6), 'aimed at the ground, it comes down in the grass before the barn', `${short.reach}`);
  ok(near(solveBow({ ...base, theta: 5, g: 1.62 }).drop / solveBow({ ...base, theta: 5 }).drop, 1.62 / 9.81), 'on the Moon the same shot falls a sixth as far');
  ok(near(r.f.fallen(0.3), 0.5 * 9.81 * 0.09) && near(r.f.aimed(0.3).y - r.f.pos(0.3).y, r.f.fallen(0.3)) && near(r.f.tilt(0), sight), 'in flight: below its aim line by ½gt², pointing along its path');
  ok(!solveBow({ D: 18, H: 2 }).ok && !solveBow({ u: 30, H: 2 }).ok && !solveBow({ u: 30, D: 18 }).ok && !solveBow({ ...base, H: 9 }).ok && !solveBow({ ...base, g: 0 }).ok
    && !solveBow({ u: 8, D: 18, H: 2.4 }).ok && !solveBow({ ...base, theta: 40 }).ok && !solveBow({ ...base, theta: 85 }).ok && !solveBow({ ...base, h: 4 }).ok,
    'no speed, distance or apple, an apple above the wall, no gravity, a bow too weak to reach, an aim over the barn or into the sky, and an archer four metres tall are refused');
  // what is printed agrees with itself, by hand
  ok([1.32, 1.51, 1.7, 3.18, 6.4, 8.49].every((th) => { const q = solveBow({ ...base, theta: th }), [a, b] = numbers(q.fall[2].s), [c] = numbers(q.fall[2].r); return near(a - b, c, 1e-9); }), 'the line “aimed at − fallen = arrives at” is true of the numbers printed in it');
  // the ending says what was done, not what it guesses was done
  const lead = (k) => ALL_KITS.bow.ending(solveBow({ ...base, ...k })).body;
  ok(solveBow({ ...base, theta: 3.32 }).straight && /aimed straight at it/.test(lead({ theta: 3.32 })), 'a straight shot with a few pixels of a finger’s wobble is still called straight');
  ok(/below the apple/.test(lead({ theta: 1.5 })) && !/Closer/.test(lead({ theta: 1.5 })) && /not by enough/.test(lead({ theta: 8.4 })) && /Too much/.test(lead({ theta: 12 })), 'aimed below it, above but not enough, and too much are each said as what they were');
  const close = solveBow({ u: 60, D: 5, H: 1.5, theta: Math.atan2(0.1, 5) * 180 / Math.PI });
  ok(close.hit && close.straight && /From this close/.test(ALL_KITS.bow.ending(close).body), 'from close in, fast, the straight shot does hit, and the ending says why');
  // the aim that hits is always one the hand can take
  ok([{ u: 20 }, { H: 5.5 }, { u: 16, D: 12 }, {}].every((k) => { const q = solveBow({ ...base, ...k }); return q.aimMax >= q.H + q.needOff && solveBow({ ...base, ...k, theta: Math.atan2(q.aimMax - q.h, q.D) * 180 / Math.PI }).ok; }), 'a slow arrow’s aim passes over the roof, and the hand may still take it');
  ok(solveBow({ u: 8, D: 18, H: 2.4, theta: 10 }).verdict === 'short' && solveBow({ u: 8, D: 18, H: 2.4, theta: 10 }).need === null, 'a weak bow can still be shot: it falls short, and no aim is offered');
  // the rig
  const R = bowStage.rig, Hd = bowStage.hand;
  const boxes = { ...base }; let started = 0;
  const ctx = { get values() { return { ...boxes }; }, get solved() { return solveBow({ r: 0.045, ...boxes }); }, t: 0, playing: false, rate: 1,
    set(v) { for (const [k, x] of Object.entries(v)) { if (x == null) delete boxes[k]; else boxes[k] = x; } return true; }, start() { started++; } };
  ok(Hd.reset(ctx, 'card') === true && R.phase === 'armed' && near(boxes.theta, sight, 0.006), 'it opens at full draw, pointing straight at the apple');
  Hd.pointer('down', 400, 300, null, ctx);
  ok(R.phase === 'held' && started === 0, 'taking the aim does not shoot');
  Hd.pointer('move', 400, 200, null, ctx);
  ok(near(ctx.solved.aimH, 2.4 + 1.5, 0.01), 'moving up a hundred pixels raises the aim a metre and a half up the wall', `${ctx.solved.aimH}`);
  Hd.pointer('move', 400, -4000, null, ctx);
  ok(ctx.solved.ok && ctx.solved.aimH < ctx.solved.top, 'and it cannot be aimed over the barn');
  Hd.pointer('move', 400, 300 - (r.drop / 0.015), null, ctx); Hd.pointer('up', 400, 180, null, ctx);
  ok(R.phase === 'flying' && started === 1 && ctx.solved.verdict === 'hit', 'letting go shoots; aimed above by the first fall, it hits');
  Hd.reset(ctx, 'replay');
  ok(R.phase === 'armed' && ctx.solved.verdict === 'hit', 'the next shot starts from the last aim');
  delete boxes.theta; Hd.reset(ctx, 'card'); Hd.pointer('down', 10, 10, null, ctx); Hd.pointer('up', 10, 10, null, ctx);
  ok(R.phase === 'flying' && started === 2 && ctx.solved.verdict === 'under' && ctx.solved.straight, 'a press with no move shoots straight at it, and goes under');
  ctx.t = ctx.solved.f.tMax; Hd.step(0.02, ctx);
  R.hits.archer = { x0: 0, x1: 100, y0: 200, y1: 400 };
  ok(R.phase === 'done' && Hd.pointer('down', 500, 300, null, ctx) === false, 'after the shot the yard is not the rig’s: a press on it is left to the stage');
  { const slow = { u: 20, D: 18, H: 2.4, g: 9.81 }; let go = 0;
    const c2 = { get values() { return { ...slow }; }, get solved() { return solveBow(slow); }, t: 0, playing: false, rate: 1, set(v) { Object.assign(slow, v); return true; }, start() { go++; } };
    Hd.reset(c2, 'card'); Hd.pointer('down', 400, 300, null, c2);
    const want = solveBow({ u: 20, D: 18, H: 2.4 }).needOff;
    Hd.pointer('move', 400, 300 - want / 0.015, null, c2); Hd.pointer('up', 400, 0, null, c2);
    ok(go === 1 && solveBow(slow).verdict === 'hit' && solveBow(slow).aimH > 6.5, 'at 20 m s⁻¹ the hand can aim over the roof, 4.3 m above the apple, and hit'); }
  R.phase = 'done';
  Hd.pointer('down', 50, 300, null, ctx); Hd.pointer('up', 50, 300, null, ctx);
  ok(R.phase === 'armed' && started === 2, 'taking hold of the archer takes the aim again, and a press that does not move shoots nothing');
  delete boxes.theta; Hd.reset(ctx, 'launch');
  ok(R.phase === 'auto' && ctx.solved.verdict === 'find', 'from the values screen with no aim, the engine’s own');
  for (let i = 0; i < 100 && R.phase === 'auto'; i++) Hd.step(0.02, ctx);
  ok(R.phase === 'flying' && started === 3, 'and it lets go by itself');
}

console.log('\nThe human cannonball');
{
  const base = { u: 20, theta: 40, g: 9.81 };
  const vx = 20 * Math.cos(40 * Math.PI / 180), vy = 20 * Math.sin(40 * Math.PI / 180);
  const r = solveCannonball(base);
  ok(r.ok && near(4 + vy * r.Tn - 0.5 * 9.81 * r.Tn ** 2, 3, 1e-6) && near(r.xn, vx * r.Tn) && r.Tn > vy / 9.81, 'from 4 m up at 40°: back down to the net’s 3 m after 2.697 s, 41.3 m out', `${r.Tn} ${r.xn}`);
  ok(near(r.top, 4 + vy * vy / 19.62) && near(r.tTop, vy / 9.81), 'the top of the flight, 12.4 m up');
  ok(near(r.aB, 400 / 12) && near(r.tB, 0.6) && near(r.gs, 400 / 12 / 9.81), 'in a 6 m barrel: 33.3 m s⁻², 3.4 g, for 0.6 s');
  ok(r.verdict === 'find' && near(r.dist, r.xn) && r.caught, 'with no place given, the net goes where the flight comes down');
  const edge = solveCannonball({ ...base, d: r.xn + 4 }), far = solveCannonball({ ...base, d: r.xn + 4.2 }), nearNet = solveCannonball({ ...base, d: r.xn - 4.2 });
  ok(edge.verdict === 'net' && near(edge.miss, -4) && far.verdict === 'short' && near(far.outside, 0.2) && nearNet.verdict === 'long' && near(nearNet.outside, 0.2), 'half the net’s length either way is caught; a little more is not');
  ok(near(far.T, far.Tg) && near(far.f.pos(far.T).y, 0, 1e-6) && near(far.land, vx * far.Tg) && near(4 + vy * far.Tg - 0.5 * 9.81 * far.Tg ** 2, 0, 1e-6), 'uncaught, the same flight carries on to the ground');
  ok(near(edge.T, edge.Tn) && near(edge.f.pos(edge.T).y, 3, 1e-6) && edge.f.pos(edge.T + 1).y === 3, 'caught, it stops at the net’s height and stays there');
  ok(near(solveCannonball({ ...base, n: 4 }).xn, 2 * vx * vy / 9.81), 'a net level with the muzzle stands at the level range, u² sin 2θ over g');
  ok(solveCannonball({ ...base, g: 1.62 }).xn > 5 * r.xn && near(solveCannonball({ ...base, L: 3 }).aB, 2 * r.aB), 'weaker gravity carries it further; half the barrel is twice the acceleration');
  ok(!solveCannonball({ theta: 40 }).ok && !solveCannonball({ u: 20 }).ok && !solveCannonball({ u: 20, theta: 0 }).ok && !solveCannonball({ u: 20, theta: 90 }).ok
    && !solveCannonball({ u: 20, theta: 15, h: 2, n: 3 }).ok && !solveCannonball({ ...base, d: 0 }).ok && !solveCannonball({ ...base, d: 2 }).ok && !solveCannonball({ ...base, g: 0 }).ok
    && !solveCannonball({ u: 20, theta: 60, h: 4 }).ok, 'no speed, no angle, a barrel flat or straight up, a net above the muzzle, a net at the cannon or on it, no gravity and a barrel through the ground are refused');
  ok([45, 60, 70, 85].every((th) => { const q = solveCannonball({ u: 20, theta: th }); return q.ok && q.h >= 6 * Math.sin(th * Math.PI / 180); }) && r.h === 4, 'left blank, the muzzle is 4 m up, or as much higher as the barrel needs');
  const hair = solveCannonball({ ...base, d: 37.3 });
  ok(hair.verdict === 'long' && hair.outside === 0.01 && ALL_KITS.cannonball.ending(hair).title === '0.01 m beyond the net.', 'a centimetre outside the net is a miss, and is printed as a centimetre, not as nothing');
  ok((() => { const [a, b] = numbers(hair.lands[0].s), [c] = numbers(hair.lands[0].r); return near(a - b, c, 1e-9) && c > 4; })(), 'and the line that decides it is true of the numbers printed in it');
  ok((() => { const rows = r.flight, [h0, s0] = numbers(rows[3].s), [top] = numbers(rows[3].r); return near(numbers(rows[2].r)[0], s0) && h0 === 4 && near(h0 + s0, top, 0.051); })(), 'the top of the flight is the rise from v² = u² + 2as, then the muzzle’s height added on');
  ok([{}, { u: 8 }, { theta: 70 }, { u: 12 }, { u: 30 }, { theta: 45 }].every((k) => { const q = solveCannonball({ ...base, ...k }); return !solveCannonball({ ...base, ...k, d: q.guess }).caught && solveCannonball({ ...base, ...k, d: q.stand[1] }).verdict === 'short' && solveCannonball({ ...base, ...k, d: q.stand[1] }).outside > 1; }),
    'whatever the cannon, the net opens somewhere that is not a catch, and can be dragged far enough to be too far');
  // the rig
  const R = cannonStage.rig, Hd = cannonStage.hand;
  const boxes = { ...base }; let started = 0;
  const ctx = { get values() { return { ...boxes }; }, get solved() { return solveCannonball(boxes); }, t: 0, playing: false, rate: 1,
    set(v) { for (const [k, x] of Object.entries(v)) { if (x == null) delete boxes[k]; else boxes[k] = x; } return true; }, start() { started++; } };
  ok(Hd.reset(ctx, 'card') === true && R.phase === 'armed' && boxes.d > 0 && ctx.solved.verdict === 'long', `it opens with the net somewhere a guess might put it, and that is wrong (${boxes.d} m)`);
  const k = 20, X = (x) => 100 + x * k;
  R.map = { k, ox: 100, X };
  const hit = () => { const f = ctx.solved.f; R.hits.net = { x0: X(f.dist - f.half), x1: X(f.dist + f.half), y0: 300, y1: 400 }; R.hits.cannon = { x0: 0, x1: 110, y0: 250, y1: 420 }; };
  hit(); Hd.pointer('down', X(boxes.d) + 10, 350, null, ctx);
  ok(R.phase === 'dragging' && started === 0, 'taking hold of the net does not fire');
  Hd.pointer('move', X(boxes.d) + 10 + 5 * k, 350, null, ctx);
  ok(near(boxes.d, 31), 'dragging it moves it: a hundred pixels at this scale is five metres', `${boxes.d}`);
  Hd.pointer('move', 99999, 350, null, ctx);
  ok(boxes.d === ctx.solved.f.stand[1] && ctx.solved.verdict === 'short', 'as far as it will go is too far: the other way to miss');
  Hd.pointer('move', X(41.3) + 10, 350, null, ctx); Hd.pointer('up', X(41.3) + 10, 350, null, ctx);
  ok(R.phase === 'armed' && near(boxes.d, 41.3) && ctx.solved.verdict === 'net', 'put where the flight comes down, it is a catch');
  hit(); Hd.pointer('down', 50, 300, null, ctx);
  ok(R.phase === 'flying' && started === 1, 'a press on the cannon fires it');
  ctx.t = ctx.solved.f.tMax; Hd.step(0.02, ctx);
  ok(R.phase === 'done', 'and the flight ends');
  hit(); Hd.pointer('down', 50, 300, null, ctx);
  ok(R.phase === 'armed' && started === 1, 'after a shot a press on the cannon loads it again, and does not fire');
  R.phase = 'done'; hit(); Hd.pointer('down', X(boxes.d), 350, null, ctx);
  ok(R.phase === 'dragging', 'after a shot the net can be taken hold of again');
  Hd.pointer('up', X(boxes.d), 350, null, ctx); Hd.press(ctx);
  ok(R.phase === 'flying' && started === 2, 'and Space fires as well');
  delete boxes.d; Hd.reset(ctx, 'launch');
  ok(R.phase === 'auto' && ctx.solved.verdict === 'find', 'from the values screen with no place given, the engine’s own');
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
