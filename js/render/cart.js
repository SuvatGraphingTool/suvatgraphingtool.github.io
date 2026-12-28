// cart.js — the stage for the ballistic cart, and the rig the student works:
// a low cart on an aluminium track along a laboratory bench, a sprung plunger
// at the track's end to send it off, a light gate it passes, and a brass
// funnel on its back that fires a steel ball straight up.
//
// Side on, at one true scale. The ball's path through the room is left on the
// wall with its positions at equal times, each over the cart's position at
// the same moment. A card shows the same flight as the cart sees it: straight
// up and straight down, unless the cart is slowing.
//
// SENT OFF BY HAND. Pull the cart back against the plunger and let go: how far
// it was pulled is the speed it leaves with, read off the plunger's scale.
// That one number goes to the engine (js/core/cart.js), and the run-in to the
// gate is staging in front of the clock, which starts as the ball leaves
// (rule 4). Felt on the track, one press away, is the cart slowing.
//
// IN THREE DIMENSIONS, by default: the same bench as a room to stand in
// (js/render/world3d.js, dressed by js/render/sets3d/cart.js), seen by a camera
// that goes with the cart and can be dragged round. Where each thing is still
// comes from here and from the engine; the 3D picture is a way of looking, and
// the words, the paths and the arrows are laid over it at the points of the
// motion's plane they belong to. The "2D" chip brings back the flat stage.

import { env, softShadow, fitSide } from './scenery.js';
import { labWall, labBench } from './bench.js';
import { pulse } from './effects.js';
import { scene3, ready3, view3Chips, view3Pointer, view3Turn, rig as lab3 } from './lab.js';
import { fitCanvas, palette, clamp, labels, arrow, stroke, withAlpha, unview, cssVar, hudBoxes, noteMover } from './util.js';
import { T, num } from '../notation.js';

const TAU = Math.PI * 2;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const d2 = (x) => num(x, 2);
/** The run-in to the gate, metres; the plunger's travel; the speed a metre of pull gives. */
const RUN = 0.5, PULL = 0.2, PER_M = 10, FELT = -0.6;
const speedOf = (pull) => Math.round(clamp(pull, 0, PULL) * PER_M * 20) / 20;
/** The 3D bench, in metres from the floor: the bench top, the top of the track where the wheels run, the funnel's mouth
    (the motion's y = 0), the cart's length and its wheels, the steel ball. sets3d/cart.js builds to these. */
const G3 = { bench: 0.9, rail: 1.04, mouth: 1.24, cartL: 0.25, wheel: 0.018, ball: 0.016 };
/** The world's camera looks half a metre over the middle of its movers (it is set for people on a field). The movers here
    are drawn by the place itself, so they are handed to it this far lower than they are, and it looks at the funnel. */
const AIM = 0.55;
/** And it starts a little lower than the world's own, nearer the bench's height: a few degrees, added to its pitch. */
const PITCH3 = 0;
/** How close the 3D camera starts (the world's camera is made for a field; this is a bench). */
const ZOOM3 = 1;
/** The velocity arrows in 3D: metres of arrow to a metre per second. */
const VS3 = 0.09;

/* ── the rig ───────────────────────────────────────────────────────────
   armed    at rest against the plunger; pull it back, or press to send it at the speed set
   pulled   the pointer has the cart: the plunger is being compressed
   rollin   on its way to the gate, at the speed it was given
   flying   the ball is in the air: the clock is running
   done     the ball is down
   shown    an instant being looked at */
