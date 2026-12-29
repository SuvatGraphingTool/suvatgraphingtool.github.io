// ladder.js — a rod at rest with forces that are not parallel: a ladder against
// a wall (or on a rail), and a rod hinged to a wall, held by a string or a strut.
//
// THE LADDER. A rod AB, its foot A on rough ground, its top B against a vertical
// wall (smooth, or rough), or resting on a smooth horizontal rail at C. Its weight
// acts at G (the middle, if uniform); a person may stand on it. The forces:
//     at A   R up, friction F along the ground towards the wall
//     at B   S from the wall, horizontal, and (a rough wall) friction F_w up it
//     at C   on a rail, one force N at right angles to the rod
//     resolve horizontally  F = S          (a rail: F = N sin θ)
//     resolve vertically    R + F_w = W + w   (a rail: R + N cos θ = W + w)
//     moments about A       S L sin θ + F_w L cos θ = (W x_G + w x) cos θ   (a rail: N·AC = …)
// On the point of slipping the foot slides away from the wall: F = μR, and on a
// rough wall F_w = μ′S as well (the papers take both limiting together). Each
// question is then one unknown: the least μ, the angle, or how far up the person
// can stand. With a rough wall and the friction not limiting, the forces are not
// fixed by statics alone; it stays exactly when the least μ found with both
// limiting is no more than the ground's μ, which is what the engine says.
// (Edexcel M2 Jan 2009 Q2, Jan 2013 Q3, Jun 2015 Q4; 9MA0/32 Oct 2020 Q4, Jun 2023 Q6.)
//
// THE HINGED ROD. A rod AB, hinged to a wall at A, at an angle φ above the
// horizontal (0: horizontal), held by a light string or strut from a point D of
// the rod to a point C of the wall (or by a force at a given angle to the rod).
// Moments about A give the string's force; then resolving gives the hinge's two
// components, its size and its direction. A string above pulls (tension); a
// strut below pushes (thrust): the sign says which. (Edexcel M2 Jun 2009 Q4,
// Jun 2012 Q3; 9MA0/03 Jun 2018 Q9.)
//
// CONVENTION. A at the origin, the wall on the side of B for a ladder (on the
// side of A for a hinged rod); x towards the wall (ladder) or away from it (rod),
// y up. Metres, newtons, kilograms; angles in degrees.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap, rat } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
const D2R = Math.PI / 180;
/** an answer to 3 s.f., as the mark schemes want it after g = 9.8 */
const d3 = (x) => num(Number(Number(x).toPrecision(3)), 6, { trim: true });
/** an angle to 0.1° */
const d1 = (x) => num(x, 1, { trim: true });
/** a coefficient as the paper writes it: 11/25, 45/104 — a fraction when it is one, else 3 s.f. */
const fr = (x) => { const r = rat(x, 400); return r && r.q > 1 && Math.abs(r.p / r.q - x) < 1e-9 && Math.abs(Number(x.toFixed(3)) - x) > 1e-9 ? `${r.p}/${r.q}` : d(x); };
/** how far up the person climbs each second, on the stage */
export const CLIMB = 0.8;

/**
 * @param k { setup, L, W | m, xG, wp | mp, xp, g,
 *            ladder: theta | alpha | tanT, top ('wall' | 'rail'), AC, hRail, mu, muW, find ('mu' | 'theta' | 'x' | 'check'),
 *            hinge:  phi, c, beta | hC, Tmax, find ('T' | 'x') }
 *   L      the rod's length (m);  W its weight (N) or m its mass (kg);  xG its centre of mass from A (blank: L ⁄ 2)
 *   wp|mp  a person or load on it (N or kg), at xp from A
 *   theta  the ladder's angle with the ground (°), or alpha its angle with the wall, or tanT = tan θ
 *   top    'wall' (B against a vertical wall) or 'rail' (resting on a smooth rail at C, AC along the rod, hRail its height)
 *   mu     the ground's coefficient of friction;  muW the wall's (blank: a smooth wall)
 *   phi    the hinged rod's angle above the horizontal (blank: horizontal);  c where the string is fixed on it, from A (blank: at B)
 *   beta   the string's angle with the rod (°), or hC the wall point's height above A (negative: below it, a strut)
 *   hold   'string' (blank) or 'strut': what holds it from D; β is turned up from the rod for a string, down for a strut
 *   Tmax   the most the string (or strut) can take: how far out the load can go
 */
