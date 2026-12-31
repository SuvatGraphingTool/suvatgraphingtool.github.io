// scene2d.test.mjs — the 2D view draws things as themselves (js/render/flat.js, js/render/scene2d.js): every object
// of the library has an outline, a thing is never the wrong thing, and a scene paints wherever it is.
// Run: node test/scene2d.test.mjs

import { installDom, makeCanvas } from '../tools/stageshot/canvas2svg.mjs';
installDom('light');
const { flatOf, drawFlat } = await import('../js/render/flat.js');
const { objectOf, OBJECT_NAMES } = await import('../js/scene/objects.js');
const { kindOf, paintScene } = await import('../js/render/scene2d.js');
const { solve } = await import('../js/scene/ir.js');

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log(`  ✗ ${name}`); } };
const fin = (...x) => x.every((q) => typeof q === 'number' && Number.isFinite(q));

for (const n of OBJECT_NAMES) { const f = flatOf(objectOf(n)); ok(f && f.list.length && fin(...f.lo, ...f.hi) && f.hi[0] > f.lo[0] && f.hi[1] > f.lo[1] && f.list.every((q) => q.polys.length && q.polys.every((p) => p.every((a) => fin(...a)))), `${n}: an outline`); }
{ const c = makeCanvas(100, 100), g = c.getContext('2d'); ok(drawFlat(g, objectOf('cup'), 50, 90, 400) && /<path/.test(c.svg()), 'a cup is painted'); ok(drawFlat(g, { parts: [] }, 0, 0, 1) === false, 'nothing is not'); }

for (const [w, kind] of [['teapot', 'object'], ['sofa', 'object'], ['piano', 'object'], ['toy car', 'object'], ['car', 'car'], ['water jet', 'stream'], ['jet', 'plane'], ['crate', 'box'], ['wizard', 'person'], ['stone', 'ball'], ['football', 'football'], ['nut', 'object']]) ok(kindOf(w).kind === kind, `${w}: ${kind} (${kindOf(w).kind})`);
ok(kindOf('gromflap', { parts: [{ s: 'ball', d: [0.2, 0.2, 0.2], at: [0, 0.1, 0] }] }).kind === 'object', 'a thing nobody has listed: as the reader described it');

const P = { card: '#fff', ink: '#222', ball: '#ddd' }, level = (is, thing, o = {}) => ({ course: [{ piece: 'ground', is }], things: [{ id: 'a', ...thing }], asks: [{ q: 'speed', thing: 'a', at: 'end' }], ...o });
const paint = (scene, words) => { const r = solve(scene), c = makeCanvas(400, 280); if (!r.ok) return ''; const X = (x) => 60 + x * 20; X.inv = (p) => (p - 60) / 20; paintScene(c.getContext('2d'), 400, 280, { k: 20, X, Y: (y) => 230 - y * 20 }, { ...r, words }, 0.3, P, { tMax: r.run.end }); return c.svg(); };
const up = { is: 'hammer', launch: { speed: 5, dir: 'up' } };
ok(paint(level('ground', up, { g: 1.6 }), 'on the Moon').includes('#05070d'), 'the Moon has its black sky');
ok(!paint(level('ground', up), 'thrown up in a field').includes('#05070d'), 'a field does not');
const table = paint({ course: [{ piece: 'cliff', height: 0.8, is: 'table' }, { piece: 'ground' }], things: [{ id: 'a', is: 'teapot', start: { at: 'cliff.edge' }, launch: { speed: 1.5, angle: 0 } }], asks: [{ q: 'distance', thing: 'a' }] }, 'A teapot slides off a table');
ok(table.includes('#d09a62') && table.includes('#ece0d6'), 'a table in a room, and no cliff');
ok(paint({ course: [{ piece: 'cliff', height: 6 }, { piece: 'water' }], things: [{ id: 'a', is: 'stone', start: { at: 'cliff.edge' }, launch: { speed: 5, angle: 0 } }], asks: [{ q: 'time', thing: 'a' }] }, 'off a cliff into the sea').length > 2000, 'a cliff over the sea');

// the animals: the 3D's own models, side on, once they are here
{ const { mayBeAnimal, prepare, sideOf } = await import('../js/render/side.js'), { ANIMALS } = await import('../js/render/models3d/animals.js');
  ok(sideOf('cow') === null && kindOf('cow').kind !== 'animal', 'before the models are here: no animal yet, and no crash');
  ok(await prepare() === true, 'the models load');
  for (const n of Object.keys(ANIMALS)) ok(mayBeAnimal(n) && kindOf(n).kind === 'animal', `${n} is an animal in 2D`);
  for (const w of ['toy horse', 'teddy bear', 'computer mouse', 'person', 'cart', 'catapult', 'ramp', 'bullet', 'hotdog']) ok(kindOf(w).kind !== 'animal', `${w} is not`);
  const it = sideOf('cow'), c = makeCanvas(200, 200); it.draw(c.getContext('2d'), 100, 190, 150, { swing: 1 }); ok((c.svg().match(/<path/g) || []).length > 500, 'a cow is painted'); ok(sideOf('heifer') === it, 'and kept'); }

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
