// com.js — the centre of mass of a body made of standard pieces on one axis:
// solid hemispheres, cones and cylinders, semicircular and rectangular laminae,
// particles — each added or cut away, each on one side of O (its flat face, or
// its base, at O). Σ m x ⁄ Σ m, with a piece cut away counted negative; pieces
// of one material weigh in proportion to their volume (or area). With the
// combined centre given, the weight of one piece is found instead.
// (CAIE 9709/51 Jun 2017 Q3.)
//
// Centres of mass: Phase 3 of the mechanics build plan.
//
// CONVENTION. Along the axis through O, the up side positive. Each piece sits on
// O on its own side. A piece's own centre: hemisphere 3r ⁄ 8, cone h ⁄ 4 from its
// base, cylinder h ⁄ 2, semicircular lamina 4r ⁄ 3π, rectangle h ⁄ 2, a particle at h.
//
// THE ENGINE CALCULATES (CLAUDE.md rule 4).

import { snap } from './numeric.js';
import { M, num } from '../notation.js';

const have = (x) => typeof x === 'number' && isFinite(x);
const d = (x) => num(x, x !== 0 && Math.abs(x) < 1 ? 4 : 3, { trim: true });
export const SHAPES = {
  hemisphere: { name: 'solid hemisphere', size: (r) => (2 / 3) * Math.PI * r ** 3, at: (r) => (3 * r) / 8, src: 'V = 2/3 pi r^3, x = 3/8 r', solid: true },
  cone: { name: 'solid cone', size: (r, h) => (1 / 3) * Math.PI * r * r * h, at: (r, h) => h / 4, src: 'V = 1/3 pi r^2 h, x = 1/4 h', solid: true, needH: true },
  cylinder: { name: 'solid cylinder', size: (r, h) => Math.PI * r * r * h, at: (r, h) => h / 2, src: 'V = pi r^2 h, x = 1/2 h', solid: true, needH: true },
  semicircle: { name: 'semicircular lamina', size: (r) => (Math.PI * r * r) / 2, at: (r) => (4 * r) / (3 * Math.PI), src: 'A = 1/2 pi r^2, x = (4r)/(3 pi)' },
  rectangle: { name: 'rectangular lamina', size: (r, h) => 2 * r * h, at: (r, h) => h / 2, src: 'A = 2r h, x = 1/2 h', needH: true },
  particle: { name: 'particle', size: () => 0, at: (r, h) => h, src: 'x = h', needH: true },
};

/**
 * @param k { p1shape, p1r, p1h, p1side, p1op, p1W, … p3…, Wuni, find, X, g }
 *   for each piece pN: shape (see SHAPES), r, h, side 'up' or 'down', op 'add' or 'remove', rho its density relative to the rest
 *   (blank: 1), W its own weight (N) if it is
 *   not of the one material — a piece of the one material has its weight in proportion to its size;
 *   Wuni the weight of the one-material part as it stands (after anything is cut away);
 *   find 'X' (the centre) or 'W' (the weight of the piece whose W box says -1, given X, the centre of the whole)
 */
