// airdrop.js — the stage for the supply drop, and the rig the student works:
// a ski plane crossing a snowfield towards a research camp, and the moment
// they let its crate go.
//
// Side on, at one scale both ways (the aircraft and the crate are drawn at a
// size you can see). The camp and its marked drop zone are at the target; the
// ground carries a scale in metres back from it, so the lead can be judged.
// Once the crate is away, its positions at equal times are left on the sky —
// evenly spaced across, further and further apart down — and a plumb line
// from the aircraft shows it is still directly underneath.
//
// LET GO BY HAND. The aircraft's run-in is staging, in front of the clock:
// it flies in at its own speed and comes round again until the student
// presses. That press gives one number, how far before the target it was, and
// the engine (js/core/airdrop.js) does the rest (rule 4).

import { env, skyscape, rng, softShadow, fitSide } from './scenery.js';
import { pine } from './rough.js';
import { dust, pulse, ageOf } from './effects.js';
import { fitCanvas, palette, clamp, labels, arrow, stroke, withAlpha, unview, hudBoxes, noteMover } from './util.js';
import { T, num } from '../notation.js';

const TAU = Math.PI * 2;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const m1 = (x) => num(x, 1, { trim: true });

/* ── the rig ───────────────────────────────────────────────────────────
   approach  flying in, the student's to let go (and round again if they do not)
   auto      flying in to let go where the values screen said
   falling   let go: the clock is running
   done      landed
   shown     an instant being looked at */
export const rig = { phase: 'shown', x: 0, pause: 0, pass: 0, byHand: true, at: 0 };
export const pending = () => rig.phase === 'approach' || rig.phase === 'auto';
const startX = (f, d) => Math.min(-1.8 * f.carry, d == null ? 0 : -d - 0.7 * f.carry);

function release(ctx) {
  const d = Math.round(-rig.x * 10) / 10;
  rig.phase = 'falling';
  if (ctx.set({ d })) ctx.start();
}

export const hand = {
  reset(ctx, why) {
    const f = ctx.solved?.f; if (!f) return false;
    const typed = ctx.values.d != null;
    if ((why === 'launch' && typed) || (why === 'replay' && !rig.byHand)) {
      rig.byHand = false; rig.phase = 'auto'; rig.pause = 0.4; rig.x = startX(f, ctx.values.d); rig.d = ctx.values.d;
      return true;
    }
    rig.byHand = true; rig.pass = 0;
    if (typed) ctx.set({ d: undefined });
    rig.phase = 'approach'; rig.pause = 0.9; rig.x = startX(ctx.solved.f);
    return true;
  },
  pointer(kind, x, y, e, ctx) {
    if (rig.phase === 'approach' && kind === 'down') { release(ctx); return 'default'; }
    return false;
  },
  press(ctx) {
    if (rig.phase === 'approach') { release(ctx); return true; }
    return rig.phase === 'auto';
  },
  step(dt, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (rig.phase === 'approach' || rig.phase === 'auto') {
      if (rig.pause > 0) { rig.pause -= dt; return true; }
      rig.x += f.v * ctx.rate * dt;
      if (rig.phase === 'auto') { if (rig.x >= -rig.d) { rig.x = -rig.d; rig.phase = 'falling'; ctx.start(); } }
      else if (rig.x > 0.15 * f.carry) { rig.x = startX(f); rig.pass++; rig.pause = 0.5; }   // round again
      return true;
    }
    if (rig.phase === 'falling') { if (!ctx.playing && ctx.t >= f.tMax - 1e-9) { rig.phase = 'done'; rig.at = now(); } return true; }
    return rig.phase === 'done' && now() - rig.at < 1200;
  },
  look() { if (pending()) rig.phase = 'shown'; },
};

/* ── the scenery ──────────────────────────────────────────────────────── */

/** A range of peaks along the horizon, their tops under snow. */
function range(g, x0, x1, base, height, seed, rock, snow) {
  const r = rng(seed), pts = [];
  for (let x = x0 - 40; x < x1 + 80;) { const w = 70 + r() * 110, hh = height * (0.45 + r() * 0.55); pts.push({ x: x + w / 2, y: base - hh, w }); x += w * (0.55 + r() * 0.25); }
  g.fillStyle = rock; g.beginPath(); g.moveTo(x0 - 60, base);
  for (const p of pts) { g.lineTo(p.x - p.w / 2, base - (base - p.y) * 0.18); g.lineTo(p.x, p.y); g.lineTo(p.x + p.w / 2, base - (base - p.y) * 0.22); }
  g.lineTo(x1 + 80, base); g.closePath(); g.fill();
  g.fillStyle = snow;
  for (const p of pts) {
    const hh = base - p.y, c = hh * 0.34;
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.w * 0.2, p.y + c); g.lineTo(p.x - p.w * 0.08, p.y + c * 0.78); g.lineTo(p.x + p.w * 0.02, p.y + c * 1.1);
    g.lineTo(p.x + p.w * 0.1, p.y + c * 0.8); g.lineTo(p.x + p.w * 0.21, p.y + c); g.closePath(); g.fill();
  }
}

