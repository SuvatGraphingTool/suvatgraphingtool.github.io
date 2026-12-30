// setups.test.mjs — the standard arrangements of mechanics (js/scene/setups.js): each against numbers worked by hand,
// read from the words with no model, and left alone when a number in the question has no place in it.
import { SETUPS, setupFrom, numbersOf } from '../js/scene/setups.js';
import { solveSketch } from '../js/scene/sketch.js';
import { solveLaws } from '../js/scene/laws.js';
import { parseReply } from '../js/scene/reader.js';
import { solve } from '../js/scene/ir.js';

let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log(`  ✗ ${what}`); } };
const near = (a, b, e = 2e-3) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));

// ── from the words ──
const Q = [
  ['pulley', 'Two particles of mass 3 kg and 5 kg hang from the ends of a light string over a smooth fixed pulley. They are released from rest. Find the acceleration and the tension in the string.', { a: 2.45, T: 36.75 }],
  ['pulley', 'Masses of 200 g and 300 g are joined by a string over a smooth pulley and released. Find the acceleration. Take g = 10 m/s².', { a: 2 }],
  ['pulley_table', 'A block of mass 2 kg on a smooth horizontal table is joined by a string over a pulley at the edge to a 3 kg mass hanging freely. Find the acceleration and tension.', { a: 5.88, T: 11.76 }],
  ['pulley_slope', 'A particle of mass 2 kg lies on a smooth plane inclined at 30° to the horizontal. It is joined by a string over a smooth pulley at the top of the plane to a 3 kg particle hanging freely. Find the acceleration and the tension.', { a: 3.92, T: 17.64 }],
  ['tow', 'A car of mass 1200 kg tows a caravan of mass 800 kg. The driving force is 3000 N. The resistances are 400 N on the car and 600 N on the caravan. Find the acceleration and the tension in the tow bar.', { a: 1, T: 1400 }],
  ['two_ropes', 'A sign of mass 10 kg hangs in equilibrium from two ropes at 30° and 60° to the horizontal. Find the tension in each rope.', { T1: 49, T2: 84.87 }],
  ['ladder', 'A uniform ladder of mass 15 kg and length 4 m leans against a smooth vertical wall with its foot on rough ground, at 65° to the horizontal. Find the friction force.', { F: 34.27 }],
  ['ladder', 'A uniform ladder rests against a smooth wall on rough ground. Its mass is 20 kg and the coefficient of friction is 0.3. Find the least angle it can make with the ground.', { theta: 59.04 }],
  ['bend', 'A car goes round a level bend of radius 40 m. The coefficient of friction is 0.5. Find the greatest speed without slipping.', { v: 14 }],
  ['banked', 'A cyclist rides round a track banked at an angle, on a circle of radius 30 m at 12 m/s with no sideways force. Find the angle of the bank.', { theta: 26.09 }],
  ['conical', 'A conical pendulum has a string of length 0.5 m and a bob of mass 0.2 kg. The string makes 40° with the vertical. Find the tension and the speed of the bob.', { T: 2.5586, v: 1.6256 }],
  ['hanging_elastic', 'A particle of mass 2 kg hangs in equilibrium from an elastic string of natural length 0.8 m, which extends by 0.1 m. Find the modulus of elasticity.', { lambda: 156.8 }],
  ['hanging_spring', 'A load of mass 0.4 kg hangs at rest on a spring of stiffness 20 N/m. Find the extension.', { x: 0.196 }],
  ['seesaw', 'Two children balance on a seesaw. One weighs 250 N and sits 1.6 m from the pivot. The other weighs 400 N. How far from the pivot does the second child sit?', { d2: 1 }],
  ['climb', 'A crane lifts a load of mass 500 kg through 12 m in 20 s. Find its power.', { P: 2940 }],
  ['pull', 'A 5 kg block is pulled along a rough horizontal floor by a 40 N force at 30° above the horizontal. The coefficient of friction is 0.2. Find its acceleration.', { a: 5.768 }],
  ['slope_pull', 'A 10 kg box is pulled up a smooth slope at 25° to the horizontal at constant speed by a rope parallel to the slope. Find the tension in the rope.', { T: 41.42 }],
  ['beam', 'A uniform plank AB of length 6 m and mass 20 kg rests horizontally on two supports, one at A and one at C where AC = 4 m. Find the reaction at each support.', { R1: 49, R2: 147 }],
  ['vertical_circle', 'A stone on a light string of length 0.8 m is whirled in a vertical circle. Find the least speed it can have at the top if the string is to stay taut.', { v: 2.8 }],
  ['floor_grip', 'A parcel rests on the flat floor of a lorry. The coefficient of friction is 0.35. What is the greatest deceleration the lorry can have without the parcel slipping?', { a: 3.43 }],
  ['combine', 'A bullet of mass 0.02 kg travelling at 400 m/s embeds itself in a 1.98 kg block of wood at rest on a smooth table. Find their speed afterwards.', { v: 4 }],
  ['two_forces', 'Two tugs pull a barge, each with a force of 5000 N. Their ropes are 20° either side of the way the barge moves. Find the resultant pull.', { R: 9397 }],
];
for (const [name, text, want] of Q) {
  const s = setupFrom(text), r = s && solveSketch(s.sketch);
  ok(s?.setup === name && r?.ok, `${name}: read from the words (${s?.setup}) ${JSON.stringify(r?.errors || '')}`);
  for (const [k, v] of Object.entries(want)) { const a = r?.answers?.find((x) => x.ask.sym === k); ok(a && near(a.value, v), `${name}: ${k} = ${a?.value}, wants ${v}`); }
}
// ── left for the reader: a number with no place, a step more than the arrangement has ──
for (const text of [
  'Two particles of mass 3 kg and 5 kg hang over a smooth pulley, 2 m above the floor. Find the speed at which the heavier hits the floor.',
  'A ball is thrown at 20 m/s at 30° above the horizontal. Find its range.',
  'A ladder of mass 20 kg and length 5 m rests at 60° on rough ground against a smooth wall. A man of mass 80 kg climbs 3 m up it. Find the friction force.',
  'A car goes round a bend of radius 40 m, then brakes at 3 m/s² to rest from 14 m/s. Friction is 0.4. How far does it go?',
  'A bungee jumper of mass 70 kg on an elastic rope of natural length 20 m and modulus 1500 N falls. How far does she fall?',
]) ok(setupFrom(text) === null, `left for the reader: ${text.slice(0, 60)}… (${setupFrom(text)?.setup})`);

