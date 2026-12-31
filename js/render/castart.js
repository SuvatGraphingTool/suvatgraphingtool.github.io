// castart.js — draws whoever js/scene/cast.js named, in either view: the same models the drawn scenes use, handed to a
// kit's own stage (js/render/kits3d.js, js/render/hoist3d.js, js/render/pulley.js) in place of its weights and blocks.
//
// Loaded only when a question names something (js/ai/drawn.js): the kits themselves know none of it.

import { makeObjects } from './objects3d.js';
import { hoist } from './hoist3d.js';
import { meet, onRails } from './meet3d.js';
import { figureOf, turned } from './sketch3d.js';
import { creatureOf } from './course3d.js';
import { flatOf, drawFlat } from './flat.js';
import { sideOf, prepare } from './side.js';
import { drawFigure } from './figures.js';
import { monkey } from './animals.js';
import { palette } from './util.js';
import { objectOf } from '../scene/objects.js';
import { WHO } from '../scene/sizes.js';
import { castFor } from '../scene/cast.js';
import { hungByTwo } from './stages-more3d.js';

const VEHICLE = { car: [4.4, 1.45], taxi: [4.4, 1.45], jeep: [4.4, 1.6], van: [4.9, 2.3], ambulance: [4.9, 2.3], minibus: [4.9, 2.3], lorry: [7, 3.2], truck: [7, 3.2], bus: [7, 3.2], coach: [7, 3.2], motorbike: [2.1, 1.2], motorcycle: [2.1, 1.2], scooter: [2.1, 1.2], monkey: [0.6, 0.9], boat: [8, 2.2], trailer: [3.2, 1.35] };
/** the ones the flat road figures draw */
const ROAD = { car: 'car', taxi: 'car', jeep: 'car', van: 'lorry', lorry: 'lorry', truck: 'lorry', motorbike: 'motorcycle', motorcycle: 'motorcycle', scooter: 'motorcycle' };
const YOUNG = /\b(boy|girl|child|kid|toddler|baby|brother|sister)\b/i, BOX = /^(crate|box|parcel|package)$/;
const BOARDED = /\b(skateboarder|snowboarder|surfer|skier)$/;
const vehicle = (n) => (/\bcable car$/.test(n) ? null : /^toy (?!train)/.test(n) ? [0.62, 0.28] : (/roller-?\s?coaster/.test(n) ? [2.5, 1.25] : null) || VEHICLE[String(n).split(' ').at(-1)]);
/** whether there is a picture of it */
export const can = (n) => !!(/^ball$/.test(n) || vehicle(n) || BOX.test(n) || BOARDED.test(n) || objectOf(n) || WHO.test(n) || creatureOf(n));
/** its length and height as it stands, in metres */
export function sizeOf(n, kg = 5) {
  if (/^ball$/.test(n)) return [0.32, 0.32]; if (BOARDED.test(n)) return [0.8, 1.8]; if (WHO.test(n)) { const h = YOUNG.test(n) ? 1.32 : 1.76; return [0.5, h]; }
  const v = vehicle(n); if (v) return v; const C = creatureOf(n); if (C) return [C.long, C.top];
  const o = objectOf(n); if (o) { const s = grown(n, o, kg); return [o.size[0] * s, o.size[1] * s]; }
  const s = Math.max(0.18, Math.min(0.9, 0.3 * Math.cbrt((kg || 5) / 5))); return [s, s * 0.85];
}
/** a robot of 80 kg is not a toy one: as tall as its mass says */
const grown = (n, o, kg) => (/\b(robot|android|statue)$/.test(n) && kg > 8 ? Math.max(1, (1.7 * Math.cbrt(kg / 80)) / o.size[1]) : 1);
const makers = new WeakMap();
/** the model, standing on y = 0 about x = 0, w metres across at most and h tall at most: { o, L, h, person, live } */
export function figure(c, n, { kg = null, scale = 1, second = false } = {}) {
  if (!makers.has(c.THREE)) makers.set(c.THREE, new WeakMap()); const by = makers.get(c.THREE); if (!by.has(c)) by.set(c, makeObjects(c.THREE, c.TEX));
  const f = figureOf(c, by.get(c), n, { kg, second, scale: objectOf(n) ? grown(n, objectOf(n), kg) : 1 }), g = new c.THREE.Group(); g.add(f.o); g.scale.setScalar(scale); return { ...f, o: g, inner: f.o, L: f.L * scale, h: f.h * scale };
}
/** the same thing flat: its foot's middle at (x, y), to fit a box w by h pixels (hung: its top's middle there instead);
 *  the size it was drawn, or null if it cannot be */
