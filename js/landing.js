// landing.js — Meridian's landing (index.html .lp): Fig. 1, a ball thrown
// across the hero's graph paper, and the bits of maths the page's own copy
// carries.
//
// Fig. 1 is a textbook figure that plays. The throw is js/core/projectile.js's
// (rule 4); the dots are equal steps in time, the path is left behind, and at
// the end the range is marked dashed (it is horizontal) and the greatest height
// solid (it is vertical), each in the displacement's hue (rule 2). Its words
// are 13 px or larger (rule 3) and its maths is set by js/notation.js (rule 1).

import { flight } from './core/projectile.js';
import { palette, arrow, withAlpha, clamp, ballSprite } from './render/util.js';
import { M, T, num, mathHTML } from './notation.js';
import { t as tr } from './i18n.js';

const G = 9.81, STEP = 0.25, REST = 1.9;
const THROWS = [{ u: 22, theta: 52 }, { u: 26, theta: 31 }, { u: 18, theta: 71 }];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initLanding({ view }) {
  // the copy's own maths: <span data-m="10/3 [m s^-2]"> is set here, never by hand
  for (const el of document.querySelectorAll('.lp [data-m]')) el.innerHTML = mathHTML(el.dataset.m);

  const canvas = document.getElementById('lp-fig-c');
  const say = document.getElementById('lp-fig-say');
  if (!canvas) return;
  const flights = THROWS.map((p) => flight({ ...p, h: 0, g: G }));
  // one scale for all three, so the paper does not jump between throws
  const X = Math.max(...flights.map((f) => f.range)) * 1.06;
  const Y = Math.max(...flights.map((f) => f.apexHeight)) * 1.28;

  let k = 0, t0 = performance.now(), seen = true, raf = 0;
  const caption = () => {
    const p = THROWS[k];
    say.innerHTML = `${M`u = ${p.u} [m s^-1]`} <span class="lp-fig-dot">·</span> ${M`theta = ${p.theta}°`} <span class="lp-fig-dot">·</span> ${tr('a dot every')} ${M`${STEP} [s]`}`;
  };
  caption();

  function draw(now) {
    const r = canvas.getBoundingClientRect();
    if (r.width < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const P = palette(), font = (wt, px) => `${wt} ${px}px ${getComputedStyle(canvas).fontFamily}`;
    const L = 40, B = 34, Tp = 16, R = 14, sx = (w - L - R) / X, sy = (h - B - Tp) / Y;
    const ox = L, oy = h - B, px = (x) => ox + x * sx, py = (y) => oy - y * sy;

    // the axes, ticked every 10 m across and 5 m up
    g.strokeStyle = P.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ox, Tp); g.lineTo(ox, oy); g.lineTo(w - R, oy); g.stroke();
    g.fillStyle = P.muted; g.font = font(600, 13); g.textAlign = 'center'; g.textBaseline = 'top';
    for (let x = 10; x < X; x += 10) { g.fillRect(px(x) - 0.5, oy, 1, 5); g.fillText(String(x), px(x), oy + 8); }
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let y = 5; y < Y; y += 5) { g.fillRect(ox - 5, py(y) - 0.5, 5, 1); g.fillText(String(y), ox - 9, py(y)); }
    g.textAlign = 'left'; g.fillStyle = P.ink; g.font = font(700, 13);
    g.fillText(`${T`x`} (m)`, w - R - 40, oy - 14); g.fillText(`${T`y`} (m)`, ox + 8, Tp + 6);

    // the throws before this one, faint
    for (let j = 1; j <= 2; j++) {
      const f = flights[(k - j + flights.length * 2) % flights.length];
      g.strokeStyle = withAlpha(P.ink, 0.13 / j); g.lineWidth = 2; g.beginPath();
      for (const q of f.path(120)) q.t === 0 ? g.moveTo(px(q.x), py(q.y)) : g.lineTo(px(q.x), py(q.y)); g.stroke();
    }

    const f = flights[k];
    const el = calm() ? f.tFlight : (now - t0) / 1000;
    const tt = clamp(el, 0, f.tFlight), done = el >= f.tFlight;
    // the path so far, and a dot for every quarter second
    g.strokeStyle = withAlpha(P.ink, 0.75); g.lineWidth = 2.2; g.beginPath();
    for (const q of f.path(160, tt)) q.t === 0 ? g.moveTo(px(q.x), py(q.y)) : g.lineTo(px(q.x), py(q.y)); g.stroke();
    g.fillStyle = P.ink;
    for (let ts = 0; ts <= tt + 1e-9; ts += STEP) { const q = f.pos(ts); g.beginPath(); g.arc(px(q.x), py(q.y), 3.4, 0, Math.PI * 2); g.fill(); }

    const q = f.pos(tt), v = f.vel(tt), bx = px(q.x), by = py(q.y);
    if (!done) {
      // the velocity's two parts: across dashed, up or down solid (rule 2)
      const a = 2.1;
      if (Math.abs(v.x) * a > 6) arrow(g, bx, by, bx + v.x * a, by, { color: P.vel, width: 2.4, head: 8, dash: [6, 4] });
      if (Math.abs(v.y) * a > 6) arrow(g, bx, by, bx, by - v.y * a, { color: P.vel, width: 2.4, head: 8 });
    } else {
      // the range, dashed; the greatest height, solid — both displacements
      const xa = px(f.range), xt = px(f.pos(f.tApex).x), yt = py(f.apexHeight);
      g.save(); g.strokeStyle = P.disp; g.lineWidth = 2; g.setLineDash([6, 4]);
      g.beginPath(); g.moveTo(ox, oy - 12); g.lineTo(xa, oy - 12); g.stroke();
      g.setLineDash([]); g.beginPath(); g.moveTo(xt, oy); g.lineTo(xt, yt); g.stroke(); g.restore();
      g.fillStyle = P.disp; g.font = font(700, 14); g.textBaseline = 'bottom';
      g.textAlign = 'center'; g.fillText(T`R = ${num(f.range, 1)} [m]`, ox + (xa - ox) * (xt - ox > (xa - ox) / 2 ? 0.25 : 0.75), oy - 17);   // clear of the height's line
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(T`H = ${num(f.apexHeight, 1)} [m]`, xt + 9, (oy + yt) / 2);
    }
    ballSprite(g, bx, by - 1, 8);

    if (done && !calm() && el > f.tFlight + REST) { k = (k + 1) % flights.length; t0 = now; caption(); }
  }

  const loop = (now) => {
    raf = 0;
    if (!seen || document.hidden || view() !== 'home') return;
    draw(now);
    if (!calm()) raf = requestAnimationFrame(loop);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { t0 = performance.now() - 300; go(); } }).observe(canvas);
  document.addEventListener('visibilitychange', go);
  addEventListener('resize', go);
  new MutationObserver(go).observe(document.getElementById('app'), { attributes: true, attributeFilter: ['data-view', 'data-theme'] });
  new MutationObserver(go).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'lang'] });
  go();
}
