// What the words of a question call for is what is in the picture: a crane for a crane, a horse under a knight, a roof
// for a roof, the skates on a cow, the hole a mouse runs to. Node only: the plan, not the pixels.
import assert from 'node:assert/strict';
import { solve } from '../js/scene/ir.js';
import { sceneLike, familyOf } from '../js/scene/like3d.js';
import { read } from '../js/scene/reader.js';

const like = (title, scene) => { const r = solve(scene); assert.ok(r.ok, `${title}: ${r.reason || ''}`); const l = sceneLike(r, { title }); assert.ok(l, title); return { l, plan: l.scene.plan, r }; };
const through = async (text, reply) => { const q = await read(text, async () => JSON.stringify(reply)); assert.ok(q.ok, `${text}: ${q.reason || JSON.stringify(q).slice(0, 200)}`); return q.reply; };
let n = 0; const ok = (v, what) => { assert.ok(v, what); n += 1; };

// a sack let go by a crane, read as pushed off a cliff nobody mentioned
{
  const title = 'A crane drops a 50 kg sack from a height of 20 m. Find its kinetic energy as it hits the ground.';
  const reply = { scene: { course: [{ piece: 'cliff', height: 20 }, { piece: 'ground' }], things: [{ id: 'sack', is: 'sack', mass: 50, start: { at: 'cliff.edge' } }], asks: [{ q: 'kinetic energy', thing: 'sack', at: 'lands' }] } };
  const out = await through(title, reply), { plan, r } = like(title, out.scene);
  ok(!plan.standsUp, 'a crane: no cliff');
  ok(plan.cranes.length === 1 && Math.abs(plan.cranes[0].pivot[1] - 26.5) < 1e-6, 'a crane: it stands there, its hook over the sack');
  ok(Math.abs(r.answers[0].value - 50 * 9.8 * 20) < 5, 'a crane: the energy is the same as it was');
  const c2 = { scene: { course: [{ piece: 'cliff', height: 20 }, { piece: 'ground' }], things: [{ id: 'sack', is: 'sack', mass: 50, start: { at: 'cliff.edge' } }], asks: [{ q: 'speed', thing: 'sack', at: 'lands' }] } };
  const kept = await through('A crane on the edge of a cliff drops a sack from 20 m up.', c2);
  ok(kept.scene.course[0].piece === 'cliff', 'a cliff that is mentioned stays');
}
// two knights on horseback
{
  const { plan } = like('A knight on horseback gallops at 12 m/s towards another knight who gallops at 10 m/s.', { course: [{ piece: 'ground', is: 'field' }], things: [{ id: 'knightA', is: 'knight', moves: { speed: 12 } }, { id: 'knightB', is: 'knight', start: { at: 'ground.start', along: 110 }, moves: { speed: 10, dir: 'back' } }], asks: [{ q: 'time', thing: 'knightA', at: 'meet', with: 'knightB' }] });
  ok(plan.things.every((b) => b.family === 'creature' && b.noun === 'horse' && b.mounted === 'knight rider'), 'knights: each on a horse');
  const walk = like('A knight throws a stone at 12 m/s.', { course: [{ piece: 'ground' }], things: [{ id: 'knight', is: 'knight', moves: { speed: 2, until: 3 } }], asks: [] });
  ok(!walk.plan.things[0].mounted, 'a knight on foot has no horse');
}
// a roof is a roof; the roller skates are on; the mouse has a hole to run to, and the film lasts until it gets there
{
  const { plan } = like('A snowman of mass 80 kg slides down an icy roof.', { course: [{ piece: 'slope', angle: 35, length: 6, is: 'roof' }], things: [{ id: 'snowman', is: 'snowman', mass: 80, start: { at: 'slope.top' }, story: [{ do: 'slide', on: 'slope', until: 'end' }] }], asks: [] });
  ok(plan.shapes[0].is === 'roof', 'a roof: the slope is called one');
  const cow = like('A cow on roller skates is pushed along a level road.', { course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'cow', is: 'cow', mass: 500, moves: { speed: 0, force: 200, until: 10 } }], asks: [] });
  ok(cow.plan.things[0].skates === 'wheels', 'the cow has its skates on');
  const m = like('A mouse runs at 3 m/s. The mouse hole is 12 m ahead of the mouse. How long does it take to reach the hole?', { course: [{ piece: 'ground' }], things: [{ id: 'mouse', is: 'mouse', start: { at: 'ground.start', along: 12 }, moves: { speed: 3 } }], asks: [{ q: 'time', thing: 'mouse', at: { distance: 12 } }] });
  ok(Math.abs(m.plan.hole.x - 24) < 1e-9, 'the mouse hole is where the question puts it');
  ok(Math.abs(m.l.tMax - 4) < 1e-6, 'the film lasts until the mouse is there');
}
// Mars: a shelf of rock on Mars, not a grass cliff; the rover is a rover
{
  const { plan } = like('A Mars rover drives off a ledge 1.85 m high at 2 m/s.', { g: 3.7, course: [{ piece: 'cliff', height: 1.85, is: 'ledge' }, { piece: 'ground' }], things: [{ id: 'rover', is: 'rover', start: { at: 'cliff.edge' }, launch: { speed: 2, angle: 0 } }], asks: [] });
  ok(plan.place === 'mars' && plan.ledge?.h === 1.85, 'Mars: a ledge of its own rock');
  ok(familyOf('rover').family === 'object' && familyOf('vending machine').family === 'object', 'a rover and a vending machine have shapes of their own');
}
console.log(`faithful: ${n} of ${n}`);
// what an engine gives: its force, resistance and all, and the power and the work of it
{
  const car = (m, asks, mass = 1000, g = 9.8) => solve({ g, course: [{ piece: 'ground', is: 'road' }], things: [{ id: 'car', is: 'car', mass, moves: m }], asks: asks.map((q) => ({ q, thing: 'car' })) }).answers.map((q) => q.value), near = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-4 * Math.max(1, Math.abs(b[i])));
  assert.ok(near(car({ speed: 25, accel: 0, resistance: 600 }, ['power', 'driving force']), [15000, 600]), 'a car at a steady 25 m/s against 600 N: 15 kW');
  assert.ok(near(car({ speed: 0, force: 2000, resistance: 500, until: 10 }, ['driving force', 'power', 'work', 'acceleration']), [2000, 30000, 150000, 1.5]), 'a 2000 N engine for 10 s');
  assert.ok(near(car({ speed: 20, accel: -4, resistance: 300, until: 'stops' }, ['braking force']), [3700]), 'brakes: what the road does not do');
  assert.ok(near(car({ speed: 2, accel: 0, until: 10, dir: 'up' }, ['power', 'work', 'tension'], 60, 10), [1200, 12000, 600]), 'lifted at a steady 2 m/s');
  console.log('faithful: an engine’s force, power and work, 4 of 4');
}
// a parachutist: falls free, opens the canopy, comes down steadily and stops when they are down
{
  const title = 'A parachutist falls freely from 300 m for 4 s, then opens the parachute and comes down at a steady 6 m/s.';
  const { r, plan } = like(title, { g: 10, course: [{ piece: 'ground' }], things: [{ id: 'parachutist', is: 'parachutist', mass: 80, start: { air: 300 }, story: [{ do: 'fall', until: 4 }, { do: 'descend', speed: 6, until: 'lands' }] }], asks: [{ q: 'time', thing: 'parachutist', at: 'lands' }] });
  assert.ok(Math.abs(r.answers[0].value - (4 + 220 / 6)) < 1e-6, `parachutist lands: ${r.answers[0].value}`);
  assert.equal(plan.things[0].family, 'skydiver');
  const s = solve({ course: [{ piece: 'ground' }], things: [{ id: 'p', is: 'parachutist', start: { air: 40 }, moves: { speed: 5, accel: 0, dir: 'down' } }], asks: [{ q: 'time', thing: 'p', at: 'lands' }] });
  assert.ok(Math.abs(s.answers[0].value - 8) < 1e-6, 'a steady descent ends on the ground');
  console.log('faithful: a parachutist, 3 of 3');
}
// a flying saucer over the cow it lifts, which it does not let fall; a genie on his carpet; a skate ramp; straight up is solid
{
  const cow = like('A UFO lifts a cow of mass 600 kg from rest off a field with a constant upward force of 7000 N. How high is the cow after 6 s?', { course: [{ piece: 'ground', is: 'field' }], things: [{ id: 'cow', is: 'cow', mass: 600, moves: { speed: 0, dir: 'up', force: 7000, until: 6 } }], asks: [{ q: 'height', thing: 'cow', at: { time: 6 } }] });
  assert.ok(Math.abs(cow.r.answers[0].value - 0.5 * (7000 / 600 - 9.8) * 36) < 1e-6 && Math.abs(cow.l.tMax - 6) < 1e-6, 'the cow is held at the end');
  assert.ok(cow.plan.saucer?.y > cow.plan.things[0].pos(6).y, 'the saucer is over it');
  assert.ok(!cow.l.bodies[0].line, 'straight up is a solid line');
  const genie = like('A genie flying level on a magic carpet at 10 m/s, 44.1 m above the desert, drops his lamp.', { course: [{ piece: 'ground', is: 'desert' }], things: [{ id: 'genie', is: 'genie', start: { air: 44.1 }, moves: { speed: 10 } }, { id: 'lamp', is: 'lamp', start: { in: 'genie' }, release: 0 }], asks: [{ q: 'distance', thing: 'lamp', at: 'lands', from: 'start' }] });
  assert.ok(genie.plan.things.some((b) => b.noun === 'genie on a carpet' && b.obj), 'the genie is on his carpet');
  console.log('faithful: a saucer, a genie, 4 of 4');
}
// what goes into something and stops (or comes out), a length and back, a swing let go from a height, a net's own thickness
{
  const { setupFrom } = await import('../js/scene/setups.js'), { solveSketch } = await import('../js/scene/sketch.js'), { read } = await import('../js/scene/reader.js'), { sketchLike } = await import('../js/render/sketch3d.js');
  const ask = (q) => { const k = setupFrom(q); return k && (k.sketch ? solveSketch(k.sketch) : solve(k.scene)); }, near = (a, b, m) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${m}: ${a} not ${b}`);
  const Q = 'An arrow of mass 0.05 kg hits a target at 60 m/s and goes 0.15 m into it. Find the average resistance of the target.', a = ask(Q);
  near(a.answers[0].value, 600, 'the arrow'); assert.equal(sketchLike(a, { title: Q, text: Q })?.id, 'sketch:goes_into');
  near(ask('A bullet of mass 0.01 kg passes through a plank 5 cm thick. It goes in at 400 m/s and emerges at 250 m/s. Find the average resistance of the wood.').answers[0].value, 9750, 'through a plank');
  const swim = 'A swimmer swims one length of a 50 m pool in 40 s, turns, and swims back in 45 s. Find her average speed for the whole swim.', w = ask(swim); near(w.answers[0].value, 100 / 85, 'there and back');
  assert.equal(sceneLike(w, { title: swim }).scene.plan.place, 'pool');
  const say = async (q, scene) => (await read(q, async () => JSON.stringify({ restate: q, scene }))).result.answers[0].value;
  near(await say('A girl on a swing is let go from rest 0.8 m above the lowest point. Using g = 10 N/kg, what is her greatest speed?', { g: 10, course: [{ piece: 'ground' }], things: [{ id: 'girl', is: 'girl', start: { hangs: 'swing' }, story: [{ do: 'swing', on: 'swing', until: 'bottom' }] }], links: [{ id: 'swing', is: 'string', holds: 'girl', angle: 42.9 }], asks: [{ q: 'speed', thing: 'girl', at: 'bottom' }] }), 4, 'the swing');
  const net = await say('A tennis ball is hit horizontally at 45 m/s from a height of 2.5 m. The net is 12 m away and 0.9 m high. By how much does the ball clear the net?', { course: [{ piece: 'cliff', height: 2.5, is: 'table' }, { piece: 'box', is: 'net', gap: 12, length: 0.5, height: 0.9 }, { piece: 'ground' }], things: [{ id: 'ball', is: 'tennis ball', start: { at: 'cliff.edge' }, launch: { speed: 45, angle: 0 } }], asks: [{ q: 'clearance', thing: 'ball', over: 'net' }] });
  assert.ok(Math.abs(net - 1.2516) < 0.005, `over the net by ${net}`);
  console.log('faithful: arrows, lengths, swings and nets, 7 of 7');
}
// who somebody is, what they ride, what they were fired from, what they clear and what they land in
{
  const { isPerson, dressOf } = await import('../js/scene/people.js'); let k = 0; const yes = (v, m) => { assert.ok(v, m); k += 1; };
  for (const w of ['zombie', 'mermaid', 'lollipop lady', 'violinist', 'fireman', 'electrician', 'sumo wrestler', 'human cannonball']) yes(isPerson(w) && familyOf(w).family === 'person', `${w} is somebody`);
  for (const w of ['snowman', 'robin', 'elephant', 'crate', 'bat']) yes(familyOf(w).family !== 'person', `${w} is not somebody`);
  yes(familyOf('police motorcycle').family === 'motorbike' && familyOf('motorcyclist').family === 'motorbike' && familyOf('police car').family === 'car', 'a police motorcycle is a motorcycle');
  yes(familyOf('water skier').family === 'person' && familyOf('skier').family === 'skier', 'a water skier is not on snow'); yes(dressOf('giant').tall > 2 && dressOf('person').wears === null, 'a giant is tall, a person is plain');
  const field = [{ piece: 'ground', is: 'field' }], fired = (t, is, by) => like(t, { course: field, things: [{ id: 'x', is, launch: { speed: 15, angle: 50, ...(by ? { by } : {}) } }], asks: [] }).plan;
  const clown = fired('A clown is fired from a cannon at 15 m/s at 50° and lands in a net at the same height.', 'clown'); yes(clown.things[0].by === 'cannon' && clown.pieces.some((q) => q.kind === 'net' && Math.abs(q.x - clown.things[0].pos(99).x) < 1e-6), 'a cannon, and a net where he lands');
  yes(fired('A knight fires a pig from a trebuchet.', 'pig', 'trebuchet').pieces.some((q) => q.kind === 'trebuchet'), 'a trebuchet'); yes(!fired('A ball is kicked into the goal net.', 'football').pieces.some((q) => q.kind === 'net'), 'a goal has its own net');
  const bus = like('A motorcyclist rides off a ramp 2.5 m high at 20 m/s over a row of buses.', { course: [{ piece: 'cliff', height: 2.5, is: 'ramp' }, { piece: 'ground', is: 'road' }], things: [{ id: 'r', is: 'motorcyclist', start: { at: 'cliff.edge' }, launch: { speed: 20, angle: 0 } }], asks: [] }).plan.pieces.find((q) => q.kind === 'row'); yes(bus?.xs.length > 1 && bus.z < -4, 'buses the flight would not clear stand beside it');
  const hippo = like('A wizard riding a flying hippo at 18 m/s.', { course: field, things: [{ id: 'w', is: 'wizard riding a flying hippo', start: { air: 30 }, moves: { speed: 18, until: 2 } }], asks: [] }).plan.things[0]; yes(hippo.riderWho === 'wizard' && hippo.winged && hippo.family === 'creature', 'the wizard is on the hippo');
  const sled = like('A bobsleigh is pushed from rest.', { course: [{ piece: 'ground', is: 'ice track' }], things: [{ id: 'b', is: 'bobsleigh', moves: { speed: 0, accel: 1.5, until: 4 } }], asks: [] }).plan; yes(!sled.road && !sled.place && sled.things[0].obj && sled.pieces.some((q) => q.kind === 'iceTrack'), 'an ice track is not a road');
  const slid = like('A child slides from rest down a playground slide.', { course: [{ piece: 'slope', angle: 35, length: 4, is: 'playground slide' }, { piece: 'ground' }], things: [{ id: 'c', is: 'child', start: { at: 'slope.top' } }], asks: [] }).plan; yes(slid.things[0].sits > 0 && slid.pieces.some((q) => q.kind === 'slide'), 'sat on a slide');
  console.log(`faithful: people, riders, launchers and nets, ${k} of ${k}`);
}
