// setups.test.mjs — the standard arrangements of mechanics (js/scene/setups.js): each against numbers worked by hand,
// read from the words with no model, and left alone when a number in the question has no place in it.
import { SETUPS, setupFrom, numbersOf } from '../js/scene/setups.js';
import { solveSketch } from '../js/scene/sketch.js';
import { solveLaws } from '../js/scene/laws.js';
import { parseReply } from '../js/scene/reader.js';
import { solve } from '../js/scene/ir.js';
import { forgotten } from '../js/scene/invented.js';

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
  ['pulley_lands', 'Two particles of mass 3 kg and 5 kg hang over a smooth pulley, 2 m above the floor. Find the speed at which the heavier hits the floor.', { v: 3.1305 }],
  ['elastic_drop', 'A bungee jumper of mass 70 kg on an elastic rope of natural length 20 m and modulus 1500 N falls. How far does she fall?', { D: 50.349 }],
  ['rest_to_rest', 'A tram starts from rest and accelerates at 1.5 m/s² to a speed of 12 m/s. It travels at this constant speed and then brakes at 2 m/s² to rest. The stops are 300 m apart. Find the time taken.', { T: 32 }],
  ['full_power', 'A car of mass 900 kg has an engine of power 24 kW and meets a constant resistance of 600 N on a level road. Find its acceleration at 10 m/s and its maximum speed.', { a: 2, V: 40 }],
  ['varying', 'A particle moves in a straight line with velocity v = 2t + 3t² m/s. Find its acceleration when t = 2.', { a: 14 }],
  ['varying', 'The displacement of a particle is s = t³ - 2t² + 5t metres. Find its velocity when t = 3.', { v: 20 }],
  ['vector_forces', 'Forces (3i - 2j) N and (5i + 8j) N act on a particle of mass 2 kg. Find the magnitude of the acceleration.', { a: 5 }],
  ['vector_path', 'A boat has position vector (4i + 3j) km at noon and a constant velocity of (2i + 5j) km/h. Find its distance from the origin after 1 hour.', { d: 10 }],
  ['shm', 'A piston moves with simple harmonic motion of amplitude 0.05 m and frequency 10 Hz. Find its maximum speed.', { v: 3.1416 }],
  ['hinged_rod', 'A uniform beam of mass 10 kg is freely hinged at one end and held horizontal by a cable at 40° to the beam at the other. Find the tension.', { T: 76.23 }],
  ['chain', 'Four wagons, each of mass 500 kg, are pulled along a smooth level track by a force of 4000 N. Find the tension in the coupling between the first and second wagons.', { T: 3000 }],
  ['average_force', 'A football of mass 0.4 kg hits a wall at 15 m/s and rebounds at 10 m/s. It is in contact for 0.05 s. Find the average force.', { F: 200 }],
  ['sticks_energy', 'A 3 kg block moving at 4 m/s hits a 1 kg block at rest and they stick together. How much kinetic energy is lost?', { E: 6 }],
  ['friction_on_slope', 'A sledge of mass 20 kg slides 30 m down a rough hill at 15° to the horizontal, starting from rest, and reaches 8 m/s. Find the work done against friction.', { W: 881.9 }],
  ['efficiency', 'A crane lifts a 500 kg load through 10 m using 70 kJ of energy. Find its efficiency.', { eff: 70 }],
  ['depth_pressure', 'Find the pressure at a depth of 5 m in water of density 1000 kg/m³.', { p: 49000 }],
  ['lift_man', 'A lift of mass 600 kg carries a woman of mass 60 kg. It accelerates upwards at 0.5 m/s². Find the tension in the cable and the force between the woman and the floor.', { T: 6798, R: 618 }],
  ['steady_fall', 'A parachutist of total mass 90 kg falls at a steady speed. Taking g = 10 N/kg, what is the air resistance on her?', { D: 900 }],
  ['steady_fall', 'A skydiver of weight 750 N falls at terminal velocity. What is the size of the air resistance on him?', { D: 750 }],
  ['power_hill', 'A car of mass 1000 kg moves up a hill inclined at 5° to the horizontal at a constant speed of 15 m/s against a resistance of 400 N. Find the power of the engine.', { P: 18811.8942 }],
  ['power_hill', 'A lorry of mass 5000 kg drives up a slope at 3° to the horizontal against a resistance of 1500 N. Its engine works at 60 kW. Find its maximum speed.', { v: 60000 / (1500 + 5000 * 9.8 * Math.sin(3 * Math.PI / 180)) }],
  ['corner_walk', 'A jogger runs 400 m north and then 300 m east in 350 s. Find the size of her displacement and her average speed.', { d: 500, v: 2 }],
  ['river_steer', 'A swimmer who can do 2 m/s in still water wants to go straight across a river flowing at 1.2 m/s. The river is 48 m wide. How long does she take?', { t: 30 }],
  ['river_steer', 'A river flows at 3 m/s. A boat which travels at 5 m/s in still water is to land at the point directly opposite. At what angle must it be steered?', { phi: 36.8699 }],
  ['river_across', 'A boat is rowed straight across a river 90 m wide at 3 m/s. The river flows at 1.2 m/s. How long does it take, and how far downstream is it carried?', { t: 30, s: 36 }],
  ['rim_speed', 'A grindstone turns at 300 rpm. Find the speed of a point 0.1 m from its axis.', { v: 3.1416 }],
  ['two_forces', 'Two tugs pull a barge, each with a force of 5000 N. Their ropes are 20° either side of the way the barge moves. Find the resultant pull.', { R: 9397 }],
];
for (const [name, text, want] of Q) {
  const s = setupFrom(text), r = s && solveSketch(s.sketch);
  ok(s?.setup === name && r?.ok, `${name}: read from the words (${s?.setup}) ${JSON.stringify(r?.errors || '')}`);
  for (const [k, v] of Object.entries(want)) { const a = r?.answers?.find((x) => x.ask.sym === k); ok(a && near(a.value, v), `${name}: ${k} = ${a?.value}, wants ${v}`); }
}
// ── left for the reader: a number with no place, a step more than the arrangement has ──
for (const text of [
  'A ball is thrown at 20 m/s at 30° above the horizontal. Find its range.',
  'A ladder of mass 20 kg and length 5 m rests at 60° on rough ground against a smooth wall. A man of mass 80 kg climbs 3 m up it. Find the friction force.',
  'A car goes round a bend of radius 40 m, then brakes at 3 m/s² to rest from 14 m/s. Friction is 0.4. How far does it go?',
]) ok(setupFrom(text) === null, `left for the reader: ${text.slice(0, 60)}… (${setupFrom(text)?.setup})`);

