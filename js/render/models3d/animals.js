// animals.js — animals a stranger can name from across a field: a cow, a horse, a lion, a kangaroo, a tortoise…
//
//   ANIMALS             noun -> { L, H, top, long }: the body's length and the height at the shoulder, the height of
//                       the whole animal and its length nose to tail, all in metres
//   animal(THREE, noun) -> { outer, pivot, head, tail, legs }, as pets.js pet(): feet on y = 0, facing +x. Every joint is
//                       at rest at rotation.z = 0, the head and the tail too: turn them from there, by up to 0.4 or so
//   animalFor(phrase)   -> the noun in the table for "cows", "a baby elephant", "racehorse", or null
//
// How one is made. The trunk, the neck and the head are ONE skin, lofted through stations drawn from the side: the point
// on the back, the point on the belly, and how wide it is between them. The legs are lofted the same way and take the
// body's own normals where they join it, so no crease shows. The skin is cut in two at the neck (the two halves share
// their edge), so that the head can turn. A marking (a cow's patch, a stripe) is cut into the mesh along its outline,
// so its edge is sharp however few triangles there are. Everything is written in units of the shoulder's height.
// Nothing here is random: the same noun is the same animal every time.

const { PI, sin, cos, abs, min, max, hypot, sqrt, floor, round, sign, atan2 } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** A colour as the renderer wants it in a vertex: linear light. */
const rgb = (h) => [h >> 16, (h >> 8) & 255, h & 255].map((v) => { const c = v / 255; return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const tint = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise, 0 to 1. */
function noise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k); let s = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) s += hash(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  return s;
}
/** Round lumps, as wool has: 1 at the middle of each, 0 between them. */
function lumps(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z); let d = 9;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const p = i + a, q = j + b, r = k + c; d = min(d, (p + 0.2 + 0.6 * hash(p, q, r) - x) ** 2 + (q + 0.2 + 0.6 * hash(q, r, p) - y) ** 2 + (r + 0.2 + 0.6 * hash(r, p, q) - z) ** 2); }
  return max(0, 1 - d * 1.5);
}

/* ── the skin through its stations: [xTop, yTop, xBelow, yBelow, half width, egg (wider above), box, z] ── */
function loft(st, { n = 48, m = 22, bump = null, dense = null } = {}) {
  const N = st.length, K = st.map((s) => [s[0], s[1], s[2], s[3], s[4], s[5] ?? 0, s[6] ?? 0.94, s[7] ?? 0]), T = [0];
  for (let i = 1; i < N; i++) { const a = K[i - 1], b = K[i]; T.push(T[i - 1] + 0.25 * (hypot(b[0] - a[0], b[1] - a[1]) + hypot(b[2] - a[2], b[3] - a[3])) + 0.25 * hypot(b[0] + b[2] - a[0] - a[2], b[1] + b[3] - a[1] - a[3]) + 0.3 * abs(b[4] - a[4]) + 1e-4); }
  const G = K.map((s, i) => s.map((v, c) => { if (i === 0) return (K[1][c] - v) / (T[1] - T[0]); if (i === N - 1) return (v - K[i - 1][c]) / (T[i] - T[i - 1]); const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], d0 = (v - K[i - 1][c]) / h0, d1 = (K[i + 1][c] - v) / h1; return (d0 * h1 + d1 * h0) / (h0 + h1); }));
  const row = (u, o = new Array(8)) => {
    let i = 0; while (i < N - 2 && u > T[i + 1]) i++; const h = T[i + 1] - T[i], t = (u - T[i]) / h, t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * h, c = 3 * t2 - 2 * t3, d = (t3 - t2) * h;
    for (let q = 0; q < 8; q++) o[q] = a * K[i][q] + b * G[i][q] + c * K[i + 1][q] + d * G[i + 1][q]; o[4] = max(o[4], 1e-4); return o;
  };
  const pw = (v, e) => (v < 0 ? -1 : 1) * abs(v) ** e;
  const sec = (r, a) => { const C = pw(cos(a), r[6]), Z = pw(sin(a), r[6]); return [(r[0] + r[2]) / 2 + (r[0] - r[2]) / 2 * C, (r[1] + r[3]) / 2 + (r[1] - r[3]) / 2 * C, r[7] + r[4] * Z * (1 + r[5] * C)]; };
  const normal = (r0, r, r1, a) => { const du = add(sec(r1, a), sec(r0, a), -1), da = add(sec(r, a + 0.02), sec(r, a - 0.02), -1), q = unit(cross(da, du)), out = [(r[0] - r[2]) * cos(a), (r[1] - r[3]) * cos(a), 2 * r[4] * sin(a)]; return dot(q, out) < 0 ? [-q[0], -q[1], -q[2]] : q; };
  const e = T[N - 1] * 0.004, at = (u, a) => { const r = row(u); return { p: sec(r, a), n: normal(row(max(0, u - e)), r, row(min(T[N - 1], u + e)), a), r }; };
  // the rings: more of them where the stations crowd
  const us = [0], ringOf = [0], L = T[N - 1], w = T.slice(1).map((t, i) => (t - T[i]) ** 0.75 * (dense && i >= dense[0] && i < dense[1] ? dense[2] : 1)), W = w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < N - 1; i++) { const c = max(1, round(n * w[i] / W)); for (let k = 1; k <= c; k++) us.push(mix(T[i], T[i + 1], k / c)); ringOf.push(us.length - 1); }
  const R = us.length, P = [], Q = [];
  for (const u of us) { const r = row(u), r0 = row(max(0, u - e)), r1 = row(min(L, u + e)); for (let j = 0; j < m; j++) { const a = (j / m) * 2 * PI; P.push(sec(r, a)); Q.push(normal(r0, r, r1, a)); } }
  if (bump) {
    for (let i = 0; i < P.length; i++) { const b = bump(P[i], Q[i]); P[i] = add(P[i], Q[i], b); }
    const q2 = Q.map((q, i) => { const r = floor(i / m), j = i % m, c = cross(add(P[r * m + (j + 1) % m], P[r * m + (j + m - 1) % m], -1), add(P[min(R - 1, r + 1) * m + j], P[max(0, r - 1) * m + j], -1)), v = unit(c); return dot(v, q) < 0 ? [-v[0], -v[1], -v[2]] : v; });
    for (let i = 0; i < Q.length; i++) Q[i] = q2[i];
  }
  /** The mesh from one ring to another, closed at either end if asked. */
  const part = (a = 0, b = R - 1, { shut = [a === 0, b === R - 1], thin = 0 } = {}) => {
    const p = [], q = [], t = [], mid = (r) => { const s = row(us[r]); return [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2, s[7]]; };
    for (let r = a; r <= b; r++) { const c = thin ? mid(r) : null; for (let j = 0; j < m; j++) { const v = P[r * m + j]; p.push(thin ? add(v, add(c, v, -1), typeof thin === 'function' ? thin(r) : thin) : v); q.push(Q[r * m + j]); } }
    for (let r = 0; r < b - a; r++) for (let j = 0; j < m; j++) { const A = r * m + j, B = r * m + (j + 1) % m; t.push(A, B, A + m, B, B + m, A + m); }
    for (const [on, r] of [[shut[0], a], [shut[1], b]]) if (on) { const c = mid(r), base = p.length, s = row(us[r]); let d = unit([s[3] - s[1], s[0] - s[2], 0]), lean = 0; for (let j = 0; j < m; j++) lean += dot(Q[r * m + j], d); if (lean < 0) d = d.map((v) => -v); p.push(c); q.push(d); for (let j = 0; j < m; j++) { p.push(p[(r - a) * m + j]); q.push(unit(add(d, Q[r * m + j], 0.8))); } for (let j = 0; j < m; j++) t.push(base, base + 1 + j, base + 1 + (j + 1) % m); }
    return { p, q, t };
  };
  /** Where a point seen from the side lies on the near flank: { p, n, u, a }, or null off the silhouette. */
  const seek = []; for (let i = 0; i <= 150; i++) seek.push(row((i / 150) * L));
  const side = (x, y, from = 0) => {
    let best = null;
    for (let i = floor(from * 150); i < 150; i++) {
      const A = seek[i], B = seek[i + 1], s = (r) => (r[0] - r[2]) * (y - r[3]) - (r[1] - r[3]) * (x - r[2]), a = s(A), b = s(B); if (a * b > 0) continue;
      const u = ((i + (a === b ? 0 : a / (a - b))) / 150) * L, r = row(u), h = hypot(r[0] - r[2], r[1] - r[3]), c = (2 * ((x - r[2]) * (r[0] - r[2]) + (y - r[3]) * (r[1] - r[3]))) / (h * h) - 1; if (abs(c) > 1) continue;
      const an = Math.acos(clamp(pw(c, 1 / r[6]), -1, 1)), z = sec(r, an)[2]; if (!best || z > best.z) best = { u, a: an, z };
    }
    return best && { ...at(best.u, best.a), u: best.u, a: best.a };
  };
  return { part, ring: (i) => ringOf[i < 0 ? N + i : i], at, side, row, T, L, R, us, m };
}

/* ── the small shapes: each { p, q (normals), t } in the animal's own units ── */
const net = (R, m, f, closed = true) => { const p = [], q = [], t = [], M = closed ? m : m + 1; for (let r = 0; r <= R; r++) for (let j = 0; j < M; j++) { const [a, b] = f(r / R, j / m); p.push(a); q.push(b); } for (let r = 0; r < R; r++) for (let j = 0; j < m; j++) { const A = r * M + j, B = r * M + (j + 1) % M; t.push(A, B, A + M, B, B + M, A + M); } return { p, q, t }; };
const turnBy = (v, [x, y, z]) => { let [a, b, c] = v; [b, c] = [b * cos(x) - c * sin(x), b * sin(x) + c * cos(x)]; [a, c] = [a * cos(y) + c * sin(y), -a * sin(y) + c * cos(y)]; [a, b] = [a * cos(z) - b * sin(z), a * sin(z) + b * cos(z)]; return [a, b, c]; };
const ball = (at, r, { rot = [0, 0, 0], m = 10, R = 7 } = {}) => { const s = typeof r === 'number' ? [r, r, r] : r; return net(R, m, (u, v) => { const a = u * PI, b = v * 2 * PI, d = [sin(a) * cos(b), cos(a), sin(a) * sin(b)]; return [add(at, turnBy([d[0] * s[0], d[1] * s[1], d[2] * s[2]], rot)), unit(turnBy([d[0] / s[0], d[1] / s[1], d[2] / s[2]], rot))]; }); };
const spline = (pts) => { const N = pts.length - 1; return (t) => { const x = clamp(t) * N, i = min(N - 1, floor(x)), f = x - i, P = (k) => pts[clamp(k, 0, N)], a = i ? P(i - 1) : add(P(0), add(P(1), P(0), -1), -1), b = P(i), c = P(i + 1), d = i + 2 <= N ? P(i + 2) : add(c, add(c, b, -1)); return b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f * f * f)); }; };
/** A tube through points, its radius given at each: a horn, a tail, a trunk. `flat` squashes it along `up`. */
function tube(pts, rad, { m = 7, n = 10, flat = 1, up = [0, 0, 1], bump = null } = {}) {
  const c = spline(pts), r = spline(rad.map((v) => [v])), F = []; let U = up;
  for (let i = 0; i <= n; i++) { const t = i / n, d = unit(add(c(min(1, t + 0.01)), c(max(0, t - 0.01)), -1)); U = unit(add(U, d, -dot(U, d))); F.push([c(t), U, cross(d, U), max(1e-4, r(t)[0]), d]); }
  const g = net(n, m, (u, v) => { const [p, A, B, R] = F[round(u * n)], a = v * 2 * PI, k = R * (bump ? bump(u, a) : 1), nn = unit(add(add([0, 0, 0], A, cos(a) / flat), B, sin(a))); return [add(add(p, A, cos(a) * k * flat), B, sin(a) * k), nn]; });
  for (const [i, s] of [[0, -1], [n, 1]]) { const b = g.p.length, [p, , , R, d] = F[i]; g.p.push(add(p, d, s * R * 0.35)); g.q.push(d.map((x) => x * s)); for (let j = 0; j < m; j++) g.t.push(b, i * m + j, i * m + (j + 1) % m); }
  return g;
}
/** An ear: a cupped leaf from `at` along `dir`, its hollow facing `face`; { back, inner } to be coloured apart. */
function leaf({ at, dir, face, len, wide, sharp = 1, low = 0.5, cup = 0.5, bend = 0, root = 0.35 }) {
  const d = unit(dir), f = unit(add(face, d, -dot(face, d))), s = cross(d, f), pk = Math.log(0.5) / Math.log(low), R = 7, m = 6;
  const w = (t) => wide * max(0.02, mix(root * (1 - t) ** 2, 1, sin(PI * min(1, t) ** pk) ** sharp) * (t > 0.999 ? 0 : 1)), P = (t, v, o) => { const W = w(t); return add(add(add(add(at, d, len * t), s, W * v), f, cup * W * v * v - bend * len * t * t), f, -o * wide * 0.16 * (1 - v * v)); };
  const sheet = (o) => net(R, m, (uu, vv) => { const u = 1 - (1 - uu) ** (sharp < 0.6 ? 2.6 : 1.8), v = vv * 2 - 1, e = 0.02, a = add(P(min(1, u + e), v, o), P(max(0, u - e), v, o), -1), b = add(P(u, v + e, o), P(u, v - e, o), -1); let q = unit(cross(a, b)); if (dot(q, f) * (o ? -1 : 1) < 0) q = q.map((x) => -x); return [P(u, v, o), q]; }, false);
  return { back: sheet(1), inner: sheet(0) };
}
const flip = (g) => ({ p: g.p.map(([x, y, z]) => [x, y, -z]), q: g.q.map(([x, y, z]) => [x, y, -z]), t: g.t });
const shift = (g, d) => ({ p: g.p.map((p) => add(p, d)), q: g.q, t: g.t });

/* ── a bag of shapes that move as one: coat (rough) and gloss (eyes, wet noses, hooves) ── */
class Bag {
  constructor(o) { this.o = o; this.coat = { p: [], q: [], c: [], t: [] }; this.gloss = { p: [], q: [], c: [], t: [] }; }
  /** A shape in; `c` a colour or a function of the point, `marks` [{ f, c }] cut out of it where f > 0, the first first. */
  put(g, c, marks = [], kind = 'coat') {
    const p = g.p.slice(), q = g.q.slice(), B = this[kind]; let open = [], done = []; for (let i = 0; i < g.t.length; i += 3) open.push([g.t[i], g.t[i + 1], g.t[i + 2]]);
    marks.forEach((mk, L) => {
      const F = [], f = (i) => (F[i] ??= (mk.f(p[i], q[i]) || 1e-9)), cut = new Map(), left = [];
      const at = (i, j) => { const a = min(i, j), b = max(i, j), k = a * 65536 + b; let v = cut.get(k); if (v == null) { const t = f(a) / (f(a) - f(b)); v = p.length; p.push([mix(p[a][0], p[b][0], t), mix(p[a][1], p[b][1], t), mix(p[a][2], p[b][2], t)]); q.push(unit(add(q[a].map((x) => x * (1 - t)), q[b], t))); cut.set(k, v); } return v; };
      // (a corner that all but lies on the outline is moved onto it: fewer triangles, and a cleaner edge)
      const on = new Set(), near = (i, j) => { const a = f(i), b = f(j); if (a * b >= 0 || on.has(i) || on.has(j)) return; const t = a / (a - b), m = t < 0.24 ? i : t > 0.76 ? j : -1; if (m < 0) return; const [u, v] = [p[i], p[j]]; p[m] = [mix(u[0], v[0], t), mix(u[1], v[1], t), mix(u[2], v[2], t)]; on.add(m); F[m] = 0; };
      if (L || !mk.exact) for (const [a, b, d] of open) { near(a, b); near(b, d); near(d, a); }
      for (const tr of open) {
        const z0 = tr.findIndex((i) => on.has(i));
        if (z0 >= 0) { const [O, a, b] = [tr[z0], tr[(z0 + 1) % 3], tr[(z0 + 2) % 3]], fa = F[a] ??= f(a), fb = F[b] ??= f(b); if (fa * fb < 0) { const m = at(a, b); (fa > 0 ? done : left).push(fa > 0 ? [L, [O, a, m]] : [O, a, m]); (fb > 0 ? done : left).push(fb > 0 ? [L, [O, m, b]] : [O, m, b]); } else if ((fa || fb) > 0 || (!fa && !fb && mk.f([0, 1, 2].map((k) => (p[O][k] + p[a][k] + p[b][k]) / 3), q[O]) > 0)) done.push([L, tr]); else left.push(tr); continue; }
        const s = tr.map((i) => f(i) > 0), k = s[0] + s[1] + s[2]; if (k === 0) { left.push(tr); continue; } if (k === 3) { done.push([L, tr]); continue; }
        const o = s.indexOf(k === 1), [A, Y, Z] = [tr[o], tr[(o + 1) % 3], tr[(o + 2) % 3]], y = at(A, Y), z = at(A, Z), lone = [A, y, z], pair = [[y, Y, Z], [y, Z, z]];
        if (k === 1) { done.push([L, lone]); left.push(...pair); } else { left.push(lone); done.push(...pair.map((x) => [L, x])); }
      }
      open = left;
    });
    const col = (k, i) => { const v = k < 0 ? c : marks[k].c; return typeof v === 'function' ? v(p[i], q[i]) : v; }, seen = new Map();
    const put = (k, i) => { const key = (k + 1) * 65536 + i; let v = seen.get(key); if (v == null) { v = B.p.length / 3; const a = p[i], n = q[i], h = col(k, i); B.p.push(a[0] - this.o[0], a[1] - this.o[1], a[2] - this.o[2]); B.q.push(n[0], n[1], n[2]); B.c.push(h[0], h[1], h[2]); seen.set(key, v); } return v; };
    const face = (k, [a, b, d]) => { const n = cross(add(p[b], p[a], -1), add(p[d], p[a], -1)), o = dot(n, q[a]) + dot(n, q[b]) + dot(n, q[d]); if (hypot(...n) < 1e-12) return; if (o < 0) [b, d] = [d, b]; B.t.push(put(k, a), put(k, b), put(k, d)); };
    for (const t of open) face(-1, t); for (const [k, t] of done) face(k, t); return this;
  }
  wet(g, c, marks) { return this.put(g, c, marks, 'gloss'); }
  /** The same on both sides. */
  twin(g, c, marks, kind) { return this.put(g, c, marks, kind).put(flip(g), c, marks, kind); }
  geos(THREE, H) {
    return ['coat', 'gloss'].filter((k) => this[k].t.length).map((k) => { const B = this[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p.map((v) => v * H), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.t); return [k, g]; });
  }
}

/* ── legs, drawn from the side about x = 0 with the ground at y = 0; the station marked `k` is the joint ── */
const HOOF = { front: { k: 6, st: [[0.05, 0.80, -0.06, 0.80, 0.03], [0.095, 0.74, -0.115, 0.74, 0.06], [0.10, 0.62, -0.12, 0.62, 0.072], [0.072, 0.52, -0.105, 0.52, 0.062], [0.048, 0.42, -0.06, 0.42, 0.045], [0.034, 0.335, -0.038, 0.335, 0.034], [0.041, 0.29, -0.036, 0.285, 0.036], [0.027, 0.24, -0.031, 0.235, 0.026], [0.022, 0.15, -0.028, 0.15, 0.021], [0.031, 0.095, -0.037, 0.09, 0.028], [0.036, 0.062, -0.022, 0.052, 0.024], [0.05, 0.047, -0.024, 0.036, 0.033], [0.068, 0, -0.03, 0, 0.041]] },
  hind: { k: 6, st: [[0.04, 0.88, -0.08, 0.88, 0.03], [0.115, 0.80, -0.145, 0.80, 0.065], [0.15, 0.66, -0.165, 0.66, 0.08], [0.135, 0.54, -0.14, 0.52, 0.07], [0.06, 0.44, -0.112, 0.42, 0.048], [0.006, 0.36, -0.105, 0.355, 0.034], [-0.03, 0.30, -0.122, 0.315, 0.034], [-0.043, 0.24, -0.11, 0.245, 0.028], [-0.053, 0.15, -0.103, 0.15, 0.022], [-0.043, 0.095, -0.113, 0.09, 0.028], [-0.037, 0.062, -0.095, 0.052, 0.025], [-0.022, 0.047, -0.096, 0.036, 0.033], [-0.004, 0, -0.102, 0, 0.041]] } };
const PAW = { front: { k: 5, st: [[0.05, 0.84, -0.06, 0.84, 0.03], [0.105, 0.76, -0.11, 0.76, 0.055], [0.11, 0.64, -0.12, 0.64, 0.068], [0.072, 0.53, -0.095, 0.52, 0.06], [0.046, 0.42, -0.062, 0.40, 0.047], [0.04, 0.26, -0.048, 0.25, 0.041], [0.038, 0.16, -0.042, 0.15, 0.037], [0.05, 0.08, -0.044, 0.07, 0.04], [0.05, 0.03, -0.035, 0.025, 0.04]] },
  hind: { k: 6, st: [[0.04, 0.90, -0.07, 0.90, 0.03], [0.125, 0.82, -0.135, 0.82, 0.06], [0.16, 0.68, -0.165, 0.68, 0.078], [0.15, 0.55, -0.125, 0.52, 0.068], [0.08, 0.43, -0.105, 0.39, 0.052], [0.006, 0.32, -0.12, 0.30, 0.038], [-0.03, 0.245, -0.138, 0.25, 0.034], [-0.042, 0.17, -0.115, 0.175, 0.033], [-0.034, 0.08, -0.11, 0.075, 0.037], [-0.03, 0.03, -0.105, 0.025, 0.038]] } };
/** Those legs made heavier, shorter in the forearm, broader at the top: t thickness, wide the top's half width. */
const limb = (base, { t = 1, tw = t, top = 1, wide = 1, up = 1, drop = 0 } = {}) => ({ k: base.k, st: base.st.map((s) => { const c = (s[0] + s[2]) / 2, h = (s[0] - s[2]) / 2, a = step(0.36, 0.6, s[1]), f = mix(t, top, a), y = (v) => (v > 0.3 ? 0.3 + (v - 0.3) * up : v) - drop * step(0.5, 0.8, v); return [c + h * f, y(s[1]), c - h * f, y(s[3]), s[4] * mix(tw, wide, a), s[5] ?? 0, s[6] ?? 0.94, s[7] ?? 0]; }) });
/** A paw: a soft wedge on the ground with its toes at the front. */
const paw = (x, len, w, h, z = 0, toes = 4) => net(6, 18, (u, v) => { const a = v * 2 * PI, e = u * PI / 2, front = max(0, cos(a)), lobe = 1 + front * 0.13 * (abs(cos(a * toes / 1.15)) - 0.5) * 2, R = sin(e) ** 0.7, y = h * cos(e) ** 0.8 * (1 - 0.25 * cos(a) * R), c = cos(a), s = sin(a); return [[x + c * R * len * lobe * (c > 0 ? 1 : 0.6), max(0, y), z + s * R * w * lobe], unit([c * R / len, 0.25 + cos(e) / h * 0.5, s * R / w])]; });