export const rig = { phase: 'shown', pull: 0, x: -RUN, hot: null, hits: { cart: null, chips: [] }, map: null, grab: 0, at: 0, deep: null, turn: null, grabM: null };
export const pending = () => rig.phase === 'armed' || rig.phase === 'pulled' || rig.phase === 'rollin';
const chipAt = (x, y) => rig.hits.chips.find((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
const onCart = (x, y) => rig.hits.cart && Math.abs(x - rig.hits.cart.x) < (rig.hits.cart.rx || 70) && Math.abs(y - rig.hits.cart.y) < (rig.hits.cart.ry || 60);
/** Where the cart is: against the plunger, on its way in, or where the engine says (the run-in is staging, rule 4). */
const cartNow = (f, t) => (rig.phase === 'armed' || rig.phase === 'pulled' ? -RUN - rig.pull : rig.phase === 'rollin' ? rig.x : f.cartX(t));
/** The point of the track under the pointer, in 3D (null in 2D, or off the plane). */
const trackAt = (x, y) => (rig.deep ? rig.deep.toPlane(x, y) : null);

function send(ctx, v) {
  if (v != null && v !== ctx.values.v) ctx.set({ v });
  rig.phase = 'rollin'; rig.x = -RUN - rig.pull; rig.pull = 0;
}

export const hand = {
  reset() { rig.phase = 'armed'; rig.pull = 0; rig.x = -RUN; return true; },
  pointer(kind, x, y, e, ctx) {
    const chips3 = view3Pointer(kind, x, y);
    if (chips3) { rig.turn = null; return chips3; }
    if (kind === 'down') {
      const c = chipAt(x, y);
      if (c && (rig.phase === 'armed' || rig.phase === 'done' || rig.phase === 'shown')) {
        ctx.set({ a: c.id === 'felt' ? FELT : 0 });
        if (rig.phase !== 'armed') hand.reset();
        return 'pointer';
      }
      if (rig.phase === 'armed' && onCart(x, y)) { rig.phase = 'pulled'; rig.grab = x; rig.grabM = trackAt(x, y)?.x ?? null; return 'grabbing'; }
      // in 3D a press anywhere else takes hold of the camera: dragged, it goes round
      if (rig.deep) { rig.turn = { x, y }; return 'grabbing'; }
      return false;
    }
    if (rig.turn) {
      if (kind === 'move') { view3Turn(x - rig.turn.x, y - rig.turn.y); rig.turn = { x, y }; return 'grabbing'; }
      rig.turn = null; return 'grab';
    }
    if (rig.phase === 'pulled') {
      if (kind === 'move' && rig.deep) { const q = rig.grabM != null && trackAt(x, y); if (q) rig.pull = clamp(rig.grabM - q.x, 0, PULL); return 'grabbing'; }
      if (kind === 'move' && rig.map) { rig.pull = clamp((rig.grab - x) / rig.map.k, 0, PULL); return 'grabbing'; }
      // let go: a pull sends it at the plunger's speed; no pull at all, at the speed already set
      const v = speedOf(rig.pull);
      if (v >= 0.2) send(ctx, v); else { rig.pull = 0; send(ctx, null); }
      return 'default';
    }
    if (kind === 'move') {
      const hot = chipAt(x, y) ? 'chip' : rig.phase === 'armed' && onCart(x, y) ? 'cart' : null;
      if (hot !== rig.hot) { rig.hot = hot; return hot === 'chip' ? 'pointer' : 'grab'; }
    }
    return false;
  },
  press(ctx) {
    if (rig.phase === 'armed') { send(ctx, null); return true; }
    return rig.phase === 'pulled' || rig.phase === 'rollin';
  },
  step(dt, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (rig.phase === 'rollin') {
      rig.x += Math.max(f.v, 0.15) * ctx.rate * dt;
      if (rig.x >= 0) { rig.x = 0; rig.phase = 'flying'; ctx.start(); }
      return true;
    }
    if (rig.phase === 'flying') { if (!ctx.playing && ctx.t >= f.tMax - 1e-9) { rig.phase = 'done'; rig.at = now(); } return true; }
    return rig.phase === 'armed' || rig.phase === 'pulled' || (rig.phase === 'done' && now() - rig.at < 1300);
  },
  look() { if (pending()) { rig.phase = 'shown'; rig.pull = 0; } },
};

/* ── the pieces ───────────────────────────────────────────────────────── */

function steelBall(g, x, y, r, alpha = 1) {
  g.save(); g.globalAlpha = alpha;
  const bg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.35, '#c9ced6'); bg.addColorStop(1, '#5a6068');
  g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1; g.stroke(); g.restore();
}

/** The cart, the middle of its wheelbase on the rail at (x, y): L px long; `roll` turns its wheels;
    `ghost` draws it faintly. Returns where the funnel's mouth is. */
function cart(g, x, y, L, roll, ghost = 0) {
  const H = L * 0.26, wr = L * 0.105, top = y - wr * 1.5 - H;
  g.save(); if (ghost) g.globalAlpha = ghost;
  // the body: anodised blue, a lit top edge
  const bg = g.createLinearGradient(0, top, 0, top + H); bg.addColorStop(0, '#5f8fd0'); bg.addColorStop(1, '#274b80');
  g.fillStyle = bg; g.strokeStyle = 'rgba(10,20,40,0.7)'; g.lineWidth = 1;
  g.beginPath(); g.roundRect(x - L / 2, top, L, H, L * 0.05); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - L / 2 + 4, top + 2, L - 8, 2);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - L / 2 + 6, top + H * 0.58, L - 12, 2);
  // the funnel: a brass tube with a flared mouth, its spring inside
  const fw = L * 0.2, fh = L * 0.3, fx = x, fy = top;
  const fg = g.createLinearGradient(fx - fw, 0, fx + fw, 0); fg.addColorStop(0, '#8a6420'); fg.addColorStop(0.45, '#f1d27c'); fg.addColorStop(1, '#9a7226');
  g.fillStyle = fg; g.strokeStyle = 'rgba(60,40,8,0.8)';
  g.beginPath(); g.moveTo(fx - fw * 0.42, fy); g.lineTo(fx - fw * 0.42, fy - fh * 0.55); g.lineTo(fx - fw, fy - fh); g.lineTo(fx + fw, fy - fh); g.lineTo(fx + fw * 0.42, fy - fh * 0.55); g.lineTo(fx + fw * 0.42, fy); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(40,24,4,0.75)'; g.beginPath(); g.ellipse(fx, fy - fh, fw, fw * 0.16, 0, 0, TAU); g.fill();
  // wheels: a tyre, a hub, and a spoke that shows them turning
  for (const sx of [-0.3, 0.3]) {
    const wx = x + sx * L, wy = y - wr;
    g.fillStyle = '#1b1e23'; g.beginPath(); g.arc(wx, wy, wr, 0, TAU); g.fill();
    g.fillStyle = '#c3c8cf'; g.beginPath(); g.arc(wx, wy, wr * 0.5, 0, TAU); g.fill();
    g.strokeStyle = '#4a505a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(wx - Math.cos(roll) * wr * 0.48, wy - Math.sin(roll) * wr * 0.48); g.lineTo(wx + Math.cos(roll) * wr * 0.48, wy + Math.sin(roll) * wr * 0.48); g.stroke();
  }
  g.restore();
  return { x: fx, y: fy - fh, half: fw };
}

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

