// pulls.js — the forces on a thing in a described scene, at an instant: what pulls or drives it, its weight, what
// resists it, and its acceleration. The engine's own run says how it is accelerating; F = ma says the rest. Both pictures draw these
// (js/scene/like3d.js); nothing here draws.
//
// Only what the question stands on: a mass nobody gave has no newtons to its name, so nothing is said of it.

const fin = Number.isFinite;
const WANTS = /^(?:tension|driving force|thrust|lift|engine force|braking force|force|resultant force|resistance)$/;

const LIFTED = /\b(?:helicopter|drone|quadcopter|balloon|airship|bird)\b/i;   // (held up by the air, not by a cable)

/** the acceleration of a body at t, from inside the stage it is in then; null where it is not there */
export function accelerationAt(run, id, t) {
  const b = run?.bodies?.[id], h = 1e-4, end = run?.end; if (!b) return null;
  const seg = (b.segs || []).find((s) => t >= s.t0 - 1e-9 && t < s.t1 - 1e-9) || (b.segs || []).at(-1), lo = seg?.t0 ?? 0, hi = fin(seg?.t1) ? seg.t1 : end ?? Infinity;
  const t0 = Math.max(lo + h, Math.min(t - h, hi - 3 * h)), t1 = t0 + h, v0 = b.at(t0)?.v, v1 = b.at(t1)?.v;
  return v0 && v1 ? v1.map((c, i) => (c - v0[i]) / h) : null;
}

/**
 * The forces on one thing at t: [{ sym, value, dir: [x, y] }], in newtons (and a, in m s^-2), each along the way it acts; or null.
 * Straight up and down (a lift, a load on a crane): T up, W down, what resists it against the way it goes.
 * Along the level (a car, a train, a tug): D forwards (or B backwards, when it brakes) and R against it.
 */
export function pullsOn(res, id, t) {
  const S = res?.scene, run = res?.run, T = (S?.things || []).find((q) => q.id === id), b = run?.bodies?.[id]; if (!T || !b) return null;
  const m = +T.mass; if (!(m > 0) || massGuessed(res, id)) return null;
  const now = b.at(t), a = accelerationAt(run, id, t); if (!now || !a) return null;
  const v = now.v, sp = Math.hypot(...v), g = res.compiled?.world?.g ?? 9.8, way = sp > 1e-6 ? v.map((c) => c / sp) : Math.hypot(...a) > 1e-6 ? a.map((c) => c / Math.hypot(...a)) : null; if (!way) return null;
  const st = Array.isArray(T.story) && T.story.length === b.segs?.length ? T.story[b.segs.findIndex((q) => t >= q.t0 - 1e-9 && t < q.t1)] : null;
  const R = Math.abs([st?.resists, st?.resistance, T.moves?.resists, T.moves?.resistance].find(fin) ?? 0);
  const upright = Math.abs(way[1]) > 0.999, level = Math.abs(way[1]) < 1e-3 && Math.abs(way[2] || 0) < 1e-3; if (!upright && !level) return null;
  const s = Math.sign(upright ? way[1] : way[0]) || 1, along = upright ? a[1] : a[0], out = [], acc = Math.abs(along) > 1e-6 ? [{ sym: 'a', value: Math.abs(along), dir: upright ? [0, Math.sign(along)] : [Math.sign(along), 0] }] : [];
  if (upright) {
    // (what holds it is what is left: free fall is held by nothing)
    const pull = m * a[1] + m * g + s * R; if (Math.abs(pull) < 1e-6 * m * g) return null;
    out.push({ sym: LIFTED.test(`${T.is || id}`) || (S.asks || []).some((q) => q.thing === id && q.q === 'lift') ? 'L' : 'T', value: Math.abs(pull), dir: [0, Math.sign(pull)] }, { sym: 'W', value: m * g, dir: [0, -1] });
    if (R > 0) out.push({ sym: 'R', value: R, dir: [0, -s] });
    return [...out, ...acc];
  }
  const D = m * a[0] * s + R; if (Math.abs(D) > 1e-6 * m) out.push(D > 0 ? { sym: 'D', value: D, dir: [s, 0] } : { sym: 'B', value: -D, dir: [-s, 0] });
  if (R > 0) out.push({ sym: 'R', value: R, dir: [-s, 0] });
  return out.length ? [...out, ...acc] : null;
}

/** whether the scene had to say a mass for this thing itself */
export const massGuessed = (res, id) => (res?.fills || []).some((f) => /\.mass$/.test(String(f.path || '')) && String(f.path).startsWith(`things[${(res.scene?.things || []).findIndex((q) => q.id === id)}]`));

/** the thing whose forces the question is about, or null: only where it asks for one */
export const pulledIn = (S) => (S?.asks || []).find((a) => WANTS.test(String(a?.q || '')) && (S.things || []).some((q) => q.id === a.thing))?.thing ?? null;
