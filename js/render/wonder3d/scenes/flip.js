// flip.js — the racket that turns itself over: tossed end over end to a friend, red side up, and caught with the blue side up.
import { smooth, mix } from '../stage.js';

export function flip(K) {
  const { THREE } = K, group = new THREE.Group(), TURN = 0.50, across = new THREE.Group(), who = K.person({ look: 'c' }), pal = K.person({ look: 'a' }); across.rotation.y = TURN; across.position.set(-0.80, 0, 0.42); group.add(across); across.add(who.group, pal.group);
  const c = Math.cos(TURN), s = Math.sin(TURN), out = (x, y, z = 0) => ({ x: across.position.x + x * c + z * s, y, z: across.position.z - x * s + z * c });
  // (its own red and blue, strong enough to be told apart in the air)
  const paint = { red: K.std({ color: 0xe2331f, roughness: 0.42, side: THREE.DoubleSide }), blue: K.std({ color: 0x1668d8, roughness: 0.42, side: THREE.DoubleSide }) }, make = (ghost) => { const g = K.prop('racket'); g.traverse((m) => { if (!m.isMesh) return; const n = m.material === K.PM.red ? 'red' : m.material === K.PM.blue ? 'blue' : null; if (n) m.material = paint[n]; if (n && ghost) (g.userData.faces ||= []).push(m); if (ghost) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = ghost; m.castShadow = false; } }); across.add(g); return g; };
  // where it was on its way over: left hanging in the air behind it
  const bat = make(0), AT = [0, 0.17, 0.34, 0.50, 0.66, 0.83], were = AT.map(() => make(0.80)), q = new THREE.Quaternion(), HOLD = 0.265;
  // the engine's axes are the handle, across it, and up through the red side; the page's are x, y up, z
  const turned = (Q) => q.set(Q[1], Q[3], -Q[2], Q[0]);
  let grab = { x: 0, y: 1.2, z: 0 };

  function update(f, t, o) {
    const go = o.armed ? 0 : t, free = go > f.wait && go < f.tMax - 1e-6, over = f.tMax - f.wait;
    // before it leaves the hand it dips and comes up with it; afterwards it is the engine's
    const u = go < f.wait ? go / f.wait : 1, dip = go < f.wait ? -0.16 * Math.sin(Math.PI * Math.min(1, u)) : 0, y = f.y(go) + dip, x = f.x(go); bat.position.set(x, y, 0); bat.quaternion.copy(turned(f.quat(go))); grab = out(0.10, y);
    were.forEach((g, i) => { const at = f.wait + AT[i] * over, seen = !o.armed && go > at + 0.10 * over; g.visible = seen; if (seen) { g.position.set(f.x(at), f.y(at), 0); g.quaternion.copy(turned(f.quat(at))); for (const m of g.userData.faces) m.material.color.copy(paint[f.over(at) < 90 ? 'red' : 'blue'].color); } });
    const h = new THREE.Vector3(-HOLD, 0, 0).applyQuaternion(bat.quaternion), gone = smooth(go, f.wait, f.wait + 0.40), at = [h.x, y + h.y, h.z], R = free || go >= f.tMax - 1e-6 ? mix(at, [-0.30, 1.02, 0.12], Math.min(1, gone * 1.4)) : at, fist = gone < 0.05;
    who.pose({ at: [-0.80, -0.06], yaw: 1.45, now: o.now, lean: 0.05 - 0.05 * gone, look: [x + 0.05, y, 0], hips: { y: -0.02 + 0.18 * dip },
      hand: { R: { fist, at: fist ? [at[0], at[1] + 0.028, at[2]] : R, dir: fist ? [0.10, 0.05, 1] : [0.7, 0.5, 0.1], back: fist ? [0, 1, 0] : [0.3, -0.9, 0], pole: [-0.5, -1, -0.5] }, L: { at: [-0.44, 1.08 - 0.06 * gone, -0.34], dir: [0.8, 0.35, 0], pole: [-0.4, -1, 0.5] } }, feet: { L: [0.14, 0, 0.12, 0.2], R: [-0.14, 0, -0.10, -0.25] } });
    // the friend gets both hands to the hoop as it comes
    const D = f.D, near = smooth(go, f.tMax - 0.9, f.tMax - 0.06), ready = smooth(go, f.wait, f.wait + 0.9), H = (k) => mix(mix([D + 0.62, 1.02, k * 0.20], [D + 0.46, 1.22, k * 0.20], ready), [D + 0.21, f.y0 - 0.01, k * 0.142], near);
    pal.pose({ at: [D + 0.86, 0.02], yaw: -Math.PI / 2, now: o.now + 700, lean: 0.03 + 0.09 * near, look: [Math.min(x, D), y, 0], hips: { y: -0.02 - 0.03 * near },
      hand: { L: { at: H(1), dir: [-0.9, 0.2, -0.25], back: [0, 0.1, 1], pole: [0.4, -1, 0.6] }, R: { at: H(-1), dir: [-0.9, 0.2, 0.25], back: [0, 0.1, -1], pole: [0.4, -1, -0.6] } }, feet: { L: [0.13, 0, 0.10, 0.2], R: [-0.13, 0, -0.08, -0.2] } });
  }
  const camera = (f, t, o) => {
    const top = Math.max(2.3, f.topY + 0.30), mid = out(f.D / 2, 0), wide = { pos: [mid.x + 0.25, 2.35, 5.6], at: [mid.x + 0.22, mix(1.15, top / 2 + 0.24, 0.8), 0], fov: 32.5 + 6 * Math.max(0, f.h - 1.1), reach: 3.2 };
    if (o.wide === true) return { ...wide, pos: [wide.pos[0], 2.2, 6.6] }; const z = o.armed ? 0 : smooth(t, f.tMax - 0.9, f.tMax);
    return { ...wide, pos: mix(wide.pos, [mid.x + 0.35, 2.45, 5.0], z) };
  };
  return { group, update, camera, who, spot: out, grip: () => grab, plane: () => ({ p: [across.position.x, 0, across.position.z], n: [0, 0, 1] }) };
}
