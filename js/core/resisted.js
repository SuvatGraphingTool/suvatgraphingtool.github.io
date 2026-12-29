// resisted.js — a particle on a straight line against a resistance that grows
// with its speed: k₁v, k₂v², or both. It falls (or slides down a smooth slope),
// is projected upwards and comes back, or moves on the level, with or without a
// constant driving force. Newton's second law gives the acceleration as a
// function of v alone, so the variables separate:
//     m dv/dt = A m − k₁v − k₂v²   →   ∫ dv ⁄ a(v) = ∫ dt
//     m v dv/dx = …               →   ∫ v dv ⁄ a(v) = ∫ dx
// Each pure case is integrated exactly, the way the mark schemes do it
// (logarithms, partial fractions, an arctangent going up); the mixed case
// k₁v + k₂v² numerically. Then the terminal speed, the speed at a time, the time
// and distance to a speed, the speed at a distance, where it stops (if it ever
// does), the top of a throw upwards and the way back down.
// (CAIE 9709/51 Nov 2012 Q3, Jun 2013 Q4, Jun 2014 Q6; 9231/31 Nov 2022 Q4.)
//
// The resistance kv: the build plan's Phase 3 left it unbuilt; built 29 Dec.
//
// CONVENTION. Positive is the way it starts moving: down for a fall, up for a
// throw upwards (then down on the way back), forwards on the level. The
// resistance always opposes the motion; the driving force, if any, acts forwards.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const D2R = Math.PI / 180;

/** One direction of travel: a(v) = A − c1 v − c2 v², from speed u, exactly where it can be. */
export function phase(A, c1, c2, u) {
  const a = (v) => A - c1 * v - c2 * v * v;
  // terminal speed: the positive root of a(v) = 0 (none when A ≤ 0)
  let V = null;
  if (A > 0) V = c2 > 0 ? (-c1 + Math.sqrt(c1 * c1 + 4 * c2 * A)) / (2 * c2) : A / c1;
  const pure = c1 > 0 && c2 === 0 ? 'lin' : c2 > 0 && c1 === 0 ? 'quad' : 'mix';
  let tAtV = null, xAtV = null, vAtT = null, xAtT = null;
  if (pure === 'lin') {
    const c = c1;
    if (A > 0 || A < 0) {
      const W = A / c;                                         // V if A > 0; −B ⁄ c if A < 0
      tAtV = (v) => Math.log((u - W) / (v - W)) / c;
      vAtT = (t) => W + (u - W) * Math.exp(-c * t);
      xAtT = (t) => W * t + ((u - W) * (1 - Math.exp(-c * t))) / c;
      xAtV = (v) => (u - v) / c + (A / (c * c)) * Math.log((A - c * u) / (A - c * v));
    } else {
      tAtV = (v) => Math.log(u / v) / c; vAtT = (t) => u * Math.exp(-c * t); xAtT = (t) => (u * (1 - Math.exp(-c * t))) / c; xAtV = (v) => (u - v) / c;
    }
  } else if (pure === 'quad') {
    const c = c2;
    if (A > 0) {
      const at = (v) => Math.log(Math.abs((V + v) / (V - v))) / (2 * c * V);
      tAtV = (v) => at(v) - at(u);
      if (Math.abs(u - V) < 1e-12) { vAtT = () => V; xAtT = (t) => V * t; }
      else {
        const K = (V + u) / (V - u);   // (V + v) ⁄ (V − v) = K e^(2cVt)
        vAtT = (t) => { const E = K * Math.exp(2 * c * V * t); return (V * (E - 1)) / (E + 1); };
        xAtT = (t) => (1 / c) * Math.log(Math.abs((K * Math.exp(c * V * t) + Math.exp(-c * V * t)) / (K + 1)));
      }
      xAtV = (v) => Math.log((A - c * u * u) / (A - c * v * v)) / (2 * c);
    } else if (A === 0) {
      tAtV = (v) => (1 / v - 1 / u) / c; vAtT = (t) => u / (1 + c * u * t); xAtT = (t) => Math.log(1 + c * u * t) / c; xAtV = (v) => Math.log(u / v) / c;
    } else {
      const B = -A, s = Math.sqrt(B * c), q = Math.sqrt(c / B);
      tAtV = (v) => (Math.atan(u * q) - Math.atan(v * q)) / s;
      vAtT = (t) => Math.tan(Math.atan(u * q) - s * t) / q;
      xAtT = (t) => (1 / c) * Math.log(Math.cos(Math.atan(u * q) - s * t) / Math.cos(Math.atan(u * q)));
      xAtV = (v) => Math.log((B + c * u * u) / (B + c * v * v)) / (2 * c);
    }
  }
  // when (and where) the speed reaches 0: only when A < 0 does it in a finite time; with A = 0 it creeps
  let tStop = null, xStop = null;
  if (A < 0) {
    if (pure === 'mix') { tStop = simpson((v) => 1 / -a(v), 0, u); xStop = simpson((v) => v / -a(v), 0, u); }
    else { tStop = tAtV(0); xStop = xAtV(0); }
  } else if (A === 0) { tStop = Infinity; xStop = pure === 'lin' ? u / c1 : pure === 'quad' ? Infinity : simpsonInf(c1, c2, u); }
  return { a, V, pure, tAtV, xAtV, vAtT, xAtT, tStop, xStop };
}