export function solveCom(k = {}) {
  const fail = (reason) => ({ ok: false, reason, derived: [], notes: [] });
  const pieces = [];
  for (const n of [1, 2, 3]) {
    const shape = k[`p${n}shape`]; if (!shape) continue;
    const S = SHAPES[shape]; if (!S) return fail(`There is no shape called “${shape}”.`);
    const r = k[`p${n}r`], h = k[`p${n}h`];
    if (shape !== 'particle' && !(have(r) && r > 0)) return fail(`Piece ${n}: give its radius (or half-width).`);
    if (S.needH && !(have(h) && (h > 0 || shape === 'particle'))) return fail(`Piece ${n}: give its height${shape === 'particle' ? ' above O' : ''}.`);
    const side = k[`p${n}side`] === 'down' ? -1 : 1, op = k[`p${n}op`] === 'remove' ? -1 : 1;
    const W = k[`p${n}W`], rho = have(k[`p${n}rho`]) ? k[`p${n}rho`] : 1;   // rho: its density relative to the rest (twice as dense: 2)
    if (!(rho > 0)) return fail(`Piece ${n}: a relative density is more than 0.`);
    pieces.push({ n, shape, S, r: r ?? 0, h: h ?? 0, side, op, rho, own: have(W) && W >= 0 ? W : null, unknown: have(W) && W < 0, size: rho * S.size(r ?? 0, h ?? 0), x: snap(side * S.at(r ?? 0, h ?? 0)) });
  }
  if (!pieces.length) return fail('Still needed: the pieces it is made of.');
  if (pieces.some((p) => p.shape === 'particle' && p.own == null && !p.unknown)) return fail('A particle needs its own weight.');
  const find = k.find === 'W' ? 'W' : 'X';
  const unknowns = pieces.filter((p) => p.unknown);
  if (find === 'W' && (unknowns.length !== 1 || !have(k.X))) return fail('To find a piece’s weight, mark that one piece (its weight box −1) and give the centre of mass of the whole.');
  if (find === 'X' && unknowns.length) return fail('Every piece needs a weight (or to be of the one material) to find the centre.');
  // the one material: weights in proportion to size, scaled to Wuni when it is given (else to "size units")
  const uni = pieces.filter((p) => p.own == null && !p.unknown), net = uni.reduce((s, p) => s + p.op * p.size, 0);
  if (uni.some((p) => p.S.solid) && uni.some((p) => !p.S.solid)) return fail('Solids and laminae of one material cannot be weighed against each other: give each lamina its own weight.');
  if (uni.length && !have(k.Wuni) && pieces.some((p) => p.own != null || p.unknown)) return fail('Some pieces have their own weights in newtons: give the weight of the one-material part too, so they can be added.');
  for (const c of pieces.filter((p) => p.op < 0 && p.shape !== 'particle')) if (!pieces.some((p) => p.op > 0 && p.side === c.side && p.shape !== 'particle' && p.r >= c.r - 1e-12 && (p.S.solid === c.S.solid))) return fail(`Piece ${c.n} is cut away from nothing as big as it on its side of O.`);
  if (uni.length && !(net > 0)) return fail('More is cut away than is there.');
  const scale = uni.length ? (have(k.Wuni) ? k.Wuni / net : 1 / net) : 0;   // weight per unit size
  for (const p of uni) p.W = snap(p.op * p.size * scale);
  for (const p of pieces) if (p.own != null) p.W = p.op * p.own;
  const rows = [];
  for (const p of pieces) rows.push({ f: M`${p.S.src}`, s: M`x = ${d(p.x)} [m]`, r: p.unknown ? M`"its weight" W` : M`${p.op < 0 ? '"cut away:" ' : ''}${d(Math.abs(p.W))}${have(k.Wuni) || p.own != null ? ' [N]' : ' "(in proportion)"'}` });
  let X, Wfound = null;
  const known = pieces.filter((p) => !p.unknown), sumW = known.reduce((s, p) => s + p.W, 0), sumWx = known.reduce((s, p) => s + p.W * p.x, 0);
  if (find === 'X') {
    if (!(sumW > 1e-12)) return fail('Nothing is left: the pieces weigh nothing, or less, in all.');
    X = snap(sumWx / sumW);
    const terms = known.map((p, i) => `${p.W < 0 ? ' - ' : i ? ' + ' : ''}${d(Math.abs(p.W))} * ${p.x < 0 ? `(${d(p.x)})` : d(p.x)}`).join('');
    rows.push({ f: M`x_G = (Sigma W x)/(Sigma W)`, s: M`x_G = (${terms})/(${d(snap(sumW))})`, r: M`x_G = ${d(X)} [m]` });
  } else {
    const u = unknowns[0]; X = k.X;
    if (Math.abs(u.x - X) < 1e-12) return fail('The piece’s own centre is at the centre given: any weight would do.');
    // a piece cut away weighs against the rest: its signed weight is op × W
    Wfound = snap((X * sumW - sumWx) / (u.op * (u.x - X)));
    if (!(Wfound > 0)) return fail('No positive weight puts the centre there.');
    u.W = u.op * Wfound;
    rows.push({ f: M`(Sigma W) x_G = Sigma W x`, s: M`(${d(snap(sumW))} ${u.op < 0 ? '-' : '+'} W) * ${d(X)} = ${d(snap(sumWx))} ${u.op < 0 ? '-' : '+'} W * ${d(u.x)}`, r: M`W = ${d(Wfound)} [N]` });
  }
  const notes = [find === 'X' ? (Math.abs(X) < 1e-9 ? 'The centre of mass is at O itself.' : `The centre of mass is ${M`${d(Math.abs(X))} [m]`} from O, on the ${X > 0 ? 'up' : 'down'} side of the axis.`) : `The ${unknowns[0].op < 0 ? 'piece cut away' : 'added piece'} weighs ${M`${d(Wfound)} [N]`}: that brings the centre of the whole to ${M`${d(X)} [m]`} from O.`];
  const derived = [find === 'X' ? `${M`x_G = ${d(X)} [m]`}` : `${M`W = ${d(Wfound)} [N]`}`];
  const f = { kind: 'com', pieces, X, find, Wfound, tMax: 2, tFlight: 2, tMid: 1, pos: () => 0, vel: () => 0, acc: () => 0, params: { u: 0, theta: 0, h: 0, g: 9.8 } };
  return { ok: true, mode: 'com', X, xG: X, absX: Math.abs(X), W: Wfound, rows, notes, derived, f };
}

/** The working: each piece's weight and centre, then the moments. */
export function comWorking(s) {
  if (!s?.ok) return [];
  return [{ title: 'Centre of mass', rows: s.rows, note: 'Each piece acts as if its weight were at its own centre. A piece cut away counts as a negative weight. Pieces of one material weigh in proportion to their volume, or their area for a lamina. Distances along the axis from O.' }];
}
