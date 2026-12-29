// vcircle.js — a particle going round a vertical circle of radius a about O: on a
// light inextensible string, on a light rod, threaded on a smooth wire (a bead),
// on the smooth inside surface of a sphere, bowl or cylinder, or on the outside of
// a smooth fixed sphere. Two laws do all of it:
//     energy:             v² = u² + 2ga(cos θ − cos θ₀)        (θ from the downward vertical)
//     towards the centre: T − mg cos θ = m v² ⁄ a             (a reaction R in place of T)
// A string or an inside surface can only pull (push) one way: where T (or R)
// would go negative, the string goes slack or the particle leaves the surface,
// and from there it is a projectile — until the string jerks taut again or it
// hits the surface (where the model stops), or the floor. A rod and a wire can
// push as well as pull, so a particle on them only needs speed to spare at the
// top. Outside a sphere, mg cos θ − R = m v² ⁄ a: it always leaves, before the
// sphere's widest point. The engine finds the speed and the force at any angle,
// whether it completes the circle, the least and greatest tension, the angle and
// speed where it leaves, and the flight after: its greatest height, where it
// lands. (Edexcel M3 Jun 2015 Q7, Jun 2012 Q5, Jun 2014 Q6, Jun 2017 Q6; CAIE
// 9231/31 Jun 2022 Q2, Nov 2022 Q5.)
//
// Vertical circles: the build plan's Phase 3 left them unbuilt; built 29 Dec.
//
// CONVENTION. O the centre, up positive. φ the angle of OP from the downward
// vertical, signed, so P is at (a sin φ, −a cos φ). A paper's angle θ is from the
// downward vertical (string, rod, bead, inside) or from the upward vertical
// (outside a sphere), whichever `from` says. The start is on the right of O.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const D2R = Math.PI / 180;
const clampC = (c) => Math.max(-1, Math.min(1, c));

export const HOLDS = {
  string: { name: 'a light inextensible string', pulls: true, pushes: false, force: 'T', what: 'the tension', leave: 'the string goes slack' },
  rod: { name: 'a light rod', pulls: true, pushes: true, force: 'T', what: 'the force in the rod', leave: null },
  bead: { name: 'a smooth wire (a bead threaded on it)', pulls: true, pushes: true, force: 'R', what: 'the wire’s reaction', leave: null },
  inside: { name: 'the smooth inside of a sphere or cylinder', pulls: true, pushes: false, force: 'R', what: 'the reaction', leave: 'it leaves the surface' },
  outside: { name: 'the smooth outside of a fixed sphere', pulls: false, pushes: true, force: 'R', what: 'the reaction', leave: 'it leaves the surface' },
};

/**
 * @param k { m, a, hold, th0, from, dir, u0, uk, thAsk, Tq, Tqmg, release, ground, g }
 *   m the mass (blank: forces as multiples of m g); a the radius; hold string | rod | bead | inside | outside;
 *   th0 the start's angle (°) from the vertical `from` says ('down' or 'up'; outside a sphere 'up' by default);
 *   dir 'up' (moving away from the lowest point) or 'down'; u0 its speed then, or uk with u0² = uk·a g;
 *   thAsk an angle (°, from the same vertical) to give the speed and force at; or Tq (N) / Tqmg (× m g) a force to find
 *   the angle at; release true: it comes off (the string is cut) at that point; ground 'sphere' (the sphere rests on
 *   the floor) or 'hemisphere' (its flat face on the floor), outside only
 */