// ── named as a law in a reader's sketch, its letters bound to the sketch's own quantities ──
{
  const r = solveLaws([{ sym: 'm', of: 'P', value: 3 }, { sym: 'm', of: 'Q', value: 5 }, { sym: 'mu', value: 0.4 }, { sym: 'a', value: '?' }, { sym: 'T', value: '?' }], [{ law: 'pulley_table', bind: { m1: 'm@P', m2: 'm@Q' } }]);
  ok(r.ok && near(r.values.get('a').value, 4.655) && near(r.values.get('T').value, 25.725), 'pulley_table as a law: a = 4.655, T = 25.725');
  const z = solveLaws([{ sym: 'P', value: 5 }, { sym: 'Q', value: '?' }], [{ law: 'resultant', bind: { R: '0' } }]);
  ok(z.ok && near(z.values.get('Q').value, 5), 'a letter bound to "0" is the number 0');
}
for (const [k, S] of Object.entries(SETUPS)) ok(S.eqs.every((e) => e.vars.every((v) => S.letters.includes(v))), `${k}: every letter of its equations is listed`);
ok(JSON.stringify(numbersOf('a 200 g mass at 36 km/h for 2 min up 30°').map((q) => [+q.v.toFixed(3), q.kind])) === '[[0.2,"mass"],[10,"speed"],[120,"time"],[30,"angle"]]', 'numbers: each in SI, with what it measures');

// ── replies a small model cuts short or misplaces ──
ok(parseReply('{"scene":{"course":[{"piece":"ground"}],"things":[{"id":"a"}],"asks":[{"q":"speed"}]}')?.scene?.asks?.length === 1, 'a reply one bracket short is closed');
ok(parseReply('{"scene":{"course":[{"piece":"ground"}],"things":[{"id":"a","is":"ba')?.scene?.things?.[0]?.id === 'a', 'a reply cut off mid-word keeps what is whole');
ok(parseReply('{"scene":{"course":[],"things":[]},"set":[{"kind":"river"}]}')?.scene?.set?.[0]?.kind === 'river', 'a set written beside the scene is the scene’s');

// ── the slips a small reader makes in a scene's shape (js/scene/ir.js meant) ──
const val = (scene, i = 0) => { const r = solve(scene); return r.ok ? r.answers[i]?.value : r.errors; };
ok(near(val({ course: [{ piece: 'cliff', height: 30 }, { piece: 'water' }], things: [{ id: 's', is: 'stone', start: { at: 'cliff.edge' }, launch: { speed: 14, angle: 90, dir: 'up' } }], asks: [{ q: 'time', thing: 's', at: 'lands' }] }), 4.2857), 'thrown straight up from a cliff’s edge: down past it to the sea, 4.29 s');
ok(near(val({ course: [{ piece: 'cliff', height: 80, is: 'rooftop' }, { piece: 'ground' }], things: [{ id: 'p', is: 'present', start: { air: 80 }, launch: { speed: 30, angle: 0 } }], asks: [{ q: 'distance', thing: 'p', at: 'lands' }] }), 121.22), 'a height said twice is one height: 121 m');
ok(near(val({ course: [{ piece: 'ground' }], things: [{ id: 'w', is: 'witch', start: { air: 50 }, moves: { speed: 15 } }, { id: 'p', is: 'pumpkin', start: { in: 'w', spot: 'hand' } }], asks: [{ q: 'distance', thing: 'p', at: 'lands' }] }), 47.92), 'dropped from a broomstick 50 m up: it falls 50 m');
ok(near(val({ course: [{ piece: 'drop', height: 30 }], things: [{ id: 'c', is: 'car', start: { at: 'drop.edge' }, story: [{ do: 'slide', until: 'end' }] }], asks: [{ q: 'speed', thing: 'c', at: 'bottom' }] }), 24.25), 'a roller coaster’s drop is a track down it: 24.2 m/s');
ok(near(val({ course: [{ piece: 'ground', length: 0.1 }, { piece: 'gap', length: 1.2, depth: 0.5 }, { piece: 'ground', length: 0.1 }], things: [{ id: 'f', is: 'frog', start: { at: 'ground.start' }, launch: { speed: '?', angle: 45 } }], asks: ['speed'], given: [{ thing: 'f', at: 'lands', distance: 1.2 }] }), 3.429), 'a frog over a gap of exactly its jump: 3.43 m/s');
ok(near(val({ course: [{ piece: 'ground' }], things: [{ id: 'a', is: 'snail', start: { at: 'ground.start' }, moves: { speed: 0.001 } }, { id: 'b', is: 'slug', start: { at: 'ground.start', along: 0.1 }, moves: { speed: 0.0005 } }], asks: [{ q: 'time', thing: 'a', at: { meet: 'b' } }] }), 200), 'a snail after a slug: 200 s');

console.log(`${n - bad} of ${n} setups checks pass`);
process.exit(bad ? 1 : 0);
