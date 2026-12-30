// objects3d.test.mjs — ordinary things in ordinary places: a cup on a kitchen shelf is a cup, in a kitchen, and breaks.
import * as THREE from '../vendor/three/three.module.min.js';
import { OBJECTS, OBJECT_NAMES, objectOf } from '../js/scene/objects.js';
import { makeObjects, cleanSpec, reach } from '../js/render/objects3d.js';
import { makeHomes, roomKind } from '../js/render/homes3d.js';
import { makeBuildings, buildingOf } from '../js/render/buildings3d.js';
import { PETS, pet } from '../js/render/models3d/pets.js';
import { familyOf, sceneLike } from '../js/scene/like3d.js';
import { solve } from '../js/scene/ir.js';

let n = 0, bad = 0;
const ok = (c, what) => { n++; if (!c) { bad++; console.log('FAIL', what); } };
const std = (o) => new THREE.MeshStandardMaterial(o), mesh = (g, m) => new THREE.Mesh(g, m), at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const kit = { std, mesh, at, tex: null, TEX: null, tiled: (t) => t };
const boxOf = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
const finite = (o) => { let good = true; o.traverse((m) => { const p = m.geometry?.attributes?.position; if (p) for (let i = 0; i < p.array.length; i += 7) if (!Number.isFinite(p.array[i])) good = false; }); return good; };

const O = makeObjects(THREE, null);
for (const [k, s] of Object.entries(OBJECTS)) {
  const spec = cleanSpec(s); ok(spec, `${k}: a spec`); if (!spec) continue;
  const g = O.build(spec), b = boxOf(g), h = b.max.y - b.min.y;
  ok(finite(g), `${k}: every point a number`);
  ok(Math.abs(b.min.y) < 0.12 * Math.max(...spec.size) + 0.01, `${k}: stands on the floor (${b.min.y.toFixed(3)})`);
  ok(h > 0.5 * spec.size[1] && h < 1.6 * spec.size[1] + 0.02, `${k}: as high as it says (${h.toFixed(3)} for ${spec.size[1]})`);
}
for (const nm of OBJECT_NAMES) ok(objectOf(nm), `${nm}: found`);
ok(!cleanSpec({ parts: [{ s: 'nonsense' }] }) && !cleanSpec(null) && !cleanSpec({ parts: 'x' }), 'a bad description is no description');
ok(reach([{ s: 'box', d: [1, 2, 3], at: [0, 1, 0] }]).join() === '1,2,3', 'reach: a box');
{ const s = O.shards(cleanSpec(OBJECTS.cup)); s.at(1); const b = boxOf(s.o); ok(b.max.y < 0.12 && b.max.x - b.min.x > 0.1, 'a cup broken: its pieces flat on the floor and spread'); }

const H = makeHomes(THREE, kit);
for (const home of ['kitchen', 'living', 'bedroom', 'classroom', 'hall', 'warehouse']) for (const stand of [null, { what: 'shelf', x: 0, h: 1.5, L: 1 }, { what: 'table', x: 0, h: 0.75, L: 1.4 }]) { const g = H.home({ home, x0: -1, x1: 3, stand }); ok(finite(g) && g.children.length > 8, `${home}: furnished`); }
for (const [what, h] of [['kitchen shelf', 1.5], ['table', 0.75], ['desk', 0.8], ['worktop', 0.9], ['garden wall', 1.8], ['hedge', 1.4], ['fence', 1.5], ['conveyor belt', 1], ['wardrobe', 2], ['bed', 0.5], ['stairs', 2.6], ['chair', 0.45], ['piano', 1.2], ['thingummy', 1]]) {
  const b = boxOf(H.support({ what, x: 2, h, L: 1 })); ok(b.max.y > h - 0.03, `${what}: its top at ${h} (${b.max.y.toFixed(2)})`); ok(b.max.x < 2.3, `${what}: its edge where the thing leaves (${b.max.x.toFixed(2)})`);
}
ok(roomKind('a cup falls off a kitchen shelf') === 'kitchen' && roomKind('a teddy falls off a bed') === 'bedroom' && roomKind('a book on a school desk') === 'classroom' && roomKind('a basketball in a gym') === 'hall' && roomKind('a crate in a warehouse') === 'warehouse' && roomKind('a cushion') === 'living', 'the room is the words\' own');

