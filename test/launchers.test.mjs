// launchers.test.mjs — whoever and whatever sets a thing off (js/scene/launcher.js), and two that collide drawn side by
// side (js/scene/beside.js): what the words make of it, that both reach the 3D's plan, and that ordinary questions get neither.
import { launcherOf } from '../js/scene/launcher.js';
import { besideOf } from '../js/scene/beside.js';
import { obstacleOf } from '../js/scene/obstacle.js';
import { objectOf } from '../js/scene/objects.js';
import { vantageOf } from '../js/scene/vantage.js';
import { placeOf } from '../js/render/places3d.js';
import { solve } from '../js/scene/ir.js';
import { sceneLike } from '../js/scene/like3d.js';

let pass = 0, fail = 0;
const ok = (c, what) => { if (c) pass++; else { fail++; console.log('  FAIL', what); } };

const IS = [
  ['An arrow is fired from a bow at 30 m/s at 40° above the horizontal.', 'arrow', 'bow'], ['An archer shoots an arrow horizontally at a target.', 'arrow', 'bow'], ['A bolt is fired from a crossbow at 40 m/s.', 'bolt', 'crossbow'],
  ['A bullet is fired horizontally from a rifle at 300 m/s.', 'bullet', 'rifle'], ['A bullet is fired at 250 m/s.', 'bullet', 'rifle'], ['A stone is fired from a slingshot at 18 m/s.', 'stone', 'sling'], ['A dart is fired from a blowpipe.', 'dart', 'blowpipe'],
  ['A marble is fired from a spring launcher at 4 m/s.', 'marble', 'spring'], ['A t-shirt is fired from a t-shirt cannon into the crowd.', 't-shirt', 'tube'], ['A firework is launched from a mortar tube.', 'firework', 'mortar'], ['A coin is flicked off the edge of a ruler.', 'coin', 'flick'],
  ['A cricketer hits a cricket ball at 22 m/s at 37°.', 'cricket ball', 'cricket bat'], ['A tennis player serves the tennis ball at 45 m/s.', 'tennis ball', 'tennis racket'], ['A golfer hits a golf ball at 40 m/s.', 'golf ball', 'golf club'], ['A puck is struck with a hockey stick.', 'puck', 'hockey stick'],
  ['A footballer kicks a ball at 20 m/s at 30°.', 'ball', 'kick'], ['A football is kicked from the ground.', 'football', 'kick'], ['A pilot is fired from an ejector seat.', 'pilot', 'seat'],
];
for (const [w, n, want] of IS) { const L = launcherOf(w, n); ok(L && (L.kind === want || L.name === want), `${w} → ${L?.name}`); }
const NOT = [
  ['A ball is thrown at 12 m/s at 40° above the horizontal.', 'ball'], ['A stone is projected from the top of a cliff at 15 m/s and hits the sea.', 'stone'], ['A ball is dropped and hits the ground.', 'ball'], ['A particle is projected with speed 20 m/s. It hits the ground at B.', 'particle'],
  ['A cannon fires a cannonball at 60 m/s.', 'cannonball'], ['A car leaves the road and hits a wall.', 'car'], ['A stone is thrown from the bow of a ship.', 'stone'], ['A parcel is released from a plane.', 'parcel'], ['A person jumps off a wall.', 'person'],
  ['A skier leaves a ramp at 12 m/s.', 'skier'], ['A tennis ball is dropped from a window.', 'tennis ball'], ['A golf ball rolls off a table.', 'golf ball'], ['A washing machine is dropped from a crane.', 'washing machine'],
];
for (const [w, n] of NOT) { const L = launcherOf(w, n); ok(!L, `${w} → ${L?.name}`); }
for (const L of IS.map(([w, n]) => launcherOf(w, n))) if (L?.spec) ok(L.spec.parts.length + (L.spec.up || []).length > 0 && L.spec.size.every((v) => v > 0), `${L.kind} has a shape`);

