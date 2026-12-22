// bow.js — the stage for Aim above the apple, and the rig the student works:
// an archer in a farmyard, the end wall of a barn eighteen metres off, and an
// apple hung on its corner post.
//
// Side on, at one true scale: the barn's end wall is seen edge on, so the
// apple hangs just proud of it and an arrow that arrives stands out of the
// post. The line the arrow is aimed along is drawn to the wall. Once it has
// gone, its positions at equal times are left in the air, each with the drop
// from the aim line down to it, and the last of those drops is the answer:
// ½gT² between where it was aimed and where it arrived. A lens shows the
// apple close to, where a hit and a near miss are a few pixels apart.
//
// AIMED BY HAND. The archer stands at full draw. Press and hold to take the
// aim, move up or down to raise or lower it, let go to shoot; a press with no
// move shoots straight at the apple, which is what everyone does first. The
// aim is the one number the hand gives the engine (js/core/bow.js), and the
// engine does the rest (rule 4).

import { env, skyscape, grass, softShadow, fitSide, rng } from './scenery.js';
import { archer, archerHand } from './athletes.js';
import { tree, fence, bush } from './figures.js';
import { pulse, dust } from './effects.js';
import { fitCanvas, palette, clamp, labels, arrow, stroke, withAlpha, unview, hudBoxes, noteMover, cssVar } from './util.js';
import { T, num } from '../notation.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const d2 = (x) => num(x, 2);
/** How far up the wall the aim moves for a pixel of the pointer: fine enough to split an apple. */
const PER_PX = 0.015;
/** The aim, as the engine takes it, that points at a height on the wall. */
const aimAt = (f, hWall) => Math.round((Math.atan2(hWall - f.h, f.D) / RAD) * 100) / 100;

/* ── the rig ───────────────────────────────────────────────────────────
   armed    at full draw, pointing where it last was; the student's to aim and let go
   held     the pointer has the aim
   auto     aimed where the values screen said, about to let go by itself
   flying   the arrow is in the air: the clock is running
   done     it has arrived
   shown    an instant being looked at */
export const rig = { phase: 'shown', grab: 0, base: 0, wait: 0, at: 0, byHand: true, moved: false, again: false, shots: 0, hits: { archer: null } };
export const pending = () => rig.phase === 'armed' || rig.phase === 'held' || rig.phase === 'auto';

function loose(ctx) { rig.phase = 'flying'; rig.shots++; ctx.start(); }

export const hand = {
  reset(ctx, why) {
    const f = ctx.solved?.f; if (!f) return false;
    if (why === 'launch' || (why === 'replay' && !rig.byHand)) { rig.byHand = false; rig.phase = 'auto'; rig.wait = 0.8; return true; }
    rig.byHand = true; rig.phase = 'armed'; rig.moved = false;
    if (why === 'card') rig.shots = 0;
    // with no aim given yet, it opens pointing straight at the apple
    if (ctx.values.theta == null) ctx.set({ theta: aimAt(f, f.H) });
    return true;
  },
  pointer(kind, x, y, e, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (kind === 'down') {
      // after a shot, taking hold of the archer takes the aim again (and a press that does not move shoots nothing)
      const b = rig.hits.archer, again = (rig.phase === 'done' || rig.phase === 'shown') && !!b && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
      if (rig.phase !== 'armed' && !again) return false;
      rig.byHand = true; rig.phase = 'held'; rig.again = again; rig.grab = y; rig.base = f.aimH; rig.moved = false;
      return 'ns-resize';
    }
    if (rig.phase !== 'held') return false;
    if (kind === 'move') {
      if (Math.abs(y - rig.grab) > 2) rig.moved = true;
      if (rig.moved) ctx.set({ theta: aimAt(f, clamp(rig.base - (y - rig.grab) * PER_PX, 0.2, f.aimMax)) });
      return 'ns-resize';
    }
    if (kind === 'cancel' || (rig.again && !rig.moved)) { rig.phase = 'armed'; return 'default'; }
    loose(ctx);
    return 'default';
  },
  press(ctx) {
    if (rig.phase === 'armed') { loose(ctx); return true; }
    return rig.phase === 'held' || rig.phase === 'auto';
  },
  step(dt, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (rig.phase === 'auto') { rig.wait -= dt; if (rig.wait <= 0) loose(ctx); return true; }
    if (rig.phase === 'flying') { if (!ctx.playing && ctx.t >= f.tMax - 1e-9) { rig.phase = 'done'; rig.at = now(); } return true; }
    return rig.phase === 'armed' || rig.phase === 'held' || (rig.phase === 'done' && now() - rig.at < 1300);
  },
  look() { if (pending()) rig.phase = 'shown'; },
};

