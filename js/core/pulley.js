// pulley.js — two particles joined by a light inextensible string over a fixed
// smooth pulley: each one hanging, or on a plane at its own angle (a table is a
// plane at 0°), smooth or rough. Released from rest, they move together with one
// acceleration and one tension, or friction holds them. If the one that falls
// meets the floor, the string goes slack and the other carries on alone: up and
// back down if it hangs (until the string is taut again), or up its slope to rest.
// (CAIE 9709/42 June 2019 Q5; 9709/43 November 2018 Q5; 9709/41 June 2018 Q7;
// 9709/41 June 2017 Q7.)
//
// Connected particles is a topic of its own (the mechanics build plan, Phase 1).
// Each particle is Newton's second law along its own line; the string makes the
// accelerations equal and the tension the same at both ends (smooth pulley,
// light string). Across a plane nothing moves, so R = m g cos α and friction is at
// most μR, against the motion. Then SUVAT.
//
// CONVENTION. Each particle's distance is measured along its own line, towards
// the pulley positive. "The one that falls" is the one moving away from the
// pulley; it is found, not assumed. An angle of 90° is a particle hanging freely.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const sb = (x) => (x < 0 ? `(${d(x)})` : d(x));
const D2R = Math.PI / 180;
/** How long the stage shows a motion the paper gives no end for. */
export const SHOW = 2;

/**
 * @param k { mA, mB, alphaA, alphaB, mu, h, tFloor, s, hUp, g }
 *   mA, mB      the masses (kg)
 *   alphaA/B    each one's plane, its angle to the horizontal (°): 0 a table, 90 (or blank) hanging freely
 *   mu          the coefficient of friction on the planes (the same for both); blank: smooth
 *   h           how far the one that falls goes before it meets the floor (m) — or tFloor, the time it takes (s)
 *   s           a distance each has moved, for the speed then (m)
 *   hUp         the height of the one that rises above the floor at the start (m), for its greatest height
 */
