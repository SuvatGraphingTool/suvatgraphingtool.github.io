// lab.js — one stage for the twenty experiments of js/core/labs.js, and the
// rig the student works them with.
//
// Each of those is a few movers in a place: a ship and a ball, two cars on a
// road, three beads on wires. The engine says what is there (f.scene: a
// backdrop, a box in metres, the things that stand in it) and where each
// mover is at any time; this draws the place at one true scale, the movers
// as what they are, what each leaves behind it (its path, and where it was at
// equal times), and its velocity in its two parts: across dashed, up or down
// solid (rule 2). Nothing is worked out here (rule 4).
//
// STARTED BY HAND. Each opens set and waiting. The chips change the one
// number the experiment is about (the ship's speed, the angle, the mass);
// a press anywhere, or Space, sets it going.

import { env, skyscape, grass, tarmac, water, softShadow, fitSide, rng } from './scenery.js';
import { labWall, table } from './bench.js';
import { drawFigure, phaseFor, thrower } from './figures.js';
import { drawProp } from './props.js';
import { pulse } from './effects.js';
import { fitCanvas, palette, clamp, labels, arrow, stroke, withAlpha, unview, hudBoxes, cssVar, noteMover, holdArrows } from './util.js';
import { T, num } from '../notation.js';
import { LAB_BACK } from './labcovers.js';
import * as veil from './veil3d.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const BALLS = new Set(['football', 'tennisBall', 'shot', 'cricketBall', 'bullet', 'banana']);
const CARS = { car: 'car', police: 'car', truck: 'lorry', bus: 'lorry', runner: 'runner', motorcycle: 'motorcycle' };

/* ── the rig ───────────────────────────────────────────────────────────
   armed    set and waiting: the chips are the student's, and so is the start
   auto     set from the values screen, about to go by itself
   running  the clock is running
   done     over
   shown    an instant being looked at */
export const rig = { phase: 'shown', wait: 0, at: 0, hot: null, drag: null, fit: null, view: 'road', ride: false, wide: null, wideNow: false, cam: { yaw: 0, pitch: 0, zoom: 1 }, grab: null, hits: { chips: [], view: null, ride: null } };
/** What carries the thing that is let go: a ship, a truck. The stage can be watched from it, as well as from the ground. */
/** something that never goes faster than a snail: its speed is written to more places, not as 0.0 */
const slowed = new WeakMap(), SLOW = (b, f) => { if (!slowed.has(b)) { const top = Math.max(...[0.001, 0.25, 0.5, 0.75, 0.999].map((u) => { const v = b.vel(u * f.tMax); return Math.hypot(v.x, v.y, v.z || 0); })); slowed.set(b, top > 1e-6 && top < 0.095); } return slowed.get(b); };
const carrier = (f) => f.bodies.find((b) => b.sprite === 'ship' || b.sprite === 'truck');

/* The view from the road (js/render/brake3d.js), for the one experiment that has it. It is fetched
   the first time it is wanted, with three.js and the cars; until it is here, and wherever there is
   no WebGL, the side view is drawn. */
let road3d = null, asked = false;
function roadView() {
  if (!asked && typeof document !== 'undefined' && typeof window !== 'undefined') {
    asked = true;
    import('./brake3d.js').then((m) => m.make()).then((v) => { road3d = v; window.dispatchEvent(new Event('resize')); }).catch(() => { road3d = null; });
  }
  return road3d;
}
/* The same for every other experiment: its own stage stood up in three dimensions (js/render/world3d.js).
   Two cars side by side on a road are not for it (they are in two planes, and it shows one). */
let w3d = null, asked3 = false, loading3 = null;
function world3() {
  if (!asked3 && typeof document !== 'undefined' && typeof window !== 'undefined') {
    asked3 = true;
    // (a frame first, so that the veil is up before the heavy work starts)
    loading3 = veil.yieldFrame().then(() => import('./world3d.js')).then((m) => m.make()).then((v) => { w3d = v; window.dispatchEvent(new Event('resize')); }).catch(() => { w3d = null; }).finally(() => { loading3 = null; });
  }
  return w3d;
}
/* THE VEIL (js/render/veil3d.js). A place is not drawn in front of the student until it has been made and drawn once
   where nobody sees it: until then the stage draws itself flat, under a frosted veil, and the work goes a frame at a time. */
const held = new WeakSet();
let preparing = null;
const hostOf = (canvas) => canvas?.parentElement || (typeof document !== 'undefined' ? document.getElementById('scene')?.parentElement : null);
/** The 3D stage has been asked for and is not here yet: the veil, over `canvas`'s stage. */
export function waiting3(canvas, making = false) {
  if (!making && !loading3) return;          // (nothing on its way: no WebGL here, and the flat stage is the stage)
  const host = hostOf(canvas);
  if (!host || !veil.want(host)) return;
  if (loading3 && !held.has(loading3)) { held.add(loading3); veil.hold(loading3, host); }
}
/** One frame of the place, or null (and the veil) while it is being made. */
function draw3(o, canvas) {
  const W = world3();
  if (!W) { waiting3(canvas); return null; }
  if (!W.ready || W.ready(o)) return W.draw(o);
  const host = hostOf(canvas);
  waiting3(canvas, true);
  if (!preparing) {
    preparing = W.prepare(o, (p) => veil.progress(host, p), veil.yieldFrame).catch((e) => console.error('world3d prepare', e))
      .finally(() => { preparing = null; window.dispatchEvent(new Event('resize')); });
    if (host) veil.hold(preparing, host);
  }
  return null;
}
const can3 = (f) => !!f.any3 || (!f.scene.road3d && f.scene.backdrop !== 'ice' && f.bodies.every((b) => !CARS[b.sprite] || b.sprite === 'truck'));
/** Has the place arrived? (Asking sends for it.) */
export const ready3 = () => !!world3();
let ghost = null;   // somewhere for a mover's flat picture to go when the 3D one is on the stage: only where it is, is wanted
const nowhere = () => (ghost ||= document.createElement('canvas').getContext('2d'));
const nearTo = (q, x, y) => { const a = rig.fit?.at?.(q.x, q.y); return !!a && Math.hypot(a.x - x, a.y - y) < 24; };
const inRect = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
export const pending = () => rig.phase === 'armed' || rig.phase === 'auto' || rig.phase === 'lead';
/* ON THE ROAD THE CARS ARE ALREADY MOVING. Seen from the road, a car does not start at the line: it is on its way to it
   (the engine's own run-in, js/core/labs.js `runIn`). While the stage waits, the approach is shown over and over, from
   RUNUP.far seconds before the line to RUNUP.near; on the start it carries on to the line, and there the brakes go on.
   rig.pre is how many seconds it still is to the line. */
const RUNUP = { far: 8, near: 2.4, fade: 0.3 };
const onRoad = (f) => !!(f?.scene.road3d && rig.view === 'road' && road3d);
const busy = () => rig.phase === 'running' || rig.phase === 'auto' || rig.phase === 'lead';
const chipAt = (x, y) => rig.hits.chips.find((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
function go(ctx) { rig.phase = 'running'; ctx.start(); }
function begin(ctx) {
  // the truck already on its way: it fires where it has got to when the button is pressed (the engine solves it from there)
  const f0 = ctx.solved?.f;
  if (f0?.scene.cruise) { const p = rig.view === 'road' ? Math.max(rig.pre || 0, 0) : 0; if (p > 0) ctx.set({ x0: (f0.x0 || 0) - f0.v * p }); go(ctx); return; }
  if (!onRoad(ctx.solved?.f)) { go(ctx); return; }
  rig.cut = rig.pre > RUNUP.near + 0.05 ? now() : 0;           // (from further back it is a cut, not a wait)
  rig.pre = Math.min(rig.pre || RUNUP.near, RUNUP.near); rig.phase = 'lead'; rig.lead = { at: now(), from: rig.pre };   // (counted on the wall clock: a slow frame does not slow the cars)
}

export const hand = {
  reset(ctx, why) {
    if (!ctx.solved?.f) return false;
    // a new experiment is looked at from where its own camera starts, not from where the last one was left
    if (ctx.solved.f.id !== rig.camFor) { rig.camFor = ctx.solved.f.id; rig.cam = { yaw: 0, pitch: 0, zoom: 1 }; rig.wide = null; rig.grab = null; }
    if (ctx.solved.f.scene.cruise && ctx.solved.f.x0) ctx.set({ x0: undefined });   // (the truck comes down the road again from the start)
    if (why === 'launch' && !ctx.solved.f.scene.cruise) { rig.phase = 'auto'; rig.wait = 0.7; return true; }
    rig.phase = 'armed';
    return true;
  },
  pointer(kind, x, y, e, ctx) {
    if (kind === 'down') {
      if (ctx.solved?.f?.id !== rig.camFor && ctx.solved?.f?.any3) { rig.camFor = ctx.solved.f.id; rig.cam = { yaw: 0, pitch: 0, zoom: 1 }; rig.wide = null; }
      if (inRect(rig.hits.ride, x, y)) { rig.wide = !rig.wideNow; return 'pointer'; }
      // the truck's red button
      const fb = rig.hits.fire;
      if (fb && rig.phase === 'armed' && (Math.hypot(x - fb.x, y - fb.y) < fb.r || inRect(fb.pill, x, y))) { begin(ctx); return 'pointer'; }
      if (inRect(rig.hits.view, x, y)) { rig.view = rig.view === 'road' ? 'side' : 'road'; return 'pointer'; }
      // the end of a wire, taken hold of: it goes round the rim with the pointer
      const f0 = ctx.solved?.f, idle = rig.phase !== 'running' && rig.phase !== 'auto';
      const hd = idle && !(ctx.playing && ctx.t > 0) && (f0?.scene.handles || []).find((q) => nearTo(q, x, y));
      if (hd?.pick) { ctx.set({ [hd.key]: f0.scene.drag(hd.key, hd.x, hd.y) }); rig.drag = hd.key; return 'grabbing'; }
      if (hd) { rig.drag = hd.key; rig.phase = 'armed'; return 'grabbing'; }
      const c = chipAt(x, y);
      if (c && !busy()) { ctx.set({ [c.key]: c.v }); rig.phase = 'armed'; return 'pointer'; }
      // in the place itself a press takes hold of the camera: dragged, it goes round; let go where it was pressed, it is the start
      if (rig.view === 'road' && w3d && f0 && can3(f0)) { rig.grab = { x, y, yaw: rig.cam.yaw, pitch: rig.cam.pitch, moved: false }; return 'grabbing'; }
      if (rig.phase === 'armed') { begin(ctx); return 'default'; }
      return false;
    }
    if (rig.grab) {
      if (kind === 'move') {
        const dx = x - rig.grab.x, dy = y - rig.grab.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) rig.grab.moved = true;
        if (rig.grab.moved) { rig.cam.yaw = clamp(rig.grab.yaw + dx * 0.3, -110, 110); rig.cam.pitch = clamp(rig.grab.pitch + dy * 0.2, -30, 60); }
        return 'grabbing';
      }
      const tap = !rig.grab.moved; rig.grab = null;
      if (tap && rig.phase === 'armed') begin(ctx);
      return 'grab';
    }
    if (rig.drag) {
      const f0 = ctx.solved?.f;
      if (kind === 'move' && rig.fit?.inv && f0?.scene.drag) { const m = rig.fit.inv(x, y); if (m) ctx.set({ [rig.drag]: f0.scene.drag(rig.drag, m.x, m.y) }); return 'grabbing'; }
      rig.drag = null; return 'grab';
    }
    if (kind === 'move' && rig.phase !== 'running' && (ctx.solved?.f?.scene.handles || []).some((q) => nearTo(q, x, y))) { rig.hot = 'handle'; return 'grab'; }
    if (kind === 'move' && rig.hits.fire) { const fb = rig.hits.fire, on = Math.hypot(x - fb.x, y - fb.y) < fb.r || inRect(fb.pill, x, y); if (on !== (rig.hot === 'fire')) { rig.hot = on ? 'fire' : null; return on ? 'pointer' : 'default'; } if (on) return 'pointer'; }
    if (kind === 'move') { const hot = chipAt(x, y) || inRect(rig.hits.view, x, y) || inRect(rig.hits.ride, x, y) ? 'chip' : null; if (hot !== rig.hot) { rig.hot = hot; return hot ? 'pointer' : 'default'; } }
    return false;
  },
  press(ctx) {
    if (rig.phase === 'armed' && !rig.drag) { begin(ctx); return true; }
    return rig.phase === 'auto' || rig.phase === 'lead';
  },
  step(dt, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (rig.phase === 'auto') { rig.wait -= dt; if (rig.wait <= 0) begin(ctx); return true; }
    if (rig.phase === 'lead') { rig.pre = rig.lead.from - (now() - rig.lead.at) / 1000; if (rig.pre <= 0) { rig.pre = 0; go(ctx); } return true; }
    if (rig.phase === 'running') { if (!ctx.playing && ctx.t >= f.tMax - 1e-9) { rig.phase = 'done'; rig.at = now(); } return true; }
    return rig.phase === 'armed' || !!rig.grab || (rig.phase === 'done' && now() - rig.at < 1200);
  },
  look() { if (pending()) rig.phase = 'shown'; },
};

/* ── the places ───────────────────────────────────────────────────────── */

function stars(g, w, hh, seed) {
  const r = rng(seed); g.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 70; i++) { const s = r() * 1.3 + 0.3; g.fillRect(r() * w, r() * hh, s, s); }
}
function moonGround(g, x0, x1, gy, h) {
  const mg = g.createLinearGradient(0, gy, 0, h); mg.addColorStop(0, '#9a9da3'); mg.addColorStop(1, '#5c5f66');
  g.fillStyle = mg; g.fillRect(x0, gy, x1 - x0, h - gy);
  const r = rng(41); g.fillStyle = 'rgba(0,0,0,0.22)';
  for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x0 + r() * (x1 - x0), gy + 12 + r() * (h - gy - 16), 10 + r() * 26, 2 + r() * 4, 0, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x0, gy, x1 - x0, 1.5);
}

