// breaking.js — what a thing does when it breaks: the pieces, and where each one is at every moment after.
// One calculation for both pictures (js/render/breaks3d.js and js/render/breaks2d.js), so the 2D and the 3D show the same
// break. The engine's own motion is untouched by it: what it found stands, and this begins where the blow is struck.
// Each piece is a projectile of its own: thrown out by the blow, falling at g, one bounce, a slide, and still. No DOM.

const fin = Number.isFinite, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
export const rng = (s0) => { let s = s0 | 0 || 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

/** what a thing that splats has in it, where that is not its own colour */
export const INSIDE = (is) => { const w = String(is || '').toLowerCase(); return /\begg\b/.test(w) ? '#f2b21c' : /water ?melon|tomato|strawberr|cherr/.test(w) ? '#d8323a' : /\b(?:water|ice)\b/.test(w) ? '#8fd0ea' : /pumpkin|orange|peach/.test(w) ? '#ee8a24' : /paint/.test(w) ? null : null; };

/** how long after the blow the film runs on: until the pieces are down, and a moment to look at them */
export const AFTER = 1.5;

/** One piece: from p (its middle) at velocity v, over a floor at y = floor. at(t) → { p, turn (0…1 of its spin), down }. */
export function thrown(p, v, { g = 9.8, floor = 0, lift = 0, e = 0.28, mu = 0.55 } = {}) {
  const y0 = Math.max(0, p[1] - floor - lift), G = Math.max(g, 0.5), t1 = (v[1] + Math.sqrt(v[1] * v[1] + 2 * G * y0)) / G;
  const hit = Math.max(0, G * t1 - v[1]), up = e * hit, t2 = (2 * up) / G, k = 0.6;   // (the bounce keeps e of the fall, and k of the speed along)
  const vx = v[0] * k, vz = v[2] * k, along = Math.hypot(vx, vz), t3 = along / (mu * G), a = [p[0] + v[0] * t1, p[2] + v[2] * t1], b = [a[0] + vx * t2, a[1] + vz * t2];
  return { rest: t1 + t2 + t3, at(t) {
    if (t <= 0) return { p: [...p], turn: 0, down: false };
    if (t < t1) return { p: [p[0] + v[0] * t, floor + lift + y0 + v[1] * t - 0.5 * G * t * t, p[2] + v[2] * t], turn: t, down: false };
    if (t < t1 + t2) { const q = t - t1; return { p: [a[0] + vx * q, floor + lift + up * q - 0.5 * G * q * q, a[1] + vz * q], turn: t1 + q * 0.5, down: false }; }
    const q = Math.min(t3, t - t1 - t2), s = along > 0 ? q - (mu * G * q * q) / (2 * along) : 0;
    return { p: [b[0] + vx * s, floor + lift, b[1] + vz * s], turn: t1 + t2 * 0.5, down: true };
  } };
}

/** The velocity a piece leaves with: out from the middle of what broke, and some of what it had. `out` is the unit way from the middle. */
export function blown(out, v, r, how = 'shatter') {
  const sp = Math.hypot(v[0], v[1], v[2] || 0), kick = { shatter: 0.34, pop: 0.9, burst: 1, splat: 0.16, bricks: 0.3 }[how] ?? 0.34, s = Math.min(7, 0.5 + kick * Math.max(sp, 1.5)) * (0.45 + 0.8 * r());
  return [out[0] * s + v[0] * 0.45, Math.abs(out[1]) * s * 0.75 + Math.abs(v[1]) * 0.12 * r(), out[2] * s + (v[2] || 0) * 0.45];
}

/** n middles for the pieces of a thing of this size, spread through it (a point belongs to the nearest): the break itself */
export function seeds(size, n = 26, seed = 11) {
  const r = rng(seed); return Array.from({ length: n }, () => [(r() - 0.5) * size[0], r() * size[1], (r() - 0.5) * size[2]]);
}

/**
 * A pane struck at (z0, y0), W wide and H tall, z from −W/2 and y from 0: glass cracks in spokes from the blow and rings
 * round it; a brick wall goes brick by brick. → pieces [{ poly: [[z, y]…], mid: [z, y], far (from the blow), stays }]
 */
export function paneBits({ W, H, z0 = 0, y0 = H / 2, is = 'glass', hole = Infinity, seed = 5 }) {
  const r = rng(seed), out = [];
  if (is === 'brick') {
    const bw = 0.225, bh = 0.075, rows = Math.max(1, Math.round(H / bh)), h = H / rows;
    for (let j = 0; j < rows; j++) for (let z = -W / 2 - (j % 2 ? bw / 2 : 0); z < W / 2 - 1e-6; z += bw) {
      const a = Math.max(z, -W / 2), b = Math.min(z + bw, W / 2); if (b - a < 0.03) continue; const m = [(a + b) / 2, (j + 0.5) * h], far = Math.hypot(m[0] - z0, m[1] - y0);
      // (what stood on the hole comes down with it: the bricks over it, narrowing as they go up)
      const over = m[1] > y0 && Math.abs(m[0] - z0) < hole * (1 - (m[1] - y0) / (hole * 2.4)), stays = far > hole * (0.86 + 0.28 * r()) && !over; out.push({ poly: [[a, j * h], [b, j * h], [b, (j + 1) * h], [a, (j + 1) * h]], mid: m, far, stays });
    }
    return out;
  }
  // spokes and rings, jittered, each cell cut to the frame
  const spokes = 15, rings = [0, 0.05, 0.13, 0.26, 0.46, 0.78, 1.25, 2, 3.2, 5, 8], ang = Array.from({ length: spokes }, (_, i) => ((i + (r() - 0.5) * 0.7) / spokes) * TAU), P = rings.map((R) => ang.map((a) => { const q = R * (1 + (r() - 0.5) * 0.3); return [z0 + q * Math.cos(a), y0 + q * Math.sin(a)]; }));
  for (let i = 1; i < rings.length; i++) for (let j = 0; j < spokes; j++) {
    const k = (j + 1) % spokes, cell = [P[i - 1][j], P[i][j], P[i][k], ...(i > 1 ? [P[i - 1][k]] : [])], poly = clip(cell, W, H); if (poly.length < 3) continue;
    const mid = [0, 1].map((d) => poly.reduce((s, q) => s + q[d], 0) / poly.length), far = Math.hypot(mid[0] - z0, mid[1] - y0), edge = poly.some(([z, y]) => Math.abs(Math.abs(z) - W / 2) < 1e-6 || y < 1e-6 || y > H - 1e-6);
    out.push({ poly, mid, far, stays: edge && far > 0.3 && r() < 0.3 });
  }
  return out;
}
/** a polygon cut to the pane (Sutherland and Hodgman) */
function clip(poly, W, H) {
  let P = poly; for (const [d, lim, s] of [[0, -W / 2, 1], [0, W / 2, -1], [1, 0, 1], [1, H, -1]]) {
    const inside = (q) => (q[d] - lim) * s >= -1e-9, Q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ia = inside(a), ib = inside(b); if (ia) Q.push(a); if (ia !== ib) { const u = (lim - a[d]) / (b[d] - a[d]); Q.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } }
    P = Q; if (!P.length) break; }
  return P;
}
/** how a pane's piece goes, struck at speed v along x: what is near the blow is carried on with it, what is further only drops */
export function paneThrown(bit, { x, y0 = 0, z0, yHit, v, g, floor = 0, r, is = 'glass' }) {
  const sp = Math.abs(v), way = Math.sign(v) || 1, near = Math.exp(-bit.far / (is === 'brick' ? 0.7 : 0.42)), push = way * sp * (is === 'brick' ? 0.34 : 0.5) * (near * (0.6 + 0.5 * r()) + 0.05), out = clamp(sp * 0.16, 0.25, 2.2) * near, d = Math.max(bit.far, 0.05);
  return { from: bit.far / (is === 'brick' ? 14 : 30), ...thrown([x, y0 + bit.mid[1], bit.mid[0]], [push, ((y0 + bit.mid[1] - yHit) / d) * out + 0.5 * near * r(), ((bit.mid[0] - z0) / d) * out], { g, floor, lift: is === 'brick' ? 0.04 : 0.008, e: is === 'brick' ? 0.12 : 0.22 }) };
}

