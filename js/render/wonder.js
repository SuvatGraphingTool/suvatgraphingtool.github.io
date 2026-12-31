// wonder.js — the stage of the experiments beyond SUVAT (js/wonders.js), and the hand the student works them with.
//
// Nobody in the picture does anything: the student does. Either they take hold of the thing itself (f.control: a ball
// pulled back, an egg in a catapult) and let it go, or they pull a string (f.cord, js/render/pullcord.js) and its catch
// trips. A press anywhere else starts nothing, and shows where the handle is. The 3D
// (js/render/wonder3d) is fetched the first time it is wanted; until it is here, wherever there is no WebGL, and
// whenever the student asks for 2D, the same scene is drawn flat from the side. What is said over the picture is said
// once for both (js/render/wonder2d): each says where a point of the scene is on the screen. Nothing is worked out here (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, unview, hudBoxes, cssVar, noteMover } from './util.js';
import { T, num } from '../notation.js';
import { ownWords } from './standin.js';
import { lang, translateText } from '../i18n.js';
import { VIEW } from './wonder2d/index.js';
import * as cord from './pullcord.js';
import * as choices from './choices.js';

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const FONT = () => cssVar('--font', 'Inter, system-ui, sans-serif');
/* armed: set and waiting. auto: about to go by itself. running. done. shown: an instant being looked at. */
export const rig = { cord: cord.create(), choose: choices.create(), nudge: 0, auto: null, phase: 'shown', wait: 0, at: 0, view: '3d', cam: { yaw: 0, pitch: 0, zoom: 1 }, wide: null, camFor: null, drag: null, grab: null, hot: null, hits: { chips: [], view: null, wide: null, nums: null, handle: null }, card: false };
let three = null, asked = false, failed = false;
function stage3() {
  if (!asked && typeof document !== 'undefined' && typeof window !== 'undefined') {
    asked = true;
    import('./wonder3d/stage.js').then((m) => m.make()).then((s) => { three = s; window.dispatchEvent(new Event('resize')); }).catch((e) => { failed = true; console.error('wonder3d', e); window.dispatchEvent(new Event('resize')); });
  }
  return three;
}
/** Give the stage its 3D (tools/wonder-shot.mjs, which draws it with no browser). */
export function useStage(s) { three = s; asked = true; }
/** Is the place still on its way? (The veil an experiment opens behind says so.) */
const onWay = () => rig.view === '3d' && !failed && asked && (!three || (!!rig.now && !three.has(rig.now)));
/* On a slow line nobody is kept at the door: after five seconds the experiment opens flat, and its 3D takes over once it is here. */
const PATIENCE = 5000; let waitingFor = null, waitingSince = 0;
export const coming = () => { if (!onWay()) { waitingFor = null; return false; } const id = rig.now || 'stage'; if (waitingFor !== id) { waitingFor = id; waitingSince = now(); } return now() - waitingSince < PATIENCE; };
export const pending = () => rig.phase === 'armed' || rig.phase === 'auto';
const busy = () => rig.phase === 'running' || rig.phase === 'auto';
const inRect = (r, x, y) => !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const onHandle = (x, y) => { const h = rig.hits.handle; return !!h && Math.hypot(x - h.x, y - h.y) < h.r; };
const onCord = (x, y) => { const c = rig.hits.cord; return !!c && (Math.hypot(x - c.x, y - c.y) < c.r || Math.hypot(x - c.x1, y - c.y1) < c.r); };
function begin(ctx) { rig.phase = 'running'; rig.auto = null; choices.settle(rig.choose); rig.rest = rig.last || null; ctx.start(); }