/* ── the maker ── */
/** Where the middle of the trunk is, in the units the stations are drawn in: it goes to x = 0. */
const MID = { cow: 0.07, bull: 0.07, lion: 0.03, 'polar bear': 0.067, rhino: -0.098, hippo: -0.124, camel: 0.088, kangaroo: -0.01, rabbit: -0.205, mouse: -0.225, squirrel: -0.107, ostrich: -0.074, duck: -0.13, lamb: -0.03, chicken: -0.03 };
export function animal(THREE, noun) {
  const key = ANIMALS[noun] ? noun : animalFor(noun) || 'dog', T = ANIMALS[key], S = SPEC[key](), H = T.H * (S.unit || 1), off = MID[key] || 0;
  const matt = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: S.rough ?? 0.88 }), wet = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.22 });
  const dress = (group, bag, name) => { for (const [k, g] of bag.geosOnce ??= bag.geos(THREE, H)) { const o = new THREE.Mesh(g, k === 'coat' ? matt : wet); o.castShadow = o.receiveShadow = true; o.name = `${name}-${k}`; group.add(o); } return group; };
  const B = loft(S.st, { n: S.n || 56, m: S.m || 24, bump: S.bump, dense: S.dense }), c = S.coat, marks = S.marks || [];
  const cut = S.cut, r = B.ring(cut), s = S.st[cut], pv = S.headAt || [mix(s[2], s[0], 0.86), mix(s[3], s[1], 0.86), 0];
  const lift = S.lift || 0.62, body = new Bag([off, lift, 0]), head = new Bag(pv), tailAt = S.tailAt || [S.st[1][0], S.st[1][1] - 0.06, 0], tail = new Bag(tailAt);
  body.put(B.part(0, r), c, marks); if (r < B.R - 1) head.put(B.part(r, B.R - 1), c, marks); if (r > 4 && r < B.R - 5) {   // (each half runs on a little way inside the other, narrowing, so that no gap opens as the head turns)
    head.put(B.part(r - 3, r, { shut: [true, false], thin: (i) => [0.22, 0.10, 0.05, 0][i - r + 3] }), c, marks); body.put(B.part(r, r + 3, { shut: [false, true], thin: (i) => [0, 0.05, 0.10, 0.22][i - r] }), c, marks);
  }
  const ctx = { B, body, head, tail, S, c, marks, ...tools(B) };
  S.more?.(ctx);
  const outer = new THREE.Group(), pivot = new THREE.Group(), inner = new THREE.Group(); outer.add(pivot); pivot.add(inner); pivot.position.y = lift * H; outer.name = key;
  dress(inner, body, 'trunk');
  const hd = dress(new THREE.Group(), head, 'head'), tl = dress(new THREE.Group(), tail, 'tail'); hd.position.set((pv[0] - off) * H, (pv[1] - lift) * H, 0); tl.position.set((tailAt[0] - off) * H, (tailAt[1] - lift) * H, 0); inner.add(hd, tl);
  const legs = [];
  for (const g of S.legs) {
    const made = {}, hipY = g.hip ?? 0.62, joint = g.st[g.k], kn = [g.x + (joint[0] + joint[2]) / 2, (joint[1] + joint[3]) / 2, g.z + (joint[7] || 0)];
    for (const sd of [-1, 1]) {
      const own = g.own ? sd : 1, m = made[own] ??= limbOf(ctx, g, [g.x, hipY, g.z], kn, own), hip = dress(new THREE.Group(), m.hip, 'hip'), knee = dress(new THREE.Group(), m.knee, 'knee');
      hip.position.set((g.x - off) * H, (hipY - lift) * H, sd * g.z * H); hip.scale.z = sd; knee.position.set((kn[0] - g.x) * H, (kn[1] - hipY) * H, (kn[2] - g.z) * H); hip.add(knee); inner.add(hip); legs.push({ hip, knee, front: !!g.front });
    }
  }
  return { outer, pivot, head: hd, tail: tl, legs };
}
/** One leg, in two bags that meet at the joint; near the trunk its normals are the trunk's. `sd` is the side its markings are read on. */
function limbOf({ B, c, marks }, g, hipAt, kneeAt, sd) {
  const st = g.st.map((s) => [s[0] + g.x, s[1], s[2] + g.x, s[3], s[4], s[5] ?? 0, s[6] ?? 0.94, (s[7] ?? 0) + g.z]), F = loft(st, { n: g.n || 20, m: g.m || 12 }), r = F.ring(g.k), hip = new Bag(hipAt), knee = new Bag(kneeAt);
  const soft = (G) => { G.q = G.q.map((q, i) => { const p = G.p[i], s = p[1] > (g.blend ?? 0.3) ? B.side(p[0], p[1]) : null; if (!s) return q; const w = (1 - step(0.0, 0.05, p[2] - s.p[2])) * step(-0.99, -0.72, cos(s.a)); return unit(add(q.map((x) => x * (1 - w)), s.n, w)); }); return G; };
  const lc = g.c || c, lm = (g.marks || marks).map((k) => ({ f: sd < 0 ? (p, q) => k.f([p[0], p[1], -p[2]], [q[0], q[1], -q[2]]) : k.f, c: k.c }));
  hip.put(soft(F.part(0, r, { shut: [true, false] })), lc, lm); hip.put(soft(F.part(r, min(r + 2, F.R - 1), { shut: [false, true], thin: (i) => [0, 0.08, 0.25][i - r] })), lc, lm);   // (a little of the shin inside the shin, so that a bent joint shows no gap)
  knee.put(F.part(r, F.R - 1, { shut: [false, true] }), lc, lm);
  const j = st[g.k], q = min(hypot(j[0] - j[2], j[1] - j[3]) / 2, j[4]) * 0.96; knee.put(ball(kneeAt, q, { m: 8, R: 5 }), lc, lm);
  g.foot?.(knee, F, g, lc); g.thigh?.(hip, F, g); return { hip, knee };
}

/* ── what the specs dress a body with ── */
function tools(B) {
  /** The eyes: a dark ball under a lid, a light in it. */
  const eye = (bag, x, y, r, { iris = 0x1c120c, lid = null, white = 0, out = 0.25, pupil = true } = {}) => {
    const s = B.side(x, y, 0.4); if (!s) return; const n = unit([s.n[0], s.n[1], s.n[2]]), at = add(s.p, n, -r * (1 - out * 2)), dark = rgb(0x0d0907);
    bag.twin(ball(at, r, { m: 10, R: 8 }), rgb(iris), [], 'gloss'); if (iris !== 0x1c120c && pupil) bag.twin(ball(add(at, n, r * 0.42), r * 0.66, { m: 8, R: 6 }), dark, [], 'gloss');
    bag.twin(ball(add(add(at, n, r * 0.86), [0.3, 0.75, 0], r * 0.5), r * 0.2, { m: 5, R: 4 }), rgb(0xffffff), [], 'gloss');
    if (lid) bag.twin(ball(add(add(at, n, -r * 0.18), [-0.12, 1, 0], r * 0.36), [r * 1.32, r * 1.05, r * 1.12], { m: 9, R: 6 }), lid);
  };
  const nostril = (bag, x, y, r, c = 0x1d1412, tilt = 0.6, long = 1.5) => { const s = B.side(x, y, 0.5); if (s) bag.twin(ball(add(s.p, s.n, -r * 0.45), [r * long, r, r * 0.75], { rot: [0, -atan2(s.n[0], s.n[2]) * -1, tilt], m: 7, R: 5 }), rgb(c)); };
  /** A dark line along the near and far cheek: a mouth. */
  const line = (bag, pts, w, c) => { const q = spline(pts.map(([x, y]) => [x, y, 0])), P = []; for (let i = 0; i <= 9; i++) { const [x, y] = q(i / 9), s = B.side(x, y, 0.45); if (s) P.push(add(s.p, s.n, w * 0.1)); } if (P.length > 2) bag.twin(tube(P, P.map((_, i) => w * (i === P.length - 1 ? 0.3 : 0.6)), { m: 4, n: P.length * 1 }), rgb(c)); };
  const ear = (bag, o, c, inner, tip = null) => { const g = leaf(o), k = (p) => tint(c, tip || c, step(0.6, 0.95, hypot(...add(p, o.at, -1)) / o.len)); bag.twin(g.back, k).twin(g.inner, inner); };
  /** A round ear: a thick soft disc with its hollow. */
  const round = (bag, [x, y, z], r, c, inner) => { const face = [0, -0.55, 0], f = unit([0.82, 0.1, 0.57]); bag.twin(ball([x, y, z], [r * 0.5, r, r * 0.92], { rot: face, m: 12, R: 8 }), c).twin(ball(add([x, y, z], f, r * 0.2), [r * 0.36, r * 0.70, r * 0.62], { rot: face, m: 9, R: 6 }), inner); };
  /** Marks laid on the skin: rounded patches at (u, a), each r long and q high, `N` points round. */
  const dab = (F, u, a, r, q, N = 6, off = 0.0035, wob = null, rings = 1) => {
    const s = F.at(u, a), e = 0.01, pu = hypot(...add(F.at(min(F.L, u + e), a).p, F.at(max(0, u - e), a).p, -1)) / (min(F.L, u + e) - max(0, u - e)), pa = max(0.01, hypot(...add(F.at(u, a + e).p, F.at(u, a - e).p, -1)) / (2 * e)), g = { p: [add(s.p, s.n, off)], q: [s.n], t: [] };
    for (let ring = 1; ring <= rings; ring++) for (let i = 0; i < N; i++) { const t = (i / N) * 2 * PI, k = (wob ? wob(t) : 1) * ring / rings, o = 1 + (ring - 1) * N, h = F.at(clamp(u + (cos(t) * r * k) / max(pu, 0.05), 0, F.L), a + (sin(t) * q * k) / pa); g.p.push(add(h.p, h.n, off)); g.q.push(h.n); if (ring === 1) g.t.push(0, 1 + i, 1 + (i + 1) % N); else g.t.push(o - N + i, o - N + (i + 1) % N, o + i, o - N + (i + 1) % N, o + (i + 1) % N, o + i); } return g;
  };
  return { eye, nostril, line, ear, round, dab, side: B.side };
}
/** A lock of hair: a flat tapering tuft along points. */
const lock = (pts, w, { flat = 0.35, up = [0, 0, 1], n = 4, m = 5 } = {}) => tube(pts, [w * 0.7, w, w * 0.75, w * 0.08], { m, n, flat, up });
/** A head made bigger or smaller about the station where it leaves the neck. */
const swell = (st, from, big) => { const s = st[from], o = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2]; return st.map((r, i) => { const k = 1 + (big - 1) * step(-2, 3, i - from); return (i < from - 1 ? r : [o[0] + (r[0] - o[0]) * k, o[1] + (r[1] - o[1]) * k, o[0] + (r[2] - o[0]) * k, o[1] + (r[3] - o[1]) * k, r[4] * k, ...r.slice(5)]); }); };
const hoofed = (y = 0.045, c = 0x2a221d) => ({ f: ([, py]) => y - py, c: rgb(c) });
/** A point seen from the side, on station i (or between two), t of the way up it: so a feature moves with its head. */
const on = (st, i, t) => { const a = st[floor(i)], b = st[min(st.length - 1, floor(i) + 1)], f = i - floor(i), q = (k) => mix(a[k], b[k], f); return [mix(q(2), q(0), t), mix(q(3), q(1), t)]; };
/** Stations moved by a rule of their (x, y), and widened. */
const warp = (st, f, w = 1) => st.map((s, i) => { const a = f(s[0], s[1], i), b = f(s[2], s[3], i); return [a[0], a[1], b[0], b[1], s[4] * (typeof w === 'function' ? w(i) : w), ...s.slice(5)]; });
/** A pair of cloven or whole-hoofed legs, front and back. */
const legsOf = (base, front, hind) => [{ front: true, ...limb(base.front, front), ...front.set }, { front: false, ...limb(base.hind, hind), ...hind.set }];

const SPEC = {};

/* ── horses ── */
const HORSE = [[-0.555, 0.80, -0.555, 0.70, 0.04], [-0.535, 0.90, -0.545, 0.60, 0.11], [-0.45, 0.968, -0.47, 0.52, 0.155], [-0.33, 0.99, -0.32, 0.50, 0.175], [-0.16, 0.963, -0.14, 0.485, 0.175], [0, 0.94, 0, 0.455, 0.182], [0.15, 0.955, 0.14, 0.435, 0.178], [0.27, 1.0, 0.28, 0.435, 0.155], [0.36, 1.035, 0.42, 0.50, 0.13], [0.44, 1.115, 0.515, 0.62, 0.1], [0.525, 1.235, 0.565, 0.78, 0.077], [0.61, 1.355, 0.625, 0.94, 0.066], [0.69, 1.45, 0.675, 1.07, 0.062], [0.755, 1.49, 0.705, 1.14, 0.064], [0.82, 1.462, 0.735, 1.115, 0.072], [0.885, 1.38, 0.80, 1.065, 0.068], [0.94, 1.28, 0.875, 1.035, 0.051], [0.99, 1.195, 0.92, 0.985, 0.043], [1.03, 1.125, 0.948, 0.935, 0.047], [1.056, 1.06, 0.97, 0.90, 0.046], [1.058, 0.985, 0.995, 0.893, 0.034]];
function horse({ coat, points = coat, mane, muzzle = 0x2c211c, blaze = false, socks = false, ear = 0.14, earW = 0.036, legT = 1.05, upright = false, marks = [], belly = null, st = HORSE, tuft = false, ring = null, n = 54, m = 22, big = 1, full = 1, legUp = 1, legN = 20, legM = 11, dense = null, legWide = 1.1 }) {
  const c = rgb(coat), pt = rgb(points), mz = rgb(muzzle), bl = belly == null ? c : rgb(belly), X = (i, t) => on(st, i, t), [nx, ny] = X(20, 0.5), [ex, ey] = X(14.4, 0.63);
  const col = ([x, y, z], q) => { let k = tint(c, bl, step(0.1, -0.6, q[1]) * step(0.95, 0.6, y) * (x < 0.5 ? 1 : 0)); k = tint(k, pt, step(0.42, 0.24, y)); if (x > st[13][0]) { const d = hypot(x - nx, y - ny) / big; k = tint(k, mz, step(0.235, 0.13, d)); if (ring != null) k = tint(k, rgb(ring), step(0.055, 0.03, hypot(x - ex, y - ey)) * 0.8); } return k; };
  const mk = [hoofed(0.044, 0x2b221c), ...(socks ? [{ f: ([x, y]) => (x < 0 ? 0.17 : 0.12) - y, c: rgb(0xf0ebe2) }] : []), ...(blaze ? [{ f: ([x, y, z], q) => (x > 0.77 && y > 1.02 ? 0.019 + 0.013 * step(1.3, 1.42, y) - abs(z) - (q[0] < 0.2 ? 0.1 : 0) : -1), c: rgb(0xf3efe7) }] : []), ...marks];
  return { st, cut: 11, n, m, dense, coat: col, marks: mk, tailAt: [st[1][0], st[1][1], 0],
    legs: legsOf(HOOF, { t: legT, wide: legWide, up: legUp, set: { x: 0.285, z: 0.083, n: legN, m: legM } }, { t: legT, wide: legWide, up: legUp, set: { x: -0.37, z: 0.085, n: legN, m: legM } }),
    more({ body, head, tail, eye, nostril, line, ear: ears }) {
      eye(head, ex, ey, 0.021 * big, { lid: ring != null ? rgb(ring) : tint(c, rgb(0), 0.25) }); nostril(head, ...X(18.6, 0.78), 0.012 * big, 0x120c0a, 1.1); line(head, [X(19.6, 0.12), X(18.6, 0.13), X(17.6, 0.12)], 0.0045 * big, 0x1a120f);
      const [px, py] = X(13.2, 0.95); ears(head, { at: [px, py, 0.036 * big], dir: [0.16, 1, 0.2], face: [1, -0.1, 0.6], len: ear, wide: earW, low: 0.42, cup: 0.9, sharp: 0.9 }, tint(c, pt, 0.2), tint(c, rgb(0x2a1d18), 0.6), pt);
      const M = rgb(mane), R = seeded(5), cr = spline([7.6, 9, 10, 11, 12, 13.2].map((i) => [...X(i, 1), 0]));
      for (const [g, a, b] of [[body, 0, 0.62], [head, 0.6, 1.0]]) { const h = upright ? 0.024 : 0.004, P = [0, 1, 2, 3, 4].map((i) => add(cr(mix(a, b, i / 4)), [-0.6 * h, h, 0])); g.put(tube(P, [a ? 0.045 : 0.012, 0.044, 0.046, 0.046, a ? 0.034 : 0.045], { m: 6, n: upright ? 18 : 8, flat: upright ? 0.36 : 0.62 }), M, upright === true || !upright ? [] : [upright]); }
      if (!upright) {
        for (let i = 0; i < 21; i++) { const t = i / 20, p = cr(t), s = i % 3 === 2 ? -1 : 1, len = (0.20 + 0.05 * R()) * (0.78 + 0.4 * sin(PI * min(1, t + 0.15))) * full, z = 0.06 + 0.035 * (1 - t);
          (t > 0.6 ? head : body).put(lock([add(p, [0.012, 0.004, -s * 0.012]), add(p, [0.0, 0.010, s * 0.028]), add(p, [0.02, -len * 0.5, s * (z + 0.013)]), add(p, [0.035 + 0.02 * R(), -len, s * (z + 0.018)])], 0.062 * full, { flat: 0.21, up: [0, 0.3, 1], n: 5 }), tint(M, c, 0.10 * R())); }
        for (const z of [-0.018, 0.016]) { const a = X(13.1, 1), b = X(14, 1), d = X(14.7, 1); head.put(lock([[...a, z], [b[0], b[1] + 0.014, z * 1.3], [d[0] + 0.012, d[1], z * 1.7], [d[0] + 0.03, d[1] - 0.07 * full, z * 1.4]], 0.028, { flat: 1.1 }), M); }
      }
      const [tx, ty] = [st[1][0], st[1][1]];
      if (tuft) { tail.put(tube([[tx, ty, 0], [tx - 0.045, ty - 0.06, 0], [tx - 0.06, ty - 0.2, 0], [tx - 0.06, ty - 0.34, 0]], [0.028, 0.022, 0.017, 0.015], { n: 9 }), c, marks.length ? [{ f: ([, y]) => sin(y * 95) - 0.2, c: M }] : []); for (let i = 0; i < 5; i++) { const a = i * 1.26, x = tx - 0.06; tail.put(lock([[x, ty - 0.29, 0], [x + 0.02 * cos(a), ty - 0.4, 0.02 * sin(a)], [x + 0.02 * cos(a), ty - 0.5, 0.02 * sin(a)], [x, ty - 0.59, 0.008 * sin(a)]], 0.024, { flat: 0.8 }), M); } }
      else for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, dx = 0.028 * cos(a), dz = 0.034 * sin(a), l = 0.27 + 0.05 * R(); tail.put(lock([[tx + 0.01, ty + 0.005, dz * 0.3], [tx - 0.065 + dx * 0.6, ty - 0.04, dz * 0.7], [tx - 0.10 + dx, 0.62, dz * 1.2], [tx - 0.08 + dx * 1.3, l, dz * 0.8]], 0.04 * full, { flat: 0.75, n: 7 }), tint(M, c, 0.12 * R())); }
    } };
}
SPEC.horse = () => horse({ coat: 0x8a4f2b, points: 0x2a1a13, mane: 0x1f1511, blaze: true });
SPEC.pony = () => horse({ coat: 0xb98a55, points: 0xa87a4a, mane: 0xf0e3c8, muzzle: 0x6b4c38, socks: true, big: 1.08, full: 1.3, legT: 1.18, ear: 0.115, earW: 0.036,
  st: swell(warp(HORSE, (x, y, i) => [x * 1.04 - (i > 9 ? 0.03 * (min(i, 13) - 9) / 4 : 0), y < 0.75 && i < 10 ? y - 0.05 : y - (i > 8 ? 0.05 * (min(i, 13) - 8) / 5 : 0)], (i) => (i < 11 ? 1.16 : 1.12)), 13, 1.06) });
SPEC.donkey = () => horse({ coat: 0x8d8279, points: 0x9b9087, mane: 0x3a322d, muzzle: 0xe9e2d6, belly: 0xe4dccf, ring: 0xe6decf, upright: true, tuft: true, ear: 0.27, earW: 0.047, big: 1.12, legT: 1.02,
  marks: [{ f: ([x, y, z], q) => (x < 0.45 && y > 0.7 ? max(0.012 - abs(z), 0.013 - abs(x - 0.27)) : -1), c: rgb(0x3f3631) }],
  st: swell(warp(HORSE, (x, y, i) => [x - (i > 8 ? 0.035 * (min(i, 13) - 8) / 5 : 0), y - (i > 8 ? 0.10 * (min(i, 13) - 8) / 5 : 0)], 1.04), 12, 1.1) });
SPEC.zebra = () => {
  // the stripes: upright on the barrel, sweeping round to level over the rump, level on the legs, square to the neck
  const field = ([x, y, z], q) => {
    const wob = 0.02 * (noise(x * 3, y * 2.5, z > 0 ? 3 : 8) - 0.5), S = (v, p, b = 0) => sin((v / p) * 2 * PI) + b, rump = x < -0.15 ? 1 : 0, low = step(0.56, 0.44, y), nk = step(0.31, 0.44, x + (y - 0.95) * 0.45), hd = step(0.71, 0.77, x);
    if (q[1] < -0.72 && y < 0.6 && x < 0.4) return -0.4;
    const d = max(0, -0.15 - x), w0 = wob + 0.05 * (y - 0.7), r = S(-0.15 + w0 - 0.5 * d + 1.7 * d * (y - 1), 0.082, 0.05), b = S(x + w0, 0.082, 0.08), l = S(y - 0.3 * abs(x - (x > 0 ? 0.285 : -0.4)), 0.072), n = S(x * 0.62 + y * 0.78 + wob, 0.078, 0.05);
    const h = S((x - 0.7) * 0.75 - (y - 1.3) * 0.25 + abs(z) * 0.9, 0.034);
    return mix(mix(mix(mix(b, r, rump), l, low * (x < 0.42 ? 1 : 0)), n, nk), h, hd);
  };
  return horse({ coat: 0xf4f0e6, mane: 0x1a1614, muzzle: 0x1c1715, upright: { f: ([x, y]) => -sin(((x * 0.62 + y * 0.78) / 0.078) * 2 * PI), c: rgb(0xf4f0e6) }, tuft: true, ear: 0.15, earW: 0.046, legT: 1.04, big: 1.03, n: 92, m: 14, dense: [0, 9, 1.9], legN: 28, legM: 9, legWide: 0.86, marks: [{ f: field, c: rgb(0x1a1614) }],
    st: warp(HORSE, (x, y, i) => [x - (i > 9 ? 0.02 * (min(i, 13) - 9) / 4 : 0), y - (i > 8 ? 0.06 * (min(i, 13) - 8) / 5 : 0)], (i) => (i < 9 ? 1.08 : 1.12)) });
};

