// statics.js — the stage for a particle in equilibrium.
//
//   strings  a workshop beam, two strings from it to a knot (or over two smooth
//            pulleys to hanging weights), the weight below; each string's angle
//            marked, each tension written along it.
//   plane    a wooden ramp in a laboratory, a parcel on it, the force on it (a
//            push, or a string at its angle), and every force drawn where it
//            acts. The force is ramped (staging): a gauge beside the ramp shows the
//            friction needed against the most there is, μR, and the friction
//            flips direction as the force grows, until it is at the limit.
//
// Everything drawn is read from js/core/statics.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke } from './util.js';
import { env, paper, softShadow } from './scenery.js';
import { labWall } from './bench.js';
import { pulleyWheel, hangingMass } from './pulley.js';
import { pulse, ageOf } from './effects.js';
import { T, num } from '../notation.js';
import { castNow } from '../scene/cast.js';

const D2R = Math.PI / 180;
const sf = (x) => num(Number(Number(x).toPrecision(4)), 6, { trim: true });

/** A cardboard parcel, s across, its base centred at (x, y), turned by tilt (screen radians). */
export function parcel(g, x, y, s, tilt = 0) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  const h = s * 0.7, gr = g.createLinearGradient(0, -h, 0, 0);
  gr.addColorStop(0, '#e3c28e'); gr.addColorStop(1, '#a9824e');
  g.fillStyle = gr; g.beginPath(); g.roundRect(-s / 2, -h, s, h, 2); g.fill();
  g.strokeStyle = 'rgba(70,45,15,0.6)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = 'rgba(120,80,30,0.45)'; g.fillRect(-s * 0.07, -h, s * 0.14, h);            // the tape
  g.fillStyle = '#f4efe4'; g.fillRect(s * 0.12, -h * 0.68, s * 0.26, h * 0.3);              // the label
  g.restore();
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'statics') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const b of HB) Lb.reserve(b);
  const floorY = h - 18;
  labWall(g, w, floorY, h);
  const lab = (txt, x, y, col, o2 = {}) => Lb.add(txt, x, y, { color: col, size: 13, weight: 800, pri: 9, maxPush: 26, ...o2 });

  if (f.mode === 'strings') {
    // ── the knot under the beam, the two strings, the weight
    const top = Math.max(HB[0].h * (phone ? 1.1 : 0.5) + 40, 70), cx = w / 2, L = clamp(Math.min(w, h) * 0.34, 110, 240);
    const a1 = f.a1 * D2R, a2 = f.a2 * D2R;
    // the knot sits so that both strings reach the beam (or the pulleys) at its height
    // both ends on the canvas: a nearly horizontal string would run off it, so the whole figure is made smaller
    let dy = Math.max(Math.sin(a1), Math.sin(a2), 0.25) * L;
    const reach = (a) => (a < 1e-9 ? L : (dy / Math.max(Math.sin(a), 1e-9)) * Math.cos(a));
    const room = w / 2 - 40, over = Math.max(reach(a1), reach(a2)) / room;
    if (over > 1) dy /= over;
    const knot = { x: cx, y: top + dy };
    const end1 = { x: knot.x - (f.a1 < 1e-9 ? Math.min(L, room) : (dy / Math.max(Math.sin(a1), 1e-9)) * Math.cos(a1)), y: f.a1 < 1e-9 ? knot.y : top };
    const end2 = { x: knot.x + (f.a2 < 1e-9 ? Math.min(L, room) : (dy / Math.max(Math.sin(a2), 1e-9)) * Math.cos(a2)), y: f.a2 < 1e-9 ? knot.y : top };
    // where a string is horizontal it is tied to a wall post, else to the beam (or runs over a pulley)
    g.fillStyle = E.night ? '#3a3f45' : '#59616a';
    g.fillRect(Math.min(end1.x, end2.x) - 40, top - 14, Math.abs(end2.x - end1.x) + 80, 12);
    for (const e of [end1, end2]) if (Math.abs(e.y - knot.y) < 1e-6) { g.fillRect(e.x - (e.x < cx ? 10 : 0), knot.y - 26, 10, 52); }
    const cord = E.night ? '#e9e2cf' : '#7d6c4c';
    for (const e of [end1, end2]) stroke(g, [knot, e], { color: cord, width: 2.2 });
    if (f.pulleys) for (const [e, side] of [[end1, -1], [end2, 1]]) {
      const r = 14; g.strokeStyle = E.night ? '#5b636c' : '#4b535c'; g.lineWidth = 4; g.beginPath(); g.moveTo(e.x, top - 6); g.lineTo(e.x, e.y + r * 0.2); g.stroke(); pulleyWheel(g, e.x, e.y + r * 0.2, r, 0);
      const hx = e.x + side * r, hy = e.y + 70; stroke(g, [{ x: hx, y: e.y }, { x: hx, y: hy - 18 }], { color: cord, width: 2.2 });
      hangingMass(g, hx, hy, 30, side < 0 ? '#8d96a0' : '#a08a6e');
      lab(T`${f.lab[side < 0 ? 0 : 1]} = ${sf(side < 0 ? f.T1 : f.T2)} [N]`, hx + side * 26, hy, P.ink, { align: side < 0 ? 'right' : 'left' });
    }
    // the weight below the knot
    const wy = knot.y + 70; stroke(g, [knot, { x: knot.x, y: wy - 20 }], { color: cord, width: 2.2 });
    // (what the question hangs there, where it names it: a chandelier, a pair of boots)
    const who = castNow(); if (!who?.names?.A || !who.flat?.(g, who.names.A, knot.x, wy - 20, 84, 84, { hung: true })) hangingMass(g, knot.x, wy, 38, '#7d8690');
    g.fillStyle = P.ink; g.beginPath(); g.arc(knot.x, knot.y, 4, 0, Math.PI * 2); g.fill();
    // the forces on the knot, to one scale: the tensions along the strings, the weight down (ink: forces have no hue)
    const sc = clamp(L * 0.55, 60, 130) / Math.max(f.T1, f.T2, f.W);
    const tens = (a, T0, side) => { const ex = knot.x + side * Math.cos(a) * T0 * sc, ey = knot.y - Math.sin(a) * T0 * sc; arrow(g, knot.x, knot.y, ex, ey, { color: P.ink, width: 2.6, head: 10 }); return { ex, ey }; };
    const e1 = tens(a1, f.T1, -1), e2 = tens(a2, f.T2, 1);
    if (!f.pulleys) { lab(T`${f.lab[0]} = ${sf(f.T1)} [N]`, e1.ex - 8, e1.ey + 18, P.ink, { align: 'right' }); lab(T`${f.lab[1]} = ${sf(f.T2)} [N]`, e2.ex + 8, e2.ey + 18, P.ink, { align: 'left' }); }
    arrow(g, knot.x + 26, knot.y, knot.x + 26, knot.y + f.W * sc, { color: P.ink, width: 2.4, head: 10 });
    lab(T`${sf(f.W)} [N]`, knot.x + 34, knot.y + f.W * sc - 6, P.ink, { align: 'left' });
    // the angles, as the paper gives them
    const arc = (a, side) => { const R0 = 34, s0 = side < 0 ? Math.PI : 0, s1 = side < 0 ? Math.PI + a : -a; if (f.vert) { const v0 = -Math.PI / 2, v1 = side < 0 ? -Math.PI / 2 - (Math.PI / 2 - a) : -Math.PI / 2 + (Math.PI / 2 - a); g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.arc(knot.x, knot.y, R0, Math.min(v0, v1), Math.max(v0, v1)); g.stroke(); const m = (v0 + v1) / 2; lab(`${sf(90 - a / D2R)}°`, knot.x + Math.cos(m) * (R0 + 14), knot.y + Math.sin(m) * (R0 + 14), P.ink); return; }
      if (a < 1e-9) return; g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.arc(knot.x, knot.y, R0, Math.min(s0, s1), Math.max(s0, s1)); g.stroke(); const m = (s0 + s1) / 2; lab(`${sf(a / D2R)}°`, knot.x + Math.cos(m) * (R0 + 16), knot.y + Math.sin(m) * (R0 + 16) + 4, P.ink); };
    arc(a1, -1); arc(a2, 1);
    Lb.draw(g, w, h);
    return null;
  }

  // ── the plane: a ramp at its angle on the floor, the parcel half way up
  const al = f.alpha * D2R, base = clamp(w * 0.5, 240, 560), rise = base * Math.tan(al), hgt = Math.min(rise, floorY - 140), run = hgt / Math.tan(al);
  const x0 = w / 2 - run / 2 - 40, foot = { x: x0, y: floorY }, apex = { x: x0 + run, y: floorY - hgt };
  softShadow(g, (foot.x + apex.x) / 2, floorY + 2, run * 0.55, 8, 0.9);
  const wg = g.createLinearGradient(0, apex.y, 0, floorY); wg.addColorStop(0, E.night ? '#8a6a48' : '#c99a62'); wg.addColorStop(1, E.night ? '#5c4430' : '#8f6236');
  g.fillStyle = wg; g.beginPath(); g.moveTo(foot.x, foot.y); g.lineTo(apex.x, apex.y); g.lineTo(apex.x, floorY); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(50,30,10,0.55)'; g.lineWidth = 1.4; g.stroke();
  // the angle at its foot
  g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.arc(foot.x, foot.y, 46, -al, 0); g.stroke();
  lab(`${sf(f.alpha)}°`, foot.x + 62, foot.y - 10, P.ink);
  const ux = Math.cos(al), uy = -Math.sin(al), nx = -Math.sin(al), ny = -Math.cos(al);     // up the slope, and out of it, on screen
  const s0 = Math.hypot(run, hgt) * 0.6, pc = { x: foot.x + ux * s0, y: foot.y + uy * s0 }, bs = clamp(run * 0.16, 38, 70);
  parcel(g, pc.x, pc.y, bs, -al);
  const ctr = { x: pc.x + nx * bs * 0.35, y: pc.y + ny * bs * 0.35 };
  // the forces at this instant, to one scale
  const Pn = f.Pt(t), Rn = f.Rt(t), Fn = f.Ft(t), lim = f.mu * Rn, sc = Math.min(clamp(run * 0.32, 60, 140), floorY - ctr.y - 24) / Math.max(f.W, f.to, f.from, 1e-9);
  const th = f.theta * D2R, pd = { x: Math.cos(al + th), y: -Math.sin(al + th) };   // the force's direction on screen
  if (Pn > 1e-6) { const st = { x: ctr.x - pd.x * (Pn * sc + bs * 0.5), y: ctr.y - pd.y * (Pn * sc + bs * 0.5) }; const from = f.theta <= 0 || f.horiz ? st : ctr;
    if (f.theta > 0 && !f.horiz) { stroke(g, [ctr, { x: ctr.x + pd.x * (Pn * sc + 40), y: ctr.y + pd.y * (Pn * sc + 40) }], { color: E.night ? '#e9e2cf' : '#7d6c4c', width: 2 }); arrow(g, ctr.x, ctr.y, ctr.x + pd.x * Pn * sc, ctr.y + pd.y * Pn * sc, { color: P.ink, width: 2.6, head: 10 }); lab(T`P = ${sf(Pn)} [N]`, ctr.x + pd.x * (Pn * sc + 16), ctr.y + pd.y * (Pn * sc + 16) - 8, P.ink); }
    else { arrow(g, from.x, from.y, ctr.x - pd.x * bs * 0.5, ctr.y - pd.y * bs * 0.5, { color: P.ink, width: 2.6, head: 10 }); lab(T`P = ${sf(Pn)} [N]`, from.x - 6, from.y - 12, P.ink, { align: 'right' }); } }
  arrow(g, ctr.x, ctr.y, ctr.x + nx * Rn * sc, ctr.y + ny * Rn * sc, { color: P.ink, width: 2.2, head: 9 });
  lab(T`R = ${sf(Rn)} [N]`, ctr.x + nx * (Rn * sc + 16), ctr.y + ny * (Rn * sc + 16), P.ink);
  arrow(g, ctr.x, ctr.y, ctr.x, ctr.y + f.W * sc, { color: P.ink, width: 2.2, head: 9 });
  lab(T`${sf(f.W)} [N]`, ctr.x + 10, ctr.y + f.W * sc - 4, P.ink, { align: 'left' });
  if (Math.abs(Fn) > 1e-6) { const sg = Math.sign(Fn), b0 = { x: pc.x + ux * sg * bs * 0.5, y: pc.y + uy * sg * bs * 0.5 }; arrow(g, b0.x, b0.y, b0.x + ux * sg * Math.abs(Fn) * sc, b0.y + uy * sg * Math.abs(Fn) * sc, { color: P.ink, width: 2.2, head: 9 }); lab(T`F = ${sf(Math.abs(Fn))} [N]`, b0.x + ux * sg * (Math.abs(Fn) * sc + 18), b0.y + uy * sg * (Math.abs(Fn) * sc + 18) + 16, P.ink); }
  Lb.reserve({ x: pc.x - bs, y: pc.y - bs, w: bs * 2, h: bs * 1.2 });

  // ── the gauge: the friction needed against the most there is, μR (it flips side as the force grows)
  unview(g);
  const gw = phone ? w - 40 : 280, gx = phone ? 20 : w - gw - 30, gy = phone ? HB[0].h * 1.1 + 60 : floorY - 120;
  paper(g, gx - 12, gy - 30, gw + 24, 74);
  g.save(); g.font = '700 13px system-ui, sans-serif'; g.fillStyle = P.muted; g.textBaseline = 'middle';
  g.fillText('Friction needed, against μR', gx, gy - 14); g.restore();
  const mid = gx + gw / 2, half = gw / 2 - 6, used = lim > 0 ? clamp(Fn / lim, -1, 1) : 0;
  g.fillStyle = withAlpha(P.ink, 0.12); g.fillRect(gx, gy, gw, 14);
  g.fillStyle = Math.abs(used) > 0.999 ? P.mark : P.ink; g.fillRect(Math.min(mid, mid + used * half), gy, Math.abs(used) * half, 14);
  for (const x of [gx + 6, gx + gw - 6]) stroke(g, [{ x, y: gy - 4 }, { x, y: gy + 18 }], { color: P.mark, width: 2 });
  stroke(g, [{ x: mid, y: gy - 3 }, { x: mid, y: gy + 17 }], { color: P.ink, width: 1.4 });
  g.save(); g.font = '700 13px system-ui, sans-serif'; g.fillStyle = P.ink; g.textBaseline = 'middle';
  g.textAlign = 'left'; g.fillText('down the plane', gx, gy + 32); g.textAlign = 'right'; g.fillText('up the plane', gx + gw, gy + 32); g.restore();
  // at the limit: said, and ringed
  const atLim = fired && t >= f.tMid - 1e-9;
  if (atLim) { const e = ageOf(t, f.tMid, f.tMax, 0.8); pulse(g, pc.x, pc.y - bs * 0.3, e.age, e.life, P.mark, { radius: 30 }); Lb.add(`on the point of ${f.state === 'up' ? 'moving up' : 'sliding down'}: F = μR`, pc.x, apex.y - 30, { color: P.mark, size: 14, weight: 800, pri: 10, maxPush: 40 }); }
  else if (fired) Lb.add('friction holds it', pc.x, apex.y - 30, { color: P.muted, size: 13, weight: 700, pri: 6, maxPush: 40 });
  Lb.draw(g, w, h);
  return null;
}

/** The card's sketch: a parcel on a ramp, a weight on two strings. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="54" fill="#d9d8cb"/><rect x="0" y="54" width="120" height="6" fill="#8f8a7a"/>
    <path d="M8 54 L64 54 L64 26 z" fill="#c99a62"/><rect x="30" y="34" width="12" height="9" transform="rotate(-27 36 40)" fill="#d8b27a"/>
    <rect x="72" y="6" width="44" height="3" fill="#59616a"/><path d="M76 9 L94 26 L114 9 M94 26 V38" stroke="#7d6c4c" stroke-width="1.2" fill="none"/>
    <rect x="89" y="38" width="10" height="10" rx="1.5" fill="#8d96a0"/>
  </svg>`;
}
