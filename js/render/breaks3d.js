// breaks3d.js — a thing breaking, in 3D: its own model come apart into the pieces it was made of, or a pane or a wall
// struck and gone through. Where each piece is comes from js/scene/breaking.js; here it is only drawn.
import { thrown, blown, seeds, paneBits, paneThrown, rng, AFTER, crashBits } from '../scene/breaking.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** every triangle of a built model, in its own space: [a, b, c, normals…, material], long ones cut so the break is not along the modelling */
function triangles(THREE, root, size) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), out = [], big = Math.max(...size) / 7;
  const cut = (a, b, c, mat, n) => {
    const L = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], m = Math.max(...L); if (m < big || n > 4 || out.length > 9000) { out.push([a, b, c, mat]); return; }
    const i = L.indexOf(m), P = [a, b, c], p = P[i], q = P[(i + 1) % 3], o = P[(i + 2) % 3], mid = p.clone().add(q).multiplyScalar(0.5); cut(p, mid, o, mat, n + 1); cut(mid, q, o, mat, n + 1);
  };
  root.traverse((m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position) return;
    M.multiplyMatrices(inv, m.matrixWorld); const pos = m.geometry.attributes.position, ix = m.geometry.index, N = ix ? ix.count : pos.count, at = (i) => new THREE.Vector3().fromBufferAttribute(pos, ix ? ix.getX(i) : i).applyMatrix4(M);
    for (let i = 0; i + 2 < N; i += 3) cut(at(i), at(i + 1), at(i + 2), Array.isArray(m.material) ? m.material[0] : m.material, 0);
  });
  return out;
}

/**
 * A model broken where it stands. br: { p, v, g, floor, how, turn } — where and how fast it struck (scene units).
 * @returns {{ o, at(age) }} the pieces, and where they are `age` seconds after the blow
 */