/* ── the 3D stage ─────────────────────────────────────────────────────────
   The motion handed to the place (js/render/lab.js scene3) as two movers on a bench. Their points are the engine's
   (rule 4), set at the height of the funnel's mouth: y = 0 of the motion is G3.mouth in the room. The place draws them
   itself ('none'), from state3 below, which also carries the staging before the clock: the pull, the run-in. */
const LIKE = new WeakMap();
/** Everything the place needs to draw an instant: where the cart and the ball are, and what the rig is doing. */
function state3(f, t) {
  const waiting = pending(), tt = waiting ? 0 : clamp(t, 0, f.tMax), q = f.ball(tt);
  const flown = !waiting && tt > 0, down = flown && tt >= f.tMax - 1e-9;
  return {
    cx: cartNow(f, tt), bx: waiting ? cartNow(f, tt) : q.x, by: waiting ? 0 : q.y, t: tt, flown, down,
    lit: !waiting && (tt > 0 || rig.phase === 'flying' || rig.phase === 'done'),
    phase: rig.phase, pull: rig.pull, doneAt: rig.phase === 'done' ? rig.at : null,
    caught: f.caught, gap: f.gap, felt: f.a < 0, xb: f.xb, xc: f.xc, T: f.T,
  };
}
function likeOf(f) {
  let k = LIKE.get(f);
  if (k) return k;
  // the camera goes with the movers; while the cart is being pulled back it stays put, so the pull is steady under the pointer
  const seen = (x) => (pending() ? Math.max(x, -RUN) : x);
  const ballAt = (t) => { if (pending()) return { x: seen(cartNow(f, 0)), y: G3.mouth - AIM }; const q = f.ball(clamp(t, 0, f.tMax)); return { x: q.x, y: G3.mouth - AIM + q.y }; };
  const far = Math.max(f.xb, f.xc, 0.5);
  k = {
    kind: 'lab', any3: true, id: 'cart', tMax: f.tMax, title: '', units: ['m'],
    geo: G3, run: RUN, pullMax: PULL, perM: PER_M, state: (t) => state3(f, t),
    bodies: [
      { key: 'ball', name: 'The ball', sprite: 'none', t0: 0, tEnd: f.tMax, pos: ballAt, vel: (t) => f.vel(t), speed: (t) => Math.hypot(f.v, f.up(t)) },
      { key: 'cart', name: 'The cart', sprite: 'none', second: true, t0: 0, tEnd: f.tMax,
        pos: (t) => ({ x: seen(cartNow(f, pending() ? 0 : clamp(t, 0, f.tMax))), y: G3.mouth - AIM }), vel: (t) => ({ x: f.cartV(t), y: 0 }), speed: (t) => Math.abs(f.cartV(t)) },
    ],
    // (the props entry is for the place's own set: it is what makes a new motion a new place)
    scene: { backdrop: 'lab', box: { xLo: -RUN - PULL - 0.3, xHi: far + 0.3, yLo: G3.bench, yHi: G3.mouth + Math.max(f.H * 1.2, 0.3) + 0.1 },
      props: [{ kind: 'cartrig', v: f.v, u: f.u, a: f.a, g: f.g, funnel: f.funnel }] },
  };
  LIKE.set(f, k);
  return k;
}

