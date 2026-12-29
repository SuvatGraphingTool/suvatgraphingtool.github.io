// scene/like3d.js — a solved scene description (js/scene/ir.js), as the 3D stage plays it.
//
// The draw-anything plan (design/research/draw-anything-plan.md, phase 2). solve()
// has laid the course out at real sizes and run it on the step-by-step engine
// (js/scene/engine.js); this turns that into a `like` for the 3D stage
// (js/render/world3d.js, played by js/render/scene3d.js openScene):
//
//   movers   one per body. Where each is at any time is the engine's own
//            run.bodies[id].at(t), read as it is, across (z) as well (rule 4).
//            What each LOOKS like comes from its noun: a ball as itself
//            (js/render/recipe3d.js figureOf3), a car, a bus, a train, a plane,
//            a goat, a skier, a block, a pendulum's bob; a noun with no model
//            of its own is a parcel.
//   the place what the course is: its backdrop and hour, the land it makes (the
//            cliff, the mountainside), and the pieces stood on it (the ramp, the
//            bus, the well, the spring), at the sizes compile() laid them out.
//            The pieces are built by js/render/course3d.js from this plan.
//   framing  the camera's box from every path and every piece near them; the
//            moments the film slows for (a release, a landing, an impact, the
//            greatest compression), from the engine's events.
//
// Nothing here calculates the motion. What is chosen here is staging only: how a
// thing is turned (along its velocity in flight, along its string on a swing),
// how wide the bus is, where the crane's mast stands.

import { figureOf3 } from '../render/recipe3d.js';
import { buildCourse, CREATURE } from '../render/course3d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const RAD = Math.PI / 180;

/* ── what a noun is drawn as ─────────────────────────────────────────────────── */

const VEHICLE = {
  car: 'car', taxi: 'car', van: 'car', jeep: 'car', police: 'car', racingCar: 'car', 'racing car': 'car', motorcar: 'car',
  bus: 'bus', coach: 'bus', minibus: 'bus',
  lorry: 'lorry', truck: 'lorry',
  train: 'train', tram: 'train', locomotive: 'train', wagon: 'train', carriage: 'train',
  plane: 'plane', aeroplane: 'plane', airplane: 'plane', aircraft: 'plane', jet: 'plane', glider: 'plane', helicopter: 'plane', bomber: 'plane',
};
const PEOPLE = /^(man|woman|boy|girl|person|child|student|runner|jumper|athlete|player|gymnast|diver|cyclist|astronaut|parachutist|skydiver|footballer|stuntman|stuntwoman|climber|thrower|skateboarder|snowboarder|skier)$/;
const BOB = /^(bob|pendulum|sphere|weight|mass|particle|ball|stone)$/;

/** What a body is drawn as: { family, sprite } (sprite: the 3D stage's own mover, or 'none' when the course builds it). */
export function familyOf(noun, { swings = false } = {}) {
  const n = String(noun || '').trim(), lo = n.toLowerCase();
  if (swings && BOB.test(lo)) return { family: 'bob', sprite: 'none' };
  if (VEHICLE[n] || VEHICLE[lo]) return { family: VEHICLE[n] || VEHICLE[lo], sprite: 'none' };
  if (CREATURE[lo]) return { family: 'creature', sprite: 'none' };
  if (lo === 'skier' || lo === 'snowboarder') return { family: 'skier', sprite: 'none' };
  if (PEOPLE.test(lo)) return { family: 'person', sprite: 'jumper' };
  if (/^(block|crate|box|brick|sledge|sled|trolley|load|package)$/.test(lo)) return { family: 'block', sprite: 'none' };
  if (lo === 'parcel' || lo === 'package' || lo === 'supplies' || lo === 'aid') return { family: 'parcel', sprite: 'none' };
  const s = figureOf3(n);
  if (s === 'parcel') return { family: 'parcel', sprite: 'none' };   // (a noun with no model of its own: a parcel of its own size)
  if (s === 'car' || s === 'truck') return { family: s === 'car' ? 'car' : 'lorry', sprite: 'none' };
  if (s === 'jumper') return { family: 'person', sprite: 'jumper' };
  return { family: 'ball', sprite: s };
}

