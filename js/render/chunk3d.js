// chunk3d.js — a field of many copies of one thing (a hedge's lumps, a meadow's tufts, a wood's trees), cut into tiles.
//
// three.js culls an InstancedMesh as one: if any copy of it is in the picture, every copy is drawn, and drawn again
// into the sun's shadow map, and a ray cast at the scene tests every copy. A hedgerow of ten thousand lumps across the
// whole country is ten thousand lumps every frame, though the camera sees a few hundred of them. Cut into tiles, each
// tile with its own bounds, the ones out of the picture (and out of the shadow's reach) are passed over whole.
//
// Nothing drawn changes: the same copies, the same geometry and material, each where it was. Only a field that is
// laid once and never moved again is cut; a few copies set every frame (a wake of beads, a splash) are left as they are.
//
// A field may also say what its copies look like far off (userData.lod = { geo, at }: a hedge's lump of 20 faces in
// place of 80, past 90 m, where a lump is a few pixels across): each tile then draws that past that distance from the
// camera, and its own up close.

const MIN = 192;          // fewer copies than this are drawn as one
const PER = 140;          // about this many copies to a tile
const MAXT = 64;          // and never more tiles than this

/** Cut every big, still InstancedMesh under these roots into tiles. Returns how many were cut. */
export function chunkFields(THREE, roots) {
  const found = [];
  for (const r of roots) r?.traverse?.((q) => { if (q.isInstancedMesh && q.count >= MIN && q.frustumCulled !== false && !q.userData.live && q.parent) found.push(q); });
  let n = 0;
  for (const im of found) if (cut(THREE, im)) n++;
  return n;
}

