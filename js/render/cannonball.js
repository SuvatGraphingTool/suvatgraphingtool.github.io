// cannonball.js — the stage for the human cannonball, and the rig the student
// works: a circus cannon on a showground, a catch net on its frame, and a
// test dummy in a crash helmet in the barrel.
//
// Side on, at one true scale (the dummy and the cannon are drawn at a size
// you can see). The ground carries a scale in metres from the muzzle. Once
// it is fired, the dummy's positions at equal times are left in the air —
// evenly spaced across, closing up and opening out again in height — with
// the top of the flight marked. A shot that misses leaves a mark where it
// came down through the net's height, which is where the net belonged.
//
// SET BY HAND. The student drags the net along the ground and then fires the
// cannon: where the net stands is the one number the hand gives the engine
// (js/core/cannonball.js), and the engine does the rest (rule 4).

import { env, skyscape, grass, softShadow, fitSide, rng } from './scenery.js';
import { cannon } from './launchers.js';
import { pulse, dust } from './effects.js';
import { fitCanvas, palette, clamp, labels, arrow, stroke, withAlpha, unview, hudBoxes, noteMover } from './util.js';
import { T, num } from '../notation.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
/** A distance: a metre or more to one place, less than that to the centimetre, so a near thing is never drawn as nothing. */
const m1 = (x) => num(x, Math.abs(x) < 1 ? 2 : 1);
/** One hex colour a fraction t of the way to another. */
function mix(c1, c2, t) {
  const h = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c.trim()); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
  const a = h(c1), b = h(c2); if (!a || !b) return c1;
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/* ── the rig ───────────────────────────────────────────────────────────
   armed     the net is the student's to place, and the cannon theirs to fire
   dragging  the pointer has the net
   auto      set where the values screen said, about to fire by itself
   flying    fired: the clock is running
   done      landed
   shown     an instant being looked at */
export const rig = { phase: 'shown', grab: 0, wait: 0, at: 0, fired: 0, byHand: true, hot: null, hits: { net: null, cannon: null }, map: null };
export const pending = () => rig.phase === 'armed' || rig.phase === 'dragging' || rig.phase === 'auto';
const inBox = (b, x, y) => b && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;

function fire(ctx) { rig.phase = 'flying'; rig.fired = now(); ctx.start(); }

export const hand = {
  reset(ctx, why) {
    const f = ctx.solved?.f; if (!f) return false;
    if (why === 'launch' || (why === 'replay' && !rig.byHand)) { rig.byHand = false; rig.phase = 'auto'; rig.wait = 0.9; return true; }
    rig.byHand = true; rig.phase = 'armed';
    // with no place given yet, the net opens well short: somewhere a guess might put it
    if (ctx.values.d == null) ctx.set({ d: f.guess });
    return true;
  },
  pointer(kind, x, y, e, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (kind === 'down') {
      const onNet = inBox(rig.hits.net, x, y);
      const onCannon = inBox(rig.hits.cannon, x, y) && !onNet;
      if (rig.phase === 'armed' && onCannon) { fire(ctx); return 'default'; }
      // after a shot, a press on the cannon loads it again: the next press fires
      if (onCannon && (rig.phase === 'done' || rig.phase === 'shown')) { rig.byHand = true; rig.phase = 'armed'; return 'pointer'; }
      // the net can be taken hold of before the shot, or after one, to try again
      if (onNet && (rig.phase === 'armed' || rig.phase === 'done' || rig.phase === 'shown') && rig.map) {
        rig.byHand = true; rig.phase = 'dragging'; rig.grab = x - rig.map.X(f.dist);
        return 'grabbing';
      }
      return false;
    }
    if (rig.phase === 'dragging') {
      if (kind === 'move' && rig.map) {
        ctx.set({ d: Math.round(clamp((x - rig.grab - rig.map.ox) / rig.map.k, f.stand[0], f.stand[1]) * 10) / 10 });
        return 'grabbing';
      }
      rig.phase = 'armed';
      return 'grab';
    }
    if (kind === 'move') {
      const idle = rig.phase !== 'flying' && rig.phase !== 'auto';
      const hot = idle && inBox(rig.hits.net, x, y) ? 'net' : idle && inBox(rig.hits.cannon, x, y) ? 'cannon' : null;
      if (hot !== rig.hot) { rig.hot = hot; return hot === 'net' ? 'grab' : hot === 'cannon' ? 'pointer' : 'default'; }
    }
    return false;
  },
  press(ctx) {
    if (rig.phase === 'armed') { fire(ctx); return true; }
    return rig.phase === 'dragging' || rig.phase === 'auto';
  },
  step(dt, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (rig.phase === 'auto') { rig.wait -= dt; if (rig.wait <= 0) fire(ctx); return true; }
    if (rig.phase === 'flying') { if (!ctx.playing && ctx.t >= f.tMax - 1e-9) { rig.phase = 'done'; rig.at = now(); } return true; }
    return rig.phase === 'armed' || rig.phase === 'dragging' || (rig.phase === 'done' && now() - rig.at < 1400);
  },
  look() { if (pending()) rig.phase = 'shown'; },
};