/* How big each is, for the camera and whoever labels it: where its middle is above its point, how far it reaches, how tall. */
function sizeFor(family, o) {
  switch (family) {
    case 'car': return { lift: 0.72, r: 2.3, top: 1.5 };
    case 'bus': return { lift: 1.5, r: 6, top: 3.1 };
    case 'lorry': return { lift: 1.7, r: 5, top: 3.5 };
    case 'train': return { lift: 1.6, r: 7, top: 3.9 };
    case 'plane': return { lift: 2, r: 9.5, top: 4.6 };
    case 'creature': { const C = CREATURE[o.noun] || CREATURE.goat; return { lift: C.H * 0.75, r: C.L * 0.7, top: C.H * 1.3 }; }
    case 'skier': return { lift: 0.9, r: 1, top: 1.75 };
    case 'block': return { lift: o.s / 2, r: o.s * 0.8, top: o.s * 1.15 };
    case 'parcel': return { lift: o.s * 0.36, r: o.s * 0.8, top: o.s * 0.85 };
    case 'bob': return { lift: 0, r: o.r * 1.6, top: o.r * 1.2 };
    default: return null;
  }
}

/** A block's side, from its mass (wood, drawn a little larger than life so that it reads across the scene). */
const blockSide = (m) => clamp(0.16 * Math.cbrt(fin(m) ? m : 2) * 1.25, 0.16, 0.7);

/* ── the place ───────────────────────────────────────────────────────────────── */

const SHORT = 25;   // a slope or hill shorter than this (m) is a made thing standing on the ground (an incline, a board), not a hillside
/* balls' own radii (m) */
const REAL = { football: 0.11, tennisBall: 0.034, cricketBall: 0.036, golfBall: 0.021, basketball: 0.12, shot: 0.06, stone: 0.05, apple: 0.04, snowball: 0.05 };

/**
 * The land the course makes, as a line along the motion (x → y), run across (z) as far as the eye goes.
 * The things stood on it (a ramp, a short incline, a bus, a spring, a well) are left out of it: the land runs on
 * under them at the level they stand on. Its first stretch is left out too when the stage stands it up itself
 * (a cliff, a tower, a building, a table at the start: js/render/world3d.js has them).
 */
