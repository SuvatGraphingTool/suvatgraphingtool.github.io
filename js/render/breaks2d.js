// breaks2d.js — a thing breaking, side on: the same pieces as the 3D's, from the same calculation (js/scene/breaking.js).
// What broke is its own flat drawing cut up; a pane or a wall across the way is seen edge on, and its pieces go as they do in 3D.
import { drawFlat, flatOf } from './flat.js';
import { objectOf } from '../scene/objects.js';
import { AFTER, INSIDE, crashBits, crashOf, blowOf, blown, paneBits, paneThrown, rng, thrown } from '../scene/breaking.js';
import { panesOf } from '../scene/panes.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TAU = Math.PI * 2, fin = Number.isFinite;

/** everything that breaks in a solved scene: { panes, blows: { id: blow }, end, goes(id) } */
export function breaksIn(res) {
  const S = res.scene || {}, run = res.run, g = res.compiled?.world?.g || S.g || 9.8, panes = panesOf(S, run, g), blows = {};
  for (const t of S.things || []) { let spec = null; try { spec = objectOf(t.is || t.id, t.look); } catch { /* none */ } const b = blowOf(run, t.id, { spec, thing: t, words: res.words || '' }); if (b && spec && flatOf(spec)) blows[t.id] = { ...b, g, spec, inside: INSIDE(t.is || t.id) }; }
  const crash = crashOf(S, run); if (crash) crash.bits = crashBits(crash, { g });
  const ends = [...(crash ? [crash.t + AFTER] : []), ...panes.map((q) => q.t + AFTER), ...Object.values(blows).map((b) => b.t + (b.air ? 2.2 : AFTER))], end = ends.length ? Math.max(...ends) : 0;
  return ends.length ? { panes, blows, crash, end, goes: (id) => (run.end > 1e-6 ? run.end : end) } : null;
}