export function solvePulley(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  if (!(g > 0)) return fail('g is the size of the acceleration due to gravity: a positive number.');
  if (!have(k.mA) || !have(k.mB)) return fail(`Still needed: the mass of ${have(k.mA) ? 'B' : 'A'}.`);
  if (!(k.mA > 0 && k.mB > 0)) return fail('Each mass is a positive number of kilograms.');
  const aA = have(k.alphaA) ? k.alphaA : 90, aB = have(k.alphaB) ? k.alphaB : 90;
  if (!(aA >= 0 && aA <= 90 && aB >= 0 && aB <= 90)) return fail('Each angle is between 0 (a table) and 90° (hanging freely).');
  const mu = have(k.mu) ? k.mu : 0;
  if (!(mu >= 0)) return fail('A coefficient of friction is 0 or more.');
  if (have(k.h) && have(k.tFloor)) return fail('Give how far it falls to the floor or how long it takes, not both: one fixes the other.');
  if (have(k.h) && !(k.h > 0)) return fail('The distance to the floor is a positive number of metres.');
  if (have(k.tFloor) && !(k.tFloor > 0)) return fail('The time to reach the floor is a positive number of seconds.');
  if (have(k.s) && !(k.s > 0)) return fail('The distance moved is a positive number of metres.');
  if (have(k.hUp) && !(k.hUp >= 0)) return fail('A height above the floor is 0 or more.');

  const P = { A: { name: 'A', m: k.mA, alpha: aA }, B: { name: 'B', m: k.mB, alpha: aB } };
  for (const p of Object.values(P)) {
    p.hang = p.alpha === 90; p.flat = p.alpha === 0;
    p.sin = p.hang ? 1 : Math.sin(p.alpha * D2R); p.cos = p.hang ? 0 : Math.cos(p.alpha * D2R);
    p.W = snap(p.m * g); p.Wd = snap(p.m * g * p.sin); p.R = snap(p.m * g * p.cos); p.Fmax = snap(mu * p.R);
  }
  // the pull along the string: B's side down, positive. The weight's part along each line, less the other's
  const Dpull = snap(P.B.Wd - P.A.Wd), Fmax = snap(P.A.Fmax + P.B.Fmax), total = k.mA + k.mB;
  const rough = mu > 0 && (P.A.cos > 0 || P.B.cos > 0);
  // the μ that would just hold them (limiting equilibrium): only where some friction can act
  const denom = snap(P.A.R + P.B.R), muLim = denom > 0 ? snap(Math.abs(Dpull) / denom) : null;
  const moves = Math.abs(Dpull) > Fmax + 1e-12;
  const down = Dpull > 0 ? P.B : Dpull < 0 ? P.A : null, up = down === P.B ? P.A : down === P.A ? P.B : null;

  // ── the working: across each plane, then along the string
  const along = (p) => (p.hang ? 'm g' : `m g sin ${d(p.alpha)}°`);
  const alongS = (p) => (p.hang ? `${d(p.m)} * ${d(g)}` : `${d(p.m)} * ${d(g)} sin ${d(p.alpha)}°`);
  const across = [];
  const showMu = denom > 0 && Math.abs(Dpull) > 0;
  for (const p of [P.A, P.B]) if (!p.hang && (rough || moves === false || showMu)) across.push({ f: p.flat ? M`R_${p.name} = m_${p.name} g` : M`R_${p.name} = m_${p.name} g cos alpha_${p.name}`, s: p.flat ? M`R_${p.name} = ${d(p.m)} * ${d(g)}` : M`R_${p.name} = ${d(p.m)} * ${d(g)} cos ${d(p.alpha)}°`, r: M`R_${p.name} = ${d(p.R)} [N]` });
  if (rough) for (const p of [P.A, P.B]) if (!p.hang && p.R > 0) across.push({ f: M`F_${p.name} = mu R_${p.name}`, s: M`F_${p.name} = ${d(mu)} * ${d(p.R)}`, r: M`F_${p.name} = ${d(p.Fmax)} [N] "at most"` });

  const pull = [], alone = [];
  let a = 0, T, Trange = null, t1 = null, h = null, v1 = null, vs = null, tS = null;
  if (!moves) {
    // friction holds them: the tension and the friction just balance the pull
    const heavy = Dpull >= 0 ? P.B : P.A, light = heavy === P.B ? P.A : P.B;
    // at rest: with friction on only one, the other fixes the tension; with friction on both, the laws give only a range
    const holders = [P.A, P.B].filter((p) => p.Fmax > 0);
    if (holders.length < 2) { const free = holders.length ? (holders[0] === P.A ? P.B : P.A) : light; T = free.Wd; }
    else { T = null; Trange = [snap(Math.max(0, P.A.Wd - P.A.Fmax, P.B.Wd - P.B.Fmax)), snap(Math.min(P.A.Wd + P.A.Fmax, P.B.Wd + P.B.Fmax))]; }
    pull.push({ f: M`${heavy.hang ? `m_${heavy.name} g` : `m_${heavy.name} g sin alpha_${heavy.name}`} - ${light.hang ? `m_${light.name} g` : `m_${light.name} g sin alpha_${light.name}`}`, s: M`${alongS(heavy)} - ${alongS(light)}`, r: M`${d(Math.abs(Dpull))} [N] "the pull"` });
    if (Fmax > 0) pull.push({ f: M`F_A + F_B "at most"`, s: M`${d(P.A.Fmax)} + ${d(P.B.Fmax)}`, r: M`${d(Fmax)} [N] ${Math.abs(Math.abs(Dpull) - Fmax) < 1e-9 ? '=' : '>='} "the pull"` });
  } else {
    a = snap((Math.abs(Dpull) - Fmax) / total);
    const Fd = down.Fmax, Fu = up.Fmax;
    T = snap(up.m * a + up.Wd + Fu);
    pull.push({ f: M`${down.hang ? `m_${down.name} g` : `m_${down.name} g sin alpha_${down.name}`} ${Fd > 0 ? `- F_${down.name} ` : ''}- Ten = m_${down.name} a`, s: M`${alongS(down)} ${Fd > 0 ? `- ${d(Fd)} ` : ''}- Ten = ${d(down.m)}a`, r: `${down.name}, falling` });
    pull.push({ f: M`Ten - ${up.hang ? `m_${up.name} g` : `m_${up.name} g sin alpha_${up.name}`} ${Fu > 0 ? `- F_${up.name}` : ''} = m_${up.name} a`, s: M`Ten - ${alongS(up)} ${Fu > 0 ? `- ${d(Fu)}` : ''} = ${d(up.m)}a`, r: `${up.name}, rising` });
    pull.push({ f: M`"adding:" (m_${down.name} + m_${up.name})a = ${d(Math.abs(Dpull))}${Fmax > 0 ? ` - ${d(Fmax)}` : ''}`, s: M`${d(total)}a = ${d(snap(Math.abs(Dpull) - Fmax))}`, r: M`a = ${d(a)} [m s^-2]` });
    pull.push({ f: M`Ten = m_${up.name} a + ${up.hang ? `m_${up.name} g` : `m_${up.name} g sin alpha_${up.name}`}${Fu > 0 ? ` + F_${up.name}` : ''}`, s: M`Ten = ${d(up.m)} * ${d(a)} + ${d(up.Wd)}${Fu > 0 ? ` + ${d(Fu)}` : ''}`, r: M`Ten = ${d(T)} [N]` });
    // to the floor: the time from the distance, or the distance from the time
    if (have(k.h) || have(k.tFloor)) {
      if (have(k.tFloor)) { t1 = k.tFloor; h = snap(0.5 * a * t1 * t1); pull.push({ f: M`s = ut + 1/2 at^2`, s: M`h = 0 + 1/2 * ${d(a)} * ${d(t1)}^2`, r: M`h = ${d(h)} [m]` }); }
      else { h = k.h; t1 = snap(Math.sqrt((2 * h) / a)); }
      v1 = snap(a * t1);
      if (have(k.h)) pull.push({ f: M`v^2 = u^2 + 2as`, s: M`v^2 = 0 + 2 * ${d(a)} * ${d(h)}`, r: M`v = ${d(v1)} [m s^-1]` });
      else pull.push({ f: M`v = u + at`, s: M`v = 0 + ${d(a)} * ${d(t1)}`, r: M`v = ${d(v1)} [m s^-1]` });
      if (have(k.h)) pull.push({ f: M`v = u + at`, s: M`${d(v1)} = 0 + ${d(a)}t`, r: M`t = ${d(t1)} [s]` });
    }
    if (have(k.s) && !(h != null && k.s > h)) { vs = snap(Math.sqrt(2 * a * k.s)); tS = snap(Math.sqrt((2 * k.s) / a)); pull.push({ f: M`v^2 = u^2 + 2as`, s: M`v^2 = 0 + 2 * ${d(a)} * ${d(k.s)}`, r: M`v = ${d(vs)} [m s^-1]` }); }
  }
  // only where it is a question: μ not given, or held at rest — never among a moving system's answers
  if (showMu && (!rough || !moves)) {
    // the μ for limiting equilibrium, as the papers ask: friction at its most, with the pull balanced
    pull.push({ f: M`mu (R_A + R_B) = ${d(Math.abs(Dpull))} "for limiting equilibrium"`, s: M`mu * ${d(denom)} = ${d(Math.abs(Dpull))}`, r: M`mu = ${d(muLim)}` });
  }

  // ── when the one that falls meets the floor: the string goes slack, the other is on its own
  let a2 = null, t2 = null, rise = null, top = null, back = null, stays = null, tTaut = null;
  if (moves && t1 != null) {
    if (up.hang) {
      a2 = -g; t2 = snap(v1 / g); rise = snap((v1 * v1) / (2 * g)); tTaut = snap(t1 + 2 * t2);
      alone.push({ f: M`v = u + at`, s: M`0 = ${d(v1)} - ${d(g)}t`, r: M`t = ${d(t2)} [s] "to the top"` });
      alone.push({ f: M`v^2 = u^2 + 2as`, s: M`0 = ${d(v1)}^2 - 2 * ${d(g)}s`, r: M`s = ${d(rise)} [m] "higher"` });
      if (have(k.hUp)) { top = snap(k.hUp + h + rise); alone.push({ f: M`"greatest height" = ${d(k.hUp)} + ${d(h)} + ${d(rise)}`, s: '', r: M`${d(top)} [m]` }); }
      alone.push({ f: M`"taut again at" t = ${d(t1)} + 2 * ${d(t2)}`, s: '', r: M`t = ${d(tTaut)} [s]` });
    } else {
      a2 = snap(-g * (up.sin + mu * up.cos));
      if (a2 < 0) {
        t2 = snap(v1 / -a2); rise = snap((v1 * v1) / (-2 * a2));
        alone.push({ f: up.flat ? M`-mu m g = ma` : mu > 0 ? M`-m g sin alpha - mu m g cos alpha = ma` : M`-m g sin alpha = ma`, s: up.flat ? M`a = -${d(mu)} * ${d(g)}` : M`a = -${d(g)}(sin ${d(up.alpha)}°${mu > 0 ? ` + ${d(mu)} cos ${d(up.alpha)}°` : ''})`, r: M`a = ${d(a2)} [m s^-2]` });
        alone.push({ f: M`v^2 = u^2 + 2as`, s: M`0 = ${d(v1)}^2 + 2 * ${sb(a2)}s`, r: M`s = ${d(rise)} [m] "more"` });
        stays = up.flat || mu >= up.sin / up.cos - 1e-12;
        if (!up.flat) alone.push({ f: M`mu >= tan alpha "to stay"`, s: M`${d(mu)} ${stays ? '>=' : '<'} tan ${d(up.alpha)}° = ${d(snap(up.sin / up.cos))}`, r: stays ? 'it stays at rest' : 'it slides back' });
        if (!stays) back = snap(-g * (up.sin - mu * up.cos));
      }
    }
  }

  // ── the motion, as functions of time: each one's distance towards the pulley
  const tEnd1 = !moves ? SHOW : t1 != null ? t1 : tS != null ? snap(tS * 1.15) : SHOW;
  const tAlone = t1 == null ? 0 : up.hang ? 2 * t2 : t2 != null ? t2 : Math.max(1.2, tEnd1 * 0.6);
  const tBack = back != null ? Math.min(t2, Math.sqrt((2 * rise) / -back)) : 0;
  const tMax = snap(tEnd1 + tAlone + tBack + (stays ? Math.max(0.6, tEnd1 * 0.15) : 0));
  const s1 = (t) => 0.5 * a * t * t;
  const upMove = (t) => {   // the one that rises: towards the pulley
    if (!moves) return 0;
    const c = Math.min(Math.max(t, 0), tMax);
    if (t1 == null || c <= t1) return s1(c);
    const u = c - t1;
    if (up.hang) return h + v1 * u - 0.5 * g * u * u;
    if (a2 >= 0) return h + v1 * u;          // a smooth table: it carries on at the same speed
    if (u <= t2) return h + v1 * u + 0.5 * a2 * u * u;
    if (back == null) return h + rise;
    return h + rise + 0.5 * back * (u - t2) ** 2;
  };
  const upVel = (t) => {
    if (!moves) return 0;
    const c = Math.min(Math.max(t, 0), tMax);
    if (t1 == null || c <= t1) return a * c;
    const u = c - t1;
    if (up.hang) return v1 - g * u;
    if (a2 >= 0) return v1;
    if (u <= t2) return v1 + a2 * u;
    return back == null ? 0 : back * (u - t2);
  };
  const upAcc = (t) => (!moves ? 0 : t1 == null || t < t1 ? a : up.hang ? -g : a2 >= 0 ? 0 : t < t1 + t2 ? a2 : back == null ? 0 : back);
  const downMove = (t) => (!moves ? 0 : -s1(Math.min(Math.max(t, 0), t1 ?? tMax)));
  const downVel = (t) => (!moves || (t1 != null && t >= t1) ? 0 : -a * Math.min(Math.max(t, 0), tMax));
  const taut = (t) => moves && (t1 == null || t < t1 || (tTaut != null && t >= tTaut - 1e-9));
  const towards = { A: (t) => (up === P.A ? upMove(t) : down === P.A ? downMove(t) : 0), B: (t) => (up === P.B ? upMove(t) : down === P.B ? downMove(t) : 0) };
  const speedOf = { A: (t) => (up === P.A ? upVel(t) : down === P.A ? downVel(t) : 0), B: (t) => (up === P.B ? upVel(t) : down === P.B ? downVel(t) : 0) };
  // the forces on each, for the stage's diagram: the string's tension while taut, the normal reaction, friction against the motion
  const forces = (t) => {
    const slack = moves && t1 != null && t >= t1 && !taut(t);
    return Object.fromEntries(['A', 'B'].map((n) => {
      const p = P[n];
      // friction along the line, towards the pulley positive: against the motion while it slides; at rest, what holds it
      let fr = 0;
      if (!p.hang && mu > 0) {
        if (!moves) fr = T == null ? null : snap(T == null ? 0 : p.Wd - T);          // T − W sin α + F = 0 along the line
        else {
          const v = speedOf[n](t);
          if (Math.abs(v) > 1e-9) fr = v > 0 ? -p.Fmax : p.Fmax;
          else if (p === up && t1 != null && t > t1) fr = p.flat ? 0 : p.Wd;      // stopped alone on its slope: friction holds it
          else if (!slack) fr = p === up ? -p.Fmax : p.Fmax;                          // the first instant, setting off
        }
      }
      return [n, { T: slack ? 0 : T, R: p.R, W: p.W, F: fr }];
    }));
  };

  const notes = [];
  if (T == null && Trange) notes.push(`Friction holds both, and the laws do not say how it is shared: the tension could be anything from ${M`${d(Trange[0])} [N]`} to ${M`${d(Trange[1])} [N]`}.`);
  if (!moves && (have(k.h) || have(k.tFloor) || have(k.s))) notes.push('Nothing moves, so the distances and times given for the motion are not used.');
  if (moves && have(k.s) && h != null && k.s > h) notes.push(`The distance ${M`${d(k.s)} [m]`} is more than the drop to the floor: the speed then is not asked of this motion.`);
  if (have(k.hUp) && up && !up.hang) notes.push('A height above the floor is used only for one that hangs: it is not used for one on a plane.');
  if (!moves) notes.push(Math.abs(Dpull) === 0 ? 'The weights’ pulls along the string balance exactly: released from rest, neither moves.' : `The pull along the string, ${M`${d(Math.abs(Dpull))} [N]`}, is no more than friction can give, ${M`${d(Fmax)} [N]`}: released from rest, neither moves.`);
  else notes.push(`${down.name} falls and ${up.name} rises, together, at ${M`${d(a)} [m s^-2]`}; the string pulls on each with ${M`${d(T)} [N]`}${down.hang && up.hang ? ', between the two weights' : ''}.`);
  if (vs != null) notes.push(`After ${M`${d(k.s)} [m]`} each is moving at ${M`${d(vs)} [m s^-1]`}.`);
  if (moves && t1 != null) notes.push(`${down.name} meets the floor after ${M`${d(t1)} [s]`}, at ${M`${d(v1)} [m s^-1]`}; the string goes slack and ${up.name} carries on alone${up.hang ? `, up another ${M`${d(rise)} [m]`} and back: the string is taut again at ${M`t = ${d(tTaut)} [s]`}` : a2 >= 0 ? ' at the same speed, with nothing to slow it' : `, ${M`${d(rise)} [m]`} further to rest${stays === false ? ', then slides back' : ''}`}.`);
  if (muLim != null && Math.abs(Dpull) > 0 && (!rough || !moves)) notes.push(`Friction would just hold them with ${M`mu = ${d(muLim)}`}: limiting equilibrium.`);
  const derived = [`${M`a = ${d(a)} [m s^-2]`}`, ...(T != null ? [`${M`Ten = ${d(T)} [N]`}`] : []), ...(h != null && have(k.tFloor) ? [`${M`h = ${d(h)} [m]`}`] : []), ...(v1 != null ? [`${M`${d(v1)} [m s^-1]`} at the floor`] : []), ...(top != null ? [`highest ${M`${d(top)} [m]`}`] : []), ...(muLim != null && Math.abs(Dpull) > 0 ? [`${M`mu = ${d(muLim)}`} to hold`] : [])];

  const f = {
    kind: 'pulley', A: P.A, B: P.B, mu, g, a, T, moves, down: down?.name || null, up: up?.name || null, Dpull, Fmax, muLim,
    h, t1, v1, a2, t2, rise, top, back, stays, tTaut, vs, tS, hUp: have(k.hUp) ? k.hUp : null, tMax, tFlight: tMax,
    towards, speedOf, taut, forces,
    // the one that rises, along its line towards the pulley: the graphs' and the readouts' motion
    pos: upMove, vel: upVel, acc: upAcc,
    tTop: t2 != null && t1 != null ? snap(t1 + t2) : null, Trange,
    tMid: snap(tEnd1 / 2), params: { u: 0, theta: 0, h: 0, g },
  };
  return { ok: true, mode: 'pulley', a, T, h, t1, v1, rise, top, tTaut, vs, muLim, moves, across, pull, alone, rows: [...across, ...pull, ...alone], notes, derived, f };
}

/** The working, as the paper goes: across the planes, along the string, then the one left on its own. */
export function pulleyWorking(s) {
  if (!s?.ok) return [];
  const f = s.f;
  return [
    ...(s.across.length ? [{ title: 'Across each plane', rows: s.across, note: 'Nothing moves across a plane, so the normal reaction balances the weight’s part across it. Friction is at most μR, against the motion.' }] : []),
    { title: f.moves ? 'Along the string' : 'Does it move?', rows: s.pull, note: f.moves ? 'One string, one smooth pulley: the same tension at both ends, the same size of acceleration for both. Newton’s second law for each, along its own line.' : 'Released from rest, it moves only if the weights’ pull along the string is more than friction can hold.' },
    ...(s.alone.length ? [{ title: `${f.down} meets the floor: ${f.up} on its own`, rows: s.alone, note: f.A.hang && f.B.hang || (f[f.up]?.hang) ? 'The string is slack: only gravity acts on it, so it moves freely under g until the string is taut again.' : 'The string is slack: no tension now, only the weight’s part along the plane and friction.' }] : []),
  ];
}