function cut(THREE, im) {
  const N = im.count, M4 = new THREE.Matrix4(), xs = new Float32Array(N), zs = new Float32Array(N);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < N; i++) {
    im.getMatrixAt(i, M4); const e = M4.elements; xs[i] = e[12]; zs[i] = e[14];
    if (xs[i] < x0) x0 = xs[i]; if (xs[i] > x1) x1 = xs[i]; if (zs[i] < z0) z0 = zs[i]; if (zs[i] > z1) z1 = zs[i];
  }
  const ex = Math.max(x1 - x0, 1e-3), ez = Math.max(z1 - z0, 1e-3), want = Math.min(MAXT, Math.max(2, Math.round(N / PER)));
  const nx = Math.max(1, Math.min(want, Math.round(Math.sqrt((want * ex) / ez)))), nz = Math.max(1, Math.min(want, Math.round(want / nx)));
  if (nx * nz < 2) return false;
  const cell = new Int32Array(N), count = new Int32Array(nx * nz);
  for (let i = 0; i < N; i++) {
    const a = Math.min(nx - 1, Math.floor(((xs[i] - x0) / ex) * nx)), b = Math.min(nz - 1, Math.floor(((zs[i] - z0) / ez) * nz));
    cell[i] = a * nz + b; count[cell[i]]++;
  }
  if (count.filter((k) => k > 0).length < 2) return false;
  const parent = im.parent, col = im.instanceColor, tiles = [];
  // (a tile that switches to a plainer copy far off stands at its own middle, its copies placed from there, so that its
  // distance from the camera is the distance to where its copies are — only where the field itself is not moved)
  const plain = im.position.lengthSq() < 1e-12 && Math.abs(im.quaternion.w - 1) < 1e-9 && Math.abs(im.scale.x - 1) + Math.abs(im.scale.y - 1) + Math.abs(im.scale.z - 1) < 1e-9 && im.matrixAutoUpdate;
  const lod = plain && im.userData.lod?.geo ? im.userData.lod : null;
  const mid = new Float64Array(count.length * 2);
  if (lod) { for (let i = 0; i < N; i++) { mid[cell[i] * 2] += xs[i]; mid[cell[i] * 2 + 1] += zs[i]; } for (let c = 0; c < count.length; c++) if (count[c]) { mid[c * 2] /= count[c]; mid[c * 2 + 1] /= count[c]; } }
  const make = (geo, c) => { const t = new THREE.InstancedMesh(geo, im.material, count[c]); if (col) t.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count[c] * 3), 3); return t; };
  for (let c = 0; c < count.length; c++) {
    if (!count[c]) continue;
    tiles[c] = { t: make(im.geometry, c), lo: lod ? make(lod.geo, c) : null, k: 0, c };
  }
  const C = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const s = tiles[cell[i]]; im.getMatrixAt(i, M4);
    if (lod) { M4.elements[12] -= mid[s.c * 2]; M4.elements[14] -= mid[s.c * 2 + 1]; }
    s.t.setMatrixAt(s.k, M4); s.lo?.setMatrixAt(s.k, M4);
    if (col) { im.getColorAt(i, C); s.t.setColorAt(s.k, C); s.lo?.setColorAt(s.k, C); }
    s.k++;
  }
  const dress = (t) => {
    t.name = im.name; t.castShadow = im.castShadow; t.receiveShadow = im.receiveShadow; t.renderOrder = im.renderOrder;
    t.layers.mask = im.layers.mask; t.userData = { ...im.userData, tileOf: im.uuid };
    t.customDepthMaterial = im.customDepthMaterial; t.customDistanceMaterial = im.customDistanceMaterial;
    t.onBeforeRender = im.onBeforeRender; t.onAfterRender = im.onAfterRender;
    t.instanceMatrix.needsUpdate = true; if (t.instanceColor) t.instanceColor.needsUpdate = true;
    t.computeBoundingBox(); t.computeBoundingSphere();
  };
  for (const s of tiles) {
    if (!s) continue;
    const t = s.t; dress(t);
    if (lod) {
      dress(s.lo);
      const L = new THREE.LOD(); L.position.set(mid[s.c * 2], 0, mid[s.c * 2 + 1]); L.visible = im.visible; L.layers.mask = im.layers.mask;
      // (how far from the tile's middle its farthest copy is: the switch is made by the nearest of them, not the middle)
      L.addLevel(t, 0); L.addLevel(s.lo, lod.at + (t.boundingSphere?.radius || 0));
      parent.add(L);
      continue;
    }
    t.visible = im.visible;
    t.position.copy(im.position); t.quaternion.copy(im.quaternion); t.scale.copy(im.scale);
    t.matrixAutoUpdate = im.matrixAutoUpdate; if (!t.matrixAutoUpdate) t.matrix.copy(im.matrix);
    parent.add(t);
  }
  parent.remove(im);
  return true;
}

/** A lump of 20 faces in place of an icosahedron's 80: the same shape far off, shaded the same (flat, if its material is). */
export function lumpFar(THREE) { return (lumpFar.g ||= new THREE.IcosahedronGeometry(1, 0)); }

/* ── what never moves, drawn together ──────────────────────────────────────────────────────────────────────────────
   Each separate thing in the picture is a draw, and three.js spends its time on the draws and not the triangles: a
   motorway's eighty marker posts are eighty draws a frame, and eighty more into the sun's shadow. Things that never
   move, never change and share one material are joined into one shape for each patch of ground they stand on — the
   same triangles where they were, one draw. Whether a thing never moves is not guessed: the course's own animations
   are played through the whole motion before the first frame, and anything they touch is left as it is. */

/** The objects under roots that nothing moves, shows, hides, reshapes or repaints over the motion: each animation
    (live(t, done, now)) played at many instants from before the start to after the end. A Set of objects. */
