// look.js — what a thing nobody has listed looks like: described once by a model as parts, kept for everyone.
//
// js/scene/objects.js has the ordinary things. A question can still name a trombone case, a samovar or a space hopper:
// then the reader's Worker (worker/src/build3d.js) is asked what it is made of, in the parts language of
// js/render/objects3d.js, and every student after that has it at once. What comes back is numbers and material names,
// checked and clamped here and again as it is built; nothing in it is ever run, and nothing in it moves or is measured.

import { cleanSpec, extent, MATERIALS, SHAPES } from '../render/objects3d.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const BREAKS = ['shatter', 'splat', 'crack', 'pop'];

export const LOOK_PROMPT = `You build small 3D models of objects for a school physics app, out of simple solid parts, the way a good model-maker would. You are given a name. Think about what the real thing looks like: its overall silhouette, its main masses, then the details that make someone recognise it at once (a handle, a spout, wheels, buttons, a label, legs, a face). Then write it as parts.

UNITS AND AXES: metres, the thing's REAL size. x is along (its length or its front-to-back; a thing with a front faces +x), y is up, z is towards the viewer. It stands on y = 0, centred on x = 0, z = 0. Parts must touch or overlap: nothing floats, nothing is left with a gap.

PARTS, each {"s": shape, "m": material, "c"?: "#rrggbb", "at": [x,y,z], ...}:
 {"s":"box","d":[L,H,W],"b"?:bevel}        "at" is its centre
 {"s":"ball","d":[L,H,W]}                   an ellipsoid, "at" its centre
 {"s":"cyl","r":0.05,"r2"?:top radius,"h":0.1}   upright on y, "at" its centre
 {"s":"cone","r":0.05,"h":0.1}              upright, point up, "at" its centre
 {"s":"lathe","p":[[radius,y],...]}         an outline turned about y (cups, bottles, bells, vases, bulbs, skittles): from the bottom up the outside; "at" is where its y = 0 is. For a hollow thing go up the outside and back down the inside.
 {"s":"torus","R":ring radius,"r":tube radius,"arc"?:degrees}   a ring lying in the x-y plane
 {"s":"tube","p":[[x,y,z],...],"r":0.01}    a bent rod through the points (handles, necks, tails, cables, legs)
 {"s":"slab","p":[[x,y],...],"w":thickness}  a flat outline in the x-y plane with thickness along z (guitar bodies, wings, blades, letters, fins)
 any part may add "rot":[x,y,z] degrees, "mirror":"x"|"z"|"xz" (the same again on the other side of the middle), "row":{"n":5,"step":[x,y,z]}, "ring":{"n":6,"r":0.1} (n of them round the y axis).
A wheel seen from the side is a cyl with "rot":[90,0,0].

MATERIALS: ${MATERIALS.join(', ')}. Choose real colours with "c".

HOW MUCH: 8 to 30 parts. Two or three parts is never enough; a plain box is never the answer. Use lathe, tube and slab for curved things and keep boxes for things that are boxes.

"breaks": what happens when it hits the ground hard: "shatter" (china, glass, ice), "splat" (soft food, fruit), "crack" (electronics), "pop" (balloons, bubbles), or leave it out.

REFUSE, with {"refuse": true}, if the name is a named person or character, a weapon, a drug, anything sexual, rude or cruel, a brand or logo, or is not a thing at all. A kind of person ("a clown") or animal ("an octopus") is fine.

Answer with ONE JSON object and nothing else: {"size":[long,high,wide],"breaks"?: "...","parts":[...]}

EXAMPLES
wheelbarrow
{"size":[1.4,0.62,0.6],"parts":[{"s":"slab","p":[[-0.3,0.3],[0.28,0.24],[0.45,0.56],[-0.42,0.56]],"w":0.5,"m":"paint","c":"#2f7d4a","at":[0,0,0]},{"s":"slab","p":[[-0.28,0.33],[0.26,0.28],[0.41,0.575],[-0.38,0.575]],"w":0.46,"m":"iron","c":"#24302a","at":[0,0,0]},{"s":"tube","p":[[0.55,0.19,0.1],[0.2,0.23,0.2],[-0.35,0.32,0.24],[-0.78,0.5,0.27]],"r":0.016,"m":"steel","at":[0,0,0],"mirror":"z"},{"s":"cyl","r":0.02,"h":0.13,"m":"rubber","at":[-0.8,0.51,0.27],"rot":[0,0,70],"mirror":"z"},{"s":"cyl","r":0.19,"h":0.08,"m":"rubber","at":[0.55,0.19,0],"rot":[90,0,0]},{"s":"cyl","r":0.11,"h":0.09,"m":"steel","at":[0.55,0.19,0],"rot":[90,0,0]},{"s":"cyl","r":0.014,"h":0.26,"m":"steel","at":[0.55,0.19,0],"rot":[90,0,0]},{"s":"tube","p":[[-0.2,0.31,0.23],[-0.27,0.0,0.23],[-0.36,0.0,0.23],[-0.38,0.34,0.24]],"r":0.014,"m":"steel","at":[0,0,0],"mirror":"z"}]}

octopus
{"size":[0.9,0.62,0.9],"breaks":"splat","parts":[{"s":"ball","d":[0.36,0.42,0.34],"m":"jelly","c":"#c9553f","at":[-0.04,0.4,0]},{"s":"ball","d":[0.26,0.2,0.27],"m":"skin","c":"#c9553f","at":[0.05,0.2,0]},{"s":"ball","d":[0.07,0.08,0.05],"m":"white","at":[0.14,0.27,0.09],"mirror":"z"},{"s":"ball","d":[0.03,0.045,0.03],"m":"black","at":[0.172,0.27,0.1],"mirror":"z"},{"s":"tube","p":[[0.08,0.16,0],[0.2,0.09,0.03],[0.3,0.03,0.0],[0.4,0.03,-0.06],[0.43,0.09,-0.09]],"r":0.03,"m":"skin","c":"#c9553f","at":[0,0,0],"ring":{"n":8,"r":0.0}},{"s":"ball","d":[0.024,0.012,0.024],"m":"skin","c":"#eab6a4","at":[0.2,0.045,0.05],"ring":{"n":8,"r":0.24}}]}`;

