// beside.js — two that collide, drawn side by side. The engine's bodies are particles: when two of them collide they are at
// one point. Drawn, they have a length, so each stands back from the other by half its own, and at that moment they touch
// and do not pass through each other. Used by both views (js/scene/like3d.js, js/render/scene2d.js); it moves nothing in the engine.
//
// besideOf(run, half) → { id: how far to one side it is drawn, in metres }. half(id): half its length as drawn, or null (not one to shift).

const LEVEL = ['drive', 'wait', 'slide', 'rest', 'coast'];
export function besideOf(run, half) {
  const hits = (run?.events || []).filter((e) => e.kind === 'collides' && Number.isFinite(e.t)), out = {}; if (!hits.length) return out;
  const ids = [...new Set(hits.map((e) => e.body))].filter((id) => run.bodies[id]); if (ids.length < 2) return out;
  const t0 = Math.min(...hits.map((e) => e.t)), end = Number.isFinite(run.end) ? run.end : t0, at = (id, t) => run.bodies[id].at(Math.max(0, t))?.p;
  const row = [];
  for (const id of ids) {
    const h = half(id), a = at(id, t0 - 0.02), b = at(id, end); if (h == null || !a || !b) return {};
    if (!run.bodies[id].segs.every((q) => LEVEL.includes(q.kind)) || Math.abs(a[1] - b[1]) > 1e-6 || Math.abs((a[2] || 0) - (b[2] || 0)) > 1e-6) return {};
    row.push({ id, h, x: a[0] });
  }
  row.sort((a, b) => a.x - b.x);
  const mid = Math.max(1, Math.floor(row.length / 2)); let x = 0;   // (the middle pair meet at the point itself)
  for (let i = mid; i < row.length; i++) { out[row[i].id] = x + row[i].h; x += 2 * row[i].h; }
  x = 0; for (let i = mid - 1; i >= 0; i--) { out[row[i].id] = x - row[i].h; x -= 2 * row[i].h; }
  return out;
}
