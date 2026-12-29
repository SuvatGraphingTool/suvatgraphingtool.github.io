// mechanics.test.mjs — the Phase 1 engines against their papers' mark schemes,
// and the cases a critic found wrong. Run with:
//     node test/mechanics.test.mjs

import { solvePulley } from '../js/core/pulley.js';
import { solveBeam } from '../js/core/beam.js';
import { solveCalculus } from '../js/core/calculus.js';
import { solveStatics } from '../js/core/statics.js';
import { solveCollision } from '../js/core/collision.js';
import { solvePower } from '../js/core/power.js';
import { solveElastic } from '../js/core/elastic.js';
import { solveCircular } from '../js/core/circular.js';
import { solveCom } from '../js/core/com.js';
import { solveVarforce } from '../js/core/varforce.js';
import { solveResisted, phase } from '../js/core/resisted.js';
import { solveVcircle } from '../js/core/vcircle.js';
import { solveTopple } from '../js/core/topple.js';

let pass = 0, fail = 0;
const near = (a, b, tol = 1e-3) => typeof a === 'number' && Math.abs(a - b) <= tol;
function ok(cond, label) {
  if (cond) { pass++; console.log(`  ok   ${label}`); }
  else { fail++; console.log(`  FAIL ${label}`); }
}
function group(name, fn) { console.log(`\n${name}`); fn(); }

group('Over a pulley: the four CAIE papers (g = 10)', () => {
  const p1 = solvePulley({ mA: 0.4, mB: 0.2, h: 0.5, hUp: 0.5, g: 10 });
  ok(near(p1.a, 10 / 3) && near(p1.T, 8 / 3) && near(p1.top, 7 / 6), '9709/42 J19 Q5: a = 10/3, T = 8/3, greatest height 7/6');
  ok(near(p1.f.pos(p1.f.tTop), 0.5 + 1 / 6), 'and the part’s moment is at the top, not at the landing');
  const p2 = solvePulley({ mA: 0.3, mB: 0.5, tFloor: 0.6, g: 10 });
  ok(near(p2.a, 2.5) && near(p2.h, 0.45) && near(p2.v1, 1.5) && near(p2.tTaut, 0.9), '9709/43 N18 Q5: a = 2.5, h = 0.45, v = 1.5, taut at 0.9 s');
  const p3 = solvePulley({ mA: 0.8, mB: 1.2, alphaA: 45, alphaB: 30, s: 0.4, g: 10 });
  ok(near(p3.vs, 0.370, 5e-4) && near(p3.muLim, 0.0214, 5e-5), '9709/41 J18 Q7: speed 0.370 after 0.4 m, μ = 0.0214');
  const p4 = solvePulley({ mA: 0.8, mB: 1.2, alphaA: 30, alphaB: 60, g: 10 });
  ok(near(p4.a, 3.20, 5e-3) && near(p4.T, 6.56, 5e-3) && near(p4.muLim, 0.494, 5e-4), '9709/41 J17 Q7: a = 3.20, T = 6.56, μ = 0.494');
});

group('Over a pulley: friction and tension where the laws decide them', () => {
  // A on a rough 30° slope pulled up by a falling B; B lands; A slides on, stops, and friction holds it (μ ≥ tan 30°)
  const s = solvePulley({ mA: 1, mB: 3, alphaA: 30, mu: 0.7, h: 0.5, g: 9.8 });
  const tRest = s.f.t1 + s.f.t2 + 0.1, F = s.f.forces(tRest).A.F;
  ok(s.f.stays === true && near(F, 1 * 9.8 * 0.5, 1e-6), 'at rest on its slope, friction holds it up the slope with m g sin α');
  const going = s.f.forces(s.f.t1 * 0.5).A.F;
  ok(near(going, -0.7 * 9.8 * Math.cos(Math.PI / 6), 1e-6), 'while it slides up, friction is μR down the slope');
  const tbl = solvePulley({ mA: 2, mB: 1, alphaA: 0, mu: 0.2, h: 1, g: 9.8 });
  ok(tbl.f.forces(tbl.f.tMax).A.F === 0, 'stopped on a table: no friction at all');
  const held = solvePulley({ mA: 1, mB: 1, alphaA: 30, alphaB: 60, mu: 0.5, g: 9.8 });
  ok(!held.moves && held.T == null && held.f.Trange && held.f.Trange[0] < held.f.Trange[1], 'held on two rough faces: no one tension, a range');
  const one = solvePulley({ mA: 3, mB: 0.5, alphaA: 0, mu: 0.3, g: 9.8 });
  ok(!one.moves && near(one.T, 0.5 * 9.8) && near(one.f.forces(0).A.F, -0.5 * 9.8), 'held on a table by a hanging one: T is its weight, friction balances it');
});

group('A plank on two supports: the three Edexcel papers', () => {
  const b1 = solveBeam({ L: 4, m: 40, c: 0, d: 3, mp: 80, find: 'p', cond: 'equal', g: 9.8 });
  ok(near(b1.R, 588) && near(b1.X, 1.25), 'M1 J03 Q1: R = 588 N, the man 1.25 m from A');
  ok(b1.f.tTip != null && b1.f.tipAbout === 'D' && near(b1.f.where(b1.f.tTip), 3.5), 'walking on, it tips about D at 3.5 m');
  const b2 = solveBeam({ L: 3, W: 120, c: 1, find: 'd', RD: 80 });
  ok(near(b2.CD, 0.75) && near(b2.RC, 40), 'M1 J07 Q2(a): CD = 0.75');
  const b3 = solveBeam({ L: 3, W: 120, c: 1, d: 1.75, find: 'w', cond: 'tiltD' });
  ok(near(b3.X, 24) && near(b3.RD, 144) && b3.RC === 0, 'M1 J07 Q2(b), (c): the rock 24 N, R_D = 144 N');
  const b4 = solveBeam({ W: 80, c: 0, d: 2, w: 20, find: 'L', RD: 90 });
  ok(near(b4.X, 3), 'M1 N02 Q4(a): the plank is 3 m');
  const b5 = solveBeam({ L: 3, W: 80, d: 2, w: 20, find: 'c', cond: 'ratioD', ratio: 3 });
  ok(near(b5.X, 1.2), 'M1 N02 Q4(c): the moved support 1.2 m from A');
  const no = solveBeam({ L: 4, W: 100, c: 0.5, d: 3, mp: 70, p: 3.8 });
  ok(!no.ok && /tip/.test(no.reason), 'a person past the tipping point: refused, and it says it would tip');
});

