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
import { solveAirdrop } from '../js/core/airdrop.js';
import { solveMoondrop } from '../js/core/moondrop.js';
import { solveCart } from '../js/core/cart.js';
import * as dropStage from '../js/render/airdrop.js';
import * as moonStage from '../js/render/moondrop.js';
import * as cartStage from '../js/render/cart.js';
import { solveBow, aimFor } from '../js/core/bow.js';
import { solveCannonball } from '../js/core/cannonball.js';
import * as bowStage from '../js/render/bow.js';
import * as cannonStage from '../js/render/cannonball.js';
import { LAB_SOLVERS as LS } from '../js/core/labs.js';
import { LABS } from '../js/labs.js';
import * as labStage from '../js/render/lab.js';
import { KITS as ALL_KITS } from '../js/kits/index.js';
/** The numbers in a typeset line, in order. */
const numbers = (html) => (String(html).replace(/<[^>]+>/g, ' ').replace(/−/g, '-').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);

let pass = 0, fail = 0;
const ok = (c, label, more = '') => (c ? (pass++, console.log(`  ok   ${label}`)) : (fail++, console.log(`  FAIL ${label}${more ? `\n         ${more}` : ''}`)));
const near = (a, b, tol = 1e-3) => Math.abs(a - b) <= tol;
const ROOT = path.resolve(import.meta.dirname, '..');