/** The words, the path and the arrows over the 3D picture: the flat stage's own statements, each where the camera
    sees the point of the motion's plane it belongs to. */
function stage3d(g, w, h, f, t, D, { P, L, HUD, phone, waiting, fired }) {
  g.drawImage(D.canvas, 0, 0, w, h);
  // a little darkening towards the corners, as a lens gives, so the eye settles on the bench
  const vg = g.createRadialGradient(w / 2, h * 0.5, Math.min(w, h) * 0.38, w / 2, h * 0.5, Math.hypot(w, h) * 0.62);
  vg.addColorStop(0, 'rgba(8,10,16,0)'); vg.addColorStop(1, 'rgba(8,10,16,0.3)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
  const at = (x, y) => D.project(x, G3.mouth + y, 0);
  const cx = cartNow(f, t), flown = !waiting && fired && t > 0, down = flown && t >= f.tMax - 1e-9;
  const line = (a, b, color, width, dash) => { if (!a.seen || !b.seen) return; g.save(); g.strokeStyle = color; g.lineWidth = width; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.restore(); };
  const arrow3 = (a, b, dash) => { if (a.seen && b.seen && Math.hypot(b.x - a.x, b.y - a.y) > 8) arrow(g, a.x, a.y, b.x, b.y, { color: P.vel, width: 2.4, head: 9, dash }); };

  // the cart, for the hand: where it is on the screen and how big
  const cm = D.project(cx, G3.rail + 0.09, 0);
  rig.hits.cart = cm.seen ? { x: cm.x, y: cm.y, rx: Math.max(36, 0.2 * cm.s), ry: Math.max(30, 0.14 * cm.s) } : null;

  // the ball's flight through the room, with where the funnel's mouth was under each position at equal times
  if (flown) {
    const pts = [];
    for (let i = 0; i <= 60; i++) { const q = f.ball((i / 60) * t), a = at(q.x, q.y); if (a.seen) pts.push(a); }
    stroke(g, pts, { color: P.disp, width: 2.4 });
    const dtS = f.T / 8;
    for (let i = 1; i * dtS < t - 1e-9; i++) {
      const q = f.ball(i * dtS), qc = f.cartX(i * dtS), a = at(q.x, q.y);
      line(at(qc - f.funnel, 0), at(qc + f.funnel, 0), withAlpha(P.second, 0.85), 2);
      line({ ...a, y: a.y + 6 }, at(q.x, 0), withAlpha(P.ink, 0.3), 1, [2, 5]);
      if (a.seen) { g.fillStyle = withAlpha(P.disp, 0.8); g.beginPath(); g.arc(a.x, a.y, 3.4, 0, TAU); g.fill(); }
    }
  }
  // the ball's velocity, in its two parts (rule 2): across dashed, up or down solid
  if (flown && !down) {
    const q = f.ball(t), b = at(q.x, q.y);
    arrow3(b, at(q.x + f.v * VS3, q.y), [6, 4]);
    arrow3(b, at(q.x, q.y + f.up(t) * VS3), null);
    if (b.seen) {
      // the ball is small at this distance: a ring round it, so the eye finds it
      g.save(); g.strokeStyle = withAlpha(P.disp, 0.9); g.lineWidth = 1.6; g.beginPath(); g.arc(b.x, b.y, Math.max(9, G3.ball * b.s + 5), 0, TAU); g.stroke(); g.restore();
      noteMover(g, b.x, b.y, Math.max(14, G3.ball * b.s + 8), { strong: true });
    }
  }
  // the cart's own, along the track
  if (!down && (flown || rig.phase === 'rollin')) {
    const cv = flown ? f.cartV(t) : f.v, y = G3.rail + 0.04 - G3.mouth, x0 = cx + G3.cartL / 2 + 0.01;
    if (cv > 0) arrow3(at(x0, y), at(x0 + cv * VS3, y), [6, 4]);
  }
  // the landing
  const mouth = at(f.cartX(t), 0);
  if (down && mouth.seen) {
    const age = rig.phase === 'done' ? (now() - rig.at) / 1000 : 0.3;
    if (f.caught) pulse(g, mouth.x, mouth.y, Math.max(age, 0.001), 0.9, P.mark, { radius: 50 });
    const words = f.caught ? 'back in the funnel' : T`${num(Math.abs(f.gap) * 100, 1)} [cm] "${f.gap > 0 ? 'ahead of' : 'behind'} the cart"`;
    L.add(words, mouth.x, mouth.y - 44, { color: P.mark, size: 16, weight: 800, align: 'center', pri: 10 });
    if (!f.caught) {
      const a = at(f.xc, 0.03), b = at(f.xb, 0.03);
      if (a.seen && b.seen) { g.save(); g.strokeStyle = P.mark; g.lineWidth = 2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.moveTo(a.x, a.y - 5); g.lineTo(a.x, a.y + 5); g.moveTo(b.x, b.y - 5); g.lineTo(b.x, b.y + 5); g.stroke(); g.restore(); }
    }
  }
  // what the things are
  const gate = D.project(0, G3.rail + 0.13, 0.09);
  if (gate.seen) L.add('gate', gate.x + 8, gate.y - 12, { color: P.ink, size: 13, weight: 600, pri: 2, maxPush: 20 });
  if (f.a < 0) { const fe = D.project(0.3, G3.rail, 0.06); if (fe.seen) L.add('felt', fe.x, fe.y + 16, { color: P.ink, size: 13, weight: 600, align: 'center', pri: 2, maxPush: 20 }); }
  if (rig.phase === 'armed' || rig.phase === 'pulled') {
    const v = rig.phase === 'pulled' ? speedOf(rig.pull) : f.v, m = at(cx, 0);
    if (m.seen) L.add(rig.phase === 'pulled' ? T`${d2(v)} [m s^-1]` : T`"set to" ${d2(v)} [m s^-1]`, m.x, m.y - 32, { color: P.vel, size: 15, weight: 800, align: 'center', pri: 9 });
  }

  card(g, w, h, f, t, { P, L, HUD, phone, waiting, fired });
  const m = at(cx, 0);
  turn(g, m.seen ? m.x : w / 2, m.seen ? m.y + 6 : h / 2, f, { P, L, HUD, phone });
  for (const r of view3Chips(g, w, h, phone, D)) L.reserve(r);
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'cart') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), L = labels(), E = env(), phone = w < 520, n = E.night;
  const waiting = pending();
  const t = fired && !waiting ? clamp(tRaw, 0, f.tMax) : 0;
  const HUD = hudBoxes(w, phone ? 2 : 3);
  for (const b of HUD) L.reserve(b);

  // ── the place to stand in, where 3D is chosen and has arrived; otherwise the flat stage, exactly as it was
  rig.deep = null;
  if (lab3.view === 'road') {
    // this bench is looked at from close to: the world's camera is set for a field
    if (lab3.camFor !== 'cart') { lab3.camFor = 'cart'; lab3.cam = { yaw: 0, pitch: PITCH3, zoom: ZOOM3 }; lab3.wide = null; }
    if (typeof window !== 'undefined' && window.__cam3d) { const c = window.__cam3d.cam || {}; lab3.cam = { yaw: c.yaw || 0, pitch: PITCH3 + (c.pitch || 0), zoom: ZOOM3 * (c.zoom || 1) }; if ('wide' in window.__cam3d) lab3.wide = window.__cam3d.wide; }
    const down = !waiting && fired && t > 0 && t >= f.tMax - 1e-9;
    const deep = scene3(w, h, likeOf(f), t, { done: down, mark: P.mark });
    if (deep) {
      rig.deep = deep;
      stage3d(g, w, h, f, t, deep, { P, L, HUD, phone, waiting, fired });
      L.draw(g, w, h);
      unview(g);
      return null;
    }
  }

  // ── the frame: the plunger, the run-in, the gate, and as far as the ball or the cart goes
  const far = Math.max(f.xb, f.xc, 0.5);
  const box = { xLo: -RUN - PULL - 0.3, xHi: far + 0.3, yLo: 0, yHi: Math.max(f.H * 1.2 + 0.2, 0.55) };
  const benchH = phone ? 120 : 150;
  const area = { left: phone ? 8 : 24, right: w - (phone ? 8 : 24), top: phone ? 210 : 190, bottom: h - benchH };
  const F = fitSide(box, area, { sky: 1 });
  const { X, k } = F;
  const CL = clamp(k * 0.2, 64, 150);                       // the cart's length
  const mouth = CL * (0.26 + 0.105 * 1.5 + 0.3);            // rail to the funnel's mouth, as cart() builds it
  const railY = F.Y(0) + mouth;                             // y = 0 is the mouth: the ball leaves and lands there
  const Y = (y) => railY - mouth - y * k;
  rig.map = { k };

  // ── the room and the bench
  labWall(g, w, h + 60, h + 60, { window: phone ? null : { x: w * 0.6, y: 110, w: Math.min(170, w * 0.16), h: 110 },
    shelf: phone ? null : { x0: w * 0.26, x1: w * 0.52, y: Math.max(200, (190 + h - 150) / 2 - 40) } });
  const railT = clamp(k * 0.018, 8, 12);
  labBench(g, -30, w + 60, railY + railT + 6, h + 80);
  // the track: an aluminium rail on feet, a lit top edge
  const tx0 = X(box.xLo) + 6, tx1 = X(box.xHi) - 4;
  for (const fx of [tx0 + 30, (tx0 + tx1) / 2, tx1 - 30]) { g.fillStyle = '#3a3e46'; g.fillRect(fx - 9, railY + railT - 1, 18, 7); }
  const rg = g.createLinearGradient(0, railY, 0, railY + railT); rg.addColorStop(0, '#f3f5f8'); rg.addColorStop(0.45, '#b8bec6'); rg.addColorStop(1, '#6e757e');
  g.fillStyle = rg; g.fillRect(tx0, railY, tx1 - tx0, railT);
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(tx0, railY, tx1 - tx0, 1.2);
  for (const ex of [tx0, tx1 - 6]) { g.fillStyle = '#3a3e46'; g.fillRect(ex, railY - 10, 6, railT + 10); }
  // felt on the track after the gate: the cart slows on it
  if (f.a < 0) {
    g.fillStyle = n ? '#3f6a48' : '#4f8a5a'; g.fillRect(X(0), railY - 3, tx1 - 6 - X(0), 4);
    g.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = X(0) + 3; x < tx1 - 8; x += 7) g.fillRect(x, railY - 3, 2, 1.5);
    L.add('felt', X(0) + 34, railY - 16, { color: P.muted, size: 13, weight: 600, align: 'center', pri: 2, maxPush: 20 });
  }
  // a scale under the rail, in tenths of a metre from the gate
  for (let m = Math.ceil(box.xLo * 10) / 10; m <= box.xHi; m += 0.1) {
    const whole = Math.abs(m * 2 - Math.round(m * 2)) < 1e-6;
    g.fillStyle = withAlpha(P.ink, whole ? 0.75 : 0.4); g.fillRect(X(m) - 0.6, railY + railT + 7, 1.2, whole ? 8 : 5);
    if (whole && m > box.xLo + 0.1) L.add(`${num(m, 1, { trim: true })} m`, X(m), railY + railT + 26, { color: P.ink, size: 13, weight: 600, align: 'center', pri: 3, maxPush: 0 });
  }

  // ── the light gate at x = 0: the ball is fired as the cart passes it
  const gx = X(0), gateTop = railY - mouth - CL * 0.16;
  const lit = !waiting && (t > 0 || rig.phase === 'flying' || rig.phase === 'done');
  g.strokeStyle = n ? '#1c1e22' : '#2b2f36'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(gx + CL * 0.02, railY + railT + 5); g.lineTo(gx + CL * 0.02, gateTop); g.lineTo(gx - CL * 0.22, gateTop); g.stroke();
  g.fillStyle = lit ? '#3ad26a' : '#e5484d'; g.beginPath(); g.arc(gx - CL * 0.22, gateTop, 5, 0, TAU); g.fill();
  if (lit) { const lg = g.createRadialGradient(gx - CL * 0.22, gateTop, 0, gx - CL * 0.22, gateTop, 22); lg.addColorStop(0, 'rgba(58,210,106,0.55)'); lg.addColorStop(1, 'rgba(58,210,106,0)'); g.fillStyle = lg; g.beginPath(); g.arc(gx - CL * 0.22, gateTop, 22, 0, TAU); g.fill(); }
  L.add('gate', gx + CL * 0.02 + 10, gateTop - 12, { color: P.muted, size: 13, weight: 600, pri: 2, maxPush: 20 });

  // ── where the cart is: against the plunger, on its way in, or where the engine says
  const cx = rig.phase === 'armed' || rig.phase === 'pulled' ? -RUN - rig.pull : rig.phase === 'rollin' ? rig.x : f.cartX(t);
  const cpx = X(cx);
  // the plunger: a post at the track's end, a spring, a pad on the cart's tail, and its scale of speeds
  const postX = X(-RUN - PULL) - CL * 0.5 - 16, padX = Math.min(cpx, X(-RUN)) - CL * 0.5 - 3, sy = railY - CL * 0.3;
  g.fillStyle = n ? '#2e3036' : '#3c4048'; g.fillRect(postX - 8, sy - 22, 10, railY - sy + 22 + railT);
  g.strokeStyle = n ? '#c9ced6' : '#4a5058'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(postX + 2, sy);
  const coils = 9; for (let i = 1; i <= coils; i++) g.lineTo(postX + 2 + ((padX - postX - 2) * i) / coils, sy + (i === coils ? 0 : i % 2 ? -8 : 8));
  g.stroke();
  g.fillStyle = '#7a808a'; g.fillRect(padX - 3, sy - 13, 6, 26);
  if (rig.phase === 'armed' || rig.phase === 'pulled') {
    // the scale: each mark is a speed
    for (let v = 0.5; v <= PULL * PER_M + 1e-9; v += 0.5) {
      const mx = X(-RUN - v / PER_M) - CL * 0.5 - 3;
      g.fillStyle = withAlpha(P.ink, 0.6); g.fillRect(mx - 0.7, sy + 18, 1.4, 8);
    }
    const v = rig.phase === 'pulled' ? speedOf(rig.pull) : f.v;
    L.add(rig.phase === 'pulled' ? T`${d2(v)} [m s^-1]` : T`"set to" ${d2(v)} [m s^-1]`, cpx, railY - mouth - 46, { color: P.vel, size: 15, weight: 800, align: 'center', pri: 9 });
  }

  // ── the ball's flight through the room, with the cart under each position
  const flown = !waiting && fired && t > 0;
  if (flown) {
    const pts = [];
    for (let i = 0; i <= 60; i++) { const q = f.ball((i / 60) * t); pts.push({ x: X(q.x), y: Y(q.y) }); }
    stroke(g, pts, { color: P.disp, width: 2.4 });
    const dtS = f.T / 8;
    for (let i = 1; i * dtS < t - 1e-9; i++) {
      const q = f.ball(i * dtS), qc = f.cartX(i * dtS);
      steelBall(g, X(q.x), Y(q.y), clamp(k * 0.02, 5, 8) * 0.85, 0.4);
      // where the funnel's mouth was at that moment: a tick under the ball, not the whole cart again
      g.save(); g.strokeStyle = withAlpha(P.second, 0.75); g.lineWidth = 2; g.beginPath(); g.moveTo(X(qc) - CL * 0.2, railY - mouth); g.lineTo(X(qc) + CL * 0.2, railY - mouth); g.stroke(); g.restore();
      g.save(); g.strokeStyle = withAlpha(P.ink, 0.22); g.setLineDash([2, 5]); g.lineWidth = 1; g.beginPath(); g.moveTo(X(q.x), Y(q.y) + 8); g.lineTo(X(q.x), railY - mouth); g.stroke(); g.restore();
    }
  }
  // ── the cart, and the ball in it or above it
  softShadow(g, cpx, railY + railT + 4, CL * 0.5, 4, 0.5);
  const roll = (cx * k) / (CL * 0.105);
  const fm = cart(g, cpx, railY, CL, roll);
  rig.hits.cart = { x: cpx, y: railY - mouth * 0.5 };
  const rb = clamp(k * 0.02, 5, 8);
  const bq = flown ? f.ball(t) : null;
  const bx = flown ? X(bq.x) : fm.x, by = flown ? Y(bq.y) : fm.y - rb * 0.2;
  const down = flown && t >= f.tMax - 1e-9;
  steelBall(g, bx, down && !f.caught ? railY - rb : by, rb);
  if (flown && !down) {
    const vs = clamp(k * 0.09, 20, 60);
    const vy = f.up(t) * vs, vx = f.v * vs;
    if (Math.abs(vx) > 8) arrow(g, bx + rb + 3, by, bx + rb + 3 + vx, by, { color: P.vel, width: 2.4, head: 9, dash: [6, 4] });
    if (Math.abs(vy) > 8) arrow(g, bx, by - Math.sign(vy) * (rb + 3), bx, by - Math.sign(vy) * (rb + 3) - vy, { color: P.vel, width: 2.4, head: 9 });
    noteMover(g, bx, by, 18, { strong: true });
  }
  // the cart's own speed, dashed: across
  if (!down && (flown || rig.phase === 'rollin')) {
    const cv = flown ? f.cartV(t) : f.v, vs = clamp(k * 0.09, 20, 60);
    if (cv * vs > 8) arrow(g, cpx + CL * 0.5 + 4, railY - mouth * 0.42, cpx + CL * 0.5 + 4 + cv * vs, railY - mouth * 0.42, { color: P.vel, width: 2.4, head: 9, dash: [6, 4] });
  }
  // ── the landing
  if (down) {
    const age = rig.phase === 'done' ? (now() - rig.at) / 1000 : 0.3;
    if (f.caught) pulse(g, fm.x, fm.y, Math.max(age, 0.001), 0.9, P.mark, { radius: 50 });
    const words = f.caught ? 'back in the funnel' : T`${num(Math.abs(f.gap) * 100, 1)} [cm] "${f.gap > 0 ? 'ahead of' : 'behind'} the cart"`;
    L.add(words, (bx + fm.x) / 2, fm.y - 34, { color: P.mark, size: 16, weight: 800, align: 'center', pri: 10 });
    if (!f.caught) { g.save(); g.strokeStyle = P.mark; g.lineWidth = 2; g.beginPath(); g.moveTo(fm.x, fm.y - 12); g.lineTo(bx, fm.y - 12); g.moveTo(fm.x, fm.y - 17); g.lineTo(fm.x, fm.y - 7); g.moveTo(bx, fm.y - 17); g.lineTo(bx, fm.y - 7); g.stroke(); g.restore(); }
  }

  card(g, w, h, f, t, { P, L, HUD, phone, waiting, fired });
  turn(g, cpx + CL * 0.2, railY - mouth, f, { P, L, HUD, phone });
  if (ready3()) for (const r of view3Chips(g, w, h, phone, null)) L.reserve(r);

  L.draw(g, w, h);
  unview(g);
  return null;
}

