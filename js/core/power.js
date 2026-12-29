// power.js — a vehicle whose engine works at a rate P against a resistance R,
// on a level road or a hill: the driving force is P ⁄ v, and Newton's second
// law along the road, P ⁄ v − R ∓ m g sin α = m a, ties power, speed,
// resistance and acceleration together — so any one of them from the others,
// and the top speed where a = 0. Then what the papers add: the engine cut, so
// it slows to rest (SUVAT); and the work–energy principle over a stretch where
// the resistance is not constant: work by the engine + loss of potential energy
// = gain of kinetic energy + work against the resistance.
// (CAIE 9709/41 Jun 2018 Q6; 9709/43 Nov 2018 Q6.)
//
// Work, energy and power: Phase 2 of the mechanics build plan.
//
// CONVENTION. Along the road, the way the vehicle moves positive; α the hill's
// angle, `dir` up or down it. SI units: P in watts inside, kW in the boxes.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const D2R = Math.PI / 180;
/** How long the stage shows it at its speed before anything changes (s). */
export const CRUISE = 3;

/**
 * @param k { m, PkW, R, alpha | sinA, dir, v, a, find, coast, eT, eU, eV, eD, g }
 *   m the mass (kg); PkW the engine's power (kW); R the resistance (N); alpha (or sinA) the hill, dir 'up' or 'down'
 *   v a speed (m s⁻¹) and a the acceleration then (blank: 0, a steady speed); find 'P', 'v', 'a' or 'R' (its box left empty)
 *   coast 'yes': at that speed the engine is cut, and it slows to rest
 *   eT, eU, eV, eD: over eT seconds the speed goes from eU to eV in eD metres, the engine at PkW: the work against the resistance
 */
