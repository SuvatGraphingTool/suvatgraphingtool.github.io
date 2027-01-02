// stage3.js — ANY scenario as a place to stand in.
//
// The experiments of js/core/labs.js have a 3D stage of their own
// (js/render/lab.js with js/render/world3d.js). This gives the same stage to
// every other scenario without one being written for each: it asks the
// motion for its moving objects exactly as Resolve does (js/kitresolve.js
// objectsOf: a name, where it is and what it is doing at any time), and hands
// them to that stage as movers. Nothing is worked out here (rule 4): a
// position is the engine's, read at the time asked for; a fall the engine
// measures downwards is stood on the ground it ends at.
//
// What it cannot show yet it leaves to the scenario's own flat stage: a motion
// seen from above (i and j, a map, a river), and the experiments that have a
// stage and a rig of their own. The flat stage is always one press away (2D).

import * as lab from './lab.js';
import * as veil from './veil3d.js';
import { objectsOf } from '../kitresolve.js';
import { filmOf, rateAt } from './shots.js';
import { kitLike } from './kits3d.js';
import { dressRecipe } from './recipe3d.js';
import { standInNoun } from './standin.js';
import { BRANCHES, TREE, nearestBranch } from './backdrops.js';
import { T as Tx, num } from '../notation.js';
const TAU = Math.PI * 2;

const fin = (x) => typeof x === 'number' && isFinite(x);
const PERSON = /runner|athlete|sprinter|girl|boy|man|woman|child|walker|jogger|skater|swimmer|diver|student|cyclist/i;
let cache = { traj: null, second: null, like: null }, button = null, drew = false;

/** The motion as the 3D stage takes one: movers in a place. Null where it cannot be shown this way. (Kept for the motion it was made for.) */
export function likeOf(K, traj, scenario, second = null) {
  if (cache.traj === traj && cache.second === second) return cache.like;
  cache = { traj, second, like: buildLike(K, traj, scenario, second) };
  return cache.like;
}

/** The same, made afresh every time (for a scene of its own: js/render/scene3d.js openScene). */
export function buildLike(K, traj, scenario, second = null) {
  if (traj && (scenario?.id === 'bullet' || scenario?.id === 'monkey')) { try { return pairOf(traj, second, scenario); } catch (e) { console.error('stage3', e); return null; } }
  // two experiments worked by hand, stood up in 3D: the kit's own rig still says when (stage3.over)
  if (traj && K?.id === 'moondrop' && traj.kind === 'moondrop') { try { return moondropLike(traj); } catch (e) { console.error('stage3', e); return null; } }
  if (traj && K?.id === 'bow' && traj.kind === 'bow') { try { return bowLike(traj); } catch (e) { console.error('stage3', e); return null; } }
  // a kit with a stage of its own, side on (the ten of js/kits/ marked flat): its setting built from the kit of parts
  if (traj && K?.flat && !K?.hand) return kitLike(K, traj);
  if (!traj || traj.kind === 'lab' || K?.hand || K?.flat || scenario?.descent) return null;
  let like = null;
  let objs = null; try { objs = objectsOf(K, traj, 0); } catch { objs = null; }
  const tMax = fin(traj.tMax) ? traj.tMax : traj.tFlight;
  if (!objs || !objs.length || !(tMax > 0)) return null;
  const vertical = K?.id === 'pair' || scenario?.kit === 'pair' || scenario?.recipe?.engine === 'pair';   // (two on one vertical line: their heights)
  const axisOf = (ob) => ob.axis || K?.resolveAxis || (vertical ? 'vertical' : '');
  if (objs.some((ob) => ['ij', 'map', 'bank'].includes(axisOf(ob)))) return null;
  const cache = { like: null };   // (the rest of this was written to fill a cache: it fills this one, handed back below)
  const n = objs.length, read = [];
  try {
    for (const [i, ob] of objs.entries()) {
      const ax = axisOf(ob), line = typeof ob.pos(0) !== 'object', up = ax === 'vertical' || ax === 'down';
      const put = (v, flip) => (v && typeof v === 'object' ? { x: fin(v.x) ? v.x : 0, y: fin(v.y) ? v.y : 0 } : !fin(v) ? { x: 0, y: 0 } : ax === 'vertical' ? { x: 0, y: v * flip } : ax === 'down' ? { x: 0, y: -v } : { x: v, y: 0 });
      read.push({ ob, i, line, up, pos: (t) => put(ob.pos(t), 1), vel: (t) => (ob.vel ? put(ob.vel(t), ob.sign || 1) : { x: 0, y: 0 }) });
    }
    let xLo = Infinity, xHi = -Infinity, yLo = Infinity, yHi = -Infinity;
    for (const b of read) for (let j = 0; j <= 80; j++) { const p = b.pos((tMax * j) / 80); xLo = Math.min(xLo, p.x); xHi = Math.max(xHi, p.x); yLo = Math.min(yLo, p.y); yHi = Math.max(yHi, p.y); }
    if (![xLo, xHi, yLo, yHi].every(fin)) return null;
    const lift = yLo < 0 ? -yLo : 0;
    const bodies = read.map((b) => {
      const side = b.line && b.up ? (b.i - (n - 1) / 2) * 0.9 : 0, z = b.line && !b.up && n > 1 ? (b.i - (n - 1) / 2) * 2.6 : 0;
      const pos = (t) => { const p = b.pos(Math.min(Math.max(t, 0), tMax)); return { x: p.x + side, y: p.y + lift }; };
      const vel = (t) => (t >= 0 && t <= tMax ? b.vel(t) : { x: 0, y: 0 });
      const name = b.ob.name || '';
      return { key: `o${b.i}`, name, sprite: b.line && !b.up ? 'car' : PERSON.test(name) ? 'jumper' : 'shot', second: b.i === 1, z, t0: 0, tEnd: tMax, pos, vel, speed: (t) => { const v = vel(t); return Math.hypot(v.x, v.y); } };
    });
    const first = bodies[0].pos(0), thrown = !read[0].line && n === 1;
    const props = !thrown ? [] : first.y > 3 ? [{ kind: 'tower', x: first.x - 0.4, h: first.y, w: Math.max(2.2, first.y * 0.12) }, { kind: 'person', x: first.x - 1, y: first.y }] : [{ kind: 'person', x: first.x - 0.7 }];
    cache.like = { kind: 'lab', any3: true, id: `any:${scenario?.id || K?.id || ''}`, tMax, bodies, units: ['m'], title: '',
      scene: { backdrop: bodies.every((b) => b.sprite === 'car') ? 'road' : 'field', box: { xLo: xLo - 3, xHi: xHi + 3, yLo: 0, yHi: yHi + lift + 2 }, props } };
    // the road (one of the twelve): a car along it
    if (scenario?.road) { for (const b of cache.like.bodies) b.sprite = 'car'; cache.like.scene.backdrop = 'road'; cache.like.scene.props = []; }
    // (a library scene read for a question about something else: what the question names, as its flat stage has it)
    const own = !scenario?.recipe && n === 1 && standInNoun(); if (own) Object.assign(cache.like.bodies[0], { sprite: 'named', noun: own, least: 0.45 });
    // a composed scene is drawn as its recipe says: its place, its things, the edge it leaves (js/render/recipe3d.js)
    if (scenario?.recipe) dressRecipe(cache.like, scenario.recipe);
  } catch (e) { console.error('stage3', e); cache.like = null; }
  like = cache.like;
  return like;
}

