// A procedural person for the live 3D stage: one unit tall, feet on y = 0, top of the
// head at y = 1, standing at x = 0, centred on z = 0 and facing +x. Seen side-on from +z.
// suit === false: an athlete who has just thrown. suit === true: an Apollo astronaut.
// No imports: THREE is handed in. Deterministic, and every mesh casts and receives shadow.

export function figure(THREE, suit) {
  const g = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  const HALF = Math.PI / 2;
  const std = (color, roughness = 0.8, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const add = (geo, m, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  // Stand a mesh whose own axis is y between two points.
  const aim = (mesh, a, b) => {
    const d = b.clone().sub(a);
    mesh.position.copy(a).addScaledVector(d, 0.5);
    if (d.lengthSq() > 1e-12) mesh.quaternion.setFromUnitVectors(UP, d.normalize());
    return mesh;
  };
  const along = (a, b, t) => a.clone().lerp(b, t);
  // A soft limb: a tapered capsule from a (radius r1) to b (radius r2), turned on a lathe.
  const limb = (a, b, r1, r2, m, sx = 1, sz = 1) => {
    const L = a.distanceTo(b), pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = -HALF + (i / 6) * HALF;
      pts.push(new THREE.Vector2(Math.max(0, r1 * Math.cos(t)), -L / 2 + r1 * Math.sin(t)));
    }
    for (let i = 0; i <= 6; i++) {
      const t = (i / 6) * HALF;
      pts.push(new THREE.Vector2(Math.max(0, r2 * Math.cos(t)), L / 2 + r2 * Math.sin(t)));
    }
    const mesh = aim(add(new THREE.LatheGeometry(pts, 16), m), a, b);
    mesh.scale.set(sx, 1, sz);
    return mesh;
  };
  const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1, ws = 20, hs = 14) => {
    const s = add(new THREE.SphereGeometry(r, ws, hs), m, x, y, z);
    s.scale.set(sx, sy, sz);
    return s;
  };
  const box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  // A stripe round a limb, a fraction t of the way from a to b.
  const band = (a, b, t, r, m, h = 0.03) => {
    const mesh = aim(add(new THREE.CylinderGeometry(r, r, h, 18), m), a, b);
    mesh.position.copy(along(a, b, t));
    return mesh;
  };

  if (!suit) athlete(); else astronaut();
  return g;

  // ---- a young athlete, the ball just gone from the hand -------------------------------
  function athlete() {
    const skin = std(0xd69a72, 0.62), red = std(0xd6262b, 0.68), dark = std(0x1b2130, 0.8);
    const white = std(0xf6f6f3, 0.55), sole = std(0x3b4048, 0.9), hair = std(0x2b1b12, 0.85);
    const hx = 0.07, hy = 0.927;                               // the head's centre

    // Legs: the left (far) foot stepped forward, the right (near) one behind.
    for (const [s, kx, ky, ax, ay] of [[-1, 0.075, 0.3, 0.1, 0.075], [1, -0.045, 0.295, -0.13, 0.082]]) {
      const z = s * 0.054;
      const H = V(0, 0.535, s * 0.05), K = V(kx, ky, z), A = V(ax, ay, z);
      limb(H, K, 0.05, 0.04, skin);                            // thigh
      limb(H, along(H, K, 0.56), 0.061, 0.057, dark);          // the leg of the shorts
      limb(K, A, 0.04, 0.027, skin);                           // bare shin
      ball(0.05, white, ax + 0.035, 0.04, z, 1.55, 0.66, 0.72); // trainer
      box(0.16, 0.016, 0.07, sole, ax + 0.035, 0.008, z);      // its sole
    }
    limb(V(0, 0.5, 0), V(0.006, 0.545, 0), 0.08, 0.078, dark, 1, 1.2);       // shorts
    limb(V(0.012, 0.575, 0), V(0.047, 0.745, 0), 0.078, 0.082, red, 1, 1.25); // top, leaning in
    limb(V(0.055, 0.8, 0), V(0.066, 0.872, 0), 0.03, 0.028, skin);            // neck

    // The throwing arm, nearer the camera: up and forward at 50 degrees, hand open.
    const c = Math.cos(50 * Math.PI / 180), n = Math.sin(50 * Math.PI / 180);
    const S1 = V(0.075, 0.795, 0.108), E1 = V(0.075 + 0.165 * c, 0.795 + 0.165 * n, 0.116);
    const W1 = V(E1.x + 0.104, E1.y + 0.108, 0.12), F1 = V(W1.x + 0.046, W1.y + 0.026, 0.12);
    // The other arm, back and down for balance.
    const S2 = V(0.03, 0.795, -0.11), E2 = V(-0.06, 0.68, -0.125);
    const W2 = V(-0.15, 0.6, -0.13), F2 = V(-0.186, 0.574, -0.13);
    for (const [S, E, W, F] of [[S1, E1, W1, F1], [S2, E2, W2, F2]]) {
      limb(S, E, 0.036, 0.03, skin);                           // upper arm
      limb(S, along(S, E, 0.48), 0.043, 0.039, red);           // short sleeve
      limb(E, W, 0.03, 0.022, skin);                           // forearm
      limb(W, F, 0.021, 0.019, skin, 1.15, 0.6);               // hand
    }

    // Head: face to +x, hair swept back over the crown, ears, a hint of a nose.
    ball(0.064, skin, hx, hy, 0, 1, 1.06, 0.95, 24, 16);
    const cap = add(new THREE.SphereGeometry(0.068, 20, 10, 0, Math.PI * 2, 0, 1.75), hair, hx, hy, 0);
    cap.scale.set(1.02, 1.07, 0.99);
    cap.rotation.z = 0.6;
    ball(0.03, hair, hx + 0.03, 0.974, 0, 1.3, 0.72, 1.45, 12, 8);            // fringe
    ball(0.017, skin, hx - 0.008, hy - 0.006, 0.06, 0.6, 1, 0.45, 10, 8);     // ears
    ball(0.017, skin, hx - 0.008, hy - 0.006, -0.06, 0.6, 1, 0.45, 10, 8);
    ball(0.013, skin, hx + 0.063, hy - 0.01, 0, 1.1, 1, 0.8, 10, 8);          // nose
  }

  // ---- an Apollo astronaut, feet together, ready to jump -------------------------------
  function astronaut() {
    const white = std(0xf1f0ea, 0.92), grey = std(0x8d9299, 0.75), darkG = std(0x3a3d44, 0.88);
    const red = std(0xc8242b, 0.7), blue = std(0x2b4fa8, 0.6), metal = std(0xb9bec6, 0.35, 0.9);
    const pack = std(0xe4e3dc, 0.85);
    const gold = new THREE.MeshPhysicalMaterial({
      color: 0xe0a93a, metalness: 1, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05,
    });

    // Legs and boots.
    for (const s of [-1, 1]) {
      const z = s * 0.07;
      const H = V(0, 0.46, z), K = V(0.04, 0.265, z), A = V(-0.005, 0.1, z);
      limb(H, K, 0.072, 0.064, white);
      limb(K, A, 0.064, 0.058, white);
      band(H, K, 0.55, 0.074, red);
      ball(0.06, grey, 0.02, 0.07, z, 1.5, 0.75, 0.95);        // boot
      box(0.19, 0.034, 0.12, darkG, 0.02, 0.017, z);           // thick sole
    }

    // The pressure suit's body, and the neck ring the helmet locks onto.
    limb(V(0, 0.5, 0), V(0, 0.7, 0), 0.115, 0.125, white, 1, 1.15);
    add(new THREE.CylinderGeometry(0.088, 0.092, 0.035, 24), metal, 0.008, 0.805, 0);

    // Arms a little out and forward, grey gloves, a red stripe on each.
    for (const s of [-1, 1]) {
      const S = V(0, 0.745, s * 0.155), E = V(0.055, 0.6, s * 0.2), W = V(0.165, 0.515, s * 0.2);
      limb(S, E, 0.056, 0.052, white);
      limb(E, W, 0.052, 0.046, white);
      band(S, E, 0.62, 0.058, red, 0.028);
      limb(W, V(W.x + 0.05, W.y - 0.02, W.z), 0.043, 0.038, grey);
    }

    // Helmet, and the gold visor on its face.
    ball(0.105, white, 0.012, 0.895, 0, 1, 1, 1, 28, 18);
    add(new THREE.SphereGeometry(0.108, 24, 14, Math.PI - 1.35, 2.7, 0.5, 1.75), gold, 0.012, 0.895, 0);

    // The PLSS on the back, with the OPS on top of it, a band and a valve.
    box(0.12, 0.33, 0.25, pack, -0.17, 0.665, 0);
    box(0.1, 0.075, 0.22, grey, -0.165, 0.868, 0);
    box(0.126, 0.03, 0.256, darkG, -0.17, 0.56, 0);
    const valve = add(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 16), metal, -0.17, 0.74, 0.13);
    valve.rotation.x = HALF;

    // The chest control box and the hoses that run from it round to the pack.
    box(0.06, 0.1, 0.15, grey, 0.14, 0.64, 0);
    for (const s of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        V(0.13, 0.6, s * 0.07), V(0.1, 0.53, s * 0.14), V(-0.02, 0.5, s * 0.165), V(-0.12, 0.55, s * 0.12),
      ]);
      add(new THREE.TubeGeometry(curve, 20, 0.013, 8, false), s > 0 ? blue : red);
    }

    // A flag patch on the near shoulder.
    box(0.05, 0.032, 0.006, red, 0.016, 0.705, 0.222);
    box(0.02, 0.016, 0.008, blue, 0.003, 0.713, 0.223);
  }
}
