// drum.js — the drum that won't come: a cable drum on the floor, a rope off the underneath of its middle, and someone pulling.
import { clamp, smooth, mix } from '../stage.js';
import { cord } from './cord.js';

export function drum(K) {
  const { THREE, M, mesh } = K, group = new THREE.Group(), who = K.person({ look: 'b' }); group.add(who.group);
  const roll = new THREE.Group(), body = K.prop('drum'); body.rotation.y = Math.PI / 2; const pine = K.PM.oak.clone(); pine.color.multiplyScalar(2.1); body.traverse((o) => { if (o.material === K.PM.oak) o.material = pine; }); roll.add(body); group.add(roll);
  const q = 0.013, { lay, seg, put, hang, coil } = cord(K, group, q), line = seg(), tail = hang(8); coil(1.72, -0.62, 6);
  // the rope wound on the middle: a row of turns, as thick as the middle is
  let core = null, had = null; const wind = (r) => { if (r === had) return; had = r; if (core) roll.remove(core); core = new THREE.Group(); const w = mesh(new THREE.CylinderGeometry(r - 2 * q, r - 2 * q, 0.34, 48), K.PM.oak); w.rotation.x = Math.PI / 2; core.add(w); for (let i = 0; i < 12; i++) { const t = mesh(new THREE.TorusGeometry(r - q, q, 10, 72), lay(1)); t.material.map.rotation = Math.PI / 2; t.material.map.repeat.set(1, (2 * Math.PI * r) / 0.075); t.position.z = (i - 5.5) * 2 * q; core.add(t); } roll.add(core); };
  // a chock either side, cut to lie against it
  const wedge = new THREE.Shape([[0.137, 0], [0.356, 0.13], [0.40, 0.13], [0.425, 0]].map(([x, y]) => new THREE.Vector2(x, y))), wg = new THREE.ExtrudeGeometry(wedge, { depth: 0.075, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelOffset: -0.005, bevelSegments: 2 }), red = K.std({ color: 0xb23a2a, roughness: 0.6 }), chocks = [1, -1].map((s) => { const c = new THREE.Group(); for (const z of [-0.23, 0.155]) { const w = mesh(wg, red); w.position.z = z; c.add(w); } c.rotation.y = s > 0 ? 0 : Math.PI; group.add(c); return c; });
  // where it began: a chalk ring on the ground's edge, and a pale copy of its rim
  const was = mesh(new THREE.TorusGeometry(0.485, 0.012, 10, 80), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false }), false); was.receiveShadow = false; group.add(was);
  let grab = [0.5, 1, 0];
  function update(f, t, o) {
    wind(f.r); const go = o.armed ? 0 : t, cx = f.cx(go), H = f.hand(go), H0 = f.hand(0), end = f.hand(f.end), pull = f.pull(go) / f.F, ease = smooth(go, f.end, f.end + 0.5); grab = [H[0], H[1], 0];
    const thump = f.hits && go > f.end ? 0.012 * Math.exp(-(go - f.end) * 9) * Math.sin((go - f.end) * 40) : 0; roll.position.set(cx + thump, f.R, 0); roll.rotation.z = -f.x(go) / f.R; chocks[0].position.x = f.o + f.room; chocks[1].position.x = f.o - f.room;
    put(line, [...f.leaves(go), 0], [H[0] + Math.cos(f.th) * 0.17, H[1] + Math.sin(f.th) * 0.17, 0]); line.material.map.offset.y = 0; was.position.set(f.o, f.R, -0.30); was.visible = Math.abs(f.x(go)) > 0.06;
    const D = [Math.cos(f.th), Math.sin(f.th)], G2 = [H[0] + D[0] * 0.17, H[1] + D[1] * 0.17, 0], steep = clamp((f.ang - 30) / 40, 0, 1);
    // they step along with it, one foot and then the other
    const all = end[0] - H0[0], p = Math.abs(all) > 1e-3 ? clamp((H[0] - H0[0]) / all, 0, 1) : 0, off = mix([0.50], [0.40], steep)[0], X0 = H0[0] + off, X = H[0] + off, fl = smooth(p, 0.05, 0.55), fr = smooth(p, 0.5, 0.98), up = (u) => Math.sin(Math.PI * u) * 0.06 * Math.min(1, Math.abs(all) * 3);
    const fx = (u) => -(X0 + all * u - X), low = clamp((1.0 - H[1]) * 0.6, 0, 0.25);
    who.pose({ at: [X, 0, 0], yaw: -Math.PI / 2, now: o.now, lean: mix([0.10], [-0.10], pull)[0] + low * 1.4 + 0.05 * ease, twist: 0, hips: { y: -0.04 - 0.05 * pull - low * 0.3, z: -0.07 * pull }, look: [cx, 0.55, 0],
      hand: { R: { fist: true, at: [H[0] + D[1] * 0.03, H[1] - D[0] * 0.03 + 0.02, 0], dir: [-0.12, 0.05, 0.99], back: [D[1], -D[0] + 0.5, 0], pole: [0.3, -1, -0.8] }, L: { fist: true, at: [G2[0] + D[1] * 0.03, G2[1] - D[0] * 0.03 + 0.02, 0], dir: [-0.12, 0.05, -0.99], back: [D[1], -D[0] + 0.5, 0], pole: [0.3, -1, 0.8] } },
      feet: { L: [0.12, up(fl), fx(fl) + 0.15, 0.2], R: [-0.12, up(fr), fx(fr) - 0.13, -0.35] } });
    tail(G2, [G2[0] + 0.10, 0.12, -0.35], [1.62, 0.03, -0.62]);
  }
  const camera = (f, t, o) => { const wide = { pos: [1.75, 1.45, 4.55], at: [0.50, 0.92, 0], fov: 36, reach: 2.6 }, dx = f.way < 0 ? -0.42 : 0.1, near = { pos: [1.65 + dx, 1.35, 4.25], at: [0.48 + dx, 0.93, 0], fov: 36, reach: 2.6 }, u = o.wide === true || o.armed ? 0 : smooth(t, 0.2, 1.8); return { ...wide, pos: mix(wide.pos, near.pos, u), at: mix(wide.at, near.at, u) }; };
  return { group, update, camera, who, grip: () => ({ x: grab[0], y: grab[1], z: 0 }), plane: () => ({ p: [0, 0, 0], n: [0, 0, 1] }) };
}
