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
import { BRANCHES, TREE, nearestBranch } from './backdrops.js';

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
  // The monkey: one tree with every branch the flat stage has (js/render/backdrops.js BRANCHES), in a frame that does
  // not move when the monkey does. Each branch is a place to put it (a tap, or the monkey dragged); the aim is the
  // line from the hand to the monkey, and in flight each is shown below where it would be with no gravity.
  const q = second ? second.pos(0) : traj.pos(0), v0 = traj.vel(0), p0 = traj.pos(0);
  return { kind: 'lab', any3: true, id: `any:${scenario.id}`, tMax, bodies, units: ['m'], title: '',
    scene: { backdrop: 'field', box: { xLo: -3, xHi: TREE.x + 2, yLo: 0, yHi: TREE.top + 1 }, props,
      branches: BRANCHES, trunk: TREE.x,
      handles: second ? BRANCHES.map((b) => ({ key: 'branch', x: b.x, y: b.y, pick: true, on: Math.hypot(b.x - q.x, b.y - q.y) < 0.05 })) : undefined,
      drag: (key, x, y) => nearestBranch(x, y),
      aim: second ? { x0: p0.x, y0: p0.y, x1: q.x, y1: q.y, ux: v0.x, uy: v0.y } : null } };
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
  const R = f.r || 0.05, apple = { key: 'apple', name: 'Apple', sprite: 'apple', second: true, t0: 0, tEnd: 1e9, noPath: true, size: { lift: R, r: R, top: 2 * R },
    pos: () => ({ x: f.D - R - 0.12, y: f.H - R }), vel: () => ({ x: 0, y: 0 }), speed: () => 0 };
  const hiY = Math.max(f.aimH || 0, f.H, f.h) + 2;
  return { kind: 'lab', any3: true, id: 'any:bow', tMax: T, bodies: [arrow, apple], units: ['m'], title: '', moments: [T],
    scene: { backdrop: 'field', box: { xLo: -2.5, xHi: f.D + 2.5, yLo: 0, yHi: hiY },
      props: [{ kind: 'person', act: 'draw', x: 0, h: f.h }, { kind: 'barn', x: f.D, nail: f.H + R * 0.9 }],
      aim: { x0: 0, y0: f.h, x1: f.D, y1: f.aimH, ux: f.vx, uy: f.vy, label: f.aimOff > 0.02 ? 'aimed here' : 'aimed straight at the apple', drag: 'theta' },
      handles: [{ key: 'theta', x: f.D - 0.05, y: f.aimH, aim: true }],
      drag: (key, x, y) => Math.round((Math.atan2(Math.min(Math.max(y, 0.2), f.aimMax || 30) - f.h, f.D) / (Math.PI / 180)) * 100) / 100,
      hint: 'drag the aim up the wall · click to shoot', shoulder: true } };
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
