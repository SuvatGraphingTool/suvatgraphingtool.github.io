// cord.js — a rope of three strands, for any scene that needs one: its picture runs along it as it slips.
export function cord(K, group, r) {
  const { THREE, mesh, span } = K;
  // the rope: laid in three strands, painted once; its picture runs along it as it slips
  const N = 64, px = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = ((x + y) / N) * 3 % 1, k = Math.sin(Math.PI * u) ** 0.7, f = 0.9 + 0.1 * Math.sin(x * 7.3 + y * 3.1), i = (y * N + x) * 4; px[i] = 40 + 188 * k * f; px[i + 1] = 30 + 160 * k * f; px[i + 2] = 16 + 112 * k * f; px[i + 3] = 255; }
  const tx = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.needsUpdate = true;
  const lay = (len) => { const t = tx.clone(); t.repeat.set(1, len / 0.075); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); };
  /** A straight piece, and putting it between two places. */
  const seg = () => { const m = mesh(new THREE.CylinderGeometry(r, r, 1, 12, 1, true), lay(1)); group.add(m); return m; }, put = (m, a, b) => { span(m, a, b); m.material.map.repeat.y = m.scale.y / 0.075; };
  /** A loose end: from the hand down to the floor. */
  const hang = (k) => { const T = Array.from({ length: k }, seg); return (a, b, e) => { const q = (u) => [0, 1, 2].map((i) => (1 - u) ** 2 * a[i] + 2 * u * (1 - u) * b[i] + u * u * e[i]); T.forEach((m, i) => put(m, q(i / k), q((i + 1) / k))); }; };
  /** A coil lying on the floor. */
  const coil = (x, z, turns = 7) => { const C = []; for (let i = 0; i <= turns * 21; i++) { const a = i * 0.29, q = 0.10 + 0.0011 * i; C.push(new THREE.Vector3(x + q * Math.cos(a), r + 0.001 + 0.0004 * i, z + q * Math.sin(a))); } const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(C), C.length * 3, r, 8), lay(1)); m.material.map.repeat.set(170, 1); group.add(m); return m; };
  return { lay, seg, put, hang, coil };
}