export const hand = {
  reset(ctx, why) {
    const f = ctx.solved?.f; if (!f) return false;
    if (f.id !== rig.camFor) { rig.camFor = f.id; rig.cam = { yaw: 0, pitch: 0, zoom: 1 }; rig.wide = null; }
    rig.drag = rig.grab = rig.auto = null; rig.cord = cord.create(); choices.settle(rig.choose); if (why === 'card' && f.ui?.chips?.length) choices.hold(rig.choose);
    if (why === 'launch') { setOff(f); return true; }
    rig.phase = 'armed'; return true;
  },
  /** Start was pressed: the choices, big, and then up to their place. */
  opened() { if (rig.choose.waits) choices.open(rig.choose); },
  pointer(kind, x, y, e, ctx) {
    // (a pointer left where it set the thing going is not asking to resolve what comes under it: it says nothing until it is moved)
    rig.last = { x, y }; if (rig.rest && kind !== 'up' && Math.hypot(x - rig.rest.x, y - rig.rest.y) > 14) rig.rest = null;
    const f = ctx.solved?.f; if (!f) return false; const C = f.control;
    if (kind === 'down') {
      if (inRect(rig.hits.view, x, y)) { if (rig.flat && three?.has(f.wonder)) { rig.flat = false; return 'pointer'; } rig.view = rig.view === '3d' ? '2d' : '3d'; return 'pointer'; }
      if (inRect(rig.hits.wide, x, y)) { rig.wide = rig.wide === true ? null : true; return 'pointer'; }
      if (inRect(rig.hits.nums, x, y)) { rig.card = !rig.card; return 'pointer'; }
      const c = !busy() && rig.hits.chips.find((q) => inRect(q, x, y));
      if (c) { ctx.set({ [c.key]: c.v }); rig.phase = 'armed'; rig.cord = cord.create(); choices.hurry(rig.choose, 450); return 'pointer'; }
      if (choices.big(rig.choose) > 0) { choices.hurry(rig.choose); return 'default'; }
      if (rig.phase === 'armed' && f.cord && onCord(x, y)) { cord.grab(rig.cord, x, y); return 'grabbing'; }
      if (C && (rig.phase === 'armed' || C.live) && onHandle(x, y)) { rig.drag = { x, y, moved: false, v: f[C.key], held: rig.cam }; return 'grabbing'; }
      if (rig.view === '3d' && three) { rig.grab = { x, y, yaw: rig.cam.yaw, pitch: rig.cam.pitch, moved: false }; return 'grabbing'; }
      if (rig.phase === 'armed') { rig.nudge = now(); return 'default'; }
      return false;
    }
    if (rig.cord.held) { if (kind === 'move') { cord.drag(rig.cord, x, y, rig.hits.cord?.way || { x: 0, y: 80 }); return 'grabbing'; } cord.letGo(rig.cord); return 'grab'; }
    if (rig.drag) {
      if (kind === 'move') {
        if (Math.hypot(x - rig.drag.x, y - rig.drag.y) > 5) rig.drag.moved = true;
        if (rig.drag.moved && C.pull && !rig.seenFlat) { const v = clamp(Math.round((rig.drag.v + ((y - rig.drag.y) / (rig.hits.h * C.pull)) * (C.hi - C.lo)) * 2) / 2, C.lo, C.hi); if (v !== f[C.key]) ctx.set({ [C.key]: v }); return 'grabbing'; }
        const p = rig.drag.moved && rig.inv?.(x, y, C); if (p) { const v = C.drag ? C.drag(p.x, p.y, p.z || 0) : VIEW[f.wonder].drag(p, f); if (v !== f[C.key]) ctx.set({ [C.key]: v }); }
        return 'grabbing';
      }
      const d = rig.drag; rig.drag = null;
      if (rig.phase === 'armed' && C.letGo && d.moved) begin(ctx); else if (rig.phase === 'armed' && !d.moved) rig.nudge = now();
      return 'grab';
    }
    if (rig.grab) {
      const G = rig.grab, dx = x - G.x, dy = y - G.y;
      if (kind === 'move') { if (Math.abs(dx) + Math.abs(dy) > 6) G.moved = true; if (G.moved) { rig.cam.yaw = clamp(G.yaw + dx * 0.25, -75, 75); rig.cam.pitch = clamp(G.pitch + dy * 0.18, -14, 40); } return 'grabbing'; }
      rig.grab = null; if (!G.moved && rig.phase === 'armed') rig.nudge = now(); return 'grab';
    }
    if (kind === 'move') {
      const hot = rig.phase === 'armed' && f.cord && onCord(x, y) ? 'cord' : onHandle(x, y) && (rig.phase === 'armed' || C?.live) ? 'handle' : rig.hits.chips.some((q) => inRect(q, x, y)) || inRect(rig.hits.view, x, y) || inRect(rig.hits.wide, x, y) || inRect(rig.hits.nums, x, y) ? 'chip' : null;
      if (hot !== rig.hot) { rig.hot = hot; return hot === 'handle' || hot === 'cord' ? 'grab' : hot ? 'pointer' : 'default'; }
    }
    return false;
  },
  // (Play, and Space: the string pulls itself, or the ball draws itself back)
  press(ctx) { const f = ctx.solved?.f; if (f && rig.phase === 'armed' && !rig.drag && !rig.cord.held) { choices.settle(rig.choose); setOff(f, true); return true; } return rig.phase === 'auto'; },
  step(dt, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (f.cord && cord.step(rig.cord, dt) && pending()) {
      // (where it matters how fast it was pulled, that is the student's own hand: how far the handle went, in the time it took)
      if (f.felt && rig.cord.took) { const C = rig.cord, v = clamp((0.85 * VIEW[f.wonder].cord(f, 0, 0, true).travel) / C.took, f.vMin, f.vMax); ctx.set({ [f.felt]: Math.round(v * 100) / 100 }); rig.cord = C; }
      begin(ctx); return true;
    }
    if (rig.phase === 'auto') {
      if (f.cord) { if (rig.wait > 0 && (rig.wait -= dt) <= 0) rig.cord.auto = true; return true; }
      if (rig.auto != null) { const C = f.control, v = Math.min(rig.auto, Math.round((f[C.key] + Math.max(0.5, (C.hi - C.lo) * dt * 0.9)) * 2) / 2); if (v > f[C.key]) { ctx.set({ [C.key]: v }); return true; } rig.auto = null; rig.wait = 0.35; }
      rig.wait -= dt; if (rig.wait <= 0) begin(ctx); return true;
    }
    if (rig.phase === 'running') { if (!ctx.playing && ctx.t >= f.tMax - 1e-9) { rig.phase = 'done'; rig.at = now(); } return true; }
    return rig.phase === 'armed' || !!rig.grab || !!rig.drag || (rig.phase === 'done' && now() - rig.at < 4000);
  },
  look() { if (pending()) rig.phase = 'shown'; },
};

