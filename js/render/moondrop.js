// moondrop.js — the stage for the hammer and the feather, and the rig the
// student works: an astronaut on the plain at Hadley, an arm out to each
// side, a geological hammer in one glove and a falcon's feather in the other.
//
// Side on to the ground, facing the astronaut, at one true scale. Take hold
// of either object, lift or lower the pair, and let go of the pointer to let
// go of them. A line joins the two all the way down: level. Beside them,
// faintly, the same pair falls at the Earth's g, with no air — sooner, and
// still together.
//
// LET GO BY HAND. The lift gives the engine one number, the height; letting
// go starts the clock. Everything after is js/core/moondrop.js (rule 4).

import { env, rng, softShadow, fitSide } from './scenery.js';
import { dust } from './effects.js';
import { fitCanvas, palette, clamp, labels, arrow, withAlpha, unview, hudBoxes, noteMover } from './util.js';
import { T, num } from '../notation.js';

const TAU = Math.PI * 2;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const d2 = (x) => num(x, 2);
/** What an arm can reach, metres: the shoulder's height, the arm's length, how far out the shoulder is. */
const SHOULDER = 1.42, ARM = 0.64, OUT = 0.27;
export const REACH = [0.85, 1.92];

/* ── the rig ───────────────────────────────────────────────────────────
   armed    held out, waiting; take hold to lift, let go to drop
   held     the pointer has them: the height follows it
   falling  let go: the clock is running
   done     on the ground
   shown    an instant being looked at */
export const rig = { phase: 'shown', hot: false, hits: [], map: null, at: 0, moved: false };
export const pending = () => rig.phase === 'armed' || rig.phase === 'held';
const onObject = (x, y) => rig.hits.some((p) => Math.hypot(p.x - x, p.y - y) <= 46);

function go(ctx) { rig.phase = 'falling'; ctx.start(); }

export const hand = {
  reset() { rig.phase = 'armed'; rig.hot = false; return true; },
  pointer(kind, x, y, e, ctx) {
    if (rig.phase === 'armed') {
      if (kind === 'down' && onObject(x, y)) { rig.phase = 'held'; rig.moved = false; return 'grabbing'; }
      if (kind === 'move') { const hot = onObject(x, y); if (hot !== rig.hot) { rig.hot = hot; return 'grab'; } }
      return false;
    }
    if (rig.phase === 'held') {
      if (kind === 'move' && rig.map) {
        const h = clamp(Math.round(((rig.map.gy - y) / rig.map.k) * 100) / 100, REACH[0], REACH[1]);
        if (h !== ctx.values.h) { rig.moved = true; ctx.set({ h }); }
        return 'grabbing';
      }
      if (kind === 'up' || kind === 'cancel') { go(ctx); return 'default'; }
      return true;
    }
    return false;
  },
  press(ctx) {
    if (rig.phase === 'armed' || rig.phase === 'held') { go(ctx); return true; }
    return false;
  },
  step(dt, ctx) {
    const f = ctx.solved?.f; if (!f) return false;
    if (rig.phase === 'falling') { if (!ctx.playing && ctx.t >= f.tMax - 1e-9) { rig.phase = 'done'; rig.at = now(); } return true; }
    return pending() || (rig.phase === 'done' && now() - rig.at < 1400);
  },
  look() { if (pending()) rig.phase = 'shown'; },
};

/* ── the pieces ───────────────────────────────────────────────────────── */

