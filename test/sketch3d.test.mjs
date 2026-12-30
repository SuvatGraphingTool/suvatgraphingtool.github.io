// sketch3d.test.mjs — every solved sketch stands up in 3D (js/render/sketch3d.js): the arrangements the setups
// make, and free sketches of things, fields and people. Each is given a place, bodies the camera can frame, and
// arrows whose labels are the engine's numbers. Run: node test/sketch3d.test.mjs

import { setupFrom } from '../js/scene/setups.js';
import { solveSketch } from '../js/scene/sketch.js';
import { sketchLike } from '../js/render/sketch3d.js';

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log(`  ✗ ${name}`); } };
const fin = (...x) => x.every((q) => typeof q === 'number' && Number.isFinite(q));

function sound(name, like) {
  ok(!!like, `${name}: stands up`); if (!like) return;
  ok(like.kit3 && like.any3 && like.tMax > 0 && like.bodies.length > 0, `${name}: is a stage the world can build`);
  const b = like.scene.box; ok(fin(b.xLo, b.xHi, b.yLo, b.yHi) && b.xHi > b.xLo && b.yHi > b.yLo, `${name}: its box is a box`);
  let good = true, inside = true;
  for (const u of [0, 0.31, 0.77, 1]) {
    const t = u * like.tMax;
    for (const m of like.bodies) { const p = m.pos(t), v = m.vel(t); if (!fin(p.x, p.y, v.x, v.y, m.speed(t))) good = false; if (p.x < b.xLo - 1 || p.x > b.xHi + 1 || p.y < b.yLo - 1.5 || p.y > b.yHi + 1) inside = false; }
    for (const a of like.scene.forces?.(t) || []) if (!fin(a.x, a.y, a.z, a.dx, a.dy, a.dz) || typeof a.label !== 'string') good = false;
    for (const m of like.scene.marks?.(t) || []) if (!fin(m.x, m.y)) good = false;
  }
  ok(good, `${name}: every place, speed and arrow is a number`); ok(inside, `${name}: what moves stays in the frame`);
}
const labels = (like, t = 0) => [...(like?.scene.forces?.(t) || []), ...(like?.scene.marks?.(t) || [])].map((q) => q.label).join(' | ');

const SAID = {
  seesaw: ['A child weighing 300 N sits 2 m from the pivot of a seesaw. How far from the pivot must a 400 N child sit to balance it?', /300.*400.*1\.5/],
  stairs: ['A girl of mass 50 kg runs up a flight of stairs 3 m high in 5 s. Work out her useful power.', /490/],
  crane: ['A crane lifts a load of mass 500 kg through 12 m in 20 s. Find its power.', /4900/],
  tow: ['A car of mass 1200 kg tows a caravan of mass 800 kg. The driving force is 3000 N. The resistances are 400 N on the car and 600 N on the caravan. Find the acceleration and the tension in the tow bar.', /3000.*400.*600.*1400/],
  bend: ['A car travels round a level circular bend of radius 50 m at 15 m/s without slipping. Find the least possible coefficient of friction between the tyres and the road.', /Friction.*15/],
  banked: ['A car goes round a banked track of radius 60 m at 18 m/s with no friction. Find the angle of the bank.', /18/],
  pull: ['A 5 kg block is pulled along a rough horizontal floor by a 40 N force at 30° above the horizontal. The coefficient of friction is 0.2. Find its acceleration.', /40.*5\.768/],
  slope_pull: ['A 10 kg box is pulled up a smooth slope at 25° to the horizontal at constant speed by a rope parallel to the slope. Find the tension in the rope.', /41\.42/],
  beam: ['A uniform plank AB of length 6 m and mass 20 kg rests horizontally on two supports, one at A and one at C where AC = 4 m. Find the reaction at each support.', /49.*147/],
  vertical_circle: ['A stone on a light string of length 0.8 m is whirled in a vertical circle. Find the least speed it can have at the top if the string is to stay taut.', /highest point/],
  floor_grip: ['A parcel rests on the flat floor of a lorry. The coefficient of friction is 0.35. What is the greatest deceleration the lorry can have without the parcel slipping?', /Friction.*3\.43/],
  combine: ['A bullet of mass 0.02 kg travelling at 400 m/s embeds itself in a 1.98 kg block of wood at rest on a smooth table. Find their speed afterwards.', /./],
  two_forces: ['Two tugs pull a barge, each with a force of 5000 N. Their ropes are 20° either side of the way the barge moves. Find the resultant pull.', /9397/],
};
for (const [name, [text, says]] of Object.entries(SAID)) {
  const got = setupFrom(text); ok(!!got, `${name}: read from the words`); if (!got) continue;
  const res = solveSketch(got.sketch), like = sketchLike(res, { title: text, text }); sound(name, like); ok(says.test(labels(like)), `${name}: its arrows say the engine's numbers (${labels(like)})`);
}

