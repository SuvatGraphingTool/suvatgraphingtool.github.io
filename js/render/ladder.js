// ladder.js — the stage for a rod at rest under forces that are not parallel:
//
//   ladder   a wooden ladder against the brick wall of a house, on a paved
//            garden path, a decorator climbing it; or, on a rail, the ladder's
//            top resting on a steel barrier rail at C
//   hinge    a shop sign's bracket: a steel rod hinged to a brick wall at A,
//            held by a chain to the wall above (or a strut from below), the
//            sign hanging from it where the paper's load is
//
// Every force is drawn where it acts, in ink (a force has no hue of its own,
// rule 2), all to one scale and each with its size: the ground's R and F at the
// foot, the wall's S (and its friction) at the top, the rail's N at right angles
// to the ladder, the weights at G and where the person stands; for a hinged rod,
// the string's tension (or the strut's thrust) and the hinge's two components.
// The person climbs from the foot (the load slides out from the wall) as the
// clock runs: the forces are the equilibrium's at every instant. On the point of
// slipping the foot pulses; a ladder that cannot stand slides.
//
// Everything drawn is read from js/core/ladder.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, stroke } from './util.js';
import { fitSide, env, softShadow, landscape, stone } from './scenery.js';
import { pulse, ageOf } from './effects.js';
import { T, num } from '../notation.js';

const TAU = Math.PI * 2;
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

/** A wooden ladder from (x0, y0) to (x1, y1), px: two stiles and rungs. */
function woodLadder(g, x0, y0, x1, y1, wpx) {
  const E = env(), L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = -uy, ny = ux;
  const stile = (off, shade) => {
    g.strokeStyle = shade; g.lineWidth = clamp(wpx * 0.28, 3, 6); g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0 + nx * off, y0 + ny * off); g.lineTo(x1 + nx * off, y1 + ny * off); g.stroke();
  };
  stile(-wpx / 2, E.night ? '#6e5137' : '#9c7246');
  g.strokeStyle = E.night ? '#8a6a48' : '#c49562'; g.lineWidth = clamp(wpx * 0.18, 2, 4);
  const n = Math.max(4, Math.round(L / clamp(wpx * 1.6, 14, 30)));
  for (let i = 1; i < n; i++) { const s = i / n, cx = x0 + (x1 - x0) * s, cy = y0 + (y1 - y0) * s; g.beginPath(); g.moveTo(cx - nx * wpx / 2, cy - ny * wpx / 2); g.lineTo(cx + nx * wpx / 2, cy + ny * wpx / 2); g.stroke(); }
  stile(wpx / 2, E.night ? '#8b6845' : '#b98853');
  g.lineCap = 'butt';
}

