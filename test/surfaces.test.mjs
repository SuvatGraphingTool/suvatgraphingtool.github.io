// surfaces.test.mjs — what a slope is made of, and what the ground is, by name: no crash, the engine's own line, the right place.
import { solve } from '../js/scene/ir.js';
import { sceneLike } from '../js/scene/like3d.js';
import { placeOf } from '../js/render/places3d.js';
import { roomKind } from '../js/render/homes3d.js';
import { carriesOn, slideParts, slopeOf, slopeParts } from '../js/scene/surface.js';
import { objectOf } from '../js/scene/objects.js';

let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('  ✗', m); } };
const down = (is, thing, angle, length) => { const r = solve({ asks: [], course: [{ piece: 'slope', is, angle, length }, { piece: 'ground' }], things: [{ id: 'x', is: thing, start: { at: 'slope.top' } }] }); ok(r.ok, `${thing} down a ${is} is worked out`); return sceneLike(r, { title: `A ${thing} slides from rest down a ${is} ${length} m long at ${angle}° to the horizontal.` }).scene.plan; };
const along = (is, thing, u, s) => { const r = solve({ asks: [], course: [{ piece: 'ground', is }], things: [{ id: 'x', is: thing, start: { at: 'ground.start' }, moves: { speed: u, accel: (-u * u) / 2 / s, until: 'stops' } }] }); ok(r.ok, `${thing} along a ${is} is worked out`); return sceneLike(r, { title: `A ${thing} moves along a ${is} at ${u} m/s and slows to rest in ${s} m.` }).scene.plan; };

// each kind: its parts are numbers, few enough, and its foot and its top are on the line the engine has
const KIND = { plank: 'plank', 'wooden ramp': 'plank', 'conveyor belt': 'conveyor', treadmill: 'conveyor', bannister: 'bannister', banister: 'bannister', 'tree trunk': 'trunk', 'glass sheet': 'glass', 'sheet of glass': 'glass', 'drain pipe': 'gutter', gutter: 'gutter', seesaw: 'seesaw', 'table top': 'table', 'bowling lane': 'lane', slipway: 'slipway', 'sand dune': 'dune', 'wheelchair ramp': 'access', 'loading ramp': 'loading', 'flight of steps': 'stairs' };
for (const [is, kind] of Object.entries(KIND)) {
  ok(slopeOf(is) === kind, `${is} → ${kind} (${slopeOf(is)})`);
  for (const [L, deg] of [[0.8, 30], [3, 12], [9, 40], [25, 8]]) {
    const D = slopeParts(is, { L, deg, wide: 0.4 }); ok(D && D.parts.length <= 60, `${is} ${L} m at ${deg}°: ${D?.parts.length} parts`);
    ok(!/null|NaN/.test(JSON.stringify(D.parts)), `${is} ${L} m at ${deg}°: every number is one`);
  }
}
for (const is of ['smooth plane', 'rough inclined plane', 'hill', 'grassy hill', 'ski slope', 'ice slope', 'roof', 'road', 'country lane', 'railway track', 'bobsleigh track', 'roller coaster track', 'mountain side', 'snowy bank', 'playground slide']) ok(!slopeOf(is), `${is} is none of these (${slopeOf(is)})`);
for (const is of ['playground slide', 'water slide', 'chute', 'roof']) ok(!/null|NaN/.test(JSON.stringify(slideParts(is, { L: 5, deg: 30 }).parts)), `${is} flat on`);
ok(slideParts('hill', {}) === null, 'a hill is not a slide');
ok(carriesOn({ from: [0, 2], to: [3, 0] }, [{ from: [-2, 2], to: [0, 2] }]) && !carriesOn({ from: [0, 2], to: [3, 0] }, [{ from: [3, 0], to: [9, 0] }]), 'a slope from a level top carries on; one from nothing leans');

// long hills were a crash: a ball has no size of its own yet when the camera is chosen
for (const [is, thing, a, L] of [['grassy hill', 'ball', 12, 40], ['mountain side', 'boulder', 30, 80], ['hill', 'stone', 5, 100], ['driveway', 'marble', 4, 20], ['driveway', 'skateboard', 6, 15]]) ok(down(is, thing, a, L).things.length === 1, `a ${thing} down a ${is}`);
for (const [is, thing, a, L, home] of [['conveyor belt', 'suitcase', 15, 5, 'warehouse'], ['bannister', 'boy', 35, 4, 'living'], ['treadmill', 'ball', 8, 2, 'hall'], ['bowling lane', 'bowling ball', 2, 18, 'alley'], ['glass sheet', 'water droplet', 30, 1, 'kitchen'], ['plank', 'book', 25, 2, 'warehouse']]) { const p = down(is, thing, a, L); ok(p.indoor && p.room?.home === home, `a ${is} is indoors: ${home} (${p.room?.home})`); }
{ const p = down('sand dune', 'sledge', 25, 20); ok(!p.snow && p.place === 'desert', `a sledge down a dune is on sand (${p.snow}, ${p.place})`); ok(down('ski slope', 'sledge', 20, 60).snow, 'a sledge down a ski slope is on snow'); }

// the ground said beats the game the ball is for
const PLACES = { 'sandy beach': ['football', 'beach'], 'wet sand': ['bucket', 'beach'], 'running track': ['sprinter', 'track'], velodrome: ['cyclist', 'velodrome'], 'football pitch': ['football', 'pitch'], 'ice rink': ['puck', 'ice'], desert: ['camel', 'desert'], lawn: ['football', null], moon: ['lunar rover', 'moon'] };
for (const [is, [thing, want]] of Object.entries(PLACES)) { const p = along(is, thing, 4, 12); ok((p.place || null) === want, `a ${thing} on a ${is} → ${want} (${p.place})`); }
const HOMES = { 'bowling alley': ['bowling ball', 'alley', 5, 12], carpet: ['toy car', 'living', 2, 3], 'supermarket aisle': ['shopping trolley', 'shop', 3, 8], corridor: ['suitcase', 'corridor', 3, 10], 'snooker table': ['snooker ball', 'games', 1.5, 2], 'kitchen floor': ['mouse', 'kitchen', 2, 4], 'gym floor': ['medicine ball', 'hall', 4, 8] };
for (const [is, [thing, home, u, s]] of Object.entries(HOMES)) { const p = along(is, thing, u, s); ok(p.room?.home === home, `a ${thing} on a ${is} is in: ${home} (${p.room?.home})`); }
ok(roomKind('workshop') !== 'shop', 'a workshop is not a shop'); ok(placeOf('beach ball on a lawn', {}) !== 'beach', 'a beach ball does not make a beach');

ok(along('cobbled street', 'horse and cart', 4, 12).things[0].cart, 'a horse and cart has its cart'); ok(!along('field', 'horse', 4, 12).things[0].cart, 'a horse has none');
ok(objectOf('log')?.parts.length > 3, 'a log is a log');
{ const p = down('glass sheet', 'water droplet', 30, 1); ok(p.things[0].family === 'object', `a water droplet is a drop, not a jet (${p.things[0].family})`); }

console.log(`${n - bad}/${n} surfaces`); process.exit(bad ? 1 : 0);