/** A geological hammer, its lowest point at (x, y): head up, L px long. */
function hammer(g, x, y, L, ghost = 0, tilt = 0) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  if (ghost) { g.globalAlpha = ghost; }
  const hg = g.createLinearGradient(-L * 0.04, 0, L * 0.04, 0); hg.addColorStop(0, '#c9a06a'); hg.addColorStop(1, '#8a6332');
  g.fillStyle = hg; g.beginPath(); g.roundRect(-L * 0.035, -L * 0.86, L * 0.07, L * 0.86, L * 0.03); g.fill();
  g.strokeStyle = 'rgba(40,24,8,0.6)'; g.lineWidth = 1; g.stroke();
  const sg = g.createLinearGradient(0, -L, 0, -L * 0.8); sg.addColorStop(0, '#e6e9ee'); sg.addColorStop(1, '#7e858f');
  g.fillStyle = sg; g.beginPath(); g.moveTo(-L * 0.2, -L * 0.98); g.lineTo(L * 0.12, -L * 0.98); g.lineTo(L * 0.26, -L * 0.9); g.lineTo(L * 0.12, -L * 0.8); g.lineTo(-L * 0.2, -L * 0.8); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(20,24,30,0.7)'; g.stroke();
  g.restore();
}
/** A falcon's feather, its lowest point (the quill's tip) at (x, y), L px long. */
function feather(g, x, y, L, ghost = 0, tilt = 0) {
  g.save(); g.translate(x, y); g.rotate(0.1 + tilt);
  if (ghost) g.globalAlpha = ghost;
  g.strokeStyle = '#efe6d2'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.03, -L * 0.5, 0, -L); g.stroke();
  const fg = g.createLinearGradient(-L * 0.16, 0, L * 0.16, 0); fg.addColorStop(0, '#8d7a5c'); fg.addColorStop(0.5, '#c9b796'); fg.addColorStop(1, '#6f5f46');
  g.fillStyle = fg; g.beginPath(); g.moveTo(0, -L * 0.16); g.quadraticCurveTo(-L * 0.2, -L * 0.5, -L * 0.03, -L); g.quadraticCurveTo(L * 0.2, -L * 0.62, L * 0.02, -L * 0.16); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(40,30,16,0.55)'; g.lineWidth = 0.8; g.stroke();
  g.strokeStyle = 'rgba(60,46,26,0.5)';
  for (let i = 1; i < 8; i++) { const yy = -L * (0.2 + i * 0.095); g.beginPath(); g.moveTo(0, yy); g.lineTo(-L * 0.1, yy - L * 0.05); g.moveTo(0, yy); g.lineTo(L * 0.1, yy - L * 0.05); g.stroke(); }
  g.restore();
}