function simpson(fn, lo, hi, n = 4000) {
  if (hi === lo) return 0;
  const h = (hi - lo) / n; let s = fn(lo) + fn(hi);
  for (let i = 1; i < n; i++) s += fn(lo + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
// coasting with k1 v + k2 v²: v dv/dx = −(c1 v + c2 v²) → dx = −dv ⁄ (c1 + c2 v): finite
function simpsonInf(c1, c2, u) { return Math.log(1 + (c2 * u) / c1) / c2; }

/** RK4 in time for a(v), from x = 0, v = u, until stop(t, x, v) — arrays for the stage. */
function march(a, u, stop, tCap, dt) {
  const T = [0], X = [0], V = [u];
  let t = 0, x = 0, v = u;
  for (let i = 0; i < 400000; i++) {
    const k1 = a(v), k2 = a(v + (dt / 2) * k1), k3 = a(v + (dt / 2) * k2), k4 = a(v + dt * k3);
    const vN = v + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4), xN = x + (dt / 6) * (v + 2 * (v + (dt / 2) * k1) + 2 * (v + (dt / 2) * k2) + (v + dt * k3));
    t += dt; x = xN; v = vN;
    T.push(t); X.push(x); V.push(v);
    if (stop(t, x, v) || t >= tCap) break;
  }
  return { T, X, V };
}

const lerpAt = (T, Y) => (t) => {
  const c = Math.min(Math.max(t, 0), T.at(-1)); let lo = 0, hi = T.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (T[mid] <= c) lo = mid; else hi = mid; }
  const w = T[hi] > T[lo] ? (c - T[lo]) / (T[hi] - T[lo]) : 0; return Y[lo] + (Y[hi] - Y[lo]) * w;
};

// the resistance as source notation: "0.8v", "2v^2", "0.6v + 0.1v^2"
const resSrc = (k1, k2, v = 'v') => [k1 ? `${k1 === 1 ? '' : d(k1)}${v}` : '', k2 ? `${k2 === 1 ? '' : d(k2)}${v}^2` : ''].filter(Boolean).join(' + ');
const lin = (A, c, v = 'v') => (A === 0 ? `-${c === 1 ? '' : d(c)}${v}` : `${d(A)} - ${c === 1 ? '' : d(c)}${v}`);

/**
 * @param k { m, setting, alpha, D, k1, k2, u0, h, tAsk, vAsk, xAsk, g }
 *   m the mass; setting 'fall' (down, or down a smooth slope at alpha), 'up' (projected upwards, or up the slope),
 *   or 'level'; D a constant driving force forwards (N); the resistance k1 v + k2 v² (N);
 *   u0 its speed at the start (m s⁻¹); h the height it falls to the ground (a fall), if there is a ground;
 *   tAsk a time, vAsk a speed, xAsk a distance the paper asks about
 */