export function breakThing(THREE, model, size, scale, br) {
  const o = new THREE.Group(), n = br.how === 'splat' ? 16 : 30, S = seeds(size, n, 13), r = rng(29), tris = triangles(THREE, model, size), sets = S.map(() => new Map()), mid = new THREE.Vector3(), turned = new THREE.Euler(0, 0, br.turn || 0);
  // (each triangle goes with the nearest middle, across materials: a mug's piece keeps its stripe)
  for (const [a, b, c, mat] of tris) {
    mid.copy(a).add(b).add(c).multiplyScalar(1 / 3); let k = 0, best = Infinity; S.forEach((s, i) => { const d = (mid.x - s[0]) ** 2 + (mid.y - s[1]) ** 2 + (mid.z - s[2]) ** 2; if (d < best) { best = d; k = i; } });
    const m = sets[k]; if (!m.has(mat)) m.set(mat, []); m.get(mat).push(a, b, c);
  }
  const twins = new Map(), both = (m) => { if (!twins.has(m)) { const q = m.clone(); q.side = THREE.DoubleSide; twins.set(m, q); } return twins.get(m); }, bits = [], h = size[1] / 2;
  for (const m of sets) {
    if (!m.size) continue; const all = [...m.values()].flat(), cen = new THREE.Vector3(); for (const p of all) cen.add(p); cen.multiplyScalar(1 / all.length);
    const g = new THREE.Group(); let low = 0; for (const [mat, P] of m) { const geo = new THREE.BufferGeometry().setFromPoints(P.map((p) => p.clone().sub(cen))); geo.computeVertexNormals(); const q = new THREE.Mesh(geo, both(mat)); q.castShadow = q.receiveShadow = true; g.add(q); geo.computeBoundingBox(); low = Math.max(low, Math.min(geo.boundingBox.max.x - geo.boundingBox.min.x, geo.boundingBox.max.y - geo.boundingBox.min.y, geo.boundingBox.max.z - geo.boundingBox.min.z)); }
    const c0 = cen.clone().sub(new THREE.Vector3(0, h, 0)).applyEuler(turned).add(new THREE.Vector3(0, h, 0)), d = Math.max(0.3 * Math.max(...size), Math.hypot(c0.x, c0.y - h, c0.z)), out = [c0.x / d, (c0.y - h) / d, c0.z / d];
    const fly = thrown([br.p[0] + c0.x * scale, br.p[1] + Math.max(0.002, c0.y * scale), (br.p[2] || 0) + c0.z * scale], blown(out, br.v, r, br.how), { g: br.g, floor: br.floor, lift: clamp(low * scale * 0.5, 0.002, 0.2), e: br.how === 'splat' ? 0.02 : 0.28, mu: br.how === 'splat' ? 1.4 : 0.55 });
    g.scale.setScalar(scale); bits.push({ g, fly, spin: [(r() - 0.5) * 16, (r() - 0.5) * 10, (r() - 0.5) * 16], flat: [(r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3] }); o.add(g);
  }
  // the crumbs: what is too small to be a piece
  const dust = crumbs(THREE, [...twins.values()][0], 70, clamp(Math.max(...size) * scale * 0.028, 0.003, 0.05), () => { const a = r() * 6.283, u = r(); return thrown([br.p[0] + (r() - 0.5) * size[0] * scale, br.p[1] + r() * size[1] * scale * 0.5, (br.p[2] || 0) + (r() - 0.5) * size[2] * scale], blown([Math.cos(a) * (0.5 + u), 0.4 + r(), Math.sin(a) * (0.5 + u)], br.v, r, br.how), { g: br.g, floor: br.floor, lift: 0.002 }); }, r);
  o.add(dust.o);
  // (one that goes off: a flash, and the smoke of it; one that splats: what was in it, on the floor)
  const extra = []; const ballOf = (c, k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.renderOrder = k === 'smoke' ? 3 : 4; m.castShadow = false; extra.push({ m, k }); o.add(m); return m; }, big = Math.max(...size) * scale;
  if (br.how === 'burst') { ballOf(0xffd873, 'flash'); ballOf(0xff8a2b, 'fire'); for (let i = 0; i < 9; i++) { const a = i * 2.4, m = ballOf(i % 2 ? 0x6f6a66 : 0x8b8681, 'smoke'); m.userData.way = [Math.cos(a) * (0.6 + r() * 0.5), 0.2 + r() * 0.7, Math.sin(a) * (0.6 + r() * 0.5)]; } }
  if (br.how === 'splat') { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: br.inside || main(model), roughness: 0.25, transparent: true, opacity: 0.9 })); const at = m.geometry.attributes.position; for (let i = 1; i < at.count; i++) { const k = 0.72 + 0.28 * Math.sin(i * 1.9) * Math.cos(i * 0.7) + 0.15 * r(); at.setX(i, at.getX(i) * k); at.setZ(i, at.getZ(i) * k); } at.needsUpdate = true; m.receiveShadow = true; m.position.set(br.p[0], br.floor + 0.004 + 0.01 * big, br.p[2] || 0); extra.push({ m, k: 'puddle' }); o.add(m); }
  const Q = new THREE.Quaternion(), A = new THREE.Quaternion(), E = new THREE.Euler();
  return { o, at(age) {
    for (const b of bits) { const q = b.fly.at(age), w = Math.min(q.turn, 1); b.g.position.set(...q.p); E.set(b.spin[0] * w, b.spin[1] * w, (br.turn || 0) + b.spin[2] * w); Q.setFromEuler(E); if (q.down) { E.set(...b.flat); A.setFromEuler(E); Q.slerp(A, 0); } b.g.quaternion.copy(Q); }
    dust.at(age);
    for (const { m, k } of extra) {
      if (k === 'puddle') { m.scale.setScalar(Math.max(1e-3, big * 1.5 * Math.min(1, Math.sqrt(Math.max(0, age) / 0.25)))); continue; }
      const [dur, r0, r1, o0] = { flash: [0.18, 0.5, 1.9, 1], fire: [0.5, 0.35, 1.5, 0.9], smoke: [2.1, 0.3, 1.15, 0.6] }[k], u = Math.max(0, age) / dur, d = k === 'smoke' ? 1.3 * big * (1 - Math.exp(-3 * u)) : 0, w = m.userData.way || [0, 0, 0];
      m.visible = u < 1; m.material.opacity = o0 * (1 - u) ** (k === 'smoke' ? 1.3 : 1) * (k === 'smoke' ? Math.min(1, age / 0.35) : 1); m.scale.setScalar(big * (r0 + (r1 - r0) * Math.sqrt(Math.min(1, u)))); m.position.set(br.p[0] + w[0] * d, br.p[1] + big / 2 + w[1] * d * 1.4, (br.p[2] || 0) + w[2] * d);
    }
  } };
}
/** the colour most of it is, for what is left on the floor */
function main(model) { let best = null, n = 0; model.traverse((m) => { const q = m.isMesh && m.geometry?.attributes?.position?.count; if (q > n && m.material?.color) { n = q; best = m.material.color; } }); return best ? best.clone() : 0xd24a2e; }