group('Variable acceleration: the two CAIE papers', () => {
  const c1 = solveCalculus({ kind: 's', c0: 0, c1: 4, c2: -4, c3: 1 });
  ok(near(c1.restFirst, 2 / 3, 1e-6) && near(c1.restLast, 2, 1e-6) && near(c1.vMin, -4 / 3, 1e-6), '9709/41 J18 Q4: at rest at 2/3 and 2, minimum velocity −4/3');
  ok(c1.vStart === 4, 'and v = 3t² − 8t + 4 starts at 4');
  const c2 = solveCalculus({ kind: 'v', c0: 0, c3: 0, c4: 0, k1t: 1, k1v: 4, k2t: 2, k2v: 4, s0t: 3, s0: 0, tAsk: 0.5 });
  ok(near(c2.coefs[0], 6) && near(c2.coefs[1], -2) && near(c2.aAsk, 4) && near(c2.restLast, 3) && near(c2.dist0, 9), '9709/41 J17 Q6: q = 6, r = −2, a(0.5) = 4, at rest at 3, 9 m from O at t = 0');
  const c3 = solveCalculus({ kind: 'a', c0: 2, c1: -1, v0: 0 });
  ok(c3.ok && near(c3.f.vel(4), 0, 1e-9) && near(c3.f.pos(3), 9 - 4.5, 1e-9), 'from the acceleration, integrated twice with its constants');
  ok(!solveCalculus({ kind: 'a', c0: 2 }).ok, 'from the acceleration with no velocity known: refused');
});

group('Held in equilibrium: four papers', () => {
  const a = solveStatics({ mode: 'strings', W: 24, a1: 0, a2: 30 });
  ok(near(a.T2, 48) && near(a.T1, 41.6, 0.05), 'M1 J07 Q1: P = 48, Q = 41.6');
  const b = solveStatics({ mode: 'strings', W: 25, a1: 30, a2: 40, fromVertical: 'yes', pulleys: 'yes' });
  ok(near(b.T1, 17.1, 0.05) && near(b.T2, 13.3, 0.05), '9709/41 J17 Q3: A = 17.1, B = 13.3');
  const c = solveStatics({ mode: 'plane', m: 2.5, alpha: 20, mu: 0.4, state: 'up', find: 'P' });
  ok(near(c.R, 23.0, 0.05) && near(c.P, 17.6, 0.05) && c.stays, 'M1 J05 Q4: R = 23.0, X = 17.6, and it stays without X');
  const e = solveStatics({ mode: 'plane', m: 1.5, alpha: 30, mu: 1 / 3, theta: 20, state: 'up', find: 'P' });
  ok(near(e.P, 11.0, 0.05), 'M1 J03 Q5: T = 11.0');
  ok(near(c.f.Ft(c.f.tMid), -c.F) && near(c.f.Ft(0), 2.5 * 9.8 * Math.sin(20 * Math.PI / 180)), 'the ramp: friction holds it up the plane at first, then is μR down the plane at the limit');
  ok(!solveStatics({ mode: 'strings', W: 10, a1: 0, a2: 0 }).ok, 'two horizontal strings: refused');
});

group('A direct collision: two papers, and what cannot happen', () => {
  const a = solveCollision({ mA: 1500, mB: 2500, uA: 10, uB: 5, vA: 4, brake: 500, brakeOn: 'A' });
  ok(near(a.vB, 8.6) && near(a.brakeS, 24) && near(a.apart, 79.2), 'M1 N02 Q6: 8.6 m s⁻¹, 24 m, 79.2 m apart');
  const b = solveCollision({ mA: 0.12, mB: 0.08, uA: 3, uB: 0, vA: 1.2 });
  ok(near(b.IstartA, 0.36) && near(b.vB, 2.7) && near(b.I, 0.216), 'M1 J03 Q2: 0.36 N s, 2.7 m s⁻¹, 0.216 N s');
  const c = solveCollision({ mA: 2, mB: 1, uA: 4, uB: -2, e: 0.5 });
  ok(near(c.vA, 1) && near(c.vB, 4) && near(c.e, 0.5), 'with e: momentum and Newton’s law together');
  ok(!solveCollision({ mA: 1, mB: 1, uA: 3, uB: 0, vA: 2 }).ok, 'A passing through B: refused');
  ok(!solveCollision({ mA: 1, mB: 1, uA: 3, uB: 0, vB: 5 }).ok, 'kinetic energy made (e over 1): refused');
  ok(!solveCollision({ mA: 1, mB: 1, uA: 1, uB: 2, vA: 0 }).ok, 'never meeting: refused');
});