/* ── the pieces ───────────────────────────────────────────────────────── */

/** The test dummy, its middle at (x, y), lying along `tilt` degrees above the horizontal, head first:
    H px from boots to helmet. A white suit with a red stripe, a red crash helmet, arms out ahead. */
function dummy(g, x, y, tilt, H, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(-tilt * RAD);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const suit = '#f4f5f7', shade = '#b4bcc8', edge = '#1d2733';
  // a limb: its outline first, so a white suit holds its edge against a pale sky
  const limb = (pts, wd, col) => {
    for (const [c, ww] of [[edge, wd + 2.4], [col, wd]]) { g.strokeStyle = c; g.lineWidth = ww; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(H * px, H * py) : g.moveTo(H * px, H * py))); g.stroke(); }
  };
  // legs, trailing, and their boots
  limb([[-0.1, 0.02], [-0.3, 0.07], [-0.47, 0.04]], H * 0.1, shade);
  limb([[-0.1, -0.01], [-0.3, -0.04], [-0.48, -0.02]], H * 0.1, suit);
  g.fillStyle = edge; for (const [bx, by] of [[-0.5, 0.04], [-0.51, -0.02]]) { g.beginPath(); g.ellipse(H * bx, H * by, H * 0.065, H * 0.05, 0, 0, TAU); g.fill(); }
  // the far arm, the body with its stripe, the near arm, the gloves
  limb([[0.17, 0], [0.42, 0.06]], H * 0.075, shade);
  limb([[-0.11, 0], [0.19, 0]], H * 0.17, suit);
  g.strokeStyle = '#d2452f'; g.lineWidth = H * 0.04; g.beginPath(); g.moveTo(-H * 0.14, 0); g.lineTo(H * 0.2, 0); g.stroke();
  limb([[0.17, -0.01], [0.45, -0.05]], H * 0.075, suit);
  g.fillStyle = edge; for (const [bx, by] of [[0.44, 0.065], [0.47, -0.052]]) { g.beginPath(); g.arc(H * bx, H * by, H * 0.045, 0, TAU); g.fill(); }
  // the helmet: red, a white stripe over it, a dark visor
  const hx = H * 0.33, hr = H * 0.1;
  g.fillStyle = '#d2452f'; g.beginPath(); g.arc(hx, -H * 0.005, hr, 0, TAU); g.fill();
  g.strokeStyle = edge; g.lineWidth = 1.2; g.stroke();
  g.strokeStyle = '#f6f2e8'; g.lineWidth = Math.max(1.2, hr * 0.32); g.beginPath(); g.arc(hx, -H * 0.005, hr * 0.7, -Math.PI * 0.95, -Math.PI * 0.05); g.stroke();
  g.fillStyle = '#1b2430'; g.beginPath(); g.ellipse(hx + hr * 0.5, H * 0.02, hr * 0.42, hr * 0.3, 0.2, 0, TAU); g.fill();
  g.restore();
}

/** The catch net: its middle at cx, its level at ny, halfPx either way, on a frame standing on the
    ground at gy. `dip` is { x, depth } where something is lying in it. Returns nothing. */