/* ── cattle ── */
const COW = [[-0.685, 0.90, -0.675, 0.72, 0.05], [-0.665, 0.975, -0.665, 0.60, 0.13], [-0.585, 1.005, -0.605, 0.50, 0.19], [-0.46, 1.01, -0.46, 0.44, 0.215], [-0.27, 0.985, -0.26, 0.395, 0.23], [-0.05, 0.972, -0.03, 0.36, 0.245], [0.18, 0.98, 0.18, 0.36, 0.235], [0.37, 1.0, 0.36, 0.375, 0.2], [0.50, 1.0, 0.54, 0.41, 0.165], [0.60, 0.99, 0.665, 0.51, 0.13], [0.70, 1.0, 0.735, 0.65, 0.1], [0.80, 1.035, 0.79, 0.745, 0.085], [0.89, 1.085, 0.845, 0.80, 0.08], [0.96, 1.105, 0.875, 0.80, 0.09], [1.03, 1.065, 0.92, 0.755, 0.092], [1.09, 0.975, 0.985, 0.71, 0.075], [1.145, 0.88, 1.04, 0.67, 0.064], [1.185, 0.80, 1.085, 0.63, 0.07], [1.206, 0.74, 1.115, 0.612, 0.066], [1.198, 0.675, 1.14, 0.618, 0.036]];
function cattle({ st, coat, marks, horn, hornC, n = 56, m = 26, t = 1.2, own = false, face, inner = 0xc99a8e, tuftC, extra, unit: U = 1 }) {
  const X = (i, k) => on(st, i, k), c = typeof coat === 'function' ? coat : () => coat, F = rgb(face);
  return { st, unit: U, cut: 11, n, m, tailAt: [st[1][0], st[1][1] - 0.01, 0], coat: c, marks: [hoofed(0.044, 0x3a2f28), ...marks],
    legs: legsOf(HOOF, { t, wide: 1.25, top: 1.05, set: { x: 0.40, z: 0.115, own } }, { t, wide: 1.4, top: 1.1, set: { x: -0.47, z: 0.118, own } }),
    more(o) {
      const { head, tail, eye, nostril, line, ear } = o;
      eye(head, ...X(14.5, 0.74), 0.024, { lid: tint(F, rgb(0x6b5a50), 0.35) }); nostril(head, ...X(17.75, 0.80), 0.015, 0x33201e, 0.9); line(head, [X(18.6, 0.18), X(17.6, 0.17), X(16.4, 0.16)], 0.005, 0x6a4640);
      ear(head, { at: [...X(13.1, 0.76), 0.078], dir: [-0.6, 0.02, 0.85], face: [0.8, -0.35, 0.3], len: 0.19, wide: 0.055, low: 0.45, cup: 0.7, sharp: 0.7 }, F, rgb(inner));
      const [hx, hy] = X(13.1, 0.93); head.twin(tube(horn.map(([x, y, z]) => [hx + x, hy + y, z]), [0.026, 0.024, 0.017, 0.004].map((r) => r * (hornC?.[2] || 1)), { n: 8 }), (p) => tint(rgb(hornC?.[0] || 0xd9ceb6), rgb(hornC?.[1] || 0x4a4038), step(0.45, 1, (p[1] - hy) / horn[3][1])), [], 'gloss');
      const [tx, ty] = st[1], w = c([tx, 0.8, 0], [0, 1, 0]), tc = rgb(tuftC);
      tail.put(tube([[tx + 0.015, ty, 0], [tx - 0.035, ty - 0.035, 0], [tx - 0.05, ty - 0.22, 0], [tx - 0.047, ty - 0.47, 0], [tx - 0.045, ty - 0.57, 0]], [0.028, 0.024, 0.017, 0.013, 0.012], { n: 12 }), w); for (let i = 0; i < 5; i++) { const a = i * 1.26, x = tx - 0.047; tail.put(lock([[x, ty - 0.545, 0], [x + 0.02 * cos(a), ty - 0.615, 0.02 * sin(a)], [x + 0.022 * cos(a), ty - 0.69, 0.022 * sin(a)], [x, ty - 0.76, 0.008 * sin(a)]], 0.024, { flat: 0.8 }), tc); }
      extra?.(o);
    } };
}
SPEC.cow = () => {
  const w = rgb(0xf4efe6), k = rgb(0x1b1817), pink = rgb(0xdba497);
  const patch = ([x, y, z]) => (x > 0.80 ? min(abs(z) - 0.02 - 0.03 * step(0.98, 0.80, y), (1.065 - x) + (y - 0.86) * 0.55) : y < 0.43 ? -0.1 : 0.62 * noise(x * 2.7 + 11.3, y * 2.5 + 4.2, z * 3.2 + 7.7) + 0.38 * noise(x * 5.5 + 1, y * 5.5 + 9, z * 5 + 3) - 0.505);
  return cattle({ st: COW, own: true, face: 0x1b1817, tuftC: 0xf0ebe0, coat: ([x, y]) => (x > 1.0 ? tint(w, pink, step(0.13, 0.085, hypot(x - 1.165, y - 0.70))) : w), marks: [{ f: patch, c: k }], horn: [[0, 0, 0.04], [0.0, 0.035, 0.088], [0.02, 0.085, 0.112], [0.05, 0.125, 0.105]],
    extra({ body }) { body.put(ball([-0.30, 0.40, 0], [0.135, 0.095, 0.115], { m: 14, R: 8 }), pink); for (const x of [-0.36, -0.25]) body.twin(tube([[x, 0.335, 0.055], [x, 0.30, 0.06], [x + 0.004, 0.265, 0.062]], [0.018, 0.016, 0.012], { n: 3, m: 6 }), pink); } });
};
SPEC.bull = () => {
  const c = rgb(0x6b3a22), d = rgb(0x24150f), st = warp(COW, (x, y, i) => { const h = i > 4 && i < 13 ? 0.13 * sin(PI * (i - 4) / 9) : 0; return [x, y > 0.8 || i > 12 ? y + h - (i >= 12 ? 0.02 : 0) : y - (i > 6 && i < 12 ? 0.05 : 0)]; }, (i) => [1, 1, 0.98, 0.96, 0.95, 1, 1.12, 1.3, 1.42, 1.5, 1.6, 1.55, 1.4, 1.2, 1.12, 1.12, 1.12, 1.05, 1.05, 1.05][i]);
  return cattle({ st, unit: 0.89, face: 0x2a1812, tuftC: 0x1a110e, t: 1.32, coat: ([x, y]) => tint(tint(c, d, max(step(0.05, 0.75, x), step(0.45, 0.2, y))), rgb(0x57453c), x > 1 ? step(0.10, 0.07, hypot(x - 1.165, y - 0.70)) : 0), marks: [], inner: 0x5a3a30, hornC: [0xe6dcc6, 0x2a221e, 1.5], horn: [[0, 0, 0.05], [-0.01, 0.02, 0.15], [0.03, 0.10, 0.215], [0.09, 0.20, 0.205]],
    extra({ head, body }) { const g = tube([0, 1, 2, 3, 4, 5, 6].map((i) => { const a = -PI * 0.62 + i * PI * 0.54 - PI * 0.25; return [1.195 + 0.03 * cos(a), 0.665 + 0.036 * sin(a), 0]; }), [0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006], { m: 6, n: 12 }); head.wet(g, rgb(0xd8b25a)); const R = seeded(9); for (let i = 0; i < 14; i++) { const z = (R() - 0.5) * 0.11, x = 0.95 + R() * 0.06; head.put(lock([[x - 0.03, 1.10, z], [x, 1.125, z], [x + 0.045, 1.09, z * 1.1], [x + 0.07, 1.02 - 0.03 * R(), z * 1.15]], 0.026, { flat: 0.7, n: 3 }), tint(d, c, R() * 0.4)); } body.put(ball([-0.33, 0.40, 0], [0.06, 0.07, 0.05]), c); } });
};

/* ── deer, antelope, goat ── */
const DEER = [[-0.58, 0.90, -0.57, 0.78, 0.04], [-0.55, 0.965, -0.555, 0.66, 0.10], [-0.46, 0.995, -0.47, 0.58, 0.135], [-0.30, 0.985, -0.28, 0.555, 0.145], [-0.08, 0.962, -0.06, 0.525, 0.152], [0.14, 0.97, 0.14, 0.50, 0.15], [0.32, 1.0, 0.32, 0.50, 0.135], [0.43, 1.035, 0.47, 0.57, 0.115], [0.52, 1.11, 0.555, 0.69, 0.096], [0.60, 1.215, 0.615, 0.84, 0.08], [0.67, 1.34, 0.665, 1.0, 0.068], [0.725, 1.44, 0.70, 1.13, 0.062], [0.785, 1.48, 0.725, 1.175, 0.064], [0.85, 1.445, 0.77, 1.16, 0.066], [0.92, 1.365, 0.84, 1.125, 0.054], [0.985, 1.285, 0.90, 1.09, 0.039], [1.035, 1.23, 0.955, 1.06, 0.035], [1.058, 1.185, 0.985, 1.05, 0.03], [1.048, 1.135, 1.008, 1.062, 0.014]];
function deerlike({ st = DEER, coat, belly, points, muzzle, noseC = 0x17110f, ear, earW, legT = 0.8, marks = [], eyeR = 0.021, tail, more, n = 48, m = 20, ring = null, cutAt = 10, legX = [0.30, -0.42], wide = 0.95, up = 1, face = null, hoofC = 0x1f1916, plain = false }) {
  const c = rgb(coat), b = rgb(belly), pt = rgb(points ?? coat), mz = rgb(muzzle), X = (i, t) => on(st, i, t), [ex, ey] = X(13.35, 0.68), [nx, ny] = X(17.6, 0.6);
  const col = ([x, y, z], q) => { let k = x < 0.55 ? tint(c, b, step(-0.1, -0.7, q[1]) * step(0.9, 0.62, y)) : c; k = tint(k, pt, step(0.46, 0.26, y)); if (x > st[12][0] - 0.02) { if (face != null) k = tint(k, rgb(face), step(0.01, 0.05, x - st[12][0])); k = tint(k, mz, max(step(0.12, 0.07, hypot(x - nx, y - ny)), step(-0.35, -0.8, q[1]) * 0.9)); if (ring != null) k = tint(k, rgb(ring), step(0.05, 0.028, hypot(x - ex, y - ey))); } return k; };
  return { st, cut: cutAt, n, m, coat: col, marks: [hoofed(0.045, hoofC), ...marks], tailAt: [...X(1, 0.9), 0],
    legs: legsOf(HOOF, { t: legT, tw: legT * 0.95, wide, up, set: { x: legX[0], z: 0.07, ...(plain ? { marks: [hoofed(0.045, hoofC), marks[0]] } : {}) } }, { t: legT, tw: legT * 0.95, wide: wide * 1.02, top: 0.98, up, set: { x: legX[1], z: 0.072, ...(plain ? { marks: [hoofed(0.045, hoofC), marks[0]] } : {}) } }),
    more(o) {
      const { head, eye, nostril, line, ear: ears, tail: tl } = o; eye(head, ex, ey, eyeR, { lid: c, out: 0.32 });
      const [a, d] = X(17.55, 0.72); head.wet(ball([a - 0.004, d + 0.004, 0], [0.022, 0.024, 0.027], { m: 10, R: 7 }), rgb(noseC)); line(head, [X(17.3, 0.2), X(16.3, 0.2), X(15.3, 0.18)], 0.004, 0x2a1c16);
      ears(head, { at: [...X(12.0, 0.86), 0.048], dir: [-0.62, 0.5, 0.75], face: [0.8, 0.1, 0.75], len: ear, wide: earW, low: 0.42, cup: 0.9, sharp: 0.85 }, c, tint(rgb(0xe9d9c4), c, 0.25), tint(c, rgb(0x1a1310), 0.4));
      tail?.(tl, X(1, 0.9)); more?.(o, X);
    } };
}
SPEC.deer = () => deerlike({ coat: 0x96592f, belly: 0xd9bd94, points: 0x7a4a2a, muzzle: 0xd8c2a4, ear: 0.155, earW: 0.045, legT: 0.84,
  st: warp(DEER, (x, y, i) => [x, y - (i > 6 && i < 12 && y < 1.1 ? 0.035 * sin(PI * (i - 6) / 6) : 0)], (i) => (i > 6 && i < 12 ? 1.18 : 1.03)), marks: [{ f: ([x, y, z], q) => (x < -0.4 && y > 0.6 ? -q[0] - 0.62 : -1), c: rgb(0xefe0c2) }],
  tail(t, [x, y]) { t.put(tube([[x + 0.02, y, 0], [x - 0.035, y - 0.02, 0], [x - 0.055, y - 0.08, 0], [x - 0.05, y - 0.13, 0]], [0.025, 0.032, 0.026, 0.006], { n: 6 }), rgb(0x8a4f28)); },
  more({ head }, X) {
    const [hx, hy] = X(12.25, 0.97), bone = (p) => tint(rgb(0x5a3d28), rgb(0xdcc9a6), step(0.22, 0.55, p[1] - hy) * 0.85), T = (pts, r) => head.twin(tube(pts.map(([x, y, z]) => [hx + x, hy + y, z]), r, { m: 6, n: pts.length * 2 }), bone);
    T([[0, -0.01, 0.036], [-0.05, 0.10, 0.09], [-0.12, 0.25, 0.17], [-0.12, 0.42, 0.225], [-0.04, 0.58, 0.215], [0.0, 0.66, 0.19]], [0.021, 0.019, 0.017, 0.016, 0.012, 0.003]);
    T([[-0.012, 0.03, 0.05], [0.06, 0.055, 0.075], [0.13, 0.10, 0.09], [0.165, 0.17, 0.09]], [0.013, 0.012, 0.009, 0.002]); T([[-0.045, 0.10, 0.088], [0.03, 0.14, 0.125], [0.09, 0.20, 0.14], [0.105, 0.26, 0.14]], [0.012, 0.011, 0.008, 0.002]);
    T([[-0.122, 0.27, 0.178], [-0.05, 0.315, 0.21], [0.02, 0.38, 0.225], [0.035, 0.44, 0.22]], [0.012, 0.011, 0.008, 0.002]); T([[-0.11, 0.45, 0.225], [-0.15, 0.53, 0.235], [-0.155, 0.62, 0.225]], [0.012, 0.009, 0.002]); T([[-0.07, 0.53, 0.22], [-0.08, 0.61, 0.18], [-0.07, 0.68, 0.15]], [0.010, 0.008, 0.002]);
  } });
SPEC.antelope = () => deerlike({ coat: 0xc58a4a, belly: 0xf6efe0, points: 0xcf9a5c, muzzle: 0xf3e8d4, ring: 0xf6ead2, ear: 0.15, earW: 0.036, legT: 0.7, plain: true, eyeR: 0.023, wide: 0.9, n: 52,
  st: warp(DEER, (x, y, i) => [x * 0.97, y + (i < 7 && y < 0.7 ? 0.025 : 0)], (i) => (i > 6 ? 0.88 : 0.92)),
  marks: [{ f: ([x, y], q) => (y > 0.5 ? 0.040 - 0.24 * (x + 0.03) ** 2 - abs(y - 0.685 - 0.04 * x + 0.3 * (x + 0.03) ** 2) : -1), c: rgb(0x2a1a12) }, { f: ([x, y], q) => 0.65 + 0.03 * x - y - 1.0 * max(0, x - 0.18, -0.25 - x), c: rgb(0xf6efe0) }, { f: ([x, y, z], q) => (x < -0.4 && y > 0.6 ? -q[0] - 0.7 : -1), c: rgb(0xf6efe0) }],
  tail(t, [x, y]) { t.put(tube([[x + 0.02, y, 0], [x - 0.03, y - 0.02, 0], [x - 0.055, y - 0.11, 0], [x - 0.05, y - 0.2, 0]], [0.018, 0.018, 0.016, 0.004], { n: 7 }), rgb(0x24170f)); },
  more({ head, line }, X) { const [hx, hy] = X(12.5, 0.96); line(head, [X(13.9, 0.62), X(14.8, 0.6), X(15.8, 0.58)], 0.016, 0x3a2417); head.twin(tube([[0, -0.01, 0.026], [-0.02, 0.09, 0.05], [-0.085, 0.20, 0.105], [-0.12, 0.31, 0.12], [-0.095, 0.42, 0.085], [-0.05, 0.50, 0.075]].map(([x, y, z]) => [hx + x, hy + y, z]), [0.022, 0.021, 0.018, 0.014, 0.009, 0.003], { m: 8, n: 26, bump: (u) => 1 + (u < 0.72 ? 0.13 * sin(u * 26 * PI) : 0) }), rgb(0x2a2220), [], 'gloss'); } });
const GOAT = [[-0.66, 0.90, -0.65, 0.76, 0.04], [-0.635, 0.965, -0.64, 0.62, 0.11], [-0.54, 0.99, -0.55, 0.50, 0.155], [-0.34, 0.985, -0.32, 0.43, 0.185], [-0.08, 0.97, -0.06, 0.395, 0.2], [0.16, 0.975, 0.16, 0.40, 0.185], [0.34, 1.0, 0.35, 0.42, 0.155], [0.46, 1.02, 0.52, 0.50, 0.125], [0.56, 1.075, 0.605, 0.63, 0.1], [0.65, 1.17, 0.665, 0.77, 0.084], [0.72, 1.28, 0.71, 0.91, 0.074], [0.785, 1.365, 0.745, 1.01, 0.07], [0.85, 1.395, 0.78, 1.045, 0.075], [0.925, 1.36, 0.83, 1.02, 0.076], [0.995, 1.265, 0.895, 0.98, 0.062], [1.055, 1.17, 0.955, 0.94, 0.048], [1.095, 1.095, 1.005, 0.90, 0.044], [1.112, 1.03, 1.035, 0.885, 0.037], [1.10, 0.965, 1.06, 0.90, 0.017]];
SPEC.goat = () => deerlike({ st: GOAT, coat: 0xa8743f, belly: 0x4a3324, points: 0x241b17, muzzle: 0x2c211b, ear: 0.17, earW: 0.045, legT: 1.05, eyeR: 0.02, wide: 1.2, legX: [0.34, -0.47], hoofC: 0x3a3029,
  marks: [{ f: ([x, y, z], q) => (x < 0.8 ? 0.02 - abs(z) - (q[1] < 0 ? 1 : 0) : -1), c: rgb(0x241b17) }, { f: ([x, y, z], q) => { const e = -(x - 0.95) * 0.62 + (y - 1.18) * -0.0; return x > 0.86 && y > 0.97 ? 0.012 - abs((y - 1.235) + (x - 0.93) * 1.25 + 0.05) : -1; }, c: rgb(0xeadfca) }],
  tail(t, [x, y]) { for (const z of [-0.02, 0, 0.02]) t.put(lock([[x + 0.02, y - 0.01, z * 0.4], [x - 0.04, y + 0.03, z], [x - 0.075, y + 0.09, z * 1.2], [x - 0.10, y + 0.13, z]], 0.03, { flat: 0.7 }), rgb(0x241b17)); },
  more({ head }, X) {
    const [hx, hy] = X(12.2, 0.95); head.twin(tube([[0, -0.02, 0.03], [-0.025, 0.09, 0.05], [-0.10, 0.185, 0.08], [-0.205, 0.205, 0.115], [-0.285, 0.15, 0.145]].map(([x, y, z]) => [hx + x, hy + y, z]), [0.034, 0.032, 0.026, 0.017, 0.004], { m: 8, n: 24, bump: (u) => 1 + 0.09 * sin(u * 24 * PI) }), (p) => tint(rgb(0x8f7f69), rgb(0x4a3f35), step(0.1, 0.3, hx - p[0])), [], 'gloss');
    const [bx, by] = X(16.6, 0.02); for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 0.016; head.put(lock([[bx + 0.01 + r * cos(a), by + 0.03, r * sin(a)], [bx + r * cos(a) * 1.3, by - 0.03, r * sin(a) * 1.3], [bx - 0.01 + r * cos(a), by - 0.09, r * sin(a)], [bx - 0.03, by - 0.17, 0]], 0.02, { flat: 0.8 }), rgb(0x241b17)); }
  } });

/* ── sheep ── */
const SHEEP = [[-0.71, 0.82, -0.69, 0.62, 0.08], [-0.675, 0.96, -0.665, 0.47, 0.19], [-0.55, 1.03, -0.55, 0.385, 0.26], [-0.30, 1.055, -0.30, 0.345, 0.295], [0, 1.045, 0, 0.335, 0.305], [0.28, 1.035, 0.28, 0.345, 0.285], [0.47, 1.045, 0.50, 0.41, 0.245], [0.60, 1.08, 0.64, 0.54, 0.195], [0.69, 1.15, 0.715, 0.69, 0.155], [0.77, 1.225, 0.765, 0.81, 0.13], [0.855, 1.25, 0.805, 0.865, 0.11], [0.93, 1.215, 0.85, 0.865, 0.095], [0.99, 1.13, 0.915, 0.84, 0.08], [1.05, 1.03, 0.98, 0.80, 0.064], [1.09, 0.95, 1.03, 0.775, 0.057], [1.105, 0.88, 1.06, 0.77, 0.043], [1.09, 0.83, 1.07, 0.785, 0.016]];
function sheep({ st = SHEEP, wool, face, big = 1, amp = 0.05, f = 8.5, legT = 1.05, earL = 0.16, n = 62, m = 30, eyeR = 0.02, up = 1, legW = 1, lx = [0.36, -0.44], lz = 0.13, iris = 0xc89a3c, shade = 0.5, hoof = 0x15110f }) {
  const w = rgb(wool), d = rgb(face), X = (i, t) => on(st, i, t), [ax, ay] = X(11.1, 1), [bx, by] = X(10.1, 0), edge = ([x, y]) => min((x - bx) * (ay - by) - (y - by) * (ax - bx), y - by + 0.05 + 4 * max(0, x - bx)), sh = ([x, y, z]) => { const v = lumps(x * f, y * f, z * f); return tint(tint(w, rgb(0x6d6355), shade), w, step(0.05, 0.55, v)); };
  return { st, cut: 8, n, m, bump: (p) => (edge(p) > 0 ? 0 : amp * lumps(p[0] * f, p[1] * f, p[2] * f) * step(0, 0.14, -edge(p))), coat: sh, marks: [{ f: edge, c: d }], tailAt: [...X(1, 0.85), 0], rough: 0.95,
    legs: legsOf(HOOF, { t: legT, wide: legW, top: legW, up, set: { x: lx[0], z: lz, c: d, marks: [hoofed(0.045, hoof)], blend: 9 } }, { t: legT, wide: legW, top: legW * 0.9, up, set: { x: lx[1], z: lz, c: d, marks: [hoofed(0.045, hoof)], blend: 9 } }),
    more({ head, tail, eye, nostril, line, ear }) {
      eye(head, ...X(12.1, 0.66), eyeR, { iris, lid: tint(d, rgb(0x8a5a48), face > 0x808080 ? 0.35 : 0) }); nostril(head, ...X(14.6, 0.72), 0.009 * big, face > 0x808080 ? 0xc07a72 : 0x050404, 0.9); line(head, [X(15.3, 0.2), X(14.5, 0.22), X(13.6, 0.2)], 0.004, face > 0x808080 ? 0x9a625a : 0x050404);
      ear(head, { at: [...X(11.0, 0.70), 0.09 * big], dir: [-0.6, -0.1, 0.85], face: [0.8, -0.2, 0.4], len: earL, wide: 0.043 * big, low: 0.45, cup: 0.7, sharp: 0.8 }, d, tint(d, rgb(0xc48f84), 0.5));
      const [tx, ty] = X(1, 0.85); tail.put(tube([[tx + 0.03, ty, 0], [tx - 0.03, ty - 0.03, 0], [tx - 0.05, ty - 0.13, 0], [tx - 0.04, ty - 0.24, 0]], [0.04, 0.055, 0.05, 0.02], { m: 8, n: 9, bump: (u, a) => 1 + 0.15 * sin(u * 18) * cos(a * 3) }), w);
    } };
}
SPEC.sheep = () => sheep({ wool: 0xf3eddd, face: 0x2a2422 });
SPEC.lamb = () => sheep({ wool: 0xfdf9ef, face: 0xf1ddcb, iris: 0x2a1a10, amp: 0.026, f: 12, big: 1.25, legT: 1.2, earL: 0.23, eyeR: 0.034, shade: 0.28, n: 62, m: 28, legW: 0.72, lx: [0.27, -0.33], lz: 0.09, hoof: 0x5a4a42,
  st: swell(warp(SHEEP, (x, y, i) => [x * 0.76 - 0.05 * step(6, 10, i), y < 0.75 && i < 7 ? y + 0.17 : y - 0.13 * step(6, 10, i) + (i > 11 ? 0.10 * step(11, 15, i) : 0)].map((v, k) => (k === 0 && i > 11 ? v - 0.30 * (v - 0.70) * step(11, 13, i) : v)), (i) => (i < 7 ? 0.72 : 0.82)), 8, 1.25) });

/* ── pig ── */
const PIG = [[-0.86, 0.72, -0.85, 0.58, 0.06], [-0.825, 0.88, -0.825, 0.42, 0.18], [-0.70, 0.985, -0.71, 0.30, 0.25], [-0.45, 1.04, -0.45, 0.26, 0.285], [-0.10, 1.05, -0.10, 0.235, 0.3], [0.25, 1.02, 0.25, 0.245, 0.29], [0.50, 1.0, 0.50, 0.28, 0.265], [0.66, 0.99, 0.68, 0.34, 0.235], [0.80, 0.975, 0.80, 0.41, 0.21], [0.92, 0.91, 0.88, 0.43, 0.185], [1.02, 0.80, 0.96, 0.425, 0.15], [1.09, 0.71, 1.04, 0.425, 0.115], [1.155, 0.665, 1.12, 0.43, 0.094], [1.205, 0.655, 1.185, 0.435, 0.09], [1.222, 0.65, 1.208, 0.44, 0.086]];
function pig({ st = PIG, coat, big = 1, t = 1.15, earL = 0.2, eyeR = 0.026, up = 1, legW = 1, lx = [0.48, -0.60], lz = 0.145 }) {
  const c = rgb(coat), pk = tint(c, rgb(0xd97f78), 0.55), X = (i, k) => on(st, i, k), sx = st[13][0];
  return { st, cut: 7, n: 46, m: 24, coat: ([x, y], q) => tint(tint(c, pk, x > st[9][0] ? step(st[10][0], st[12][0], x) * 0.8 : 0), rgb(0xf6d9cc), step(0.2, 0.9, q[1]) * 0.35), marks: [hoofed(0.055, 0x6b4a40)], tailAt: [...X(1, 0.8), 0], rough: 0.72,
    legs: legsOf(HOOF, { t: t * 1.25, tw: t * 1.35, wide: 1.45 * legW, top: 1.25 * legW, up: 0.62 * up, set: { x: lx[0], z: lz } }, { t: t * 1.2, tw: t * 1.35, wide: 1.65 * legW, top: 1.3 * legW, up: 0.66 * up, set: { x: lx[1], z: lz } }),
    more({ head, tail, eye, line, ear, body }) {
      eye(head, ...X(10.1, 0.74), eyeR, { lid: tint(c, pk, 0.4) }); line(head, [X(13.2, 0.13), X(12, 0.16), X(10.9, 0.24), X(10.5, 0.34)], 0.005 * big, 0x8a4a44);
      const f = [st[14][0] * 0.5 + st[14][2] * 0.5, (st[14][1] + st[14][3]) / 2]; for (const s of [-1, 1]) head.put(ball([f[0] + 0.003, f[1] + 0.012 * big, s * 0.032 * big], [0.009, 0.032 * big, 0.018 * big], { m: 8, R: 6 }), rgb(0x6b3230));
      head.put(tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = (i / 8) * 2 * PI; return [f[0] - 0.012 + 0.006 * sin(a), f[1] + sin(a) * 0.098 * big, cos(a) * 0.083 * big]; }), [0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014, 0.014], { m: 6, n: 20 }), pk);
      ear(head, { at: [...X(8.6, 0.93), 0.115 * big], dir: [0.7, 0.5, 0.5], face: [0.5, -0.8, 0.3], len: earL * 1.15, wide: 0.10 * big, low: 0.36, cup: 0.45, sharp: 0.95, bend: -0.28 }, c, pk);
      const [tx, ty] = X(1, 0.8), P = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 3.4 * PI, r = 0.05 * min(1, i / 4); P.push([tx - 0.01 - i * 0.0085, ty + r * sin(a), r * cos(a) * 0.9]); } tail.put(tube(P, P.map((_, i) => 0.019 - i * 0.001), { m: 6, n: 26 }), pk);
      body; } };
}
SPEC.pig = () => pig({ coat: 0xeeb3a2 });
SPEC.piglet = () => pig({ coat: 0xf4bdb0, big: 1.16, t: 1.1, legW: 0.72, lx: [0.38, -0.47], lz: 0.12, earL: 0.23, eyeR: 0.032, up: 1.25, st: swell(warp(PIG, (x, y, i) => [x * 0.78, y < 0.7 && i < 7 ? y + 0.09 : y], (i) => (i < 8 ? 0.86 : 0.93)), 8, 1.2) });

