// slinky.js — the spring that waits: a long soft spring hung from someone's hands, and let go.
import { smooth, mix } from '../stage.js';

export function slinky(K) {
  const { THREE, M, mesh, at } = K, group = new THREE.Group(), who = K.person({ look: 'a' }); group.add(who.group);
  // what they stand on: an oak box, so that the spring has room to hang
  const HIGH = 0.44, P0 = [-0.46, -0.36], YAW = 0.92, box = new THREE.Group(); { const w = 0.62, b = (x, y, z, a, c, d, m = M.oak) => box.add(at(mesh(new THREE.BoxGeometry(a, c, d), m), x, y, z)); b(0, HIGH - 0.02, 0, w, 0.04, w); for (const s of [-1, 1]) { for (const y of [0.09, 0.24, 0.37]) { b(0, y, s * (w / 2 - 0.03), w - 0.05, 0.125, 0.022); b(s * (w / 2 - 0.03), y, 0, 0.022, 0.125, w - 0.05); } for (const z of [-1, 1]) b(s * (w / 2 - 0.018), HIGH / 2 - 0.02, z * (w / 2 - 0.018), 0.05, HIGH - 0.04, 0.05); } box.position.set(P0[0], 0, P0[1]); box.rotation.y = YAW - 0.35; group.add(box); }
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
  let grab = [0, 2.3, 0];

  function update(f, t, o) {
    const go = o.armed ? 0 : t; if (hung !== f) { hung = f; wind(f, 0); g0.attributes.position.copy(g.attributes.position); g0.attributes.position.needsUpdate = true; } was.visible = go > f.wait + 0.25; was.material.opacity = 0.46 * smooth(go, f.wait + 0.25, f.wait + 0.8); wind(f, go); grab = [0, f.h, 0]; ball.visible = f.tied; ball.position.set(0, f.base - S - 0.068, 0);
    // both hands pinch the top coil; let go, they spring apart and stay there, and the eyes go down with the spring
    const open = smooth(go, f.wait - 0.14, f.wait + 0.12), low = smooth(go, f.wait + 0.6, f.tMax), Lp = [0.070, f.h + 0.030, -0.045], Rp = [-0.045, f.h + 0.030, 0.070], Lo = [0.115, f.h + 0.02, -0.125], Ro = [-0.125, f.h + 0.02, 0.115];
    who.pose({ at: [P0[0], HIGH, P0[1]], yaw: YAW, now: o.now, lean: 0.06 + 0.06 * low, look: [0, go < f.wait ? f.h - 0.2 : mix(f.top(go), f.base, 0.4 * low), 0.02],
      hand: { L: { at: mix(Lp, Lo, open), dir: mix([-0.55, 0.25, 0.42], [-0.28, 0.75, 0.40], open), pole: [0.9, -0.8, -0.2] }, R: { at: mix(Rp, Ro, open), dir: mix([0.42, 0.25, -0.55], [0.40, 0.75, -0.28], open), pole: [-0.9, -0.8, -0.2] } }, feet: { L: [0.11, 0, 0.03, 0.15], R: [-0.11, 0, -0.03, -0.15] } });
  }
  const camera = (f, t, o) => {
    const a = { pos: [1.35, 1.62, 4.10], at: [0.12, 1.78, -0.05], fov: 37, reach: 2.4 }, b = { pos: [1.20, f.base + 0.85, 4.35], at: [0.12, f.base + 0.27, -0.02], fov: 38, reach: 2.2 };
    if (o.wide === true || o.armed) return a; const u = smooth(t, f.wait + 0.7, f.tMax - 0.6) * 0.8; return { pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u), fov: 36 + 3.5 * u, reach: 2.4 };
  };
  return { group, update, camera, who, grip: () => ({ x: grab[0], y: grab[1], z: grab[2] }), plane: () => ({ p: [0, 0, 0], n: [0, 0, 1] }) };
}