function net(g, cx, gy, ny, halfPx, n, dip = null) {
  const x0 = cx - halfPx, x1 = cx + halfPx, steel = n ? '#c9ced6' : '#4a505a', rope = n ? '#efe9d8' : '#2f3742';
  const sag = Math.min(9, halfPx * 0.07);
  const yAt = (x) => { const u = (x - cx) / halfPx; let y = ny + sag * (1 - u * u); if (dip) { const q = (x - dip.x) / (halfPx * 0.35); y += dip.depth * Math.exp(-q * q); } return y; };
  // the frame: a leaning pole and a guy rope at each end, a foot plate
  g.lineCap = 'round';
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    g.strokeStyle = withAlpha(rope, 0.7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, ny - 6); g.lineTo(x + s * (gy - ny) * 0.75, gy); g.stroke();
    g.strokeStyle = steel; g.lineWidth = Math.max(2.5, halfPx * 0.04); g.beginPath(); g.moveTo(x + s * (gy - ny) * 0.16, gy); g.lineTo(x, ny - 8); g.stroke();
    g.beginPath(); g.moveTo(x - s * (gy - ny) * 0.16, gy); g.lineTo(x, ny - 8); g.stroke();
    g.fillStyle = '#d2452f'; g.beginPath(); g.arc(x, ny - 8, Math.max(2.5, halfPx * 0.035), 0, TAU); g.fill();
  }
  // the mesh: a band of diamonds hanging under the top rope
  const depth = clamp(halfPx * 0.1, 7, 13), cell = clamp(halfPx * 0.09, 6, 11);
  g.save(); g.strokeStyle = withAlpha(rope, n ? 0.6 : 0.7); g.lineWidth = 1;
  g.beginPath();
  for (let x = x0; x < x1 - 0.5; x += cell) {
    const xa = x, xb = Math.min(x + cell, x1);
    g.moveTo(xa, yAt(xa)); g.lineTo(xb, yAt(xb) + depth); g.moveTo(xb, yAt(xb)); g.lineTo(xa, yAt(xa) + depth);
  }
  g.stroke();
  g.strokeStyle = withAlpha(n ? '#1b2430' : '#3a4048', 0.45); g.lineWidth = 1; g.beginPath();
  for (let x = x0; x <= x1 + 0.5; x += 3) { const y = yAt(Math.min(x, x1)) + depth; if (x === x0) g.moveTo(x, y); else g.lineTo(Math.min(x, x1), y); }
  g.stroke();
  // the top rope
  g.strokeStyle = rope; g.lineWidth = 2.6; g.beginPath();
  for (let x = x0; x <= x1 + 0.5; x += 3) { const xx = Math.min(x, x1), y = yAt(xx); if (x === x0) g.moveTo(xx, y); else g.lineTo(xx, y); }
  g.stroke(); g.restore();
  return yAt;
}

/** The big top, behind everything: striped, two king poles and their pennants, lit from inside at night. */
function bigTop(g, cx, gy, W, n) {
  const H = W * 0.56, wall = H * 0.3, x0 = cx - W / 2, x1 = cx + W / 2, top = gy - H;
  // it stands well behind the flight: every colour is paled toward the sky at the horizon
  const far = (c) => mix(c, env().skyBottom, n ? 0.45 : 0.38);
  const a = far(n ? '#6b2a2a' : '#c9473c'), b = far(n ? '#8d8676' : '#f3ead6');
  // the roof: stripes fanning from the two poles
  const p1 = cx - W * 0.16, p2 = cx + W * 0.16, N = 14;
  for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N, bx0 = x0 + u0 * W, bx1 = x0 + u1 * W, px = (u) => (u < 0.5 ? p1 : p2);
    g.fillStyle = i % 2 ? a : b; g.beginPath();
    g.moveTo(bx0, gy - wall); g.lineTo(bx1, gy - wall); g.lineTo(px(u1 - 0.001) + (u1 - 0.5) * W * 0.1, top + Math.abs(u1 - 0.5) * H * 0.12); g.lineTo(px(u0) + (u0 - 0.5) * W * 0.1, top + Math.abs(u0 - 0.5) * H * 0.12); g.closePath(); g.fill();
  }
  // the wall, the valance, the way in
  for (let i = 0; i < N; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(x0 + (i / N) * W, gy - wall, W / N + 0.5, wall); }
  g.fillStyle = far(n ? '#c79a3a' : '#e8c547'); g.fillRect(x0, gy - wall - 2, W, 5);
  for (let i = 0; i < N * 2; i++) { g.beginPath(); g.arc(x0 + ((i + 0.5) / (N * 2)) * W, gy - wall + 3, W / (N * 4), 0, Math.PI); g.fill(); }
  g.fillStyle = far(n ? '#f6c873' : '#3a2420'); g.beginPath(); g.moveTo(cx - W * 0.05, gy); g.quadraticCurveTo(cx, gy - wall * 1.15, cx + W * 0.05, gy); g.closePath(); g.fill();
  if (n) { const gl = g.createRadialGradient(cx, gy - wall * 0.3, 0, cx, gy - wall * 0.3, W * 0.22); gl.addColorStop(0, 'rgba(246,200,115,0.35)'); gl.addColorStop(1, 'rgba(246,200,115,0)'); g.fillStyle = gl; g.fillRect(cx - W * 0.25, gy - wall * 1.6, W * 0.5, wall * 1.7); }
  // the poles through the roof, and a pennant on each
  const fl = Math.sin(now() / 280) * 2;
  for (const px of [p1 - W * 0.016, p2 + W * 0.016]) {
    g.strokeStyle = n ? '#aab3c0' : '#4a4f57'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, top + H * 0.02); g.lineTo(px, top - H * 0.2); g.stroke();
    g.fillStyle = far('#e8c547'); g.beginPath(); g.moveTo(px, top - H * 0.2); g.quadraticCurveTo(px + W * 0.04, top - H * 0.19 + fl, px + W * 0.085, top - H * 0.16); g.quadraticCurveTo(px + W * 0.04, top - H * 0.14 + fl, px, top - H * 0.12); g.closePath(); g.fill();
  }
  g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(x0, gy - wall, W, wall);
}