const q = (sym, value, of, unit = '') => ({ sym, value, unit, ...(of ? { of } : {}) }), arrow = (of, sym, dir, kind = 'force') => ({ of, sym, dir, kind });
const FREE = {
  proton: ['A proton in a magnetic field', { things: [{ id: 'p', is: 'proton', on: 'space' }], quantities: [q('m', 1.67e-27, 'p', 'kg'), q('v', 2e6, 'p', 'm s^-1'), q('q', 1.6e-19, 'p', 'C'), q('B', 0.5, null, 'T'), q('F', '?', 'p', 'N'), q('r', '?', 'p', 'm')], laws: [{ law: 'magnetic', of: 'p' }, { law: 'gyro', of: 'p' }], field: { kind: 'magnetic', dir: 'into', sym: 'B' }, arrows: [arrow('p', 'v', 'right', 'velocity'), arrow('p', 'F', 'up')], motion: [{ of: 'p', kind: 'circle', r: 'r', v: 'v' }], asks: [{ sym: 'r' }] }],
  skydiver: ['A skydiver falls through the sky', { things: [{ id: 's', is: 'skydiver', on: 'air' }], quantities: [q('m', 70, 's', 'kg'), q('W', '?', 's', 'N')], laws: [{ law: 'weight', of: 's' }], arrows: [arrow('s', 'W', 'down')], asks: [{ sym: 'W' }] }],
  hung: ['A 4 kg lamp hangs at rest from a string', { things: [{ id: 'l', is: 'lamp', on: 'string' }], quantities: [q('m', 4, 'l', 'kg'), q('W', '?', 'l', 'N')], laws: [{ law: 'weight', of: 'l' }], arrows: [arrow('l', 'W', 'down')], asks: [{ sym: 'W' }] }],
  dog: ['A dog of mass 20 kg runs at 3 m/s', { things: [{ id: 'd', is: 'dog', on: 'floor' }], quantities: [q('m', 20, 'd', 'kg'), q('u', 3, 'd', 'm s^-1'), q('W', '?', 'd', 'N')], laws: [{ law: 'weight', of: 'd' }], arrows: [arrow('d', 'u', 'right', 'velocity')], motion: [{ of: 'd', kind: 'line', u: 'u', dir: 'right' }], asks: [{ sym: 'W' }] }],
  box: ['A box on a rough slope', { things: [{ id: 'b', is: 'box', on: 'slope', angle: 30 }], quantities: [q('m', 5, 'b', 'kg'), q('W', '?', 'b', 'N')], laws: [{ law: 'weight', of: 'b' }], arrows: [arrow('b', 'W', 'down')], asks: [{ sym: 'W' }] }],
};
for (const [name, [text, sketch]] of Object.entries(FREE)) {
  const res = solveSketch(sketch); ok(res.ok, `${name}: solves ${JSON.stringify(res.errors || '').slice(0, 120)}`);
  sound(name, sketchLike(res, { title: text, text }));
}
ok(sketchLike({ ok: false }) === null && sketchLike(null) === null, 'what did not solve is not drawn');

// ── each of the later arrangements has a stage of its own (js/render/stages3d.js), never the plain one ──
for (const [kit, text] of [
  ['hinged_rod', 'A uniform rod AB of length 4 m and weight 60 N is hinged to a wall at A. It is held horizontal by a string from B at 30° to the rod. Find the tension in the string.'],
  ['elastic_drop', 'A bungee jumper of mass 70 kg on an elastic rope of natural length 20 m and modulus 1500 N falls. How far does she fall?'],
  ['chain', 'Four wagons, each of mass 500 kg, are pulled along a smooth level track by a force of 4000 N. Find the tension in the coupling between the first and second wagons.'],
  ['under_sea', 'Find the pressure at a depth of 5 m in water of density 1000 kg/m³.'],
  ['chart', 'A boat has position vector (4i + 3j) km at noon and a constant velocity of (2i + 5j) km/h. Find its distance from the origin after 1 hour.'],
  ['to_and_fro', 'A piston moves with simple harmonic motion of amplitude 0.05 m and frequency 10 Hz. Find its maximum speed.'],
  ['along_line', 'A particle moves in a straight line with velocity v = 2t + 3t² m/s. Find its acceleration when t = 2.'],
  ['air_table', 'Forces (3i - 2j) N and (5i + 8j) N act on a particle of mass 2 kg. Find the magnitude of the acceleration.'],
  ['lift', 'A lift of mass 600 kg carries a woman of mass 60 kg. It accelerates upwards at 0.5 m/s². Find the tension in the cable and the force between the woman and the floor.'],
  ['river', 'A boat is rowed straight across a river 90 m wide at 3 m/s. The river flows at 1.2 m/s. How long does it take, and how far downstream is it carried?'],
  ['leaning_ladder', 'A uniform ladder of mass 20 kg rests against a smooth vertical wall with its foot on rough ground, at 65° to the ground. Find the friction force at the ground.'],
  ['caught', 'A cricket ball of mass 0.16 kg moving at 25 m/s is caught and brought to rest in 0.08 s. What average force acts on the ball?'],
  ['wheel', 'A grindstone turns at 300 rpm. Find the speed of a point 0.1 m from its axis.'],
]) { const k = setupFrom(text), r = k?.sketch && solveSketch(k.sketch), L = r?.ok && sketchLike(r, { title: text, text }); ok(L?.kit3 === kit, `${kit}: its own stage (${L?.kit3})`); if (L) sound(kit, L); }

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
