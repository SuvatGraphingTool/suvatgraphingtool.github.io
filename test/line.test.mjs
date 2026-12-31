// line.test.mjs — one body and whatever acts on it (js/scene/setups-line.js), read from the words with no model asked:
// each answer against the same thing worked by hand here, a stage for every one of them with the forces on it
// (js/render/stages-line3d.js), and the questions that only look like these left alone.
import { setupFrom } from '../js/scene/setups.js';
import { solveSketch } from '../js/scene/sketch.js';
import { solve } from '../js/scene/ir.js';
import { sceneLike } from '../js/scene/like3d.js';
import { sketchLike } from '../js/render/sketch3d.js';

const g = 9.8, sin = (d) => Math.sin((d * Math.PI) / 180), cos = (d) => Math.cos((d * Math.PI) / 180);
let ok = 0, bad = 0; const check = (name, yes, more = '') => { if (yes) ok++; else { bad++; console.log(`✗ ${name} ${more}`); } };
const ASKED = [
  ["A penguin of mass 20 kg slides down an icy slope at 25° to the horizontal. The coefficient of friction is 0.1. Find its acceleration.", 'slope_down', g * sin(25) - 0.1 * g * cos(25)],
  ["A shopping trolley of mass 30 kg is pushed with a horizontal force of 45 N against a resistance of 15 N. Find its acceleration.", 'level', (45 - 15) / 30],
  ["A satellite of mass 500 kg orbits the Earth at a radius of 7000 km. Find its speed.", 'orbit', Math.sqrt((6.67e-11 * 5.97e24) / 7e6)],
  ["A yo-yo of mass 0.1 kg is swung in a horizontal circle of radius 0.8 m at 3 revolutions per second. Find the force towards the centre.", 'turning', 0.1 * 0.8 * (6 * Math.PI) ** 2],
  ["A trapeze artist of mass 55 kg swings from rest at 50° to the vertical on a rope of length 6 m. Find the speed at the lowest point.", 'swing_down', Math.sqrt(2 * g * 6 * (1 - cos(50)))],
  ["A wrecking ball of mass 800 kg on a cable of length 10 m is released from 40° to the vertical. Find its speed at the bottom and the tension there.", 'swing_down', [Math.sqrt(2 * g * 10 * (1 - cos(40))), 800 * g * (3 - 2 * cos(40))]],
  ["A submarine of mass 20000 kg accelerates from rest to 8 m/s in 40 s. Find the resultant force.", 'level', 20000 * 8 / 40],
  ["A hot air balloon of total mass 400 kg accelerates upwards at 0.5 m/s². Find the upthrust.", 'upward', 400 * (g + 0.5)],
  ["A book of mass 1.2 kg rests on a rough board which is slowly tilted. It slips at 32°. Find the coefficient of friction.", 'tilt_slip', sin(32) / cos(32)],
  ["A fire hose ejects 20 kg of water each second at 25 m/s. Find the force needed to hold it.", 'jet', 20 * 25],
  ["A golf ball rolls off a table 0.8 m high at 2 m/s. How far from the table does it land?", 'off_an_edge', 2 * Math.sqrt(1.6 / g)],
  ["A spring of natural length 0.2 m is stretched to 0.26 m by a load of 3 kg. Find the spring constant.", 'spring_length', (3 * g) / 0.06],
  ["A car of mass 1200 kg goes over a humpback bridge of radius 30 m at 12 m/s. Find the reaction from the road at the top.", 'hump', 1200 * g - (1200 * 144) / 30],
  ["A crate of mass 80 kg is lowered by a crane at a constant 0.5 m/s. Find the tension in the cable.", 'downward', 80 * g],
  ["A cyclist and bike of total mass 90 kg freewheel down a hill inclined at 4° at constant speed. Find the resistance.", 'slope_down', 90 * g * sin(4)],
  ["A sign of weight 200 N hangs from the end of a uniform horizontal pole of weight 80 N and length 2 m hinged to a wall. A cable from the end of the pole makes 30° with the pole. Find the tension.", 'sign_pole', (40 + 200) / sin(30)],
  ["A stone of mass 0.5 kg is dropped down a well and hits the water after 2.5 s. How deep is the well?", 'dropped', 0.5 * g * 2.5 ** 2],
  ["A man of mass 75 kg jumps from a wall 2 m high and bends his knees, stopping in 0.4 m. Find the average force on him.", 'soft_landing', 75 * g * (1 + 2 / 0.4)],
  ["An ice hockey puck of mass 0.17 kg slides 40 m on ice before stopping. It was hit at 12 m/s. Find the coefficient of friction.", 'level', 144 / (2 * 40 * g)],
  ["A uniform rod AB of length 3 m and mass 6 kg is balanced on a pivot 1 m from A with a mass M hung from A. Find M.", 'rod_balance', (6 * 0.5) / 1],
  ["A cat of mass 4 kg sits on a turntable 0.6 m from the centre. The coefficient of friction is 0.5. Find the greatest angular speed before it slips.", 'turntable_slip', Math.sqrt((0.5 * g) / 0.6)],
  ["A van of mass 2000 kg brakes from 20 m/s to rest in 50 m. Find the braking force.", 'level', (2000 * 400) / 100],
  ["A rocket of mass 1500 kg has a thrust of 25000 N. Find its initial acceleration.", 'upward', 25000 / 1500 - g],
  ["A robot of mass 45 kg is pushed across a rough factory floor by a constant force of 300 N. The coefficient of friction between the robot and the floor is 0.4. Find its acceleration.", 'level', 300 / 45 - 0.4 * g],
  ["A dog of mass 25 kg slides 6 m across a wet kitchen floor before coming to rest. Its initial speed was 4 m/s. Find the frictional force.", 'level', (25 * 16) / 12],
  ["A hippo of mass 1500 kg slides down a muddy bank inclined at 20° to the horizontal. The resistance is 2000 N. Find the acceleration.", 'slope_down', g * sin(20) - 2000 / 1500],
  ["A drone of mass 2 kg hovers and then accelerates vertically upwards at 3 m/s². Find the lift force.", 'upward', 2 * (g + 3)],
  ["A block of mass 4 kg is projected up a rough plane inclined at 30° with speed 10 m/s. The coefficient of friction is 0.2. How far up the plane does it travel?", 'slope_up', 100 / (2 * (g * sin(30) + 0.2 * g * cos(30)))],
  ["A bus of mass 8000 kg travelling at 15 m/s is brought to rest by a braking force of 20000 N. Find the time taken to stop.", 'level', (15 * 8000) / 20000],
  ["A train of mass 200000 kg accelerates uniformly from rest to 30 m/s in 60 s against a resistance of 50000 N. Find the driving force.", 'level', 200000 * 0.5 + 50000],
  ["A curling stone of mass 18 kg is released at 2.5 m/s and comes to rest after 30 m. Find the coefficient of friction.", 'level', 2.5 ** 2 / (60 * g)],
  ["A bucket of water of mass 12 kg is raised from a well by a rope with acceleration 0.5 m/s². Find the tension in the rope.", 'upward', 12 * (g + 0.5)],
  ["A hammer thrower swings a hammer of mass 7.3 kg in a horizontal circle of radius 1.8 m at 20 m/s. Find the force on the hammer.", 'turning', (7.3 * 400) / 1.8],
  ["A stone is dropped from a bridge and hits the river 1.8 s later. Find the height of the bridge.", 'dropped', 0.5 * g * 1.8 ** 2],
  ["A cat of mass 5 kg falls from a wall 1.8 m high and lands on its feet, bending its legs by 0.15 m to stop. Find the average force from the ground.", 'soft_landing', 5 * g * 13],
  ["Tarzan swings from rest on a vine 15 m long which starts at 35° to the vertical. Find his speed at the bottom.", 'swing_down', Math.sqrt(30 * g * (1 - cos(35)))],
  ["A piano of mass 300 kg is lowered on a rope at a constant speed. Find the tension in the rope.", 'downward', 300 * g],
  ["A skier of mass 70 kg skis down a slope at 15° at a constant speed of 12 m/s. Find the total resistance.", 'slope_down', 70 * g * sin(15)],
  ["A helicopter of mass 3000 kg descends with a downward acceleration of 1.5 m/s². Find the lift force.", 'downward', 3000 * (g - 1.5)],
  ["A motorbike goes over a hump in the road of radius 25 m. What is the greatest speed at which it stays on the road?", 'hump', Math.sqrt(25 * g)],
  ["A car of mass 900 kg accelerates from 10 m/s to 25 m/s over a distance of 150 m. Find the resultant force.", 'level', (900 * (625 - 100)) / 300],
  ["A suitcase of mass 15 kg rests on a ramp. The ramp is tilted until the suitcase slips. The coefficient of friction is 0.45. Find the angle of the ramp.", 'tilt_slip', (Math.atan(0.45) * 180) / Math.PI],
  ["The International Space Station orbits the Earth at a radius of 6780 km. How long does one orbit take?", 'orbit', 2 * Math.PI * Math.sqrt(6.78e6 ** 3 / (6.67e-11 * 5.97e24))],
  ["A parcel of mass 6 kg slides from rest down a smooth chute 4 m long inclined at 40°. Find its speed at the bottom.", 'slope_down', Math.sqrt(8 * g * sin(40))],
  ["A toy car of mass 0.2 kg travels round a circular track of radius 0.5 m once every 2 seconds. Find the resultant force on it.", 'turning', 0.2 * 0.5 * Math.PI ** 2],
  ["A man pushes a wardrobe of mass 80 kg along a corridor with a force of 350 N. The coefficient of friction is 0.35. Find the acceleration of the wardrobe.", 'level', 350 / 80 - 0.35 * g],
  ["A stone of mass 2 kg falls through oil against a resistance of 5 N. Find its acceleration.", 'downward', g - 2.5],
  ["A lorry of mass 5 tonnes climbs a hill inclined at 6° to the horizontal at a constant speed against a resistance of 800 N. Find the driving force.", 'slope_up', 5000 * g * sin(6) + 800],
  ["A snowboarder of mass 65 kg starts from rest and slides 40 m down a slope inclined at 18° to the horizontal. The coefficient of friction is 0.08. Find the speed at the bottom.", 'slope_down', Math.sqrt(80 * g * (sin(18) - 0.08 * cos(18)))],
  ["A tennis ball is dropped from a window 9 m above the ground. Find the speed with which it hits the ground.", 'dropped', Math.sqrt(18 * g)],
  ["A canoe of mass 90 kg slows from 4 m/s to 1 m/s in 6 s. Find the resistive force.", 'level', (90 * 3) / 6],
  ["A crane lifts a steel girder of mass 600 kg vertically from rest to 2 m/s in 4 s. Find the tension in the cable.", 'upward', 600 * (g + 0.5)],
  ["A dog runs in a circle of radius 5 m at 6 m/s. The dog has mass 20 kg. Find the force needed.", 'turning', (20 * 36) / 5],
  ["A sack of flour of mass 40 kg slides down a chute inclined at 35° with an acceleration of 2 m/s². Find the coefficient of friction.", 'slope_down', (g * sin(35) - 2) / (g * cos(35))],
  ["An aeroplane of mass 60000 kg lands at 70 m/s and stops in 1400 m. Find the average braking force.", 'level', (60000 * 4900) / 2800],
  ["A particle of mass 0.5 kg is attached to one end of a light string of length 1.2 m. It is released from rest with the string horizontal. Find the speed at the lowest point and the tension at the lowest point.", 'swing_down', [Math.sqrt(2.4 * g), 1.5 * g]],
  ["A bowling ball of mass 6 kg rolls off a shelf 1.5 m high at 0.8 m/s. With what speed does it hit the floor?", 'off_an_edge', Math.hypot(0.8, Math.sqrt(3 * g))],
  ["A van driver brakes and skids to rest in 25 m on a level road. The coefficient of friction between the tyres and the road is 0.6. Find the initial speed of the van.", 'level', Math.sqrt(50 * 0.6 * g)],
  ["A coin is placed 12 cm from the centre of a turntable. The coefficient of friction is 0.3. Find the maximum angular speed before the coin slips.", 'turntable_slip', Math.sqrt((0.3 * g) / 0.12)],
  ["A water jet hits a wall at 15 m/s. 8 kg of water hits the wall every second. Find the force on the wall.", 'jet', 120],
  ["An elephant of mass 4000 kg slides 12 m down a mud slope at 22° from rest with resistance 9000 N. Find its final speed.", 'slope_down', Math.sqrt(24 * (g * sin(22) - 2.25))],
  ["A tractor of mass 3000 kg moves from rest to 5 m/s in 20 m on level ground. The resistance is 600 N. Find the driving force.", 'level', 3000 * (25 / 40) + 600],
  ["A child of mass 30 kg sits on a sledge of mass 5 kg and slides down a hill inclined at 12° with resistance 20 N. Find the acceleration.", 'slope_down', g * sin(12) - 20 / 35],
  ["Asha slides down a smooth water slide inclined at 28° to the horizontal. Find her acceleration.", 'slope_down', g * sin(28)],
];
for (const [q, setup, want0] of ASKED) {
  const s = setupFrom(q); check(`read: ${q.slice(0, 60)}`, s?.setup === setup, `as ${s?.setup}`); if (!s) continue;
  const r = s.scene ? solve(s.scene) : solveSketch(s.sketch), want = [want0].flat(), got = (r.answers || []).filter((a) => a.ask?.q !== 'found').map((a) => a.value);
  check(`right: ${q.slice(0, 60)}`, r.ok && want.length === got.length && want.every((x, i) => Math.abs(got[i] - x) <= 2e-3 * Math.abs(x)), `${got} for ${want}`); if (!r.ok) continue;
  const like = s.scene ? sceneLike(r, { title: q }) : sketchLike(r, { title: q, text: q }); check(`staged: ${q.slice(0, 60)}`, !!like && like.kit3 !== 'general', like?.kit3);
  if (!s.scene && like) { const F = [0.05, 0.5, 0.95].flatMap((u) => like.scene.forces?.(u * like.tMax) || []); check(`its arrows are whole: ${q.slice(0, 60)}`, (F.length > 0 || /Tarzan/.test(q)) && F.every((a) => [a.x, a.y, a.dx, a.dy].every(Number.isFinite) && a.label && !/NaN|undefined|null/.test(a.label)), JSON.stringify(F[0])); }
}
// not one body on a line, or a number said in words: somebody else's
for (const q of [
  'A magnet of mass 0.05 kg slides down a fridge door at constant speed. Find the friction.',
  'A car of mass 900 kg accelerates from rest at 2 m/s². The resistance is a quarter of its weight. Find the driving force.',
  'A block of mass 5 kg is pushed with a force of 40 N. The resistance is proportional to its speed. Find the acceleration.',
  'A car of mass 1000 kg has a driving force of 3000 N and a resistance of 500 N. Find the resultant force and the acceleration.',
  'A box of mass 10 kg on a rough floor is pushed with a force of 50 N. Find its acceleration.',
  'A lorry of mass 4000 kg accelerates from rest to 10 m/s in 8 s, then the resistance doubles. Find the new acceleration.',
]) { const s = setupFrom(q), r = s?.sketch && solveSketch(s.sketch); check(`left alone: ${q.slice(0, 60)}`, !s || !r?.ok, `${s?.setup} ${JSON.stringify((r?.answers || []).map((a) => a.value))}`); }
// a letter for a force nobody named never shows in the working
{ const s = setupFrom('A shopping trolley of mass 30 kg is pushed with a horizontal force of 45 N against a resistance of 15 N. Find its acceleration.'), r = solveSketch(s.sketch); check('a force that is not there is not written', r.steps.some((x) => /P - R = ma/.test(x.says)) && !r.steps.some((x) => /- F\b/.test(x.says)), JSON.stringify(r.steps.map((x) => x.says))); }
console.log(`${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
