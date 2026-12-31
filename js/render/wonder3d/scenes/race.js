// race.js — four things let go together down a ramp: a marble, a bowling ball, a solid roller, a hoop.
import { smooth, mix } from '../stage.js';

export function race(K) {
  const { THREE, M, mesh, at, span } = K, group = new THREE.Group(), who = K.person({ look: 'a' }); group.add(who.group);
  const LIFT = 0.10, tilt = new THREE.Group(), deck = K.prop('ramp'), out = K.prop('runout'); tilt.add(deck); tilt.position.y = out.position.y = LIFT; group.add(tilt, out);
  // it stands on two trestles, whose legs are as long as the tilt asks
  const legs = []; for (const s of [-3.35, -1.75]) { const T = new THREE.Group(), L = []; for (const z of [-0.66, 0.66]) for (const k of [-1, 1]) { const q = mesh(new THREE.CylinderGeometry(0.024, 0.028, 1, 14), M.oak); T.add(q); L.push([q, z, k]); } const bar = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.32, 12).rotateX(Math.PI / 2), M.steel); T.add(bar); group.add(T); legs.push({ s, T, L, bar }); }
  // the gate: a red bar across the lanes on two arms, that swings up and over
  const gate = new THREE.Group(); { const bar = mesh(new THREE.BoxGeometry(0.03, 0.11, 1.56), M.red); bar.position.set(0, -0.20, 0); gate.add(bar); for (const z of [-0.80, 0.80]) { const a = mesh(new THREE.BoxGeometry(0.03, 0.30, 0.025), M.dark); a.position.set(0, -0.12, z); gate.add(a); } const h = mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.84, 18).rotateX(Math.PI / 2), M.steel); gate.add(h); } tilt.add(gate);
  // the four: how each is turned is seen by its own marks
  const lane = { marble: 0.57, ball: 0.19, log: -0.19, hoop: -0.57 }, set = {}; const glass = new THREE.MeshPhysicalMaterial({ color: 0x19c9b6, emissive: 0x0b6b60, roughness: 0.08, clearcoat: 1, envMapIntensity: 1.4 });
  { const g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(1, 40, 30), glass)); const t = mesh(new THREE.TorusGeometry(0.985, 0.13, 12, 48), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); t.rotation.y = 0.5; g.add(t); set.marble = g; }
  { const g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.MeshPhysicalMaterial({ color: 0x1546b4, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6 }))); for (const [a, b] of [[0.0, 0.62], [0.26, 0.62], [0.13, 0.30]]) { const h = mesh(new THREE.CircleGeometry(0.12, 24), M.rubber, false), d = new THREE.Vector3(Math.cos(a), b, Math.sin(a) + 0.5).normalize(); h.position.copy(d).multiplyScalar(1.005); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); g.add(h); } const t = mesh(new THREE.TorusGeometry(0.985, 0.035, 10, 72), M.white); g.add(t); set.ball = g; }
  { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(1, 1, 2.2, 56).rotateX(Math.PI / 2), M.oak)); for (const s of [-1, 1]) { g.add(at(mesh(new THREE.CylinderGeometry(1.012, 1.012, 0.12, 56).rotateX(Math.PI / 2), M.brass), 0, 0, s * 0.95)); const b = mesh(new THREE.BoxGeometry(1.7, 0.20, 0.02), M.red); b.position.z = s * 1.105; g.add(b); } set.log = g; }
  { const g = new THREE.Group(); g.add(mesh(new THREE.LatheGeometry([[0.90, -0.22], [1, -0.22], [1, 0.22], [0.90, 0.22], [0.90, -0.22]].map(([a, b]) => new THREE.Vector2(a, b)), 96).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd5dade, roughness: 0.22, metalness: 1, side: THREE.DoubleSide }))); for (let i = 0; i < 3; i++) { const b = mesh(new THREE.CylinderGeometry(0.985, 1.008, 0.0, 3), M.red); void b; const p = mesh(new THREE.TorusGeometry(1.004, 0.012, 8, 14, 0.36), M.red); p.scale.z = 17; p.rotation.z = (i * 2 * Math.PI) / 3; g.add(p); } set.hoop = g; }
  for (const g of Object.values(set)) group.add(g);
  let top = { x: -3.6, y: 0.8, z: 0.56 };

  function update(f, t, o) {
    const th = f.th * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), go = o.armed ? 0 : t, on = (d, n = 0) => (d <= f.L ? [-(f.L - d) * c + n * s, LIFT + (f.L - d) * s + n * c] : [d - f.L, LIFT + n]);
    tilt.rotation.z = -th; for (const L of legs) { const [x, y] = [L.s * c, LIFT - L.s * s - 0.085 * c]; for (const [q, z, k] of L.L) span(q, [x + k * 0.20 * Math.max(0.5, y), 0, z * 1.05], [x, y, z]); L.bar.position.set(x + 0.10, y * 0.45, 0); L.bar.visible = y > 0.25; }
    for (const b of f.lanes) { const g = set[b.key], d = b.s(go), p = on(d, b.R); g.position.set(p[0], p[1], lane[b.key]); g.scale.setScalar(b.R); g.rotation.z = -d / b.R - (d <= f.L ? th : th * 0); }
    // the gate stands just below the biggest of them, and swings up out of the way
    const open = f.gate(go), G = f.L + 0.02 - 0.19; void G; gate.position.set(-(f.L - 0.185), 0.255, 0); gate.rotation.z = 2.75 * smooth(open);
    const bar = new THREE.Vector3(-0.0, 0, 0); void bar; const top2 = on(0.185), hold = [top2[0] + 0.255 * s, top2[1] + 0.255 * c]; top = { x: on(-0.10)[0], y: on(-0.10)[1] + 0.02, z: 0.78 }, top.x += 0.12;
    // whoever lifts it stands behind the top of the ramp, both hands on its bar; then looks down after them
    const away = smooth(go, f.wait + 1.25, f.wait + 1.95), lead = f.lanes[1], q = on(Math.min(lead.s(go), f.L + 0.6), 0.1), px = hold[0] - 0.02, crouch = Math.max(0, 0.86 - hold[1]) * 0.55;
    who.pose({ at: [px, -1.20], yaw: 0.10 + 0.55 * away, now: o.now, lean: (0.20 + crouch * 0.9) * (1 - away) + 0.05, hips: { y: -0.02 - crouch * 0.55 * (1 - away), z: -0.05 * (1 - away) }, look: go < f.wait ? [hold[0] + 0.1, hold[1], 0] : [q[0], q[1], 0],
      hand: { L: { fist: away < 0.1, at: mix([hold[0] + 0.02, hold[1] + 0.03, -0.875], [px + 0.42, 1.05, -0.84], away), dir: away < 0.1 ? [-1, 0, 0.1] : [0.5, 0.2, 0.7], back: [0, 1, 0], pole: [0.8, -0.8, -0.4] }, R: { at: mix([hold[0] - 0.17, hold[1] + 0.05, -0.84], [px - 0.26, 0.92, -1.02], away), pole: [-0.8, -0.8, -0.4] } }, feet: { L: [0.13, 0, 0.05, 0.15], R: [-0.13, 0, -0.05, -0.2] } });
  }
  const camera = (f, t, o) => {
    // from the side and well above, so that no lane hides the next; along with the first two; and at the line, square to it, on the gap they leave
    const lead = f.lanes[1], th = f.th * Math.PI / 180, lx = o.armed ? 0 : Math.min(0, -(f.L - lead.s(t)) * Math.cos(th)), ly = -lx * Math.tan(th), up = LIFT + f.L * Math.sin(th), a = { pos: [-4.55, up + 2.05, 3.55], at: [-2.15, 0.62 * up + 0.05, -0.10], fov: 37, reach: 3.4 }, b = { pos: [lx - 0.30, ly + 2.55, 2.75], at: [lx - 0.30, ly + 0.12, -0.10] };
    if (o.wide === true || o.armed) return a; const u = smooth(t, f.wait + 0.05 * lead.T, f.wait + 0.62 * lead.T); return { pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u), fov: 37, reach: 3.2, focus: mix([-1.4, 0, 0], [lx - 0.3, 0, 0], u) };
  };
  return { group, update, camera, who, grip: () => top, plane: () => ({ p: [0, LIFT, 0.78], n: [0, 0, 1] }) };
}