export function flat(g, n, x, y, w, h, { flip = false, spin = 0, kg = null, hung = false } = {}) {
  const [L, H] = sizeOf(n, kg), k = Math.min(w / L, h / H), P = palette(), last = String(n).split(' ').at(-1); g.save(); g.translate(x, y + (hung ? H * k : 0)); if (spin) g.rotate(spin); if (flip) g.scale(-1, 1); let ok = true;
  if (/^ball$/.test(n)) { g.fillStyle = '#c7462f'; g.beginPath(); g.arc(0, -(H * k) / 2, (H * k) / 2, 0, Math.PI * 2); g.fill(); } else if (WHO.test(n) || BOARDED.test(n)) drawFigure(g, 'runner', H * k * 0.2, 0, H * k, P, { dir: 1, still: true, phase: 0 });
  else if (/\bmonkey$/.test(n)) monkey(g, 0, -H * k * 0.46, H * k * 1.15, P, {});
  else if (ROAD[last] && !/roller-?\s?coaster/.test(n)) drawFigure(g, ROAD[last], (L * k) / 2, 0, L * k, P, { dir: 1, phase: 0 });
  else { const it = creatureOf(n) ? sideOf(n) : null, o = it ? null : objectOf(/roller-?\s?coaster/.test(n) ? 'roller coaster car' : n); if (it) it.draw(g, 0, 0, it.long * k, {}); else if (o && flatOf(o)) drawFlat(g, o, 0, 0, k * grown(n, o, kg)); else ok = false; }
  g.restore(); return ok ? { w: L * k, h: H * k } : null;
}
/** the same for a stage that is already a solid one (js/render/sketch3d.js): named or not */
export const castPlain = (words, masses) => ({ names: castFor(words, masses, can) || {}, words: String(words || '').toLowerCase(), sizeOf, figure, meet, turned, legs: (n) => !!n && !!creatureOf(n) });
/** a named thing on two strings, for the kit that balances them: the sketch's own stage (js/render/stages-more3d.js),
 *  given the kit's numbers; its angles are to the horizontal, the stage's to the vertical */
const hung = (f, who, { like, mover }) => {
  const Q = { theta1: 90 - f.a1, theta2: 90 - f.a2, T1: f.T1, T2: f.T2, W: f.W, g: f.g || 9.8, m: f.W / (f.g || 9.8) }, arrowAt = (x, y, dx, dy, len, label, o = {}) => ({ x, y, z: o.z || 0, dx: dx * len, dy: dy * len, dz: 0, label, hue: o.hue });
  return hungByTwo({ words: who.words, things: [], v: (s) => Q[s], like, mover, arrowAt, castPlain: () => who, figureOf, makeObjects });
};
/** the cast of a question for a kit: names by body with the art to draw them, or null when it names nothing it could draw */
export async function castArt(words, masses) {
  const names = castFor(words, masses, can); if (!names) return null;
  if (Object.values(names).some((n) => creatureOf(n))) await prepare();
  return { names, words: String(words || '').toLowerCase(), sizeOf, figure, flat, hoist, meet, hung, onRails, turned, legs: (n) => !!n && !!creatureOf(n) };
}