export function solveVcircle(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  if (!(g > 0)) return fail('Give g as a positive number.');
  if (!(have(k.a) && k.a > 0)) return fail('Still needed: the radius of the circle (the string’s length).');
  const a = k.a, hold = HOLDS[k.hold] ? k.hold : 'string', H = HOLDS[hold], outside = hold === 'outside';
  const m = have(k.m) && k.m > 0 ? k.m : null;
  if (have(k.m) && !(k.m > 0)) return fail('The mass is more than 0.');
  const from = k.from === 'up' || k.from === 'down' ? k.from : outside ? 'up' : 'down';
  const th0 = have(k.th0) ? k.th0 : outside ? 0 : 0;
  if (!(th0 >= 0 && th0 <= 180)) return fail('The start’s angle is between 0° and 180° from its vertical.');
  const toPhi = (th) => (from === 'down' ? th : 180 - th) * D2R;     // the paper's angle → φ from the downward vertical
  const phi0 = toPhi(th0), c0 = snap(Math.cos(phi0));
  let u;
  if (have(k.u0)) u = k.u0; else if (have(k.uk)) { if (!(k.uk >= 0)) return fail(`Its speed as ${M`u^2 = k a g`} needs ${M`k >= 0`}.`); u = Math.sqrt(k.uk * a * g); } else u = 0;
  if (!(u >= 0)) return fail('Its speed at the start is 0 or more.');
  const u2 = snap(u * u);
  // direction along the circle: +1 increases φ (up the right side, away from the bottom)
  let sgn = k.dir === 'down' ? -1 : 1;
  if (Math.abs(phi0 - Math.PI) < 1e-9) sgn = -1;                    // from the top: down the right-hand side
  if (outside && phi0 < Math.PI / 2 + 1e-9) return fail('On the outside of a sphere the particle starts on its upper half: its angle from the upward vertical is less than 90°.');
  // the speed and the force towards O (per unit mass) as functions of cos φ
  const v2 = (c) => u2 + 2 * g * a * (c - c0);
  const N = (c) => v2(c) / a + g * c;                                   // T ⁄ m (string, rod, bead, inside): pull towards O
  const force = (c) => (outside ? -N(c) : N(c));                       // outside: R ⁄ m, the push away from O
  if (outside && force(c0) < -1e-9) return fail('That fast, it leaves the sphere at once: at the start the sphere could not hold it to the curve.');
  if (!outside && !H.pushes && N(c0) < -1e-9) return fail(`That slowly, ${H.leave} at once: at the start ${H.what} would have to push.`);
  // at rest on the very top of a sphere is the papers' "slightly displaced": the limit as its start speed goes to 0
  const displaced = outside && u === 0 && Math.abs(Math.sin(phi0)) < 1e-9;
  if (!displaced && u === 0 && (Math.abs(Math.sin(phi0)) < 1e-9)) return fail(phi0 < 1 ? 'At rest at the lowest point it simply hangs there: give it a speed.' : 'At rest at the very top it balances there (unstably): give it a speed, or start it a little way off.');

  // ── where it stops, where it leaves, and the speed at the top
  const cStop = u2 / (2 * g * a) >= c0 + 1 ? null : snap(c0 - u2 / (2 * g * a));          // cos φ where v = 0 (null: never, before the top)
  const cLeave = snap((2 * c0 - u2 / (g * a)) / 3);                                        // cos φ where N = 0 (T or R vanishes)
  const vTop2 = snap(v2(-1));
  let fate;   // 'complete' | 'swing' | 'leave' | 'balance'
  if (outside) fate = 'leave';
  else if (H.pushes) fate = vTop2 > 1e-9 ? 'complete' : Math.abs(vTop2) <= 1e-9 ? 'balance' : 'swing';
  else {
    // a string (or the inside surface): slack first if N reaches 0 before v does, above the level of O
    if (N(-1) >= -1e-9) fate = 'complete';
    else if (cLeave < -1e-12 && cLeave > -1) fate = cStop == null || cLeave > cStop ? 'leave' : 'swing';
    else fate = 'swing';
  }
  const cEvent = fate === 'leave' ? cLeave : fate === 'swing' ? cStop : null;

  // the angle with cos φ = c nearest to φ near: ±acos c + 2πn (it may have gone over the top, or round)
  const nearestPhi = (c, near) => { const b = Math.acos(clampC(c)); let best = b, bd = Infinity; for (const s0 of [b, -b]) { const n = Math.round((near - s0) / (2 * Math.PI)), cand = s0 + 2 * Math.PI * n; if (Math.abs(cand - near) < bd) { bd = Math.abs(cand - near); best = cand; } } return best; };
  // ── the motion in time: φ'' = −(g ⁄ a) sin φ on the circle, then free flight
  // slightly displaced: the clock starts a hair down the side (in theory it would sit on the top for ever)
  const pStart = displaced ? phi0 - 0.03 : phi0;
  const w0 = displaced ? -Math.sqrt(Math.max(0, v2(Math.cos(pStart)))) / a : (sgn * u) / a, acc = (p) => -(g / a) * Math.sin(p);
  const Tn = [0], Ph = [pStart], Om = [w0];
  const period = 2 * Math.PI * Math.sqrt(a / g);
  const dt = Math.min(period / 2000, 0.004);
  let p = pStart, w = w0, t = 0, tLeave = null, phiLeave = null, wLeave = null;
  const cos0 = c0;
  let rounds = 0, swings = 0, lastW = w;
  const prePhi = phi0;
  for (let i = 0; i < 300000; i++) {
    const k1p = w, k1w = acc(p), k2p = w + (dt / 2) * k1w, k2w = acc(p + (dt / 2) * k1p), k3p = w + (dt / 2) * k2w, k3w = acc(p + (dt / 2) * k2p), k4p = w + dt * k3w, k4w = acc(p + dt * k3p);
    const pN = p + (dt / 6) * (k1p + 2 * k2p + 2 * k3p + k4p), wN = w + (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
    if (fate === 'leave') {
      const cN = Math.cos(pN), sideOK = true;
      const crossed = outside ? cN >= cLeave : cN <= cLeave;
      if (crossed && sideOK) {
        // the moment it leaves: cos φ = cLeave exactly, on the side it is moving on
        const pE = nearestPhi(cLeave, pN), frac = Math.abs(pE - p) / Math.max(Math.abs(pN - p), 1e-12);
        tLeave = t + Math.min(1, frac) * dt; phiLeave = pE; wLeave = Math.sign(w) * Math.sqrt(Math.max(0, v2(cLeave))) / a;
        Tn.push(tLeave); Ph.push(pE); Om.push(wLeave); break;
      }
    }
    p = pN; w = wN; t += dt; Tn.push(t); Ph.push(p); Om.push(w);
    if (Math.sign(w) !== Math.sign(lastW) && lastW !== 0) swings++;
    lastW = w;
    if (fate === 'complete' && Math.abs(p - prePhi) >= 2 * Math.PI * (rounds + 1)) rounds++;
    if (fate === 'complete' && rounds >= 2) break;
    if ((fate === 'swing' || fate === 'balance') && swings >= 4) break;
    if (fate === 'balance' && t > 4 * period) break;
    if (t > 40) break;
  }
  void cos0;
  const onCircleEnd = Tn.at(-1);
  // the release, if the paper cuts the string (or detaches it) at the point it asks about — found below
  // ── answers at an angle, or the angle at a force
  const rows = [], notes = [];
  const thName = from === 'down' ? 'from the downward vertical' : 'from the upward vertical';
  const cth = (c) => (from === 'down' ? c : -c);                     // cos of the paper's angle from cos φ
  const F = (c) => (m ? snap(m * force(c)) : null), Fmg = (c) => snap(force(c) / g);
  const sym = H.force;
  const sT = from === 'down' ? 1 : -1, K0 = snap(u2 - 2 * g * a * c0);       // cos φ = sT cos θ;  v² = K0 + sT·2ga cos θ
  const lin = (A0, B0) => (Math.abs(A0) < 1e-12 ? `${B0 < 0 ? '-' : ''}${d(Math.abs(B0))} cos theta` : `${d(A0)} ${B0 < 0 ? '-' : '+'} ${d(Math.abs(B0))} cos theta`);
  rows.push({ f: from === 'down' ? M`1/2 m v^2 = 1/2 m u^2 - m g a(cos theta_0 - cos theta)` : M`1/2 m v^2 = 1/2 m u^2 + m g a(cos theta_0 - cos theta)`,
    s: M`v^2 = ${d(u2)} + 2 * ${d(g)} * ${d(a)}(${from === 'down' ? `cos theta - ${c0 < 0 ? `(${d(c0)})` : d(c0)}` : `${d(-c0)} - cos theta`})`, r: M`v^2 = ${lin(K0, sT * 2 * g * a)}` });
  const Fs = outside ? -1 : 1;                                                // the force's sign against N, the pull towards O
  rows.push({ f: outside ? (from === 'up' ? M`m g cos theta - R = (m v^2)/a` : M`-m g cos theta - R = (m v^2)/a`) : from === 'down' ? M`${sym} - m g cos theta = (m v^2)/a` : M`${sym} + m g cos theta = (m v^2)/a`,
    s: M`${sym} = m(${lin(snap(Fs * K0 / a), snap(Fs * sT * 3 * g))})`, r: '' });
  let ask = null;
  if (have(k.thAsk)) {
    if (!(k.thAsk >= 0 && k.thAsk <= 180)) return fail('The angle asked about is between 0° and 180°.');
    const c = snap(Math.cos(toPhi(k.thAsk)));
    if (!reaches(c)) return fail(`It never gets to ${M`${d(k.thAsk)}°`} ${thName} on the circle: ${fate === 'swing' ? 'it swings back before then' : H.leave + ' before then'}.`);
    ask = { th: k.thAsk, c, v: snap(Math.sqrt(Math.max(0, v2(c)))), F: F(c) != null && Math.abs(F(c)) < 1e-9 ? 0 : F(c), Fmg: Math.abs(Fmg(c)) < 1e-9 ? 0 : Fmg(c) };
  } else if (have(k.Tq) || have(k.Tqmg)) {
    const target = have(k.Tqmg) ? k.Tqmg * g : m ? k.Tq / m : null;
    if (target == null) return fail('To find where the force is a number of newtons, give the mass too — or give it as a multiple of m g.');
    // force per unit mass is linear in c: (3g c + (u² − 2ga c0) ⁄ a) for N
    const c = snap(((outside ? -target : target) - (u2 - 2 * g * a * c0) / a) / (3 * g));
    if (!(c >= -1 && c <= 1) || !reaches(c)) return fail(`${H.what[0].toUpperCase()}${H.what.slice(1)} is never that on its way round.`);
    const thc = from === 'down' ? Math.acos(c) / D2R : 180 - Math.acos(c) / D2R;
    ask = { th: snap(thc), c, v: snap(Math.sqrt(Math.max(0, v2(c)))), F: F(c), Fmg: Fmg(c) };
  }
  function reaches(c) {
    // on the circle, from the start: cos φ runs over [min, max] of the path; both sides count (energy is symmetric)
    if (fate === 'complete') return true;
    if (fate === 'swing' || fate === 'balance') { const lo = cStop ?? -1; return c >= lo - 1e-9; }
    // leaving: the path on the circle covers c between the start and the leaving point, and past the bottom if it went that way
    const passesBottom = !outside && (sgn < 0 || c0 >= 1 - 1e-12);
    const lo = Math.min(c0, cLeave), hi = Math.max(c0, cLeave);
    // over a sphere, heading for the top first: it passes the top (cos φ = −1) before it leaves
    const overTop = outside && (c0 <= -1 + 1e-12 || -Math.sin(phi0) * w0 < 0);
    return outside ? (overTop ? c >= -1 - 1e-9 : c >= c0 - 1e-9) && c <= cLeave + 1e-9 : passesBottom ? c >= cLeave - 1e-9 : c >= lo - 1e-9 && c <= hi + 1e-9;
  }
  if (ask) rows.push({ f: M`cos theta = ${d(snap(cth(ask.c)))}`, s: M`v = ${d(ask.v)} [m s^-1]`, r: m ? M`${sym} = ${d(ask.F)} [N]` : M`${sym} = ${d(ask.Fmg)} m g` });

  // ── where it leaves the circle, and the flight after (or the release)
  let leave = null, flight = null;
  const release = !!k.release && ask && !H.pushes === false ? true : !!k.release && !!ask;
  if (fate === 'leave') {
    const vL = snap(Math.sqrt(Math.max(0, v2(cLeave))));
    leave = { c: cLeave, cPaper: snap(cth(cLeave)), th: snap(Math.acos(clampC(cth(cLeave))) / D2R), v: vL, t: tLeave, phi: phiLeave };
    rows.push({ f: M`${sym} = 0`, s: M`${lin(snap(Fs * K0 / a), snap(Fs * sT * 3 * g))} = 0`, r: M`cos theta = ${d(leave.cPaper)}` });
    rows.push({ f: M`v^2 = ${lin(K0, sT * 2 * g * a).replace('cos theta', `* ${leave.cPaper < 0 ? `(${d(leave.cPaper)})` : d(leave.cPaper)}`)}`, s: '', r: M`v = ${d(vL)} [m s^-1]` });
  }
  // a release at the asked point: the string is cut there (the paper's "becomes detached")
  let tRel = null, phiRel = null, wRel = null;
  // prefer the point where it reaches that angle moving away from the lowest point (the paper's 'passes the lowest point and reaches Q')
  function risingAt(c) { for (let i = 1; i < Tn.length; i++) { const ca = Math.cos(Ph[i - 1]), cb = Math.cos(Ph[i]); if ((ca - c) * (cb - c) <= 0 && Math.abs(Ph[i]) > Math.abs(Ph[i - 1])) return true; } return false; }
  if (release && ask) {
    // the first time on the path it reaches cos φ = ask.c
    for (let i = 1; i < Tn.length; i++) {
      const ca = Math.cos(Ph[i - 1]), cb = Math.cos(Ph[i]);
      const rising = Math.abs(Ph[i]) > Math.abs(Ph[i - 1]);
      if ((ca - ask.c) * (cb - ask.c) <= 0 && i > 1 && (rising || !risingAt(ask.c))) { const fr = (ask.c - ca) / ((cb - ca) || 1); tRel = Tn[i - 1] + fr * (Tn[i] - Tn[i - 1]); phiRel = nearestPhi(ask.c, Ph[i]); wRel = Math.sign(Om[i]) * ask.v / a; Tn.length = i; Ph.length = i; Om.length = i; Tn.push(tRel); Ph.push(phiRel); Om.push(wRel); break; }
    }
  }
  if (tRel != null && leave && tRel <= leave.t + 1e-12) { leave = null; rows.splice(rows.length - 2, 2); }
  if (tRel != null) fate = 'release';
  const freeFrom = tRel != null ? { t: tRel, p: phiRel, w: wRel, why: 'release' } : leave ? { t: tLeave, p: phiLeave, w: wLeave, why: 'leave' } : null;
  if (freeFrom) {
    const x0 = a * Math.sin(freeFrom.p), y0 = -a * Math.cos(freeFrom.p), vx = a * freeFrom.w * Math.cos(freeFrom.p), vy = a * freeFrom.w * Math.sin(freeFrom.p);
    const floorY = outside ? (k.ground === 'hemisphere' ? 0 : -a) : null;
    const tApex = vy > 0 ? vy / g : 0, yApex = y0 + (vy > 0 ? (vy * vy) / (2 * g) : 0);
    // when the flight ends: the string taut again / the surface again (inside), the floor (outside), or back to the lowest level
    let tEnd = null, endWhy = null;
    if (outside) { const A2 = -0.5 * g, B2 = vy, C2 = y0 - floorY; tEnd = (-B2 - Math.sqrt(B2 * B2 - 4 * A2 * C2)) / (2 * A2); endWhy = 'floor'; }
    else if (freeFrom.why === 'leave') {
      for (let s = 1e-4; s < 20; s += 1e-4) { const x = x0 + vx * s, y = y0 + vy * s - 0.5 * g * s * s; if (x * x + y * y >= a * a) { tEnd = s; break; } }
      endWhy = hold === 'string' ? 'taut' : 'surface';
    } else { const A2 = -0.5 * g, B2 = vy, C2 = y0 + a; tEnd = (-B2 - Math.sqrt(B2 * B2 - 4 * A2 * C2)) / (2 * A2); endWhy = 'level'; }
    const xEnd = x0 + vx * tEnd, yEnd = y0 + vy * tEnd - 0.5 * g * tEnd * tEnd;
    flight = { x0, y0, vx, vy, t0: freeFrom.t, tEnd: snap(tEnd), tApex: snap(tApex), apexAboveLowest: snap(yApex + a), apexReached: tApex <= tEnd, xEnd: snap(xEnd), yEnd: snap(yEnd), endWhy, floorY,
      land: outside ? snap(Math.abs(xEnd)) : null, vEnd: snap(Math.hypot(vx, vy - g * tEnd)) };
    rows.push({ f: M`"free:" u_x = ${d(snap(Math.abs(vx)))} [m s^-1], u_y = ${d(snap(vy))} [m s^-1]`, s: vy > 0 ? M`0 = ${d(snap(vy))}^2 - 2 * ${d(g)} s` : '', r: vy > 0 ? M`"greatest height" ${d(flight.apexAboveLowest)} [m] "above the lowest point"` : '' });
    if (outside) rows.push({ f: M`${d(snap(y0 - floorY))} = ${d(snap(-vy))} t + 1/2 * ${d(g)} t^2`, s: M`t = ${d(flight.tEnd)} [s]`, r: M`"lands" ${d(flight.land)} [m] "from" A` });
  }

  // ── the least and greatest force, and speed, while it is on the circle
  const path = []; { const end = freeFrom ? freeFrom.t : onCircleEnd; for (let i = 0; i < Tn.length; i++) if (Tn[i] <= end + 1e-12) path.push(Math.cos(Ph[i])); }
  let cMin = Math.min(...path), cMax = Math.max(...path);
  if (fate === 'complete') { cMin = -1; cMax = 1; }
  if ((fate === 'swing') && cStop != null) cMin = cStop;
  if (!outside && (c0 >= 1 - 1e-12 || Ph.some((q, i) => i && Math.sign(q) !== Math.sign(Ph[i - 1])))) cMax = 1;
  if (leave) cMin = outside ? cMin : Math.max(cMin, cLeave);
  const fMin = Math.min(force(cMin), force(cMax)), fMax = Math.max(force(cMin), force(cMax));
  const z = (x) => (Math.abs(x) < 1e-9 ? 0 : snap(x));
  const extremes = { Tmin: m ? z(m * fMin) : null, Tmax: m ? z(m * fMax) : null, TminMg: z(fMin / g), TmaxMg: z(fMax / g), ratio: fate === 'complete' && fMin > 1e-9 ? snap(fMax / fMin) : null,
    vmax: snap(Math.sqrt(Math.max(0, v2(cMax)))), vmin: snap(Math.sqrt(Math.max(0, v2(cMin)))) };
  if (fate === 'complete') rows.push({ f: M`"at the top:" v^2 = ${d(vTop2)}`, s: H.pushes ? M`v^2 > 0` : M`${sym} = m(${d(snap(vTop2 / a))} - ${d(g)}) >= 0`, r: M`"it goes right round"` });
  if (fate === 'complete' && !outside) rows.push({ f: M`${sym}_max/${sym}_min`, s: M`(${d(extremes.TmaxMg)} m g)/(${d(extremes.TminMg)} m g)`, r: extremes.ratio != null ? M`${d(extremes.ratio)}` : '' });
  if (fate === 'swing') rows.push({ f: M`v = 0`, s: M`cos theta = ${d(snap(cth(cStop)))}`, r: M`"it swings back from" ${d(snap(Math.acos(clampC(cth(cStop))) / D2R))}°` });
  const uComplete = outside ? null : H.pushes ? snap(Math.sqrt(Math.max(0, 2 * g * a * (1 + c0)))) : !outside ? snap(Math.sqrt(g * a * (3 + 2 * c0))) : null;

  // ── the timeline for the stage: on the circle, then free
  const tCircleEnd = freeFrom ? freeFrom.t : onCircleEnd;
  const tMax = snap(flight ? tCircleEnd + flight.tEnd : onCircleEnd);
  const idx = (t) => { const c = Math.min(Math.max(t, 0), Tn.at(-1)); let lo = 0, hi = Tn.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (Tn[mid] <= c) lo = mid; else hi = mid; } return [lo, hi, Tn[hi] > Tn[lo] ? (c - Tn[lo]) / (Tn[hi] - Tn[lo]) : 0]; };
  const phiAt = (t) => { const [lo, hi, w2] = idx(t); return Ph[lo] + (Ph[hi] - Ph[lo]) * w2; };
  const omAt = (t) => { const [lo, hi, w2] = idx(t); return Om[lo] + (Om[hi] - Om[lo]) * w2; };
  const xy = (t) => {
    if (flight && t > tCircleEnd) { const s = Math.min(t - tCircleEnd, flight.tEnd); return { x: flight.x0 + flight.vx * s, y: flight.y0 + flight.vy * s - 0.5 * g * s * s, free: true }; }
    const ph = phiAt(t); return { x: a * Math.sin(ph), y: -a * Math.cos(ph), free: false, phi: ph };
  };
  const velXY = (t) => {
    if (flight && t > tCircleEnd) { const s = Math.min(t - tCircleEnd, flight.tEnd); return { x: flight.vx, y: flight.vy - g * s }; }
    const ph = phiAt(t), om = omAt(t); return { x: a * om * Math.cos(ph), y: a * om * Math.sin(ph) };
  };
  const speed = (t) => { const v = velXY(t); return Math.hypot(v.x, v.y); };
  const forceAt = (t) => (flight && t > tCircleEnd ? 0 : force(Math.cos(phiAt(t))));

  // ── what it means
  const say = (c) => `${M`${d(snap(Math.acos(clampC(cth(c))) / D2R))}°`} ${thName}`;
  if (fate === 'complete') notes.push(`It goes right round: at the top it still has ${M`v^2 = ${d(vTop2)}`}${H.pushes ? '' : `, enough for the ${hold === 'string' ? 'string to stay taut' : 'surface to keep pressing on it'}`}. ${uComplete > 1e-9 ? `The least start speed that would do it here is ${M`${d(uComplete)} [m s^-1]`}.` : 'From here any start speed at all, however small, takes it round.'}`);
  if (fate === 'swing') notes.push(`It never gets round: it stops at ${say(cStop)} and swings back${H.pushes ? '' : `, ${hold === 'string' ? 'the string taut all the way' : 'still pressing on the surface'}`} — it goes back and forth for ever. To go right round it would need ${M`${d(uComplete)} [m s^-1]`} at the start.`);
  if (fate === 'balance') notes.push('It just reaches the top with no speed to spare, and balances there — in theory for ever, in practice it falls back one way or the other.');
  if (displaced) notes.push('Slightly displaced from the very top, it starts from rest there: its speed at the start is taken as 0.');
  if (fate === 'leave') notes.push(`${H.leave[0].toUpperCase()}${H.leave.slice(1)} at ${say(cLeave)}, where ${M`${sym} = 0`}: ${M`cos theta = ${d(leave.cPaper)}`}, at ${M`${d(leave.v)} [m s^-1]`}. From there it is a projectile${flight?.endWhy === 'taut' ? ', inside the circle, until the string jerks taut again' : flight?.endWhy === 'surface' ? ', inside the circle, until it hits the surface again' : flight?.endWhy === 'floor' ? `, and lands ${M`${d(flight.land)} [m]`} from ${k.ground === 'hemisphere' ? 'O' : 'the foot of the sphere'}` : ''}.`);
  if (fate === 'release') notes.push(`There it comes off the ${hold === 'string' ? 'string' : 'circle'} at ${M`${d(ask.v)} [m s^-1]`}, and from then on it is a projectile.`);
  if (flight && flight.apexReached && flight.vy > 0) notes.push(`Free, it rises to ${M`${d(flight.apexAboveLowest)} [m]`} above the lowest point of the circle.`);
  if (ask) notes.push(`At ${M`${d(ask.th)}°`} ${thName} its speed is ${M`${d(ask.v)} [m s^-1]`} and ${H.what} is ${m ? M`${d(ask.F)} [N]` : M`${d(ask.Fmg)} m g`}${H.pushes && ask.Fmg < 0 ? ' — negative: a push' : ''}.`);
  if (fate === 'complete' && extremes.ratio != null && !outside) notes.push(`${H.what[0].toUpperCase()}${H.what.slice(1)} is least at the top, ${M`${d(extremes.TminMg)} m g`}, and greatest at the bottom, ${M`${d(extremes.TmaxMg)} m g`}: ${extremes.ratio > 0 ? `${M`${d(extremes.ratio)}`} times as much` : 'a push at the top, a pull at the bottom'}.`);
  const derived = [leave ? `${M`cos theta = ${d(leave.cPaper)}`}` : '', fate === 'complete' ? 'complete circles' : '', ask ? `${M`v = ${d(ask.v)} [m s^-1]`}` : '', flight?.land != null ? `${M`AC = ${d(flight.land)} [m]`}` : ''].filter(Boolean);

  const f = { kind: 'vcircle', hold, outside, a, m, g, from, fate, c0, phi0, u, leave, flight, ask, tLeave: freeFrom?.t ?? null, released: freeFrom?.why === 'release',
    xy, velXY, speed, forceAt, Fmg: (t) => forceAt(t) / g, cStop, cLeave, vTop2, uComplete, extremes, ground: outside ? (k.ground === 'hemisphere' ? 'hemisphere' : 'sphere') : null,
    tMax, tFlight: tMax, tMid: snap(tMax / 2), pos: (t) => { const p2 = xy(t); return outside && k.ground === 'hemisphere' ? p2.y : p2.y + a; }, vel: speed, acc: (t) => (flight && t > tCircleEnd ? g : Math.hypot(speed(t) ** 2 / a, g * Math.sin(phiAt(t)))),
    params: { u: 0, theta: 0, h: 0, g } };
  return { ok: true, mode: 'vcircle', fate, complete: fate === 'complete', cosLeave: leave?.cPaper ?? null, kLeave: leave ? snap((leave.v * leave.v) / (a * g)) : null,   // the speed where it leaves, as √(k a g)
     cosLeaveDown: leave ? snap(leave.c) : null, cosLeaveUp: leave ? snap(-leave.c) : null, thLeave: leave?.th ?? null, vLeave: leave?.v ?? null,
    vAsk: ask?.v ?? null, kAsk: ask ? snap((ask.v * ask.v) / (a * g)) : null, TAsk: ask?.F ?? null, TmgAsk: ask?.Fmg ?? null, cosAsk: ask ? snap(cth(ask.c)) : null, thAsk: ask?.th ?? null,
    Tmin: extremes.Tmin, Tmax: extremes.Tmax, TminMg: extremes.TminMg, TmaxMg: extremes.TmaxMg, ratio: extremes.ratio, vmax: extremes.vmax, vmin: extremes.vmin,
    apex: flight && flight.vy > 0 && flight.apexReached ? flight.apexAboveLowest : null, land: flight?.land ?? null, uComplete,
    cosStop: cStop != null && fate === 'swing' ? snap(cth(cStop)) : null, rows, notes, derived, f };
}

/** The working: energy for the speed, Newton's second law towards O for the force, then where it leaves. */
export function vcircleWorking(s) {
  if (!s?.ok) return [];
  return [{ title: 'Round a vertical circle', rows: s.rows, note: `Nothing but gravity does work (the string, rod, wire or surface is always at right angles to the motion), so energy gives the speed at any angle. Towards the centre, the force there and the weight’s part along the radius make ${M`(m v^2)/a`}. A string or a surface can only pull or push one way: where that force would change sign, the particle comes off the circle.` }];
}
