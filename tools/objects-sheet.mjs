#!/usr/bin/env node
// objects-sheet.mjs — a contact sheet of the object library (js/scene/objects.js), drawn in node with NO browser.
//
//   node tools/objects-sheet.mjs --out sheet.png [--only cup,mug,…] [--from 0 --n 48] [--cell 190] [--cols 8] [--look file.json]
//
// Smooth shaded, with a warm key light, a cool sky fill, a highlight by roughness and see-through glass, on a floor
// with a contact shadow: enough to judge a shape and its colours. It is not the page's renderer (no textures, no
// environment). --look: a JSON file { name: spec, … }, to look at what a reader described.
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import * as THREE from '../vendor/three/three.module.min.js';
import { makeObjects, cleanSpec } from '../js/render/objects3d.js';
import { OBJECTS } from '../js/scene/objects.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const cell = +arg('cell', 190), cols = +arg('cols', 8), S = 2;
const table = arg('look') ? JSON.parse(fs.readFileSync(arg('look'), 'utf8')) : OBJECTS;
const names = arg('only') ? arg('only').split(',') : Object.keys(table).slice(+arg('from', 0), +arg('from', 0) + +arg('n', 48));
const make = makeObjects(THREE);
const W = cols * cell, H = Math.ceil(names.length / cols) * cell, img = Buffer.alloc(W * H * 3, 0);
const L = new THREE.Vector3(-0.45, 0.8, 0.55).normalize(), up = new THREE.Vector3(0, 1, 0);