group('Driven at a power: two CAIE papers', () => {
  ok(near(solvePower({ m: 1250, R: 850, v: 36, find: 'P', g: 10 }).PkW, 30.6), '9709/41 J18 Q6(i): 30.6 kW');
  ok(near(solvePower({ m: 1250, R: 850, PkW: 63, sinA: 0.1, dir: 'up', find: 'v', g: 10 }).v, 30), '(ii): 30 m s⁻¹ up the hill');
  ok(near(solvePower({ m: 1250, PkW: 20, sinA: 0.1, dir: 'down', eT: 8, eU: 20, eV: 24, eD: 176, g: 10 }).WR, 270000, 1), '(iii): 270 000 J against the resistance');
  ok(near(solvePower({ m: 3200, PkW: 36, v: 20, a: 0.2, find: 'R', g: 10 }).R, 1160), '9709/43 N18 Q6(i): R = 1160 N');
  const v2 = solvePower({ m: 3200, R: 1160, v: 30, alpha: 1.5, dir: 'up', find: 'P', coast: 'yes', g: 10 });
  ok(near(v2.PkW, 59.9, 0.05) && near(v2.coastS, 721, 0.5), '(ii), (iii): 59.9 kW, 721 m to rest');
  const up = solvePower({ m: 1000, R: 500, PkW: 30, find: 'a', v: 10, g: 9.8 });
  ok(up.ok && up.f.vel(up.f.tMax) > 10 && up.f.vel(up.f.tMax) < 60, 'at constant power it speeds up towards its top speed, never past it');
});

group('The critics’ cases', () => {
  ok(solveCalculus({ kind: 'v', c0: 4, c1: -4, c2: 1 }).rest.some((x) => near(x, 2, 1e-6)), 'a double root of v is a time at rest');
  ok(near(solveCalculus({ kind: 'v', c0: 0, c1: 6, c2: -1, tEnd: 6 }).vMax, 9) && solveCalculus({ kind: 'v', c0: 0, c1: 6, c2: -1, tEnd: 6 }).vMin < 9, 'least and greatest are told apart');
  const b = solveBeam({ L: 5, W: 100, c: 1, d: 4, wp: 600, p: 3 });
  ok(b.ok && b.f.reactions(0).RC <= 700 + 1e-9 && b.f.reactions(0).RD >= -1e-9, 'the walk starts where the plank balances');
  ok(!solveStatics({ mode: 'strings', W: 10, a1: 90, a2: 90 }).ok && /vertical/.test(solveStatics({ mode: 'strings', W: 10, a1: 90, a2: 90 }).reason), 'two vertical strings: said as vertical');
});

group('On an elastic string', () => {
  const e = solveElastic({ m: 0.7, lam: 20, l: 0.5, alpha: 30, E0: 1.8, K0: 1.8, dir: 'up', g: 10 });
  ok(near(e.OA, 0.8) && near(e.vmax, 2.78, 0.005), '9709/51 J18 Q5: OA = 0.8, greatest speed 2.78');
  const s = solveElastic({ m: 2, lam: 100, l: 1, d0: 1.3, u0: 0 });
  ok(s.period != null && near(s.period, 2 * Math.PI / Math.sqrt(50), 1e-6) && near(s.f.dist(s.period), 1.3, 1e-4), 'taut all the way: SHM, back where it started after one period');
  ok(near(e.f.dist(0), 0.8) && Math.abs(e.f.vel(e.f.tMaxSpeed) + 2.78) < 0.03, 'the integrated motion passes the balance point at the greatest speed');
});

group('Round a horizontal circle', () => {
  const c = solveCircular({ m: 0.15, L: 0.5, l0: 0.4, lam: 12, g: 10 });
  ok(near(c.omega, 6.32, 0.005) && near(c.theta, 60) && near(c.diffE, 0.4125), '9709/51 J17 Q6: ω = 6.32, θ = 60°, difference 0.4125 J');
  const a = solveCircular({ m: 1, L: 2, theta: 30 }), b = solveCircular({ m: 1, L: 2, v: a.v });
  ok(near(b.theta, 30, 1e-6), 'from the speed back to the same angle');
  ok(!solveCircular({ m: 1, L: 2, omega: 1 }).ok, 'too slow to lift the string: refused');
});

group('Centre of mass', () => {
  const a = solveCom({ p1shape: 'hemisphere', p1r: 0.56, p1side: 'down', p2shape: 'hemisphere', p2r: 0.28, p2side: 'down', p2op: 'remove' });
  ok(near(a.absX, 0.225, 0.0005), '9709/51 J17 Q3(i): 0.225 m from O');
  const b = solveCom({ p1shape: 'hemisphere', p1r: 0.56, p1side: 'down', p2shape: 'hemisphere', p2r: 0.28, p2side: 'down', p2op: 'remove', Wuni: 24, p3shape: 'hemisphere', p3r: 0.28, p3side: 'down', p3W: -1, find: 'W', X: -0.15 });
  ok(near(b.W, 40, 0.05), '(ii): the hemisphere put back weighs 40 N');
  ok(near(solveCom({ p1shape: 'hemisphere', p1r: 1, p1side: 'down', p2shape: 'cone', p2r: 1, p2h: 2 }).X, 0.0625), 'a hemisphere and a cone on one base: 1/16 above the base');
  ok(!solveCom({ p1shape: 'hemisphere', p1r: 0.2, p2shape: 'hemisphere', p2r: 0.3, p2op: 'remove' }).ok, 'more cut away than is there: refused');
});

