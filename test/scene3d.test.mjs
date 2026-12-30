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
//   - nothing in the build or in any frame throws or comes out NaN;
//   - the framing rules the critic set: every actor in the picture at every moment, the launcher
//     with it from the start; the subject never under 4% of the picture's height without a ring
//     that makes it so; the velocity's arrows held inside the picture; the camera never inside
//     the land, a cliff or the well's ground.

import * as THREE from '../vendor/three/three.module.min.js';
import { makeParts } from '../js/render/parts3d.js';
import { figure } from '../js/render/models3d/figure.js';
import { DEMOS } from '../js/scene/demos.js';
import { solve } from '../js/scene/ir.js';
import { sceneLike, familyOf } from '../js/scene/like3d.js';
import { holdArrows } from '../js/render/util.js';
import { MODELS, pathOf, atlasOf, readGLB } from '../js/render/assets3d.js';
import fs from 'node:fs';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { T, num } from '../js/notation.js';

// Building every demonstration takes a couple of minutes one after another, so the file shares itself out: run with
// nothing set, it starts SHARDS copies of itself side by side, each taking its turn of the demonstrations and of the
// blocks below, and adds up what they say. Every check still runs, once.  (SHARD=2/6 node … runs one share alone.)
const [ME, SHARDS] = (process.env.SHARD || '').split('/').map(Number);
if (!SHARDS) {
  const n = Math.max(1, Math.min(6, (os.availableParallelism?.() ?? 4) >> 1));
  const all = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((res) => {
    const c = spawn(process.execPath, [import.meta.filename], { env: { ...process.env, SHARD: `${i}/${n}` } }); let o = '';
    c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (o += d)); c.on('close', (code) => res({ o, code }));
  })));
  let p = 0, f = 0, dead = 0;
  for (const { o, code } of all) { const m = /(\d+) passed, (\d+) failed\s*$/.exec(o); if (m) { p += +m[1]; f += +m[2]; } else dead++; const rest = o.replace(/\d+ passed, \d+ failed\s*$/, '').trimEnd(); if (rest) console.log(rest); if (code && !m) console.log(`  FAIL a share of the tests stopped (exit ${code})`); }
  console.log(`${p} passed, ${f + dead} failed`);
  process.exit(f + dead ? 1 : 0);
}
let turn = 0;
const mine = () => turn++ % SHARDS === ME;   // (the next demonstration or block: is it this share's?)

let pass = 0, failN = 0;
let muted = false;   // (a share that only passes through a check another share makes)
const ok = (c, msg) => { if (muted) return; if (c) pass++; else { failN++; console.log('  FAIL', msg); } };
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
  muted = !mine();
  const res = solve(d.scene);
  ok(res.ok, `${key}: the scene solves`);
  if (!res.ok) continue;
  const like = sceneLike(res, { title: d.title });
  ok(like && like.any3 && like.kind === 'lab' && like.scene && typeof like.scene.build === 'function', `${key}: a like for the 3D stage`);
  if (!like) continue;
  likes[key] = { like, res };
  if (muted) continue;   // (every share needs every like, for the blocks below; only one builds it here)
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
  const heard = (d.scene.given || []).map((q) => q.heard).find(fin);
  ok(fin(like.tMax) && Math.abs(like.tMax - Math.max(run.end, heard > run.end ? heard : 0)) < 1e-9, `${key}: it plays to the end of the run (or until the splash is heard)`);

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
  framing(key, like, b0);
}

