// person.js — the person in an experiment (modelled by tools/blender/person.py), and how they are posed.
//
// Nothing is keyframed. A pose is said as where things are (the feet, the hips, what the hands hold, what the eyes
// follow) and the joints are worked out from that, so hands stay on what they hold however the student moves it, and
// every pose is a function of the moment alone: the clock can be taken anywhere.
//
// Metres; they face +Z before `yaw`; L is their left (+X). Hand targets are where the palm is, in the world.
const LOOKS = {
  a: { hair: 'long', skin: 0xdba184, top: 0xc24a34, trousers: 0x2c3650, hairCol: 0x33231a, band: 0xf2c14e, eye: 0x4a3424 },
  b: { hair: 'short', skin: 0x9a6646, top: 0x2f6f8f, trousers: 0x3a3a40, hairCol: 0x1c1512, band: 0x000000, eye: 0x2c1c12 },
  c: { hair: 'short', skin: 0xe2ab8c, top: 0xe0a02e, trousers: 0x2f3b4c, hairCol: 0x5a3820, band: 0x000000, eye: 0x4c6a7c },
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function makePerson(THREE, pack, { look = 'a', height = 1.75 } = {}) {
  const K = LOOKS[look] || LOOKS.a, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
  const group = new THREE.Group(), S = height / 1.75; group.scale.setScalar(S);
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const MAT = {
    skin: std({ color: K.skin, roughness: 0.5 }), lip: std({ color: new THREE.Color(K.skin).multiply(new THREE.Color(0xd98478)), roughness: 0.4 }), top: std({ color: K.top, roughness: 0.92 }), trousers: std({ color: K.trousers, roughness: 0.9 }),
    shoe: std({ color: 0xf0eee8, roughness: 0.6 }), sole: std({ color: 0xfafaf6, roughness: 0.7 }), hair: std({ color: K.hairCol, roughness: 0.5 }), band: std({ color: K.band, roughness: 0.7 }),
    eye: std({ color: 0xf2efe9, roughness: 0.12 }), iris: std({ color: K.eye, roughness: 0.1 }), pupil: std({ color: 0x080606, roughness: 0.05 }),
  };
  // ── the skeleton, as it stands in the model
  const bones = pack.bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; return o; }), B = {}, REST = {};
  pack.bones.forEach((b, i) => {
    const m = new THREE.Matrix4().fromArray(b.inverse).invert(), p = V(), q = Q(), s = V(); m.decompose(p, q, s);
    B[b.name] = bones[i]; REST[b.name] = { p, q, parent: b.parent < 0 ? null : pack.bones[b.parent].name };
  });
  pack.bones.forEach((b, i) => {
    const r = REST[b.name], par = r.parent && REST[r.parent];
    r.lq = par ? par.q.clone().invert().multiply(r.q) : r.q.clone(); r.lp = par ? r.p.clone().sub(par.p).applyQuaternion(par.q.clone().invert()) : r.p.clone();
    (par ? B[r.parent] : group).add(bones[i]);
  });
  const HANDS = {}; const skel = new THREE.Skeleton(bones, pack.bones.map((b) => new THREE.Matrix4().fromArray(b.inverse)));
  for (const p of pack.parts) {
    if ((p.name === 'hair_short' && K.hair !== 'short') || ((p.name === 'hair_long' || p.name === 'hair_band') && K.hair !== 'long')) continue;
    // (the armpits were modelled with the arms down: lifted, they are not that dark)
    if (p.name === 'top' && p.geometry.attributes.color && !p.geometry.userData.lit) { const c = p.geometry.attributes.color; for (let i = 0; i < c.count; i++) if (c.getY(i) < 0.62) { const u = 0.62 + (c.getY(i) - 0.62) * 0.25; c.setXYZ(i, Math.max(c.getX(i), u), u, u); } c.needsUpdate = true; p.geometry.userData.lit = true; }
    const m = new THREE.SkinnedMesh(p.geometry, MAT[p.material] || MAT.top); m.bind(skel, new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; group.add(m); if (/^(hand|fist)_/.test(p.name)) { HANDS[p.name] = m; m.visible = p.name.startsWith('hand'); }
  }
  // each limb's own direction and length, at rest
  const END = { spine: 'chest', chest: 'neck', neck: 'head', clavL: 'armL', clavR: 'armR', armL: 'foreL', armR: 'foreR', foreL: 'handL', foreR: 'handR', legL: 'shinL', legR: 'shinR', shinL: 'footL', shinR: 'footR' };
  for (const [a, b] of Object.entries(END)) { const d = REST[b].p.clone().sub(REST[a].p); REST[a].len = d.length(); REST[a].dir = d.normalize().applyQuaternion(REST[a].q.clone().invert()); }
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? 1 : -1, ax = REST['fore' + s].dir.clone().applyQuaternion(REST['fore' + s].q), th = V(0, 0, 1); th.addScaledVector(ax, -th.dot(ax)).normalize();
    const h = REST['hand' + s], inv = h.q.clone().invert(); h.dir = ax.clone().applyQuaternion(inv); h.thumb = th.clone().applyQuaternion(inv); h.back = V().crossVectors(th, ax).multiplyScalar(-k).normalize().applyQuaternion(inv);
  }
  const W = {}, P = {};     // each bone's turn and place now
  const place = (n) => { const r = REST[n], par = r.parent; if (!par) return; P[n] = r.lp.clone().applyQuaternion(W[par]).add(P[par]); };
  const set = (n, q) => { W[n] = q; const par = REST[n].parent; B[n].quaternion.copy(par ? W[par].clone().invert().multiply(q) : q); };
  const natural = (n) => W[REST[n].parent].clone().multiply(REST[n].lq);
  const aim = (n, d) => { const c = natural(n), cur = REST[n].dir.clone().applyQuaternion(c); set(n, Q().setFromUnitVectors(cur, d.clone().normalize()).multiply(c)); };
  const turn = (n, x, y, z, basis) => { const e = Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); set(n, basis.clone().multiply(e).multiply(basis.clone().invert()).multiply(natural(n))); };
  function limb(a, b, end, goal, pole) {
    place(a); const l1 = REST[a].len, l2 = REST[b].len, d = goal.clone().sub(P[a]); let r = d.length(); const max = (l1 + l2) * 0.9985; if (r > max) { d.multiplyScalar(max / r); r = max; } r = Math.max(r, Math.abs(l1 - l2) + 0.01);
    const u = d.clone().normalize(), pl = pole.clone().addScaledVector(u, -pole.dot(u)); if (pl.lengthSq() < 1e-6) pl.set(0, 0, 1); pl.normalize();
    const c = clamp((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), -1, 1), k = u.clone().multiplyScalar(l1 * c).addScaledVector(pl, l1 * Math.sqrt(1 - c * c));
    aim(a, k); place(b); aim(b, P[a].clone().add(d.clone().normalize().multiplyScalar(r)).sub(P[b])); place(end);
  }
  /** Pose them. All of it optional but `at`:
      at [x, z] or [x, y, z] where they stand; yaw; hips { x, y, z } moved from standing (y down is a crouch); lean (forward +), side, twist (radians);
      look: a point in the world; hand: { L, R } each { at, dir?, back?, pole?, fist? (shut round a bar 3 cm out of the palm) } or a point; feet: { L, R } each [x, y, z, yaw?, pitch?] from `at`, before yaw; now for breath. */
  function pose(o) {
    const k = 1 / S, w3 = (p) => (Array.isArray(p) ? V(...p) : p.clone()).multiplyScalar(k), yaw = Q().setFromAxisAngle(V(0, 1, 0), o.yaw || 0);
    const at = o.at.length === 2 ? V(o.at[0], 0, o.at[1]) : V(...o.at); at.multiplyScalar(k);
    const br = Math.sin((o.now || 0) / 1000 * 1.65), sw = Math.sin((o.now || 0) / 1000 * 0.6), life = o.still ? 0 : 1;
    const h = o.hips || {}; P.hips = V(h.x || 0, REST.hips.p.y + (h.y || 0) - 0.012, (h.z || 0) + sw * 0.004 * life).applyQuaternion(yaw).add(at);
    B.hips.position.copy(P.hips); const basis = yaw, tilt = o.lean || 0;
    set('hips', yaw.clone().multiply(Q().setFromEuler(new THREE.Euler((o.hipTilt ?? tilt * 0.35), (o.twist || 0) * 0.25, (o.side || 0) * 0.3, 'YXZ'))).multiply(REST.hips.q));
    place('spine'); turn('spine', tilt * 0.35, (o.twist || 0) * 0.35, (o.side || 0) * 0.35, basis); place('chest'); turn('chest', tilt * 0.30 + br * 0.008 * life, (o.twist || 0) * 0.4, (o.side || 0) * 0.35, basis);
    // the head: towards what is looked at, as far as a neck goes
    place('neck'); const body = basis.clone(); let hy = 0, hp = 0;
    if (o.look) { place('neck'); const e = w3(o.look).sub(P.neck.clone().add(V(0, 0.17, 0))).applyQuaternion(body.clone().invert()); hy = clamp(Math.atan2(e.x, e.z) - (o.twist || 0), -1.15, 1.15); hp = clamp(-Math.atan2(e.y, Math.hypot(e.x, e.z)), -0.75, 0.6); }
    if (o.nod) hp += o.nod; const tw = o.twist || 0;
    turn('neck', hp * 0.4 - tilt * 0.55, hy * 0.4, -(o.side || 0) * 0.4 + (o.cock || 0) * 0.4, basis); place('head'); turn('head', hp * 0.6 - tilt * 0.45, hy * 0.6, -(o.side || 0) * 0.6 + (o.cock || 0) * 0.6, basis); void tw;
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, c = 'clav' + s, a = 'arm' + s, f = 'fore' + s, hn = 'hand' + s; place(c); set(c, natural(c)); place(a);
      const g = o.hand?.[s], t = g ? (Array.isArray(g) || g.isVector3 ? { at: g } : g) : null;
      if (HANDS['fist_' + s]) { HANDS['fist_' + s].visible = !!t?.fist; HANDS['hand_' + s].visible = !t?.fist; }
      const rest = V(sg * (0.235 + 0.004 * sw * life), 0.80, 0.045).add(V(0, REST.hips.p.y ? h.y || 0 : 0, 0)).applyQuaternion(yaw).add(at);
      const goal = t?.at ? w3(t.at) : rest;
      // the shoulder gives a little towards a far or a high hand
      const reach = goal.clone().sub(P[a]), up = clamp(reach.y / 0.5, 0, 1), fw = reach.clone().applyQuaternion(basis.clone().invert());
      turn(c, 0, sg * -clamp(fw.z / 0.55, -0.2, 1) * 0.22, sg * (up * 0.30 + 0.02), basis); place(a);
      const dir = t?.dir ? V(...t.dir).normalize() : null, wrist = goal.clone(); if (t?.at) wrist.addScaledVector(dir || reach.clone().normalize(), -0.075);
      const pole = (t?.pole ? V(...t.pole) : V(sg * 0.55, -0.75, -0.55)).applyQuaternion(yaw); limb(a, f, hn, wrist, pole);
      if (dir || t?.back) {
        // the hand laid as asked: fingers along dir, its back towards back
        const D = dir || REST[hn].dir.clone().applyQuaternion(natural(hn)), bk = t.back ? V(...t.back) : REST[hn].back.clone().applyQuaternion(natural(hn)); bk.addScaledVector(D, -bk.dot(D)).normalize();
        const m = (x, y) => new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y)), r = Q().setFromRotationMatrix(m(D, bk)), r0 = Q().setFromRotationMatrix(m(REST[hn].dir, REST[hn].back)); r.multiply(r0.invert());
        // a hand is turned over by the whole forearm, and a little by the upper arm, not by the wrist
        const u = P[hn].clone().sub(P[f]).normalize(), dq = r.clone().multiply(natural(hn).invert()); let tw = 2 * Math.atan2(dq.x * u.x + dq.y * u.y + dq.z * u.z, dq.w); if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI;
        const ua = P[f].clone().sub(P[a]).normalize(); W[a].premultiply(Q().setFromAxisAngle(ua, tw * 0.28)); W[f].premultiply(Q().setFromAxisAngle(u, tw * 0.68)); set(a, W[a]); set(f, W[f]); set(hn, r);
      } else set(hn, natural(hn));
      const l = 'leg' + s, n = 'shin' + s, ft = 'foot' + s, F = o.feet?.[s] || [sg * 0.115, 0, 0]; const fq = yaw.clone().multiply(Q().setFromEuler(new THREE.Euler(F[4] || 0, F[3] ?? sg * 0.12, 0, 'YXZ')));
      const ank = V(F[0], F[1] + REST[ft].p.y, F[2] - 0.022).applyQuaternion(yaw).add(at); limb(l, n, ft, ank, V(sg * 0.12, 0, 1).applyQuaternion(yaw)); set(ft, fq.clone().multiply(REST[ft].q));
    }
    // (the hips carry the whole chain; every other bone keeps its own place on its parent)
    for (const b of pack.bones) if (b.parent >= 0) B[b.name].position.copy(REST[b.name].lp);
    group.updateMatrixWorld(true); return P;
  }
  const eyes = () => P.head.clone().add(V(0, 0.105, 0)).multiplyScalar(S);
  return { group, pose, eyes, materials: MAT, P, scale: S };
}