group('A force that changes with distance, and the third critic’s cases', () => {
  ok(near(solveVarforce({ m: 0.4, alpha: 30, B: -0.8, kk: 1, u0: 0, xAsk: 0.6, g: 10 }).vAsk, 2.05, 0.005), '9709/51 J16 Q3: v = 2.05 at x = 0.6');
  const w = solveVarforce({ m: 0.5, c0: 16, c1: -20, c2: -24, vmax: 4.5, g: 10 });
  ok(near(w.v0, 1.5) && near(w.xs, 0.5), '9709/51 N18 Q4: fastest at x = 0.5, starting at 1.5');
  const co = solveCollision({ mA: 3, mB: 1, uA: 2, uB: 0, coalesce: 'yes', brake: 2 });
  ok(co.ok && co.f.brake.together && near(co.f.xA(co.f.tMax), co.f.xB(co.f.tMax)), 'coalesced and braked: they stop together');
  ok(!solveCollision({ mB: 3, uA: 5, uB: 0, vA: 1, vB: 2, e: 0.9 }).ok, 'a mass to find with e as well: refused');
  ok(!solvePower({ m: 1000, R: 100, v: 20, sinA: 0.2, dir: 'down', find: 'P', g: 9.8 }).ok, 'a negative power: refused');
  const big = solveElastic({ m: 1, lam: 10, l: 1, d0: 1.5, u0: 30, dir: 'up' });
  ok(big.ok && big.highest < 0 && big.period == null, 'a big throw towards O: it goes slack and beyond O, not SHM');
  ok(!solveCom({ p1shape: 'hemisphere', p1r: 1, p2shape: 'rectangle', p2r: 1, p2h: 1 }).ok, 'a solid and a lamina of one material: refused');
});

group('Against a resistance kv or kv²: four CAIE papers', () => {
  ok(near(solveResisted({ m: 0.2, setting: 'fall', k1: 0.8, u0: 0, tAsk: 0.6, g: 10 }).vAtT, 2.27, 0.005), '9709/51 N12 Q3: v = 2.27 after 0.6 s');
  ok(near(solveResisted({ m: 0.2, setting: 'fall', k1: 0.09, u0: 4, tAsk: 1.5, g: 10 }).vAtT, 12.9, 0.05), '9709/51 J13 Q4: v = 12.9 after 1.5 s');
  const j14 = solveResisted({ m: 0.6, setting: 'fall', k1: 3, u0: 0, vAsk: 1.95, g: 10 });
  ok(near(j14.tAtV, Math.log(40) / 5, 1e-6) && near(j14.V, 2), '9709/51 J14 Q6(i): terminal 2, 1.95 after ⅕ ln 40 = 0.738 s');
  ok(near(solveResisted({ m: 0.6, setting: 'level', k1: 3, u0: 1.95, g: 10 }).xStop, 0.39, 1e-9), '9709/51 J14 Q6(ii): coasting, never stops, at most 0.39 m');
  const n22 = solveResisted({ m: 0.5, setting: 'level', D: 50, k2: 2, u0: 3, tAsk: 0.05 });
  const e = Math.exp(-40 * 0.05);
  ok(near(n22.V, 5) && near(n22.vAtT, 5 * (4 - e) / (4 + e), 1e-6), '9231/31 N22 Q4: kv² with a driving force, v = 5(4 − e^(−40t)) ⁄ (4 + e^(−40t))');
});

group('Against a resistance: what the separation says, and what it refuses', () => {
  const up = solveResisted({ m: 0.5, setting: 'up', k1: 0.5, u0: 20, g: 10 });
  ok(near(up.tTop, Math.log(3), 1e-6) && near(up.H, 20 - 10 * Math.log(3), 1e-6), 'thrown up against kv: top at ln 3, height 20 − 10 ln 3');
  ok(up.tDown > up.tTop && up.vBack < 20, 'and it takes longer to come down, and comes back slower');
  const q = solveResisted({ m: 0.5, setting: 'up', k2: 0.05, u0: 20, g: 10 });
  ok(near(q.tTop, Math.atan(2), 1e-6) && near(q.H, 5 * Math.log(5), 1e-6), 'thrown up against kv²: top at arctan 2, height 5 ln 5');
  const coast = solveResisted({ m: 0.5, setting: 'level', k2: 0.5, u0: 3, xAsk: 2 });
  ok(coast.ok && near(coast.vAtX, 3 * Math.exp(-2), 1e-6) && coast.xStop == null, 'coasting against kv² never stops: v = 3e^(−x) and no limit to the distance');
  const mixed = solveResisted({ m: 1, setting: 'fall', k1: 0.5, k2: 0.1, u0: 0, tAsk: 1, xAsk: 3, vAsk: 4 });
  ok(near(mixed.V, (-0.5 + Math.sqrt(0.25 + 4 * 0.1 * 9.8)) / 0.2, 1e-6) && mixed.vAtT > 0 && mixed.tAtV > 0, 'kv and kv² together: the terminal speed is the root of the quadratic, the rest numerically');
  const above = solveResisted({ m: 1, setting: 'fall', k1: 2, u0: 10, vAsk: 6, g: 10 });
  ok(near(above.V, 5) && near(above.tAtV, Math.log(5) / 2, 1e-6), 'thrown down faster than terminal: it slows towards 5, reaching 6 at ½ ln 5');
  ok(!solveResisted({ m: 1, setting: 'fall', k1: 2, u0: 10, vAsk: 4, g: 10 }).ok, 'and 4, below the terminal speed, is refused: it never gets there');
  ok(!solveResisted({ m: 1, setting: 'fall', k1: 2, u0: 0, vAsk: 5, g: 10 }).ok, 'the terminal speed itself is never reached: refused');
  ok(!solveResisted({ m: 1, setting: 'level', k1: 2, u0: 3, vAsk: 0 }).ok, 'coasting against kv, a speed of 0 is never reached: refused');
  const g = solveResisted({ m: 1, setting: 'fall', k1: 2, u0: 0, h: 3, g: 10 });
  ok(g.tGround > 0 && g.vGround < 5 && near(g.f.pos(g.tGround), 3, 1e-4), 'with ground 3 m below: it lands below the terminal speed, at the ground');
  ok(!solveResisted({ m: 1, setting: 'fall', u0: 0, g: 10 }).ok && !solveResisted({ m: 1, setting: 'up', k1: 1, u0: 0, g: 10 }).ok, 'no resistance, or thrown up at 0: refused');
  const p = phase(-10, 2, 0, 5);
  ok(near(p.tStop, Math.log(2) / 2, 1e-9), 'the phase solution: slowing under −10 − 2v from 5 stops at ½ ln 2');
});