/** a scatter of tiny bits, one draw */
function crumbs(THREE, mat, n, a, make, r) {
  const geo = new THREE.TetrahedronGeometry(a), im = new THREE.InstancedMesh(geo, mat, n), F = Array.from({ length: n }, make), k = F.map(() => 0.4 + 1.1 * r()), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(); im.castShadow = true; im.frustumCulled = false;
  return { o: im, at(age) { F.forEach((f, i) => { const q = f.at(age); E.set(q.turn * 9 + i, q.turn * 7, i); M.compose(V.set(...q.p), Q.setFromEuler(E), S.setScalar(k[i])); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; } };
}

/**
 * A pane in its wall, or a brick wall, standing across the way at x and struck at yHit.
 * pane: { x, y0, W, H, yHit, zHit, v (speed along x), g, floor, is: 'glass' | 'brick' | 'ice' | 'wood', hole, free }
 */
export function breakPane(THREE, P, pane) {
  const { x, y0 = 0, W, H, yHit, zHit = 0, v, g, floor = 0 } = pane, o = new THREE.Group(), brick = pane.is === 'brick', T = brick ? 0.11 : pane.is === 'ice' ? 0.06 : 0.008, r = rng(17);
  const bits = paneBits({ W, H, z0: zHit, y0: yHit - y0, is: brick ? 'brick' : 'glass', hole: pane.hole });
  const mats = brick ? [0xa8543a, 0xb5623f, 0x9a4a34, 0xbd6e4b].map((c) => P.matt(c, { roughness: 0.95 })) : [new THREE.MeshPhysicalMaterial({ color: pane.is === 'ice' ? 0xd7eef8 : 0xbfe3ee, roughness: pane.is === 'ice' ? 0.25 : 0.04, metalness: 0, transparent: true, opacity: pane.is === 'ice' ? 0.8 : 0.42, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false })], edge = new THREE.LineBasicMaterial({ color: 0xf4fcff, transparent: true, opacity: 0.9 });
  const moving = [];
  const whole = brick ? null : new THREE.Mesh(new THREE.BoxGeometry(T, H, W), mats[0]); if (whole) { whole.position.set(x, y0 + H / 2, 0); whole.renderOrder = 2; o.add(whole); }
  bits.forEach((b, i) => {
    const sh = new THREE.Shape(b.poly.map(([z, y]) => new THREE.Vector2(-(z - b.mid[0]), y - b.mid[1]))), geo = brick ? new THREE.BoxGeometry(T, b.poly[2][1] - b.poly[0][1] - 0.006, b.poly[1][0] - b.poly[0][0] - 0.006) : new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }).translate(0, 0, -T / 2).rotateY(Math.PI / 2);
    const m = new THREE.Mesh(geo, mats[i % mats.length]); m.castShadow = brick; m.receiveShadow = brick; m.position.set(x, y0 + b.mid[1], b.mid[0]); if (!brick) { m.renderOrder = 2; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edge)); m.visible = false; } o.add(m);
    if (b.stays) { if (!brick) moving.push({ m, stays: true }); return; }
    moving.push({ m, fly: paneThrown(b, { x, y0, z0: zHit, yHit, v, g, floor, r, is: brick ? 'brick' : 'glass' }), spin: [(r() - 0.5) * 7, (r() - 0.5) * 7, -(Math.sign(v) || 1) * r() * 9], at0: [x, y0 + b.mid[1], b.mid[0]] });
  });
  if (!pane.free) surround(THREE, P, o, pane, brick);
  const last = () => { const a = r() * 6.283, d = Math.abs(r() - r()) * 0.6; return { ...thrown([x, yHit + Math.sin(a) * d, zHit + Math.cos(a) * d], [v * (0.1 + 0.45 * r()), (r() - 0.35) * 2.2, (r() - 0.5) * 2.4], { g, floor, lift: 0.004 }) }; }, dust = crumbs(THREE, mats[0], brick ? 110 : 160, brick ? 0.02 : 0.011, last, r); dust.o.visible = false; o.add(dust.o);
  return { o, at(age) {
    const on = age > 0; if (whole) whole.visible = !on; dust.o.visible = on; if (on) dust.at(age);
    for (const b of moving) { if (!brick) b.m.visible = on; if (b.stays) continue; if (!on) { b.m.position.set(...b.at0); b.m.rotation.set(0, 0, 0); continue; } const q = b.fly.at(Math.max(0, age - b.fly.from)), w = Math.min(q.turn, 0.9); b.m.position.set(...q.p); b.m.rotation.set(b.spin[0] * w, b.spin[1] * w, q.down && !brick ? Math.PI / 2 + b.spin[0] * 0.02 : b.spin[2] * w); }
  } };
}

