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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
