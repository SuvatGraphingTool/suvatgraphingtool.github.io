// block.js — two blocks over two air guns, fired by one lever: one hit in the middle, one hit off it.
import { clamp, smooth, mix } from '../stage.js';

export function block(K) {
  const { THREE, M, mesh, at } = K, group = new THREE.Group(), who = K.person({ look: 'a' }); group.add(who.group);
  // (pale new pine, and steel that is seen as steel against the panelling)
  const pine = K.std({ color: 0xe2b878, roughness: 0.7 }), steel = K.std({ color: 0xb4bcc4, roughness: 0.38, metalness: 0.35 }), make = (name) => { const q = K.prop(name); q.traverse((m) => { if (m.isMesh) m.material = m.material === K.PM.steel ? steel : name === 'billet' && m.material === K.PM.oak ? pine : m.material; }); return q; };
  const X = [-0.62, 0.22], guns = X.map((x) => { const q = make('airgun'); q.position.x = x; group.add(q); return q; }), tank = K.prop('airtank'); tank.position.set(-0.20, 0, -0.78); { const dial = mesh(new THREE.CircleGeometry(0.047, 40), K.std({ color: 0xf6f3ea, roughness: 0.6 }), false); dial.position.set(0, 0.535, 0.036); const hand = mesh(new THREE.PlaneGeometry(0.006, 0.040), M.red, false); hand.position.set(0.012, 0.549, 0.038); hand.rotation.z = -0.7; tank.add(dial, hand); } group.add(tank);
  // black hose from the tank to each gun, and from the lever's valve
  const hose = (...p) => { const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), 60, 0.0125, 12), M.rubber); group.add(m); }; for (const x of X) hose([-0.20, 0.445, -0.78], [x - 0.12, 0.30, -0.62], [x - 0.26, 0.10, -0.30], [x - 0.22, 0.15, -0.04], [x - 0.11, 0.15, 0]);
  const LV = [0.88, 0.26], stand = K.prop('lever'), arm = K.prop('lever_arm'); stand.position.set(LV[0], 0, LV[1]); arm.position.set(LV[0], 0.32, LV[1]); group.add(stand, arm); hose([-0.20, 0.445, -0.78], [0.25, 0.20, -0.66], [0.70, 0.03, -0.30], [LV[0] - 0.02, 0.05, LV[1] - 0.10]);
  const blocks = X.map(() => { const q = make('billet'); group.add(q); return q; });
  // where each has just been, as a camera with a flash would have it: the same heights for both
  const NG = 4, ghosts = X.map(() => Array.from({ length: NG }, () => { const q = make('billet'); q.traverse((o) => { if (!o.isMesh) return; o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.42; o.material.depthWrite = false; o.castShadow = false; }); group.add(q); return q; }));
  // splinters out of the hole it goes in by, and a puff of the gun's air
  const chips = X.map((x, j) => Array.from({ length: 12 }, (_, i) => { const a = i * 2.4 + j, q = mesh(new THREE.BoxGeometry(0.007, 0.005, 0.022 + 0.012 * (i % 3)), pine, false); q.userData = { v: [Math.cos(a) * (0.35 + 0.1 * (i % 4)), 0.4 + 0.22 * (i % 5), Math.sin(a) * (0.35 + 0.1 * (i % 3))], w: [i, i * 1.7, i * 0.6] }; group.add(q); return q; }));
  // the puff of air each gun lets go, out sideways under the block, and the slug itself, a brass end in the underside
  const N = 48, px = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = Math.hypot(i - 23.5, j - 23.5) / 23.5, k = 4 * (j * N + i); px[k] = px[k + 1] = px[k + 2] = 255; px[k + 3] = 255 * Math.max(0, 1 - r) ** 1.6; } const soft = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); soft.magFilter = soft.minFilter = THREE.LinearFilter; soft.needsUpdate = true;
  const puffs = X.map((x) => Array.from({ length: 14 }, (_, i) => { const q = mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: soft, color: 0xf4f7fa, transparent: true, opacity: 0, depthWrite: false }), false); q.userData = { a: i * 2.4, k: 0.55 + 0.45 * ((i * 7) % 5) / 4, x }; group.add(q); return q; }));
  blocks.forEach((q, i) => { const s = mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.010, 20), M.brass || K.PM.brass, false); s.userData.i = i; q.add(s); q.userData.slug = s; });
  group.add(K.chalk('block', -3.75, -3.0, 0.48));
  let grab = { x: 0.27, y: 0.96, z: 0.08 };

  function update(f, t, o) {
    const go = o.armed ? 0 : t, y = f.base + f.rise(go), xs = [X[0], X[1] + f.off], an = [0, -f.turn(go)]; grab = { x: xs[1], y: f.base, z: 0.08 };
    blocks.forEach((q, i) => { q.position.set(xs[i], y, 0); q.rotation.z = an[i]; });
    ghosts.forEach((G, i) => G.forEach((q, j) => { const tj = f.fire + (f.ghosts?.[j] ?? [0.08, 0.20, 0.35, 0.55][j]) * (f.tMax - f.fire); q.visible = go > f.fire && f.rise(go) - f.rise(tj) > 0.13; if (q.visible) { q.position.set(xs[i], f.base + f.rise(tj), -0.002 * (j + 1)); q.rotation.z = i ? -f.turn(tj) : 0; } }));
    const s = go > f.fire ? f.clock(go) : -1; chips.forEach((A, i) => A.forEach((q) => { const { v, w } = q.userData, hy = f.shelf + v[1] * s - 4.9 * s * s; q.visible = s > 0; if (q.visible) { q.position.set(X[i] + v[0] * s, Math.max(0.004, hy), v[2] * s); const e = hy > 0.004 ? s * 14 : 0; q.rotation.set(w[0] * e, w[1] * e, w[2] * e); } }));
    blocks.forEach((q, i) => { q.userData.slug.position.set(i ? -f.off : 0, -f.h / 2 - 0.002, 0); q.userData.slug.visible = go > f.fire; });
    { const u = clamp((go - f.fire + 0.02) / 0.75, 0, 1); puffs.forEach((A) => A.forEach((q) => { const { a, x, k } = q.userData, r = (0.03 + 0.24 * u ** 0.6) * k; q.visible = u > 0 && u < 1; q.position.set(x + r * Math.cos(a), f.shelf + 0.03 + 0.07 * u * k, r * 0.7 * Math.sin(a)); q.scale.setScalar(0.06 + 0.09 * u); q.material.opacity = 0.6 * (1 - u) ** 1.3; })); }
    // the lever goes over, the guns fire; then the one who pulled it looks up after them
    const pull = smooth(go, 0.12, f.fire), th = mix(0.40, -0.14, pull); arm.rotation.z = -th; const tip = [LV[0] + Math.sin(th) * 0.70, 0.32 + Math.cos(th) * 0.70, LV[1]], up = smooth(go, f.fire + 0.1, f.fire + 0.9), px = 1.34;
    who.pose({ at: [px, -0.02], yaw: -Math.PI / 2 + 0.12, now: o.now, lean: 0.10 + 0.10 * pull * (1 - up) - 0.05 * up, twist: -0.10, hips: { y: -0.03 - 0.02 * pull, z: 0.02 * pull }, look: o.armed ? [xs[1], f.base, 0] : [mix(xs[1], -0.2, up), y, 0],
      hand: { L: { fist: true, at: tip, dir: [-1, 0, 0.05], back: [0, 0.2, 1], pole: [0.6, -0.8, 0.5] }, R: { at: mix([px - 0.04, 0.86, -0.30], [px - 0.30, 1.34, -0.30], up), dir: mix([-0.1, -1, 0], [-0.55, 0.80, 0], up), pole: [0.4, -1, -0.5] } }, feet: { L: [0.13, 0, 0.12, 0.2], R: [-0.13, 0, -0.12, -0.2] } });
  }
  const camera = (f, t, o) => {
    const a = { pos: [0.60, 1.55, 4.50], at: [0.27, 1.21, 0], fov: 36, reach: 2.2 }, b = { pos: [0.50, 1.52, 4.62], at: [0.26, 1.24, 0], fov: 36, reach: 2.4 }; if (o.wide === true) return { pos: [1.1, 1.9, 5.8], at: [0, 1.5, 0], fov: 38, reach: 3 };
    const u = o.armed ? 0 : smooth(t, f.fire - 0.2, f.fire + 1.2); return { ...a, pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u) };
  };
  void at; void clamp; void guns;
  return { group, update, camera, who, grip: () => grab, plane: () => ({ p: [0, 0, 0.08], n: [0, 0, 1] }) };
}
