// leak.js — the leak that stops: a tall bottle with three holes, its water shooting out, hung from a hook that opens.
import { smooth, mix } from '../stage.js';
import { ARM } from '../../wonder2d/slinky.js';
import { hookAt, dipAt } from '../../wonder2d/leak.js';
import { crate } from './crate.js';

export function leak(K) {
  const { THREE, M, mesh, at, span } = K, group = new THREE.Group(), crane = K.prop('crane'); crane.scale.x = 1.5; group.add(crane, crate(K, { w: 0.56, d: 0.5, top: 0.155, fill: 0xd9b25e, rough: 1 }));
  const rope = K.rod(0.007, new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.9 })), body = K.prop('catch'), arm = K.prop('catcharm'), fingers = [1, -1].map((s) => { const q = new THREE.Group(), k = K.prop('finger'); k.scale.x = s; q.add(k); return q; }); body.scale.x = arm.scale.x = -1; group.add(rope, body, arm, ...fingers);
  // the bottle: clear, a red cap, blue water, a brass ring round each hole; its own origin is the ring it hangs by
  const R = 0.125, NECK = 0.16, TALL = 0.62, AIR = 0.06, HOLES = [0.12, 0.27, 0.42], b = new THREE.Group(); group.add(b); b.add(mesh(new THREE.TorusGeometry(0.086, 0.0062, 14, 64).rotateX(Math.PI / 2), M.brass));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * Math.PI + 0.5, q = K.rod(0.0026, M.steel, 8); span(q, [0.086 * Math.cos(a), 0, 0.086 * Math.sin(a)], [0.046 * Math.cos(a), -0.072, 0.046 * Math.sin(a)]); b.add(q); }
  b.add(at(mesh(new THREE.CylinderGeometry(0.046, 0.049, 0.05, 48), M.red), 0, -0.065, 0), at(mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.008, 48), M.red), 0, -0.094, 0));
  for (const y of [-NECK - 0.02, -NECK - TALL + 0.05]) b.add(at(mesh(new THREE.TorusGeometry(R + 0.0005, 0.004, 10, 72).rotateX(Math.PI / 2), M.white), 0, y, 0));
  const water = mesh(new THREE.CylinderGeometry(R * 0.93, R * 0.93, TALL - AIR, 56), new THREE.MeshPhysicalMaterial({ color: 0x1f8fe8, emissive: 0x0a4d8c, emissiveIntensity: 0.55, roughness: 0.08, clearcoat: 1, envMapIntensity: 1.3 })); water.position.y = -NECK - AIR - (TALL - AIR) / 2; b.add(water);
  const face = mesh(new THREE.CircleGeometry(R * 0.93, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fdcff, roughness: 0.1 }), false); face.position.y = -NECK - AIR + 0.001; b.add(face);
  const shell = mesh(new THREE.LatheGeometry([[0.0001, -TALL], [R - 0.022, -TALL], [R - 0.006, -TALL + 0.006], [R, -TALL + 0.024], [R, -0.012], [R - 0.004, 0.004], [R - 0.018, 0.022], [0.062, 0.048], [0.044, 0.062], [0.041, 0.072]].map(([x, y]) => new THREE.Vector2(x, y)), 72), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.20, roughness: 0.04, clearcoat: 1, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false }), false); shell.position.y = -NECK; b.add(shell);
  for (const h of HOLES) { const q = mesh(new THREE.TorusGeometry(0.0125, 0.0045, 12, 28).rotateY(Math.PI / 2), M.brass); q.position.set(R + 0.001, -NECK - AIR - h, 0); b.add(q); }
  // the water in the air, out of each hole: a smooth rope that beads as it goes
  const N = 80, SIDE = 8, wet = new THREE.MeshPhysicalMaterial({ color: 0x9fe0ff, emissive: 0x2a86c4, emissiveIntensity: 0.55, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.8 }), ix = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < SIDE; j++) { const a = i * SIDE + j, c = i * SIDE + ((j + 1) % SIDE); ix.push(a, c, a + SIDE, c, c + SIDE, a + SIDE); }
  const jets = HOLES.map(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * SIDE * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * SIDE * 3), 3)); g.setIndex(ix); const m = mesh(g, wet); m.frustumCulled = false; group.add(m); return m; });
  const puddle = mesh(new THREE.CircleGeometry(0.34, 56).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x26343c, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), false); puddle.position.set(1.28, 0.004, 0); puddle.scale.set(1.5, 1, 0.75); group.add(puddle);
  const pour = (m, P, now, moving) => {
    m.visible = P.length > 2; if (!m.visible) return; const a = m.geometry.attributes.position.array, q = m.geometry.attributes.normal.array;
    for (let i = 0; i < N; i++) { const p = P[Math.min(i, P.length - 1)], n0 = P[Math.max(0, Math.min(i, P.length - 1) - 1)], n1 = P[Math.min(P.length - 1, i + 1)], dx = n1[0] - n0[0], dy = n1[1] - n0[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, age = p[2], end = i >= P.length - 1 ? 0 : 1, r = end * 0.0092 * (1 + Math.min(1, age * 2.2) * 0.42 * Math.sin(age * 118 - (moving ? 0 : now * 0.022)));
      for (let j = 0; j < SIDE; j++) { const e = (j / SIDE) * 2 * Math.PI, c = Math.cos(e), s = Math.sin(e), k = (i * SIDE + j) * 3; a[k] = p[0] + r * c * nx; a[k + 1] = p[1] + r * c * ny; a[k + 2] = r * s; q[k] = c * nx; q[k + 1] = c * ny; q[k + 2] = s; } }
    m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true;
  };
  function update(f, t, o) {
    const go = o.armed ? 0 : t, H = hookAt(f, go, o.armed), tug = o.tug || 0, dip = dipAt(go, o.armed, tug); b.position.y = f.top(go); f.holes.forEach((h, i) => pour(jets[i], f.jet(i, go, f.r + 0.004), o.now || 0, !o.armed));
    body.position.set(0, H, 0); span(rope, [0, H + 0.17, 0], [0, 2.70, 0]); arm.position.set(0, H + ARM.up, 0); arm.rotation.z = dip;
    const open = o.armed ? 0.10 * tug : f.free ? 0.10 + 0.90 * smooth(go, f.wait - 0.09, f.wait + 0.04) : 0.10; fingers.forEach((q, i) => { q.position.set(0, H + 0.108, 0); q.rotation.z = (i ? -1 : 1) * 0.72 * open; });
  }
  const camera = (f, t, o) => {
    const a = { pos: [1.15, 1.9, 3.65], at: [0.46, 1.32, 0], fov: 40 }, c = { pos: [1.0, 1.3, 2.95], at: [0.44, 0.88, 0], fov: 40 }; if (o.wide === true) return { ...a, pos: [1.5, 1.9, 5.0], focus: [0.4, 0, 0], reach: 2 };
    const u = o.armed ? 0 : smooth(t, f.wait + 0.2, f.tMax); return { pos: mix(a.pos, c.pos, u), at: mix(a.at, c.at, u), fov: 40, focus: [0.4, 0, 0], reach: 2 };
  };
  return { group, update, camera };
}
