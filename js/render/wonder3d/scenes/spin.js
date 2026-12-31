// spin.js — arms in: someone turning on a turntable with a weight in each hand.
import { clamp, smooth, mix } from '../stage.js';
const TAU = 2 * Math.PI;

export function spin(K) {
  const { THREE, M, mesh, at } = K, group = new THREE.Group(), who = K.person({ look: 'c' }); group.add(who.group);
  // where they have just been, twice over, fainter and fainter: seen only when they go fast enough for an eye to blur them
  // (pushed back in depth, so that they show beside the person and never across them)
  const past = [0, 1].map((i) => { const p = K.person({ look: 'c' }); p.group.traverse((m) => { if (!m.isMesh) return; m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0; m.material.polygonOffset = true; m.material.polygonOffsetUnits = 9000; m.castShadow = m.receiveShadow = false; m.renderOrder = 3 - i; }); group.add(p.group); return p; });
  // the turntable: a heavy base, a bearing, a steel disc with a ribbed mat and marks round its edge, so that its turning is seen
  const TOP = 0.135, base = new THREE.Group(), disc = new THREE.Group(); group.add(base, disc);
  const lathe = (p, m, n = 72) => mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n), m);
  base.add(lathe([[0, 0], [0.40, 0], [0.42, 0.012], [0.42, 0.045], [0.39, 0.06], [0.16, 0.066], [0.16, 0.088], [0, 0.088]], M.dark));
  disc.add(lathe([[0, 0.092], [0.44, 0.092], [0.452, 0.098], [0.452, 0.122], [0.444, 0.130], [0.40, 0.130], [0.40, 0.127], [0, 0.127]], M.steel), lathe([[0.4525, 0.099], [0.4565, 0.101], [0.4565, 0.119], [0.4525, 0.121]], M.brass));
  disc.add(lathe([[0, 0.127], [0.396, 0.127], [0.396, 0.1345], [0, 0.1345]], M.rubber)); for (let i = 1; i < 9; i++) disc.add(at(mesh(new THREE.TorusGeometry(i * 0.043, 0.0016, 6, 90).rotateX(Math.PI / 2), M.dark, false), 0, 0.1348, 0));
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, b = mesh(new THREE.BoxGeometry(i % 6 ? 0.018 : 0.036, 0.001, i % 6 ? 0.004 : 0.008), i % 6 ? M.white : M.red, false); b.position.set(Math.cos(a) * 0.425, 0.1305, -Math.sin(a) * 0.425); b.rotation.y = a; disc.add(b); }
  // the dumbbells: a steel bar, two hexagonal heads
  const bell = () => {
    const d = new THREE.Group(), bar = mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.135, 18), M.steel); bar.rotation.x = Math.PI / 2; d.add(bar); d.userData.heads = [];
    for (const s of [-1, 1]) {
      const q = new THREE.Group(), sh = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; sh[i ? 'lineTo' : 'moveTo'](0.046 * Math.cos(a), 0.046 * Math.sin(a)); } sh.closePath();
      q.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.050, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.006, bevelSegments: 3 }).translate(0, 0, -0.025), M.rubber)); const ring = mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.0665, 32), M.red, false); ring.rotation.x = Math.PI / 2; q.add(ring); q.position.z = s * 0.092; d.add(q); d.userData.heads.push(q);
    }
    group.add(d); return d;
  };
  // where each weight has just been: a ribbon behind it, that goes thin and clear
  const NT = 60, trail = () => { const g = new THREE.BufferGeometry(), n = (NT + 1) * 2, al = new Float32Array(n * 4), ix = []; for (let i = 0; i <= NT; i++) for (const j of [0, 1]) al.set([1, 0.66, 0.24, 0.95 * (1 - i / NT) ** 1.2], (i * 2 + j) * 4); for (let i = 0; i < NT; i++) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(al, 4)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.frustumCulled = false; group.add(m); return m; }, trails = { L: trail(), R: trail() };
  // the marks on the rim, and the light on them, drawn out into streaks by the speed: longer and brighter the faster it goes
  const NS = 40, streaks = [[0.462, 0.112, 0.010, [1, 0.86, 0.55]], [0.425, 0.137, 0.017, [1, 1, 1]], [0.30, 0.137, 0.012, [1, 0.72, 0.42]]].flatMap(([R, y, h, c], n) => [0, 1, 2].map((q) => { const g = new THREE.BufferGeometry(), al = new Float32Array((NS + 1) * 8), ix = []; for (let i = 0; i < NS; i++) { const v = i * 2; ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NS + 1) * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(al, 4)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.frustumCulled = false; group.add(m); return { g, R, y, h, c, at0: (q * TAU) / 3 + n * 0.7, up: n === 0 }; }));
  const smear = (a, w) => { const len = clamp((w - 1.6) * 0.30, 0, 1.75), lit = clamp((w - 1.8) / 4.5, 0, 0.8); for (const { g, R, y, h, c, at0, up } of streaks) { const A = g.attributes.position, B = g.attributes.color; for (let i = 0; i <= NS; i++) { const b = a + at0 - (len * i) / NS, cs = Math.cos(b), sn = Math.sin(b), al = lit * (1 - i / NS); for (const j of [0, 1]) { const r = up ? R : R + (j ? h : -h), yy = up ? y + (j ? h : -h) : y; A.setXYZ(i * 2 + j, r * cs, yy, -r * sn); B.setXYZW(i * 2 + j, ...c, al); } } A.needsUpdate = B.needsUpdate = true; } };
  group.add(K.chalk('spin', -2.85, -3.1, 0.42));
  const bells = { L: bell(), R: bell() }; let last = null, turned = 0, from = 0, was = null, reach = null;

  function update(f, t, o) {
    // waiting, it goes round by the clock on the wall; set off, on from where it had got to
    // (it is turned a few parts in a hundred further, or less far, so that the last picture is of their face)
    if (o.armed) { const dt = last == null ? 0 : clamp((o.now - last) / 1000, 0, 0.1); last = o.now; const r = o.held ? f.rin : f.out; reach = reach == null ? r : reach + (r - reach) * Math.min(1, dt * 9); turned += f.w(reach) * dt; from = turned; was = reach; } else last = null;
    const r = o.armed ? reach : mix(was ?? f.out, f.r(t), smooth(t, 0, 0.5)), all = f.turn(f.tMax), due = ((1.05 - from - all + Math.PI) % TAU + TAU) % TAU - Math.PI, a = o.armed ? turned : from + f.turn(t) * (1 + due / all), c = Math.cos(a), s = Math.sin(a);
    disc.rotation.y = a; smear(a, f.w(r)); const inn = 1 - clamp((r - 0.16) / (f.out - 0.16), 0, 1), spun = (x, y, z) => [x * c + z * s, y, -x * s + z * c], w3 = (x, y, z) => spun(x, TOP + y, z);
    const hand = {}; for (const k of ['L', 'R']) {
      const g = k === 'L' ? 1 : -1, fold = smooth(inn, 0.3, 1), p = w3(g * r, mix(1.33, 1.24, smooth(inn)), mix(0.05, 0.27, smooth(inn, 0.25, 1))), b = bells[k];
      b.position.set(...p); b.rotation.set(0, a + g * 1.25 * fold, 0); for (const h of b.userData.heads) h.scale.setScalar(mix(0.72, 1.12, clamp((f.kg - 1) / 4, 0, 1)));
      { const A = trails[k].geometry.attributes.position, sweep = k === 'L' ? mix([clamp(f.w(r) * 0.55, 0, 4.6)], [0.25], smooth(inn, 0.2, 0.8))[0] : mix([clamp(f.w(r) * 0.42, 0, 2.6)], [0.25], smooth(inn, 0.2, 0.8))[0]; for (let i = 0; i <= NT; i++) { const b = a - (sweep * i) / NT, cb = Math.cos(b), sb = Math.sin(b), lx = g * r, lz = mix(0.05, 0.27, smooth(inn, 0.25, 1)), h = 0.010 * (1 - 0.6 * (i / NT)); for (const j of [0, 1]) A.setXYZ(i * 2 + j, lx * cb + lz * sb, p[1] + (j ? h : -h), -lx * sb + lz * cb); } A.needsUpdate = true; }
      hand[k] = { fist: true, at: [p[0], p[1] + 0.030, p[2]], dir: spun(g * mix(1, 0.05, fold), 0, mix(0.02, 1, fold)), back: spun(g * 0.15 * inn, 1, 0), pole: mix([g * 0.1, -0.35, -1], [g * 0.9, -1, -0.25], smooth(inn)) };
    }
    const w = f.w(r), blur = clamp((w - 2.6) / 4, 0, 1); past.forEach((p, i) => {
      p.group.visible = blur > 0.03; if (!p.group.visible) return; const d = -(i + 1) * 0.48 * blur, cd = Math.cos(d), sd = Math.sin(d), tw = ([x, y, z]) => [x * cd + z * sd, y, -x * sd + z * cd], h2 = {};
      for (const k of ['L', 'R']) { const q = hand[k]; h2[k] = { ...q, at: tw(q.at), dir: tw(q.dir), back: tw(q.back) }; } p.group.traverse((m) => { if (m.isMesh) m.material.opacity = (i ? 0.38 : 0.60) * blur; });
      p.pose({ at: [0, TOP, 0], yaw: a + d, now: o.now, hand: h2, look: tw(w3(0, 1.60, 3)), hips: { y: -0.012 - 0.02 * inn }, lean: 0.02 * inn, feet: { L: [0.10, 0, 0, 0.16], R: [-0.10, 0, 0, -0.16] } });
    });
    who.pose({ at: [0, TOP, 0], yaw: a, now: o.now, hand, look: w3(0, 1.60, 3), hips: { y: -0.012 - 0.02 * inn }, lean: 0.02 * inn, feet: { L: [0.10, 0, 0, 0.16], R: [-0.10, 0, 0, -0.16] } });
  }
  const camera = (f, t, o) => (o.wide === true ? { pos: [2.9, 2.1, 6.4], at: [0, 1.35, 0], fov: 38, reach: 2.4 } : { pos: [1.05, 2.32, 4.40], at: [0.10, 1.13, 0], fov: 35, reach: 2.0 });
  /** Where a hand is now, for the ring the student takes hold of: whichever is nearer the camera. */
  const grip = () => { const q = bells.L.position, p = bells.R.position; return q.x * 0.5 + q.z > p.x * 0.5 + p.z ? q : p; };
  // (a hand is dragged on the level plane it goes round in)
  const plane = () => ({ p: [0, TOP + 1.30, 0], n: [0, 1, 0] });
  return { group, update, camera, who, grip, plane };
}