/* ── dogs ── */
const DOG = [[-0.55, 0.86, -0.54, 0.74, 0.04], [-0.52, 0.95, -0.52, 0.62, 0.11], [-0.42, 0.985, -0.43, 0.545, 0.145], [-0.22, 0.98, -0.20, 0.545, 0.145], [0, 0.972, 0.02, 0.475, 0.165], [0.20, 0.985, 0.22, 0.42, 0.172], [0.36, 1.02, 0.40, 0.42, 0.152], [0.45, 1.085, 0.50, 0.52, 0.128], [0.52, 1.18, 0.555, 0.70, 0.108], [0.57, 1.285, 0.59, 0.86, 0.098], [0.615, 1.375, 0.625, 0.95, 0.1], [0.68, 1.445, 0.665, 0.99, 0.112], [0.77, 1.46, 0.735, 0.985, 0.118], [0.855, 1.42, 0.815, 0.975, 0.108], [0.905, 1.335, 0.885, 0.975, 0.086], [0.985, 1.285, 0.97, 0.98, 0.07], [1.07, 1.265, 1.055, 1.0, 0.062], [1.12, 1.24, 1.105, 1.025, 0.052], [1.135, 1.18, 1.125, 1.07, 0.026]];
/** Dogs, wolves, foxes: a coat with its pale underside, a muzzle, a wet black nose, ears up or hanging. */
function canine({ st = DOG, coat, belly, points, muz = belly, mask = null, saddle = null, ear, legT = 1, legW = 1, eyeR = 0.027, iris = 0x5a3412, tail, more, collar = null, n = 46, m = 20, feet = belly, sock = 0, blend = 0.12, up = 1, ruff = 0, line: smile = true, lx = [0.29, -0.385], marks = [], big = 1 }) {
  const c = rgb(coat), b = rgb(belly), mz = rgb(muz), pt = rgb(points ?? coat), sd = saddle == null ? null : rgb(saddle), X = (i, t) => on(st, i, t), [ex, ey] = X(13.55, 0.70), [sx, sy] = X(14, 0.35);
  const col = ([x, y, z], q) => { let k = c; const nz = noise(x * 14, y * 14, z * 14) - 0.5;
    if (sd) k = tint(k, sd, step(0.70, 0.92, y + nz * 0.12 - max(0, x - 0.3) * 0.62) * 0.9 * step(0.92, 0.72, x));
    k = tint(k, b, step(-0.15, -0.8, q[1] - (x > 0.3 && x < 0.75 ? max(0, q[0]) * 0.75 : 0) + nz * 0.25) * step(0.2, 0.42, y)); k = tint(k, pt, step(0.46, 0.22, y));
    if (x > st[11][0]) k = tint(k, mz, max(step(-0.02, 0.03, (sy - y) + (x - sx) * 0.55 + nz * 0.03) * step(st[12][0] - 0.03, st[13][0], x)));
    if (mask != null && x > st[12][0]) k = tint(k, rgb(mask), step(0.05, -0.02, hypot(x - ex, (y - ey) * 0.8) - 0.03)); return k; };
  const toe = (bag, F, g) => { const s = g.st[g.st.length - 1], x = g.x + (s[0] + s[2]) / 2; bag.put(paw(x + 0.022, 0.082 * legT, 0.058 * legT, 0.062 * legT, g.z), tint(rgb(feet), pt, 0.75)); };
  return { st, cut: 9, n, m, coat: col, marks, tailAt: [...X(1, 0.92), 0],
    legs: legsOf(PAW, { t: legT, tw: legT, wide: 1.05 * legW, top: legW, up, set: { x: lx[0], z: 0.083, foot: toe } }, { t: legT * 0.95, tw: legT, wide: 1.0 * legW, top: legW, up, set: { x: lx[1], z: 0.08, foot: toe } }),
    more(o) {
      const { head, body, eye, line, tail: tl } = o; eye(head, ex, ey, eyeR, { iris, lid: tint(col([ex, ey + 0.03, 0.1], [0, 1, 0]), rgb(0), 0.15), out: 0.3 });
      const e = st.length - 1, [a, d] = X(e - 0.4, 0.86); head.wet(ball([a - 0.002, d, 0], [0.030 * big, 0.028 * big, 0.036 * big], { m: 10, R: 7 }), rgb(0x14100f)); if (smile) line(head, [X(e - 0.35, 0.36), X(e - 1.4, 0.27), X(e - 2.6, 0.23), X(e - 3.3, 0.25)], 0.006, 0x1d1310);
      prick({ head, put: o.ear, X, c }, ear);
      if (collar != null) { const [cx, cy] = X(8.6, 1), [dx, dy] = X(8.6, 0), P = []; for (let i = 0; i <= 12; i++) { const t = (i / 12) * 2 * PI, s = st[8]; P.push([mix(dx, cx, 0.5 + 0.52 * cos(t)), mix(dy, cy, 0.5 + 0.52 * cos(t)), sin(t) * 0.109]); } body.wet(tube(P, P.map(() => 0.02), { m: 6, n: 24 }), rgb(collar)); body.wet(ball([dx + 0.012, dy - 0.02, 0], [0.01, 0.028, 0.026], { m: 8, R: 5 }), rgb(0xe0b84a)); }
      tail(tl, X(1, 0.92), c, b); more?.(o, X, c, b);
    } };
  function prick({ head, put, X: Y }, { kind, len, wide, c: ec = coat, tip = null, inner = 0x8a5f52 }) {
    if (kind === 'flop') { const [x, y] = Y(11.7, 0.90); put(head, { at: [x, y, 0.082 * big], dir: [-0.22, -1, 0.30], face: [-0.25, 0.25, -1], len, wide, low: 0.62, cup: 0.25, sharp: 0.55, root: 0.75, bend: 0.22 }, rgb(ec), tint(rgb(ec), rgb(inner), 0.5)); const g = ball([x + 0.002, y + 0.0, 0.082 * big], [wide * 0.75, 0.032, 0.026], { m: 8, R: 5 }); head.twin(g, rgb(ec)); }
    else { const [x, y] = Y(11.75, 0.90); put(head, { at: [x, y, 0.062 * big], dir: [-0.10, 1, 0.24], face: [0.5, 0, 0.87], len, wide, low: 0.33, cup: 0.6, sharp: 0.95, root: 0.9 }, rgb(ec), rgb(inner), tip == null ? null : rgb(tip)); }
  }
}
/** A tail through points from its root, plain or a brush, its end another colour. */
const brush = (bag, pts, rad, c, { tip = null, from = 0.75, under = null, m = 10, n = 16, rough = 0.06 } = {}) => { const [x, y] = pts[pts.length - 1], L = hypot(x - pts[0][0], y - pts[0][1]); bag.put(tube(pts, rad, { m, n, bump: (u, a) => 1 + rough * sin(a * 5 + u * 9) * sin(u * PI) }), (p) => (tip ? tint(c, tip, step(1 - from + 0.07, 1 - from - 0.07, hypot(p[0] - x, p[1] - y) / L)) : c)); };
SPEC.dog = () => canine({ coat: 0xc08a4c, belly: 0xf0dcb8, points: 0xcf9f62, muz: 0xe8cfa4, ear: { kind: 'flop', len: 0.29, wide: 0.088, c: 0x8a5628 }, collar: 0xc8302c,
  tail(t, [x, y], c, b) { t.put(tube([[x + 0.03, y - 0.03, 0], [x - 0.09, y + 0.03, 0], [x - 0.21, y + 0.14, 0], [x - 0.27, y + 0.30, 0], [x - 0.26, y + 0.40, 0]], [0.05, 0.043, 0.036, 0.026, 0.008], { m: 9, n: 14 }), c); } });
SPEC.puppy = () => canine({ coat: 0xe3bd84, belly: 0xf9eed8, points: 0xecd0a2, muz: 0xf9eed8, big: 1.35, eyeR: 0.040, iris: 0x2a170c, legT: 1.4, legW: 1.05, lx: [0.25, -0.32],
  st: swell(warp(DOG, (x, y, i) => [x * 0.86 - 0.02 * step(6, 10, i) - (i > 13 ? 0.22 * (x - 0.905) : 0), y - 0.11 * step(6, 10, i) - (y < 0.7 && i < 8 ? 0.05 : 0)], (i) => 1.12), 10, 1.36), ear: { kind: 'flop', len: 0.34, wide: 0.105, c: 0xb98548 }, collar: 0x2f6fb0,
  tail(t, [x, y], c) { t.put(tube([[x + 0.03, y - 0.03, 0], [x - 0.07, y + 0.04, 0], [x - 0.13, y + 0.15, 0], [x - 0.13, y + 0.25, 0]], [0.055, 0.045, 0.035, 0.008], { m: 9, n: 10 }), c); } });
SPEC.wolf = () => canine({ coat: 0x82817f, belly: 0xe2dfd8, points: 0xb5aea2, muz: 0xe6e2da, saddle: 0x3d3d40, iris: 0xd9a52e, eyeR: 0.022, legT: 1.02, lx: [0.29, -0.385], n: 50, m: 24,
  st: warp(DOG, (x, y, i) => [x + (i > 14 ? 0.35 * (x - 0.905) : 0) + (i > 9 ? 0.03 : 0), i > 7 ? y - 0.13 * step(7, 11, i) - (i > 14 ? 0.02 : 0) : y + (i > 4 && y > 0.8 ? 0.02 : 0)], (i) => [1, 1, 1, 1, 1.02, 1.08, 1.25, 1.42, 1.5, 1.42, 1.28, 1.12, 1.05, 1, 0.95, 0.9, 0.9, 0.9, 0.9][i]), ear: { kind: 'up', len: 0.17, wide: 0.062, c: 0x6b6a68, inner: 0x3a3230, tip: 0x2c2b2b },
  tail(t, [x, y], c, b) { brush(t, [[x + 0.03, y - 0.03, 0], [x - 0.07, y - 0.06, 0], [x - 0.15, y - 0.22, 0], [x - 0.18, y - 0.42, 0], [x - 0.15, y - 0.60, 0]], [0.05, 0.062, 0.085, 0.075, 0.012], c, { tip: rgb(0x2b2b2e), from: 0.72 }); } });
SPEC.fox = () => canine({ coat: 0xd2662a, belly: 0xfaf3e8, points: 0x2c1c16, muz: 0xfaf3e8, iris: 0xc98a24, eyeR: 0.024, legT: 0.86, legW: 0.92, lx: [0.29, -0.40], n: 50, m: 22,
  st: warp(DOG, (x, y, i) => [x + (i > 14 ? 0.22 * (x - 0.905) : 0), (i > 7 ? y - 0.13 * step(7, 11, i) : y) + (y < 0.7 && i < 7 ? 0.03 : 0) - (i > 13 && y > 1.1 ? 0.035 : 0)], (i) => [1, 1, 0.95, 0.92, 0.9, 0.9, 0.95, 1.05, 1.12, 1.15, 1.15, 1.12, 1.12, 1.08, 0.92, 0.78, 0.72, 0.72, 0.8][i]), ear: { kind: 'up', len: 0.215, wide: 0.078, c: 0xd2662a, inner: 0xf0dfcc, tip: 0x1f1512 },
  tail(t, [x, y], c, b) { brush(t, [[x + 0.03, y - 0.03, 0], [x - 0.10, y - 0.04, 0], [x - 0.28, y - 0.16, 0], [x - 0.48, y - 0.30, 0], [x - 0.66, y - 0.32, 0], [x - 0.78, y - 0.28, 0]], [0.04, 0.055, 0.105, 0.125, 0.085, 0.01], c, { tip: b, from: 0.72, n: 20, m: 12 }); } });

/* ── cats, great and small ── */
const CAT = [[-0.72, 0.82, -0.70, 0.66, 0.05], [-0.685, 0.93, -0.68, 0.50, 0.14], [-0.56, 1.0, -0.57, 0.42, 0.18], [-0.34, 0.995, -0.32, 0.43, 0.18], [-0.05, 0.965, -0.04, 0.40, 0.19], [0.22, 0.97, 0.24, 0.385, 0.185], [0.42, 1.0, 0.46, 0.41, 0.16], [0.53, 1.06, 0.585, 0.52, 0.14], [0.60, 1.15, 0.64, 0.67, 0.128], [0.66, 1.265, 0.685, 0.82, 0.135], [0.72, 1.355, 0.725, 0.88, 0.165], [0.79, 1.40, 0.775, 0.885, 0.193], [0.875, 1.40, 0.845, 0.885, 0.203], [0.955, 1.345, 0.92, 0.89, 0.188], [1.015, 1.25, 0.985, 0.90, 0.155], [1.06, 1.16, 1.045, 0.905, 0.118], [1.11, 1.115, 1.095, 0.92, 0.09], [1.14, 1.08, 1.13, 0.95, 0.064], [1.148, 1.035, 1.145, 0.99, 0.03]];
const BIGCAT = [[-0.76, 0.85, -0.75, 0.71, 0.06], [-0.725, 0.935, -0.725, 0.56, 0.14], [-0.60, 0.985, -0.61, 0.48, 0.18], [-0.36, 0.975, -0.34, 0.465, 0.18], [-0.05, 0.952, -0.04, 0.415, 0.195], [0.25, 0.97, 0.26, 0.385, 0.195], [0.45, 1.02, 0.48, 0.39, 0.175], [0.58, 1.05, 0.62, 0.48, 0.158], [0.69, 1.09, 0.71, 0.60, 0.145], [0.78, 1.14, 0.775, 0.68, 0.14], [0.86, 1.19, 0.83, 0.71, 0.152], [0.95, 1.185, 0.895, 0.70, 0.158], [1.03, 1.12, 0.975, 0.69, 0.14], [1.09, 1.045, 1.055, 0.69, 0.115], [1.16, 1.0, 1.125, 0.70, 0.1], [1.205, 0.96, 1.185, 0.725, 0.082], [1.222, 0.895, 1.208, 0.78, 0.042]];
function feline({ st = BIGCAT, coat, belly, marks = [], legMarks = marks, ear, eyeR = 0.024, iris = 0xd9a441, legT = 1.1, legW = 1.1, tail, more, n = 48, m = 22, up = 1, lx = [0.36, -0.55], lz = 0.10, noseC = 0xb06a5c, whisk = 0, big = 1, dabs = null, mouth = 0x3a2018, eyeAt = [12.55, 0.66], ring = null, points = null, legN = 18, legM = 11, muzR = 0.17, dense = null }) {
  const c = rgb(coat), b = rgb(belly), pt = points == null ? c : rgb(points), X = (i, t) => on(st, i, t), e = st.length - 1, [nx, ny] = X(e - 0.6, 0.30), [ex, ey] = X(...eyeAt);
  const col = ([x, y, z], q) => { const nz = noise(x * 11, y * 11, z * 11) - 0.5; let k = tint(c, b, step(-0.15, -0.75, q[1] - (x > 0.4 && x < st[9][0] ? max(0, q[0]) * 0.7 : 0) + nz * 0.2) * step(0.15, 0.4, y)); k = tint(k, pt, step(0.45, 0.2, y)); if (x > st[10][0]) { k = tint(k, b, step(muzR * big, muzR * 0.62 * big, hypot(x - nx, y - ny))); if (ring != null) k = tint(k, rgb(ring), step(0.055, 0.032, hypot(x - ex, y - ey))); } return k; };
  const toe = (bag, F, g) => { const s = g.st[g.st.length - 1], x = g.x + (s[0] + s[2]) / 2; bag.put(paw(x + 0.022, 0.092 * legT, 0.068 * legT, 0.066 * legT, g.z), tint(b, pt, 0.55)); if (dabs?.leg) dabs.leg(bag, F, g); };
  return { st, cut: 8, n, m, dense, coat: col, marks, tailAt: [...X(1, 0.92), 0],
    legs: legsOf(PAW, { t: legT, wide: 1.15 * legW, top: 1.05 * legW, up, set: { x: lx[0], z: lz, foot: toe, marks: legMarks, n: legN, m: legM } }, { t: legT * 0.95, tw: legT, wide: 1.1 * legW, top: 1.05 * legW, up, set: { x: lx[1], z: lz, foot: toe, marks: legMarks, n: legN, m: legM } }),
    more(o) {
      const { head, eye, line, tail: tl } = o; eye(head, ex, ey, eyeR, { iris, lid: tint(c, rgb(0x2a1810), ring != null ? 0.8 : 0.3), out: 0.22 });
      const [a, d] = X(e - 0.35, 0.90); head.wet(ball([a - 0.004, d, 0], [0.020 * big, 0.020 * big, 0.033 * big], { m: 9, R: 6 }), rgb(noseC)); line(head, [X(e - 0.15, 0.40), X(e - 0.9, 0.25), X(e - 1.8, 0.20), X(e - 2.4, 0.16)], 0.0065 * big, mouth);
      const [hx, hy] = X(...(ear.at || [11.1, 0.94])); ear.round ? o.round(head, [hx, hy + ear.round * 0.45, ear.z], ear.round, rgb(ear.c ?? coat), rgb(ear.inner ?? 0xcf9a88)) : o.ear(head, { at: [hx, hy, ear.z], dir: ear.dir || [-0.12, 1, 0.42], face: [0.74, 0.1, 0.67], len: ear.len, wide: ear.wide, low: ear.low ?? 0.5, cup: 0.7, sharp: ear.sharp ?? 0.55, root: 0.7 }, rgb(ear.c ?? coat), rgb(ear.inner ?? 0xcf9a88), ear.tip == null ? null : rgb(ear.tip));
      if (whisk) for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { const [x, y] = X(e - 1.6, 0.45), z = (o.side(x, y, 0.5)?.p[2] ?? 0.09) - 0.006; head.put(tube([[x, y + k * 0.018, s * z], [x + 0.03, y + k * 0.05 + 0.012, s * (z + whisk * 0.55)], [x - 0.0, y + k * 0.085, s * (z + whisk)]], [0.0045, 0.004, 0.0015], { m: 3, n: 4 }), rgb(0xfdfaf2)); }
      dabs?.body?.(o); tail(tl, X(1, 0.92), c, b, o); more?.(o, X, c, b);
    } };
}
/** A long tail in an S, its rings or its tuft given by `c`. */
const whip = (bag, [x, y], L, r, c, { marks = [], rise = 0.25, end = 0.5 } = {}) => bag.put(tube([[x + 0.03, y - 0.03, 0], [x - 0.12 * L, y - 0.05 * L, 0], [x - 0.36 * L, y - 0.38 * L, 0], [x - 0.60 * L, y - 0.48 * L, 0], [x - 0.84 * L, y - (0.48 - rise) * L, 0], [x - 0.92 * L, y - (0.48 - rise * 2) * L, 0]], [r * 1.2, r * 1.05, r, r * 0.95, r * 0.85, r * end], { m: 9, n: 26 }), c, marks);
const tabby = (p, thr = 0.35, per = 0.11) => ([x, y, z], q) => sin(((x + 0.05 * sin(y * 7) + 0.05 * noise(x * 6, y * 6, z > 0 ? 2 : 7)) / per) * 2 * PI) - thr - 1.1 * step(0.80, 0.5, y);
SPEC.cat = () => { const s = rgb(0x9a5420), f = ([x, y, z], q) => (x > 0.72 ? (y > 1.22 ? sin((z / 0.075) * 2 * PI + PI / 2) - 0.45 - (x > 0.93 ? 1 : 0) : (x < 0.9 && y > 1.0 ? sin(((y + x * 0.25) / 0.10) * 2 * PI) - 0.55 : -1)) : y < 0.48 ? sin((y / 0.12) * 2 * PI) - 0.35 - 3 * step(0.17, 0.10, y) : tabby(0, 0.3, 0.125)([x, y, z], q));
  return feline({ st: CAT, coat: 0xdc8e42, belly: 0xfaf0de, marks: [{ f, c: s }], eyeR: 0.042, iris: 0x7fae3e, ear: { len: 0.245, wide: 0.088, z: 0.112, at: [11.5, 0.84], sharp: 1, low: 0.28, dir: [-0.10, 1, 0.24], inner: 0xe0a596 }, noseC: 0xc9736a, whisk: 0.2, legT: 1.1, legW: 1.12, lx: [0.36, -0.53], lz: 0.098, eyeAt: [13.75, 0.68], muzR: 0.165, n: 56, m: 22, legM: 10,
    tail(t, [x, y], c) { t.put(tube([[x + 0.03, y - 0.04, 0], [x - 0.16, y + 0.0, 0], [x - 0.33, y + 0.14, 0], [x - 0.40, y + 0.38, 0], [x - 0.33, y + 0.60, 0], [x - 0.36, y + 0.74, 0]], [0.06, 0.054, 0.05, 0.048, 0.044, 0.02], { m: 9, n: 24 }), c, [{ f: ([px, py]) => sin(((py - 0.3 * px) / 0.13) * 2 * PI) - 0.25, c: s }]); } }); };
SPEC.kitten = () => { const s = rgb(0x5d5852), f = ([x, y, z], q) => (x > 0.62 ? (y > 1.18 ? sin((z / 0.085) * 2 * PI + PI / 2) - 0.45 - (x > 0.9 ? 1 : 0) : -1) : y < 0.48 ? sin((y / 0.13) * 2 * PI) - 0.4 - 3 * step(0.17, 0.10, y) : tabby(0, 0.3, 0.125)([x, y, z], q));
  return feline({ coat: 0xa49c93, belly: 0xfbf7ef, marks: [{ f, c: s }], big: 1.25, eyeR: 0.054, iris: 0x5b9fc4, ear: { len: 0.26, wide: 0.097, z: 0.122, at: [11.5, 0.84], sharp: 1, low: 0.28, dir: [-0.10, 1, 0.26], inner: 0xe6b3a6 }, noseC: 0xd98a80, whisk: 0.22, legT: 1.35, legW: 1.1, lx: [0.30, -0.42], lz: 0.09, eyeAt: [13.75, 0.64], muzR: 0.165, n: 52, m: 22, legM: 10,
    st: swell(warp(CAT, (x, y, i) => [x * 0.80 - 0.02 * step(6, 9, i) - (i > 13 ? 0.15 * (x - 0.97) : 0), y - 0.13 * step(6, 10, i)], 0.98), 9, 1.17),
    tail(t, [x, y], c) { t.put(tube([[x + 0.03, y - 0.05, 0], [x - 0.09, y + 0.05, 0], [x - 0.13, y + 0.22, 0], [x - 0.11, y + 0.40, 0], [x - 0.13, y + 0.50, 0]], [0.065, 0.055, 0.045, 0.036, 0.01], { m: 9, n: 18 }), c, [{ f: ([px, py]) => sin((py / 0.12) * 2 * PI) - 0.25, c: s }]); } }); };
SPEC.tiger = () => { const k = rgb(0x1a1210), wh = rgb(0xfaf3e6);
  const f = ([x, y, z], q) => { const wb = noise(x * 5, y * 4, z > 0 ? 2 : 9), wd = noise(x * 9, y * 3, z > 0 ? 5 : 1); if (x > 0.80) { const [ax, ay] = [x - 0.98, y - 0.88], r = hypot(ax, ay); return y > 1.06 && abs(z) < 0.10 ? sin(((x + abs(z) * 0.4) / 0.05) * 2 * PI) - 0.3 : r > 0.13 ? sin((r / 0.062) * 2 * PI) - 0.45 - 2 * step(1.02, 1.07, x) : -1; }
    if (y < 0.44) return sin(((y + 0.1 * wb) / 0.078) * 2 * PI) - 0.35 - 3 * step(0.16, 0.08, y); return sin(((x + 0.09 * wb + 0.06 * sin(y * 6)) / 0.098) * 2 * PI) - 0.25 - 0.9 * wd * step(0.95, 0.55, y) - (y > 0.60 && y < 0.72 ? 0.35 * wd : 0); };
  return feline({ coat: 0xe58428, belly: 0xfaf3e6, marks: [{ f, c: k }], ear: { round: 0.058, z: 0.10, c: 0x1d1513, inner: 0x9a7a66 }, ring: 0xfaf3e6, iris: 0xe0b23c, eyeR: 0.027, legT: 1.35, legW: 1.18, n: 84, m: 16, dense: [1, 9, 1.9], legN: 24, legM: 9, noseC: 0xd08a7c, whisk: 0.12, muzR: 0.2, points: 0xea9640,
    st: warp(BIGCAT, (x, y) => [x, y], (i) => (i > 7 ? 1.08 : 1.03)),
    tail(t, p, c) { whip(t, p, 0.95, 0.042, c, { marks: [{ f: ([x, y]) => sin(((x * 0.8 + y * 0.5) / 0.085) * 2 * PI) - 0.1, c: k }], end: 0.6 }); } }); };
