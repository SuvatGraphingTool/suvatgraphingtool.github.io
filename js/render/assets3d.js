// assets3d.js — the made models a scene can borrow: Kenney's CC0 kits (assets/3d/, see assets/3d/CREDITS.md).
//
// A small GLB reader of its own (the kits' files are plain: positions, normals, uvs, indices, one or two materials,
// a node tree), so the same code reads them in the page and in node (tools/peek3d.mjs, the tests): no image loader,
// no DOM. A model comes back as its parts, one per material, every node's placing baked in, in the kit's own units;
// put() sets copies of it down as instanced meshes, scaled to a height, turned and tinted.
//
// Nothing here is needed: a scene asks for what it would like (scene.assets), the page loads it behind the veil, and
// a part that did not come is drawn the way it was before, in code (js/render/course3d.js).

/** Every model a scene may ask for, by name: [kit, file]. */
export const MODELS = {
  // the nature kit: trees, pines, bushes, grass, rocks, cliff blocks
  oak: ['nature', 'tree_oak'], tree: ['nature', 'tree_default'], treeFat: ['nature', 'tree_fat'], treeTall: ['nature', 'tree_tall'], treePlateau: ['nature', 'tree_plateau'], treeDetailed: ['nature', 'tree_detailed'],
  pineA: ['nature', 'tree_pineTallA_detailed'], pineB: ['nature', 'tree_pineTallB_detailed'], pineRoundA: ['nature', 'tree_pineRoundA'], pineRoundC: ['nature', 'tree_pineRoundC'], pineSmall: ['nature', 'tree_pineSmallA'],
  bush: ['nature', 'plant_bush'], bushLarge: ['nature', 'plant_bushLarge'], bushDetailed: ['nature', 'plant_bushDetailed'],
  grass: ['nature', 'grass'], grassLarge: ['nature', 'grass_large'], grassLeafs: ['nature', 'grass_leafs'],
  rockA: ['nature', 'rock_largeA'], rockB: ['nature', 'rock_largeB'], rockC: ['nature', 'rock_largeC'], rockSmallA: ['nature', 'rock_smallA'], rockSmallC: ['nature', 'rock_smallC'],
  rockTallA: ['nature', 'rock_tallA'], rockTallB: ['nature', 'rock_tallB'], stoneA: ['nature', 'stone_largeA'], stoneTall: ['nature', 'stone_tallA'],
  cliffBlock: ['nature', 'cliff_block_rock'], cliffLarge: ['nature', 'cliff_large_rock'], cliffTop: ['nature', 'cliff_top_rock'], cliff: ['nature', 'cliff_rock'], cliffHalf: ['nature', 'cliff_half_rock'],
  // the train kit
  loco: ['train', 'train-locomotive-a'], flatbed: ['train', 'train-carriage-flatbed'], track: ['train', 'track'],
  // the city kit's roads
  road: ['roads', 'road-straight'], lamp: ['roads', 'light-square'],
  // the car kit (already in assets/cars for the braking stage)
  sedan: ['cars', 'sedan-sports'],
};
const DIR = { nature: 'assets/3d/nature', train: 'assets/3d/train', roads: 'assets/3d/roads', cars: 'assets/cars' };
/** The atlas a kit's colours come from, where it has one. */
const ATLAS = { train: 'Textures/colormap.png', roads: 'Textures/colormap.png', cars: 'Textures/colormap.png' };

export const pathOf = (name) => { const [kit, file] = MODELS[name]; return `${DIR[kit]}/${file}.glb`; };
export const atlasOf = (kit) => (ATLAS[kit] ? `${DIR[kit]}/${ATLAS[kit]}` : null);
export const kitOf = (name) => MODELS[name]?.[0];

const SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const ARR = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };

