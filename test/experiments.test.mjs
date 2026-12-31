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
import { solveMoondrop } from '../js/core/moondrop.js';
import { solveCart } from '../js/core/cart.js';
import * as moonStage from '../js/render/moondrop.js';
import * as cartStage from '../js/render/cart.js';
import { solveBow, aimFor } from '../js/core/bow.js';
import * as bowStage from '../js/render/bow.js';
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
    ok(e.hands === true && !!e.you && !!e.claim && !!e.place && e.you.split(' ').length <= (e.kit.startsWith('wonder-') ? 9 : 4), `${e.id}: says what the student does, in a few words (“${e.you}”)`);
    ok(/^<svg[^>]*viewBox="0 0 320 180"/.test(cover(e.cover)) && cover(e.cover) !== cover('none-such'), `${e.id}: has a cover of its own`);
    const r = K.solve(K.read(e.example));
    ok(r.ok && r.f.tMax > 0 && isFinite(r.f.tMax), `${e.id}: its own numbers give a motion (${r.f?.tMax?.toFixed(3)} s)`);
    ok(['reset', 'pointer', 'press', 'step', 'look'].every((m) => typeof K.hand[m] === 'function'), `${e.id}: the hand can be set, pressed, stepped and looked past`);
    ok(e.ending?.why?.length >= 3 && !!e.ending.caveat && !!e.ending.realTitle, `${e.id}: says where it stops being the real thing`);
    ok(OWN_PATH.has(e.id), `${e.id}: draws what its own motion leaves`);
    ok(K.hides?.bounce === true, `${e.id}: offers no bounce`);
    const rc = K.recap(r);
    if (e.id !== 'arms-in') ok(rc.beats.length >= 3 && (e.kit.startsWith('wonder-') || rc.beats[0].t === 0) && near(rc.beats.at(-1).t, r.f.tMax) && rc.beats.every((b, i) => !i || b.t >= rc.beats[i - 1].t) && rc.beats.every((b) => b.h && b.say && (e.kit.startsWith('wonder-') ? /class="eql"/.test(b.eq || '') || b === rc.beats.at(-1) : b.row.length === rc.cols.length)) && (!e.kit.startsWith('wonder-') || !!rc.because),
      `${e.id}: is gone over again in beats, from the start to the end, each with its row (${rc.beats.length})`);
  }
  for (const id of ['monkey', 'bullet']) ok(!!byId(id).you && !!byId(id).claim && cover(id).includes('<svg'), `${id}: the first two have a cover and say what the student does`);
  for (const e of [byId('monkey'), byId('bullet'), ...EXPERIMENTS]) ok(e.claim.split(/\s+/).length <= 9 && /\.$/.test(e.claim), `${e.id}: its punchline is short (“${e.claim}”)`);
  const plan = fs.readFileSync(path.join(ROOT, 'design/experiments.md'), 'utf8');
  for (const e of EXPERIMENTS) ok(plan.includes(e.name.replace('’', '’')) || plan.includes(e.name.split(' ').slice(-1)[0]), `${e.id}: is in the plan`);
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


