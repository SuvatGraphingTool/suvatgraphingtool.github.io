// race.js — four things let go together down a ramp: a marble, a bowling ball, a solid roller, a hoop. The gate that
// holds them is lifted by the string through the ring over it.
import { smooth, mix } from '../stage.js';
import { GATE, gateUp } from '../../wonder2d/race.js';

export function race(K) {
  const { THREE, M, mesh, at, span } = K, group = new THREE.Group();
  const LIFT = 0.10, tilt = new THREE.Group(), deck = K.prop('ramp'), out = K.prop('runout'); tilt.add(deck); tilt.position.y = out.position.y = LIFT; group.add(tilt, out);
  // it stands on two trestles, whose legs are as long as the tilt asks
  const legs = []; for (const s of [-3.35, -1.75]) { const T = new THREE.Group(), L = []; for (const z of [-0.66, 0.66]) for (const k of [-1, 1]) { const q = mesh(new THREE.CylinderGeometry(0.024, 0.028, 1, 14), M.oak); T.add(q); L.push([q, z, k]); } const bar = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.32, 12).rotateX(Math.PI / 2), M.steel); T.add(bar); group.add(T); legs.push({ s, T, L, bar }); }
  // the gate: a striped board across the lanes, sliding between two posts
  const posts = K.prop('gateposts'), gate = K.prop('gatebar'); tilt.add(posts, gate);
  // the four: how each is turned is seen by its own marks
  const lane = { marble: 0.57, ball: 0.19, log: -0.19, hoop: -0.57 }, set = {}; const glass = new THREE.MeshPhysicalMaterial({ color: 0xe0218a, emissive: 0x6b0b3f, roughness: 0.08, clearcoat: 1, envMapIntensity: 1.4 });
  { const g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(1, 40, 30), glass)); const t = mesh(new THREE.TorusGeometry(0.985, 0.13, 12, 48), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); t.rotation.y = 0.5; g.add(t); set.marble = g; }
  { const g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.MeshPhysicalMaterial({ color: 0x1546b4, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6 }))); for (const [a, b] of [[0.0, 0.62], [0.26, 0.62], [0.13, 0.30]]) { const h = mesh(new THREE.CircleGeometry(0.12, 24), M.rubber, false), d = new THREE.Vector3(Math.cos(a), b, Math.sin(a) + 0.5).normalize(); h.position.copy(d).multiplyScalar(1.005); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); g.add(h); } const t = mesh(new THREE.TorusGeometry(0.985, 0.035, 10, 72), M.white); g.add(t); set.ball = g; }
  { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(1, 1, 2.2, 56).rotateX(Math.PI / 2), M.oak)); for (const s of [-1, 1]) { g.add(at(mesh(new THREE.CylinderGeometry(1.012, 1.012, 0.12, 56).rotateX(Math.PI / 2), M.brass), 0, 0, s * 0.95)); const b = mesh(new THREE.BoxGeometry(1.7, 0.20, 0.02), M.red); b.position.z = s * 1.105; g.add(b); } set.log = g; }
  { const g = new THREE.Group(); g.add(mesh(new THREE.LatheGeometry([[0.90, -0.22], [1, -0.22], [1, 0.22], [0.90, 0.22], [0.90, -0.22]].map(([a, b]) => new THREE.Vector2(a, b)), 96).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd5dade, roughness: 0.22, metalness: 1, side: THREE.DoubleSide }))); for (let i = 0; i < 3; i++) { const b = mesh(new THREE.CylinderGeometry(0.985, 1.008, 0.0, 3), M.red); void b; const p = mesh(new THREE.TorusGeometry(1.004, 0.012, 8, 14, 0.36), M.red); p.scale.z = 17; p.rotation.z = (i * 2 * Math.PI) / 3; g.add(p); } set.hoop = g; }
  for (const g of Object.values(set)) group.add(g);

  function update(f, t, o) {
    const th = f.th * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), go = o.armed ? 0 : t, on = (d, n = 0) => (d <= f.L ? [-(f.L - d) * c + n * s, LIFT + (f.L - d) * s + n * c] : [d - f.L, LIFT + n]);
    tilt.rotation.z = -th; for (const L of legs) { const [x, y] = [L.s * c, LIFT - L.s * s - 0.085 * c]; for (const [q, z, k] of L.L) span(q, [x + k * 0.20 * Math.max(0.5, y), 0, z * 1.05], [x, y, z]); L.bar.position.set(x + 0.10, y * 0.45, 0); L.bar.visible = y > 0.25; }
    for (const b of f.lanes) { const g = set[b.key], d = b.s(go), p = on(d, b.R); g.position.set(p[0], p[1], lane[b.key]); g.scale.setScalar(b.R); g.rotation.z = -d / b.R - (d <= f.L ? th : th * 0); }
    posts.position.set(-(f.L - GATE.d), 0, 0); gate.position.set(-(f.L - GATE.d), 0.006 + gateUp(f, t, o.armed, o.tug || 0), 0);
  }
  const camera = (f, t, o) => {
    // from the side and well above, so that no lane hides the next; along with the first two; and at the line, square to it, on the gap they leave
    const lead = f.lanes[1], th = f.th * Math.PI / 180, lx = o.armed ? 0 : Math.min(0, -(f.L - lead.s(t)) * Math.cos(th)), ly = -lx * Math.tan(th), up = LIFT + f.L * Math.sin(th), a = { pos: [-5.0, up + 2.0, 4.0], at: [-2.05, 0.62 * up + 0.30, -0.10], fov: 39, reach: 3.4 }, b = { pos: [lx - 0.30, ly + 2.55, 2.75], at: [lx - 0.30, ly + 0.12, -0.10] };
    if (o.wide === true || o.armed) return a; const u = smooth(t, f.wait + 0.05 * lead.T, f.wait + 0.62 * lead.T); return { pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u), fov: 37, reach: 3.2, focus: mix([-1.4, 0, 0], [lx - 0.3, 0, 0], u) };
  };
  return { group, update, camera };
}
