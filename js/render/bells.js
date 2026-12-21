// bells.js — the stage for Galileo's bells, and the rig the student works: a
// long grooved beam on trestles in a scholar's study, four small bells hung
// over its groove, a bronze ball held at its top by a peg, and a pendulum on
// the wall to keep time.
//
// Side on, at the slope's true angle. Each bell can be dragged along the beam;
// under it is its distance down the plane, and once it has rung, the time. A
// paper tape along the floor takes a mark at each ring, over the faint marks
// of a steady beat: the rhythm, seen as well as heard.
//
// SET AND LET GO BY HAND. Dragging a bell gives the engine that bell's
// distance; lifting the peg starts the clock. Nothing else is the rig's: when
// each bell rings, and whether the beat is steady, is js/core/bells.js
// (rule 4). The sound is made at the engine's times (js/render/chime.js).

import { env, softShadow, fitSide, floorboards, rng } from './scenery.js';
import { pulse } from './effects.js';
import { fitCanvas, palette, clamp, labels, arrow, stroke, withAlpha, unview, cssVar, hudBoxes, noteMover } from './util.js';
import { KEYS } from '../core/bells.js';
import { arm, strike, knock, hush, soundOn, setSound } from './chime.js';
import { T, num } from '../notation.js';

const TAU = Math.PI * 2;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const d2 = (x) => num(x, 2);
const PITCH = [784, 880, 988, 1175];           // G5 A5 B5 D6: a rising run, one bell each

/* ── the rig ───────────────────────────────────────────────────────────
   armed    the ball is held by its peg; the bells are the student's to place
   rolling  let go: the clock is running
   done     at the foot of the plane
   shown    an instant being looked at */
export const rig = { phase: 'shown', drag: null, hot: null, hits: { bells: [], ball: null, chips: [] }, axis: null, sched: false, at: 0 };
export const pending = () => rig.phase === 'armed';