group('Round a vertical circle: five papers', () => {
  const j15 = solveVcircle({ a: 0.5, hold: 'outside', th0: 0, from: 'up', uk: 0.25, g: 9.8 });
  ok(near(j15.cosLeave, 0.75, 1e-9) && near(j15.land, 0.78, 0.005), 'Edexcel M3 Jun 2015 Q7: leaves at cos θ = ¾, lands 0.78 m from A');
  const j12 = solveVcircle({ a: 1, hold: 'outside', th0: Math.acos(0.6) * 180 / Math.PI, u0: 0, g: 1, dir: 'down' });
  ok(near(j12.cosLeave, 0.4, 1e-6) && near(j12.vLeave, Math.sqrt(0.4), 1e-6), 'Edexcel M3 Jun 2012 Q5: from rest at cos θ = 3⁄5, leaves at cos θ = 2⁄5');
  const j14 = solveVcircle({ a: 1, hold: 'string', th0: 0, uk: 9, g: 1, m: 1 });
  ok(j14.complete && near(j14.ratio, 2.5, 1e-6), 'Edexcel M3 Jun 2014 Q6: right round, greatest tension 2.5 times the least');
  const j22 = solveVcircle({ a: 1, hold: 'string', th0: Math.acos(0.8) * 180 / Math.PI, uk: 3, dir: 'up', g: 1 });
  ok(near(j22.cosLeaveUp, 7 / 15, 1e-6), 'CAIE 9231/31 Jun 2022 Q2: the string goes slack at cos θ = 7⁄15 above the centre');
  const n22 = solveVcircle({ a: 1, hold: 'string', th0: 90, uk: 1 / 3, dir: 'down', g: 1, Tqmg: 11 / 6, release: true });
  ok(near(n22.cosAsk, 0.5, 1e-6) && near(n22.kAsk, 4 / 3, 1e-6) && near(n22.apex, 1, 1e-4), 'CAIE 9231/31 Nov 2022 Q5: T = 11mg⁄6 at cos θ = ½, v² = 4ag⁄3, and cut, it rises to a above the lowest point');
});

group('Round a vertical circle: string, rod, bead, inside and outside', () => {
  const s = solveVcircle({ a: 1, hold: 'string', th0: 0, u0: 3, g: 9.8, m: 0.5 });
  const r = solveVcircle({ a: 1, hold: 'rod', th0: 0, u0: 3, g: 9.8, m: 0.5 });
  ok(s.fate === 'swing' && r.fate === 'swing' && near(s.cosStop, 1 - 9 / 19.6, 1e-6), 'slow at the bottom: string and rod both swing back, where v² = 0');
  ok(near(solveVcircle({ a: 1, hold: 'rod', th0: 0, u0: 0, g: 9.8 }).uComplete ?? solveVcircle({ a: 1, hold: 'rod', th0: 0, u0: 3, g: 9.8 }).uComplete, Math.sqrt(4 * 9.8), 1e-6), 'a rod goes round with √(4ag): it can push at the top');
  ok(near(s.uComplete, 7, 1e-6), 'a string needs √(5ag) = 7');
  const slack = solveVcircle({ a: 1, hold: 'string', th0: 0, u0: 6, g: 9.8 });
  ok(slack.fate === 'leave' && slack.cosLeaveUp > 0 && near(slack.cosLeaveUp, (36 / 9.8 - 2) / 3, 1e-6), 'between √(2ag) and √(5ag) a string goes slack above the centre, at cos θ = (u²⁄ag − 2)⁄3');
  ok(solveVcircle({ a: 1, hold: 'bead', th0: 0, uk: 4, g: 9.8 }).fate === 'balance', 'a bead with exactly √(4ag) just reaches the top and balances');
  ok(!solveVcircle({ a: 1, hold: 'string', th0: 180, u0: 1, g: 9.8 }).ok, 'a string at the top, too slow to stay taut: refused, it is slack at once');
  ok(!solveVcircle({ a: 1, hold: 'outside', th0: 0, u0: 5, g: 9.8 }).ok, 'over a sphere faster than √(ag): refused, it leaves at once');
  const hemi = solveVcircle({ a: 1, hold: 'outside', th0: 10, u0: 0, g: 9.8, ground: 'hemisphere', dir: 'down' });
  ok(hemi.fate === 'leave' && near(hemi.cosLeave, (2 * Math.cos(10 * Math.PI / 180)) / 3, 1e-6) && hemi.land > 0, 'from rest at 10° on a hemisphere: leaves at cos θ = ⅔ cos 10°, and lands');
  const ins = solveVcircle({ a: 1, hold: 'inside', th0: 0, u0: 4, g: 9.8, m: 2 });
  ok(ins.fate === 'swing' && near(ins.Tmax, 2 * 9.8 + 2 * 16, 1e-6), 'inside a sphere, slow: it swings back, reaction 2g + 2·16 at the bottom');
  ok(!solveVcircle({ a: 1, hold: 'string', th0: 0, u0: 3, g: 9.8, thAsk: 170 }).ok, 'an angle it never reaches: refused');
});

