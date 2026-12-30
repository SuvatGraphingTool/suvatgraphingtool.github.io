// scene/motion.js — one body's motion in a solved scene, as the studio's graphs and its
// 2D panel read it: where it is, how fast, which way, how far it has gone, at any time.
//
// Every value is the engine's (js/scene/engine.js sample): a position and a velocity at an
// instant. What is built here from them is only what a graph of them is — the speed is the
// size of the velocity, the acceleration its rate of change between two instants a
// thousandth of a second apart, the distance the speed added up along the way. Rule 4: the
// scene layer calculates; the render layer only draws what this returns.

import { sample } from './engine.js';


const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const H = 1e-3;

/** the bodies in a solved scene that move, each with its name: the projectile the question asks about first */
export function movers(result) {
  const run = result?.run;
  if (!run?.ok) return [];
  const things = new Map((result.scene?.things || []).map((t) => [t.id, t]));
  const asked = new Set((result.answers || []).map((a) => a.ask?.thing).filter(Boolean));
  const flies = (tl) => (tl?.segs || []).some((s) => s.kind === 'fly');
  return Object.keys(run.bodies)
    .map((id) => ({ id, is: things.get(id)?.is || id, asked: asked.has(id), flies: flies(run.bodies[id]) }))
    .sort((a, b) => (b.asked - a.asked) || (b.flies - a.flies));
}

/**
 * One body's motion, as functions of time from 0 to tMax.
 * x: along the course; y: height; z: across. Velocities likewise.
 * @returns {{ id, tMax, at(t) → {p, v}, x, y, vx, vy, speed, ax, ay, distance, horizontal, path } | null}
 */
export function motionOf(result, id) {
  const tl = result?.run?.bodies?.[id];
  if (!tl?.segs?.length) return null;
  // how long to show: to the end of its own last stage, else the scene's end, else ten seconds
  const ends = tl.segs.map((s) => s.t1).filter(fin);
  const runEnd = fin(result.run.end) ? result.run.end : null;
  let tMax = Math.max(0, ...ends, 0);
  if (!(tMax > 0)) tMax = runEnd || 10;
  // (rolling away for ever along endless level ground after the last thing that happens near the course — back
  // down a hill with nothing to stop it: shown to a little after that, not for the hours it would roll)
  const near = (result.run.events || []).filter((e) => e.body === id && fin(e.t) && e.t > 0 && e.p && Math.abs(e.p[0]) < 1e4 && Math.abs(e.p[1]) < 1e4).map((e) => e.t);
  if (near.length && tMax > Math.max(...near) + 60) tMax = Math.max(...near) + 2;
  // (at the instant one stage gives way to the next — a release, a bounce — the one just begun:
  // a ball let go at t = 0 is flying at t = 0, at its own speed and the car's)
  const stageAt = (t) => { let k = -1; tl.segs.forEach((s, i) => { if (t >= s.t0 - 1e-12) k = i; }); return k; };
  const at = (t0) => {
    const t = Math.max(0, Math.min(tMax, t0)), k = stageAt(t), s = tl.segs[k];
    if (!s) return sample(tl, t);
    return s.at(fin(s.t1) ? Math.min(t, s.t1) : t);
  };
  const p = (t, k) => at(t)?.p?.[k] ?? NaN, v = (t, k) => at(t)?.v?.[k] ?? NaN;
  const speed = (t) => { const s = at(t); return s ? Math.hypot(s.v[0], s.v[1], s.v[2] || 0) : NaN; };
  // (a rate of change across an instant, inside one stage: never across a release or a bounce,
  // where the velocity jumps and the rate would be a spike that is not an acceleration)
  const stage = stageAt;
  const rate = (k) => (t) => {
    const tries = [[t - H, t + H], [t, t + H], [t - H, t], [t + H, t + 2 * H]];
    for (const [a0, b0] of tries) {
      const a = Math.max(0, a0), b = Math.min(tMax, b0);
      if (b > a && stage(a) === stage(b)) return (v(b, k) - v(a, k)) / (b - a);
    }
    return 0;
  };
  // the distance gone, added up along the way on a fine grid, and read between its points
  const N = 600, grid = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) {
    const t0 = ((i - 1) / N) * tMax, t1 = (i / N) * tMax;
    const a = at(t0), b = at(t1);
    grid[i] = grid[i - 1] + (a && b ? Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], (b.p[2] || 0) - (a.p[2] || 0)) : 0);
  }
  const distance = (t) => { const u = (Math.max(0, Math.min(tMax, t)) / tMax) * N, i = Math.floor(u); return i >= N ? grid[N] : grid[i] + (grid[i + 1] - grid[i]) * (u - i); };
  const x0 = p(0, 0), y0 = p(0, 1);
  return {
    id, tMax, at,
    x: (t) => p(t, 0), y: (t) => p(t, 1),
    vx: (t) => v(t, 0), vy: (t) => v(t, 1),
    speed, ax: rate(0), ay: rate(1), distance,
    // displacement from where it started, along and up
    sx: (t) => p(t, 0) - x0, sy: (t) => p(t, 1) - y0,
    // the path, for drawing: a point every 1/200 of the time
    path: Array.from({ length: 201 }, (_, i) => { const s = at((i / 200) * tMax); return s ? { t: (i / 200) * tMax, x: s.p[0], y: s.p[1] } : null; }).filter(Boolean),
  };
}

/** what one instant shows when it is resolved: the velocity and its two parts, and where it is */
export function resolveAt(m, t) {
  const s = m?.at(t);
  if (!s) return null;
  // (the horizontal part is all of it that is level: along the road and sideways, out of a car window, together)
  const vz = s.v[2] || 0, along = s.v[0], vy = s.v[1];
  const vx = vz ? Math.sign(along || 1) * Math.hypot(along, vz) : along, speed = Math.hypot(along, vy, vz);
  return { t, x: s.p[0], y: s.p[1], vx, vy, vz, speed, angle: Math.atan2(vy, vx) * 180 / Math.PI, distance: m.distance(t), ax: m.ax(t), ay: m.ay(t) };
}
