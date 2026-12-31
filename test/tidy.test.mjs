// The same question said another way has the same answer: with its answer wanted to three figures, with g given first, with the
// question before its story, with the two bodies the other way round, or with one of its numbers in another unit.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setupFrom } from '../js/scene/setups.js';
import { solve } from '../js/scene/ir.js';
import { solveSketch } from '../js/scene/sketch.js';
import { tidied } from '../js/scene/tidy.js';

const first = (words) => { const s = setupFrom(words); if (!s) return null; const r = s.scene ? solve(s.scene) : solveSketch(s.sketch); return r.ok ? +r.answers.find((a) => Number.isFinite(+a.value))?.value : null; };
const near = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 2e-3 * Math.max(Math.abs(b), 1e-9);
let n = 0; const same = (want, ...ways) => { for (const w of ways) { const got = first(w); assert.ok(near(got, want), `${got} and not ${want}: ${w}`); n += 1; } };

same(6.9, 'A lorry driver sees a sheep on the road 60 m ahead while travelling at 18 m/s. His reaction time is 0.7 s and the lorry can decelerate at 4 m/s^2. How far from the sheep does the lorry stop?', 'A lorry driver sees a sheep on the road 60 m ahead while travelling at 18 m/s. His reaction time is 0.7 s and the lorry can decelerate at 4 m/s^2. How far from the sheep does the lorry stop? Give your answer to 3 significant figures.');
same(0.4, 'A pirate walks a plank. The uniform plank is 4 m long with mass 60 kg and overhangs the ship by 1.5 m. How far past the edge can a 75 kg pirate walk before it tips?', 'How far past the edge can a 75 kg pirate walk before it tips? A pirate walks a plank. The uniform plank is 4 m long with mass 60 kg and overhangs the ship by 1.5 m.');
same(20, 'A car goes round a circular track of circumference 500 m at 25 m/s. How long does one lap take?', 'How long does one lap take? A car goes round a circular track of circumference 500 m at 25 m/s.');
same(3, 'A robot of mass 45 kg pushes a crate of mass 90 kg with a force of 270 N on a smooth floor. What is the acceleration of the crate?', 'Take g = 9.8 m/s^2. A robot of mass 45 kg pushes a crate of mass 90 kg with a force of 270 N on a smooth floor. What is the acceleration of the crate?', 'A robot of mass 45000 g pushes a crate of mass 90 kg with a force of 270 N on a smooth floor. What is the acceleration of the crate?');
same(2, 'A cyclist speeds up from 4 m/s by 6 m/s in 3 s. What is her acceleration?', 'A cyclist speeds up from 14.4 km/h by 6 m/s in 3 s. What is her acceleration?');
same(2, 'A 30 kg girl and a 40 kg boy sit on a seesaw. The boy sits 1.5 m from the pivot. How far from the pivot must the girl sit to balance?', 'A 40 kg boy and a 30 kg girl sit on a seesaw. The boy sits 1.5 m from the pivot. How far from the pivot must the girl sit to balance?', 'A 30000 g girl and a 40 kg boy sit on a seesaw. The boy sits 1.5 m from the pivot. How far from the pivot must the girl sit to balance?');
same(2268, 'A diver of mass 60 kg enters the water at 14 m/s and is brought to rest in 3.5 m. Find the average upward force of the water.', 'A diver of mass 60 kg enters the water at 50.4 km/h and is brought to rest in 3.5 m. Find the average upward force of the water.');
same(2.026, 'A man of mass 81.04 kg stands in a stationary boat of mass 120 kg and dives off horizontally at 3 m/s. How fast does the boat move back?');
same(187.5, 'A motorboat of mass 1200 kg tows a water skier of mass 80 kg. The driving force is 2000 N. There is a resistance of 100 N on the skier and 500 N on the motorboat. Find the tension in the rope.');
same(780, ...['car', 'tank', 'hovercraft', 'steamroller'].map((w) => `A ${w} of mass 1200 kg tows a trailer of mass 800 kg. The driving force is 2000 N. There is a resistance of 300 N on the trailer and 500 N on the ${w}. Find the tension in the tow bar.`));
same(5922.3, 'A steamroller of mass 5 tonnes climbs a hill inclined at 6° to the horizontal at a constant speed against a resistance of 800 N. Find the driving force.');
same(69.583, ...['car', 'van', 'hovercraft'].map((w) => `A ${w} is travelling at 25 m/s. The driver takes 0.7 s to react and then the ${w} brakes at 6 m/s^2. Find the stopping distance.`));
same(4.8, 'A man walks 24 m at 6 m/s and returns at 4 m/s. Find his average speed for the whole journey.', 'A zookeeper walks 24 metres at 6 m/s and returns at 4 m/s. Work out his average speed for the whole journey');
same(8, 'A tortoise has a 40 m head start and walks at 1 m/s. A hare runs at 6 m/s. How long does the hare take to catch the tortoise?', 'A tortoise has a 40 metres head start and walks at 1 m/s. It is a sunny day. A hare runs at 6 m/s. How long does the hare take to catch the tortoise');
assert.equal(setupFrom('A feather falls down a well and is heard to splash after 2 s. How deep is the well, ignoring the time for sound to travel?'), null, 'a feather is never a stone');
assert.equal(tidied('A ball falls 20 m. How long does it take? Take g = 10 m/s².').g, 10); assert.equal(tidied('Take g as 9.81. A ball falls 20 m.').text, 'A ball falls 20 m.');
assert.equal(tidied('Find t, giving your answer correct to 2 decimal places.').text, 'Find t.');

// every question of the unseen sets that is read: the same answer whatever is said about its figures, or about g
for (let k = 9; k <= 11; k += 1) {
  for (const { text } of JSON.parse(readFileSync(new URL(`../design/research/prompts/unseen${k}.json`, import.meta.url), 'utf8'))) {
    const want = text && first(text); if (!Number.isFinite(want) || /\bg ?=|g is|significant/.test(text)) continue;
    same(want, `${text} Give your answer to 3 significant figures.`, `Take g = 9.8 m/s². ${text}`);
  }
}
console.log(`tidy: ${n} questions said another way, each with the same answer`);
