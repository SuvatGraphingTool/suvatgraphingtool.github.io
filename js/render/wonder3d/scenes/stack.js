// stack.js — a little rubber ball on a basketball, let go together, and caught again.
import { clamp, smooth, mix } from '../stage.js';

export function stack(K) {
  const { THREE, mesh, at } = K, group = new THREE.Group(), who = K.person({ look: 'c' }); group.add(who.group);
  const big = new THREE.Group(), body = K.prop('ball'), orange = K.std({ color: 0xc9601f, roughness: 0.62 }), seam = K.std({ color: 0x17120f, roughness: 0.8 }); body.traverse((o) => { if (o.isMesh) o.material = o.material === K.PM.rubber ? seam : orange; }); big.add(body); group.add(big);
  const small = mesh(new THREE.SphereGeometry(0.034, 36, 24), new THREE.MeshPhysicalMaterial({ color: 0x18a5c4, roughness: 0.25, clearcoat: 0.8 })); group.add(small);
  // a brass pole marked in metres, to see how high it goes
  const pole = new THREE.Group(); pole.add(at(mesh(new THREE.CylinderGeometry(0.014, 0.014, 7.2, 14), K.M.brass), 0, 3.6, 0), at(mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.03, 36), K.M.dark), 0, 0.015, 0)); for (let i = 1; i <= 7; i++) pole.add(at(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 28), i % 2 ? K.M.red : K.M.brass), 0, i, 0)); pole.position.set(0.95, 0, -0.35); group.add(pole);
  function update(f, t, o) {
    const go = o.armed ? 0 : t, y = Math.max(f.y(go), 0), Y = f.Y(go), q = f.squash(go), R = f.R, r = f.r, two = !!f.both; big.visible = two;
    const sb = 1 - 0.20 * q.big, ss = 1 - 0.30 * q.small; big.scale.set(1 / Math.sqrt(sb), sb, 1 / Math.sqrt(sb)); big.position.set(0, Y + R * sb, 0); big.rotation.set(0.35, 0.5 + 0.12 * Math.max(0, go - f.t2), 0.2);
    small.scale.set(1 / Math.sqrt(ss), ss, 1 / Math.sqrt(ss)); small.position.set(0, (go > f.t1 && go < f.t2 && two ? 2 * R * sb : y) + r * ss, 0);
    // hands: under and over until they let go, apart while it is away, and one goes up to catch it
    const Z = -0.40, off = smooth(go, f.start - 0.06, f.start + 0.20), get = smooth(go, f.t4 - 0.55, f.t4 - 0.06), kept = go >= f.t4 ? 0.10 * Math.sin(Math.PI * clamp((go - f.t4) / 0.5, 0, 1)) : 0;
    const Lh = two ? [0.095, f.h + 0.035, 0.0] : [0.20, f.h + 0.10, -0.05], Rh = two ? [-0.035, f.h + 2 * R + 0.052, -0.02] : [-0.05, f.h + 2 * R + 0.045, -0.02], Lo = [0.36, 1.12, -0.10], Ro = [-0.34, 1.16, -0.10], catchAt = [-0.02, f.hand - 0.03 - kept, 0];
    if (go >= f.t4) small.position.y = f.hand + r - kept; const up = small.position.y, high = clamp(up - 1.5, 0, 5);
    const crouch = clamp((0.85 - f.h) * 0.5, 0, 0.24) * (1 - smooth(go, f.start + 0.2, f.start + 1.0)), back = smooth(go, f.t1, f.t2) * (1 - get);
    who.pose({ at: [0, 0, Z - 0.10 * back], yaw: 0, now: o.now, lean: 0.10 * (1 - off) + crouch * 1.3 - 0.06 * clamp(high, 0, 1), hips: { y: -0.015 - crouch * 0.8, z: -crouch * 0.5 }, look: [0, go < f.start ? f.h + 0.3 : clamp(up, 0.4, 5.5), 0.35 + 0.25 * clamp(high, 0, 1)],
      hand: { L: { at: mix(Lh, Lo, off), dir: off < 0.5 ? [-0.75, -0.1, 0.6] : undefined, back: off < 0.5 ? [0, -1, 0] : undefined, pole: [0.8, -0.8, -0.4] }, R: { at: get > 0 ? mix(Ro, catchAt, get) : mix(Rh, Ro, off), dir: get > 0.5 ? [0.4, 0.05, 0.9] : off < 0.5 ? [0.6, -0.3, 0.7] : undefined, back: get > 0.5 ? [0, -1, 0] : off < 0.5 ? [0, 1, 0] : undefined, pole: [-0.8, -0.8, -0.4] } },
      feet: { L: [0.15, 0, 0.04, 0.25], R: [-0.15, 0, -0.04, -0.25] } });
  }
  const camera = (f, t, o) => {
    const a = { pos: [1.05, 1.55, 3.9], at: [0.10, 1.12, 0], fov: 36, reach: 2.3 }, b = { pos: [0.95, 0.75, 2.6], at: [0.06, 0.50, -0.05], fov: 34, reach: 2 }, c = { pos: [1.4, 1.75, 7.2], at: [0.15, 1.9 + 0.23 * f.reach, 0], fov: 40 + 1.9 * Math.max(0, f.reach - 2), reach: 3.6 };
    if (o.wide === true) return c; if (o.armed) return a; const u = smooth(t, f.start, f.t1), v = smooth(t, f.t2 - 0.1, f.t2 + 0.7), w = smooth(t, f.t4 - 0.7, f.t4 + 0.5), mixC = (p, q, k) => ({ pos: mix(p.pos, q.pos, k), at: mix(p.at, q.at, k), fov: p.fov + (q.fov - p.fov) * k, reach: p.reach + (q.reach - p.reach) * k }); return mixC(mixC(mixC(a, b, u), c, v), a, w * 0.75);
  };
  return { group, update, camera, who, plane: () => ({ p: [0, 0, 0], n: [0, 0, 1] }) };
}