/* ── the framing: the camera the scene places, as the stage places it (js/render/world3d.js aim()) ─ */
function cameraAt(like, t, W = 960, H = 600) {
  const c = like.scene.cam.place({ aspect: W / H, t }), cam = new THREE.PerspectiveCamera(c.fov, W / H, c.near || 0.2, c.far || 6000);
  const pos = c.pos.slice(); if (c.floor) pos[1] = Math.max(pos[1], c.floor(pos[0], pos[2]));
  cam.position.set(...pos); cam.lookAt(...c.look); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
  const project = (x, y, z = 0) => { const v = new THREE.Vector3(x, y, z).project(cam), d = cam.position.distanceTo(new THREE.Vector3(x, y, z)); return { x: (v.x + 1) * W / 2, y: (1 - v.y) * H / 2, seen: v.z < 1 && v.z > -1, s: H / (2 * d * Math.tan((c.fov * Math.PI) / 360)), ndc: v }; };
  return { cam, project, W, H, c };
}
function framing(key, like, b0) {
  const W = 960, H = 600, ts = [0, 0.25, 0.5, 0.75, 1].map((u) => like.tMax * u);
  // every actor in the picture, every moment (a carrier, a plane, a crane's load as well as the subject)
  let outside = [];
  for (const t of ts) {
    const { project } = cameraAt(like, t, W, H);
    for (const b of like.bodies) { const p = b.pos(t), q = project(p.x, p.y + (b.size?.lift || 0), p.z); if (!q.seen || q.x < 0 || q.x > W || q.y < 0 || q.y > H) outside.push(`${b.key}@${t.toFixed(2)}`); }
  }
  ok(!outside.length, `${key}: every actor is in the picture at every moment${outside.length ? ` (out: ${outside.join(' ')})` : ''}`);
  // what sets it going is in the picture from the start: a crane's apex, the plane, a well's head
  {
    const { project } = cameraAt(like, 0, W, H), plan = like.scene.plan, pts = [];
    for (const cr of plan.cranes || []) pts.push(['the crane’s top', cr.xm, cr.yTop + 5.2, cr.zm], ['the crane’s foot', cr.xm, cr.yb, cr.zm], ['the jib’s tip', cr.pivot[0], cr.jibY, 0]);
    for (const s of plan.shapes) if (s.piece === 'well') pts.push(['the well’s roof', s.from[0] + s.width / 2, s.from[1] + 2.6, 0], ['the well’s lip', s.from[0], s.from[1], 0]);
    for (const r of plan.riders || []) { const h = like.bodies.find((q) => q.key === r.host); if (h) { const p = h.pos(0); pts.push([`the ${h.noun || h.key}`, p.x, p.y + 1, p.z]); } }
    const miss = pts.filter(([, x, y, z]) => { const q = project(x, y, z); return !q.seen || q.x < 0 || q.x > W || q.y < 0 || q.y > H; }).map(([n]) => n);
    ok(!miss.length, `${key}: what sets it going is in the picture from the start${miss.length ? ` (out: ${miss.join(', ')})` : ''}`);
  }
  // the subject: seen itself — at least 7 px across its radius in a 600 px picture — with nothing drawn over it (its
  // name stands off to one side, js/render/lab.js; no ring round it)
  let small = [], ringed = [];
  for (const t of ts) {
    const { project } = cameraAt(like, t, W, H), sb = like.bodies[0], p = sb.pos(t), sz = sb.size || { r: 0.3, lift: 0 }, c = project(p.x, p.y + (sz.lift || 0), p.z);
    const thin = ['skier', 'person', 'creature'].includes(sb.family) ? 0.5 : 1, px = (sz.r || 0.3) * thin * c.s;
    const arcs = [], rects = [], outline = [], g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'arc' ? (x, y, r) => arcs.push({ x, y, r }) : k === 'rect' ? (x, y, w, h) => rects.push({ x: x + w / 2, y: y + h / 2, w }) : k === 'lineTo' || k === 'moveTo' ? (x, y) => outline.push({ x, y }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
    like.scene.over(g, t, { at: project, D: { w: W, h: H }, P: {}, L: { add() {} }, flown: true, done: false, T, num, ink: '#1f1a14' });
    // (where it is smaller than that, it is drawn at 7 px over itself, solid: a stand-in arc of that size at its middle)
    // (a parcel's stand-in is a box of that size)
    const stand = arcs.some((a) => Math.hypot(a.x - c.x, a.y - c.y) < 2 && a.r >= 6.5 && a.r <= 12) || rects.some((a) => Math.hypot(a.x - c.x, a.y - c.y) < 6 && a.w >= 13)
      // (a stone's is a lump of that size: an outline round its middle at least 13 px across)
      || (() => { const q = outline.filter((a) => Math.hypot(a.x - c.x, a.y - c.y) < 16); return q.length >= 6 && Math.max(...q.map((a) => a.x)) - Math.min(...q.map((a) => a.x)) >= 13; })();
    if (px * (sb.vscale || 1) < 6.5 && !stand && !(sb.rides && t < sb.t0)) small.push(`${t.toFixed(2)}: ${px.toFixed(1)} px`);
    if (arcs.some((a) => Math.hypot(a.x - c.x, a.y - c.y) < 2 && a.r > 12 && a.r < 0.05 * H)) ringed.push(t.toFixed(2));
  }
  ok(!small.length, `${key}: the subject is never under 7 px in radius${small.length ? ` (at ${small.join(', ')})` : ''}`);
  ok(!ringed.length, `${key}: no ring is drawn over the subject${ringed.length ? ` (at ${ringed.join(', ')})` : ''}`);
  // the velocity's arrows: held to 16% of the height and kept inside the picture, however fast
  let bad = 0;
  for (const t of ts) {
    const { project } = cameraAt(like, t, W, H);
    for (const b of like.bodies) {
      const p = b.pos(t), v = b.vel(t), c = project(p.x, p.y, p.z); if (!c.seen || c.x < 18 || c.x > W - 18 || c.y < 18 || c.y > H - 18) continue;
      const vs = 50, [e1, e2] = holdArrows(c, project(p.x + v.x * vs, p.y, p.z + (v.z || 0) * vs), project(p.x, p.y + v.y * vs, p.z), { max: like.scene.arrows.max, w: W, h: H });
      for (const e of [e1, e2]) if (e.x < 18 - 1e-6 || e.x > W - 18 + 1e-6 || e.y < 18 - 1e-6 || e.y > H - 18 + 1e-6 || Math.hypot(e.x - c.x, e.y - c.y) > like.scene.arrows.max * H + 1e-6) bad++;
    }
  }
  ok(like.scene.arrows && bad === 0, `${key}: the velocity's arrows stay inside the picture, at most ${like.scene.arrows?.max * 100}% of its height`);
  // the camera outside the ground: nothing solid over it, and nothing solid between it and what it looks at
  const solid = [];
  b0.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.material.transparent && !o.material.userData?.peek && !o.userData?.peek) { o.material.side = THREE.DoubleSide; solid.push(o); } });
  const ray = new THREE.Raycaster(), inside = [];
  for (const t of ts) {
    b0.at(t);
    const { cam, c } = cameraAt(like, t, W, H), look = new THREE.Vector3(...c.look), dist = cam.position.distanceTo(look);
    ray.set(cam.position, new THREE.Vector3(0, 1, 0)); ray.far = 400;
    const over = ray.intersectObjects(solid, false)[0];
    ray.set(cam.position, look.clone().sub(cam.position).normalize()); ray.far = dist * 0.6;
    const block = ray.intersectObjects(solid, false)[0];
    if (over || block) inside.push(`${t.toFixed(2)}${over ? ' under something' : ''}${block ? ' blocked' : ''}`);
  }
  ok(!inside.length, `${key}: the camera is never inside or behind the ground${inside.length ? ` (${inside.join('; ')})` : ''}`);
}

