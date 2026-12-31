// roads.js — the longer road wins: two toy racing cars down one ramp, one road level, the other through a dip (or over a hill).
import { smooth, mix } from '../stage.js';
import { LANES, CAR, GATE, heightAt, pose, gateUp } from '../../wonder2d/roads.js';

export function roads(K) {
  const { THREE, M, mesh, at, span, std } = K, group = new THREE.Group(), blue = K.PM.red.clone(); blue.color.set(0x1f66d8); const paint = { red: std({ color: 0xc8321f, roughness: 0.35 }), blue: std({ color: 0x1f66d8, roughness: 0.35 }) };
  // the cars
  const cars = {}; for (const n of ['red', 'blue']) { const c = new THREE.Group(), body = K.prop('racer'), tyres = []; if (n === 'blue') body.traverse((q) => { if (q.material === K.PM.red) q.material = blue; }); c.add(body); for (const x of [-0.25, 0.22]) for (const z of [-0.16, 0.16]) { const w = K.prop('racewheel'); w.position.set(x, 0.095, z); c.add(w); tyres.push(w); } c.scale.setScalar(CAR); c.userData.tyres = tyres; group.add(c); cars[n] = c; }
  // the roads are built for the dip that is asked for: planks laid end to end, a painted lip each side, steel legs to the floor
  let built = null, track = null;
  const lay = (S, n) => {
    const G = new THREE.Group(), z = LANES[n], w = LANES.wide, P = S.map((p, i) => ({ ...p, xa: i ? p.xa : p.xa - 0.24, ya: i ? p.ya : heightAt(S, p.xa - 0.24) }));
    for (const p of P) { const l = Math.hypot(p.xb - p.xa, p.yb - p.ya), a = Math.atan2(p.yb - p.ya, p.xb - p.xa), q = new THREE.Group(); q.add(at(mesh(new THREE.BoxGeometry(l + 0.012, 0.024, w), M.oak), 0, -0.012, 0)); for (const s of [-1, 1]) q.add(at(mesh(new THREE.BoxGeometry(l + 0.016, 0.040, 0.014), paint[n]), 0, -0.002, s * (w / 2 + 0.005))); q.position.set((p.xa + p.xb) / 2, (p.ya + p.yb) / 2, z); q.rotation.z = a; G.add(q); }
    for (const x of [-2.25, -1.55, -0.78, 0, 0.78, 1.55]) { const y = heightAt(S, x) - 0.024; for (const s of [-1, 1]) { const q = K.rod(0.010, M.steel, 12); span(q, [x, 0, z + s * 0.12], [x, y, z + s * 0.09]); G.add(q, at(mesh(new THREE.CylinderGeometry(0.026, 0.030, 0.014, 24), M.dark), x, 0.007, z + s * 0.12)); } const b = K.rod(0.007, M.steel, 10); span(b, [x, y * 0.45, z - 0.105], [x, y * 0.45, z + 0.105]); G.add(b); }
    const e = P[P.length - 1]; G.add(at(mesh(new THREE.BoxGeometry(0.05, 0.13, w), M.rubber), e.xb + CAR * 0.52 + 0.03, e.yb + 0.055, z), at(mesh(new THREE.BoxGeometry(CAR * 0.52 + 0.06, 0.024, w), M.oak), e.xb + (CAR * 0.52 + 0.05) / 2, e.yb - 0.012, z)); return G;
  };
  // the gate: a yellow bar across both lanes, between two posts, a brass ring over it; and the finish, a chequered beam
  const gate = new THREE.Group(), bar = new THREE.Group(); { const W = 0.80; for (const s of [-1, 1]) gate.add(at(mesh(new THREE.BoxGeometry(0.034, GATE.ring - 0.03, 0.034), M.oak), 0, (GATE.ring - 0.03) / 2 - 0.02, s * W / 2)); gate.add(at(mesh(new THREE.BoxGeometry(0.05, 0.045, W + 0.07), M.oak), 0, GATE.ring - 0.055, 0), at(mesh(new THREE.TorusGeometry(0.024, 0.006, 14, 36).rotateX(Math.PI / 2), M.brass), 0, GATE.ring - 0.018, 0)); bar.add(at(mesh(new THREE.BoxGeometry(0.016, 0.12, W - 0.05), std({ color: 0xffc21a, roughness: 0.4 })), 0, 0.075, 0), at(mesh(new THREE.TorusGeometry(0.016, 0.0045, 12, 28), M.brass), 0, 0.152, 0)); for (let i = -3; i <= 3; i++) { const q = mesh(new THREE.BoxGeometry(0.0175, 0.12, 0.05), M.dark); q.position.set(0, 0.075, i * 0.11); bar.add(q); } gate.add(bar); group.add(gate); }
  const finish = new THREE.Group(); { const W = 0.80; for (const s of [-1, 1]) finish.add(at(mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.50, 18), M.white), 0, 0.25, s * W / 2)); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) finish.add(at(mesh(new THREE.BoxGeometry(0.018, 0.05, W / 16), (i + j) % 2 ? M.dark : M.white), 0, 0.455 + j * 0.05, -W / 2 + (i + 0.5) * W / 16)); group.add(finish); }
  function update(f, t, o) {
    if (built !== f.d) { built = f.d; if (track) group.remove(track); track = new THREE.Group(); track.add(lay(f.A, 'red'), lay(f.B, 'blue')); group.add(track); }
    const go = o.armed ? 0 : t, gx = f.x0 + GATE.s, gy = heightAt(f.A, gx); gate.position.set(gx, gy, 0); bar.position.y = gateUp(f, t, o.armed, o.tug || 0); finish.position.set(f.end, f.level, 0);
    for (const [n, S, q] of [['red', f.A, f.red(go)], ['blue', f.B, f.blue(go)]]) { const p = pose(S, q.x), c = cars[n]; c.position.set(p.x, p.y, LANES[n]); c.rotation.z = p.lean; for (const w of c.userData.tyres) w.rotation.z = -(q.x - f.x0) / (0.095 * CAR); }
  }
  const camera = (f, t, o) => {
    const wide = { pos: [0.25, 1.95, 4.35], at: [0.02, 0.86, 0], fov: 41, reach: 3 }; if (o.wide === true) return wide;
    const a = { pos: [-1.0, 2.0, 3.1], at: [-1.10, 1.24, 0], fov: 42 }, m = (f.red(t).x + f.blue(t).x) / 2, go = { pos: [m * 0.75 + 0.1, 1.80, 3.35], at: [m * 0.85, 0.84, 0], fov: 41 };
    if (o.armed) return { ...a, focus: [-0.6, 0, 0], reach: 3 }; const u = smooth(t, f.wait, f.wait + 1.2), z = smooth(t, f.tMax - 1.3, f.tMax - 0.1), p = { pos: mix(a.pos, go.pos, u), at: mix(a.at, go.at, u) }; return { pos: mix(p.pos, wide.pos, z), at: mix(p.at, wide.at, z), fov: 41, focus: [0, 0, 0], reach: 3 };
  };
  return { group, update, camera };
}
