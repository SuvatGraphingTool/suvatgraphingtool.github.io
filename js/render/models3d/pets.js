// pets.js — a cat, a dog, a fox, a rabbit, a squirrel, a cheetah: soft animals on paws, with a short muzzle, ears that
// stand up and a tail that curves. The same joints as roadsters.js quadruped, so js/render/course3d.js creature moves it.

const PI = Math.PI;
export const PETS = {
  cat: { L: 0.5, H: 0.27, coat: 0xd98a3c, patch: 0xf7ead6, stripes: 0xa85f22, ear: 'cat', tail: 0.62, muzzle: 0.3 },
  kitten: { L: 0.3, H: 0.18, coat: 0x9a9088, patch: 0xf4efe6, stripes: 0x6b625b, ear: 'cat', tail: 0.5, muzzle: 0.25 },
  dog: { L: 0.8, H: 0.55, coat: 0xb27a42, patch: 0xf1e6d2, ear: 'flop', tail: 0.4, muzzle: 0.75, collar: 0xc8302c },
  puppy: { L: 0.42, H: 0.28, coat: 0xe0bd86, patch: 0xf7efdf, ear: 'flop', tail: 0.32, muzzle: 0.55, collar: 0x2f6fb0 },
  fox: { L: 0.7, H: 0.4, coat: 0xc8602a, patch: 0xf6efe4, ear: 'cat', tail: 0.62, bush: 2.4, muzzle: 0.7 },
  cow: { L: 2.1, H: 1.35, coat: 0xf3f0e9, patch: 0xeadfd6, blotch: 0x23211f, ear: 'flop', tail: 0.45, muzzle: 0.75 },
  cheetah: { L: 1.2, H: 0.78, coat: 0xdda850, patch: 0xf5e6c4, spots: 0x2a2018, ear: 'round', tail: 0.7, muzzle: 0.4 },
  lion: { L: 1.7, H: 1.05, coat: 0xcf9a4c, patch: 0xe9cf9a, ear: 'round', tail: 0.6, muzzle: 0.5, mane: 0x7d4a22 },
  tiger: { L: 1.7, H: 0.95, coat: 0xdd7e28, patch: 0xf7efe2, stripes: 0x231a14, ear: 'round', tail: 0.65, muzzle: 0.45 },
  wolf: { L: 1.1, H: 0.75, coat: 0x7d7f83, patch: 0xd8d8d6, ear: 'cat', tail: 0.45, bush: 1.8, muzzle: 0.8 },
  rabbit: { L: 0.34, H: 0.18, coat: 0x9a8068, patch: 0xf2ede4, ear: 'long', tail: 0.06, bush: 5, muzzle: 0.2 },
  squirrel: { L: 0.2, H: 0.11, coat: 0xa04a22, patch: 0xf0e2cc, ear: 'cat', tail: 0.95, bush: 3.4, muzzle: 0.25 },
  mouse: { L: 0.09, H: 0.04, coat: 0x9b9794, patch: 0xe8dcd4, ear: 'round', tail: 0.9, muzzle: 0.55 },
};