const NOT = /\b(?:does ?n[o']t|doesn't|without|never|not) (?:break|shatter|smash|crack|burst)|\b(?:bounces?|rebounds?|caught|unbroken|unbreakable)\b/i;
const SAID = /\b(?:shatter(?:s|ed|ing)?|smash(?:es|ed|ing)?|break(?:s|ing)?|breaks up|broken?|burst(?:s|ing)?|splat(?:s|ted)?|explod(?:es|ed|ing)|pops?|(?:falls?|goes|comes) to (?:bits|pieces))\b/i;
/** does this thing break when it comes down? by what it is made of, and by what the words say of it → 'shatter' | 'splat' | 'pop' | null */
export function breaksOf(spec, words) {
  const w = String(words || ''); if (NOT.test(w)) return null;
  if (spec?.breaks && spec.breaks !== 'crack') return spec.breaks;
  return SAID.test(w) && !/\b(?:window|glass door|wall|ice|string|rope|branch|record)\b/i.test(w) ? 'shatter' : null;
}

/** when and where a thing breaks, and how: as it lands, or where the question has it go off (thing.bursts: 'top', or a time)
 *  → { t, p, v, how, floor, air } | null. `first` is the spec of the thing, for what it is made of. */
export function blowOf(run, id, { spec = null, thing = null, words = '' } = {}) {
  const b = run?.bodies?.[id]; if (!b?.at) return null;
  const how = thing?.breaks || breaksOf(spec, words), last = b.segs?.at(-1)?.t1, end = fin(last) ? last : run.end;
  if (thing?.bursts != null) {
    let t = +thing.bursts; if (!fin(t)) { t = 0; let top = -Infinity; for (let i = 0; i <= 400; i++) { const y = b.at((end * i) / 400)?.p?.[1]; if (y > top + 1e-9) { top = y; t = (end * i) / 400; } } }
    const s = b.at(Math.min(t, end)); return s && { t, p: [...s.p], v: [...s.v], how: how === 'pop' ? 'pop' : 'burst', floor: 0, air: true };
  }
  if (!how || how === 'crack') return null;
  const e = (run.events || []).find((q) => q.body === id && q.kind === 'lands' && fin(q.t) && Math.hypot(...(q.v || [0, 9])) > 1.2);
  return e && e.p.every(fin) ? { t: e.t, p: [...e.p], v: [...(e.v || [0, -4, 0])], how, floor: e.p[1], air: false } : null;
}

/** two that crash head-on (scene.crash): when and where they meet → { t, p, v: [left's, right's], ids } | null */
export function crashOf(S, run) {
  if (!S?.crash) return null; const ids = Object.keys(run.bodies); if (ids.length !== 2) return null;
  const x = (id, t) => run.bodies[id].at(t)?.p?.[0], [l, r] = x(ids[0], 0) <= x(ids[1], 0) ? ids : [ids[1], ids[0]], met = (t) => x(l, t) >= x(r, t) - 1e-9;
  let a = 0, z = 1; while (z < 4000 && !met(z)) z *= 2; if (!met(z)) return null; for (let i = 0; i < 60; i++) { const m = (a + z) / 2; if (met(m)) z = m; else a = m; }
  return { t: z, p: [...run.bodies[l].at(a).p], v: [run.bodies[l].at(a).v[0], run.bodies[r].at(a).v[0]], ids: [l, r] };
}
/** the bits thrown out of a crash: glass and trim, from where the two fronts touch */
export function crashBits(c, { g = 9.8, n = 90, seed = 23 } = {}) {
  const r = rng(seed), hard = clamp((Math.abs(c.v[0]) + Math.abs(c.v[1])) / 25, 0.3, 1.6);
  return Array.from({ length: n }, () => ({ size: 0.02 + 0.07 * r() * r(), glass: r() < 0.65, ...thrown([c.p[0] + (r() - 0.5) * 0.4, c.p[1] + 0.35 + 0.6 * r(), (r() - 0.5) * 1.5], [(r() - 0.5) * 7 * hard + (c.v[0] + c.v[1]) * 0.2, (0.6 + 3.2 * r()) * hard, (r() - 0.5) * 6 * hard], { g, floor: c.p[1], lift: 0.01 }) }));
}
