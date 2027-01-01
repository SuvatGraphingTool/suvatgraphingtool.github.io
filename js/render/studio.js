// studio.js — beside a drawn scene's 3D: the same motion in 2D, side on, and every graph of it,
// all on the 3D's own clock (js/ai/drawn.js wires the clock).
//
// The 2D is the abstracted picture: the path, where it is now, and the velocity there resolved
// into its two parts — at any point, by clicking the path. The graphs are every one a question
// can ask for: displacement, velocity (both parts), speed, acceleration and distance against
// time. Every value comes from js/scene/motion.js (rule 4): nothing is worked out here.
// Colour is the quantity, dash is the direction (rule 2); no text under 13 px (rule 3);
// every quantity set as maths (rule 1).

import { drawGraph } from './graphs.js';
import { palette, fitCanvas } from './util.js';
import { mathText } from '../notation.js';
import { valueSrc } from './sketch2d.js';
import { paintScene, kindOf } from './scene2d.js';
import { pulledIn, pullsOn } from '../scene/pulls.js';
import { mayBeAnimal, prepare } from './side.js';
import { breaksIn } from './breaks2d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const say = (src) => { try { return mathText(src); } catch { return src; } };
// (a value the engine leaves a hair off zero — a landing at −4 × 10⁻¹⁶ m — is zero)
const clean = (v) => (fin(v) && Math.abs(v) < 1e-9 ? 0 : v);
const q = (sym, v, unit) => say(`${sym} = ${fin(v) ? valueSrc(+clean(v).toPrecision(4)) : '?'}${unit ? ` [${unit}]` : ''}`);
// (on a canvas a part of a velocity is said in words: Unicode has no subscript y — design/notation.md)
const part = (word, v, unit) => `${word} ${say(`${fin(v) ? valueSrc(+clean(v).toPrecision(4)) : '?'}${unit ? ` [${unit}]` : ''}`)}`;

/** the graphs, as drawGraph takes them: every one, for this body's motion */
export function graphList(m, P) {
  const T = m.tMax;
  return [
    { key: 's', name: 'Displacement', title: 'Displacement–time', unit: 'm', series: [
      { label: 'vertical', tag: 'y', fn: m.sy, color: P.disp, dash: null },
      { label: 'horizontal', tag: 'x', fn: m.sx, color: P.disp, dash: [6, 4] }] },
    { key: 'v', name: 'Velocity', title: 'Velocity–time', unit: 'm s⁻¹', series: [
      { label: 'vertical', tag: 'vertical', fn: m.vy, color: P.vel, dash: null },
      { label: 'horizontal', tag: 'horizontal', fn: m.vx, color: P.vel, dash: [6, 4] }], shade: { index: 0, label: 'area = vertical displacement' } },
    { key: 'speed', name: 'Speed', title: 'Speed–time', unit: 'm s⁻¹', series: [
      { label: 'speed', tag: 'speed', fn: m.speed, color: P.vel, dash: null }], shade: { index: 0, label: 'area = distance' } },
    { key: 'a', name: 'Acceleration', title: 'Acceleration–time', unit: 'm s⁻²', series: [
      { label: 'vertical', tag: 'vertical', fn: m.ay, color: P.acc, dash: null },
      { label: 'horizontal', tag: 'horizontal', fn: m.ax, color: P.acc, dash: [6, 4] }] },
    { key: 'd', name: 'Distance', title: 'Distance–time', unit: 'm', series: [
      { label: 'distance', tag: 'distance', fn: m.distance, color: P.disp, dash: null }] },
  ].map((g) => ({ ...g, tMax: T }));
}

/**
 * @param root     the side panel's element (it is filled here)
 * @param m        motionOf(result, id)
 * @param o.seek   (t) => void: the studio asks the 3D to go to a time
 * @returns {{ setTime(t), destroy() }}
 */