SPEC.lion = () => feline({ coat: 0xd2a05a, belly: 0xf0dcb4, ear: { round: 0.05, z: 0.115, c: 0xb98545, inner: 0x7a5232, at: [11.45, 0.95] }, iris: 0xd9a02e, eyeR: 0.027, legT: 1.35, legW: 1.18, n: 34, m: 20, noseC: 0x4a2c24, legN: 14, legM: 10, legMarks: [], muzR: 0.19,
  st: warp(BIGCAT, (x, y, i) => [x + (i > 8 ? 0.03 * step(8, 11, i) : 0), y + 0.035 * step(6, 10, i)], (i) => (i > 7 ? 1.08 : 1)).map((s, i, a) => swell(a, 9, 1.1)[i]),
  tail(t, p, c) { whip(t, p, 0.95, 0.032, c, { end: 0.7 }); const x = p[0] - 0.92 * 0.95, y = p[1] + 0.02 * 0.95; for (let i = 0; i < 6; i++) { const a = i * 1.05; t.put(lock([[x + 0.02, y - 0.05, 0], [x - 0.01 + 0.018 * cos(a), y + 0.02, 0.022 * sin(a)], [x - 0.03 + 0.02 * cos(a), y + 0.08, 0.022 * sin(a)], [x - 0.05, y + 0.15, 0]], 0.03, { flat: 0.8, n: 3 }), rgb(0x4a2a17)); } },
  more({ head, body }, X) {
    // the mane: a full ruff under it, then locks in rings from the brow back to the shoulders, dark behind and below
    const R = seeded(21), dark = rgb(0x4e2a15), warm = rgb(0x9a5a26), gold = rgb(0xc07c36);
    for (const [bag, a, b] of [[body, 5.6, 8.3], [head, 7.9, 10.9]]) { const P = [], w = []; for (let i = 0; i <= 5; i++) { const s = mix(a, b, i / 5), [x, y] = X(s, 0.46), [x1, y1] = X(s, 1), [x0, y0] = X(s, 0); P.push([x, y, 0]); w.push(hypot(x1 - x0, y1 - y0) / 2 * 1.12 * (a < 6 && i === 0 ? 0.55 : 1)); } bag.put(tube(P, w, { m: 14, n: 8, flat: 0.72 }), tint(dark, warm, 0.35)); }
    const rows = [[10.9, 0.12, 20, 1.0], [10.2, 0.19, 19, 0.8], [9.4, 0.23, 17, 0.55], [8.3, 0.25, 15, 0.3], [7.2, 0.25, 13, 0.15], [6.2, 0.22, 9, 0.05]];
    for (const [s, len, N, g] of rows) for (let i = 0; i < N; i++) { const a = ((i + 0.5 * (s % 1 > 0.35 ? 1 : 0)) / N) * 2 * PI, i0 = floor(s), S0 = st4(X, s), c = cos(a), z = sin(a), px = mix(S0.x0, S0.x1, 0.5 + 0.5 * c), py = mix(S0.y0, S0.y1, 0.5 + 0.5 * c), pz = z * S0.w, out = [(S0.x1 - S0.x0) * c * 0.8 - 0.10, (S0.y1 - S0.y0) * c * 0.9 - 0.03, z * 0.5], o = unit(out), l = len * (0.85 + 0.3 * R()) * (c < -0.3 ? 1.15 : 1), t = [-0.55, -0.45, 0.1 * z], P = [[px, py, pz * 0.95]]; P.push(add(add(P[0], o, l * 0.34), t, l * 0.12), add(add(P[0], o, l * 0.46), t, l * 0.55), add(add(P[0], o, l * 0.42), t, l * 1.05));
      (s > 8 ? head : body).put(lock(P, 0.074, { flat: 0.38, up: o, n: 4, m: 4 }), tint(tint(dark, warm, clamp(g * 1.2 + 0.25 * c)), gold, clamp(g - 0.35 + 0.3 * R() * g))); }
  } });
const st4 = (X, s) => { const [x1, y1] = X(s, 1), [x0, y0] = X(s, 0); return { x0, y0, x1, y1, w: 0.16 }; };
SPEC.cheetah = () => { const k = rgb(0x1e1511);
  const spots = (bag, F, o, u0, u1, z, r, tw) => { const R = seeded(31); let row = 0; for (let u = u0; u < u1; u += z, row++) { const s = F.row(u), per = PI * (hypot(s[0] - s[2], s[1] - s[3]) / 2 + s[4]), N = max(3, round(per / (z * 1.12))); for (let i = 0; i < N; i++) { const a = ((i + (row % 2) * 0.5 + (R() - 0.5) * 0.45) / N) * 2 * PI, q = r * (0.75 + 0.5 * R()), p = F.at(clamp(u + (R() - 0.5) * z * 0.4, 0, F.L), a); if (p.n[1] < -0.5 || (tw && p.p[2] < tw - 0.03)) continue; bag.put(o.dab(F, clamp(u + (R() - 0.5) * z * 0.4, 0, F.L), a, q * 1.1, q, 5), k); } } };
  let ctx = null;
  return feline({ coat: 0xe3ad58, belly: 0xfbf2dd, iris: 0xc9862a, eyeR: 0.024, legT: 0.95, legW: 0.95, noseC: 0x1e1512, n: 40, m: 18, big: 0.85, legN: 15, legM: 9, ear: { round: 0.045, z: 0.075, c: 0xb88440, inner: 0x7d5a34 }, lx: [0.38, -0.55], lz: 0.082, muzR: 0.17,
    st: swell(warp(BIGCAT, (x, y, i) => [x, y < 0.8 && i < 8 ? y + [0, 0, 0.06, 0.085, 0.045, -0.01, 0, 0.03][i] : y + 0.10 * step(6, 10, i)], (i) => (i > 1 && i < 6 ? 0.80 : 0.84)), 9, 0.80),
    dabs: { body(o) { ctx = o; const B = o.B, r = B.T[8]; spots(o.body, B, o, B.T[1], r, 0.066, 0.0155, 0); spots(o.head, B, o, r + 0.02, B.T[10], 0.05, 0.010, 0); }, leg(bag, F, g) { const o = { dab: tools(F).dab }; spots(bag, F, o, F.T[g.k] + 0.02, F.L * 0.9, 0.06, 0.011, g.z); } },
    more(o, X) { const [ex, ey] = X(12.55, 0.60); o.line(o.head, [[ex + 0.028, ey - 0.012], X(13.7, 0.52), X(14.4, 0.32), X(14.3, 0.2)], 0.015, 0x1e1511); },
    tail(t, p, c) { whip(t, p, 1.0, 0.032, c, { marks: [{ f: ([x, y]) => { const d = p[0] - x; return d > 0.55 ? sin(((d + y * 0.3) / 0.115) * 2 * PI) : sin(((d) / 0.075) * 2 * PI) - 0.55; }, c: k }], end: 0.8, rise: 0.22 }); } }); };

/* ── bears ── */
const BEAR = [[-0.80, 0.74, -0.80, 0.58, 0.06], [-0.775, 0.87, -0.78, 0.46, 0.19], [-0.64, 0.965, -0.66, 0.36, 0.26], [-0.38, 0.975, -0.36, 0.33, 0.285], [-0.08, 0.96, -0.06, 0.315, 0.29], [0.20, 1.0, 0.22, 0.315, 0.275], [0.40, 1.055, 0.46, 0.35, 0.245], [0.56, 1.045, 0.62, 0.45, 0.205], [0.68, 1.045, 0.735, 0.56, 0.18], [0.78, 1.10, 0.805, 0.62, 0.185], [0.88, 1.135, 0.875, 0.635, 0.19], [0.97, 1.10, 0.945, 0.63, 0.168], [1.035, 0.995, 1.01, 0.62, 0.125], [1.11, 0.935, 1.085, 0.62, 0.1], [1.18, 0.905, 1.155, 0.64, 0.085], [1.21, 0.865, 1.195, 0.68, 0.06], [1.215, 0.80, 1.21, 0.735, 0.025]];
function bear({ st = BEAR, coat, muz, dark, earL = 0.10, earZ = 0.125, legT = 1.95, eyeR = 0.023, amp = 0.014 }) {
  const c = rgb(coat), mz = rgb(muz), d = rgb(dark), X = (i, t) => on(st, i, t), e = st.length - 1, [nx, ny] = X(e - 1, 0.4), col = ([x, y, z], q) => { const nz = noise(x * 16, y * 9, z * 16); let k = tint(c, d, clamp(step(0.45, 0.12, y) + 0.3 * step(0.2, -0.8, q[1]) + 0.35 * (nz - 0.4))); if (x > st[11][0]) k = tint(k, mz, step(0.20, 0.13, hypot(x - nx, y - ny))); return k; };
  const foot = (bag, F, g) => { const s = g.st[g.st.length - 1], x = g.x + (s[0] + s[2]) / 2; bag.put(paw(x + 0.045, 0.15, 0.098, 0.085, g.z, 5), tint(c, d, 0.8)); for (let i = -2; i <= 2; i++) bag.wet(tube([[x + 0.168 - abs(i) * 0.012, 0.035, g.z + i * 0.034], [x + 0.195 - abs(i) * 0.012, 0.03, g.z + i * 0.036], [x + 0.212 - abs(i) * 0.012, 0.008, g.z + i * 0.037]], [0.011, 0.009, 0.002], { m: 4, n: 3 }), rgb(0x2a221e)); };
  const L = legsOf(PAW, { t: legT, tw: legT * 0.95, wide: 1.5, top: 1.45, set: { x: 0.40, z: 0.145, foot } }, { t: legT * 0.92, tw: legT * 0.95, wide: 1.7, top: 1.4, set: { x: -0.54, z: 0.15, foot } });
  return { st, cut: 8, n: 48, m: 26, coat: col, rough: 0.95, bump: (p, q) => amp * (noise(p[0] * 13, p[1] * 7, p[2] * 13) - 0.5) * (p[0] > st[10][0] ? 0 : 1), legs: L, tailAt: [...X(1, 0.7), 0],
    more(o) {
      const { head, tail, eye, line } = o; eye(head, ...X(12.1, 0.66), eyeR, { lid: tint(c, rgb(0), 0.2), out: 0.35 }); const [a, b] = X(e - 0.35, 0.88); head.wet(ball([a, b, 0], [0.03, 0.03, 0.042], { m: 10, R: 7 }), rgb(0x100d0c)); line(head, [X(e - 0.2, 0.34), X(e - 1.1, 0.22), X(e - 2.2, 0.17), X(e - 2.9, 0.13)], 0.006, 0x1a1210);
      { const [x, y] = X(9.75, 0.93); o.round(head, [x, y + earL * 0.35, earZ], earL * 0.72, c, tint(c, rgb(0x1a100c), 0.4)); }
      tail.put(ball([...X(1, 0.7), 0].map((v, i) => v - (i === 0 ? 0.02 : 0)), [0.05, 0.07, 0.05], { m: 8, R: 6 }), c);
    } };
}
SPEC.bear = () => bear({ coat: 0x7a4a2a, muz: 0xb88a5a, dark: 0x3d2415 });
SPEC['polar bear'] = () => bear({ coat: 0xf6f0e0, muz: 0xf4ecd8, dark: 0xd9cdb2, earL: 0.075, earZ: 0.10, eyeR: 0.022, st: warp(BEAR, (x, y, i) => [x + 0.10 * step(5, 9, i) + (i > 11 ? 0.12 * (x - 0.97) : 0), y - 0.02 * step(5, 9, i) - (i < 8 && i > 4 && y > 0.8 ? 0.03 : 0)], (i) => (i > 6 ? 0.84 : 1)) });

/* ── the great beasts ── */
/** A pillar of a leg: x and half depth at each height, bent a little at the joint, nails at the foot. */
const pillar = (rows, k) => ({ k, st: rows.map(([y, xf, xb, w, z = 0]) => [xf, y, xb, y, w, 0, 0.94, z]) });
const nails = (bag, x, z, r, w, c, N = 4, h = 0.035, y = 0.024) => { for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N - 0.5) * 2.3; const g = ball([x + cos(a) * r, y, z + sin(a) * w * 1.08], [h * 0.5, h, h * 0.8], { rot: [0, -a, 0], m: 7, R: 5 }); for (const p of g.p) p[1] = max(0, p[1]); bag.put(g, c); } };
/** A thin flap, as an elephant's ear: an outline from its hinge, its depth given at each point. */
function flap(edge, z, th = 0.012, rings = 4) {
  const N = edge.length, c = edge.reduce((a, [x, y]) => [a[0] + x / N, a[1] + y / N], [0, 0]), sp = [...edge, edge[0]], P = (r, j) => { const [x, y] = sp[j]; return [mix(c[0], x, r), mix(c[1], y, r)]; }, out = { p: [], q: [], t: [] };
  for (const s of [1, -1]) { const b = out.p.length, at = (x, y, r) => [x, y, z(x, y) + s * th * (1 - r ** 4)]; for (let r = 0; r <= rings; r++) for (let j = 0; j < N; j++) { const [x, y] = P(r / rings, j), e = 0.01, n = unit([-(z(x + e, y) - z(x - e, y)) / (2 * e), -(z(x, y + e) - z(x, y - e)) / (2 * e), 1]); out.p.push(at(x, y, r / rings)); out.q.push(n.map((v) => v * s)); if (r) { const A = b + (r - 1) * N + j, B = b + (r - 1) * N + (j + 1) % N; out.t.push(A, B, A + N, B, B + N, A + N); } } } return out;
}
const smoothEdge = (pts, n) => { const N = pts.length, out = []; for (let i = 0; i < n; i++) { const u = (i / n) * N, k = floor(u), f = u - k, P = (j) => pts[(j + N) % N], [a, b, c, d] = [P(k - 1), P(k), P(k + 1), P(k + 2)]; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3))); } return out; };
const ELEPHANT = [[-0.60, 0.64, -0.585, 0.50, 0.06], [-0.60, 0.79, -0.595, 0.42, 0.16], [-0.54, 0.92, -0.545, 0.36, 0.23], [-0.38, 1.0, -0.38, 0.33, 0.275], [-0.14, 0.985, -0.12, 0.30, 0.295], [0.10, 0.965, 0.12, 0.30, 0.285], [0.30, 1.0, 0.32, 0.33, 0.25], [0.42, 1.025, 0.46, 0.42, 0.205], [0.52, 1.07, 0.54, 0.55, 0.18], [0.60, 1.135, 0.60, 0.61, 0.18], [0.69, 1.165, 0.66, 0.61, 0.18], [0.78, 1.12, 0.72, 0.60, 0.165], [0.855, 1.0, 0.765, 0.59, 0.135], [0.895, 0.87, 0.79, 0.575, 0.105], [0.915, 0.74, 0.805, 0.55, 0.08], [0.918, 0.62, 0.815, 0.50, 0.063], [0.912, 0.48, 0.822, 0.40, 0.052], [0.905, 0.34, 0.825, 0.29, 0.043], [0.90, 0.215, 0.833, 0.175, 0.036], [0.912, 0.13, 0.868, 0.075, 0.031], [0.955, 0.088, 0.945, 0.028, 0.028], [1.005, 0.105, 1.018, 0.055, 0.024]];
function elephant({ st = ELEPHANT, tusk = 1, big = 1, coat = 0x8b8a8c, ear = 1, eyeR = 0.017 }) {
  const c = rgb(coat), d = rgb(0x5d5b5e), X = (i, t) => on(st, i, t), dust = rgb(0xa89a88);
  const col = ([x, y, z], q) => { const n = noise(x * 9, y * 9, z * 9); let k = tint(c, d, 0.5 * step(0.4, 0.8, n) * 0.6 + 0.25 * step(0, -0.9, q[1])); k = tint(k, dust, 0.35 * step(0.35, 0.05, y) * (x < 0.6 ? 1 : 0)); return k; };
  const wrinkle = (p) => { const [x, y] = p; return x > st[13][0] - 0.02 && y < st[13][1] ? 0.0045 * sin(y * 150 + (x - 0.86) * 60) : 0.004 * (noise(x * 24, y * 14, p[2] * 24) - 0.5); };
  const F = pillar([[0.80, 0.09, -0.10, 0.04], [0.72, 0.15, -0.17, 0.09], [0.55, 0.145, -0.16, 0.115], [0.42, 0.115, -0.125, 0.105], [0.32, 0.10, -0.10, 0.09], [0.26, 0.098, -0.092, 0.085], [0.16, 0.085, -0.09, 0.078], [0.07, 0.092, -0.095, 0.083], [0.02, 0.108, -0.102, 0.093], [0, 0.104, -0.10, 0.09]], 5);
  const B = pillar([[0.82, 0.08, -0.12, 0.04], [0.74, 0.17, -0.17, 0.10], [0.56, 0.18, -0.165, 0.125], [0.42, 0.135, -0.135, 0.108], [0.33, 0.105, -0.12, 0.09], [0.26, 0.088, -0.118, 0.082], [0.16, 0.07, -0.108, 0.075], [0.07, 0.078, -0.108, 0.08], [0.02, 0.098, -0.112, 0.09], [0, 0.094, -0.11, 0.087]], 5);
  return { st, cut: 8, n: 72, m: 22, coat: col, bump: wrinkle, tailAt: [...X(1, 0.93), 0], rough: 0.95,
    legs: [{ front: true, ...F, x: 0.325, z: 0.135, m: 14, n: 16, foot: (b, L, g) => nails(b, g.x + 0.012, g.z, 0.092, 0.075, rgb(0xcfc3b0)) }, { front: false, ...B, x: -0.40, z: 0.135, m: 14, n: 16, foot: (b, L, g) => nails(b, g.x + 0.0, g.z, 0.09, 0.07, rgb(0xcfc3b0)) }],
    more({ head, tail, eye, line }) {
      eye(head, ...X(11.7, 0.62), eyeR, { iris: 0x4a2f18, lid: d }); const [jx, jy] = X(12.6, 0.02); head.put(ball([jx - 0.045, jy + 0.005, 0], [0.105, 0.055, 0.07], { rot: [0, 0, -0.35], m: 12, R: 8 }), c);
      if (tusk) { const [tx, ty] = X(13.1, 0.12); head.twin(tube([[tx - 0.05, ty + 0.055, 0.075], [tx + 0.05, ty - 0.03, 0.105], [tx + 0.12 * tusk, ty - 0.095, 0.125], [tx + 0.20 * tusk, ty - 0.11, 0.115], [tx + 0.265 * tusk, ty - 0.075, 0.10]], [0.03, 0.028, 0.024, 0.017, 0.004], { m: 9, n: 12 }), rgb(0xf2e8d0), [], 'gloss'); }
      const [ex, ey] = X(10.2, 0.72), E = [[0.035, 0.02], [0.0, 0.10], [-0.09, 0.155], [-0.205, 0.15], [-0.29, 0.07], [-0.30, -0.05], [-0.255, -0.18], [-0.17, -0.30], [-0.085, -0.335], [-0.045, -0.24], [0.005, -0.13]].map(([x, y]) => [ex + x * ear, ey + y * ear]), hz = B0(st, 10.2) * 0.95;
      const zf = (x, y) => { const s = clamp((ex - x) / (0.3 * ear), -0.2, 1.2); return hz + 0.10 * ear * sin(clamp(s, 0, 1) * 1.9) + 0.022 * sin((y - ey) * 17 + s * 2.4) * s; };
      head.twin(flap(smoothEdge(E, 26), zf, 0.012), ([x, y, z], q) => tint(c, tint(rgb(0xb79a90), c, 0.55), step(0.2, 0.6, -q[2]) * step(0.0, 0.10, ex - x)));
      const [tx, ty] = X(1, 0.93); tail.put(tube([[tx + 0.03, ty, 0], [tx - 0.035, ty - 0.06, 0], [tx - 0.055, ty - 0.24, 0], [tx - 0.05, ty - 0.42, 0]], [0.03, 0.022, 0.015, 0.011], { n: 9 }), c); for (let i = 0; i < 4; i++) { const a = i * 1.57; tail.put(lock([[tx - 0.05, ty - 0.40, 0], [tx - 0.05 + 0.012 * cos(a), ty - 0.45, 0.014 * sin(a)], [tx - 0.05 + 0.014 * cos(a), ty - 0.5, 0.016 * sin(a)], [tx - 0.052, ty - 0.55, 0]], 0.015, { flat: 0.6, n: 3 }), rgb(0x2a2626)); }
    } };
}
const B0 = (st, i) => mix(st[floor(i)][4], st[floor(i) + 1][4], i % 1);
SPEC.elephant = () => elephant({});
SPEC['baby elephant'] = () => elephant({ tusk: 0, ear: 0.96, coat: 0x9a9698, eyeR: 0.024, st: swell(warp(ELEPHANT, (x, y, i) => [x * 0.86 + (i > 9 ? 0.0 : 0), y], (i) => 0.98), 8, 1.06).map((s, i) => { if (i < 14) return s; const lift = 0.0; return s.map((v, k) => (k === 1 || k === 3 ? max(v + lift, k === 1 ? 0.06 : 0.012) : v)); }) });