/* The far scenery of the experiment's own cover (js/render/labcovers.js LAB_BACK), set as a picture once for
   this width and laid with its horizon on the stage's ground line. Where there is no page to make a picture
   in, or it is not ready yet, the plain backdrop below is drawn. */
const arts = new Map();
function artFor(id, w) {
  const spec = LAB_BACK[id];
  if (!spec || typeof Image === 'undefined') return null;
  const W = Math.max(320, Math.round(w / 80) * 80), key = `${id}@${W}`;
  if (!arts.has(key)) {
    const img = new Image(), s = W / 320;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="${W}" height="${Math.round(180 * s)}">${spec.art()}</svg>`)}`;
    img.onload = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event('resize')); };
    arts.set(key, img);
  }
  const img = arts.get(key);
  return img.complete && img.naturalWidth ? { img, spec } : null;
}
function iceLanes(g, w, gy, n) {
  // two lanes: the far one dry tarmac, the near one sheet ice
  g.fillStyle = n ? '#2b2e35' : '#4a4f57'; g.fillRect(0, gy - 3, w, 15);
  g.fillStyle = 'rgba(255,255,255,0.55)'; for (let x = 10; x < w; x += 46) g.fillRect(x, gy + 11, 22, 1.5);
  const ig = g.createLinearGradient(0, gy + 13, 0, gy + 36); ig.addColorStop(0, n ? '#8fb3d6' : '#cfe6f6'); ig.addColorStop(1, n ? '#6f93b6' : '#eaf5fc');
  g.fillStyle = ig; g.fillRect(0, gy + 13, w, 22);
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1; for (let x = 30; x < w; x += 120) { g.beginPath(); g.moveTo(x, gy + 20); g.lineTo(x + 40, gy + 17); g.stroke(); }
}
function backdrop(g, kind, w, h, gy, n, id) {
  const a = artFor(id, w);
  if (a) {
    const s = w / 320, y0 = gy - 150 * s;
    g.fillStyle = a.spec.top; g.fillRect(0, 0, w, Math.max(0, y0) + 2);
    g.fillStyle = a.spec.ground; g.fillRect(0, gy, w, h - gy);
    g.drawImage(a.img, 0, y0, w, 180 * s);
    if (kind === 'road') tarmac(g, 0, w, gy, {});
    if (kind === 'ice') iceLanes(g, w, gy, false);
    return;
  }
  if (kind === 'lab') { labWall(g, w, gy, h); return; }
  if (kind === 'earthmoon') {
    const day = artFor('twoangles', w);
    g.save(); g.beginPath(); g.rect(0, 0, w / 2, h); g.clip();
    if (day) { const s = w / 320, y0 = gy - 150 * s; g.fillStyle = day.spec.top; g.fillRect(0, 0, w / 2, Math.max(0, y0) + 2); g.fillStyle = day.spec.ground; g.fillRect(0, gy, w / 2, h - gy); g.drawImage(day.img, 0, y0, w, 180 * s); }
    else { skyscape(g, 0, 0, w / 2, gy, { far: 'hills', clouds: 2, seed: 5, sun: false }); grass(g, 0, w / 2, gy, h, { seed: 4 }); }
    g.restore();
    g.fillStyle = '#05070c'; g.fillRect(w / 2, 0, w / 2, gy);
    g.save(); g.beginPath(); g.rect(w / 2, 0, w / 2, gy); g.clip(); g.translate(w / 2, 0); stars(g, w / 2, gy, 12); g.restore();
    // the Earth, small and blue, in the Moon's sky
    const ex = w * 0.86, ey = Math.max(60, gy * 0.22);
    const eg = g.createRadialGradient(ex - 5, ey - 5, 2, ex, ey, 17); eg.addColorStop(0, '#9fd0ff'); eg.addColorStop(1, '#1f4f9a');
    g.fillStyle = eg; g.beginPath(); g.arc(ex, ey, 16, 0, TAU); g.fill();
    moonGround(g, w / 2, w, gy, h);
    g.fillStyle = withAlpha('#ffffff', 0.5); g.fillRect(w / 2 - 1, 0, 2, h);
    return;
  }
  if (kind === 'sea') {
    skyscape(g, 0, 0, w, gy + 16, { far: 'none', clouds: 4, seed: 21 });
    water(g, 0, w, gy + 14, h, { phase: now() / 2600 });
    return;
  }
  skyscape(g, 0, 0, w, gy, { far: kind === 'road' ? 'skyline' : kind === 'ice' ? 'none' : 'hills', clouds: 3, seed: kind === 'road' ? 14 : 8 });
  if (kind === 'ice') {
    const sg = g.createLinearGradient(0, gy, 0, h); sg.addColorStop(0, n ? '#56627c' : '#f3f8fb'); sg.addColorStop(1, n ? '#39425a' : '#cfdde9');
    g.fillStyle = sg; g.fillRect(0, gy, w, h - gy);
    iceLanes(g, w, gy, n);
    return;
  }
  grass(g, 0, w, gy, h, { seed: 6 });
  if (kind === 'road') tarmac(g, 0, w, gy, {});
}

/* ── the things that stand there ──────────────────────────────────────── */

