// topple.js — a rigid body standing on one face, on a rough plane at angle α (a
// floor when α = 0): does it stay, slide, or topple — and at what angle, or what
// force? The body is a uniform block, a solid of revolution built from standard
// pieces (js/core/com.js finds its centre), any prism or lamina given by its
// cross-section, or anything whose centre of mass is stated. A force P may act at
// a point of it, in any direction in the plane of the cross-section.
//
// In equilibrium the plane's whole push is one normal force R, acting somewhere
// on the base, and one friction force F along it:
//     along the plane:   F + P cos(β − α) = W sin α
//     normal to it:      R + P sin(β − α) = W cos α
//     moments about the lower edge:  R·s = W cos α (x_G − x_L) − W sin α y_G − (moment of P)
// Equilibrium needs R ≥ 0, the point s on the base (0 ≤ s ≤ b: otherwise it
// topples about that edge), and |F| ≤ μR (otherwise it slides). Each of the five
// is linear in P, so the forces that keep it standing form one interval: the
// engine finds both ends and which condition gives way at each — the least force
// that stops it toppling, the force at which it slides or topples first. Tilting
// the plane instead, it slides when tan α = μ and topples when the vertical
// through G passes the lower edge: tan α = (x_G − x_L) ⁄ y_G.
// (CAIE 9709/51 Jun 2015 Q7, 9709/52 Nov 2018 Q2; Edexcel M3 Jun 2010 Q4, Jun 2011
// Q3.)
//
// Toppling: the build plan's Phase 3 left it unbuilt; built 29 Dec.
//
// CONVENTION. The body frame: x along the base from its lower (downhill) edge
// x = 0 to its upper edge x = b; y out of the plane. β, the force's direction,
// is measured from the horizontal pointing uphill (on a floor, to the right),
// anticlockwise: β = 90° straight up, β = α along the plane upwards.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { solveCom, SHAPES } from './com.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const D2R = Math.PI / 180;

/** a polygon's area and centroid (shoelace) */
export function polyCentroid(pts) {
  let A = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], cr = x0 * y1 - x1 * y0;
    A += cr; cx += (x0 + x1) * cr; cy += (y0 + y1) * cr;
  }
  A /= 2; return { A: Math.abs(A), x: cx / (6 * A), y: cy / (6 * A) };
}

/** "x,y x,y …" (or an array of pairs) → [[x, y], …] */
export function readPts(p) {
  if (Array.isArray(p)) return p.map((q) => [Number(q[0]), Number(q[1])]);
  if (typeof p !== 'string') return null;
  const out = p.trim().split(/[\s;]+/).filter(Boolean).map((s) => s.replace(/[()]/g, '').split(',').map(Number));
  return out.every((q) => q.length === 2 && q.every(isFinite)) ? out : null;
}

// a com.js piece's outline, as polygons in axial coordinates (axis = y, the base face at y = 0)
function pieceOutline(p) {
  const s = p.side, r = p.r, h = p.h, n = 24;
  if (p.shape === 'cylinder' || p.shape === 'rectangle') return [[-r, 0], [r, 0], [r, s * h], [-r, s * h]];
  if (p.shape === 'cone') return [[-r, 0], [r, 0], [0, s * h]];
  if (p.shape === 'hemisphere' || p.shape === 'semicircle') return Array.from({ length: n + 1 }, (_, i) => { const a = (Math.PI * i) / n; return [r * Math.cos(a), s * r * Math.sin(a)]; });
  return null;
}

/**
 * @param k { body, w, h, r, yG, xG, pts, pNshape…, baseAt, baseR, W, m, alpha, mu, P, kP, find, Px, Py, beta, g }
 *   body 'block' (w wide along the base, h tall), 'solid' (a solid of revolution on its circular face: base radius r and
 *   yG its centre's height, or com.js pieces p1…p3 with baseAt the base face's place on the axis from O and baseR its radius),
 *   or 'prism' (pts, the cross-section through G, with the base on y = 0); xG, yG override the centre when the paper states it
 *   W the weight (or m the mass); alpha the plane's angle (0: a floor); mu the coefficient of friction (blank: rough enough)
 *   find 'tilt' (raise the plane until it goes), 'P' (the forces that keep it standing), or 'check' (with P, or none, given)
 *   the force: P (N) or kP (P = kP·W); Px, Py where it acts; beta its direction (°, from the horizontal uphill, anticlockwise)
 */
