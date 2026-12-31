// pullcord.js — the string an experiment is set off by, pulled by the student and by nobody in the picture.
//
// It is the bullet experiment's string (stringrig.js) for any stage: a wooden handle on a cord. Take hold of it, pull it
// the way it goes, and at the end of its travel the catch trips: that frame is t = 0. Let go too soon and it runs back.
// The stage says where it is, in the scene's metres (at(f, p): { pts: the cord from the catch to the handle, hang: which
// way the handle points, dir: which way it is pulled, travel: how far }), and the 3D and the flat view both draw it
// from that. Staging, not physics (rule 4): nothing about the motion is worked out from it.

import { clamp } from './util.js';

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export const create = () => ({ p: 0, v: 0, held: false, want: 0, from: 0, took: 0, w: 0, wv: 0, off: false, by: null });
export function grab(C, x, y) { C.held = true; C.took = 0; C.from = now(); C.by = { x, y, p: C.p }; }
/** Where the pointer is: how far that is along the way it is pulled, on the screen. `way`: { x, y } in px for the whole travel. */
export function drag(C, x, y, way) {
  const l2 = way.x * way.x + way.y * way.y, l = Math.sqrt(l2), dx = x - C.by.x, dy = y - C.by.y;
  // (seen nearly end on it would take no pull at all: never less than 50 px for the whole of it)
  const k = Math.max(l2, 50 * l) || 1; C.want = clamp(C.by.p + (dx * way.x + dy * way.y) / k, 0, 1.15);
  // (how long the pull itself took, from a tenth of the way out to the end: an experiment can ask how hard the hand was)
  if (C.want < 0.1) { C.from = now(); C.took = 0; } else if (C.want >= 0.95 && !C.took) C.took = Math.max(0.03, (now() - C.from) / 1000); C.wv += ((dx * -way.y + dy * way.x) / (l || 1)) * 0.02;
}
export function letGo(C) { if (!C.held) return; C.held = false; C.by = null; C.want = 0; C.wv += 9 * C.p; }
/** One step. True on the frame it trips. */
export function step(C, dt) {
  const k = C.held || C.auto ? 520 : 240, d = C.held || C.auto ? 40 : 15; if (C.auto) C.want = Math.min(1.12, C.want + dt * 1.9);
  for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; i < n; i++) { C.v += (k * ((C.off && !C.held ? 0 : C.want) - C.p) - d * C.v) * h; C.p += C.v * h; if (C.p < 0) { C.p = 0; C.v = Math.abs(C.v) * 0.3; } C.wv += (-900 * C.w - 6 * C.wv) * h; C.w = clamp(C.w + C.wv * h, -1, 1); }
  if (!C.off && C.p >= 0.97) { C.off = true; C.held = C.auto = false; C.by = null; C.want = 0; C.wv += 14; return true; }
  return false;
}
export const moving = (C) => C.held || C.auto || C.p > 0.002 || Math.abs(C.v) > 0.01 || Math.abs(C.w) > 0.004;

/** The cord and its handle, flat. `to(x, y, z)` → the screen; `s` px to a metre there. */
export function flat(g, R, to, w = 0) {
  const P = R.pts.map((q) => to(...q)), e = P.at(-1), h = to(...R.pts.at(-1).map((v, i) => v + R.hang[i] * 0.15 * R.size)), n = P.length; if (P.some((q) => !(q.s > 0))) return;
  g.save(); g.lineCap = g.lineJoin = 'round';
  for (const [c, lw] of [['rgba(0,0,0,0.45)', 6], ['#f1ece2', 3.4]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(P[0].x, P[0].y); for (let i = 1; i < n; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, k = i === n - 1 ? w * 14 : 0; g.quadraticCurveTo((a.x + b.x) / 2 - ((b.y - a.y) / l) * k, (a.y + b.y) / 2 + ((b.x - a.x) / l) * k, b.x, b.y); } g.stroke(); }
  const L = Math.max(Math.hypot(h.x - e.x, h.y - e.y), 26), W = Math.max(7, L * 0.30); g.translate(e.x, e.y); g.rotate(Math.atan2(h.y - e.y, h.x - e.x));
  const G = g.createLinearGradient(0, -W / 2, 0, W / 2); G.addColorStop(0, '#fffdf6'); G.addColorStop(1, '#c9beaa'); g.fillStyle = G; g.strokeStyle = 'rgba(30,20,14,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(0, -W / 2, L, W, W * 0.42); g.fill(); g.stroke();
  g.fillStyle = '#c8382a'; for (const x of [0, L * 0.74]) { g.beginPath(); g.roundRect(x, -W * 0.56, L * 0.26, W * 1.12, W * 0.3); g.fill(); g.stroke(); }
  g.restore();
}
