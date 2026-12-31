// crate.js — a low box of sand (or a mat) for something to come down in: boards round it, straps at its corners.
export function crate(K, { w = 0.72, d = 0.6, top = 0.32, fill = 0xdcbf86, rough = 1 } = {}) {
  const { THREE, M, mesh, at } = K, G = new THREE.Group(), h = top + 0.05, n = 3, bh = h / n;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { G.add(at(mesh(new THREE.BoxGeometry(w, bh - 0.008, 0.024), M.oak), 0, bh * (i + 0.5), s * (d / 2)), at(mesh(new THREE.BoxGeometry(0.024, bh - 0.008, d), M.oak), s * (w / 2), bh * (i + 0.5), 0)); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) G.add(at(mesh(new THREE.BoxGeometry(0.05, h + 0.006, 0.05), M.dark), a * (w / 2), h / 2, b * (d / 2)));
  const g = new THREE.PlaneGeometry(w - 0.03, d - 0.03, 40, 32).rotateX(-Math.PI / 2), P = g.attributes.position; if (rough) for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, rough * (0.007 * Math.sin(x * 31 + 2 * Math.sin(z * 17)) + 0.004 * Math.sin(z * 53 + x * 23))); } g.computeVertexNormals();
  const s = mesh(g, K.std({ color: fill, roughness: 0.95 })); s.position.y = top; G.add(s); return G;
}