const GIRAFFE = [[-0.42, 0.73, -0.42, 0.63, 0.03], [-0.405, 0.81, -0.415, 0.55, 0.085], [-0.33, 0.865, -0.34, 0.50, 0.12], [-0.20, 0.89, -0.19, 0.485, 0.135], [-0.04, 0.92, -0.02, 0.47, 0.145], [0.12, 0.97, 0.13, 0.465, 0.14], [0.22, 1.02, 0.27, 0.49, 0.118], [0.295, 1.075, 0.365, 0.58, 0.095], [0.36, 1.16, 0.43, 0.73, 0.074], [0.44, 1.29, 0.495, 0.90, 0.06], [0.52, 1.42, 0.56, 1.08, 0.05], [0.595, 1.535, 0.62, 1.24, 0.044], [0.655, 1.605, 0.665, 1.35, 0.041], [0.705, 1.63, 0.695, 1.40, 0.047], [0.765, 1.61, 0.735, 1.415, 0.052], [0.825, 1.555, 0.79, 1.395, 0.045], [0.88, 1.50, 0.845, 1.36, 0.035], [0.93, 1.46, 0.895, 1.325, 0.036], [0.957, 1.42, 0.925, 1.31, 0.032], [0.96, 1.365, 0.945, 1.315, 0.015]].map((s, i) => { const k = step(6, 12, i), f = (x, y) => [x - 0.13 * k, y + 0.045 * k]; return [...f(s[0], s[1]), ...f(s[2], s[3]), s[4]]; });
SPEC.giraffe = () => {
  const cream = rgb(0xf4e2bb), pale = rgb(0xf7ecd4), X = (i, t) => on(GIRAFFE, i, t), R = seeded(17), hues = [0xa5601f, 0x99561c, 0xb06a28, 0x8f4e1a].map(rgb);
  // the net: patches with five or six blunt corners, in rows like bricks, smaller up the neck
  const patches = (bag, F, dab, u0, u1, size, test) => { let row = 0; for (let u = u0; u < u1; row++) { const z = size(u), s = F.row(u), per = PI * (hypot(s[0] - s[2], s[1] - s[3]) / 2 + s[4]), N = max(3, round(per / (z * 1.02))), ph = R(); for (let i = 0; i < N; i++) { const a = ((i + (row % 2) * 0.5 + (R() - 0.5) * 0.16) / N) * 2 * PI, h = F.at(u, a); if (test && !test(h)) continue; const w = [0, 1, 2, 3, 4, 5].map(() => 0.88 + 0.22 * R()), k = (t) => { const q = ((t / (2 * PI)) * 6 + ph) % 6, j = floor(q); return mix(w[j], w[(j + 1) % 6], q - j) * (0.93 + 0.12 * abs(cos((q - j) * PI))); }; bag.put(dab(F, u, a, z * 0.485, (per / N) * 0.445, 11, 0.0035, k), hues[floor(R() * 4)]); } u += z * 0.985; } };
  return { st: GIRAFFE, cut: 11, n: 40, m: 16, coat: ([x, y], q) => tint(x > 0.73 ? tint(cream, rgb(0xcdb28c), step(0.73, 0.82, x) * 0.6) : cream, pale, step(0, -0.8, q[1])), marks: [hoofed(0.05, 0x3a2c22)], tailAt: [...X(1, 0.92), 0],
    legs: legsOf(HOOF, { t: 0.82, tw: 0.8, wide: 0.95, set: { x: 0.215, z: 0.068, n: 16, m: 9, thigh: (bag, F) => patches(bag, F, tools(F).dab, F.T[1] + 0.03, F.T[5], (u) => mix(0.10, 0.06, clamp(u / F.T[5])), (h) => h.p[2] > 0.068) } }, { t: 0.82, tw: 0.8, wide: 0.98, up: 0.94, set: { x: -0.285, z: 0.07, n: 16, m: 9, thigh: (bag, F) => patches(bag, F, tools(F).dab, F.T[1] + 0.03, F.T[5], (u) => mix(0.10, 0.06, clamp(u / F.T[5])), (h) => h.p[2] > 0.07) } }),
    more({ B, body, head, tail, eye, nostril, line, ear, dab }) {
      const c1 = B.T[11], sz = (u) => mix(0.115, 0.062, clamp((u - B.T[5]) / (B.T[11] - B.T[5]))); patches(body, B, dab, B.T[1] + 0.02, c1 - 0.02, sz, (h) => h.n[1] > -0.8); patches(head, B, dab, c1 + 0.03, B.T[13], () => 0.05);
      eye(head, ...X(14.55, 0.70), 0.019, { lid: rgb(0xc99a5c) }); nostril(head, ...X(17.8, 0.72), 0.008, 0x3a281c, 1); line(head, [X(18.8, 0.2), X(17.6, 0.18), X(16.4, 0.18)], 0.0035, 0x4a3324);
      ear(head, { at: [...X(13.1, 0.78), 0.036], dir: [-0.75, 0.32, 0.72], face: [0.7, 0, 0.75], len: 0.115, wide: 0.03, low: 0.42, cup: 0.8, sharp: 0.85 }, cream, rgb(0xe7cfa8));
      const [hx, hy] = X(13.3, 0.95); head.twin(tube([[hx, hy - 0.01, 0.022], [hx - 0.012, hy + 0.045, 0.027], [hx - 0.018, hy + 0.085, 0.03]], [0.013, 0.011, 0.012], { n: 5 }), rgb(0xb98a50)).twin(ball([hx - 0.02, hy + 0.095, 0.031], [0.018, 0.018, 0.018], { m: 8, R: 6 }), rgb(0x241a15));
      const cr = spline([7, 8.5, 10, 11, 12, 13].map((i) => [...X(i, 1), 0])); for (const [g, a, b] of [[body, 0, 0.62], [head, 0.6, 1.0]]) g.put(tube([0, 1, 2, 3, 4].map((i) => add(cr(mix(a, b, i / 4)), [-0.008, 0.006, 0])), [a ? 0.026 : 0.008, 0.026, 0.026, 0.026, a ? 0.012 : 0.026], { m: 6, n: 10, flat: 0.42 }), rgb(0x8f4e1f));
      const [tx, ty] = X(1, 0.92); tail.put(tube([[tx + 0.02, ty, 0], [tx - 0.03, ty - 0.04, 0], [tx - 0.04, ty - 0.18, 0], [tx - 0.035, ty - 0.30, 0]], [0.018, 0.014, 0.010, 0.008], { n: 8, m: 6 }), cream); for (let i = 0; i < 4; i++) { const a = i * 1.57, x = tx - 0.036; tail.put(lock([[x, ty - 0.28, 0], [x + 0.014 * cos(a), ty - 0.35, 0.014 * sin(a)], [x + 0.014 * cos(a), ty - 0.42, 0.016 * sin(a)], [x, ty - 0.48, 0]], 0.017, { flat: 0.7 }), rgb(0x1f1713)); }
    } };
};
const RHINO = [[-0.95, 0.73, -0.94, 0.56, 0.07], [-0.93, 0.88, -0.93, 0.44, 0.19], [-0.82, 0.97, -0.84, 0.34, 0.27], [-0.58, 0.985, -0.58, 0.28, 0.315], [-0.25, 0.935, -0.23, 0.25, 0.335], [0.08, 0.93, 0.10, 0.25, 0.325], [0.34, 1.0, 0.36, 0.28, 0.285], [0.52, 1.035, 0.56, 0.35, 0.245], [0.66, 0.98, 0.68, 0.43, 0.205], [0.78, 0.92, 0.78, 0.45, 0.185], [0.88, 0.895, 0.87, 0.41, 0.175], [0.97, 0.83, 0.95, 0.345, 0.155], [1.06, 0.715, 1.03, 0.295, 0.13], [1.15, 0.625, 1.11, 0.255, 0.112], [1.225, 0.575, 1.18, 0.24, 0.108], [1.28, 0.50, 1.24, 0.248, 0.098], [1.29, 0.40, 1.268, 0.29, 0.05]];
const stout = (t, y1 = 0.5) => [pillar([[y1 + 0.22, 0.08, -0.10, 0.05], [y1 + 0.13, 0.17 * t, -0.17 * t, 0.11 * t], [y1, 0.165 * t, -0.17 * t, 0.13 * t], [0.33, 0.12 * t, -0.125 * t, 0.115 * t], [0.23, 0.105 * t, -0.10 * t, 0.095 * t], [0.12, 0.09 * t, -0.092 * t, 0.085 * t], [0.05, 0.105 * t, -0.098 * t, 0.095 * t], [0.015, 0.115 * t, -0.10 * t, 0.10 * t], [0, 0.11 * t, -0.098 * t, 0.096 * t]], 4), pillar([[y1 + 0.26, 0.10, -0.12, 0.05], [y1 + 0.16, 0.21 * t, -0.20 * t, 0.12 * t], [y1, 0.20 * t, -0.19 * t, 0.14 * t], [0.33, 0.11 * t, -0.145 * t, 0.115 * t], [0.24, 0.07 * t, -0.135 * t, 0.095 * t], [0.12, 0.06 * t, -0.115 * t, 0.085 * t], [0.05, 0.08 * t, -0.115 * t, 0.095 * t], [0.015, 0.095 * t, -0.115 * t, 0.10 * t], [0, 0.09 * t, -0.112 * t, 0.096 * t]], 4)];
SPEC.rhino = () => {
  const c = rgb(0x86837f), d = rgb(0x4f4c4a), X = (i, t) => on(RHINO, i, t), [F, H] = stout(1.05, 0.46), groove = (x, x0, w) => step(w, 0, abs(x - x0));
  const fold = ([x, y]) => max(groove(x + 0.10 * (y - 0.6), 0.555, 0.028) * step(1.03, 0.9, y), 0.8 * groove(x - 0.12 * (y - 0.6), 0.20, 0.022) * step(0.95, 0.8, y), 0.8 * groove(x + 0.12 * (y - 0.6), -0.50, 0.022) * step(0.95, 0.8, y), 0.6 * groove(x, 0.72, 0.02));
  return { st: RHINO, cut: 8, n: 74, m: 24, rough: 0.94, bump: (p) => -0.022 * fold(p) + 0.006 * (noise(p[0] * 16, p[1] * 16, p[2] * 16) - 0.5), coat: (p, q) => tint(c, d, clamp(0.55 * fold(p) + 0.3 * step(0, -0.9, q[1]) + 0.35 * (noise(p[0] * 7, p[1] * 7, p[2] * 7) - 0.4))), tailAt: [...X(1, 0.9), 0],
    legs: [{ front: true, ...F, x: 0.42, z: 0.155, m: 12, n: 14, foot: (b, L, g) => nails(b, g.x + 0.01, g.z, 0.10, 0.082, rgb(0x3a3633), 3, 0.045) }, { front: false, ...H, x: -0.63, z: 0.16, m: 12, n: 14, foot: (b, L, g) => nails(b, g.x - 0.01, g.z, 0.09, 0.08, rgb(0x3a3633), 3, 0.045) }],
    more({ head, tail, eye, nostril, line, ear }) {
      eye(head, ...X(11.9, 0.62), 0.019, { lid: d }); nostril(head, ...X(14.6, 0.52), 0.019, 0x2a2624, 0.5); line(head, [X(15.6, 0.22), X(14.5, 0.22), X(13.4, 0.24)], 0.006, 0x35302e);
      const horn = (i, L, r, back) => { const [x, y] = X(i, 0.97), P = [[x - 0.02, y - 0.05, 0], [x + 0.03, y + L * 0.22, 0], [x + 0.045 - back * 0.4, y + L * 0.62, 0], [x + 0.02 - back, y + L, 0]]; head.put(tube(P, [r, r * 0.86, r * 0.5, r * 0.08], { m: 11, n: 12 }), (p) => tint(rgb(0x6a625a), rgb(0x2f2a27), step(0, L, p[1] - y)), [], 'gloss'); };
      horn(14.35, 0.44, 0.085, 0.10); horn(12.75, 0.19, 0.07, 0.05);
      ear(head, { at: [...X(9.75, 0.93), 0.085], dir: [-0.05, 1, 0.40], face: [0.7, 0, 0.7], len: 0.16, wide: 0.058, low: 0.42, cup: 1.0, sharp: 0.7 }, c, rgb(0x5c5350), d);
      const [tx, ty] = X(1, 0.9); tail.put(tube([[tx + 0.03, ty, 0], [tx - 0.035, ty - 0.05, 0], [tx - 0.05, ty - 0.22, 0], [tx - 0.045, ty - 0.36, 0]], [0.028, 0.022, 0.015, 0.018], { n: 9 }), (p) => tint(d, c, step(ty - 0.34, ty - 0.24, p[1])));
    } };
};
const HIPPO = [[-1.05, 0.71, -1.04, 0.54, 0.08], [-1.02, 0.89, -1.02, 0.38, 0.22], [-0.90, 1.0, -0.92, 0.26, 0.33], [-0.60, 1.05, -0.60, 0.18, 0.395], [-0.20, 1.04, -0.20, 0.15, 0.41], [0.20, 1.02, 0.20, 0.17, 0.39], [0.48, 1.0, 0.50, 0.22, 0.335], [0.66, 0.995, 0.68, 0.30, 0.28], [0.80, 1.0, 0.80, 0.36, 0.25], [0.92, 0.985, 0.91, 0.37, 0.235], [1.03, 0.915, 1.0, 0.34, 0.205], [1.14, 0.81, 1.10, 0.29, 0.185], [1.26, 0.755, 1.22, 0.24, 0.205], [1.38, 0.745, 1.35, 0.22, 0.225], [1.47, 0.695, 1.45, 0.24, 0.21], [1.512, 0.59, 1.50, 0.32, 0.14]];
SPEC.hippo = () => {
  const c = rgb(0x81707a), d = rgb(0x55464f), pk = rgb(0xd09a92), X = (i, t) => on(HIPPO, i, t), [F, H] = stout(1.12, 0.36);
  return { st: HIPPO, cut: 7, n: 48, m: 26, rough: 0.6, bump: (p) => 0.006 * (noise(p[0] * 9, p[1] * 9, p[2] * 9) - 0.5), coat: ([x, y, z], q) => tint(tint(c, d, 0.5 * step(0.2, 0.95, q[1])), pk, clamp(0.75 * step(0.05, -0.8, q[1]) + (x > 0.95 ? step(0.52, 0.34, y - (x - 1.2) * 0.25) * 0.8 : 0))), tailAt: [...X(1, 0.85), 0],
    legs: [{ front: true, ...F, x: 0.44, z: 0.20, m: 12, n: 13, foot: (b, L, g) => nails(b, g.x + 0.015, g.z, 0.108, 0.09, rgb(0x3f3438), 4, 0.04) }, { front: false, ...H, x: -0.68, z: 0.205, m: 12, n: 13, foot: (b, L, g) => nails(b, g.x - 0.01, g.z, 0.098, 0.09, rgb(0x3f3438), 4, 0.04) }],
    more({ head, tail, eye, line, round, side }) {
      { const [x, y] = X(10.05, 0.90); head.twin(ball([x, y - 0.005, 0.115], [0.062, 0.06, 0.055], { m: 10, R: 7 }), tint(c, d, 0.3)); for (const s of [1]) { const a = [x + 0.012, y + 0.008, 0.143]; head.twin(ball(a, 0.032, { m: 9, R: 7 }), rgb(0x1a100c), [], 'gloss').twin(ball(add(a, [0.012, 0.016, 0.024]), 0.007, { m: 5, R: 4 }), rgb(0xffffff), [], 'gloss'); } }
      { const [x, y] = X(13.35, 0.97); head.twin(ball([x, y, 0.105], [0.06, 0.04, 0.05], { m: 10, R: 6 }), tint(c, d, 0.35)).twin(ball([x + 0.03, y + 0.022, 0.115], [0.026, 0.017, 0.015], { rot: [0, 0.5, -0.5], m: 7, R: 5 }), rgb(0x1e1416)); }
      line(head, [X(14.75, 0.42), X(13.8, 0.34), X(12.6, 0.36), X(11.6, 0.46), X(11.1, 0.42)], 0.011, 0x4a3236);
      { const [x, y] = X(8.7, 0.96); round(head, [x, y + 0.035, 0.15], 0.058, tint(c, d, 0.25), pk); }
      const [tx, ty] = X(1, 0.85); tail.put(tube([[tx + 0.03, ty, 0], [tx - 0.04, ty - 0.05, 0], [tx - 0.05, ty - 0.18, 0]], [0.045, 0.034, 0.014], { n: 6 }), c);
    } };
};
const CAMEL = [[-0.50, 0.81, -0.50, 0.70, 0.03], [-0.485, 0.885, -0.50, 0.62, 0.09], [-0.40, 0.965, -0.42, 0.57, 0.13], [-0.27, 1.05, -0.28, 0.55, 0.15], [-0.15, 1.195, -0.14, 0.525, 0.165], [-0.03, 1.27, 0, 0.495, 0.17], [0.085, 1.19, 0.12, 0.475, 0.168], [0.20, 1.045, 0.23, 0.465, 0.152], [0.31, 0.985, 0.36, 0.50, 0.118], [0.42, 0.945, 0.47, 0.61, 0.088], [0.53, 0.94, 0.57, 0.71, 0.07], [0.62, 0.99, 0.665, 0.79, 0.061], [0.68, 1.09, 0.745, 0.92, 0.055], [0.71, 1.21, 0.785, 1.07, 0.052], [0.73, 1.33, 0.80, 1.19, 0.052], [0.77, 1.405, 0.825, 1.235, 0.058], [0.83, 1.42, 0.862, 1.24, 0.06], [0.90, 1.375, 0.915, 1.215, 0.05], [0.97, 1.33, 0.97, 1.18, 0.042], [1.03, 1.30, 1.015, 1.15, 0.043], [1.067, 1.25, 1.045, 1.14, 0.037], [1.07, 1.19, 1.06, 1.15, 0.016]];
SPEC.camel = () => {
  const c = rgb(0xcb9c62), d = rgb(0x8a5f33), pale = rgb(0xe3c08c), X = (i, t) => on(CAMEL, i, t), R = seeded(4);
  const pad = (bag, F, g) => { const s = g.st[g.st.length - 1], x = g.x + (s[0] + s[2]) / 2; bag.put(paw(x + 0.02, 0.078, 0.055, 0.05, g.z, 2), tint(c, d, 0.45)); };
  return { st: CAMEL, cut: 11, n: 60, m: 22, rough: 0.96, coat: ([x, y, z], q) => tint(tint(c, d, 0.75 * step(1.12, 1.25, y) * (x < 0.3 ? 1 : 0) + 0.3 * (noise(x * 12, y * 9, z * 12) - 0.4)), pale, 0.7 * step(0.1, -0.8, q[1]) + (x > 0.9 ? 0.4 : 0)), bump: ([x, y, z]) => (y > 1.0 && x < 0.3 ? 0.014 * (noise(x * 26, y * 14, z * 26) - 0.4) : 0), tailAt: [...X(1, 0.9), 0],
    legs: legsOf(HOOF, { t: 0.98, tw: 1.0, wide: 0.95, set: { x: 0.265, z: 0.075, foot: pad } }, { t: 0.95, tw: 1.0, wide: 1.0, top: 0.92, set: { x: -0.345, z: 0.078, foot: pad } }),
    more({ body, head, tail, eye, nostril, line, ear }) {
      eye(head, ...X(16.75, 0.66), 0.021, { lid: d }); nostril(head, ...X(19.6, 0.70), 0.010, 0x2a1a12, 0.7, 1.9); line(head, [X(20.7, 0.30), X(19.6, 0.26), X(18.4, 0.26), X(17.6, 0.22)], 0.0045, 0x4a2f1c);
      ear(head, { at: [...X(15.1, 0.88), 0.045], dir: [-0.5, 0.75, 0.45], face: [0.7, 0.2, 0.7], len: 0.075, wide: 0.026, low: 0.5, cup: 0.9, sharp: 0.6 }, c, d);
      for (let i = 0; i < 22; i++) { const [x, y] = X(8.4 + (i / 21) * 5.0, 0.03), z = (R() - 0.5) * 0.06, g = i > 10 ? head : body; g.put(lock([[x - 0.01, y + 0.03, z], [x + 0.004, y - 0.01, z], [x + 0.006, y - 0.03, z], [x - 0.012, y - 0.055 - 0.03 * R(), z * 0.6]], 0.034, { flat: 0.7, n: 3 }), tint(c, d, 0.55 + 0.3 * R())); }
      const [tx, ty] = X(1, 0.9); tail.put(tube([[tx + 0.02, ty, 0], [tx - 0.035, ty - 0.05, 0], [tx - 0.045, ty - 0.2, 0], [tx - 0.04, ty - 0.31, 0]], [0.024, 0.018, 0.013, 0.011], { n: 9 }), c); for (let i = 0; i < 4; i++) { const a = i * 1.57, x = tx - 0.041; tail.put(lock([[x, ty - 0.29, 0], [x + 0.014 * cos(a), ty - 0.35, 0.014 * sin(a)], [x + 0.014 * cos(a), ty - 0.41, 0.014 * sin(a)], [x, ty - 0.46, 0]], 0.018, { flat: 0.7 }), d); }
    } };
};

/* ── the kangaroo: upright on its great hind legs and its tail ── */
SPEC.kangaroo = () => {
  const st = [[-0.42, 0.52, -0.30, 0.34, 0.06], [-0.43, 0.63, -0.17, 0.30, 0.16], [-0.365, 0.77, -0.01, 0.36, 0.21], [-0.25, 0.89, 0.085, 0.50, 0.20], [-0.115, 0.99, 0.145, 0.64, 0.165], [0.005, 1.07, 0.205, 0.78, 0.14], [0.09, 1.14, 0.25, 0.90, 0.108], [0.15, 1.225, 0.275, 1.03, 0.08], [0.19, 1.33, 0.30, 1.135, 0.069], [0.23, 1.41, 0.325, 1.20, 0.072], [0.30, 1.44, 0.37, 1.21, 0.078], [0.38, 1.405, 0.43, 1.195, 0.07], [0.46, 1.34, 0.495, 1.175, 0.053], [0.535, 1.29, 0.555, 1.16, 0.043], [0.585, 1.25, 0.592, 1.155, 0.036], [0.60, 1.20, 0.605, 1.165, 0.016]];
  const c = rgb(0xb0713f), pale = rgb(0xf0dcb8), dk = rgb(0x3a251b), X = (i, t) => on(st, i, t);
  const hind = { front: false, k: 4, hip: 0.50, c: ([x, y, z], q) => tint(c, pale, 0.5 * step(-0.2, -0.9, q[2])), x: -0.14, z: 0.135, n: 24, m: 14, blend: 0.2, st: [[0.03, 0.72, -0.16, 0.62, 0.03], [0.15, 0.67, -0.20, 0.45, 0.075], [0.25, 0.565, -0.14, 0.31, 0.092], [0.315, 0.41, 0.02, 0.27, 0.08], [0.305, 0.265, 0.095, 0.305, 0.06], [0.215, 0.158, 0.06, 0.27, 0.046], [0.11, 0.088, -0.005, 0.19, 0.037], [0.02, 0.032, -0.065, 0.13, 0.033], [-0.03, 0.012, -0.09, 0.07, 0.026]],
    foot: (bag, F, g) => { const x = g.x; bag.put(tube([[x - 0.055, 0.045, g.z], [x + 0.06, 0.04, g.z], [x + 0.20, 0.034, g.z], [x + 0.33, 0.026, g.z], [x + 0.385, 0.018, g.z]], [0.034, 0.035, 0.034, 0.028, 0.012], { m: 9, n: 12, flat: 1.15, up: [0, 0, 1] }), (p) => tint(c, dk, step(x + 0.1, x + 0.34, p[0]))); for (const z of [-0.018, 0.018]) bag.wet(tube([[x + 0.36, 0.024, g.z + z], [x + 0.40, 0.02, g.z + z], [x + 0.43, 0.006, g.z + z]], [0.012, 0.010, 0.002], { m: 5, n: 3 }), dk); } };
  return { st, cut: 7, n: 48, m: 22, coat: ([x, y, z], q) => { let k = tint(c, pale, step(0.12, 0.62, q[0] * 0.62 - q[1] * 0.45 - (x > 0.36 ? 0.35 : 0)) * (y < 1.2 || q[1] < -0.3 ? 1 : 0)); if (x > 0.42) k = tint(k, tint(c, dk, 0.55), step(0.46, 0.6, x) * step(-0.5, 0.2, q[1])); return k; }, tailAt: [-0.36, 0.52, 0], legs: [hind],
    more({ body, head, tail, eye, line, ear, side, B }) {
      eye(head, ...X(10.75, 0.66), 0.022, { lid: tint(c, dk, 0.4), out: 0.32 }); const [a, b] = X(14.5, 0.72); head.wet(ball([a - 0.002, b, 0], [0.02, 0.022, 0.026], { m: 9, R: 6 }), rgb(0x17100d)); line(head, [X(14.6, 0.28), X(13.4, 0.2), X(12.2, 0.18)], 0.004, 0x2a1a13);
      ear(head, { at: [...X(9.5, 0.92), 0.040], dir: [-0.22, 1, 0.26], face: [0.6, 0, 0.8], len: 0.205, wide: 0.05, low: 0.45, cup: 0.8, sharp: 0.75 }, c, rgb(0xe8c4a8), dk);
      // the short arms, held before the chest, their dark paws hanging
      body.twin(tube([[0.10, 0.96, 0.095], [0.13, 0.84, 0.150], [0.20, 0.74, 0.165], [0.31, 0.715, 0.13], [0.385, 0.70, 0.105]], [0.062, 0.052, 0.036, 0.027, 0.024], { m: 9, n: 14 }), (p) => tint(c, dk, step(0.30, 0.38, p[0])));
      for (const z of [-0.02, 0, 0.02]) body.twin(tube([[0.375, 0.70, 0.105 + z * 0.6], [0.41, 0.68, 0.105 + z], [0.415, 0.645, 0.104 + z]], [0.013, 0.011, 0.004], { m: 5, n: 4 }), dk);
      // the pouch: a pocket in the belly with a dark mouth, and a joey looking out of it
      const at = B.at(B.T[3] * 0.62 + B.T[4] * 0.38, PI), p = add(at.p, at.n, -0.035);
      body.put(ball(p, [0.085, 0.105, 0.125], { rot: [0, 0, 0.55], m: 14, R: 9 }), pale); const m = add(p, [0.045, 0.082, 0]); body.put(ball(m, [0.062, 0.018, 0.088], { rot: [0, 0, -0.45], m: 12, R: 5 }), rgb(0x5a3826));
      const j = add(m, [0.03, 0.055, 0]), J = tint(c, pale, 0.15); body.put(ball(j, [0.05, 0.046, 0.042], { m: 10, R: 7 }), J).put(ball(add(j, [0.045, -0.014, 0]), [0.038, 0.024, 0.024], { rot: [0, 0, -0.25], m: 9, R: 6 }), J).wet(ball(add(j, [0.08, -0.02, 0]), [0.010, 0.010, 0.012], { m: 6, R: 5 }), dk);
      body.twin(ball(add(j, [0.022, 0.012, 0.036]), 0.011, { m: 7, R: 5 }), rgb(0x120c09), [], 'gloss'); ear(body, { at: add(j, [-0.018, 0.034, 0.022]), dir: [-0.3, 1, 0.45], face: [0.6, 0, 0.8], len: 0.085, wide: 0.024, low: 0.45, cup: 0.8, sharp: 0.75 }, J, rgb(0xe8c4a8));
      tail.put(tube([[-0.28, 0.54, 0], [-0.44, 0.40, 0], [-0.60, 0.22, 0], [-0.80, 0.095, 0], [-1.02, 0.052, 0], [-1.20, 0.05, 0], [-1.30, 0.052, 0]], [0.135, 0.115, 0.082, 0.06, 0.044, 0.030, 0.012], { m: 12, n: 24 }), (q) => tint(c, dk, step(-0.95, -1.25, q[0]) * 0.8));
    } };
};

