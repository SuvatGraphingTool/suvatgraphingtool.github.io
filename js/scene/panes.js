// panes.js — a window, a glass door or a brick wall in the way, and gone through: where it stands, when the engine has
// the thing reach it, and how fast. (scene.panes: [{ is, at: metres along, by: the thing }].) Nothing here moves anything:
// the thing flies on as the engine has it, which the reply says (js/scene/setups-break.js).

const fin = Number.isFinite, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** the panes of a scene, each with the moment it is struck: [{ x, y0, W, H, yHit, v, t, g, floor, is, hole, free, by }] */
export function panesOf(S, run, g = 9.8) {
  const out = [];
  for (const q of S?.panes || []) {
    const id = q.by || Object.keys(run.bodies)[0], b = run.bodies[id]; if (!b?.at || !fin(q.at)) continue;
    const e0 = b.segs?.at(-1)?.t1, end = fin(e0) ? e0 : run.end > 1e-6 ? run.end : 600, x0 = b.at(b.segs?.[0]?.t0 ?? 0)?.p?.[0] ?? 0, past = (t) => { const x = b.at(t)?.p?.[0]; return fin(x) && (q.at - x0 >= 0 ? x >= q.at : x <= q.at); };
    if (!past(end)) continue; let a = 0, z = end; for (let i = 0; i < 50; i++) { const m = (a + z) / 2; if (past(m)) z = m; else a = m; }
    const s = b.at(z), v = s.v[0], yHit = s.p[1], is = String(q.is || 'window').toLowerCase(), brick = /wall|brick/.test(is) && !/glass/.test(is), door = /door/.test(is), sheet = /sheet|pane|greenhouse|ice/.test(is), big = fin(q.big) ? q.big : 0.12;
    const swung = /wrecking/.test(String((S.things || []).find((x) => x.id === id)?.is || '')), W = swung ? 6.5 : brick ? Math.max(3.4, big * 2.2) : door ? 1.1 : 1.5, H = swung ? yHit + 2.6 : brick ? Math.max(2.1, big * 1.5) : door ? 2.05 : 1.2, mid = q.wheels ? big * 0.45 : yHit;
    const y0 = brick || door || (sheet && yHit < 1.1) ? 0 : Math.max(0.35, yHit - H * 0.5);
    out.push({ x: q.at, y0, W, H: brick ? Math.max(H, mid + big * 0.8) : H, yHit: clamp(mid, y0 + 0.1, y0 + Math.max(H, brick ? mid + big : 0) - 0.1), zHit: 0, v, t: z, g, floor: 0, is: brick ? 'brick' : /\bice\b/.test(is) ? 'ice' : 'glass', hole: swung ? 1.35 : brick ? clamp(big * 0.62, 0.3, 2.2) : undefined, free: brick || sheet, by: id, wheels: !!q.wheels, swung });
  }
  return out;
}
