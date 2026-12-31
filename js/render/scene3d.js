// scene3d.js — ONE CALL: a question's recipe in, a 3D scene out, in any box on
// the page.
//
//   import { openScene } from './render/scene3d.js';
//   const s = await openScene({ backdrop: 'cliff', engine: 'projectile',
//                               objects: [{ figure: 'car' }], numbers: { h: 40, u: 15, theta: 0 } }, box);
//   s.ok        false, with s.reason a student can read, where it cannot be built
//   s.play()    s.pause()    s.seek(t)    s.destroy()      s.scenario, s.kit, s.solved
//
// What it takes, as the first argument:
//   - a composer recipe (js/compose/recipe.js: what Ask Suvat writes for a question no library scenario fits);
//   - { library: 'over-a-pulley', values: {…} } — a library scenario (js/library.js), with its example
//     numbers, or with `values` in their place (all of them: they are not laid over the example's); any scenario with a kit, the ten mechanics kits included;
//   - { scenario, kit, values } — a scenario already made;
//   - { scenario, traj, second, kit? } — a motion already solved (the whiteboard's: js/board/blueprint.js solveObject
//     gives { scenario, traj, second }), the twelve included;
//   - { scene, title? } — a scene description (js/scene/ir.js: a course, the things on it, their story). It is
//     checked and run on the step-by-step engine (js/scene/engine.js), and drawn as js/scene/like3d.js lays it out.
//
// The AI's only job stays writing the recipe. Nothing is generated here: the engine solves it (rule 4), the
// 3D stage builds the place from the kit of parts (js/render/parts3d.js, js/render/kits3d.js,
// js/render/recipe3d.js), and the film (js/render/shots.js) picks the camera. It plays by itself, loops if
// asked, and can be turned round with a drag; the paths, the velocity arrows (dashed across, solid up and
// down: rule 2) and the forces are laid over it as on the main stage.

import { compose, composeKindly } from '../compose/recipe.js';
import { KITS, withKits } from '../kits/held.js';
import { byId } from '../scenarios.js';
import { buildLike } from './stage3.js';
import { filmOf, shotAt } from './shots.js';
import { overlay3 } from './lab.js';
import { palette, labels } from './util.js';
import * as veil from './veil3d.js';

let spare = null;   // a world let go by the last box, kept for the next: its renderer, models, environments and compiled shaders

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** The scenario, its kit and its numbers, from whatever was handed in. */
function resolve(input) {
  if (!input || typeof input !== 'object') return { ok: false, reason: 'Nothing to build.' };
  if (input.scenario && input.traj) return { ok: true, scenario: input.scenario, kit: input.kit || null, traj: input.traj, second: input.second || null };
  if (input.scenario && input.kit) return { ok: true, scenario: input.scenario, kit: input.kit, values: input.values || input.scenario.example || {} };
  if (input.library) {
    const s = byId(input.library), K = s && KITS[s.kit];
    if (!s) return { ok: false, reason: `There is no scenario called “${String(input.library).slice(0, 40)}”.` };
    if (!K) return { ok: false, reason: 'That scenario has no scene of its own to stand in yet.' };
    return { ok: true, scenario: s, kit: K, values: input.values || s.example || s.params || {} };   // (values whole, not laid over the example: a kit's facts go together)
  }
  const c = input.kindly === false ? compose(input) : composeKindly(input);
  if (!c.ok) return { ok: false, reason: c.reason };
  return { ok: true, scenario: c.scenario, kit: c.kit, values: c.boxes };
}