export function createStudio(root, m, { seek, name = '', others = [], surfaces = [], res = null } = {}) {
  root.replaceChildren();
  root.innerHTML = `
    <section class="st-card st-2d" aria-label="The flight in 2D, side on">
      <header class="st-head"><h3>2D</h3><span class="st-hint">click the path to resolve</span></header>
      <div class="st-canvas"><canvas class="st-c2d" role="img" aria-label="The path of the ${name}, side on"></canvas></div>
      <dl class="st-read"></dl>
    </section>
    <section class="st-card st-graphs" aria-label="Graphs">
      <header class="st-head">
        <h3><svg class="st-gicon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M6 16c3-8 6-10 9-6s4 2 6-3"/></svg>Graphs</h3>
        <div class="st-chips" role="tablist"></div>
      </header>
      <div class="st-glist"></div>
    </section>`;
  const c2d = root.querySelector('.st-c2d'), read = root.querySelector('.st-read');
  // each canvas's size, kept as it changes, so a frame reads it without forcing a layout (fitCanvas)
  const sized = new ResizeObserver((es) => { for (const e of es) e.target._size = { width: e.contentRect.width, height: e.contentRect.height }; });
  const chips = root.querySelector('.st-chips'), glist = root.querySelector('.st-glist');
  let t = 0, pinned = null, view = null, dead = false, raf = 0;
  const broken = res?.run ? breaksIn(res) : null, filmEnd = Math.max(m.tMax, broken?.end || 0);   // (what breaks: the picture runs on until its pieces are down)
  let P = palette(), graphs = graphList(m, P), pick = 'all';

  // the chips: every graph at once, or one large
  const renderChips = () => {
    chips.replaceChildren(...[{ key: 'all', name: 'All' }, ...graphs].map((g) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'st-chip'; b.textContent = g.name;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(pick === g.key));
      b.addEventListener('click', () => { pick = g.key; renderChips(); renderGraphs(); });
      return b;
    }));
  };
  const renderGraphs = () => {
    glist.dataset.one = String(pick !== 'all');
    glist.replaceChildren(...graphs.filter((g) => pick === 'all' || g.key === pick).map((g) => {
      const c = document.createElement('canvas'); c.className = 'st-graph'; c.dataset.key = g.key; sized.observe(c);
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${g.title} for the ${name}`);
      // a graph clicked: that moment, everywhere
      c.addEventListener('click', (e) => { const r = c.getBoundingClientRect(); const u = (e.clientX - r.left - 52) / Math.max(1, r.width - 52 - 16 - 60); if (u >= 0 && u <= 1) at(u * m.tMax); });
      return c;
    }));
    draw();
  };

  // the 2D: the path fitted to its box, the ground, the point now, its velocity resolved
  function fit(w, h) {
    let x0 = Infinity, x1 = -Infinity, y0 = 0, y1 = -Infinity;
    for (const p of m.path) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    for (const o of others) for (const p of o.path) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    // (room round it for the thing itself: a plane is not a point)
    const big = Math.max(kindOf(name).size, ...(res?.scene?.things || []).map((x) => kindOf(x.is || x.id, x.look).size));
    x0 -= big * 0.7; x1 += big * 0.7; y1 = Math.max(y1 + big * 0.55, y0 + big * 1.2);
    for (const q of broken?.panes || []) { y1 = Math.max(y1, q.y0 + q.H + (q.free ? 0.2 : 0.7)); x1 = Math.max(x1, q.x + 1.2); x0 = Math.min(x0, q.x - 1.2); }
    // (room at each side for the thing drawn there, which is never smaller than can be seen)
    const pad = res?.run ? 64 : 34;
    // the picture at one scale both ways, the ground low in the panel and the sky above it — never squashed
    const k = Math.min(60, (w - 2 * pad) / Math.max(1e-6, x1 - x0), (h * 0.62) / Math.max(1e-6, y1 - y0));
    const ox = pad + ((w - 2 * pad) - k * (x1 - x0)) / 2, oy = h * 0.82;
    const X = (x) => ox + (x - x0) * k; X.inv = (px) => x0 + (px - ox) / k;
    return { k, stretch: 1, X, Y: (y) => oy - (y - y0) * k, x0, x1, y0, y1 };
  }
  function arrow(g, x0, y0, x1, y1, color, dash) {
    const a = Math.atan2(y1 - y0, x1 - x0), hd = 10;
    g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 2.6; g.lineCap = 'round';
    if (dash) g.setLineDash(dash);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - Math.cos(a) * hd * 0.6, y1 - Math.sin(a) * hd * 0.6); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - Math.cos(a - 0.45) * hd, y1 - Math.sin(a - 0.45) * hd); g.lineTo(x1 - Math.cos(a + 0.45) * hd, y1 - Math.sin(a + 0.45) * hd); g.closePath(); g.fill();
    g.restore();
  }
  let cw = 0;   // (the 2D canvas's width, so a label is never cut off at its edge)
  function label(g, s, x, y, color, align = 'left') {
    g.font = '700 14px Inter, system-ui, sans-serif'; g.textAlign = align; g.textBaseline = 'middle';
    if (cw) {
      const tw = g.measureText(s).width, left = align === 'center' ? x - tw / 2 : align === 'right' ? x - tw : x;
      x += Math.max(0, 6 - left) - Math.max(0, left + tw - (cw - 6));
    }
    g.lineWidth = 4; g.strokeStyle = P.card; g.lineJoin = 'round'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y);
  }
  function draw2d() {
    const { ctx: g, w, h } = fitCanvas(c2d);
    if (w < 60 || h < 60) return;
    cw = w;
    g.fillStyle = P.card; g.fillRect(0, 0, w, h);
    view = fit(w, h);
    const { X, Y } = view;
    // the place and everything in it, as it is at this moment (js/render/scene2d.js); a ground line if there is no run
    if (res?.run) paintScene(g, w, h, view, res, pinned ?? t, P, { tMax: m.tMax, broken });
    else { g.strokeStyle = P.axis; g.lineWidth = 2; g.beginPath(); g.moveTo(16, Y(0)); g.lineTo(w - 16, Y(0)); g.stroke(); }
    // the others, faint (the truck, the train it was thrown from)
    for (const o of others) { g.strokeStyle = P.faint; g.lineWidth = 2; g.setLineDash([4, 5]); g.beginPath(); o.path.forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y)))); g.stroke(); g.setLineDash([]); }
    // the path, and the part already flown
    g.strokeStyle = P.faint; g.lineWidth = 2; g.beginPath(); m.path.forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y)))); g.stroke();
    g.strokeStyle = P.disp; g.lineWidth = 3; g.beginPath(); let first = true;
    for (const p of m.path) { if (p.t > t) break; if (first) { g.moveTo(X(p.x), Y(p.y)); first = false; } else g.lineTo(X(p.x), Y(p.y)); }
    g.stroke();
    // now: the point, the velocity and its two parts (to one scale: a second's worth, fitted)
    const tt = pinned ?? t, x = m.x(tt), y = m.y(tt), vx = m.vx(tt), vy = m.vy(tt);
    if (![x, y, vx, vy].every(fin)) return;
    const px = X(x), py = Y(y), vmax = Math.max(1e-6, ...m.path.map((p) => Math.hypot(m.vx(p.t), m.vy(p.t))));
    // (the arrows to their own scale, a third of the panel for the fastest it goes; never off the panel)
    let L = Math.min(w, h) * 0.32 / vmax;
    const room = Math.min(vx >= 0 ? w - 70 - px : px - 70, vy >= 0 ? py - 30 : h - 30 - py);
    if (Math.hypot(vx, vy) * L > room && room > 30) L = room / Math.max(Math.abs(vx), Math.abs(vy), 1e-6);
    arrow(g, px, py, px + vx * L, py, P.vel, [6, 4]);
    arrow(g, px, py, px, py - vy * L, P.vel, null);
    arrow(g, px, py, px + vx * L, py - vy * L, P.velVec || P.vel, null);
    if (!res?.run) { g.fillStyle = P.ball || '#eee'; g.strokeStyle = P.ink; g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, 7, 0, Math.PI * 2); g.fill(); g.stroke(); }
    else if (pinned != null) { g.strokeStyle = P.vel; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 9, 0, Math.PI * 2); g.stroke(); }
    if (res?.run) {
      // (asked for a force: the forces on it, and its acceleration: js/scene/pulls.js)
      const id = pulledIn(res.scene), tk = Math.min(tt, m.tMax - 1e-3), F = id && pullsOn(res, id, tk), pb = F && res.run.bodies[id].at(tk);
      if (pb) {
        const big = Math.max(...F.filter((q) => q.sym !== 'a').map((q) => q.value)), fx = X(pb.p[0]), fy = Y(pb.p[1]), up = F.every((q) => !q.dir[0]);
        for (const q of F) {
          const acc = q.sym === 'a', len = Math.min(w, h) * (acc ? 0.14 : 0.06 + (0.14 * q.value) / big), [dx, dy] = q.dir, ox = acc ? (up ? 34 : (-dx * len) / 2) : up ? -16 : 0, oy = acc ? (up ? (dy * len) / 2 : -Math.min(64, h * 0.22)) : up ? 0 : 14, x0 = fx + ox, y0 = fy + oy, x1 = x0 + dx * len, y1 = y0 - dy * len;
          arrow(g, x0, y0, x1, y1, acc ? P.acc : P.ink, acc && dx ? [6, 4] : null);
          const s = say(`${q.sym} = ${valueSrc(+q.value.toPrecision(4))} [${acc ? 'm s^-2' : 'N'}]`), right = up ? acc : dx > 0; label(g, s, Math.max(8, Math.min(w - 8, x1 + (up ? (right ? 8 : -8) : dx * 8))), y1, acc ? P.acc : P.ink, right ? 'left' : 'right');
        }
      }
      // over a picture the parts are said in a key in the corner — a line of each, dashed or solid — never on the thing
      const key = (s, y, dash) => {
        g.save(); g.strokeStyle = P.vel; g.lineWidth = 2.6; if (dash) g.setLineDash(dash);
        g.beginPath(); g.moveTo(14, y); g.lineTo(36, y); g.stroke(); g.restore();
        label(g, s, 42, y, P.vel);
      };
      key(part('horizontal', vx, 'm s^-1'), 18, [6, 4]);
      key(part('vertical', vy, 'm s^-1'), 40, null);
      if (pinned != null) label(g, say(`t = ${valueSrc(+pinned.toFixed(3))} [s]`), w - 14, 18, P.muted, 'right');
      return;
    }
    const keep = (x0, lo, hi) => Math.max(lo, Math.min(hi, x0));
    // the horizontal part under its own arrow; the vertical beside its own, on whichever side has room, never on top
    const lx = keep(px + vx * L / 2, 70, w - 70), ly = keep(py + (vy > 0 ? 16 : -14), 14, h - 14);
    label(g, part('horizontal', vx, 'm s^-1'), lx, ly, P.vel, 'center');
    const left = px > w * 0.6, vyY = keep(py - vy * L * 0.55, 14, h - 14);
    // (a short vertical arrow leaves no room beside it: its label goes under vₓ's, clear of the path)
    const short = Math.abs(vy * L) < 26;
    const vyAt = short ? keep(ly + (ly > py ? 20 : -20), 14, h - 14) : (Math.abs(vyY - ly) < 18 ? ly + (vy > 0 ? -20 : 20) : vyY);
    label(g, part('vertical', vy, 'm s^-1'), short ? lx : left ? px - 12 : px + 12, vyAt, P.vel, short ? 'center' : left ? 'right' : 'left');
    if (pinned != null) label(g, say(`t = ${valueSrc(+pinned.toFixed(3))} [s]`), w - 14, 18, P.muted, 'right');
  }
  function drawRead() {
    const tt = pinned ?? t, s = { x: m.x(tt), y: m.y(tt), vx: m.vx(tt), vy: m.vy(tt), sp: m.speed(tt), d: m.distance(tt) };
    const ang = Math.atan2(s.vy, s.vx) * 180 / Math.PI;
    const rows = [['time', q('t', tt, 's')], ['height', q('h', s.y, 'm')], ['across', q('x', m.sx(tt), 'm')], ['speed', q('v', s.sp, 'm s^-1')],
      ['direction', Math.abs(ang) > 89.95 && Math.abs(ang) < 90.05 ? `straight ${ang < 0 ? 'down' : 'up'}` : `${say(`${valueSrc(+Math.abs(ang).toFixed(1))}°`)} ${ang < -0.05 ? 'below' : 'above'} the horizontal`], ['distance gone', q('d', s.d, 'm')]];
    read.innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }
  function drawGraphs() {
    for (const c of glist.querySelectorAll('canvas')) {
      const g = graphs.find((x) => x.key === c.dataset.key);
      if (g) drawGraph(c, { ...g, t: Math.min(m.tMax, pinned ?? t) });
    }
  }
  function draw() { if (dead) return; draw2d(); drawRead(); drawGraphs(); }
  /** a moment chosen here: pinned in 2D and the graphs, and the 3D taken to it */
  function at(tt) { pinned = Math.max(0, Math.min(m.tMax, tt)); seek?.(pinned); draw(); }

  // clicking the path: the nearest point on it
  c2d.addEventListener('click', (e) => {
    if (!view) return;
    const r = c2d.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    let best = null, bd = Infinity;
    for (const p of m.path) { const d = Math.hypot(view.X(p.x) - mx, view.Y(p.y) - my); if (d < bd) { bd = d; best = p; } }
    if (best && bd < 40) at(best.t); else { pinned = null; draw(); }
  });
  const ro = new ResizeObserver(() => draw()); ro.observe(root);
  sized.observe(c2d);
  // (an animal in it: drawn again as itself once its model is here)
  if ([name, ...(res?.scene?.things || []).map((x) => x.is || x.id)].some(mayBeAnimal)) prepare().then((ok) => { if (ok && !dead) draw(); });
  renderChips(); renderGraphs();
  // the theme can change under it
  const theme = new MutationObserver(() => { P = palette(); graphs = graphList(m, P); draw(); });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'data-look'] });
  return {
    /** the 3D's clock: followed unless a moment is pinned */
    setTime(tt) { if (!fin(tt)) return; const nt = Math.min(filmEnd, Math.max(0, tt)); if (Math.abs(nt - t) < 1e-4) return; t = nt; if (pinned != null && Math.abs(t - pinned) > 1e-3) pinned = null; cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); },
    unpin() { pinned = null; draw(); },
    destroy() { dead = true; ro.disconnect(); sized.disconnect(); theme.disconnect(); cancelAnimationFrame(raf); root.replaceChildren(); },
  };
}