/* ── the pieces ───────────────────────────────────────────────────────── */

/** An arrow, its point at (x, y), lying along `tilt` degrees above the horizontal, len px long. */
function shaft(g, x, y, tilt, len, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(-tilt * RAD);
  g.strokeStyle = '#d8c39a'; g.lineWidth = Math.max(1.6, len * 0.045); g.lineCap = 'butt';
  g.beginPath(); g.moveTo(-len, 0); g.lineTo(-len * 0.08, 0); g.stroke();
  g.strokeStyle = 'rgba(60,40,15,0.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-len, 1.2); g.lineTo(-len * 0.08, 1.2); g.stroke();
  // the point: steel
  g.fillStyle = '#c9ced6'; g.strokeStyle = 'rgba(20,24,30,0.7)'; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(-len * 0.11, -len * 0.035); g.lineTo(-len * 0.11, len * 0.035); g.closePath(); g.fill(); g.stroke();
  // the fletching: two vanes in view, red, and the nock
  g.fillStyle = '#d2452f';
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-len * 0.97, 0); g.lineTo(-len * 1.0, s * len * 0.075); g.lineTo(-len * 0.84, s * len * 0.075); g.lineTo(-len * 0.76, 0); g.closePath(); g.fill(); }
  g.fillStyle = '#f4f1ea'; g.fillRect(-len * 1.02, -1, len * 0.03, 2);
  g.restore();
}

/** The apple, centred on (x, y), radius r px: red over green, a stalk and a leaf, lit from the left. */
function apple(g, x, y, r) {
  const ag = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r * 1.05);
  ag.addColorStop(0, '#ff8a70'); ag.addColorStop(0.45, '#d8322a'); ag.addColorStop(1, '#7c1410');
  g.fillStyle = ag; g.beginPath();
  g.moveTo(x, y - r * 0.82); g.bezierCurveTo(x + r * 1.25, y - r * 1.25, x + r * 1.3, y + r * 0.95, x, y + r * 0.95);
  g.bezierCurveTo(x - r * 1.3, y + r * 0.95, x - r * 1.25, y - r * 1.25, x, y - r * 0.82); g.fill();
  g.strokeStyle = 'rgba(40,6,4,0.6)'; g.lineWidth = Math.max(0.8, r * 0.08); g.stroke();
  g.strokeStyle = '#4a3018'; g.lineWidth = Math.max(1, r * 0.14); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - r * 0.8); g.quadraticCurveTo(x + r * 0.1, y - r * 1.2, x + r * 0.3, y - r * 1.4); g.stroke();
  g.fillStyle = '#5c9a3c'; g.beginPath(); g.ellipse(x + r * 0.62, y - r * 1.18, r * 0.5, r * 0.22, -0.5, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(x - r * 0.42, y - r * 0.3, r * 0.16, r * 0.3, 0.5, 0, TAU); g.fill();
}

/** The barn from the side: its end wall, edge on, is the post at x. Planked wall to the eaves at
    yE, the roof from there to the ridge at yT, out to the canvas's edge at x1. */
