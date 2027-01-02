// stages.test.mjs — two-stage questions, things drawn by name in 3D, and numbers a reading leaves out.
// Run: node test/stages.test.mjs
import { setupFrom } from '../js/scene/setups.js';
import { solve } from '../js/scene/ir.js';
import { solveSketch } from '../js/scene/sketch.js';
import { unplaced } from '../js/scene/invented.js';
import { moverOf3 } from '../js/render/recipe3d.js';

let pass = 0, fail = 0;
const ok = (c, l) => { if (c) pass++; else { fail++; console.log('FAIL', l); } };
/** every answer of a question read with no model */
const answers = (t) => { const s = setupFrom(t); if (!s) return []; const r = s.scene ? solve(s.scene) : solveSketch(s.sketch); return (r.answers || []).filter((a) => a.ok !== false).map((a) => a.value); };
const has = (t, ...want) => { const got = answers(t); for (const w of want) ok(got.some((g) => Math.abs(Math.abs(g) - w) < 0.006 * Math.max(1, w)), `${t.slice(0, 60)}… wants ${w}, has ${got.map((g) => +Number(g).toFixed(3))}`); };

// (g = 9.8 in each, worked by hand)
has('A block of mass 2 kg is pushed against a spring of stiffness 400 N/m on a smooth floor, compressing it by 0.2 m. It is released. Find the speed of the block as it leaves the spring.', Math.sqrt(400 * 0.04 / 2));

{ const a = 9.8 * (Math.sin(Math.PI / 6) - 0.2 * Math.cos(Math.PI / 6)), v = Math.sqrt(2 * a * 4), d = v * Math.sin(Math.PI / 6), T = (-d + Math.sqrt(d * d + 2 * 9.8 * 3)) / 9.8;
  has('A crate slides from rest down a rough roof that slopes at 30° to the horizontal. It slides 4 m along the roof, where the coefficient of friction is 0.2, and then leaves the edge of the roof, which is 3 m above the ground. Find the speed at which it leaves the roof and how far from the edge, horizontally, it lands.', v, v * Math.cos(Math.PI / 6) * T); }
{ const T = Math.sqrt(4 / 9.8); has('A squash ball falls from rest from a height of 2 m onto a horizontal floor and bounces repeatedly. The coefficient of restitution is 0.5. Find the height of the second bounce and the total time from release until it hits the floor for the third time.', 0.125, 2.5 * T); }
{ const a = 9.8 / 5, v = a * 1.5; has('Two blocks of mass 2 kg and 3 kg are joined by a light string over a smooth pulley and released from rest. After 1.5 s the string breaks. Find the speed of the blocks when the string breaks and the further height the 2 kg block rises.', v, v * v / 19.6); }
has('Two cans of paint of mass 3 kg and 5 kg hang on the ends of a light string over a smooth pulley. The system is released from rest with the 5 kg can 2 m above the floor. It hits the floor and does not rebound. Find the speed at which the 5 kg can hits the floor and the greatest height the 3 kg can rises above its starting point.', Math.sqrt(9.8), 2.5);
has('A lift is accelerating upwards at 1.2 m/s² when a screw drops from its ceiling, 2.5 m above the lift floor. How long does the screw take to hit the floor of the lift?', Math.sqrt(5 / 11));
has('Two cups slide off the same edge of a table 1 m high at the same moment, a blue one at 2 m/s and a red one at 3 m/s. Find how long each is in the air and how far apart they land.', Math.sqrt(2 / 9.8), Math.sqrt(2 / 9.8));
has('A raindrop slides from rest at the very top of a smooth hemispherical dome of radius 0.9 m fixed to horizontal ground. Find the height above the ground at which the drop loses contact with the dome and its speed then.', 0.6, Math.sqrt(9.8 * 0.6));
has('A golf ball is dropped from 1.8 m onto a stone path. The coefficient of restitution between the ball and the path is 0.6. Find the speed with which it leaves the path after the first bounce and the height it reaches after the second bounce.', 0.6 * Math.sqrt(2 * 9.8 * 1.8), 0.6 ** 4 * 1.8);
has('A hot air balloon is rising at a steady 5 m/s when a picnic basket falls out of it at a height of 30 m. Find the greatest height the basket reaches and the time it takes to hit the ground.', 30 + 25 / 19.6, (5 + Math.sqrt(25 + 588)) / 9.8);
ok(setupFrom('3 cups fall off a table one after another')?.scene?.things?.filter((x) => x.is === 'cup').length === 3, 'three cups are three cups');

// a thing in a composed scene is itself; only a box is a box
for (const w of ['cup', 'vase', 'teapot', 'laptop', 'piano', 'dog', 'skateboarder']) { const m = moverOf3({ figure: 'thing', thing: w }); ok(m.sprite === 'named' && m.noun === w, `${w} is drawn as a ${w}`); }
for (const w of ['parcel', 'cardboard box', 'package']) ok(moverOf3({ figure: 'thing', thing: w }).sprite === 'parcel', `${w} is a box`);
ok(moverOf3({ figure: 'football' }).sprite === 'football' && moverOf3({ figure: 'car' }).sprite === 'car', 'the movers that are themselves are kept');

// numbers a first reading has no place for
const lost = (t, x) => unplaced(t, x).map((n) => n.value).join();
ok(lost('A crate slides from rest 5 m down a roof at 30° and then falls 6 m to the ground.', { scenario: 'compose', summary: 'slides 5 m, falls 6 m', recipe: { numbers: { h: 6, u: 0, theta: -30 } } }) === '5', 'the slide is missed, and a summary is not a place');
ok(lost('A bike leaves a ramp at 18 m/s at 25°. The cars end 12 m from the ramp.', { recipe: { numbers: { h: 0, u: 18, theta: 25 } } }) === '12', 'and so are the cars');
ok(lost('A car brakes from 72 km/h to rest in 50 m.', { scenario: 'road', u: 20, v: 0, s: 50 }) === '', 'another unit is the same number');
ok(lost('A ball is thrown at 8 m/s at 50° from 2.1 m through a hoop 3.05 m high.', { boxes: { h: 2.1, u: 8, theta: 50, level: 0.95 } }) === '', 'and a height above the throw');
ok(lost('One ball is dropped from a 40 m tower as another is thrown up at 20 m/s.', { recipe: { numbers: { 'A.h': 0, 'A.u': 20, 'B.h': 40, 'B.u': 0 } } }) === '', 'two things, each with its own');

console.log(`stages: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
