// fourth.test.mjs — the arrangements of js/scene/setups-fourth.js, each against an answer worked by hand, and the near
// misses each must leave alone. Read from the words with no model; every number has to find its place.
import { setupFrom } from '../js/scene/setups.js';
import { solveSketch } from '../js/scene/sketch.js';
import { sketchLike } from '../js/render/sketch3d.js';
import { kitFor } from '../js/scene/tokit.js';
import { castFor } from '../js/scene/cast.js';
import { can } from '../js/render/castart.js';

let ok = 0, bad = 0; const check = (name, yes, got) => { if (yes) ok++; else { bad++; console.log(`✗ ${name}${got === undefined ? '' : ` — got ${JSON.stringify(got)}`}`); } };
const near = (a, b) => typeof a === 'number' && Math.abs(a - b) <= 2e-3 * Math.max(1, Math.abs(b));
const solved = (q) => { const s = setupFrom(q); if (!s) return null; const r = solveSketch(s.sketch || s); return r.ok ? r : null; };
const val = (r, sym) => r?.values.find((v) => v.sym === sym)?.value;
const SETS = [
  ['no resistances', 'A tractor of mass 3000 kg tows a caravan of mass 1200 kg along a straight horizontal road. The driving force is 6000 N and there are no resistances. Find the acceleration and the tension in the tow bar.', { a: 6000 / 4200, T: 1200 * 6000 / 4200 }],
  ['horse and barge', 'A horse of mass 500 kg pulls a barge of mass 4000 kg with a horizontal rope. The horse exerts a forward force of 900 N. Find the tension in the rope.', { a: 0.2, T: 800 }],
  ['elephant in a lift', 'An elephant of mass 4000 kg stands in a goods lift of mass 1000 kg which accelerates upwards at 0.5 m/s². Find the tension in the cable and the reaction on the elephant.', { T: 51500, R: 41200 }],
  ['scales in a lift', 'A woman of mass 60 kg stands on bathroom scales in a lift moving down with acceleration 2 m/s². What do the scales read in newtons?', { R: 468 }],
  ['lift slowing on its way down', 'A man of mass 70 kg stands on the floor of a lift moving down and slowing with a deceleration of 1.2 m/s². Find the reaction of the floor on him.', { R: 70 * 11 }],
  ['conker', 'A conker of mass 0.02 kg on a string of length 0.5 m is whirled in a horizontal circle at 4 m/s. Find the tension.', { T: 0.69525 }],
  ['roundabout', 'A motorcyclist rides round a roundabout of radius 25 m at 12 m/s. The motorcycle and rider have mass 250 kg. Find the friction force.', { F: 1440 }],
  ['tumble dryer', 'A sock of mass 0.05 kg goes round in a tumble dryer drum of radius 0.3 m at 50 revolutions per minute. Find the force of the drum on the sock at the bottom.', { R: 0.05 * (9.8 + 0.3 * (50 * 2 * Math.PI / 60) ** 2) }],
  ['big wheel', 'A person of mass 60 kg rides a big wheel of radius 20 m turning at 0.1 rad/s. Find the reaction on them at the top and at the bottom.', { R: 600, N: 576 }],
  ['bucket', 'A bucket of water is swung in a vertical circle of radius 0.9 m. Find the least speed at the top for the water to stay in.', { v: Math.sqrt(9.8 * 0.9) }],
  ['loop', 'A rollercoaster car of mass 500 kg goes round a vertical loop of radius 8 m. It enters the loop at 22 m/s. Find its speed at the top and the reaction there.', { v: Math.sqrt(484 - 313.6), R: 500 * (170.4 / 8 - 9.8) }],
  ['diving board', 'A uniform diving board of length 4 m and mass 30 kg is supported at its end and 1.5 m from that end. A diver of mass 60 kg stands at the far end. Find the reactions.', { D: 1078, U: 1960 }],
  ['painter on a ladder', 'A ladder of length 5 m and mass 15 kg leans against a smooth wall at 60° to the rough ground. A painter of mass 70 kg stands halfway up. Find the friction force.', { F: (85 * 9.8) / 2 / Math.tan(Math.PI / 3) }],
  ['man 3 m up a ladder', 'A ladder of mass 20 kg and length 5 m rests at 60° on rough ground against a smooth wall. A man of mass 80 kg climbs 3 m up it. Find the friction force.', { F: ((20 * 2.5 + 80 * 3) * 9.8) / 5 / Math.tan(Math.PI / 3) }],
  ['jack-in-the-box', 'A jack-in-the-box of mass 0.2 kg sits on a spring of stiffness 80 N/m compressed by 0.15 m and is released. How high does it rise?', { h: 0.9 / 1.96 }],
  ['frog on a spring', 'A frog of mass 0.3 kg sits on a spring of stiffness 500 N/m which is compressed by 0.1 m and then released. Find how high the frog rises and the speed at which it leaves the spring.', { h: 2.5 / 2.94, v: Math.sqrt((2 * (2.5 - 0.294)) / 0.3) }],
  ['woodpecker', 'A woodpecker climbs a tree at a constant 0.4 m/s. Its mass is 0.3 kg. Find its power output.', { P: 1.176 }],
  ['cannon', 'A cannon of mass 800 kg fires a 6 kg shell horizontally at 200 m/s. Find the recoil speed.', { v1: 1.5 }],
  ['skaters', 'Two ice skaters stand at rest and push each other apart. One has mass 50 kg and the other has mass 80 kg. The 50 kg skater moves off at 2.4 m/s. Find the speed of the other.', { v1: 1.5 }],
  ['boy and rock', 'A boy of mass 45 kg stands on ice and throws a rock of mass 5 kg at 6 m/s. Find his recoil speed.', { v1: 2 / 3 }],
  ['half pipe', 'A skateboarder of mass 55 kg starts from rest at the top of a half pipe 3 m high. Find the speed at the bottom.', { v: Math.sqrt(58.8) }],
  ['water slide', 'A child of mass 30 kg slides down a smooth water slide from rest at a height of 4 m. Find the speed at the bottom.', { v: Math.sqrt(78.4) }],
  ['aircraft and wind', 'An aircraft flies at 200 km/h on a bearing of 090° in a wind of 50 km/h from the south. Find the resultant velocity.', { S: Math.hypot(200, 50) / 3.6, C: 90 - Math.atan(0.25) * 180 / Math.PI }],
  ['seagull and wind', 'A seagull flies due north at 10 m/s in a wind blowing towards the east at 6 m/s. Find its actual speed and bearing.', { S: Math.hypot(10, 6), C: Math.atan(0.6) * 180 / Math.PI }],
];
for (const [name, q, want] of SETS) {
  const r = solved(q); check(`${name}: read`, !!r); if (!r) continue; for (const [k, x] of Object.entries(want)) check(`${name}: ${k} = ${x}`, near(val(r, k), x), val(r, k));
  check(`${name}: has a 3D stage`, !!kitFor(r, { text: q, runs: () => true }) || !!sketchLike(r, { title: q, text: q }));
}
// near misses: another setup's question, or one with something these laws leave out
const NOT = { loop: ['A car of mass 500 kg enters a vertical loop of radius 8 m at 6 m/s. Find its speed at the top.'], round_bend: ['A car of mass 900 kg goes round a bend of radius 40 m at 15 m/s. The coefficient of friction is 0.6. Will it slip?'], drum: ['A big wheel of radius 20 m carries a person of mass 60 kg at 0.1 rad/s. Find the reaction at the bottom.'], wind: ['An aircraft can fly at 200 km/h in still air. There is a wind of 50 km/h from the south. Find the bearing it must steer to fly due east.'], smooth_run: ['A child of mass 30 kg slides down a slide 4 m high and reaches the bottom at 6 m/s. Find the energy lost to friction.'] };
for (const [k, list] of Object.entries(NOT)) for (const q of list) { const s = setupFrom(q), n = s && (s.sketch || s).laws?.map((l) => l.law || l).join(' '); check(`${k} leaves alone: ${q.slice(0, 50)}`, !s || solveSketch(s.sketch || s).setup !== k, n); }
// a pull in newtons is not a power: what is dragged stays what it is, and never a car on a hill
for (const q of ['A husky pulls a sledge of mass 40 kg across level snow with a rope at 20° to the horizontal and tension 60 N. The coefficient of friction is 0.1. Find the acceleration.', 'A man pulls a crate of mass 50 kg along a rough horizontal floor with a rope at 30° to the horizontal and tension 200 N. The coefficient of friction is 0.3. Find the acceleration.']) {
  const r = solved(q); check(`dragged: no kit takes it — ${q.slice(0, 30)}`, r && !kitFor(r, { text: q, runs: () => true })); check(`dragged: its own stage — ${q.slice(0, 30)}`, sketchLike(r, { title: q, text: q })?.kit3 === 'dragged');
}
check('a traffic light is a traffic light', castFor('A traffic light of mass 20 kg hangs from two cables', { A: 20 }, can)?.A === 'traffic light');
check('the forklift does the lifting', sketchLike(solved('A forklift raises a crate of mass 400 kg through 3 m in 6 s. Find the power.'), { title: 'A forklift raises a crate of mass 400 kg through 3 m in 6 s.', text: '' })?.kit3 === 'forks');
check('both skaters are skaters', Object.values(castFor(SETS.find((s) => s[0] === 'skaters')[1], { A: 80, B: 50 }, can) || {}).filter((n) => /skater$/.test(n)).length === 2);
console.log(`${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
