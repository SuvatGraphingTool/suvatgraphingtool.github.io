// pulley.js — the stage for two particles joined over a pulley: a laboratory,
// a smooth pulley wheel on its bracket, the string over it, and each particle
// where the question puts it — hanging (a slotted mass on its hanger), on a
// table, or on a face of a wooden wedge. The wheel turns with the string; when
// the falling one meets the floor it lands with a thud and its string goes
// slack, and the other carries on alone.
//
// A card fixed to the screen is the free-body diagram for each particle at this
// moment: the tension along the string (gone while it is slack), the weight,
// and on a plane the normal reaction and friction.
//
// Everything drawn is read from js/core/pulley.js (rule 4). Positions along
// each line are the engine's; this file only lays the lines out in the room.

import { castNow } from '../scene/cast.js';
import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke } from './util.js';
import { fitSide, env, paper, softShadow } from './scenery.js';
import { labWall, table } from './bench.js';
import { pulse, ageOf, dust } from './effects.js';
import { T, num } from '../notation.js';

const D2R = Math.PI / 180, TAU = Math.PI * 2;
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });
const s3 = (x) => (Math.abs(x) >= 0.1 || x === 0 ? num(x, 2) : sf(x));

/** A smooth pulley wheel at (x, y), radius r, turned through `turn` radians: a grooved rim, spokes, a brass axle. */
export function pulleyWheel(g, x, y, r, turn = 0) {
  const E = env(), n = E.night;
  g.save();
  const rim = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  rim.addColorStop(0, n ? '#9aa3ad' : '#dfe4ea'); rim.addColorStop(0.7, n ? '#6b737d' : '#9aa4ae'); rim.addColorStop(1, n ? '#4a5058' : '#6d7680');
  g.fillStyle = rim; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.2; g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = Math.max(1.5, r * 0.12); g.beginPath(); g.arc(x, y, r * 0.84, 0, TAU); g.stroke();   // the groove
  g.fillStyle = n ? '#3d434a' : '#59626c'; g.beginPath(); g.arc(x, y, r * 0.62, 0, TAU); g.fill();
  g.strokeStyle = n ? '#8a939d' : '#b8c0c8'; g.lineWidth = Math.max(1.5, r * 0.13);
  for (let i = 0; i < 4; i++) { const a = turn + (i * Math.PI) / 2; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2); g.lineTo(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6); g.stroke(); }
  const ax = g.createRadialGradient(x - r * 0.06, y - r * 0.06, 1, x, y, r * 0.22);
  ax.addColorStop(0, '#f6dc8a'); ax.addColorStop(1, '#a5782a');
  g.fillStyle = ax; g.beginPath(); g.arc(x, y, r * 0.2, 0, TAU); g.fill();
  g.restore();
}

/** A slotted mass on its hanger, centred at (x, y), s across: the hook, the stack of discs, a highlight. */
export function hangingMass(g, x, y, s, tint = '#8d96a0') {
  g.save();
  g.strokeStyle = '#4a4f55'; g.lineWidth = Math.max(1.4, s * 0.06);
  g.beginPath(); g.moveTo(x, y - s * 0.62); g.lineTo(x, y - s * 0.45); g.stroke();
  g.beginPath(); g.arc(x, y - s * 0.68, s * 0.07, Math.PI * 0.5, Math.PI * 2.2); g.stroke();
  const discs = 4, dh = (s * 0.86) / discs;
  for (let i = 0; i < discs; i++) {
    const yy = y - s * 0.43 + i * dh, gr = g.createLinearGradient(x - s / 2, 0, x + s / 2, 0);
    gr.addColorStop(0, withAlpha('#ffffff', 0.9)); gr.addColorStop(0.18, tint); gr.addColorStop(0.75, tint); gr.addColorStop(1, '#3c4147');
    g.fillStyle = gr; g.beginPath(); g.roundRect(x - s / 2, yy, s, dh - 1.5, 3); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.stroke();
  }
  // the slot down the front of each disc
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - s * 0.05, y - s * 0.43, s * 0.1, s * 0.86);
  g.restore();
}

