// cast.test.mjs — who is who in a joined or a colliding pair (js/scene/cast.js), and the questions about two that collide
// read straight from the words (js/scene/setups-third.js): each answer worked by hand here.
import { castFor, castOf, pictured } from '../js/scene/cast.js';
import { setupFrom } from '../js/scene/setups.js';
import { solveSketch } from '../js/scene/sketch.js';
import { kitFor } from '../js/scene/tokit.js';
import { can } from '../js/render/castart.js';
import { KITS } from '../js/kits/index.js';
import { byId } from '../js/scenarios.js';

let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log(`  ✗ ${what}`); } };
const near = (a, b, e = 2e-3) => typeof a === 'number' && Math.abs(a - b) <= e * Math.max(1, Math.abs(b));
const runs = (id, b) => { const K = KITS[byId(id)?.kit]; try { return !!K.solve(K.read({ g: 9.8, ...b }))?.ok; } catch { return false; } };

// ── each mass given its name back ──
for (const [words, masses, want] of [
  ['A monkey of mass 12 kg and a bunch of bananas of mass 9 kg hang from the ends of a rope over a smooth pulley.', { A: 9, B: 12 }, { A: 'bunch of bananas', B: 'monkey' }],
  ['A 200 kg piano on a smooth floor is joined by a rope over a pulley to a safe of mass 100 kg hanging freely.', { A: 200, B: 100 }, { A: 'piano', B: 'safe' }],
  ['An elephant of mass 4000 kg and a car of mass 1200 kg hang from the ends of a cable over a pulley.', { A: 1200, B: 4000 }, { A: 'car', B: 'elephant' }],
  ['Two particles of mass 3 kg and 5 kg hang from the ends of a string.', { A: 3, B: 5 }, null],
]) { const c = castFor(words, masses, can); ok(JSON.stringify(c) === JSON.stringify(want) || (c && want && Object.keys(want).every((k) => c[k] === want[k])), `${words.slice(0, 50)}… names ${JSON.stringify(want)}, not ${JSON.stringify(c)}`); }
ok(/crate$/.test(pictured('large wooden crate', can)), 'a large wooden crate is a crate');
ok(pictured('particle', can) === null, 'a particle has no picture');
ok(pictured('particles p', can) === null && pictured('wooden block', can) === null, 'nor has particle P, or a wooden block');
ok(castOf('A sock of mass 50 g hangs.', can)[0].kg === 0.05, 'grams are read as kilograms');

// ── two that collide: hand-worked, handed to the kit, and run by its engine ──
for (const [words, want, boxes] of [
  ['A polar bear of mass 300 kg sliding at 2 m/s on smooth ice collides with a stationary penguin of mass 20 kg. After the collision the bear moves at 1.8 m/s. Find the speed of the penguin.', { v2: 3 }, { uA: 2, uB: 0, vA: 1.8 }],
  ['A bowling ball of mass 6 kg moving at 4 m/s hits a stationary coconut of mass 1.5 kg. The coefficient of restitution is 0.5. Find the speeds after the collision.', { v1: 2.8, v2: 4.8 }, { e: 0.5 }],
  ['A dodgem of mass 200 kg moving at 3 m/s hits a dodgem of mass 250 kg moving towards it at 2 m/s. They couple together. Find the common speed.', { v: 0.2222 }, { uA: 3, uB: -2, coalesce: 'yes' }],
  ['A particle A of mass 2 kg moving at 5 m/s collides with a particle B of mass 3 kg at rest. After the collision A moves at 1 m/s. Find the speed of B.', { v2: 2.6667 }, { vA: 1 }],
  ['Two particles P and Q have masses 0.4 kg and 0.6 kg. P moves at 3 m/s towards Q, which is at rest. After the collision Q moves at 2 m/s. Find the velocity of P.', { v1: 0 }, { vB: 2 }],
  ['A particle P of mass 0.4 kg moving at 3 m/s collides directly with a particle Q of mass 0.6 kg moving in the opposite direction at 2 m/s. After the collision P rebounds with speed 1.5 m/s. Find the speed of Q and the impulse on Q.', { v2: 1, I: 1.8 }, { uB: -2, vA: -1.5 }],
  ['A van of mass 2000 kg travelling at 20 m/s runs into the back of a car of mass 1000 kg moving in the same direction at 14 m/s. After the collision the car moves at 20 m/s. Find the speed of the van.', { v1: 17 }, { uB: 14, vB: 20 }],
]) {
  const s = setupFrom(words), r = s?.sketch && solveSketch(s.sketch), got = r?.ok && Object.fromEntries(r.answers.map((a) => [a.ask.sym, a.value]));
  ok(got && Object.entries(want).every(([k, v]) => near(got[k], v)), `${words.slice(0, 50)}… ${JSON.stringify(want)}, not ${JSON.stringify(got)}`);
  const k = r?.ok && kitFor(r, { text: words, runs }); ok(k?.library === 'a-direct-collision' && Object.entries(boxes).every(([b, v]) => k.boxes[b] === v), `${words.slice(0, 50)}… is run by the collision kit, ${JSON.stringify(k?.boxes)}`);
  ok(k?.masses?.A > 0 && k.masses.B > 0, 'and it says which mass is whose');
}
// (whose speed it is afterwards is not said: left for the reader)
ok(!setupFrom('A ball of mass 2 kg moving at 5 m/s hits a ball of mass 3 kg at rest. After the collision one of them moves at 1 m/s. Find the other speed.'), 'a speed that belongs to neither is not guessed at');

console.log(bad ? `${bad} of ${n} failed` : `cast: ${n} checks passed`);
process.exit(bad ? 1 : 0);