function landOf(shapes, { fromFoot = null } = {}) {
  const pts = [];
  const push = (x, y) => { const q = pts[pts.length - 1]; if (q && Math.abs(q[0] - x) < 1e-9 && Math.abs(q[1] - y) < 1e-9) return; pts.push([x, y]); };
  let kicker = null;   // the level a ramp stands on, when the land after it falls away from the ramp's lip
  for (const s of shapes) {
    const after = kicker; kicker = null;
    if (after != null && (s.piece === 'slope' || s.piece === 'hill' || s.piece === 'drop' || s.piece === 'cliff') && (s.to || s.foot)[1] < s.from[1] - 1e-6 && Math.hypot((s.to || s.foot)[0] - s.from[0], (s.to || s.foot)[1] - s.from[1]) >= SHORT && s.from[1] > after + 1e-6) {
      // a kicker on the brow of a hill: the land goes on at the level it stands on to where the hillside meets that
      // level, not up to its lip (nothing of the course is under there that anything touches: the lip is in the air)
      const e = s.to || s.foot, u = (s.from[1] - after) / (s.from[1] - e[1]);
      if (u < 1) { push(s.from[0] + (e[0] - s.from[0]) * u, after); push(...e); continue; }
    }
    if (s.piece === 'ground' || s.piece === 'water') { push(...s.from); push(...s.to); }
    else if (s.piece === 'cliff') { push(...s.from); push(...s.edge); push(...s.foot); }
    else if (s.piece === 'drop') { push(...s.edge); push(...s.foot); }
    else if (s.piece === 'ramp' || ((s.piece === 'slope' || s.piece === 'hill') && Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < SHORT)) {
      // (the land stops a hair inside its high end, so its step is hidden in it)
      const base = Math.min(s.from[1], s.to[1]), hiEnd = s.to[1] > s.from[1] ? s.to[0] - 0.03 : s.to[0]; push(s.from[0] + (s.to[1] < s.from[1] ? 0.03 : 0), base); push(hiEnd, base);
      if (s.to[1] > s.from[1]) kicker = base;
    } else if (s.piece === 'slope' || s.piece === 'hill') { push(...s.from); push(...s.to); }
    else if (s.piece === 'box') { push(s.from[0], s.from[1]); push(s.from[0] + s.length, s.from[1]); }
    else if (s.piece === 'well') { push(s.from[0], s.from[1]); push(s.from[0] + s.width, s.from[1]); }
    else if (s.piece === 'gap') { push(...s.from); push(s.from[0], s.from[1] - s.depth); push(s.from[0] + s.length, s.from[1] - s.depth); push(s.from[0] + s.length, s.from[1]); }
    else if (s.piece === 'spring') { push(s.from[0], s.from[1]); push(s.from[0] + 3, s.from[1]); }
  }
  // a step where one piece ends and the next begins at another level (a ramp's lip above the land it stands on)
  const out = [];
  for (const p of pts) { const q = out[out.length - 1]; if (q && p[0] < q[0] - 1e-9) continue; out.push(p); }
  let land = out;
  if (fromFoot != null) land = out.filter((p) => p[0] >= fromFoot - 1e-9 && !(Math.abs(p[0] - fromFoot) < 1e-9 && p[1] > 1e-9));
  return land;
}

