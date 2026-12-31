// stack.js — a little rubber ball on a basketball, held in a clamp on a pole, and let go together.
import { smooth, mix } from '../stage.js';
import { heldAt, POLE } from '../../wonder2d/stack.js';

export function stack(K) {
  const { THREE, mesh, at } = K, group = new THREE.Group();
  // the pole it is dropped from, the collar that slides on it, and the two jaws that hold the ball under its middle (a small pair for the little one alone)
  const collar = new THREE.Group(), pair = (n) => [1, -1].map((s) => { const q = new THREE.Group(), j = K.prop(n); j.scale.z = s; q.add(j); q.position.x = 0.265; collar.add(q); return q; }), jaws = pair('jaw'), small2 = pair('jawlet'); collar.add(K.prop('sleeve')); collar.position.x = POLE; group.add(K.prop('pillar'), collar);
  const big = new THREE.Group(), body = K.prop('ball'), orange = K.std({ color: 0xc9601f, roughness: 0.62 }), seam = K.std({ color: 0x17120f, roughness: 0.8 }); body.traverse((o) => { if (o.isMesh) o.material = o.material === K.PM.rubber ? seam : orange; }); const inside = new THREE.Group(); inside.add(body); big.add(inside); group.add(big);
  const small = mesh(new THREE.SphereGeometry(0.034, 36, 24), new THREE.MeshPhysicalMaterial({ color: 0x18a5c4, roughness: 0.25, clearcoat: 0.8 })); group.add(small);
  // a brass pole marked in metres, to see how high it goes
  const pole = new THREE.Group(); pole.add(at(mesh(new THREE.CylinderGeometry(0.014, 0.014, 7.2, 14), K.M.brass), 0, 3.6, 0), at(mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.03, 36), K.M.dark), 0, 0.015, 0)); for (let i = 1; i <= 7; i++) pole.add(at(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 28), i % 2 ? K.M.red : K.M.brass), 0, i, 0)); pole.position.set(0.95, 0, -0.35); group.add(pole, K.chalk('stack', 3.2, -3.0, -0.35));
  function update(f, t, o) {
    const go = o.armed ? 0 : t, y = Math.max(f.y(go), 0), Y = f.Y(go), q = f.squash(go), R = f.R, r = f.r, two = !!f.both; big.visible = two;
    const sb = 1 - 0.13 * q.big, ss = 1 - 0.22 * q.small; big.scale.set(1 / Math.sqrt(sb), sb, 1 / Math.sqrt(sb)); big.position.set(0, Y + R * sb, 0); inside.rotation.set(0.35, 0.5 + 0.12 * Math.max(0, go - f.t2), 0.2);
    small.scale.set(1 / Math.sqrt(ss), ss, 1 / Math.sqrt(ss)); small.position.set(0, (go > f.t1 && go < f.t2 && two ? 2 * R * sb : y) + r * ss, 0);
    collar.position.y = heldAt(f); const open = o.armed ? 0.06 * (o.tug || 0) : 0.06 + 0.94 * smooth(go, f.start - 0.08, f.start + 0.03); jaws.forEach((q, i) => { q.visible = two; q.rotation.y = (i ? -1 : 1) * 1.05 * open; }); small2.forEach((q, i) => { q.visible = !two; q.rotation.y = (i ? -1 : 1) * 1.05 * open; });
  }
  const camera = (f, t, o) => {
    const a = { pos: [1.35, 1.50, 3.75], at: [-0.02, 1.12, -0.1], fov: 35, reach: 2.3 }, b = { pos: [0.62, 0.40, 1.55], at: [0.03, 0.27, 0], fov: 34, reach: 1.6 }, c = { pos: [2.1, 1.15, 7.0], at: [0.35, 0.66 * f.reach + 0.10, -0.2], fov: 38 + 7.2 * Math.max(0, f.reach - 2.6), reach: 4.2 };
    c.at[1] = Math.max(c.at[1], 1.35); c.fov = Math.min(c.fov, 70);
    if (o.wide === true) return c; if (o.armed) return a; const u = smooth(t, f.start + 0.1, f.t1), v = smooth(t, f.t2 - 0.1, f.t2 + 0.7), mixC = (p, q, k) => ({ pos: mix(p.pos, q.pos, k), at: mix(p.at, q.at, k), fov: p.fov + (q.fov - p.fov) * k, reach: p.reach + (q.reach - p.reach) * k }); return mixC(mixC(a, b, u), c, v);
  };
  return { group, update, camera, plane: () => ({ p: [0, 0, 0], n: [0, 0, 1] }) };
}