/** A scene description, solved on the step-by-step engine and laid out for the stage (loaded only when one is asked for). */
/** a solved sketch (js/scene/sketch.js), stood up in 3D by js/render/sketch3d.js */
async function stood(input) {
  const { sketchLike } = await import('./sketch3d.js'), title = String(input.title || '').slice(0, 120);
  const like = sketchLike(input.sketch, { title, text: input.text || '' });
  if (!like) return { ok: false, reason: 'That sketch has nothing in it to stand up.' };
  return { ok: true, scenario: { id: 'sketch', name: title || 'A scene', direction: {} }, kit: null, like };
}
async function described(input) {
  const [{ solve }, { sceneLike }] = await Promise.all([import('../scene/ir.js'), import('../scene/like3d.js')]);
  let res;
  try { res = solve(input.scene); } catch { return { ok: false, reason: 'That scene could not be laid out.' }; }
  if (!res?.ok) {
    const e = (res?.errors || [])[0];
    return { ok: false, reason: e?.hint || res?.reason || 'That scene could not be laid out.', errors: res?.errors || [] };
  }
  const title = String(input.title || input.scene.title || '').slice(0, 120);
  const like = sceneLike(res, { title });
  if (!like) return { ok: false, reason: 'There is nothing in that scene to draw.' };
  return { ok: true, scenario: { id: 'scene', name: title || 'A scene', direction: {} }, kit: null, like, solved: res };
}

/**
 * Build the 3D scene of a question in `container` (any element with a size) and play it.
 * @param input      a recipe, { library, values }, or { scenario, kit, values }
 * @param container  the element it fills
 * @param opts       { autoplay = true, loop = true, seconds: how long the motion should take on screen (default
 *                   its own length, between 3 and 8 s), onTime(t) }
 * @returns {Promise<{ ok: true, scenario, kit, solved, play, pause, seek, time, tMax, onTime, resolveAt, resetView, destroy } | { ok: false, reason }>}
 */