/** The height of the land under x (the highest where it steps). */
function heightAt(land, x) {
  if (!land.length) return 0;
  if (x <= land[0][0]) return land[0][1];
  for (let i = 0; i < land.length - 1; i++) {
    const [x0, y0] = land[i], [x1, y1] = land[i + 1];
    if (x >= x0 && x <= x1) return x1 - x0 < 1e-9 ? Math.max(y0, y1) : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return land[land.length - 1][1];
}

/* ── how each is turned: along its velocity in flight, along its string on a swing, along the surface it slides on ── */

/** For a body: face(t) → { dir: ±1 (which way along x it faces), rz (radians, nose up as it faces) }. Staging only. */
function facer(segs, family) {
  const steer = family !== 'ball' && family !== 'bob';
  const k = family === 'creature' ? 0.75 : family === 'skier' ? 0.5 : family === 'plane' ? 0 : 0.6;
  /** the facing in segment s at time t, given how it faced as s began */
  const inSeg = (s, m, t) => {
    const q = s.at(clamp(t, s.t0, fin(s.t1) ? s.t1 : Math.max(t, s.t0)));
    if (s.kind === 'swing') { const P = s.pivot, ux = P[0] - q.p[0], uy = P[1] - q.p[1]; return { dir: 1, rz: Math.atan2(-ux, uy), hung: true }; }   // hung: its top towards the pivot
    if (s.kind === 'slide' && s.d) return { dir: Math.abs(s.d[0]) > 1e-6 ? Math.sign(s.d[0]) : m.dir, rz: Math.atan2(s.d[1], Math.abs(s.d[0])) };
    if (s.kind === 'drive') { const v = q.v; return { dir: Math.abs(v[0]) > 0.05 ? Math.sign(v[0]) : m.dir, rz: 0 }; }
    if (s.kind === 'fly' && steer) {
      // (let go at rest, it keeps the way it hung; launched, its nose follows its path, a little)
      const v0 = s.at(s.t0).v, dir = Math.abs(v0[0]) > 0.05 ? Math.sign(v0[0]) : m.dir;
      if (Math.hypot(v0[0], v0[1]) < 0.5 || Math.abs(v0[0]) < 0.3) return { dir, rz: m.rz };
      return { dir, rz: clamp(m.rz + (Math.atan2(q.v[1], Math.abs(q.v[0])) - Math.atan2(v0[1], Math.abs(v0[0]))) * k, -1.1, 1.1) };
    }
    if (s.kind === 'fly' || s.kind === 'spring') { const v0 = s.at(s.t0).v; return { dir: Math.abs(v0[0]) > 0.05 ? Math.sign(v0[0]) : m.dir, rz: m.rz }; }
    return m;
  };
  const marks = [];   // how it faces as each segment begins: as the last one ended
  let m = { dir: 1, rz: 0 };
  for (const s of segs) {
    if (s.kind === 'fly' || s.kind === 'drive' || s.kind === 'slide') {
      // a launch from rest on the ground faces the way it goes; a vehicle sits level
      const v0 = s.at(s.t0).v;
      if (s.kind === 'slide' && s.d) m = { dir: Math.abs(s.d[0]) > 1e-6 ? Math.sign(s.d[0]) : m.dir, rz: Math.atan2(s.d[1], Math.abs(s.d[0])) };
      else if (Math.abs(v0[0]) > 0.05) m = { ...m, dir: Math.sign(v0[0]) };
    }
    marks.push(m);
    if (fin(s.t1)) m = inSeg(s, m, s.t1);
  }
  return (t) => {
    let i = segs.findIndex((s) => t <= s.t1 + 1e-9);
    if (i < 0) i = segs.length - 1;
    return segs[i] ? inSeg(segs[i], marks[i], t) : { dir: 1, rz: 0 };
  };
}

/* ── the like ────────────────────────────────────────────────────────────────── */

const MOMENT_KINDS = new Set(['released', 'lands', 'collides', 'compressed', 'slack', 'height']);

/**
 * The 3D stage's like for a solved scene description.
 * @param result  solve(scene) from js/scene/ir.js, ok
 * @param opts    { title }
 * @returns a like (js/render/world3d.js) or null where there is nothing to draw
 */
export function sceneLike(result, { title = '' } = {}) {
  if (!result?.ok || !result.run?.ok || !result.compiled) return null;
  const { run, compiled } = result, W = compiled.world, S = result.scene || {}, shapes = compiled.shapes || [];
  const things = Object.fromEntries((S.things || []).map((t) => [t.id, t]));
  const ids = Object.keys(run.bodies);
  if (!ids.length) return null;
  const g = run.g || W.g || 9.8;
  const tMax = run.end > 1e-6 ? run.end : 2;

  // the one the question is about first: the camera goes with it, and the ending is its
  const asked = (S.asks || []).map((a) => a.thing).find((id) => run.bodies[id]);
  const carriers = new Set(Object.values(W.bodies).flatMap((b) => (b.steps || []).filter((s) => s.kind === 'ride').map((s) => s.on)));
  const subject = asked || ids.find((id) => !carriers.has(id)) || ids[0];
  const order = [subject, ...ids.filter((id) => id !== subject)];

  // ── the movers
  const bodies = order.map((id, i) => {
    const B = W.bodies[id] || {}, T = things[id] || {}, segs = run.bodies[id].segs, at = run.bodies[id].at;
    const noun = B.is || T.is || id;
    const swings = segs.some((s) => s.kind === 'swing');
    const fam = familyOf(noun, { swings });
    const read = (t) => at(clamp(t, 0, tMax)) || at(segs[0]?.t0 ?? 0);
    const pos = (t) => { const s = read(t); return { x: s.p[0], y: s.p[1], z: s.p[2] }; };
    const vel = (t) => { if (t < 0 || t > tMax + 1e-9) return { x: 0, y: 0, z: 0 }; const s = read(t); return { x: s.v[0], y: s.v[1], z: s.v[2] }; };
    const rel = run.events.find((e) => e.body === id && e.kind === 'released');
    const ends = run.events.filter((e) => e.body === id && fin(e.t)).map((e) => e.t);
    const fly = segs.find((s) => s.kind === 'fly');
    const o = { noun: String(noun).toLowerCase(), s: fam.family === 'block' ? blockSide(T.mass ?? B.m) : fam.family === 'parcel' ? 0.5 : 0, r: 0.05 };
    const name = String(T.name || (id.length <= 2 ? id : id[0].toUpperCase() + id.slice(1)));
    const b = {
      key: id, name, noun, family: fam.family, sprite: fam.sprite, second: i > 0,
      t0: rel ? rel.t : 0, tEnd: ends.length ? Math.min(tMax, Math.max(...ends)) : tMax,
      pos, vel, zAt: (t) => pos(t).z, speed(t) { const v = vel(t); return Math.hypot(v.x, v.y, v.z); },
      face: facer(segs, fam.family),
      flight: fly ? [fly.t0, Math.min(fly.t1, tMax)] : null,
      drives: segs.length > 0 && segs.every((s) => s.kind === 'drive'),
      segs,
    };
    const sz = sizeFor(fam.family, o); if (sz) b.size = sz;
    if (fam.family === 'block' || fam.family === 'parcel') b.side = o.s;
    if (fam.family === 'bob') b.radius = o.r;
    if (b.drives) b.line = true;
    if (fam.family === 'person' && fly) b.ay = -g;
    if (fin(T.mass)) b.kg = T.mass;
    // a ball at its own size where the scene is small enough to see it (the stage draws balls larger than life across a field)
    if (fam.family === 'ball' && REAL[fam.sprite]) b.ballR = REAL[fam.sprite];
    return b;
  });
  const byKey = Object.fromEntries(bodies.map((b) => [b.key, b]));

  // ── the place
  const surf = (W.surfaces || []).filter((s) => !s.behind);
  const nouns = bodies.map((b) => b.noun);
  const first = shapes[0];
  const standsUp = first?.piece === 'cliff' && ['cliff', 'tower', 'building', 'table', 'bridge', 'balcony', 'roof'].includes(first.is || 'cliff');
  const land = landOf(shapes, { fromFoot: standsUp ? first.edge[0] : null });
  const raised = land.some((p) => p[1] > 1e-6);
  const hasWell = shapes.some((s) => s.piece === 'well');
  const waterLow = shapes.some((s) => s.piece === 'water' && Math.abs(s.from[1]) < 1e-6) && !shapes.some((s) => s.piece === 'ground' && Math.abs(s.from[1]) < 1e-6 && s.to[0] - s.from[0] > 0.5);
  const snow = nouns.some((n) => /^(skier|snowboarder|sledge|sled|toboggan)$/.test(n)) || shapes.some((s) => /snow|ice/.test(String(s.is || '')));
  const road = shapes.some((s) => s.piece === 'ground' && /road|street|motorway|track/.test(String(s.is || ''))) || bodies.some((b) => b.drives && ['car', 'bus', 'lorry'].includes(b.family) && b.pos(0).y < 0.5);
  const rails = shapes.some((s) => s.piece === 'ground' && /rail/.test(String(s.is || ''))) || bodies.some((b) => b.family === 'train');
  const air = bodies.some((b) => b.family === 'plane');

  // ── the camera's box: every path, and every piece near them
  const pts = [];
  for (const b of bodies) for (let j = 0; j <= 240; j++) { const q = b.pos((tMax * j) / 240); pts.push([q.x, q.y]); if (b.size) { pts.push([q.x, q.y + b.size.top]); } }
  let xLo = Math.min(...pts.map((p) => p[0])), xHi = Math.max(...pts.map((p) => p[0]));
  const reach = Math.max(xHi - xLo, 4) * 0.5 + 6, near = (a, c) => c >= xLo - reach && a <= xHi + reach;
  const add = (x, y) => { if (fin(x) && fin(y)) pts.push([x, y]); };
  for (const s of shapes) {
    if (s.piece === 'box' && near(s.from[0], s.from[0] + s.length)) { add(s.from[0], s.from[1]); add(s.from[0] + s.length, s.from[1] + s.height); }
    else if (s.piece === 'spring' && near(s.from[0], s.from[0] + 1)) { add(s.from[0], s.from[1]); add(s.from[0] + 1.2, s.from[1] + 0.6); }
    else if (s.piece === 'well') { add(s.from[0] - 1, s.from[1]); add(s.from[0] + s.width + 1, s.from[1] + 2.4); add(s.from[0], s.from[1] - s.depth); }
    else if ((s.piece === 'ramp' || s.piece === 'slope' || s.piece === 'hill') && near(Math.min(s.from[0], s.to[0]), Math.max(s.from[0], s.to[0]))) {
      const short = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]) < SHORT || s.piece === 'ramp';
      if (short) { add(...s.from); add(...s.to); }
      else for (const p of [s.from, s.to]) if (near(p[0], p[0])) add(...p);
    } else if ((s.piece === 'cliff' || s.piece === 'drop') && near(s.edge[0], s.edge[0])) { add(...s.edge); add(...s.foot); }
    else if (s.piece === 'gap' && near(s.from[0], s.from[0] + s.length)) { add(...s.from); add(s.from[0] + s.length, s.from[1] - s.depth); }
  }
  for (const l of Object.values(W.links || {})) if (l.pivot) add(l.pivot[0], l.pivot[1] + (l.L > 5 ? 2 : 0.15));
  xLo = Math.min(...pts.map((p) => p[0])); xHi = Math.max(...pts.map((p) => p[0]));
  let yLo = Math.min(...pts.map((p) => p[1])), yHi = Math.max(...pts.map((p) => p[1]));
  const w0 = Math.max(xHi - xLo, 0.5), h0 = Math.max(yHi - yLo, 0.5), px = Math.max(0.35, w0 * 0.08), py = Math.max(0.35, h0 * 0.08);
  const box = { xLo: xLo - px, xHi: xHi + px, yLo: Math.max(0, yLo - py), yHi: yHi + py };
  const bw = box.xHi - box.xLo, bh = box.yHi - box.yLo;
  // (a rig on the floor of a room shows from the floor up: its stand is in the picture)
  if (!raised && !hasWell && bw < 4.5 && bh < 2.8 && bodies.every((b) => b.family === 'bob')) box.yLo = 0;
  for (const b of bodies) if (b.ballR) { const r = Math.max(bw, bh) < 60 ? b.ballR : clamp(Math.max(bw, bh) * 0.004, b.ballR, 0.2); b.size = { lift: r, r, top: 2 * r }; delete b.ballR; }

  // ── the setting: outdoors at the hour that suits it, or a laboratory for a rig that fits on a bench
  const indoor = !raised && !hasWell && bw < 4.5 && bh < 2.8 && bodies.every((b) => ['bob', 'ball', 'block', 'parcel'].includes(b.family)) && surf.every((s) => Math.abs(s.y1) < 1e-6 && Math.abs(s.y2) < 1e-6);
  let backdrop = 'field', mood = 'evening', set = null, ground = null;
  if (indoor) backdrop = 'room';
  else if (hasWell) { backdrop = 'hill'; mood = 'day'; }
  else if (waterLow) { backdrop = 'sea'; mood = 'sunset'; if (standsUp && (first.is || 'cliff') === 'cliff') set = 'coast'; }
  else if (snow) { mood = 'day'; ground = '#eef2f6'; }
  else if (air || road) mood = 'day';
  const props = [];
  if (standsUp) {
    const what = first.is || 'cliff', x = first.edge[0], h = first.edge[1];
    if (what === 'cliff') props.push({ kind: 'cliff', x, h, ...(waterLow ? {} : { sea: false, rock: true }) });
    else if (what === 'tower') props.push({ kind: 'tower', x, h, w: Math.max(2.4, Math.min(12, h * 0.2)) });
    else if (what === 'table') props.push({ kind: 'table', x, h });
    else if (what === 'bridge') props.push({ kind: 'deck', x, h });
    else props.push({ kind: 'building', x, h, w: Math.max(6, Math.min(24, h * 0.5)) });
  }

  // the camera stands on the low side, looking up at what is high: the land to either side of the motion
  const mid = (xLo + xHi) / 2, span = Math.max(bw, 20);
  const leftH = heightAt(land, mid - span * 0.6) + (standsUp && first.edge[0] > mid - span * 0.6 ? first.edge[1] : 0), rightH = heightAt(land, mid + span * 0.6);
  const lowY = Math.min(...bodies.flatMap((b) => [b.pos(0).y, b.pos(tMax).y]));
  const yaw = hasWell ? 16 : indoor ? 20 : leftH > lowY + 3 && leftH > rightH + 3 ? -32 : rightH > lowY + 3 && rightH > leftH + 3 ? 32 : 28;
  const cam = { fit: true, yaw, pitch: hasWell ? 5 : air ? 6 : snow ? 10 : indoor ? 9 : 8, fov: indoor ? 40 : 46, lookY: hasWell ? 0.55 : 0.45, lim: 75, ...(indoor ? { frame: 1.12 } : {}) };

  // the scale along the ground, where the ground is level under the motion
  const level0 = land.length ? land.every((p) => Math.abs(p[1]) < 1e-6 || p[0] < xLo - 1 || p[0] > xHi + 1) : true;
  const ruler = !hasWell && !indoor && level0 && !snow ? 0 : false;

  // ── what the course builder needs (js/render/course3d.js): all of it the compiled scene's, placed
  const riders = [];
  for (const [id, B] of Object.entries(W.bodies)) {
    const ride = (B.steps || []).find((s) => s.kind === 'ride'), T = byKey[id];
    if (!ride || !byKey[ride.on]) continue;
    const host = byKey[ride.on], start = run.bodies[id].at(ride.until?.t ?? 0) || run.bodies[id].at(0), hp = host.pos(ride.until?.t ?? 0);
    const rel = run.events.find((e) => e.body === id && e.kind === 'released'), relStep = (B.steps || []).find((s) => s.kind === 'release');
    const spot = S.things?.find((t) => t.id === id)?.start?.spot || 'window';
    riders.push({ key: id, host: ride.on, spot, off: [start.p[0] - hp.x, start.p[1] - hp.y, start.p[2] - hp.z], tRelease: rel?.t ?? 0, throw: relStep?.throw || [0, 0, 0], body: T });
  }
  // something that sets off from above the land with nothing under it: what it stood on (a rock for a goat, a wall)
  const supports = [];
  for (const b of bodies) {
    const th = S.things?.find((t) => t.id === b.key) || {};
    if (th.start?.in || th.start?.hangs || fin(th.start?.air) || b.drives) continue;
    const p0 = b.pos(0), under = heightAt(land, p0.x);
    const onPiece = shapes.some((s) => (s.piece === 'ramp' || s.piece === 'box' || s.piece === 'slope' || s.piece === 'hill') && p0.x >= Math.min(s.from[0], s.to?.[0] ?? s.from[0] + (s.length || 0)) - 0.05 && p0.x <= Math.max(s.from[0], s.to?.[0] ?? s.from[0] + (s.length || 0)) + 0.05);
    const h = p0.y - under;
    if (h < 0.05 || onPiece || hasWell) continue;
    const thrown = th.launch?.by === 'person' || th.launch?.thrown;
    if (b.family === 'ball' || b.family === 'parcel' || b.family === 'block') {
      if (thrown || (h >= 1 && h <= 2.2)) supports.push({ kind: 'thrower', x: p0.x, y: under, hand: h, key: b.key });
      else if (h > 2.2) props.push({ kind: 'tower', x: p0.x + 0.15, h: p0.y, w: Math.max(2.4, Math.min(12, h * 0.2)) });
      else supports.push({ kind: 'wall', x: p0.x, y: under, top: p0.y });
    } else supports.push({ kind: b.family === 'creature' ? 'rock' : 'wall', x: p0.x, y: under, top: p0.y, key: b.key, len: b.family === 'creature' ? (CREATURE[b.noun] || CREATURE.goat).L : 0.9 });
  }
  // throwers are the stage's own people (js/render/world3d.js 'person' props), who throw what is beside them
  for (const s of supports) if (s.kind === 'thrower') props.push({ kind: 'person', x: s.x - 0.5, y: s.y });

  const links = Object.entries(W.links || {}).map(([id, l]) => ({ id, ...l, holds: Object.entries(W.bodies).filter(([, B]) => (B.steps || []).some((s) => s.link === id)).map(([k]) => k) }));
  const springs = links.filter((l) => l.kind === 'spring').map((l) => {
    const sh = shapes.find((s) => s.piece === 'spring');
    const users = l.holds.map((k) => ({ b: byKey[k], seg: run.bodies[k].segs.find((s) => s.kind === 'spring' && s.link === l.id) })).filter((u) => u.seg);
    const most = Math.max(0, ...run.events.filter((e) => e.kind === 'compressed').map((e) => e.compression || 0));
    const comp = (t) => { for (const u of users) { if (t < u.seg.t0) continue; return Math.max(0, u.seg.at(Math.min(t, u.seg.t1)).compression || 0); } return 0; };
    const axisY = (sh?.from[1] ?? 0) + Math.max(0.12, (users[0]?.b?.side || 0.3) / 2);
    return { id: l.id, contact: sh ? sh.from.slice() : [0, 0], axisY, len0: clamp(most * 2.6, 0.6, 2.6), coilR: clamp((users[0]?.b?.side || 0.3) * 0.32, 0.06, 0.25), compression: comp, most, k: l.k };
  });

  const plan = {
    groundY: (x) => Math.max(heightAt(land, x), standsUp && x < first.edge[0] ? first.edge[1] : 0),
    land: raised && !hasWell ? { pts: land, snow, rough: Math.min(14, span * 0.05) } : null,
    surfaces: W.surfaces || [], g,
    shapes, links, springs, riders, supports, things: bodies,
    road: road ? { x0: box.xLo - span * 3 - 200, x1: box.xHi + span * 3 + 200, z: -1.75 } : null,
    rails: rails ? { x0: box.xLo - span * 3 - 200, x1: box.xHi + span * 3 + 200 } : null,
    snow, indoor, hasWell, waterLow, standsUp, span, box, tMax,
    events: run.events, landings: run.events.filter((e) => e.kind === 'lands'),
  };
  const moments = [...new Set(run.events.filter((e) => MOMENT_KINDS.has(e.kind) && fin(e.t) && e.t > 1e-6 && e.t < tMax - 1e-6).map((e) => Math.round(e.t * 1e6) / 1e6))].sort((a, b) => a - b);

  return {
    kind: 'lab', any3: true, kit3: 'scene', id: `scene:${title || order.join('+')}`, tMax, bodies, units: ['m'], title, moments,
    scene: {
      backdrop, mood, ...(set ? { set } : {}), ...(ground ? { ground } : {}), box, props, cam, ruler,
      follow: [subject],
      ...(indoor ? { room: { x0: box.xLo - 2.2, x1: box.xHi + 2.2, h: Math.max(3.1, box.yHi + 0.6) } } : {}),
      plan,
      // (the camera never goes into the hillside: the land's height under it, and a little for its roll away from the motion)
      ...(plan.land ? { under: (x) => plan.groundY(x) + plan.land.rough * 0.5 } : {}),
      build(c) { buildCourse(c, plan); },
    },
  };
}

export { landOf, heightAt, RAD };
