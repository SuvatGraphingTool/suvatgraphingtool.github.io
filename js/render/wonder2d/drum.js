import { TAU, clamp, smooth, yard, person2d } from './parts.js';

/* ── the drum that won't come ──────────────────────────────────────────── */
export const box = () => ({ x0: -1.75, x1: 2.75, y0: -0.05, y1: 2.0 });
export const grip = (f) => { const h = f.handFor(f.ang); return { x: h[0], y: h[1], z: 0 }; };
/** The angle whose hand is nearest to where the pointer is. */
export const drag = (p, f) => { let best = 70, d = Infinity; for (let a = 12; a <= 80; a++) { const h = f.handFor(a), q = Math.hypot(h[0] - p.x, (h[1] - p.y) * 0.5); if (q < d) { d = q; best = a; } } return best; };
export function flat(g, f, t, S) {
  yard(g, S, 'quay'); const { X, Y, k, armed } = S, go = armed ? 0 : t, cx = f.cx(go), H = f.hand(go), L = f.leaves(go), turn = f.x(go) / f.R, disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(X(cx), Y(f.R), r * k, 0, TAU); g.fill(); };
  for (const s of [1, -1]) { const x = f.o + s * f.room, P = [[0.137, 0], [0.356, 0.13], [0.40, 0.13], [0.425, 0]]; g.fillStyle = '#b23a2a'; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(X(x + s * p[0]), Y(p[1])) : g.moveTo(X(x + s * p[0]), Y(p[1])))); g.fill(); }
  const all = f.hand(f.end)[0] - f.hand(0)[0], p = Math.abs(all) > 1e-3 ? (H[0] - f.hand(0)[0]) / all : 0, B = H[0] + 0.44, foot = (u, d) => f.hand(0)[0] + 0.44 + all * u + d, lean = 0.05 * f.pull(go) / f.F;
  person2d(g, S, { hip: [B + 0.04 + lean, 0.88], neck: [B + lean * 2, 1.44], head: [B - 0.05 + lean * 2, 1.62], handN: H, handF: [H[0] + 0.12, H[1] + 0.12 * Math.tan(f.th) * 0.6], footN: [foot(smooth(p, 0.05, 0.55), -0.18), 0], footF: [foot(smooth(p, 0.5, 0.98), 0.18), 0] }, { dir: -1, top: '#2f6f8f', skin: '#9a6646', hair: '#1c1512', legs: '#3a3a40' });
  disc(f.R, '#30363c'); disc(f.R - 0.015, '#a8713e'); g.save(); g.translate(X(cx), Y(f.R)); g.rotate(turn); g.strokeStyle = 'rgba(60,34,14,0.55)'; g.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { const y = i * 0.125 * k, w = Math.sqrt(Math.max(0, (0.485 * k) ** 2 - y * y)); g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#b92e22'; g.fillRect(-0.045 * k, -0.46 * k, 0.09 * k, 0.92 * k); g.restore();
  g.globalAlpha = 0.9; disc(f.r, '#d9b27a'); g.globalAlpha = 1; g.strokeStyle = '#a07c48'; g.lineWidth = 1.4; for (const q of [1, 0.86, 0.72]) { g.beginPath(); g.arc(X(cx), Y(f.R), f.r * q * k, 0, TAU); g.stroke(); } disc(0.05, '#30363c');
  g.strokeStyle = '#d9b27a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(L[0]), Y(L[1])); g.lineTo(X(H[0]), Y(H[1])); g.stroke();
  void clamp;
}
export function over(g, f, t, S) {
  const { at, w, phone, P, L, num, T, armed } = S, go = armed ? 0 : t, z = S.flat ? 0 : 0.13, zf = S.flat ? 0 : 0.17, H = f.hand(go), O = f.leaves(go), cx = f.cx(go), mx = f.meets(go), gold = '#ffe08a';
  // the rope's own line, carried on down to the floor, and the point the drum turns about
  const a = at(O[0], O[1], zf), b = at(mx, 0, zf), c = at(cx, 0, zf), far = Math.abs(mx - cx) < 1.4; g.save(); g.setLineDash([3, 8]); g.lineCap = 'round'; for (const [col, W] of [['rgba(0,0,0,0.5)', 6], [gold, 3]]) { g.strokeStyle = col; g.lineWidth = W; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } g.restore();
  for (const [q, col, r] of [[b, gold, 5], [c, '#ffffff', 7]]) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(q.x, q.y, r + 2.5, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); }
  const side = mx < cx ? -1 : 1; L.add('it turns about here', c.x - side * 12, c.y + (S.flat || armed ? 24 : 4), { color: '#ffffff', size: 13, weight: 700, align: side > 0 ? 'right' : 'left', pri: 8, maxPush: 26 }); if (far && !f.stuck && (S.flat || Math.abs(f.x(go)) < 0.12)) L.add('the rope’s line', b.x + side * 12, b.y + 24, { color: gold, size: 13, weight: 700, align: side > 0 ? 'left' : 'right', pri: 8, maxPush: 26 });
  const pull = f.pull(go); if (pull > 0) { const h = at(H[0], H[1], z), e = at(H[0] + Math.cos(f.th) * 0.42, H[1] + Math.sin(f.th) * 0.42, z), n = pull / f.F; S.arrow(g, h.x, h.y, h.x + (e.x - h.x) * n, h.y + (e.y - h.y) * n, { color: S.FORCE, width: 5, head: 16 }); L.add(T`${num(f.F, 0)} [N]`, (h.x + e.x) / 2 - 16, (h.y + e.y) / 2 - 10, { color: S.FORCE, size: phone ? 14 : 17, weight: 800, align: 'right', pri: 8, maxPush: 24 }); }
  const x = f.x(go); if (Math.abs(x) > 0.05) { const y = S.flat ? f.R * 2 + 0.14 : 0.01, zz = S.flat ? 0 : 0.62, p = at(f.o, y, zz), q = at(f.o + x, y, zz); S.arrow(g, p.x, p.y, q.x, q.y, { color: P.disp, width: 6, head: 18 }); L.add(S.done ? `${num(Math.abs(x), 2)} m ${x < 0 ? 'further away' : 'nearer you'}` : T`${num(Math.abs(x), 2)} [m]`, (p.x + q.x) / 2, (p.y + q.y) / 2 + (S.flat ? -16 : 24), { color: '#ffffff', size: 15, weight: 800, align: 'center', pri: 7, maxPush: 24 }); }
  { const q = at(cx, f.R, z); if (q.seen) S.noteMover(g, q.x, q.y, f.R * q.s, { strong: true }); }
  // the angle, and which way each angle goes
  const W = phone ? 168 : 214, H2 = phone ? 160 : 196, x0 = S.cardX(W, 16), y0 = phone ? S.h - H2 - 48 : S.HUD[0].h - 8, ox = x0 + 26, oy = y0 + H2 - 26, R = Math.min(W - 60, H2 - 74), A = (d) => (-d * Math.PI) / 180, wedge = (d0, d1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(ox, oy); g.arc(ox, oy, R, A(d0), A(d1), true); g.closePath(); g.fill(); };
  g.save(); g.fillStyle = 'rgba(10,12,18,0.82)'; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x0, y0, W, H2, 12); g.fill(); g.stroke(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = `700 14px ${S.FONT}`; g.fillText('The rope’s angle', x0 + 14, y0 + 20);
  wedge(0, f.crit, f.way > 0 ? 'rgba(94,220,200,0.55)' : 'rgba(94,220,200,0.22)'); wedge(f.crit, 90, f.way < 0 ? 'rgba(255,125,94,0.60)' : 'rgba(255,125,94,0.22)');
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.setLineDash([4, 5]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + R * Math.cos(A(f.crit)), oy + R * Math.sin(A(f.crit))); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#d9b27a'; g.lineCap = 'round'; g.lineWidth = 5; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + (R + 10) * Math.cos(A(f.ang)), oy + (R + 10) * Math.sin(A(f.ang))); g.stroke();
  g.font = `700 13px ${S.FONT}`; g.fillStyle = '#ffffff'; const mid = (d, s) => { g.textAlign = 'center'; g.fillText(s, ox + R * 0.66 * Math.cos(A(d)), oy + R * 0.66 * Math.sin(A(d))); }; mid(f.crit * 0.42, 'comes'); mid((f.crit + 90) / 2 + 4, 'goes');
  g.textAlign = 'left'; g.font = `800 15px ${S.FONT}`; const e = [ox + (R + 16) * Math.cos(A(f.ang)), oy + (R + 16) * Math.sin(A(f.ang))]; g.fillText(`${num(f.ang, 0)}°`, Math.min(e[0] + 2, x0 + W - 40), Math.max(e[1] - 2, y0 + 40)); g.restore(); L.reserve({ x: x0, y: y0, w: W, h: H2 });
}
