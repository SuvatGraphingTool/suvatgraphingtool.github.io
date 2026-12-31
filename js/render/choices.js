// choices.js — the things an experiment lets you choose, on its stage.
//
// They are what the student should look at before anything happens, and small buttons in a corner are easy to miss. So
// when an experiment opens they come up big, in the middle, over the scene dimmed behind them; after a moment they go up
// to their place along the top, and stay there. They can be pressed at any point on the way.
// A choice: { key, name, values, words?, unit? }; `f[key]` is the one that is on.

import { cssVar, withAlpha, clamp } from './util.js';
import { T, num } from '../notation.js';
import { ownWords } from './standin.js';
import { lang, translateText } from '../i18n.js';

const FONT = () => cssVar('--font', 'Inter, system-ui, sans-serif'), now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const STAY = 2100, GLIDE = 750;             // ms they are big for, and ms they take to go up
export const said = (c, i) => c.words?.[i] || (c.unit === '°' ? T`${num(c.values[i], 1, { trim: true })}°` : T`${num(c.values[i], 2, { trim: true })} [${c.unit || ''}]`);
const own = (s) => (lang() === 'ar' ? translateText(String(ownWords(s))) : String(ownWords(s)));

export const create = () => ({ since: null, waits: false });
/** Held big (behind the Start button), until it is opened. */
export function hold(Q) { Q.waits = true; Q.since = null; }
export function open(Q) { Q.waits = false; Q.since = now(); }
export function settle(Q) { Q.waits = false; Q.since = null; }
/** One was chosen, or the picture was pressed: up they go, a moment later. */
export function hurry(Q, ms = 0) { if (Q.waits) open(Q); if (Q.since != null) Q.since = Math.min(Q.since, now() - STAY + ms); }
/** 1 while they are big, 0 once they are in their place. */
export function big(Q) { if (Q.waits) return 1; if (Q.since == null) return 0; const u = clamp((now() - Q.since - STAY) / GLIDE, 0, 1); if (u >= 1) Q.since = null; return 1 - u * u * (3 - 2 * u); }

const width = (g, s, size, wt) => { g.font = `${wt} ${size}px ${FONT()}`; return g.measureText(s).width; };
/** Lay them out at one size: rows of { name, x, y, w, h, items: [{ s, x, y, w, h, v }] } and what they take up in all. */
function lay(g, list, f, { size, x0, x1, y, middle, phone }) {
  const pad = size * 0.95, H = size * 2.5, gap = size * 0.55, rows = []; let cy = y;
  for (const c of list) {
    const words = c.values.map((v, i) => own(said(c, i))), name = c.name ? own(c.name) : '', ns = middle ? size * 0.82 : size * 0.92, nw = name ? width(g, name, ns, 700) : 0, ws = words.map((s) => width(g, s, size, 700) + pad * 2);
    const row = { key: c.key, name, ns, items: [] };
    if (middle) {
      // big: its name over it, the boxes in a row under that (or one under another, where they do not fit)
      const all = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1), tall = all > x1 - x0; row.nx = (x0 + x1) / 2; row.ny = cy + ns * 0.7; row.mid = true; cy += ns * 2.1;
      let x = (x0 + x1) / 2 - all / 2; const one = Math.min(Math.max(...ws), x1 - x0);
      words.forEach((s, i) => { if (tall) { row.items.push({ s, v: c.values[i], x: (x0 + x1) / 2 - one / 2, y: cy, w: one, h: H }); cy += H + gap; } else { row.items.push({ s, v: c.values[i], x, y: cy, w: ws[i], h: H }); x += ws[i] + gap; } }); if (!tall) cy += H; cy += size * 1.1;
    } else {
      let x = x0; if (name && !phone) { row.nx = x + 10; row.ny = cy + H / 2; row.nw = nw; x += nw + 26; }
      const xs = x; words.forEach((s, i) => { if (x > xs && x + ws[i] > x1) { x = xs; cy += H + 6; } row.items.push({ s, v: c.values[i], x, y: cy, w: ws[i], h: H }); x += ws[i] + gap; }); cy += H + 8;
    }
    rows.push(row);
  }
  return { rows, size, bottom: cy };
}
/** Draw them, and say where each is: [{ x, y, w, h, key, v }]. `rest`: { x0, x1, y } their place along the top. */
export function draw(g, Q, f, list, { w, h, phone, rest }) {
  if (!list?.length) return { hits: [], big: 0 };
  if (Q.waits) return { hits: [], big: 1, bottom: 0 };   // (the Start button is over them: they come up when it is pressed)
  const u = big(Q), hits = [], A = lay(g, list, f, { size: phone ? 15 : 17, ...rest, phone });
  let B = null; if (u > 0) { const size = phone ? 20 : clamp(w / 36, 22, 32), first = lay(g, list, f, { size, x0: 18, x1: w - 18, y: 0, middle: true }); B = lay(g, list, f, { size, x0: 18, x1: w - 18, y: Math.max(16, (h - first.bottom) / 2), middle: true }); }
  if (u > 0) { g.save(); g.globalAlpha = u; g.fillStyle = 'rgba(6,8,14,0.62)'; g.fillRect(0, 0, w, h); g.restore(); }
  const m = (a, b) => a + (b - a) * u, ink = '#f7f4ef', paper = '#15130f';
  A.rows.forEach((r, i) => {
    const R = B?.rows[i], size = R ? m(A.size, B.size) : A.size;
    if (r.name) {
      g.save(); g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
      if (u > 0.5) { g.globalAlpha = (u - 0.5) * 2; g.font = `700 ${R.ns}px ${FONT()}`; g.textAlign = 'center'; g.fillText(r.name, R.nx, m(A.rows[i].items[0].y, R.ny)); }
      else if (!phone) { g.globalAlpha = 1 - u * 2; g.font = `700 ${r.ns}px ${FONT()}`; g.fillStyle = 'rgba(12,14,20,0.66)'; g.beginPath(); g.roundRect(r.nx - 10, r.ny - 16, r.nw + 20, 32, 16); g.fill(); g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.fillText(r.name, r.nx, r.ny + 1); }
      g.restore();
    }
    r.items.forEach((a, j) => {
      const b = R?.items[j], q = b ? { x: m(a.x, b.x), y: m(a.y, b.y), w: m(a.w, b.w), h: m(a.h, b.h) } : a, on = Math.abs((f[r.key] ?? list[i].values[0]) - a.v) < 1e-9;
      g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 10; g.shadowOffsetY = 2; g.fillStyle = on ? ink : 'rgba(18,17,15,0.82)'; g.beginPath(); g.roundRect(q.x, q.y, q.w, q.h, Math.min(q.h / 2, m(q.h / 2, 18))); g.fill(); g.shadowColor = 'transparent';
      g.strokeStyle = withAlpha(ink, on ? 0 : 0.5); g.lineWidth = 1.6; g.stroke(); g.fillStyle = on ? paper : ink; g.font = `700 ${size}px ${FONT()}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a.s, q.x + q.w / 2, q.y + q.h / 2 + 1); g.restore();
      hits.push({ x: q.x, y: q.y, w: q.w, h: q.h, key: r.key, v: a.v });
    });
  });
  return { hits, big: u, bottom: A.bottom };
}