export async function openScene(input, container, opts = {}) {
  if (input?.scene && typeof input.scene === 'object') {
    // (a thing in it that nothing here can draw: what it is made of, asked for while the veil is up — js/scene/looks.js)
    const { learnLooks } = await import('../scene/looks.js'), asked = learnLooks(input.scene);
    if (asked) { veil.label(String(input.title || '').slice(0, 120)); veil.hold(asked, container); await asked; }
  }
  if (input?.sketch) {
    const { learnLooks } = await import('../scene/looks.js'), asked = learnLooks(input.sketch);
    if (asked) { veil.label(String(input.title || '').slice(0, 120)); veil.hold(asked, container); await asked; }
  }
  // (a recipe, or a scenario of the library, stands on a kit: a scene and a sketch do not, and never wait for them)
  if (input && !input.sketch && !(input.scene && typeof input.scene === 'object') && !(input.scenario && (input.traj || input.kit))) { try { await withKits(); } catch { return { ok: false, reason: 'That did not load. Check the connection and try again.' }; } }
  const r = input?.sketch ? await stood(input) : input?.scene && typeof input.scene === 'object' ? await described(input) : resolve(input);
  if (!r.ok) return r;
  const { scenario, kit: K } = r;
  let solved;
  if (r.like) solved = { ok: true, f: r.like, scene: r.solved };   // (a scene description: solved and laid out already)
  else if (r.traj) solved = { ok: true, f: r.traj };   // (a motion already solved: the whiteboard's own, js/board/blueprint.js solveObject)
  else {
    try { solved = K.solve(K.read(r.values)); } catch (e) { return { ok: false, reason: 'The numbers do not make a motion the engine can run.' }; }
    if (!solved?.ok) return { ok: false, reason: solved?.reason || 'The numbers do not make a motion the engine can run.' };
  }
  const like = r.like || buildLike(K, solved.f, scenario, r.second || null);
  if (!like) return { ok: false, reason: 'This one is drawn side on only, for now.' };
  // the veil over the box while the place is made (js/render/veil3d.js); the world is kept between boxes, so the next is quicker
  veil.label(scenario.name || '');
  let world, made;
  const work = (async () => {
    // (a described scene's made models, fetched while the place is made: js/render/assets3d.js; what fails is drawn in code)
    const kit = like.scene?.assets?.length && like.scene.plan ? Promise.all([import('./assets3d.js'), import('../../vendor/three/three.module.min.js')]).then(([A, THREE]) => A.load(THREE, like.scene.assets, { url: (p) => new URL(`../../${p}`, import.meta.url).href })).then((got) => { like.scene.plan.got = got; }).catch((e) => console.warn('assets3d', e)) : null;
    world = spare || await (await import('./world3d.js')).make(); spare = null;
    await kit;
  })();
  veil.hold(work, container);
  try { await work; } catch { return { ok: false, reason: 'This browser cannot draw in 3D (no WebGL).' }; }

  if (scenario.direction?.time && !like.scene.mood) like.scene.mood = scenario.direction.time;
  like.film = filmOf({ tMax: like.tMax, moments: like.moments || [], still: like.still || scenario.direction?.slow === 'none' });

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab;border-radius:inherit';
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', scenario.name || 'A 3D scene of the question');
  container.insertBefore(canvas, container.firstChild);
  const g = canvas.getContext('2d');
  const cam = { yaw: 0, pitch: 0, zoom: 1 };
  const show = opts.seconds > 0 ? opts.seconds : clamp(like.tMax, 3, 8), rate = like.tMax / show, HOLD = 0.7, REST = 2.6;
  // whoever plays along (the studio's 2D panel and graphs, on this one clock): told the time every frame
  const listeners = new Set();
  // the same stage flat, in a panel beside it (api.side): its canvas, its size, and whether anybody can see it
  let flat = null, beat = 0;
  let api = null;
  // a described scene's motion, read off the engine (js/scene/motion.js), for resolving any instant of it
  const M = r.like && r.solved ? await import('../scene/motion.js').catch(() => null) : null;
  let t = -HOLD, playing = opts.autoplay !== false, last = now(), doneAt = null, raf = 0, dead = false, grab = null, lastD = null;

  // the box's size, read when it changes and not every frame: a read every frame laid the whole page out again after
  // the panel beside it had just changed its text (clientWidth ignores a transform, as the observer does: the same size)
  const box = { w: container.clientWidth, h: container.clientHeight };
  const sizer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { box.w = container.clientWidth; box.h = container.clientHeight; }) : null;
  sizer?.observe(container);
  function frame() {
    if (!sizer) { box.w = container.clientWidth; box.h = container.clientHeight; }
    if (dead) return;
    const ms = now(), dt = Math.min(0.1, (ms - last) / 1000); last = ms;
    if (playing) {
      if (t < like.tMax) { const slow = t > 0 && !(cam.yaw || cam.pitch || cam.zoom !== 1) ? shotAt(like.film, t, null).slow : 1; t = Math.min(like.tMax, t + dt * (t < 0 ? 1 : rate * slow)); }
      else if (doneAt == null) doneAt = ms;
      else if (opts.loop !== false && ms - doneAt > REST * 1000) { t = -HOLD; doneAt = null; }
    }
    // (a page that wants to know what a frame costs sets globalThis.__perf3d = [] and reads it back: each frame's parts in ms)
    const pf = globalThis.__perf3d, p0 = pf ? now() : 0;
    opts.onTime?.(Math.max(t, 0));
    for (const fn of listeners) { try { fn(Math.max(t, 0)); } catch (e) { console.error('openScene onTime', e); } }
    const p1 = pf ? now() : 0;
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2), w = Math.max(40, box.w), h = Math.max(40, box.h);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const tt = clamp(t, 0, like.tMax), done = tt >= like.tMax - 1e-9 && t >= like.tMax;
    try {
      const k = w / Math.max(like.scene.box.xHi - like.scene.box.xLo, 1);
      // (the flat view every other frame: it is a second picture of the place, and thirty a second is plenty for it)
      const fw = flat?.box.clientWidth || 0, fh = flat?.box.clientHeight || 0, sideNow = flat && fw > 20 && fh > 20 && (beat++ % 2 === 0 || flat.w !== fw || flat.h !== fh);
      if (sideNow && (flat.w !== fw || flat.h !== fh)) { flat.w = fw; flat.h = fh; flat.canvas.width = Math.round(fw * dpr); flat.canvas.height = Math.round(fh * dpr); }
      const D = world.draw({ f: like, t: tt, done, k, w: Math.round(w), h: Math.round(h), now: ms, cam, wide: null, side: sideNow ? { w: fw, h: fh, put(c, sx, sy, sw, sh) { flat.g.setTransform(1, 0, 0, 1, 0, 0); flat.g.drawImage(c, sx, sy, sw, sh, 0, 0, flat.canvas.width, flat.canvas.height); } } : null }); lastD = D;
      if (sideNow && D.side) { const L2 = labels(); flat.g.setTransform(dpr, 0, 0, dpr, 0, 0); overlay3(flat.g, like, tt, D.side, palette(), L2, { flown: t > 0, done }); L2.draw(flat.g, fw, fh); }
      const p2 = pf ? now() : 0;
      // (the 3D picture is shown as it is drawn, in its own canvas behind this one: not copied into this one every
      // frame — a whole screen's copy saved, the same picture; this canvas holds only what is drawn over it)
      if (D.canvas.parentNode !== container) {
        if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
        container.style.isolation = 'isolate';
        D.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;z-index:-1;pointer-events:none;border-radius:inherit';
        container.insertBefore(D.canvas, canvas);
      }
      g.clearRect(0, 0, w, h);
      const vg = g.createRadialGradient(w / 2, h * 0.56, Math.min(w, h) * 0.5, w / 2, h * 0.56, Math.max(w, h) * 0.82); vg.addColorStop(0, 'rgba(8,10,24,0)'); vg.addColorStop(1, 'rgba(8,10,24,0.28)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
      const P = palette(), L = labels();
      const p3 = pf ? now() : 0;
      overlay3(g, like, tt, D, P, L, { flown: t > 0, done });
      L.draw(g, w, h);
      if (pf && pf.length < 5000) pf.push({ t: tt, done, side: p1 - p0, world: p2 - p1, blit: p3 - p2, over: now() - p3 });
    } catch (e) { console.error('openScene', e); }
    raf = requestAnimationFrame(frame);
  }

  // a drag turns the camera round; the wheel goes closer; a tap plays or pauses
  const down = (e) => { grab = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, moved: false }; canvas.setPointerCapture?.(e.pointerId); canvas.style.cursor = 'grabbing'; };
  const move = (e) => { if (!grab) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; if (Math.abs(dx) + Math.abs(dy) > 5) grab.moved = true; if (grab.moved) { cam.yaw = clamp(grab.yaw + dx * 0.3, -110, 110); cam.pitch = clamp(grab.pitch + dy * 0.2, -30, 60); } };
  // (a tap on the path resolves it there: the film stops at that instant and its velocity is drawn in its two parts;
  // a tap anywhere else plays or pauses, and lets the resolved point go)
  const picked = (e) => {
    const P0 = like.scene?.plan, b = like.bodies?.[0], D = lastD; if (!P0 || !b || !D?.project) return null;
    const rc = canvas.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top, t0 = b.t0 || 0, t1 = Math.min(b.tEnd ?? like.tMax, like.tMax);
    let best = null;
    for (let i = 0; i <= 240; i++) { const tt = t0 + ((t1 - t0) * i) / 240, p = b.pos(tt), q = D.project(p.x, p.y, p.z || 0); if (!q.seen) continue; const d = Math.hypot(q.x - mx, q.y - my); if (!best || d < best.d) best = { d, t: tt }; }
    return best && best.d < 22 ? best.t : null;
  };
  const up = (e) => {
    if (grab && !grab.moved) {
      const at = e && picked(e);
      if (at != null && api) { playing = false; t = at; doneAt = null; api.resolveAt(at); }
      else { if (like.scene?.plan) delete like.scene.plan.resolve; if (t >= like.tMax) { t = -HOLD; doneAt = null; playing = true; } else playing = !playing; }
    }
    grab = null; canvas.style.cursor = 'grab';
  };
  const wheel = (e) => { e.preventDefault(); cam.zoom = clamp(cam.zoom * Math.exp(-e.deltaY * 0.001), 0.4, 3); };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => up()); canvas.addEventListener('wheel', wheel, { passive: false });
  // made and drawn twice where nobody sees it, and only then the first frame
  if (world.prepare && !dead) {
    const w0 = Math.max(40, container.clientWidth), h0 = Math.max(40, container.clientHeight);
    made = world.prepare({ f: like, t: 0, done: false, k: w0 / Math.max(like.scene.box.xHi - like.scene.box.xLo, 1), w: Math.round(w0), h: Math.round(h0), now: now(), cam, wide: null }, (p) => veil.progress(container, p), veil.yieldFrame).catch((e) => console.error('openScene prepare', e));
    veil.hold(made, container);
    await made;
  }
  last = now();
  if (!dead) raf = requestAnimationFrame(frame);

  api = {
    ok: true, scenario, kit: K, solved, like,
    play() { if (t >= like.tMax) { t = -HOLD; doneAt = null; } playing = true; },
    pause() { playing = false; },
    seek(s) { t = clamp(+s || 0, 0, like.tMax); doneAt = null; },
    /** The same stage flat (2D), in `box`, on this one clock: { destroy() }. */
    side(box) {
      const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:inherit'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${scenario.name || 'The question'}, side on`);
      box.append(c); const mine = flat = { box, canvas: c, g: c.getContext('2d'), w: 0, h: 0 };
      return { destroy() { if (flat === mine) flat = null; c.remove(); } };
    },
    /** The time the film is at, s (0 before it starts). */
    time() { return Math.max(t, 0); },
    /** How long the motion lasts, s. */
    get tMax() { return like.tMax; },
    /** Be told the time every frame: fn(t). Returns a function that stops it. */
    onTime(fn) { if (typeof fn !== 'function') return () => {}; listeners.add(fn); return () => listeners.delete(fn); },
    /**
     * Resolve the path at time s: what the engine has there — where it is, its velocity and the velocity's horizontal and
     * vertical parts — and draw it on the 3D (the horizontal part dashed, the vertical solid, each labelled). null lets
     * it go. For a described scene the numbers are js/scene/motion.js resolveAt's, off the engine's own run (rule 4).
     * @param s      the time, s (clamped to the motion)
     * @param opts   { id: which body (default the one asked about), show: draw it (default true) }
     * @returns {{ t, x, y, vx, vy, speed, angle, distance, ax, ay } | null}
     */
    resolveAt(s, { id = null, show = true } = {}) {
      const P0 = like.scene?.plan;
      if (s == null) { if (P0) delete P0.resolve; return null; }
      const tt = clamp(+s || 0, 0, like.tMax), b = (like.bodies || []).find((q) => q.key === id) || like.bodies?.[0];
      if (!b) return null;
      if (show && P0) P0.resolve = { t: tt, id: b.key };
      const m = M && r.solved ? M.motionOf(r.solved, b.key) : null;
      if (m) return M.resolveAt(m, Math.min(tt, m.tMax ?? tt));
      // (a scene not described: its own mover's numbers, which are its engine's too)
      if (!b.pos || !b.vel) return null;
      const p = b.pos(tt), v = b.vel(tt);
      return { t: tt, x: p.x, y: p.y, vx: v.x, vy: v.y, speed: Math.hypot(v.x, v.y), angle: (Math.atan2(v.y, v.x) * 180) / Math.PI };
    },
    /** Put the camera back where the film has it. */
    resetView() { cam.yaw = 0; cam.pitch = 0; cam.zoom = 1; },
    get t() { return Math.max(t, 0); },
    destroy() { dead = true; sizer?.disconnect(); listeners.clear(); cancelAnimationFrame(raf); lastD?.canvas?.remove(); if (!spare) spare = world; else world.dispose(); canvas.remove(); },
  };
  return api;
}