console.log('\nThe list');
{
  ok(EXPERIMENTS.length >= 5, `built since the first two: ${EXPERIMENTS.length}`);
  ok(new Set(EXPERIMENTS.map((e) => e.id)).size === EXPERIMENTS.length, 'every id is its own');
  ok(EXPERIMENTS.every((e) => !SCENARIOS.some((s) => s.id === e.id) && !LIBRARY.some((s) => s.id === e.id)), 'none is one of the twelve, and none is in the library');
  ok(SCENARIOS.length === 12, 'the twelve are still twelve');
  ok(EXPERIMENTS.every((e) => byId(e.id) === e), 'each is found by the same door as every scenario');
  for (const e of EXPERIMENTS) {
    const K = KITS[e.kit];
    ok(!!K && !!K.hand, `${e.id}: a kit with a hand (${e.kit})`);
    ok(e.hands === true && !!e.you && !!e.claim && !!e.place && e.you.split(' ').length <= 4, `${e.id}: says what the student does, in a few words (“${e.you}”)`);
    ok(/^<svg[^>]*viewBox="0 0 320 180"/.test(cover(e.cover)) && cover(e.cover) !== cover('none-such'), `${e.id}: has a cover of its own`);
    const r = K.solve(K.read(e.example));
    ok(r.ok && r.f.tMax > 0 && isFinite(r.f.tMax), `${e.id}: its own numbers give a motion (${r.f?.tMax?.toFixed(3)} s)`);
    ok(['reset', 'pointer', 'press', 'step', 'look'].every((m) => typeof K.hand[m] === 'function'), `${e.id}: the hand can be set, pressed, stepped and looked past`);
    ok(e.ending?.why?.length >= 3 && !!e.ending.caveat && !!e.ending.realTitle, `${e.id}: says where it stops being the real thing`);
    ok(OWN_PATH.has(e.id), `${e.id}: draws what its own motion leaves`);
    ok(K.hides?.bounce === true, `${e.id}: offers no bounce`);
    const rc = K.recap(r);
    ok(rc.beats.length >= 3 && rc.beats[0].t === 0 && near(rc.beats.at(-1).t, r.f.tMax) && rc.beats.every((b, i) => !i || b.t >= rc.beats[i - 1].t) && rc.beats.every((b) => b.h && b.say && b.row.length === rc.cols.length),
      `${e.id}: is gone over again in beats, from the start to the end, each with its row (${rc.beats.length})`);
  }
  for (const id of ['monkey', 'bullet']) ok(!!byId(id).you && !!byId(id).claim && cover(id).includes('<svg'), `${id}: the first two have a cover and say what the student does`);
  for (const e of [byId('monkey'), byId('bullet'), ...EXPERIMENTS]) ok(e.claim.split(/\s+/).length <= 9 && /\.$/.test(e.claim), `${e.id}: its punchline is short (“${e.claim}”)`);
  const plan = fs.readFileSync(path.join(ROOT, 'design/experiments.md'), 'utf8');
  for (const e of EXPERIMENTS) ok(plan.includes(e.name.replace('’', '’')) || plan.includes(e.name.split(' ').slice(-1)[0]), `${e.id}: is in the plan`);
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

console.log('\nThe twenty on one engine (js/core/labs.js)');
{
  const g = 9.81, last = (r) => r.f.vals(r.f.tMax);
  ok(LABS.length === 20 && LABS.every((x) => typeof LS[x.lab] === 'function'), 'twenty, each with its solver');
  ok([0, 6, 12].every((v) => { const r = LS.ship({ v }); return near(last(r)[0], last(r)[1]) && near(r.f.tMax, Math.sqrt(24 / g)); }), 'the mast: ball and ship go the same distance, at any speed, in the time of a 12 m fall');
  ok(near(last(LS.backfire({ v: 20, w: 20 }))[0], 0) && LS.backfire({ w: 10 }).verdict === 'forwards' && LS.backfire({ w: 30 }).verdict === 'backwards', 'fired back at the truck’s speed it has no speed across; slower it goes on, faster it goes back');
  ok(near(last(LS.upback({ u: 10 }))[1], -10) && near(LS.upback({ u: 10 }).f.H, 100 / (2 * g)), 'thrown up at 10 m s⁻¹: back at −10, having risen u²/2g');
  ok([15, 30, 40].every((a) => { const r = LS.twoangles({ a }); return near(last(r)[0], last(r)[1]) && near(r.f.R, 400 * Math.sin(2 * a * Math.PI / 180) / g); }), 'θ and 90° − θ land together, at u² sin 2θ / g');
  ok([15, 30, 60, 75].every((th) => LS.bestangle({ theta: th }).f.R < LS.bestangle({ theta: 45 }).f.R) && near(LS.bestangle({ theta: 45 }).f.R, 400 / g) && near(LS.bestangle({ theta: 30 }).f.R, LS.bestangle({ theta: 60 }).f.R), '45° is the farthest, u²/g');
  ok((() => { const v = last(LS.cliff({})); return near(v[0], v[1]) && near(v[1], v[2]) && near(v[0], Math.sqrt(144 + 2 * g * 20)); })(), 'off the cliff: three landing speeds, all √(u² + 2gh)');
  ok(near(LS.stopping({ v: 15 }).f.d2 / LS.stopping({ v: 15 }).f.d1, 4) && near(LS.stopping({ v: 15, a: 7 }).f.d1, 225 / 14), 'twice the speed stops in four times the distance, v²/2a');
  ok([15, 25, 35].every((v) => near(last(LS.chase({ v }))[2], 2 * v) && near(last(LS.chase({ v }))[0], last(LS.chase({ v }))[1])), 'the chase: level, and at twice the speeder’s speed');
  ok(!LS.bus({ v: 6 }).f.caught && near(LS.bus({ v: 6 }).f.gap, 2) && LS.bus({ v: 7 }).f.caught && near(last(LS.bus({ v: 7 }))[2], 0, 1e-6) && LS.bus({ v: Math.sqrt(40) + 1e-9 }).f.caught, 'the bus: caught only if v² ≥ 2ad; at 6 m s⁻¹ it is 2 m short');
  ok([1, 2, 3].every((R) => { const r = LS.chords({ R }); return near(r.f.tMax, 2 * Math.sqrt(R / g)) && r.f.bodies.every((b) => near(b.gone(r.f.tMax), b.len) && near(Math.hypot(b.pos(r.f.tMax).x, b.pos(r.f.tMax).y - R), R)); }), 'the chords: every bead is on the rim at 2√(R/g)');
  ok((() => { const r = LS.ramps({ h: 2 }), v = last(r); return near(v[0], v[1]) && near(v[0], Math.sqrt(4 * g)) && r.f.bodies.every((b) => near(b.pos(b.tEnd).y, 0, 1e-9)) && r.f.bodies[0].tEnd < r.f.bodies[1].tEnd; })(), 'the slopes: the steep one first, both at √(2gh), both at the ground');
  ok(near(LS.twice({ u: 6 }).f.H2 / LS.twice({ u: 6 }).f.H1, 4) && near(LS.twice({ u: 6 }).f.tMax, 24 / g), 'twice the speed up: four times the height, twice the time');
  ok((() => { const r = LS.odd({}), d = (i) => r.f.bodies[0].gone(i) - r.f.bodies[0].gone(i - 1); return near(d(2) / d(1), 3) && near(d(3) / d(1), 5) && near(d(4) / d(1), 7); })(), 'each second’s fall in the ratio 1 : 3 : 5 : 7');
  ok(near(LS.moonjump({ u: 3 }).f.HM / LS.moonjump({ u: 3 }).f.HE, 9.81 / 1.62) && near(LS.moonjump({ u: 3 }).f.HE, 9 / (2 * g)), 'the Moon jump: higher by the ratio of the two g’s');
  ok(near(LS.atwood({ m1: 1.1, m2: 1 }).f.a, 0.1 * g / 2.1) && near(LS.atwood({ m1: 3, m2: 1 }).f.a, g / 2) && !LS.atwood({ m1: 1, m2: 1 }).ok, 'the pulley: a = (m₁ − m₂)g / (m₁ + m₂), and equal masses do not move');
  ok((() => { const r = LS.tablespeed({ v: 2, h: 1 }), v = last(r); return near(v[1], 2 * v[0]) && near(r.f.tMax, Math.sqrt(2 / g)) && near(v[2], 0, 1e-9); })(), 'off the table: the same time, twice as far');
  ok((() => { const r = LS.gap({ tau: 1, h: 60 }), s = (t) => r.f.vals(t)[2]; return near(s(3) - s(2), g) && near(s(2), g * 2 - g / 2); })(), 'a second apart: the gap grows by gτ every second');
  ok(LS.after({ w: 8 }).verdict === 'never' && LS.after({ w: 12 }).verdict === 'caught' && near(last(LS.after({ w: 12 }))[2], 0, 1e-6) && LS.after({ w: 10.5, h: 20 }).verdict === 'ground', 'thrown after it: never if slower than gτ, caught if faster, unless the ground comes first');
  ok(LS.stunt({ v: 18 }).f.clear && !LS.stunt({ v: 15 }).f.clear && near(LS.stunt({ v: 18, m: 60 }).f.R, LS.stunt({ v: 18, m: 150 }).f.R) && near(LS.stunt({ v: 18 }).f.R, 324 * Math.sin(40 * Math.PI / 180) / g), 'the gap jump: range v² sin 2θ / g, the same for any mass');
  ok(near(LS.ice({ v: 15 }).f.di / LS.ice({ v: 15 }).f.dr, 7) && near(LS.ice({ v: 15 }).f.dr, 225 / (1.4 * g)), 'on ice: seven times the distance, v²/2μg');
  ok(['ship', 'backfire', 'upback', 'twoangles', 'cliff', 'chords', 'ramps', 'odd', 'atwood', 'gap', 'stunt', 'ice'].every((id) => !LS[id]({ g: 0 }).ok), 'where gravity does the work, no gravity is refused');
  // the rig, which all twenty share
  const R = labStage.rig, H = labStage.hand; let started = 0; const boxes = { v: 6, h: 12 };
  const ctx = { get values() { return { ...boxes }; }, get solved() { return LS.ship(boxes); }, t: 0, playing: false, rate: 1, set(v) { Object.assign(boxes, v); return true; }, start() { started++; } };
  ok(H.reset(ctx, 'card') && R.phase === 'armed', 'it opens set and waiting');
  R.hits.chips = [{ x: 0, y: 0, w: 20, h: 20, key: 'v', v: 12 }];
  H.pointer('down', 5, 5, null, ctx);
  ok(boxes.v === 12 && R.phase === 'armed' && started === 0, 'a chip changes the number, and does not start it');
  H.pointer('down', 300, 300, null, ctx);
  ok(R.phase === 'running' && started === 1, 'a press anywhere else starts it');
  ctx.t = ctx.solved.f.tMax; H.step(0.02, ctx);
  ok(R.phase === 'done' && H.pointer('down', 300, 300, null, ctx) === false, 'when it is over the stage is the page’s again');
  H.pointer('down', 5, 5, null, ctx);
  ok(R.phase === 'armed', 'and a chip sets it up for another go');
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
