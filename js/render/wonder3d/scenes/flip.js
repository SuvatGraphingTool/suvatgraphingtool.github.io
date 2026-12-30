// flip.js — the racket that turns itself over: tossed end over end, red side up, and caught.
import { smooth, mix } from '../stage.js';

export function flip(K) {
  const { THREE } = K, group = new THREE.Group(), who = K.person({ look: 'c' }); group.add(who.group);
  // (its own red and blue, strong enough to be told apart in the air)
  const paint = { red: K.std({ color: 0xe2331f, roughness: 0.42, side: THREE.DoubleSide }), blue: K.std({ color: 0x1668d8, roughness: 0.42, side: THREE.DoubleSide }) }, make = (ghost) => { const g = K.prop('racket'); g.traverse((m) => { if (!m.isMesh) return; const n = m.material === K.PM.red ? 'red' : m.material === K.PM.blue ? 'blue' : null; if (n) m.material = paint[n]; if (ghost) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = ghost; m.material.depthWrite = false; m.castShadow = false; } }); group.add(g); return g; };
  const bat = make(0), was = make(0.55), q = new THREE.Quaternion(), HOLD = 0.265;
  // the engine's axes are the handle, across it, and up through the red side; the page's are x, y up, z
  const turned = (Q) => q.set(Q[1], Q[3], -Q[2], Q[0]);
  let grab = { x: 0, y: 1.2, z: 0 };
  const P0 = [-0.80, -0.06], YAW = 1.45;

  function update(f, t, o) {
    const go = o.armed ? 0 : t, free = go > f.wait && go < f.tMax - 1e-6;
    // before it leaves the hand it dips and comes up with it; afterwards it is the engine's
    const u = go < f.wait ? go / f.wait : 1, dip = go < f.wait ? -0.16 * Math.sin(Math.PI * Math.min(1, u)) : 0, y = f.y(go) + dip; bat.position.set(0, y, 0); bat.quaternion.copy(turned(f.quat(go))); grab = { x: 0.10, y, z: 0 };
    // how it went up, beside how it came down
    const seen = f.rolls && !o.armed ? smooth(go, f.tMax - 0.35, f.tMax) : 0; was.visible = seen > 0.02; if (was.visible) { was.position.set(0.03, f.y0 + 0.40 + 0.05 * seen, -0.05); was.rotation.set(0.28, 0, 0.10); }
    const h = new THREE.Vector3(-HOLD, 0, 0).applyQuaternion(bat.quaternion), at = [h.x, y + h.y, h.z], gone = smooth(go, f.wait, f.wait + 0.35), near = smooth(go, f.tMax - 0.75, f.tMax - 0.05), wait = [-0.36, 1.05, 0.03], home = [-HOLD, f.y0 - 0.0, 0], away = gone * (1 - near), R = free ? mix(home, wait, away) : at;
    who.pose({ at: P0, yaw: YAW, now: o.now, lean: 0.05 - 0.05 * away, look: [0.05, y, 0], hips: { y: -0.02 + 0.6 * dip * 0.3 },
      hand: { R: { fist: away < 0.12, at: [R[0], R[1] + (away < 0.12 ? 0.028 : 0), R[2]], dir: away < 0.12 ? [0.10, 0.05, 1] : [0.9, 0.25, 0.1], back: away < 0.12 ? [0, 1, 0] : [0.3, -0.9, 0], pole: [-0.5, -1, -0.5] }, L: { at: [-0.44, 1.08 + 0.10 * away, -0.34], dir: [0.8, 0.35, 0], pole: [-0.4, -1, 0.5] } }, feet: { L: [0.14, 0, 0.12, 0.2], R: [-0.14, 0, -0.10, -0.25] } });
  }
  const camera = (f, t, o) => {
    const a = { pos: [0.80, 2.05, 3.55], at: [-0.12, 1.12, 0], fov: 36, reach: 2.2 }, c = { pos: [0.80, 1.75, 3.35], at: [-0.06, mix(1.32, f.topY, 0.62), 0], fov: 38 + 4 * Math.max(0, f.h - 1), reach: 2.6 };
    if (o.wide === true) return { pos: [1.3, 1.9, 5.8], at: [0, 1.7, 0], fov: 38, reach: 3 }; if (o.armed) return a; const up = smooth(t, f.wait - 0.1, f.wait + 0.8) * (1 - smooth(t, f.tMax - 1.3, f.tMax - 0.2)), e = { pos: [0.80, 2.10, 3.45], at: [-0.10, 1.16, 0] }, z = smooth(t, f.tMax - 1.3, f.tMax - 0.1);
    return { pos: mix(mix(a.pos, c.pos, up), e.pos, z), at: mix(mix(a.at, c.at, up), e.at, z), fov: a.fov + (c.fov - a.fov) * up, reach: 2.6 };
  };
  return { group, update, camera, who, grip: () => grab, plane: () => ({ p: [0, 0, 0], n: [0, 0, 1] }) };
}