export function pet(THREE, C) {
  const m = (color, r = 0.95) => new THREE.MeshStandardMaterial({ color, roughness: r });
  const L = C.L, H = C.H, legH = H * 0.52, coat = m(C.coat), pale = m(C.patch), eye = m(0x15120f, 0.12), pink = m(0x4a2f2c, 0.5);
  const mesh = (g, q) => { const o = new THREE.Mesh(g, q); o.castShadow = o.receiveShadow = true; return o; };
  const ball = (sx, sy, sz, x, y, z, q) => { const o = mesh(new THREE.SphereGeometry(1, 22, 16), q); o.scale.set(sx, sy, sz); o.position.set(x, y, z); return o; };
  const outer = new THREE.Group(), pivot = new THREE.Group(), body = new THREE.Group(); outer.add(pivot); pivot.add(body);
  const lift = legH + H * 0.1; pivot.position.y = lift; body.position.y = -lift;
  const by = legH + H * 0.2, br = Math.max(H * 0.24, L * 0.15);
  // the trunk: one turned form, a chest, a waist, a rump
  const prof = []; for (let i = 0; i <= 22; i++) { const u = i / 22, r = Math.sin(PI * u) ** 0.5 * (0.92 - 0.14 * Math.sin(PI * u * 1.15) + 0.12 * u); prof.push(new THREE.Vector2(Math.max(0.001, r * br), (u - 0.5) * L * 0.92)); }
  const tg = new THREE.LatheGeometry(prof, 26); tg.rotateZ(-PI / 2); const trunk = mesh(tg, coat); trunk.scale.z = 0.82; trunk.position.y = by; body.add(trunk);
  body.add(ball(L * 0.17, br * 0.8, br * 0.62, L * 0.3, by - br * 0.24, 0, pale));
  if (C.stripes) for (let i = 0; i < 6; i++) { const x = -L * 0.32 + i * L * 0.115, r = br * (0.93 - 0.1 * Math.sin(PI * (x / (L * 0.92) + 0.5) * 1.15)) * Math.sin(PI * (x / (L * 0.92) + 0.5)) ** 0.5, t = mesh(new THREE.TorusGeometry(r * 0.985, L * 0.013, 6, 26, PI * 0.95), m(C.stripes)); t.rotation.set(0, PI / 2, 0); t.scale.set(0.84, 1, 1); t.rotateZ(PI * 0.025); t.position.set(x, by, 0); body.add(t); }
  // (a cow's black patches: broad flat ovals lying on its flanks, each side its own)
  if (C.blotch) for (const [u, a, w, h] of [[0.2, 0.9, 0.15, 0.13], [0.46, 1.25, 0.2, 0.16], [0.74, 0.75, 0.16, 0.15], [0.3, 2.2, 0.17, 0.15], [0.62, 1.95, 0.2, 0.17], [0.86, 2.4, 0.1, 0.12]]) { const r = Math.sin(PI * u) ** 0.5 * br * 0.93, o = ball(L * w * 0.62, L * h * 0.6, r * 0.3, (u - 0.5) * L * 0.92, by + Math.sin(a) * r * 0.76, Math.cos(a) * r * 0.76 * 0.83, m(C.blotch)); o.rotation.x = -a; body.add(o); }
  if (C.spots) for (let i = 0; i < 46; i++) { const u = 0.12 + 0.76 * ((i * 0.618) % 1), a = 0.25 + (PI - 0.5) * ((i * 0.377) % 1), r = Math.sin(PI * u) ** 0.5 * br * 0.93; body.add(ball(L * 0.014, L * 0.014, L * 0.014, (u - 0.5) * L * 0.92, by + Math.sin(a) * r, Math.cos(a) * r * 0.83, m(C.spots))); }
  // the neck and the head
  const hr = Math.max(L * 0.13, H * 0.17), head = new THREE.Group(); head.position.set(L * 0.5, by + br * 0.95 + hr * 0.35, 0);
  const neck = mesh(new THREE.CylinderGeometry(hr * 0.62, br * 0.72, hr * 1.7, 16), coat); neck.position.set(L * 0.41, by + br * 0.55, 0); neck.rotation.z = -0.7; body.add(neck);
  if (C.collar) { const c = mesh(new THREE.TorusGeometry(hr * 0.68, hr * 0.09, 8, 24), m(C.collar, 0.5)); c.position.set(L * 0.435, by + br * 0.72, 0); c.rotation.set(PI / 2, 0.7, 0); body.add(c); }
  if (C.mane) for (let i = 0; i < 30; i++) { const a = (i / 15) * 2 * PI, k = i < 15 ? 1 : 0.72; head.add(ball(hr * 0.42, hr * 0.42, hr * 0.42, -hr * (i < 15 ? 0.35 : 0.65), Math.sin(a) * hr * 1.02 * k * 1.15, Math.cos(a) * hr * 1.02 * k * 1.1, m(C.mane))); }
  head.add(ball(hr, hr * 0.92, hr * 0.92, 0, 0, 0, coat));
  const mz = hr * (0.55 + C.muzzle); head.add(ball(mz * 0.62, hr * 0.42, hr * 0.46, hr * 0.55 + mz * 0.3, -hr * 0.28, 0, C.muzzle > 0.6 ? coat : pale), ball(mz * 0.5, hr * 0.28, hr * 0.36, hr * 0.55 + mz * 0.32, -hr * 0.42, 0, pale), ball(hr * 0.15, hr * 0.12, hr * 0.17, hr * 0.55 + mz * 0.88, -hr * 0.14, 0, pink));
  for (const s of [-1, 1]) {
    head.add(ball(hr * 0.13, hr * 0.16, hr * 0.12, hr * 0.76, hr * 0.2, s * hr * 0.46, eye), ball(hr * 0.045, hr * 0.045, hr * 0.045, hr * 0.88, hr * 0.27, s * hr * 0.46, m(0xffffff, 0.2)));
    let e;
    if (C.ear === 'cat') { e = mesh(new THREE.ConeGeometry(hr * 0.36, hr * 0.8, 4), coat); e.scale.z = 1; e.position.set(-hr * 0.1, hr * 1.05, s * hr * 0.52); e.rotation.set(s * 0.28, PI / 4, 0); const i2 = mesh(new THREE.ConeGeometry(hr * 0.22, hr * 0.55, 4), m(0xd9a090)); i2.position.set(hr * 0.06, hr * 1.0, s * hr * 0.52); i2.rotation.set(s * 0.28, PI / 4, 0); head.add(i2); }
    else if (C.ear === 'long') { e = ball(hr * 0.2, hr * 1.05, hr * 0.28, -hr * 0.3, hr * 1.55, s * hr * 0.35, coat); e.rotation.set(s * 0.16, 0, 0.25); }
    else if (C.ear === 'round') e = ball(hr * 0.12, hr * 0.32, hr * 0.32, -hr * 0.12, hr * 0.85, s * hr * 0.6, coat);
    else { e = ball(hr * 0.3, hr * 0.62, hr * 0.14, -hr * 0.2, hr * 0.1, s * hr * 0.92, m(new THREE.Color(C.coat).multiplyScalar(0.62))); e.rotation.x = -s * 0.18; }
    head.add(e);
    if (C.ear === 'cat' && C.muzzle < 0.4 && L < 0.6) for (const k of [-1, 0, 1]) { const w = mesh(new THREE.CylinderGeometry(hr * 0.012, hr * 0.012, hr * 1.1, 4), m(0xffffff)); w.position.set(hr * 0.85, -hr * 0.25 + k * hr * 0.1, s * hr * 0.75); w.rotation.set(PI / 2 + k * 0.16, 0, s * 0.3); head.add(w); }
  }
  body.add(head);
  // the tail, a curve, on its own joint at the rump
  const tail = new THREE.Group(); tail.position.set(-L * 0.42, by + br * 0.35, 0); const T = C.tail * L, up = C.bush > 3 ? 1 : 0.75;
  const cv = new THREE.CatmullRomCurve3([[0, 0], [-0.32, 0.06], [-0.62, 0.32 * up], [-0.72, 0.72 * up], [-0.6, 1 * up]].map(([a, b]) => new THREE.Vector3(a * T, b * T, 0))), tr = Math.max(L * 0.03, H * 0.035) * (C.bush || 1);
  const tub = new THREE.TubeGeometry(cv, 24, tr, 12, false), tp = tub.attributes.position, P = new THREE.Vector3();
  for (let i = 0; i < tp.count; i++) { const u = Math.floor(i / 13) / 24; cv.getPointAt(Math.min(1, u), P); const k = C.bush ? 0.35 + 0.75 * Math.sin(PI * (0.12 + 0.82 * u)) : 1 - 0.35 * u; tp.setXYZ(i, P.x + (tp.getX(i) - P.x) * k, P.y + (tp.getY(i) - P.y) * k, tp.getZ(i) * k); }
  tub.computeVertexNormals(); tail.add(mesh(tub, coat)); const tip = cv.getPointAt(0.97); tail.add(ball(tr * 0.7, tr * 0.85, tr * 0.7, tip.x, tip.y, 0, C.bush ? pale : coat)); body.add(tail);
  // the legs: a thigh, a joint, a shin, a paw
  const legs = [], lu = legH * 0.55, ll = legH * 0.5, r = Math.max(L * 0.052, H * 0.075);
  for (const [x, front] of [[L * 0.29, true], [-L * 0.3, false]]) for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(x, legH + H * 0.05, s * br * 0.5); hip.add(ball(r * (front ? 1.25 : 1.9), lu * 0.72, r * 1.05, 0, -lu * 0.32, 0, coat));
    const knee = new THREE.Group(); knee.position.y = -lu; hip.add(knee); const sh = mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.62, ll, 12), coat); sh.position.y = -ll / 2 + r * 0.2; knee.add(sh, ball(r * 0.8, r * 0.8, r * 0.8, 0, 0, 0, coat), ball(r * 1.15, r * 0.6, r * 0.85, r * 0.35, -ll + r * 0.55, 0, pale));
    body.add(hip); legs.push({ hip, knee, front });
  }
  return { outer, pivot, head, tail, legs };
}