group('Slide or topple: four papers', () => {
  const r2 = Math.SQRT2, pts = [[0, 0], [0.6 * r2, 0], [0.6 * r2, 0.6 * r2], [0.2 * r2, r2], [-0.1 * r2, 0.7 * r2], [0.3 * r2, 0.3 * r2]];
  const j15 = solveTopple({ body: 'prism', pts, W: 21, alpha: 45, beta: 0, Px: 0.6 * r2, Py: 0.6 * r2, find: 'P' });
  ok(near(j15.Pmin, 2.5, 1e-9) && j15.loBy === 'lower' && near(j15.muAtLo, 0.787, 5e-4) && near(j15.Pmax, 26, 1e-9) && j15.hiBy === 'upper', 'CAIE 9709/51 Jun 2015 Q7: P ≥ 2.5 or it topples, μ = 0.787, and at 26 N it topples about the upper edge');
  const n18 = solveTopple({ body: 'solid', p1shape: 'cylinder', p1r: 0.3, p1h: 0.4, p1side: 'down', p2shape: 'cone', p2r: 0.3, p2h: 0.4, p2side: 'up', baseAt: -0.4, alpha: 0, beta: 60, Px: 0.3, Py: 0.8, find: 'P' });
  ok(near(n18.kMax, 0.455, 5e-4) && n18.hiBy === 'upper', 'CAIE 9709/52 Nov 2018 Q2: a pull at 60° tips it at k = 0.455');
  ok(near(solveTopple({ body: 'solid', p1shape: 'cylinder', p1r: 2, p1h: 6, p2shape: 'cone', p2r: 1, p2h: 4, p2op: 'remove', baseAt: 6, find: 'tilt' }).aTop, 34.8, 0.05), 'Edexcel M3 Jun 2010 Q4: cone cut from a cylinder, topples at 34.8°');
  ok(near(solveTopple({ body: 'solid', p1shape: 'cylinder', p1r: 3, p1h: 5, p1side: 'down', p2shape: 'hemisphere', p2r: 3, p2rho: 2, baseAt: -5, find: 'tilt' }).aTop, 36.1, 0.05), 'Edexcel M3 Jun 2011 Q3: a denser hemisphere on a cylinder, topples at 36.1°');
});

group('Slide or topple: which comes first, and what cannot hold', () => {
  const t1 = solveTopple({ body: 'block', w: 0.4, h: 1, mu: 0.5, find: 'tilt', alpha: 20 });
  ok(t1.first === 'topple' && near(t1.aTop, Math.atan(0.4) * 180 / Math.PI, 1e-6) && t1.verdict === 'stays', 'a tall block, μ = 0.5: topples first at arctan 0.4, and at 20° it stays');
  const t2 = solveTopple({ body: 'block', w: 0.4, h: 1, mu: 0.3, find: 'tilt', alpha: 25 });
  ok(t2.first === 'slide' && t2.verdict === 'slides', 'μ = 0.3: it slides first, and at 25° it slides');
  const hi = solveTopple({ body: 'block', w: 0.4, h: 1, mu: 0.5, W: 100, alpha: 0, beta: 0, Px: 0, Py: 0.9, find: 'P' });
  const lo = solveTopple({ body: 'block', w: 0.4, h: 1, mu: 0.5, W: 100, alpha: 0, beta: 0, Px: 0, Py: 0.2, find: 'P' });
  ok(near(hi.Pmax, 100 * 0.2 / 0.9, 1e-6) && hi.hiBy === 'upper' && near(lo.Pmax, 50, 1e-9) && lo.hiBy === 'up', 'pushed on a floor: high up it topples (20⁄0.9 × 100 ÷ 100), low down it slides at μW');
  ok(/right edge/.test(hi.notes.join(' ')) && !/plane/.test(hi.notes.join(' ')), 'and on a floor the edges are left and right, not lower and upper');
  const chk = solveTopple({ body: 'block', w: 0.4, h: 1, mu: 0.5, W: 100, alpha: 0, beta: 0, Px: 0, Py: 0.9, P: 30 });
  ok(chk.verdict?.[0] === 'upper', 'a push of 30 N there: it topples');
  const never = solveTopple({ body: 'block', w: 0.4, h: 1, mu: 0.1, W: 10, alpha: 30, beta: 90, Px: 0.2, Py: 1, find: 'P' });
  ok(never.ok && never.feasible === false, 'on a steep slope with little friction, a straight-up pull cannot stop it sliding');
  ok(!solveTopple({ body: 'prism', pts: [[0, 0], [0.2, 0], [1, 1], [0.8, 1]], find: 'tilt' }).ok, 'a leaning prism with its centre of mass beyond its base: refused for tilting, it cannot stand');
  ok(!solveTopple({ body: 'prism', pts: [[0, 0], [1, 0], [0, 1], [0.5, -0.2]] }).ok, 'a corner below the base: refused');
});

