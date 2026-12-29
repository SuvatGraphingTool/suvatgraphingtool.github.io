// beam.js — a plank (a rod) resting horizontally on two supports, with loads on
// it: its own weight, a particle (a rock, a box), and a person who may walk along
// it. In equilibrium the forces up balance the forces down, and the moments about
// any point balance. Two equations: so two unknowns — the two reactions, or one
// reaction and one other quantity when the paper gives a condition (a reaction's
// size, both reactions equal, one three times the other, or the plank on the
// point of tilting about a support, where the other reaction is zero).
// (Edexcel 6677 M1 Jun 2003 Q1; Nov 2002 Q4; Jan 2007 Q2.)
//
// Moments is a topic of its own (the mechanics build plan, Phase 1). The motion
// on the stage is staging, not physics: the person walks along the plank at a
// steady pace, and at every instant the reactions are the equilibrium's for
// where they stand. If a reaction would have to pull down, the plank tips about
// the other support: that instant is found, and the walk stops there.
//
// CONVENTION. Distances in metres from the end A; forces in newtons, up
// positive; moments anticlockwise positive (B to the right of A).
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
/** How fast the person walks along the plank, for the stage (m s⁻¹). */
export const PACE = 0.6;
/** What may be the one unknown besides the reactions. */
export const FINDS = ['p', 'w', 'b', 'c', 'd', 'L', 'W', 'G'];
const SYM = { p: 'x', w: 'w', b: 'x', c: 'x', d: 'x', L: 'L', W: 'W', G: 'x' };

/**
 * @param k { L, W | m, G, c, d, w | mw, b, wp | mp, p, find, RC, RD, cond, ratio, g }
 *   L        the plank's length;  W its weight (N) or m its mass (kg);  G its centre of mass from A (blank: uniform, L/2)
 *   c, d     the supports' distances from A (blank: c at A, d at B)
 *   w | mw   a particle on it (N or kg), at b from A (blank: at B)
 *   wp | mp  a person on it (N or kg), at p from A: they walk along it on the stage
 *   find     the one quantity to find besides the reactions: p, w, b, c, d, L, W or G (left blank)
 *   RC, RD   a reaction given;  cond 'equal' (RC = RD), 'ratio' (RC = ratio × RD), 'tiltC' / 'tiltD' (on the point of tilting about C / D)
 */
