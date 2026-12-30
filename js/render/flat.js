// flat.js — an object's description (js/scene/objects.js, or the reader's own) painted flat, side on.
//
// The 3D stage builds a cup from a turned bowl and a bent handle (js/render/objects3d.js). This paints the same
// parts as they look from the side: each part's outline filled in its own material, lit from the upper left, with
// one dark line round it, the far ones first. So a kettle in the 2D view is the same kettle.
//
// It paints only: the thing stands on y = 0, centred, facing the way the spec faces (+x).

import { colourOf, partsOf } from './objects3d.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const V = (a, d = [0, 0, 0]) => [0, 1, 2].map((i) => (fin(a?.[i]) ? a[i] : d[i]));

/** the outline round some points (x, y) */
function hull(P) {
  const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (L) => { const h = []; for (const q of L) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 1e-12) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
/** (every outline runs the same way round, so that where two overlap neither cancels the other) */
const wound = (P) => (P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? [...P].reverse() : P);
const ringAt = (r, y, n = 20) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * TAU), y, r * Math.sin((i / n) * TAU)]);

/** a part as strips of points in its own space: the outline of each strip, laid together, is the part's */
function strips(q) {
  const n = (x, d) => (fin(x) ? Math.abs(x) : d);
  switch (q.s) {
    case 'box': { const [a, b, c] = V(q.d, [0.1, 0.1, 0.1]).map((x) => Math.abs(x) / 2); return [[-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x * a, y * b, z * c])))]; }
    case 'ball': { const r = q.r || 0.05, [a, b, c] = V(q.d, [2 * r, 2 * r, 2 * r]).map((x) => Math.abs(x) / 2), out = []; for (let i = 0; i <= 12; i++) { const f = (i / 12 - 0.5) * Math.PI; for (const [x, y, z] of ringAt(Math.cos(f), Math.sin(f), 24)) out.push([a * x, b * y, c * z]); } return [out]; }
    case 'cyl': { const r = n(q.r, 0.05), h = n(q.h, 0.1) / 2, r2 = n(q.r2, r), m = q.n > 2 && q.n < 9 ? q.n | 0 : 24; return [[...ringAt(r, -h, m), ...ringAt(r2, h, m)]]; }
    case 'cone': return [[...ringAt(n(q.r, 0.05), -n(q.h, 0.1) / 2), [0, n(q.h, 0.1) / 2, 0]]];
    case 'lathe': { const p = partsOf.eased(partsOf.pts(q.p, 2)); return p.slice(1).map((b, i) => [...ringAt(Math.max(0, p[i][0]), p[i][1]), ...ringAt(Math.max(0, b[0]), b[1])]); }
    case 'torus': { const R = n(q.R, 0.05), r = n(q.r, 0.01), arc = (fin(q.arc) ? q.arc : 360) * RAD, m = Math.max(4, Math.ceil((arc / TAU) * 30)), at = (i) => { const a = (i / m) * arc; return ringAt(r, 0, 10).map(([x, , z]) => [(R + x) * Math.cos(a), (R + x) * Math.sin(a), z]); }; return Array.from({ length: m }, (_, i) => [...at(i), ...at(i + 1)]); }
    case 'tube': { const p = partsOf.pts(q.p, 3), r = n(q.r, 0.01); if (p.length < 2) return []; const s = smooth(p), ball = (c) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, -0.7, 0], [-0.7, -0.7, 0]].map((d) => d.map((x, i) => c[i] + x * r)); return s.slice(1).map((b, i) => [...ball(s[i]), ...ball(b)]); }
    case 'slab': { const p = partsOf.pts(q.p, 2), w = n(q.w, 0.02) / 2; if (p.length < 3) return []; const face = p.map(([x, y]) => [x, y, w]); face.outline = true; return [face, ...p.map((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0], a[1], w], [a[0], a[1], -w], [b[0], b[1], w], [b[0], b[1], -w]]; })]; }
    default: return [];
  }
}
/** a bend drawn through its points as a curve */
function smooth(p) {
  if (p.length < 3) return p;
  const out = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c; for (let k = 1; k <= 4; k++) { const t = k / 4; out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } return out;
}

const shade = (hex, u) => { const c = parseInt(hex.slice(1), 16), to = u > 0 ? 255 : 0, k = Math.abs(u); return `rgb(${[16, 8, 0].map((s) => Math.round(((c >> s) & 255) * (1 - k) + to * k)).join(',')})`; };