export function solveLadder(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const g = have(k.g) ? k.g : 9.8;
  if (!(g > 0)) return fail('g is the size of the acceleration due to gravity: a positive number.');
  const setup = k.setup === 'hinge' ? 'hinge' : 'ladder';
  if (!have(k.L)) return fail('Still needed: the rod’s length.');
  if (!(k.L > 0)) return fail('A length is more than 0.');
  const L = k.L;
  if (have(k.W) && have(k.m)) return fail('Give its weight or its mass, not both.');
  if ((have(k.m) && k.m < 0) || (have(k.W) && k.W < 0) || (have(k.mp) && k.mp < 0) || (have(k.wp) && k.wp < 0)) return fail('A mass or a weight is 0 or more.');
  const W = have(k.W) ? k.W : have(k.m) ? snap(k.m * g) : null;
  if (W == null) return fail('Still needed: the rod’s weight or mass.');
  const xG = have(k.xG) ? k.xG : L / 2;
  if (!(xG >= 0 && xG <= L)) return fail('Its centre of mass is on the rod: between 0 and its length from A.');
  if (have(k.wp) && have(k.mp)) return fail('Give the load’s weight or its mass, not both.');
  const wp = have(k.wp) ? k.wp : have(k.mp) ? snap(k.mp * g) : 0;
  if (!(W + wp > 0)) return fail('There is no weight on it at all: nothing to hold up. Give the rod’s weight, or a load.');
  // the weight as the paper names it: 25g, g (a mass of 1: the paper's m, set to 1), or 120
  const named = (wN, mK) => (have(mK) ? (Math.abs(mK - 1) < 1e-12 ? 'g' : `${d(mK)}g`) : d(wN));
  const inG = have(k.m) || have(k.mp);
  /** a force as a multiple of g, as the paper writes it when the masses are letters or numbers: 100g, 9/25 g */
  const asG = (v) => { if (!inG) return ''; const q = v / g, r = rat(q, 200); return q > 1e-12 && r && Math.abs(r.p / r.q - q) < 1e-9 ? (r.q === 1 ? ` = ${r.p === 1 ? "" : r.p}g` : ` = ${r.p}/${r.q} g`) : ''; };
  return setup === 'ladder' ? ladder() : hinge();

  // ── a ladder against a wall, or on a rail
  function ladder() {
    const angles = ['tanT', 'theta', 'alpha'].filter((q) => have(k[q]));
    if (angles.length > 1) return fail('Give the ladder’s angle one way: with the ground, with the wall, or tan θ — not two.');
    let th = null;
    if (have(k.tanT)) { if (!(k.tanT > 0)) return fail('tan θ is more than 0.'); th = Math.atan(k.tanT); }
    else if (have(k.theta)) th = k.theta * D2R;
    else if (have(k.alpha)) th = (90 - k.alpha) * D2R;
    const top = k.top === 'rail' ? 'rail' : 'wall';
    const AC = top === 'rail' ? (have(k.AC) ? k.AC : null) : L;
    if (top === 'rail') {
      if (!(AC > 0 && AC <= L + 1e-9)) return fail('Say where the rail touches the ladder: AC, between 0 and its length.');
      if (have(k.hRail) && th != null) return fail('On a rail, give the angle or the rail’s height, not both: the one follows from the other.');
      if (have(k.muW)) return fail('A smooth rail has no friction: leave the wall’s coefficient blank.');
      if (th == null && have(k.hRail)) { if (!(k.hRail > 0 && k.hRail < AC)) return fail('The rail is below the point C of the ladder that rests on it: its height is less than AC.'); th = Math.asin(k.hRail / AC); }
    }
    const find = ['mu', 'theta', 'x', 'check'].includes(k.find) ? k.find : th == null ? 'theta' : have(k.mu) && wp > 0 && !have(k.xp) ? 'x' : have(k.mu) ? 'check' : 'mu';
    if (find !== 'theta' && th == null) return fail('Still needed: the ladder’s angle with the ground (or with the wall, or tan θ).');
    if (th != null && !(th > 0 && th < Math.PI / 2)) return fail('The ladder’s angle with the ground is between 0° and 90°.');
    if (find === 'theta' && top === 'rail') return fail('On a rail, give the angle or the rail’s height: the angle then follows.');
    const mu = have(k.mu) ? k.mu : null, muW = top === 'wall' && have(k.muW) ? k.muW : 0;
    if ((mu != null && mu < 0) || muW < 0) return fail('A coefficient of friction is 0 or more.');
    if ((find === 'theta' || find === 'x') && mu == null) return fail('Still needed: the coefficient of friction at the ground.');
    if (find === 'theta' && mu === 0) return fail('On smooth ground no angle holds it: nothing balances the wall’s push.');
    if (find === 'x' && !(wp > 0)) return fail('Still needed: the weight of the person whose place is to be found.');
    if (wp > 0 && find !== 'x' && !have(k.xp)) return fail('Still needed: how far up the ladder the person stands, from A.');
    if (have(k.xp) && !(k.xp >= 0 && k.xp <= L)) return fail('The person stands on the ladder: between 0 and its length from A.');
    const Wt = snap(W + wp), wName = named(W, k.m), pName = wp > 0 ? named(wp, k.mp) : null;
    const rows = [], notes = [];
    const xpGiven = have(k.xp) ? k.xp : null;
    const momW = (xp) => snap(W * xG + wp * (xp ?? 0));              // Σ w x, the weights' moments about A per cos θ
    const momSrc = (xpS, cs = ' cos theta') => `${wName} * ${d(xG)}${cs}${pName ? ` + ${pName} * ${xpS}${cs}` : ''}`;
    const vert = muW > 0 ? `R + F_w = W${pName ? ' + w' : ''}` : `R = W${pName ? ' + w' : ''}`;
    let R, F, S, Fw, N = null, theta = th, x = xpGiven, muNeed = null;
    const sin = () => Math.sin(theta), cos = () => Math.cos(theta), tanS = () => (have(k.tanT) ? fr(k.tanT) : d(Math.tan(theta)));
    /** where the person is when it is on the point of slipping, with the ground's μ: one linear equation in x */
    const limitX = (m) => {
      if (!(wp > 0) || m == null) return null;
      if (top === 'rail') { const n = (m * Wt) / (sin() + m * cos()); return (n * AC / cos() - W * xG) / wp; }
      const s0 = (m * Wt) / (1 + m * muW); return (s0 * L * (Math.tan(theta) + muW) - W * xG) / wp;
    };

    if (top === 'rail' && find === 'x') {
      // limiting with x unknown: resolving gives N from μ, then moments about A give x
      N = snap((mu * Wt) / (sin() + mu * cos())); F = snap(N * sin()); R = snap(Wt - N * cos()); S = 0; Fw = 0;
      rows.push({ f: M`"resolving horizontally:" F = N sin theta`, s: '', r: '' });
      rows.push({ f: M`"resolving vertically:" R + N cos theta = W + w`, s: M`R = ${d(Wt)} - N * ${d(cos())}`, r: '' });
      rows.push({ f: M`"limiting:" F = mu R`, s: M`N * ${d(sin())} = ${fr(mu)}(${d(Wt)} - N * ${d(cos())})`, r: M`N = ${d(N)} [N]` });
      x = snap((N * AC / cos() - W * xG) / wp);
      rows.push({ f: M`"moments about A:" N * AC = (W x_G + w x) cos theta`, s: M`${d(N)} * ${d(AC)} = (${wName} * ${d(xG)} + ${pName} x) * ${d(cos())}`, r: M`x = ${d3(x)} [m]` });
      if (x < 0) return fail('Even with nobody on it, the ladder would slip at that angle: the ground is not rough enough.');
      muNeed = mu;
    } else if (top === 'rail') {
      // N at right angles to the rod at C: moments about A give N at once
      N = snap(momW(x) * cos() / AC);
      F = snap(N * sin()); R = snap(Wt - N * cos()); S = 0; Fw = 0;
      rows.push({ f: M`"moments about A:" N * AC = (W x_G${pName ? ' + w x' : ''}) cos theta`, s: M`N * ${d(AC)} = (${momSrc(d(x ?? 0), '')}) * ${d(cos())}`, r: M`N = ${d3(N)} [N]${asG(N)}` });
      rows.push({ f: M`"resolving horizontally:" F = N sin theta`, s: M`F = ${d(N)} * ${d(sin())}`, r: M`F = ${d3(F)} [N]${asG(F)}` });
      rows.push({ f: M`"resolving vertically:" R + N cos theta = W${pName ? ' + w' : ''}`, s: M`R = ${d(Wt)} - ${d(N)} * ${d(cos())}`, r: M`R = ${d3(R)} [N]${asG(R)}` });
      muNeed = R > 1e-12 ? snap(F / R) : null;
      rows.push({ f: M`${find === 'check' ? '"the least it needs:"' : '"limiting:"'} F = mu R`, s: M`mu = ${d(F)}/${d(R)}`, r: M`mu = ${fr(muNeed)}` });
    } else if (find === 'mu' || find === 'check') {
      // the angle and every weight known: S from moments (with F_w = μ′S if the wall is rough), then F, R, and the least μ
      const k2 = snap(Math.tan(theta) + muW);
      S = snap(momW(x) / (L * k2));
      Fw = snap(muW * S); F = S; R = snap(Wt - Fw);
      if (muW > 0) {
        rows.push({ f: M`"limiting at the wall:" F_w = mu_w S`, s: M`F_w = ${fr(muW)} S`, r: '' });
        rows.push({ f: M`"moments about A:" S L sin theta + F_w L cos theta = (W x_G${pName ? ' + w x' : ''}) cos theta`, s: M`S * ${d(L)} sin theta + ${fr(muW)} S * ${d(L)} cos theta = ${momSrc(d(x ?? 0))}`, r: '' });
        rows.push({ f: M`"divide by" cos theta`, s: M`S(${d(L)} * ${tanS()} + ${fr(muW)} * ${d(L)}) = ${momSrc(d(x ?? 0), '')}`, r: M`S = ${d3(S)} [N]${asG(S)}` });
        rows.push({ f: M`"resolving vertically:" ${vert}`, s: M`R = ${d(Wt)} - ${d(Fw)}`, r: M`R = ${d3(R)} [N]${asG(R)}` });
      } else {
        rows.push({ f: M`"resolving vertically:" ${vert}`, s: M`R = ${pName ? `${wName} + ${pName}` : wName}`, r: M`R = ${d3(R)} [N]${asG(R)}` });
        rows.push({ f: M`"moments about A:" S L sin theta = (W x_G${pName ? ' + w x' : ''}) cos theta`, s: M`S * ${d(L)} sin theta = ${momSrc(d(x ?? 0))}`, r: '' });
        rows.push({ f: M`"divide by" cos theta`, s: M`S * ${d(L)} * ${tanS()} = ${momSrc(d(x ?? 0), '')}`, r: M`S = ${d3(S)} [N]${asG(S)}` });
      }
      rows.push({ f: M`"resolving horizontally:" F = S`, s: '', r: M`F = ${d3(F)} [N]${asG(F)}` });
      muNeed = R > 1e-12 ? snap(F / R) : null;
      rows.push({ f: M`${find === 'mu' ? '"on the point of slipping:"' : '"the least it needs:"'} F = mu R`, s: M`mu = ${d(F)}/${d(R)}`, r: M`mu = ${fr(muNeed)}` });
    } else {
      // μ known, both frictions limiting: R from resolving, S = μR, then moments give θ or x
      R = snap(Wt / (1 + mu * muW)); F = snap(mu * R); S = F; Fw = snap(muW * S);
      rows.push({ f: M`"resolving vertically:" ${vert}`, s: muW > 0 ? M`R + ${fr(muW)} * ${fr(mu)} R = ${pName ? `${wName} + ${pName}` : wName}` : M`R = ${pName ? `${wName} + ${pName}` : wName}`, r: M`R = ${d3(R)} [N]${asG(R)}` });
      rows.push({ f: M`"limiting:" F = mu R`, s: M`F = ${fr(mu)} * ${d(R)}`, r: M`F = ${d3(F)} [N]${asG(F)}` });
      rows.push({ f: M`"resolving horizontally:" S = F`, s: '', r: M`S = ${d3(S)} [N]` });
      if (muW > 0) rows.push({ f: M`"limiting at the wall:" F_w = mu_w S`, s: M`F_w = ${fr(muW)} * ${d(S)}`, r: M`F_w = ${d3(Fw)} [N]` });
      const lhs = `${d(S)} * ${d(L)} sin theta${muW > 0 ? ` + ${d(Fw)} * ${d(L)} cos theta` : ''}`;
      if (find === 'theta') {
        const t = snap(momW(x) / (S * L) - muW);
        if (!(t > 0)) return fail('With that much friction it never slips, at any angle.');
        theta = Math.atan(t);
        rows.push({ f: M`"moments about A:" S L sin theta${muW > 0 ? ' + F_w L cos theta' : ''} = (W x_G${pName ? ' + w x' : ''}) cos theta`, s: M`${lhs} = ${momSrc(d(x ?? 0))}`, r: '' });
        rows.push({ f: M`"divide by" cos theta`, s: M`tan theta = (${momSrc(d(x ?? 0), '')}${muW > 0 ? ` - ${d(Fw)} * ${d(L)}` : ''})/(${d(S)} * ${d(L)})`, r: M`tan theta = ${d(t)}, theta = ${d1(theta / D2R)}°` });
      } else {
        const Mneed = snap(S * L * (Math.tan(theta) + muW));
        x = snap((Mneed - W * xG) / wp);
        rows.push({ f: M`"moments about A:" S L sin theta${muW > 0 ? ' + F_w L cos theta' : ''} = (W x_G + w x) cos theta`, s: M`${lhs} = ${momSrc('x')}`, r: '' });
        rows.push({ f: M`"divide by" cos theta`, s: M`${d(S)} * ${d(L)} * ${tanS()}${muW > 0 ? ` + ${d(Fw)} * ${d(L)}` : ''} = ${wName} * ${d(xG)} + ${pName} x`, r: M`x = ${d3(x)} [m]` });
        if (x < 0) return fail('Even with nobody on it, the ladder would slip at that angle: the ground is not rough enough.');
      }
    }
    if (N == null && !(S >= -1e-12)) return fail('The wall would have to pull the ladder: it cannot rest like that.');
    if (!(R > 1e-12)) return fail('The ground would have to pull the ladder down: it cannot rest like that.');

    // what it says
    const thDeg = snap(theta / D2R);
    const climbsAll = find === 'x' && x >= L - 1e-9;
    // past the top: the person stands at the top, and the forces are the ones there (not the limit, which never comes)
    if (climbsAll) {
      const Mt = W * xG + wp * L;
      if (top === 'rail') { N = snap(Mt * cos() / AC); F = snap(N * sin()); R = snap(Wt - N * cos()); }
      else { S = snap(Mt / (L * (Math.tan(theta) + muW))); Fw = snap(muW * S); F = S; R = snap(Wt - Fw); }
      rows.push({ f: M`x > ${d(L)}`, s: '', r: 'past the top: it never slips' });
    }
    const RA = snap(Math.hypot(R, F)), RAang = snap(Math.atan2(R, F) / D2R);
    rows.push({ f: M`"the ground's whole force at A:" sqrt(R^2 + F^2)`, s: M`sqrt(${d(R)}^2 + ${d(F)}^2)`, r: M`${d3(RA)} [N], ${d1(RAang)}° "to the ground"` });
    let stays = null;
    const rough = muW > 0 ? ', with the wall’s friction at its limit (the least the ground then needs)' : '';
    if ((find === 'mu' || find === 'check' || top === 'rail') && find !== 'x') {
      if (mu != null) stays = muNeed != null && mu >= muNeed - 1e-9;
      notes.push(`Friction at the ground must be ${M`F = ${d3(F)} [N]`} towards the wall, with ${M`R = ${d3(R)} [N]`}${rough}: it needs ${M`mu >= ${fr(muNeed)}`}${mu != null ? (stays ? `, and ${M`mu = ${fr(mu)}`} is enough — it stays${Math.abs(mu - muNeed) < 1e-9 ? ', on the point of slipping' : ''}.` : `, and ${M`mu = ${fr(mu)}`} is not: it slips.`) : '. On the point of slipping, that is μ.'}`);
    }
    // a ladder that slips: where, as the person climbs (or at once, with nobody on it)
    let xSlip = null;
    if (stays === false) {
      xSlip = wp > 0 ? limitX(mu) : null;
      if (xSlip != null && xSlip > 1e-9 && xSlip < (x ?? 0)) { xSlip = snap(xSlip); notes.push(`It slips before the person gets there: on the point of slipping when they are ${M`x = ${d3(xSlip)} [m]`} up.`); }
      else { xSlip = 0; notes.push(wp > 0 ? 'It cannot stand even before anyone climbs: it slips at once.' : 'It cannot stand at that angle: it slips at once.'); }
    }
    if (find === 'theta') notes.push(`It is on the point of slipping at ${M`theta = ${d1(thDeg)}°`} to the ground: any less steep and it slips.`);
    if (find === 'x') notes.push(climbsAll ? `It never slips: the person can climb right to the top (${M`x = ${d(L)} [m]`}).` : `The person can climb ${M`x = ${d3(x)} [m]`} up the ladder; any further and it slips.`);
    if (muW > 0 && find !== 'check' && find !== 'mu') notes.push(`The wall is rough too: on the point of slipping its friction is ${M`mu_w S = ${d3(Fw)} [N]`} up the wall, and the ground carries the rest of the weight.`);

    // the stage: the person climbs from the foot to where they stand (or to where it slips)
    const xEnd = xSlip != null ? xSlip : find === 'x' ? Math.min(x, L) : (x ?? 0);
    const t1 = xSlip === 0 ? 0.5 : wp > 0 ? Math.max(1.2, xEnd / CLIMB) : 1.2;
    const slips = (find === 'x' && !climbsAll) || find === 'theta' || (find === 'mu' && mu == null) || (stays === false) || (stays === true && Math.abs(mu - muNeed) < 1e-9) || (top === 'rail' && find === 'x' && !climbsAll);
    const tMax = snap(t1 + (slips ? 1.4 : 0.6));
    const xAt = (t) => (wp > 0 ? Math.min(xEnd, CLIMB * Math.max(0, t)) * (xEnd > 0 ? 1 : 0) : 0);
    // the forces with the person at xAt(t), the angle fixed (statics at every instant), the wall's friction in proportion;
    // friction never more than μR: a ladder that cannot stand has only that
    const forcesAt = (t) => {
      const xp = xAt(t), Mw = W * xG + wp * xp;
      let o;
      if (top === 'rail') { const n = Mw * cos() / AC; o = { R: Wt - n * cos(), F: n * sin(), S: 0, Fw: 0, N: n }; }
      else { const s = Mw / (L * (Math.tan(theta) + muW)), fw = muW * s; o = { R: Wt - fw, F: s, S: s, Fw: fw, N: null }; }
      if (mu != null && o.F > mu * o.R) { o.F = mu * o.R; o.limited = true; }
      return o;
    };
    const f = {
      kind: 'ladder', setup: 'ladder', top, L, AC, xG, W, wp, theta, thDeg, mu, muW, muNeed, x: xEnd, xFound: find === 'x' ? x : null, xSlip, find, slips, stays,
      t1, tMax, tFlight: tMax, tMid: snap(t1 / 2), tLimit: t1, g, forcesAt, xAt,
      pos: (t) => xAt(t), vel: (t) => (wp > 0 && t < xEnd / CLIMB ? CLIMB : 0), acc: () => 0, params: { u: 0, theta: 0, h: 0, g },
    };
    const derived = [M`R = ${d3(R)} [N]`, M`F = ${d3(F)} [N]`, top === 'rail' ? M`N = ${d3(N)} [N]` : M`S = ${d3(S)} [N]`];
    if (muNeed != null && find !== 'x') derived.push(M`mu = ${fr(muNeed)}`);
    if (find === 'theta') derived.push(M`theta = ${d1(thDeg)}°`);
    if (find === 'x') derived.push(climbsAll ? M`x = ${d(L)} [m] "(the top)"` : M`x = ${d3(x)} [m]`);
    return { ok: true, mode: 'ladder', setup: 'ladder', find, R, F, S, Fw, N, mu: muNeed, muNeed, theta: thDeg, x: climbsAll ? L : x, xLimit: x, xSlip, RA, RAang, stays, rows, notes, derived, f };
  }

  // ── a rod hinged to a wall, held by a string or a strut (or a force at an angle to it)
  function hinge() {
    const phi = (have(k.phi) ? k.phi : 0) * D2R;
    if (!(Math.abs(phi) < Math.PI / 2)) return fail('The rod’s angle to the horizontal is less than 90°.');
    const c = have(k.c) ? k.c : L;
    if (!(c > 0 && c <= L + 1e-9)) return fail('The string is fixed to the rod between A and B: its distance from A is more than 0 and at most the length.');
    const strut = k.hold === 'strut';
    const tie = strut ? 'strut' : 'string';
    const u = { x: Math.cos(phi), y: Math.sin(phi) }, D = { x: c * u.x, y: c * u.y };
    let dir, beta;
    const angRows = [];
    if (have(k.beta) && have(k.hC)) return fail(`Give the ${tie}’s angle with the rod or its wall point, not both.`);
    if (have(k.beta)) {
      if (!(k.beta > 0 && k.beta < 180)) return fail(`The ${tie}’s angle with the rod is between 0° and 180°.`);
      beta = k.beta * D2R;
      // from D back towards the wall: a string turned up through β from the rod, a strut turned down
      const back = strut ? Math.PI + phi + beta : Math.PI + phi - beta; dir = { x: Math.cos(back), y: Math.sin(back) };
      if (!(dir.x < -1e-6)) return fail(`The ${tie} runs back to the wall: at that angle it leads away from it. Its angle with the rod is less than ${d(90 + (strut ? -1 : 1) * phi / D2R)}°.`);
      const psi = Math.atan2(Math.abs(dir.y), Math.abs(dir.x)) / D2R;
      if (Math.abs(phi) <= 1e-9) angRows.push({ f: M`"its angle with the horizontal:" gamma = beta`, s: '', r: M`gamma = ${d1(psi)}°` });
      else angRows.push({ f: M`"its angle with the horizontal:" gamma = ${strut ? 'beta + phi' : 'beta - phi'}`, s: M`gamma = ${d(k.beta)}° ${strut ? '+' : '-'} ${d(phi / D2R)}°`, r: M`gamma = ${d1(psi)}°` });
    } else if (have(k.hC)) {
      const v = { x: -D.x, y: k.hC - D.y }, n = Math.hypot(v.x, v.y);
      if (n < 1e-12) return fail('The wall point is on the rod itself.');
      dir = { x: v.x / n, y: v.y / n };
      beta = Math.acos(Math.max(-1, Math.min(1, -(dir.x * u.x + dir.y * u.y))));
      const psi = Math.atan2(Math.abs(dir.y), Math.abs(dir.x)) / D2R;
      angRows.push({ f: M`"its angle with the horizontal, from C to D:" tan gamma = "rise"/"across"`, s: M`tan gamma = ${d(Math.abs(k.hC - D.y))}/${d(D.x)}`, r: M`gamma = ${d1(psi)}°` });
      angRows.push({ f: M`"its angle with the rod:" beta`, s: Math.abs(phi) > 1e-9 ? M`beta = ${d1(psi)}° ${(dir.y > 0) === (phi > 0) ? '-' : '+'} ${d1(Math.abs(phi) / D2R)}°` : M`beta = gamma`, r: M`beta = ${d1(beta / D2R)}°` });
    } else return fail(`Still needed: the ${tie}’s angle with the rod, or how high its wall point is above A (negative below: a strut).`);
    if (have(k.Tmax) && have(k.xp)) return fail('Give where the load is, or the most the string can take to find where it can go — not both.');
    if (wp > 0 && !have(k.xp) && !have(k.Tmax)) return fail('Still needed: where the load is on the rod, from A.');
    if (have(k.xp) && !(k.xp >= 0 && k.xp <= L)) return fail('The load is on the rod: between 0 and its length from A.');
    const Wt = snap(W + wp), wName = named(W, k.m), pName = wp > 0 ? named(wp, k.mp) : null;
    const arm = snap(D.x * dir.y - D.y * dir.x);             // the string's moment about A per newton: c sin β
    if (Math.abs(arm) < 1e-9) return fail(`The ${tie} runs through the hinge: it has no moment about A and cannot hold the rod.`);
    const rows = [...angRows], notes = [];
    const sb = Math.sin(beta), cphi = Math.cos(phi);
    let xp = have(k.xp) ? k.xp : 0, xmax = null;
    // the force the tie must give, from moments: a string pulls (T > 0), a strut pushes (T < 0)
    const sym0 = strut ? 'P' : 'T';
    if (have(k.Tmax)) {
      if (!(k.Tmax > 0)) return fail(`The greatest force the ${tie} can take is more than 0.`);
      if (!(wp > 0)) return fail('Still needed: the load whose furthest place is to be found.');
      xmax = snap((k.Tmax * Math.abs(arm) - W * xG * cphi) / (wp * cphi));
      rows.push({ f: M`"moments about A, at its limit:" ${sym0}_max * ${d(c)} sin beta = (W x_G + w x) cos phi`, s: M`${d(k.Tmax)} * ${d(c)} * ${d(sb)} = (${wName} * ${d(xG)} + ${pName} x) * ${d(cphi)}`, r: M`x = ${d3(xmax)} [m]` });
      if (xmax < 0) return fail(`The ${tie} gives way under the rod’s own weight, before any load is on it.`);
      xp = Math.min(L, xmax);
    }
    const Mw = snap(W * xG + wp * xp);
    const T = snap((Mw * cphi) / arm);                       // positive: a pull towards the wall point; negative: a push
    const thrust = T < 0;
    if (strut && !thrust) return fail('Placed like that, a strut would have to pull the rod: it is a string’s place.');
    if (!strut && thrust && have(k.beta)) return fail('Placed like that, a string would have to push the rod: it is a strut’s place.');
    const Fx = snap(T * dir.x), Fy = snap(T * dir.y);
    const X = snap(-Fx), Y = snap(Wt - Fy);                  // the hinge's components: X away from the wall, Y up
    const Rh = snap(Math.hypot(X, Y)), ang = snap(Math.atan2(Math.abs(Y), Math.abs(X)) / D2R);
    const sym = thrust ? 'P' : 'T', word = thrust ? 'thrust' : 'tension', what = thrust ? 'strut' : 'string';
    const psi = snap(Math.atan2(Math.abs(dir.y), Math.abs(dir.x)) / D2R);   // the string's angle with the horizontal
    rows.push({ f: M`"moments about A:" ${sym} * ${d(c)} sin beta = (W x_G${pName ? ' + w x' : ''}) cos phi`, s: M`${sym} * ${d(c)} * ${d(sb)} = (${wName} * ${d(xG)}${pName ? ` + ${pName} * ${d(xp)}` : ''}) * ${d(cphi)}`, r: M`${sym} = ${d3(Math.abs(T))} [N]${asG(Math.abs(T))}` });
    rows.push({ f: M`"resolving horizontally:" X = ${sym} cos gamma`, s: M`X = ${d(Math.abs(T))} cos ${d1(psi)}°`, r: M`X = ${d3(Math.abs(X))} [N]` });
    rows.push({ f: M`"resolving vertically:" Y ${Fy >= 0 ? '+' : '-'} ${sym} sin gamma = W${pName ? ' + w' : ''}`, s: M`Y = ${d(Wt)} ${Fy >= 0 ? '-' : '+'} ${d(Math.abs(T))} sin ${d1(psi)}° = ${d(Wt)} ${Fy >= 0 ? '-' : '+'} ${d(Math.abs(Fy))}`, r: M`Y = ${d3(Y)} [N]` });
    rows.push({ f: M`"the hinge's force:" sqrt(X^2 + Y^2)`, s: M`sqrt(${d(Math.abs(X))}^2 + ${d(Math.abs(Y))}^2)`, r: M`${d3(Rh)} [N]` });
    rows.push({ f: M`tan alpha = abs(Y)/abs(X)`, s: M`tan alpha = ${d(Math.abs(Y))}/${d(Math.abs(X))}`, r: M`alpha = ${d1(ang)}° "${Y >= 0 ? 'above' : 'below'} the horizontal"` });
    notes.push(`Moments about the hinge give the ${word} in the ${what}: ${M`${sym} = ${d3(Math.abs(T))} [N]`}.`);
    notes.push(`The hinge pushes ${X >= 0 ? 'out from the wall' : 'in towards the wall'} with ${M`${d3(Math.abs(X))} [N]`} and ${Y >= 0 ? 'up' : 'down'} with ${M`${d3(Math.abs(Y))} [N]`}: a force of ${M`${d3(Rh)} [N]`} at ${M`${d1(ang)}°`} ${Y >= 0 ? 'above' : 'below'} the horizontal.`);
    if (xmax != null) notes.push(xmax >= L ? `The ${what} never gives way: the load can go right to the end, where the ${word} is ${M`${d3(Math.abs(T))} [N]`}.` : `The load can go out to ${M`x = ${d3(xmax)} [m]`} from A before the ${what} gives way.`);

    const t1 = wp > 0 ? Math.max(1.2, xp / CLIMB) : 1.2, tMax = snap(t1 + 0.6);
    const xAt = (t) => (wp > 0 ? Math.min(xp, CLIMB * Math.max(0, t)) : 0);
    const forcesAt = (t) => {
      const Mt = W * xG + wp * xAt(t), Tt = (Mt * cphi) / arm;
      return { T: Tt, X: -Tt * dir.x, Y: Wt - Tt * dir.y };
    };
    const f = {
      kind: 'ladder', setup: 'hinge', L, xG, W, wp, phi: snap(phi / D2R), c, dir, beta: snap(beta / D2R), hC: have(k.hC) ? k.hC : null, thrust, what, x: xp, xmax,
      t1, tMax, tFlight: tMax, tMid: snap(t1 / 2), tLimit: t1, g, forcesAt, xAt,
      pos: (t) => xAt(t), vel: (t) => (wp > 0 && t < xp / CLIMB ? CLIMB : 0), acc: () => 0, params: { u: 0, theta: 0, h: 0, g },
    };
    const derived = [M`${sym} = ${d3(Math.abs(T))} [N]`, M`X = ${d3(Math.abs(X))} [N]`, M`Y = ${d3(Y)} [N]`, M`${d3(Rh)} [N]`];
    return { ok: true, mode: 'ladder', setup: 'hinge', T: Math.abs(T), thrust, what, X: Math.abs(X), Xsigned: X, Y, Yabs: Math.abs(Y), Rh, angle: ang, xmax, rows, notes, derived, f };
  }
}

/** The working: resolve twice, take moments, and (for a ladder on the point of slipping) F = μR. */
export function ladderWorking(s) {
  if (!s?.ok) return [];
  return [{ title: s.setup === 'hinge' ? 'Moments about the hinge, then resolve' : 'Resolve, take moments, and limiting friction', rows: s.rows,
    note: s.setup === 'hinge'
      ? 'Taking moments about the hinge leaves out its force, whatever it is: the string’s force is all that turns the rod against the weights. Resolving horizontally and vertically then gives the hinge’s two components.'
      : 'Take moments about the foot A: neither R nor F has a moment there. On the point of slipping the foot moves away from the wall, so friction at the ground acts towards the wall and is μR.' }];
}
