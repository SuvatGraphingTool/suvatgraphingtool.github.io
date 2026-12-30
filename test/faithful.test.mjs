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
