// scene/engine.js — the step-by-step engine: any motion as a chain of stages.
//
// The draw-anything plan (design/research/draw-anything-plan.md, E3). A scene is
// bodies, each with a list of STEPS; a step runs until an event the engine finds
// (it lands, it reaches the bottom, the string goes slack, it stops) and hands
// its end state to the next. A car is a body that drives; a ball in it is a body
// that RIDES the car, then is RELEASED with the car's velocity plus the throw.
//
// 3D from the start: x along the motion, y up, z across (towards the viewer). The
// surfaces are lines in x–y, running across in z, so a ball thrown sideways out
// of a car window lands on the road beside it.
//
// Every step is solved in closed form where the A-level model has one (flight,
// slide, spring, drive); a swing on a string or rod is integrated for its
// TIMES (RK4, checked to 1e-9) while its speeds come from energy, exactly as a
// mark scheme finds them. Nothing here draws (rule 4: only js/core and this
// engine calculate).
//
// world = {
//   g: 9.8,
//   surfaces: [{ id, x1, y1, x2, y2, mu? }],       lines a body lands on or slides along
//   links:    { id: { kind: 'string'|'rod', pivot: [x,y,z], L } | { kind: 'spring', k } },
//   bodies:   { id: { m, p: [x,y,z], v: [x,y,z], steps: [ … ] } },
// }
// steps (each ends on its `until`; the last runs on to the end of the scene):
//   { kind: 'drive', a?: [x,y,z], until? }                  a vehicle: its own motion, no gravity
//   { kind: 'ride', on: bodyId, until? }                    carried: keeps its offset from that body
//   { kind: 'release', throw?: [x,y,z] }                    let go: v = the carrier's v + the throw
//   { kind: 'fly', until? }                                 free under gravity; by default until it lands
//   { kind: 'slide', on: surfaceId, mu?, until? }           along a surface, with friction
//   { kind: 'swing', link, until }                          on a string or a rod about its pivot
//   { kind: 'spring', link, mu? }                           into a spring, to its greatest compression
//   { kind: 'collide', with: bodyId, e }                    an impact along the line of motion
//   { kind: 'follow', on: surfaceId, mu? }                  along the course: slides on, round each join, off each edge, back down a slope it cannot climb
//   { kind: 'bounce', e }                                   off the surface it last landed on (smooth: e on the normal part only)
//   { kind: 'wait', until? }                                at rest, or hanging still
// untils: { t } at a time · { hit: [surfaceIds] | 'any' } · { top: true } · { y, dir } ·
//         { end: true } (end of the surface) · { bottom } · { turn } (speed zero on a swing) ·
//         { angle } (degrees from straight down) · { hitBy: bodyId } (a wait, until struck) ·
//         { meets: bodyId, lift? } (a fly, until it comes down onto that body's floor, `lift` above its point)

const EPS = 1e-9;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const v3 = (a) => [a?.[0] ?? 0, a?.[1] ?? 0, a?.[2] ?? 0];

export const vec = { add, sub, mul, dot, len };

/** a failure the reader can be told about: a code, where, and what would mend it */
const fail = (code, where, hint) => ({ ok: false, error: { code, where, hint } });

/** every root of a t² + b t + c = 0 with t > lo, in order */
function roots(a, b, c, lo = EPS) {
  if (Math.abs(a) < 1e-14) { if (Math.abs(b) < 1e-14) return []; const t = -c / b; return t > lo ? [t] : []; }
  const d = b * b - 4 * a * c;
  if (d < 0) return [];
  const s = Math.sqrt(d), q = -0.5 * (b + Math.sign(b || 1) * s);
  return [q / a, q !== 0 ? c / q : -b / a].filter((t) => t > lo).sort((x, y) => x - y);
}

/** the smallest root of a t² + b t + c = 0 with t > lo, or null */
function firstRoot(a, b, c, lo = EPS) {
  if (Math.abs(a) < 1e-14) {
    if (Math.abs(b) < 1e-14) return null;
    const t = -c / b;
    return t > lo ? t : null;
  }
  const d = b * b - 4 * a * c;
  if (d < 0) return null;
  const s = Math.sqrt(d);
  // the stable pair of roots
  const q = -0.5 * (b + Math.sign(b || 1) * s);
  const r = [q / a, q !== 0 ? c / q : -b / a].filter((t) => t > lo).sort((x, y) => x - y);
  return r.length ? r[0] : null;
}

// ---------------------------------------------------------------- the steps

