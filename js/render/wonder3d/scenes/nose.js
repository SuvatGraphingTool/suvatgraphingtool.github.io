// nose.js — the ball that can't hit you: a bowling ball on a cable from the roof, seen by the one whose nose it is held to.
import { clamp } from '../stage.js';
import { EYE } from '../../wonder2d/nose.js';

export function nose(K) {
  const { THREE, M, mesh, at, rod, span } = K, group = new THREE.Group();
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
  // a brass stand on the far side, its pointer at the height it was let go from
  const stand = () => {
    const s = new THREE.Group(); s.add(at(mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.028, 40), M.dark), 0, 0.014, 0), at(mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 2.05, 16), M.brass), 0, 1.05, 0), at(mesh(new THREE.SphereGeometry(0.02, 20, 14), M.brass), 0, 2.08, 0));
    const p = new THREE.Group(); p.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 20), M.dark)); const arm = mesh(new THREE.ConeGeometry(0.013, 0.24, 16), M.brass); arm.rotation.x = Math.PI / 2; arm.position.z = 0.14; p.add(arm); s.add(p); s.userData.p = p; group.add(s); return s;
  };
  const farS = stand(); group.add(K.chalk('nose', 4.35, -3.2, -0.42));

  const plan = (f) => ({ nx: -f.L * Math.sin(f.th * Math.PI / 180), ny: f.low + f.h0 });
  function update(f, t, o) {
    const p = f.pos(t), piv = [0, f.pivot, 0], up = new THREE.Vector3(-p.x, f.pivot - p.y, 0).normalize(), { nx, ny } = plan(f);
    ball.position.set(p.x, p.y, 0); ball.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); clampG.position.set(0, f.pivot + 0.14, 0);
    span(cable, [p.x + up.x * (R + 0.15), p.y + up.y * (R + 0.15), 0], [0, f.pivot - 0.0, 0]); void piv;
    farS.visible = o.wide === true || !!o.telling; farS.position.set(-nx, 0, -0.42); farS.userData.p.position.y = ny;
  }
  /** Through your own eyes, looking a little down; or from the side, to see the whole of the swing. */
  function camera(f, t, o) {
    const side = { pos: [0.35, 1.95, 8.1], at: [-0.10, 1.62, 0], fov: 39 }; if (o.wide === true || o.telling) return { ...side, focus: [0, 0, 0], reach: 4.4 };
    const x = clamp(f.pos(o.armed ? 0 : t).x, -2.6, 3); return { pos: [EYE.x, EYE.y, 0], at: [0, EYE.y - 0.62, 0], fov: 60, focus: [x, 0, 0], reach: 3.4 };
  }
  return { group, update, camera };
}