console.log('\nThe critic’s cases, 29 Dec');
{
  const strip = (x) => String(x).replace(/<[^>]+>/g, '');
  const o = solveVcircle({ a: 1, hold: 'outside', th0: 30, from: 'up', dir: 'up', u0: 2.5, g: 9.8 });
  ok(o.ok && o.f.flight.x0 < 0 && o.f.flight.vy < 0, 'over the top of a sphere, it leaves on the far side, moving down and away');
  ok(solveVcircle({ a: 1, hold: 'outside', th0: 30, from: 'up', dir: 'up', u0: 2.5, g: 9.8, thAsk: 10 }).ok, 'an angle it passes over the top is not refused');
  const both = solveResisted({ m: 1, setting: 'fall', k1: 0.2, k2: 0.1, g: 10 });
  ok(/−0\.1v2|- 0\.1v\^2/.test(strip(both.rows[0].s).replace(/\s/g, '')) && !/\+0\.1v/.test(strip(both.rows[0].s).replace(/\s/g, '')), 'Newton’s law takes both resistances away');
  const upI = solveResisted({ m: 1, setting: 'up', k1: 0.5, u0: 20, g: 10 });
  ok(/10\+0\.5v/.test(strip(upI.rows.find((r) => /int/.test(r.s) || /∫/.test(strip(r.s)))?.s ?? '').replace(/\s/g, '')), 'the height going up integrates v ⁄ (10 + 0.5v)');
  ok(!solveResisted({ m: 1, setting: 'up', k1: 0.5, u0: 20, D: 5, g: 10 }).ok, 'a driving force on a throw upwards is refused, not half-modelled');
  ok(!solveResisted({ m: 1, setting: 'fall', k1: 0.5, k2: 0.1, h: 5, tAsk: 5, g: 10 }).ok, 'two resistances: a time after it lands is refused');
  const far = solveResisted({ m: 1, setting: 'fall', k1: 0.5, k2: 0.01, tAsk: 200, g: 10 });
  ok(far.ok && Math.abs(far.vAtT - 15.311) < 0.01 && far.xAtT > 2900, 'two resistances: a time far past the stage’s run is still worked out');
  const land = solveResisted({ m: 0.6, setting: 'fall', k1: 3, u0: 0, vAsk: 1.95, landAtV: true, g: 10 }), KR = (await import('../js/kits/index.js')).KITS.resisted;
  ok(KR.read({ m: 0.6, setting: 'fall', k1: 3, vAsk: 1.95, landAt: 'v' }).landAtV === true, 'the form’s choice "it lands at that speed" reaches the engine');
  ok(land.ok && Math.abs(land.f.ground - 1.0856) < 1e-3 && Math.abs(land.tGround - 0.7378) < 1e-3, 'the ground where the paper’s speed comes: 1.086 m, at 0.738 s');
  const stuck = solveTopple({ body: 'block', w: 1, h: 2, mu: 0.4, alpha: 30, beta: 180, Px: 1, Py: 1, W: 10, find: 'P' });
  ok(stuck.ok && /Even with no force at all/.test(strip(stuck.notes.join(' '))), 'no force that way can hold it: said plainly');
  const smooth = solveTopple({ body: 'block', w: 0.4, h: 1, mu: 0, W: 10, alpha: 20, beta: 0, Px: 0, Py: 0.2, find: 'P' });
  ok(smooth.ok && /Only P/.test(strip(smooth.notes.join(' ')).replace(/\s/g, ' ')), 'smooth: only one force holds it');
}
console.log('\nThe three stages draw every case, at every moment, without throwing');
{
  const { installDom, makeCanvas } = await import('../tools/stageshot/canvas2svg.mjs');
  installDom('light');
  const { KITS } = await import('../js/kits/index.js');
  const r2 = Math.SQRT2, prism = [[0, 0], [0.6 * r2, 0], [0.6 * r2, 0.6 * r2], [0.2 * r2, r2], [-0.1 * r2, 0.7 * r2], [0.3 * r2, 0.3 * r2]];
  const CASES = {
    resisted: [{ m: 0.6, setting: 'fall', k1: 3, u0: 0, vAsk: 1.95, g: 10 }, { m: 0.6, setting: 'level', k1: 3, u0: 1.95, g: 10 }, { m: 0.5, setting: 'level', D: 50, k2: 2, u0: 3, tAsk: 0.05 },
      { m: 0.5, setting: 'up', k1: 0.5, u0: 20, g: 10 }, { m: 0.5, setting: 'level', k2: 0.5, u0: 3, xAsk: 2 }, { m: 1, setting: 'fall', k1: 2, u0: 0, h: 3, g: 10 }, { m: 1, setting: 'fall', k1: 0.1, u0: 0, h: 80, g: 10 }, { m: 1, setting: 'up', alpha: 30, k1: 1, u0: 5, g: 9.8 }],
    vcircle: [{ a: 0.5, hold: 'outside', th0: 0, from: 'up', uk: 0.25, g: 9.8 }, { a: 1, hold: 'string', th0: 0, uk: 9, g: 1, m: 1 }, { a: 1, hold: 'inside', th0: 90, dir: 'down', uk: 7, g: 1 },
      { a: 1, hold: 'string', th0: 36.87, uk: 3, dir: 'up', g: 1 }, { a: 1, hold: 'string', th0: 90, uk: 1 / 3, dir: 'down', g: 1, Tqmg: 11 / 6, release: true }, { a: 1, hold: 'rod', th0: 0, u0: 3, g: 9.8, m: 0.5 },
      { a: 1, hold: 'bead', th0: 0, uk: 4, g: 9.8 }, { a: 1, hold: 'string', th0: 0, u0: 6, g: 9.8 }, { a: 1, hold: 'inside', th0: 0, u0: 6, g: 9.8 }, { a: 1, hold: 'outside', th0: 10, u0: 0, g: 9.8, ground: 'hemisphere', dir: 'down' }],
    topple: [{ body: 'prism', pts: prism, W: 21, alpha: 45, beta: 0, Px: 0.6 * r2, Py: 0.6 * r2, find: 'P' }, { body: 'prism', pts: prism, W: 21, alpha: 45, beta: 0, Px: 0.6 * r2, Py: 0.6 * r2, find: 'P', mu: 0.787 },
      { body: 'solid', p1shape: 'cylinder', p1r: 0.3, p1h: 0.4, p1side: 'down', p2shape: 'cone', p2r: 0.3, p2h: 0.4, p2side: 'up', baseAt: -0.4, alpha: 0, beta: 60, Px: 0.3, Py: 0.8, find: 'P' },
      { body: 'solid', p1shape: 'cylinder', p1r: 2, p1h: 6, p2shape: 'cone', p2r: 1, p2h: 4, p2op: 'remove', baseAt: 6, find: 'tilt' }, { body: 'block', w: 0.4, h: 1, mu: 0.3, find: 'tilt', alpha: 25 },
      { body: 'block', w: 0.4, h: 1, mu: 0.5, W: 100, alpha: 0, beta: 0, Px: 0, Py: 0.2, find: 'P' }, { body: 'block', w: 0.4, h: 1, mu: 0.1, W: 10, alpha: 30, beta: 90, Px: 0.2, Py: 1, find: 'P' }, { body: 'block', w: 0.4, h: 1, mu: 0.5, W: 100, alpha: 0, beta: 0, Px: 0, Py: 0.9, P: 30 }],
  };
  for (const [id, list] of Object.entries(CASES)) {
    const K = KITS[id];
    let drawn = 0, threw = [];
    for (const k of list) {
      const s = K.solve(k);
      if (!s.ok) { threw.push(`${JSON.stringify(k)}: ${s.reason}`); continue; }
      for (const [w, h] of [[1100, 640], [420, 700]]) for (const fr of [0, 0.25, 0.5, 0.75, 1]) {
        const canvas = makeCanvas(w, h);
        try { K.render(canvas, null, { traj: s.f, t: s.f.tMax * fr, fired: true, solved: s }); K.hud(s.f, s.f.tMax * fr); drawn++; } catch (e) { threw.push(`${JSON.stringify(k)} at ${fr}: ${e.message}`); }
      }
    }
    ok(threw.length === 0 && drawn > 0, `${id}: ${drawn} frames drawn${threw.length ? `\n         ${threw.join('\n         ')}` : ''}`);
  }
}