function barn(g, x, x1, gy, yE, yT, n) {
  const post = clamp((x1 - x) * 0.08, 7, 11);
  // the roof: slates in courses
  const rg = g.createLinearGradient(0, yT, 0, yE); rg.addColorStop(0, n ? '#3a4150' : '#6d7786'); rg.addColorStop(1, n ? '#262b36' : '#4d5665');
  g.fillStyle = rg; g.fillRect(x - 5, yT, x1 - x + 5, yE - yT);
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1;
  for (let y = yT + 9; y < yE; y += 9) { g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x1, y); g.stroke(); }
  for (let y = yT, row = 0; y < yE; y += 9, row++) for (let sx = x + (row % 2 ? 7 : 0); sx < x1; sx += 14) { g.beginPath(); g.moveTo(sx, y); g.lineTo(sx, Math.min(y + 9, yE)); g.stroke(); }
  g.fillStyle = n ? '#565d6c' : '#8a94a3'; g.fillRect(x - 5, yT - 3, x1 - x + 5, 4);
  // the wall: boards, red oxide, darker toward the ground
  const wg = g.createLinearGradient(0, yE, 0, gy); wg.addColorStop(0, n ? '#5a2a26' : '#b5493e'); wg.addColorStop(1, n ? '#3a1a18' : '#8a342c');
  g.fillStyle = wg; g.fillRect(x, yE, x1 - x, gy - yE);
  g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 1;
  for (let bx = x + post + 10; bx < x1; bx += 11) { g.beginPath(); g.moveTo(bx, yE); g.lineTo(bx, gy); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, yE, x1 - x, 5);
  // a hayloft hatch under the eaves, white-framed
  const hw = Math.min(44, (x1 - x) * 0.34), hx = x + post + (x1 - x - post) * 0.5 - hw / 2, hy = yE + 26;
  if (x1 - x > 90) {
    g.fillStyle = n ? '#241412' : '#5a211c'; g.fillRect(hx, hy, hw, hw * 0.9);
    g.strokeStyle = n ? '#b9b2a4' : '#f1ece0'; g.lineWidth = 2.5; g.strokeRect(hx, hy, hw, hw * 0.9);
    g.lineWidth = 1.6; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + hw, hy + hw * 0.9); g.moveTo(hx + hw, hy); g.lineTo(hx, hy + hw * 0.9); g.stroke();
  }
  // a stone footing
  g.fillStyle = n ? '#4a4a50' : '#9c9a94'; g.fillRect(x, gy - 9, x1 - x, 9);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; for (let sx = x + 16; sx < x1; sx += 22) { g.beginPath(); g.moveTo(sx, gy - 9); g.lineTo(sx, gy); g.stroke(); }
  // the corner post: the end wall, edge on. Pale oak, lit down its near face
  const pg = g.createLinearGradient(x, 0, x + post, 0); pg.addColorStop(0, n ? '#b3a180' : '#f0e2c0'); pg.addColorStop(1, n ? '#7d6f55' : '#c4b08a');
  g.fillStyle = pg; g.fillRect(x, yT, post, gy - yT);
  g.strokeStyle = 'rgba(40,28,10,0.5)'; g.lineWidth = 1; g.strokeRect(x + 0.5, yT, post, gy - yT);
  return post;
}

/** Hay bales stacked by the barn: w px each. */
function bales(g, x, gy, w, n) {
  const hh = w * 0.5;
  for (const [dx, dy] of [[0, 0], [w * 1.04, 0], [w * 0.52, -hh]]) {
    const bg = g.createLinearGradient(0, gy + dy - hh, 0, gy + dy); bg.addColorStop(0, n ? '#9a8444' : '#e9cf78'); bg.addColorStop(1, n ? '#6e5c2c' : '#c2a550');
    g.fillStyle = bg; g.beginPath(); g.roundRect(x + dx, gy + dy - hh, w, hh, 3); g.fill();
    g.strokeStyle = 'rgba(60,44,10,0.45)'; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.moveTo(x + dx + w * 0.3, gy + dy - hh); g.lineTo(x + dx + w * 0.3, gy + dy); g.moveTo(x + dx + w * 0.7, gy + dy - hh); g.lineTo(x + dx + w * 0.7, gy + dy); g.stroke();
  }
}