export function solvePower(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  if (!(have(k.m) && k.m > 0)) return fail('Still needed: the vehicle’s mass.');
  if (have(k.alpha) && have(k.sinA)) return fail('Give the hill’s angle or its sine, not both.');
  const sa = have(k.sinA) ? k.sinA : have(k.alpha) ? Math.sin(k.alpha * D2R) : 0;
  if (!(sa >= 0 && sa < 1)) return fail('The hill’s sine is between 0 and 1.');
  const hill = sa > 0, up = k.dir !== 'down', sg = hill ? (up ? 1 : -1) : 0;
  const m = k.m, Wd = snap(m * g * sa), find = ['P', 'v', 'a', 'R'].includes(k.find) ? k.find : null;
  const rows = [];
  let P = have(k.PkW) ? k.PkW * 1000 : null, R = have(k.R) ? k.R : null, v = have(k.v) ? k.v : null, a = have(k.a) ? k.a : find === 'a' ? null : 0;
  const energyOnly = !find && have(k.eT);
  if (!energyOnly) {
    if (!find) return fail('Say which to find: the power, the speed, the acceleration or the resistance.');
    if ({ P, v, a, R }[find] != null && !(find === 'a' && a === 0 && !have(k.a))) return fail('Leave empty the box of the one to find.');
    for (const [n, x] of [['P', P], ['v', v], ['R', R]]) if (n !== find && x == null) return fail(`Still needed: ${({ P: 'the power', v: 'the speed', R: 'the resistance' })[n]}.`);
    if (P != null && !(P > 0)) return fail('The power is a positive number of kilowatts.');
    if (v != null && !(v > 0)) return fail('The speed is a positive number.');
    if (R != null && !(R >= 0)) return fail('The resistance is 0 or more.');
    const gs = hill ? `${up ? ' + ' : ' - '}${d(m)} g sin alpha` : '';
    const law = M`P/v - R${hill ? (up ? ' - m g sin alpha' : ' + m g sin alpha') : ''} = ma`;
    void gs;
    if (find === 'P') {
      P = snap((R + sg * Wd + m * a) * v);
      if (!(P > 0)) return fail('That needs no engine at all: the resistance and the hill would have it speed up, or slow down, that fast on their own — it would take the brakes.');
      rows.push({ f: law, s: M`P/${d(v)} - ${d(R)}${hill ? (up ? ` - ${d(Wd)}` : ` + ${d(Wd)}`) : ''} = ${d(m)} * ${d(a)}`, r: M`P = ${d(P)} [W]` });
    } else if (find === 'v') {
      const den = R + sg * Wd + m * a;
      if (!(den > 0)) return fail(hill && !up ? 'Going down this hill the weight’s part alone is more than the resistance: with the engine working it never settles to a top speed.' : 'Nothing holds it back: there is no top speed.');
      v = snap(P / den);
      rows.push({ f: law, s: M`${d(P)}/v - ${d(R)}${hill ? (up ? ` - ${d(Wd)}` : ` + ${d(Wd)}`) : ''} = ${d(m)} * ${d(a)}`, r: M`v = ${d(v)} [m s^-1]` });
    } else if (find === 'a') {
      a = snap((P / v - R - sg * Wd) / m);
      rows.push({ f: law, s: M`${d(P)}/${d(v)} - ${d(R)}${hill ? (up ? ` - ${d(Wd)}` : ` + ${d(Wd)}`) : ''} = ${d(m)}a`, r: M`a = ${d(a)} [m s^-2]` });
    } else {
      R = snap(P / v - sg * Wd - m * a);
      if (!(R >= 0)) return fail('That would need a resistance pushing it along: no resistance does that.');
      rows.push({ f: law, s: M`${d(P)}/${d(v)} - R${hill ? (up ? ` - ${d(Wd)}` : ` + ${d(Wd)}`) : ''} = ${d(m)} * ${d(a)}`, r: M`R = ${d(R)} [N]` });
    }
    if (hill) rows.unshift({ f: M`m g sin alpha`, s: M`${d(m)} * ${d(g)} * ${d(sa)}`, r: M`${d(Wd)} [N] "${up ? 'down' : 'down'} the hill"` });
    rows.unshift({ f: M`D = P/v "the driving force"`, s: '', r: '' });
  }

  // ── the engine cut at that speed: it slows to rest (SUVAT, a constant deceleration)
  let coast = null;
  if (k.coast === 'yes' && !energyOnly) {
    const dec = snap((R + sg * Wd) / m);
    if (!(dec > 0)) return fail('With the engine cut nothing slows it: going down this hill it would speed up.');
    const s = snap((v * v) / (2 * dec)), t = snap(v / dec);
    coast = { dec, s, t };
    rows.push({ f: M`-R${hill ? (up ? ' - m g sin alpha' : ' + m g sin alpha') : ''} = ma "the engine cut"`, s: M`-${d(R)}${hill ? (up ? ` - ${d(Wd)}` : ` + ${d(Wd)}`) : ''} = ${d(m)}a`, r: M`a = ${d(-dec)} [m s^-2]` });
    rows.push({ f: M`v^2 = u^2 + 2as`, s: M`0 = ${d(v)}^2 - 2 * ${d(dec)}s`, r: M`s = ${d(s)} [m]` });
  }

  // ── the work–energy principle over a stretch (the resistance need not be constant)
  let energy = null;
  if (have(k.eT) || have(k.eU) || have(k.eV) || have(k.eD)) {
    if (![k.eT, k.eU, k.eV, k.eD].every(have)) return fail('For the work against the resistance give the time, both speeds and the distance.');
    const Pw = have(k.PkW) ? k.PkW * 1000 : P;
    if (!(Pw > 0)) return fail('For the work against the resistance, give the engine’s power.');
    const WE = snap(Pw * k.eT), dKE = snap(0.5 * m * (k.eV ** 2 - k.eU ** 2)), dPE = snap(m * g * sa * k.eD * (up ? 1 : -1));   // the gain in potential energy
    const WR = snap(WE - dKE - dPE);
    energy = { WE, dKE, dPE, WR };
    rows.push({ f: M`"work by the engine" = Pt`, s: M`${d(Pw)} * ${d(k.eT)}`, r: M`${d(WE)} [J]` });
    rows.push({ f: M`"gain in kinetic energy" = 1/2 m (v^2 - u^2)`, s: M`1/2 * ${d(m)}(${d(k.eV)}^2 - ${d(k.eU)}^2)`, r: M`${d(dKE)} [J]` });
    if (hill) rows.push({ f: M`"${up ? 'gain' : 'loss'} in potential energy" = m g d sin alpha`, s: M`${d(m)} * ${d(g)} * ${d(k.eD)} * ${d(sa)}`, r: M`${d(Math.abs(dPE))} [J]` });
    rows.push({ f: M`"work against resistance" = Pt${hill ? (up ? ' - Delta PE' : ' + PE "lost"') : ''} - Delta KE`, s: M`${d(WE)}${hill ? (up ? ` - ${d(Math.abs(dPE))}` : ` + ${d(Math.abs(dPE))}`) : ''} - ${d(dKE)}`, r: M`${d(WR)} [J]` });
    if (WR < 0) return fail('The energies given would leave negative work against the resistance: they cannot all be right.');
  }

  // ── the motion on the stage: at its power from that speed (integrated), then the engine cut if asked
  const Pm = P ?? (have(k.PkW) ? k.PkW * 1000 : null), Rm = R ?? 0, v0 = v ?? k.eU ?? 10;
  const tCut = coast ? CRUISE : null, tEnd = coast ? snap(CRUISE + coast.t + 0.8) : energyOnly ? k.eT : CRUISE * 2;
  const N = 1200, dt = tEnd / N, ts = [0], vs = [v0], xs = [0];
  for (let i = 1; i <= N; i++) {
    const t0 = ts[i - 1], vv = vs[i - 1];
    let acc;
    if (energyOnly) acc = (k.eV - k.eU) / k.eT;      // the stretch: drawn at its average rate (its resistance is not given)
    else if (tCut != null && t0 >= tCut) acc = vv > 0 ? -coast.dec : 0;
    else acc = Pm && vv > 0.05 ? (Pm / vv - Rm - sg * Wd) / m : 0;
    let nv = vv + acc * dt; if (tCut != null && t0 >= tCut && nv < 0) nv = 0;
    ts.push(t0 + dt); vs.push(nv); xs.push(xs[i - 1] + 0.5 * (vv + nv) * dt);
  }
  const look = (arr) => (t) => { const c = Math.min(Math.max(t, 0), tEnd), i = Math.min(N - 1, Math.floor(c / dt)), u = (c - i * dt) / dt; return arr[i] + (arr[i + 1] - arr[i]) * u; };
  const pos = look(xs), vel = look(vs);
  const accF = (t) => (t <= 0 ? (vs[1] - vs[0]) / dt : (vel(Math.min(t + dt, tEnd)) - vel(Math.max(t - dt, 0))) / (2 * dt));
  const notes = [];
  if (!energyOnly) notes.push(`At ${M`${d(v)} [m s^-1]`} the engine’s ${M`${d(snap(P / 1000))} [kW]`} drives it with ${M`D = P/v = ${d(snap(P / v))} [N]`}, against ${M`${d(R)} [N]`} of resistance${hill ? ` and ${M`${d(Wd)} [N]`} of its weight ${up ? 'down the hill' : 'helping it down'}` : ''}: ${a === 0 ? 'they balance, a steady speed' : a > 0 ? `an acceleration of ${M`${d(a)} [m s^-2]`}` : `a deceleration of ${M`${d(-a)} [m s^-2]`}`}.`);
  if (coast) notes.push(`With the engine cut it slows at ${M`${d(coast.dec)} [m s^-2]`} and stops ${M`${d(coast.s)} [m]`} on.`);
  if (energy) notes.push(`Over the stretch the engine does ${M`${d(energy.WE)} [J]`} of work${hill ? (up ? ` and ${M`${d(Math.abs(energy.dPE))} [J]`} goes into potential energy` : `, the hill gives ${M`${d(Math.abs(energy.dPE))} [J]`}`) : ''}; ${M`${d(energy.dKE)} [J]`} is the gain in kinetic energy, and the rest, ${M`${d(energy.WR)} [J]`}, is the work against the resistance.`);
  const derived = [...(P ? [`${M`P = ${d(snap(P / 1000))} [kW]`}`] : []), ...(v ? [`${M`v = ${d(v)} [m s^-1]`}`] : []), ...(R != null ? [`${M`R = ${d(R)} [N]`}`] : []), ...(energy ? [`${M`${d(energy.WR)} [J]`} against the resistance`] : [])];
  const f = { kind: 'power', m, P: Pm, R: Rm, v, a, sa, hill, up, Wd, coast, energy, tCut, tMax: tEnd, tFlight: tEnd, pos, vel, acc: accF, tMid: snap(Math.min(CRUISE, tEnd) / 2), tStop: coast ? snap(CRUISE + coast.t) : null, params: { u: 0, theta: 0, h: 0, g } };
  return { ok: true, mode: 'power', find, P: Pm, PkW: Pm != null ? snap(Pm / 1000) : null, v, a, R, coastS: coast?.s ?? null, WR: energy?.WR ?? null, rows, notes, derived, f };
}

/** The working: the driving force, Newton's second law along the road, and what follows. */
export function powerWorking(s) {
  if (!s?.ok) return [];
  return [{ title: 'Power, driving force and Newton’s second law', rows: s.rows, note: 'An engine working at a rate P drives a vehicle moving at v with a force D = P ⁄ v. Along the road, the way it moves positive: the driving force, less the resistance and any part of the weight down the hill, is ma. Over a stretch, energy is accounted for: what the engine does and the hill gives goes into kinetic energy and into work against the resistance.' }];
}