export function solveBeam(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  if (!(g > 0)) return fail('g is the size of the acceleration due to gravity: a positive number.');
  const find = FINDS.includes(k.find) ? k.find : null;
  if (have(k.W) && have(k.m)) return fail('Give the plank’s weight or its mass, not both.');
  if (have(k.w) && have(k.mw)) return fail('Give the particle’s weight or its mass, not both.');
  if (have(k.wp) && have(k.mp)) return fail('Give the person’s weight or their mass, not both.');
  const V = {
    L: k.L, W: have(k.W) ? k.W : have(k.m) ? snap(k.m * g) : undefined, G: k.G, c: have(k.c) ? k.c : 0, d: k.d,
    w: have(k.w) ? k.w : have(k.mw) ? snap(k.mw * g) : undefined, b: k.b, wp: have(k.wp) ? k.wp : have(k.mp) ? snap(k.mp * g) : undefined, p: k.p,
  };
  const loaded = have(V.w) || find === 'w' || have(k.b) || find === 'b', person = have(V.wp);
  if (find) { if (find === 'c' && have(k.c)) return fail('The support C’s distance is the one to find: leave its box empty.'); if (find !== 'c' && have(V[find])) return fail('Leave empty the box of the one to find.'); V[find] = undefined; }
  if (find === 'p' && !person) return fail('To find where the person stands, give their weight or mass.');
  if (find === 'w' && !have(k.b) && !loaded) return fail('The particle whose weight is to be found: say where it is, or leave it at B.');
  if (!have(V.L) && find !== 'L') return fail('Still needed: the plank’s length.');
  if (!have(V.W) && find !== 'W') return fail('Still needed: the plank’s weight or mass.');
  if (person && !have(V.p) && find !== 'p') return fail('Still needed: where the person stands, from A.');
  // what defaults to L (B), or to the middle, is worked out with L, known or not
  const atB = { d: !have(k.d) && find !== 'd', b: !have(k.b) && find !== 'b' }, mid = !have(k.G) && find !== 'G';
  const conds = [];
  if (have(k.RC)) conds.push({ kind: 'RC', v: k.RC });
  if (have(k.RD)) conds.push({ kind: 'RD', v: k.RD });
  if (k.cond === 'equal') conds.push({ kind: 'equal' });
  if (k.cond === 'ratio' || k.cond === 'ratioD') { if (!(have(k.ratio) && k.ratio > 0)) return fail('Give how many times one reaction is the other: a positive number.'); conds.push({ kind: k.cond, v: k.ratio }); }
  if (k.cond === 'tiltC' || k.cond === 'tiltD') conds.push({ kind: k.cond });
  const need = find ? 1 : 0;
  if (conds.length !== need) return fail(find ? `To find that, give one more thing about the reactions: one of them, that they are equal, a ratio, or that the plank is on the point of tilting.${conds.length > 1 ? ' Only one, though: two would be too many.' : ''}` : conds.length ? 'With nothing to find but the reactions, give no condition on them: they are what is found.' : '');
  for (const x of ['L', 'W', 'w', 'wp']) if (have(V[x]) && !(V[x] > 0)) return fail('Lengths and weights are positive numbers.');

  // ── the unknowns: the two reactions, and the one to find. Solved together (two equations and the condition)
  const names = ['RC', 'RD', ...(find ? [find] : [])];
  const val = (u, n) => { const i = names.indexOf(n); return i >= 0 ? u[i] : V[n]; };
  const geo = (u) => { const L = val(u, 'L'); return { L, G: mid ? L / 2 : val(u, 'G'), d: atB.d ? L : val(u, 'd'), b: atB.b ? L : val(u, 'b'), c: val(u, 'c'), W: val(u, 'W'), w: loaded ? val(u, 'w') : 0, wp: person ? V.wp : 0, p: person ? val(u, 'p') : 0 }; };
  const res = (u) => {
    const q = geo(u), RC = u[0], RD = u[1];
    const r = [RC + RD - q.W - q.w - q.wp, RC * q.c + RD * q.d - q.W * q.G - q.w * q.b - q.wp * q.p];
    for (const c0 of conds) r.push(c0.kind === 'RC' ? RC - c0.v : c0.kind === 'RD' ? RD - c0.v : c0.kind === 'equal' ? RC - RD : c0.kind === 'ratio' ? RC - c0.v * RD : c0.kind === 'ratioD' ? RD - c0.v * RC : c0.kind === 'tiltC' ? RD : RC);
    return r;
  };
  // Newton's method on the small system (it is linear but for a product such as R_D × d with both unknown)
  const guessL = have(V.L) ? V.L : 3, Wt = (have(V.W) ? V.W : 100) + (have(V.w) ? V.w : 0) + (V.wp || 0);
  let u = names.map((n) => (n === 'RC' || n === 'RD' ? Wt / 2 : ['p', 'b', 'c', 'd', 'G'].includes(n) ? guessL / 2 : n === 'L' ? 3 : 50));
  for (let it = 0; it < 60; it++) {
    const r0 = res(u), n = u.length, J = [];
    for (let j = 0; j < n; j++) { const h = 1e-6 * Math.max(1, Math.abs(u[j])), u2 = u.slice(); u2[j] += h; const r1 = res(u2); J.push(r1.map((x, i) => (x - r0[i]) / h)); }
    // solve J^T Δ = −r by Gaussian elimination (J is stored by column)
    const A = r0.map((_, i) => [...J.map((col) => col[i]), -r0[i]]);
    let singular = false;
    for (let c0 = 0; c0 < n; c0++) {
      let piv = c0; for (let r = c0 + 1; r < n; r++) if (Math.abs(A[r][c0]) > Math.abs(A[piv][c0])) piv = r;
      if (Math.abs(A[piv][c0]) < 1e-12) { singular = true; break; }
      [A[c0], A[piv]] = [A[piv], A[c0]];
      for (let r = 0; r < n; r++) if (r !== c0) { const fct = A[r][c0] / A[c0][c0]; for (let cc = c0; cc <= n; cc++) A[r][cc] -= fct * A[c0][cc]; }
    }
    if (singular) return fail('These numbers do not fix the unknown: the condition gives no new information here. Check which quantity is to be found.');
    const step = A.map((row, i) => row[n] / row[i]);
    u = u.map((x, i) => x + step[i]);
    if (step.every((s0, i) => Math.abs(s0) < 1e-10 * Math.max(1, Math.abs(u[i])))) break;
  }
  if (!res(u).every((x) => Math.abs(x) < 1e-6) || !u.every(have)) return fail('There is no equilibrium with these numbers.');
  u = u.map((x) => snap(x));
  const q = geo(u), RC = Math.abs(u[0]) < 1e-9 ? 0 : u[0], RD = Math.abs(u[1]) < 1e-9 ? 0 : u[1], X = find ? (Math.abs(u[2]) < 1e-9 ? 0 : u[2]) : null;
  if (!(q.L > 0)) return fail('That would need a plank of no length, or less.');
  const inside = (x) => x >= -1e-9 && x <= q.L + 1e-9;
  if (!inside(q.c) || !inside(q.d)) return fail(find === 'c' || find === 'd' ? `The support would have to be ${M`${d(find === 'c' ? q.c : q.d)} [m]`} from A: not on the plank.` : 'Each support is on the plank: between A and B.');
  if (q.c >= q.d - 1e-9) return fail('The support C is nearer A than the support D, and not at the same point.');
  if (person && !inside(q.p)) return fail(`The person would have to stand ${M`${d(q.p)} [m]`} from A: not on the plank.`);
  if (loaded && !inside(q.b)) return fail(`The particle would have to be ${M`${d(q.b)} [m]`} from A: not on the plank.`);
  if (!inside(q.G)) return fail('The centre of mass is on the plank: between A and B.');
  if (find === 'w' && !(X > 1e-9)) return fail('No particle could do that: it would need a weight of no size, or less.');
  if (find === 'W' && !(X > 1e-9)) return fail('No plank could do that: it would need a weight of no size, or less.');
  if (RC < -1e-9 || RD < -1e-9) return fail(`A support can only push up: here ${RC < 0 ? 'C' : 'D'} would have to pull the plank down, by ${M`${d(Math.abs(RC < 0 ? RC : RD))} [N]`}. The plank would tip about ${RC < 0 ? 'D' : 'C'}.`);

  // ── the working: resolve vertically, then moments about the point that clears what is not wanted
  const tilt = conds[0]?.kind === 'tiltC' ? 'C' : conds[0]?.kind === 'tiltD' ? 'D' : null;
  // a given reaction: moments about the other support leave out the unknown one (as the papers do)
  const pivot = tilt || (conds[0]?.kind === 'RC' ? 'D' : 'C');
  // which reactions are numbers by the time the moments are taken: given, zero, or found by resolving
  const total = !['W', 'w'].includes(find), kc = conds[0]?.kind;
  const RCk = kc === 'RC' || tilt === 'D' || (total && ['RD', 'equal', 'ratio', 'ratioD', 'tiltC'].includes(kc));
  const RDk = kc === 'RD' || tilt === 'C' || (total && ['RC', 'equal', 'ratio', 'ratioD', 'tiltD'].includes(kc));
  const piv = pivot === 'C' ? q.c : q.d;
  const sym = find ? SYM[find] : null;
  const known = (n, v) => (find === n ? sym : d(v));
  // a force (up +) at x: its moment about the pivot, anticlockwise +
  const forces = [
    { up: true, F: RC, x: q.c, fs: 'R_C', ff: RCk ? d(RC) : kc === 'equal' ? 'R' : 'R_C', fx: known('c', q.c) },
    { up: true, F: RD, x: q.d, fs: 'R_D', ff: RDk ? d(RD) : kc === 'equal' ? 'R' : 'R_D', fx: atB.d ? known('L', q.L) : known('d', q.d) },
    { up: false, F: q.W, x: q.G, fs: 'W', ff: known('W', q.W), fx: mid ? (find === 'L' ? '1/2 L' : d(q.G)) : known('G', q.G) },
    ...(loaded ? [{ up: false, F: q.w, x: q.b, fs: 'w', ff: known('w', q.w), fx: atB.b ? known('L', q.L) : known('b', q.b) }] : []),
    ...(person ? [{ up: false, F: q.wp, x: q.p, fs: 'w_P', ff: d(q.wp), fx: known('p', q.p) }] : []),
  ];
  const rows = [];
  const downs = forces.filter((f0) => !f0.up), ups = forces.filter((f0) => f0.up);
  // condition on the reactions, first
  if (conds[0]?.kind === 'equal') rows.push({ f: M`R_C = R_D = R`, s: '', r: 'both the same' });
  if (kc === 'ratio') rows.push({ f: M`R_C = ${d(conds[0].v)} R_D`, s: '', r: '' });
  if (kc === 'ratioD') rows.push({ f: M`R_D = ${d(conds[0].v)} R_C`, s: '', r: '' });
  if (tilt) rows.push({ f: M`R_${tilt === 'C' ? 'D' : 'C'} = 0`, s: '', r: `on the point of tilting about ${tilt}` });
  const upStr = kc === 'equal' ? '2R' : kc === 'ratio' ? `${d(conds[0].v + 1)} R_D` : kc === 'ratioD' ? `${d(conds[0].v + 1)} R_C` : tilt === 'C' ? 'R_C' : tilt === 'D' ? 'R_D' : kc === 'RC' ? `${d(RC)} + R_D` : kc === 'RD' ? `R_C + ${d(RD)}` : 'R_C + R_D';
  void ups;
  rows.push({ f: M`"up" = "down"`, s: M`${upStr} = ${downs.map((f0) => f0.ff).join(' + ')}`, r: !total ? '' : conds[0]?.kind === 'equal' ? M`R = ${d(RC)} [N]` : conds[0]?.kind === 'RC' ? M`R_D = ${d(RD)} [N]` : conds[0]?.kind === 'RD' ? M`R_C = ${d(RC)} [N]` : tilt === 'C' ? M`R_C = ${d(RC)} [N]` : tilt === 'D' ? M`R_D = ${d(RD)} [N]` : kc === 'ratio' ? M`R_D = ${d(RD)} [N]` : kc === 'ratioD' ? M`R_C = ${d(RC)} [N]` : M`R_C + R_D = ${d(snap(RC + RD))} [N]` });
  // moments about the pivot: clockwise = anticlockwise, each force's arm from the pivot
  const arm = (f0) => {
    const dx = f0.x - piv, pv = pivot === 'C' ? forces[0].fx : forces[1].fx;
    if (Math.abs(dx) < 1e-12 && f0.fx !== sym && pv !== sym) return null;
    const ax = f0.fx === sym || pv === sym || f0.fx === '1/2 L' || f0.fx === 'L' ? (pv === '0' ? f0.fx : dx > 0 ? `(${f0.fx} - ${pv})` : `(${pv} - ${f0.fx})`) : d(Math.abs(dx));
    return { ax, anti: (f0.up ? 1 : -1) * Math.sign(dx) > 0 };
  };
  const terms = forces.map((f0) => ({ f0, a: arm(f0) })).filter((x) => x.a && !(x.f0.up && Math.abs(x.f0.F) < 1e-12 && (tilt || x.f0.ff === '0')));
  const side = (anti) => terms.filter((x) => x.a.anti === anti).map((x) => `${x.f0.ff} * ${x.a.ax}`).join(' + ') || '0';
  rows.push({ f: M`"moments about ${pivot}, clockwise" = "anticlockwise"`, s: M`${side(false)} = ${side(true)}`, r: find ? M`${sym} = ${d(X)}${['w', 'W'].includes(find) ? ' [N]' : ' [m]'}` : M`R_${pivot === 'C' ? 'D' : 'C'} = ${d(pivot === 'C' ? RD : RC)} [N]` });
  if (!find) rows.push({ f: M`R_C + R_D = ${d(snap(q.W + q.w + q.wp))}`, s: M`R_${pivot === 'C' ? 'C' : 'D'} = ${d(snap(q.W + q.w + q.wp))} - ${d(pivot === 'C' ? RD : RC)}`, r: M`R_${pivot === 'C' ? 'C' : 'D'} = ${d(pivot === 'C' ? RC : RD)} [N]` });
  else if (!['equal'].includes(conds[0]?.kind)) rows.push({ f: M`"and the reactions"`, s: '', r: M`R_C = ${d(RC)} [N], R_D = ${d(RD)} [N]` });

  // ── the stage's motion: the person walks from A to B; the reactions follow; past a reaction of zero the plank tips
  const reactAt = (pp) => {   // the reactions with the person at pp (everything else as solved): moments about C, then resolving
    const tot = q.W + q.w + q.wp, mC = q.W * (q.G - q.c) + q.w * (q.b - q.c) + q.wp * (pp - q.c);
    const rd = mC / (q.d - q.c); return { RC: tot - rd, RD: rd };
  };
  let tTip = null, tipAbout = null, tP = null;
  // the reactions are linear in where the person stands: where both are 0 or more, the plank balances
  let walkFrom = 0, walkTo = q.L, hiEnd = q.L, hiKey = null;
  if (person) {
    const r0 = reactAt(0), r1 = reactAt(q.L);
    for (const key of ['RC', 'RD']) {
      const sl = (r1[key] - r0[key]) / q.L;
      if (Math.abs(sl) < 1e-12) continue;
      const z = -r0[key] / sl;                     // where this reaction is zero
      if (sl > 0) walkFrom = Math.max(walkFrom, z); else if (z < hiEnd) { hiEnd = z; hiKey = key; }
    }
    walkFrom = snap(Math.max(0, Math.min(walkFrom, q.p)));   // it starts where it balances (A, unless it cannot there)
    tP = snap((q.p - walkFrom) / PACE);
    if (hiKey && hiEnd < q.L - 1e-9) { tTip = snap((hiEnd - walkFrom) / PACE); tipAbout = hiKey === 'RC' ? 'D' : 'C'; }
  }
  const tWalk = person ? (tTip != null ? tTip : snap((walkTo - walkFrom) / PACE)) : 0;
  const PLACE = 0.8, tMax = person ? snap(tWalk + (tTip != null ? 1.6 : 0.8)) : 3;
  const where = (t) => (person ? walkFrom + PACE * Math.min(Math.max(t, 0), tWalk) : null);
  // the particle is put down at PLACE, unless the plank could not balance without it
  const alone = (() => { const mC = q.W * (q.G - q.c), rd = mC / (q.d - q.c); return rd >= -1e-9 && q.W - rd >= -1e-9; })();
  const placed = (t) => !loaded || person || !alone || t >= PLACE;
  const reactions = (t) => {
    if (person) return reactAt(where(t));
    if (!placed(t)) { const mC = q.W * (q.G - q.c), rd = mC / (q.d - q.c); return { RC: q.W - rd, RD: rd }; }
    return { RC, RD };
  };
  // how far the plank has tipped, for the stage (radians, about the support it tips over): only after a tip
  const tipAngle = (t) => (tTip == null || t <= tTip ? 0 : Math.min(0.35, 0.9 * (t - tTip) ** 2));

  const notes = [];
  if (find) notes.push(`${{ p: 'The person stands', w: 'The particle weighs', b: 'The particle is', c: 'The support C is', d: 'The support D is', L: 'The plank is', W: 'The plank weighs', G: 'The centre of mass is' }[find]} ${M`${d(X)}${['w', 'W'].includes(find) ? ' [N]' : ' [m]'}`}${['p', 'b', 'c', 'd', 'G'].includes(find) ? ' from A' : find === 'L' ? ' long' : ''}.`);
  notes.push(`The supports push up with ${M`R_C = ${d(RC)} [N]`} and ${M`R_D = ${d(RD)} [N]`}${tilt ? `: on the point of tilting about ${tilt}, the reaction at ${tilt === 'C' ? 'D' : 'C'} is zero` : ''}.`);
  if (person && tTip != null) notes.push(`Walking on towards B, the reaction at ${tipAbout === 'D' ? 'C' : 'D'} falls to zero ${M`${d(snap(where(tTip)))} [m]`} from A: there the plank tips about ${tipAbout}.`);
  else if (person) notes.push('Walking from A to B, both reactions stay positive: the plank never tips.');
  const derived = [`${M`R_C = ${d(RC)} [N]`}`, `${M`R_D = ${d(RD)} [N]`}`, ...(find ? [`${M`${sym} = ${d(X)}`}`] : [])];

  const f = {
    kind: 'beam', ...q, RC, RD, find, X, sym, pivot, tilt, conds, loaded, person, atB, mid, tP, tTip, tipAbout, tWalk, tMax, tFlight: tMax, PLACE,
    where, placed, reactions, tipAngle, tMid: person ? tP : 2,
    // the graphs' motion: the person's distance from A (or nothing moves)
    pos: (t) => (person ? where(t) : 0), vel: (t) => (person && t < tWalk ? PACE : 0), acc: () => 0,
    params: { u: 0, theta: 0, h: 0, g },
  };
  return { ok: true, mode: 'beam', RC, RD, R: RC, X, x: X, CD: snap(q.d - q.c), AD: q.d, rows, notes, derived, f };
}

/** The working, as the paper goes: resolve, then take moments. */
export function beamWorking(s) {
  if (!s?.ok) return [];
  const f = s.f;
  return [{ title: f.find ? 'Equilibrium: resolve, then moments' : 'The reactions', rows: s.rows, note: `In equilibrium the forces up balance the forces down, and about any point the clockwise moments balance the anticlockwise ones. Moments here are taken about ${f.pivot}${f.tilt ? ', the support it is about to tilt over' : ''}, which leaves out its reaction.` }];
}
