// stack.js — a little rubber ball on a basketball, let go together.
import { clamp, smooth, mix } from '../stage.js';

export function stack(K) {
  const { THREE, mesh, at } = K, group = new THREE.Group(), who = K.person({ look: 'c' }); group.add(who.group);
  const big = new THREE.Group(), body = K.prop('ball'), orange = K.std({ color: 0xc9601f, roughness: 0.62 }), seam = K.std({ color: 0x17120f, roughness: 0.8 }); body.traverse((o) => { if (o.isMesh) o.material = o.material === K.PM.rubber ? seam : orange; }); const inside = new THREE.Group(); inside.add(body); big.add(inside); group.add(big);
  const small = mesh(new THREE.SphereGeometry(0.034, 36, 24), new THREE.MeshPhysicalMaterial({ color: 0x18a5c4, roughness: 0.25, clearcoat: 0.8 })); group.add(small);
  // a brass pole marked in metres, to see how high it goes
  const pole = new THREE.Group(); pole.add(at(mesh(new THREE.CylinderGeometry(0.014, 0.014, 7.2, 14), K.M.brass), 0, 3.6, 0), at(mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.03, 36), K.M.dark), 0, 0.015, 0)); for (let i = 1; i <= 7; i++) pole.add(at(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 28), i % 2 ? K.M.red : K.M.brass), 0, i, 0)); pole.position.set(0.95, 0, -0.35); group.add(pole, K.chalk('stack', 3.2, -3.0, -0.35));
  function update(f, t, o) {
    const go = o.armed ? 0 : t, y = Math.max(f.y(go), 0), Y = f.Y(go), q = f.squash(go), R = f.R, r = f.r, two = !!f.both; big.visible = two;
    const sb = 1 - 0.13 * q.big, ss = 1 - 0.22 * q.small; big.scale.set(1 / Math.sqrt(sb), sb, 1 / Math.sqrt(sb)); big.position.set(0, Y + R * sb, 0); inside.rotation.set(0.35, 0.5 + 0.12 * Math.max(0, go - f.t2), 0.2);
    small.scale.set(1 / Math.sqrt(ss), ss, 1 / Math.sqrt(ss)); small.position.set(0, (go > f.t1 && go < f.t2 && two ? 2 * R * sb : y) + r * ss, 0);
    // whoever drops them stands to one side, arms out, and is out of the way of what comes up
    const P0 = [-0.52, -0.42], yaw = 0.86, off = smooth(go, f.start - 0.06, f.start + 0.22), away = smooth(go, f.start + 0.1, f.start + 0.9);
    const Lh = two ? [0.055, f.h + 0.030, -0.095] : [0.10, f.h + 2 * R - 0.05, 0.10], Rh = two ? [-0.100, f.h + 0.050, 0.060] : [-0.03, f.h + 2 * R - 0.028, 0.0], Lo = [0.02, 1.10, -0.34], Ro = [-0.62, 1.12, 0.02];
    const up = small.position.y, high = clamp(up - 1.5, 0, 5), crouch = clamp((0.85 - f.h) * 0.5, 0, 0.24) * (1 - smooth(go, f.start + 0.2, f.start + 1.0));
    who.pose({ at: [P0[0] - 0.10 * away, 0, P0[1] - 0.08 * away], yaw, now: o.now, lean: 0.13 * (1 - off) + crouch * 1.3 - 0.06 * clamp(high, 0, 1), hips: { y: -0.015 - crouch * 0.8, z: -crouch * 0.5 }, look: [0, go < f.start ? f.h + 0.3 : clamp(up, 0.3, 6.5), 0],
      hand: { L: { at: mix(Lh, Lo, off), dir: off < 0.5 ? (two ? [0.25, -0.05, 0.95] : [-0.4, -0.2, 0.6]) : undefined, back: off < 0.5 && two ? [0.45, -0.75, -0.3] : undefined, pole: [0.8, -0.9, -0.3] }, R: { at: mix(Rh, Ro, off), dir: off < 0.5 ? [0.92, -0.05, 0.25] : undefined, back: off < 0.5 && two ? [-0.35, -0.8, 0.4] : undefined, pole: [-0.8, -0.9, -0.3] } },
      feet: { L: [0.15, 0, 0.06, 0.25], R: [-0.15, 0, -0.08, -0.25] } });
  }
  const camera = (f, t, o) => {
    const a = { pos: [1.35, 1.50, 3.75], at: [-0.02, 1.12, -0.1], fov: 35, reach: 2.3 }, b = { pos: [0.62, 0.40, 1.55], at: [0.03, 0.27, 0], fov: 34, reach: 1.6 }, c = { pos: [2.1, 1.15, 7.0], at: [0.35, 0.66 * f.reach + 0.10, -0.2], fov: 38 + 7.2 * Math.max(0, f.reach - 2.6), reach: 4.2 };
    c.at[1] = Math.max(c.at[1], 1.35); c.fov = Math.min(c.fov, 70);
    if (o.wide === true) return c; if (o.armed) return a; const u = smooth(t, f.start + 0.1, f.t1), v = smooth(t, f.t2 - 0.1, f.t2 + 0.7), mixC = (p, q, k) => ({ pos: mix(p.pos, q.pos, k), at: mix(p.at, q.at, k), fov: p.fov + (q.fov - p.fov) * k, reach: p.reach + (q.reach - p.reach) * k }); return mixC(mixC(a, b, u), c, v);
  };
  return { group, update, camera, who, plane: () => ({ p: [0, 0, 0], n: [0, 0, 1] }) };
}