/** The astronaut, boots at (x, gy), k px to the metre; each glove at height `hand` m. Returns the two gloves. */
function astronaut(g, x, gy, k, handH, open) {
  const m = (v) => v * k, suit = '#eef0f3', shade = '#b9bec7', line = 'rgba(40,46,58,0.6)', red = '#c8362c';
  const dy = clamp(handH - SHOULDER, -ARM, ARM), dx = Math.sqrt(Math.max(0, ARM * ARM - dy * dy));
  const gloves = [-1, 1].map((sgn) => ({ x: x + sgn * m(OUT + dx), y: gy - m(SHOULDER + dy), sgn }));
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  softShadow(g, x + m(0.25), gy + 3, m(0.75), 7, 1.1);
  // the life-support pack behind the shoulders
  const pg = g.createLinearGradient(x - m(0.34), 0, x + m(0.34), 0); pg.addColorStop(0, '#d7dbe1'); pg.addColorStop(1, '#9aa0aa');
  g.fillStyle = pg; g.strokeStyle = line; g.lineWidth = 1.2;
  g.beginPath(); g.roundRect(x - m(0.33), gy - m(1.74), m(0.66), m(0.78), m(0.06)); g.fill(); g.stroke();
  // legs and boots
  for (const s of [-1, 1]) {
    const lg = g.createLinearGradient(x + s * m(0.02), 0, x + s * m(0.26), 0); lg.addColorStop(0, s < 0 ? suit : shade); lg.addColorStop(1, s < 0 ? shade : '#9299a4');
    g.fillStyle = lg; g.beginPath(); g.roundRect(x + (s < 0 ? -m(0.27) : m(0.03)), gy - m(0.92), m(0.24), m(0.86), m(0.08)); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(40,46,58,0.3)'; g.beginPath(); g.moveTo(x + (s < 0 ? -m(0.26) : m(0.04)), gy - m(0.5)); g.lineTo(x + (s < 0 ? -m(0.04) : m(0.26)), gy - m(0.5)); g.stroke();
    g.fillStyle = red; g.fillRect(x + (s < 0 ? -m(0.27) : m(0.03)), gy - m(0.72), m(0.24), m(0.04));
    g.strokeStyle = line;
    g.fillStyle = '#8f96a1'; g.beginPath(); g.roundRect(x + (s < 0 ? -m(0.31) : m(0.01)), gy - m(0.1), m(0.3), m(0.11), m(0.04)); g.fill(); g.stroke();
  }
  // arms, behind the torso's edge
  for (const q of gloves) {
    const sx = x + q.sgn * m(OUT), sy = gy - m(SHOULDER);
    g.strokeStyle = line; g.lineWidth = m(0.17) + 2; g.beginPath(); g.moveTo(sx, sy); g.lineTo(q.x, q.y); g.stroke();
    g.strokeStyle = q.sgn < 0 ? suit : '#dfe2e7'; g.lineWidth = m(0.17); g.beginPath(); g.moveTo(sx, sy); g.lineTo(q.x, q.y); g.stroke();
    const ex = sx + (q.x - sx) * 0.55, ey = sy + (q.y - sy) * 0.55, nx = -(q.y - sy), ny = q.x - sx, nl = Math.hypot(nx, ny) || 1;
    g.strokeStyle = red; g.lineWidth = m(0.035); g.beginPath(); g.moveTo(ex - (nx / nl) * m(0.085), ey - (ny / nl) * m(0.085)); g.lineTo(ex + (nx / nl) * m(0.085), ey + (ny / nl) * m(0.085)); g.stroke();
  }
  // the torso, and the control unit on the chest
  const tg = g.createLinearGradient(x - m(0.3), 0, x + m(0.3), 0); tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.55, suit); tg.addColorStop(1, shade);
  g.fillStyle = tg; g.strokeStyle = line; g.lineWidth = 1.2;
  g.beginPath(); g.roundRect(x - m(0.29), gy - m(1.56), m(0.58), m(0.72), m(0.12)); g.fill(); g.stroke();
  g.fillStyle = '#c9ced6'; g.beginPath(); g.roundRect(x - m(0.15), gy - m(1.36), m(0.3), m(0.22), m(0.025)); g.fill(); g.stroke();
  g.fillStyle = '#3a4252'; g.fillRect(x - m(0.12), gy - m(1.33), m(0.1), m(0.07));
  for (const [cx, col] of [[0.04, '#c8362c'], [0.09, '#2f6fb3']]) { g.fillStyle = col; g.beginPath(); g.arc(x + m(cx), gy - m(1.29), m(0.018), 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(40,46,58,0.45)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x - m(0.1), gy - m(1.14)); g.quadraticCurveTo(x - m(0.26), gy - m(1.0), x - m(0.2), gy - m(0.86)); g.stroke();
  g.beginPath(); g.moveTo(x + m(0.1), gy - m(1.14)); g.quadraticCurveTo(x + m(0.24), gy - m(1.02), x + m(0.18), gy - m(0.86)); g.stroke();
  // the helmet: a white shell, the gold visor, the horizon in it
  const hy = gy - m(1.74), R = m(0.2);
  g.strokeStyle = line; g.lineWidth = 1.2;
  const hg = g.createRadialGradient(x - R * 0.4, hy - R * 0.4, R * 0.1, x, hy, R * 1.1); hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#c2c7cf');
  g.fillStyle = hg; g.beginPath(); g.arc(x, hy, R, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = red; g.fillRect(x - R * 0.12, hy - R * 0.99, R * 0.24, R * 0.3);
  const vg = g.createLinearGradient(x - R, hy - R, x + R, hy + R); vg.addColorStop(0, '#fff0b8'); vg.addColorStop(0.4, '#d9a233'); vg.addColorStop(1, '#6b470c');
  g.fillStyle = vg; g.beginPath(); g.ellipse(x, hy + R * 0.06, R * 0.74, R * 0.62, 0, 0, TAU); g.fill(); g.stroke();
  g.save(); g.beginPath(); g.ellipse(x, hy + R * 0.06, R * 0.74, R * 0.62, 0, 0, TAU); g.clip();
  g.fillStyle = 'rgba(20,14,4,0.55)'; g.fillRect(x - R, hy - R, 2 * R, R * 0.9);
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(x - R * 0.34, hy - R * 0.2, R * 0.12, R * 0.2, -0.5, 0, TAU); g.fill();
  g.restore();
  // the gloves, open once they have let go
  for (const q of gloves) {
    g.fillStyle = '#aab0ba'; g.strokeStyle = line; g.lineWidth = 1;
    g.beginPath(); g.arc(q.x, q.y, m(0.085), 0, TAU); g.fill(); g.stroke();
    if (open) { g.strokeStyle = '#8a909a'; g.lineWidth = m(0.035); for (const a of [-0.9, -0.3, 0.3]) { g.beginPath(); g.moveTo(q.x + q.sgn * m(0.05), q.y + m(0.02)); g.lineTo(q.x + q.sgn * (m(0.05) + Math.cos(a) * m(0.1)), q.y + m(0.02) + Math.sin(a) * m(0.1)); g.stroke(); } }
  }
  g.restore();
  return gloves;
}

/** The landing craft in the middle distance, its feet at (x, gy), s px tall. */
function lander(g, x, gy, s) {
  g.save(); g.translate(x, gy);
  g.strokeStyle = '#8f7f3e'; g.lineWidth = Math.max(1.5, s * 0.035);
  for (const dx of [-0.52, 0.52]) { g.beginPath(); g.moveTo(dx * s * 0.55, -s * 0.36); g.lineTo(dx * s, 0); g.stroke(); g.beginPath(); g.ellipse(dx * s, 0, s * 0.09, s * 0.025, 0, 0, TAU); g.fillStyle = '#a79a62'; g.fill(); }
  const dg = g.createLinearGradient(-s * 0.4, 0, s * 0.4, 0); dg.addColorStop(0, '#e6cf78'); dg.addColorStop(1, '#8e7a34');
  g.fillStyle = dg; g.beginPath(); g.moveTo(-s * 0.38, -s * 0.2); g.lineTo(-s * 0.3, -s * 0.46); g.lineTo(s * 0.3, -s * 0.46); g.lineTo(s * 0.38, -s * 0.2); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(40,36,16,0.6)'; g.lineWidth = 1; g.stroke();
  const ag = g.createLinearGradient(-s * 0.3, 0, s * 0.3, 0); ag.addColorStop(0, '#e9ecf0'); ag.addColorStop(1, '#868c97');
  g.fillStyle = ag; g.beginPath(); g.moveTo(-s * 0.26, -s * 0.46); g.lineTo(-s * 0.3, -s * 0.7); g.lineTo(-s * 0.14, -s * 0.92); g.lineTo(s * 0.16, -s * 0.92); g.lineTo(s * 0.3, -s * 0.7); g.lineTo(s * 0.26, -s * 0.46); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#2b3038'; g.beginPath(); g.moveTo(-s * 0.1, -s * 0.74); g.lineTo(-s * 0.02, -s * 0.84); g.lineTo(s * 0.08, -s * 0.74); g.closePath(); g.fill();
  g.strokeStyle = '#b9bec7'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(s * 0.05, -s * 0.92); g.lineTo(s * 0.05, -s * 1.12); g.stroke();
  g.beginPath(); g.arc(s * 0.05, -s * 1.14, s * 0.06, Math.PI, TAU); g.stroke();
  g.restore();
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'moondrop') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), L = labels(), E = env(), phone = w < 520;
  const waiting = pending();
  const t = fired && !waiting ? clamp(tRaw, 0, f.tMax) : 0;
  // the sky is black in either theme: words on it are light, and in the day theme have no pale halo
  const INK = '#f3f1ee', sky = E.night ? {} : { bg: false };
  const HUD = hudBoxes(w, 2);
  for (const b of HUD) L.reserve(b);

  // ── the frame: the astronaut, an arm's reach either side, and the drop
  const box = { xLo: -1.9, xHi: 1.9, yLo: 0, yHi: Math.max(2.5, f.h * 1.16) };
  const band = phone ? 74 : 96;
  const area = { left: 10, right: w - 10, top: phone ? 130 : 96, bottom: h - band };
  const F = fitSide(box, area, { sky: 1 });
  const { X, Y, k } = F, gy = Y(0), cx = X(0);
  rig.map = { gy, k };

  // ── the sky: black, with the stars and the Earth
  const sk = g.createLinearGradient(0, 0, 0, gy); sk.addColorStop(0, '#04050a'); sk.addColorStop(1, '#0c0e16');
  g.fillStyle = sk; g.fillRect(0, 0, w, gy);
  const r = rng(77);
  for (let i = 0; i < 110; i++) { const sx = r() * w, sy = r() * gy * 0.92, sr = r() < 0.12 ? 1.3 : 0.7; g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.6})`; g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill(); }
  const ex = w * (phone ? 0.74 : 0.8), ey = Math.max(150, gy * 0.3), er = clamp(w * 0.03, 16, 30);
  const eg = g.createRadialGradient(ex - er * 0.3, ey - er * 0.3, er * 0.1, ex, ey, er); eg.addColorStop(0, '#9cc3ee'); eg.addColorStop(1, '#2f5f9e');
  g.fillStyle = eg; g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.clip();
  g.fillStyle = 'rgba(245,250,255,0.8)'; for (const [dx, dy, rx, ry] of [[-0.3, -0.3, 0.5, 0.14], [0.2, 0.1, 0.6, 0.12], [-0.1, 0.5, 0.5, 0.1]]) { g.beginPath(); g.ellipse(ex + dx * er, ey + dy * er, rx * er, ry * er, -0.4, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(4,5,10,0.72)'; g.beginPath(); g.arc(ex + er * 0.55, ey + er * 0.25, er * 1.05, 0, TAU); g.fill();
  g.restore();

  // ── the Apennine front: rounded, sunlit from the left, and the plain
  const hill = (base, hh, seed, c0, c1) => {
    const q = rng(seed); g.beginPath(); g.moveTo(-20, base);
    let x = -20; while (x < w + 60) { const ww = 160 + q() * 260, ht = hh * (0.4 + q() * 0.6); g.quadraticCurveTo(x + ww * 0.5, base - ht * 2, x + ww, base - ht * 0.12 * q()); x += ww; }
    g.lineTo(w + 60, base); g.closePath();
    const gg = g.createLinearGradient(0, base - hh, 0, base); gg.addColorStop(0, c0); gg.addColorStop(1, c1); g.fillStyle = gg; g.fill();
  };
  hill(gy, Math.min(120, gy * 0.26), 3, '#a9abb1', '#5e6068');
  hill(gy, Math.min(60, gy * 0.13), 8, '#8d8f96', '#55575f');
  const gg = g.createLinearGradient(0, gy, 0, h); gg.addColorStop(0, '#8b8d94'); gg.addColorStop(0.2, '#a5a7ad'); gg.addColorStop(1, '#6c6e75');
  g.fillStyle = gg; g.fillRect(0, gy, w, h - gy);
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, gy, w, 1.5);
  // craters, stones and their long shadows; the bootprints out to where they stand
  const q = rng(19);
  for (let i = 0; i < 12; i++) {
    const px = q() * w, py = gy + 12 + q() * (h - gy - 18), rx = 14 + q() * 46, ry = rx * 0.2;
    g.fillStyle = 'rgba(30,32,40,0.30)'; g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(235,236,240,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(px, py + 1, rx, ry, 0, 0.1, Math.PI - 0.1); g.stroke();
  }
  for (let i = 0; i < 16; i++) { const px = q() * w, py = gy + 6 + q() * (h - gy - 10), s = 2 + q() * 4; g.fillStyle = 'rgba(30,32,40,0.45)'; g.beginPath(); g.ellipse(px + s * 1.6, py + 1, s * 2, s * 0.4, 0, 0, TAU); g.fill(); g.fillStyle = '#b9bbc1'; g.beginPath(); g.ellipse(px, py, s, s * 0.7, 0, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(40,42,50,0.42)';
  for (let i = 0; i < 9; i++) { const bx = cx - k * 0.2 - i * k * 0.26, by = gy + 10 + i * 5 + (i % 2) * 7; g.beginPath(); g.ellipse(bx, by, k * 0.07, k * 0.022, -0.15, 0, TAU); g.fill(); }
  // the lander, back along the tracks
  // the lander, far back on the rise: small, because it is a long way off
  if (!phone) lander(g, w * 0.13, gy - Math.min(34, gy * 0.05), clamp(k * 0.4, 52, 84));

  // ── the astronaut, and what was in the gloves
  const released = !waiting && fired && (t > 0 || rig.phase === 'falling' || rig.phase === 'done');
  const gloves = astronaut(g, cx, gy, k, clamp(f.h, REACH[0], REACH[1]), released);
  const y = f.y(t), yy = Y(y);
  const HL = clamp(k * 0.38, 54, 110), FL = clamp(k * 0.3, 44, 90);
  const hx = gloves[0].x, fx = gloves[1].x;
  rig.hits = [{ x: hx, y: Y(f.h) - HL * 0.5 }, { x: fx, y: Y(f.h) - FL * 0.5 }];

  // the same pair at the Earth's g, faint, a little further out
  if (!f.onEarth && released) {
    const ye = Y(f.yEarth(t)), off = k * 0.3;
    hammer(g, hx - off, ye, HL, 0.3); feather(g, fx + off, ye, FL, 0.3);
    g.save(); g.setLineDash([3, 5]); g.strokeStyle = withAlpha(P.second, 0.8); g.lineWidth = 1.2; g.beginPath(); g.moveTo(hx - off - 14, ye); g.lineTo(hx - off + 14, ye); g.moveTo(fx + off - 14, ye); g.lineTo(fx + off + 14, ye); g.stroke(); g.restore();
    L.add(T`"at the Earth’s g:" ${d2(Math.min(t, f.TE))} [s]`, hx - off - 20, Math.min(ye, gy - 16) - HL * 0.5, { color: withAlpha(INK, 0.72), size: 13, weight: 700, align: 'right', pri: 4, maxPush: 40, ...sky });
  }

  // level: one line through both, all the way down
  g.save(); g.setLineDash([6, 5]); g.strokeStyle = P.mark; g.lineWidth = 1.6; g.beginPath(); g.moveTo(hx - HL * 0.3, yy); g.lineTo(fx + FL * 0.3, yy); g.stroke(); g.restore();
  // the height it is let go from, and how far they have come down
  const rx = fx + (phone ? 34 : 64);
  g.save(); g.strokeStyle = withAlpha(P.ink, 0.5); g.setLineDash([3, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(fx + FL * 0.3, Y(f.h)); g.lineTo(rx + 14, Y(f.h)); g.stroke(); g.restore();
  if (released && Y(f.h) < yy - 12) {
    arrow(g, rx, Y(f.h), rx, yy, { color: P.disp, width: 2.6, head: 9 });
    L.add(T`${d2(f.fallen(t))} [m] "fallen"`, rx + 10, (Y(f.h) + yy) / 2, { color: P.disp, size: 13, weight: 700, pri: 6, maxPush: 20, ...sky });
  } else if (!released) {
    g.save(); g.strokeStyle = P.disp; g.lineWidth = 2; g.beginPath(); g.moveTo(rx, gy); g.lineTo(rx, Y(f.h)); g.moveTo(rx - 5, gy); g.lineTo(rx + 5, gy); g.moveTo(rx - 5, Y(f.h)); g.lineTo(rx + 5, Y(f.h)); g.stroke(); g.restore();
    L.add(T`h = ${d2(f.h)} [m]`, rx + 10, (gy + Y(f.h)) / 2, { color: P.disp, size: 14, weight: 700, pri: 8, ...sky });
  }

  // ── the two of them, and their dust
  if (released && t >= f.tMax - 1e-9) {
    const age = rig.phase === 'done' ? (now() - rig.at) / 1000 : 0.25;
    for (const [dx, sd] of [[hx, 31], [fx, 37]]) dust(g, dx, gy + 2, Math.max(age, 0.001), 1.2, { color: '#d5d7dc', size: 0.9, n: 12, seed: sd });
    L.add(T`"together, after" ${num(f.T, 2)} [s]`, cx, gy + (phone ? 30 : 44), { color: P.mark, size: 16, weight: 800, align: 'center', pri: 10 });
  }
  // on the ground they lie where they fell
  const lain = released && t >= f.tMax - 1e-9;
  hammer(g, hx, lain ? yy - 3 : yy, HL, 0, lain ? 1.42 : 0); feather(g, fx, lain ? yy - 2 : yy, FL, 0, lain ? -1.5 : 0);
  if (released && t > 0 && t < f.tMax - 1e-9) {
    const vl = clamp((f.speed(t) / Math.max(f.v, 1e-9)) * k * 0.34, 0, k * 0.34);
    if (vl > 10) {
      for (const ax of [hx + HL * 0.34, fx - FL * 0.3]) arrow(g, ax, yy - HL * 0.3, ax, yy - HL * 0.3 + vl, { color: P.vel, width: 2.6, head: 9 });
      L.add(T`${d2(f.speed(t))} [m s^-1]`, hx - HL * 0.3, yy - HL * 0.2 + vl * 0.5, { color: P.vel, size: 13, weight: 700, align: 'right', pri: 6, maxPush: 20, ...sky });
    }
    noteMover(g, hx, yy - HL * 0.5, 30, { strong: true });
    noteMover(g, fx, yy - FL * 0.5, 30, { strong: true });
  }
  // each one's name goes down with it
  if (!lain) {
    L.add(T`"hammer," ${num(f.mh, 2, { trim: true })} [kg]`, hx, yy - HL - 18, { color: INK, size: 13, weight: 700, align: 'center', pri: 5, maxPush: 20, ...sky });
    L.add('feather', fx, yy - FL - 18, { color: INK, size: 13, weight: 700, align: 'center', pri: 5, maxPush: 20, ...sky });
  }

  // ── the student's turn
  if (rig.phase === 'armed') {
    const bob = Math.sin(now() / 300) * 3, py = phone ? 112 : 124;
    L.add('Take hold of them, lift, and let go', w / 2, py + bob, { color: INK, size: phone ? 15 : 17, weight: 800, align: 'center', pri: 10, ...sky });
    L.add(phone ? 'drag either one' : 'drag either one, or press Space to drop them', w / 2, py + 26 + bob, { color: withAlpha(INK, 0.7), size: 13, weight: 600, align: 'center', pri: 9, ...sky });
  } else if (rig.phase === 'held') {
    L.add('Let go', w / 2, phone ? 112 : 124, { color: INK, size: 18, weight: 800, align: 'center', pri: 10, ...sky });
  }

  L.draw(g, w, h);
  unview(g);
  return null;
}