/* The two experiments that are a pair: a round fired and a round dropped, a banana thrown and a monkey letting go.
   Each is the engine's own flight (the first is the scenario's motion, the second its companion, js/app.js buildSecond). */
function pairOf(traj, second, scenario) {
  const gun = scenario.id === 'bullet', tMax = traj.tMax;
  const one = (fl, i, o) => {
    const T = fl.tMax ?? tMax, at = (t) => Math.min(Math.max(t, 0), T), p0 = fl.pos(0);
    return { key: `o${i}`, t0: 0, tEnd: T, ...o, pos: (t) => fl.pos(at(t)), vel: (t) => (t >= 0 && t <= T ? fl.vel(at(t)) : { x: 0, y: 0 }), speed(t) { const v = this.vel(t); return Math.hypot(v.x, v.y); }, x0: p0.x };
  };
  const bodies = [one(traj, 0, { name: gun ? 'Fired' : 'Banana', sprite: gun ? 'bullet' : 'banana' })];
  if (second) bodies.push(one(second, 1, gun ? { name: 'Dropped', sprite: 'bullet', second: true, z: -0.45 } : { name: 'Monkey', sprite: 'monkey', second: true }));
  let xLo = 0, xHi = 1, yHi = 1;
  for (const b of bodies) for (let j = 0; j <= 60; j++) { const q = b.pos((tMax * j) / 60); xLo = Math.min(xLo, q.x); xHi = Math.max(xHi, q.x); yHi = Math.max(yHi, q.y); }
  const h = traj.pos(0).y, props = gun ? [{ kind: 'rifle', x: 0, h }] : [{ kind: 'person', x: -0.5 }];
  if (gun) return { kind: 'lab', any3: true, id: `any:${scenario.id}`, tMax, bodies, units: ['m'], title: '',
    scene: { backdrop: 'range', views: second ? 'each' : undefined, box: { xLo: xLo - 3, xHi: xHi + 4, yLo: 0, yHi: yHi + 2 }, props } };
  return monkeyLike(traj, second, scenario, bodies, tMax);
}

/* MONKEY VS HUNTER. The hunter at the left with the banana, the monkey on a branch of the one tree. Before the throw the
   line of sight is the thing to take hold of: a gold sight on it, dragged, turns the aim (the engine solves again, rule 4),
   and it settles on the monkey when it comes close. The camera stands behind the hunter while the aim is set, goes
   side-on as the banana flies, so the two falls can be seen to be the same, and closes in on the monkey as it catches. */
