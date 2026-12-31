// places.test.mjs — what something is thrown from is drawn as what it is called: never a kitchen table for a lorry, nor a
// cliff for a ferris wheel (js/scene/vantage.js, and how js/scene/like3d.js chooses).
import { solve } from '../js/scene/ir.js';
import { sceneLike } from '../js/scene/like3d.js';
import { VANTAGES, vantageOf } from '../js/scene/vantage.js';
import { fitObstacle, libraryStand, obstacleOf } from '../js/scene/obstacle.js';
import { objectOf } from '../js/scene/objects.js';
import { extent } from '../js/render/objects3d.js';

let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('✗', m); } };
const planOf = (is, h, speed = 5) => { const title = `A stone is thrown horizontally from the top of a ${is} ${h} m high at ${speed} m/s.`;
  return sceneLike(solve({ asks: [], course: [{ piece: 'cliff', height: h, is }, { piece: 'ground' }], things: [{ id: 'h', is: 'stone', start: { at: 'cliff.edge' }, launch: { speed, angle: 0 } }] }), { title }).scene; };

/* each of its own: built in few parts, its edge at x = 0 and its top at `top` */
for (const k of VANTAGES) {
  const v = vantageOf(k === 'beam' ? 'balance beam' : k === 'lookout' ? 'lookout tower' : k); ok(v && v.name === k, `${k} is found by its name (${v?.name})`); if (!v?.parts.length) continue;
  const E = extent(v.parts); ok(v.parts.length <= 60, `${k}: ${v.parts.length} parts`); ok([...E.lo, ...E.hi].every(Number.isFinite), `${k}: every number is one`);
  ok(E.lo[0] < -0.05 && E.hi[1] >= v.top * 0.97, `${k}: it stands to the left of its edge and is as high as it says (${E.hi[1].toFixed(2)} of ${v.top})`);
}

/* the words people use */
const IS = { 'back of a lorry': 'lorry', 'roof of a bus': 'bus', 'loading bay': 'loading bay', stage: 'stage', pier: 'pier', jetty: 'pier', 'harbour wall': 'quay', 'big wheel': 'ferris wheel', 'ferris wheel': 'ferris wheel', 'oil rig': 'oil rig', dam: 'dam', haystack: 'haystack', treehouse: 'treehouse',
  'football stand': 'football stand', 'castle wall': 'castle wall', battlements: 'castle wall', pyramid: 'pyramid', 'sand dune': 'sand dune', 'water tower': 'water tower', crane: 'crane', 'lifeguard chair': 'lifeguard chair', gate: 'gate', statue: 'statue', 'roller coaster': 'roller coaster', 'railway platform': 'railway platform',
  'multi-storey car park': 'multi-storey', 'zip wire tower': 'lookout', 'control tower': 'control tower', 'cable car': 'cable car', 'parked car': 'car', crossbar: 'goalpost', helicopter: 'afloat', 'hot air balloon': 'afloat', drone: 'afloat' };
for (const [is, name] of Object.entries(IS)) {
  ok(vantageOf(is)?.name === name, `${is} → ${name} (${vantageOf(is)?.name})`);
  for (const h of [1.3, 6, 25]) { const s = planOf(is, h), p = s.plan; ok(p.stand && !p.building, `${is}, ${h} m: stands there itself`);
    // the camera is above the ground and not lost far off, whatever the height
    const c = s.cam.place?.({ aspect: 1.6, t: 0.3 }) || (typeof s.cam === 'function' ? s.cam({ aspect: 1.6, t: 0.3 }) : s.cam); if (c?.pos) { const w = p.frame.x1 - p.frame.x0, hh = p.frame.y1 - p.frame.y0; ok(c.pos[1] > 0 && c.r < 4.5 * Math.max(w, hh, 4), `${is}, ${h} m: framed (${c.r.toFixed(0)} m off for ${Math.max(w, hh).toFixed(0)} m)`); } }
}
/* and what was right stays as it was */
for (const is of ['cliff', 'sea cliff', 'waterfall']) ok(!vantageOf(is) && !planOf(is, 30).plan.stand, `${is} is a cliff`);
for (const is of ['bridge', 'diving board', 'window', 'table', 'tree', 'building', 'snooker table', 'tower']) ok(!vantageOf(is), `${is} is not one of these`);
ok(planOf('tall building', 30).plan.building, 'a building is a building'); ok(objectOf('fridge') && planOf('fridge', 1.7).plan.kind === 'lab', 'a fridge is in its kitchen');
/* what stands in the way, over it or into it (js/scene/obstacle.js) */
const WAY = { tree: 'tree', 'oak tree': 'tree', wall: 'wall', 'garden wall': 'wall', 'brick wall': 'wall', hedge: 'hedge', fence: 'fence', bus: 'bus', 'two buses': 'bus', 'row of parked cars': 'car', 'police car': 'car', lorry: 'lorry', caravan: 'object', bush: 'object', hurdle: 'object', 'high jump bar': 'object', 'volleyball net': 'object', 'rugby posts': 'object', bonfire: 'object', 'fire engine': 'object', skip: 'object', snowman: 'object', greenhouse: 'object', 'garden shed': 'object', 'washing line': 'object', target: 'object', tractor: 'object',
  horse: 'creature', cow: 'creature', elephant: 'creature', person: 'person', goalkeeper: 'person', 'three people': 'person', defender: 'person', goal: 'vantage', crossbar: 'vantage', 'castle wall': 'vantage', haystack: 'vantage', tent: 'vantage', lamppost: 'vantage', statue: 'vantage', boulder: 'vantage', 'football stand': 'vantage', river: 'water', pond: 'water', ditch: 'hollow', bunker: 'hollow', house: 'building', barn: 'building', church: 'building', building: 'building', table: 'table', box: 'box', container: 'box' };
for (const [is, how] of Object.entries(WAY)) { const o = obstacleOf(is); ok(o.how === how, `${is} in the way → ${how} (${o.how})`); if (o.how === 'object') { ok(o.o.parts?.length <= 60 && o.o.size?.length === 3, `${is}: a model`); const F = fitObstacle(o.o.size, 1, 2); ok(Math.abs(F.k * o.o.size[1] - 2) < 1e-9, `${is}: exactly as high as it is said to be`); } }
ok(obstacleOf('two buses').row === 2 && obstacleOf('row of parked cars').row === true, 'as many as are said');
/* a word inside another is not that word: police is not ice, a bush is not a bus, a skip is not a ski */
const boxed = (is) => sceneLike(solve({ asks: [], course: [{ piece: 'ground', length: 20 }, { piece: 'box', id: 'b', is, gap: 0, length: 2, height: 1.5 }, { piece: 'ground' }], things: [{ id: 'b1', is: 'football', start: { at: 'ground.start' }, launch: { speed: 22, angle: 45 } }] }), { title: `A ball is kicked over a ${is}` }).scene.plan;
for (const is of ['police car', 'bush', 'skip', 'icebox', 'rice cooker']) ok(boxed(is).kind === 'field' && !boxed(is).snow, `over a ${is}: on grass`);
for (const is of ['fridge', 'elephant', 'piano', 'wheelie bin']) ok(libraryStand(is), `${is} can be stood on`);
console.log(`${n - bad}/${n} places`); if (bad) process.exit(1);