/** Read a GLB (an ArrayBuffer) into { parts: [{ position, normal, uv, index, color: [r,g,b] (linear), textured, name }], box }. */
export function readGLB(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB');
  let off = 12, json = null, bin = null;
  while (off < buf.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len)));
    else if (type === 0x004e4942) bin = buf.slice(off + 8, off + 8 + len);
    off += 8 + len;
  }
  const acc = (i) => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], n = COMP[a.type], C = ARR[a.componentType];
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 0, out = new Float32Array(a.count * n);
    if (!stride || stride === n * SIZE[a.componentType]) { const src = new C(bin, start, a.count * n); for (let k = 0; k < out.length; k++) out[k] = src[k]; }
    else { const d = new DataView(bin); for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) { const o = start + k * stride + j * SIZE[a.componentType]; out[k * n + j] = a.componentType === 5126 ? d.getFloat32(o, true) : a.componentType === 5123 ? d.getUint16(o, true) : a.componentType === 5125 ? d.getUint32(o, true) : d.getUint8(o); } }
    if (a.normalized) { const m = { 5121: 255, 5123: 65535, 5120: 127, 5122: 32767 }[a.componentType]; for (let k = 0; k < out.length; k++) out[k] /= m; }
    return out;
  };
  const byMat = new Map(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const mul = (A, B) => { const C = new Array(16).fill(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) C[c * 4 + r] += A[k * 4 + r] * B[c * 4 + k]; return C; };
  const local = (nd) => {
    if (nd.matrix) return nd.matrix.slice();
    const [tx, ty, tz] = nd.translation || [0, 0, 0], [x, y, z, w] = nd.rotation || [0, 0, 0, 1], [sx, sy, sz] = nd.scale || [1, 1, 1];
    return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
  };
  const walk = (ni, M) => {
    const nd = json.nodes[ni], W = mul(M, local(nd));
    // (a wheel is kept a part of its own, about its own centre, so it can turn)
    const spin = /wheel/i.test(nd.name || ''), pivot = spin ? [W[12], W[13], W[14]] : null;
    if (nd.mesh != null) for (const pr of json.meshes[nd.mesh].primitives) {
      const P = acc(pr.attributes.POSITION), N = pr.attributes.NORMAL != null ? acc(pr.attributes.NORMAL) : null, U = pr.attributes.TEXCOORD_0 != null ? acc(pr.attributes.TEXCOORD_0) : null;
      const I = pr.indices != null ? acc(pr.indices) : Float32Array.from({ length: P.length / 3 }, (_, k) => k);
      const mi = pr.material ?? -1, m = json.materials?.[mi] || {}, pbr = m.pbrMetallicRoughness || {};
      const key = spin ? `${mi}@${ni}` : mi;
      if (!byMat.has(key)) byMat.set(key, { name: m.name || 'part', color: (pbr.baseColorFactor || [1, 1, 1, 1]).slice(0, 3), textured: !!pbr.baseColorTexture, P: [], N: [], U: [], I: [], pivot, wheel: spin });
      const g = byMat.get(key), base = g.P.length / 3;
      for (let k = 0; k < P.length; k += 3) {
        const x = P[k], y = P[k + 1], z = P[k + 2], X = W[0] * x + W[4] * y + W[8] * z + W[12], Y = W[1] * x + W[5] * y + W[9] * z + W[13], Z = W[2] * x + W[6] * y + W[10] * z + W[14];
        if (pivot) g.P.push(X - pivot[0], Y - pivot[1], Z - pivot[2]); else g.P.push(X, Y, Z);
        lo[0] = Math.min(lo[0], X); lo[1] = Math.min(lo[1], Y); lo[2] = Math.min(lo[2], Z); hi[0] = Math.max(hi[0], X); hi[1] = Math.max(hi[1], Y); hi[2] = Math.max(hi[2], Z);
        if (N) { const nx = N[k], ny = N[k + 1], nz = N[k + 2], a = W[0] * nx + W[4] * ny + W[8] * nz, b = W[1] * nx + W[5] * ny + W[9] * nz, c = W[2] * nx + W[6] * ny + W[10] * nz, l = Math.hypot(a, b, c) || 1; g.N.push(a / l, b / l, c / l); }
      }
      if (U) for (let k = 0; k < U.length; k++) g.U.push(U[k]);
      for (let k = 0; k < I.length; k++) g.I.push(base + I[k]);
    }
    for (const c of nd.children || []) walk(c, W);
  };
  const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const ni of json.scenes[json.scene || 0].nodes) walk(ni, I4);
  const parts = [...byMat.values()].map((g) => ({ name: g.name, color: g.color, textured: g.textured, wheel: g.wheel, pivot: g.pivot, position: new Float32Array(g.P), normal: g.N.length ? new Float32Array(g.N) : null, uv: g.U.length ? new Float32Array(g.U) : null, index: g.I.length > 65535 ? new Uint32Array(g.I) : new Uint32Array(g.I) }));
  return { parts, box: { min: lo, max: hi } };
}