function go(ctx) {
  arm();
  rig.phase = 'rolling'; rig.sched = false; rig.drag = null;
  ctx.start();
}
function schedule(ctx) {
  const f = ctx.solved?.f; if (!f) return;
  if (ctx.t < 1e-6) knock(0);          // the peg lifting: where the count of the gaps begins
  for (const b of f.bells) if (b.t > ctx.t + 1e-6) strike(PITCH[b.order - 1], (b.t - ctx.t) / Math.max(0.05, ctx.rate));
}
const near = (p, x, y, r) => p && Math.hypot(p.x - x, p.y - y) <= r;
const chipAt = (x, y) => rig.hits.chips.find((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);

export const hand = {
  reset() { hush(); rig.phase = 'armed'; rig.drag = null; rig.sched = false; return true; },
  pointer(kind, x, y, e, ctx) {
    if (kind === 'down') {
      const c = chipAt(x, y);
      if (c) {
        if (c.id === 'sound') setSound(!soundOn());
        else if (rig.phase !== 'rolling') {
          ctx.set({ spacing: c.id, b1: undefined, b2: undefined, b3: undefined, b4: undefined });
          if (rig.phase !== 'armed') hand.reset();
        }
        return 'pointer';
      }
      if (rig.phase !== 'armed') return false;
      const i = rig.hits.bells.findIndex((b) => near(b, x, y, 30));
      if (i >= 0) { rig.drag = i; return 'grabbing'; }
      if (near(rig.hits.ball, x, y, 34)) { go(ctx); return 'default'; }
      return false;
    }
    if (kind === 'move') {
      if (rig.drag != null && rig.axis) {
        const A = rig.axis, f = ctx.solved?.f; if (!f) return true;
        const s = clamp(Math.round((((x - A.x0) * A.cs + (y - A.y0) * A.sn) / A.k) * 100) / 100, 0.1, f.L);
        const key = KEYS[rig.drag];
        // every bell becomes an explicit distance the moment one is moved
        const cur = Object.fromEntries(f.bells.map((b) => [b.key, b.s]));
        if (cur[key] !== s) ctx.set({ ...cur, [key]: s, spacing: undefined });
        return 'grabbing';
      }
      const hot = chipAt(x, y) ? 'chip' : rig.phase === 'armed' && rig.hits.bells.some((b) => near(b, x, y, 30)) ? 'bell'
        : rig.phase === 'armed' && near(rig.hits.ball, x, y, 34) ? 'ball' : null;
      if (hot !== rig.hot) { rig.hot = hot; return hot === 'bell' ? 'grab' : hot ? 'pointer' : 'grab'; }
      return false;
    }
    if (rig.drag != null) { rig.drag = null; return 'grab'; }
    return false;
  },
  press(ctx) {
    if (rig.phase === 'armed') { go(ctx); return true; }
    return false;
  },
  step(dt, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (rig.phase === 'rolling') {
      if (ctx.playing && !rig.sched) { arm(); schedule(ctx); rig.sched = true; }
      if (!ctx.playing && rig.sched) { rig.sched = false; if (ctx.t < f.tMax - 1e-9) hush(); }
      if (!ctx.playing && ctx.t >= f.tMax - 1e-9) { rig.phase = 'done'; rig.at = now(); }
      return true;
    }
    return rig.phase === 'armed' || (rig.phase === 'done' && now() - rig.at < 1500);
  },
  look() { hush(); rig.sched = false; if (rig.phase === 'armed' || rig.phase === 'rolling') rig.phase = 'shown'; },
};

/* ── the pieces ───────────────────────────────────────────────────────── */

/** A small brass bell hanging from (x, y), s px tall, swung by `swing` radians. */
function bell(g, x, y, s, swing, glow) {
  g.save(); g.translate(x, y); g.rotate(swing);
  if (glow > 0) { const gg = g.createRadialGradient(0, s * 0.6, 0, 0, s * 0.6, s * 1.5); gg.addColorStop(0, `rgba(255,226,150,${0.55 * glow})`); gg.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = gg; g.beginPath(); g.arc(0, s * 0.6, s * 1.5, 0, TAU); g.fill(); }
  g.strokeStyle = '#6b5a3a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * 0.16); g.stroke();
  const bg = g.createLinearGradient(-s * 0.42, 0, s * 0.42, 0); bg.addColorStop(0, '#9b6f22'); bg.addColorStop(0.35, '#f3d27a'); bg.addColorStop(0.6, '#d9a441'); bg.addColorStop(1, '#7d5718');
  g.fillStyle = bg; g.strokeStyle = 'rgba(60,40,10,0.7)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(-s * 0.1, s * 0.14); g.quadraticCurveTo(-s * 0.3, s * 0.2, -s * 0.31, s * 0.62); g.quadraticCurveTo(-s * 0.33, s * 0.82, -s * 0.44, s * 0.9);
  g.lineTo(s * 0.44, s * 0.9); g.quadraticCurveTo(s * 0.33, s * 0.82, s * 0.31, s * 0.62); g.quadraticCurveTo(s * 0.3, s * 0.2, s * 0.1, s * 0.14); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(-s * 0.13, s * 0.48, s * 0.04, s * 0.2, 0.12, 0, TAU); g.fill();
  g.fillStyle = '#5a4014'; g.beginPath(); g.arc(0, s * 0.98, s * 0.085, 0, TAU); g.fill();
  g.restore();
}

/** A bronze ball at (x, y), radius r. */
function ball(g, x, y, r) {
  const bg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  bg.addColorStop(0, '#f6e2b4'); bg.addColorStop(0.4, '#b98a44'); bg.addColorStop(1, '#5c3f18');
  g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(30,18,4,0.6)'; g.lineWidth = 1; g.stroke();
}

function chip(g, x, y, text, { on = false, hot = false } = {}) {
  g.save();
  g.font = `600 14px ${cssVar('--font', 'system-ui, sans-serif')}`;
  const w = g.measureText(text).width + 26, h = 34;
  const ink = cssVar('--ink', '#f4f1ee'), paper = cssVar('--surface', '#131210');
  g.fillStyle = on ? ink : withAlpha(paper, 0.72); g.beginPath(); g.roundRect(x, y - h / 2, w, h, h / 2); g.fill();
  g.strokeStyle = withAlpha(ink, hot ? 0.9 : on ? 0 : 0.35); g.lineWidth = 1.4; g.stroke();
  g.fillStyle = on ? paper : ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + w / 2, y + 1);
  g.restore();
  return { x, y: y - h / 2, w, h };
}

