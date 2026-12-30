// pail.js — a bucket of water swung right round, over the head of the one who swings it.
import { clamp, smooth, mix } from '../stage.js';

export function pail(K) {
  const { THREE, mesh } = K, group = new THREE.Group(), who = K.person({ look: 'a' }); group.add(who.group);
  const Z = 0.38, can = new THREE.Group(), body = K.prop('bucket'); can.add(body); group.add(can);
  // a clear bucket, so that the water can be seen where it is
  const clear = new THREE.MeshPhysicalMaterial({ color: 0xdff1f6, roughness: 0.08, transparent: true, opacity: 0.24, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide, depthWrite: false }); body.traverse((o) => { if (o.material === K.PM.steel) { o.material = clear; o.renderOrder = 3; } });
  const wet = new THREE.MeshPhysicalMaterial({ color: 0x8fd0e6, roughness: 0.04, transparent: true, opacity: 0.82, clearcoat: 1 }), full = new THREE.MeshPhysicalMaterial({ color: 0x1f8fc4, roughness: 0.05, transparent: true, opacity: 0.94, clearcoat: 1 }), top = mesh(new THREE.CylinderGeometry(0.131, 0.104, 0.172, 56), full); top.position.y = -0.358; can.add(top);
  const lumpG = new THREE.IcosahedronGeometry(0.10, 5), lump = mesh(lumpG, full); { const p = lumpG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 10, y = p.getY(i) * 10, z = p.getZ(i) * 10, k = 1 + 0.16 * Math.sin(3 * x + 1) * Math.cos(2.4 * z) + 0.12 * Math.sin(4.1 * y + 2 * x); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } lumpG.computeVertexNormals(); } group.add(lump);
  // the same water, let go: one lump that breaks into drops
  const N = 420, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), wet, N), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), seeds = Array.from({ length: N }, (_, i) => { const h = (k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); }, a = h(1) * 6.283, c = 2 * h(2) - 1, s = Math.sqrt(1 - c * c), r = Math.cbrt(h(3)); return { d: [r * s * Math.cos(a), r * c, r * s * Math.sin(a)], r: 0.005 + 0.019 * h(4) ** 3, l: 0.4 + h(5) }; }); drops.castShadow = true; drops.frustumCulled = false; group.add(drops);
  const pool = mesh(new THREE.CircleGeometry(1, 60).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x9fc9d8, roughness: 0.03, transparent: true, opacity: 0.42, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -2 }), false); { const p = pool.geometry.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.16 * Math.sin(3 * a + 1) + 0.09 * Math.sin(7 * a) + 0.05 * Math.sin(11 * a + 2); p.setXYZ(i, p.getX(i) * k, 0, p.getZ(i) * k); } } group.add(pool);
  let grab = [0, 0.5, Z];
  function update(f, t, o) {
    const go = o.armed ? 0 : t, a = f.th(go), hang = smooth(go, f.start, f.start + 0.3), stop = smooth(go, f.t3, f.t3 + 0.5), hand = [f.arm * Math.sin(a), f.y0 - f.arm * Math.cos(a), Z], w = f.om(go);
    const sway = go > f.t3 ? 0.10 * Math.exp(-(go - f.t3) * 3) * Math.sin((go - f.t3) * 9) : 0; can.position.set(...hand); can.rotation.z = a * hang + sway; const c = can.rotation.z; grab = [hand[0] + 0.33 * Math.sin(c), hand[1] - 0.33 * Math.cos(c), Z];
    const spilt = go > f.out; top.visible = !spilt; top.rotation.z = -sway * 2 - (1 - hang) * 0;
    const wet1 = !o.armed && f.soaked && go > f.land ? smooth(go, f.land, f.land + 0.12) : 0, brace = w / 8;
    who.pose({ at: [0, 0, 0], yaw: Math.PI / 2, now: o.now, lean: -0.07 * Math.sin(a) * clamp(brace * 2, 0, 1) + 0.10 * wet1, side: 0.05, twist: 0.14 * Math.sin(a), hips: { y: -0.05 - 0.02 * brace - 0.04 * wet1, z: -0.03 * Math.sin(a) }, look: wet1 ? [0.5, 0.7, 0] : [2.2, 1.45 + 0.35 * Math.max(0, -Math.cos(a)) * hang, 0.2], nod: 0.25 * wet1,
      hand: { R: { at: hand, dir: [Math.sin(a), -Math.cos(a), 0], pole: [-0.35, -0.25, 1] }, L: { at: mix([0.18, 1.02, -0.42], [0.16, 1.46, -0.16], wet1), pole: [-0.6, -0.5, -0.8] } }, feet: { L: [0.13, 0, 0.17, 0.12], R: [-0.15, 0, -0.19, -0.3] } });
    // the drops: together at first, further apart as they fall, and off the floor at the end
    drops.visible = lump.visible = spilt; pool.visible = spilt && go > f.land - 0.02;
    if (spilt) {
      const s = go - f.out, e = Math.min(go, f.land), p = f.pos(e), zc = f.soaked ? mix([Z], [0], smooth(go, f.out, f.land))[0] : Z, open = 0.09 + 0.30 * Math.min(s, 1.2), after = Math.max(0, go - f.land), vz = f.soaked ? 0.75 : 0.9;
      seeds.forEach(({ d, r, l }, i) => { let x = p.x + d[0] * open, y = p.y + d[1] * open * 1.25, z = zc + d[2] * open, k = r * (1 + 0.8 / (1 + 6 * s)); if (after > 0) { x += d[0] * vz * after * 1.6; z += d[2] * vz * after * 1.6; y += (f.soaked ? 0.5 * d[1] : 1.1 * l) * after - 4.9 * after * after; } if (y < 0.008) { y = 0.004; k *= Math.max(0, 1 - after * 1.6); } drops.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q0, new THREE.Vector3(k, y < 0.01 ? k * 0.2 : k * (1.1 + Math.min(1.4, 1.6 * s)), k))); }); drops.instanceMatrix.needsUpdate = true;
      lump.visible = after <= 0; lump.position.set(p.x, p.y, zc); lump.rotation.set(s * 1.5, s, s * 2.2); { const k = 1.05 * (1 - 0.75 * clamp(s / 0.55, 0, 1)); lump.scale.set(k * 1.15, k * (1 + 0.7 * s), k * 1.1); }
      const g = smooth(go, f.land + (f.soaked ? 0.3 : 0), f.land + (f.soaked ? 1.1 : 0.7)); pool.position.set(f.soaked ? 0.05 : p.x, 0.003, f.soaked ? 0.05 : Z); pool.scale.set(0.05 + 0.52 * g, 1, 0.04 + 0.36 * g);
    }
  }
  const camera = (f, t, o) => { const a = { pos: [0.55, 1.62, 4.9], at: [0.05, 1.36, 0], fov: 36, reach: 2.3 }, b = { pos: [0.35, 1.52, 4.75], at: [0.05, 1.30, 0], fov: 36, reach: 2.3 }, u = o.wide === true || o.armed ? 0 : smooth(t, 0.2, 1.6); return { ...a, pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u) }; };
  return { group, update, camera, who, grip: () => ({ x: grab[0], y: grab[1], z: grab[2] }), plane: () => ({ p: [0, 0, Z], n: [0, 0, 1] }) };
}
