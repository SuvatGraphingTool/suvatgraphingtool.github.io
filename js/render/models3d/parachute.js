// parachute.js — an open parachute: a round canopy of sewn gores with a vent at its crown and a scalloped hem, its
// lines gathered to two risers. parachute(THREE, { r, drop, colours }) -> a group whose origin is where the risers meet
// the harness (the shoulders), the canopy `drop` above it. Real sizes, in metres: a round canopy is about 7 m across.

/** @param o.r the canopy's radius at its hem, o.drop how far the hem is above the shoulders, o.gores how many panels */
export function parachute(THREE, { r = 3.1, drop = 4.6, gores = 20, colours = [0xd8342f, 0xf6f1e6] } = {}) {
  const root = new THREE.Group(), H = r * 0.62, vent = 0.07, rows = 16, cols = 6, step = (Math.PI * 2) / gores;
  // down one gore: from the vent to the hem, the cloth bellied out between its two seams and cut up in an arch at the hem
  const at = (u, a, w) => { const f = vent + (1 - vent) * u, th = f * Math.PI * 0.56, belly = 1 + 0.045 * f * Math.sin(Math.PI * w) ** 0.8, R = (r * Math.sin(th)) / Math.sin(Math.PI * 0.5) * belly, y = drop + H * (Math.cos(th) - Math.cos(Math.PI * 0.56)) + (u > 0.8 ? (u - 0.8) * 5 * 0.16 * Math.sin(Math.PI * w) : 0); return [R * Math.cos(a), y, R * Math.sin(a)]; };
  for (const [n, colour] of colours.entries()) {
    const P = [], I = []; for (let g = n; g < gores; g += colours.length) { const o = P.length / 3; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) P.push(...at(i / rows, (g + j / cols) * step, j / cols)); for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = o + i * (cols + 1) + j, b = a + cols + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals();
    const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.name = 'canopy'; root.add(m);
  }
  // the lines: a seam's worth each, from the hem to the riser on its own side
  const cord = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.9 }), web = new THREE.MeshStandardMaterial({ color: 0x2b3037, roughness: 0.9 }), A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const stick = (a, b, w, m) => { A.set(...a); B.set(...b).sub(A); const o = new THREE.Mesh(new THREE.CylinderGeometry(w, w, B.length(), 6), m); o.position.copy(A).addScaledVector(B, 0.5); o.quaternion.setFromUnitVectors(up, B.normalize()); root.add(o); };
  for (let g = 0; g < gores; g++) { const e = at(1, g * step, 0), side = Math.sin(g * step) >= 0 ? 1 : -1; stick(e, [0, 0.75, side * 0.24], 0.011, cord); }
  for (const s of [1, -1]) stick([0, 0.75, s * 0.24], [0, 0, s * 0.17], 0.028, web);
  return { o: root, top: drop + H * (1 - Math.cos(Math.PI * 0.56)), r };
}