/** The study: plaster, an arched window with the light coming through it, floorboards. */
function study(g, w, h, floorY, E) {
  const n = E.night;
  const wg = g.createLinearGradient(0, 0, 0, floorY); wg.addColorStop(0, n ? '#2f2a26' : '#ecdcb9'); wg.addColorStop(1, n ? '#3b342d' : '#d6c095');
  g.fillStyle = wg; g.fillRect(0, 0, w, floorY);
  // lime plaster: laid in courses, a little uneven
  const r = rng(61);
  g.strokeStyle = n ? 'rgba(255,255,255,0.03)' : 'rgba(120,90,40,0.10)'; g.lineWidth = 1;
  for (let yy = 34; yy < floorY - 14; yy += 46) { g.beginPath(); g.moveTo(0, yy + r() * 4); for (let x = 60; x <= w + 60; x += 60) g.lineTo(x, yy + (r() - 0.5) * 5); g.stroke(); }
  // the window, arched, and its light across the wall
  const ww = clamp(w * 0.12, 80, 140), wh = Math.min(floorY * 0.4, ww * 1.45), wx = w * 0.56, wy = Math.max(150, floorY * 0.24);
  const lg = g.createLinearGradient(wx, wy, wx + ww * 2.6, floorY);
  lg.addColorStop(0, n ? 'rgba(170,190,255,0.10)' : 'rgba(255,246,214,0.5)'); lg.addColorStop(1, 'rgba(255,246,214,0)');
  g.fillStyle = lg; g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx + ww, wy + wh * 0.3); g.lineTo(wx + ww * 2.6, floorY); g.lineTo(wx + ww * 0.9, floorY); g.closePath(); g.fill();
  const frame = () => { g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx, wy + ww / 2); g.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); g.lineTo(wx + ww, wy + wh); g.closePath(); };
  frame(); g.lineWidth = 12; g.strokeStyle = n ? '#4a3f33' : '#8a6a44'; g.stroke();
  const sky = g.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, n ? '#1c2236' : '#a9c6dc'); sky.addColorStop(1, n ? '#3a3046' : '#f0e2c8');
  frame(); g.fillStyle = sky; g.fill();
  g.save(); frame(); g.clip();
  g.fillStyle = n ? '#262433' : '#8fa37c'; g.beginPath(); g.moveTo(wx, wy + wh * 0.78); g.quadraticCurveTo(wx + ww * 0.4, wy + wh * 0.6, wx + ww, wy + wh * 0.74); g.lineTo(wx + ww, wy + wh); g.lineTo(wx, wy + wh); g.closePath(); g.fill();
  // a cypress and a tower on the hill
  g.fillStyle = n ? '#1b1a26' : '#55704c'; g.beginPath(); g.ellipse(wx + ww * 0.26, wy + wh * 0.6, ww * 0.05, wh * 0.14, 0, 0, TAU); g.fill();
  g.fillStyle = n ? '#3a3648' : '#d9c7a4'; g.fillRect(wx + ww * 0.62, wy + wh * 0.46, ww * 0.1, wh * 0.26);
  g.restore();
  g.strokeStyle = n ? '#4a3f33' : '#8a6a44'; g.lineWidth = 3; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh * 0.5); g.lineTo(wx + ww, wy + wh * 0.5); g.stroke();
  g.fillStyle = n ? '#5a4d3e' : '#a4835a'; g.fillRect(wx - 12, wy + wh + 4, ww + 24, 8);
  // the floor, and the wall's foot
  floorboards(g, 0, w, floorY, h);
  g.fillStyle = n ? '#4a3f33' : '#8a6a44'; g.fillRect(0, floorY - 10, w, 10);
  g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(0, floorY - 10, w, 1.5);
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'bells') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), L = labels(), E = env(), phone = w < 520, n = E.night;
  const armed = rig.phase === 'armed';
  const t = fired && !armed ? clamp(tRaw, 0, f.tMax) : 0;
  const HUD = hudBoxes(w, phone ? 2 : 3);
  for (const b of HUD) L.reserve(b);
  const RAD = Math.PI / 180, cs = Math.cos(f.theta * RAD), sn = Math.sin(f.theta * RAD);

  // ── the frame: the whole beam, the bells over it, its trestles down to the floor
  const drop = f.L * sn, legs = 0.62;
  const box = { xLo: -0.3, xHi: f.L * cs + 0.28, yLo: -drop - legs, yHi: 0.72 };
  const tape = phone ? 58 : 66;
  const area = { left: phone ? 8 : 26, right: w - (phone ? 8 : 26), top: phone ? 196 : 150, bottom: h - tape - 12 };
  const F = fitSide(box, area, { sky: 0.55 });
  const { X, Y, k } = F;
  const floorY = Math.min(h - tape - 4, Y(-drop - legs) + 4);
  const X0 = X(0), Y0 = Y(0);
  const at = (s, up = 0) => ({ x: X0 + s * k * cs + up * sn, y: Y0 + s * k * sn - up * cs });
  rig.axis = { x0: X0, y0: Y0, cs, sn, k };
  const ang = Math.atan2(sn, cs);

  study(g, w, h, floorY, E);

  // ── the pendulum on the wall: one swing to each beat of a steady rhythm
  const pl = clamp((floorY - 120) * 0.42, 70, 190), pvx = w - (phone ? 56 : 120), pvy = phone ? 150 : 108;
  const swing = 0.3 * Math.cos((Math.PI * t) / f.beat);
  if (!phone) {
    g.fillStyle = n ? '#5a4d3e' : '#7a5a34'; g.fillRect(pvx - 22, pvy - 8, 44, 8); g.fillRect(pvx - 3, pvy - 8, 6, 14);
    const bob = { x: pvx + Math.sin(swing) * pl, y: pvy + Math.cos(swing) * pl };
    g.strokeStyle = n ? '#b9b0a2' : '#5c4a30'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(pvx, pvy + 4); g.lineTo(bob.x, bob.y); g.stroke();
    ball(g, bob.x, bob.y, clamp(k * 0.05, 9, 14));
    L.add(T`"one swing:" ${d2(f.beat)} [s]`, pvx - 64, pvy + 16, { color: P.muted, size: 13, weight: 600, align: 'right', pri: 3 });
  }

  // ── the trestles, then the beam on them
  const wood = n ? '#6a5040' : '#a8794a', woodLo = n ? '#46352b' : '#6e4d2a', woodHi = n ? '#8a6b54' : '#d9ad75';
  const tb = clamp(k * 0.085, 12, 22);
  for (const fr of [0.1, 0.9]) {
    const q = at(f.L * fr, -tb);
    softShadow(g, q.x, floorY + 2, 46, 6, 0.7);
    g.strokeStyle = woodLo; g.lineWidth = 7; g.lineCap = 'round';
    for (const dx of [-26, 26]) { g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + dx, floorY); g.stroke(); }
    g.strokeStyle = wood; g.lineWidth = 3;
    for (const dx of [-26, 26]) { g.beginPath(); g.moveTo(q.x - 1, q.y); g.lineTo(q.x + dx - 1, floorY); g.stroke(); }
    const my = q.y + (floorY - q.y) * 0.55;
    g.strokeStyle = woodLo; g.lineWidth = 4; g.beginPath(); g.moveTo(q.x - 26 * 0.55, my); g.lineTo(q.x + 26 * 0.55, my); g.stroke();
  }
  const A = at(-0.2), B = at(f.L + 0.16), len = Math.hypot(B.x - A.x, B.y - A.y);
  g.save(); g.translate(A.x, A.y); g.rotate(ang);
  const bg = g.createLinearGradient(0, 0, 0, tb); bg.addColorStop(0, woodHi); bg.addColorStop(0.25, wood); bg.addColorStop(1, woodLo);
  g.fillStyle = bg; g.fillRect(0, 0, len, tb);
  g.strokeStyle = 'rgba(30,18,4,0.5)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, len - 1, tb - 1);
  // the groove's lip along the top, lined with parchment, and the grain
  g.fillStyle = n ? '#cdbf9f' : '#f4e7c4'; g.fillRect(0, -2, len, 3);
  g.strokeStyle = 'rgba(60,36,10,0.22)';
  const gr = rng(7); for (let i = 0; i < 9; i++) { const yy = 4 + gr() * (tb - 7); g.beginPath(); g.moveTo(gr() * len * 0.3, yy); g.lineTo(len * (0.5 + gr() * 0.5), yy + (gr() - 0.5) * 2); g.stroke(); }
  g.fillStyle = woodLo; g.fillRect(len - 7, -tb * 0.9, 7, tb * 1.9);                  // the stop at the foot
  g.restore();
  // a scale along the beam's face: every quarter metre, named every metre
  for (let m = 0; m <= f.L + 1e-9; m += 0.25) {
    const q = at(m, -tb * 0.55), whole = Math.abs(m - Math.round(m)) < 1e-9;
    g.save(); g.translate(q.x, q.y); g.rotate(ang);
    g.fillStyle = withAlpha(n ? '#f1e6cf' : '#3a2408', whole ? 0.85 : 0.5); g.fillRect(-0.6, -tb * 0.2, 1.2, whole ? tb * 0.42 : tb * 0.26);
    g.restore();
  }

  // ── the bells on their hoops, each where the student put it
  const bs = clamp(k * 0.2, 30, 44), rb = clamp(k * 0.05, 8, 12);
  const hoop = rb * 2 + bs * 1.12;
  rig.hits.bells = [];
  for (let i = 0; i < KEYS.length; i++) {
    const b = f.bells.find((x) => x.key === KEYS[i]);
    const base = at(b.s), topP = at(b.s, hoop);
    // the hoop: two legs astride the groove and a bar across
    g.strokeStyle = n ? '#8a8072' : '#5a4a36'; g.lineWidth = 2;
    const l0 = at(b.s - bs * 0.5 / k), l1 = at(b.s + bs * 0.5 / k), t0 = at(b.s - bs * 0.5 / k, hoop), t1 = at(b.s + bs * 0.5 / k, hoop);
    g.beginPath(); g.moveTo(l0.x, l0.y); g.lineTo(t0.x, t0.y); g.lineTo(t1.x, t1.y); g.lineTo(l1.x, l1.y); g.stroke();
    const age = t - b.t, rung = fired && !armed && age >= 0;
    const sw = rung ? 0.55 * Math.exp(-2.6 * age) * Math.sin(17 * age) : 0;
    bell(g, topP.x, topP.y, bs, sw, rung ? Math.exp(-3 * age) : 0);
    if (rung && age < 0.6) pulse(g, topP.x, topP.y + bs * 0.6, age, 0.6, P.mark, { radius: 40 });
    const grabbed = rig.drag === i;
    if (armed) {
      // a handle to take it by
      g.fillStyle = withAlpha(P.ink, grabbed ? 0.95 : 0.6); g.beginPath(); g.arc(topP.x, topP.y - 9, grabbed ? 6 : 4.5, 0, TAU); g.fill();
    }
    rig.hits.bells[i] = { x: topP.x, y: topP.y + bs * 0.4 };
    L.add(T`${d2(b.s)} [m]`, base.x + sn * 4, base.y + tb + 30, { color: P.disp, size: 13, weight: 700, align: 'center', pri: 6, push: 'down', maxPush: 20 });
    if (rung) L.add(T`${d2(b.t)} [s]`, topP.x, topP.y - 22, { color: P.ink, size: 13, weight: 700, align: 'center', pri: 7, maxPush: 20 });
  }

  // ── the ball, the peg that holds it, and how far and how fast it has gone
  const s = f.along(t), bp = at(s, rb + 1);
  const lifted = !armed && (t > 0 || rig.phase === 'rolling');
  const peg = at(rb / k + 0.012);
  g.save(); g.translate(peg.x, peg.y); g.rotate(ang + (lifted ? -1.25 : 0));
  g.fillStyle = woodLo; g.fillRect(-2.5, -rb * 2.4, 5, rb * 2.4 + 3); g.fillStyle = woodHi; g.fillRect(-2.5, -rb * 2.4, 2, rb * 2.4 + 3);
  g.restore();
  if (s > 0.02) {
    const a0 = at(0, -tb - 8), a1 = at(s, -tb - 8);
    stroke(g, [a0, a1], { color: P.disp, width: 3 });
    for (const q of [a0, a1]) { g.strokeStyle = P.disp; g.lineWidth = 2; g.beginPath(); g.moveTo(q.x - sn * 5, q.y + cs * 5); g.lineTo(q.x + sn * 5, q.y - cs * 5); g.stroke(); }
  }
  softShadow(g, bp.x, bp.y + rb, rb, 2, 0.5);
  ball(g, bp.x, bp.y, rb);
  rig.hits.ball = { x: bp.x, y: bp.y };
  if (t > 0 && t < f.tMax - 1e-9) {
    const vl = clamp(f.speed(t) / Math.max(f.vEnd, 1e-9), 0, 1) * clamp(k * 0.5, 50, 110);
    if (vl > 10) {
      const q = at(s + rb / k, rb + 1);
      arrow(g, q.x + cs * 4, q.y + sn * 4, q.x + cs * (4 + vl), q.y + sn * (4 + vl), { color: P.vel, width: 2.6, head: 9 });
      L.add(T`${d2(f.speed(t))} [m s^-1]`, q.x + cs * (vl + 12), q.y + sn * (vl + 12) + 18, { color: P.vel, size: 13, weight: 700, pri: 5, maxPush: 20 });
    }
    noteMover(g, bp.x, bp.y, 20, { strong: true });
  }
  // the slope's angle, at its top
  const ar = clamp(k * 0.42, 44, 90), top = at(-0.2);
  g.strokeStyle = withAlpha(P.ink, 0.5); g.lineWidth = 1.2; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(top.x, top.y - 3); g.lineTo(top.x + ar * 1.25, top.y - 3); g.stroke(); g.setLineDash([]);
  g.strokeStyle = P.ink; g.lineWidth = 1.3; g.beginPath(); g.arc(top.x, top.y - 3, ar, 0, ang); g.stroke();
  L.add(T`${num(f.theta, 1, { trim: true })}°`, top.x + ar + 8, top.y + 6 + ar * Math.sin(ang / 2), { color: P.ink, size: 13, weight: 700, pri: 4 });

  // ── the tape along the floor: a mark at each ring, over the marks of a steady beat
  const tx0 = phone ? 18 : 214, tx1 = w - (phone ? 16 : 40), ty = h - tape / 2 - 2;
  g.fillStyle = n ? '#d8ceb8' : '#fbf5e4'; g.beginPath(); g.roundRect(tx0 - 12, ty - 17, tx1 - tx0 + 24, 34, 4); g.fill();
  g.strokeStyle = 'rgba(60,40,10,0.35)'; g.lineWidth = 1; g.stroke();
  const tX = (tt) => tx0 + (tt / f.tMax) * (tx1 - tx0);
  g.strokeStyle = 'rgba(60,40,10,0.35)'; g.beginPath(); g.moveTo(tx0, ty); g.lineTo(tx1, ty); g.stroke();
  for (let i = 1; i <= 4; i++) { g.strokeStyle = 'rgba(60,40,10,0.5)'; g.lineWidth = 1.4; g.beginPath(); g.arc(tX(i * f.beat), ty, 7, 0, TAU); g.stroke(); }
  // the knock as the ball is let go: where the count begins
  g.fillStyle = fired && !armed && (t > 0 || rig.phase === 'rolling') ? '#2a7a3a' : 'rgba(60,40,10,0.5)'; g.fillRect(tx0 - 3, ty - 8, 6, 16);
  f.bells.forEach((b, i) => {
    if (!(fired && !armed && t >= b.t)) return;
    g.fillStyle = '#2a7a3a'; g.beginPath(); g.arc(tX(b.t), ty, 5, 0, TAU); g.fill();
    const from = i ? f.bells[i - 1].t : 0;
    if (tX(b.t) - tX(from) > 54) L.add(`${d2(f.gaps[i])} s`, (tX(b.t) + tX(from)) / 2, ty - 30, { color: P.ink, size: 13, weight: 700, align: 'center', pri: 7, maxPush: 0 });
  });
  if (t > 0) { g.strokeStyle = '#b3402c'; g.lineWidth = 2; g.beginPath(); g.moveTo(tX(t), ty - 14); g.lineTo(tX(t), ty + 14); g.stroke(); }
  if (!phone) {
    L.add('what you hear', 22, ty - 13, { color: P.ink, size: 13, weight: 700, pri: 9, maxPush: 0 });
    L.add('circles: a steady beat', 22, ty + 12, { color: P.ink, size: 13, weight: 600, pri: 9, maxPush: 0 });
  }

  // ── the verdict, at the foot
  if (fired && !armed && t >= f.tMax - 1e-9) {
    const words = { even: 'A steady beat', faster: 'Faster and faster', slower: 'Slower and slower', uneven: 'An uneven beat' }[f.verdict];
    L.add(words, w / 2, floorY - 26, { color: P.mark, size: 18, weight: 800, align: 'center', pri: 10 });
  }

  // ── the student's turn: the spacings one press away, and the sound
  rig.hits.chips = [];
  const cy = phone ? 162 : 118;
  if (rig.phase !== 'rolling') {
    const ev = f.bells.every((b, i) => Math.abs(b.s - (f.L * (i + 1)) / 4) < 1e-6), sq = f.bells.every((b, i) => Math.abs(b.s - f.squares[i]) < 1e-6);
    let cxp = phone ? 12 : HUD[0].w + 26;
    const c1 = chip(g, cxp, cy, 'Evenly spaced', { on: ev, hot: false }); rig.hits.chips.push({ ...c1, id: 'even' }); cxp += c1.w + 8;
    const c2 = chip(g, cxp, cy, 'Galileo’s spacing', { on: sq }); rig.hits.chips.push({ ...c2, id: 'squares' }); cxp += c2.w + 8;
    if (!phone) { const c3 = chip(g, cxp, cy, soundOn() ? 'Sound on' : 'Sound off', { on: false }); rig.hits.chips.push({ ...c3, id: 'sound' }); }
    for (const c of rig.hits.chips) L.reserve(c);
  }
  if (armed) {
    const bobY = Math.sin(now() / 300) * 3;
    const up = hoop + bs * 0.9;
    L.add('Drag the bells, then let the ball go', bp.x - 8, bp.y - up - 34 + bobY, { color: P.ink, size: phone ? 14 : 16, weight: 800, pri: 10 });
    L.add(phone ? 'tap the ball' : 'click the ball, or press Space', bp.x - 8, bp.y - up - 10 + bobY, { color: P.muted, size: 13, weight: 600, pri: 9 });
    g.strokeStyle = withAlpha(P.ink, 0.7); g.lineWidth = 1.6; g.beginPath(); g.moveTo(bp.x + 2, bp.y - up + 6 + bobY); g.lineTo(bp.x + 2, bp.y - rb - 10 + bobY); g.stroke();
    g.fillStyle = withAlpha(P.ink, 0.7); g.beginPath(); g.moveTo(bp.x + 1, bp.y - rb - 4 + bobY); g.lineTo(bp.x - 3.5, bp.y - rb - 14 + bobY); g.lineTo(bp.x + 6.5, bp.y - rb - 13 + bobY); g.closePath(); g.fill();
  }

  L.draw(g, w, h);
  unview(g);
  return null;
}