muted = false;

// what each noun is drawn as
if (mine()) {
  ok(familyOf('goat').family === 'creature' && familyOf('bus').family === 'bus' && familyOf('aeroplane').family === 'plane', 'nouns: a goat, a bus, an aeroplane');
  ok(familyOf('skier').family === 'skier' && familyOf('bob', { swings: true }).family === 'bob' && familyOf('football').family === 'ball', 'nouns: a skier, a bob on a string, a football');
  ok(familyOf('wardrobe').family === 'parcel', 'nouns: a thing with no model of its own is a parcel');
}

// the places, piece by piece
if (mine()) {
  const { like } = likes['goat-bus'], b = built(like), goat = like.bodies[0];
  // the bus is the course's box: its roof at the 3 m compile() laid out, its length 12 m from 4 m on
  const bus = b.scene.children.map(boxOf).find((q) => Math.abs(q.min.x - 4) < 0.4 && Math.abs(q.max.x - 16) < 0.4);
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
if (mine()) {
  const { like } = likes['car-window'], b = built(like), car = like.bodies.find((q) => q.family === 'car');
  b.at(0.5);
  const tyres = []; moverAt(b.scene, car.pos(0.5)).traverse((o) => { if (o.isMesh && o.geometry.type === 'CylinderGeometry' && Math.abs(o.geometry.parameters.radiusTop - 0.335) < 1e-9) tyres.push(boxOf(o).min.y); });
  ok(tyres.length === 4 && tyres.every((y) => Math.abs(y) < 0.005), `car: its four tyres are on the road (${tyres.map((y) => y.toFixed(3))})`);
  ok(like.scene.plan.road && like.scene.ruler === 0, 'car: on a road, with the scale along it');
  const ball = like.bodies[0], e = likes['car-window'].res.run.events.find((x) => x.body === 'ball' && x.kind === 'lands');
  ok(Math.abs(ball.pos(e.t).z - e.p[2]) < 1e-12 && Math.abs(e.p[2]) > 1, 'car: the ball thrown sideways lands out to the side, where the engine has it');
}
if (mine()) {
  const { like, res } = likes.spring, sp = like.scene.plan.springs[0], e = res.run.events.find((x) => x.kind === 'compressed');
  ok(sp && e && Math.abs(sp.compression(e.t) - e.compression) < 1e-9, `spring: the coil is squeezed as far as the engine squeezes it (${e && e.compression.toFixed(3)} m)`);
  ok(sp.compression(0) === 0 && sp.len0 > e.compression, 'spring: at rest before the block reaches it, and long enough to take it');
  const blk = like.bodies[0], p = blk.pos(e.t);
  ok(Math.abs(p.x - (sp.contact[0] + e.compression)) < 1e-6, 'spring: the block’s face is at the spring’s free end');
}
if (mine()) {
  const { like } = likes.well;
  ok(like.scene.backdrop === 'hill' && like.scene.plan.hasWell && !like.scene.plan.land, 'well: a well cut through, on level ground');
  ok(likes.well.res.solved && Object.values(likes.well.res.solved).some((v) => Math.abs(v - 40.69) < 0.01), 'well: its depth found from the sound (40.69 m)');
  const w0 = cameraAt(like, 0), w1 = cameraAt(like, like.tMax);
  { const s = like.scene.plan.shapes.find((q) => q.piece === 'well'), e = likes.well.res.run.events.find((x) => x.kind === 'lands');
    const a = cameraAt(like, 0).project, top = a(s.from[0] + s.width / 2, s.from[1] + 2.6, 0), deep = a(s.from[0] + s.width / 2, s.from[1] - 12, 0);
    ok(top.seen && top.y > 0 && !(deep.seen && deep.y < 600) && w0.c.r < 20, `well: it opens close on the well's head and the one at it, not the whole shaft (${w0.c.r.toFixed(1)} m off)`);
    const b = cameraAt(like, e.t).project, wq = b(e.p[0], e.p[1], 0), lip = b(s.from[0], s.from[1], 0);
    ok(wq.seen && wq.y > 0 && wq.y < 600 && !(lip.seen && lip.y > 0), 'well: the camera follows the stone down the shaft to the water'); void w1; }
  ok((like.scene.plan.bars || []).some((q) => /40.7/.test(q.label)), 'well: its depth set beside it as a bar');
}
if (mine()) {
  const { like } = likes.skier, L = like.scene.plan.land;
  ok(L && L.snow && like.scene.ground, 'skier: snow on a mountainside');
  const low = [0, 0.5, 1].map((u) => cameraAt(like, like.tMax * u)).filter(({ cam }) => cam.position.y < like.scene.plan.groundY(cam.position.x) + 1);
  ok(!low.length, 'skier: the camera is kept above the mountain');
}
if (mine()) {
  const { like } = likes.pendulum;
  ok(like.scene.backdrop === 'room' && like.scene.box.yLo === 0, 'pendulum: in a laboratory, framed from the floor up');
  const b = built(like);
  b.at(0);
  const [B, A] = like.bodies.map((q) => q.pos(0));
  ok(Math.abs(A.x - B.x) > 0.1, 'pendulum: the two bobs start apart');
}
if (mine()) {
  const { like } = likes.crane;
  const b = built(like), face = b.scene.children.filter((o) => o.isMesh && o.geometry.attributes.color).map(boxOf).find((q) => Math.abs(q.max.y - 40) < 0.01 && q.min.y < 0.01);
  ok(like.scene.backdrop === 'sea' && face, 'crane: on a cliff of layered rock 40 m above the sea');
  const cr = like.scene.plan.cranes[0], car = like.bodies[0];
  let near = Infinity; for (let i = 0; i <= 40; i++) near = Math.min(near, Math.abs(car.pos((like.tMax * i) / 40).x - cr.xm));
  ok(near > 3, `crane: the mast stands clear of everything the car swings through (${near.toFixed(1)} m)`);
  ok(like.moments.length >= 1, 'crane: the film slows where it lets go');
}

// the light, the land and the shot: one clear day everywhere, never the pink of a sunset; a level-ground shot composed
// in thirds (the horizon on the upper third line); the block's ramp in a workshop
if (mine()) {
  const moods = Object.fromEntries(Object.entries(likes).map(([k, { like }]) => [k, like.scene.mood]));
  // (unless the scene's set says the hour: then that hour, and nothing else)
  const hourOf = (k) => (DEMOS[k].scene.set || []).find((q) => q.kind === 'sky')?.time || 'day';
  ok(Object.entries(moods).every(([k, m]) => m === hourOf(k)), `light: one sky, a clear day, for every scene — the coast's as well — unless the set says the hour (${JSON.stringify(moods)})`);
  ok(moods['plane-night'] === 'night', 'light: a set that says night is drawn at night');
  ok(likes.spring.like.scene.light?.amb < 0.8 && likes.skier.like.scene.light?.power > 3, 'light: a stronger key and darker shadows indoors and on the snow');
  ok(Object.values(likes).every(({ like }) => like.scene.meadow && like.scene.direction?.mood === like.scene.mood), 'light: the mood is the scene’s direction’s, and the grass a meadow’s, not a pitch’s');
  ok(Object.values(likes).every(({ like }) => !(like.scene.assets || []).some((n) => /^(oak|tree|pine|grass|rock|stone|bush|cliff)/.test(n))), 'trees: grown and painted (js/render/scenery3d.js), not the kit’s lollipops');
  const share = (like) => { const { cam, H } = cameraAt(like, like.tMax * 0.5), f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize(); const q = cam.position.clone().addScaledVector(f, 1e5); q.y = 0; q.project(cam); return 1 - (1 - q.y) / 2; };
  for (const k of ['goat-bus', 'train']) { const g = share(likes[k].like); ok(g >= 0.6 && g <= 0.72, `${k}: the horizon on the upper third (the land ${Math.round(g * 100)}% of the picture)`); }
  // (a throw out sideways is looked down on more, so where it lands on the road or the verge is in sight: the horizon higher)
  { const g = share(likes['car-window'].like); ok(g >= 0.84 && g <= 0.94, `car-window: looked down on, the horizon high (the land ${Math.round(g * 100)}% of the picture)`); }
  const sp = likes.spring.like;
  ok(sp.scene.backdrop === 'room' && sp.scene.plan.indoor && !sp.scene.plan.land && sp.scene.room?.h > 3, 'spring: the block’s slope is a ramp on trestles in a workshop, its walls up past the picture');
  const gb = likes['goat-bus'].like, F = gb.scene.plan.frame;
  ok(F.x0 <= 4 && F.x1 >= 8 && F.x1 < 16 && F.x1 - F.x0 < 14, `goat-bus: the bus's near end in the frame with the goat's leap, the rest of it running on out of the picture (${(F.x1 - F.x0).toFixed(1)} m across)`);
  ok(likes.pendulum.like.bodies.every((b) => Math.abs(b.radius - 0.0383) < 1e-3), 'pendulum: the bobs drawn their real size, 2 kg of brass about 7.7 cm across (a stand-in when that is too small to see)');
}

// the made models (assets/3d, assets/cars): every one there and readable, the lot lean, and every scene built with them
{
  muted = !mine();   // (each share reads the models; the checks on them are one share's, the scenes built with them shared out)
  const got = {};
  let bytes = 0, bad = [];
  for (const n of Object.keys(MODELS)) {
    try { const b = fs.readFileSync(new URL(`../${pathOf(n)}`, import.meta.url)); if (!pathOf(n).startsWith('assets/cars')) bytes += b.length; got[n] = readGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); got[n].atlas = null; }
    catch (e) { bad.push(`${n} (${e.message})`); }
  }
  ok(!bad.length, `models: every one is there and reads${bad.length ? ` (not: ${bad.join(', ')})` : ''}`);
  ok(Object.values(got).every((m) => m.parts.length && m.box.max[1] > m.box.min[1]), 'models: each has parts and a height');
  for (const k of ['train', 'roads']) { const a = atlasOf(k), f = a && new URL(`../${a}`, import.meta.url); if (f && fs.existsSync(f)) bytes += fs.statSync(f).size; else ok(false, `models: the ${k} kit's atlas is there`); }
  ok(bytes < 1.5e6, `models: under 1.5 MB added (${(bytes / 1e6).toFixed(2)} MB)`);
  ok(['nature', 'train', 'roads'].every((k) => fs.existsSync(new URL(`../assets/3d/${k}/License.txt`, import.meta.url))) && fs.existsSync(new URL('../assets/3d/CREDITS.md', import.meta.url)), 'models: each kit with its licence, and the credits');
  for (const [key, { like }] of Object.entries(likes)) {
    muted = !mine(); if (muted) continue;
    ok((like.scene.assets || []).every((n) => MODELS[n]), `${key}: it asks only for models there are`);
    like.scene.plan.got = got;
    let b, threw = null, nan = 0, kits = 0;
    try { b = built(like); for (let i = 0; i <= 20; i++) b.at((like.tMax * i) / 20, i === 20); } catch (e) { threw = e; }
    ok(!threw, `${key}: builds and plays with the made models${threw ? ` (${threw.message})` : ''}`);
    if (b) b.scene.traverse((o) => { if (o.userData?.kitModel || o.material?.userData?.kit) kits++; if (o.matrixWorld.elements.some((x) => !fin(x))) nan++; if (o.isInstancedMesh) for (let i = 0; i < o.instanceMatrix.array.length; i += 7) if (!fin(o.instanceMatrix.array[i])) { nan++; break; } });
    ok(nan === 0, `${key}: no placing of a made model is NaN`);
    if ((like.scene.assets || []).length) ok(kits > 0, `${key}: the made models are in it`);
    if (b) framing(`${key} (made models)`, like, b);
    delete like.scene.plan.got;
  }
  muted = false;
  // the car with the kit's saloon still has its wheels on the road
  if (mine()) {
    const { like } = likes['car-window']; like.scene.plan.got = got;
    const b = built(like), car = like.bodies.find((q) => q.family === 'car'); b.at(0.5);
    const box = boxOf(moverAt(b.scene, car.pos(0.5)));
    ok(Math.abs(box.min.y) < 0.02, `car: the saloon stands on the road (${box.min.y.toFixed(3)})`);
    delete like.scene.plan.got;
  }
}