group('The independent examiner\'s cases (29 Dec 2026): each was wrong or refused, each worked by hand', () => {
  const strip = (h) => String(h).replace(/<[^>]+>/g, '');
  // up past O by more than l: the string is taut again on the far side. v² = 36.16 − 2g(1.6) at l beyond O, then
  // ½mv² = m g y + λy²⁄2l: 12.5y² + 4.9y − 1.2 = 0, y = 0.1706, so 0.9706 m beyond O
  const e1 = solveElastic({ m: 0.5, lam: 20, l: 0.8, d0: 1.2, u0: 6, dir: 'up', g: 9.8 });
  ok(e1.ok && near(e1.highest, -0.9706, 1e-3), 'elastic: rising more than l past O, the string pulls again (0.971 m beyond O, not 1.045)');
  ok(e1.notes.some((n) => /ceiling/.test(strip(n))), 'elastic, hanging: going past O is said to need nothing at O');
  // a smooth horizontal table: ½mv² = λx²⁄2l, v = √5
  const e2 = solveElastic({ m: 0.5, lam: 10, l: 1, alpha: 0, d0: 1.5, u0: 0, g: 9.8 });
  ok(e2.ok && near(e2.vmax, Math.sqrt(5), 1e-3) && near(e2.highest, -1.5, 1e-3), 'elastic on a smooth table: accepted, fastest at the natural length, √5 m s⁻¹, out to 1.5 m the other side');
  // slightly displaced from the top of a smooth sphere: cos θ = 2⁄3, v² = 2ag⁄3
  const c = solveVcircle({ hold: 'outside', a: 1, th0: 0, from: 'up', u0: 0, g: 9.8, m: 0.2 });
  ok(c.ok && c.notes.some((n) => /cos/.test(strip(n)) && /0\.6667/.test(strip(n))) && c.notes.some((n) => /2\.556/.test(strip(n))), 'smooth sphere, slightly displaced: leaves at cos θ = 2⁄3, at √(2g⁄3)');
  // ω given: the tension first (T = mω²L), then the angle; nothing used before it is found
  const p = solveCircular({ m: 0.5, L: 1.2, omega: 4, g: 9.8 });
  ok(p.ok && near(p.T, 9.6) && /T=9\.6/.test(strip(p.rows[0].r).replace(/\s/g, '')) && /θ=/.test(strip(p.rows[1].r).replace(/\s/g, '')), 'conical pendulum with ω: the first row finds T from ω, the second the angle');
  // the working shows the integral evaluated: H = 12⁄0.4 − 9.8⁄0.4² ln(14.6⁄9.8)
  const r = solveResisted({ setting: 'up', m: 0.5, k1: 0.2, u0: 12, g: 9.8 });
  const H = 12 / 0.4 - (9.8 / 0.16) * Math.log(14.6 / 9.8);
  ok(r.ok && near(r.H, H, 1e-3) && r.rows.some((x) => /ln/.test(strip(x.s)) && /H=/.test(strip(x.r).replace(/\s/g, ''))), 'resisted, going up: H worked out with its logarithm in the working, not just stated');
  // the distance only when the span is asked, with each displacement shown
  const k1 = solveCalculus({ kind: 's', c0: 0, c1: 9, c2: -6, c3: 1, tEnd: 4 }), k2 = solveCalculus({ kind: 's', c0: 0, c1: 9, c2: -6, c3: 1 });
  ok(k1.ok && k1.dist === 12 && k1.rows.some((x) => /s\(1\)=4/.test(strip(x.s).replace(/\s/g, ''))), 'calculus: the distance in the first 4 s, 12 m, with s(1) = 4 and s(3) = 0 shown');
  ok(k2.ok && !k2.rows.some((x) => /distance travelled/.test(strip(x.f))), 'calculus: no distance over a span nobody asked about');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
