// nose.js — the ball that can't hit you: a bowling ball on a cable from the roof, and someone holding it to their nose.
import { clamp, smooth, mix } from '../stage.js';

export function nose(K) {
  const { THREE, M, mesh, at, rod, span } = K, group = new THREE.Group(), who = K.person({ look: 'a' }); group.add(who.group);
  // the ball: a deep blue, marbled, polished, with its three holes; the eye it hangs by; the cable; the clamp on the beam
  const R = 0.108, g = new THREE.SphereGeometry(R, 72, 54), P = g.attributes.position, C = new Float32Array(P.count * 3), c0 = new THREE.Color(0x1546b4), c1 = new THREE.Color(0x4fb0ff), c2 = new THREE.Color(0x0b1f66), q = new THREE.Color();
  const swirl = (x, y, z) => { let s = 0, a = 1; for (let i = 0; i < 4; i++) { s += a * Math.sin(x * 21 + 2.1 * Math.sin(y * 17 + i) + z * 13) * Math.sin(z * 19 - y * 11 + 1.7 * Math.sin(x * 23)); [x, y, z] = [y * 1.9 + 0.03, z * 1.9, x * 1.9]; a *= 0.55; } return s; };
  for (let i = 0; i < P.count; i++) { const s = swirl(P.getX(i), P.getY(i), P.getZ(i)); q.copy(c0).lerp(s > 0 ? c1 : c2, Math.min(1, Math.abs(s) * 1.1)); C.set([q.r, q.g, q.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const ball = new THREE.Group(), sphere = mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.7 })); ball.add(sphere);
  for (const [a, b] of [[0.0, 0.62], [0.26, 0.62], [0.13, 0.30]]) { const h = mesh(new THREE.CircleGeometry(0.0125, 20), M.rubber, false), d = new THREE.Vector3(Math.sin(a), b, Math.cos(a)).normalize(); h.position.copy(d).multiplyScalar(R + 0.0006); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); ball.add(h); }
  ball.add(at(mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.022, 24), M.steel), 0, R + 0.006, 0), at(mesh(new THREE.TorusGeometry(0.019, 0.0052, 12, 28), M.steel), 0, R + 0.034, 0));
  const swivel = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.11, 14), M.steel); swivel.position.y = R + 0.10; ball.add(swivel);
  const cable = rod(0.0055, M.steel, 10); group.add(ball, cable);
  const clampG = new THREE.Group(); clampG.add(at(mesh(new THREE.BoxGeometry(0.16, 0.05, 0.20), M.dark), 0, 0.0, 0), at(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 20), M.steel), 0, -0.05, 0), at(mesh(new THREE.TorusGeometry(0.032, 0.008, 12, 28), M.steel), 0, -0.125, 0)); group.add(clampG);
  // two brass stands, their pointers at the height it was let go from: here, and on the far side
  const stand = () => {
    const s = new THREE.Group(); s.add(at(mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.028, 40), M.dark), 0, 0.014, 0), at(mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 2.05, 16), M.brass), 0, 1.05, 0), at(mesh(new THREE.SphereGeometry(0.02, 20, 14), M.brass), 0, 2.08, 0));
    const p = new THREE.Group(); p.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 20), M.dark)); const arm = mesh(new THREE.ConeGeometry(0.013, 0.24, 16), M.brass); arm.rotation.x = Math.PI / 2; arm.position.z = 0.14; p.add(arm); s.add(p); s.userData.p = p; group.add(s); return s;
  };
  const near = stand(), farS = stand(); group.add(K.chalk('nose', 4.35, -3.2, -0.42));

  const plan = (f) => ({ nx: -f.L * Math.sin(f.th * Math.PI / 180), ny: f.low + f.h0 });
  function update(f, t, o) {
    const p = f.pos(t), piv = [0, f.pivot, 0], up = new THREE.Vector3(-p.x, f.pivot - p.y, 0).normalize(), { nx, ny } = plan(f);
    ball.position.set(p.x, p.y, 0); ball.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); clampG.position.set(0, f.pivot + 0.14, 0);
    span(cable, [p.x + up.x * (R + 0.15), p.y + up.y * (R + 0.15), 0], [0, f.pivot - 0.0, 0]); void piv;
    near.position.set(nx, 0, -0.42); near.userData.p.position.y = ny; farS.position.set(-nx, 0, -0.42); farS.userData.p.position.y = ny;
    // the person: their nose at the ball when it is up there; lower, it is held in front of the chest
    const face = smooth(ny, 1.40, 1.60), stand0 = nx - R - 0.118 - 0.10 * (1 - face), T = f.tMax, go = o.armed ? 0 : t;
    const letgo = o.armed ? 0 : smooth(go, 0.02, 0.38), back = smooth(go, f.tNose - 1.15, f.tNose - 0.25) * (o.armed ? 0 : 1);
    const duck = f.hit && !o.armed ? smooth(go, f.tNose - 0.62, f.tNose - 0.10) : 0, brace = f.hit ? 0 : back;
    const grip = (s) => { const k = s === 'L' ? 1 : -1; return { on: [nx + 0.030, ny - 0.088, -k * 0.066], off: [stand0 + 0.18, 1.02, -k * 0.30] }; };
    const hand = {}; for (const s of ['L', 'R']) {
      const k = s === 'L' ? 1 : -1, G = grip(s), push = f.hit ? Math.sin(Math.PI * clamp(go / 0.42, 0, 1)) * 0.30 : 0; let a = mix(G.on, G.off, letgo); a = [a[0] + push, a[1] + push * 0.4, a[2]];
      // it is coming back: the hands go behind them, or up over the head
      a = mix(a, [stand0 + 0.13, 1.30, -k * 0.30], brace * (1 - duck)); a = mix(a, [stand0 + 0.27, 1.245, -k * 0.125], duck);
      hand[s] = letgo < 0.5 && !duck ? { at: a, dir: [0.86, 0.42, -k * 0.28], back: [0.36, -0.86, -k * 0.40], pole: [k * 0.30, -1, -0.05] } : { at: a, pole: mix([k * 0.7, -0.6, -0.5], [k * 0.9, -0.35, 0.55], duck), ...(brace > 0.5 && !duck ? { dir: [0.62, 0.72, -k * 0.30], back: [-0.72, 0.62, 0] } : {}) };
    }
    const seen = [p.x, p.y, 0];
    who.pose({ at: [stand0 - 0.10 * duck, 0], yaw: Math.PI / 2, now: o.now, still: brace > 0.6, lean: -0.06 * brace + 0.62 * duck, hips: { y: -0.40 * duck - 0.004, z: -0.10 * duck }, nod: (-0.05 * face - 0.10 * brace) * (1 - duck) + 0.35 * duck, look: seen, hand,
      feet: { L: [0.12, 0, 0.10 + 0.05 * duck, 0.14], R: [-0.12, 0, -0.09, -0.16] } });
    void T;
  }
  /** Close, while they hold it; back, to see the whole of the swing; and in again on the face as it comes home. */
  function camera(f, t, o) {
    const { nx, ny } = plan(f), hold = { pos: [nx + 3.15, 1.66, 3.15], at: [nx + 0.55, 1.40, 0], fov: 34 }, wide = { pos: [1.35, 1.80, 7.35], at: [-0.08, 1.72, 0], fov: 38 }, face = { pos: [nx + 1.45, ny + 0.10, 2.30], at: [nx + 0.12, ny - 0.13, 0], fov: 33 };
    const go = (a, b, u) => ({ pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u), fov: mix(a.fov, b.fov, u) });
    const c = o.wide === true ? wide : o.wide === false ? hold : o.armed ? hold : go(go(hold, wide, smooth(t, 0.05, 1.25)), face, smooth(t, f.tNose - 1.75, f.tNose - 0.2));
    return { ...c, focus: [clamp(c.at[0], -2.2, 2.2), 0, 0], reach: 4.2 };
  }
  return { group, update, camera, who };
}