/** A wooden block, s across, its base centred at (x, y), turned to lie on a plane at `tilt` radians (screen). */
export function slideBlock(g, x, y, s, tilt = 0, tint = '#b98a55') {
  g.save(); g.translate(x, y); g.rotate(tilt);
  const h = s * 0.72, gr = g.createLinearGradient(0, -h, 0, 0);
  gr.addColorStop(0, withAlpha('#ffffff', 0.35)); gr.addColorStop(0.15, tint); gr.addColorStop(1, '#6e4a26');
  g.fillStyle = gr; g.beginPath(); g.roundRect(-s / 2, -h, s, h, 4); g.fill();
  g.strokeStyle = 'rgba(40,25,10,0.6)'; g.lineWidth = 1.2; g.stroke();
  g.strokeStyle = 'rgba(60,35,10,0.25)'; g.lineWidth = 1;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-s / 2 + 3, -h + (h * i) / 4); g.quadraticCurveTo(0, -h + (h * i) / 4 + 2, s / 2 - 3, -h + (h * i) / 4 - 1); g.stroke(); }
  g.fillStyle = '#c9cfd6'; g.beginPath(); g.arc(0, -h * 0.5, Math.max(2, s * 0.06), 0, TAU); g.fill();   // the eye the string is tied to
  g.restore();
}