// ── a race: a scene, both of them in it, the lead from the engine ──
{ const s = setupFrom('A flamingo and a penguin race over 50 m. The flamingo runs at 5 m/s and the penguin at 2 m/s, but the penguin has a 20 m start. By how many seconds does the winner win?'), r = s?.scene && solve(s.scene); ok(r?.ok && near(r.answers[0].value, 5) && r.answers[0].first === 'flamingo', `race: ${r?.answers?.[0]?.value} s, ${r?.answers?.[0]?.first}`); }
{ const at = (text) => { const k = setupFrom(text), r = k?.scene && solve(k.scene); return r?.ok ? r.answers[0].value : null; };
  ok(near(at('A runner covers 200 m in 25 s, rests for 15 s, then runs 400 m in 60 s. Find the average speed.'), 6), 'legs and a rest: the average speed over all of it');
  ok(near(at('A van travelling at 20 m/s has a thinking distance of 14 m. It then brakes at 5 m/s². Find the total stopping distance.'), 54), 'thinking, then braking'); }
// ── what a reader means: a height said twice, a slide from the bottom ──
{ const a = (scene) => solve(scene).answers?.[0]?.value;
  ok(near(a({ course: [{ piece: 'cliff', height: 24.5 }, { piece: 'ground' }], things: [{ id: 's', is: 'stone', start: { at: 'cliff.edge', height: 24.5 }, launch: { speed: 19.6, angle: 90 } }], asks: [{ q: 'time', thing: 's', at: 'lands' }] }), 5), 'the cliff’s height is not added twice');
  ok(near(a({ course: [{ piece: 'ramp', angle: 20, length: 4, mu: 0.1 }, { piece: 'ground' }], things: [{ id: 'p', is: 'piano', start: { at: 'ramp.bottom' }, story: [{ do: 'slide', on: 'ramp', until: 'end' }] }], asks: [{ q: 'speed', thing: 'p', at: 'end' }] }), 4.4099), 'from rest, a slide begins at the top');
  ok(near(a({ course: [{ piece: 'ground' }], things: [{ id: 'l', is: 'lift', mass: 580, moves: { speed: 0, dir: 'down', accel: 1.2 } }], asks: [{ q: 'tension', thing: 'l' }] }), 4988), 'a cable pulls up, going down or not'); }