const kept = new WeakMap();
/** the thing's outlines, far ones first: { list: [{ polys, z, box, colour, alpha, round }], lo, hi } */
export function flatOf(spec) {
  if (kept.has(spec)) return kept.get(spec);
  const list = [], lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
  for (const q of (spec?.parts || []).slice(0, 60)) {
    if (!q || typeof q !== 'object') continue;
    const S = strips(q); if (!S.length) continue;
    const at = V(q.at), R = V(q.rot).map((x) => x * RAD), { c, glass, glow } = colourOf(q.m, q.c), round = !['box', 'slab'].includes(q.s);
    // (the same turn the 3D gives it: about z, then y, then x)
    const turn = ([x, y, z]) => { [x, y] = [x * Math.cos(R[2]) - y * Math.sin(R[2]), x * Math.sin(R[2]) + y * Math.cos(R[2])]; [x, z] = [x * Math.cos(R[1]) + z * Math.sin(R[1]), -x * Math.sin(R[1]) + z * Math.cos(R[1])]; return [x, y * Math.cos(R[0]) - z * Math.sin(R[0]), y * Math.sin(R[0]) + z * Math.cos(R[0])]; };
    const put = (X, Y, Z, sx, sz, ry) => {
      let z1 = -Infinity; const box = [Infinity, Infinity, -Infinity, -Infinity], polys = [];
      for (const s of S) {
        const P = s.map((p) => { const [x, y, z] = turn(p), a = x * sx, b = z * sz, w = [X + a * Math.cos(ry) + b * Math.sin(ry), Y + y]; z1 = Math.max(z1, Z - a * Math.sin(ry) + b * Math.cos(ry)); box[0] = Math.min(box[0], w[0]); box[1] = Math.min(box[1], w[1]); box[2] = Math.max(box[2], w[0]); box[3] = Math.max(box[3], w[1]); return w; });
        polys.push(s.outline ? wound(P) : hull(P));
      }
      list.push({ polys, z: z1, box, colour: c, alpha: glass ? Math.max(0.35, glass) : 1, round, glow }); lo[0] = Math.min(lo[0], box[0]); lo[1] = Math.min(lo[1], box[1]); hi[0] = Math.max(hi[0], box[2]); hi[1] = Math.max(hi[1], box[3]);
    };
    const n = (v) => Math.max(1, Math.min(40, v | 0)), places = q.ring && fin(q.ring.n) ? Array.from({ length: n(q.ring.n) }, (_, i) => { const a = (i / n(q.ring.n)) * TAU + (q.ring.from || 0) * RAD, r = fin(q.ring.r) ? q.ring.r : 0.1; return [at[0] + r * Math.cos(a), at[1], at[2] + r * Math.sin(a), -a]; })
      : q.row && fin(q.row.n) ? Array.from({ length: n(q.row.n) }, (_, i) => [...at.map((v, j) => v + (q.row.step?.[j] || 0) * i), 0]) : [[...at, 0]];
    for (const [x, y, z, ry] of places) { const m = q.mirror || ''; put(x, y, z, 1, 1, ry); if (/x/.test(m)) put(-x, y, z, -1, 1, -ry); if (/z/.test(m)) put(x, y, -z, 1, -1, -ry); if (/xz/.test(m)) put(-x, y, -z, -1, -1, ry); }
  }
  list.sort((a, b) => a.z - b.z);
  const f = list.length ? { list, lo, hi } : null; if (spec && typeof spec === 'object') kept.set(spec, f); return f;
}

/**
 * Paint it: its foot's middle at (x, y) on the canvas, k pixels a metre. spin turns it about its own middle (radians).
 * Returns whether there was anything to paint.
 */
export function drawFlat(g, spec, x, y, k, { spin = 0, line = 'rgba(25,22,18,0.85)', width = 1.4 } = {}) {
  const f = flatOf(spec); if (!f) return false;
  const cx = (f.lo[0] + f.hi[0]) / 2, cy = (f.lo[1] + f.hi[1]) / 2, h = (f.hi[1] - f.lo[1]) / 2;
  g.save(); g.translate(x, y - h * k); if (spin) g.rotate(spin); g.lineJoin = 'round';
  const U = (p) => [(p[0] - cx) * k, (cy - p[1]) * k];
  for (const q of f.list) {
    g.beginPath(); for (const P of q.polys) { P.forEach((p, i) => { const [a, b] = U(p); if (i) g.lineTo(a, b); else g.moveTo(a, b); }); g.closePath(); }
    const [x0, y1] = U([q.box[0], q.box[1]]), [x1, y0] = U([q.box[2], q.box[3]]), gr = q.round ? g.createLinearGradient(x0, y0, x1, y0 + (y1 - y0) * 0.35) : g.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.3, y1);
    gr.addColorStop(0, shade(q.colour, q.round ? 0.12 : 0.18)); if (q.round) gr.addColorStop(0.3, shade(q.colour, 0.38)); gr.addColorStop(q.round ? 0.62 : 0.5, q.colour); gr.addColorStop(1, shade(q.colour, -0.28));
    g.globalAlpha = q.alpha; g.strokeStyle = line; g.lineWidth = width * 2; g.stroke(); g.fillStyle = gr; g.fill('nonzero');
  }
  g.restore(); return true;
}
