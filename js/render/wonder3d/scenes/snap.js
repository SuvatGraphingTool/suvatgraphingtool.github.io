// snap.js — which string snaps: a stone ball on a string from an arm, a second string under it, a box of sand below.
import { smooth, mix } from '../stage.js';
import { CUT } from '../../wonder2d/snap.js';
import { crate } from './crate.js';

export function snap(K) {
  const { THREE, M, mesh, at, span } = K, group = new THREE.Group(), crane = K.prop('crane'); crane.scale.x = 1.5; group.add(crane, crate(K));
  const nylon = () => new THREE.MeshStandardMaterial({ color: 0xdcc49c, roughness: 0.8 }), line = K.rod(0.0048, nylon()), stub = K.rod(0.0048, nylon()), tail = K.rod(0.0048, nylon()), cold = new THREE.Color(0xdcc49c), hot = new THREE.Color(0xff3a1c); group.add(line, stub, tail);
  // the ball: polished stone, a painted band, an eye top and bottom
  const ball = new THREE.Group(), body = new THREE.Group(); body.add(mesh(new THREE.SphereGeometry(1, 64, 44), new THREE.MeshPhysicalMaterial({ color: 0x4a5a72, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.5 })), mesh(new THREE.CylinderGeometry(1.006, 1.006, 0.26, 64, 1, true), M.red)); ball.add(body); const eyes = [1, -1].map((s) => { const q = mesh(new THREE.TorusGeometry(0.014, 0.0045, 12, 28), M.brass); ball.add(q); q.userData.s = s; return q; }); group.add(ball);
  function update(f, t, o) {
    const go = o.armed ? 0 : t, y = f.y0 - f.down(go), cut = !o.armed && f.topGoes && f.gone(go), s = f.since(go); ball.position.set(0, y, 0); body.scale.setScalar(f.R); for (const q of eyes) q.position.y = q.userData.s * (f.R + 0.010);
    line.visible = !cut; stub.visible = tail.visible = cut; line.material.color.copy(cold).lerp(hot, smooth(f.top(go), 0.7 * f.breaks, f.breaks)); if (!cut) span(line, [0, f.eye, 0], [0, y + f.R + 0.02, 0]);
    else { const e = smooth(s, f.tF * 0.8, f.tF), a = 0.35 * Math.exp(-3 * s) * Math.sin(26 * s); span(stub, [0, f.eye, 0], [0.25 * Math.sin(a), f.eye - (f.eye - CUT(f)) * Math.cos(a), 0]); span(tail, [0, y + f.R + 0.02, 0], [0.05 + 0.10 * e, y + f.R + 0.20 - 0.18 * e, 0.03]); }
  }
  const camera = (f, t, o) => {
    const a = { pos: [0.75, 2.06, 2.35], at: [0.10, 1.97, 0], fov: 40 }, b = f.topGoes ? { pos: [1.0, 1.95, 4.15], at: [0.10, 1.52, 0], fov: 40 } : { pos: [0.80, 2.0, 2.5], at: [0.10, 1.90, 0], fov: 40 }, wide = { pos: [1.2, 1.8, 4.6], at: [0.05, 1.42, 0], fov: 40 };
    if (o.wide === true) return { ...wide, focus: [0, 0, 0], reach: 1.8 }; const u = o.armed ? 0 : smooth(t, f.tA - 0.1, f.tA + 0.9); return { pos: mix(a.pos, b.pos, u), at: mix(a.at, b.at, u), fov: 40, focus: [0, 0, 0], reach: 1.8 };
  };
  return { group, update, camera };
}