// ── the numbers a reply leaves out ──
{ const t = 'A car starts from rest and accelerates at 2 m/s² for 8 s. It brakes to rest in 5 s.', sc = (o) => ({ scene: { things: [{ id: 'car', is: 'car', story: o }] } });
  ok(forgotten(t, sc([{ accel: 2, until: { time: 8 } }, { accel: -2, until: 'stops' }])).map((x) => x.value).join() === '5', 'the 5 s with no place in it is found');
  ok(!forgotten(t, sc([{ accel: 2, until: { time: 8 } }, { accel: '?', until: { time: 5 } }])).length, 'and none when every number has one');
  ok(!forgotten('Thrown at 36 km/h at 60° to the vertical from 50 cm. Take g = 10 m/s².', { scene: { things: [{ launch: { speed: 10, angle: 30 }, start: { height: 0.5 } }] } }).length, 'in other units, and an angle from the other axis'); }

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
// the fourth unseen set's slips: a ramp's lip to come down from, a car that would have to come back, a slope with its
// acceleration, a train longer than its track, how long above a height, a flyer that stays up
ok(near(val({ g: 10, course: [{ piece: 'ramp', height: 1.8 }, { piece: 'ground' }], things: [{ id: 's', is: 'person', mass: 50, start: { at: 'ramp.lip' } }], asks: [{ q: 'speed', thing: 's', at: 'end' }] }), 6), 'at rest at the lip of a ramp: it comes down it');
ok(near(val({ course: [{ piece: 'ramp', height: 1, angle: 30 }, { piece: 'ground' }], things: [{ id: 's', is: 'car', start: { at: 'ramp.lip' }, launch: { speed: 10 } }], asks: [{ q: 'time', thing: 's', at: 'lands' }] }), (5 + Math.sqrt(25 + 2 * 9.8)) / 9.8), 'sent off the lip, it leaves along the ramp');
ok(near(val({ course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'c', is: 'car', moves: { speed: 10, accel: '?', until: { distance: 340 } } }], given: [{ thing: 'c', at: { distance: 340 }, speed: 24 }], asks: [{ q: 'time', thing: 'c', at: { distance: 340 } }] }), 20), 'the acceleration that takes it there, not the one that brings it back');
for (const until of ['stops', { distance: 25 }]) { const S = { course: [{ piece: 'slope', length: 25 }], things: [{ id: 'b', is: 'snowball', start: { at: 'slope.top' }, moves: { speed: 0, accel: 2, until } }], asks: [{ q: 'speed', thing: 'b', at: 'end' }, { q: 'time', thing: 'b', at: 'end' }] }; ok(near(val(S), 10) && near(val(S, 1), 5), `down a slope at a given acceleration (until ${JSON.stringify(until)})`); }
ok(near(val({ course: [{ piece: 'ground', length: 480, is: 'tunnel' }], things: [{ id: 't', is: 'train', moves: { speed: 15 }, story: [{ do: 'slide', on: 'tunnel', until: { distance: 600 } }] }], asks: [{ q: 'time', thing: 't', at: 'end' }] }), 40) && near(val({ course: [{ piece: 'ground', length: 480 }], things: [{ id: 't', is: 'train', start: { at: 'ground.start' }, moves: { speed: 15, until: { distance: 600 } } }], asks: [{ q: 'time', thing: 't', at: 'end' }] }), 40), 'a train right through a tunnel');
ok(near(val({ course: [{ piece: 'ground' }], things: [{ id: 'p', is: 'particle', start: { at: 'ground.start' }, launch: { speed: 21, dir: 'up' } }], asks: [{ q: 'time above', thing: 'p', at: { height: 10 } }] }), 2 * Math.sqrt(21 ** 2 - 196) / 9.8), 'for how long it is above 10 m');
{ const r = solve({ course: [{ piece: 'ground' }], things: [{ id: 'w', is: 'wizard', start: { air: 30 }, moves: { speed: 9 } }, { id: 'c', is: 'cauldron', start: { in: 'w', spot: 'hand' } }], asks: [{ q: 'time', thing: 'c' }] }); ok(r.ok && r.run.bodies.w.at(2).p[1] === 30, 'whoever dropped it flies on'); }
for (const [t, sym, want] of [['A box of mass 12 kg is held at rest on a rough plane inclined at 35° to the horizontal by a force up the plane of 40 N. The box is about to slide down. Find the coefficient of friction.', 'coefficient', 0.284978], ['A crate of mass 20 kg rests on a rough plane inclined at 30° to the horizontal. The coefficient of friction is 0.2. Find the least force parallel to the plane needed to prevent it sliding down.', 'force', 64.0518]]) { const s = setupFrom(t), r = s?.sketch && solveSketch(s.sketch), a = r?.answers?.[0]; ok(s?.setup === 'hold_on_slope' && near(a?.value, want), `held on a slope (${sym}): ${a?.value}`); }
{ const s = setupFrom('A train 90 m long travelling at 30 m/s passes completely over a bridge 210 m long. How long does it take?'), r = s?.scene && solve(s.scene); ok(near(r?.answers?.[0]?.value, 10), 'a train over a bridge, from the words'); }
// the fifth unseen set's: speed is not velocity, two that land together, energy, along the ground, how far apart
ok(near(val({ course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'l', is: 'lorry', moves: { speed: 25, accel: '?', until: 4 } }], given: [{ thing: 'l', at: { time: 4 }, speed: 15 }], asks: [{ q: 'distance', thing: 'l', at: { time: 4 } }] }), 80), 'slowing to 15 m/s, not to 15 m/s backwards');
for (const fact of [{ with: 'a' }, { time: 0 }, { same: 'a' }]) ok(near(val({ course: [{ piece: 'cliff', height: 50 }, { piece: 'ground' }], things: [{ id: 'a', is: 'stone', start: { at: 'cliff.edge' } }, { id: 'b', is: 'stone', start: { at: 'cliff.edge', when: 1 }, launch: { speed: '?', dir: 'down' } }], given: [{ thing: 'b', at: 'lands', ...fact }], asks: [{ q: 'speed', thing: 'b', at: 'release' }] }), 12.03297), `they land together (${JSON.stringify(fact)})`);
{ const S = (q) => ({ g: 10, course: [{ piece: 'cliff', height: 20 }, { piece: 'ground' }], things: [{ id: 's', is: 'sack', mass: 50, start: { at: 'cliff.edge' } }], asks: [{ q, thing: 's', at: 'lands' }] }); ok(near(val(S('kinetic energy')), 10000) && near(val(S('momentum')), 1000), 'its kinetic energy and its momentum as it lands'); }
ok(near(val({ course: [{ piece: 'slope', angle: 30, length: 4 }, { piece: 'ground', mu: 0.4 }], things: [{ id: 'b', is: 'block', mass: 3, start: { at: 'slope.top' }, story: [{ do: 'slide', on: 'slope', until: 'end' }, { do: 'slide', on: 'ground', until: 'stops' }] }], asks: [{ q: 'distance', thing: 'b', at: 'stops', along: 'ground' }] }), 5), 'how far along the ground, after the slope');
{ const S = (q) => ({ course: [{ piece: 'ground' }], things: [{ id: 'a', is: 'hot-air balloon', start: { air: 100 }, moves: { speed: 2, dir: 'up', until: 20 } }, { id: 'b', is: 'hot-air balloon', start: { air: 100 }, moves: { speed: 3, dir: 'down', until: 20 } }], asks: [{ q, thing: 'a', with: 'b', at: { time: 20 } }] }); ok(near(val(S('height')), 100) && near(val(S('distance')), 100), 'how far apart two balloons are'); }

console.log(`${n - bad} of ${n} setups checks pass`);
process.exit(bad ? 1 : 0);
