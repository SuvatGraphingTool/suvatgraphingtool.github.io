// scene3d.test.mjs — a scene description drawn in 3D (js/scene/like3d.js, js/render/course3d.js).
//
// The draw-anything plan, phase 2. Node only, no WebGL: three.js makes geometry without a
// screen, so every demonstration is built here whole (textures stubbed) and played through.
// What is held:
//   - every mover is exactly where the engine has it, across (z) as well (rule 4);
//   - the camera's box holds every path; the moments are the engine's events, in order;
//   - the pieces stand where compile() put them: the bus's roof at its height, the goat's
//     hooves on the rock and then on the roof, the car's wheels on the road, the spring
//     squeezed as far as the engine squeezes it;
//   - nothing in the build or in any frame throws or comes out NaN.

import * as THREE from '../vendor/three/three.module.min.js';
import { makeParts } from '../js/render/parts3d.js';
import { figure } from '../js/render/models3d/figure.js';
import { DEMOS } from '../js/scene/demos.js';
import { solve } from '../js/scene/ir.js';
import { sceneLike, familyOf } from '../js/scene/like3d.js';

let pass = 0, failN = 0;
const ok = (c, msg) => { if (c) pass++; else { failN++; console.log('  FAIL', msg); } };
const fin = (x) => typeof x === 'number' && Number.isFinite(x);