// in the plan: one launcher, and the picture opens closer on it than it ends
const shoot = (is, title, speed, angle, height) => sceneLike(solve({ asks: [], course: [{ piece: 'ground' }], things: [{ id: 'x', is, start: { at: 'ground.start', ...(height ? { height } : {}) }, launch: { speed, angle } }] }), { title }).scene;
for (const [is, title, v, a, h] of [['arrow', 'An arrow is fired from a bow at 30 m/s at 40° above the horizontal.', 30, 40], ['cricket ball', 'A cricketer hits a cricket ball at 22 m/s at 37°.', 22, 37], ['bullet', 'A bullet is fired from a rifle at 60 m/s at 10°.', 60, 10, 1.4], ['football', 'A football is kicked at 20 m/s at 30°.', 20, 30]]) {
  const s = shoot(is, title, v, a, h), P = s.plan.pieces.filter((q) => q.kind === 'launcher'); ok(P.length === 1 && P[0].hold, `${title} has its launcher`);
  const r0 = s.cam.place({ aspect: 1.6, t: 0 }).r, r1 = s.cam.place({ aspect: 1.6, t: s.plan.tMax }).r; ok(r0 < 0.6 * r1, `${is}: opens close (${r0.toFixed(1)} m) and draws back (${r1.toFixed(1)} m)`);
  ok(!s.props.some((q) => q.kind === 'person'), `${is}: nobody stands there twice`);
}
ok(!shoot('ball', 'A ball is thrown at 12 m/s at 40°.', 12, 40).plan.pieces.some((q) => q.kind === 'launcher'), 'a thrown ball has none');

// two that collide touch when they do
const hit = (is, title) => solve({ asks: [], course: [{ piece: 'ground' }], things: [{ id: 'A', is, mass: 50, start: { at: 'ground.start' }, launch: { speed: 4 }, story: [{ do: 'hit', thing: 'B', e: 0.5 }] }, { id: 'B', is, mass: 50, start: { at: 'ground.start', along: 9 }, story: [{ do: 'wait', until: 'hit', by: 'A' }] }], title });
for (const [is, L] of [['railway truck', 5.6], ['bumper car', 2.1]]) {
  const r = hit(is), p = sceneLike(r, { title: `A ${is} hits another ${is}.` }).scene.plan, e = r.run.events.find((q) => q.kind === 'collides'), [a, b] = ['A', 'B'].map((k) => p.things.find((q) => q.key === k)), gap = b.pos(e.t).x - a.pos(e.t).x;
  ok(Math.abs(gap - L * (a.vscale || 1)) < 0.05, `${is}: end to end when they meet (${gap.toFixed(2)} m)`); if (is === 'railway truck') ok(!!p.rails, 'on rails');
}
{ const r = hit('ball'), o = besideOf(r.run, () => 0.1); ok(Math.abs(o.A + 0.1) < 1e-9 && Math.abs(o.B - 0.1) < 1e-9, 'each stands back by half its own length'); ok(Object.keys(besideOf(r.run, () => null)).length === 0, 'and not at all where it may not'); ok(Object.keys(besideOf({ events: [], bodies: {} }, () => 1)).length === 0, 'nobody collides, nobody moves'); }

// what is landed on, what it leaves, and where
for (const [w, how] of [['bucket of water', 'object'], ['paddling pool', 'object'], ['safety net', 'object'], ['bouncy castle', 'object'], ['crash mat', 'object'], ['mattress', 'object'], ['raft', 'object'], ['river', 'water'], ['swimming pool', 'water']]) ok(obstacleOf(w).how === how, `${w}: ${obstacleOf(w).how}`);
{ const v = vantageOf('platform', 6.5); ok(v.top === 6.5 && v.rigid && v.parts.length <= 60, 'a high platform is a scaffold of its own height'); ok(vantageOf('platform', 1).top === 1, 'a low one is a low one'); }
ok(placeOf('an asteroid hits a satellite') === 'space' && placeOf('a satellite dish falls off a roof') !== 'space' && placeOf('an asteroid falls to the ground') !== 'space', 'space is where nothing lands');
for (const w of ['flying eagle', 'flying gull', 'flying crow', 'flying bird', 'railway truck', 'coal truck', 'paper pellet', 'clay pigeon']) { const o = objectOf(w); ok(o && o.parts.length <= 60, `${w} has a model`); }
{ const s = (is) => solve({ asks: [], course: [{ piece: 'ground' }], things: [{ id: 'c', is, start: { air: 60 }, moves: { speed: 8 } }, { id: 'x', is: 'glove', start: { in: 'c' }, launch: { speed: 0 } }] }).run.events.find((e) => e.kind === 'lands' && e.body === 'x'); ok(s('ski lift')?.on === 'ground' && s('chair lift')?.on === 'ground', 'what is dropped from a ski lift falls to the ground'); }

console.log(`${pass}/${pass + fail} launchers, landings and collisions`); process.exit(fail ? 1 : 0);
