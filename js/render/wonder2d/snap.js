import { TAU, clamp, smooth, yard } from './parts.js';

/* ── which string snaps ────────────────────────────────────────────────── */
export const box = (f, t, armed) => ({ x0: -1.25, x1: 1.25, y0: 1.12 - (armed || !f.topGoes ? 0 : 1.17 * smooth(t, f.tA, f.tA + 0.7)), y1: 2.9 });
/** The two ends of the bottom string, from its knot under the ball to the hand's, and how far it bows between them while
    it is slack. It is pulled straight first; then it stretches; then one of the two is gone. */
export function line(f, p, t, armed) {
  const foot = 0.06, hung = f.y0 - f.R - 0.02, b = f.y0 - (armed ? 0 : f.down(t)) - f.R - 0.02, s = armed ? 0 : f.since(t), fell = 0.5 * 9.81 * s * s;
  let top = b, end = hung - (armed ? 0.17 + 0.33 * clamp(p, 0, 1.1) : f.low + f.drawn(t)), x = 0;
  if (s > 0) { end = Math.max(f.floor + foot + 0.05, end - fell - (f.topGoes ? 0 : 0.8 * s)); if (f.topGoes) x = -0.20 * smooth(0.34 - (b - end), 0, 0.3); else { top = Math.max(f.floor + foot + 0.09, b - 0.03 - fell - 0.8 * s); x = -0.10 * smooth(top - end, 0.4, 0.05); } }
  const d = Math.max(top - end, 0.02), bow = (2 / Math.PI) * Math.sqrt(Math.max(0, Math.max(d, 0.1) * (f.low - Math.min(d, f.low))));
  return { top, end, x, bow };
}
export function cord(f, p, t, armed) { const { top, end, x, bow } = line(f, p, t, armed), P = []; for (let i = 0; i <= 7; i++) { const u = i / 7; P.push([x * u - bow * Math.sin(Math.PI * u), top + (end - top) * u, 0]); } return { pts: P, hang: [0, -1, 0], dir: [0, -1, 0], travel: 0.33, size: 1.5 }; }
/** Where the top one has snapped: its middle. */
export const CUT = (f) => f.eye - f.L * 0.52;
export function flat(g, f, t, S) {
  yard(g, S, 'farm'); const { X, Y, k, armed } = S, go = armed ? 0 : t, y = f.y0 - f.down(go), cut = f.gone(go) && f.topGoes && !armed, rod = (pts, W, c) => { g.strokeStyle = c; g.lineWidth = Math.max(2, W * k); g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b)))); g.stroke(); };
  rod([[-1.23, 0.03], [-0.63, 0.03]], 0.06, '#2a3036'); rod([[-0.93, 0.05], [-0.93, 2.84]], 0.076, '#a8713e'); rod([[-1.02, 2.745], [0.10, 2.745]], 0.06, '#a8713e'); rod([[-0.90, 2.26], [-0.50, 2.72]], 0.028, '#2a3036'); rod([[0, 2.72], [0, f.eye]], 0.02, '#d7a44c');
  g.fillStyle = '#8a5a30'; g.fillRect(X(-0.36), Y(f.floor + 0.05), 0.72 * k, (f.floor + 0.05) * k); g.fillStyle = '#e0c48c'; g.fillRect(X(-0.32), Y(f.floor + 0.02), 0.64 * k, 0.03 * k);
  if (cut) { rod([[0, f.eye], [0.01, CUT(f)]], 0.007, '#f1ece2'); const e = smooth(f.since(go), f.tF * 0.8, f.tF); rod([[0, y + f.R + 0.02], [0.05 + 0.10 * e, y + f.R + 0.20 - 0.16 * e]], 0.007, '#f1ece2'); } else rod([[0, f.eye], [0, y + f.R + 0.02]], 0.007, '#f1ece2');
  const q = g.createRadialGradient(X(-0.03), Y(y + 0.04), 2, X(0), Y(y), f.R * k); q.addColorStop(0, '#a9b9cf'); q.addColorStop(0.5, '#4a5a72'); q.addColorStop(1, '#1f2836'); g.fillStyle = q; g.beginPath(); g.arc(X(0), Y(y), f.R * k, 0, TAU); g.fill(); rod([[-f.R * 0.98, y], [f.R * 0.98, y]], 0.012, '#c23a2c');
}
export function over(g, f, t, S) {
  const { at, w, h, phone, L, num, T, armed } = S, go = armed ? 0 : t, gold = '#ffe08a', y = f.y0 - f.down(go), snapped = !armed && f.gone(go), a = f.top(Math.min(go, f.tA - 1e-6)), b = f.bottom(Math.min(go, f.tA - 1e-6)), hot = (v) => (v > f.breaks * 0.93 ? '#ff7d5e' : '#ffffff'), size = phone ? 14 : 18;
  // each string's pull, beside it
  if (!snapped) { const p = at(0, (f.eye + y + f.R) / 2, 0), l = line(f, S.tug || 0, go, armed), q = at(0, (l.top + l.end) / 2, 0); if (p.seen && !armed && f.topGoes && b > 5) L.add('the ball + your pull', p.x + 14, p.y + size + 8, { color: '#ffffff', size: phone ? 13 : 15, weight: 700, align: 'left', pri: 8.5, maxPush: 44 }); if (p.seen) L.add(T`${num(a, 0)} [N]`, p.x + 14, p.y, { color: hot(a), size, weight: 800, align: 'left', pri: 9, maxPush: 14 }); if (q.seen && !armed) L.add(T`${num(b, 0)} [N]`, q.x + 14, q.y, { color: hot(b), size, weight: 800, align: 'left', pri: 9, maxPush: 14 }); }
  else {
    const c = f.topGoes ? at(0, CUT(f), 0) : at(0, y - f.R - 0.03, 0), k = smooth(f.since(go), 0, 0.1);
    if (c.seen) { g.save(); g.strokeStyle = gold; g.lineCap = 'round'; g.lineWidth = 3.4; g.globalAlpha = 0.95; for (let i = 0; i < 8; i++) { const e = (i / 8) * TAU + 0.2, r0 = 9 + 5 * k, r1 = r0 + 10 + 6 * (i % 2); g.beginPath(); g.moveTo(c.x + Math.cos(e) * r0, c.y + Math.sin(e) * r0); g.lineTo(c.x + Math.cos(e) * r1, c.y + Math.sin(e) * r1); g.stroke(); } g.restore(); L.add('snapped here', c.x + 40, c.y + (S.done && f.topGoes ? 12 : 0), { color: gold, size: phone ? 15 : 20, weight: 800, align: 'left', pri: 10, maxPush: 10 }); }
    if (S.done && !f.topGoes) { const q = at(0, f.eye - f.L * 0.5, 0); if (q.seen) L.add('still whole', q.x + 14, q.y, { color: '#ffffff', size, weight: 700, align: 'left', pri: 8, maxPush: 14 }); }
  }
  const c = at(0, y, 0); if (!armed && c.seen) S.noteMover(g, c.x, c.y, f.R * c.s, { strong: true });
  if (armed && c.seen) L.add(T`${num(f.m, 1, { trim: true })} [kg]`, c.x + f.R * c.s + 12, c.y, { color: '#ffffff', size, weight: 700, align: 'left', pri: 7, maxPush: 14 });
  const sl = f.slow(go); if (!armed && !S.done && sl > 1.1) L.add(`slowed ${num(sl, 0)} times`, w / 2, phone ? 150 : 92, { color: '#e6e6ea', size: 14, weight: 700, align: 'center', pri: 7, maxPush: 40 });
  // the two pulls, against the one that snaps either of them
  const W = phone ? 190 : 262, H = 138, x = S.cardX(W), y0 = phone ? h - H - 48 : 92, bx = x + 14, bw = W - 28, m = f.breaks * 1.12, lim = bx + (bw * f.breaks) / m;
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y0, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('Pull in each string', x + 14, y0 + 20);
  [['top', a, snapped && f.topGoes], ['bottom', b, snapped && !f.topGoes]].forEach(([name, v, gone], i) => { const Y = y0 + 46 + i * 34; g.textAlign = 'left'; g.font = `600 13px ${S.FONT}`; g.fillStyle = '#ffffff'; g.fillText(name, bx, Y); g.textAlign = 'right'; g.font = `800 13px ${S.FONT}`; g.fillStyle = gone ? '#ff9a80' : '#ffffff'; g.fillText(gone ? 'snapped' : T`${num(v, 0)} [N]`, bx + bw, Y); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(bx, Y + 10, bw, 9); g.fillStyle = gone ? '#ff7d5e' : S.FORCE; g.fillRect(bx, Y + 10, (bw * Math.min(v, m)) / m, 9); });
  g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(lim, y0 + 54); g.lineTo(lim, y0 + 112); g.stroke(); g.setLineDash([]); g.textAlign = 'right'; g.font = `600 13px ${S.FONT}`; g.fillStyle = '#ffffff'; g.fillText(`snaps at ${num(f.breaks, 0)} N`, bx + bw, y0 + 124); g.restore(); L.reserve({ x, y: y0, w: W, h: H });
}