function drawProps(g, f, F, w, h, t, P, n, done, marksOnly = false) {
  const { X, Y, k } = F, gy = Y(0);
  rig.fit = F;
  const stone = n ? '#5a5f6b' : '#9a958c', dark = n ? '#3c404a' : '#6f6a62';
  for (const p of f.scene.props) {
    if (p.when === 'end' && !done) continue;
    if (marksOnly && p.kind !== 'level') continue;
    if (p.kind === 'cliff') {
      const x = X(p.x), y = Y(p.h);
      const cg = g.createLinearGradient(0, y, 0, gy); cg.addColorStop(0, n ? '#5b5348' : '#b3a085'); cg.addColorStop(1, n ? '#39342d' : '#7a6a55');
      g.fillStyle = cg; g.beginPath(); g.moveTo(-10, y); g.lineTo(x, y); g.lineTo(x - 6, y + (gy - y) * 0.3); g.lineTo(x + 3, y + (gy - y) * 0.62); g.lineTo(x - 4, gy); g.lineTo(-10, gy); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 1; for (let i = 1; i < 6; i++) { const yy = y + ((gy - y) * i) / 6; g.beginPath(); g.moveTo(-10, yy); g.lineTo(x - 8 + (i % 2) * 6, yy + 4); g.stroke(); }
      g.fillStyle = n ? '#4f5a37' : '#7fa14e'; g.fillRect(-10, y - 4, x + 12, 6);
    } else if (p.kind === 'tower') {
      const x1 = X(p.x), ww = Math.max(26, p.w * k), x0 = x1 - ww, y = Y(p.h);
      const tg = g.createLinearGradient(x0, 0, x1, 0); tg.addColorStop(0, stone); tg.addColorStop(1, dark);
      g.fillStyle = tg; g.fillRect(x0, y, ww, gy - y);
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1;
      for (let yy = y + 10, row = 0; yy < gy; yy += 10, row++) { g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy); g.stroke(); for (let xx = x0 + (row % 2 ? 9 : 0); xx < x1; xx += 18) { g.beginPath(); g.moveTo(xx, yy - 10); g.lineTo(xx, yy); g.stroke(); } }
      g.fillStyle = tg; for (let xx = x0 - 3; xx < x1; xx += 12) g.fillRect(xx, y - 8, 7, 8);
      g.fillStyle = 'rgba(0,0,0,0.5)'; for (const fy of [0.25, 0.55, 0.8]) g.fillRect(x0 + ww * 0.4, y + (gy - y) * fy, Math.max(4, ww * 0.16), 12);
    } else if (p.kind === 'table') {
      table(g, -20, X(p.x), Y(p.h), gy);
    } else if (p.kind === 'wire') {
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 4.4; g.beginPath(); g.moveTo(X(p.x0), Y(p.y0)); g.lineTo(X(p.x1), Y(p.y1)); g.stroke();
      g.strokeStyle = n ? '#aab2be' : '#6b7480'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(p.x0) - 0.8, Y(p.y0)); g.lineTo(X(p.x1) - 0.8, Y(p.y1)); g.stroke();
    } else if (p.kind === 'ring') {
      const cx = X(p.cx), cy = Y(p.cy), rr = p.r * k;
      // a stand under it, and the hoop itself in brass: a dark edge, the metal, a line of light
      g.fillStyle = n ? '#3b2c20' : '#5a3d25'; g.beginPath(); g.roundRect(cx - rr * 0.42, Y(0) - 10, rr * 0.84, 10, 3); g.fill();
      g.fillRect(cx - 5, cy + rr - 2, 10, Y(0) - 8 - (cy + rr - 2));
      softShadow(g, cx, Y(0) + 3, rr * 0.5, 4, 0.4);
      g.strokeStyle = '#5a4212'; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.stroke();
      const brass = g.createLinearGradient(cx - rr, cy - rr, cx + rr, cy + rr); brass.addColorStop(0, '#f3d98a'); brass.addColorStop(0.45, '#c9992f'); brass.addColorStop(1, '#8a6417');
      g.strokeStyle = brass; g.lineWidth = 6.4; g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(255,248,214,0.75)'; g.lineWidth = 1.4; g.beginPath(); g.arc(cx, cy, rr + 1.6, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
      // the clamp at the top that all the wires start from
      g.fillStyle = '#2b2628'; g.beginPath(); g.arc(cx, Y(p.cy + p.r), 7, 0, TAU); g.fill(); g.fillStyle = '#8f96a0'; g.beginPath(); g.arc(cx, Y(p.cy + p.r), 3, 0, TAU); g.fill();
    } else if (p.kind === 'ramp') {
      const wg = g.createLinearGradient(0, Y(p.y0), 0, gy); wg.addColorStop(0, n ? '#8a6a44' : '#d7b07a'); wg.addColorStop(1, n ? '#5a4329' : '#a67c48');
      g.fillStyle = wg; g.beginPath(); g.moveTo(X(p.x0), Y(p.y0)); g.lineTo(X(p.x1), gy); g.lineTo(X(p.x0), gy); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(40,24,6,0.6)'; g.lineWidth = 1.4; g.stroke();
    } else if (p.kind === 'flag') {
      const x = X(p.x); g.strokeStyle = n ? '#c9ced6' : '#3a3e46'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, gy + 2); g.lineTo(x, gy - 34); g.stroke();
      g.fillStyle = p.when === 'end' ? P.mark : '#e5484d'; g.beginPath(); g.moveTo(x, gy - 34); g.lineTo(x + 16, gy - 28); g.lineTo(x, gy - 22); g.closePath(); g.fill();
    } else if (p.kind === 'level') {
      const mid = X((f.scene.box.xLo + f.scene.box.xHi) / 2), x0 = p.short ? mid - 4 : p.side === 1 ? mid : X(f.scene.box.xLo), x1 = p.short ? mid + 46 : p.side === -1 ? mid : X(f.scene.box.xHi);
      g.save(); g.strokeStyle = withAlpha(P.disp, 0.8); g.setLineDash([5, 5]); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, Y(p.y)); g.lineTo(x1, Y(p.y)); g.stroke(); g.restore();
    } else if (p.kind === 'pulley') {
      const px = X(p.x), py = Y(p.y), r = clamp(k * 0.2, 12, 26);
      const a = f.bodies.find((b) => b.key === p.a).pos(t), b = f.bodies.find((q) => q.key === p.b).pos(t);
      g.strokeStyle = n ? '#aab3c0' : '#4a4f57'; g.lineWidth = 4; g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - r - 26); g.stroke();
      g.fillStyle = n ? '#3a3e46' : '#6e757e'; g.fillRect(px - 44, py - r - 30, 88, 6);
      g.strokeStyle = n ? '#efe9d8' : '#2f3742'; g.lineWidth = 1.6; g.beginPath();
      g.moveTo(X(a.x), Y(a.y) - 26); g.lineTo(px - r, py); g.arc(px, py, r, Math.PI, 0); g.lineTo(X(b.x), Y(b.y) - 26); g.stroke();
      const wg = g.createRadialGradient(px - 3, py - 3, 2, px, py, r); wg.addColorStop(0, '#f1d27c'); wg.addColorStop(1, '#8a6420');
      g.fillStyle = wg; g.beginPath(); g.arc(px, py, r - 2, 0, TAU); g.fill();
      const spin = (a.y * k) / r; g.strokeStyle = 'rgba(60,40,8,0.7)'; g.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const q = spin + (i * TAU) / 3; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(q) * (r - 4), py + Math.sin(q) * (r - 4)); g.stroke(); }
      g.fillStyle = '#2b2628'; g.beginPath(); g.arc(px, py, 3, 0, TAU); g.fill();
    } else if (p.kind === 'gap') {
      const y = Y(p.h), xa = X(p.x0), xb = X(p.x1), kick = clamp(k * 3, 40, 90);
      const eg = g.createLinearGradient(0, y, 0, gy); eg.addColorStop(0, n ? '#5b5348' : '#b3a085'); eg.addColorStop(1, n ? '#39342d' : '#7a6a55');
      g.fillStyle = eg; g.fillRect(-10, y, xa + 10, gy - y); g.fillRect(xb, y, w - xb + 10, gy - y);
      g.fillStyle = n ? '#4f5a37' : '#7fa14e'; g.fillRect(-10, y - 3, xa + 10, 5); g.fillRect(xb, y - 3, w - xb + 10, 5);
      // the kicker: a timber ramp up to the edge, at the launch angle
      g.fillStyle = n ? '#8a6a44' : '#d7b07a'; g.beginPath(); g.moveTo(xa - kick, y); g.lineTo(xa, y - kick * Math.tan(p.th * RAD) * 0.5); g.lineTo(xa, y); g.closePath(); g.fill(); g.strokeStyle = 'rgba(40,24,6,0.6)'; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(xa, gy - 6, xb - xa, 6);
    } else if (p.kind === 'person') {
      const H = Math.max(k * 1.75, 46);
      thrower(g, X(p.x), Y(p.y || 0), H, P, { pose: done || t > 0 ? 1 : 0.3, aim: 80 });
    }
  }
}

/* ── the movers ───────────────────────────────────────────────────────── */

function ship(g, x, y, mastTop, k, n, arm = 0) {
  const L = clamp(k * 14, 90, 190), hh = L * 0.13;
  g.fillStyle = n ? '#5a4329' : '#8a5a34'; g.beginPath(); g.moveTo(x - L * 0.62, y); g.lineTo(x + L * 0.5, y); g.quadraticCurveTo(x + L * 0.44, y + hh * 1.5, x + L * 0.3, y + hh * 1.6); g.lineTo(x - L * 0.5, y + hh * 1.6); g.quadraticCurveTo(x - L * 0.6, y + hh, x - L * 0.62, y); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(30,18,6,0.7)'; g.lineWidth = 1.2; g.stroke();
  g.fillStyle = n ? '#c9b48a' : '#f1e3c2'; g.fillRect(x - L * 0.6, y - 3, L * 1.08, 4);
  g.strokeStyle = n ? '#8a6a44' : '#5a3a22'; g.lineWidth = Math.max(3, L * 0.022); g.beginPath(); g.moveTo(x, y); g.lineTo(x, mastTop); g.stroke();
  // a sail, set behind the mast so the ball's fall is in clear air
  g.fillStyle = n ? 'rgba(220,214,200,0.55)' : 'rgba(250,246,236,0.9)'; g.beginPath(); g.moveTo(x - 4, mastTop + (y - mastTop) * 0.12); g.quadraticCurveTo(x - L * 0.36, mastTop + (y - mastTop) * 0.5, x - 4, y - (y - mastTop) * 0.12); g.closePath(); g.fill();
  g.fillStyle = '#e5484d'; g.beginPath(); g.moveTo(x, mastTop); g.lineTo(x - 16, mastTop + 5); g.lineTo(x, mastTop + 10); g.closePath(); g.fill();
  g.fillStyle = n ? '#5a4329' : '#8a5a34'; g.fillRect(x - 9, mastTop + 8, 18, 4);     // the top
  if (arm > 0) {   // the arm the ball hangs from, out ahead of the mast, with its stay
    const ax = x + arm * k;
    g.strokeStyle = n ? '#8a6a44' : '#5a3a22'; g.lineWidth = Math.max(3, L * 0.018); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, mastTop + 10); g.lineTo(ax, mastTop + 10); g.stroke();
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, mastTop - 2); g.lineTo(ax, mastTop + 9); g.stroke(); g.lineCap = 'butt';
  }
}

function drawBody(g, b, F, t, P, n, f) {
  const { X, Y, k } = F, p = b.pos(t), x = X(p.x), yb = Y(p.y) + (b.lane || 0) * 20, ring = b.second ? P.second : null;
  if (BALLS.has(b.sprite)) { const R = clamp(k * 0.22, 6, 10); drawProp(g, b.sprite, x, yb - R, R, p.x * 0.6, ring); return { x, y: yb - R, r: R }; }
  if (CARS[b.sprite]) {
    const kind = CARS[b.sprite], L = b.sprite === 'runner' ? Math.max(k * 1.8, 50) : b.sprite === 'motorcycle' ? clamp(k * 2.2, 54, 90) : b.sprite === 'truck' || b.sprite === 'bus' ? clamp(k * 9, 96, 170) : clamp(k * 4.4, 64, 112);
    // (the truck's tail is where the ball leaves it; the bus's door, at its back, is what the runner is after)
    const cx = b.sprite === 'truck' || b.sprite === 'bus' ? x + L / 2 : x;
    softShadow(g, cx, yb + 3, L * 0.45, 4, 0.5);
    g.save();
    if (b.sprite === 'motorcycle') { const tilt = Math.atan2(b.vel(t).y, Math.max(b.vel(t).x, 0.1)); g.translate(cx, yb); g.rotate(-tilt * 0.8); g.translate(-cx, -yb); }
    drawFigure(g, kind, cx, yb, L, P, { dir: 1, phase: phaseFor(kind, L, p.x * k), ring, brake: (b.ax || 0) < 0 && t > 0 && t < b.tEnd });
    g.restore();
    if (b.sprite === 'police') { g.fillStyle = Math.floor(now() / 220) % 2 ? '#3e8ed0' : '#e5484d'; g.fillRect(cx - 7, yb - L * 0.36 - 5, 14, 5); }
    return { x: cx, y: yb - L * 0.2, r: L * 0.4, top: yb - L * (b.sprite === 'runner' ? 1 : 0.42) };
  }
  if (b.sprite === 'ship') { ship(g, x, yb, Y(b.mast), k, n, b.arm || 0); return { x, y: yb, r: 30, top: Y(b.mast) }; }
  if (b.sprite === 'bead') { const R = 7; const bg = g.createRadialGradient(x - 2, yb - 2, 1, x, yb, R); bg.addColorStop(0, '#fff3c4'); bg.addColorStop(1, b.second ? '#b03a6a' : '#b8862e'); g.fillStyle = bg; g.beginPath(); g.arc(x, yb, R, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.stroke(); return { x, y: yb, r: R }; }
  if (b.sprite === 'block') {
    const s = clamp(k * 0.32, 14, 22);
    g.save(); g.translate(x, yb); g.rotate(b.dir * b.th * RAD);
    g.fillStyle = b.second ? '#c2457a' : '#3f79c4'; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(-s / 2, -s, s, s, 3); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-s / 2 + 2, -s + 2, s - 4, 2); g.restore();
    return { x, y: yb - s * 0.6, r: s * 0.7 };
  }
  if (b.sprite === 'mass') {
    const s = clamp(k * 0.26 * Math.cbrt(b.kg), 38, 56);
    g.strokeStyle = '#4a4f57'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, yb - 26); g.lineTo(x, yb - s); g.stroke();
    const mg = g.createLinearGradient(x - s / 2, 0, x + s / 2, 0); mg.addColorStop(0, '#c9ced6'); mg.addColorStop(0.5, '#eef0f3'); mg.addColorStop(1, '#7a808a');
    g.fillStyle = mg; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x - s / 2, yb - s, s, s, 4); g.fill(); g.stroke();
    return { x, y: yb - s / 2, r: s * 0.6, kg: b.kg };
  }
  // a person who jumps: the feet are the point
  const H = Math.max(k * 1.75, 46);
  softShadow(g, x, Y(0) + 3, H * 0.22, 3, 0.5);
  thrower(g, x, yb, H, P, { pose: 0.2, aim: 60, suit: b.sprite === 'astronaut', ring });
  return { x, y: yb - H * 0.5, r: H * 0.4, top: yb - H };
}