const smooth3 = (a, b, x) => { const u = Math.min(Math.max((x - a) / (b - a || 1e-9), 0), 1); return u * u * (3 - 2 * u); };
const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function monkeyLike(traj, second, scenario, bodies, T) {
  const p0 = traj.pos(0), v0 = traj.vel(0), q = second ? second.pos(0) : { x: p0.x + 8, y: p0.y + 6 }, th = Math.atan2(v0.y, v0.x);
  const b1 = traj.pos(T), m1 = second ? second.pos(Math.min(T, second.tMax ?? T)) : b1;
  const caught = !!second && Math.abs((second.tMax ?? T) - T) < 1e-6 && Math.hypot(b1.x - m1.x, b1.y - m1.y) < 0.75;
  const onMonkey = !!second && Math.abs(th - Math.atan2(q.y - p0.y, q.x - p0.x)) < 0.004;
  const [ban, mon] = bodies;
  ban.size = { lift: 0.24, r: 0.3, top: 0.5 };
  if (mon) mon.catchAt = caught ? T : null;
  if (caught && mon) {
    // (the last few centimetres into its hands: the engine says they touch, within the monkey's own size)
    const fly = ban.pos, held = (t) => { const m = mon.pos(t); return { x: m.x, y: m.y - 0.24 }; };
    ban.pos = (t) => { const k = smooth3(T - 0.07, T, t), a = fly(t); if (k <= 0) return a; const b = held(t); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
  }
  const C = caught ? m1 : b1, xEnd = Math.max(q.x, b1.x);
  let yTop = Math.max(q.y, p0.y); for (let j = 0; j <= 40; j++) yTop = Math.max(yTop, traj.pos((T * j) / 40).y);
  const box = { xLo: -2.5, xHi: xEnd + 2.5, yLo: 0, yHi: yTop + 2.2 };
  const view = (aspect) => {
    const bw = box.xHi - box.xLo, bh = box.yHi, fov = 44, k = 1 / (2 * Math.tan((fov * Math.PI) / 360)), d = Math.max(bw / Math.max(aspect, 0.6), bh) * k * 1.02 + 2;
    const cx = (box.xLo + box.xHi) / 2, cy = bh * 0.5;
    return { pos: [cx - d * 0.2, cy + d * 0.02, d * 1.16], look: [cx, cy, 0], fov };
  };
  const cam = { place({ aspect = 1.6, t = 0, wide } = {}) {
    const side = view(aspect);
    if (wide) return side;
    const up = Math.max(q.y - p0.y, 1);
    const behind = { pos: [-4.4, p0.y + 1.9, 7.4], look: [q.x * 0.5, p0.y + up * 0.4, -0.4], fov: 52 };
    const fl = Math.max(q.y - C.y, 0), cy = C.y + fl * 0.42;   // (the branch it let go of in the picture too, and the fall)
    const close = { pos: [C.x - 2.2, cy + 0.3, 4.3 + fl * 0.75], look: [C.x - 0.1, cy, 0], fov: 40 };
    const e1 = t <= 0 ? 0 : smooth3(0, Math.min(0.45, T * 0.4), t), e2 = caught ? smooth3(T * 0.6, T, t) : 0;
    const a = { pos: mix3(behind.pos, side.pos, e1), look: mix3(behind.look, side.look, e1), fov: behind.fov + (side.fov - behind.fov) * e1 };
    return { pos: mix3(a.pos, close.pos, e2), look: mix3(a.look, close.look, e2), fov: a.fov + (close.fov - a.fov) * e2 };
  } };
  // the sight sits on the line of sight, part of the way out; the line can be taken anywhere along it
  const R = Math.max(q.x - p0.x, 2) / Math.max(Math.cos(th), 0.2), along = (s) => ({ x: p0.x + Math.cos(th) * s, y: p0.y + Math.sin(th) * s });
  const sightAt = Math.min(R * 0.5, 6.5), sight = along(sightAt);
  const lim = scenario.theta || { min: -80, max: 85 };
  const handles = [{ key: 'theta', ...sight, sight: true }, ...[0.25, 0.7, 0.9].map((f) => ({ key: 'theta', ...along(R * f) }))];
  if (second) for (const b of BRANCHES) if (Math.hypot(b.x - q.x, b.y - q.y) > 0.05) handles.push({ key: 'branch', x: b.x, y: b.y, pick: true });
  const fall = caught ? q.y - m1.y : null;
  const over = (g, t, { at, L, flown, num: nm }) => {
    const aiming = !(flown && t > 0), a0 = at(p0.x, p0.y);
    if (aiming && !a0.seen) return;
    g.save();
    if (aiming) {
      // the line of sight, out past the monkey's tree, and the angle it makes with the level at the hand
      const e = along(R * 1.12), a1 = at(e.x, e.y), h1 = at(p0.x + 1.6, p0.y);
      if (a1.seen) { g.setLineDash([10, 7]); g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,214,102,0.95)'; g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(a1.x, a1.y); g.stroke(); }
      if (h1.seen && a1.seen) {
        g.setLineDash([4, 5]); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(h1.x, h1.y); g.stroke(); g.setLineDash([]);
        const s0 = Math.atan2(h1.y - a0.y, h1.x - a0.x), s1 = Math.atan2(a1.y - a0.y, a1.x - a0.x), r = 46;
        g.lineWidth = 2.4; g.strokeStyle = '#ffd666'; g.beginPath(); g.arc(a0.x, a0.y, r, s0, s1, s1 < s0); g.stroke();
        const sm = (s0 + s1) / 2;
        L.add(Tx`${num((th * 180) / Math.PI, 1)}°`, a0.x + Math.cos(sm) * (r + 12), a0.y + Math.sin(sm) * (r + 12), { color: '#ffd666', size: 17, weight: 800, align: Math.cos(sm) < 0 ? 'right' : 'left', pri: 10, maxPush: 20 });
      }
      g.setLineDash([]);
      const s = at(sight.x, sight.y), hot = lab.rig.drag === 'theta';
      if (s.seen) {
        g.fillStyle = hot ? 'rgba(255,214,102,0.5)' : 'rgba(255,214,102,0.28)'; g.strokeStyle = '#ffd666'; g.lineWidth = 2.6;
        g.beginPath(); g.arc(s.x, s.y, hot ? 17 : 15, 0, TAU); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(s.x - 7, s.y); g.lineTo(s.x + 7, s.y); g.moveTo(s.x, s.y - 7); g.lineTo(s.x, s.y + 7); g.stroke();
        const nx = -Math.sin(th), ny = Math.cos(th), up = at(sight.x + nx * 0.7, sight.y + ny * 0.7);
        if (up.seen && !hot) { const ux = up.x - s.x, uy = up.y - s.y, ul = Math.hypot(ux, uy) || 1; for (const sg of [1, -1]) { const cx = s.x + (ux / ul) * 27 * sg, cy = s.y + (uy / ul) * 27 * sg; g.fillStyle = '#ffd666'; g.beginPath(); g.moveTo(cx + (ux / ul) * 6 * sg, cy + (uy / ul) * 6 * sg); g.lineTo(cx - (uy / ul) * 6, cy + (ux / ul) * 6); g.lineTo(cx + (uy / ul) * 6, cy - (ux / ul) * 6); g.fill(); } }
        L.add(onMonkey ? 'aimed straight at the monkey' : 'drag to aim', s.x + 24 * (Math.sin(th) > 0.85 ? 1 : 0.2), s.y - 30, { color: '#ffd666', size: 14, weight: 800, align: 'center', pri: 9, maxPush: 30 });
      }
      // the other branches, as places to move the monkey to
      for (const hd of handles) if (hd.pick) { const b = at(hd.x, hd.y); if (!b.seen) continue; g.fillStyle = 'rgba(255,255,255,0.22)'; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.6; g.beginPath(); g.arc(b.x, b.y, 7, 0, TAU); g.fill(); g.stroke(); }
    } else {
      // in flight: where each would be with no gravity — the banana on the line of sight, the monkey still on its branch —
      // and how far each has fallen below that. The two are the same, all the way.
      const tt = Math.min(t, T), e = { x: q.x, y: p0.y + Math.tan(th) * (q.x - p0.x) }, a1 = at(e.x, e.y);
      if (a1.seen && a0.seen) { g.setLineDash([10, 7]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,214,102,0.5)'; g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(a1.x, a1.y); g.stroke(); g.setLineDash([]); }
      const gb = { x: p0.x + v0.x * tt, y: p0.y + v0.y * tt }, pairs = [[gb, traj.pos(tt), 'banana']];
      if (mon) pairs.push([q, second.pos(Math.min(tt, second.tMax ?? T)), 'monkey']);
      pairs.forEach(([gh, bd, who], i) => {
        const s0 = at(gh.x, gh.y), s1 = at(bd.x, bd.y), fl = gh.y - bd.y;
        if (!s0.seen || !s1.seen || !(fl > 0.03)) return;
        g.strokeStyle = '#ffd666'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(s0.x, s0.y); g.lineTo(s1.x, s1.y); g.stroke();
        g.fillStyle = 'rgba(20,16,8,0.45)'; g.lineWidth = 1.8; g.beginPath(); g.arc(s0.x, s0.y, 6, 0, TAU); g.fill(); g.stroke();
        if (!(caught && t >= T)) L.add(Tx`${num(fl, 2)} [m]`, (s0.x + s1.x) / 2 + (i ? 12 : -12), (s0.y + s1.y) / 2, { color: '#ffd666', size: 14, weight: 800, align: i ? 'left' : 'right', pri: 8, maxPush: 26 });
      });
      if (caught && t >= T - 1e-6) {
        const top = at(q.x, q.y), m = at(m1.x, m1.y);
        if (m.seen) {
          L.add('Caught!', m.x + 64, m.y + 10, { color: '#ffd666', size: 26, weight: 800, align: 'left', pri: 12, maxPush: 30 });
          L.add(`both fell ${Tx`${num(fall, 2)} [m]`} below the line`, m.x + 64, m.y + 40, { color: '#ffffff', size: 15, weight: 800, align: 'left', pri: 11, maxPush: 30 });
        }
        if (top.seen) L.add('where both would be with no gravity', top.x + 14, top.y - 4, { color: '#ffd666', size: 13, weight: 700, align: 'left', pri: 7, maxPush: 30 });
      }
    }
    g.restore();
  };
  return { kind: 'lab', any3: true, id: `any:${scenario.id}`, tMax: T, bodies, units: ['m'], title: '', moments: [T],
    scene: { backdrop: 'field', box, props: [{ kind: 'person', x: -0.5 }], branches: BRANCHES, trunk: TREE.x, noVel: true, cam, over, handles, hold: caught ? 2.6 : 1.2,
      drag: (key, x, y) => key === 'branch' ? nearestBranch(x, y) : Math.round(Math.min(Math.max((Math.atan2(y - p0.y, Math.max(x - p0.x, 0.3)) * 180) / Math.PI, lim.min ?? -80), lim.max ?? 85) * 10) / 10,
      hint: second ? 'drag the gold sight to aim · tap a branch to move the monkey · Space throws' : null } };
}

/* HAMMER AND FEATHER on the Moon: an astronaut facing the student, an arm out to each side, the hammer in the near
   hand and the feather in the far one. Both fall as the engine says (js/core/moondrop.js f.y); where they are across,
   and the 6 cm from each one's lowest point to the grip, are staging. */
const OUT = 0.5, GRIP = 0.06;
function moondropLike(f) {
  const T = f.tMax, one = (key, name, sprite, x, second) => ({ key, name, sprite, second, t0: 0, tEnd: T, x0: x,
    pos: (t) => ({ x, y: f.y(Math.min(Math.max(t, 0), T)) }), vel: (t) => ({ x: 0, y: t > 0 && t <= T ? -f.speed(t) : 0 }), speed(t) { return Math.abs(this.vel(t).y); } });
  const bodies = [one('hammer', 'Hammer', 'hammer', -OUT), one('feather', 'Feather', 'feather', OUT, true)];
  for (const b of bodies) b.size = { lift: 0.06, r: 0.18, top: 0.14 };
  return { kind: 'lab', any3: true, id: 'any:moondrop', tMax: T, bodies, units: ['m'], title: '', moments: [T],
    scene: { backdrop: 'field', mood: 'moon', ground: '#9fa2a8', box: { xLo: -1.6, xHi: 1.6, yLo: 0, yHi: Math.max(2.1, f.h + 0.5) },
      props: [{ kind: 'person', act: 'hold', suit: true, x: 0, out: OUT, reach: f.h + GRIP }], join: true,
      hint: 'click to let go · drag to look round', fixed: true } };
}

/* AIM ABOVE THE APPLE in a farmyard: the archer at the line, the barn's end wall D off with the apple on its corner
   post. The arrow is the engine's flight (js/core/bow.js f.pos); the apple does not move. The aim is the student's,
   dragged up or down the wall; a tap looses. */
function bowLike(f) {
  const T = f.tMax, at = (t) => Math.min(Math.max(t, 0), T);
  const arrow = { key: 'arrow', name: 'Arrow', sprite: 'arrow', t0: 0, tEnd: T, pos: (t) => f.pos(at(t)), vel: (t) => f.vel(at(t)), speed(t) { const v = this.vel(t); return Math.hypot(v.x, v.y); }, size: { lift: 0, r: 0.4, top: 0.1 } };
  const R = f.r || 0.05, AX = f.D - R - 0.12, apple = { key: 'apple', name: 'Apple', sprite: 'apple', second: true, t0: 0, tEnd: 1e9, noPath: true, size: { lift: R, r: R, top: 2 * R },
    pos: () => ({ x: AX, y: f.H - R }), vel: () => ({ x: 0, y: 0 }), speed: () => 0 };
  const hiY = Math.max(f.aimH || 0, f.H, f.h) + 2, end = f.pos(T);
  // THE CAMERA. Behind the archer while the aim is set; then alongside the arrow, the arrow and where it would be with no
  // gravity both in the picture, the gap between them growing; and it stops at the barn wall, where the answer is.
  const cam = { place({ aspect = 1.6, t = 0, wide } = {}) {
    if (wide) { const w = f.D + 5, d = (Math.max(w / Math.max(aspect, 0.6), hiY) / (2 * Math.tan((42 * Math.PI) / 360))) * 1.05 + 2; return { pos: [f.D / 2 - d * 0.15, hiY * 0.45 + 0.6, d], look: [f.D / 2, hiY * 0.45, 0], fov: 42 }; }
    const behind = { pos: [-5.4, f.h + 1.0, 4.6], look: [f.D * 0.55, f.h + 0.2, -0.7], fov: 46 };
    const track = (u) => { const a = f.pos(at(u)), gh = f.aimed(at(u)), ym = (a.y + gh.y) / 2, gap = Math.abs(gh.y - a.y), x = Math.min(a.x, f.D - 0.4);
      return { pos: [x - 2.6, ym + 0.55, 4.6 + gap * 1.2], look: [x + 0.9, ym - 0.05, 0], fov: 44 }; };
    if (t <= 0) return behind;
    const k = smooth3(0, Math.min(0.3, T * 0.35), t), tr = track(t), ke = f.short ? 0 : smooth3(T * 0.72, T, t);
    // (at the wall, round to face its end, where the apple hangs on the corner post)
    const top = Math.max(f.aimH, f.H + (f.hit ? 0 : f.needOff ?? 0), end.y), bot = Math.min(end.y, f.H), gap = top - bot, ym = (top + bot) / 2 - gap * 0.12 - 0.15;
    const face = { pos: [f.D - 3.6 - gap * 1.0, ym + 0.35, 2.6 + gap * 1.0], look: [f.D, ym, 0.1], fov: 42 };
    const a = { pos: mix3(behind.pos, tr.pos, k), look: mix3(behind.look, tr.look, k), fov: behind.fov + (tr.fov - behind.fov) * k };
    return { pos: mix3(a.pos, face.pos, ke), look: mix3(a.look, face.look, ke), fov: a.fov + (face.fov - a.fov) * ke };
  } };
  const m2 = (x) => Tx`${num(Math.abs(x), 2)} [m]`;
  const over = (g, t, { at: pt, L, flown, done }) => {
    const aiming = !(flown && t > 0), a0 = pt(0, f.h), wall = pt(f.D - 0.02, f.aimH), ap = pt(AX, f.H - R);
    g.save();
    if (aiming) {
      // the line of sight, to the point on the wall it is aimed at; the apple ringed; how far above it the aim is
      if (a0.seen && wall.seen) { g.setLineDash([10, 7]); g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,214,102,0.95)'; g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(wall.x, wall.y); g.stroke(); g.setLineDash([]); }
      if (ap.seen) { g.lineWidth = 2; g.strokeStyle = '#ff6b5e'; g.beginPath(); g.arc(ap.x, ap.y, 11, 0, TAU); g.stroke(); }
      if (wall.seen) {
        const hot = lab.rig.drag === 'theta';
        g.fillStyle = hot ? 'rgba(255,214,102,0.5)' : 'rgba(255,214,102,0.25)'; g.strokeStyle = '#ffd666'; g.lineWidth = 2.6;
        g.beginPath(); g.arc(wall.x, wall.y, hot ? 17 : 14, 0, TAU); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(wall.x - 7, wall.y); g.lineTo(wall.x + 7, wall.y); g.moveTo(wall.x, wall.y - 7); g.lineTo(wall.x, wall.y + 7); g.stroke();
        const off = f.aimOff || 0, words = Math.abs(off) < 0.02 ? 'aimed straight at the apple' : `aimed ${m2(off)} ${off > 0 ? 'above' : 'below'} the apple`;
        L.add(words, wall.x - 22, wall.y - 26, { color: '#ffd666', size: 14, weight: 800, align: 'right', pri: 10, maxPush: 30 });
      }
    } else {
      // in flight: where the arrow would be with no gravity, on the line of sight, and how far below that it has fallen
      const tt = Math.min(t, T), gh = f.aimed(tt), a = f.pos(tt), s0 = pt(gh.x, gh.y), s1 = pt(a.x, a.y), fl = f.fallen(tt);
      if (a0.seen && wall.seen) { g.setLineDash([10, 7]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,214,102,0.6)'; g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(wall.x, wall.y); g.stroke(); g.setLineDash([]); }
      else if (s0.seen) { const b = pt(gh.x - 6 * Math.cos(f.theta * Math.PI / 180), gh.y - 6 * Math.sin(f.theta * Math.PI / 180)), e = pt(f.D - 0.02, f.aimH); if (b.seen) { g.setLineDash([10, 7]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,214,102,0.6)'; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(e.seen ? e.x : s0.x, e.seen ? e.y : s0.y); g.stroke(); g.setLineDash([]); } }
      if (s0.seen && s1.seen && fl > 0.005) {
        g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(s0.x, s0.y); g.lineTo(s1.x, s1.y); g.stroke();
        g.strokeStyle = '#ffd666'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(s0.x, s0.y); g.lineTo(s1.x, s1.y); g.stroke();
        g.fillStyle = 'rgba(20,16,8,0.45)'; g.lineWidth = 1.8; g.beginPath(); g.arc(s0.x, s0.y, 6, 0, TAU); g.fill(); g.stroke();
        if (t < T) {
          L.add('with no gravity', s0.x + 12, s0.y - 12, { color: '#ffd666', size: 13, weight: 700, align: 'left', pri: 7, maxPush: 20 });
          L.add(`${Tx`${num(fl, 2)} [m]`} fallen`, (s0.x + s1.x) / 2 + 12, (s0.y + s1.y) / 2, { color: '#ffd666', size: 15, weight: 800, align: 'left', pri: 9, maxPush: 20 });
        }
      }
      if (t >= T - 1e-6 && !f.short) {
        // at the wall: where it was aimed, where it went in, and the aim that hits
        const hit = f.hit, x = s1.x + 16;
        if (s0.seen) L.add(Math.abs(f.aimOff) < 0.02 ? 'aimed here, at the apple' : 'aimed here', s0.x + 16, s0.y - 4, { color: '#ffd666', size: 14, weight: 800, align: 'left', pri: 10, maxPush: 26 });
        if (s1.seen) {
          L.add(hit ? 'Hit!' : f.miss < 0 ? 'Under the apple.' : 'Over the apple.', x + 4, s1.y + 30, { color: '#ffffff', size: 24, weight: 800, align: 'left', pri: 12, maxPush: 30 });
          L.add(`It fell ${m2(f.drop)} below the line on the way.`, x + 4, s1.y + 58, { color: '#ffffff', size: 15, weight: 700, align: 'left', pri: 11, maxPush: 30 });
          if (!hit && f.needOff != null) L.add(`Aim ${m2(f.needOff)} above the apple and it hits.`, x + 4, s1.y + 88, { color: '#ffd666', size: 15, weight: 800, align: 'left', pri: 11, maxPush: 30 });
          if (hit) L.add(`Aimed ${m2(f.aimOff)} above it: exactly the fall.`, x + 4, s1.y + 88, { color: '#ffd666', size: 15, weight: 800, align: 'left', pri: 11, maxPush: 30 });
        }
        if (!hit && f.needOff != null) {
          const n = pt(f.D - 0.02, f.H + f.needOff);
          if (n.seen) { g.setLineDash([4, 4]); g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(n.x, n.y, 12, 0, TAU); g.stroke(); g.setLineDash([]); L.add('aim here to hit', n.x - 18, n.y, { color: '#ffffff', size: 14, weight: 800, align: 'right', pri: 10, maxPush: 26 }); }
        }
      }
    }
    g.restore();
  };
  return { kind: 'lab', any3: true, id: 'any:bow', tMax: T, bodies: [arrow, apple], units: ['m'], title: '', moments: [T],
    scene: { backdrop: 'field', box: { xLo: -2.5, xHi: f.D + 2.5, yLo: 0, yHi: hiY }, noVel: true, cam, over, hold: 3.2,
      props: [{ kind: 'person', act: 'draw', x: 0, h: f.h }, { kind: 'barn', x: f.D, nail: f.H + R * 0.9 }],
      handles: [{ key: 'theta', x: f.D - 0.05, y: f.aimH, aim: true }],
      drag: (key, x, y) => Math.round((Math.atan2(Math.min(Math.max(y, 0.2), f.aimMax || 30) - f.h, f.D) / (Math.PI / 180)) * 100) / 100,
      hint: 'drag the aim up the wall · click to shoot' } };
}

/* A kit's own hand (its rig says when: held out, aimed, let go), worked through the 3D stage while that is on show: a
   drag goes round the place or moves a handle, a press that does not move is the kit's own "go". */
const overs = new WeakMap();
/** The kits worked by hand that have a 3D stage of their own (above). */
export const HANDS3 = new Set(['moondrop', 'bow']);
export function over(H) {
  if (overs.has(H)) return overs.get(H);
  const o = {
    reset: (ctx, why) => H.reset(ctx, why), press: (ctx) => H.press(ctx), look: (...a) => H.look?.(...a),
    step: (dt, ctx) => H.step(dt, ctx) || !!lab.rig.grab || !!lab.rig.drag,
    pointer(kind, x, y, e, ctx) {
      if (!drew || !cache.like || lab.rig.view !== 'road' || !lab.ready3()) return H.pointer(kind, x, y, e, ctx);
      const grab = lab.rig.grab, out = lab.hand.pointer(kind, x, y, e, { solved: { f: cache.like }, set: (v) => ctx.set(v), start() {}, t: ctx.t, playing: ctx.playing });
      if (grab && !lab.rig.grab && !grab.moved && kind === 'up') H.press(ctx);   // (a tap in the place)
      return out;
    },
  };
  overs.set(H, o); return o;
}

/** Which way the flight is seen: '3d' (a place to stand in) or '2d' (the flat stage, with its resolve). */
export function setView(v) { lab.rig.view = v === '2d' ? 'side' : 'road'; if (typeof window !== 'undefined') window.dispatchEvent(new Event('resize')); }

/** Is this scenario one the 3D stage can take? (Then its pointer comes here first.) */
export const wanted = (scenario, K, traj, second) => !!likeOf(K, traj, scenario, second);

/* The way back from the flat stage, where the flat stage is the scenario's own and has no chip for it. */
function showButton(canvas, on) {
  if (typeof document === 'undefined') return;
  if (!button) {
    button = document.createElement('button'); button.type = 'button'; button.textContent = '3D'; button.setAttribute('aria-label', '3D');
    button.style.cssText = 'position:absolute;left:14px;bottom:64px;z-index:5;height:34px;padding:0 13px;border-radius:17px;font:600 14px var(--font, system-ui, sans-serif);color:var(--ink,#f4f1ee);background:color-mix(in srgb, var(--surface,#131210) 72%, transparent);border:1.4px solid color-mix(in srgb, var(--ink,#f4f1ee) 35%, transparent);cursor:pointer';
    button.addEventListener('click', () => { lab.rig.view = 'road'; window.dispatchEvent(new Event('resize')); });
  }
  const host = canvas.parentElement;
  if (host && button.parentElement !== host) host.appendChild(button);
  button.hidden = !on;
}

/** Draw it. False where this is not for it, or the place has not arrived yet: the scenario's own stage draws then. */
let r3 = null, r3p = null, ranged = false;
export function paint(canvas, cam, o, K, scenario) {
  drew = false; ranged = false;
  veil.label(scenario?.name);
  const like = likeOf(K, o?.traj, scenario, o?.second || null);
  if (!like) { showButton(canvas, false); r3?.hide2D(); return false; }
  // the film's moments: the end, and the instant the engine marks (a meeting, a landing, the top)
  const mk = o?.markers?.mark?.t, key = `${like.tMax}|${Number.isFinite(mk) ? mk : ''}`, own = like.moments || [];
  const dir = scenario?.direction;
  if (like.filmKey !== key) { like.film = filmOf({ tMax: like.tMax, moments: [...own, ...(Number.isFinite(mk) ? [mk] : [])], still: dir?.slow === 'none' || like.still }); like.filmKey = key; }
  if (dir?.time && like.scene.mood !== dir.time && like.scene.mood !== 'moon' && like.scene.mood !== 'mars') like.scene.mood = dir.time;   // a composed scene's hour (js/compose/registry.js DIRECTION); the Moon has none
  const three = lab.rig.view === 'road' && lab.ready3();
  showButton(canvas, lab.rig.view !== 'road');
  if (!three) { r3?.hide2D(); if (lab.rig.view === 'road') lab.waiting3(canvas); return false; }
  // the bullet: its own range, one rig on a bench, the string pulled as on the flat stage, then two cameras (js/render/range3d.js)
  if (scenario?.stage === 'range') {
    if (!r3) { lab.waiting3(canvas, true); if (!r3p) { r3p = import('./range3d.js').then((m) => { r3 = m; window.dispatchEvent(new Event('resize')); }); veil.hold(r3p, canvas.parentElement); } return false; }
    lab.rig.hits = { chips: [], view: null, ride: null };
    if (r3.paint(canvas, o)) { drew = true; ranged = true; return true; }
    r3.hide2D(); return false;
  }
  r3?.hide2D(); ranged = false;
  lab.rig.phase = 'shown';                       // nothing here is set going by hand: the app's own Launch does it
  canvas._shown = null;
  // (whatever goes wrong in the place, the scenario's own stage is still there: this one is not asked again for this motion)
  try { lab.render(canvas, cam, { ...o, traj: like, fired: o.fired ?? true }); } catch (e) { console.error('stage3', e); cache.like = null; showButton(canvas, false); return false; }
  drew = true;
  return true;
}

/* What a press in the place chooses (the monkey's branch), handed to the app, which solves again (rule 4). */
let setter = null;
export function onSet(fn) { setter = fn; }

/** The pointer in the place: the camera taken round, the chips, a branch for the monkey. Nothing else is the stage's. */
export const hand = {
  reset: () => false,
  press: () => false,
  step: () => !!lab.rig.grab,
  look() {},
  pointer(kind, x, y, e, ctx) {
    if (!cache.like || lab.rig.view !== 'road' || !lab.ready3()) return false;
    return lab.hand.pointer(kind, x, y, e, { solved: { f: cache.like }, set: (v) => setter?.(v), start() {}, t: ctx?.t, playing: ctx?.playing });
  },
};

/** How fast the clock should run at t: slowed near a moment while the 3D stage is on show (js/render/shots.js), else 1. */
export function slow(t) {
  const f = cache.like?.film;
  if (ranged) return 1;                          // the bullet runs on the flat stage's clock exactly
  return f && lab.rig.view === 'road' && lab.ready3() && lab.rig.cam?.yaw === 0 && lab.rig.cam?.pitch === 0 && (lab.rig.cam?.zoom ?? 1) === 1 && lab.rig.wide == null ? rateAt(f, t) : 1;
}

/** Did the last frame go to the 3D stage? (Then the flat stage's trail of screen points means nothing: the camera moves.) */
export const drew3 = () => drew;

/** What the 3D stage is drawing now (for looking at it from the console). */
export const current3 = () => cache.like;