/** A person on the ladder, feet at (x, y), leaning in along the ladder's direction (ux, uy), H px tall. */
function climber(g, x, y, ux, uy, H, dirW) {
  const E = env();
  const hip = { x: x - dirW * H * 0.05, y: y - H * 0.47 }, neck = { x: hip.x + dirW * H * 0.06, y: hip.y - H * 0.34 }, head = { x: neck.x + dirW * H * 0.02, y: neck.y - H * 0.1 };
  const hand = { x: x + ux * H * 0.62, y: y + uy * H * 0.62 };
  g.lineCap = 'round'; g.lineJoin = 'round';
  // legs: one on the rung, one bent to the next
  g.strokeStyle = E.night ? '#3a4a66' : '#36507a'; g.lineWidth = H * 0.085;
  g.beginPath(); g.moveTo(x, y); g.lineTo(hip.x + dirW * H * 0.02, hip.y); g.stroke();
  const knee = { x: x + ux * H * 0.22 - dirW * H * 0.1, y: y + uy * H * 0.22 - H * 0.04 };
  g.beginPath(); g.moveTo(x + ux * H * 0.3, y + uy * H * 0.3); g.lineTo(knee.x, knee.y); g.lineTo(hip.x, hip.y); g.stroke();
  // body: white overalls
  g.strokeStyle = E.night ? '#d9d4c8' : '#f2efe6'; g.lineWidth = H * 0.14;
  g.beginPath(); g.moveTo(hip.x, hip.y); g.lineTo(neck.x, neck.y); g.stroke();
  // arms to the stile
  g.strokeStyle = E.night ? '#c7a084' : '#e0b593'; g.lineWidth = H * 0.06;
  g.beginPath(); g.moveTo(neck.x, neck.y + H * 0.04); g.lineTo(hand.x, hand.y); g.stroke();
  g.beginPath(); g.moveTo(neck.x, neck.y + H * 0.06); g.lineTo(hand.x - ux * H * 0.12, hand.y - uy * H * 0.12 + H * 0.02); g.stroke();
  g.fillStyle = E.night ? '#c7a084' : '#e0b593'; g.beginPath(); g.arc(head.x, head.y, H * 0.075, 0, TAU); g.fill();
  g.fillStyle = E.night ? '#4a3a2a' : '#5b4330'; g.beginPath(); g.arc(head.x, head.y - H * 0.02, H * 0.078, Math.PI, TAU); g.fill();
  g.lineCap = 'butt'; g.lineJoin = 'miter';
}

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true } = o;
  if (!f || f.kind !== 'ladder') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 4); for (const bx of HB) Lb.reserve(bx);
  // below the readouts on the right (the time, the state) and the Resolve button
  const rightTop = Math.max(34, ...HB.filter((b) => b.x > w * 0.4).map((b) => b.y + b.h + 16), 84);
  return f.setup === 'hinge' ? hinge() : ladder();

  function ladder() {
    const L = f.L;
    // a ladder that cannot stand slides after the limit: its angle falls, its foot slides out
    const slideOn = f.stays === false && t > f.t1, u0 = slideOn ? clamp((t - f.t1) / (f.tMax - f.t1), 0, 1) : 0;
    const th = f.theta - (slideOn ? 0.22 * u0 * u0 * f.theta : 0), c = Math.cos(th), s = Math.sin(th);
    // the wall and the rail stay where they are; a sliding ladder's foot moves out
    const c0 = Math.cos(f.theta), s0 = Math.sin(f.theta);
    const wallX = f.top === 'wall' ? L * c0 : null;
    const top = f.top === 'rail' ? { x: f.AC * c0, y: f.AC * s0 } : { x: L * c0, y: L * s0 };
    const ox = !slideOn ? 0 : f.top === 'rail' ? top.x - top.y * c / s : wallX - L * c;
    const area = { left: phone ? 16 : HB[0].w + 24, right: w - (phone ? 16 : 30), top: phone ? HB[0].y + HB[0].h + 12 : rightTop, bottom: h - 34 };
    const fit = fitSide({ xLo: -L * 0.32, xHi: (wallX ?? L * c0) + L * 0.22, yLo: -L * 0.06, yHi: L * s0 + L * 0.12 }, area, { sky: 0.4 });
    const { k, X: Xw, Y } = fit, gy = Y(0), X = (x) => Xw(x + ox);
    landscape(g, w, h, gy, { seed: 41, far: 'hills', sun: true });
    // a paved path along the foot
    g.fillStyle = E.night ? '#4b4540' : '#a59c90'; g.fillRect(0, gy, w, 10);
    g.strokeStyle = withAlpha('#000000', 0.25); g.lineWidth = 1;
    for (let x = (Xw(0) % 46) - 46; x < w; x += 46) { g.beginPath(); g.moveTo(x, gy); g.lineTo(x, gy + 10); g.stroke(); }
    // the house wall, brick, from the wall's line to the right edge, with a window above the ladder's top
    if (wallX != null) {
      const wx = Xw(wallX);
      stone(g, wx, 0, w - wx + 2, gy, { seed: 11, course: 9, color: E.night ? '#7c4f40' : '#a8604a' });
      g.fillStyle = withAlpha('#000000', 0.18); g.fillRect(wx, 0, 5, gy);
      const winY = Y(top.y) - 40;
      if (w - wx > 70 && winY > 20) { g.fillStyle = E.night ? '#2b3a48' : '#c9dbe6'; g.fillRect(wx + 34, winY - 70, 56, 64); g.strokeStyle = '#efeae2'; g.lineWidth = 4; g.strokeRect(wx + 34, winY - 70, 56, 64); g.beginPath(); g.moveTo(wx + 62, winY - 70); g.lineTo(wx + 62, winY - 6); g.stroke(); }
    } else {
      // a steel barrier rail at C, on its post
      const cx = Xw(top.x), cy = Y(top.y);
      g.fillStyle = E.night ? '#6a7078' : '#8b939c'; g.fillRect(cx + Math.sin(f.theta) * 9 - 4, cy + Math.cos(f.theta) * 9, 8, gy - cy - Math.cos(f.theta) * 9);
      // the rail itself, just under the ladder where it rests (at right angles to the rod, below it)
      const rx = cx + Math.sin(f.theta) * 9, ry = cy + Math.cos(f.theta) * 9;
      g.fillStyle = E.night ? '#9aa3ad' : '#c3cbd3'; g.beginPath(); g.arc(rx, ry, 7, 0, TAU); g.fill(); g.strokeStyle = '#3d4248'; g.lineWidth = 1.5; g.stroke();
      Lb.add('the rail', cx + 18, cy + 46, { color: P.muted, size: 13, weight: 700, align: 'left', pri: 5, maxPush: 20 });
    }
    // the ladder
    const A = { x: X(0), y: gy }, Bw = { x: X(L * c), y: Y(L * s) };
    const wpx = clamp(k * 0.42, 12, 24);
    softShadow(g, A.x, gy + 2, wpx, 4, 0.9);
    woodLadder(g, A.x, A.y, Bw.x, Bw.y, wpx);
    for (let i = 1; i <= 11; i++) { const q = { x: A.x + (Bw.x - A.x) * i / 12, y: A.y + (Bw.y - A.y) * i / 12 }; Lb.reserve({ x: q.x - wpx * 0.6, y: q.y - wpx * 0.6, w: wpx * 1.2, h: wpx * 1.2 }); }
    Lb.add('A', A.x + 4, A.y + 24, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 24, align: 'center', push: 'down' });
    Lb.add('B', Bw.x + (f.top === 'wall' ? 18 : 12), Bw.y + 16, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 24, align: 'left', push: 'down' });
    if (f.top === 'rail') Lb.add('C', Xw(top.x) + 22, Y(top.y) + 12, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 20, align: 'left', push: 'down' });
    // θ at the foot
    g.strokeStyle = P.ink; g.lineWidth = 1.4; g.beginPath(); g.arc(A.x, A.y, 42, -th, 0); g.stroke();
    Lb.add(T`theta = ${sf(th * 180 / Math.PI)}°`, A.x + 50 * Math.cos(th / 2) + 4, A.y - 50 * Math.sin(th / 2) - 2, { color: P.ink, size: 13, weight: 800, align: 'left', pri: 9, maxPush: 30 });
    // the person
    const xp = f.xAt(t), H = clamp(k * 1.7, 44, 130), ux = c, uy = -s;
    if (f.wp > 0) { climber(g, X(xp * c), Y(xp * s), ux, uy, H, 1); Lb.reserve({ x: X(xp * c) - H * 0.3, y: Y(xp * s) - H, w: H * 0.6, h: H }); }

    // ── the forces, to one scale
    const F = f.forcesAt(Math.min(t, f.t1)), Wt = f.W + f.wp, sc = clamp(Math.min(h, w) * 0.22, 50, 140) / Math.max(Wt, 1e-9), len = (v) => Math.max(16, Math.abs(v) * sc);
    const lab = (txt, x, y, align = 'left') => Lb.add(txt, x, y, { color: P.ink, size: 13, weight: 800, pri: 9, maxPush: 40, align, push: 'down' });
    arrow(g, A.x - 6, A.y, A.x - 6, A.y - len(F.R), { color: P.ink, width: 2.6, head: 10 }); lab(T`R = ${sf(F.R)} [N]`, A.x - 12, A.y - len(F.R) - 6, 'right');
    if (F.F > 1e-9) { arrow(g, A.x - len(F.F) - 4, A.y + 4, A.x - 4, A.y + 4, { color: P.ink, width: 2.6, head: 10 }); lab(T`F = ${sf(F.F)} [N]`, A.x - len(F.F) - 8, A.y + 9, 'right'); }
    if (f.top === 'wall') {
      // the wall's push, drawn coming out of the wall onto B: clear of whoever is on the ladder
      arrow(g, Bw.x + len(F.S) + 6, Bw.y, Bw.x + 4, Bw.y, { color: P.ink, width: 2.6, head: 10 }); lab(T`S = ${sf(F.S)} [N]`, Bw.x + 10 + len(F.S) / 2, Bw.y - 18, 'center');
      if (F.Fw > 1e-9) { arrow(g, Bw.x + 4, Bw.y, Bw.x + 4, Bw.y - len(F.Fw), { color: P.ink, width: 2.4, head: 9 }); lab(`wall friction ${T`${sf(F.Fw)} [N]`}`, Bw.x - 16, Bw.y - len(F.Fw) - 4, "right"); }
    } else {
      const C = { x: Xw(top.x), y: Y(top.y) }, nx = -s, ny = -c;   // at right angles to the ladder, up and away from the wall side
      arrow(g, C.x, C.y, C.x + nx * len(F.N), C.y + ny * len(F.N), { color: P.ink, width: 2.6, head: 10 }); lab(T`N = ${sf(F.N)} [N]`, C.x + nx * len(F.N) - 6, C.y + ny * len(F.N) - 6, 'right');
    }
    const G = { x: X(f.xG * c), y: Y(f.xG * s) };
    g.fillStyle = P.ink; g.beginPath(); g.arc(G.x, G.y, 3.5, 0, TAU); g.fill();
    arrow(g, G.x, G.y, G.x, G.y + len(f.W), { color: P.ink, width: 2.2, head: 9 }); lab(T`${sf(f.W)} [N]`, G.x + 8, G.y + len(f.W) - 2);
    if (f.wp > 0) { const Pp = { x: X(xp * c), y: Y(xp * s) }; arrow(g, Pp.x + 3, Pp.y, Pp.x + 3, Pp.y + len(f.wp), { color: P.ink, width: 2.2, head: 9 }); lab(T`${sf(f.wp)} [N]`, Pp.x + 10, Pp.y + len(f.wp) - 2); }

    // ── what is happening
    if (fired && t >= f.t1 - 1e-6 && (f.slips || f.stays === false)) {
      const e = ageOf(t, f.t1, f.tMax, 0.7); pulse(g, A.x, A.y, e.age, e.life, P.mark, { radius: 26 });
      Lb.add(f.stays === false ? 'not rough enough: it slips' : 'on the point of slipping', A.x + 30, A.y + 30, { color: P.mark, size: 14, weight: 800, pri: 10, maxPush: 30, align: 'left' });
    } else if (fired && t >= f.t1 - 1e-6 && f.stays) Lb.add('it stays', A.x + 10, A.y + 30, { color: P.muted, size: 13, weight: 700, pri: 8, maxPush: 30, align: 'left' });
    Lb.draw(g, w, h);
    return null;
  }

  function hinge() {
    const L = f.L, ph = f.phi * Math.PI / 180, c = Math.cos(ph), s = Math.sin(ph);
    const D = { x: f.c * c, y: f.c * s }, dir = f.dir;
    // where the string meets the wall: along dir from D to x = 0
    const Cw = { x: 0, y: D.y + (Math.abs(dir.x) > 1e-6 ? (-D.x / dir.x) * dir.y : 0) };
    const yLo = Math.min(0, L * s, Cw.y) - L * 0.55, yHi = Math.max(0, L * s, Cw.y) + L * 0.12;
    const area = { left: phone ? 16 : HB[0].w + 24, right: w - (phone ? 16 : 40), top: phone ? HB[0].y + HB[0].h + 12 : rightTop, bottom: h - 26 };
    const fit = fitSide({ xLo: -L * 0.28, xHi: L * 1.18, yLo, yHi }, area, { sky: 0.5 });
    const { k, X, Y } = fit;
    // a street: sky behind, a brick shop front on the left, the pavement below
    const gy = Y(yLo + L * 0.02);
    landscape(g, w, h, Math.min(h - 6, gy), { seed: 9, far: 'skyline', sun: false });
    const wx = X(0);
    stone(g, 0, 0, wx, Math.min(h, gy) + 2, { seed: 5, course: 9, color: E.night ? '#6f4a3d' : '#9a5a45' });
    g.fillStyle = withAlpha('#000000', 0.22); g.fillRect(wx - 5, 0, 5, Math.min(h, gy));
    // the wall plates at A and C
    const A = { x: X(0), y: Y(0) }, Cp = { x: X(Cw.x), y: Y(Cw.y) };
    g.fillStyle = E.night ? '#3d4046' : '#4a4e55';
    g.fillRect(A.x - 6, A.y - 14, 6, 28); g.fillRect(Cp.x - 6, Cp.y - 10, 6, 20);
    // the string (a chain) or the strut
    const Dp = { x: X(D.x), y: Y(D.y) };
    if (f.thrust) { g.strokeStyle = E.night ? '#8b929b' : '#5d6670'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(Cp.x, Cp.y); g.lineTo(Dp.x, Dp.y); g.stroke(); g.lineCap = 'butt'; }
    else { g.strokeStyle = E.night ? '#cfd3d8' : '#3d4248'; g.lineWidth = 2; g.setLineDash([5, 3]); g.beginPath(); g.moveTo(Cp.x, Cp.y); g.lineTo(Dp.x, Dp.y); g.stroke(); g.setLineDash([]); }
    // the rod, the hinge pin
    const B = { x: X(L * c), y: Y(L * s) };
    g.strokeStyle = E.night ? '#b8c0c8' : '#3e444b'; g.lineWidth = clamp(k * 0.05, 5, 9); g.lineCap = 'round'; g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.stroke(); g.lineCap = 'butt';
    g.fillStyle = E.night ? '#e9e5dc' : '#22252a'; g.beginPath(); g.arc(A.x, A.y, 5, 0, TAU); g.fill();
    for (let i = 1; i <= 11; i++) { const q = { x: A.x + (B.x - A.x) * i / 12, y: A.y + (B.y - A.y) * i / 12 }; Lb.reserve({ x: q.x - 7, y: q.y - 7, w: 14, h: 14 }); }
    Lb.add('A', A.x - 12, A.y - 18, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 12, align: 'right' });
    Lb.add('B', B.x + 14, B.y + 4, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 6, align: 'left' });
    Lb.add('C', Cp.x + 10, Cp.y + (f.thrust ? 16 : -6), { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 6, align: 'left' });
    if (Math.abs(f.c - L) > 1e-9) Lb.add('D', Dp.x + 6, Dp.y - 10, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 6, align: 'left' });
    // the sign, hanging from the load's place
    const xp = f.xAt(t), Hs = { x: X(xp * c), y: Y(xp * s) };
    if (f.wp > 0) {
      const sw = clamp(k * L * 0.28, 50, 110), sh = sw * 0.55, top = Hs.y + 18;
      g.strokeStyle = '#3d4248'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Hs.x - sw * 0.3, Hs.y); g.lineTo(Hs.x - sw * 0.3, top); g.moveTo(Hs.x + sw * 0.3, Hs.y); g.lineTo(Hs.x + sw * 0.3, top); g.stroke();
      g.fillStyle = E.night ? '#2d4a3a' : '#2f6b4b'; g.beginPath(); g.roundRect(Hs.x - sw / 2, top, sw, sh, 4); g.fill();
      g.strokeStyle = '#d8b65a'; g.lineWidth = 2; g.strokeRect(Hs.x - sw / 2 + 4, top + 4, sw - 8, sh - 8);
      g.fillStyle = '#d8b65a'; g.font = `700 ${Math.max(13, Math.round(sh * 0.3))}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CAFÉ', Hs.x, top + sh / 2); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      Lb.reserve({ x: Hs.x - sw / 2, y: top, w: sw, h: sh });
    }
    // ── the forces
    const F = f.forcesAt(Math.min(t, f.t1)), Wt = f.W + f.wp, sc = clamp(Math.min(h, w) * 0.2, 46, 130) / Math.max(Wt, Math.abs(F.T), 1e-9), len = (v) => Math.max(16, Math.abs(v) * sc);
    const lab = (txt, x, y, align = 'left') => Lb.add(txt, x, y, { color: P.ink, size: 13, weight: 800, pri: 9, maxPush: 40, align, push: 'down' });
    // the string's force on the rod, at D, along the string (towards C for a pull, away for a push)
    const tv = { x: dir.x * Math.sign(F.T), y: -dir.y * Math.sign(F.T) }, Tl = len(F.T);
    if (F.T > 0) arrow(g, Dp.x, Dp.y, Dp.x + tv.x * Tl, Dp.y + tv.y * Tl, { color: P.ink, width: 2.6, head: 10 });
    else arrow(g, Dp.x - tv.x * Tl, Dp.y - tv.y * Tl, Dp.x, Dp.y, { color: P.ink, width: 2.6, head: 10 });
    lab(T`${f.thrust ? 'P' : 'T'} = ${sf(Math.abs(F.T))} [N]`, Dp.x + (F.T > 0 ? tv.x * Tl : -tv.x * Tl) + 8, Dp.y + (F.T > 0 ? tv.y * Tl : -tv.y * Tl) - 8);
    // the hinge's components at A
    if (Math.abs(F.X) > 1e-9) { const sx = Math.sign(F.X); const xy = A.y + (sx > 0 ? 14 : 0); arrow(g, A.x + 2, xy, A.x + 2 + sx * len(F.X), xy, { color: P.ink, width: 2.4, head: 9 }); lab(T`X = ${sf(Math.abs(F.X))} [N]`, A.x + 2 + sx * len(F.X) / 2, xy + 18, 'center'); }
    if (Math.abs(F.Y) > 1e-9) { const sy = Math.sign(F.Y); arrow(g, A.x + 10, A.y, A.x + 10, A.y - sy * len(F.Y), { color: P.ink, width: 2.4, head: 9 }); lab(T`Y = ${sf(Math.abs(F.Y))} [N]`, A.x + 16, A.y - sy * len(F.Y) - 4); }
    const G = { x: X(f.xG * c), y: Y(f.xG * s) };
    g.fillStyle = P.ink; g.beginPath(); g.arc(G.x, G.y, 3.5, 0, TAU); g.fill();
    arrow(g, G.x, G.y + 4, G.x, G.y + 4 + len(f.W), { color: P.ink, width: 2.2, head: 9 }); lab(T`${sf(f.W)} [N]`, G.x - 8, G.y + len(f.W), 'right');
    if (f.wp > 0) { arrow(g, Hs.x + 6, Hs.y + 20, Hs.x + 6, Hs.y + 20 + len(f.wp), { color: P.ink, width: 2.2, head: 9 }); lab(T`${sf(f.wp)} [N]`, Hs.x + 14, Hs.y + 20 + len(f.wp)); }
    if (Math.abs(ph) > 1e-6) { g.strokeStyle = P.ink; g.lineWidth = 1.3; g.beginPath(); g.arc(A.x, A.y, 36, ph > 0 ? -ph : 0, ph > 0 ? 0 : -ph); g.stroke(); stroke(g, [A, { x: A.x + 50, y: A.y }], { color: withAlpha(P.ink, 0.4), width: 1 }); }
    if (f.xmax != null && fired && t >= f.t1 - 1e-6 && f.xmax < L) { const e = ageOf(t, f.t1, f.tMax, 0.7); pulse(g, Dp.x, Dp.y, e.age, e.life, P.mark, { radius: 22 }); Lb.add('any further and the string breaks', Hs.x, Hs.y - 26, { color: P.mark, size: 13, weight: 800, pri: 10, maxPush: 30 }); }
    Lb.draw(g, w, h);
    return null;
  }
}

/** The card's sketch: a ladder against a wall, the forces at each end. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="86" y="2" width="32" height="50" fill="#a8604a" opacity="0.75"/>
    <path d="M0 52 H120" stroke="var(--border)" stroke-width="1.2"/>
    <path d="M34 52 L86 10" stroke="#9c7246" stroke-width="3" stroke-linecap="round"/>
    <path d="M42 46 L46 50 M52 38 L56 42 M62 30 L66 34 M72 22 L76 26" stroke="#c49562" stroke-width="1.6"/>
    <path d="M30 52 V36 M28 39 L30 35 L32 39" stroke="var(--ink)" stroke-width="1.6" fill="none"/>
    <path d="M86 10 H70 M73 8 L69 10 L73 12" stroke="var(--ink)" stroke-width="1.6" fill="none"/>
    <path d="M16 55 H30 M27 53 L31 55 L27 57" stroke="var(--ink)" stroke-width="1.6" fill="none"/>
  </svg>`;
}
