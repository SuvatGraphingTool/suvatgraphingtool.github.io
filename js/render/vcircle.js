// vcircle.js — the stage for a vertical circle, in the setting the paper gives:
//
//   string   a steel bracket on a laboratory wall, O its pin, the string to a red
//            bob; slack, the string hangs in a loose curve
//   rod      the same bracket, a light steel rod on a bearing
//   bead     a vertical wire hoop on a retort stand, the bead threaded on it
//   inside   a hollow drum cut away to show its smooth inside, the ball on it
//   outside  a polished sphere resting on the floor (or a hemisphere on its flat
//            face), the particle slipping over the top; A at its foot, C where it lands
//
// The teaching layer: the circle's path, the angle θ from the vertical the
// paper uses, the speed along the path, the tension or reaction and the weight
// to one scale; where the string goes slack or the particle leaves, a pulse and
// the free flight after it; a card plotting the force against the angle round
// the circle, its zero marked.
//
// Everything drawn is read from js/core/vcircle.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke } from './util.js';
import { env, paper, softShadow, floorboards } from './scenery.js';
import { labWall } from './bench.js';
import { pulse, ageOf } from './effects.js';
import { T, num } from '../notation.js';
import { castNow } from '../scene/cast.js';

const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });
const TAU = Math.PI * 2;

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true, show = {} } = o;
  if (!f || f.kind !== 'vcircle') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const b of HB) Lb.reserve(b);
  const cardW = phone ? 0 : 232, cardH = 150, cardX = w - cardW - 16, cardY = h - cardH - 26;
  if (cardW) Lb.reserve({ x: cardX, y: cardY, w: cardW, h: cardH });
  const floorY = h - 16;
  labWall(g, w, floorY, h);
  floorboards(g, 0, w, floorY, h);

  // ── the frame: fit the circle and the flight into the space left
  const a = f.a, pts = [{ x: -a, y: -a }, { x: a, y: a }];
  if (f.flight) for (let i = 0; i <= 30; i++) { const s = (f.flight.tEnd * i) / 30; pts.push({ x: f.flight.x0 + f.flight.vx * s, y: f.flight.y0 + f.flight.vy * s - 0.5 * f.g * s * s }); }
  if (f.outside) pts.push({ x: -a, y: f.flight?.floorY ?? -a }, { x: a, y: f.flight?.floorY ?? -a });
  const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x)), minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
  // clear of the readouts: below the whole left column, or beside it (below the right-hand boxes), whichever draws it bigger
  const bottom = f.outside ? floorY : floorY - 30, right = cardW ? cardX - 30 : w - 20;
  const fitK = (l, tp) => Math.min((right - l) / ((maxX - minX) * 1.12), (bottom - tp) / ((maxY - minY) * 1.1));
  const below = { left: phone ? 20 : 40, top: HB[0].h + 14 }, beside = { left: HB[0].w + 14, top: HB[1].h + 22 };
  const lay = phone || fitK(below.left, below.top) >= fitK(beside.left, beside.top) ? below : beside;
  const top = lay.top, left = lay.left, k = fitK(left, top);
  const Ox = (left + right) / 2 - ((minX + maxX) / 2) * k, Oy = f.outside ? floorY + (f.flight?.floorY ?? -a) * k : top + maxY * k * 1.04;
  const S = (p) => ({ x: Ox + p.x * k, y: Oy - p.y * k }), R = a * k;
  const pr = clamp(R * 0.075, 8, 15);

  // ── the setting
  if (f.outside) sphere(); else if (f.hold === 'inside') drum(); else if (f.hold === 'bead') hoop(); else bracket();
  // the circle's path (faint), the start, the vertical the angle is measured from
  if (!f.outside && f.hold !== 'inside' && f.hold !== 'bead') { g.strokeStyle = withAlpha(P.disp, 0.22); g.lineWidth = 1.2; g.beginPath(); g.arc(Ox, Oy, R, 0, TAU); g.stroke(); }
  const vy = f.from === 'down' ? 1 : -1;
  stroke(g, [{ x: Ox, y: Oy }, { x: Ox, y: Oy + vy * R * 1.12 }], { color: withAlpha(P.ink, 0.4), width: 1.1 });
  Lb.add('O', Ox - 12, Oy - 12, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 6 });

  // ── the particle now, and what holds it
  const q = f.xy(t), Q = S(q), free = q.free;
  const tl = f.tLeave;
  if (!f.outside && f.hold !== 'inside' && f.hold !== 'bead') {
    if (!free || f.hold === 'rod') {
      if (f.hold === 'rod') { g.strokeStyle = E.night ? '#b8c0c8' : '#5d6670'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(Ox, Oy); g.lineTo(Q.x, Q.y); g.stroke(); g.lineCap = 'butt'; }
      else { g.strokeStyle = E.night ? '#e9e2cf' : '#6d5d3f'; g.lineWidth = 2; g.beginPath(); g.moveTo(Ox, Oy); g.lineTo(Q.x, Q.y); g.stroke(); }
    } else if (!f.released) {
      // slack: the string hangs in a loose curve from O to the particle
      const mx = (Ox + Q.x) / 2, my = Math.max(Oy, Q.y) + Math.max(10, R - Math.hypot(Q.x - Ox, Q.y - Oy) * 0.9) * 0.6;
      g.strokeStyle = E.night ? '#e9e2cf' : '#6d5d3f'; g.lineWidth = 2; g.beginPath(); g.moveTo(Ox, Oy); g.quadraticCurveTo(mx, my, Q.x, Q.y); g.stroke();
    } else {
      // cut: what is left of the string hangs from O; the particle flies free
      g.strokeStyle = E.night ? '#e9e2cf' : '#6d5d3f'; g.lineWidth = 2; g.beginPath(); g.moveTo(Ox, Oy); g.quadraticCurveTo(Ox + 6, Oy + R * 0.3, Ox + 2, Oy + R * 0.45); g.stroke();
    }
    hub();
  }
  // the flight after leaving: its whole path, faint, then what has been flown, solid
  if (f.flight) {
    const fl = f.flight, path = Array.from({ length: 41 }, (_, i) => { const s = (fl.tEnd * i) / 40; return S({ x: fl.x0 + fl.vx * s, y: fl.y0 + fl.vy * s - 0.5 * f.g * s * s }); });
    stroke(g, path, { color: withAlpha(P.disp, 0.35), width: 1.6, dash: [3, 4] });
    if (free) { const n = Math.max(1, Math.round(40 * Math.min(1, (t - tl) / fl.tEnd))); stroke(g, path.slice(0, n + 1), { color: P.disp, width: 2 }); }
    const L = S({ x: fl.x0, y: fl.y0 });
    g.fillStyle = P.mark; g.beginPath(); g.arc(L.x, L.y, 4.5, 0, TAU); g.fill();
    Lb.add(f.released ? 'comes off' : f.outside ? 'leaves the sphere' : f.hold === 'string' ? 'the string goes slack' : 'leaves the surface', L.x + (L.x >= Ox ? 12 : -12), L.y - 14, { color: P.mark, size: 13, weight: 800, pri: 10, maxPush: 24, align: L.x >= Ox ? 'left' : 'right' });
    if (fired && tl != null && t >= tl) pulse(g, L.x, L.y, ageOf(t, tl, f.tMax, 0.5), 0.5, P.mark);
    const Eend = S({ x: fl.xEnd, y: fl.yEnd });
    if (fl.endWhy === 'floor') {
      // A, where the sphere touches the floor, and C, where the particle lands: just above the floor, and AC beyond C
      const A = S({ x: 0, y: fl.floorY });
      stroke(g, [{ x: A.x, y: floorY - 5 }, { x: Eend.x, y: floorY - 5 }], { color: P.disp, width: 1.6, dash: [6, 4] });
      Lb.reserve({ x: Eend.x - pr - 2, y: floorY - 2 * pr - 4, w: 2 * pr + 4, h: 2 * pr + 4 });
      Lb.add('A', A.x - 16, floorY - 13, { color: P.ink, size: 14, weight: 800, pri: 11, maxPush: 20, align: 'center' });
      Lb.add('C', Eend.x, floorY - 2 * pr - 16, { color: P.ink, size: 14, weight: 800, pri: 11, maxPush: 20, align: 'center' });
      Lb.add(T`AC = ${sf(fl.land)} [m]`, Eend.x + pr + 10, floorY - 13, { color: P.disp, size: 13, weight: 800, pri: 10, maxPush: 40 });
      if (fired && t >= f.tMax - 1e-6) pulse(g, Eend.x, floorY, 0.2, 0.5, P.mark);
    } else if (fl.endWhy === 'taut' || fl.endWhy === 'surface') {
      g.strokeStyle = P.mark; g.lineWidth = 1.6; g.beginPath(); g.arc(Eend.x, Eend.y, 6, 0, TAU); g.stroke();
      Lb.add(fl.endWhy === 'taut' ? 'taut again: the model stops' : 'hits the surface: the model stops', Eend.x, Eend.y + 22, { color: P.muted, size: 13, weight: 700, pri: 6, maxPush: 20 });
    }
    if (fl.vy > 0 && fl.apexReached) { const ap = S({ x: fl.x0 + fl.vx * fl.tApex, y: fl.y0 + (fl.vy * fl.vy) / (2 * f.g) }); g.fillStyle = P.disp; g.beginPath(); g.arc(ap.x, ap.y, 3.5, 0, TAU); g.fill(); Lb.add(T`${sf(fl.apexAboveLowest)} [m] "above the lowest point"`, ap.x, ap.y - 16, { color: P.disp, size: 13, weight: 700, pri: 8, maxPush: 20 }); }
  }
  // where it leaves: the angle at O from the vertical the paper measures from, and the radius to that point
  if (f.flight && !f.released && fired && tl != null && t >= tl) {
    const L = S({ x: f.flight.x0, y: f.flight.y0 }), angL = Math.atan2(L.y - Oy, L.x - Ox), base = vy > 0 ? Math.PI / 2 : -Math.PI / 2, r0 = Math.min(40, R * 0.35);
    stroke(g, [{ x: Ox, y: Oy }, L], { color: withAlpha(P.ink, 0.45), width: 1.1 });
    g.strokeStyle = P.mark; g.lineWidth = 1.6; const dL = Math.atan2(Math.sin(angL - base), Math.cos(angL - base));   // the short way round, on whichever side it left
    g.beginPath(); g.arc(Ox, Oy, r0, base, base + dL, dL < 0); g.stroke();
    const mid = base + dL / 2; Lb.add(T`theta`, Ox + Math.cos(mid) * (r0 + 12), Oy + Math.sin(mid) * (r0 + 12), { color: P.mark, size: 14, weight: 800, pri: 9, maxPush: 10, align: 'center' });
  }
  // the angle the paper measures, at the start
  { const p0 = S(f.xy(0)), ang0 = Math.atan2(p0.y - Oy, p0.x - Ox), base = vy > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (Math.abs(f.phi0 - (f.from === 'down' ? 0 : Math.PI)) > 1e-3) { g.strokeStyle = withAlpha(P.ink, 0.7); g.lineWidth = 1.3; g.beginPath(); const r0 = Math.min(34, R * 0.3); const d0 = Math.atan2(Math.sin(ang0 - base), Math.cos(ang0 - base)); g.arc(Ox, Oy, r0, base, base + d0, d0 < 0); g.stroke(); const mid = base + d0 / 2; Lb.add(T`theta_0`, Ox + Math.cos(mid) * (r0 + 12), Oy + Math.sin(mid) * (r0 + 12), { color: P.ink, size: 13, weight: 800, pri: 7, maxPush: 10 }); }
    g.fillStyle = withAlpha(P.ink, 0.35); g.beginPath(); g.arc(p0.x, p0.y, 4, 0, TAU); g.fill(); }

  // ── the particle
  const gr = g.createRadialGradient(Q.x - pr * 0.35, Q.y - pr * 0.35, 1, Q.x, Q.y, pr);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, f.hold === 'bead' ? '#3b7dd8' : '#c23a2c'); gr.addColorStop(1, f.hold === 'bead' ? '#163a6e' : '#5a1610');
  if (f.hold === 'bead') { g.fillStyle = gr; g.beginPath(); g.ellipse(Q.x, Q.y, pr, pr * 0.8, Math.atan2(Q.y - Oy, Q.x - Ox) + Math.PI / 2, 0, TAU); g.fill(); }
  else {
    // (what the question calls it, its feet to the outside of the circle; else a ball)
    const who = castNow(), n = f.hold !== 'outside' && who?.names?.A, a = Math.atan2(Q.y - Oy, Q.x - Ox), size = clamp(R * 0.36, 26, 74), far = f.hold === 'inside' ? pr : size * 0.4;
    if (!n || !who.flat?.(g, n, Q.x + far * Math.cos(a), Q.y + far * Math.sin(a), size, size, { spin: a - Math.PI / 2 })) { g.fillStyle = gr; g.beginPath(); g.arc(Q.x, Q.y, pr, 0, TAU); g.fill(); }
  }
  // forces, to one scale (ink: forces have no hue): the weight, and the tension or reaction along the radius
  const Fn = f.forceAt(t) / f.g, wsc = clamp(R * 0.32, 34, 70);
  arrow(g, Q.x, Q.y, Q.x, Q.y + wsc, { color: P.ink, width: 2.2, head: 8 });
  Lb.add(T`m g`, Q.x + 8, Q.y + wsc + 6, { color: P.ink, size: 13, weight: 800, pri: 8, maxPush: 16, align: 'left' });
  if (!free && Math.abs(Fn) > 1e-3 && show.forces !== false) {
    const ux = (Ox - Q.x) / Math.max(Math.hypot(Ox - Q.x, Oy - Q.y), 1e-9), uy = (Oy - Q.y) / Math.max(Math.hypot(Ox - Q.x, Oy - Q.y), 1e-9);
    const s = (f.outside ? -1 : 1) * Math.sign(Fn), len = clamp(Math.abs(Fn) * wsc, 8, R * 0.85);
    arrow(g, Q.x, Q.y, Q.x + ux * s * len, Q.y + uy * s * len, { color: P.ink, width: 2.4, head: 9 });
    const nm = f.hold === 'string' || f.hold === 'rod' ? 'T' : 'R';
    Lb.add(f.m ? T`${nm} = ${sf(Math.abs(Fn) * f.g * f.m)} [N]` : T`${nm} = ${sf(Math.abs(Fn))} m g`, Q.x + ux * s * len * 0.6 + uy * 18, Q.y + uy * s * len * 0.6 - ux * 18, { color: P.ink, size: 13, weight: 800, pri: 9, maxPush: 24 });
  }
  // its velocity: along the path (in flight, along the parabola); vertical and horizontal mixed, so solid
  if (fired && show.velocity !== false) {
    const v = f.velXY(t), sp = Math.hypot(v.x, v.y);
    if (sp > 1e-3) { const len = clamp(sp * k * 0.25, 18, 70); arrow(g, Q.x, Q.y, Q.x + (v.x / sp) * len, Q.y - (v.y / sp) * len, { color: P.vel, width: 2.6, head: 9 }); Lb.add(T`${sf(sp)} [m s^-1]`, Q.x + (v.x / sp) * (len + 18), Q.y - (v.y / sp) * (len + 18), { color: P.vel, size: 13, weight: 800, pri: 9, maxPush: 24 }); }
  }
  // the verdict, said once it is known
  if (t >= f.tMax * 0.98 || (tl != null && t >= tl)) {
    const say = f.fate === 'complete' ? 'right round' : f.fate === 'swing' ? 'swings back' : f.fate === 'balance' ? 'just reaches the top' : null;
    if (say) Lb.add(say, Ox, Oy - R - 20, { color: P.mark, size: 14, weight: 800, pri: 7, maxPush: 10 });
  }
  Lb.draw(g, w, h);
  unview(g);
  if (cardW) card();
  return null;

  function hub() {
    g.fillStyle = E.night ? '#9aa3ab' : '#4b535c'; g.beginPath(); g.arc(Ox, Oy, 6, 0, TAU); g.fill();
    g.fillStyle = E.night ? '#2a2e33' : '#e6e3d8'; g.beginPath(); g.arc(Ox, Oy, 2.2, 0, TAU); g.fill();
  }
  function bracket() {
    // a steel bracket bolted to the wall, its arm out to the pin at O
    const bx = Ox - R * 1.25 - 20;
    g.fillStyle = E.night ? '#3a3f45' : '#59616a'; g.beginPath(); g.roundRect(bx - 10, Oy - 40, 20, 80, 3); g.fill();
    for (const yy of [Oy - 28, Oy + 28]) { g.fillStyle = '#2a2e33'; g.beginPath(); g.arc(bx, yy, 3, 0, TAU); g.fill(); }
    g.fillStyle = E.night ? '#4a5058' : '#6c757e'; g.fillRect(bx, Oy - 5, Ox - bx, 10);
    softShadow(g, Ox, floorY, R * 0.6, 6, 0.5);
  }
  function hoop() {
    // a retort stand: its base on the floor, the rod up behind, a clamp holding the hoop
    const sx = Ox + R + 26;
    g.fillStyle = E.night ? '#3a3f45' : '#4b535c'; g.beginPath(); g.roundRect(sx - 40, floorY - 10, 80, 10, 3); g.fill();
    g.fillStyle = E.night ? '#9aa3ab' : '#8e979f'; g.fillRect(sx - 3, Oy - R - 20, 6, floorY - (Oy - R - 20));
    g.fillStyle = '#2d3136'; g.fillRect(Ox + R - 4, Oy - 7, sx - (Ox + R) + 6, 14);
    g.strokeStyle = E.night ? '#d0d6dc' : '#7a838c'; g.lineWidth = 4; g.beginPath(); g.arc(Ox, Oy, R, 0, TAU); g.stroke();
    g.strokeStyle = withAlpha('#ffffff', 0.5); g.lineWidth = 1.2; g.beginPath(); g.arc(Ox, Oy, R - 1, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
    g.fillStyle = P.ink; g.beginPath(); g.arc(Ox, Oy, 3, 0, TAU); g.fill();
  }
  function drum() {
    // a hollow drum on its side, cut away: a thick wall, the smooth inside face lit
    const th = clamp(R * 0.12, 10, 22);
    g.save(); g.beginPath(); g.arc(Ox, Oy, R + pr + th, 0, TAU); g.arc(Ox, Oy, R + pr, 0, TAU, true);
    const dg = g.createRadialGradient(Ox - R * 0.3, Oy - R * 0.3, R * 0.2, Ox, Oy, R + pr + th); dg.addColorStop(0, '#b9c2ca'); dg.addColorStop(1, '#5e6871');
    g.fillStyle = dg; g.fill('evenodd'); g.restore();
    g.strokeStyle = withAlpha('#ffffff', 0.6); g.lineWidth = 1.5; g.beginPath(); g.arc(Ox, Oy, R + pr + 1, Math.PI * 1.05, Math.PI * 1.7); g.stroke();
    g.fillStyle = withAlpha(E.night ? '#0e1114' : '#ffffff', 0.25); g.beginPath(); g.arc(Ox, Oy, R + pr, 0, TAU); g.fill();
    g.fillStyle = E.night ? '#3a3f45' : '#59616a'; g.fillRect(Ox - R * 0.5, Oy + R + pr + th - 2, 14, floorY - (Oy + R + pr + th) + 2); g.fillRect(Ox + R * 0.5 - 14, Oy + R + pr + th - 2, 14, floorY - (Oy + R + pr + th) + 2);
    g.fillStyle = P.ink; g.beginPath(); g.arc(Ox, Oy, 3, 0, TAU); g.fill();
    softShadow(g, Ox, floorY, R, 7, 0.8);
  }
  function sphere() {
    // a polished sphere on the floor (or a hemisphere on its flat face), lit from the upper left
    const hemi = f.ground === 'hemisphere', Rs = R - pr * 0.05;
    softShadow(g, Ox + R * 0.1, floorY, R * 1.05, 9, 1);
    g.save(); g.beginPath(); if (hemi) { g.arc(Ox, Oy, Rs, Math.PI, 0); g.closePath(); } else g.arc(Ox, Oy, Rs, 0, TAU);
    const sg = g.createRadialGradient(Ox - Rs * 0.4, Oy - Rs * 0.45, Rs * 0.05, Ox, Oy, Rs * 1.05);
    sg.addColorStop(0, '#f3f6f8'); sg.addColorStop(0.25, '#b8c3cc'); sg.addColorStop(0.75, '#56636e'); sg.addColorStop(1, '#2b333a');
    g.fillStyle = sg; g.fill(); g.restore();
    g.fillStyle = withAlpha('#ffffff', 0.7); g.beginPath(); g.ellipse(Ox - Rs * 0.38, Oy - Rs * 0.5, Rs * 0.16, Rs * 0.09, -0.6, 0, TAU); g.fill();
    g.fillStyle = P.ink; g.beginPath(); g.arc(Ox, Oy, 3, 0, TAU); g.fill();
    const A = S({ x: 0, y: f.flight?.floorY ?? -a }); Lb.add('A', A.x, floorY + 2, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 4 });
  }

  // ── the card: the force against the angle round the circle, its zero marked
  function card() {
    paper(g, cardX, cardY, cardW, cardH);
    const txt = (s, x, y, col = P.ink, al = 'left', wt = 700) => { g.save(); g.font = `${wt} 13px system-ui, sans-serif`; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); g.restore(); };
    const nm = f.hold === 'string' || f.hold === 'rod' ? 'tension' : 'reaction';
    txt(`The ${nm}, as a multiple of ${T`m g`}`, cardX + 12, cardY + 16, P.muted);
    const gx0 = cardX + 34, gx1 = cardX + cardW - 14, gy0 = cardY + 32, gy1 = cardY + cardH - 26;
    // the force on the circle at each angle from the lowest point (both laws hold there whether or not it gets that far)
    const c0 = f.c0, u2 = f.u * f.u, Fa = (phi) => { const c = Math.cos(phi); const N = (u2 + 2 * f.g * f.a * (c - c0)) / f.a + f.g * c; return (f.outside ? -N : N) / f.g; };
    const lo = f.outside ? Math.PI / 2 : 0, hi = Math.PI;
    const ys = Array.from({ length: 61 }, (_, i) => Fa(lo + ((hi - lo) * i) / 60)), yMax = Math.max(...ys, 0.5), yMin = Math.min(...ys, 0);
    // over a sphere it starts at the top and goes down: the top is on the left, so the card reads the way it moves
    const X = (phi) => (f.outside ? gx1 - ((phi - lo) / (hi - lo)) * (gx1 - gx0) : gx0 + ((phi - lo) / (hi - lo)) * (gx1 - gx0)), Y = (v) => gy1 - ((v - yMin) / (yMax - yMin || 1)) * (gy1 - gy0);
    stroke(g, [{ x: gx0, y: Y(0) }, { x: gx1, y: Y(0) }], { color: withAlpha(P.ink, 0.45), width: 1 });
    stroke(g, ys.map((v, i) => ({ x: X(lo + ((hi - lo) * i) / 60), y: Y(v) })), { color: P.ink, width: 2 });
    txt('0', gx0 - 6, Y(0), P.muted, 'right');
    if (f.outside) { txt('top', gx0, gy1 + 13, P.muted, 'left'); txt('level with the centre', gx1, gy1 + 13, P.muted, 'right'); }
    else { txt('bottom', gx0, gy1 + 13, P.muted, 'left'); txt('top', gx1, gy1 + 13, P.muted, 'right'); }
    if (f.leave) { const ph = Math.acos(f.cLeave); g.fillStyle = P.mark; g.beginPath(); g.arc(X(ph), Y(0), 4.5, 0, TAU); g.fill(); }
    const q2 = f.xy(t); if (!q2.free) { const ph = Math.abs(q2.phi % TAU); const pp = ph > Math.PI ? TAU - ph : ph; if (pp >= lo) { g.fillStyle = P.vel; g.beginPath(); g.arc(X(pp), Y(Fa(pp)), 4, 0, TAU); g.fill(); } }
  }
}

/** The card's sketch: a bob on a string round a vertical circle, the string going slack near the top. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="60" fill="#d9d8cb"/><rect x="0" y="54" width="120" height="6" fill="#a98b62"/>
    <circle cx="60" cy="29" r="22" fill="none" stroke="#3b8fd6" stroke-dasharray="3 3"/>
    <rect x="20" y="27" width="40" height="4" fill="#59616a"/><circle cx="60" cy="29" r="2.5" fill="#333"/>
    <path d="M60 29 Q72 20 76 12" stroke="#6d5d3f" fill="none"/><circle cx="76" cy="12" r="4" fill="#c23a2c"/>
    <path d="M76 12 Q70 4 62 8" stroke="#3b8fd6" fill="none"/>
  </svg>`;
}