export function solveTopple(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  const body = ['block', 'solid', 'prism'].includes(k.body) ? k.body : 'block';
  // ── the body: its base [0, b], its centre (xG, yG), its outline for the stage
  let b, xG, yG, shapes = [], comRows = [], pieces = null;
  if (body === 'block') {
    if (!(have(k.w) && k.w > 0 && have(k.h) && k.h > 0)) return fail('Still needed: the block’s width along the base and its height.');
    b = k.w; xG = k.w / 2; yG = k.h / 2; shapes = [{ pts: [[0, 0], [k.w, 0], [k.w, k.h], [0, k.h]] }];
  } else if (body === 'solid') {
    if (k.p1shape) {
      const c = solveCom(k); if (!c.ok) return fail(c.reason);
      if (!have(k.baseAt)) return fail('Say where its base face is on the axis: its distance from O (signed, up positive).');
      const R = have(k.baseR) ? k.baseR : Math.max(...c.f.pieces.filter((p) => p.op > 0 && p.shape !== 'particle').map((p) => p.r));
      if (!(R > 0)) return fail('Still needed: the radius of the face it stands on.');
      const dir = c.X >= k.baseAt ? 1 : -1;                    // the body lies this way along the axis from its base
      b = 2 * R; xG = R; yG = snap(Math.abs(c.X - k.baseAt));
      pieces = c.f.pieces;
      for (const p of c.f.pieces) { const o = pieceOutline(p); if (o) shapes.push({ pts: o.map(([x, y]) => [R + x, dir * (y - k.baseAt)]), hole: p.op < 0, shape: p.shape }); }
      comRows = c.rows; const neg = (x) => (x < 0 ? `(${d(x)})` : d(x));
      comRows.push({ f: M`"height of G above the base:" y_G`, s: dir > 0 ? M`y_G = ${d(c.X)} - ${neg(k.baseAt)}` : M`y_G = ${d(k.baseAt)} - ${neg(c.X)}`, r: M`y_G = ${d(yG)} [m]` });
    } else {
      if (!(have(k.r) && k.r > 0)) return fail('Still needed: the radius of the face it stands on.');
      if (!(have(k.yG) && k.yG > 0)) return fail('Still needed: how high its centre of mass is above the face it stands on.');
      b = 2 * k.r; xG = k.r; yG = k.yG; shapes = [{ pts: [[0, 0], [b, 0], [b, 2 * yG], [0, 2 * yG]], shape: 'cylinder' }];
    }
  } else {
    const pts = readPts(k.pts);
    if (!pts || pts.length < 3) return fail(`Give the cross-section’s corners as pairs ${M`(x, y)`}, with the face it stands on along ${M`y = 0`}.`);
    if (pts.some(([, y]) => y < -1e-9)) return fail(`Every corner is on or above the base: ${M`y >= 0`}.`);
    const base = pts.filter(([, y]) => Math.abs(y) < 1e-9).map(([x]) => x);
    if (base.length < 2) return fail(`Two corners must lie on ${M`y = 0`}: they are the ends of the face it stands on.`);
    const x0 = Math.min(...base), x1 = Math.max(...base);
    if (!(x1 > x0)) return fail('The face it stands on has no width.');
    const c = polyCentroid(pts);
    b = x1 - x0; xG = c.x - x0; yG = c.y; shapes = [{ pts: pts.map(([x, y]) => [x - x0, y]) }];
  }
  if (have(k.xG)) xG = k.xG; if (have(k.yG) && body !== 'solid') yG = k.yG;
  b = snap(b); xG = snap(xG); yG = snap(yG);
  if (!(yG > 0)) return fail('Its centre of mass is above the face it stands on.');

  // ── the weight, the plane, the friction
  const W = have(k.W) ? k.W : have(k.m) ? snap(k.m * g) : null;
  if (W != null && !(W > 0)) return fail('The weight is more than 0.');
  const alpha = have(k.alpha) ? k.alpha : 0;
  if (!(alpha >= 0 && alpha < 90)) return fail('The plane’s angle is from 0° (a floor) up to less than 90°.');
  const mu = have(k.mu) ? k.mu : null;
  if (mu != null && !(mu >= 0)) return fail('A coefficient of friction is 0 or more.');
  const find = ['tilt', 'P', 'check'].includes(k.find) ? k.find : have(k.P) || have(k.kP) ? 'check' : have(k.beta) ? 'P' : 'tilt';
  const Wn = W ?? 1;                                           // with no weight given, forces come out as multiples of W
  const rows = [...comRows], notes = [];
  const sa = Math.sin(alpha * D2R), ca = Math.cos(alpha * D2R);
  const over = snap(xG);                                       // G's distance along the base from the lower edge
  if (over <= 0 || over >= b) { /* G not over the base: it cannot stand on its own on a floor */ }

  let verdict = null, Pgiven = null;
  // ── tilting the plane (no force): slide at tan α = μ, topple at tan α = x_G ⁄ y_G
  if (find === 'tilt') {
    if (!(xG > 0 && xG < b)) return fail('Its centre of mass is not over its base: it would fall over on a level floor.');
    const aTop = snap(Math.atan2(xG, yG) / D2R), aSlide = mu != null ? snap(Math.atan(mu) / D2R) : null;
    rows.push({ f: M`"topples when" tan alpha = (x_G)/(y_G)`, s: M`tan alpha = ${d(xG)}/${d(yG)}`, r: M`alpha = ${d(aTop)}°` });
    if (aSlide != null) rows.push({ f: M`"slides when" tan alpha = mu`, s: M`tan alpha = ${d(mu)}`, r: M`alpha = ${d(aSlide)}°` });
    const first = aSlide == null ? 'topple' : Math.abs(aSlide - aTop) < 1e-9 ? 'both' : aSlide < aTop ? 'slide' : 'topple';
    const aBreak = first === 'slide' ? aSlide : aTop;
    if (have(k.alpha) && k.alpha > 0) verdict = k.alpha < aBreak - 1e-9 ? 'stays' : first === 'slide' ? 'slides' : first === 'both' ? 'both' : 'topples';
    notes.push(`Tilted, it ${first === 'slide' ? `slides first, at ${M`${d(aSlide)}°`}, before it can topple (that would take ${M`${d(aTop)}°`})` : first === 'both' ? `slides and topples at the same angle, ${M`${d(aTop)}°`}` : `topples first, at ${M`${d(aTop)}°`}, when the vertical through G passes the lower edge${aSlide != null ? ` (it would slide only at ${M`${d(aSlide)}°`})` : ' (the plane is rough enough that it never slides)'}`}.`);
    if (verdict) notes.push(`At ${M`${d(k.alpha)}°`} it ${verdict === 'stays' ? 'stays where it is' : verdict === 'both' ? 'slides and topples at once' : verdict === 'slides' ? 'slides' : 'topples'}.`);
    return finish({ mode: 'tilt', aTop, aSlide, first, aBreak, verdict, topples: verdict ? verdict === 'topples' || verdict === 'both' : null });
  }

  // ── a force P: everything linear in P
  if (!have(k.beta)) return fail(`Still needed: the force’s direction, ${M`beta`} from the horizontal (uphill), anticlockwise.`);
  if (!(have(k.Px) && have(k.Py))) return fail(`Still needed: where the force acts on the body (its ${M`x`} and ${M`y`} in the body’s frame).`);
  const rel = (k.beta - alpha) * D2R, cx = snap(Math.cos(rel)), cy = snap(Math.sin(rel));
  const xP = k.Px, yP = k.Py;
  const R0 = snap(Wn * ca), Rp = -cy, F0 = snap(Wn * sa), Fp = -cx;
  const M0 = snap(Wn * ca * xG - Wn * sa * yG), Mp = snap(-(xP * cy - yP * cx));
  // the five conditions, each c0 + cp P ≥ 0 — on a floor the edges are left and right, not lower and upper
  const flat = alpha === 0;
  const on = flat ? 'the floor' : 'the plane', lowE = flat ? 'the left edge' : 'the lower edge', upE = flat ? 'the right edge' : 'the upper edge';
  const C = [
    { id: 'lift', what: `it lifts off ${on}`, would: `it would lift off ${on}`, c0: R0, cp: Rp },
    { id: 'lower', what: `it topples about ${lowE}`, would: `it would topple about ${lowE}`, c0: M0, cp: Mp },
    { id: 'upper', what: `it topples about ${upE}`, would: `it would topple about ${upE}`, c0: snap(b * R0 - M0), cp: snap(b * Rp - Mp) },
  ];
  if (mu != null) C.push({ id: 'down', what: flat ? 'it slides to the left' : 'it slides down the plane', would: flat ? 'it would slide to the left' : 'it would slide down the plane', c0: snap(mu * R0 - F0), cp: snap(mu * Rp - Fp) }, { id: 'up', what: flat ? 'it slides to the right' : 'it slides up the plane', would: flat ? 'it would slide to the right' : 'it would slide up the plane', c0: snap(mu * R0 + F0), cp: snap(mu * Rp + Fp) });
  let lo = 0, hi = Infinity, loBy = null, hiBy = null, never = null;
  for (const c of C) {
    if (Math.abs(c.cp) < 1e-12) { if (c.c0 < -1e-9) never = c; continue; }
    const p = -c.c0 / c.cp;
    if (c.cp > 0) { if (p > lo + 1e-12) { lo = p; loBy = c; } else if (Math.abs(p - lo) <= 1e-9 && p > 0 && loBy) loBy = { ...loBy, also: c }; }
    else { if (p < hi - 1e-12) { hi = p; hiBy = c; } else if (Math.abs(p - hi) <= 1e-9 && hiBy) hiBy = { ...hiBy, also: c }; }
  }
  lo = snap(lo); hi = isFinite(hi) ? snap(hi) : Infinity;
  const feasible = !never && lo <= hi + 1e-9;
  const Rat = (P) => snap(R0 + Rp * P), Fat = (P) => snap(F0 + Fp * P), sAt = (P) => { const R = Rat(P); return R > 1e-12 ? snap((M0 + Mp * P) / R) : null; };
  const unit = W == null ? ' W' : ' [N]';
  rows.push({ f: M`"${flat ? 'along the floor:' : 'along the plane:'}" F + P cos(beta - alpha) = W sin alpha`, s: M`F = ${d(F0)}${W == null ? ' W' : ''} ${Fp <= 0 ? '-' : '+'} ${d(Math.abs(Fp))} P`, r: '' });
  rows.push({ f: M`"normal to it:" R + P sin(beta - alpha) = W cos alpha`, s: M`R = ${d(R0)}${W == null ? ' W' : ''} ${Rp <= 0 ? '-' : '+'} ${d(Math.abs(Rp))} P`, r: '' });
  rows.push({ f: M`"${flat ? 'moments about the left edge:' : 'moments about the lower edge:'}" R s = W cos alpha x_G - W sin alpha y_G - P(x_P sin(beta - alpha) - y_P cos(beta - alpha))`, s: M`R s = ${d(M0)}${W == null ? ' W' : ''} ${Mp < 0 ? '-' : '+'} ${d(Math.abs(Mp))} P`, r: '' });
  const say = (c) => (c ? c.what + (c.also ? `, and ${c.also.what.replace(/^it /, '')} at the same force` : '') : '');
  const kOf = (P) => (W == null ? P : snap(P / W));
  verdict = null;
  if (have(k.P) || have(k.kP)) {
    Pgiven = have(k.P) ? k.P : snap(k.kP * Wn);
    if (!(Pgiven >= 0)) return fail('The force’s size is 0 or more.');
    const broken = C.filter((c) => c.c0 + c.cp * Pgiven < -1e-9);
    verdict = broken.length ? broken.map((c) => c.id) : ['stays'];
  }
  if (find === 'P' || find === 'check') {
    if (!feasible) rows.push({ f: M`"no force"`, s: '', r: M`"keeps it standing"` });
    else {
      if (lo > 0) rows.push({ f: M`${loBy.id === 'lift' ? 'R' : loBy.id === 'lower' ? 'R s' : loBy.id === 'upper' ? 'R s' : 'F'} ${loBy.id === 'down' ? '= mu R' : loBy.id === 'up' ? '= -mu R' : loBy.id === 'upper' ? '= R b' : '= 0'}`, s: M`"the least force"`, r: M`P = ${d(lo)}${unit}` });
      if (isFinite(hi)) rows.push({ f: M`${hiBy.id === 'down' ? 'F = mu R' : hiBy.id === 'up' ? 'F = -mu R' : hiBy.id === 'upper' ? 'R s = R b' : hiBy.id === 'lower' ? 'R s = 0' : 'R = 0'}`, s: M`"the greatest force"`, r: M`P = ${d(hi)}${unit}` });
    }
  }
  const muAtLo = feasible ? (Rat(lo) > 1e-12 ? snap(Math.abs(Fat(lo)) / Rat(lo)) : null) : null;
  const muAtHi = feasible && isFinite(hi) ? (Rat(hi) > 1e-12 ? snap(Math.abs(Fat(hi)) / Rat(hi)) : null) : null;
  if (feasible && lo > 0 && muAtLo != null && mu == null) rows.push({ f: M`"about to slip at the least force:" mu = F/R`, s: M`mu = ${d(Math.abs(Fat(lo)))}/${d(Rat(lo))}`, r: M`mu = ${d(muAtLo)}` });
  if (!feasible && !never && isFinite(hi) && hi < 1e-9) notes.push(`Even with no force at all ${say(hiBy)}; a force in that direction only adds to it.`);
  else if (!feasible) notes.push(never ? `No force in that direction can help: without it, ${never.what.replace(/^it /, 'it ')}, and that does not change as the force grows.` : `No size of force in that direction keeps it standing: below ${M`P = ${d(lo)}`} ${say(loBy)}, and above ${M`P = ${d(hi)}`} ${say(hiBy)}.`);
  else {
    if (isFinite(hi) && hi - lo < 1e-9) notes.push(lo > 0 ? `Only ${M`P = ${d(lo)}${unit}`} holds it: any less and ${say(loBy)}; any more and ${say(hiBy)}.` : `Any push at all in that direction and ${say(hiBy)}.`);
    else if (lo > 0) notes.push(`Without help ${loBy.would}${loBy.also ? `, and ${loBy.also.would.replace(/^it would /, '')}` : ''}: the least force that holds it is ${M`P = ${d(lo)}${unit}`}${muAtLo != null && mu == null ? `, and if it is about to slip then, ${M`mu = ${d(muAtLo)}`}` : ''}.`);
    if (isFinite(hi) && hi - lo < 1e-9) { /* said above */ }
    else if (isFinite(hi)) notes.push(`Pushed harder, equilibrium breaks at ${M`P = ${d(hi)}${unit}`}${W == null ? ` (${M`k = ${d(kOf(hi))}`})` : ''}: ${say(hiBy)}${mu == null ? '' : hiBy.id === 'upper' || hiBy.id === 'lower' ? ' — it topples before it can slide' : ' — it slides before it can topple'}.`);
    else notes.push('No force in that direction, however large, makes it go.');
  }
  if (verdict) notes.push(verdict[0] === 'stays' ? `With ${M`P = ${d(Pgiven)}${unit}`} it stays where it is.` : `With ${M`P = ${d(Pgiven)}${unit}`}, ${verdict.map((id) => C.find((c) => c.id === id).what).join(', and ')}.`);
  return finish({ mode: 'force', Pmin: feasible ? lo : null, Pmax: feasible && isFinite(hi) ? hi : null, kMin: feasible ? kOf(lo) : null, kMax: feasible && isFinite(hi) ? kOf(hi) : null,
    loBy: loBy?.id ?? null, hiBy: hiBy?.id ?? null, feasible, never: never?.id ?? null, muAtLo, muAtHi, verdict, Pgiven, cx, cy, R0, Rp, F0, Fp, M0, Mp, Rat, Fat, sAt, xP, yP });

  function finish(o) {
    // ── the timeline for the stage: the control (the angle, or the force) rises to where it breaks; then it goes
    const tilt = o.mode === 'tilt';
    const goes = tilt ? o.first : o.hiBy ?? (o.verdict && o.verdict[0] !== 'stays' ? o.verdict[0] : null);
    const ctrlEnd = tilt ? (have(k.alpha) && k.alpha > 0 ? k.alpha : o.aBreak) : Pgiven != null ? Pgiven : o.Pmax ?? (o.Pmin ? o.Pmin * 1.5 : Wn);
    // below the least force it cannot stand at all: the push starts there, held a moment (the part that asks for it stops there), then grows
    const ctrlStart = tilt ? 0 : Pgiven != null ? Pgiven : o.Pmin > 0 ? o.Pmin : 0;
    const hold = !tilt && Pgiven == null && o.Pmin > 0 ? 0.8 : 0;
    const t1 = Pgiven != null || (tilt && have(k.alpha) && k.alpha > 0 && o.verdict === 'stays') ? 1.2 : 3 + hold;
    const breaks = tilt ? o.verdict == null || o.verdict !== 'stays' : Pgiven != null ? o.verdict[0] !== 'stays' : o.Pmax != null;
    const kindGo = !breaks ? null : tilt ? (o.first === 'slide' ? 'slide' : 'topple') : ['lower', 'upper', 'lift'].includes(goes) ? 'topple' : 'slide';
    const edge = !breaks ? null : tilt ? 'lower' : goes === 'upper' ? 'upper' : goes === 'lower' ? 'lower' : goes === 'lift' ? 'upper' : null;
    const t2 = breaks ? t1 + 1.6 : t1 + 0.6;
    const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
    const ctrl = (t) => ctrlStart + (ctrlEnd - ctrlStart) * Math.min(1, Math.max(0, (t - hold) / (t1 - hold)));
    // toppling: the turn about the edge until another corner lands (an illustration of 'it goes'; the engine's answer is the moment it starts)
    const allPts = shapes.filter((s) => !s.hole).flatMap((s) => s.pts);
    const landTurn = (() => {
      if (kindGo !== 'topple') return 0;
      const px = edge === 'upper' ? b : 0, sgn = edge === 'upper' ? -1 : 1;
      let best = Math.PI / 2;
      for (const [x, y] of allPts) { const dx = (x - px) * sgn; if (dx < -1e-9) { const ang = Math.atan2(y, -dx); if (ang > 1e-6) best = Math.min(best, ang); } }   // an overhanging corner lands after turning through its own angle
      return Math.min(best, Math.PI / 2);
    })();
    const turn = (t) => (kindGo === 'topple' ? landTurn * ease((t - t1) / (t2 - t1)) : 0);
    // sliding: Newton's second law along the plane with friction μR, from rest at the moment it goes
    const slideA = (() => {
      if (kindGo !== 'slide' || W == null) return kindGo === 'slide' ? 1 : 0;
      const m = W / g, Pn = tilt ? 0 : ctrlEnd, al = tilt ? ctrlEnd * D2R : alpha * D2R;
      const R = W * Math.cos(al) - Pn * (tilt ? 0 : cy), net = Math.abs(W * Math.sin(al) - Pn * (tilt ? 0 : cx)) - (mu ?? 0) * Math.max(R, 0);
      return Math.max(net / m, 0.3);
    })();
    const slideDir = kindGo !== 'slide' ? 0 : tilt ? -1 : (goes === 'up' ? 1 : -1);
    const slide = (t) => (kindGo === 'slide' ? slideDir * 0.5 * slideA * Math.max(0, Math.min(t, t2) - t1) ** 2 : 0);
    const f = { kind: 'topple', body, b, xG, yG, shapes, pieces, W, Wn, mu, alpha, tilt, mode: o.mode, g, ctrl, ctrlStart, ctrlEnd, t1, t2, breaks, kindGo, edge, turn, slide,
      force: tilt ? null : { beta: k.beta, xP: k.Px, yP: k.Py, cx: o.cx, cy: o.cy, R: o.Rat, F: o.Fat, s: o.sAt },
      Pmin: o.Pmin, Pmax: o.Pmax, aTop: o.aTop, aSlide: o.aSlide, first: o.first,
      tMax: t2, tFlight: t2, tMid: snap(t1 * 0.6), tLo: hold, hold, pos: (t) => slide(t), vel: (t) => (kindGo === 'slide' && t > t1 ? slideA * (Math.min(t, t2) - t1) : 0), acc: (t) => (kindGo === 'slide' && t > t1 && t < t2 ? slideA : 0), params: { u: 0, theta: 0, h: 0, g } };
    const derived = tilt ? [`${M`alpha = ${d(o.aTop)}°`} (topples)`, ...(o.aSlide != null ? [`${M`alpha = ${d(o.aSlide)}°`} (slides)`] : [])] : [o.Pmin ? `${M`P_min = ${d(o.Pmin)}`}` : '', o.Pmax != null ? `${M`P = ${d(o.Pmax)}`}` : ''].filter(Boolean);
    return { ok: true, mode: 'topple', b, xG, yG, ...o, Rat: undefined, Fat: undefined, sAt: undefined, rows, notes, derived, f };
  }
}

/** The working: the centre of mass if it is built, then the forces and moments. */
export function toppleWorking(s) {
  if (!s?.ok) return [];
  return [{ title: 'Slide or topple', rows: s.rows, note: `The ${s.f && s.f.alpha === 0 && !s.f.tilt ? 'floor' : 'plane'} pushes with one normal force ${M`R`} somewhere on the base, and friction ${M`F`} along it. It stays only while ${M`R >= 0`}, ${M`R`} acts within the base (otherwise it turns about an edge), and friction needs no more than ${M`mu R`} either way (otherwise it slides). On the point of toppling, ${M`R`} acts at the edge: take moments about it.` }];
}

export { SHAPES };