/** A line of bunting from (x0, y0) to (x1, y1), sagging between. */
function bunting(g, x0, y0, x1, y1, n) {
  const cols = ['#e5484d', '#e8c547', '#3e8ed0', '#f1ece0', '#30a46c'], N = Math.max(6, Math.round(Math.abs(x1 - x0) / 20));
  const at = (u) => ({ x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * Math.abs(x1 - x0) * 0.07 });
  g.strokeStyle = n ? 'rgba(230,230,230,0.5)' : 'rgba(60,60,60,0.55)'; g.lineWidth = 1; g.beginPath();
  for (let i = 0; i <= N; i++) { const p = at(i / N); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }
  g.stroke();
  for (let i = 0; i < N; i++) { const p = at(i / N), q = at((i + 1) / N); g.fillStyle = withAlpha(cols[i % cols.length], n ? 0.75 : 0.95); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.lineTo((p.x + q.x) / 2, (p.y + q.y) / 2 + 9); g.closePath(); g.fill(); }
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'cannonball') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), L = labels(), E = env(), phone = w < 520, n = E.night;
  const waiting = pending();
  const t = fired && !waiting ? clamp(tRaw, 0, f.tMax) : 0;
  const HUD = hudBoxes(w, phone ? 2 : 3);
  for (const b of HUD) L.reserve(b);

  // ── the frame: the cannon behind its muzzle, and as far as an uncaught flight reaches
  // (on a phone the cannon is drawn larger than life, and needs the room)
  const back = phone ? Math.max(f.L * Math.cos(f.theta * RAD) + 2, 0.2 * f.xg + 2) : f.L * Math.cos(f.theta * RAD) + 3.5;
  // (as far as a net can be dragged, or was typed: it is always in the picture)
  const box = { xLo: -back, xHi: Math.max(f.stand[1], f.dist) + f.half + 1.5, yLo: 0, yHi: f.top + (phone ? 2 : 2.6) };
  const band = phone ? 78 : 96;
  const area = { left: phone ? 6 : 22, right: w - (phone ? 6 : 22), top: phone ? 150 : 108, bottom: h - band };
  const F = fitSide(box, area, { sky: phone ? 0.62 : 0.8 });
  const { X, Y, k } = F, gy = Y(0);
  rig.map = { k, ox: F.ox, X };

  // ── the showground: sky, hills, the big top, bunting, grass, sawdust under the cannon
  skyscape(g, 0, 0, w, gy, { far: 'hills', clouds: phone ? 2 : 4, seed: 27, sun: !phone });
  const tw = clamp(k * 20, 110, 360), tcx = X(f.xn * 0.36);
  bigTop(g, tcx, gy, tw, n);
  const poleX = X(box.xHi - 1), poleH = clamp(k * 6, 60, 120);
  g.strokeStyle = n ? '#aab3c0' : '#4a4f57'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(poleX, gy); g.lineTo(poleX, gy - poleH); g.stroke();
  bunting(g, tcx + tw * 0.17, gy - tw * 0.56 * 1.16, poleX, gy - poleH, n);
  if (!phone) bunting(g, tcx - tw * 0.17, gy - tw * 0.56 * 1.16, -10, gy - poleH * 0.9, n);
  grass(g, 0, w, gy, h, { seed: 8 });
  const sr = rng(13);
  g.fillStyle = n ? 'rgba(160,130,80,0.30)' : 'rgba(214,180,120,0.75)';
  g.beginPath(); g.ellipse(X(-back * 0.45), gy + 12, clamp(k * 6, 60, 130), 9, 0, 0, TAU); g.fill();
  g.fillStyle = withAlpha(E.earth, n ? 0.3 : 0.14);
  for (let i = 0; i < 12; i++) { const dx = sr() * w, dy = gy + 22 + sr() * (band - 34); g.beginPath(); g.ellipse(dx, dy, 30 + sr() * 70, 3 + sr() * 4, 0, 0, TAU); g.fill(); }

  // ── the ground's scale, from the muzzle
  const stepM = [5, 10, 20, 50].find((s) => s * k >= 58) || 100;
  for (let xm = 0; xm < box.xHi - 1; xm += stepM) {
    g.fillStyle = withAlpha(P.ink, 0.6); g.fillRect(X(xm) - 0.6, gy + 4, 1.2, 9);
    L.add(`${xm} m`, X(xm), gy + 26, { color: xm ? P.muted : P.ink, size: 13, weight: 600, align: 'center', pri: 2, maxPush: 0 });
  }
  if (!phone) L.add('from the muzzle', X(stepM * 0.5), gy + 48, { color: P.faint, size: 13, weight: 600, align: 'center', pri: 1, maxPush: 0 });

  const flown = fired && !waiting && t > 0, down = flown && t >= f.tMax - 1e-9;
  const mx = X(0), my = Y(f.h), Hd = clamp(k * 2.4, phone ? 26 : 34, 60);

  // ── the net's level, drawn right across: what the flight has to come back down to
  g.save(); g.strokeStyle = withAlpha(P.ink, 0.22); g.setLineDash([3, 7]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(mx, Y(f.n)); g.lineTo(X(box.xHi), Y(f.n)); g.stroke(); g.restore();

  // ── the flight: its path, the dummy at equal times, the top
  if (flown) {
    const pts = [];
    for (let i = 0; i <= 70; i++) { const q = f.pos((i / 70) * t); pts.push({ x: X(q.x), y: Y(q.y) }); }
    stroke(g, pts, { color: P.disp, width: 2.4 });
    const dtS = f.Tn / (phone ? 5 : 8);
    for (let i = 1; i * dtS < t - 1e-9; i++) {
      const q = f.pos(i * dtS);
      dummy(g, X(q.x), Y(q.y), f.tilt(i * dtS), Hd * 0.8, 0.5);
      g.save(); g.strokeStyle = withAlpha(P.ink, 0.2); g.setLineDash([2, 5]); g.lineWidth = 1; g.beginPath(); g.moveTo(X(q.x), Y(q.y) + Hd * 0.2); g.lineTo(X(q.x), gy); g.stroke(); g.restore();
    }
    if (t > f.tTop) {
      const ax = X(f.xTop), ay = Y(f.top);
      g.save(); g.strokeStyle = P.disp; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ax - 12, ay - Hd * 0.3); g.lineTo(ax + 12, ay - Hd * 0.3); g.stroke(); g.restore();
      L.add(T`${m1(f.top)} [m] "up"`, ax, ay - Hd * 0.3 - 16, { color: P.disp, size: 13, weight: 700, align: 'center', pri: 6, maxPush: 24 });
    }
  }

  // ── the net on its frame
  const nx = X(f.dist), halfPx = f.half * k, ny = Y(f.n);
  const q = flown ? f.pos(t) : null, qx = flown ? X(q.x) : 0, qy = flown ? Y(q.y) : 0;
  const inNet = down && f.caught;
  const age = rig.phase === 'done' ? (now() - rig.at) / 1000 : 0.5;
  const bounce = inNet ? 1 + 0.5 * Math.exp(-age * 3) * Math.cos(age * 9) : 0;
  softShadow(g, nx, gy + 5, halfPx * 0.9, 4, 0.4);
  const yAt = net(g, nx, gy, ny, halfPx, n, inNet ? { x: qx, depth: clamp(k * 0.55, 6, 11) * bounce } : null);
  rig.hits.net = { x0: nx - halfPx - 18, x1: nx + halfPx + 18, y0: ny - 34, y1: gy + 16 };
  if (waiting) {
    const hot = rig.phase === 'dragging' || rig.hot === 'net';
    // a grip under the net, to say it moves, and where its middle is
    g.save(); g.strokeStyle = withAlpha(P.ink, hot ? 0.95 : 0.6); g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(nx - 16, gy - 12); g.lineTo(nx + 16, gy - 12); g.moveTo(nx - 16, gy - 12); g.lineTo(nx - 10, gy - 17); g.moveTo(nx - 16, gy - 12); g.lineTo(nx - 10, gy - 7);
    g.moveTo(nx + 16, gy - 12); g.lineTo(nx + 10, gy - 17); g.moveTo(nx + 16, gy - 12); g.lineTo(nx + 10, gy - 7); g.stroke();
    g.setLineDash([3, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(nx, ny + 16); g.lineTo(nx, gy + 4); g.stroke(); g.restore();
    L.add(T`"the net:" ${m1(f.dist)} [m]`, nx, ny - 26, { color: P.ink, size: 15, weight: 800, align: 'center', pri: 9 });
  }

  // ── the cannon, the dummy's helmet at its mouth until it goes
  // (drawn at a size you can see, but never so long that its breech would be under the grass)
  const s = Math.max(26, Math.min(Math.max((f.L * k) / 1.5, phone ? 40 : 46), (f.h * k) / (1.5 * Math.sin(f.theta * RAD)) - 4));
  const since = rig.phase === 'flying' || rig.phase === 'done' ? (now() - rig.fired) / 1000 : flown ? 9 : -1;
  if (!flown) dummy(g, mx - Math.cos(f.theta * RAD) * Hd * 0.3, my + Math.sin(f.theta * RAD) * Hd * 0.3, f.theta, Hd);
  cannon(g, mx, my, s, P, { aim: f.theta, t: since, circus: true, gy });
  const cb = { x0: mx - Math.cos(f.theta * RAD) * s * 1.5 - s * 0.7, x1: mx + 16, y0: my - 20, y1: gy + 14 };
  rig.hits.cannon = cb;
  if (waiting) {
    // the lanyard: a cord from the breech with a red toggle, the thing to pull
    const bx = mx - Math.cos(f.theta * RAD) * s * 1.5, by = my + Math.sin(f.theta * RAD) * s * 1.5;
    const sway = Math.sin(now() / 420) * 2.5, tx = bx - s * 0.5 + sway, ty = by - s * 0.05;
    g.save(); g.strokeStyle = n ? '#efe9d8' : '#3a3a3a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(bx, by - s * 0.1); g.quadraticCurveTo(bx - s * 0.3, by - s * 0.42, tx, ty); g.stroke();
    g.fillStyle = '#e5484d'; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.beginPath(); g.roundRect(tx - 4, ty, 8, 14, 3); g.fill(); g.stroke(); g.restore();
    L.add(T`${num(f.u, 1, { trim: true })} [m s^-1] "at" ${num(f.theta, 1, { trim: true })}°`, mx + 14, my - 48, { color: P.vel, size: 14, weight: 800, pri: 8 });
    // (on a phone there is no room beside the cannon: it goes under the ground's scale)
    if (phone) L.add(T`"muzzle" ${num(f.h, 1, { trim: true })} [m] "up, net" ${num(f.n, 1, { trim: true })} [m] "up"`, w / 2, gy + 52, { color: P.ink, size: 13, weight: 600, align: 'center', pri: 7, maxPush: 0 });
    else L.add(T`"muzzle" ${num(f.h, 1, { trim: true })} [m] "up, net" ${num(f.n, 1, { trim: true })} [m] "up"`, mx + 14, my - 26, { color: P.ink, size: 13, weight: 600, pri: 7 });
  }

  // ── the dummy now
  if (flown) {
    if (down) {
      if (f.caught) {
        dummy(g, qx, yAt(qx) - Hd * 0.1, 4, Hd);
        pulse(g, qx, ny, Math.max(age, 0.001), 1.0, P.mark, { radius: 60 });
        L.add(f.middle ? 'in the middle of the net' : T`"in the net," ${m1(Math.abs(f.miss))} [m] "${f.miss > 0 ? 'beyond' : 'short of'} its middle"`, qx, ny - 40, { color: P.mark, size: 16, weight: 800, align: 'center', pri: 10 });
      } else {
        dummy(g, qx, gy + 2 - Hd * 0.08, -3, Hd);
        dust(g, qx, gy + 4, Math.max(age, 0.001), 1.1, { color: n ? '#b9a67a' : '#e6d3a4', size: 1.3, n: 16 });
        // where it came down through the net's level: where the net belonged
        const bx = X(f.xn);
        g.save(); g.strokeStyle = P.mark; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx, ny - 22); g.lineTo(bx, gy + 4); g.stroke(); g.restore();
        g.fillStyle = P.mark; g.beginPath(); g.arc(bx, ny, 4.5, 0, TAU); g.fill();
        L.add(phone ? T`${m1(f.xn)} [m]` : T`"down to the net’s level here:" ${m1(f.xn)} [m]`, bx, ny - 36, { color: P.mark, size: 13, weight: 700, align: phone || f.miss > 0 ? 'center' : 'right', pri: 8 });
        const edge = nx + Math.sign(f.miss) * halfPx, yy = ny - 10;
        g.save(); g.strokeStyle = P.mark; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(edge, yy); g.lineTo(bx, yy); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(edge, yy - 5); g.lineTo(edge, yy + 5); g.moveTo(bx, yy - 5); g.lineTo(bx, yy + 5); g.stroke(); g.restore();
        L.add(T`${m1(f.outside)} [m] "${f.miss > 0 ? 'beyond' : 'short of'} the net"`, (edge + bx) / 2, gy - (phone ? 18 : 22), { color: P.mark, size: 16, weight: 800, align: 'center', pri: 10 });
      }
    } else {
      dummy(g, qx, qy, f.tilt(t), Hd);
      // its velocity in its two parts: across dashed, up or down solid (rule 2)
      const vs = clamp(46 / f.vx, 0.5, 8), vx = f.vx * vs, vy = f.up(t) * vs;
      arrow(g, qx + Hd * 0.55, qy, qx + Hd * 0.55 + vx, qy, { color: P.vel, width: 2.4, head: 9, dash: [6, 4] });
      if (Math.abs(vy) > 8) arrow(g, qx, qy - Math.sign(vy) * Hd * 0.28, qx, qy - Math.sign(vy) * Hd * 0.28 - vy, { color: P.vel, width: 2.4, head: 9 });
      if (!phone) L.add(T`${m1(f.vx)} [m s^-1] "across"`, qx + Hd * 0.55 + vx + 8, qy, { color: P.vel, size: 13, weight: 700, pri: 6, maxPush: 20 });
      noteMover(g, qx, qy, 20, { strong: true });
    }
  }

  // ── the student's turn
  if (rig.phase === 'armed' || rig.phase === 'dragging') {
    const cx = phone ? w / 2 : Math.max(HUD[0].w + 250, w * 0.5), yy = phone ? Math.max(166, Y(box.yHi) - 58) : 132;
    L.add(phone ? 'Place the net, then fire' : 'Put the net where the dummy will come down, then fire', cx, yy, { color: P.ink, size: phone ? 15 : 17, weight: 800, align: 'center', pri: 10 });
    L.add(phone ? 'drag the net; tap the cannon' : 'drag the net along the ground; click the cannon or press Space', cx, yy + 26, { color: P.muted, size: 13, weight: 600, align: 'center', pri: 9 });
  } else if (rig.phase === 'done' && now() - rig.at > 900 && !f.caught) {
    // how to go again, said where the hand goes
    L.add('drag the net to try again', nx, ny - 26, { color: P.ink, size: 13, weight: 700, align: 'center', pri: 7 });
  } else if (rig.phase === 'auto') {
    L.add(T`"The net is set at" ${m1(f.dist)} [m]`, w / 2, phone ? Math.max(166, Y(box.yHi) - 58) : 132, { color: P.ink, size: 15, weight: 700, align: 'center', pri: 10 });
  }

  L.draw(g, w, h);
  unview(g);
  return null;
}