export function stillOf(roots, lives, { tMax = 10, times = [] } = {}) {
  const nodes = [];
  for (const r of roots) r?.traverse?.((q) => nodes.push(q));
  const snap = (q) => {
    const g = q.geometry, a = g?.attributes?.position;
    return [q.position.x, q.position.y, q.position.z, q.quaternion.x, q.quaternion.y, q.quaternion.z, q.quaternion.w, q.scale.x, q.scale.y, q.scale.z, q.visible, q.material, g, a?.version ?? 0, a, g?.drawRange?.start ?? 0, g?.drawRange?.count ?? 0, q.count ?? 0, q.parent];
  };
  const base = new Map(nodes.map((q) => [q, snap(q)])), moved = new Set();
  const check = () => { for (const q of nodes) { if (moved.has(q)) continue; const s = snap(q), b = base.get(q); for (let i = 0; i < s.length; i++) if (s[i] !== b[i]) { moved.add(q); break; } } };
  const N = 240, ts = [];
  for (let i = 0; i <= N; i++) ts.push(-1 + ((tMax + 5) * i) / N);
  for (const t of times) if (Number.isFinite(t)) ts.push(t - 0.05, t, t + 0.05, t + 0.4, t + 0.9);
  ts.sort((a, b) => a - b);
  let k = 0;
  for (const t of ts) {
    const done = t >= tMax, now = 1000 + (k++) * 373.7;
    for (const fn of lives) { try { fn(Math.min(Math.max(t, -1), tMax + 5), done, now); } catch { /* an animation that cannot run here moves nothing here */ } }
    check();
  }
  for (const fn of lives) { try { fn(0, false, 0); } catch { /* as above */ } }
  check();
  // still: itself unmoved, and everything it hangs from unmoved too
  const still = new Set();
  const walk = (q, ok) => { const me = ok && !moved.has(q); if (me) still.add(q); for (const ch of q.children) walk(ch, me); };
  for (const r of roots) if (r) walk(r, true);
  return still;
}

/** Join the still meshes under roots that share a material into one mesh for each 80 m patch of ground. add(mesh)
    puts a joined one in the scene. Returns how many draws were saved. */
export function mergeStill(THREE, roots, still, add, mergeGeometries, { cell = 80 } = {}) {
  const groups = new Map(), box = new THREE.Box3(), mid = new THREE.Vector3();
  for (const r of roots) r?.traverse?.((q) => {
    if (!q.isMesh || q.isInstancedMesh || q.isSkinnedMesh || !still.has(q) || !q.parent) return;
    const m = q.material, g = q.geometry;
    if (!m || Array.isArray(m) || m.transparent || !g?.attributes?.position || g.morphAttributes?.position || g.groups?.length > 1) return;
    if (q.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || q.userData.keep) return;
    for (let a = q; a; a = a.parent) if (!a.visible) return;
    if (!g.boundingBox) g.computeBoundingBox();
    box.copy(g.boundingBox).applyMatrix4(q.matrixWorld); box.getCenter(mid);
    const attrs = Object.keys(g.attributes).sort().map((k) => `${k}${g.attributes[k].itemSize}${g.attributes[k].normalized ? 'n' : ''}${g.attributes[k].isInterleavedBufferAttribute ? 'i' : ''}`).join(',');
    const key = [m.uuid, q.castShadow, q.receiveShadow, q.renderOrder, q.layers.mask, q.frustumCulled, !!g.index, attrs, Math.floor(mid.x / cell), Math.floor(mid.z / cell)].join('|');
    let G = groups.get(key); if (!G) groups.set(key, (G = [])); G.push(q);
  });
  let saved = 0;
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = [];
    for (const q of list) {
      let g = q.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (g.attributes[k].isInterleavedBufferAttribute) { g = null; break; }
      if (!g) break;
      g.applyMatrix4(q.matrixWorld); geos.push(g);
    }
    if (geos.length !== list.length) continue;
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    merged.computeBoundingBox(); merged.computeBoundingSphere();
    const q0 = list[0], m = new THREE.Mesh(merged, q0.material);
    m.castShadow = q0.castShadow; m.receiveShadow = q0.receiveShadow; m.renderOrder = q0.renderOrder; m.layers.mask = q0.layers.mask; m.frustumCulled = q0.frustumCulled;
    m.name = 'still'; m.userData.joined = list.length;
    m.matrixAutoUpdate = false; m.updateMatrix();
    for (const q of list) q.parent.remove(q);
    add(m);
    saved += list.length - 1;
  }
  return saved;
}