const cutUp = new WeakMap();
/** the pieces of a thing's side view: cells round n middles, over w × h (0 at the middle of its foot) */
function cellsOf(spec, w, h) {
  if (cutUp.has(spec)) return cutUp.get(spec);
  const r = rng(13), n = 15, S = Array.from({ length: n }, (_, i) => [((i % 3) + 0.15 + 0.7 * r()) * (w / 3) - w / 2, (Math.floor(i / 3) + 0.15 + 0.7 * r()) * (h / 5)]), m = 0.06 * Math.max(w, h), out = S.map((s, i) => {
    let P = [[-w / 2 - m, -m], [w / 2 + m, -m], [w / 2 + m, h + m], [-w / 2 - m, h + m]];
    S.forEach((q, j) => { if (i === j || !P.length) return; const a = [q[0] - s[0], q[1] - s[1]], c = (q[0] ** 2 + q[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2, f = (p) => a[0] * p[0] + a[1] * p[1] - c, Q = [];
      for (let u = 0; u < P.length; u++) { const A = P[u], B = P[(u + 1) % P.length], fa = f(A), fb = f(B); if (fa <= 0) Q.push(A); if ((fa < 0) !== (fb < 0)) { const z = fa / (fa - fb); Q.push([A[0] + (B[0] - A[0]) * z, A[1] + (B[1] - A[1]) * z]); } } P = Q; });
    return { mid: s, poly: P }; }).filter((c) => c.poly.length > 2);
  cutUp.set(spec, out); return out;
}
const kept = new WeakMap();

/** a thing in pieces, `age` seconds after the blow. k2: pixels to a metre of the drawing (never too small to see); k: of the scene */
export function drawBroken(g, spec, blow, age, X, Y, k2, k) {
  const f = flatOf(spec); if (!f) return; const w = f.hi[0] - f.lo[0], h = f.hi[1] - f.lo[1], q = k2 / k, cells = cellsOf(spec, w, h);
  let fly = kept.get(blow); if (!fly || fly.q !== q) {
    const r = rng(29), opt = { g: blow.g, floor: blow.floor, e: blow.how === 'splat' ? 0.02 : 0.28, mu: blow.how === 'splat' ? 1.4 : 0.55 }, R = Math.max(w, h) / 2;
    fly = { q, bits: cells.map((c) => { const o = [c.mid[0] / R, (c.mid[1] - h / 2) / R, 0]; return { at: thrown([blow.p[0] + c.mid[0] * q, blow.p[1] + c.mid[1] * q, 0], blown(o, blow.v, r, blow.how), opt).at, spin: (r() - 0.5) * 16 }; }),
      dust: Array.from({ length: 26 }, () => thrown([blow.p[0] + (r() - 0.5) * w * q, blow.p[1] + r() * h * q * 0.5, 0], blown([(r() - 0.5) * 2.4, 0.4 + r(), 0], blow.v, r, blow.how), opt).at) }; kept.set(blow, fly);
  }
  const big = Math.max(w, h) * k2, cx = X(blow.p[0]), cy = Y(blow.p[1]) - (h * k2) / 2, main = f.list.reduce((a, b) => (b.polys.length > (a?.polys.length || 0) ? b : a), null)?.colour || '#c8553d';
  if (blow.how === 'splat') { g.save(); g.fillStyle = blow.inside || main; g.globalAlpha = 0.9; g.beginPath(); g.ellipse(cx, Y(blow.floor), big * 1.3 * Math.min(1, Math.sqrt(age / 0.25)), Math.max(3, big * 0.1), 0, 0, TAU); g.fill(); g.restore(); }
  if (blow.how === 'burst') puff(g, cx, cy, big * 0.5, age);
  cells.forEach((c, i) => {
    const s = fly.bits[i].at(age), turn = fly.bits[i].spin * Math.min(s.turn, 0.8);
    g.save(); g.translate(X(s.p[0]), Y(s.p[1]) - (s.down ? 2 : 0)); g.rotate(turn); g.beginPath(); c.poly.forEach(([x, y], j) => { const a = (x - c.mid[0]) * k2, b = -(y - c.mid[1]) * k2; if (j) g.lineTo(a, b); else g.moveTo(a, b); }); g.closePath(); g.clip();
    drawFlat(g, spec, -c.mid[0] * k2, c.mid[1] * k2, k2, { width: 0.4, line: 'rgba(0,0,0,0)' }); g.strokeStyle = 'rgba(25,22,18,0.28)'; g.lineWidth = clamp(big * 0.02, 0.8, 1.6); g.stroke(); g.restore();
  });
  g.save(); g.fillStyle = main; for (const d of fly.dust) { const s = d(age); g.beginPath(); g.arc(X(s.p[0]), Y(s.p[1]) - 1, Math.max(1.2, big * 0.022), 0, TAU); g.fill(); } g.restore();
}

/** something going off: the flash, the fire, the smoke */
function puff(g, x, y, big, age) {
  g.save();
  for (let i = 0; i < 9; i++) { const u = age / 2.1; if (u >= 1) break; const a = i * 2.4, d = big * 1.8 * (1 - Math.exp(-3 * u)); g.globalAlpha = 0.5 * (1 - u); g.fillStyle = i % 2 ? '#6f6a66' : '#8b8681'; g.beginPath(); g.arc(x + Math.cos(a) * d, y - Math.abs(Math.sin(a)) * d * 0.9, big * (0.35 + 0.8 * Math.sqrt(u)), 0, TAU); g.fill(); }
  for (const [c, dur, r] of [['#ff8a2b', 0.45, 1.9], ['#ffd873', 0.16, 2.4]]) { const u = age / dur; if (u < 1) { g.globalAlpha = 1 - u; g.fillStyle = c; g.beginPath(); g.arc(x, y, big * r * (0.4 + 0.6 * Math.sqrt(u)), 0, TAU); g.fill(); } }
  g.restore();
}

const thrownBits = new WeakMap();
/** a window in its wall, or a brick wall, edge on at x: whole until it is struck, then gone through */
export function drawPane(g, q, t, X0, Y0, k0) {
  // (a car a long way off is drawn larger than life, never too small to see: its wall with it)
  const k = q.wheels ? Math.max(k0, 11) : k0, X = (x) => X0(q.x) + (x - q.x) * k, Y = (y) => Y0(q.floor) - (y - q.floor) * k;
  const brick = q.is === 'brick', age = t - q.t, x = X(q.x), top = Y(q.y0 + q.H), foot = Y(q.y0), way = Math.sign(q.v) || 1, T = Math.max(brick ? 12 : 9, k * 0.2);
  let B = thrownBits.get(q); if (!B) { const r = rng(17); B = paneBits({ W: q.W, H: q.H, z0: 0, y0: q.yHit - q.y0, is: brick ? 'brick' : 'glass', hole: q.hole }).filter((b) => !brick || Math.abs(b.mid[0]) < 0.24).map((b) => (brick && b.mid[1] > q.yHit - q.y0 ? { ...b, stays: false } : b)).map((b) => ({ ...b, fly: b.stays ? null : paneThrown(b, { x: q.x, y0: q.y0, z0: 0, yHit: q.yHit, v: q.v, g: q.g, floor: q.floor, r, is: brick ? 'brick' : 'glass' }), spin: (r() - 0.5) * 12 })); thrownBits.set(q, B); }
  g.save();
  if (!q.free && !brick) {   // the wall it is in, cut through: under the sill, over the lintel
    const yb = Y(q.floor), yt = Y(q.y0 + q.H + 0.75); g.fillStyle = '#cdbfa6'; g.strokeStyle = 'rgba(60,48,34,0.9)'; g.lineWidth = 1.5; for (const [a, b] of [[yt, top], [foot, yb]]) { if (b - a < 1) continue; g.fillRect(x - T / 2, a, T, b - a); g.strokeRect(x - T / 2, a, T, b - a); }
    g.fillStyle = '#f3f1ea'; for (const y of [top - 1, foot - 3]) { g.fillRect(x - T * 0.8, y, T * 1.6, 5); g.strokeRect(x - T * 0.8, y, T * 1.6, 5); }
  }
  const col = ['#a8543a', '#b5623f', '#9a4a34', '#bd6e4b'];
  if (brick) for (const [i, b] of B.entries()) {
    const s = b.fly && age > 0 ? b.fly.at(Math.max(0, age - b.fly.from)) : null, bh = (b.poly[2][1] - b.poly[0][1]) * k, one = Math.max(3, bh); if (!s && b.mid[0] < 0) continue;
    g.save(); g.fillStyle = col[i % 4]; g.strokeStyle = 'rgba(50,24,16,0.7)'; g.lineWidth = 0.8; g.translate(s ? X(s.p[0]) : x, s ? Y(s.p[1]) : Y(q.y0 + b.mid[1])); if (s && !s.down) g.rotate(b.spin * Math.min(s.turn, 0.9)); const L = s ? Math.max(T * 0.9, one * 1.6) : T; g.fillRect(-L / 2, -one / 2, L, one); g.strokeRect(-L / 2, -one / 2, L, one); g.restore();
  }
  else if (age <= 0) { g.fillStyle = 'rgba(120,190,215,0.75)'; g.strokeStyle = '#4f93ad'; g.lineWidth = 1.4; g.fillRect(x - 2.5, top + 3, 5, foot - top - 6); g.strokeRect(x - 2.5, top + 3, 5, foot - top - 6); }
  else for (const b of B) {
    if (b.stays) continue; const s = b.fly.at(Math.max(0, age - b.fly.from)), z = Math.max(0.05, Math.min(0.24, Math.sqrt(area(b.poly)))) * Math.max(k, 34), a = b.spin * Math.min(s.turn, 0.9);
    g.save(); g.translate(X(s.p[0]), Y(s.p[1]) - 1); g.rotate(s.down ? 0 : a); g.beginPath(); g.moveTo(-z * 0.6, 0); g.lineTo(z * 0.1, -z * (s.down ? 0.16 : 0.5)); g.lineTo(z * 0.6, z * (s.down ? 0 : 0.12)); g.closePath(); g.fillStyle = 'rgba(150,212,234,0.85)'; g.strokeStyle = '#3f86a2'; g.lineWidth = 1; g.fill(); g.stroke(); g.restore();
  }
  g.restore();
}
const area = (P) => { let a = 0; P.forEach((p, i) => { const n = P[(i + 1) % P.length]; a += p[0] * n[1] - n[0] * p[1]; }); return fin(a) ? Math.abs(a) / 2 : 0; };

/** the bits out of a head-on crash, side on */
export function drawCrash(g, c, t, X, Y, k) {
  const age = t - c.t; if (age <= 0) return; g.save();
  for (let i = 0; i < 5; i++) { const u = clamp(age / 2 - i * 0.05, 0, 1); g.globalAlpha = 0.35 * Math.sin(Math.PI * u); g.fillStyle = '#e9ecee'; g.beginPath(); g.arc(X(c.p[0]) + Math.cos(i * 2.4) * 8, Y(c.p[1]) - 14 - u * 26, 6 + 12 * u, 0, TAU); g.fill(); } g.globalAlpha = 1;
  for (const b of c.bits) { const q = b.at(age), z = Math.max(2, b.size * k * 1.4); g.save(); g.translate(X(q.p[0]), Y(q.p[1]) - 1); g.rotate(q.turn * 9); g.fillStyle = b.glass ? '#8ecbe0' : '#2b2f36'; g.beginPath(); g.moveTo(-z, 0); g.lineTo(0, -z * 0.8); g.lineTo(z, z * 0.3); g.closePath(); g.fill(); g.restore(); }
  g.restore();
}