for (const [what, h, kind, opening] of [['bedroom window', 4, 'house', 'window'], ['balcony', 9, 'flats', 'balcony'], ['skyscraper', 150, 'office', null], ['lighthouse', 25, 'lighthouse', null], ['Eiffel Tower', 300, 'eiffel', null], ['Leaning Tower of Pisa', 56, 'pisa', null], ['Big Ben', 90, 'clock', null], ['windmill', 14, 'windmill', null], ['chimney', 40, 'chimney', null], ['radio mast', 60, 'mast', null], ['barn', 5, 'barn', null], ['castle tower', 20, 'castle', null], ['roof', 18, 'flats', null], ['third floor window', 9, 'flats', 'window']]) {
  const q = buildingOf(what, h); ok(q.kind === kind && q.opening === opening, `${what}: ${kind}, not ${q.kind}`); if (kind === 'castle') continue;
  const g = makeBuildings(THREE, kit).build({ what: what.toLowerCase(), x: 5, h }); ok(g && finite(g), `${what}: built`); const b = boxOf(g); ok(b.max.y >= h - 0.05, `${what}: at least ${h} high (${b.max.y.toFixed(1)})`); ok(Math.abs(b.min.y) < 1.5, `${what}: on the ground`);
}
for (const [k, C] of Object.entries(PETS)) { const g = pet(THREE, C), b = boxOf(g.outer); ok(finite(g.outer) && g.legs.length === 4 && Math.abs(b.min.y) < 0.12 * C.H, `${k}: on its paws (${b.min.y.toFixed(3)} of ${C.H})`); }

const scene = (is, floor, thing, o = {}) => solve({ course: [{ piece: 'cliff', is }, { piece: 'ground', is: floor }], things: [{ id: 'a', is: thing, start: { at: 'cliff.edge' }, launch: { speed: 1 } }], asks: [{ q: 'time', thing: 'a', at: 'lands' }], ...o });
{ const r = scene('kitchen shelf', 'floor', 'cup'), L = sceneLike(r, { title: 'A cup is thrown from a kitchen shelf and hits the floor, where it shatters' }), P = L.scene.plan;
  ok(L.bodies[0].family === 'object' && L.bodies[0].breaks === 'shatter', 'the cup is a cup and breaks');
  ok(P.room?.home === 'kitchen' && P.room.stand?.what === 'kitchen shelf' && L.scene.backdrop === 'room', 'in a kitchen, off its shelf');
  ok(!L.scene.props.some((p) => ['tower', 'building', 'cliff', 'table'].includes(p.kind)) && !P.supports.length, 'no cliff, no tower'); }
{ const L = sceneLike(scene('garden wall', 'ground', 'watermelon'), { title: 'A watermelon rolls off a garden wall' }); ok(!L.scene.plan.room && L.scene.plan.stand?.what === 'garden wall', 'a garden wall is out of doors'); }
{ const L = sceneLike(scene('bedroom window', 'ground', 'teddy'), { title: 'A teddy is thrown from a bedroom window' }); ok(L.scene.plan.building && !L.scene.plan.room, 'thrown from a window: the house, from outside'); }
{ const L = sceneLike(scene('cliff', 'sea', 'stone'), { title: 'A stone is thrown from a cliff' }); ok(L.scene.plan.edgeKind === 'cliff' && !L.scene.plan.building && !L.scene.plan.room, 'a cliff is still a cliff'); }
ok(familyOf('car').family === 'car' && familyOf('toy car').family === 'object', 'a toy car is a small thing, a car is a car');
console.log(`${n - bad} of ${n} passed`); if (bad) process.exit(1);