/** what a model said, as a spec fit to build, or null: its parts safe, on the floor, in the middle, the size it said */
export function lookFrom(x, { min = 4 } = {}) {
  if (!x || typeof x !== 'object' || x.refuse === true) return null;
  const s = cleanSpec({ parts: x.parts }); if (!s || s.parts.length < min) return null;
  const E = extent(s.parts); if (!E) return null;
  const long = E.hi.map((v, i) => v - E.lo[i]), said = Array.isArray(x.size) && x.size.length === 3 && x.size.every((v) => fin(v) && v > 0.001 && v < 200) ? x.size : null;
  // (parts written in centimetres, or to another scale than the size given: the size it says is the real one)
  const k = said ? Math.max(...said) / Math.max(...long) : 1, K = k > 1.35 || k < 0.74 ? k : 1;
  const mid = [(E.lo[0] + E.hi[0]) / 2, E.lo[1], (E.lo[2] + E.hi[2]) / 2], off = [Math.abs(mid[0]) > long[0] * 0.04 ? mid[0] : 0, mid[1], Math.abs(mid[2]) > long[2] * 0.04 ? mid[2] : 0];
  // (moved only as a whole: a mirrored or ringed part is about the middle already, so then only its height is put right)
  const about = s.parts.some((q) => q.mirror || q.ring), move = about ? [0, off[1], 0] : off;
  const r3 = (v) => +(+v).toFixed(4), all = (p) => p.map((q) => q.map((v) => r3(v * K)));
  const parts = s.parts.map((q) => {
    const o = { s: q.s }; if (MATERIALS.includes(q.m)) o.m = q.m; if (/^#[0-9a-f]{6}$/i.test(q.c || '')) o.c = q.c;
    o.at = [0, 1, 2].map((i) => r3(((fin(q.at?.[i]) ? q.at[i] : 0) - move[i]) * K));
    if (Array.isArray(q.d)) o.d = q.d.slice(0, 3).map((v) => r3(v * K)); if (Array.isArray(q.p)) o.p = all(q.p.filter(Array.isArray).slice(0, 40));
    for (const f of ['r', 'r2', 'h', 'R', 'w', 'b']) if (fin(q[f])) o[f] = r3(q[f] * K);
    for (const f of ['arc', 'n']) if (fin(q[f])) o[f] = q[f];
    if (Array.isArray(q.rot)) o.rot = q.rot.slice(0, 3).map((v) => (fin(v) ? Math.round(v) : 0)); if (/^(x|z|xz)$/.test(q.mirror || '')) o.mirror = q.mirror;
    if (q.row && fin(q.row.n) && Array.isArray(q.row.step)) o.row = { n: Math.min(40, q.row.n | 0), step: q.row.step.slice(0, 3).map((v) => r3(v * K)) };
    if (q.ring && fin(q.ring.n)) o.ring = { n: Math.min(40, q.ring.n | 0), r: r3((q.ring.r || 0) * K) };
    return o;
  }).filter((q) => SHAPES.includes(q.s));
  const spec = cleanSpec({ parts }); if (!spec) return null;
  const big = Math.max(...spec.size); if (!(big > 0.004 && big < 90)) return null;
  return { size: spec.size.map(r3), ...(BREAKS.includes(x.breaks) ? { breaks: x.breaks } : {}), parts };
}