/** As the cart sees it: a card, the cart still and only the ball moving. */
function card(g, w, h, f, t, { P, L, HUD, phone, waiting, fired }) {
  const cw = phone ? 104 : 168, ch = phone ? 96 : 150, cX = w - cw - (phone ? 8 : 16), cY = phone ? h - ch - 8 : HUD[1].h + 14;
  g.save();
  g.fillStyle = withAlpha(cssVar('--surface', '#131210'), 0.86); g.strokeStyle = withAlpha(P.ink, 0.22); g.lineWidth = 1;
  g.beginPath(); g.roundRect(cX, cY, cw, ch, 12); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(cX, cY, cw, ch, 12); g.clip();
  const sc = Math.min((ch - 62) / Math.max(f.H, 0.2), (cw * 0.42) / Math.max(Math.abs(f.gap), 0.12));
  const ox = cX + cw * (f.gap > 0.04 ? 0.34 : f.gap < -0.04 ? 0.66 : 0.5), oy = cY + ch - 30;
  const mini = 44;
  cart(g, ox, oy + mini * (0.26 + 0.105 * 1.5 + 0.3), mini, 0);
  if (!waiting && fired) {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const tt = (i / 40) * t, q = f.ball(tt); pts.push({ x: ox + f.rel(tt) * sc, y: oy - q.y * sc }); }
    if (pts.length > 1) stroke(g, pts, { color: P.disp, width: 2.2 });
    const q = f.ball(t);
    steelBall(g, ox + f.rel(t) * sc, oy - q.y * sc - 3, 4.5);
  } else steelBall(g, ox, oy - 3, 4.5);
  g.restore();
  L.reserve({ x: cX, y: cY, w: cw, h: ch });
  g.save(); g.fillStyle = P.muted; g.font = `600 13px ${cssVar('--font', 'system-ui, sans-serif')}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('as the cart sees it', cX + cw / 2, cY + 15); g.restore();
}

/** The student's turn: the two tracks, and what to do, over the cart (sx, sy: the cart's middle, the funnel's mouth). */
function turn(g, sx, sy, f, { P, L, HUD, phone }) {
  rig.hits.chips = [];
  if (rig.phase === 'armed' || rig.phase === 'done' || rig.phase === 'shown') {
    let x = phone ? 12 : HUD[0].w + 26;
    const cy = phone ? 162 : 118;
    const c1 = chip(g, x, cy, 'Smooth track', f.a === 0); rig.hits.chips.push({ ...c1, id: 'smooth' }); x += c1.w + 8;
    const c2 = chip(g, x, cy, 'Felt on the track', f.a < 0); rig.hits.chips.push({ ...c2, id: 'felt' });
    for (const c of rig.hits.chips) L.reserve(c);
  }
  if (rig.phase === 'armed') {
    const bob = Math.sin(now() / 300) * 3;
    L.add('Pull the cart back and let it go', sx, sy - 98 + bob, { color: P.ink, size: phone ? 14 : 16, weight: 800, pri: 10 });
    L.add(phone ? 'drag it, then let go' : 'drag it, or press Space', sx, sy - 74 + bob, { color: P.muted, size: 13, weight: 600, pri: 9 });
  }
}