/** The layout of the two lines in the room, in metres, the pulley's centre at (0, 0): fixed for a motion. */
export function layout(f) {
  const N = { A: f.A, B: f.B }, samples = 120;
  let upMax = 0, downMax = 0;
  for (let i = 0; i <= samples; i++) { const t = (f.tMax * i) / samples; for (const n of ['A', 'B']) { const v = f.towards[n](t); upMax = Math.max(upMax, v); downMax = Math.max(downMax, -v); } }
  const L = Math.max(upMax, downMax, 0.3), r = L * 0.07, b = L * 0.16;
  const side = { A: -1, B: 1 }, lines = {};
  for (const n of ['A', 'B']) {
    const p = N[n], sx = side[n], al = p.alpha * D2R;
    const dir = p.hang ? { x: 0, y: -1 } : { x: sx * Math.cos(al), y: -Math.sin(al) };
    const nor = p.hang ? { x: sx, y: 0 } : { x: sx * Math.sin(al), y: Math.cos(al) };
    lines[n] = { n, p, sx, al, dir, nor, attach: { x: nor.x * r, y: nor.y * r } };
  }
  const down = f.down, up = f.up;
  let d0 = { A: 0.3 * L, B: 0.3 * L };
  if (up) d0[up] = upMax + 0.3 * L;
  if (down) d0[down] = 0.3 * L;
  let floorDepth = null;
  if (down && lines[down].p.hang && f.h != null) {
    const upHang = lines[up].p.hang;
    let D = d0[down] + f.h;
    if (upHang) D = Math.max(D, (f.hUp != null ? f.hUp : f.h) + upMax + 0.25 * L, d0[up] + b * 1.2);
    d0[down] = D - f.h; if (upHang) d0[up] = D - (f.hUp != null ? f.hUp : f.h);
    floorDepth = D + b * 0.5;
  }
  const at = (n, t) => { const l = lines[n], s = d0[n] - f.towards[n](t); return { x: l.attach.x + l.dir.x * s, y: l.attach.y + l.dir.y * s }; };
  // the floor: under the lowest the particles ever are, and under the planes' feet
  let low = 0;
  for (let i = 0; i <= samples; i++) for (const n of ['A', 'B']) low = Math.min(low, at(n, (f.tMax * i) / samples).y);
  const planeEnd = {};
  for (const n of ['A', 'B']) if (!lines[n].p.hang) planeEnd[n] = d0[n] + (n === down ? downMax : 0) + 0.45 * L;
  for (const n of Object.keys(planeEnd)) { const l = lines[n]; low = Math.min(low, l.attach.y + l.dir.y * planeEnd[n] - b); }
  if (down && !lines[down].p.hang && f.h != null) { const l = lines[down]; floorDepth = -(l.attach.y + l.dir.y * (d0[down] + f.h)) + b * 0.45; }
  const floorY = floorDepth != null ? -floorDepth : Math.min(low - b * 0.9, -(L * 0.9));
  // a face meets the floor: lengthen it to there
  for (const n of Object.keys(planeEnd)) { const l = lines[n]; if (l.p.alpha > 0) planeEnd[n] = (l.attach.y - b * 0.0 - floorY) / -l.dir.y; }
  return { L, r, b, lines, d0, floorY, planeEnd, at, upMax, downMax };
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true, show = {} } = o;
  if (!f || f.kind !== 'pulley') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const compact = phone || h < 340 || w < 720;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const bx of HB) Lb.reserve(bx);
  const cardW = compact ? 0 : 300, cardH = 176;
  if (cardW) Lb.reserve({ x: w - cardW - 16, y: h - cardH - 16, w: cardW, h: cardH });

  const Y0 = layout(f), { L, r, b, lines, floorY, at } = Y0;
  const d0 = { ...Y0.d0 };
  let { planeEnd } = Y0;
  // the box: the pulley, both lines' reach, the floor
  const xs = [-r * 2, r * 2], ys = [r * 2.4, floorY];
  for (const n of ['A', 'B']) {
    const l = lines[n], far = l.p.hang ? 0 : planeEnd[n];
    xs.push(l.attach.x + l.dir.x * far + l.sx * b, at(n, 0).x + l.sx * b * 1.5); ys.push(l.attach.y + l.dir.y * far);
  }
  const area = { left: phone ? 14 : HB[0].w + 30, right: w - (cardW ? cardW + 34 : 14), top: HB[0].h * (phone ? 1.1 : 0.5) + 10, bottom: h - (compact ? 60 : 40) };
  const fit = fitSide({ xLo: Math.min(...xs) - b * 2.5, xHi: Math.max(...xs) + b * 2.5, yLo: floorY, yHi: Math.max(...ys) + b }, area, { sky: 0.5 });
  const { k, X, Y } = fit, S = (q) => ({ x: X(q.x), y: Y(q.y) });
  const bpx = clamp(b * k * 1.6, 34, 70), rpx = clamp(bpx * 0.72, 16, 46);
  // the rising one never jams against the wheel: when it would, the pulley stands higher (both lines lengthen alike, so the heights keep)
  if (f.up) { const gap = (d0[f.up] - Y0.upMax) * k, need = rpx * 1.5 + bpx * 0.6; if (gap < need) { const dd = (need - gap) / k; if (lines.A.p.hang && lines.B.p.hang) { d0.A += dd; d0.B += dd; } else d0[f.up] += dd; } }
  // the lines on screen, from the wheel's rim: a hanging string drops from its side, a face's string leaves it square to the face
  const C0 = S({ x: 0, y: 0 });
  const attS = (n) => { const l = lines[n]; return l.p.hang ? { x: C0.x + l.sx * rpx, y: C0.y } : { x: C0.x + l.nor.x * rpx, y: C0.y - l.nor.y * rpx }; };
  const dirS = (n) => ({ x: lines[n].dir.x, y: -lines[n].dir.y });
  const SP = (n, t) => { const a0 = attS(n), dd = dirS(n), s = (d0[n] - f.towards[n](t)) * k; return { x: a0.x + dd.x * s, y: a0.y + dd.y * s }; };
  // the floor: under a hanging mass's bottom where it lands, else the layout's
  const hangDown = f.down && lines[f.down].p.hang && f.h != null;
  const floorPx = hangDown ? SP(f.down, f.t1).y + bpx * 0.444 : f.down && f.h != null ? SP(f.down, f.t1).y + lines[f.down].nor.y * bpx * 0.36 + 2 : Y(floorY);

  // ── the room: the lab wall down to the floor
  labWall(g, w, floorPx, h);

  // ── what each line runs along: a wedge's faces, a table, or nothing (it hangs)
  const C = S({ x: 0, y: 0 });
  const planes = ['A', 'B'].filter((n) => !lines[n].p.hang);
  const faceAt = (n, s) => { const a0 = attS(n), dd = dirS(n); return { x: a0.x + dd.x * s * k, y: a0.y + dd.y * s * k }; };
  // each face runs down to the floor
  planeEnd = { ...planeEnd }; for (const n of Object.keys(planeEnd)) { const dd = dirS(n); if (dd.y > 1e-6) planeEnd[n] = (floorPx - attS(n).y - lines[n].nor.y * bpx * 0.36) / dd.y / k; }
  const baseOff = (n) => { const l = lines[n]; return { x: -l.nor.x * (bpx * 0.36), y: l.nor.y * (bpx * 0.36) }; };   // from the string's line to the face, on screen
  const sloped = planes.filter((n) => lines[n].p.alpha > 0), tabled = planes.filter((n) => lines[n].p.alpha === 0);
  if (sloped.length) {
    // the wedge: its faces from the top under the pulley down to the floor; a hanging side is its upright face
    const pts = [];
    const top = (n) => { const q = faceAt(n, 0), o2 = baseOff(n); return { x: q.x + o2.x, y: q.y + o2.y }; };
    const foot = (n) => { const q = faceAt(n, planeEnd[n]), o2 = baseOff(n); return { x: q.x + o2.x, y: floorPx }; };
    const upright = (n) => C.x + lines[n].sx * Math.max(2, rpx - bpx * 0.55 - 4);
    for (const n of ['A', 'B']) {
      if (!lines[n].p.hang && lines[n].p.alpha > 0) { if (n === 'A') pts.push(foot(n), top(n)); else pts.push(top(n), foot(n)); }
      else if (lines[n].p.hang) { const ux = upright(n), ty = Math.min(...sloped.map((m) => top(m).y)); if (n === 'A') pts.push({ x: ux, y: floorPx }, { x: ux, y: ty }); else pts.push({ x: ux, y: ty }, { x: ux, y: floorPx }); }
    }
    softShadow(g, (pts[0].x + pts[pts.length - 1].x) / 2, floorPx + 2, Math.abs(pts[pts.length - 1].x - pts[0].x) * 0.55, 8, 0.9);
    const wg = g.createLinearGradient(0, Math.min(...pts.map((q) => q.y)), 0, floorPx);
    wg.addColorStop(0, E.night ? '#8a6a48' : '#c99a62'); wg.addColorStop(1, E.night ? '#5c4430' : '#8f6236');
    g.fillStyle = wg; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(50,30,10,0.55)'; g.lineWidth = 1.4; g.stroke();
    g.save(); g.clip(); g.strokeStyle = 'rgba(70,40,15,0.18)'; g.lineWidth = 1;
    for (let yy = floorPx - 8; yy > Math.min(...pts.map((q) => q.y)); yy -= 9) { g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy - 3, w * 0.6, yy + 3, w, yy); g.stroke(); }
    g.restore();
    // the angle at each face's foot
    for (const n of sloped) {
      const l = lines[n], q = foot(n), R0 = clamp(k * L * 0.35, 30, 70), a0 = l.sx < 0 ? -l.al : Math.PI + l.al, a1 = l.sx < 0 ? 0 : Math.PI;
      g.strokeStyle = P.ink; g.lineWidth = 1.5; g.beginPath(); g.arc(q.x, q.y, R0, Math.min(a0, a1), Math.max(a0, a1)); g.stroke();
      const mid = (a0 + a1) / 2;
      Lb.add(`${num(l.p.alpha, 1, { trim: true })}°`, q.x + Math.cos(mid) * (R0 + 16), q.y + Math.sin(mid) * (R0 + 16) + 4, { color: P.ink, size: 14, weight: 700, pri: 10, maxPush: 10 });
    }
  }
  if (tabled.length) {
    const n = tabled[0], l = lines[n], q = faceAt(n, 0), o2 = baseOff(n), topY = q.y + o2.y;
    const edge = C.x + (l.sx < 0 ? 1 : -1) * Math.max(2, rpx - bpx * 0.55 - 4);
    const back = faceAt(n, planeEnd[n]).x;
    if (l.sx < 0) table(g, back, edge, topY, floorPx); else { g.save(); g.translate(2 * C.x, 0); g.scale(-1, 1); table(g, 2 * C.x - back, 2 * C.x - edge, topY, floorPx); g.restore(); }
  }

  // ── the pulley's bracket: from the wedge or table top, or from a beam above when both hang
  g.save();
  g.strokeStyle = E.night ? '#5b636c' : '#4b535c'; g.lineWidth = Math.max(3, rpx * 0.35); g.lineCap = 'round';
  if (!planes.length) {
    const beamY = Math.max(8, C.y - rpx * 4.5);
    g.fillStyle = E.night ? '#3a3f45' : '#59616a'; g.fillRect(C.x - rpx * 5, beamY - 10, rpx * 10, 12);
    g.beginPath(); g.moveTo(C.x, beamY); g.lineTo(C.x, C.y); g.stroke();
  } else { g.beginPath(); g.moveTo(C.x, C.y); g.lineTo(C.x, C.y + rpx * 1.6); g.stroke(); }
  g.restore();

  // ── the string: from each particle to the wheel, over its top; slack, the falling one's part sags
  const pos = { A: SP('A', t), B: SP('B', t) }, taut = f.taut(t);
  const att = { A: attS('A'), B: attS('B') };
  const tie = (n) => { const l = lines[n]; return l.p.hang ? { x: pos[n].x, y: pos[n].y - bpx * 0.62 } : { x: pos[n].x + l.nor.x * 0, y: pos[n].y }; };
  g.save(); g.strokeStyle = E.night ? '#e9e2cf' : '#7d6c4c'; g.lineWidth = 2; g.lineCap = 'round';
  const sAng = (q) => Math.atan2(q.y - C.y, q.x - C.x);
  g.beginPath(); g.arc(C.x, C.y, rpx, sAng(att.A), sAng(att.B) + (sAng(att.B) < sAng(att.A) ? TAU : 0)); g.stroke();
  for (const n of ['A', 'B']) {
    const a0 = att[n], e = tie(n);
    g.beginPath(); g.moveTo(a0.x, a0.y);
    if (!taut && fired && n === f.down) { const sag = Math.min(40, Math.hypot(e.x - a0.x, e.y - a0.y) * 0.12 + 8); g.quadraticCurveTo((a0.x + e.x) / 2 + sag * (lines[n].p.hang ? 1 : 0), (a0.y + e.y) / 2 + sag, e.x, e.y); }
    else g.lineTo(e.x, e.y);
    g.stroke();
  }
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.8; for (const n of ['A', 'B']) { const a0 = att[n], e = tie(n); g.beginPath(); g.moveTo(a0.x + 1, a0.y + 1); g.lineTo(e.x + 1, e.y + 1); g.stroke(); }
  g.restore();
  // the wheel turns by the string's travel
  pulleyWheel(g, C.x, C.y, rpx, (f.towards[f.up || 'A'](Math.min(t, f.t1 ?? f.tMax)) / Math.max(r, 1e-9)) * (f.up === 'B' ? -1 : 1));

  // ── the floor marks: where the falling one lands
  const thudT = f.t1;
  if (f.down && lines[f.down].p.hang && f.h != null) {
    const q = SP(f.down, f.tMax);
    g.fillStyle = withAlpha(P.ink, 0.08); g.beginPath(); g.ellipse(q.x, floorPx + 2, bpx * 0.7, 4, 0, 0, TAU); g.fill();
    // the drop: from where it started to the floor (a vertical dimension, solid: rule 2)
    const s0 = SP(f.down, 0), xd = q.x + lines[f.down].sx * (bpx * 0.6 + 110);
    stroke(g, [{ x: xd, y: s0.y + bpx * 0.43 }, { x: xd, y: floorPx }], { color: P.disp, width: 1.6 });
    for (const yy of [s0.y + bpx * 0.43, floorPx]) stroke(g, [{ x: xd - 6, y: yy }, { x: xd + 6, y: yy }], { color: P.disp, width: 1.6 });
    Lb.add(T`h = ${sf(f.h)} [m]`, xd + lines[f.down].sx * 10, (s0.y + floorPx) / 2, { color: P.disp, size: 13, weight: 700, align: lines[f.down].sx > 0 ? 'left' : 'right', pri: 9, maxPush: 20 });
  }

  // ── the particles
  for (const n of ['A', 'B']) {
    const l = lines[n], q = pos[n], tint = n === 'A' ? '#8d96a0' : '#a08a6e';
    // (named in the question: drawn as what it is — js/scene/cast.js)
    const who = castNow(), noun = who?.names?.[n], o3 = l.p.hang ? { x: 0, y: bpx * 0.78 } : baseOff(n), wide = Math.min(bpx * 2.1, l.p.hang ? rpx * 2.6 + 30 : bpx * 2.4), tall = bpx * (l.p.hang ? 1.4 : 1.7);
    const art = !noun ? null : l.p.hang ? who.flat(g, noun, q.x, q.y - bpx * 0.44, wide, tall, { hung: true, kg: l.p.m }) : who.flat(g, noun, q.x + o3.x, q.y + o3.y, wide, tall, { flip: l.sx > 0, spin: l.sx < 0 ? -l.al : l.al, kg: l.p.m });
    // (what hangs wider than it is tall is slung by two short ropes from the end of the string)
    if (art && l.p.hang) { const s = art.w > art.h * 1.1 ? art.w * 0.3 : 0; for (const d of s ? [-s, s] : [0]) stroke(g, [{ x: q.x, y: q.y - bpx * 0.66 }, { x: q.x + d, y: q.y - bpx * 0.4 + (s ? art.h * 0.12 : 0) }], { color: '#7a6a4f', width: 2 }); }
    if (art) { /* drawn */ }
    else if (l.p.hang) hangingMass(g, q.x, q.y + bpx * 0.1, bpx * 0.8, tint);
    else { const o2 = baseOff(n); slideBlock(g, q.x + o2.x, q.y + o2.y, bpx, l.sx < 0 ? -l.al : l.al, n === 'A' ? '#b98a55' : '#9c7a4e'); }
    Lb.reserve({ x: q.x - bpx * 0.5, y: q.y - bpx * 0.6, w: bpx, h: bpx * 1.1 });
    const lx = q.x, ly = l.p.hang ? q.y + bpx * (noun ? 1.12 : 0.78) : q.y - bpx * (noun ? 1.45 : 0.95);
    Lb.add(`${noun ? noun.charAt(0).toUpperCase() + noun.slice(1) : n} ${T`${sf(l.p.m)} [kg]`}`, lx, ly, { color: P.ink, size: 14, weight: 800, align: 'center', pri: 8, maxPush: 26 });
  }
  // the landing: a thud and a puff of dust
  if (fired && thudT != null && t >= thudT && f.down) {
    const q = SP(f.down, thudT), e = ageOf(t, thudT, f.tMax, 0.7);
    dust(g, q.x, floorPx, e.age, e.life, { size: 0.9 });
    pulse(g, q.x, Math.min(q.y, floorPx - 4), e.age, e.life, P.mark, { radius: 26 });
  }
  // the distance it slides to the floor, said along its face
  if (f.down && !lines[f.down].p.hang && f.h != null) { const a0 = SP(f.down, 0), a1 = SP(f.down, f.t1), l = lines[f.down]; Lb.add(T`h = ${sf(f.h)} [m]`, (a0.x + a1.x) / 2 - l.nor.x * (bpx + 26), (a0.y + a1.y) / 2 + l.nor.y * (bpx + 26), { color: P.disp, size: 13, weight: 700, pri: 9, maxPush: 20 }); }
  // the moment it is taut again, the one that rose is back where the string catches it
  if (fired && f.tTaut != null && t >= f.tTaut - 1e-9) { const q = pos[f.up], e = ageOf(t, f.tTaut, f.tMax + 0.8, 0.8); pulse(g, q.x, q.y, e.age, e.life, P.mark, { radius: 24 }); }

  // ── velocity and acceleration on each moving particle, along its own line (vertical solid; across, dashed: rule 2)
  const vmax = Math.max(1e-9, ...Array.from({ length: 41 }, (_, i) => Math.abs(f.vel((f.tMax * i) / 40))));
  const amax = Math.max(1e-9, Math.abs(f.a), Math.abs(f.a2 || 0), Math.abs(f.back || 0));
  for (const n of ['A', 'B']) {
    const l = lines[n], v = f.speedOf[n](t), A = n === f.up ? f.acc(t) : n === f.down && taut ? -f.a : 0;
    const u = { x: -l.dir.x, y: l.dir.y };   // towards the pulley, on screen
    const dash = l.p.alpha === 0 ? [6, 4] : null, q = pos[n];
    const off = l.p.hang ? { x: l.sx * (bpx * 0.6 + 8), y: 0 } : { x: l.nor.x * (bpx * 1.1), y: -l.nor.y * (bpx * 1.1) };
    const row = (val, max, col, unit, width, shift) => {
      const len = Math.min((Math.abs(val) / max) * 70, 70); if (!(len >= 5)) return;
      const sgn = Math.sign(val), bx = q.x + off.x + (l.p.hang ? l.sx * shift : 0), by = q.y + off.y + (l.p.hang ? 0 : -shift);
      arrow(g, bx, by, bx + sgn * u.x * len, by + sgn * u.y * len, { color: col, width, head: Math.min(9, len * 0.6), dash });
      Lb.add(T`${s3(Math.abs(val))} [${unit}]`, bx + sgn * u.x * (len + 12) + (l.p.hang ? 0 : 0), by + sgn * u.y * (len + 12) + 4, { color: col, size: 13, weight: 700, align: l.p.hang ? (l.sx > 0 ? 'left' : 'right') : 'center', pri: 9, maxPush: 26 });
    };
    if (show.velocity !== false && fired) row(v, vmax, P.vel, 'm s^-1', 2.6, 0);
    if (fired && Math.abs(A) > 1e-9) row(A, amax, P.acc, 'm s^-2', 2.2, 18);
  }
  // held by friction: said where it would move
  if (!f.moves) Lb.add(f.Dpull === 0 ? 'balanced: neither moves' : 'friction holds them: neither moves', C.x, C.y - rpx - 22, { color: P.mark, size: 13, weight: 700, pri: 10, maxPush: 30 });
  Lb.draw(g, w, h);

  // ── the free-body diagrams, one for each, on a card (or a caption on a small stage)
  unview(g);
  const FF = f.forces(t);
  const lab = (txt, x, y, col, al2 = 'left') => { g.save(); g.font = '700 13px system-ui, sans-serif'; g.fillStyle = col; g.textAlign = al2; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = withAlpha(P.card, 0.9); g.lineJoin = 'round'; g.strokeText(txt, x, y); g.fillText(txt, x, y); g.restore(); };
  if (cardW) {
    const cx = w - cardW - 16, cy = h - cardH - 16;
    paper(g, cx, cy, cardW, cardH);
    lab(taut || !f.moves ? 'The forces on each' : 'Slack: no tension', cx + 12, cy + 16, P.muted);
    const big = Math.max(f.A.W, f.B.W, f.T, 1e-9), sc = 40 / big, Lm = (x) => Math.max(16, x * sc);
    ['A', 'B'].forEach((n, i) => {
      const l = lines[n], F0 = FF[n], bx = cx + 62 + i * 150, by = cy + 92, tilt = l.p.hang ? 0 : (l.sx < 0 ? l.al : -l.al);
      g.save(); g.translate(bx, by); g.rotate(-tilt);
      g.fillStyle = withAlpha(P.ink, 0.1); g.strokeStyle = P.ink; g.lineWidth = 1.2; g.beginPath(); g.roundRect(-13, -10, 26, 20, 3); g.fill(); g.stroke();
      const tips = [];
      // the tension: along the string, towards the pulley (up when it hangs; up the face, inward, on a plane)
      const tx = l.p.hang ? 0 : -l.sx, ty = l.p.hang ? -1 : 0;
      const ty0 = l.p.hang ? 0 : -4;
      if (F0.T > 1e-9) { const lt = Lm(F0.T); arrow(g, tx * 13, ty * 10 + ty0, tx * (13 + lt), ty * (10 + lt) + ty0, { color: P.ink, width: 2.3, head: 8 }); tips.push(['T', tx * (13 + lt + 9), ty * (10 + lt + 9) + ty0 - (l.p.hang ? 0 : 8)]); }
      if (!l.p.hang) {
        arrow(g, 0, -10, 0, -10 - Lm(F0.R), { color: P.ink, width: 2, head: 7 }); tips.push(['R', 6, -10 - Lm(F0.R) - 6]);
        if (Math.abs(F0.F) > 1e-9) { const fx = Math.sign(F0.F) * tx; arrow(g, fx * 13, 7, fx * (13 + Lm(Math.abs(F0.F))), 7, { color: P.ink, width: 2, head: 7 }); tips.push(['F', fx * (13 + Lm(Math.abs(F0.F)) + 8), 18]); }
      }
      g.restore();
      arrow(g, bx, by + 10, bx, by + 10 + Lm(F0.W), { color: P.ink, width: 2.2, head: 8 });
      const c0 = Math.cos(tilt), s0 = Math.sin(tilt);
      for (const [sym, x, y] of tips) lab(T`${sym}`, bx + x * c0 + y * s0, by - x * s0 + y * c0, P.ink, 'center');
      lab(T`${sf(F0.W)} [N]`, bx + 8, by + 10 + Lm(F0.W) - 2, P.ink);
      lab(n, bx - 42, cy + 40, P.ink);
      if (!l.p.hang) lab(`${T`R = ${sf(F0.R)} [N]`}${F0.F != null && Math.abs(F0.F) > 1e-9 ? `, ${T`F = ${sf(Math.abs(F0.F))} [N]`}` : ''}`, bx, cy + cardH - 14, P.ink, 'center');
    });
    lab(f.T == null ? 'T not fixed by the laws' : T`T = ${sf(taut || !f.moves ? f.T : 0)} [N]`, cx + cardW - 12, cy + 16, P.ink, 'right');
  } else {
    const parts = [f.T == null ? 'T not fixed by the laws' : taut || !f.moves ? T`T = ${sf(f.T)} [N]` : 'slack: no tension', f.moves ? T`a = ${sf(f.a)} [m s^-2]` : 'at rest'];
    g.save(); g.font = '700 13px system-ui, sans-serif'; g.textBaseline = 'middle';
    const one = parts.join(', '), tw = g.measureText(one).width + 14;
    paper(g, 10, h - 34, tw, 26); g.fillStyle = P.ink; g.fillText(one, 17, h - 21); g.restore();
  }
  return null;
}

/** The card's sketch: two masses over a pulley. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="52" fill="#d9d8cb"/><rect x="0" y="52" width="120" height="8" fill="#8f8a7a"/>
    <rect x="40" y="3" width="40" height="4" fill="#59616a"/><line x1="60" y1="7" x2="60" y2="12" stroke="#4b535c" stroke-width="2"/>
    <circle cx="60" cy="15" r="5" fill="#9aa4ae" stroke="#59626c"/>
    <line x1="55" y1="15" x2="55" y2="28" stroke="#f6f0de" stroke-width="1.2"/><line x1="65" y1="15" x2="65" y2="38" stroke="#f6f0de" stroke-width="1.2"/>
    <rect x="50" y="28" width="10" height="12" rx="1.5" fill="#8d96a0"/><rect x="60" y="38" width="10" height="9" rx="1.5" fill="#a08a6e"/>
  </svg>`;
}
