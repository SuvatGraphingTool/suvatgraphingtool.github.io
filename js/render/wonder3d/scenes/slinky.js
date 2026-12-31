// slinky.js — the spring that waits: a long soft spring hung from a hook, whose two fingers open when the string is pulled.
import { smooth, mix } from '../stage.js';
import { ARM } from '../../wonder2d/slinky.js';

export function slinky(K) {
  const { THREE, M, mesh, at } = K, group = new THREE.Group();
  // what it hangs from: a post with an arm, a rod down from that to the hook, its two fingers in under the top coil
  const crane = K.prop('crane'); crane.scale.x = 1.5; group.add(crane); const rod = K.rod(0.009, M.steel), body = K.prop('catch'), arm = K.prop('catcharm'), fingers = [1, -1].map((s) => { const q = new THREE.Group(), k = K.prop('finger'); k.scale.x = s; q.add(k); return q; }); group.add(rod, body, arm, ...fingers);
  // the spring: one wire wound 44 times, coloured from end to end so that each coil can be told from the next
  const N = 44, SEG = 22, SIDE = 6, R = 0.086, r = 0.0056, n = N * SEG + 1, g = new THREE.BufferGeometry(), pos = new Float32Array(n * SIDE * 3), nor = new Float32Array(n * SIDE * 3), col = new Float32Array(n * SIDE * 3), ix = [], c = new THREE.Color();
  for (let i = 0; i < n; i++) { c.setHSL((0.98 - 0.80 * (i / (n - 1)) + 1) % 1, 0.86, 0.52); for (let j = 0; j < SIDE; j++) { col.set([c.r, c.g, c.b], (i * SIDE + j) * 3); if (i < n - 1) { const a = i * SIDE + j, b = i * SIDE + ((j + 1) % SIDE); ix.push(a, a + SIDE, b, b, a + SIDE, b + SIDE); } } }
  for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3)); g.setIndex(ix);
  const coil = mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.15, side: THREE.DoubleSide })); coil.frustumCulled = false; group.add(coil);
  const wind = (f, t) => { for (let i = 0; i < n; i++) { const a = (i / SEG) * 2 * Math.PI, y = f.coil(i / (n - 1), t), cs = Math.cos(a), sn = Math.sin(a); for (let j = 0; j < SIDE; j++) { const b = (j / SIDE) * 2 * Math.PI, u = Math.cos(b), v = Math.sin(b), k = (i * SIDE + j) * 3, q = R + r * u; pos[k] = q * cs; pos[k + 1] = y + r * v; pos[k + 2] = q * sn; nor[k] = u * cs; nor[k + 1] = v; nor[k + 2] = u * sn; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  // the tennis ball that can be tied on: felt, a white seam
  const ball = new THREE.Group(), S = 0.034; { ball.add(mesh(new THREE.SphereGeometry(S, 36, 26), K.std({ color: 0xc9dc2e, roughness: 0.95 }))); const seam = []; for (let i = 0; i <= 90; i++) { const a = (i / 90) * 2 * Math.PI, y = 0.62 * Math.sin(2 * a), q = Math.sqrt(1 - y * y); seam.push(new THREE.Vector3(q * Math.cos(a), y, q * Math.sin(a)).multiplyScalar(S + 0.0002)); } ball.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam, true), 120, 0.0012, 6, true), M.white)); const th = mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 0.07, 8), M.white); th.position.y = S + 0.034; ball.add(th); } group.add(ball);
  // the shadow straight under it, that says it is in the air
  for (const [q, o] of [[0.21, 0.24], [0.16, 0.30], [0.11, 0.36]]) { const d = mesh(new THREE.CircleGeometry(q, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b0e12, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), false); d.position.y = 0.003 + 0.0006 * q; group.add(d); }
  // and the whole of it as it hung before it was let go, left faint in the air
  const g0 = g.clone(), was = mesh(g0, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.30, depthWrite: false }), false); was.frustumCulled = false; was.receiveShadow = false; group.add(was); let hung = null;

  function update(f, t, o) {
    const go = o.armed ? 0 : t; if (hung !== f) { hung = f; wind(f, 0); g0.attributes.position.copy(g.attributes.position); g0.attributes.position.needsUpdate = true; } was.visible = go > f.wait + 0.25; was.material.opacity = 0.46 * smooth(go, f.wait + 0.25, f.wait + 0.8); wind(f, go); ball.visible = f.tied; ball.position.set(0, f.base - S - 0.068, 0);
    body.position.set(0, f.h, 0); K.span(rod, [0, f.h + 0.17, 0], [0, 2.70, 0]); arm.position.set(0, f.h + ARM.up, 0); body.scale.x = arm.scale.x = -1; arm.rotation.z = ARM.dip * (o.armed ? o.tug || 0 : 1 - 0.6 * smooth(go, 0.1, 0.5));
    const open = o.armed ? 0.10 * (o.tug || 0) : 0.10 + 0.90 * smooth(go, f.wait - 0.09, f.wait + 0.04); fingers.forEach((q, i) => { q.position.set(0, f.h + 0.108, 0); q.rotation.z = (i ? -1 : 1) * 0.72 * open; });
  }
  const camera = (f, t, o) => {
    const a = { pos: [0.95, 1.80, 3.55], at: [0.10, 1.70, -0.05], fov: 40, reach: 1.5 }, b = { pos: [0.85, f.base + 0.85, 3.45], at: [0.14, f.base + 0.38, -0.02], fov: 38, reach: 1.5 };
    if (o.wide === true || o.armed) return a; const u = smooth(t, f.wait + 0.7, f.tMax - 0.6) * 0.8; return { pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u), fov: 40 - 1.5 * u, reach: 1.5 };
  };
  return { group, update, camera };
}