/* ── what is said about the motion, laid over the place. The same statements the flat stage makes (the scale along the
   ground, the paths, where each was at equal times, the velocity in its two parts: across dashed, up or down solid),
   each set where the camera sees that point of the motion's plane (D.project). Nothing is worked out here. */
/* THE SQUARE LAW, set out on the stage. Twice the speed is about one equation, s = v²/2a: it is drawn large, and
   each car's numbers go into it — the result appears as that car stops. At the end, the punchline: twice the speed,
   four times the distance, because the speed is squared; and the same square elsewhere (P = I²R). Every number is the
   engine's (f.scene.square); this only sets them out. Stacked fractions are drawn as fractions (CLAUDE.md rule 1). */
function squarePanel(g, f, t, w, h, o) {
  const S = f.scene.square, n0 = (x) => num(x, 2, { trim: true }), font = (wt, px, it) => `${it ? 'italic ' : ''}${wt} ${px}px Inter, system-ui, sans-serif`;
  const W = o.phone ? Math.min(w - 20, 340) : 372, x0 = o.phone ? (w - W) / 2 : w - W - 18, y0 = o.phone ? h - 340 : o.flat ? 104 : 168;
  const rows = [{ name: 'Slower car', v: S.v1, d: S.d1, at: S.t1, col: '#ffffff' }, { name: 'Faster car', v: S.v2, d: S.d2, at: S.t2, col: '#ffd666' }];
  const end = o.done || t >= S.t2 - 1e-9, H = end ? 318 : 222;
  g.save();
  g.fillStyle = 'rgba(10,12,20,0.72)'; g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x0, y0, W, H, 14); g.fill(); g.stroke();
  g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
  // s = v² over 2a, big
  const frac = (x, y, top, bot, px, wt = 700) => {
    g.font = font(wt, px); const tw = Math.max(g.measureText(top).width, g.measureText(bot).width) + 8;
    g.textAlign = 'center'; g.fillText(top, x + tw / 2, y - px * 0.62); g.fillText(bot, x + tw / 2, y + px * 0.68);
    g.fillRect(x, y - 1, tw, 2); g.textAlign = 'left'; return tw;
  };
  let cx = x0 + 22; const cy = y0 + 48;
  g.font = font(700, 30, true); g.fillText('s', cx, cy); cx += g.measureText('s').width + 10;
  g.font = font(500, 30); g.fillText('=', cx, cy); cx += g.measureText('=').width + 10;
  frac(cx, cy, T`v^2`, T`2a`, 26);
  g.font = font(600, 13); g.fillStyle = 'rgba(255,255,255,0.7)'; g.textAlign = 'right'; g.fillText('stopping distance', x0 + W - 18, cy); g.textAlign = 'left';
  // each car, its numbers in it
  rows.forEach((r, i) => {
    const y = y0 + 112 + i * 56, shown = t >= r.at - 1e-9 && !o.waiting;
    g.fillStyle = r.col; g.font = font(700, 14); g.fillText(r.name, x0 + 22, y);
    let x = x0 + 118; g.fillStyle = '#ffffff'; g.font = font(600, 17, true); g.fillText('s', x, y); x += 14; g.font = font(500, 17); g.fillText('=', x, y); x += 18;
    x += frac(x, y, T`${n0(r.v)}^2`, T`2 × ${n0(S.a)}`, 15, 600) + 8;
    g.font = font(500, 17); g.fillText('=', x, y); x += 18;
    g.fillStyle = shown ? r.col : 'rgba(255,255,255,0.35)'; g.font = font(800, 17); g.fillText(shown ? T`${num(r.d, 1)} [m]` : '…', x, y);
  });
  if (end) {
    const y = y0 + 236;
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0 + 18, y - 26, W - 36, 1);
    g.font = font(800, 18); g.fillStyle = '#ffd666'; g.fillText(num(S.ratio, 0) === '4' ? 'Twice the speed, four times as far.' : `Twice the speed, ${num(S.ratio, 0)} times as far.`, x0 + 22, y);
    g.font = font(600, 13); g.fillStyle = 'rgba(255,255,255,0.8)';
    g.fillText('The speed is squared. The same square is in a circuit:', x0 + 22, y + 30);
    g.fillText(`twice the current, four times the heat, ${T`P = I^2 R`}.`, x0 + 22, y + 50);
  }
  g.restore();
}

/* The truck's red button, on the stage: a ring that breathes round it and FIRE beside it, and the two speeds said
   where they are — the truck's, forwards, over the truck, and the cannon's, backwards, at its mouth. */
function fireButton(g, f, t, D, L) {
  const a = D.fireAt?.(); if (!a?.seen) return;
  const pulse = 0.5 + 0.5 * Math.sin(now() / 260), r = 22 + 6 * pulse, hot = rig.hot === 'fire';
  g.save();
  g.strokeStyle = `rgba(255,90,90,${0.55 + 0.4 * pulse})`; g.lineWidth = 3; g.beginPath(); g.arc(a.x, a.y, r, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = hot ? 2.4 : 1.4; g.beginPath(); g.arc(a.x, a.y, 15, 0, TAU); g.stroke();
  // the pill: FIRE
  const tx = a.x + 30, ty = a.y - 36, pw = 74, ph = 32;
  g.fillStyle = hot ? '#ff3b3b' : '#e0242c'; g.beginPath(); g.roundRect(tx, ty, pw, ph, 16); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = '#ffffff'; g.font = '800 15px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FIRE', tx + pw / 2, ty + ph / 2 + 1);
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a.x + 15, a.y - 8); g.lineTo(tx + 6, ty + ph - 4); g.stroke();
  g.restore();
  rig.hits.fire = { x: a.x, y: a.y, r: 40, pill: { x: tx, y: ty, w: pw, h: ph } };
  // the two speeds
  const tr = f.bodies.find((b) => b.sprite === 'truck');
  if (tr) {
    const p = tr.pos(t), q = D.project(p.x + 4.5, 4.6), m = D.project(p.x - 0.8, f.h + 0.9);
    if (q.seen) L.add(`Truck ${T`${num(f.v, 0)} [m s^-1]`} →`, q.x, q.y, { color: '#ffffff', size: 15, weight: 800, align: 'center', pri: 9, maxPush: 20 });
    if (m.seen) L.add(`← cannon ${T`${num(f.w, 0)} [m s^-1]`}`, m.x - 8, m.y, { color: '#ffd666', size: 14, weight: 800, align: 'right', pri: 8, maxPush: 24 });
  }
}

/* the whole of a long level run as one line along the foot of the flat view, which itself goes along with what moves:
   how far it has come (across, so dashed), where each one is now, and the two ends */
