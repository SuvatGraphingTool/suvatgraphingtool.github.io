// elastic.js — the stage for a particle on a light elastic string: in a
// laboratory, the string tied to a peg O at the top of a smooth ramp at its
// angle, or to a clamp stand's arm when it hangs. The string is drawn as a
// stretched band while it is taut and a loose curve while it is slack; along the
// line the natural length, the balance point and the two turning points are
// marked. Three bars show the energy changing hands: kinetic, elastic, and of height.
//
// Everything drawn is read from js/core/elastic.js (rule 4).

import { fitCanvas, palette, clamp, labels, arrow, withAlpha, hudBoxes, unview, stroke } from './util.js';
import { env, paper, softShadow } from './scenery.js';
import { labWall } from './bench.js';
import { hangingMass } from './pulley.js';
import { parcel } from './statics.js';
import { T, num } from '../notation.js';

const D2R = Math.PI / 180;
const sf = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });

export function render(canvas, cam, o) {
  const { traj: f, t: tRaw, fired = true, show = {} } = o;
  if (!f || f.kind !== 'elastic') return null;
  const { ctx: g, w, h } = fitCanvas(canvas);
  const P = palette(), Lb = labels(), E = env(), phone = w < 520;
  const t = fired ? clamp(tRaw, 0, f.tMax) : 0;
  const HB = hudBoxes(w, 3); for (const b of HB) Lb.reserve(b);
  const floorY = h - 16; labWall(g, w, floorY, h);
  const cardW = phone ? 0 : 210; if (cardW) Lb.reserve({ x: w - cardW - 16, y: h - 150, w: cardW, h: 134 });

  // ── the line from O, at its angle: down the ramp (or straight down) is the positive way
  const al = f.alpha * D2R, ux = Math.cos(al), uy = Math.sin(al);
  const lo = Math.min(0, f.highest), hi = Math.max(f.lowest, f.l * 1.05), span = hi - lo;
  const avail = { w: w - (cardW ? cardW + 60 : 40) - (phone ? 20 : HB[0].w + 40), h: floorY - (HB[0].h * 0.6 + 40) - 30 };
  const k = Math.min(ux > 1e-6 ? avail.w / (span * ux + 0.3) : Infinity, avail.h / (span * uy + 0.2));
  const Ox = (phone ? 20 : HB[0].w + 40) + (ux > 1e-6 ? (-lo * ux + 0.1) * k : avail.w * 0.4), Oy = HB[0].h * 0.6 + 40 + (-lo * uy + 0.05) * k;
  const at = (dd) => ({ x: Ox + dd * ux * k, y: Oy + dd * uy * k });
  // the ramp under the line (or the clamp stand above O)
  if (f.alpha < 90) {
    const a = at(lo - 0.08 * span), b = at(hi + 0.08 * span), off = 4;
    softShadow(g, (a.x + b.x) / 2, floorY + 2, Math.abs(b.x - a.x) * 0.5, 6, 0.8);
    const wg = g.createLinearGradient(0, a.y, 0, floorY); wg.addColorStop(0, E.night ? '#8a6a48' : '#c99a62'); wg.addColorStop(1, E.night ? '#5c4430' : '#8f6236');
    g.fillStyle = wg; g.beginPath(); g.moveTo(a.x - uy * off, a.y + ux * off); g.lineTo(b.x - uy * off, b.y + ux * off); g.lineTo(b.x, floorY); g.lineTo(a.x, floorY); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(50,30,10,0.5)'; g.lineWidth = 1.2; g.stroke();
    Lb.add(`${sf(f.alpha)}°`, b.x - 50, floorY - 10, { color: P.ink, size: 14, weight: 700, pri: 8, maxPush: 10 });
  } else {
    g.fillStyle = E.night ? '#4c535a' : '#59616a'; g.fillRect(Ox - 6, Oy - 10, 90, 10); g.fillRect(Ox + 76, Oy - 10, 10, floorY - Oy + 10);
  }
  g.fillStyle = P.ink; g.beginPath(); g.arc(Ox, Oy, 5, 0, Math.PI * 2); g.fill();
  Lb.add('O', Ox - 14, Oy - 6, { color: P.ink, size: 15, weight: 800, pri: 10, maxPush: 6 });

  // ── the marks along the line: natural length, balance, turns
  const mark = (dd, txt, col, side = 1) => { const q = at(dd), nx = -uy * side, ny = ux * side; stroke(g, [{ x: q.x + nx * 6, y: q.y + ny * 6 }, { x: q.x + nx * 22, y: q.y + ny * 22 }], { color: col, width: 1.6 }); Lb.add(txt, q.x + nx * 34, q.y + ny * 34 + 4, { color: col, size: 13, weight: 700, pri: 8, maxPush: 20, align: side > 0 && f.alpha === 90 ? 'right' : 'center' }); };
  mark(f.l, 'natural length', P.muted); mark(f.de, 'balances', P.mark, -1); mark(f.lowest, 'turns', P.disp); if (isFinite(f.highest)) mark(f.highest, 'turns', P.disp, -1);

  // ── the string and the particle
  const dd = f.dist(t), q = at(dd), taut = dd > f.l;
  g.save(); g.strokeStyle = E.night ? '#e8c46a' : '#b9862d'; g.lineCap = 'round';
  if (taut) { g.lineWidth = clamp(3.4 * Math.sqrt(f.l / dd), 1.6, 3.4); g.beginPath(); g.moveTo(Ox, Oy); g.lineTo(q.x, q.y); g.stroke(); }
  else { g.lineWidth = 3; const sag = (f.l - Math.max(dd, 0)) * k * 0.35, nx = f.alpha === 90 ? 1 : uy, ny = f.alpha === 90 ? 0 : -ux;   // on a ramp the slack loop lifts off the surface, not through it
    const mx = (Ox + q.x) / 2 + nx * sag, my = (Oy + q.y) / 2 + ny * sag; g.beginPath(); g.moveTo(Ox, Oy); g.quadraticCurveTo(mx, my, q.x, q.y); g.stroke(); }
  g.restore();
  const bs = clamp(k * f.l * 0.18, 26, 56);
  if (f.alpha === 90) hangingMass(g, q.x, q.y + bs * 0.55, bs * 0.8, '#8d96a0'); else parcel(g, q.x + uy * 0 , q.y, bs, al);
  // its velocity, along the line (solid unless the line is level: rule 2)
  const v = f.vel(t), vlen = Math.min(80, (Math.abs(v) / Math.max(f.vmax, 1e-9)) * 80);
  if (fired && vlen >= 5 && show.velocity !== false) { const sg = Math.sign(v), b0 = { x: q.x + (f.alpha === 90 ? bs * 0.7 : -uy * bs), y: q.y + (f.alpha === 90 ? 0 : ux * -bs) }; arrow(g, b0.x, b0.y, b0.x + sg * ux * vlen, b0.y + sg * uy * vlen, { color: P.vel, width: 2.6, head: 9 }); Lb.add(T`${sf(Math.abs(v))} [m s^-1]`, b0.x + sg * ux * (vlen + 12) + 10, b0.y + sg * uy * (vlen + 12), { color: P.vel, size: 13, weight: 700, align: 'left', pri: 9, maxPush: 20 }); }
  Lb.add(taut ? T`T = ${sf(f.tension(t))} [N]` : 'slack', (Ox + q.x) / 2 + 14, (Oy + q.y) / 2, { color: P.ink, size: 13, weight: 800, align: 'left', pri: 8, maxPush: 26 });
  Lb.draw(g, w, h);

  // ── the energy, changing hands: kinetic, elastic, of height (each from its least over the motion)
  unview(g);
  if (cardW) {
    const cx = w - cardW - 16, cy = h - 150, m = f.m, sa = f.sa, gg = f.params.g;
    paper(g, cx, cy, cardW, 134);
    const KE = 0.5 * m * v * v, EPE = taut ? (f.lam * (dd - f.l) ** 2) / (2 * f.l) : 0, GPE = m * gg * sa * (f.lowest - dd);
    const tot = Math.max(KE + EPE + GPE, 1e-9);
    const bar = (i, val, col, name) => { const y = cy + 30 + i * 32; g.save(); g.font = '700 13px system-ui, sans-serif'; g.fillStyle = P.ink; g.textBaseline = 'middle'; g.fillText(name, cx + 12, y - 9); g.restore(); g.fillStyle = withAlpha(P.ink, 0.12); g.fillRect(cx + 12, y, cardW - 24, 9); g.fillStyle = col; g.fillRect(cx + 12, y, (cardW - 24) * clamp(val / tot, 0, 1), 9); };
    bar(0, KE, P.vel, `kinetic ${T`${sf(KE)} [J]`}`); bar(1, EPE, P.mark, `elastic ${T`${sf(EPE)} [J]`}`); bar(2, GPE, P.disp, `of height ${T`${sf(GPE)} [J]`}`);
  }
  return null;
}

/** The card's sketch: a block on a ramp, tied up the slope by an elastic string. */
export function thumb() {
  return `<svg viewBox="0 0 120 60" aria-hidden="true">
    <rect x="0" y="0" width="120" height="54" fill="#d9d8cb"/><rect x="0" y="54" width="120" height="6" fill="#8f8a7a"/>
    <path d="M14 16 L106 54 L14 54z" fill="#c99a62"/><circle cx="16" cy="14" r="2.5" fill="#222"/>
    <path d="M16 14 L62 33" stroke="#b9862d" stroke-width="1.6"/><rect x="60" y="27" width="12" height="9" transform="rotate(22 66 32)" fill="#d8b27a"/>
  </svg>`;
}