/** A dome tent on the snow at (x, Y), w px wide. */
function tent(g, x, Y, w, col, dark) {
  const hh = w * 0.62;
  softShadow(g, x + w * 0.1, Y + 1, w * 0.62, 4, 0.5);
  const tg = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); tg.addColorStop(0, col); tg.addColorStop(1, dark);
  g.fillStyle = tg; g.beginPath(); g.moveTo(x - w / 2, Y); g.quadraticCurveTo(x - w * 0.42, Y - hh, x, Y - hh); g.quadraticCurveTo(x + w * 0.42, Y - hh, x + w / 2, Y); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = 'rgba(0,0,0,0.42)'; g.beginPath(); g.moveTo(x - w * 0.1, Y); g.quadraticCurveTo(x - w * 0.08, Y - hh * 0.6, x + w * 0.02, Y - hh * 0.62); g.quadraticCurveTo(x + w * 0.12, Y - hh * 0.6, x + w * 0.14, Y); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(x - w * 0.3, Y - hh * 0.72); g.quadraticCurveTo(x, Y - hh * 1.04, x + w * 0.3, Y - hh * 0.72); g.stroke();
}

/** The supply plane, belly at (x, y), L px long, heading right. `spin` turns the propeller; `open` its hatch. */
export function skiPlane(g, x, y, L, spin, open) {
  const E = env();
  g.save(); g.translate(x, y - L * 0.02);
  const body = E.night ? '#d9dee6' : '#f6f7f9', line = 'rgba(30,38,50,0.65)', red = '#d2452f';
  // tail
  g.fillStyle = red; g.beginPath(); g.moveTo(-L * 0.47, -L * 0.1); g.lineTo(-L * 0.56, -L * 0.3); g.lineTo(-L * 0.44, -L * 0.3); g.lineTo(-L * 0.3, -L * 0.13); g.closePath(); g.fill();
  g.fillStyle = body; g.beginPath(); g.roundRect(-L * 0.6, -L * 0.115, L * 0.2, L * 0.03, L * 0.015); g.fill();
  // fuselage
  const bg = g.createLinearGradient(0, -L * 0.17, 0, 0); bg.addColorStop(0, body); bg.addColorStop(1, E.night ? '#9aa3b0' : '#c5ccd6');
  g.fillStyle = bg; g.strokeStyle = line; g.lineWidth = 1;
  g.beginPath(); g.moveTo(-L * 0.52, -L * 0.1); g.quadraticCurveTo(-L * 0.2, -L * 0.2, L * 0.16, -L * 0.18); g.quadraticCurveTo(L * 0.4, -L * 0.17, L * 0.45, -L * 0.09);
  g.quadraticCurveTo(L * 0.44, -L * 0.01, L * 0.3, 0); g.lineTo(-L * 0.24, 0); g.quadraticCurveTo(-L * 0.42, -L * 0.03, -L * 0.52, -L * 0.1); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = red; g.beginPath(); g.moveTo(-L * 0.46, -L * 0.085); g.lineTo(L * 0.42, -L * 0.085); g.lineTo(L * 0.44, -L * 0.06); g.lineTo(-L * 0.4, -L * 0.06); g.closePath(); g.fill();
  // windows
  g.fillStyle = E.night ? '#f6d9a0' : '#5c7895';
  g.beginPath(); g.moveTo(L * 0.2, -L * 0.165); g.lineTo(L * 0.31, -L * 0.155); g.lineTo(L * 0.35, -L * 0.105); g.lineTo(L * 0.2, -L * 0.105); g.closePath(); g.fill();
  for (const wx of [0.02, 0.11]) { g.beginPath(); g.roundRect(L * wx, -L * 0.16, L * 0.07, L * 0.05, 2); g.fill(); }
  // the wing, high, on its strut
  g.strokeStyle = line; g.lineWidth = 1.6; g.beginPath(); g.moveTo(L * 0.2, -L * 0.03); g.lineTo(L * 0.1, -L * 0.2); g.stroke();
  g.fillStyle = body; g.beginPath(); g.roundRect(-L * 0.06, -L * 0.225, L * 0.36, L * 0.045, L * 0.02); g.fill(); g.stroke();
  g.fillStyle = red; g.fillRect(-L * 0.04, -L * 0.2, L * 0.32, L * 0.012);
  // skis on their legs
  g.strokeStyle = line; g.lineWidth = 2;
  for (const sx of [0.26, -0.02]) { g.beginPath(); g.moveTo(L * sx, -L * 0.01); g.lineTo(L * (sx + 0.02), L * 0.075); g.stroke(); }
  g.strokeStyle = E.night ? '#aab3c0' : '#48525e'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(L * -0.1, L * 0.08); g.lineTo(L * 0.36, L * 0.08); g.quadraticCurveTo(L * 0.4, L * 0.078, L * 0.42, L * 0.055); g.stroke();
  // the hatch, open once the crate has gone
  if (open) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(-L * 0.06, -L * 0.012, L * 0.1, L * 0.014); g.strokeStyle = line; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-L * 0.06, 0); g.lineTo(-L * 0.1, L * 0.05); g.stroke(); }
  // the propeller, a blur
  g.fillStyle = '#3a424d'; g.beginPath(); g.ellipse(L * 0.455, -L * 0.09, L * 0.012, L * 0.03, 0, 0, TAU); g.fill();
  const sw = Math.abs(Math.sin(spin)) * 0.6 + 0.4;
  g.fillStyle = withAlpha(E.night ? '#e8edf4' : '#48525e', 0.28); g.beginPath(); g.ellipse(L * 0.47, -L * 0.09, L * 0.012, L * 0.13, 0, 0, TAU); g.fill();
  g.strokeStyle = withAlpha(E.night ? '#e8edf4' : '#2c333c', 0.75); g.lineWidth = 2; g.beginPath(); g.moveTo(L * 0.47, -L * 0.09 - L * 0.13 * sw); g.lineTo(L * 0.47, -L * 0.09 + L * 0.13 * sw); g.stroke();
  g.restore();
}