// ── the set (js/scene/set.js): the road, the motorway and the runway are drawn to its numbers, every one of them
if (mine()) {
  const withSet = (key, set) => { const r = solve({ ...DEMOS[key].scene, set }); const like = sceneLike(r, { title: DEMOS[key].title }); const b = built(like); b.at(0.5); return { like, b }; };
  const planes = (b) => { const out = []; b.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry?.type === 'PlaneGeometry') out.push(o.geometry.parameters); }); return out; };
  const dashes = (b, len) => { let n = 0; b.scene.traverse((o) => { if (o.isInstancedMesh && o.geometry?.type === 'PlaneGeometry' && Math.abs(o.geometry.parameters.width - len) < 1e-9 && o.geometry.parameters.height < 0.2) n++; }); return n; };
  // a road 3 m wide, one lane: 3 m of tarmac, no centre line; the vehicle on it
  { const { like, b } = withSet('lane-road', [{ kind: 'road', width: 3, lanes: 1 }]), R = like.scene.plan.road;
    ok(R.kind === 'country' && R.W === 3 && R.lanes === 1, `set: the road is the set's — 3 m, one lane (${R.W} m, ${R.lanes})`);
    ok(planes(b).some((q) => Math.abs(q.height - 3) < 1e-9 && q.width > 300), 'set: 3 m of tarmac is drawn');
    ok(!planes(b).some((q) => Math.abs(q.height - 7.2) < 1e-9 || Math.abs(q.height - 7.3) < 1e-9), 'set: and not the 7.3 m two-lane road');
    ok(dashes(b, 3) === 0, 'set: a single-track lane has no centre line');
    ok(Math.abs(R.z) < 1e-9, 'set: one lane, the car down its middle'); }
  // the same road 10 m wide in four lanes, lined: its width, a centre line between the directions and a lane line each side of it
  { const { like, b } = withSet('lane-road', [{ kind: 'road', width: 10, lanes: 4, markings: 'lanes' }]), R = like.scene.plan.road;
    ok(R.W === 10 && R.lanes === 4 && planes(b).some((q) => Math.abs(q.height - 10) < 1e-9), 'set: 10 m in four lanes is drawn 10 m wide');
    ok(dashes(b, 6) === 1 && dashes(b, 1) === 2, `set: lined as four lanes — one line between the directions, one between each pair of lanes (${dashes(b, 6)}, ${dashes(b, 1)})`);
    ok(Math.abs(R.z + (10 - 2.5) / 2) < 1e-9, 'set: Britain — the car (driving along −x) keeps left, in the lane nearest the +z edge'); }
  // the default road: 7.3 m, two lanes, the car on the left
  { const { like } = likes['car-window'], R = like.scene.plan.road; ok(R.W === 7.3 && R.lanes === 2 && R.z < 0, `set: a road with nothing said is the set's default, 7.3 m in two lanes, driven on the left — along −x, the near lane (${R.W}, ${R.lanes}, ${R.z})`); }
  // (and one driving along +x keeps left too: its lane the far one, the road's middle nearer the camera)
  { const d = JSON.parse(JSON.stringify(DEMOS['car-window'].scene)); d.things[0].moves = { speed: 20 }; const R = sceneLike(solve(d), { title: 'x' }).scene.plan.road; ok(R.z > 0, `set: a car driving along +x keeps left, in the far lane (${R.z})`); }
  // a motorway of two lanes each way, 3.3 m each; of four; and one with no hard shoulder and no central barrier
  { const two = withSet('lorry-motorway', [{ kind: 'highway', lanes: 2, laneWidth: 3.3 }]), four = withSet('lorry-motorway', [{ kind: 'highway', lanes: 4 }]);
    ok(two.like.scene.plan.road.kind === 'motorway' && two.like.scene.plan.road.hw.lanes === 2 && two.like.scene.plan.road.hw.laneWidth === 3.3, 'set: the motorway is the set\'s — two lanes of 3.3 m');
    ok(dashes(two.b, 2) === 2 && dashes(four.b, 2) === 6, `set: a lane line between each pair of lanes, each way (${dashes(two.b, 2)}, ${dashes(four.b, 2)})`);
    const wide = (b) => { let lo = Infinity, hi = -Infinity; b.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters.width > 300 && Math.abs(o.rotation.x + Math.PI / 2) < 1e-6) { const h = o.geometry.parameters.height; lo = Math.min(lo, o.position.z - h / 2); hi = Math.max(hi, o.position.z + h / 2); } }); return hi - lo; };
    ok(wide(four.b) - wide(two.b) > 2 * (4 * 3.65 - 2 * 3.3) - 0.5, `set: four lanes each way make a wider road than two (${wide(two.b).toFixed(1)} m, ${wide(four.b).toFixed(1)} m)`);
    const bare = withSet('lorry-motorway', [{ kind: 'highway', hardShoulder: false, centralBarrier: false }]); let ex = 0; bare.b.scene.traverse((o) => { if (o.geometry?.type === 'ExtrudeGeometry' && o.geometry.parameters?.options?.depth > 300 && o.geometry.parameters.shapes?.curves?.length > 6) ex++; });
    ok(ex === 0, 'set: no central barrier when the set says none');
    const lorry = four.like.bodies.find((q) => q.family === 'lorry'); ok(Math.abs(lorry.pos(0).z) < 1e-9, 'set: the lorry keeps to lane one'); }
  // a runway 30 m wide at night: 30 m of it, its length the set's, its threshold keys by its width, and the night's sky
  { const { like, b } = withSet('plane-landing', [{ kind: 'runway', width: 30, length: 2000 }, { kind: 'sky', time: 'night' }]), R = like.scene.plan.road;
    ok(R.kind === 'runway' && R.rw.width === 30 && R.rw.length === 2000, 'set: the runway is the set\'s — 30 m by 2000 m');
    ok(planes(b).some((q) => Math.abs(q.height - 30) < 1e-9 && Math.abs(q.width - 2000) < 1e-9), 'set: 30 m by 2000 m of runway is drawn');
    ok(like.scene.mood === 'night', 'set: at night');
    let keys = 0; b.scene.traverse((o) => { if (o.isInstancedMesh && o.geometry?.type === 'PlaneGeometry') for (let i = 0; i < o.count; i++) { const M = new THREE.Matrix4(); o.getMatrixAt(i, M); const sx = new THREE.Vector3().setFromMatrixColumn(M, 0).length(), sz = new THREE.Vector3().setFromMatrixColumn(M, 2).length(); if (Math.abs(sx - 30) < 1e-6 && Math.abs(sz - 1.8) < 1e-6) keys++; } });
    ok(keys === 2 * 8, `set: 30 m wide, eight piano keys at each end (${keys / 2})`);
    const td = like.scene.plan.landings.find((e) => e.body === 'plane') || (like.scene.plan.events || []).find((e) => e.kind === 'lands');
    ok(td && td.p[0] > R.th && td.p[0] < R.th + R.rw.length, 'set: it touches down on the runway, past its threshold'); }
  // the plane on the runway is an airliner at its own size; its wheels on the ground at touchdown
  { const { like } = likes['plane-landing'], b = built(like), pl = like.bodies.find((q) => q.family === 'plane'), td = (like.scene.plan.events || []).find((e) => e.body === pl.key && e.kind === 'lands');
    ok(pl.airliner, 'plane: one that lands is an airliner');
    b.at(td.t + 4); const m = b.scene.children.find((o) => Math.abs(o.position.x - pl.pos(td.t + 4).x) < 1e-6 && o.children.length), bx = m && boxOf(m);
    ok(bx && bx.max.x - bx.min.x > 36 && bx.max.x - bx.min.x < 40, `plane: 37.6 m long (${bx && (bx.max.x - bx.min.x).toFixed(1)} m)`);
    ok(bx && Math.abs(bx.min.y) < 0.15, `plane: rolling on its wheels after touchdown (${bx && bx.min.y.toFixed(2)})`); }
  // the ruler reads from where the ball is let go, so the range is read straight off it (31.25 m, not 55)
  { const { like } = likes['car-cliff'], ball = like.bodies.find((q) => q.flight), x0 = like.scene.rulerX0, xl = ball.pos(ball.flight[1]).x;
    ok(Math.abs(x0 - ball.pos(ball.flight[0]).x) < 1e-9 && Math.abs(xl - x0 - 31.25) < 0.05, `cliff: the ruler's 0 is at the window, the landing ${(xl - x0).toFixed(2)} m along it`); }
  // a car parked on a cliff top: a road along the top, the car on it, side on to the sea
  { const { like } = likes['car-cliff'], R = like.scene.plan.road, car = like.bodies.find((q) => q.family === 'car');
    ok(R && R.cliff && Math.abs(R.cliff.y - 100) < 1e-9, 'cliff: a car on a cliff top is on a road along the top');
    ok(car.parked && R.cliff.cx + R.W / 2 < R.cliff.edge, 'cliff: parked on it, the road short of the edge');
    ok(like.scene.plan.kind === 'coast', 'cliff: the camera opens on the car and follows the fall'); }
}

console.log(`${pass} passed, ${failN} failed`);
if (failN) process.exit(1);
