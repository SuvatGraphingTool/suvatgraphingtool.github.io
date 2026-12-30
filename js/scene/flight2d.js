// scene/flight2d.js — a drawn scene's projectile, handed to the app's own 2D flight.
//
// The scene engine (js/scene/engine.js) has already found each flight: the moment a
// thing leaves a hand, a window, a cliff, and where it lands, in the ground's frame —
// a ball thrown off a truck at 20 m/s leaves at the truck's speed and its own. That is
// one of the app's projectile cards exactly: a speed u, an angle θ, a height h above
// where it lands, and g. This reads those off the engine's events (it works nothing
// out the engine has not: a speed and an angle are the same velocity, said the way the
// cards take it) so the student can see the same flight in 2D, resolve it at any
// point, and read its graphs — and go back to the 3D.

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const sig = (x) => +x.toPrecision(6);

/**
 * Each free flight in a solved scene: { id, is, t0, t1, p0, v0, p1, g }.
 * @param result  solve()'s answer (js/scene/ir.js)
 */
export function flightsOf(result) {
  const run = result?.run, out = [];
  if (!run?.ok || !run.bodies) return out;
  const things = new Map((result.scene?.things || []).map((t) => [t.id, t]));
  for (const [id, b] of Object.entries(run.bodies)) {
    for (const seg of b.segs || []) {
      if (seg.kind !== 'fly' || !fin(seg.t0) || !fin(seg.t1) || seg.t1 - seg.t0 < 0.05) continue;
      const at = (t) => (run.events || []).filter((e) => e.body === id && Math.abs(e.t - t) < 1e-9 && e.p && e.v);
      // (a flight from the very start has no event of its own: it starts where the world put it)
      const first = result.compiled?.world?.bodies?.[id];
      const start = at(seg.t0).at(-1) || (seg.t0 === 0 && first?.p && first?.v ? { p: first.p, v: first.v } : null), end = at(seg.t1)[0];
      if (!start || !end) continue;
      out.push({ id, is: things.get(id)?.is || id, t0: seg.t0, t1: seg.t1, p0: start.p, v0: start.v, p1: end.p, g: run.g });
    }
  }
  return out;
}

/**
 * A flight as the app's reading (js/core/question.js toApp): the card it is, and its numbers.
 * Null where no card draws it (one that lands higher than it left, or none at all).
 */
export function readingOf(f, { title = '' } = {}) {
  if (!f || !fin(f.g) || f.g <= 0) return null;
  const [vx, vy, vz] = f.v0, across = Math.hypot(vx, vz), h = sig(f.p0[1] - f.p1[1]);
  const u = sig(Math.hypot(across, vy));
  const base = { understood: true, g: f.g, object: f.is, summary: `${title ? `${title} ` : ''}The ${f.is}'s flight, from the moment it is let go, as seen from the ground.`.trim(), confidence: 'high', fromScene: true };
  if (h < -1e-6) return null;
  if (across < 1e-6) {
    if (u < 1e-6) return h > 0 ? { ...base, scenario: 'dropped', h } : null;
    if (vy > 0) return h > 1e-6 ? { ...base, scenario: 'platform-angle', u, angleDegrees: 90, h } : { ...base, scenario: 'up', u };
    return h > 0 ? { ...base, scenario: 'down', u, h } : null;
  }
  const theta = sig(Math.atan2(vy, across) * 180 / Math.PI);
  if (h < 1e-6) return theta > 0 ? { ...base, scenario: 'arc', u, angleDegrees: theta } : null;
  if (Math.abs(theta) < 1e-6) return { ...base, scenario: 'platform', u, angleDegrees: 0, h };
  return theta > 0 ? { ...base, scenario: 'platform-angle', u, angleDegrees: theta, h } : { ...base, scenario: 'platform-down', u, angleDegrees: -theta, belowHorizontal: true, h };
}

/**
 * The other way: one of the app's projectile cards (its u, θ, h and g, as the launch
 * solver settled them) as a scene to draw in 3D — off a cliff where it starts above
 * where it lands, from the ground where it does not. Every number is the card's.
 */
export function sceneOfCard({ u, theta, h, g, object } = {}) {
  if (![u, theta, h, g].every(fin) || g <= 0 || u < 0) return null;
  const is = String(object || 'ball').slice(0, 40);
  const high = h > 1e-6;
  return {
    g,
    course: high ? [{ piece: 'cliff', height: sig(h) }, { piece: 'ground' }] : [{ piece: 'ground' }],
    things: [{ id: 'p', is, start: { at: high ? 'cliff.edge' : 'ground.start' }, launch: { speed: sig(u), angle: sig(theta) } }],
    asks: [{ q: 'time', thing: 'p' }, { q: 'distance', thing: 'p', along: 'ground' }],
  };
}