/** The crate: timber, strapped, centred on (x, y), s px across, turned a little as it falls. */
function crate(g, x, y, s, tilt = 0) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  const cg = g.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2); cg.addColorStop(0, '#d2a565'); cg.addColorStop(1, '#9a6e37');
  g.fillStyle = cg; g.fillRect(-s / 2, -s / 2, s, s);
  g.strokeStyle = '#5e4320'; g.lineWidth = 1.2; g.strokeRect(-s / 2, -s / 2, s, s);
  g.beginPath(); g.moveTo(-s / 2, -s / 2); g.lineTo(s / 2, s / 2); g.moveTo(s / 2, -s / 2); g.lineTo(-s / 2, s / 2); g.stroke();
  g.fillStyle = '#e5484d'; g.fillRect(-s * 0.12, -s / 2, s * 0.24, s);
  g.restore();
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'airdrop') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), L = labels(), E = env(), phone = w < 520, n = E.night;
  const flying = pending();
  const t = fired && !flying ? clamp(tRaw, 0, f.tMax) : 0;
  const HUD = hudBoxes(w, phone ? 2 : 3);
  for (const b of HUD) L.reserve(b);

  // ── the frame: the run-in, the target, and as far beyond as a late release lands
  const c = f.carry;
  // (a phone has no width to spare: a shorter run-in, and no further beyond than a late release lands)
  const box = { xLo: Math.min(phone ? -1.86 * c : -1.92 * c, -f.rel - 0.12 * c), xHi: Math.max(phone ? 0.7 * c : 1.27 * c, f.landX + 0.12 * c), yLo: 0, yHi: f.h * 1.3 };
  const band = phone ? 64 : 78;
  const area = { left: phone ? 10 : 30, right: w - (phone ? 10 : 30), top: phone ? 150 : 104, bottom: h - band };
  const F = fitSide(box, area, { sky: 0.74 });
  const { X, Y, k } = F, gy = Y(0);

  // ── the sky, the range, the snowfield
  skyscape(g, 0, 0, w, gy, { far: 'none', clouds: phone ? 2 : 4, seed: 11, sun: false });
  // (kept below the aircraft's level, so its run is against clear sky)
  const peak = Math.min(170, (gy - Y(f.h)) * 0.72);
  range(g, 0, w, gy, peak, 5, n ? '#3b4257' : '#8fa6bf', n ? '#8b93a8' : '#f4f8fb');
  range(g, 0, w, gy, peak * 0.58, 9, n ? '#2c3244' : '#6f88a3', n ? '#767f96' : '#e6eef5');
  const sg = g.createLinearGradient(0, gy, 0, h); sg.addColorStop(0, n ? '#5b6680' : '#f6fafc'); sg.addColorStop(1, n ? '#3a4258' : '#d5e1ec');
  g.fillStyle = sg; g.fillRect(0, gy, w, h - gy);
  // drifts, and the wind's long lines across the snow
  const r = rng(23);
  g.fillStyle = n ? 'rgba(20,26,40,0.22)' : 'rgba(120,150,180,0.16)';
  for (let i = 0; i < 9; i++) { const dx = r() * w, dy = gy + 14 + r() * (h - gy - 20); g.beginPath(); g.ellipse(dx, dy, 60 + r() * 120, 4 + r() * 5, 0, 0, TAU); g.fill(); }
  g.fillStyle = n ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.9)'; g.fillRect(0, gy, w, 2);
  for (const [fx, s] of [[0.06, 0.9], [0.13, 0.6], [0.93, 0.8]]) pine(g, w * fx, gy + 2, clamp(k * 14, 26, 52) * s);
  // the camp's ski tracks running out across the snow towards us, and the wind's ridges
  g.strokeStyle = n ? 'rgba(15,20,34,0.35)' : 'rgba(110,140,175,0.42)'; g.lineWidth = 1.4;
  for (const off of [0, 9]) { g.beginPath(); g.moveTo(X(0) + 70 + off, gy + 10); g.bezierCurveTo(X(0) + 20 + off, gy + (h - gy) * 0.4, X(0) - 120 + off * 2, gy + (h - gy) * 0.6, X(0) - 260 + off * 3, h + 6); g.stroke(); }
  g.strokeStyle = n ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.95)'; g.lineWidth = 2;
  for (let i = 0; i < 7; i++) { const sx = r() * w, sy = gy + 26 + r() * (h - gy - 34), sl = 40 + r() * 90; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + sl * 0.5, sy - 5, sx + sl, sy + 1); g.stroke(); }

  // ── the camp, and the drop zone marked on the snow
  const tx = X(0), zr = Math.max(f.zone * k, 16);
  g.save(); g.translate(tx, gy + 9); g.scale(1, 0.26);
  g.strokeStyle = P.mark; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, zr, 0, TAU); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.moveTo(-zr * 0.5, 0); g.lineTo(zr * 0.5, 0); g.moveTo(0, -zr * 0.5 / 0.26 * 0.26); g.lineTo(0, zr * 0.5); g.stroke();
  g.restore();
  const ts = clamp(k * 9, 34, 60);
  tent(g, tx + zr + ts * 0.9, gy + 3, ts, '#e0603f', '#a8371f');
  tent(g, tx + zr + ts * 2.0, gy + 5, ts * 0.8, '#e7a83c', '#b3761a');
  // the flag on its pole: which way the target is, from far off
  const fpx = tx + zr + ts * 0.25, fph = clamp(k * 10, 40, 70);
  g.strokeStyle = n ? '#aab3c0' : '#4a4f57'; g.lineWidth = 2; g.beginPath(); g.moveTo(fpx, gy + 3); g.lineTo(fpx, gy - fph); g.stroke();
  const fl = Math.sin(now() / 260) * 2;
  g.fillStyle = '#e5484d'; g.beginPath(); g.moveTo(fpx, gy - fph); g.quadraticCurveTo(fpx + 10, gy - fph - 3 + fl, fpx + 22, gy - fph + 2); g.lineTo(fpx + 22, gy - fph + 12); g.quadraticCurveTo(fpx + 10, gy - fph + 8 + fl, fpx, gy - fph + 12); g.closePath(); g.fill();
  L.add('drop zone', tx, gy + 30, { color: P.mark, size: 13, weight: 700, align: 'center', pri: 6 });

  // ── the scale along the ground, back from the target
  const stepM = [25, 50, 100, 200, 500].find((s) => s * k >= 70) || 1000;
  g.strokeStyle = withAlpha(P.ink, 0.5); g.fillStyle = P.muted; g.lineWidth = 1.2;
  for (let xm = -stepM; xm > box.xLo; xm -= stepM) {
    g.beginPath(); g.moveTo(X(xm), gy + 4); g.lineTo(X(xm), gy + 13); g.stroke();
    L.add(`${num(-xm, 0)} m`, X(xm), gy + 26, { color: P.muted, size: 13, weight: 600, align: 'center', pri: 2, maxPush: 0 });
  }
  if (!phone) L.add('before the target', X(-stepM * 0.5), gy + 48, { color: P.faint, size: 13, weight: 600, align: 'center', pri: 1, maxPush: 0 });

  // ── where everything is now
  const plane = flying ? { x: rig.x, y: f.h } : f.plane(t);
  const cr = flying ? null : f.pos(t);
  const Lp = clamp(k * 22, phone ? 70 : 92, 124), cs = clamp(k * 3, 13, 18);
  const px = X(plane.x), py = Y(plane.y);
  const released = !flying && fired;

  // the crate's positions at equal times: even across, widening down
  if (released && t > 0) {
    const dtS = f.T / (phone ? 4 : 8), pts = [];
    for (let i = 0; i <= 60; i++) { const q = f.pos((i / 60) * t); pts.push({ x: X(q.x), y: Y(q.y) }); }
    stroke(g, pts, { color: P.disp, width: 2.4 });
    for (let i = 1; i * dtS < t - 1e-9; i++) {
      const q = f.pos(i * dtS);
      g.save(); g.globalAlpha = 0.38; crate(g, X(q.x), Y(q.y), cs * 0.8); g.restore();
      g.save(); g.strokeStyle = withAlpha(P.ink, 0.22); g.setLineDash([2, 5]); g.lineWidth = 1; g.beginPath(); g.moveTo(X(q.x), Y(f.h) + Lp * 0.1); g.lineTo(X(q.x), Y(q.y) - cs * 0.5); g.stroke(); g.restore();
    }
  }
  // the aircraft's level line, and the plumb line from it to the crate
  g.save(); g.strokeStyle = withAlpha(P.ink, 0.28); g.setLineDash([3, 6]); g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(X(box.xLo), py); g.lineTo(X(box.xHi), py); g.stroke(); g.restore();
  if (released && t > 0.04 * f.T) {
    const q = { x: X(cr.x), y: Y(cr.y) };
    g.save(); g.strokeStyle = withAlpha(P.ink, 0.75); g.setLineDash([5, 5]); g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(px, py + Lp * 0.1); g.lineTo(q.x, q.y - cs * 0.6); g.stroke(); g.restore();
    if (t > 0.3 * f.T && t < f.tMax - 1e-9) L.add('still directly under it', px + 10, (py + q.y) / 2, { color: P.ink, size: 13, weight: 700, pri: 5, maxPush: 20 });
  }

  // ── the landing
  if (released && t >= f.tMax - 1e-9) {
    const lx = X(f.landX);
    const { age, life } = ageOf(t, f.tMax, f.tMax, 0.9);
    const a2 = rig.phase === 'done' ? (now() - rig.at) / 1000 : age;
    dust(g, lx, gy + 4, Math.max(a2, 0.001), 1.1, { color: n ? '#c9d2e2' : '#ffffff', size: 1.3, n: 18 });
    if (f.hit) pulse(g, tx, gy + 6, Math.max(a2, 0.001), 1.0, P.mark, { radius: 60 });
    if (Math.abs(lx - tx) > 6) {
      const yy = gy - 12;
      g.save(); g.strokeStyle = P.mark; g.lineWidth = 2; g.beginPath(); g.moveTo(tx, yy); g.lineTo(lx, yy); g.moveTo(tx, yy - 5); g.lineTo(tx, yy + 5); g.moveTo(lx, yy - 5); g.lineTo(lx, yy + 5); g.stroke(); g.restore();
    }
    const words = f.verdict === 'find' ? T`"lands on the target"`
      : f.hit ? (Math.abs(f.miss) < 0.05 ? 'on the mark' : T`"in the drop zone:" ${m1(Math.abs(f.miss))} [m] "${f.miss > 0 ? 'beyond' : 'short of'} the mark"`)
      : T`${m1(Math.abs(f.miss))} [m] "${f.miss > 0 ? 'too far' : 'short'}"`;
    L.add(words, (tx + lx) / 2, gy + (phone ? 50 : 58), { color: P.mark, size: 15, weight: 800, align: 'center', pri: 10 });
    // where it would have had to be let go, for a drop that missed
    const ix = X(-c);
    if (!f.hit) {
      g.save(); g.strokeStyle = P.mark; g.setLineDash([4, 4]); g.lineWidth = 1.6; g.beginPath(); g.moveTo(ix, py - 6); g.lineTo(ix, py + 26); g.stroke(); g.restore();
      g.fillStyle = P.mark; g.beginPath(); g.moveTo(ix, py + 30); g.lineTo(ix - 6, py + 20); g.lineTo(ix + 6, py + 20); g.closePath(); g.fill();
      L.add(T`"let go here:" ${m1(c)} [m] "before"`, ix, py - 24, { color: P.mark, size: 13, weight: 700, align: 'center', pri: 8 });
    }
    // and where it was
    if (f.verdict !== 'find' && !f.hit && Math.abs(f.rel - c) > 0.06 * c) {
      const rx = X(-f.rel);
      g.save(); g.strokeStyle = withAlpha(P.ink, 0.7); g.setLineDash([4, 4]); g.lineWidth = 1.4; g.beginPath(); g.moveTo(rx, py - 6); g.lineTo(rx, py + 22); g.stroke(); g.restore();
      L.add(T`"you:" ${m1(f.rel)} [m]`, rx, py + 38, { color: P.ink, size: 13, weight: 700, align: 'center', pri: 7 });
    }
  }

  // ── the aircraft, and its crate
  softShadow(g, px, gy + 6, Lp * 0.4, 4, 0.35);
  if (!released || t <= 0) crate(g, px - Lp * 0.01, py + cs * 0.42, cs);
  skiPlane(g, px, py, Lp, now() / 28, released && t > 0);
  if (released && t > 0) {
    const q = { x: X(cr.x), y: Y(cr.y) };
    const down = t >= f.tMax - 1e-9;
    crate(g, q.x, down ? gy + 4 - cs * 0.5 : q.y, cs, down ? 0.18 : Math.min(0.5, t * 0.22));
    softShadow(g, q.x, gy + 6, cs * 0.9, 3, 0.5);
    if (!down) {
      // its velocity, in its two parts: across dashed, down solid (rule 2)
      const vs = clamp(k * 1.1, 0.9, 2.4);
      const ax = q.x + cs * 0.7, vx = f.v * vs, vy = f.down(t) * vs;
      arrow(g, ax, q.y, ax + vx, q.y, { color: P.vel, width: 2.4, head: 9, dash: [6, 4] });
      if (vy > 8) arrow(g, q.x, q.y + cs * 0.7, q.x, q.y + cs * 0.7 + vy, { color: P.vel, width: 2.4, head: 9 });
      L.add(T`${num(f.v, 1)} [m s^-1] "across"`, ax + vx + 8, q.y, { color: P.vel, size: 13, weight: 700, pri: 6, maxPush: 20 });
      if (vy > 26) L.add(T`${num(f.down(t), 1)} [m s^-1] "down"`, q.x + 10, q.y + cs * 0.7 + vy * 0.6, { color: P.vel, size: 13, weight: 700, pri: 6, maxPush: 20 });
      noteMover(g, q.x, q.y, 20, { strong: true });
    }
  }
  // the aircraft's own velocity while it flies in
  if (flying) {
    arrow(g, px + Lp * 0.55, py - Lp * 0.09, px + Lp * 0.55 + clamp(f.v * k * 1.1, 34, 80), py - Lp * 0.09, { color: P.vel, width: 2.4, head: 9, dash: [6, 4] });
    L.add(T`${num(f.v, 1)} [m s^-1]`, px + Lp * 0.55 + 10, py - Lp * 0.09 - 18, { color: P.vel, size: 13, weight: 700, pri: 5 });
    L.add(T`${num(f.h, 0)} [m] "up"`, X(box.xHi) - 8, py - 16, { color: P.muted, size: 13, weight: 600, align: 'right', pri: 3 });
  }

  // ── the student's turn
  if (rig.phase === 'approach') {
    const cx = w / 2, yy = phone ? 118 : HUD[0].h * 0 + 132;
    L.add(rig.pass > 0 ? 'Round again. Let it go earlier than feels right' : 'Let the crate go so it lands in the drop zone', cx, yy, { color: P.ink, size: phone ? 15 : 17, weight: 800, align: 'center', pri: 10 });
    L.add('click, tap or press Space', cx, yy + 26, { color: P.muted, size: 13, weight: 600, align: 'center', pri: 9 });
  } else if (rig.phase === 'auto') {
    L.add(T`"It will be let go" ${m1(rig.d)} [m] "before the target"`, w / 2, phone ? 118 : 132, { color: P.ink, size: 15, weight: 700, align: 'center', pri: 10 });
  }

  L.draw(g, w, h);
  unview(g);
  return null;
}
