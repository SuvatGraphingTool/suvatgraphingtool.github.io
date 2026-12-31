import { TAU, clamp, smooth, yard } from './parts.js';

/* ── the race down a ramp ──────────────────────────────────────────────── */
export const box = () => ({ x0: -4.6, x1: 1.35, y0: -0.05, y1: 2.5 });
const LIFT = 0.10, LANE = { marble: 0.57, ball: 0.19, log: -0.19, hoop: -0.57 };
const place = (f, d, n = 0) => { const th = (f.th * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th); return d <= f.L ? [-(f.L - d) * c + n * s, LIFT + (f.L - d) * s + n * c] : [d - f.L, LIFT + n]; };
/** The gate: how far down the ramp it stands, how far it has gone up, and the string that lifts it (one for the 3D and the flat view). */
export const GATE = { d: 0.200, top: 0.18, ring: 0.94 };
export const gateUp = (f, t, armed, p) => (armed ? 0.045 * p : 0.045 + 0.52 * smooth(t / (f.wait * 0.8)));
export function cord(f, p, t, armed) { const n = (h) => [...place(f, GATE.d, h), 0], th = (f.th * Math.PI) / 180, up = [Math.sin(th), Math.cos(th), 0]; return { pts: [n(0.006 + GATE.top + gateUp(f, t, armed, p)), n(GATE.ring - 0.03), n(GATE.ring + 0.005 + 0.34 * clamp(p, 0, 1.1))], hang: up, dir: up, travel: 0.34, size: 1.75 }; }
export function flat(g, f, t, S) {
  yard(g, S, 'stores'); const { X, Y, k, armed } = S, go = armed ? 0 : t, P = (d, n) => { const p = place(f, d, n); return [X(p[0]), Y(p[1])]; }, op = gateUp(f, t, armed, S.tug || 0);
  g.strokeStyle = '#8a5a30'; g.lineWidth = Math.max(4, 0.045 * k); for (const d of [0.3, 1.95]) { const p = place(f, d, -0.08); g.beginPath(); g.moveTo(X(p[0] - 0.18), Y(0)); g.lineTo(X(p[0]), Y(p[1])); g.lineTo(X(p[0] + 0.18), Y(0)); g.stroke(); }
  g.lineWidth = Math.max(5, 0.07 * k); g.lineCap = 'butt'; g.strokeStyle = '#2f6b4a'; g.beginPath(); g.moveTo(...P(-0.12, -0.035)); g.lineTo(...P(f.L, -0.035)); g.lineTo(X(1.05), Y(LIFT - 0.035)); g.stroke(); g.fillStyle = '#b92e22'; g.fillRect(X(1.0), Y(0.30), 0.10 * k, 0.24 * k); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(X(0), Y(LIFT)); g.lineTo(X(0), Y(LIFT + 0.42)); g.stroke(); g.setLineDash([]);
  { const post = (n0, n1, W, c) => { g.strokeStyle = c; g.lineWidth = Math.max(3, W * k); g.beginPath(); g.moveTo(...P(GATE.d, n0)); g.lineTo(...P(GATE.d, n1)); g.stroke(); }; post(0, 0.80, 0.05, '#9a6a3c'); post(0.79, 0.86, 0.12, '#7a5230'); post(0.006 + op, 0.15 + op, 0.045, '#c23a2c'); g.strokeStyle = '#d7a44c'; g.lineWidth = 3; g.beginPath(); g.arc(...P(GATE.d, 0.895), 0.034 * k, 0, TAU); g.stroke(); }
  for (const b of [...f.lanes].reverse()) { const d = b.s(go), [x, y] = P(d, b.R), R = Math.max(b.R * k, 5), a = d / b.R; g.save(); g.translate(x, y); g.rotate(a); if (b.key === 'hoop') { g.strokeStyle = '#d5dade'; g.lineWidth = Math.max(3, 0.018 * k); g.beginPath(); g.arc(0, 0, R - 2, 0, TAU); g.stroke(); g.strokeStyle = '#c23a2c'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, R - 2, (i * TAU) / 3, (i * TAU) / 3 + 0.36); g.stroke(); } } else { g.fillStyle = b.key === 'ball' ? '#1546b4' : b.key === 'log' ? '#b98550' : '#e0218a'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.strokeStyle = b.key === 'log' ? '#c23a2c' : '#ffffff'; g.lineWidth = Math.max(1.5, R * 0.14); g.beginPath(); g.moveTo(-R * 0.8, 0); g.lineTo(R * 0.8, 0); g.stroke(); } g.restore(); }
}
export function over(g, f, t, S) {
  const { at, w, h, phone, P, L, num, T, armed } = S, go = armed ? 0 : t, c = f.clock(go), gold = '#ffe08a';
  // each one's energy at the line, whole bars alike: how much is going along, how much is going round
  const W = phone ? 190 : 262, rowH = phone ? 24 : 28, H = 62 + rowH * 4, x = S.cardX(W), y = phone ? h - H - 46 : 92, bx = x + (phone ? 82 : 108), bw = W - (phone ? 94 : 122);
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, W, H, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('Where its energy goes', x + 14, y + 20);
  f.lanes.forEach((b, i) => { const Y = y + 46 + i * rowH; g.font = `600 13px ${S.FONT}`; g.fillStyle = '#ffffff'; g.fillText(phone ? b.name.split(' ').pop() : b.name, x + 14, Y, bx - x - 20); g.save(); g.beginPath(); g.roundRect(bx, Y - 7, bw, 14, 5); g.clip(); g.fillStyle = P.vel; g.fillRect(bx, Y - 7, bw * (1 - b.turning), 14); g.fillStyle = '#ffc64a'; g.fillRect(bx + bw * (1 - b.turning), Y - 7, bw * b.turning, 14); g.restore(); });
  g.font = `600 13px ${S.FONT}`; g.fillStyle = P.vel; g.fillText('along', bx, y + H - 14); g.fillStyle = '#ffc64a'; g.textAlign = 'right'; g.fillText('turning', bx + bw, y + H - 14); g.restore(); L.reserve({ x, y, w: W, h: H });
  // (a name painted on its own lane, ahead of the thing it names, and a dotted line back to it)
  const paint = (txt, x, y, c, align, size) => { g.save(); g.font = `800 ${size}px ${S.FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,10,14,0.9)'; g.lineWidth = 5; g.strokeText(txt, x, y); g.fillStyle = c; g.fillText(txt, x, y); g.restore(); };
  // each named beside itself: at the gate, and while they are still near it
  if (!S.flat && !phone && !S.done) for (const b of f.lanes) { const p = place(f, b.s(go), b.R), q = at(p[0], p[1], LANE[b.key]); if (q.seen) paint(b.name, q.x - b.R * q.s - 12, q.y, '#ffffff', 'right', 15); }
  if (armed) {
    return;
  }
  // a line across the lanes through the first of them: the other one's nose is on it too
  if (!S.flat && c > 0.3) { const n = place(f, f.lanes[1].s(go), 0.004), p = at(n[0], n[1], 0.76), q = at(n[0], n[1], -0.76); g.save(); g.lineCap = 'round'; for (const [cc, lw] of [['rgba(0,0,0,0.4)', 5], [gold, 2.6]]) { g.strokeStyle = cc; g.lineWidth = lw; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } g.restore(); }
  for (const b of f.lanes) {
    const d = b.s(go), p = place(f, d, 2 * b.R), q = at(p[0], p[1], S.flat ? 0 : LANE[b.key]), tie = b.key === 'ball' || b.key === 'marble'; if (!q.seen) continue;
    if (tie && S.done && !S.flat) { const y = at(p[0], p[1] - b.R, LANE[b.key]).y, R = Math.max(phone ? 11 : 17, b.R * q.s + 6); g.save(); for (const [cc, lw] of [['rgba(0,0,0,0.5)', 6], [gold, 3]]) { g.strokeStyle = cc; g.lineWidth = lw; g.beginPath(); g.arc(q.x, y, R, 0, TAU); g.stroke(); } g.restore(); }
    if (tie) S.noteMover(g, q.x, at(p[0], p[1] - b.R, S.flat ? 0 : LANE[b.key]).y, Math.max(9, b.R * q.s), { strong: true });
    if (c >= b.T && S.flat) { const r = at(0.45, 1.62 - 0.25 * f.lanes.indexOf(b)); L.add(T`${b.name}  ${num(b.T, 2)} [s]`, r.x, r.y, { color: tie ? gold : '#ffffff', size: phone ? 13 : 16, weight: 800, align: 'center', pri: 9, maxPush: 20 }); }
    else if (c >= b.T) L.add(phone ? T`${num(b.T, 2)} [s]` : `${b.name} ${T`${num(b.T, 2)} [s]`}`, q.x + Math.max(17, b.R * q.s + 6) + 12, q.y + (b.key === 'marble' ? 6 : b.R * q.s - 6), { color: tie ? gold : '#ffffff', size: phone ? 13 : tie ? 17 : 15, weight: 800, align: 'left', pri: tie ? 9 : 7, maxPush: 44 });
    else if (S.done && !tie) L.add(`${b.name}: ${num(f.L - b.s(f.wait + f.lanes[1].T), 2)} m behind`, S.flat || phone ? q.x : q.x - b.R * q.s - 14, S.flat || phone ? q.y - 16 : at(p[0], p[1] - b.R, LANE[b.key]).y, { color: '#ffffff', size: phone ? 13 : 15, weight: 800, align: S.flat || phone ? 'center' : 'right', pri: 9, maxPush: 90 });
    else if ((S.flat || phone) && b.key === 'marble' && c > 0.15) L.add('marble', q.x, q.y + 2 * b.R * q.s + 24, { color: '#ffffff', size: phone ? 13 : 15, weight: 700, align: 'center', pri: 7, maxPush: 34 });
  }
}
