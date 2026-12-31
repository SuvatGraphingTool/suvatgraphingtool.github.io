// gyro.js — the wheel that will not fall: a spinning bicycle wheel, one end of its axle on a rope, the other let go.
import { smooth, mix, clamp } from '../stage.js';
import { cord } from './cord.js';

export function gyro(K) {
  const { THREE, M, mesh, at } = K, group = new THREE.Group(), who = K.person({ look: 'b' }); group.add(who.group);
  // the rope from the roof to the eye; a swivel in it, so that it does not wind up
  const BEAM = 6.25, { seg, put } = cord(K, group, 0.011), rope = seg(), hook = new THREE.Group(); hook.add(at(mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.05, 18), M.brass), 0, 0.075, 0), at(mesh(new THREE.TorusGeometry(0.018, 0.0045, 10, 24), M.steel), 0, 0.034, 0)); group.add(hook, at(mesh(new THREE.BoxGeometry(0.18, 0.05, 0.22), M.dark, false), 0, BEAM, 0)); rope.castShadow = false;
  // the axle swings about the eye; the wheel turns on it
  const arm = new THREE.Group(), wheel = K.prop('bike'), rod = K.prop('axle'); arm.rotation.order = 'YZX'; arm.add(rod, wheel); group.add(arm);
  // where the free end has been, and a chalk ring on the floor under the way it goes
  const NT = 120, tg = new THREE.BufferGeometry(), tp = new Float32Array(NT * 3); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); void tg;
  const floor = mesh(new THREE.RingGeometry(0.292, 0.308, 90), K.std({ color: 0xf6f2e6, roughness: 1, transparent: true, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -2 }), false); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; group.add(floor); floor.visible = false;
  let end = { x: 0.3, y: 1.42, z: 0 }, spun = 0, last = null, from = 0;

  function update(f, t, o) {
    if (o.armed) { const dt = last == null ? 0 : clamp((o.now - last) / 1000, 0, 0.1); last = o.now; spun = (spun + f.w * dt) % (2 * Math.PI); from = spun; } else last = null;
    const go = o.armed ? 0 : t, lean = f.lean(go), turn = f.turn(go), e = f.end(go); end = o.armed ? { ...f.control.at(), y: f.y + f.R * (Math.min(f.rev, 8) / 4 - 1) } : e;
    put(rope, [0, f.y + 0.10, 0], [0, BEAM, 0]); hook.position.set(0, f.y, 0);
    arm.position.set(0, f.y, 0); arm.rotation.set(0, turn, Math.PI / 2 - lean); wheel.position.x = f.arm; wheel.rotation.x = (o.armed ? spun : from + f.spin(go));
    // they hold the red grip, let go, and take a step back with their hands open
    const off = smooth(go, 0.02, 0.45), back = smooth(go, 0.35, 1.5), rest = smooth(go, 1.7, 2.7), x = 0.80 + 0.62 * back, pushing = o.held, G = [0.262, f.y + 0.028, 0.006];
    who.pose({ at: [x, -0.05 - 0.75 * back], yaw: -Math.PI / 2 + 0.30, now: o.now, lean: 0.10 * (1 - off) - 0.03 * back, look: o.armed ? [0.17, f.y, 0] : [e.x, e.y, e.z],
      hand: { L: off < 0.35 ? { fist: true, at: G, dir: [-0.05, 0.05, -1], back: [0.15, 1, 0], pole: [0.8, -1, 0.5] } : { at: mix(G, mix([x - 0.42, 1.24, 0.30 - 0.65 * back], [x - 0.10, 0.86, 0.30 - 0.65 * back], rest), off), dir: mix([-0.7, 0.35, 0.1], [-0.1, -1, 0], rest), pole: [0.5, -1, 0.4] },
        R: { at: mix(pushing ? [0.20, f.y + 0.10, -0.29] : [0.36, 1.18, -0.26], mix([x - 0.40, 1.22, -0.36 - 0.65 * back], [x - 0.10, 0.86, -0.32 - 0.65 * back], rest), off), dir: mix([-0.8, 0.30, 0], [-0.1, -1, 0], rest), pole: [0.5, -1, -0.5] } },
      feet: { L: [0.13, 0.05 * Math.sin(Math.PI * back), 0.10 * (1 - back), 0.15], R: [-0.13, 0, -0.10 * (1 - back), -0.15] } });
  }
  const camera = (f, t, o) => {
    const a = { pos: [-0.55, 1.62, 3.70], at: [0.22, 1.16, 0], fov: 35, reach: 2.2 }, b = { pos: [-0.28, 2.42, 2.35], at: [0.13, 1.36, 0], fov: 35, reach: 2.2 };
    if (o.wide === true) return { pos: [-1.6, 2.1, 5.6], at: [0.1, 1.5, 0], fov: 38, reach: 2.6 }; const u = o.armed ? 0 : smooth(t, 0.4, 2.0); return { pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u), fov: 35, reach: 2.2 };
  };
  return { group, update, camera, who, grip: () => end, plane: () => ({ p: [0, 0, end.z], n: [0, 0, 1] }) };
}
