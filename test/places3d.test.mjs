// places3d.test.mjs — where a scene happens (js/render/places3d.js, js/scene/like3d.js): the Moon, an ice rink, a pond, a
// garden path, a pitch…, each found from the question's own words or its g; who rides what; how the camera keeps up;
// and coasting for ever on smooth level ground, which must stay a few seconds long. Run: node test/places3d.test.mjs

import { placeOf, PLACE } from '../js/render/places3d.js';
import { solve } from '../js/scene/ir.js';
import { sceneLike, familyOf } from '../js/scene/like3d.js';

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log(`  ✗ ${name}`); } };

for (const [words, o, want] of [
  ['an astronaut on the moon throws a hammer', { g: 1.6 }, 'moon'], ['a stone is thrown', { g: 1.6 }, 'moon'], ['a rover on mars drops a rock', { g: 3.7 }, 'mars'],
  ['a curling stone slides', {}, 'ice'], ['an ice hockey puck', {}, 'ice'], ['a frog on a lily pad', {}, 'pond'], ['a golf ball is hit', {}, 'golf'], ['a football is kicked', {}, 'pitch'],
  ['a ball on the beach', {}, 'beach'], ['a camel in the desert', {}, 'desert'], ['a snail crawls', { small: true }, 'garden'], ['a stone is thrown', {}, null], ['a ball rolls down a slope', {}, null],
]) ok(placeOf(words, o) === want, `“${words}” is ${want} (${placeOf(words, o)})`);
ok(Object.keys(PLACE).length === 12, 'every place says its ground');

const like = (scene, title) => { const r = solve(scene); return r.ok === false ? null : sceneLike(r, { title }); };
const level = (things, asks, more = {}) => ({ course: [{ piece: 'ground' }], things, asks, ...more });

// straight up on the Moon: the hammer is in the picture all the way
{ const L = like(level([{ id: 'hammer', is: 'hammer', launch: { speed: 8, dir: 'up' } }], [{ q: 'height', thing: 'hammer', at: 'top' }], { g: 1.6 }), 'An astronaut on the Moon throws a hammer straight up at 8 m/s.');
  ok(L?.scene.plan.place === 'moon' && L.scene.mood === 'moon', 'the Moon: its own ground and its black sky');
  const F = L.scene.plan.frame; ok(F.y1 > 20 && F.y1 < 26, `the frame holds the top of the flight, 20 m up (${F.y1})`);
  const near = L.scene.cam.place({ t: 0 }), far = L.scene.cam.place({ t: L.tMax / 2 }); ok(near.r < far.r * 0.6, `the camera starts close and draws back (${near.r.toFixed(1)} m, ${far.r.toFixed(1)} m)`); }

// a long run: the camera goes with it
{ const L = like(level([{ id: 'a', is: 'cheetah', moves: { speed: 30 } }, { id: 'b', is: 'antelope', start: { at: 'ground.start', along: 40 }, moves: { speed: 22 } }], [{ q: 'time', thing: 'a', at: 'meet', with: 'b' }]), 'A cheetah chases an antelope.');
  const a = L.scene.cam.place({ t: 0 }), z = L.scene.cam.place({ t: L.tMax }); ok(z.look[0] > a.look[0] + 60, 'the camera runs with the chase'); ok(z.r < a.r * 0.7, 'and closes in as one catches the other'); }

// who rides what, and which trolley
{ const L = like(level([{ id: 'c', is: 'cyclist', moves: { speed: 0, accel: 1.5, until: 6 } }], [{ q: 'speed', thing: 'c', at: 'end' }]), 'A cyclist starts from rest.'), b = L.bodies[0];
  ok(b.rider && b.board === 'bicycle' && b.family === 'object', 'a cyclist has a bicycle'); }
{ const t = (title) => like(level([{ id: 'trolley', is: 'trolley', mass: 20, moves: { speed: 0, accel: 1, until: 3 } }], [{ q: 'speed', thing: 'trolley', at: 'end' }]), title).bodies[0].noun;
  ok(t('A shopping trolley is pushed') === 'shopping trolley' && t('A trolley runs along a track') === 'dynamics trolley', 'a shopping trolley is not a laboratory one'); }
for (const n of ['pirate', 'swimmer', 'Santa', 'knight', 'old man', 'teacher']) ok(familyOf(n).family === 'person', `${n} is drawn as a person`);
for (const n of ['hammer', 'bowling ball', 'car']) ok(familyOf(n).family !== 'person', `${n} is not`);

// over the sea: a plank is a ship's, an icy ledge is ice, a cliff is a cliff
for (const [is, title, want] of [['plank', 'A pirate steps off the plank.', 'ship'], ['ledge', 'A penguin slides off an icy ledge.', 'ice'], ['cliff', 'A stone is thrown from a cliff.', 'cliff']]) {
  const L = like({ course: [{ piece: 'cliff', height: 5, is }, { piece: 'water', is: 'sea' }], things: [{ id: 'x', is: 'stone', start: { at: 'cliff.edge' }, launch: { speed: 3, angle: 0 } }], asks: [{ q: 'time', thing: 'x', at: 'lands' }] }, title);
  ok(L?.scene.plan.edgeKind === want, `“${title}” leaves a ${want} (${L?.scene.plan.edgeKind})`); if (want !== 'cliff') ok(!L.scene.props.length, `and no tower stands on the ${want}`); }

// smooth level ground goes on for ever; the run does not
{ const L = like({ course: [{ piece: 'slope', angle: 20, length: 50 }, { piece: 'ground' }], things: [{ id: 's', is: 'snowboarder', start: { at: 'slope.top' } }], asks: [{ q: 'speed', thing: 's', at: 'end' }], set: [{ kind: 'snow' }] }, 'A snowboarder slides down a smooth slope.');
  ok(L.tMax < 15 && L.scene.plan.box.xHi < 400, `coasting stops being followed after a few seconds (${L.tMax.toFixed(1)} s, ${L.scene.plan.box.xHi.toFixed(0)} m)`);
  ok(Math.abs(L.bodies[0].speed(L.tMax) - Math.sqrt(2 * 9.8 * 50 * Math.sin(Math.PI / 9))) < 0.1, 'at the speed it reached the bottom with'); }

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