/** A brass-rimmed lens at (cx, cy), radius R: draws `inside` clipped to the glass. */
function lens(g, cx, cy, R, inside) {
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip(); inside(); g.restore();
  const rim = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); rim.addColorStop(0, '#f1d27c'); rim.addColorStop(0.5, '#9a7226'); rim.addColorStop(1, '#e3c066');
  g.strokeStyle = rim; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, R + 2.5, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R - 6, Math.PI * 1.1, Math.PI * 1.45); g.stroke();
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'bow') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), L = labels(), E = env(), phone = w < 520, n = E.night;
  const waiting = pending();
  const t = fired && !waiting ? clamp(tRaw, 0, f.tMax) : 0;
  const HUD = hudBoxes(w, phone ? 2 : 3);
  for (const b of HUD) L.reserve(b);

  // ── the frame: the archer, the yard, the barn's end wall and enough of the barn to know it
  // (at a low speed the aim that hits passes over the barn's roof: the picture is as tall as that needs)
  const box = { xLo: phone ? -2.1 : -1.8, xHi: f.D + (phone ? 1.6 : 3.4), yLo: 0, yHi: Math.max(f.top + 0.5, f.aimMax + 0.7, f.aimH + 0.6) };
  const band = phone ? 76 : 96;
  const area = { left: phone ? 6 : 24, right: w, top: phone ? 150 : 104, bottom: h - band };
  const F = fitSide(box, area, { sky: phone ? 0.6 : 0.85 });
  const { X, Y, k } = F, gy = Y(0);
  const wx = X(f.D);

  // ── the yard: sky, a far line of trees, a fence, grass
  skyscape(g, 0, 0, w, gy, { far: 'trees', clouds: phone ? 2 : 4, seed: 19, sun: !phone });
  const fh = clamp(k * 1.1, 22, 44);
  tree(g, X(-0.2) - clamp(k * 2.2, 46, 120), gy, clamp(k * 6.5, 120, 290), { seed: 4 });
  if (!phone) tree(g, X(f.D * 0.56), gy, clamp(k * 4.2, 90, 190), { seed: 9 });
  fence(g, 0, wx, gy, fh, { gap: clamp(k * 1.6, 34, 70) });
  grass(g, 0, w, gy, h, { seed: 5 });
  // a worn strip from the archer to the barn, and the yard's dirt by the door
  const wr = rng(31);
  g.fillStyle = withAlpha(E.earth, n ? 0.32 : 0.16);
  for (let i = 0; i < 14; i++) { const dx = X(0) + wr() * (wx - X(0)), dy = gy + 10 + wr() * (band - 26); g.beginPath(); g.ellipse(dx, dy, 26 + wr() * 60, 3 + wr() * 4, 0, 0, TAU); g.fill(); }
  bush(g, X(f.D * 0.3), gy + 2, clamp(k * 0.5, 9, 18), { seed: 6 });

  // ── the barn, its end wall edge on at D
  const post = barn(g, wx, w + 4, gy, Y(f.top * 0.66), Y(f.top), n);
  if (!phone) bales(g, wx + post + 12, gy + 14, clamp(k * 1.0, 34, 54), n);
  // a height scale up the post, in metres, to judge the aim by
  for (let m = 1; m < f.top - 0.2; m++) {
    g.fillStyle = withAlpha('#1a1208', 0.75); g.fillRect(wx, Y(m) - 0.8, post * 0.7, 1.6);
    if (!phone || m % 2 === 0) L.add(T`${num(m, 0)} [m]`, wx + post + 6, Y(m), { color: P.ink, size: 13, weight: 600, pri: 2, maxPush: 0 });
  }
  // above the roof, the wall's own line carried on up: where an aim over the barn is read
  if (f.aimH > f.top) { g.save(); g.strokeStyle = withAlpha(P.ink, 0.4); g.setLineDash([2, 5]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(wx, Y(f.top) - 4); g.lineTo(wx, Y(f.aimH) - 14); g.stroke(); g.restore(); }

  // ── the ground's scale, from the archer
  const stepM = [2, 3, 6, 9].find((s) => s * k >= 62) || 18;
  for (let xm = stepM; xm < f.D - 0.01; xm += stepM) {
    g.fillStyle = withAlpha(P.ink, 0.55); g.fillRect(X(xm) - 0.6, gy + 4, 1.2, 9);
    L.add(T`${num(xm, 0)} [m]`, X(xm), gy + 26, { color: P.muted, size: 13, weight: 600, align: 'center', pri: 2, maxPush: 0 });
  }
  L.add(T`${num(f.D, 1, { trim: true })} [m]`, wx - 4, gy + 26, { color: P.ink, size: 13, weight: 700, align: 'right', pri: 3, maxPush: 0 });

  // ── the aim line: from the bow to where it meets the wall
  const sx = X(0), sy = Y(f.h), ay = Y(f.aimH);
  const flown = fired && !waiting && t > 0, down = flown && t >= f.tMax - 1e-9;
  g.save(); g.strokeStyle = withAlpha(P.ink, waiting ? 0.7 : 0.42); g.setLineDash([7, 6]); g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(sx, sy); g.lineTo(wx, ay); g.stroke(); g.restore();
  g.fillStyle = withAlpha(P.ink, 0.9); g.beginPath(); g.moveTo(wx - 1, ay); g.lineTo(wx - 11, ay - 6); g.lineTo(wx - 11, ay + 6); g.closePath(); g.fill();
  const aimWords = Math.abs(f.aimOff) < 0.005 ? 'aimed straight at the apple' : T`"aimed" ${d2(Math.abs(f.aimOff))} [m] "${f.aimOff > 0 ? 'above' : 'below'} the apple"`;
  if (!down) L.add(phone && !waiting ? 'aimed here' : aimWords, wx - 16, ay - 16, { color: P.ink, size: waiting ? 15 : 13, weight: waiting ? 800 : 700, align: 'right', pri: 9 });

  // ── the apple on its peg, just proud of the post
  const ar = clamp(f.r * k, phone ? 3.2 : 4.5, 9), apx = wx - ar - 2, apy = Y(f.H);
  g.strokeStyle = '#3a2a16'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(wx + 2, apy - ar * 1.5); g.lineTo(apx, apy - ar * 1.5); g.stroke();
  apple(g, apx, apy, ar);
  if (waiting || !flown) L.add('the apple', wx - ar * 2 - 10, apy + 2, { color: P.ink, size: 13, weight: 700, align: 'right', pri: 6, maxPush: 26 });

  // ── the arrow's flight: its path, and at equal times the drop from the aim line to it
  const aLen = clamp(k * 0.75, phone ? 20 : 26, 46);
  if (flown) {
    const pts = [];
    for (let i = 0; i <= 60; i++) { const q = f.pos((i / 60) * t); pts.push({ x: X(q.x), y: Y(q.y) }); }
    stroke(g, pts, { color: P.disp, width: 2.4 });
    const dtS = f.T / (phone ? 4 : 6);
    for (let i = 1; i * dtS < t - 1e-9; i++) {
      const q = f.pos(i * dtS), a = f.aimed(i * dtS);
      g.save(); g.strokeStyle = P.disp; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(q.x), Y(q.y)); g.stroke();
      g.fillStyle = withAlpha(P.ink, 0.6); g.beginPath(); g.arc(X(a.x), Y(a.y), 2.2, 0, TAU); g.fill(); g.restore();
      shaft(g, X(q.x), Y(q.y), f.tilt(i * dtS), aLen * 0.85, 0.62);
    }
  }

  // ── the archer: the bow hand at the height the arrow leaves from
  const Hpx = Math.max(k * 1.75, phone ? 46 : 60);
  const rest = archerHand(Hpx, f.sight), hold = archerHand(Hpx, f.theta);
  const fx = sx - rest.x, fy = sy + rest.y;
  softShadow(g, fx, Math.max(fy, gy) + 2, Hpx * 0.3, 4, 0.5);
  archer(g, fx, fy, Hpx, P, { pose: flown || rig.phase === 'flying' ? 1 : 0, aim: f.theta });
  rig.hits.archer = { x0: Math.min(fx - Hpx * 0.5, fx - 44), x1: Math.max(fx + Hpx * 0.75, fx + 56), y0: fy - Math.max(Hpx * 1.15, 96), y1: fy + 14 };
  if (!flown) shaft(g, fx + hold.x + Math.cos(f.theta * RAD) * aLen * 0.12, fy - hold.y - Math.sin(f.theta * RAD) * aLen * 0.12, f.theta, aLen);

  // ── the arrow itself
  if (flown) {
    const q = f.pos(t), qx = X(q.x), qy = Y(q.y), tilt = f.tilt(t);
    if (down) {
      // in the post, in the apple, or in the grass
      shaft(g, f.short ? qx : wx + 4, f.short ? gy + 4 : qy, tilt, aLen);
      const age = rig.phase === 'done' ? (now() - rig.at) / 1000 : 0.4;
      if (f.short) dust(g, qx, gy + 3, Math.max(age, 0.001), 0.9, { color: n ? '#8a8f6a' : '#c9d2a8', size: 1, n: 10 });
      else if (f.hit) pulse(g, apx, apy, Math.max(age, 0.001), 1.0, P.mark, { radius: 54 });
    } else {
      shaft(g, qx, qy, tilt, aLen);
      // its velocity in its two parts: across dashed, up or down solid (rule 2)
      const vs = clamp(54 / f.vx, 0.4, 6), vx = f.vx * vs, vy = f.up(t) * vs;
      arrow(g, qx + 6, qy, qx + 6 + vx, qy, { color: P.vel, width: 2.4, head: 9, dash: [6, 4] });
      if (Math.abs(vy) > 7) arrow(g, qx, qy - Math.sign(vy) * 6, qx, qy - Math.sign(vy) * 6 - vy, { color: P.vel, width: 2.4, head: 8 });
      // how far below its aim it is now
      const a = f.aimed(t);
      g.save(); g.strokeStyle = P.disp; g.lineWidth = 2.2; g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.lineTo(qx, qy); g.stroke(); g.restore();
      if (f.fallen(t) * k > 16) L.add(T`${d2(f.fallen(t))} [m] "below its aim"`, qx - 10, (Y(a.y) + qy) / 2, { color: P.disp, size: 13, weight: 700, align: 'right', pri: 7, maxPush: 30 });
      noteMover(g, qx, qy, 18, { strong: true });
    }
  }

  // ── the arrival: the fall, bracketed on the wall between the aim and the arrow
  const hitWords = f.centre ? 'through the middle of the apple' : T`"through the apple," ${num(f.missCm ?? 0, 0)} [cm] "${f.miss > 0 ? 'above' : 'below'} its middle"`;
  if (down) {
    if (!f.short) {
      const by = Y(f.y), bx = wx - (phone ? 22 : 34);
      if (Math.abs(by - ay) > 10) {
        g.save(); g.strokeStyle = P.disp; g.lineWidth = 2.4; g.beginPath(); g.moveTo(bx, ay); g.lineTo(bx, by); g.moveTo(bx - 6, ay); g.lineTo(bx + 6, ay); g.moveTo(bx - 6, by); g.lineTo(bx + 6, by); g.stroke(); g.restore();
        L.add(T`1/2 gT^2 = ${d2(f.drop)} [m]`, bx - 10, (ay + by) / 2, { color: P.disp, size: 15, weight: 800, align: 'right', pri: 9, maxPush: 40 });
      }
      // a hit is said under the lens, where it can be seen; a miss beside where the arrow stands
      if (!f.hit) L.add(T`${d2(Math.abs(f.miss))} [m] "${f.miss < 0 ? 'under' : 'over'} the apple"`, wx - ar * 2 - 14, f.miss < 0 ? Math.min(by + 22, gy - 12) : by - 20, { color: P.mark, size: 16, weight: 800, align: 'right', pri: 10 });
      else if (phone) L.add(hitWords, wx - ar * 2 - 14, apy + 26, { color: P.mark, size: 15, weight: 800, align: 'right', pri: 10 });
    } else {
      L.add(T`${d2(f.shortBy)} [m] "short of the barn"`, X(f.reach), gy - 30, { color: P.mark, size: 16, weight: 800, align: 'center', pri: 10 });
    }
  }

  // ── the lens: the apple close to. Over the barn's roof on a laptop, in the grass on a phone:
  //    clear of the aim line wherever it points
  {
    const R = phone ? 32 : 50, lx = phone ? wx - R - 12 : Math.min(w - R - 20, wx + 92), ly = phone ? gy + R + 44 : Math.max(88 + R + 18, Y(f.top) - R - 30), kl = R / 0.24;
    const from = phone ? { x: lx + R * 0.5, y: ly - R * 0.86 } : { x: lx - R * 0.8, y: ly + R * 0.6 };
    g.save(); g.strokeStyle = withAlpha(P.ink, 0.45); g.lineWidth = 1.2; g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(apx, apy + (phone ? ar : -ar)); g.stroke(); g.restore();
    lens(g, lx, ly, R, () => {
      g.fillStyle = n ? '#18222e' : '#cfe0ee'; g.fillRect(lx - R, ly - R, R * 2, R * 2);
      const px = lx + R * 0.42;
      g.fillStyle = n ? '#a8977a' : '#ead9b4'; g.fillRect(px, ly - R, R, R * 2);
      g.strokeStyle = 'rgba(60,40,15,0.35)'; g.lineWidth = 1; for (const gx of [8, 17, 24]) { g.beginPath(); g.moveTo(px + gx, ly - R); g.lineTo(px + gx + 2, ly + R); g.stroke(); }
      const r2 = f.r * kl, cx = px - r2 - 3;
      g.strokeStyle = '#3a2a16'; g.lineWidth = 3; g.beginPath(); g.moveTo(px + 3, ly - r2 * 1.5); g.lineTo(cx, ly - r2 * 1.5); g.stroke();
      apple(g, cx, ly, r2);
      if (down && !f.short && Math.abs(f.miss) < 0.3) shaft(g, px + 6, ly - f.miss * kl, f.tilt(f.T), 0.75 * kl);
    });
    L.reserve({ x: lx - R - 4, y: ly - R - 4, w: R * 2 + 8, h: R * 2 + 8 });
    if (down && f.hit && !phone) L.add(hitWords, w - 14, ly + R + 20, { color: P.mark, size: 15, weight: 800, align: 'right', pri: 10 });
  }

  // ── the student's turn
  if (rig.phase === 'armed' || rig.phase === 'held') {
    const cx = phone ? w / 2 : X(f.D * 0.46), yy = phone ? Math.max(164, Y(f.top) - 76) : 134;
    L.add(rig.phase === 'held' ? 'Let go to shoot' : rig.shots ? 'Aim again, and let go' : 'Aim at the apple and let go', cx, yy, { color: P.ink, size: phone ? 15 : 17, weight: 800, align: 'center', pri: 10 });
    L.add(rig.phase === 'held' ? 'move up or down to change the aim' : phone ? 'hold, slide up or down, let go' : 'press and hold, move up or down to aim, let go', cx, yy + 26, { color: P.muted, size: 13, weight: 600, align: 'center', pri: 9 });
  } else if (rig.phase === 'done' && now() - rig.at > 900 && !f.hit) {
    // how to go again, said where the hand goes
    L.add('hold the archer to aim again', Math.max(fx + 6, 12), fy - Math.max(Hpx * 1.15, 96) - 12, { color: P.ink, size: 13, weight: 700, pri: 7 });
  } else if (rig.phase === 'auto') {
    L.add('Aimed where the values say', phone ? w / 2 : X(f.D * 0.46), phone ? Math.max(164, Y(f.top) - 76) : 134, { color: P.ink, size: 15, weight: 700, align: 'center', pri: 10 });
  }

  L.draw(g, w, h);
  unview(g);
  return null;
}