// a canvas that paints nothing: the textures' painters still run, so a mistake in one shows
const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
const tex = (name, w, h, paint) => { paint(ctx, w, h); const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const TEX = Object.fromEntries(['grass', 'sand', 'tarmac', 'waves', 'rock', 'stone', 'wood', 'ball', 'moon'].map((k) => [k, () => new THREE.Texture()]));
const tiled = (t, rx, ry) => { const c = t.clone(); c.repeat.set(rx, ry); return c; };

/** Build a like's course the way js/render/world3d.js does, in a scene of its own. */
function built(like) {
  const scene = new THREE.Scene(), live = [];
  const c = { THREE, P: makeParts(THREE, tex, TEX), add: (...m) => scene.add(...m), live: (fn) => live.push(fn), person: () => figure(THREE, false), grass: () => new THREE.MeshStandardMaterial(), K: null, tex, TEX, tiled, macro: (m) => m, far: new THREE.Color(), mood: like.scene.mood, models: {} };
  like.scene.build(c);
  const at = (t, done = false) => { for (const fn of live) fn(t, done, 1000 + t * 1000); scene.updateMatrixWorld(true); };
  return { scene, live, at };
}
const boxOf = (o) => new THREE.Box3().setFromObject(o, true);
/** The top-level object standing at p (a mover the course draws itself). */
const moverAt = (scene, p) => scene.children.find((o) => Math.abs(o.position.x - p.x) < 1e-9 && Math.abs(o.position.y - p.y) < 1e-9 && o.children.length);

const likes = {};
for (const [key, d] of Object.entries(DEMOS)) {
  const res = solve(d.scene);
  ok(res.ok, `${key}: the scene solves`);
  if (!res.ok) continue;
  const like = sceneLike(res, { title: d.title });
  ok(like && like.any3 && like.kind === 'lab' && like.scene && typeof like.scene.build === 'function', `${key}: a like for the 3D stage`);
  if (!like) continue;
  likes[key] = { like, res };
  const { box } = like.scene, run = res.run;

  // the movers: one per body, where the engine has them, across as well
  ok(like.bodies.length === Object.keys(run.bodies).length, `${key}: a mover for every body`);
  const asked = (d.scene.asks || []).map((a) => a.thing).find((id) => run.bodies[id]);
  if (asked) ok(like.bodies[0].key === asked, `${key}: the one asked about comes first (the camera follows it)`);
  let off = 0;
  for (const b of like.bodies) for (let i = 0; i <= 50; i++) {
    const t = (like.tMax * i) / 50, e = run.bodies[b.key].at(t), p = b.pos(t);
    if (!e) continue;
    off = Math.max(off, Math.abs(p.x - e.p[0]), Math.abs(p.y - e.p[1]), Math.abs(p.z - e.p[2]));
  }
  ok(off < 1e-12, `${key}: every mover is exactly where the engine has it (off by ${off})`);

  // the camera's box holds every path
  ok([box.xLo, box.xHi, box.yLo, box.yHi].every(fin) && box.xHi > box.xLo && box.yHi > box.yLo && box.yLo >= 0, `${key}: a sane box ${JSON.stringify(box)}`);
  let out = 0;
  for (const b of like.bodies) for (let i = 0; i <= 50; i++) { const p = b.pos((like.tMax * i) / 50); if (p.x < box.xLo - 1e-9 || p.x > box.xHi + 1e-9 || p.y < box.yLo - 1e-9 || p.y > box.yHi + 1e-9) out++; }
  ok(out === 0, `${key}: every path is inside the camera's box`);

  // the moments: the engine's own, in order, inside the motion
  const m = like.moments;
  ok(m.every((t, i) => fin(t) && t > 0 && t < like.tMax && (i === 0 || t > m[i - 1])), `${key}: the moments are in order, inside the motion (${m.join(', ')})`);
  ok(m.every((t) => run.events.some((e) => Math.abs(e.t - t) < 1e-6)), `${key}: every moment is an event of the engine's`);
  ok(fin(like.tMax) && Math.abs(like.tMax - run.end) < 1e-9, `${key}: it plays to the end of the run`);

  // built whole, and played through
  let b0;
  try { b0 = built(like); } catch (e) { ok(false, `${key}: builds (${e.message})`); continue; }
  ok(b0.scene.children.length > 0, `${key}: builds`);
  let threw = null;
  for (let i = 0; i <= 30 && !threw; i++) { try { b0.at((like.tMax * i) / 30, i === 30); } catch (e) { threw = e; } }
  ok(!threw, `${key}: plays through without a fault${threw ? ` (${threw.message})` : ''}`);
  let nan = 0;
  b0.scene.traverse((o) => {
    if (o.matrixWorld.elements.some((x) => !fin(x))) nan++;
    const p = o.isMesh && o.geometry.attributes.position;
    if (p) for (let i = 0; i < p.array.length; i += 97) if (!fin(p.array[i])) { nan++; break; }
  });
  ok(nan === 0, `${key}: no geometry or placing is NaN`);
}

// what each noun is drawn as
{
  ok(familyOf('goat').family === 'creature' && familyOf('bus').family === 'bus' && familyOf('aeroplane').family === 'plane', 'nouns: a goat, a bus, an aeroplane');
  ok(familyOf('skier').family === 'skier' && familyOf('bob', { swings: true }).family === 'bob' && familyOf('football').family === 'ball', 'nouns: a skier, a bob on a string, a football');
  ok(familyOf('wardrobe').family === 'parcel', 'nouns: a thing with no model of its own is a parcel');
}

// the places, piece by piece
{
  const { like } = likes['goat-bus'], b = built(like), goat = like.bodies[0];
  // the bus is the course's box: its roof at the 3 m compile() laid out, its length 12 m from 4 m on
  const bus = b.scene.children.map(boxOf).find((q) => Math.abs(q.min.x - 4) < 0.05 && Math.abs(q.max.x - 16) < 0.4);
  ok(bus && Math.abs(bus.max.y - 3) < 0.02 && bus.min.y > -0.01, `goat: the bus stands on the ground, its roof at 3 m (${bus && bus.max.y.toFixed(3)})`);
  b.at(0);
  const g0 = boxOf(moverAt(b.scene, goat.pos(0)));
  ok(Math.abs(g0.min.y - 0.8) < 0.01, `goat: it stands on the rock, 0.8 m up (hooves at ${g0.min.y.toFixed(3)})`);
  const rock = b.scene.children.filter((o) => o.isMesh).map(boxOf).find((q) => q.min.x < 0 && q.max.x > 0 && Math.abs(q.max.y - 0.8) < 0.01);
  ok(!!rock && rock.min.y < 0, 'goat: the rock it stands on is 0.8 m high and set into the ground');
  const tl = goat.flight[1];
  b.at(tl);
  const g1 = boxOf(moverAt(b.scene, goat.pos(tl)));
  ok(Math.abs(g1.min.y - 3) < 0.01, `goat: it lands with its hooves on the roof (${g1.min.y.toFixed(3)})`);
}
{
  const { like } = likes['car-window'], b = built(like), car = like.bodies.find((q) => q.family === 'car');
  b.at(0.5);
  const tyres = []; moverAt(b.scene, car.pos(0.5)).traverse((o) => { if (o.isMesh && o.geometry.type === 'CylinderGeometry' && Math.abs(o.geometry.parameters.radiusTop - 0.33) < 1e-9) tyres.push(boxOf(o).min.y); });
  ok(tyres.length === 4 && tyres.every((y) => Math.abs(y) < 0.005), `car: its four tyres are on the road (${tyres.map((y) => y.toFixed(3))})`);
  ok(like.scene.plan.road && like.scene.ruler === 0, 'car: on a road, with the scale along it');
  const ball = like.bodies[0], e = likes['car-window'].res.run.events.find((x) => x.body === 'ball' && x.kind === 'lands');
  ok(Math.abs(ball.pos(e.t).z - e.p[2]) < 1e-12 && Math.abs(e.p[2]) > 1, 'car: the ball thrown sideways lands out to the side, where the engine has it');
}
{
  const { like, res } = likes.spring, sp = like.scene.plan.springs[0], e = res.run.events.find((x) => x.kind === 'compressed');
  ok(sp && e && Math.abs(sp.compression(e.t) - e.compression) < 1e-9, `spring: the coil is squeezed as far as the engine squeezes it (${e && e.compression.toFixed(3)} m)`);
  ok(sp.compression(0) === 0 && sp.len0 > e.compression, 'spring: at rest before the block reaches it, and long enough to take it');
  const blk = like.bodies[0], p = blk.pos(e.t);
  ok(Math.abs(p.x - (sp.contact[0] + e.compression)) < 1e-6, 'spring: the block’s face is at the spring’s free end');
}
{
  const { like } = likes.well;
  ok(like.scene.backdrop === 'hill' && like.scene.plan.hasWell && !like.scene.plan.land, 'well: a well cut through, on level ground');
  ok(likes.well.res.solved && Object.values(likes.well.res.solved).some((v) => Math.abs(v - 40.69) < 0.01), 'well: its depth found from the sound (40.69 m)');
}
{
  const { like } = likes.skier, L = like.scene.plan.land;
  ok(L && L.snow && like.scene.ground, 'skier: snow on a mountainside');
  ok(typeof like.scene.under === 'function' && like.scene.under(0) >= 148, 'skier: the camera is kept out of the mountain');
}
{
  const { like } = likes.pendulum;
  ok(like.scene.backdrop === 'room' && like.scene.box.yLo === 0, 'pendulum: in a laboratory, framed from the floor up');
  const b = built(like);
  b.at(0);
  const [B, A] = like.bodies.map((q) => q.pos(0));
  ok(Math.abs(A.x - B.x) > 0.1, 'pendulum: the two bobs start apart');
}
{
  const { like } = likes.crane;
  ok(like.scene.set === 'coast' && like.scene.props.some((p) => p.kind === 'cliff' && p.h === 40), 'crane: on a cliff 40 m above the sea');
  ok(like.moments.length >= 1, 'crane: the film slows where it lets go');
}

console.log(`${pass} passed, ${failN} failed`);
if (failN) process.exit(1);
