// side.js — an animal in the 2D view: the very model the 3D stage walks about (js/render/models3d/animals.js), seen
// from the side. Its near face is projected flat and painted once, a leg at a time, and the pictures are kept: from
// then on the animal is its body and four legs that swing, so a cow is a cow in both views and costs six small images.
//
// It paints only. The model is loaded when an animal is first wanted (prepare); until it is here sideOf gives null.

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
let kit = null, coming = null; const made = new Map();

/** The animals there are to draw, loaded: resolves true when sideOf can answer. */
export function prepare() {
  return coming ??= Promise.all([import('../../vendor/three/three.module.min.js'), import('./models3d/animals.js')])
    .then(([THREE, A]) => { kit = { THREE, A }; return true; }).catch(() => { coming = null; return false; });
}

const AMONG = /\b(cow|cattle|cal(?:f|ves)|heifer|bull|ox|oxen|buffalo|bison|horse|racehorse|stallion|mare|pony|foal|donkey|mule|zebra|sheep|ram|ewe|lamb|goat|pig|piglet|hog|boar|deer|stag|reindeer|elk|moose|antelope|gazelle|dog|puppy|hound|wolf|fox|cat|kitten|tiger|lion|lioness|cheetah|leopard|jaguar|bear|elephant|giraffe|rhino\w*|hippo\w*|camel|llama|kangaroo|wallaby|rabbit|hare|bunny|mouse|mice|rat|hamster|squirrel|ostrich|emu|chicken|hen|cockerel|duck|goose|crocodile|alligator|tortoise|turtle)s?\b/i;
/** true when the words may name one of the animals (the model decides, once it is here) */
export const mayBeAnimal = (words) => AMONG.test(String(words || ''));

/** the triangles of what hangs under `node` that face the viewer, flat: [{ z, p: [x, y] × 3, c }] */
function facing(node, inv, skip) {
  const { THREE } = kit, out = [], v = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix3();
  const srgb = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)));
  const visit = (o) => {
    if (skip?.has(o)) return;
    if (o.isMesh && o.geometry?.attributes?.position) {
      const G = o.geometry, P = G.attributes.position, Q = G.attributes.normal, C = G.attributes.color, I = G.index, base = o.material?.color; M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M);
      const flip = M.determinant() < 0 ? -1 : 1, count = I ? I.count : P.count;
      for (let i = 0; i + 2 < count; i += 3) {
        const k = [0, 1, 2].map((j) => (I ? I.getX(i + j) : i + j)), p = k.map((q) => { v.fromBufferAttribute(P, q).applyMatrix4(M); return [v.x, v.y, v.z]; });
        if (((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0])) * flip <= 0) continue;
        let lx = 0, ly = 0, lz = 0; const c = [0, 0, 0]; for (const q of k) { if (Q) { n.fromBufferAttribute(Q, q).applyMatrix3(N).normalize(); lx += n.x; ly += n.y; lz += n.z; } for (let j = 0; j < 3; j++) c[j] += (C ? C.array[q * C.itemSize + j] : 1) / 3; }
        const l = Math.hypot(lx, ly, lz) || 1, lit = 0.5 + 0.62 * Math.max(0, (-0.35 * lx + 0.75 * ly + 0.56 * lz) / l); const b = [base?.r ?? 1, base?.g ?? 1, base?.b ?? 1];
        out.push({ z: (p[0][2] + p[1][2] + p[2][2]) / 3, p, c: `rgb(${c.map((x, j) => srgb(x * b[j] * lit)).join(',')})` });
      }
    }
    for (const q of o.children) visit(q);
  };
  visit(node); return out.sort((a, b) => a.z - b.z);
}
/** the triangles painted with (0, 0) where the canvas now is, k px to a metre, a dark line round those of them that are
    under `below` (a near leg has none where it joins the body) */
function paint(g, T, k, dim, below = Infinity) {
  const path = (q) => { g.beginPath(); g.moveTo(q.p[0][0] * k, -q.p[0][1] * k); g.lineTo(q.p[1][0] * k, -q.p[1][1] * k); g.lineTo(q.p[2][0] * k, -q.p[2][1] * k); g.closePath(); };
  g.lineJoin = 'round'; g.strokeStyle = 'rgb(38,30,26)'; g.lineWidth = 3.2; for (const q of T) if (q.p.every((a) => a[1] < below)) { path(q); g.stroke(); }
  g.lineWidth = 0.8; for (const q of T) { path(q); g.fillStyle = g.strokeStyle = q.c; g.fill(); g.stroke(); }
  if (dim) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,16,14,0.3)'; g.fillRect(-4000, -4000, 8000, 8000); g.globalCompositeOperation = 'source-over'; }
}

/** The animal the words name, side on: { long, top, draw(g, x, y, L, { swing }) }, feet at (x, y) and L px nose to tail; or null. */
export function sideOf(words) {
  if (!kit) return null; const noun = kit.A.animalFor(words); if (!noun) return null; if (made.has(noun)) return made.get(noun);
  const { THREE, A } = kit, m = A.animal(THREE, noun); m.outer.updateMatrixWorld(true);
  const size = A.ANIMALS[noun], K = 360 / size.long, hips = new Set(m.legs.map((l) => l.hip)), pieces = [];
  const add = (node, at, leg, skip) => {
    const T = facing(node, new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z), skip); if (!T.length) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const q of T) for (const [x, y] of q.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pad = 4, w = Math.ceil((x1 - x0) * K) + 2 * pad, h = Math.ceil((y1 - y0) * K) + 2 * pad, c = globalThis.document?.createElement?.('canvas'), real = typeof HTMLCanvasElement !== 'undefined' && c instanceof HTMLCanvasElement, cg = real && ((c.width = w), (c.height = h), c.getContext('2d')), dim = leg && at.z < 0, line = leg && at.z > 0 ? -0.36 * at.y : Infinity;
    if (cg) { cg.translate(pad - x0 * K, pad + y1 * K); paint(cg, T, K, dim, line); pieces.push({ at, leg, c, ox: x0 - pad / K, oy: y1 + pad / K, w: w / K, h: h / K, z: leg ? at.z : 0 }); }
    else pieces.push({ at, leg, T, line, z: leg ? at.z : 0 });
  };
  const at = new THREE.Vector3(); add(m.outer, at.clone(), null, hips); for (const l of m.legs) { l.hip.getWorldPosition(at); add(l.hip, at.clone(), { front: l.front }, null); }
  pieces.sort((a, b) => a.z - b.z);
  m.outer.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
  const it = { noun, long: size.long, top: size.top, draw(g, x, y, L, { swing = 0 } = {}) {
    const k = L / size.long;
    for (const q of pieces) {
      const a = q.leg && fin(swing) ? 0.38 * Math.sin(swing + (q.leg.front ? Math.PI : 0) + (q.z < 0 ? Math.PI : 0)) * (swing ? 1 : 0) : 0;
      g.save(); g.translate(x + q.at.x * k, y - q.at.y * k); if (a) g.rotate(a);
      if (q.c) g.drawImage(q.c, q.ox * k, -q.oy * k, q.w * k, q.h * k); else paint(g, q.T, k, false, q.line);
      g.restore();
    }
  } };
  made.set(noun, it); return it;
}
