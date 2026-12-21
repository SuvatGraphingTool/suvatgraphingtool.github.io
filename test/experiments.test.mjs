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

let pass = 0, fail = 0;
const ok = (c, label, more = '') => (c ? (pass++, console.log(`  ok   ${label}`)) : (fail++, console.log(`  FAIL ${label}${more ? `\n         ${more}` : ''}`)));
const near = (a, b, tol = 1e-3) => Math.abs(a - b) <= tol;
const ROOT = path.resolve(import.meta.dirname, '..');

console.log('\nThe list');
{
  ok(EXPERIMENTS.length === 5, `five built since the first two (${EXPERIMENTS.length})`);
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

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