console.log('\nThe twenty on one engine (js/core/labs.js)');
{
  const g = 9.81, last = (r) => r.f.vals(r.f.tMax);
  ok(LABS.length === 12 && LABS.every((x) => typeof LS[x.lab] === 'function'), 'twelve, each with its solver');
  ok([0, 6, 12].every((v) => { const r = LS.ship({ v }); return near(last(r)[0], last(r)[1]) && near(r.f.tMax, Math.sqrt(24 / g)); }), 'the mast: ball and ship go the same distance, at any speed, in the time of a 12 m fall');
  ok(near(last(LS.backfire({ v: 20, w: 20 }))[0], 0) && LS.backfire({ w: 10 }).verdict === 'forwards' && LS.backfire({ w: 30 }).verdict === 'backwards', 'fired back at the truck’s speed it has no speed across; slower it goes on, faster it goes back');
  ok([15, 30, 40].every((a) => { const r = LS.twoangles({ a }); return near(last(r)[0], last(r)[1]) && near(r.f.R, 400 * Math.sin(2 * a * Math.PI / 180) / g); }), 'θ and 90° − θ land together, at u² sin 2θ / g');
  ok([15, 30, 60, 75].every((th) => LS.bestangle({ theta: th }).f.R < LS.bestangle({ theta: 45 }).f.R) && near(LS.bestangle({ theta: 45 }).f.R, 400 / g) && near(LS.bestangle({ theta: 30 }).f.R, LS.bestangle({ theta: 60 }).f.R), '45° is the farthest, u²/g');
  ok((() => { const v = last(LS.cliff({})); return near(v[0], v[1]) && near(v[1], v[2]) && near(v[0], Math.sqrt(144 + 2 * g * 20)); })(), 'off the cliff: three landing speeds, all √(u² + 2gh)');
  ok(near(LS.stopping({ v: 15 }).f.d2 / LS.stopping({ v: 15 }).f.d1, 4) && near(LS.stopping({ v: 15, a: 7 }).f.d1, 225 / 14), 'twice the speed stops in four times the distance, v²/2a');
  ok([1, 2, 3].every((R) => { const r = LS.chords({ R }); return near(r.f.tMax, 2 * Math.sqrt(R / g)) && r.f.bodies.every((b) => near(b.gone(r.f.tMax), b.len) && near(Math.hypot(b.pos(r.f.tMax).x, b.pos(r.f.tMax).y - R), R)); }), 'the chords: every bead is on the rim at 2√(R/g)');
  ok(near(LS.twice({ u: 6 }).f.H2 / LS.twice({ u: 6 }).f.H1, 4) && near(LS.twice({ u: 6 }).f.tMax, 24 / g), 'twice the speed up: four times the height, twice the time');
  ok((() => { const r = LS.odd({}), d = (i) => r.f.bodies[0].gone(i) - r.f.bodies[0].gone(i - 1); return near(d(2) / d(1), 3) && near(d(3) / d(1), 5) && near(d(4) / d(1), 7); })(), 'each second’s fall in the ratio 1 : 3 : 5 : 7');
  ok(near(LS.moonjump({ u: 3 }).f.HM / LS.moonjump({ u: 3 }).f.HE, 9.81 / 1.62) && near(LS.moonjump({ u: 3 }).f.HE, 9 / (2 * g)), 'the Moon jump: higher by the ratio of the two g’s');
  ok(near(LS.atwood({ m1: 1.1, m2: 1 }).f.a, 0.1 * g / 2.1) && near(LS.atwood({ m1: 3, m2: 1 }).f.a, g / 2) && !LS.atwood({ m1: 1, m2: 1 }).ok, 'the pulley: a = (m₁ − m₂)g / (m₁ + m₂), and equal masses do not move');
  ok(near(LS.ice({ v: 15 }).f.di / LS.ice({ v: 15 }).f.dr, 7) && near(LS.ice({ v: 15 }).f.dr, 225 / (1.4 * g)), 'on ice: seven times the distance, v²/2μg');
  ok(['ship', 'backfire', 'twoangles', 'cliff', 'chords', 'odd', 'atwood', 'ice'].every((id) => !LS[id]({ g: 0 }).ok), 'where gravity does the work, no gravity is refused');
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

console.log('\nBeyond SUVAT (js/core/wonders.js)');
{
  const { WONDER_SOLVERS: W } = await import('../js/core/wonders.js'), { WONDERS } = await import('../js/wonders.js'), { VIEW } = await import('../js/render/wonder2d/index.js'), g = 9.81;
  ok(WONDERS.every((x) => typeof W[x.wonder] === 'function' && VIEW[x.wonder]?.over && VIEW[x.wonder]?.flat && VIEW[x.wonder]?.box), 'each has its solver, its flat view and what is said over it');
  ok(WONDERS.every((x) => W[x.wonder](x.example).ok && x.claim.split(' ').length <= 9 && x.you && x.why.length >= 3), 'each runs on its own numbers, and says its surprise in nine words or fewer');
  ok(WONDERS.every((x) => { const f = W[x.wonder](x.example).f; return [0, 0.31, 0.77, 1].every((u) => f.vals(u * f.tMax).every(isFinite) && isFinite(f.pos(u * f.tMax).x) && isFinite(f.vel(u * f.tMax).y)) && f.beats.length >= 3 && f.beats.every((b) => b.t >= 0 && b.t <= f.tMax + 1e-9); }), 'every number is a number, all the way through');
  // the ball and the nose: energy is kept, and it comes back to where it was let go from, or past it at the speed of the push
  const a = W.nose({ g }).f, b = W.nose({ g, push: 2 }).f, sum = (f, t) => f.vals(t)[0] + f.vals(t)[1];
  ok([0.1, 0.35, 0.6, 0.9].every((u) => near(sum(a, u * a.tMax), a.all, 1e-3) && near(sum(b, u * b.tMax), b.all, 1e-3)), 'the ball: height and motion always add to the same energy');
  ok(near(a.pos(a.tMax).x, a.pos(0).x, 1e-4) && near(a.speed?.(a.tMax) ?? Math.hypot(a.vel(a.tMax).x, a.vel(a.tMax).y), 0, 1e-3), 'let go, it stops where it started');
  ok(near(Math.hypot(b.vel(b.tNose).x, b.vel(b.tNose).y), 2, 1e-3) && near(b.pos(b.tNose).y, b.pos(0).y, 1e-3) && near(b.hTop - b.h0, 4 / (2 * g), 1e-9), 'pushed at 2, it is back at the nose doing 2, and goes u²/2g higher');
  const small = W.nose({ g, th: 5 }).f; ok(Math.abs(small.tMax / (2 * Math.PI * Math.sqrt(small.L / g)) - 1) < 1e-3, 'a small swing takes 2π√(L/g)');
  // arms in
  const s = W.spin({}).f; ok([0, 0.2, 0.5, 0.9].every((u) => { const v = s.vals(u * s.tMax); return near(v[0] * v[1], v[2], 1e-9); }) && s.times > 2, 'arms in: spread × spin is the same at every moment, and the spin goes up');
  ok(near((s.turn(4.001) - s.turn(3.999)) / 0.002, s.w(s.r(4)), 1e-3), 'and the angle turned through is what the spin adds up to');
  // the little ball on the big one: momentum through the knock, restitution, and higher than it fell; alone, lower
  const st = W.stack({ g }).f, lone = W.stack({ g, both: 0 }).f, M_ = 0.62, m_ = 0.045;
  ok(near(M_ * st.u1 - m_ * st.v, M_ * st.bigUp + m_ * st.up, 1e-9) && near(st.up - st.bigUp, 0.9 * (st.u1 + st.v), 1e-9), 'the two balls: momentum is kept in the knock, and they part at e times the speed they met');
  ok(M_ * st.bigUp ** 2 + m_ * st.up ** 2 < M_ * st.u1 ** 2 + m_ * st.v ** 2 && st.times > 4 && lone.times < 1 && !st.bangs && W.stack({ g, h: 1.4 }).f.bangs, 'and no energy is made: five times as high with the big ball, lower without it, the roof from 1.4 m');
  // the egg: the same area under the force either way; the bucket: it stays in when rω² beats g
  const soft = W.egg({ g, into: 0 }).f, hard = W.egg({ g, into: 1 }).f, F = (f) => Math.max(...Array.from({ length: 4000 }, (_, i) => f.vals((i / 4000) * f.tMax)[1])); ok(Math.max(F(soft), F(hard)) > 50 * Math.min(F(soft), F(hard)), 'the egg: the wall pushes at least fifty times harder than the sheet');
  // the car and the plank: the balance point stays where it is, and the momenta cancel
  ok([65 / 2, 65, 390].every((m) => { const f = W.walk({ m }).f; return [0.2, 0.5, 0.9].every((u) => near(65 * f.you(u * f.tMax) + m * f.car(u * f.tMax), 0, 1e-9)); }), 'the car and the plank: mass times distance is the same both ways, all the way');
  ok(WONDERS.filter((x) => x.wonder !== 'spin').every((x) => { const f = W[x.wonder](x.example).f; return !!f.cord !== !!f.control?.letGo && (!f.cord || typeof VIEW[x.wonder].cord === 'function'); }), 'each is started by the student: a string to pull, or the thing itself to pull back and let go');
  ok(WONDERS.filter((x) => VIEW[x.wonder].cord).every((x) => { const f = W[x.wonder](x.example).f, a = VIEW[x.wonder].cord(f, 0, 0, true), b = VIEW[x.wonder].cord(f, 1, 0, true), e = (c) => c.pts.at(-1); return near(Math.hypot(...e(b).map((v, i) => v - e(a)[i])), a.travel, 0.08) && e(b).reduce((q, v, i) => q + (v - e(a)[i]) * a.dir[i], 0) > 0; }), 'and pulled right out, a string has moved the way it is drawn, as far as it says');
  // which string: a slow pull takes the top one, a yank the bottom one, and nothing goes before its 80 N
  const slow = W.snap({ g, m: 5, v: 0.2 }).f, yank = W.snap({ g, m: 5, v: 3 }).f, most = (f) => { let a = 0, b = 0; for (let i = 0; i <= 4000; i++) { const t = (i / 4000) * f.tA; a = Math.max(a, f.top(t)); b = Math.max(b, f.bottom(t)); } return [a, b]; };
  ok(slow.topGoes && !yank.topGoes && W.snap({ g, m: 2, v: 0.2 }).f.topGoes && !W.snap({ g, m: 2, v: 3 }).f.topGoes, 'the strings: pulled slowly the top one goes, yanked the bottom one, light ball or heavy');
  { const [a, b] = most(slow), [c, d] = most(yank); ok(near(a, 80, 1) && b < 45 && near(d, 80, 1.5) && c < 70, 'and the one that goes is the one that reached 80 N, the other nowhere near it'); }
  // the leak: ρ(g − a)h at a hole, so √(2(g − a)h) out of it; nothing at all in free fall, the same as ever at a steady speed
  const free = W.leak({ g, a: g }).f, half = W.leak({ g, a: g / 2 }).f, calm = W.leak({ g, a: 0 }).f, mid = (f) => f.speeds(f.wait + (f.tA - f.wait || f.tMax - f.wait) * 0.6);
  ok(near(free.speeds(0)[2], Math.sqrt(2 * g * 0.42), 1e-6) && mid(free).every((v) => v < 1e-6), 'the leak: √(2gh) while it hangs, and nothing the moment it falls');
  ok(near(half.speeds(half.wait + 0.4)[2] / half.speeds(0)[2], Math.SQRT1_2, 1e-3) && near(calm.speeds(calm.tMax - 0.05)[2], calm.speeds(0)[2], 1e-3), 'at half g it is weaker by √2, and lowered steadily it leaks as before');
  // the two roads: longer, yet first, and level in speed at the line; over a hill, last
  const dip = W.roads({ g, d: 0.5 }).f, hill = W.roads({ g, d: -0.1 }).f, far = (A) => A.reduce((s, p) => s + p.s, 0), last = (A) => A[A.length - 1].v;
  ok(far(dip.B) > far(dip.A) && dip.TB < dip.TA && far(hill.B) > far(hill.A) && hill.TB > hill.TA, 'the roads: the longer one wins through a dip, and loses over a hill');
  ok([dip, hill].every((f) => near(last(f.A), last(f.B), 1e-6) && near(last(f.A), Math.sqrt(2 * g * 0.16), 0.02)) && dip.vals(0).every((v) => v === 0), 'and both cross the line at the same speed');
  ok(!W.nose({ g: 0 }).ok && !W.race({ g: 0 }).ok && !W.stack({ g, h: -1 }).ok && !W.spin({ kg: -1 }).ok, 'numbers that make no sense are refused');
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