/** It sets itself off, as if by hand. */
function setOff(f, drawn = false) { rig.phase = 'auto'; rig.wait = f.cord ? 0.25 : 0.7; rig.auto = drawn && f.control?.draw && f[f.control.key] < f.control.draw ? f.control.draw : null; }

export function chip(g, x, y, text, on) {
  g.save(); g.font = `600 14px ${FONT()}`;
  const w = g.measureText(text).width + 26, h = 34, ink = cssVar('--ink', '#f4f1ee'), paper = cssVar('--surface', '#131210');
  g.fillStyle = on ? ink : withAlpha(paper, 0.78); g.beginPath(); g.roundRect(x, y - h / 2, w, h, h / 2); g.fill(); g.strokeStyle = withAlpha(ink, on ? 0 : 0.35); g.lineWidth = 1.4; g.stroke();
  g.fillStyle = on ? paper : ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + w / 2, y + 1); g.restore(); return { x, y: y - h / 2, w, h };
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o; if (!f?.wonder) return null;
  // (while it is gone back over, beside or under the words, the choices wait, and what the words' own bars say is not said twice in a small picture)
  const { ctx: g, w, h } = fitCanvas(canvas), telling = canvas.closest?.('.canvas-wrap')?.dataset.recap === 'on', card = w < 520 ? rig.card && !telling : !telling || w > 900, P = palette(), L = labels('#0b0d12'), kept = [], keep = L.reserve, phone = w < 520, armed = pending(); L.reserve = (b) => { kept.push(b); keep(b); };
  const t = fired && !armed ? clamp(tRaw, 0, f.tMax) : 0, done = fired && !armed && t >= f.tMax - 1e-9, since = done && rig.phase === 'done' ? (now() - rig.at) / 1000 : done ? 9 : 0;
  rig.hits.h = h; const pull = armed || rig.phase === 'running' ? rig.cord : { p: 0, w: 0 }, V = VIEW[f.wonder], C0 = f.cord && V.cord ? V.cord(f, pull.p, t, armed) : null, CR = C0 && { size: 1, ...C0 };
  const HUD = hudBoxes(w, phone ? 2 : Math.min(3, f.units.length)); if (!telling) for (const b of HUD) L.reserve(b);
  let D = null;
  if (typeof window !== 'undefined' && window.__cam3d) { Object.assign(rig.cam, window.__cam3d.cam || {}); if ('wide' in window.__cam3d) rig.wide = window.__cam3d.wide; }
  rig.now = f.wonder; if (rig.view === '3d' && stage3() && !three.has(f.wonder)) three.ready(f.wonder).then(() => window.dispatchEvent(new Event('resize'))).catch((e) => { failed = true; console.error('wonder3d', e); });
  // (one that set off flat is seen through flat, its ending too: the 3D comes in at the next go, or when it is asked for)
  const here = !!three?.has(f.wonder); if (pending()) rig.flat = false; else if (rig.phase === 'running' && rig.view === '3d' && !here) rig.flat = true;
  if (rig.view === '3d' && here && !rig.flat) { try { D = three.draw({ f, t, now: now(), w: Math.round(w), h: Math.round(h), armed, telling, held: !!rig.drag, tug: pull.p, twang: pull.w, cord: CR, done, since, cam: rig.cam, wide: rig.wide, sink: phone && h > 300 ? Math.round(h * 0.09) : 0 }); } catch (e) { console.error('wonder3d', e); three = null; failed = true; } }
  let at, inv, dark = true;
  if (D) {
    g.drawImage(D.canvas, 0, 0, w, h);
    const vg = g.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.55, w / 2, h * 0.55, Math.max(w, h) * 0.8); vg.addColorStop(0, 'rgba(6,8,14,0)'); vg.addColorStop(1, 'rgba(6,8,14,0.34)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
    at = (x, y, z = 0) => D.project(x, y, z); inv = (x, y) => D.toPlane(x, y, D.plane?.p, D.plane?.n);
  } else {
    // flat, from the side, at one true scale
    const B = VIEW[f.wonder].box(f, t, armed), top = phone ? 196 : 120, low = h - (phone ? 84 : 96), k = Math.min((w - 40) / (B.x1 - B.x0), (low - top) / (B.y1 - B.y0)), X = (x) => w / 2 + (x - (B.x0 + B.x1) / 2) * k, Y = (y) => low - (y - B.y0) * k;
    at = (x, y) => ({ x: X(x), y: Y(y), s: k, seen: true }); inv = (x, y) => ({ x: (x - w / 2) / k + (B.x0 + B.x1) / 2, y: (low - y) / k + B.y0, z: 0 });
    V.flat(g, f, t, { X, Y, k, w, h, P, armed, done, held: !!rig.drag, tug: pull.p, now: now() }); if (CR) cord.flat(g, CR, at, pull.w); dark = true;
  }
  rig.inv = inv; rig.seenFlat = !D;
  const S = { at, w, h, P, L, armed, telling, wide: rig.wide === true, done, since, phone, flat: !D, held: !!rig.drag, reach: D?.reach, now: now(), ink: '#ffffff', FORCE: '#bef264', arrow, num, T, FONT: FONT(), noteMover: rig.rest ? () => {} : noteMover, HUD, cardX: (W, left = null) => (!card ? -9999 : left !== null && !phone ? left : w - W - (phone ? 10 : 16)) };
  VIEW[f.wonder].over(g, f, t, S);

  // ── what the student takes hold of: a ring that breathes on it, until it is taken; and after a press that missed it, a
  // louder one. Where there is a string that is the string's handle, and the thing with a value has a quieter ring.
  rig.hits.handle = rig.hits.cord = null; const C = f.control, beat = 0.5 + 0.5 * Math.sin(now() / 330), miss = clamp(1 - (now() - rig.nudge) / 1100, 0, 1), up = choices.big(rig.choose) > 0, box = canvas.closest?.('.canvas-wrap'); if (box?.dataset && (box.dataset.choosing === 'on') !== up) { if (up) box.dataset.choosing = 'on'; else delete box.dataset.choosing; }
  const ring = (x, y, r0, on, loud) => {
    g.save(); g.lineWidth = on ? 3.4 : 2.6; g.strokeStyle = `rgba(255,255,255,${on ? 1 : loud ? 0.62 + 0.3 * beat : 0.6})`; if (!loud && !on) g.setLineDash([5, 6]); g.beginPath(); g.arc(x, y, r0 + (on || !loud ? 3 : 4 + 4 * beat), 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    if (!on && loud) { g.strokeStyle = `rgba(255,255,255,${0.34 * (1 - beat)})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r0 + 9 + 9 * beat, 0, Math.PI * 2); g.stroke(); if (miss > 0) { g.strokeStyle = `rgba(255,214,102,${miss})`; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r0 + 10 + 60 * miss, 0, Math.PI * 2); g.stroke(); } } g.restore();
  };
  /* Which way it goes: a big arrow that runs that way, and what to do, beside it. */
  const lead = (x, y, dx, dy, words) => {
    const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, run = 8 * Math.sin(now() / 260), a0 = 34 + run, a1 = 86 + run, side = Math.abs(uy) > Math.abs(ux);
    g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 6; arrow(g, x + ux * a0, y + uy * a0, x + ux * a1, y + uy * a1, { color: '#ffd666', width: 6, head: 18 }); g.restore();
    const size = phone ? 16 : 20, lines = [], right = CR?.words === 'left' && x > 190 ? false : x < w * 0.66, room = side ? (right ? w - x : x) - 48 : w - 40, own = String(ownWords(words)), full = lang() === 'ar' ? translateText(own) : own;
    g.save(); g.font = `800 ${size}px ${FONT()}`; for (const s of full.split(' ')) { const k = lines.length - 1; if (k >= 0 && g.measureText(`${lines[k]} ${s}`).width < Math.min(room, 250)) lines[k] += ` ${s}`; else lines.push(s); } g.restore();
    // (two lines share the words out evenly; drawn as one block, since labels() would push the second away from the first)
    if (lines.length === 2) { const W = full.split(' '); let best = lines, d0 = 1e9; g.save(); g.font = `800 ${size}px ${FONT()}`; for (let k = 1; k < W.length; k++) { const a = W.slice(0, k).join(' '), b = W.slice(k).join(' '), d = Math.abs(g.measureText(a).width - g.measureText(b).width) - (a.endsWith(',') ? 40 : 0); if (d < d0) { d0 = d; best = [a, b]; } } g.restore(); lines.splice(0, 2, ...best); }
    g.save(); g.font = `800 ${size}px ${FONT()}`; g.textBaseline = 'middle'; g.lineJoin = 'round'; const dyL = size + 5, tw = Math.max(...lines.map((s) => g.measureText(s).width)), bx = CR?.words === 'over' ? Math.max(12, x - 30) : side ? (right ? x + 34 : x - 34 - tw) : clamp(x + ux * 60 - tw / 2, 12, w - 12 - tw), by = CR?.words === 'over' ? at(...CR.pts.at(-2)).y - 26 - (lines.length - 1) * dyL : side ? y + uy * (a0 + a1) / 2 - ((lines.length - 1) * dyL) / 2 : y - 64 - (lines.length - 1) * dyL;
    g.textAlign = 'left'; lines.forEach((s, i) => { const q = by + i * dyL; for (const [c, lw] of [['rgba(11,13,18,0.5)', 8], ['rgba(11,13,18,0.92)', 4.5]]) { g.strokeStyle = c; g.lineWidth = lw; g.strokeText(s, bx, q); } g.fillStyle = '#ffd666'; g.fillText(s, bx, q); }); g.restore(); L.reserve({ x: bx - 4, y: by - size * 0.7, w: tw + 8, h: lines.length * dyL + 4 });
  };
  if (CR && armed) {
    const mid = CR.pts.at(-1).map((v, i) => v + CR.hang[i] * 0.075 * CR.size), q = at(...mid), far = at(...mid.map((v, i) => v + CR.dir[i] * CR.travel)), top = at(...CR.pts.at(-1));
    if (q.seen) { const way = { x: far.x - q.x, y: far.y - q.y }, r0 = Math.max(18, 0.10 * CR.size * q.s), hot = rig.cord.held || rig.hot === 'cord'; if (!up) { if (!rig.cord.held && !rig.cord.auto) lead(q.x, q.y, way.x, way.y, f.ui?.prompt || 'Pull the string'); ring(q.x, q.y, r0, hot, true); } const w0 = rig.cord.held && rig.hits.way ? rig.hits.way : way; rig.hits.way = w0; rig.hits.cord = { x: q.x, y: q.y, x1: top.x, y1: top.y, r: Math.max(r0 + 18, 38), way: { x: w0.x, y: w0.y } }; }
  }
  if (C && (armed || (C.live && !done))) {
    const p = (D ? D.grip?.() : VIEW[f.wonder].grip?.(f, S)) || C.at?.(t), q = p ? at(p.x, p.y, p.z) : { seen: false };
    if (q.seen) {
      const r0 = clamp(C.r ? C.r * q.s : 0, 17, Math.min(w, h) * 0.2), on = !!rig.drag || rig.hot === 'handle';
      if (!up) { ring(q.x, q.y, r0, on, !CR); if (!CR && !rig.drag && C.way) { const v = C.way; lead(q.x + v[0] * r0 * 0.9, q.y + v[1] * r0 * 0.9, v[0], v[1], f.ui?.prompt || C.hint); } }
      rig.hits.handle = { x: q.x, y: q.y, r: Math.max(r0 + 16, 34) };
    }
  }
  // ── the choices
  rig.hits.chips = []; let lowest = 0;
  if (!busy() && !telling) {
    const q = choices.draw(g, rig.choose, f, f.ui?.chips, { w, h, phone, rest: { x0: phone ? 12 : HUD[0].w + 26, x1: phone ? w - 10 : w - 296, y: phone ? 146 : 16 } });
    rig.hits.chips = q.hits; if (!q.big) for (const c of q.hits) { L.reserve(c); lowest = Math.max(lowest, c.y + c.h); }
    // (while they are big the scene behind them says nothing)
    if (q.big > 0) { rig.hits.view = rig.hits.wide = rig.hits.nums = null; unview(g); return null; }
  }
  // ── 2D or 3D; the whole scene or where the camera likes
  const cy = phone ? h - 26 : h - 40; rig.hits.view = failed ? null : chip(g, 14, cy, D ? '2D' : rig.view === '3d' && !here ? '3D is loading' : '3D', false);
  rig.hits.wide = D && !phone ? chip(g, rig.hits.view.x + rig.hits.view.w + 8, cy, rig.wide === true ? 'Follow' : 'Wide view', false) : null;
  rig.hits.nums = phone && !telling && rig.hits.view ? chip(g, rig.hits.view.x + rig.hits.view.w + 8, cy, 'Numbers', rig.card) : null;
  for (const r of [rig.hits.view, rig.hits.wide, rig.hits.nums]) if (r) L.reserve(r);
  // What is asked and what happened are never left out for want of room: they go in the middle, or in the middle of what the
  // cards leave; if one line will not go there, along the foot of the picture; and on two lines only if it must.
  // (on a phone it is said on the floor in front of the scene, the top being the page's own)
  const y0 = phone && !card && h > 300 ? h - 102 : Math.max(phone ? 206 : 84, lowest + 30), dy = phone ? (card ? 22 : 30) : 25; let under = 0;
  const free = (y, bh) => { let a = 8, b = w - 8; for (const q of kept) if (q.y < y + bh / 2 && q.y + q.h > y - bh / 2) { if (q.x + q.w / 2 > w / 2) b = Math.min(b, q.x - 8); else a = Math.max(a, q.x + q.w + 8); } return [a, b]; };
  const say = (s, y, size, wt, c = '#ffffff', pri = 10) => {
    const bh = size + 10, wide = (x) => { g.save(); g.font = `${wt} ${size}px ${FONT()}`; const q = g.measureText(x).width + 14; g.restore(); return q; }, words = (s = lang() === 'ar' ? translateText(String(ownWords(s))) : String(ownWords(s))).split(' '); y = Math.max(y, under);
    const put = (y1) => { const [a, b] = free(y1, bh), tw = wide(s); if (tw > b - a) return false; L.add(s, clamp(w / 2, a + tw / 2, b - tw / 2), y1, { color: c, size, weight: wt, align: 'center', pri: pri + 1 }); kept.push({ x: a, y: y1 - size / 2, w: b - a, h: size }); return true; };
    if (put(y)) { under = y + dy; return; } if (!phone && put(h - 40)) return;
    let two = [s]; if (words.length > 3) { let best = Infinity; for (let i = 1; i < words.length; i++) { const q = [words.slice(0, i).join(' '), words.slice(i).join(' ')], m = Math.max(...q.map(wide)); if (m < best) { best = m; two = q; } } }
    for (let d = 0; d <= 160; d += 20) for (const lines of [[s], two]) {
      const at = lines.map((x, i) => { const yy = y + d + i * (size + 12), [a, b] = free(yy, bh), tw = wide(x); return tw > b - a ? null : [clamp(w / 2, a + tw / 2, b - tw / 2), yy]; }); if (at.some((q) => !q)) continue;
      const x = lines.length > 1 ? (Math.min(...at.map((q) => q[0])) + Math.max(...at.map((q) => q[0]))) / 2 : at[0][0]; lines.forEach((l, i) => L.add(l, x, at[i][1], { color: c, size, weight: wt, align: 'center', pri: pri + 1 - i * 0.1 })); under = at.at(-1)[1] + dy; return;
    }
    L.add(s, w / 2, y, { color: c, size, weight: wt, align: 'center', pri });
  };
  if (rig.phase === 'armed' && !rig.drag && !rig.cord.held) {
    if (!CR && !C?.way) say(f.ui?.prompt || 'Start it', y0, phone ? 16 : 19, 800);
    if (CR && C?.hint) say(C.hint, y0, phone ? 14 : 16, 700, '#ffffff', 9);
  } else if (rig.drag && C?.say) say(C.say(f), y0, phone ? 16 : 19, 800);
  // (the card has it as its heading, once the card is open)
  if (done && since > 0.15 && !telling) say(f.title, y0, phone ? 17 : 22, 800, '#ffe08a');
  if (coming()) say('Setting up the 3D…', h - 40, 14, 600);
  void dark; L.draw(g, w, h); unview(g); return null;
}
