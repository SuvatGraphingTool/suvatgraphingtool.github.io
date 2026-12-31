#!/usr/bin/env node
// pack.mjs — a Blender GLB made small for the page: node tools/blender/pack.mjs in.glb out.pack
//
// Positions and texture places as 16-bit steps over their own range, normals as 8-bit, weights and joints as bytes,
// everything of one kind together, then gzip. Read by js/render/wonder3d/pack.js. (A plain GLB of the hall is 5 MB.)
import fs from 'node:fs';
import zlib from 'node:zlib';
const [, , src, out] = process.argv, b = fs.readFileSync(src);
let o = 12, js, bin; while (o < b.length) { const n = b.readUInt32LE(o), t = b.readUInt32LE(o + 4); if (t === 0x4e4f534a) js = JSON.parse(b.subarray(o + 8, o + 8 + n)); else bin = b.subarray(o + 8, o + 8 + n); o += 8 + n; }
const T = { 5120: [Int8Array, 1], 5121: [Uint8Array, 1], 5122: [Int16Array, 2], 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5126: [Float32Array, 4] }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const acc = (i) => { const a = js.accessors[i], v = js.bufferViews[a.bufferView], [C, s] = T[a.componentType], n = N[a.type], st = v.byteStride || n * s, at = (v.byteOffset || 0) + (a.byteOffset || 0), r = new Float64Array(a.count * n), dv = new DataView(bin.buffer, bin.byteOffset);
  const g = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType], m = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1;
  for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) r[k * n + j] = dv[g](at + k * st + j * s, true) / m; return { d: r, n, count: a.count }; };
const chunks = []; let at = 0; const put = (ta) => { const pad = (4 - (at % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); at += pad; } const r = at; const q = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); chunks.push(q); at += q.length; return r; };
const quant = (a) => { const lo = [], hi = []; for (let j = 0; j < a.n; j++) { let l = Infinity, h = -Infinity; for (let k = j; k < a.d.length; k += a.n) { l = Math.min(l, a.d[k]); h = Math.max(h, a.d[k]); } lo.push(l); hi.push(Math.max(h - l, 1e-9)); }
  // (each axis on its own, and as differences from the vertex before: gzip likes that)
  const q = new Uint16Array(a.d.length); for (let j = 0; j < a.n; j++) { let p = 0; for (let k = 0; k < a.count; k++) { const v = Math.round((a.d[k * a.n + j] - lo[j]) / hi[j] * 65535); q[j * a.count + k] = (v - p) & 65535; p = v; } } return { at: put(q), n: a.n, lo, span: hi }; };
const bytes = (a, f) => { const q = new Uint8Array(a.d.length); for (let j = 0; j < a.n; j++) for (let k = 0; k < a.count; k++) q[j * a.count + k] = f(a.d[k * a.n + j]) & 255; return { at: put(q), n: a.n }; };
const head = { meshes: [] };
for (const nd of js.nodes) {
  if (nd.mesh == null) continue;
  for (const p of js.meshes[nd.mesh].primitives) {
    const A = p.attributes, m = { name: nd.name, material: js.materials[p.material]?.name, count: js.accessors[A.POSITION].count, position: quant(acc(A.POSITION)), normal: bytes(acc(A.NORMAL), (x) => Math.round(x * 127)) };
    if (A.TEXCOORD_0 != null) m.uv = quant(acc(A.TEXCOORD_0)); if (A.TEXCOORD_1 != null) m.uv1 = quant(acc(A.TEXCOORD_1));
    if (A.COLOR_0 != null) { const c = acc(A.COLOR_0); m.color = bytes(c, (x) => Math.round(Math.sqrt(Math.min(1, x)) * 255)); }
    if (A.JOINTS_0 != null) { m.skinIndex = bytes(acc(A.JOINTS_0), (x) => x); m.skinWeight = bytes(acc(A.WEIGHTS_0), (x) => Math.round(x * 255)); }
    const ix = acc(p.indices), q = new Uint32Array(ix.count); let pv = 0; for (let k = 0; k < ix.count; k++) { const d = ix.d[k] - pv; q[k] = d >= 0 ? d * 2 : -d * 2 - 1; pv = ix.d[k]; }
    const small = q.every((x) => x < 65536); m.index = { at: put(small ? Uint16Array.from(q) : q), count: ix.count, wide: !small }; head.meshes.push(m);
  }
}
if (js.skins?.length) {
  const s = js.skins[0], ib = acc(s.inverseBindMatrices).d, par = {}; js.nodes.forEach((n, i) => (n.children || []).forEach((c) => { par[c] = i; }));
  head.bones = s.joints.map((j, i) => ({ name: js.nodes[j].name, parent: s.joints.indexOf(par[j]), inverse: Array.from(ib.slice(i * 16, i * 16 + 16)).map((x) => +x.toFixed(6)) }));
}
const h = Buffer.from(JSON.stringify(head)), n = Buffer.alloc(4); n.writeUInt32LE(h.length + ((4 - ((h.length + 4) % 4)) % 4)); const pad = Buffer.alloc((4 - ((h.length + 4) % 4)) % 4, 32);
const z = zlib.gzipSync(Buffer.concat([n, h, pad, ...chunks]), { level: 9 }); fs.writeFileSync(out, z);
console.log(out.split('/').pop(), `${Math.round(z.length / 1024)} kB`, head.meshes.reduce((q, m) => q + m.count, 0), 'v', head.meshes.reduce((q, m) => q + m.index.count / 3, 0), 'tris');