function wholeRun(g, f, t, D, P, ink) {
  const B = f.bodies.filter((b) => b.pos), xs = B.flatMap((b) => [b.pos(b.t0 || 0).x, b.pos(Math.min(b.tEnd ?? f.tMax, f.tMax)).x, b.pos(f.tMax / 2).x]), lo = Math.min(...xs), hi = Math.max(...xs); if (!(hi > lo)) return;
  const a = 22, z = D.w - 22, X = (x) => a + ((x - lo) / (hi - lo)) * (z - a), y0 = D.h - 16 - 9 * (B.length - 1);
  g.save(); g.lineCap = 'round'; B.forEach((b, i) => { const y = y0 + 9 * i, from = X(b.pos(b.t0 || 0).x), now = X(b.pos(clamp(t, 0, f.tMax)).x), end = X(b.pos(Math.min(b.tEnd ?? f.tMax, f.tMax)).x), c = b.second ? P.second : P.disp;
    g.strokeStyle = withAlpha(ink, 0.32); g.lineWidth = 2; g.beginPath(); g.moveTo(from, y); g.lineTo(end, y); for (const q of [from, end]) { g.moveTo(q, y - 4); g.lineTo(q, y + 4); } g.stroke();
    g.strokeStyle = c; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(from, y); g.lineTo(now, y); g.stroke(); g.setLineDash([]);
    g.fillStyle = c; g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; g.beginPath(); g.arc(now, y, 5, 0, TAU); g.fill(); g.stroke(); }); g.restore();
}
function overlay3(g, f, t, D, P, L, o) {
  if (D.along) wholeRun(g, f, t, D, P, f.scene.ink?.text || '#ffffff');
  const { flown, done } = o, box = f.scene.box, at = (x, y, z = 0) => D.project(x, y, z), ink = f.scene.ink?.text || '#ffffff', mid = (box.xLo + box.xHi) / 2;
  // (a scene in daylight sets its words dark on a pale halo: white on a golden sky does not read)
  // (and a velocity and an acceleration in the light theme's deeper shades of their hues: the pale ones are for a dark ground)
  if (/^#[0-4]/.test(f.scene.ink?.text || '') && f.scene.mood !== 'moon') P = { ...P, vel: '#B35340', velVec: '#8A3A2B', acc: '#6D28D9' };
  if (f.scene.ink) { const L0 = L; L = { ...L0, add: (text, x, y, q = {}) => L0.add(text, x, y, { halo: f.scene.ink.halo, ...q }) }; }
  const hue = (b) => (b.second ? P.second : P.disp);
  const run = (pts, opt) => { let part = []; for (const q of pts) { if (q.seen && (!part.length || part[part.length - 1].v === q.v)) part.push(q); else { if (part.length > 1) stroke(g, part, opt); part = q.seen ? [q] : []; } } if (part.length > 1) stroke(g, part, opt); };
  const stepM = [0.5, 1, 2, 5, 10, 20, 50, 100].find((s) => (box.xHi - box.xLo) / s <= 10) || 200;
  const ry = f.scene.ruler ?? 0, rz = f.scene.rulerZ ?? 0;   // (a setting on a bench has its scale along the bench, not on the floor; a scene can set it out in front of what stands on it)
  const x0 = f.scene.rulerX0 ?? 0;   // (where the scale reads 0: a scene's own launch point, so a range is read straight off it)
  if (box.xHi - box.xLo > 3 * stepM && !f.scene.forces && f.scene.ruler !== false) for (let xm = Math.ceil(Math.max(box.xLo - x0, 0) / stepM) * stepM; xm + x0 <= box.xHi; xm += stepM) {
    const q = at(xm + x0, ry, rz); if (!q.seen || q.s < 3) continue;
    g.fillStyle = f.scene.ink ? ink : 'rgba(255,255,255,0.9)'; g.fillRect(q.x - 1, q.y - 5, 2, 10);
    L.add(T`${num(xm, 1, { trim: true })} [m]`, q.x, q.y + 20, { color: ink, size: 13, weight: 600, align: 'center', pri: 2, maxPush: 0 });
  }
  for (const p of f.scene.props) {
    if (p.kind !== 'level' || (p.when === 'end' && !done)) continue;
    const a = at(p.short ? mid - 0.1 : p.side === 1 ? mid + 0.02 : box.xLo, p.y), b = at(p.short ? mid + 1.5 : p.side === -1 ? mid - 0.02 : box.xHi, p.y);
    if (!a.seen && !b.seen) continue;
    g.save(); g.strokeStyle = withAlpha(P.disp, 0.95); g.setLineDash([5, 5]); g.lineWidth = 1.8; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.restore();
  }
  const zOf = (b, tq) => (b.zAt ? b.zAt(tq) : b.z);
  if (flown) for (const b of f.bodies) {
    if (b.sprite === 'ship' || b.sprite === 'mass' || b.noPath) continue;
    const t1 = Math.min(t, b.tEnd), up = BALLS.has(b.sprite) ? D.sizeOf(b).lift : 0, pts = [];
    if (t1 <= b.t0) continue;
    const p0 = b.pos(b.t0), z0 = zOf(b, b.t0); let flat = true;
    for (let i = 0; i <= 60; i++) { const tq = b.t0 + ((t1 - b.t0) * i) / 60, q = b.pos(tq), z = zOf(b, tq); if (Math.abs(q.y - p0.y) > 1e-6 || Math.abs(z - z0) > 1e-6) flat = false; pts.push(at(q.x, q.y + up, z)); }
    // along a line it is dashed (it is all across); a path that rises and falls is solid (rule 2)
    run(pts, { color: hue(b), width: 2.6, dash: (CARS[b.sprite] && !b.ay) || b.line || flat ? [6, 4] : null });
    if (CARS[b.sprite] || b.line || flat) continue;
    const dtS = f.tMax / 10;
    for (let i = 1; i * dtS < t1 - 1e-9; i++) { if (i * dtS <= b.t0) continue; const q = b.pos(i * dtS), a = at(q.x, q.y + up, zOf(b, i * dtS)); if (!a.seen) continue; g.fillStyle = withAlpha(hue(b), 0.75); g.beginPath(); g.arc(a.x, a.y, 3.4, 0, TAU); g.fill(); }
  }
  // ── the forces, each drawn where it acts, and what the setting marks (O, the natural length, G)
  for (const F of f.scene.forces?.(t) || []) {
    const a = at(F.x, F.y, F.z || 0), b = at(F.x + F.dx, F.y + F.dy, (F.z || 0) + (F.dz || 0));
    if (!a.seen || !b.seen || Math.hypot(b.x - a.x, b.y - a.y) < Math.max(10, 0.2 * Math.hypot(F.dx, F.dy, F.dz || 0) * (a.s || 0))) continue;   // (one that points at the eye is a stub that says the wrong way)
    const fc = F.hue ? (f.scene.mood === 'moon' ? { vel: '#FEB47B', acc: '#A78BFA' }[F.hue] : F.hue === 'vel' ? P.velVec : F.hue === 'disp' ? P.disp : P.acc) : ink;   // (a velocity or an acceleration among them, in its own hue: rule 2)
    arrow(g, a.x, a.y, b.x, b.y, { color: fc, width: 2.4, head: 9, dash: (F.dash ?? (F.hue && !F.dy)) ? [6, 4] : null });
    const ux = b.x - a.x, uy = b.y - a.y, ul = Math.hypot(ux, uy) || 1;
    L.add(F.label, b.x + (ux / ul) * 10, b.y + (uy / ul) * 12 + (Math.abs(uy) > Math.abs(ux) ? (uy > 0 ? 6 : -2) : 4), { color: fc, size: 13, weight: 700, align: Math.abs(ux) < Math.abs(uy) * 0.4 ? 'center' : ux < 0 ? 'right' : 'left', pri: 7, maxPush: 30 });
  }
  for (const m of f.scene.marks?.(t) || []) {
    const a = at(m.x, m.y, m.z || 0); if (!a.seen) continue;
    if (!m.bare) { g.fillStyle = m.dot ? P.mark : '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.4; g.beginPath(); g.arc(a.x, a.y, m.dot ? 6 : 4, 0, TAU); g.fill(); g.stroke(); }   // (bare: words of the scene's own, about no one point)
    L.add(m.label, a.x + (m.dot ? 12 : 9), a.y - (m.small ? 12 : 10), { color: ink, size: 13, weight: m.small ? 600 : 800, align: 'left', pri: m.small ? 3 : 6, maxPush: 24 });
  }
  if (f.scene.grow && flown) {
    const c = f.scene.grow(t), pts = []; for (let i = 0; i <= 72; i++) { const a = (i / 72) * TAU; pts.push(at(c.cx + Math.cos(a) * c.r, c.cy + Math.sin(a) * c.r)); }
    run(pts, { color: P.disp, width: 2.4, dash: [7, 6] });
  }
  // the angle each ball is sent at, drawn where it leaves the ground: the level, the arc, the line it goes along
  for (const A of f.scene.angles || []) {
    const r = 1.9, col = A.second ? P.second : P.disp, rad = (A.a * Math.PI) / 180, pts = [];
    for (let i = 0; i <= 24; i++) { const q = (rad * i) / 24; pts.push(at(r * Math.cos(q), r * Math.sin(q), A.z || 0)); }
    const o0 = at(0, 0, A.z || 0), lv = at(r + 0.9, 0, A.z || 0), ray = at((r + 1.4) * Math.cos(rad), (r + 1.4) * Math.sin(rad), A.z || 0);
    if (!o0.seen) continue;
    g.save(); g.globalAlpha = flown && t > 0.5 ? 0.55 : 1;
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.6; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(o0.x, o0.y); g.lineTo(lv.x, lv.y); g.stroke();
    g.strokeStyle = col; g.lineWidth = 2.6; g.beginPath(); g.moveTo(o0.x, o0.y); g.lineTo(ray.x, ray.y); g.stroke(); g.setLineDash([]);
    g.lineWidth = 3; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke();
    g.restore();
    const m = at(r * 1.32 * Math.cos(rad / 2), r * 1.32 * Math.sin(rad / 2), A.z || 0);
    if (m.seen) L.add(T`${num(A.a, 1, { trim: true })}°`, m.x + 4, m.y, { color: col, size: 16, weight: 800, align: 'left', pri: 9, maxPush: 26 });
  }
  // the monkey's tree: every branch a place to put it; the aim, from the hand to the monkey; and, in flight, how far
  // each has fallen below where it would be with no gravity (the engine's positions, and the line it was aimed on)
  // a fall, second by second: a bracket beside the stone for each whole second gone, how far, and how many firsts
  if (f.scene.secs) {
    const xs = (f.scene.box.xHi - f.scene.box.xLo) * 0.06, cols = ['#ffd666', '#7fd1ff', '#ff9f7a', '#b9f27c'];
    for (const [i, S] of f.scene.secs.entries()) {
      if (!(t >= S.t - 1e-9 || done)) continue;
      const a = at(xs, S.top), b = at(xs, S.bot), c = at(0, S.bot);
      if (!a.seen || !b.seen) continue;
      const col = cols[i % cols.length];
      g.save(); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(a.x - 6, a.y); g.lineTo(a.x + 6, a.y); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.moveTo(b.x - 6, b.y); g.lineTo(b.x + 6, b.y); g.stroke();
      if (c.seen) { g.setLineDash([4, 5]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(c.x, c.y, 6, 0, TAU); g.fill(); g.stroke(); }
      g.restore();
      const my = (a.y + b.y) / 2;
      L.add(`${['1st', '2nd', '3rd', '4th'][i] || `${S.t}th`} second: ${T`${num(S.d, 1)} [m]`}`, a.x + 14, my - 9, { color: col, size: 14, weight: 800, align: 'left', pri: 9, maxPush: 30 });
      L.add(S.k === 1 ? 'the first' : `${S.k} times the first`, a.x + 14, my + 10, { color: '#ffffff', size: 13, weight: 700, align: 'left', pri: 8, maxPush: 30 });
    }
  }
  if (f.scene.join && f.bodies.length > 1) {
    const zs = f.bodies.slice(0, 2).map((b) => { const p = b.pos(Math.max(t, 0)), z = D.sizeOf(b); return at(p.x, p.y + 0.03, zOf(b, t)); });
    if (zs.every((q) => q.seen)) {
      g.save(); g.setLineDash([7, 6]); g.lineWidth = 2; g.strokeStyle = 'rgba(255,214,102,0.9)'; g.beginPath(); g.moveTo(zs[0].x, zs[0].y); g.lineTo(zs[1].x, zs[1].y); g.stroke(); g.restore();
      if (t > 0) L.add('level all the way down', (zs[0].x + zs[1].x) / 2, (zs[0].y + zs[1].y) / 2 - 12, { color: '#ffd666', size: 13, weight: 700, align: 'center', pri: 6, maxPush: 30 });
    }
  }
  if (f.scene.aim) {
    const A = f.scene.aim, a0 = at(A.x0, A.y0), a1 = at(A.x1, A.y1);
    if (a0.seen && a1.seen) {
      g.save(); g.setLineDash([9, 7]); g.lineWidth = 2; g.strokeStyle = flown ? 'rgba(255,214,102,0.45)' : 'rgba(255,214,102,0.95)';
      g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(a1.x, a1.y); g.stroke(); g.restore();
      if (!flown) L.add(A.label || 'aimed straight at the monkey', (a0.x + a1.x) / 2, (a0.y + a1.y) / 2 - 14, { color: '#ffd666', size: 13, weight: 700, align: 'center', pri: 6, maxPush: 30 });
      // the aim, taken hold of on the wall: a ring where it points, dragged up or down
      if (A.drag && !(flown && t > 0)) {
        g.lineWidth = 2.4; g.strokeStyle = '#ffd666'; g.fillStyle = 'rgba(255,214,102,0.22)'; g.beginPath(); g.arc(a1.x, a1.y, 13, 0, TAU); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(a1.x - 6, a1.y); g.lineTo(a1.x + 6, a1.y); g.moveTo(a1.x, a1.y - 6); g.lineTo(a1.x, a1.y + 6); g.stroke();
      }
    }
    if (flown && t > 0 && (A.drag || f.bodies[1])) {
      const tt = Math.min(t, f.tMax), b = f.bodies[0].pos(tt), m = A.drag ? null : f.bodies[1].pos(tt);
      const pairs = [[{ x: A.x0 + A.ux * tt, y: A.y0 + A.uy * tt }, b], ...(m ? [[{ x: m.x, y: A.y1 }, m]] : [])];
      for (const [i, [gh, bd]] of pairs.entries()) {
        const s0 = at(gh.x, gh.y), s1 = at(bd.x, bd.y), fall = gh.y - bd.y;
        if (!s0.seen || !s1.seen || !(fall > 0.02)) continue;
        g.strokeStyle = '#ffd666'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(s0.x, s0.y); g.lineTo(s1.x, s1.y); g.stroke();
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.strokeStyle = '#ffd666'; g.lineWidth = 1.6; g.beginPath(); g.arc(s0.x, s0.y, 5, 0, TAU); g.fill(); g.stroke();
        L.add(`${T`${num(fall, 2)} [m]`}${i ? '' : ' fallen'}`, (s0.x + s1.x) / 2 + (i ? 12 : -12), (s0.y + s1.y) / 2, { color: '#ffd666', size: 13, weight: 800, align: i ? 'left' : 'right', pri: 8, maxPush: 26 });
      }
    }
  }
  if (f.scene.handles && f.scene.handles[0]?.pick) {
    if (!(flown && t > 0)) {
      for (const q of f.scene.handles) {
        const a = at(q.x, q.y + 0.03); if (!a.seen) continue;
        g.lineWidth = 2; g.strokeStyle = q.on ? '#ffd666' : 'rgba(255,255,255,0.85)'; g.fillStyle = q.on ? 'rgba(255,214,102,0.25)' : 'rgba(255,255,255,0.14)';
        g.beginPath(); g.arc(a.x, a.y, q.on ? 14 : 9, 0, TAU); g.fill(); g.stroke();
      }
      const b0 = at(f.scene.aim?.x0 ?? 0, 0); L.add('tap a branch, or drag the monkey · Space throws', b0.x + 20, b0.y + 30, { color: '#ffffff', size: 14, weight: 700, align: 'left', pri: 5 });
    }
  } else if (f.scene.handles && f.scene.props.some((p) => p.kind === 'ring') && !(flown && !done)) {
    const wires = f.scene.props.filter((p) => p.kind === 'wire'), ring = f.scene.props.find((p) => p.kind === 'ring'), c0 = at(ring.cx, ring.cy);
    f.scene.handles.forEach((q, i) => {
      const a = at(q.x, q.y), on = rig.drag === q.key;
      g.fillStyle = on ? P.mark : '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1.6; g.beginPath(); g.arc(a.x, a.y, on ? 10 : 8, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.arc(a.x, a.y, 2.6, 0, TAU); g.fill();
      const ux = a.x - c0.x, uy = a.y - c0.y, ul = Math.hypot(ux, uy) || 1;
      L.add(`${T`${num(wires[i].len, 2)} [m]`} · ${T`${num(wires[i].acc, 1)} [m s^-2]`}`, a.x + (ux / ul) * 20, a.y + (uy / ul) * 26, { color: ink, size: 13, weight: 700, align: ux < 0 ? 'right' : 'left', pri: 6, maxPush: 30 });
    });
    if (rig.phase === 'armed' && !rig.drag) { const b0 = at(ring.cx, 0); L.add('drag the end of a wire round the hoop', b0.x, b0.y + 34, { color: '#e6e6ea', size: 13, weight: 600, align: 'center', pri: 5 }); }
  }
  // (a body may say how fast it ever goes: a swing is at rest at both ends, and the arrows' scale went to nothing)
  const vmax = Math.max(...f.bodies.map((b) => Math.max(b.speed(b.t0 + 1e-6), b.speed(Math.min(b.tEnd, f.tMax)), b.vPeak || 0)), 1e-6), vs = (0.24 * D.reach) / vmax;
  // (a scene can hold its arrows to a share of the picture's height, each kept whole inside it with its number at the tip)
  const AR = f.scene.arrows, fw = D.w || 0, fh = D.h || 0;
  for (const b of f.bodies) {
    const p = b.pos(t), z = D.sizeOf(b), cx = p.x + (z.dx || 0), bz = zOf(b, t), c = at(cx, p.y + z.lift, bz), top = at(cx, p.y + z.top, bz);
    if (!c.seen) continue;
    if (f.scene.ink) {
      // (a described scene: its words over the thing, never on it — its name and its mass in one label above its top; and
      // none for a thing still carried inside another, which the carrier's own label stands for until it is let go)
      const held = !!b.rides && t < b.t0, words = [f.bodies.length > 1 && b.sprite !== 'ship' && !held ? b.name : null, b.kg && !held ? T`${num(b.kg, b.kg < 0.1 ? 4 : 2, { trim: true })} [kg]` : null].filter(Boolean);
      // (a thing small in the picture keeps its name off to one side, a fine leader line from the name to it: nothing is
      // drawn over it, so it is seen itself)
      const rpx = Math.max(z.r * c.s, 1), small = rpx < 16;
      if (words.length && b.below) L.add(words.join(' · '), top.x, c.y + (z.lift || 0) * c.s + 15, { color: b.second ? P.second : ink, size: 13, weight: 800, align: 'center', pri: 8, maxPush: 26 });   // (what someone stands on: named under it)
      else if (words.length && small) {
        const sx = c.x > (fw || 960) * 0.78 ? -1 : 1, lx = c.x + sx * (rpx + 26), ly = c.y - rpx - 26;
        g.save(); g.strokeStyle = b.second ? P.second : ink; g.globalAlpha = 0.85; g.lineWidth = 1.4; g.shadowColor = 'rgba(255,251,244,0.9)'; g.shadowBlur = 3;
        g.beginPath(); g.moveTo(c.x + sx * (rpx * 0.75 + 3), c.y - rpx * 0.75 - 3); g.lineTo(lx - sx * 3, ly + 5); g.stroke(); g.restore();
        L.add(words.join(' · '), lx, ly, { color: b.second ? P.second : ink, size: 13, weight: 800, align: sx > 0 ? 'left' : 'right', pri: 8, maxPush: 10 });
      } else if (words.length) L.add(words.join(' · '), top.x, top.y - 14, { color: b.second && !b.carrier ? P.second : ink, size: 13, weight: 800, align: 'center', pri: 8, maxPush: 26 });
    } else {
      if (b.kg) L.add(T`${num(b.kg, b.kg < 0.1 ? 4 : 2, { trim: true })} [kg]`, c.x, c.y, { color: ink, size: 13, weight: 800, align: 'center', pri: 8, maxPush: 0 });
      if (f.bodies.length > 1 && b.sprite !== 'ship') L.add(b.name, top.x, top.y - 14, { color: b.second ? P.second : ink, size: 13, weight: 700, align: 'center', pri: 4, maxPush: 26 });
    }
    const v = b.vel(t);
    if (flown && !done && !f.scene.noVel && b.sprite !== 'bead' && b.sprite !== 'block' && b.sprite !== 'ship') {
      // across dashed (in the plane, or round a circle out of it), up or down solid (rule 2)
      let e1 = at(cx + v.x * vs, p.y + z.lift, bz + (v.z || 0) * vs), e2 = at(cx, p.y + z.lift + v.y * vs, bz);
      if (AR && fh) {
        [e1, e2] = holdArrows(c, e1, e2, { max: AR.max, w: fw, h: fh });
      }
      const across = Math.hypot(v.x, v.z || 0), l1 = Math.hypot(e1.x - c.x, e1.y - c.y), l2 = Math.hypot(e2.x - c.x, e2.y - c.y);
      if (l1 > 8) arrow(g, c.x, c.y, e1.x, e1.y, { color: P.vel, width: 2.6, head: 9, dash: [6, 4] });
      if (l2 > 8) arrow(g, c.x, c.y, e2.x, e2.y, { color: P.vel, width: 2.6, head: 9 });
      if (AR?.label && b === f.bodies[0]) {
        if (l1 > 24) L.add(T`${num(across, SLOW(b, f) ? 4 : 1, { trim: SLOW(b, f) })} [m s^-1]`, e1.x + (e1.x >= c.x ? 8 : -8), e1.y - 10, { color: P.vel, size: 13, weight: 700, align: e1.x >= c.x ? 'left' : 'right', pri: 5, maxPush: 20 });
        if (l2 > 24) L.add(T`${num(Math.abs(v.y), 1)} [m s^-1]`, e2.x + 8, e2.y + (e2.y >= c.y ? 14 : -6), { color: P.vel, size: 13, weight: 700, align: 'left', pri: 5, maxPush: 20 });
      }
      noteMover(g, c.x, c.y, Math.max(14, z.r * c.s + 6), { strong: true });
    }
  }
  if (done) {
    const e = f.bodies[0].pos(f.tMax), q = at(e.x, e.y, zOf(f.bodies[0], f.tMax) || 0), age = rig.phase === 'done' ? (now() - rig.at) / 1000 : 0.5;
    if (q.seen) pulse(g, q.x, q.y - 6, Math.max(age, 0.001), 1.0, P.mark, { radius: 46 });
  }
  // what a scene says about itself on top (js/scene/like3d.js: its angles, its arcs, a height bar, a ring round a small subject)
  if (f.scene.over) try { f.scene.over(g, t, { at, D, P, L, flown, done, arrow, stroke, pulse, T, num, withAlpha, ink, visible: D.visible ? (x, y, z, r) => D.visible(x, y, z, r) : null }); } catch (e) { console.error('overlay3 scene', e); }
}

/* ── for a stage of its own (the cart, the hammer and the feather, the apple): the same place to stand in.
   The stage builds its motion as movers in a place (a `like`: { kind: 'lab', any3: true, id, tMax, bodies, scene }),
   and gets back its picture and how to find a point of the motion's plane in it; it draws its own words over it.
   Null where the place is not wanted (2D) or not here yet: the stage draws itself flat then. */
export function scene3(w, h, like, t, { done = false, ground, mark } = {}) {
  if (rig.view !== 'road' || !world3()) return null;
  if (like.id !== rig.camFor) { rig.camFor = like.id; rig.cam = { yaw: 0, pitch: 0, zoom: 1 }; rig.wide = null; }
  try { const d = draw3({ f: like, t, done, k: 40, w: Math.round(w), h: Math.round(h), now: now(), ground, mark, cam: rig.cam, wide: rig.wide }, null); if (!d) return null; rig.wideNow = d.wide; return d; } catch (e) { console.error('scene3', e); return null; }
}
/** The 2D / 3D chip and the Wide view / Follow chip, bottom left; their hit boxes are kept for view3Pointer. */
export function view3Chips(g, w, h, phone, deep) {
  g.save(); g.font = `600 14px ${cssVar('--font', 'system-ui, sans-serif')}`;
  const y = phone ? h - 26 : h - 84;
  rig.hits.view = chip(g, 14, y, rig.view === 'road' ? '2D' : '3D', false);
  rig.hits.ride = deep ? chip(g, rig.hits.view.x + rig.hits.view.w + 8, y, deep.wide ? 'Follow' : 'Wide view', false) : null;
  g.restore();
  return [rig.hits.view, rig.hits.ride].filter(Boolean);
}
/** A press or drag on such a stage: true when it was the chips' or the camera's, and the stage's own rig should not have it. */
export function view3Pointer(kind, x, y) {
  if (kind === 'down') {
    if (inRect(rig.hits.view, x, y)) { rig.view = rig.view === 'road' ? 'side' : 'road'; return 'pointer'; }
    if (inRect(rig.hits.ride, x, y)) { rig.wide = !rig.wideNow; return 'pointer'; }
    return false;
  }
  return false;
}
/** Turn the camera by a drag the stage did not want for itself. */
export function view3Turn(dx, dy) { rig.cam.yaw = clamp(rig.cam.yaw + dx * 0.3, -110, 110); rig.cam.pitch = clamp(rig.cam.pitch + dy * 0.2, -30, 60); }
export { overlay3 };

function chip(g, x, y, text, on) {
  g.save();
  g.font = `600 14px ${cssVar('--font', 'system-ui, sans-serif')}`;
  const w = g.measureText(text).width + 26, h = 34;
  const ink = cssVar('--ink', '#f4f1ee'), paper = cssVar('--surface', '#131210');
  g.fillStyle = on ? ink : withAlpha(paper, 0.72); g.beginPath(); g.roundRect(x, y - h / 2, w, h, h / 2); g.fill();
  g.strokeStyle = withAlpha(ink, on ? 0 : 0.35); g.lineWidth = 1.4; g.stroke();
  g.fillStyle = on ? paper : ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + w / 2, y + 1);
  g.restore();
  return { x, y: y - h / 2, w, h };
}
const chipText = (v, unit) => (unit === '°' ? T`${num(v, 1, { trim: true })}°` : T`${num(v, 2, { trim: true })} [${unit}]`);

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'lab') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), L = labels(), E = env(), phone = w < 520, n = E.night;
  const waiting = pending();
  const t = fired && !waiting ? clamp(tRaw, 0, f.tMax) : 0;
  const done = fired && !waiting && t >= f.tMax - 1e-9;
  const HUD = hudBoxes(w, phone ? 2 : Math.min(3, f.units.length));
  for (const b of HUD) L.reserve(b);

  const box = f.scene.box, band = phone ? 70 : 92;
  const area = { left: phone ? 8 : 26, right: w - (phone ? 8 : 26), top: phone ? 204 : 168, bottom: h - band };
  const F0 = fitSide(box, area, { sky: f.scene.backdrop === 'lab' ? 0.5 : phone ? 0.5 : 0.8 });
  // Watched from the ship (or the truck): the stage keeps the carrier where it started and lets the world go by.
  // `off(τ)` is how far the carrier had gone at time τ (the engine's), so a point of a path is set where it was SEEN from the carrier then.
  const car = carrier(f), riding = !!(rig.ride && car), off = (tt) => (riding ? car.pos(tt).x - car.pos(0).x : 0);
  const F = riding ? { ...F0, X: (x) => F0.X(x - off(t)) } : F0;
  const { X, Y, k } = F, gy = Y(0);
  const dark = f.scene.backdrop === 'earthmoon' || n || (f.scene.road3d && rig.view === 'road' && !!road3d) || (rig.view === 'road' && !!w3d && can3(f));

  // ── the view from the road, where the experiment has one and it has arrived
  let shot = null, deep = null;
  if (typeof window !== 'undefined' && window.__cam3d) { Object.assign(rig.cam, window.__cam3d.cam || {}); if ('wide' in window.__cam3d) rig.wide = window.__cam3d.wide; }
  let dip = 0;
  if (f.scene.road3d && rig.view === 'road') {
    // how long it still is to the line: over and over while the stage waits, then counted down by the rig
    const span = RUNUP.far - RUNUP.near, ph = (now() / 1000) % span, coming = waiting && !!road3d;
    if (rig.phase === 'armed') { rig.pre = RUNUP.far - ph; dip = Math.max(1 - ph / RUNUP.fade, (ph - (span - RUNUP.fade)) / RUNUP.fade, 0); }
    else if (rig.phase === 'auto') rig.pre = RUNUP.near + Math.max(rig.wait, 0);
    else if (rig.phase === 'lead' && rig.cut) dip = Math.max(0, 1 - (now() - rig.cut) / (RUNUP.fade * 1000));
    try { shot = roadView()?.draw({ f, t: coming ? -rig.pre : t, fired: fired && !waiting, night: n, now: now(), w: Math.round(w), h: Math.round(h) }) || null; } catch { shot = null; road3d = null; }
  }
  if (shot) {
    g.drawImage(shot.canvas, 0, 0, w, h);
    if (dip > 0) { g.fillStyle = `rgba(4,6,14,${Math.min(dip, 1)})`; g.fillRect(0, 0, w, h); }
    const fade = g.createLinearGradient(0, 0, 0, 150); fade.addColorStop(0, 'rgba(0,0,0,0.42)'); fade.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fade; g.fillRect(0, 0, w, 150);
    for (const m of shot.marks) if (m.seen) L.add(m.name, m.x, m.y, { color: m.second ? P.second : '#ffffff', size: 13, weight: 700, align: 'center', pri: 4, maxPush: 20 });
  } else {
  // ── the stage as a place to stand in (js/render/world3d.js), where it has arrived: what is said about the motion is laid over its picture
  // (a truck already on its way: while the stage waits it is seen driving, over and over, for the few seconds of road
  //  before the button is pressed — js/core/labs.js backfire, CRUISE)
  let tv = t, dip3 = 0;
  rig.hits.fire = null;
  if (f.scene.cruise && waiting && rig.view === 'road') {
    const sp = f.scene.cruise;
    if (rig.phase === 'armed') { const ph = (now() / 1000) % sp; rig.pre = sp - ph; dip3 = 0.6 * Math.max(1 - ph / 0.18, (ph - (sp - 0.18)) / 0.18, 0); }
    tv = -Math.max(rig.pre || 0, 0);
  }
  if (can3(f) && rig.view === 'road') { try { deep = draw3({ f, t: tv, done, k, w: Math.round(w), h: Math.round(h), now: now(), ground: LAB_BACK[f.id]?.ground, mark: P.mark, cam: rig.cam, wide: rig.wide }, canvas) || null; } catch (e) { console.error(e); deep = null; w3d = null; } }
  if (deep) {
    g.drawImage(deep.canvas, 0, 0, w, h);
    const vg = g.createRadialGradient(w / 2, h * 0.56, Math.min(w, h) * 0.5, w / 2, h * 0.56, Math.max(w, h) * 0.82); vg.addColorStop(0, 'rgba(8,10,24,0)'); vg.addColorStop(1, 'rgba(8,10,24,0.3)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
    const top = g.createLinearGradient(0, 0, 0, 130); top.addColorStop(0, 'rgba(0,0,0,0.3)'); top.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = top; g.fillRect(0, 0, w, 130);
    if (deep.split) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(deep.split - 1, 0, 2, h); }
    rig.wideNow = deep.wide;
    rig.fit = { at: (x, y) => deep.project(x, y), inv: (sx, sy) => deep.toPlane(sx, sy) };
    if (dip3 > 0) { g.fillStyle = `rgba(4,6,14,${Math.min(dip3, 1) * 0.85})`; g.fillRect(0, 0, w, h); }
    overlay3(g, f, tv, deep, P, L, { flown: fired && !waiting && t > 0, done });
    if (f.scene.fire && waiting) fireButton(g, f, tv, deep, L);
  } else {
  backdrop(g, f.scene.backdrop, w, h, gy, n, f.id);
  drawProps(g, f, F, w, h, t, P, n, done);
  rig.fit = { at: (x, y) => ({ x: X(x), y: Y(y) }), inv: (sx, sy) => ({ x: (sx - X(0)) / k, y: (Y(0) - sy) / k }) };

  // ── the ground's scale
  const stepM = [0.5, 1, 2, 5, 10, 20, 50, 100].find((s) => s * k >= 62) || 200;
  if (box.xHi - box.xLo > 3 * stepM) for (let xm = Math.ceil(box.xLo / stepM) * stepM; xm <= box.xHi; xm += stepM) {
    if (xm < 0) continue;
    g.fillStyle = withAlpha(P.ink, 0.55); g.fillRect(X(xm) - 0.6, gy + 30, 1.2, 8);
    L.add(T`${num(xm, 1, { trim: true })} [m]`, X(xm), gy + 52, { color: P.muted, size: 13, weight: 600, align: 'center', pri: 2, maxPush: 0 });
  }

  // ── what each mover leaves behind: its path, and where it was at equal times
  const flown = fired && !waiting && t > 0;
  const hue = (b) => (b.second ? P.second : P.disp);
  if (flown) for (const b of f.bodies) {
    if (b.sprite === 'ship' || b.sprite === 'mass') continue;
    const t1 = Math.min(t, b.tEnd), pts = [];
    if (t1 <= b.t0) continue;
    for (let i = 0; i <= 50; i++) { const tq = b.t0 + ((t1 - b.t0) * i) / 50, q = b.pos(tq); pts.push({ x: X(q.x + off(t) - off(tq)), y: Y(q.y) + (b.lane || 0) * 20 - (BALLS.has(b.sprite) ? clamp(k * 0.22, 6, 10) : CARS[b.sprite] ? -6 : 0) }); }
    stroke(g, pts, { color: hue(b), width: 2.2, dash: CARS[b.sprite] && !b.ay ? [6, 4] : null });
    if (CARS[b.sprite]) continue;
    const dtS = f.tMax / 10;
    for (let i = 1; i * dtS < t1 - 1e-9; i++) { if (i * dtS <= b.t0) continue; const q = b.pos(i * dtS); g.fillStyle = withAlpha(hue(b), 0.55); g.beginPath(); g.arc(X(q.x + off(t) - off(i * dtS)), Y(q.y) - (BALLS.has(b.sprite) ? clamp(k * 0.22, 6, 10) : 0), 3.2, 0, TAU); g.fill(); }
  }

  // ── the circle the beads are all on, growing from the top (the engine's)
  if (f.scene.grow && flown) {
    const c = f.scene.grow(t);
    g.save(); g.setLineDash([7, 6]); g.strokeStyle = P.disp; g.lineWidth = 2.2; g.beginPath(); g.arc(X(c.cx), Y(c.cy), c.r * k, 0, TAU); g.stroke(); g.restore();
  }
  // ── the ends that can be taken round the rim, and what each wire is: its length, and what its bead gains a second
  if (f.scene.handles && !f.scene.handles[0]?.pick && f.scene.props.some((p) => p.kind === 'ring') && !(flown && !done)) {
    const wires = f.scene.props.filter((p) => p.kind === 'wire'), ring = f.scene.props.find((p) => p.kind === 'ring');
    f.scene.handles.forEach((q, i) => {
      const hx = X(q.x), hy = Y(q.y), on = rig.drag === q.key;
      g.fillStyle = on ? P.mark : '#ffffff'; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1.6; g.beginPath(); g.arc(hx, hy, on ? 10 : 8, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.arc(hx, hy, 2.6, 0, TAU); g.fill();
      const ux = q.x - ring.cx, uy = q.y - ring.cy, ul = Math.hypot(ux, uy) || 1, lx = hx + (ux / ul) * 20, ly = hy - (uy / ul) * 26;
      L.add(`${T`${num(wires[i].len, 2)} [m]`} · ${T`${num(wires[i].acc, 1)} [m s^-2]`}`, lx, ly, { color: dark ? '#ffffff' : P.ink, size: 13, weight: 700, align: ux < 0 ? 'right' : 'left', pri: 6, maxPush: 30 });
    });
    if (rig.phase === 'armed' && !rig.drag) L.add('drag the end of a wire round the hoop', w / 2, Y(0) + 34, { color: dark ? '#d8d8dc' : P.muted, size: 13, weight: 600, align: 'center', pri: 5 });
  }

  // ── the movers, the far lane first
  const vmax = Math.max(...f.bodies.map((b) => Math.max(b.speed(b.t0 + 1e-6), b.speed(Math.min(b.tEnd, f.tMax)))), 1e-6), vs = 50 / vmax;
  for (const b of [...f.bodies].sort((p, q) => (p.lane || 0) - (q.lane || 0))) {
    const at = drawBody(g, b, F, t, P, n, f);
    if (at.kg) L.add(T`${num(at.kg, at.kg < 0.1 ? 4 : 2, { trim: true })} [kg]`, at.x, at.y, { color: '#1b1e23', size: 13, weight: 800, align: 'center', pri: 8, maxPush: 0, halo: false });
    if (f.bodies.length > 1 && b.sprite !== 'ship') L.add(b.name, at.x, (at.top ?? at.y - at.r) - 14, { color: b.second ? P.second : P.ink, size: 13, weight: 700, align: 'center', pri: 4, maxPush: 26 });
    // its velocity now, in its two parts: across dashed, up or down solid (rule 2)
    const v = b.vel(t);
    if (flown && !done && !riding && b.sprite !== 'bead' && b.sprite !== 'block' && b.sprite !== 'ship') {
      const ax = v.x * vs, ay = v.y * vs;
      if (Math.abs(ax) > 8) arrow(g, at.x + Math.sign(ax) * (at.r + 4), at.y, at.x + Math.sign(ax) * (at.r + 4) + ax, at.y, { color: P.vel, width: 2.4, head: 9, dash: [6, 4] });
      if (Math.abs(ay) > 8) arrow(g, at.x, at.y - Math.sign(ay) * (at.r + 4), at.x, at.y - Math.sign(ay) * (at.r + 4) - ay, { color: P.vel, width: 2.4, head: 9 });
      noteMover(g, at.x, at.y, 18, { strong: true });
    }
  }

  // ── how it ended
  if (done) {
    const age = rig.phase === 'done' ? (now() - rig.at) / 1000 : 0.5;
    const e = f.bodies[0].pos(f.tMax);
    pulse(g, X(e.x), Y(e.y) - 6, Math.max(age, 0.001), 1.0, P.mark, { radius: 46 });
  }
  }
  }

  // ── the student's turn: the chips, and the start
  rig.hits.chips = [];
  if (!busy()) {
    const x0 = phone ? 12 : HUD[0].w + 26;
    let x = x0, cy = phone ? 164 : 112;
    g.save(); g.font = `600 14px ${cssVar('--font', 'system-ui, sans-serif')}`;
    for (const c of f.ui?.chips || []) {
      // a group that would run off the edge starts a row of its own
      const need = c.values.reduce((sum, v) => sum + g.measureText(chipText(v, c.unit)).width + 34, 0);
      if (x > x0 && x + need > w - 8) { x = x0; cy += 42; }
      // (the group's name, on a dark pill of its own: over a bright sky or a white wall it was lost)
      if (!phone) { g.save(); g.font = `600 13px ${cssVar('--font', 'system-ui, sans-serif')}`; g.textBaseline = 'middle'; const tw = g.measureText(c.name).width; if (deep) { g.fillStyle = 'rgba(12,14,20,0.62)'; g.beginPath(); g.roundRect(x - 9, cy - 12, tw + 18, 26, 13); g.fill(); } g.fillStyle = deep ? '#ffffff' : dark ? '#d8d8dc' : P.muted; g.fillText(c.name, x, cy + 1); g.restore(); x += tw + 12; }
      for (const v of c.values) {
        // and a chip that would run off it starts the next (the stage is narrow beside the going-over)
        if (x > x0 && x + g.measureText(chipText(v, c.unit)).width + 26 > w - 8) { x = x0; cy += 42; }
        const r = chip(g, x, cy, chipText(v, c.unit), Math.abs((f[c.key] ?? NaN) - v) < 1e-9); rig.hits.chips.push({ ...r, key: c.key, v }); x += r.w + 8;
      }
      x += 14;
    }
    g.restore();
    for (const c of rig.hits.chips) L.reserve(c);
  }
  // ── which way it is looked at: from the road, or from the side
  rig.hits.view = null;
  if ((f.scene.road3d && (road3d || rig.view === 'side')) || (can3(f) && (w3d || rig.view === 'side'))) {
    g.save(); g.font = `600 14px ${cssVar('--font', 'system-ui, sans-serif')}`;
    rig.hits.view = chip(g, 14, phone ? h - 26 : h - band + 8, f.scene.road3d ? (rig.view === 'road' ? 'Side view' : 'Road view') : rig.view === 'road' ? '2D' : '3D', false); L.reserve(rig.hits.view);
    g.restore();
  }
  // ── and how close: on the movers and going with them, or back on the whole scene
  rig.hits.ride = null;
  if (deep) { rig.hits.ride = chip(g, rig.hits.view ? rig.hits.view.x + rig.hits.view.w + 8 : 14, phone ? h - 26 : h - band + 8, deep.wide ? 'Follow' : 'Wide view', false); L.reserve(rig.hits.ride); }
  // ── what the film is doing (js/render/shots.js): a slowed clock is said, and so is the paper's own view
  const sh = deep?.shot, say = !sh ? '' : sh.flat > 0.5 ? 'Side view, as on the paper' : sh.slow < 0.9 ? `Slow motion ×${num(sh.slow, 1)}` : '';
  if (say) { const r = chip(g, rig.hits.ride ? rig.hits.ride.x + rig.hits.ride.w + 8 : 14, phone ? h - 26 : h - band + 8, say, true); L.reserve(r); }
  if (done) {
    // how it ended, in words: under the chips, however many rows they took
    const low = rig.hits.chips.length ? Math.max(...rig.hits.chips.map((c) => c.y + c.h)) : 0;
    if (f.title) L.add(f.title, w / 2, Math.max(phone ? 190 : 150, low + 24), { color: P.mark, size: phone ? 16 : 19, weight: 800, align: 'center', pri: 10 });
  }
  // ── speeds that add: each as an arrow from one line, and under them what they come to
  if (f.scene.square) squarePanel(g, f, t, w, h, { done, phone, waiting, flat: !shot && !deep });
  if (f.scene.sum) {
    // (over the place itself it stands to one side, under the clock, so that the truck is not behind it)
    const rows = f.scene.sum, W = Math.min(360, w - 24), left = deep && !phone ? w - W - 16 : (w - W) / 2, rh = 28,
      lowChip = rig.hits.chips.length ? Math.max(...rig.hits.chips.map((c) => c.y + c.h)) : 0, top = deep && !phone ? (rig.hits.chips.some((c) => c.x + c.w > left - 8) ? lowChip + 14 : 92) : Math.max(phone ? 250 : 214, lowChip + 78, done && !phone ? Math.max(...HUD.map((b) => b.y + b.h)) + 36 : 0);
    const axis = left + W * 0.6, sc = (W * 0.2) / Math.max(...rows.map((r) => Math.abs(r.v)), 1e-6), ink = dark ? '#ffffff' : P.ink;
    g.save();
    g.fillStyle = dark ? 'rgba(10,12,20,0.62)' : 'rgba(255,255,255,0.78)'; g.strokeStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)'; g.lineWidth = 1;
    g.beginPath(); g.roundRect(left, top, W, rows.length * rh + 14, 10); g.fill(); g.stroke();
    g.strokeStyle = dark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(axis, top + 8); g.lineTo(axis, top + rows.length * rh + 6); g.stroke();
    rows.forEach((r, i) => {
      const y = top + 7 + rh * (i + 0.5);
      if (r.total) { g.beginPath(); g.moveTo(left + 10, y - rh / 2); g.lineTo(left + W - 10, y - rh / 2); g.stroke(); }
      if (Math.abs(r.v) * sc > 3) arrow(g, axis, y, axis + r.v * sc, y, { color: P.vel, width: r.total ? 3.4 : 2.6, head: 9, dash: [6, 4] });
      else { g.fillStyle = P.vel; g.beginPath(); g.arc(axis, y, 5, 0, TAU); g.fill(); }
      L.add(r.name, left + 12, y, { color: ink, size: 13, weight: r.total ? 800 : 600, align: 'left', pri: 9, maxPush: 0, halo: false });
      L.add(T`${num(Math.abs(r.v), 1, { trim: true })} [m s^-1]`, left + W - 12, y, { color: ink, size: 13, weight: r.total ? 800 : 600, align: 'right', pri: 9, maxPush: 0, halo: false });
    });
    g.restore();
  }

  // a kit worked by its own hand (js/render/stage3.js over): what to do, until it is done
  if (f.scene.hint && deep && !(t > 0)) L.add(phone ? f.scene.hint.replace('click', 'tap') : f.scene.hint, w / 2, h - 34, { color: '#ffffff', size: 15, weight: 700, align: 'center', pri: 10 });
  if (rig.phase === 'armed') {
    const yy = (phone ? 204 : 152) + (rig.hits.chips.length ? Math.max(...rig.hits.chips.map((c) => c.y)) - (phone ? 147 : 95) : 0);
    L.add(f.ui?.prompt || 'Start it', w / 2, yy, { color: deep || (dark && f.scene.backdrop === 'earthmoon') ? '#ffffff' : P.ink, size: phone ? 15 : 17, weight: 800, align: 'center', pri: 10 });
    L.add(deep && f.scene.fire ? 'press FIRE on the truck · drag to look round' : deep ? (phone ? 'tap to start · drag to look round' : 'click to start · drag to look round') : phone ? 'tap anywhere' : 'click anywhere, or press Space', w / 2, yy + 24, { color: deep || (dark && f.scene.backdrop === 'earthmoon') ? '#e6e6ea' : P.muted, size: 13, weight: 600, align: 'center', pri: 9 });
  }

  L.draw(g, w, h);
  unview(g);
  return null;
}
