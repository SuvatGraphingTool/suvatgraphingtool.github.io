// egg.js — the egg you can't break: an egg fired from a catapult at a hanging sheet, or at a wall.
import { clamp, smooth, mix } from '../stage.js';
import { FORK, pouchAt } from '../../wonder2d/egg.js';

export function egg(K) {
  const { THREE, M, mesh, at, std } = K, group = new THREE.Group();
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xf6efe2, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 }), prof = []; for (let i = 0; i <= 26; i++) { const a = (Math.PI * i) / 26, y = -Math.cos(a) * 0.0295, r = Math.sin(a) * 0.0222 * (1 - 0.13 * Math.cos(a) * -1 * (y > 0 ? 1 : 0.55)); prof.push(new THREE.Vector2(Math.max(r, 0), y)); }
  const eggG = new THREE.LatheGeometry(prof, 36), theEgg = mesh(eggG, shell); theEgg.scale.setScalar(1.7); group.add(theEgg);
  // a stool with a tray of eggs beside them
  const stool = new THREE.Group(); stool.add(at(mesh(new THREE.CylinderGeometry(0.17, 0.165, 0.04, 40), K.PM.oak.clone()), 0, 0.64, 0)); stool.children[0].material.vertexColors = false; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, l = mesh(new THREE.CylinderGeometry(0.014, 0.018, 1, 12), stool.children[0].material); K.span(l, [Math.cos(a) * 0.11, 0.63, Math.sin(a) * 0.11], [Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18]); stool.add(l); }
  const card = std({ color: 0x8f877b, roughness: 0.95 }); stool.add(at(mesh(new THREE.BoxGeometry(0.27, 0.018, 0.19), card), 0, 0.669, 0)); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = (i - 1.5) * 0.062, z = (j - 1) * 0.058; stool.add(at(mesh(new THREE.CylinderGeometry(0.028, 0.020, 0.022, 18, 1, true), card), x, 0.688, z)); if (!(i === 3 && j === 1)) { const e = mesh(eggG, shell); e.position.set(x, 0.708, z); e.rotation.y = i * 2 + j; stool.add(e); } } stool.position.set(-2.62, 0, 0.62); group.add(stool);

  const X = 1.70, Y0 = 1.42;
  // the sheet: pegged by its two top corners to a washing line, slack between them; its foot is tied up towards the thrower, so that it makes a pocket
  const sheetG = new THREE.Group(), NU = 60, NV = 60, W = 2.1, H = 2.05, TOP = 2.34, g = new THREE.PlaneGeometry(W, H, NU, NV), p0 = g.attributes.position, cloth = mesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide, vertexColors: true })); sheetG.add(cloth); group.add(sheetG);
  const uv = []; for (let i = 0; i < p0.count; i++) uv.push([p0.getX(i), 0.5 - p0.getY(i) / H]);     // [across, down from the line: 0 to 1]
  const tint = new Float32Array(p0.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  const hang = (u, v) => {
    const e = (2 * u) / W, mid = 1 - e * e, fold = clamp((v - 0.62) / 0.38, 0, 1), swag = 0.26 * mid * (1 - v) ** 1.4, a = fold * 2.6;
    return [X + 0.10 * mid * Math.sin(Math.PI * Math.min(1, v * 1.25)) + 0.030 * Math.sin(e * 9.5 + 0.5 * Math.sin(v * 5)) * (0.35 + 0.65 * v) * (1 - 0.5 * fold) - 0.27 * (1 - Math.cos(a)), TOP - 0.02 - swag - Math.min(v, 0.62) * H * 0.93 - 0.30 * Math.sin(a) - 0.05 * mid * fold, u * (1 - 0.06 * (1 - v) * (1 - Math.abs(e)) - 0.05 * fold)];
  };
  // (where an egg comes to rest in it: the lowest place on its middle line)
  const pocket = (() => { let q = [0, 9]; for (let v = 0.5; v <= 1; v += 0.004) { const p = hang(0, v); if (p[1] < q[1]) q = p; } return [q[0], q[1] + 0.052, 0]; })();
  const oakM = K.PM.oak.clone(); oakM.vertexColors = false; const pegM = std({ color: 0xe0b173, roughness: 0.6 }), line = std({ color: 0xe9e4d6, roughness: 0.8 }), rod = (a, b, r, m) => { const q = mesh(new THREE.CylinderGeometry(r, r, 1, 14), m); K.span(q, a, b); sheetG.add(q); return q; }, PZ = 1.55;
  for (const z of [-1, 1]) {
    const zz = z * PZ; rod([X, 0, zz], [X, TOP + 0.16, zz], 0.045, oakM); rod([X - 0.30, TOP + 0.02, zz], [X + 0.30, TOP + 0.02, zz], 0.026, oakM); rod([X, TOP + 0.02, zz], [X, TOP, (z * W) / 2], 0.006, line);
    for (const d of [0, 0.045]) sheetG.add(at(mesh(new THREE.BoxGeometry(0.030, 0.11, 0.016), pegM), X, TOP + 0.005, z * (W / 2 - 0.03 - d)));
    const c = hang(((z * W) / 2) * 0.985, 1); rod(c, [c[0] - 0.62, 0.02, c[2] + z * 0.28], 0.006, line); rod([c[0] - 0.64, 0, c[2] + z * 0.29], [c[0] - 0.60, 0.13, c[2] + z * 0.27], 0.012, pegM);
  }
  rod([X, TOP, -W / 2], [X, TOP - 0.03, 0], 0.006, line); rod([X, TOP - 0.03, 0], [X, TOP, W / 2], 0.006, line);
  // struck, it is dragged into a deep pocket round the egg, creased towards its corners
  const drape = (depth, y, z) => {
    const P = g.attributes.position; for (let i = 0; i < uv.length; i++) {
      const [u, v] = uv[i], q = hang(u, v), dy = q[1] - y, du = q[2] - z, R = Math.hypot(du, dy), held = Math.min(1, v * 5 + (1 - (2 * Math.abs(u)) / W) * 1.5) * clamp((1 - v) * 3.2, 0, 1), dent = depth * held * (0.50 * Math.exp(-((R / 0.20) ** 2)) + 0.50 * Math.exp(-((R / 0.62) ** 2))), an = Math.atan2(dy, du), crease = depth * 0.085 * Math.cos(an * 8 + 0.7 * Math.sin(an * 2)) * smooth(R, 0.08, 0.35) * Math.exp(-((R / 0.75) ** 2)) * held, pull = 0.22 * depth * Math.exp(-((R / 0.5) ** 2)) * held;
      P.setXYZ(i, q[0] + dent + crease, q[1] - dy * pull, q[2] - du * pull);
      // blue, a white band at its top and its foot; darker close round the egg, where it has hold of it
      const band = (v > 0.055 && v < 0.10) || (v > 0.125 && v < 0.14) || (v > 0.90 && v < 0.945) || (v > 0.86 && v < 0.875), k = 1 - 0.45 * Math.exp(-((R / 0.09) ** 2)) * Math.min(1, depth * 6); tint[i * 3] = (band ? 0.92 : 0.17) * k; tint[i * 3 + 1] = (band ? 0.92 : 0.42) * k; tint[i * 3 + 2] = (band ? 0.92 : 0.78) * k;
    } P.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  };
  // the wall: a slab of painted brick on a frame
  const wall = new THREE.Group(), brick = std({ color: 0x8d5a48, roughness: 0.92 }), lime = std({ color: 0xcfc6b6, roughness: 0.95 }); wall.add(at(mesh(new THREE.BoxGeometry(0.20, 2.02, 1.7), lime), X + 0.115, 1.06, 0)); { const n = [], bw = 0.215, bh = 0.065, gp = 0.010; for (let r = 0; r < 27; r++) for (let c = -1; c < 9; c++) { let a = -0.85 + c * (bw + gp) + (r % 2 ? (bw + gp) / 2 : 0), b = a + bw; a = Math.max(a, -0.848); b = Math.min(b, 0.848); if (b - a > 0.02) n.push([0.055 + r * (bh + gp) + bh / 2, (a + b) / 2, b - a, (r * 7 + c * 13) % 10]); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.214, bh, 1), brick, n.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(); n.forEach(([y, z, w, k], i) => { im.setMatrixAt(i, m4.compose(new THREE.Vector3(X + 0.115, y, z), q, new THREE.Vector3(1, 1, w))); im.setColorAt(i, col.setRGB(0.82 + 0.035 * k, 0.80 + 0.03 * ((k * 3) % 7), 0.80 + 0.02 * k)); }); im.castShadow = im.receiveShadow = true; wall.add(im); }
  wall.add(at(mesh(new THREE.BoxGeometry(0.42, 0.05, 1.86), M.dark), X + 0.115, 0.025, 0), at(mesh(new THREE.BoxGeometry(0.25, 0.05, 1.76), std({ color: 0xd8d0c0, roughness: 0.85 })), X + 0.115, 2.10, 0)); group.add(wall);
  // what is left of an egg on a wall: white, yolk, drips, and bits of shell
  const splat = new THREE.Group(); group.add(splat); const blob = (seed, n, r0, k) => { const s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, r = r0 * (1 + k * 0.6 * Math.sin(a * 2 + seed) + k * 0.55 * Math.sin(a * 3 + seed * 2.3) + k * 0.4 * Math.max(0, Math.sin(a * 7 + seed * 5)) ** 3 + k * 0.22 * Math.sin(a * 11 + seed)); s[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } return new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 3, curveSegments: 1 }); };
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf6efda, roughness: 0.08, transparent: true, opacity: 0.62, clearcoat: 1 }), yolk = new THREE.MeshPhysicalMaterial({ color: 0xf59a12, roughness: 0.12, clearcoat: 1 }); const wsp = mesh(blob(1.3, 140, 0.150, 0.40), white, false), ysp = mesh(blob(2.9, 120, 0.074, 0.30), yolk, false); for (const q of [wsp, ysp]) { q.rotation.y = -Math.PI / 2; splat.add(q); } ysp.position.x = -0.006;
  for (let i = 0; i < 17; i++) { const a = i * 2.4, d = 0.17 + 0.17 * ((i * 0.37) % 1), q = mesh(new THREE.SphereGeometry(0.006 + 0.010 * ((i * 0.61) % 1), 14, 10), i % 3 ? white : yolk, false); q.scale.x = 0.4; q.position.set(-0.004, Math.sin(a) * d, Math.cos(a) * d * 0.9); q.userData.fleck = d; splat.add(q); }
  const drips = [[-0.05, 0.42, 0.010], [0.02, 0.60, 0.013], [0.075, 0.33, 0.008]].map(([z, l, r]) => { const d = mesh(new THREE.CapsuleGeometry(r, 1, 6, 12), yolk, false); d.userData = { z, l, r }; splat.add(d); return d; });
  const bits = Array.from({ length: 26 }, (_, i) => { const a = (i * 2.399) % 6.283, b = mesh(new THREE.SphereGeometry(0.030, 5, 3, 0, 1.1 + (i % 3) * 0.3, 0.6, 0.8), shell.clone()); b.material.side = THREE.DoubleSide; b.userData = { v: [-(0.7 + (i % 5) * 0.32), 1.7 * Math.sin(a) + 0.7, 1.9 * Math.cos(a)], w: [i * 1.7 % 9 - 4, i * 2.9 % 9 - 4, i * 4.1 % 9 - 4] }; group.add(b); return b; });

  // the catapult: its fork, two bands, and the leather cup the egg sits in
  const forkG = K.prop('fork'); forkG.position.x = FORK.x; group.add(forkG); const bandM = std({ color: 0xe0452c, roughness: 0.55 }), bands = [1, -1].map(() => [0, 1, 2, 3].map(() => { const q = mesh(new THREE.CylinderGeometry(1, 1, 1, 10), bandM); group.add(q); return q; })), cup = mesh(new THREE.SphereGeometry(0.068, 30, 16, 0, Math.PI * 2, 0, Math.PI * 0.5).rotateZ(Math.PI / 2), std({ color: 0x6b3a22, roughness: 0.7, side: THREE.DoubleSide })); cup.scale.set(0.30, 0.38, 0.42); group.add(cup);
  let held = [-1.9, 1.8, 0];
  function update(f, t, o) {
    const go = o.armed ? 0 : t, S = f.sheet, w = f.wind; sheetG.visible = S; wall.visible = !S; splat.visible = !S && go > f.t1;
    // the bands: stretched back to the cup, and slack once it has gone; thinner the further they are pulled
    const h = pouchAt(f, go, o.armed), watch = f.pos(go), ex = go < w ? h : [watch.x, watch.y, 0]; held = h; cup.position.set(h[0] - 0.014 * Math.cos(f.dir), h[1] - 0.014 * Math.sin(f.dir), 0); cup.rotation.z = go < w ? f.dir : f.dir - 0.9 * smooth(go, w, w + 0.4);
    [1, -1].forEach((s, i) => { const a = [FORK.x, FORK.y, s * FORK.z], b = [h[0], h[1], s * 0.066], l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), slack = go < w ? 0 : 0.10 * smooth(go, w, w + 0.25), q = (u) => [mix(a[0], b[0], u), mix(a[1], b[1], u) - slack * 4 * u * (1 - u), mix(a[2], b[2], u)], r = clamp(0.0125 - 0.009 * l, 0.0055, 0.011); bands[i].forEach((m, j) => K.span(m, q(j / 4), q((j + 1) / 4), r)); });
    // the egg
    const stopd = go >= f.t2, fall = smooth(go, f.t2, f.t2 + 0.62), roll = go * 9; let e = ex;
    if (S && go > f.t1) { const d = f.given(go), rest = mix([X + 0.08 + d - 0.03, f.at + 0.02 * d, 0], pocket, fall * fall); e = rest; drape(d * (1 - 0.94 * smooth(go, f.t2, f.t2 + 0.9)), mix(f.at, pocket[1] + 0.05, fall), 0); } else if (S) drape(0, f.at, 0);
    theEgg.visible = S || go <= f.t1; theEgg.position.set(e[0], e[1], e[2]); theEgg.rotation.set(0, 0, go < w ? 0.5 : S && stopd ? 1.35 : 0.5 - Math.min(roll - w * 9, 14));
    if (!S && go > f.t1) {
      const k = smooth(go, f.t1, f.t1 + 1.7), s = Math.pow(k, 0.45), dr = smooth(go, f.t1 + 1.0, f.t1 + 4.2); splat.position.set(X - 0.004, f.at, 0); wsp.scale.set(s * 1.1, s, 1); ysp.scale.set(s, s, 1); for (const q of splat.children) if (q.userData.fleck) q.visible = s > q.userData.fleck * 1.9;
      for (const d of drips) { const { z, l, r } = d.userData, L = 0.03 + l * dr; d.scale.set(1, L / (1 + 2 * r), 0.8); d.position.set(-0.008, -0.05 - L / 2, z); }
      const tt = (go - f.t1) * (go < f.t2 ? 0.16 : 1) + (go > f.t2 ? 0 : 0), rt = go < f.t2 ? (go - f.t1) * 0.16 : (f.t2 - f.t1) * 0.16 + (go - f.t2); void tt; for (const b of bits) { const { v, w: sp } = b.userData; b.visible = true; const y = f.at + v[1] * rt - 4.9 * rt * rt; b.position.set(X - 0.02 + v[0] * rt, Math.max(0.008, y), v[2] * rt * 0.6); const c = y > 0.008 ? rt : 0.8; b.rotation.set(sp[0] * c, sp[1] * c, sp[2] * c); }
    } else for (const b of bits) b.visible = false;
  }
  const camera = (f, t, o) => { const wide = o.wide === true ? { pos: [-0.75, 1.80, 6.1], at: [0.28, 1.22, 0], fov: 43 } : { pos: [-3.45, 2.16, 2.95], at: [-0.10, 1.36, 0.02], fov: 45 }, near = f.sheet ? { pos: [-0.25, 1.72, 2.75], at: [1.92, 1.24, 0.02], fov: 36 } : { pos: [-0.10, 1.62, 2.35], at: [1.86, 1.30, 0], fov: 36 }; const u = o.wide === true || o.armed ? 0 : smooth(t, f.wind + 0.05, f.t1 + 0.1) ; const z = f.sheet && o.wide !== true && !o.armed ? smooth(t, f.t2 + 0.4, f.t2 + 1.6) : 0; if (z > 0) { const hem = { pos: [0.62, 1.42, 1.42], at: [1.66, 0.86, 0.02], fov: 40 }; return { pos: mix(near.pos, hem.pos, z), at: mix(near.at, hem.at, z), fov: mix(near.fov, hem.fov, z), focus: [0.6, 0, 0], reach: 3 }; } return { pos: mix(wide.pos, near.pos, u), at: mix(wide.at, near.at, u), fov: mix(wide.fov, near.fov, u), focus: [mix(-0.2, 1.2, u), 0, 0], reach: 3 }; };
  return { group, update, camera, pocket, grip: () => ({ x: held[0], y: held[1], z: 0 }), plane: () => ({ p: [0, 0, 0], n: [0, 0, 1] }) };
}