/* ── small ones ── */
/** A rabbit, a mouse, a squirrel: a rounded back low to the ground, a big haunch, small forefeet. */
function rodent({ st, cut, coat, belly, eyeR, eyeAt, ear, tail, legs, noseC = 0xc98078, whisk = 0.2, n = 44, m = 22, tailAt, mouth = true, marks = [], more, iris = 0x120b08, noseR = 0.03, amp = 0 }) {
  const c = rgb(coat), b = rgb(belly), X = (i, t) => on(st, i, t), e = st.length - 1;
  return { st, cut, n, m, marks, tailAt, rough: 0.95, bump: amp ? (p) => amp * (noise(p[0] * 15, p[1] * 11, p[2] * 15) - 0.5) : null, coat: ([x, y, z], q) => tint(tint(c, rgb(0), 0.10 * noise(x * 14, y * 14, z * 14)), b, step(-0.05, -0.65, q[1] - (x > 0.15 ? max(0, q[0]) * 0.35 : 0))), legs,
    more(o) {
      const { head, eye, line, tail: tl } = o; eye(head, ...X(...eyeAt), eyeR, { iris, lid: tint(c, rgb(0x2a1a10), 0.25), out: 0.36 }); const [x, y] = X(e - 0.35, 0.80); head.wet(ball([x, y, 0], [noseR * 0.8, noseR * 0.8, noseR], { m: 8, R: 6 }), rgb(noseC)); if (mouth) line(head, [X(e - 0.4, 0.34), X(e - 1.2, 0.22), X(e - 1.8, 0.18)], 0.006, 0x5a3a30);
      o.ear(head, ear, tint(c, rgb(0), 0.06), rgb(ear.inner ?? 0xe0a898), ear.tip == null ? null : rgb(ear.tip)); if (whisk) for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { const [a, d] = X(e - 1.0, 0.5); head.put(tube([[a, d + k * 0.02, s * 0.05], [a + 0.02, d + k * 0.06, s * (0.05 + whisk * 0.55)], [a - 0.02, d + k * 0.09, s * (0.05 + whisk)]], [0.005, 0.004, 0.0015], { m: 3, n: 4 }), rgb(0xf6f2ea)); }
      tail(tl, c, b); more?.(o, X, c, b);
    } };
}
const haunch = ({ x, z, big = 1, c, long = 0.4, front = false, w = 0.1, coat = null }) => ({ front, c: coat, k: 3, hip: 0.42 * big, x, z, n: 14, m: 12, blend: 0.40 * big, st: [[0.02, 0.66, -0.10, 0.66, 0.03], [0.17, 0.56, -0.24, 0.52, w], [0.24, 0.36, -0.27, 0.32, w * 1.15], [0.17, 0.19, -0.23, 0.17, w * 0.8], [0.06, 0.10, -0.20, 0.08, w * 0.5], [0.0, 0.05, -0.17, 0.03, w * 0.4]].map((s) => s.map((v) => v * big)), foot: (bag, F, g, lc) => bag.put(paw(x + (long * 0.22 - 0.05) * big, long * 0.62 * big, 0.068 * big, 0.085 * big, z, 3), c) });
const forepaw = ({ x, z, t = 1, h = 0.45, c, coat = null }) => ({ front: true, k: 2, c: coat, hip: h, x, z, n: 11, m: 9, blend: h * 0.55, st: [[0.05 * t, h + 0.12, -0.05 * t, h + 0.12, 0.03 * t], [0.075 * t, h, -0.08 * t, h, 0.065 * t], [0.055 * t, h * 0.5, -0.05 * t, h * 0.48, 0.045 * t], [0.045 * t, h * 0.22, -0.035 * t, h * 0.2, 0.036 * t], [0.045 * t, 0.03, -0.03 * t, 0.025, 0.036 * t]], foot: (bag, F, g) => bag.put(paw(x + 0.03 * t, 0.085 * t, 0.052 * t, 0.055 * t, z, 3), c) });
SPEC.rabbit = () => {
  const st = [[-0.92, 0.52, -0.90, 0.34, 0.07], [-0.90, 0.72, -0.89, 0.20, 0.22], [-0.78, 0.92, -0.80, 0.11, 0.32], [-0.55, 1.05, -0.55, 0.08, 0.355], [-0.25, 1.06, -0.25, 0.08, 0.34], [0.02, 0.98, 0.04, 0.10, 0.29], [0.22, 0.93, 0.29, 0.17, 0.24], [0.33, 0.98, 0.43, 0.34, 0.205], [0.41, 1.12, 0.52, 0.54, 0.185], [0.50, 1.26, 0.585, 0.68, 0.195], [0.62, 1.31, 0.665, 0.70, 0.205], [0.75, 1.24, 0.76, 0.69, 0.185], [0.86, 1.10, 0.845, 0.70, 0.145], [0.94, 0.99, 0.92, 0.73, 0.105], [0.965, 0.92, 0.955, 0.80, 0.055]], c = 0xa58563, w = rgb(0xf6eee0), X = (i, t) => on(st, i, t), [ex, ey] = X(9.7, 0.90);
  return rodent({ st, cut: 7, coat: c, belly: 0xf6eee0, eyeR: 0.055, eyeAt: [11.2, 0.62], ear: { at: [ex, ey, 0.07], dir: [-0.38, 1, 0.16], face: [0.45, 0.1, 0.9], len: 0.72, wide: 0.105, low: 0.55, cup: 0.7, sharp: 0.75, inner: 0xe6b0a0, tip: 0x5a4433 }, noseR: 0.034, whisk: 0.24, tailAt: [-0.90, 0.52, 0], amp: 0.02,
    legs: [haunch({ x: -0.52, z: 0.20, big: 1.12, c: tint(rgb(c), w, 0.6), long: 0.46, w: 0.145 }), forepaw({ x: 0.22, z: 0.11, t: 1.15, h: 0.38, c: tint(rgb(c), w, 0.6), coat: tint(rgb(c), w, 0.45) })].reverse(),
    tail(t) { t.put(ball([-0.97, 0.52, 0], [0.13, 0.14, 0.13], { m: 12, R: 9 }), rgb(0xfffaf0)); } });
};
SPEC.mouse = () => {
  const st = [[-0.95, 0.48, -0.93, 0.32, 0.08], [-0.92, 0.68, -0.92, 0.18, 0.22], [-0.78, 0.90, -0.80, 0.10, 0.33], [-0.50, 1.03, -0.50, 0.08, 0.37], [-0.18, 1.0, -0.18, 0.09, 0.35], [0.10, 0.92, 0.12, 0.12, 0.30], [0.30, 0.90, 0.35, 0.18, 0.265], [0.46, 0.93, 0.50, 0.24, 0.26], [0.62, 0.89, 0.64, 0.26, 0.245], [0.78, 0.76, 0.79, 0.27, 0.195], [0.93, 0.63, 0.93, 0.31, 0.135], [1.06, 0.54, 1.055, 0.35, 0.08], [1.12, 0.49, 1.115, 0.40, 0.035]], c = 0x9d928a, pk = rgb(0xe8a99c), X = (i, t) => on(st, i, t);
  return rodent({ st, cut: 6, coat: c, belly: 0xefe6da, eyeR: 0.058, eyeAt: [8.9, 0.72], ear: { at: [...X(7.25, 0.86), 0.17], dir: [-0.28, 1, 0.55], face: [0.62, 0, 0.78], len: 0.42, wide: 0.225, low: 0.55, cup: 0.35, sharp: 0.45, root: 0.6, inner: 0xe9aea0 }, noseR: 0.05, noseC: 0xe08a80, whisk: 0.3, tailAt: [-0.90, 0.36, 0], amp: 0.02,
    legs: [forepaw({ x: 0.34, z: 0.15, t: 1.0, h: 0.32, c: pk, coat: tint(rgb(c), pk, 0.35) }), haunch({ x: -0.52, z: 0.22, big: 0.92, c: pk, coat: rgb(c), long: 0.42, w: 0.15 })],
    tail(t) { t.put(tube([[-0.88, 0.36, 0], [-1.10, 0.20, 0], [-1.38, 0.08, 0], [-1.68, 0.08, 0.0], [-1.95, 0.22, 0], [-2.12, 0.46, 0], [-2.30, 0.60, 0]], [0.07, 0.058, 0.05, 0.043, 0.035, 0.026, 0.008], { m: 8, n: 26, bump: (u) => 1 + 0.05 * sin(u * 120) }), pk); } });
};
SPEC.squirrel = () => {
  const st = [[-0.62, 0.40, -0.58, 0.24, 0.07], [-0.62, 0.62, -0.50, 0.13, 0.20], [-0.52, 0.86, -0.30, 0.10, 0.285], [-0.34, 1.04, -0.06, 0.20, 0.295], [-0.14, 1.16, 0.10, 0.42, 0.26], [0.02, 1.24, 0.20, 0.64, 0.215], [0.10, 1.34, 0.27, 0.82, 0.18], [0.16, 1.47, 0.32, 0.94, 0.175], [0.25, 1.57, 0.385, 0.99, 0.19], [0.38, 1.575, 0.465, 0.98, 0.188], [0.51, 1.47, 0.56, 0.98, 0.155], [0.625, 1.33, 0.65, 1.02, 0.108], [0.70, 1.24, 0.705, 1.075, 0.062], [0.72, 1.19, 0.72, 1.13, 0.025]], c = 0xb0532a, X = (i, t) => on(st, i, t), C = rgb(c), pk = tint(C, rgb(0x3a1c10), 0.35);
  return rodent({ st, cut: 6, coat: c, belly: 0xfbf0df, eyeR: 0.052, eyeAt: [9.75, 0.62], ear: { at: [...X(8.2, 0.93), 0.10], dir: [-0.20, 1, 0.28], face: [0.55, 0, 0.83], len: 0.27, wide: 0.085, low: 0.32, cup: 0.6, sharp: 0.9, root: 0.8, inner: 0xe2b096, tip: 0x5a2410 }, noseC: 0x3a201a, noseR: 0.03, whisk: 0.2, tailAt: [-0.56, 0.28, 0], amp: 0.02,
    legs: [haunch({ x: -0.26, z: 0.17, big: 1.05, c: pk, coat: C, long: 0.5, w: 0.125 })],
    tail(t, k, b) { const tip = rgb(0xe08a52); t.put(tube([[-0.50, 0.26, 0], [-0.74, 0.22, 0], [-0.94, 0.42, 0], [-1.0, 0.78, 0], [-0.93, 1.16, 0], [-0.95, 1.50, 0], [-1.12, 1.68, 0], [-1.28, 1.60, 0]], [0.08, 0.15, 0.20, 0.225, 0.225, 0.20, 0.15, 0.02], { m: 14, n: 32, bump: (u, a) => 1 + 0.07 * sin(a * 7 + u * 5) + 0.05 * sin(u * 70 + a * 2) }), (p, q) => tint(C, tip, step(0.1, 0.9, abs(q[0])) * 0.45)); },
    more({ body }, X2, k) {
      body.twin(tube([[0.04, 0.92, 0.17], [0.10, 0.74, 0.225], [0.22, 0.68, 0.19], [0.34, 0.76, 0.10]], [0.085, 0.068, 0.05, 0.04], { m: 9, n: 10 }), C).twin(ball([0.36, 0.78, 0.075], [0.05, 0.035, 0.035], { m: 8, R: 5 }), pk);
      const nut = [0.42, 0.80, 0]; body.wet(ball(nut, [0.075, 0.095, 0.075], { m: 12, R: 8 }), rgb(0xb07a3c)).put(ball(add(nut, [0, 0.062, 0]), [0.084, 0.052, 0.084], { m: 12, R: 6 }), rgb(0x5f4026)).put(tube([add(nut, [0, 0.10, 0]), add(nut, [0.01, 0.15, 0])], [0.013, 0.011], { m: 5, n: 2 }), rgb(0x4a321e));
    } });
};

/* ── birds ── */
/** A bird's leg: a feathered thigh, a scaled shank to the ankle, toes forward and one back; the joint bends behind. */
const birdLeg = ({ x, z, hip, knee, w, c, thigh, claw = 0x3a3028, toes = 3, toe = 0.2, web = null, top = 1.6, kx = -0.04, fx = 0, back = 0.45, shut = 1 }) => ({ front: false, k: 3, hip, x, z, n: 14, m: 9, blend: hip * 0.75, c: ([, y]) => tint(c, thigh, step(knee + (hip - knee) * 0.22, knee + (hip - knee) * 0.40, y)),
  st: [[w * top * 0.6, hip + w * 2.2, -w * top * 0.6, hip + w * 2.2, w * top * 0.4], [w * top * 1.5, hip, -w * top * 1.5, hip, w * top], [w * 1.1 + kx * 0.5, mix(knee, hip, 0.4), -w * 1.2 + kx * 0.5, mix(knee, hip, 0.4), w * 0.9 * shut], [w * 0.75 + kx, knee, -w * 0.75 + kx, knee, w * 0.72], [w * 0.5 + mix(kx, fx, 0.4), knee * 0.66, -w * 0.5 + mix(kx, fx, 0.4), knee * 0.66, w * 0.46], [w * 0.5 + fx, knee * 0.2, -w * 0.5 + fx, knee * 0.2, w * 0.46], [w * 0.6 + fx, w * 0.5, -w * 0.6 + fx, w * 0.5, w * 0.55]],
  foot: (bag, F, g) => { const o = [x + fx, w * 0.5, z], A = toes === 2 ? [-0.16, 0.3] : [-0.55, 0, 0.55], P = A.map((a) => [o[0] + cos(a) * toe, 0.012, z + sin(a) * toe]); P.forEach((p) => { bag.put(tube([o, [mix(o[0], p[0], 0.45), w * 0.42, mix(z, p[2], 0.45)], [p[0], w * 0.24, p[2]]], [w * 0.5, w * 0.42, w * 0.26], { m: 6, n: 5 }), c); bag.wet(tube([[p[0], w * 0.24, p[2]], [mix(o[0], p[0], 1.16), w * 0.08, mix(z, p[2], 1.16)]], [w * 0.24, w * 0.05], { m: 5, n: 2 }), rgb(claw)); });
    if (back) bag.put(tube([o, [o[0] - toe * back * 0.6, w * 0.4, z], [o[0] - toe * back, w * 0.12, z]], [w * 0.42, w * 0.32, w * 0.08], { m: 5, n: 4 }), c); if (web) { const g2 = { p: [add(o, [0, 0.006, 0]), ...P.map((p) => add(p, [0, w * 0.1, 0]))], q: [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], t: [0, 1, 2, 0, 2, 3] }; bag.put(g2, c); } } });
/** Feathers in rows: flat rounded blades lying back along a wing or a tail. */
const blade = (a, b, w, th = 0.16, up = [0, 0, 1]) => tube([a, add(a.map((v, i) => mix(v, b[i], 0.35)), [0, 0, 0]), a.map((v, i) => mix(v, b[i], 0.75)), b], [w * 0.6, w, w * 0.95, w * 0.25], { m: 6, n: 6, flat: th, up });
/** A folded wing on the flank: a smooth shell, its long feathers laid over one another behind it. */
function wing(bag, { at, len, high, z, tilt = 0.12, c, tipC = c, bar = null, N = 6, out = 0.05 }) {
  const [x, y] = at, P = (u, v, k = 0) => { const a = x + (0.5 - u) * len, b = y + (v - 0.5) * high - (u - 0.5) * tilt * len; return [a, b, z(a, b) + k]; };
  for (let i = N - 1; i >= 0; i--) { const v = i / (N - 1), a = P(0.42, mix(0.12, 0.80, v), out * 0.35), b = P(mix(0.98, 1.10, v), mix(0.10, 0.66, v), out * (0.35 + 0.1 * v)); bag.twin(blade(a, b, high * 0.125, 0.22), tint(tipC, c, 0.18 * (i % 2))); }
  const g = net(7, 16, (u, w) => { const a = w * 2 * PI, r = sin(u * PI / 2), uu = 0.36 + 0.36 * r * cos(a) * (cos(a) > 0 ? 1.05 : 1), v = 0.5 + 0.46 * r * sin(a), p = P(uu, v, out * sqrt(max(0, 1 - r ** 4))); return [p, unit([-cos(a) * r * 0.5, sin(a) * r * 0.7 + 0.1, 0.9 * sqrt(max(0.02, 1 - r * r)) + 0.15])]; });
  bag.twin(g, c, bar ? [bar] : []);
}
SPEC.ostrich = () => {
  // (1 is the height of the back; the head stands twice as high)
  const st = [[-0.46, 0.93, -0.45, 0.84, 0.04], [-0.42, 1.0, -0.42, 0.74, 0.12], [-0.30, 1.05, -0.30, 0.65, 0.19], [-0.12, 1.07, -0.10, 0.60, 0.225], [0.08, 1.04, 0.10, 0.60, 0.215], [0.22, 0.98, 0.27, 0.66, 0.16], [0.30, 0.96, 0.36, 0.77, 0.095], [0.345, 1.01, 0.42, 0.89, 0.058], [0.365, 1.12, 0.435, 1.05, 0.042], [0.36, 1.30, 0.42, 1.27, 0.034], [0.365, 1.50, 0.422, 1.47, 0.030], [0.385, 1.66, 0.44, 1.60, 0.030], [0.415, 1.735, 0.465, 1.64, 0.036], [0.465, 1.765, 0.49, 1.655, 0.043], [0.52, 1.745, 0.525, 1.655, 0.037], [0.555, 1.715, 0.555, 1.66, 0.028], [0.61, 1.695, 0.61, 1.662, 0.026], [0.665, 1.675, 0.665, 1.660, 0.016]];
  const k = rgb(0x1d1a1b), skin = rgb(0xd9a893), wh = rgb(0xf4efe4), bill = rgb(0xc98a62), X = (i, t) => on(st, i, t), R = seeded(8), leg = birdLeg({ x: -0.02, z: 0.10, hip: 0.72, knee: 0.36, w: 0.042, c: skin, thigh: skin, toes: 2, toe: 0.13, top: 2.3, kx: -0.075, fx: 0.0, back: 0 });
  return { st, cut: 7, n: 60, m: 18, coat: ([x, y]) => (x > 0.54 && y > 1.6 ? bill : tint(k, skin, step(0.94, 1.10, y - (x < 0.3 ? 9 : 0)))), marks: [], tailAt: [-0.40, 0.95, 0], legs: [{ ...leg, k: 3 }], rough: 0.95,
    bump: ([x, y, z]) => (x < 0.33 && y < 1.1 ? 0.03 * lumps(x * 11, y * 16, z * 14) : 0),
    more({ body, head, tail, eye, line, B }) {
      eye(head, ...X(13.4, 0.62), 0.021, { iris: 0x3a2210, lid: skin, out: 0.4 }); line(head, [X(16.7, 0.4), X(15.6, 0.35), X(14.5, 0.32)], 0.004, 0x6a3a2a);
      for (let i = 0; i < 9; i++) { const a = R() * 2 * PI, [x, y] = X(12.6 + 0.6 * R(), 0.95); head.put(tube([[x, y - 0.005, 0.02 * cos(a)], [x - 0.02, y + 0.025, 0.035 * cos(a)]], [0.004, 0.001], { m: 3, n: 2 }), k); }
      const zf = (x, y) => { const s = B.side(clamp(x, -0.42, 0.26), clamp(y, 0.68, 1.02)); return (s ? s.p[2] : 0.08); };
      for (let i = 0; i < 9; i++) { const v = i / 8, x = -0.22 + 0.05 * sin(v * PI) - 0.06 * (i % 2) - 0.03 * R(), y = 0.72 + 0.24 * v, z = zf(x, y) + 0.01; body.twin(lock([[x + 0.10, y + 0.02, zf(x + 0.1, y + 0.02) - 0.01], [x, y + 0.01, z + 0.03], [x - 0.12, y - 0.03, zf(x - 0.12, y - 0.03) + 0.035], [x - 0.21 - 0.03 * R(), y - 0.09, zf(x - 0.18, y - 0.08) + 0.02]], 0.042, { flat: 0.45, n: 5 }), tint(wh, rgb(0xcfc4b0), 0.5 * R())); } body.twin(net(6, 14, (u, w) => { const a = w * 2 * PI, r = sin(u * PI / 2), x = 0.0 + 0.23 * r * cos(a), y = 0.85 + 0.13 * r * sin(a); return [[x, y, zf(x, y) + 0.045 * sqrt(max(0, 1 - r ** 3))], unit([0.6 * r * cos(a), 0.7 * r * sin(a), 1])]; }), tint(k, wh, 0.02));
      for (let i = 0; i < 16; i++) { const a = (i / 15 - 0.5) * 2.3, e = i % 2; tail.put(lock([[-0.38, 0.93, 0.05 * sin(a)], [-0.47, 0.98 + 0.05 * cos(a) - e * 0.05, 0.10 * sin(a)], [-0.55, 0.96 + 0.05 * cos(a) - e * 0.09, 0.14 * sin(a)], [-0.60, 0.86 + 0.04 * cos(a) - e * 0.10, 0.16 * sin(a)]], 0.05, { flat: 0.4 }), tint(wh, rgb(0xcfc4b0), 0.5 * R())); }
    } };
};
SPEC.chicken = () => {
  const st = [[-0.60, 1.06, -0.55, 0.90, 0.04], [-0.52, 1.06, -0.49, 0.72, 0.13], [-0.36, 0.99, -0.36, 0.54, 0.23], [-0.14, 0.93, -0.12, 0.425, 0.285], [0.08, 0.95, 0.13, 0.41, 0.285], [0.22, 1.03, 0.33, 0.50, 0.235], [0.29, 1.15, 0.43, 0.68, 0.175], [0.335, 1.28, 0.455, 0.88, 0.13], [0.365, 1.41, 0.465, 1.06, 0.105], [0.40, 1.52, 0.48, 1.19, 0.098], [0.46, 1.57, 0.51, 1.245, 0.10], [0.53, 1.53, 0.55, 1.26, 0.088], [0.58, 1.455, 0.585, 1.29, 0.06], [0.65, 1.405, 0.645, 1.31, 0.042], [0.725, 1.345, 0.722, 1.325, 0.012]], w = rgb(0xf8f1e2), t = rgb(0xe3cfa8), red = rgb(0xcf2a22), yel = rgb(0xe9a52c), X = (i, k) => on(st, i, k);
  return { st, cut: 7, n: 48, m: 22, coat: ([x, y, z]) => (x > 0.585 && y > 1.2 ? yel : tint(w, t, 0.55 * step(0.45, 0.7, noise(x * 12, y * 12, z * 12)) * (y < 1.2 ? 1 : 0.4))), marks: [{ f: ([x, y, z]) => (y > 1.2 ? 0.088 - hypot(x - 0.52, y - 1.385) : -1), c: red }], tailAt: [-0.46, 0.92, 0], rough: 0.92, bump: ([x, y, z]) => (y < 1.25 ? 0.022 * lumps(x * 9, y * 12, z * 11) : 0),
    legs: [birdLeg({ x: 0.02, z: 0.125, hip: 0.50, knee: 0.27, w: 0.05, c: yel, thigh: w, toe: 0.19, top: 1.75, kx: -0.03, fx: 0.02 })],
    more({ body, head, tail, eye, B }) {
      eye(head, 0.525, 1.43, 0.031, { iris: 0xd9822a, out: 0.38 });
      const comb = [[0.37, 1.49], [0.355, 1.60], [0.39, 1.665], [0.42, 1.60], [0.45, 1.70], [0.485, 1.625], [0.52, 1.70], [0.545, 1.605], [0.585, 1.625], [0.585, 1.53], [0.53, 1.50], [0.45, 1.53]]; head.put(flap(smoothEdge(comb, 40), () => 0, 0.022, 2), red);
      head.twin(ball([0.595, 1.235, 0.026], [0.032, 0.066, 0.018], { m: 9, R: 7 }), red); head.twin(ball([0.455, 1.335, 0.098], [0.024, 0.034, 0.010], { m: 7, R: 5 }), w); { const [a, b] = X(13, 0.1); head.put(tube([[a - 0.05, b + 0.02, 0], [a, b + 0.008, 0], [a + 0.05, b + 0.008, 0]], [0.034, 0.024, 0.006], { m: 7, n: 4 }), tint(yel, rgb(0x8a5a10), 0.25)); }
      const zf = (x, y) => { const s = B.side(clamp(x, -0.48, 0.24), clamp(y, 0.52, 0.93)); return s ? s.p[2] : 0.12; };
      wing(body, { at: [-0.10, 0.74], len: 0.56, high: 0.34, z: zf, c: tint(w, t, 0.45), tipC: tint(w, t, 0.95), N: 6, out: 0.085, tilt: -0.10 });
      for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.5, s = 0.06 * sin(a); tail.put(tube([[-0.44, 0.90, s * 0.6], ...[0.18, 0.36, 0.46].map((r, k) => { const g = 2.55 - 0.95 * (i / 8) + 0.12 * k; return [-0.44 + r * cos(g), 0.92 + r * sin(g), s * (1.4 + k * 0.7) + (i % 2 ? 0.018 : -0.018)]; })], [0.05, 0.075, 0.072, 0.02], { m: 6, n: 7, flat: 0.28 }), tint(w, t, 0.3 + 0.5 * (i % 2))); }
    } };
};
SPEC.duck = () => {
  // (a mallard drake)
  const st = [[-0.98, 0.98, -0.92, 0.86, 0.05], [-0.86, 0.98, -0.80, 0.68, 0.17], [-0.62, 0.99, -0.60, 0.44, 0.31], [-0.30, 1.02, -0.28, 0.30, 0.395], [0.02, 1.01, 0.05, 0.27, 0.40], [0.28, 0.98, 0.36, 0.33, 0.34], [0.42, 1.02, 0.56, 0.52, 0.24], [0.475, 1.16, 0.61, 0.78, 0.165], [0.495, 1.32, 0.625, 1.0, 0.138], [0.52, 1.48, 0.645, 1.16, 0.15], [0.60, 1.585, 0.68, 1.225, 0.165], [0.71, 1.575, 0.74, 1.23, 0.16], [0.80, 1.485, 0.81, 1.25, 0.125], [0.87, 1.405, 0.875, 1.265, 0.09], [0.98, 1.355, 0.985, 1.265, 0.092], [1.08, 1.325, 1.085, 1.265, 0.085], [1.12, 1.305, 1.12, 1.275, 0.04]], gr = rgb(0x0f5a3a), br = rgb(0x5a3220), gy = rgb(0xcfc8bc), wh = rgb(0xf5f1e8), yel = rgb(0xe6b62e), blk = rgb(0x1d1b1c), or = rgb(0xe87a22), X = (i, t) => on(st, i, t);
  const ny = ([x, y]) => y + (x - 0.5) * 0.25;
  return { st, cut: 7, n: 54, m: 24, coat: ([x, y, z]) => tint(gy, rgb(0x9a9186), 0.5 * noise(x * 40, y * 40, z * 8)), tailAt: [-0.86, 0.90, 0], rough: 0.7,
    marks: [{ f: ([x, y]) => (y > 1.2 ? x - 0.862 + 0.1 * abs(y - 1.33) : -1), c: yel }, { f: (p) => ny(p) - 1.09, c: gr }, { f: (p) => (p[0] > 0.3 ? ny(p) - 1.02 : -1), c: wh }, { f: ([x, y]) => x - 0.33 + 0.35 * (0.8 - y) * 0.5, c: br }, { f: ([x, y]) => -0.66 - x, c: blk }],
    legs: [birdLeg({ x: 0.02, z: 0.17, hip: 0.36, knee: 0.20, w: 0.055, c: or, thigh: gy, toe: 0.27, top: 1.6, kx: -0.03, fx: 0.04, web: true, claw: 0xb85a14 })],
    more({ body, head, tail, eye, line, nostril, B }) {
      eye(head, ...X(11.2, 0.64), 0.036, { iris: 0x1a0f08, out: 0.4 }); line(head, [X(15.8, 0.42), X(14.6, 0.36), X(13.5, 0.36)], 0.007, 0x8a6a14); nostril(head, ...X(13.9, 0.84), 0.012, 0x6a4f10, 0, 1.7);
      const zf = (x, y) => { const s = B.side(clamp(x, -0.84, 0.30), clamp(y, 0.42, 0.98)); return s ? s.p[2] : 0.1; };
      wing(body, { at: [-0.24, 0.74], len: 0.92, high: 0.40, z: zf, c: rgb(0xa89a8a), tipC: rgb(0x6d5a4a), N: 6, out: 0.05, tilt: -0.10, bar: { f: ([x, y]) => 0.055 - abs(x + 0.40 + (y - 0.7) * 0.3), c: rgb(0x2a4fb0) } });
      for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.8; tail.put(blade([-0.82, 0.92, 0.07 * sin(a)], [-1.16 + 0.04 * abs(a), 1.02 - 0.03 * abs(a), 0.20 * sin(a)], 0.055, 0.25, [0, 1, 0]), wh); } for (const z of [-0.025, 0.025]) tail.put(tube([[-0.84, 0.98, z], [-0.97, 1.05, z], [-1.02, 1.14, z], [-0.95, 1.18, z]], [0.026, 0.024, 0.018, 0.005], { m: 6, n: 9 }), blk);
    } };
};