/** the wall a window is in, its frame and its sill; a brick wall needs only its coping */
function surround(THREE, P, o, { x, y0 = 0, W, H, v, run, floor = 0 }, brick) {
  const white = P.paint(0xf3f1ea), box = (dx, h, w, px, y, z, m, b = 0.008) => { const q = P.rounded(dx, h, w, b, m); q.position.set(px, y, z); q.castShadow = q.receiveShadow = true; o.add(q); };
  if (brick) return;
  const wall = P.matt(0xd9cdb8, { roughness: 0.95 }), top = y0 + H + 0.75, side = 1.15, t = 0.22, yb = floor;
  if (y0 - yb > 0.05) box(t, y0 - yb, W + 2 * side, x, yb + (y0 - yb) / 2, 0, wall);
  box(t, top - y0 - H, W + 2 * side, x, (top + y0 + H) / 2, 0, wall); for (const s of [-1, 1]) box(t, H, side, x, y0 + H / 2, s * (W / 2 + side / 2), wall);
  for (const s of [-1, 1]) { box(0.26, H + 0.12, 0.06, x, y0 + H / 2, s * (W / 2 + 0.01), white); box(0.26, 0.06, W + 0.12, x, y0 + H / 2 + s * (H / 2 + 0.01), 0, white); }
  // (the room behind it, cut open to be seen into: its floor, its far wall, a rug and a picture)
  const way = v < 0 ? -1 : 1, L = Math.min(5.2, Math.max(3.4, run || 0)), zb = -(W / 2 + side) + 0.06, cx = x + way * (L / 2 + t / 2), paper = P.matt(0xe9e2d2, { roughness: 1 });
  box(L, 0.05, W + 2 * side, cx, yb + 0.006, 0, P.M.oak, 0.004); box(L, top - yb, 0.12, cx, yb + (top - yb) / 2, zb, paper); box(L, 0.12, 0.03, cx, yb + 0.09, zb + 0.075, white, 0.004);
  box(0.95, 0.62, 0.03, cx + way * 0.2, yb + 1.55, zb + 0.08, P.matt(0x3b332c)); box(0.83, 0.5, 0.032, cx + way * 0.2, yb + 1.55, zb + 0.083, P.matt(0x7fa3b8)); box(1.5, 0.42, 0.5, cx + way * 0.25, yb + 0.25, zb + 0.34, P.matt(0x48786a), 0.06); box(1.5, 0.5, 0.16, cx + way * 0.25, yb + 0.62, zb + 0.18, P.matt(0x48786a), 0.06);
  box(0.4, 0.05, W + 0.3, x - way * 0.06, y0 - 0.05, 0, P.M.concrete); box(t + 0.1, 0.07, W + 2 * side + 0.1, x, top + 0.03, 0, P.M.concrete);
}
/** two fronts meeting: the glass and the trim out of them, and a little steam after */
export function crashBang(THREE, c, g) {
  const o = new THREE.Group(), B = crashBits(c, { g }), geo = new THREE.TetrahedronGeometry(1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const sets = [true, false].map((glass) => { const list = B.filter((b) => b.glass === glass), m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: glass ? 0xcfeaf3 : 0x2b2f36, roughness: glass ? 0.1 : 0.6, metalness: glass ? 0.1 : 0.4 }), list.length); m.castShadow = true; m.frustumCulled = false; o.add(m); return { m, list }; });
  const steam = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: 0xe9ecee, transparent: true, opacity: 0, depthWrite: false })); m.userData.a = i * 2.4; o.add(m); return m; });
  return { o, at(age) {
    o.visible = age > 0; if (age <= 0) return;
    for (const { m, list } of sets) { list.forEach((b, i) => { const q = b.at(age); E.set(q.turn * 11 + i, q.turn * 8, i); M.compose(V.set(...q.p), Q.setFromEuler(E), S.set(b.size, b.size * (b.glass ? 0.3 : 0.7), b.size)); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; }
    steam.forEach((m, i) => { const u = clamp(age / 2 - i * 0.04, 0, 1); m.material.opacity = 0.17 * Math.sin(Math.PI * Math.min(1, u * 1.1)); m.scale.setScalar(0.22 + 0.5 * u); m.position.set(c.p[0] + Math.cos(m.userData.a) * 0.4, c.p[1] + 0.9 + u * 1.1, Math.sin(m.userData.a) * 0.5); });
  } };
}