/** free flight: p + vt − ½gt² (y up). The landing is the first surface its path crosses. */
function fly(st, step, W, tl) {
  const g = W.g, { p, v } = st;
  const at = (t) => ({ p: [p[0] + v[0] * t, p[1] + v[1] * t - 0.5 * g * t * t, p[2] + v[2] * t], v: [v[0], v[1] - g * t, v[2]] });
  const u = step.until || { hit: 'any' };
  let T = null, ev = null, surf = null;
  if (fin(u.t)) { T = u.t - st.t; ev = 'time'; }
  else if (fin(u.dt)) { T = u.dt; ev = 'time'; }   // (for so long, from when this stage begins)
  else if (u.top) {
    if (!(v[1] > EPS)) return fail('no-top', step, 'It is not moving upwards, so it has no top to reach.');
    T = v[1] / g; ev = 'top';
  } else if (fin(u.y)) {
    // reaches a height: going up or coming down
    const roots = [];
    const a = -0.5 * g, b = v[1], c = p[1] - u.y, d = b * b - 4 * a * c;
    if (d >= 0) for (const s of [-1, 1]) { const t = (-b + s * Math.sqrt(d)) / (2 * a); if (t > EPS) roots.push(t); }
    roots.sort((x, y) => x - y);
    const want = u.dir === 'up' ? roots.find((t) => at(t).v[1] > 0) : u.dir === 'down' ? roots.find((t) => at(t).v[1] < 0) : roots[0];
    if (want == null) return fail('never-reaches', step, `It never reaches a height of ${u.y} m.`);
    T = want; ev = 'height';
  } else if (u.meets) {
    // down onto a moving floor: a lift's, a train's, a truck's bed (the host's point, `lift` above it)
    const host = tl?.[u.meets];
    if (!host) return fail('unknown-body', step, `There is nothing called “${u.meets}” to land on.`);
    const lift = fin(u.lift) ? u.lift : 0;
    const f = (T) => { const h = sample(host, st.t + T); return h ? at(T).p[1] - h.p[1] - lift : null; };
    let lo = 1e-6, flo = f(lo), hit = null;
    for (let i = 1; i <= 40000 && hit == null; i++) {
      const T = i * 0.005, fT = f(T);
      if (fT == null) break;
      if (flo != null && flo > 0 && fT <= 0) hit = [lo, T];
      lo = T; flo = fT;
    }
    if (!hit) return fail('never-meets', step, `It never comes down onto “${u.meets}”.`);
    let [a, b] = hit;
    for (let k = 0; k < 100; k++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
    T = (a + b) / 2; ev = 'lands'; surf = u.meets;
  } else {
    const ids = u.hit === 'any' || !u.hit ? null : [].concat(u.hit);
    for (const s of W.surfaces) {
      if (ids && !ids.includes(s.id)) continue;
      const nx = -(s.y2 - s.y1), ny = s.x2 - s.x1;
      const f0 = nx * (p[0] - s.x1) + ny * (p[1] - s.y1);
      // f(t) = f0 + (nx vx + ny vy) t − ½ ny g t²
      // every time its path crosses the surface's line: the first inside the surface is where it meets it
      for (const t of roots(-0.5 * ny * g, nx * v[0] + ny * v[1], f0, Math.abs(f0) < 1e-9 ? 1e-6 : EPS)) {
        const q = at(t).p, L2 = ny * ny + nx * nx;
        const sAlong = ((q[0] - s.x1) * (s.x2 - s.x1) + (q[1] - s.y1) * (s.y2 - s.y1)) / L2;
        if (sAlong < -1e-9 || sAlong > 1 + 1e-9) continue;
        if (T == null || t < T) { T = t; surf = s.id; }
        break;
      }
    }
    if (T == null) return fail('never-lands', step, 'Its path never meets a surface: give the ground, or what it lands on.');
    ev = 'lands';
  }
  const end = at(T);
  return { ok: true, seg: { kind: 'fly', t0: st.t, t1: st.t + T, at: (t) => at(t - st.t) }, end: { t: st.t + T, ...end }, event: { kind: ev, on: surf } };
}

/** a vehicle's own motion: constant acceleration, no gravity (it is held by the road) */
function drive(st, step, W) {
  const a = v3(step.a), { p } = st;
  // a stage with its own heading turns the motion onto it, keeping the speed along it: a plane's
  // wheels touching the runway keep its speed along the ground and lose its sink
  // (a leg said to be at a speed of its own — 300 m in 40 s, a rest, then 500 m in 60 s — is at that speed)
  const v = fin(step.speed) && step.dir ? mul(v3(step.dir), step.speed) : step.along ? mul(v3(step.along), dot(st.v, v3(step.along))) : st.v;
  const at = (t) => ({ p: add(add(p, mul(v, t)), mul(a, 0.5 * t * t)), v: add(v, mul(a, t)) });
  const u = step.until || {};
  let T = Infinity, ev = null, surf = null;
  if (fin(u.t)) { T = u.t - st.t; ev = 'time'; }
  else if (fin(u.dt)) { T = u.dt; ev = 'time'; }   // (for so long, from when this stage begins)
  else if (u.stop) {
    const s = len(v), along = s ? -dot(a, v) / s : 0;
    if (!(along > EPS)) return fail('never-stops', step, 'It is not slowing down, so it never stops.');
    T = s / along; ev = 'stops';
  } else if (fin(u.y)) {
    // down (or up) to a height: the first time it gets there
    const T0 = roots(0.5 * a[1], v[1], p[1] - u.y, 1e-9)[0];
    if (T0 == null) return fail('never-reaches', step, `It never reaches a height of ${u.y} m.`);
    T = T0; ev = Math.abs(u.y) < 1e-9 && v[1] < 0 ? 'lands' : 'height';   // (down to the ground: it touches down)
  } else if (fin(u.dist)) {
    // so far along its way
    const s = len(v), along = s ? dot(a, v) / s : len(a);
    const T0 = Math.abs(along) < 1e-12 ? (s > 0 ? u.dist / s : null) : roots(0.5 * along, s, -u.dist, 1e-9)[0];
    if (T0 == null) return fail('never-reaches', step, `It stops before it has gone ${u.dist} m.`);
    T = T0; ev = 'distance';
  } else if (u.hit) {
    // on until it comes down onto something (a parachutist to the ground): the first surface its path crosses; if it never does, for ever
    for (const s of W?.surfaces || []) {
      const nx = -(s.y2 - s.y1), ny = s.x2 - s.x1, f0 = nx * (p[0] - s.x1) + ny * (p[1] - s.y1);
      for (const t of roots(0.5 * (nx * a[0] + ny * a[1]), nx * v[0] + ny * v[1], f0, Math.abs(f0) < 1e-9 ? 1e-6 : EPS)) {
        const q = at(t).p, k = ((q[0] - s.x1) * (s.x2 - s.x1) + (q[1] - s.y1) * (s.y2 - s.y1)) / (nx * nx + ny * ny);
        if (k < -1e-9 || k > 1 + 1e-9) continue;
        if (!(t > T)) { T = t; surf = s.id; ev = 'lands'; }
        break;
      }
    }
  }
  const seg = { kind: 'drive', t0: st.t, t1: st.t + T, at: (t) => at(t - st.t) };
  // (a stage may name the moment it ends: a plane's run along the runway ends as it "lifts off")
  const kind = typeof step.name === 'string' && ev ? step.name : ev, was = kind === ev ? {} : { was: ev };
  return { ok: true, seg, end: fin(T) ? { t: st.t + T, ...at(T) } : null, event: kind && { kind, ...was, ...(surf ? { on: surf } : {}) } };
}

/** carried by another body: the same offset from it all the way */
function ride(st, step, W, tl) {
  const host = tl[step.on];
  if (!host) return fail('unknown-body', step, `There is nothing called “${step.on}” to ride on.`);
  const h0 = sample(host, st.t);
  if (!h0) return fail('host-ended', step, `“${step.on}” is not there yet at that time.`);
  const off = sub(st.p, h0.p);
  const at = (t) => { const h = sample(host, t); return { p: add(h.p, off), v: h.v }; };
  const u = step.until || {};
  const T = fin(u.t) ? u.t : Infinity;
  if (T < st.t - EPS) return fail('time-past', step, 'It is let go before it gets on.');
  return { ok: true, seg: { kind: 'ride', on: step.on, t0: st.t, t1: T, at }, end: fin(T) ? { t: T, ...at(T) } : null, event: fin(T) ? { kind: 'time' } : null };
}

/** along a straight surface, gravity along it and friction against the motion */
function slide(st, step, W) {
  const s = W.surfaces.find((x) => x.id === step.on);
  if (!s) return fail('unknown-surface', step, `There is no surface called “${step.on}”.`);
  const g = W.g, mu = fin(step.mu) ? step.mu : fin(s.mu) ? s.mu : 0;
  let d = [s.x2 - s.x1, s.y2 - s.y1, 0];
  const L = len(d); d = mul(d, 1 / L);
  // which way along it: the way it is moving, or downhill from rest
  // arriving from another slide, its speed carries round the join, along this surface
  const sp = len(st.v), along = dot(st.v, d);
  let u0 = step.keepSpeed !== false && st.from === 'slide' && sp > EPS ? Math.sign(along || 1) * sp : along;
  if (Math.abs(u0) < 1e-9) { if (d[1] > 0) d = mul(d, -1); u0 = 0; } else if (u0 < 0) { d = mul(d, -1); u0 = -u0; }
  const down = -g * d[1], fric = mu * g * Math.abs(d[0]);
  if (u0 === 0 && !(down > fric + 1e-12)) {
    // friction holds it
    const at = () => ({ p: st.p.slice(), v: [0, 0, 0] });
    return { ok: true, seg: { kind: 'slide', t0: st.t, t1: Infinity, at }, end: null, event: { kind: 'held' } };
  }
  const a = down - fric;
  // distance to the end it is heading for
  const endPt = dot(d, [s.x2 - s.x1, s.y2 - s.y1, 0]) > 0 ? [s.x2, s.y2, st.p[2]] : [s.x1, s.y1, st.p[2]];
  const toEnd = dot(sub(endPt, st.p), d);
  const at = (t) => { const tt = Math.max(0, t - st.t), sp = u0 + a * tt; return { p: add(st.p, mul(d, u0 * tt + 0.5 * a * tt * tt)), v: mul(d, sp) }; };
  const u = step.until || { end: true };
  let T, ev;
  const tStop = a < 0 ? u0 / -a : Infinity;
  const tEnd = toEnd <= 1e-12 ? 0 : firstRoot(0.5 * a, u0, -toEnd, 0);
  if (fin(u.dist)) {
    const tD = firstRoot(0.5 * a, u0, -u.dist, 0);
    if (tD == null || tD > tStop) return fail('stops-short', step, `It stops after ${(u0 * u0 / (2 * -a)).toPrecision(3)} m, before going ${u.dist} m.`);
    T = tD; ev = 'distance';
  } else if (tEnd != null && tEnd <= tStop) { T = tEnd; ev = u.top && Math.abs(s.y2 - s.y1) > EPS ? 'top' : 'end'; }   // (up to the top of a ramp: it is at the top)
  else { T = tStop; ev = 'stops'; }
  return { ok: true, seg: { kind: 'slide', on: s.id, t0: st.t, t1: st.t + T, at, a, d }, end: { t: st.t + T, ...at(st.t + T), from: 'slide' }, event: { kind: ev, on: s.id } };
}

/** on a string or rod about a pivot: θ from straight down, in the x–y plane */
function swing(st, step, W) {
  const k = W.links[step.link];
  if (!k || (k.kind !== 'string' && k.kind !== 'rod')) return fail('unknown-link', step, `There is no string or rod called “${step.link}”.`);
  const g = W.g, P = k.pivot, r = sub(st.p, P);
  const L = fin(k.L) ? k.L : Math.hypot(r[0], r[1]);
  if (Math.abs(Math.hypot(r[0], r[1]) - L) > 1e-6 * Math.max(1, L)) return fail('not-on-link', step, 'It does not start at the end of its string.');
  const th0 = Math.atan2(r[0], -r[1]);
  const tan = [Math.cos(th0), Math.sin(th0), 0];
  const w0 = dot(st.v, tan) / L;
  const f = (th) => -(g / L) * Math.sin(th);
  const u = step.until || {};
  const target = fin(u.angle) ? (u.angle * Math.PI) / 180 : u.bottom ? 0 : u.top ? Math.PI * Math.sign(w0 || 1) : null;
  // integrate until the event, keeping samples for drawing (θ, ω at each step)
  const period = 2 * Math.PI * Math.sqrt(L / g), dt = period / 20000;
  let th = th0, w = w0, t = 0;
  const S = [[0, th, w]];
  let ev = null, T = null;
  const tension = (th1, w1) => L * w1 * w1 + g * Math.cos(th1);   // per unit mass: T/m
  for (let n = 0; n < 2e6; n++) {
    // RK4 on (θ, ω)
    const k1t = w, k1w = f(th);
    const k2t = w + 0.5 * dt * k1w, k2w = f(th + 0.5 * dt * k1t);
    const k3t = w + 0.5 * dt * k2w, k3w = f(th + 0.5 * dt * k2t);
    const k4t = w + dt * k3w, k4w = f(th + dt * k3t);
    const th1 = th + (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t), w1 = w + (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
    let hit = null;
    if (target != null && (th - target) * (th1 - target) <= 0 && th1 !== th) hit = (target - th) / (th1 - th);
    else if (u.turn && w * w1 < 0) hit = w / (w - w1);
    else if (k.kind === 'string' && tension(th1, w1) < 0 && tension(th, w) >= 0) {
      const a0 = tension(th, w), a1 = tension(th1, w1); hit = a0 / (a0 - a1); ev = 'slack';
    }
    if (hit != null) {
      T = t + hit * dt;
      const thE = th + hit * (th1 - th);
      // the speed at the event from energy, as a mark scheme has it
      const v2 = w0 * w0 * L * L + 2 * g * L * (Math.cos(thE) - Math.cos(th0));
      const wE = Math.sign(w + hit * (w1 - w) || w0 || 1) * (u.turn ? 0 : Math.sqrt(Math.max(0, v2)) / L);
      S.push([T, thE, wE]);
      ev = ev || (u.turn ? 'turn' : u.bottom ? 'bottom' : u.top ? 'top' : 'angle');
      break;
    }
    th = th1; w = w1; t += dt; S.push([t, th, w]);
    if (t > 50 * period) break;
  }
  if (T == null) return fail('never-reaches', step, 'On its string it never reaches that point: it does not have the speed.');
  const pos = (th1) => [P[0] + L * Math.sin(th1), P[1] - L * Math.cos(th1), st.p[2]];
  const at = (tt) => {
    const x = Math.min(Math.max(tt - st.t, 0), T);
    let i = Math.min(S.length - 2, Math.max(0, Math.floor((x / T) * (S.length - 1))));
    while (i > 0 && S[i][0] > x) i--;
    while (i < S.length - 2 && S[i + 1][0] < x) i++;
    const [ta, a1, b1] = S[i], [tb, a2, b2] = S[i + 1], q = tb > ta ? (x - ta) / (tb - ta) : 0;
    const thx = a1 + q * (a2 - a1), wx = b1 + q * (b2 - b1);
    return { p: pos(thx), v: [L * wx * Math.cos(thx), L * wx * Math.sin(thx), st.v[2]], theta: thx };
  };
  const end = at(st.t + T);
  return { ok: true, seg: { kind: 'swing', link: step.link, t0: st.t, t1: st.t + T, at, pivot: P, L }, end: { t: st.t + T, p: end.p, v: end.v }, event: { kind: ev, theta: (S[S.length - 1][1] * 180) / Math.PI, tension: tension(S[S.length - 1][1], S[S.length - 1][2]) } };
}

/** into a spring along its line of motion, on the level: m x'' = −kx − μmg, to the greatest compression */
function spring(st, step, W, tl, B) {
  const k = W.links[step.link];
  if (!k || k.kind !== 'spring' || !(k.k > 0)) return fail('unknown-link', step, `There is no spring called “${step.link}” with a stiffness.`);
  const u0 = len(st.v);
  if (!(u0 > EPS)) return fail('not-moving', step, 'It reaches the spring at rest, so the spring is not compressed.');
  const d = mul(st.v, 1 / u0), m = B.m ?? 1, g = W.g, mu = fin(step.mu) ? step.mu : 0;
  // along its line into the spring: x'' = −(k/m)x + A, where A is gravity along the line less friction against the motion
  const w = Math.sqrt(k.k / m), A = -g * d[1] - mu * g * Math.hypot(d[0], d[2]), s0 = A / (w * w);
  const T = Math.atan2(u0, -s0 * w) / w;
  const x = (tt) => s0 - s0 * Math.cos(w * tt) + (u0 / w) * Math.sin(w * tt);
  const xv = (tt) => s0 * w * Math.sin(w * tt) + u0 * Math.cos(w * tt);
  const xmax = s0 + Math.hypot(s0, u0 / w);
  // and back out, if asked: friction now the other way; it leaves where the spring is at its natural length
  let T2 = 0, back = null, vOut = 0, leaves = false;
  if (step.until === 'leaves' || step.until?.leaves) {
    const Bk = -g * d[1] + mu * g * Math.hypot(d[0], d[2]), sB = Bk / (w * w);
    if (-w * w * xmax + Bk < 0) {
      const amp = xmax - sB, c = -sB / amp;
      if (c >= -1 && c <= 1) { T2 = Math.acos(c) / w; vOut = -amp * w * Math.sin(w * T2); leaves = true; }
      else T2 = Math.PI / w;   // (it stops before the spring lets it go)
      back = (tt) => ({ x: sB + amp * Math.cos(w * tt), v: -amp * w * Math.sin(w * tt) });
    }
  }
  const at = (t) => {
    const tt = Math.max(t - st.t, 0);
    if (tt <= T || !back) { const q = Math.min(tt, T); return { p: add(st.p, mul(d, x(q))), v: mul(d, xv(q)), compression: x(q) }; }
    const r = back(Math.min(tt - T, T2)); return { p: add(st.p, mul(d, r.x)), v: mul(d, r.v), compression: r.x };
  };
  const t1 = st.t + T + T2, end = at(t1);
  if (back) return { ok: true, seg: { kind: 'spring', link: step.link, t0: st.t, t1, at, tMax: st.t + T }, end: { t: t1, p: end.p, v: leaves ? mul(d, vOut) : [0, 0, 0], from: 'slide' }, event: { kind: leaves ? 'leaves' : 'stops', compression: xmax, tCompressed: st.t + T } };
  return { ok: true, seg: { kind: 'spring', link: step.link, t0: st.t, t1: st.t + T, at }, end: { t: st.t + T, p: at(st.t + T).p, v: [0, 0, 0] }, event: { kind: 'compressed', compression: xmax } };
}

/** fired by a spring held compressed by x0: along `dir`, gravity along it and friction against it; leaves at the spring's natural length */
function fire(st, step, W, tl, B) {
  const k = W.links[step.link];
  if (!k || k.kind !== 'spring' || !(k.k > 0)) return fail('unknown-link', step, `There is no spring called “${step.link}” with a stiffness.`);
  const x0 = step.x0, m = B.m ?? 1, g = W.g, mu = fin(step.mu) ? step.mu : 0;
  if (!(x0 > 0)) return fail('not-compressed', step, 'Say how far the spring is compressed.');
  let d = v3(step.dir || [1, 0, 0]); d = mul(d, 1 / len(d));
  const w = Math.sqrt(k.k / m), A = -g * d[1] - mu * g * Math.hypot(d[0], d[2]), sA = A / (w * w), amp = x0 + sA;
  if (!(amp > 0) || k.k * x0 + m * A <= 0) return fail('not-enough', step, 'The spring is not strong enough to move it.');
  const c = sA / amp;
  if (c < -1) return fail('stops-short', step, 'It stops before the spring reaches its natural length.');
  const T = Math.acos(Math.max(-1, Math.min(1, c))) / w;
  const at = (t) => { const tt = Math.min(Math.max(t - st.t, 0), T), s = x0 + sA - amp * Math.cos(w * tt); return { p: add(st.p, mul(d, s - x0)), v: mul(d, amp * w * Math.sin(w * tt)) }; };
  const end = at(st.t + T);
  return { ok: true, seg: { kind: 'fire', link: step.link, t0: st.t, t1: st.t + T, at }, end: { t: st.t + T, ...end }, event: { kind: 'fired' } };
}

/** at rest (or hanging still) */
function wait(st, step) {
  const u = step.until || {};
  // ("until 20" on a rest that begins at 40 s is a rest of 20 s)
  const T = fin(u.dt) ? st.t + u.dt : fin(u.t) ? (u.t <= st.t && st.t > 0 ? st.t + u.t : u.t) : Infinity;
  // waiting to be struck while it is moving (a truck going along at 1 m/s when the other runs into it): it goes on
  // at its own velocity until it is hit; any other wait is at rest
  const v0 = u.hitBy && len(st.v || [0, 0, 0]) > EPS ? st.v.slice() : null;
  const at = v0 ? (t) => ({ p: add(st.p, mul(v0, Math.max(0, t - st.t))), v: v0.slice() }) : () => ({ p: st.p.slice(), v: [0, 0, 0] });
  return { ok: true, seg: { kind: 'wait', t0: st.t, t1: T, at }, end: fin(T) ? { t: T, p: st.p.slice(), v: [0, 0, 0] } : null, event: fin(T) ? { kind: 'time' } : null, hitBy: u.hitBy };
}

const STEPS = { fly, drive, ride, slide, swing, spring, wait, fire };

/** where a body is at time t on its timeline so far, or null */
export function sample(tl, t) {
  const segs = tl.segs;
  if (!segs.length || t < segs[0].t0 - EPS) return null;
  for (const s of segs) if (t <= s.t1 + EPS) return s.at(Math.max(t, s.t0));
  const last = segs[segs.length - 1];
  return fin(last.t1) ? last.at(last.t1) : null;
}

// ---------------------------------------------------------------- the scene

/**
 * Run a world. Bodies are worked through in the order they can be: one that rides
 * another waits for its host; two that collide meet at the striker's moment.
 * @returns {{ ok: true, bodies, events, end } | { ok: false, error }}
 */
export function runWorld(world) {
  const W = { g: fin(world.g) ? world.g : 9.8, surfaces: world.surfaces || [], links: world.links || {} };
  if (!(W.g > 0)) return fail('bad-g', 'g', 'g is a positive number.');
  const ids = Object.keys(world.bodies || {});
  if (!ids.length) return fail('no-bodies', 'bodies', 'Nothing moves in it.');
  const tl = {}, state = {}, events = [];
  for (const id of ids) {
    const b = world.bodies[id];
    tl[id] = { segs: [], done: false };
    state[id] = { i: 0, cur: { t: 0, p: v3(b.p), v: v3(b.v) }, waitingFor: null };
  }
  const record = (id, r, stepIndex) => {
    tl[id].segs.push(r.seg);
    if (r.event) events.push({ body: id, step: stepIndex, t: r.end ? r.end.t : r.seg.t0, ...r.event, p: r.end?.p, v: r.end?.v });
    if (r.event?.tCompressed != null) { const q = r.seg.at(r.event.tCompressed); events.push({ body: id, step: stepIndex, t: r.event.tCompressed, kind: 'compressed', compression: r.event.compression, p: q.p, v: [0, 0, 0] }); }
  };
  for (let guard = 0; guard < 10000; guard++) {
    let moved = false;
    for (const id of ids) {
      const S = state[id], B = world.bodies[id], steps = (S.steps ??= (B.steps || []).slice());
      if (tl[id].done) continue;
      if (S.i >= steps.length) { // nothing more: at rest where it is, or carries on if no steps at all
        if (!tl[id].segs.length) record(id, wait(S.cur, {}), S.i);
        tl[id].done = true; moved = true; continue;
      }
      const step = steps[S.i];
      if (step.kind === 'release') {
        // let go: the carrier's velocity, plus a throw as the carrier sees it
        const prev = tl[id].segs[tl[id].segs.length - 1];
        const base = prev && prev.kind === 'ride' ? sample(tl[prev.on], S.cur.t)?.v ?? S.cur.v : S.cur.v;
        S.cur = { ...S.cur, v: add(base, v3(step.throw)) };
        events.push({ body: id, step: S.i, t: S.cur.t, kind: 'released', p: S.cur.p, v: S.cur.v });
        S.i++; moved = true; continue;
      }
      if (step.kind === 'bounce') {
        // off the surface it last landed on: the part of its velocity into the surface turned round and scaled by e
        // off a surface it was sent at, or the one it last landed on; with neither, straight back (a wall it was sliding into)
        const last = events.filter((e) => e.body === id && e.kind === 'lands').at(-1);
        // (a piece of several faces: the face it is moving into — the one whose normal most opposes it)
        const faces = step.on ? W.surfaces.filter((q) => (q.id === step.on || q.id.startsWith(`${step.on}.`)) && Math.hypot(q.x2 - q.x1, q.y2 - q.y1) > 1e-9) : [];
        const into = (q) => { const n = [-(q.y2 - q.y1), q.x2 - q.x1, 0], l = len(n); return Math.abs(dot(S.cur.v, n)) / (l || 1); };
        const sf = faces.sort((p, q) => into(q) - into(p))[0] || (last && W.surfaces.find((q) => q.id === last.on));
        const e = fin(step.e) ? step.e : 1;
        if (!(e >= 0 && e <= 1)) return fail('bad-e', step, 'The coefficient of restitution is from 0 to 1.');
        // still short of it, moving along the ground (a car driven into a wall): on at its speed until it reaches the face
        const prevSeg = tl[id].segs.at(-1), vx = S.cur.v[0];
        if (step.on && (!prevSeg || ['slide', 'drive', 'follow', 'coast'].includes(prevSeg.kind)) && Math.abs(S.cur.v[1]) < 1e-9 && Math.abs(vx) > EPS) {
          const ahead = faces.filter((q) => Math.abs(q.x2 - q.x1) < 1e-9 && S.cur.p[1] >= Math.min(q.y1, q.y2) - 1e-9 && S.cur.p[1] <= Math.max(q.y1, q.y2) + 1e-9)
            .map((q) => (q.x1 - S.cur.p[0]) / vx).filter((T) => T > 1e-9).sort((a, b) => a - b);
          if (ahead.length) {
            const T = ahead[0], p0 = S.cur.p.slice(), t0 = S.cur.t, u = S.cur.v.slice();
            tl[id].segs.push({ kind: 'coast', t0, t1: t0 + T, at: (tt) => ({ p: add(p0, mul(u, Math.max(0, tt - t0))), v: u.slice() }) });
            S.cur = { ...S.cur, t: t0 + T, p: add(p0, mul(u, T)) };
          }
        }
        const vIn = S.cur.v.slice();
        // sliding along a surface into a wall or a buffer: the wall stands square to the motion, and it comes straight back
        const sliding = ['slide', 'follow', 'drive', 'coast'].includes(tl[id].segs.at(-1)?.kind) && step.on;
        if (sliding) S.cur = { ...S.cur, v: mul(S.cur.v, -e) };
        else if (sf) {
          let n = [-(sf.y2 - sf.y1), sf.x2 - sf.x1, 0]; const nl = len(n); n = mul(n, 1 / nl);
          const vn = dot(S.cur.v, n);
          S.cur = { ...S.cur, v: sub(S.cur.v, mul(n, (1 + e) * vn)) };
        } else S.cur = { ...S.cur, v: mul(S.cur.v, -e) };
        S.cur.from = null;
        events.push({ body: id, step: S.i, t: S.cur.t, kind: 'bounces', on: sf?.id ?? null, e, p: S.cur.p, v: S.cur.v, vIn });
        // back along the ground off a wall (nothing to fly off): it rolls back a little way, or, with e = 0, stays where it struck
        if (steps[S.i + 1]?.kind === 'fly' && Math.abs(S.cur.v[1]) < 1e-9 && W.surfaces.some((q) => q.y1 === q.y2 && Math.abs(q.y1 - S.cur.p[1]) < 1e-6 && S.cur.p[0] >= Math.min(q.x1, q.x2) - 1e-6 && S.cur.p[0] <= Math.max(q.x1, q.x2) + 1e-6)) {
          steps[S.i + 1] = len(S.cur.v) > EPS ? { kind: 'drive', a: [0, 0, 0], until: { dt: 2 } } : { kind: 'wait', until: { t: S.cur.t + 0.5 } };
        }
        S.i++; moved = true; continue;
      }
      if (step.kind === 'collide') {
        const o = step.with, other = world.bodies[o];
        if (!other) return fail('unknown-body', step, `There is nothing called “${o}” to hit.`);
        // the struck body must be waiting for it, and already placed
        const os = state[o], oseg = tl[o].segs[tl[o].segs.length - 1];
        if (!oseg) continue;   // the struck body is placed first
        if (oseg.kind !== 'wait' || oseg.t1 !== Infinity) return fail('target-not-waiting', step, `“${o}” must be at rest, waiting to be hit.`);
        let t = S.cur.t; const uA = S.cur.v, sp = len(uA);
        if (!(sp > EPS)) return fail('not-moving', step, 'It is at rest when it should strike.');
        const d = mul(uA, 1 / sp);
        // still short of it: on along the floor at its speed until they touch
        const gap = dot(sub(sample(tl[o], t).p, S.cur.p), d);
        const lastSeg = tl[id].segs.at(-1);
        if (gap > 1e-6 && (!lastSeg || ['slide', 'drive', 'follow'].includes(lastSeg.kind))) {   // (a bob on a swing strikes where its swing ends)
          // (closing at the one's speed less the other's along the way: a moving target is caught, or never)
          const close = sp - dot(sample(tl[o], t).v || [0, 0, 0], d);
          if (!(close > EPS)) return fail('never-reaches', step, `It never catches “${o}”: it is not going faster than it.`);
          const p0 = S.cur.p.slice(), t0 = t, T = gap / close;
          tl[id].segs.push({ kind: 'coast', t0, t1: t0 + T, at: (tt) => ({ p: add(p0, mul(uA, Math.max(0, tt - t0))), v: uA.slice() }) });
          t = t0 + T; S.cur = { ...S.cur, t, p: add(p0, mul(uA, T)) };
          if (oseg.t1 !== Infinity) return fail('target-not-waiting', step, `“${o}” must be at rest, waiting to be hit.`);
        }
        const oB = sample(tl[o], t), uB = dot(oB.v, d);
        const mA = B.m, mB = other.m, e = fin(step.e) ? step.e : 1;
        if (!(mA > 0) || !(mB > 0)) return fail('no-mass', step, 'A collision needs both masses.');
        if (!(e >= 0 && e <= 1)) return fail('bad-e', step, 'The coefficient of restitution is from 0 to 1.');
        const P = mA * sp + mB * uB;
        const vA = (P - mB * e * (sp - uB)) / (mA + mB), vB = (P + mA * e * (sp - uB)) / (mA + mB);
        S.cur = { ...S.cur, v: add(sub(uA, mul(d, sp)), mul(d, vA)) };
        // close the struck body's wait at this moment and start it moving
        oseg.t1 = t;
        os.cur = { t, p: oB.p, v: add(sub(oB.v, mul(d, uB)), mul(d, vB)) };
        os.i++;
        os.waitingFor = null;
        events.push({ body: id, step: S.i, t, kind: 'collides', with: o, p: S.cur.p, v: S.cur.v, vOther: os.cur.v, e });
        events.push({ body: o, step: os.i - 1, t, kind: 'collides', with: id, p: os.cur.p, v: os.cur.v, e });
        S.i++; moved = true; continue;
      }
      if (step.kind === 'follow') {
        // one stretch of the course at a time: slide to its end, then on to the piece that joins it, or off the edge
        S.follows = (S.follows || 0) + 1;
        if (S.follows > 60) { tl[id].done = true; moved = true; continue; }
        const r = slide(S.cur, { kind: 'slide', on: step.on, mu: step.mu }, W);
        if (!r.ok) return { ok: false, error: { ...r.error, body: id, step: S.i } };
        record(id, r, S.i); moved = true;
        if (!r.end) { tl[id].done = true; continue; }
        S.cur = r.end;
        let next = null;
        if (r.event.kind === 'end' && len(r.end.v) < 1e-6) r.event.kind = 'stops';   // (it just reaches the top of it and no more)
        if (r.event.kind === 'end') {
          const P = r.end.p, dir = r.seg.d, near = (x, y) => Math.abs(x - P[0]) < 1e-6 && Math.abs(y - P[1]) < 1e-6;
          const joins = W.surfaces.filter((q) => q.id !== step.on && Math.abs(q.x2 - q.x1) > 1e-9 && (near(q.x1, q.y1) || near(q.x2, q.y2)))
            .filter((q) => { const away = near(q.x1, q.y1) ? [q.x2 - q.x1, q.y2 - q.y1] : [q.x1 - q.x2, q.y1 - q.y2]; return away[0] * dir[0] > 0; });
          // the next stretch only if it does not fall away more steeply than the path would (else it leaves the edge and flies)
          const j = joins.find((q) => { const away = near(q.x1, q.y1) ? [q.x2 - q.x1, q.y2 - q.y1] : [q.x1 - q.x2, q.y1 - q.y2]; return away[1] / Math.abs(away[0]) >= dir[1] / Math.abs(dir[0]) - 1e-9; });
          const cur = W.surfaces.find((q) => q.id === step.on), far = cur && (cur.behind || Math.hypot(cur.x2 - cur.x1, cur.y2 - cur.y1) >= 1e5);
          next = j ? { kind: 'follow', on: j.id, mu: step.mu } : far ? null : { kind: 'fly' };
          if (!j && !far) events.push({ body: id, step: S.i, t: S.cur.t, kind: 'leaves', p: S.cur.p, v: S.cur.v });
        } else if (r.event.kind === 'stops') {
          // stopped on a slope it cannot stay on: back down it
          const sf = W.surfaces.find((q) => q.id === step.on), dy = Math.abs(sf.y2 - sf.y1), dx = Math.abs(sf.x2 - sf.x1), mu = fin(step.mu) ? step.mu : sf.mu || 0;
          if (dy > 1e-9 && W.g * dy / Math.hypot(dx, dy) > mu * W.g * dx / Math.hypot(dx, dy) + 1e-12) next = { kind: 'follow', on: step.on, mu: step.mu };
        }
        if (next) steps.splice(S.i + 1, 0, next);
        S.i++; continue;
      }
      const fn = STEPS[step.kind];
      if (!fn) return fail('unknown-step', step, `“${step.kind}” is not a stage the engine knows.`);
      if (step.kind === 'ride' && !world.bodies[step.on]) return fail('unknown-body', step, `There is nothing called “${step.on}” to ride on.`);
      if (step.kind === 'ride' && !tl[step.on]?.segs.length) continue;   // its host first
      if (step.kind === 'fly' && step.until?.meets) {
        if (!world.bodies[step.until.meets]) return fail('unknown-body', step, `There is nothing called “${step.until.meets}” to land on.`);
        if (!tl[step.until.meets]?.segs.length) continue;
      }
      if (S.waitingFor) continue;                                        // still waiting to be hit
      const r = fn(S.cur, step, W, tl, B);
      if (!r.ok) return { ok: false, error: { ...r.error, body: id, step: S.i } };
      record(id, r, S.i);
      moved = true;
      if (r.hitBy) { S.waitingFor = r.hitBy; continue; }   // the striker's collide moves it on
      if (!r.end) { tl[id].done = true; continue; }
      S.cur = r.end; S.i++;
    }
    // a body that was waiting has been struck when its wait has an end
    for (const id of ids) {
      const S = state[id];
      if (S.waitingFor && Number.isFinite(tl[id].segs[tl[id].segs.length - 1].t1)) { S.waitingFor = null; moved = true; }
    }
    if (ids.every((id) => tl[id].done || (state[id].waitingFor && tl[state[id].waitingFor].done))) break;
    if (!moved) return fail('stuck', 'steps', 'The stages cannot be put in order: one rides or hits a body that never gets there.');
  }
  // sliding or rolling on for ever, on level ground with nothing to stop it: it is followed for a few seconds, not to the end
  // of the world (the ground that has no length given goes on for 1000 km)
  for (const e of events) if (e.kind === 'end' && fin(e.t) && Math.abs(e.p?.[0]) > 9e5) {
    const sg = tl[e.body].segs[tl[e.body].segs.length - 1]; if (!sg || Math.abs((sg.t1 ?? NaN) - e.t) > 1e-6 * e.t) continue;
    // (no further than half as far again as it has come, so the picture is still of what the question is about)
    const went = sg.t0 > 1e-9 ? sg.t0 : 4, p0 = sg.at(sg.t0), pA = tl[e.body].segs[0].at(tl[e.body].segs[0].t0).p, far = Math.hypot(p0.p[0] - pA[0], p0.p[1] - pA[1]), v0 = Math.hypot(...p0.v);
    const t = sg.t0 + Math.min(Math.max(2, Math.min(went * 0.6, 6)), far > 0.05 && v0 > 1e-6 ? Math.max(0.3, (far * 0.5) / v0) : Infinity); if (t >= e.t) continue;
    const q = sg.at(t); Object.assign(e, { t, p: q.p, v: q.v }); sg.t1 = t;
  }
  const ends = events.map((e) => e.t).filter(fin);
  const end = ends.length ? Math.max(...ends) : 0;
  const bodies = {};
  for (const id of ids) bodies[id] = { segs: tl[id].segs, at: (t) => sample(tl[id], t) };
  events.sort((a, b) => a.t - b.t);
  return { ok: true, g: W.g, bodies, events, end };
}
