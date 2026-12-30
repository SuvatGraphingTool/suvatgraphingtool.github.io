// pack.js — read a model packed by tools/blender/pack.mjs: { parts: [{ name, material, geometry }], bones }.
export async function unzip(buf) {
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
export function readPack(THREE, u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset), n = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + n))), base = u8.byteOffset + 4 + n;
  const steps = (a, count) => {
    const q = new Uint16Array(u8.buffer.slice(base + a.at, base + a.at + count * a.n * 2)), out = new Float32Array(count * a.n);
    for (let j = 0; j < a.n; j++) for (let k = 0, p = 0; k < count; k++) { p = (p + q[j * count + k]) & 65535; out[k * a.n + j] = a.lo[j] + (p / 65535) * a.span[j]; }
    return out;
  };
  const raw = (a, count) => new Uint8Array(u8.buffer.slice(base + a.at, base + a.at + count * a.n));
  const parts = head.meshes.map((m) => {
    const g = new THREE.BufferGeometry(), c = m.count, set = (k, d, s) => g.setAttribute(k, new THREE.BufferAttribute(d, s));
    set('position', steps(m.position, c), 3);
    const nq = raw(m.normal, c), N = new Float32Array(c * 3); for (let j = 0; j < 3; j++) for (let k = 0; k < c; k++) N[k * 3 + j] = ((nq[j * c + k] << 24) >> 24) / 127; set('normal', N, 3);
    if (m.uv) set('uv', steps(m.uv, c), 2); if (m.uv1) set('uv1', steps(m.uv1, c), 2);
    if (m.color) { const q = raw(m.color, c), C = new Float32Array(c * 3); for (let j = 0; j < 3; j++) for (let k = 0; k < c; k++) C[k * 3 + j] = (q[j * c + k] / 255) ** 2; set('color', C, 3); }
    if (m.skinIndex) {
      const a = raw(m.skinIndex, c), b = raw(m.skinWeight, c), I = new Uint16Array(c * 4), W = new Float32Array(c * 4);
      for (let k = 0; k < c; k++) { let s = 0; for (let j = 0; j < 4; j++) { I[k * 4 + j] = a[j * c + k]; s += b[j * c + k]; } for (let j = 0; j < 4; j++) W[k * 4 + j] = b[j * c + k] / (s || 1); }
      set('skinIndex', I, 4); set('skinWeight', W, 4);
    }
    const A = m.index, q = A.wide ? new Uint32Array(u8.buffer.slice(base + A.at, base + A.at + A.count * 4)) : new Uint16Array(u8.buffer.slice(base + A.at, base + A.at + A.count * 2)), ix = c > 65535 ? new Uint32Array(A.count) : new Uint16Array(A.count);
    for (let k = 0, p = 0; k < A.count; k++) { const d = q[k]; p += d & 1 ? -(d + 1) / 2 : d / 2; ix[k] = p; } g.setIndex(new THREE.BufferAttribute(ix, 1));
    return { name: m.name, material: m.material, geometry: g };
  });
  return { parts, bones: head.bones || null };
}