/** The page's own: fetch what a scene asks for (names from MODELS), and the atlases it needs. Whatever fails is left out. */
export async function load(THREE, names, { url = (p) => p, image = null } = {}) {
  const want = [...new Set(names)].filter((n) => MODELS[n]), got = {};
  const kits = [...new Set(want.map(kitOf))], atlases = {};
  await Promise.all([
    ...want.map(async (n) => { try { const r = await fetch(url(pathOf(n))); if (!r.ok) throw new Error(r.status); got[n] = readGLB(await r.arrayBuffer()); got[n].kit = kitOf(n); } catch (e) { console.warn('assets3d', n, e?.message || e); } }),
    ...kits.filter((k) => atlasOf(k)).map(async (k) => { try { const t = await (image ? image(url(atlasOf(k))) : new THREE.TextureLoader().loadAsync(url(atlasOf(k)))); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.needsUpdate = true; atlases[k] = t; } catch (e) { console.warn('assets3d atlas', k, e?.message || e); } }),
  ]);
  for (const n of Object.keys(got)) got[n].atlas = atlases[got[n].kit] || null;
  return got;
}

/** A model made three.js: its geometries and materials, built once and shared by every copy. tint(name, color) may
    change a part's colour (a THREE.Color, linear) to suit the light it stands in. */
export function shapes(THREE, model, { tint = null, cache = new Map() } = {}) {
  if (cache.has(model)) return cache.get(model);
  const out = model.parts.map((p) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p.position, 3));
    if (p.normal) g.setAttribute('normal', new THREE.BufferAttribute(p.normal, 3)); 
    if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
    g.setIndex(new THREE.BufferAttribute(p.index, 1));
    if (!p.normal) g.computeVertexNormals();
    const col = new THREE.Color().setRGB(...p.color);
    if (tint) tint(p.name, col);
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, metalness: 0, map: p.textured ? model.atlas : null, flatShading: !p.textured });
    mat.userData.kit = p.name;
    return { geometry: g, material: mat };
  });
  cache.set(model, out);
  return out;
}

/** Copies of a model set down: at [{ x, y, z, h (height, or s: scale), rot (about y), lean, tint }], each part one
    instanced mesh. Its foot (the model's lowest point) on y; h scales it to that height. */
export function put(THREE, model, at, o = {}) {
  const group = new THREE.Group(), sh = shapes(THREE, model, o), H = model.box.max[1] - model.box.min[1] || 1;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color();
  for (const { geometry, material } of sh) {
    const im = new THREE.InstancedMesh(geometry, material, at.length);
    at.forEach((p, i) => {
      const k = p.s ?? (p.h ? p.h / H : 1), sx = p.sx ?? 1, sz = p.sz ?? 1;
      E.set(p.leanX || 0, p.rot || 0, p.lean || 0); Q.setFromEuler(E);
      M.compose(V.set(p.x, p.y - model.box.min[1] * k * (p.sy ?? 1), p.z), Q, S.set(k * sx, k * (p.sy ?? 1), k * sz));
      im.setMatrixAt(i, M);
      if (o.vary) { col.setRGB(1, 1, 1); o.vary(material.userData.kit, col, p, i); im.setColorAt(i, col); }
    });
    im.castShadow = o.cast !== false; im.receiveShadow = true;
    im.userData.kitModel = true;
    group.add(im);
  }
  return group;
}

/** One copy, as a group of plain meshes (for a thing that moves: a car, a locomotive); its wheels in g.userData.wheels,
    each about its own axle (turn it with rotation.x). */
export function one(THREE, model, o = {}) {
  const g = new THREE.Group(), wheels = [];
  shapes(THREE, model, o).forEach(({ geometry, material }, i) => {
    const p = model.parts[i], m = new THREE.Mesh(geometry, material); m.castShadow = true; m.receiveShadow = true;
    if (p.pivot) { m.position.set(...p.pivot); if (p.wheel) wheels.push(m); }
    g.add(m);
  });
  g.userData.wheels = wheels;
  return g;
}