/* ── scales and shells ── */
const CROC = (y) => y * 1.35 + 0.035, tall = ([a, b, c, d, w]) => [a, CROC(b), c, CROC(d), w];
SPEC.crocodile = () => {
  // (here 1 is the body's length from hip to neck: the back is 0.23 high)
  const st = [[-0.56, 0.165, -0.56, 0.07, 0.085], [-0.44, 0.20, -0.44, 0.05, 0.145], [-0.20, 0.228, -0.20, 0.035, 0.19], [0.10, 0.232, 0.10, 0.034, 0.195], [0.34, 0.212, 0.34, 0.05, 0.155], [0.48, 0.20, 0.48, 0.066, 0.125], [0.58, 0.212, 0.58, 0.07, 0.13], [0.66, 0.228, 0.66, 0.07, 0.138], [0.73, 0.218, 0.73, 0.07, 0.125], [0.82, 0.165, 0.82, 0.072, 0.095], [0.94, 0.138, 0.94, 0.074, 0.07], [1.06, 0.126, 1.06, 0.074, 0.06], [1.15, 0.136, 1.15, 0.074, 0.066], [1.20, 0.122, 1.20, 0.085, 0.042]].map(tall), g = rgb(0x5f6b3a), dk = rgb(0x36401f), be = rgb(0xd8cf9c), X = (i, t) => on(st, i, t);
  const col = ([x, y, z], q) => tint(tint(g, dk, clamp(0.75 * step(0.45, 0.62, noise(x * 5.5, z * 4, y * 3 + 5)) + 0.35 * step(0.4, 1, q[1]))), be, step(-0.05, -0.5, q[1])), scale = ([x, y, z], q) => (q[1] > -0.4 ? 0.006 * abs(sin(x * 62)) * abs(sin(atan2(z, y - 0.1) * 7)) : 0);
  const leg = (x, z, s, front) => ({ front, k: 3, hip: 0.19, x, z, n: 13, m: 9, blend: 0.08, st: [[0.055 * s, 0.24, -0.065 * s, 0.24, 0.035, 0, 0.94, -0.045], [0.08 * s, 0.215, -0.09 * s, 0.185, 0.05, 0, 0.94, -0.01], [0.055 * s, 0.17, -0.07 * s, 0.135, 0.042, 0, 0.94, 0.045], [0.03 * s, 0.12, -0.055 * s, 0.10, 0.033, 0, 0.94, 0.07], [0.03 * s, 0.06, -0.038 * s, 0.05, 0.028, 0, 0.94, 0.074], [0.03 * s, 0.014, -0.025 * s, 0.012, 0.022, 0, 0.94, 0.076]], foot: (bag, F, G) => { const o = [x + 0.0, 0.016, z + 0.076]; for (let i = 0; i < 4; i++) { const a = -0.55 + i * 0.42, p = [o[0] + cos(a) * 0.085, 0.006, o[2] + sin(a) * 0.075]; bag.put(tube([o, [mix(o[0], p[0], 0.6), 0.014, mix(o[2], p[2], 0.6)], p], [0.018, 0.013, 0.004], { m: 5, n: 3 }), g); } } });
  return { st, cut: 5, n: 66, m: 22, unit: 1 / CROC(0.232), lift: 0.17, coat: col, bump: scale, rough: 0.7, tailAt: [-0.52, 0.19, 0], legs: [leg(0.30, 0.135, 0.9, true), leg(-0.38, 0.135, 1.1, false)],
    more({ body, head, tail, B, line, nostril }) {
      const spike = (bag, x, y, z, h, w = 1) => bag.put({ p: [[x + h * 0.8, y - h * 0.4, z], [x - h * 0.1, y - h * 0.3, z + h * 0.42 * w], [x - h * 0.9, y - h * 0.3, z], [x - h * 0.1, y - h * 0.3, z - h * 0.42 * w], [x - h * 0.35, y + h * 0.75, z]].flatMap((p, i, P) => (i < 4 ? [P[i], P[(i + 1) % 4], P[4]] : [])), q: [[1, 1, 1], [1, 1, 1], [1, 1, 1], [-1, 1, 1], [-1, 1, 1], [-1, 1, 1], [-1, 1, -1], [-1, 1, -1], [-1, 1, -1], [1, 1, -1], [1, 1, -1], [1, 1, -1]].map(unit), t: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }, tint(dk, g, 0.35));
      for (let i = 0; i < 17; i++) { const x = -0.50 + i * 0.058; for (const z of [-0.10, -0.052, 0, 0.052, 0.10]) { const s = z ? null : null, w = B.row(B.T[1]); const u = B.T.findIndex((_, k) => st[k][0] > x), t = (x - st[u - 1][0]) / (st[u][0] - st[u - 1][0]), hw = mix(st[u - 1][4], st[u][4], t), r = z * hw / 0.19, top = mix(st[u - 1][1], st[u][1], t), bot = mix(st[u - 1][3], st[u][3], t); spike(body, x, (top + bot) / 2 + (top - bot) / 2 * sqrt(max(0, 1 - (r / hw) ** 2)), r, 0.026 - 0.05 * abs(z)); } }
      const tl = [[-0.45, 0.20, -0.45, 0.05, 0.13], [-0.58, 0.19, -0.58, 0.052, 0.11], [-0.80, 0.17, -0.80, 0.045, 0.082], [-1.05, 0.145, -1.05, 0.035, 0.058], [-1.35, 0.115, -1.35, 0.022, 0.036], [-1.62, 0.085, -1.62, 0.014, 0.018], [-1.78, 0.05, -1.78, 0.018, 0.005]].map(([a, b, c, d, w]) => { const k = step(-0.6, -1.7, a), f = (y) => mix(CROC(y), y * 1.2, k), x = a < -0.58 ? -0.58 + (a + 0.58) * 0.82 : a; return [x, f(b), x, f(d), w]; }), T = loft(tl, { n: 30, m: 14, bump: scale }); tail.put(T.part(), col); for (let i = 0; i < 19; i++) { const x = -0.60 - i * 0.05, u = tl.findIndex((s) => s[0] < x), t = (x - tl[u - 1][0]) / (tl[u][0] - tl[u - 1][0]), y = mix(tl[u - 1][1], tl[u][1], t), h = i < 9 ? 0.032 : 0.048 - (i - 9) * 0.0024; if (i < 9) for (const z of [-1, 1]) spike(tail, x, y - 0.006, z * mix(tl[u - 1][4], tl[u][4], t) * 0.5, h, 0.6); else spike(tail, x, y, 0, h, 0.4); }
      // eyes raised on the skull, nostrils raised at the tip, teeth along the jaw
      { const [x, y] = [0.70, CROC(0.224)]; head.twin(ball([x, y, 0.062], [0.038, 0.030, 0.030], { m: 10, R: 7 }), tint(g, dk, 0.4)).twin(ball([x + 0.010, y + 0.008, 0.078], 0.019, { m: 9, R: 7 }), rgb(0xe0b02c), [], 'gloss').twin(ball([x + 0.014, y + 0.009, 0.0935], [0.005, 0.013, 0.005], { m: 6, R: 5 }), rgb(0x0a0806), [], 'gloss'); }
      head.twin(ball([1.155, CROC(0.136), 0.024], [0.028, 0.014, 0.018], { m: 8, R: 5 }), tint(g, dk, 0.4)).twin(ball([1.17, CROC(0.146), 0.026], [0.008, 0.005, 0.006], { m: 6, R: 4 }), rgb(0x0f0d08));
      const jaw = (x) => CROC(0.098) + 0.006 * sin(x * 26) + 0.02 * step(0.80, 0.64, x); line(head, [0.64, 0.72, 0.80, 0.90, 1.0, 1.1, 1.185].map((x) => [x, jaw(x)]), 0.0045, 0x23200f);
      for (let i = 0; i < 15; i++) { const x = 0.79 + i * 0.0275, s = B.side(x, jaw(x)); if (!s) continue; const up = i % 2 ? 1 : -1; head.twin(tube([add(s.p, [0, -up * 0.004, 0.001]), add(s.p, [0, up * (0.020 + 0.006 * (i % 3)), 0.005])], [0.0068, 0.0012], { m: 5, n: 1 }), rgb(0xfaf5e4), [], 'gloss'); }
    } };
};
SPEC.tortoise = () => {
  // (here 1 is the shell's length: its top is 0.62 high)
  const st = [[-0.515, 0.22, -0.515, 0.15, 0.10], [-0.50, 0.30, -0.49, 0.11, 0.24], [-0.42, 0.42, -0.42, 0.09, 0.33], [-0.27, 0.545, -0.27, 0.08, 0.385], [-0.05, 0.615, -0.05, 0.08, 0.41], [0.16, 0.58, 0.16, 0.08, 0.395], [0.33, 0.465, 0.33, 0.09, 0.345], [0.44, 0.33, 0.44, 0.11, 0.25], [0.485, 0.24, 0.48, 0.15, 0.12]], nk = [[0.30, 0.31, 0.30, 0.15, 0.09], [0.44, 0.33, 0.46, 0.185, 0.078], [0.53, 0.385, 0.565, 0.235, 0.066], [0.585, 0.455, 0.64, 0.295, 0.064], [0.64, 0.50, 0.685, 0.325, 0.072], [0.71, 0.505, 0.73, 0.335, 0.076], [0.775, 0.47, 0.785, 0.34, 0.062], [0.82, 0.42, 0.82, 0.355, 0.034]];
  const skin = rgb(0x8f8a5a), sd = rgb(0x5f5a38), base = rgb(0x4a3520), gold = rgb(0xc79a4a), rim = rgb(0xa87c3a);
  const leg = (x, z, s, front) => ({ front, k: 3, hip: 0.17, x, z, n: 12, m: 11, blend: 9, c: (p) => tint(skin, sd, 0.8 * step(0.4, 0.75, noise(p[0] * 34, p[1] * 34, p[2] * 34))), st: [[0.055 * s, 0.25, -0.06 * s, 0.25, 0.05], [0.085 * s, 0.19, -0.085 * s, 0.19, 0.075], [0.08 * s, 0.13, -0.08 * s, 0.13, 0.072], [0.072 * s, 0.085, -0.07 * s, 0.085, 0.064], [0.075 * s, 0.03, -0.066 * s, 0.03, 0.064], [0.08 * s, 0, -0.066 * s, 0, 0.066]], foot: (b, F, g) => nails(b, x + 0.012, z, 0.066 * s, 0.05, rgb(0xd9cda6), 4, 0.02, 0.013) });
  return { st, cut: 8, n: 34, m: 28, unit: 1 / 0.62, lift: 0.2, headAt: [0.40, 0.25, 0], tailAt: [-0.47, 0.17, 0], rough: 0.6, coat: (p, q) => (q[1] < -0.5 ? gold : base), marks: [{ f: ([x, y]) => 0.018 - abs(y - 0.205 - 0.05 * abs(x) ** 2), c: rim }], legs: [leg(0.30, 0.255, 1, true), leg(-0.32, 0.25, 1.05, false)],
    more({ B, body, head, tail, dab }) {
      // the shell's plates: five along the back, four down each side, a row round the rim, each with paler rings
      const hex6 = (t) => { const f = PI / 3, u = ((t + PI / 6) % f + f) % f - f / 2; return 0.90 / cos(u); }, cols = [gold, tint(gold, base, 0.55), tint(gold, rgb(0xf0d58a), 0.35)], hump = (u, a, r, q, N) => [[0.92, 0.008, cols[1]], [0.70, 0.015, cols[0]], [0.36, 0.021, base]].forEach(([k, off, c]) => body.put(dab(B, u, a, r * k * 1.14, q * k * 1.32, 12, off, hex6, 3), c));
      const uAt = (x) => { let lo = 0, hi = B.L; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2, r = B.row(m); if ((r[0] + r[2]) / 2 < x) lo = m; else hi = m; } return lo; };
      [-0.375, -0.205, -0.02, 0.165, 0.32].forEach((x, i) => hump(uAt(x), 0, [0.082, 0.098, 0.102, 0.098, 0.075][i], [0.10, 0.125, 0.13, 0.12, 0.095][i], 6)); for (const s of [1, -1]) [-0.29, -0.11, 0.075, 0.245].forEach((x, i) => hump(uAt(x), s * [1.0, 0.93, 0.93, 1.0][i], 0.098, [0.115, 0.135, 0.135, 0.115][i], 6)); for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const x = -0.40 + i * 0.1, r = B.row(uAt(x)), t = clamp((0.255 + 0.05 * x * x - (r[1] + r[3]) / 2) / ((r[1] - r[3]) / 2), -1, 1); body.put(dab(B, uAt(x), s * Math.acos(t), 0.042, 0.032, 8, 0.008, null, 1), cols[0]); }
      const H = loft(nk, { n: 26, m: 14 }), T = tools(H); head.put(H.part(), (p) => tint(skin, sd, 0.6 * step(0.45, 0.75, noise(p[0] * 30, p[1] * 30, p[2] * 30)) * (p[0] < 0.62 ? 1 : 0.4))); T.eye(head, 0.735, 0.435, 0.018, { iris: 0x1a120a, lid: sd, out: 0.35 }); T.line(head, [[0.815, 0.385], [0.76, 0.382], [0.70, 0.392]], 0.004, 0x35301c); T.nostril(head, 0.805, 0.432, 0.006, 0x2a2416);
      tail.put(tube([[-0.46, 0.18, 0], [-0.54, 0.14, 0], [-0.60, 0.085, 0]], [0.035, 0.024, 0.005], { m: 7, n: 6 }), skin);
    } };
};

/* ── the table: L the trunk from rump to chest, H the height at the shoulder, top and long the whole of it, all in metres ── */
/* ── the table: L the trunk from rump to chest, H the height at the shoulder, top and long the whole of it, all in metres ── */
export const ANIMALS = {
  cow: { L: 1.95, H: 1.4, top: 1.69, long: 2.74 },
  bull: { L: 2.1, H: 1.6, top: 1.8, long: 2.82 },
  horse: { L: 1.7, H: 1.6, top: 2.57, long: 2.79 },
  pony: { L: 1.3, H: 1.2, top: 1.84, long: 2.17 },
  donkey: { L: 1.2, H: 1.1, top: 1.81, long: 1.86 },
  zebra: { L: 1.4, H: 1.3, top: 2.02, long: 2.17 },
  sheep: { L: 1.05, H: 0.75, top: 0.942, long: 1.41 },
  lamb: { L: 0.46, H: 0.42, top: 0.497, long: 0.604 },
  goat: { L: 0.9, H: 0.72, top: 1.15, long: 1.33 },
  pig: { L: 1.15, H: 0.75, top: 0.789, long: 1.64 },
  piglet: { L: 0.42, H: 0.3, top: 0.316, long: 0.541 },
  deer: { L: 1.3, H: 1.2, top: 2.57, long: 2.03 },
  antelope: { L: 0.9, H: 0.85, top: 1.66, long: 1.39 },
  dog: { L: 0.62, H: 0.55, top: 0.803, long: 1.08 },
  puppy: { L: 0.26, H: 0.25, top: 0.361, long: 0.422 },
  wolf: { L: 0.95, H: 0.8, top: 1.16, long: 1.63 },
  fox: { L: 0.45, H: 0.38, top: 0.566, long: 0.953 },
  cat: { L: 0.34, H: 0.26, top: 0.427, long: 0.596 },
  kitten: { L: 0.16, H: 0.14, top: 0.207, long: 0.234 },
  tiger: { L: 1.45, H: 1, top: 1.23, long: 2.85 },
  lion: { L: 1.7, H: 1.1, top: 1.45, long: 3.27 },
  cheetah: { L: 1.12, H: 0.78, top: 0.99, long: 2.19 },
  bear: { L: 1.65, H: 1.05, top: 1.26, long: 2.19 },
  'polar bear': { L: 2.25, H: 1.35, top: 1.55, long: 2.99 },
  elephant: { L: 3.6, H: 3.1, top: 3.61, long: 5.42 },
  'baby elephant': { L: 1, H: 1, top: 1.18, long: 1.49 },
  giraffe: { L: 2.4, H: 3, top: 5.31, long: 3.91 },
  rhino: { L: 3, H: 1.75, top: 1.82, long: 4.09 },
  hippo: { L: 2.9, H: 1.5, top: 1.59, long: 3.91 },
  camel: { L: 2.1, H: 1.85, top: 2.68, long: 3.01 },
  kangaroo: { L: 0.9, H: 1.1, top: 1.76, long: 2.11 },
  rabbit: { L: 0.25, H: 0.18, top: 0.342, long: 0.374 },
  mouse: { L: 0.07, H: 0.042, top: 0.0508, long: 0.145 },
  squirrel: { L: 0.13, H: 0.14, top: 0.256, long: 0.284 },
  ostrich: { L: 1.1, H: 1.35, top: 2.41, long: 1.71 },
  chicken: { L: 0.3, H: 0.3, top: 0.51, long: 0.481 },
  duck: { L: 0.36, H: 0.25, top: 0.397, long: 0.571 },
  crocodile: { L: 1.4, H: 0.45, top: 0.475, long: 3.57 },
  tortoise: { L: 0.28, H: 0.16, top: 0.164, long: 0.367 },
};

/* ── what a phrase calls an animal ── */
const ALIAS = Object.fromEntries(Object.entries({
  cow: 'cattle calf calves heifer friesian holstein', bull: 'ox oxen bullock buffalo bison steer', horse: 'racehorse stallion mare gelding thoroughbred carthorse steed', pony: 'foal colt filly shetland', donkey: 'mule burro', sheep: 'ewe ram', goat: 'billy nanny ibex',
  pig: 'hog sow boar swine', piglet: 'piggy', deer: 'stag doe fawn reindeer caribou elk moose buck hart', antelope: 'gazelle impala springbok wildebeest gnu oryx kudu', kangaroo: 'wallaby roo', camel: 'dromedary', dog: 'hound labrador terrier spaniel greyhound collie retriever poodle alsatian beagle sheepdog dalmatian husky whippet', puppy: 'pup doggy',
  cat: 'tomcat tabby', kitten: 'kitty', cheetah: 'leopard jaguar panther puma lynx cougar', lion: 'lioness', wolf: 'wolves coyote jackal', fox: 'vixen', bear: 'grizzly', rabbit: 'hare bunny', mouse: 'mice rat gerbil vole shrew hamster', elephant: 'mammoth', rhino: 'rhinoceros', hippo: 'hippopotamus hippopotami',
  ostrich: 'emu rhea', chicken: 'hen rooster cockerel', duck: 'mallard drake duckling', crocodile: 'croc alligator caiman', tortoise: 'turtle terrapin',
}).flatMap(([k, v]) => v.split(' ').map((w) => [w, k])));
const BABY = { elephant: 'baby elephant', sheep: 'lamb', dog: 'puppy', cat: 'kitten', pig: 'piglet', horse: 'pony' };
const NOT = /\b(teddy|toy|stuffed|computer|wireless|hot|rocking|clothes|sea|guinea|rubber|plastic|wooden|china|cuddly|gummy|water|vaulting|pommel)\b/;
/** The table's noun for "cows", "a baby elephant", "a dog on a lead", "the racehorse" — or null: a teddy bear is not a bear. */
export function animalFor(phrase) {
  let s = String(phrase ?? '').toLowerCase().replace(/[^a-z]+/g, ' ').trim(); if (!s) return null;
  s = s.replace(/^(an?|the|some|two|three|four|his|her|its|their|my)\s+/, '').replace(/^(herd|flock|pack|pride|pair|group|team|couple|litter) of\s+/, '').split(/\b(?:on|in|at|with|from|of|that|which|who|and|by|to|running|standing|walking|sitting|jumping|leaping|moving|galloping|trotting)\b/)[0].trim(); if (!s || NOT.test(s)) return null;
  const last = s.split(' ').at(-1), own = (w) => (Object.hasOwn(ANIMALS, w) ? w : Object.hasOwn(ALIAS, w) ? ALIAS[w] : null), k = /\bpolar bears?$/.test(s) ? 'polar bear' : own(last) || own(last.replace(/s$/, '')) || own(last.replace(/es$/, '')) || own(last.replace(/ies$/, 'y'));
  if (last === 'cub' || last === 'cubs') return /\blion\b/.test(s) ? 'lion' : /\btiger\b/.test(s) ? 'tiger' : /\bfox\b/.test(s) ? 'fox' : /\bwolf\b/.test(s) ? 'wolf' : /\bcheetah\b/.test(s) ? 'cheetah' : /\bpolar\b/.test(s) ? 'polar bear' : 'bear';
  return k && /\b(baby|young|little|newborn|infant)\b/.test(s) ? BABY[k] || k : k;
}
