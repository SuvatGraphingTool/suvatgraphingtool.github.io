import { TAU, clamp, smooth, hall } from './parts.js';

/* ── the longer road wins ──────────────────────────────────────────────── */
export const box = () => ({ x0: -2.65, x1: 2.5, y0: -0.05, y1: 2.25 });
/** The two lanes, how big the cars are (of the racing car's own size), and the gate: one for the 3D and the flat view. */
export const LANES = { blue: 0.21, red: -0.21, wide: 0.26 }, CAR = 0.46, BASE = 0.235 * CAR, GATE = { s: 0.52 * CAR + 0.015, ring: 0.62 };
/** How high a road is at x, and the ground its two axles stand on: where the car is and how it leans. */
export const heightAt = (S, x) => { const p = S.find((q) => x < q.xb) || S[S.length - 1]; return p.ya + ((x - p.xa) / (p.xb - p.xa)) * (p.yb - p.ya); };
export function pose(S, x) { const a = heightAt(S, x - BASE), b = heightAt(S, x + BASE); return { x, y: (a + b) / 2, lean: Math.atan2(b - a, 2 * BASE) }; }
export const gateUp = (f, t, armed, p) => (armed ? 0.03 * p : 0.03 + 0.30 * smooth(t / (f.wait * 0.8)));
const gateFoot = (f) => { const x = f.x0 + GATE.s; return [x, heightAt(f.A, x)]; };
export function cord(f, p, t, armed) { const [x, y] = gateFoot(f), up = gateUp(f, t, armed, p); return { pts: [[x, y + 0.17 + up, 0], [x, y + GATE.ring, 0], [x, y + GATE.ring + 0.03 + 0.26 * clamp(p, 0, 1.1), 0]], hang: [0, 1, 0], dir: [0, 1, 0], travel: 0.26, size: 1.35 }; }
export function flat(g, f, t, S) {
  hall(g, S); const { X, Y, k, armed } = S, go = armed ? 0 : t, road = (A, c) => { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#6b4526'; g.lineWidth = Math.max(5, 0.05 * k); g.beginPath(); A.forEach((p, i) => { if (!i) g.moveTo(X(p.xa - 0.22), Y(heightAt(A, p.xa - 0.22) - 0.02)); g.lineTo(X(p.xb), Y(p.yb - 0.02)); }); g.stroke(); g.strokeStyle = c; g.lineWidth = Math.max(2.5, 0.018 * k); g.stroke(); };
  g.strokeStyle = '#2a3036'; g.lineWidth = Math.max(2, 0.02 * k); for (const x of [-2.2, -1.5, -0.75, 0, 0.75, 1.5]) { const y = Math.min(heightAt(f.A, x), heightAt(f.B, x)) - 0.03; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(0)); g.stroke(); }
  road(f.A, '#d0412f'); road(f.B, '#2f7fe0'); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(X(f.end), Y(f.level)); g.lineTo(X(f.end), Y(f.level + 0.5)); g.stroke(); g.setLineDash([]);
  { const [x, y] = gateFoot(f), op = gateUp(f, t, armed, S.tug || 0); g.strokeStyle = '#9a6a3c'; g.lineWidth = Math.max(3, 0.03 * k); g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(y + GATE.ring - 0.05)); g.stroke(); g.strokeStyle = '#ffd666'; g.lineWidth = Math.max(4, 0.035 * k); g.beginPath(); g.moveTo(X(x), Y(y + 0.02 + op)); g.lineTo(X(x), Y(y + 0.16 + op)); g.stroke(); }
  for (const [A, q, c] of [[f.A, f.red(go), '#d0412f'], [f.B, f.blue(go), '#2f7fe0']]) { const p = pose(A, q.x), s = CAR * k; g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(-p.lean); g.fillStyle = c; g.beginPath(); g.moveTo(-0.38 * s, -0.10 * s); g.lineTo(-0.36 * s, -0.26 * s); g.lineTo(-0.05 * s, -0.30 * s); g.lineTo(0.34 * s, -0.24 * s); g.lineTo(0.38 * s, -0.10 * s); g.closePath(); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.stroke(); for (const x of [-0.25, 0.22]) { g.fillStyle = '#1b1c1f'; g.beginPath(); g.arc(x * s, -0.095 * s, 0.095 * s, 0, TAU); g.fill(); g.fillStyle = '#d9dee4'; g.beginPath(); g.arc(x * s, -0.095 * s, 0.045 * s, 0, TAU); g.fill(); } g.restore(); }
}
export function over(g, f, t, S) {
  const { at, w, h, phone, L, num, T, armed } = S, go = armed ? 0 : t, c = f.clock(go), gold = '#ffe08a', BLUE = '#8cc4ff', RED = '#ffa391', size = phone ? 13 : 16, z = (n) => (S.flat ? 0 : LANES[n]);
  const cars = [['blue', f.B, f.blue(go), BLUE, f.TB, 'blue car'], ['red', f.A, f.red(go), RED, f.TA, 'red car']];
  // where each has been, every tenth of a second: far apart is fast
  if (!armed) for (const [n, A, , col, end] of cars) { g.save(); g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.5; for (let s = 0; s < Math.min(c, end); s += 0.1) { const q = f.on(A, s), p = at(q.x, q.y + 0.012, z(n)); if (!p.seen) continue; g.beginPath(); g.arc(p.x, p.y, phone ? 3 : 4.6, 0, TAU); g.fill(); g.stroke(); } g.restore(); }
  for (const [n, A, q, col, end, name] of cars) {
    const p = pose(A, q.x), a = at(p.x, p.y + 0.30 * CAR, z(n)), home = c >= end; if (!a.seen) continue; S.noteMover(g, a.x, a.y, 18, { strong: true });
    const first = home && end === Math.min(f.TA, f.TB); L.add(armed ? name : home ? `${n} ${T`${num(end, 2)} [s]`}${first ? ' · first' : ''}` : T`${num(q.v, 1)} [m s^-1]`, a.x, a.y - (n === 'red' && home ? 48 : 22), { color: first ? gold : col, size: first ? size + 4 : size, weight: 800, align: 'center', pri: first ? 10 : 9, maxPush: 40 });
  }
  if (S.done && !f.hill) { const p = f.B[3], m = at((p.xa + p.xb) / 2, p.ya, z('blue')); if (m.seen) L.add('dots far apart: it was going faster', m.x, m.y + 24, { color: BLUE, size, weight: 700, align: 'center', pri: 6, maxPush: 20 }); }
  { const p = at(f.end, f.level + 0.62, 0); if (p.seen && !S.done) L.add('finish', p.x, p.y, { color: '#ffffff', size: phone ? 13 : 14, weight: 700, align: 'center', pri: 6, maxPush: 14 }); }
  // how fast each is going now, against one another
  const W = phone ? 190 : 250, H = 112, x = S.cardX(W), y = phone ? h - H - 48 : 92, bw = W - 28, top = Math.max(f.B[2].v, f.uEnd) * 1.05;
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('Speed now', x + 14, y + 20);
  cars.forEach(([, A, q, col, end, name], i) => { const Y = y + 46 + i * 32, v = c >= end ? A[A.length - 1].u : q.v; g.textAlign = 'left'; g.font = `600 13px ${S.FONT}`; g.fillStyle = '#ffffff'; g.fillText(name, x + 14, Y); g.textAlign = 'right'; g.font = `800 13px ${S.FONT}`; g.fillText(T`${num(v, 1)} [m s^-1]`, x + W - 14, Y); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 14, Y + 10, bw, 8); g.fillStyle = col; g.fillRect(x + 14, Y + 10, (bw * Math.min(v, top)) / top, 8); });
  g.restore(); L.reserve({ x, y, w: W, h: H });
}