function draw(spec, ox, oy) {
  const N = cell * S, col = new Float32Array(N * N * 3), z = new Float32Array(N * N).fill(Infinity);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = j / N, k = (j * N + i) * 3; col[k] = 0.80 - 0.10 * u; col[k + 1] = 0.83 - 0.11 * u; col[k + 2] = 0.87 - 0.13 * u; }
  const s = spec && cleanSpec(spec); if (!s) return;
  const g = make.build(s); g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2;
  const cam = new THREE.PerspectiveCamera(26, 1, R * 0.05, R * 30), d = (R / Math.sin(13 * Math.PI / 180)) * 1.02;
  const yaw = +arg('yaw', 28) * Math.PI / 180, pit = +arg('pitch', 17) * Math.PI / 180;
  cam.position.set(c.x + d * Math.sin(yaw) * Math.cos(pit), c.y + d * Math.sin(pit), c.z + d * Math.cos(yaw) * Math.cos(pit)); cam.lookAt(c); cam.updateMatrixWorld(true);
  const VP = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const flat = new Float32Array(N * N);   // the contact shadow, drawn by laying the thing flat on the floor
  const solid = [], clear = [];
  g.traverse((o) => { if (o.isMesh) (o.material.transparent ? clear : solid).push(o); });
  const pass = (o, shadow) => {
    const geo = o.geometry, P = geo.attributes.position, Nn = geo.attributes.normal, ix = geo.index, M = o.matrixWorld, NM = new THREE.Matrix3().getNormalMatrix(M), m = o.material, C = m.color, a = m.opacity;
    const n = ix ? ix.count : P.count, v = [0, 1, 2].map(() => ({ w: new THREE.Vector3(), n: new THREE.Vector3(), p: new THREE.Vector4() }));
    for (let t = 0; t < n; t += 3) {
      for (let q = 0; q < 3; q++) {
        const i = ix ? ix.getX(t + q) : t + q, V = v[q]; V.w.fromBufferAttribute(P, i).applyMatrix4(M); if (Nn) V.n.fromBufferAttribute(Nn, i).applyMatrix3(NM).normalize();
        if (shadow) { const h = V.w.y - b.min.y; V.w.set(V.w.x - (L.x / L.y) * h * 0.55, b.min.y, V.w.z - (L.z / L.y) * h * 0.55); }
        V.p.set(V.w.x, V.w.y, V.w.z, 1).applyMatrix4(VP); V.x = (V.p.x / V.p.w * 0.5 + 0.5) * N; V.y = (0.5 - V.p.y / V.p.w * 0.5) * N; V.z = V.p.w;
      }
      const [A, B, D] = v, ar = (B.x - A.x) * (D.y - A.y) - (D.x - A.x) * (B.y - A.y); if (Math.abs(ar) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(A.x, B.x, D.x))), x1 = Math.min(N - 1, Math.ceil(Math.max(A.x, B.x, D.x))), y0 = Math.max(0, Math.floor(Math.min(A.y, B.y, D.y))), y1 = Math.min(N - 1, Math.ceil(Math.max(A.y, B.y, D.y)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, w1 = ((px - A.x) * (D.y - A.y) - (D.x - A.x) * (py - A.y)) / ar, w2 = ((B.x - A.x) * (py - A.y) - (px - A.x) * (B.y - A.y)) / ar, w0 = 1 - w1 - w2;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        const k = y * N + x; if (shadow) { flat[k] = 1; continue; }
        const zz = w0 * A.z + w1 * B.z + w2 * D.z; if (zz > z[k] + (a < 1 ? -1e-6 : 0)) continue;
        let nx = w0 * A.n.x + w1 * B.n.x + w2 * D.n.x, ny = w0 * A.n.y + w1 * B.n.y + w2 * D.n.y, nz = w0 * A.n.z + w1 * B.n.z + w2 * D.n.z; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        const wx = w0 * A.w.x + w1 * B.w.x + w2 * D.w.x, wy = w0 * A.w.y + w1 * B.w.y + w2 * D.w.y, wz = w0 * A.w.z + w1 * B.w.z + w2 * D.w.z;
        let ex = cam.position.x - wx, ey = cam.position.y - wy, ez = cam.position.z - wz; const el = Math.hypot(ex, ey, ez); ex /= el; ey /= el; ez /= el;
        if (nx * ex + ny * ey + nz * ez < 0) { nx = -nx; ny = -ny; nz = -nz; }
        const dif = Math.max(0, nx * L.x + ny * L.y + nz * L.z), sky = 0.5 + 0.5 * ny; let hx = L.x + ex, hy = L.y + ey, hz = L.z + ez; const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
        const ro = m.clearcoat ? 0.18 : m.roughness, sp = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 2 / (ro * ro * ro + 0.004)) * (1 - ro) * 0.9, fr = Math.pow(1 - Math.abs(nx * ex + ny * ey + nz * ez), 4) * (1 - ro) * 0.5;
        const me = m.metalness || 0, rx = 2 * (nx * ex + ny * ey + nz * ez) * ny - ey, env = me * (0.25 + 0.75 * Math.max(0, Math.min(1, rx * 1.3 + 0.45)));
        const e = m.emissive ? [m.emissive.r, m.emissive.g, m.emissive.b].map((q) => q * m.emissiveIntensity) : [0, 0, 0], K = [C.r, C.g, C.b], sunC = [1.0, 0.95, 0.86], skyC = [0.42, 0.47, 0.55];
        for (let q = 0; q < 3; q++) { const val = K[q] * ((1 - me) * (dif * sunC[q] * 0.95 + sky * skyC[q]) + env * 0.95) + sp * (me ? K[q] : 1) + fr * 0.6 + e[q] * 0.8, on = a < 1 ? Math.min(1, a + sp + fr) : 1, lin = Math.pow(Math.max(0, col[k * 3 + q]), 2.2), out = lin * (1 - on) + val * on; col[k * 3 + q] = Math.pow(Math.max(0, out / (1 + out * 0.18)), 1 / 2.2); }
        if (a >= 1) z[k] = zz;
      }
    }
  };
  for (const o of [...solid, ...clear]) pass(o, true);
  // soften the shadow a little
  const blur = (f) => { const o = new Float32Array(f.length), r = 4; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s2 = 0, c2 = 0; for (let q = -r; q <= r; q++) { const xx = x + q; if (xx >= 0 && xx < N) { s2 += f[y * N + xx]; c2++; } } o[y * N + x] = s2 / c2; } const p = new Float32Array(f.length); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s2 = 0, c2 = 0; for (let q = -r; q <= r; q++) { const yy = y + q; if (yy >= 0 && yy < N) { s2 += o[yy * N + x]; c2++; } } p[y * N + x] = s2 / c2; } return p; };
  const sh = blur(flat); for (let k = 0; k < N * N; k++) for (let q = 0; q < 3; q++) col[k * 3 + q] *= 1 - 0.38 * sh[k];
  for (const o of solid) pass(o); for (const o of clear) pass(o);
  for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) for (let q = 0; q < 3; q++) { let v = 0; for (let a = 0; a < S; a++) for (let e = 0; e < S; e++) v += col[((y * S + a) * N + x * S + e) * 3 + q]; const edge = x === 0 || y === 0; img[((oy + y) * W + ox + x) * 3 + q] = Math.max(0, Math.min(255, (v / S / S) * 255 * (edge ? 0.8 : 1))); }
}
names.forEach((n, i) => { try { draw(table[n], (i % cols) * cell, Math.floor(i / cols) * cell); } catch (e) { console.log(n, 'failed:', e.message); } });

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); const o = Buffer.alloc(8); o.writeUInt32BE(d.length); b.copy(o, 4); const e = Buffer.alloc(4); e.writeUInt32BE((c ^ 0xffffffff) >>> 0); return Buffer.concat([o.subarray(0, 4), b, e]); };
const raw = Buffer.alloc(H * (W * 3 + 1)); for (let y = 0; y < H; y++) img.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
const hd = Buffer.alloc(13); hd.writeUInt32BE(W, 0); hd.writeUInt32BE(H, 4); hd[8] = 8; hd[9] = 2;
const out = path.resolve(arg('out', 'objects-sheet.png'));
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(out, `${W}×${H}`, names.map((n, i) => `${i % cols === 0 ? '\n' : ''}${n}`).join(' · '));