export function solveResisted(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  if (!(g > 0)) return fail('Give g as a positive number.');
  if (!(have(k.m) && k.m > 0)) return fail('Still needed: the particle’s mass.');
  const m = k.m, k1 = have(k.k1) ? k.k1 : 0, k2 = have(k.k2) ? k.k2 : 0;
  if (k1 < 0 || k2 < 0) return fail('A resistance opposes the motion: give its coefficients as positive numbers.');
  if (!(k1 > 0 || k2 > 0)) return fail(`Still needed: the resistance — ${M`k`} in ${M`kv`}, or in ${M`kv^2`}, or both.`);
  const setting = ['fall', 'up', 'level'].includes(k.setting) ? k.setting : 'level';
  if (have(k.alpha) && !(k.alpha > 0 && k.alpha < 90)) return fail('The slope’s angle is between 0 and 90°.');
  const sa = setting === 'level' ? 0 : have(k.alpha) ? Math.sin(k.alpha * D2R) : 1;
  const D = have(k.D) ? k.D : 0;
  if (D < 0) return fail('The driving force acts forwards: give it as a positive number.');
  if (D > 0 && setting === 'up') return fail('A driving force on a particle projected upwards is not modelled here: it would have to turn round with it. Choose a fall or the level.');
  const u = have(k.u0) ? k.u0 : 0;
  if (!(u >= 0)) return fail('Its speed at the start is 0 or more.');
  const c1 = snap(k1 / m), c2 = snap(k2 / m), gs = snap(g * sa);
  const A = snap((setting === 'fall' ? gs : setting === 'up' ? -gs : 0) + D / m);
  if (setting === 'up' && !(u > 0)) return fail('Projected upwards: give the speed it is projected with.');
  if (setting === 'up' && !(A < 0)) return fail('The driving force is more than the weight’s pull back: it would never come down. Choose level or a fall instead.');
  if (u === 0 && A <= 0) return fail('From rest with nothing to push it on, it never moves.');
  const ph = phase(A, c1, c2, u);
  const rows = [], notes = [];
  const mg = `${m === 1 ? '' : d(m)}g${sa === 1 ? '' : ` sin ${d(k.alpha)}°`}`;
  const forces = [setting === 'fall' ? mg : '', D ? d(D) : ''].filter(Boolean).join(' + ');
  const resMinus = [k1 ? `${k1 === 1 ? '' : d(k1)}v` : '', k2 ? `${k2 === 1 ? '' : d(k2)}v^2` : ''].filter(Boolean).join(' - ');   // each resistance taken away on its own
  const rhs = setting === 'up' ? `-${mg} - ${resMinus}` : forces ? `${forces} - ${resMinus}` : `-${resMinus}`;
  const accSrc = (v = 'v') => [A ? d(A) : '', c1 ? `${A ? ' - ' : '-'}${c1 === 1 ? '' : d(c1)}${v}` : '', c2 ? `${A || c1 ? ' - ' : '-'}${c2 === 1 ? '' : d(c2)}${v}^2` : ''].join('');
  rows.push({ f: M`m (dv)/(dt) = F - R`, s: M`${m === 1 ? '' : d(m)} (dv)/(dt) = ${rhs}`, r: M`(dv)/(dt) = ${accSrc()}` });

  // ── the terminal speed (when the push forwards and the resistance balance)
  const V = ph.V != null ? snap(ph.V) : null;
  if (V != null) rows.push({ f: M`(dv)/(dt) = 0`, s: M`${accSrc('V')} = 0`, r: M`V = ${d(V)} [m s^-1] "(terminal speed)"` });

  // ── separating the variables, the pure cases as the mark schemes write them
  const sep = [];
  if (ph.pure === 'lin') {
    if (A > 0) {
      const above = u > A / c1, arg = (v) => (above ? `${c1 === 1 ? '' : d(c1)}${v} - ${d(A)}` : lin(A, c1, v));
      sep.push({ f: M`int 1/(${lin(A, c1)}) dv = int dt`, s: M`-1/${d(c1)} ln(${arg('v')}) = t + C`, r: M`C = -1/${d(c1)} ln(${above ? d(snap(c1 * u - A)) : d(snap(A - c1 * u))})` });
    }
    else sep.push({ f: M`int 1/(${A ? `${d(-A)} + ` : ''}${c1 === 1 ? '' : d(c1)}v) dv = -int dt`, s: M`1/${d(c1)} ln(${A ? `${d(-A)} + ` : ''}${c1 === 1 ? '' : d(c1)}v) = -t + C`, r: M`C = 1/${d(c1)} ln(${A ? `${d(-A)} + ` : ''}${d(snap(c1 * u))})` });
  } else if (ph.pure === 'quad') {
    if (A > 0) sep.push({ f: M`int 1/(${d(c2)}(${d(snap(V * V))} - v^2)) dv = int dt`, s: u > V ? M`1/(${d(snap(2 * c2 * V))}) ln((v + ${d(V)})/(v - ${d(V)})) = t + C` : M`1/(${d(snap(2 * c2 * V))}) ln((${d(V)} + v)/(${d(V)} - v)) = t + C`, r: M`C = 1/(${d(snap(2 * c2 * V))}) ln((${d(snap(V + u))})/(${d(snap(Math.abs(V - u)))}))` });
    else if (A === 0) sep.push({ f: M`int 1/v^2 dv = -${d(c2)} int dt`, s: M`1/v = ${d(c2)} t + C`, r: M`C = 1/${d(u)}` });
    else sep.push({ f: M`int 1/(${d(-A)} + ${d(c2)}v^2) dv = -int dt`, s: M`1/(${d(snap(Math.sqrt(-A * c2)))}) arctan(${d(snap(Math.sqrt(c2 / -A)))} v) = -t + C`, r: M`C = 1/(${d(snap(Math.sqrt(-A * c2)))}) arctan(${d(snap(u * Math.sqrt(c2 / -A)))})` });
  } else sep.push({ f: M`int 1/(${accSrc()}) dv = int dt`, s: '', r: M`"worked numerically: two resistances together"` });
  rows.push(...sep);

  // ── the distance between two speeds, as the mark schemes integrate v dv ⁄ a(v): the pure cases exactly, with the
  //    numbers in; the mixed case says it is numerical. Its value is the engine's, found the same way below.
  // vT may be the letter v (a speed still to be found): then |A − k v| is written the way round that is positive
  const xWork = (vF, vT, Aa = A) => {
    const sym = vT === 'v', dv = (x) => (x === 'v' ? 'v' : d(x));
    const absTerm = (k, pow) => {
      if (!sym) return d(snap(Math.abs(Aa - k * (pow === 2 ? vT * vT : vT))));
      const kv = `${k === 1 ? '' : d(k)}v${pow === 2 ? '^2' : ''}`;
      return Aa < 0 ? `${d(-Aa)} + ${kv}` : Aa - k * (pow === 2 ? vF * vF : vF) > 0 ? `${d(Aa)} - ${kv}` : `${kv} - ${d(Aa)}`;
    };
    if (ph.pure === 'lin') {
      const lead = `(${dv(vF)} - ${dv(vT)})/${d(c1)}`;
      if (!Aa) return lead;
      const P = snap(Math.abs(Aa - c1 * vF));
      return `${lead} ${Aa < 0 ? '-' : '+'} ${d(snap(Math.abs(Aa)))}/${d(c1)}^2 ln(${d(P)}/(${absTerm(c1, 1)}))`;
    }
    if (ph.pure === 'quad') {
      if (!Aa) return `1/${d(c2)} ln(${dv(vF)}/${dv(vT)})`;
      const P = snap(Math.abs(Aa - c2 * vF * vF));
      return `1/(2 * ${d(c2)}) ln(${d(P)}/(${absTerm(c2, 2)}))`;
    }
    return '"Simpson’s rule, two resistances together"';
  };
  const vdvdx = (Aa = A) => `v (dv)/(dx) = ${[Aa ? d(Aa) : '', c1 ? `${Aa ? ' - ' : '-'}${c1 === 1 ? '' : d(c1)}v` : '', c2 ? `${Aa || c1 ? ' - ' : '-'}${c2 === 1 ? '' : d(c2)}v^2` : ''].join('')}`;

  // ── the motion in time, for the stage (and the mixed case's answers)
  const tau = 1 / Math.max(c1 + c2 * Math.max(u, V ?? 0, 1e-3), 1e-6);
  const dt = Math.min(tau / 400, 0.01);
  let ground = setting === 'fall' && have(k.h) ? (k.h > 0 ? k.h : null) : null;
  // "it reaches the ground just as its speed is v": the ground is where that speed comes
  if (k.landAtV && setting === 'fall' && have(k.vAsk) && ground == null) {
    const vq = k.vAsk, okV = V != null ? (vq - u) * (V - vq) > 0 : false;
    if (!okV) return fail(`It never reaches ${M`${d(vq)} [m s^-1]`} on the way down, so the ground cannot be there.`);
    ground = snap(ph.xAtV ? ph.xAtV(vq) : simpson((w) => w / ph.a(w), u, vq));
  }
  if (setting === 'fall' && have(k.h) && !(k.h > 0)) return fail('The height it falls is more than 0.');
  let run, tTop = null, H = null, back = null;
  if (setting === 'up') {
    // up to the top, then back down from rest with the resistance turned round
    tTop = snap(ph.tStop); H = snap(ph.xStop);
    const up = march(ph.a, u, (t, x, v) => v <= 0, tTop * 1.2, Math.min(tTop / 600, 0.01));
    // trim the last step to the top exactly
    const n = up.T.length - 1; up.T[n] = tTop; up.X[n] = H; up.V[n] = 0;
    const A2 = snap(gs + 0); const down = phase(A2, c1, c2, 0);
    const dn = march(down.a, 0, (t, x) => x >= H, 60, Math.min(tau / 400, 0.01));
    const m2 = dn.T.length - 1, xl = dn.X[m2 - 1], xr = dn.X[m2], w = xr > xl ? (H - xl) / (xr - xl) : 1;
    const tDown = dn.T[m2 - 1] + w * (dn.T[m2] - dn.T[m2 - 1]), vBack = dn.V[m2 - 1] + w * (dn.V[m2] - dn.V[m2 - 1]);
    dn.T[m2] = tDown; dn.X[m2] = H; dn.V[m2] = vBack;
    back = { tDown: snap(tDown), vBack: snap(vBack), tTotal: snap(tTop + tDown), V: down.V != null ? snap(down.V) : null };
    // join, as a height above the start (x) and an upwards velocity (v)
    run = { T: [...up.T, ...dn.T.slice(1).map((t) => t + tTop)], X: [...up.X, ...dn.X.slice(1).map((x) => H - x)], V: [...up.V, ...dn.V.slice(1).map((v) => -v)] };
    rows.push({ f: M`v = 0 "at the top"`, s: '', r: M`t = ${d(tTop)} [s]` });
    rows.push({ f: M`v (dv)/(dx) = ${accSrc()}`, s: M`H = int_0^${d(u)} v/(${[d(-A), c1 ? `${c1 === 1 ? '' : d(c1)}v` : '', c2 ? `${c2 === 1 ? '' : d(c2)}v^2` : ''].filter(Boolean).join(' + ')}) dv = ${xWork(u, 0)}`, r: M`H = ${d(H)} [m] "above the start"` });
    // down again, from rest at the top through H: the resistance now acts upwards
    const downS = ph.pure === 'quad' ? M`v^2 = ${d(gs)}/${d(c2)}(1 - e^{-2 * ${d(c2)} * ${d(H)}})`
      : ph.pure === 'lin' ? M`${d(H)} = -v/${d(c1)} - ${d(gs)}/${d(c1)}^2 ln(1 - (${d(c1)}v)/${d(gs)}) "(solved numerically)"`
        : M`"Simpson’s rule, from rest through" ${d(H)} [m]`;
    rows.push({ f: M`"down again:" ${vdvdx(gs)}`, s: downS, r: M`v = ${d(back.vBack)} [m s^-1] "when it is back"` });
  } else {
    const xEnd = ground ?? (ph.xStop != null && isFinite(ph.xStop) ? ph.xStop * 0.995 : null);
    const vNear = V != null ? (v) => Math.abs(v - V) < 0.01 * Math.max(V, 1e-9) : () => false;
    const tCap = ground ? 60 : Math.min(60, Math.max(8 * tau, 1));
    run = march(ph.a, u, (t, x, v) => (xEnd != null && x >= xEnd) || (xEnd == null && V != null && vNear(v) && t > 3 * tau) || (V == null && v < 0.003 * Math.max(u, 1e-9)) || (ground == null && t > 6 * tau && (V == null || vNear(v))), tCap, dt);
    if (ground) { const n = run.T.length - 1; if (run.X[n] >= ground) { const xl = run.X[n - 1], w = (ground - xl) / (run.X[n] - xl); run.T[n] = run.T[n - 1] + w * (run.T[n] - run.T[n - 1]); run.V[n] = run.V[n - 1] + w * (run.V[n] - run.V[n - 1]); run.X[n] = ground; } }
  }
  const pos = lerpAt(run.T, run.X), vel = lerpAt(run.T, run.V);
  const tEnd = snap(run.T.at(-1));
  const accT = (t) => { const v = vel(t); if (setting === 'up' && v < 0) return snap(-(gs - c1 * -v - c2 * v * v)); return ph.a(v); };
  const numT = (vq) => { for (let i = 1; i < run.T.length; i++) { const a0 = run.V[i - 1], a1 = run.V[i]; if ((a0 - vq) * (a1 - vq) <= 0 && a0 !== a1) return run.T[i - 1] + ((vq - a0) / (a1 - a0)) * (run.T[i] - run.T[i - 1]); } return null; };

  // ── the questions asked
  let vAtT = null, tAtV = null, xAtV = null, vAtX = null, tAtX = null, xAtT = null;
  const forwards = setting !== 'up';
  if (have(k.tAsk)) {
    if (!(k.tAsk >= 0)) return fail('A time is 0 or more.');
    if (setting === 'up' && k.tAsk > tTop) { if (k.tAsk > back.tTotal) return fail(`It is back where it started at ${M`t = ${d(back.tTotal)} [s]`}: that time is after it.`); vAtT = snap(vel(k.tAsk)); xAtT = snap(pos(k.tAsk)); }
    else if (ground && k.tAsk > tEnd + 1e-9) return fail(`It reaches the ground at ${M`t = ${d(snap(tEnd))} [s]`}, before then.`);
    else if (ph.vAtT) { vAtT = snap(ph.vAtT(k.tAsk)); xAtT = snap(ph.xAtT(k.tAsk)); }
    else if (k.tAsk <= tEnd) { vAtT = snap(vel(k.tAsk)); xAtT = snap(pos(k.tAsk)); }
    else { const far = march(ph.a, u, () => false, k.tAsk, Math.max(dt, k.tAsk / 300000)); const n = far.T.length - 1, w = (k.tAsk - far.T[n - 1]) / (far.T[n] - far.T[n - 1]); vAtT = snap(far.V[n - 1] + w * (far.V[n] - far.V[n - 1])); xAtT = snap(far.X[n - 1] + w * (far.X[n] - far.X[n - 1])); }
    rows.push({ f: M`t = ${d(k.tAsk)}`, s: ph.pure === 'lin' && forwards ? M`v = ${A ? `${d(snap(A / c1))} ${u - A / c1 < 0 ? '-' : '+'} ${d(snap(Math.abs(u - A / c1)))}` : d(u)} e^{-${d(c1)} * ${d(k.tAsk)}}` : '', r: M`v = ${d(vAtT)} [m s^-1]` });
  }
  if (have(k.vAsk)) {
    const vq = k.vAsk;
    if (!(vq >= 0)) return fail('A speed is 0 or more.');
    if (setting === 'up') {
      if (vq > u) return fail('Going up it only slows down: it never reaches a speed above the one it starts with.');
      tAtV = snap(ph.tAtV ? ph.tAtV(vq) : numT(vq)); xAtV = snap(ph.xAtV ? ph.xAtV(vq) : pos(tAtV));
    } else {
      const between = V != null ? (vq - u) * (V - vq) >= 0 && Math.abs(vq - V) > 1e-12 : vq <= u && (vq > 0 || (ph.pure === 'lin' && A === 0 ? false : false));
      if (V != null && Math.abs(vq - V) < 1e-12 && Math.abs(u - V) > 1e-12) return fail(`It only tends to ${M`${d(V)} [m s^-1]`}, the terminal speed: it never quite gets there.`);
      if (Math.abs(vq - u) < 1e-12) { tAtV = 0; xAtV = 0; }
      else if (!between) return fail(V != null ? `From ${M`${d(u)} [m s^-1]`} the speed moves towards the terminal speed ${M`${d(V)} [m s^-1]`} and never past it: ${M`${d(vq)} [m s^-1]`} is never reached.` : vq === 0 ? 'With nothing driving it, the resistance only ever slows it: it never quite stops.' : `It slows from ${M`${d(u)} [m s^-1]`}: it never speeds up to that.`);
      else { tAtV = snap(ph.tAtV ? ph.tAtV(vq) : numT(vq)); xAtV = snap(ph.xAtV ? ph.xAtV(vq) : simpson((w) => w / ph.a(w), u, vq)); }
      if (ground && xAtV > ground + 1e-9) return fail(`It reaches the ground at ${M`${d(snap(run.V.at(-1)))} [m s^-1]`}, before that speed.`);
    }
    rows.push({ f: M`v = ${d(vq)}`, s: '', r: M`t = ${d(tAtV)} [s]` });
    rows.push({ f: M`${vdvdx()}`, s: M`x = int_${d(u)}^${d(vq)} v/(${accSrc()}) dv = ${xWork(u, vq)}`, r: M`x = ${d(xAtV)} [m]` });
  }
  if (have(k.xAsk)) {
    const xq = k.xAsk;
    if (!(xq >= 0)) return fail('A distance is 0 or more.');
    const reach = setting === 'up' ? H : ground ?? ph.xStop;
    if (reach != null && xq > reach + 1e-9) return fail(setting === 'up' ? `It goes up only ${M`${d(H)} [m]`}.` : ground ? `It reaches the ground after ${M`${d(ground)} [m]`}.` : `It only ever covers ${M`${d(snap(reach))} [m]`}: it never gets that far.`);
    // speed at a distance: invert x(v) by bisection on the exact x(v) where there is one
    const xv = ph.xAtV ?? ((w) => simpson((z) => z / ph.a(z), u, w));
    let lo = u, hi = setting === 'up' || (V == null) ? 0 : V; if (V != null && Math.abs(u - V) < 1e-12) { vAtX = V; } else {
      for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (xv(mid) < xq) lo = mid; else hi = mid; }
      vAtX = snap((lo + hi) / 2);
    }
    tAtX = snap(ph.tAtV && Math.abs(vAtX - (V ?? -1)) > 1e-9 ? ph.tAtV(vAtX) : numT(vAtX) ?? 0);
    rows.push({ f: M`${vdvdx()}`, s: M`${d(xq)} = ${xWork(u, 'v')} "solved for" v`, r: M`v = ${d(vAtX)} [m s^-1]` });
  }
  // coasting: where (and whether) it stops
  const coast = setting === 'level' && A === 0;
  if (coast) {
    if (ph.pure === 'quad') rows.push({ f: M`v (dv)/(dx) = -${d(c2)} v^2`, s: M`ln v = -${d(c2)} x + ln ${d(u)}`, r: M`"never stops: " x "grows without limit"` });
    else rows.push({ f: M`v (dv)/(dx) = -${ph.pure === 'lin' ? `${d(c1)}v` : accSrc().slice(1)}`, s: ph.pure === 'lin' ? M`x = (${d(u)} - v)/${d(c1)}` : '', r: M`x -> ${d(snap(ph.xStop))} [m] "as" v -> 0` });
  }

  // ── what it all means
  if (setting === 'up') notes.push(`Going up, the weight and the resistance both slow it: it stops ${M`${d(H)} [m]`} up, after ${M`${d(tTop)} [s]`}. Coming down, the resistance turns round and holds it back, so it takes longer, ${M`${d(back.tDown)} [s]`}, and comes back slower, at ${M`${d(back.vBack)} [m s^-1]`} — not the ${M`${d(u)} [m s^-1]`} it went up with.`);
  else if (V != null) notes.push(`The resistance grows with the speed until it balances the push forwards: the speed tends to ${M`${d(V)} [m s^-1]`}, the terminal speed, ${u < V ? 'from below' : u > V ? 'from above' : 'and starts there'}, and never passes it.`);
  else if (coast) notes.push(ph.pure === 'quad' ? `With a resistance ${M`${resSrc(k1, k2)}`} and nothing driving it, it slows ever more gently: it never stops, and in time goes as far as you like.` : `With nothing driving it, it never quite stops — the speed only halves, and halves again — but the distance is finite: at most ${M`${d(snap(ph.xStop))} [m]`}.`);
  if (vAtT != null) notes.push(`At ${M`t = ${d(k.tAsk)} [s]`} its speed is ${M`${d(Math.abs(vAtT))} [m s^-1]`}${setting === 'up' && vAtT < 0 ? ', on the way down' : ''}.`);
  if (tAtV != null) notes.push(`It reaches ${M`${d(k.vAsk)} [m s^-1]`}${setting === 'up' ? ' on the way up' : ''} after ${M`${d(tAtV)} [s]`}, ${M`${d(xAtV)} [m]`} from the start.`);
  if (vAtX != null) notes.push(`After ${M`${d(k.xAsk)} [m]`} its speed is ${M`${d(vAtX)} [m s^-1]`}.`);
  if (ground) notes.push(`It reaches the ground, ${M`${d(ground)} [m]`} down, after ${M`${d(tEnd)} [s]`} at ${M`${d(snap(run.V.at(-1)))} [m s^-1]`}.`);
  const derived = [V != null ? `${M`V = ${d(V)} [m s^-1]`}` : '', vAtT != null ? `${M`v = ${d(vAtT)} [m s^-1]`}` : '', tAtV != null ? `${M`t = ${d(tAtV)} [s]`}` : '', H != null ? `${M`H = ${d(H)} [m]`}` : '', coast && isFinite(ph.xStop) ? `${M`x = ${d(snap(ph.xStop))} [m]`}` : ''].filter(Boolean);

  const f = { kind: 'resisted', setting, m, k1, k2, c1, c2, A, D, g, sa, alpha: have(k.alpha) ? k.alpha : null, u, V, H, tTop, back, ground, coast,
    xStop: ph.xStop != null && isFinite(ph.xStop) ? snap(ph.xStop) : null, pos, vel, acc: accT,
    res: (t) => { const v = Math.abs(vel(t)); return k1 * v + k2 * v * v; },
    tAsk: have(k.tAsk) ? k.tAsk : null, tAtV, xAtV, vAsk: have(k.vAsk) ? k.vAsk : null, tMax: tEnd, tFlight: tEnd, tMid: snap(tEnd / 2), xEnd: setting === 'up' ? H : Math.max(...run.X), params: { u: 0, theta: 0, h: 0, g } };
  return { ok: true, mode: 'resisted', V, vAtT, xAtT, tAtV, xAtV, vAtX, tAtX, H, tTop, tDown: back?.tDown ?? null, vBack: back?.vBack ?? null,
    xStop: f.xStop, tGround: ground ? tEnd : null, vGround: ground ? snap(run.V.at(-1)) : null, rows, notes, derived, f };
}

/** The working: Newton's second law in v, the variables separated, the constant, the answers. */
export function resistedWorking(s) {
  if (!s?.ok) return [];
  return [{ title: 'Separating the variables', rows: s.rows, note: `The resistance depends on the speed, so the acceleration is a function of ${M`v`} alone: write it as ${M`(dv)/(dt)`} to bring in time, or ${M`v (dv)/(dx)`} to bring in distance, put every ${M`v`} on one side, and integrate. The speed at the start fixes the constant. Positive is the way it starts moving.` }];
}
