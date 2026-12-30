#!/usr/bin/env node
// animals-sheet.mjs — a contact sheet of js/render/models3d/animals.js, drawn in node with NO browser.
//
//   node tools/animals-sheet.mjs --out sheet.png [--only cow,horse] [--cell 330] [--cols 6] [--pose stand|walk|gallop|leap]
//                                [--views side,quarter,front,back] [--turn 0.3] [--true]
//
// Each animal has a cell for every view, its name and its triangles beneath it. Smooth shaded by vertex colour under a
// warm key light and a cool sky, with a shadow laid on the ground: enough to judge a form and its markings.
// --turn: the head turned (rotation.z). --true: every animal to one scale, to compare sizes. --near head|leg|tail: that part close to.
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import * as THREE from '../vendor/three/three.module.min.js';
import { ANIMALS, animal, animalFor } from '../js/render/models3d/animals.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const cell = +arg('cell', 330), views = arg('views', 'side,quarter').split(','), cols = Math.max(views.length, +arg('cols', 6)), S = cell > 200 ? 2 : 3, pose = arg('pose', 'stand'), turn = +arg('turn', 0), one = process.argv.includes('--true'), near = arg('near');
const names = arg('only') ? arg('only').split(',').map((n) => animalFor(n) || n) : Object.keys(ANIMALS);
const per = Math.floor(cols / views.length) * views.length, jobs = names.flatMap((n) => views.map((v) => [n, v]));
const W = per * cell, H = Math.ceil(jobs.length / per) * cell, img = Buffer.alloc(W * H * 3, 0);
const L = new THREE.Vector3(0.35, 0.8, 0.6).normalize(), VIEW = { side: [0, 4], quarter: [38, 14], front: [78, 10], back: [-40, 16], top: [0, 70] };

/** The legs, head and tail as the stage's callers turn them. */
function strike(q) {
  q.head.rotation.z = turn;
  q.legs.forEach((l, i) => {
    if (pose === 'walk') { const w = Math.sin(0.9 + (l.front ? 0 : Math.PI) + (i % 2 ? Math.PI : 0)); l.hip.rotation.z = 0.45 * w; l.knee.rotation.z = -0.3 * Math.max(0, w); }
    if (pose === 'gallop') { l.hip.rotation.z = l.front ? 0.6 - (i % 2) * 0.25 : -0.6 + (i % 2) * 0.25; l.knee.rotation.z = l.front ? -0.3 : 0.15; }
    if (pose === 'leap') { l.hip.rotation.z = l.front ? 0.5 : -0.85; l.knee.rotation.z = l.front ? -2.3 : 0.35; }
  });
}
function draw(name, view, ox, oy) {
  const N = cell * S, col = new Float32Array(N * N * 3), z = new Float32Array(N * N).fill(Infinity), flat = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = j / N, k = (j * N + i) * 3; col[k] = 0.80 - 0.10 * u; col[k + 1] = 0.84 - 0.09 * u; col[k + 2] = 0.86 - 0.18 * u; }
  const q = animal(THREE, name), g = q.outer; strike(q); g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g, true), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3()); let R = one ? 2.6 : Math.max(sz.x, sz.y, view === 'side' ? 0 : sz.z) * (view === 'side' ? 0.53 : 0.56);
  if (one) c.set(0, R * 0.95, 0);
  if (near) { const hb = new THREE.Box3().setFromObject(near === 'head' ? q.head : near === 'tail' ? q.tail : q.legs[1].hip, true); hb.getCenter(c); R = hb.getSize(sz).length() * 0.42; }
  const cam = new THREE.PerspectiveCamera(20, 1, R * 0.05, R * 40), d = R / Math.tan(10 * Math.PI / 180) + (view === 'side' ? 0 : sz.x * 0.2), [yw, pt] = VIEW[view], yaw = yw * Math.PI / 180, pit = pt * Math.PI / 180;
  cam.position.set(c.x + d * Math.sin(yaw) * Math.cos(pit), c.y + d * Math.sin(pit), c.z + d * Math.cos(yaw) * Math.cos(pit)); cam.lookAt(c); cam.updateMatrixWorld(true);
  const VP = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); let tris = 0;
  const v = [0, 1, 2].map(() => ({ w: new THREE.Vector3(), n: new THREE.Vector3(), p: new THREE.Vector4(), c: [1, 1, 1] }));
  const pass = (o, shadow) => {
    const geo = o.geometry, P = geo.attributes.position, Q = geo.attributes.normal, K = o.material.vertexColors ? geo.attributes.color : null, ix = geo.index, M = o.matrixWorld, NM = new THREE.Matrix3().getNormalMatrix(M), m = o.material, C = m.color, flip = M.determinant() < 0 ? -1 : 1;
    const n = ix ? ix.count : P.count; if (!shadow) tris += n / 3;
    for (let t = 0; t < n; t += 3) {
      for (let e = 0; e < 3; e++) {
        const i = ix ? ix.getX(t + e) : t + e, V = v[e]; V.w.fromBufferAttribute(P, i).applyMatrix4(M); V.n.fromBufferAttribute(Q, i).applyMatrix3(NM).normalize();
        if (K) V.c = [K.getX(i) * C.r, K.getY(i) * C.g, K.getZ(i) * C.b]; else V.c = [C.r, C.g, C.b];
        if (shadow) { const h = V.w.y; V.w.set(V.w.x - (L.x / L.y) * h * 0.5, 0, V.w.z - (L.z / L.y) * h * 0.5); }
        V.p.set(V.w.x, V.w.y, V.w.z, 1).applyMatrix4(VP); V.x = (V.p.x / V.p.w * 0.5 + 0.5) * N; V.y = (0.5 - V.p.y / V.p.w * 0.5) * N; V.z = V.p.w;
      }
      const [A, B, D] = v, ar = (B.x - A.x) * (D.y - A.y) - (D.x - A.x) * (B.y - A.y); if (Math.abs(ar) < 1e-9) continue;
      if (!shadow && ar * flip > 0) continue;   // (back faces are not drawn, as on the page: a face wound the wrong way shows as a hole)
      const x0 = Math.max(0, Math.floor(Math.min(A.x, B.x, D.x))), x1 = Math.min(N - 1, Math.ceil(Math.max(A.x, B.x, D.x))), y0 = Math.max(0, Math.floor(Math.min(A.y, B.y, D.y))), y1 = Math.min(N - 1, Math.ceil(Math.max(A.y, B.y, D.y)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, w1 = ((px - A.x) * (D.y - A.y) - (D.x - A.x) * (py - A.y)) / ar, w2 = ((B.x - A.x) * (py - A.y) - (px - A.x) * (B.y - A.y)) / ar, w0 = 1 - w1 - w2;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        const k = y * N + x; if (shadow) { flat[k] = 1; continue; }
        const zz = w0 * A.z + w1 * B.z + w2 * D.z; if (zz > z[k]) continue; z[k] = zz;
        let nx = w0 * A.n.x + w1 * B.n.x + w2 * D.n.x, ny = w0 * A.n.y + w1 * B.n.y + w2 * D.n.y, nz = w0 * A.n.z + w1 * B.n.z + w2 * D.n.z; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        let ex = cam.position.x - w0 * A.w.x - w1 * B.w.x - w2 * D.w.x, ey = cam.position.y - w0 * A.w.y - w1 * B.w.y - w2 * D.w.y, ez = cam.position.z - w0 * A.w.z - w1 * B.w.z - w2 * D.w.z; const el = Math.hypot(ex, ey, ez); ex /= el; ey /= el; ez /= el;
        const dif = Math.max(0, nx * L.x + ny * L.y + nz * L.z), sky = 0.5 + 0.5 * ny; let hx = L.x + ex, hy = L.y + ey, hz = L.z + ez; const hl = Math.hypot(hx, hy, hz), ro = m.roughness, sp = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 2 / (ro ** 3 + 0.004)) * (1 - ro) ** 2 * 0.9;
        for (let e = 0; e < 3; e++) { const kd = w0 * A.c[e] + w1 * B.c[e] + w2 * D.c[e], out = kd * (dif * [1.05, 1.0, 0.9][e] + (0.18 + 0.82 * sky) * [0.42, 0.46, 0.52][e]) + sp; col[k * 3 + e] = Math.pow(Math.max(0, out / (1 + out * 0.16)), 1 / 2.2); }
      }
    }
  };
  const all = []; g.traverse((o) => { if (o.isMesh) all.push(o); });
  for (const o of all) pass(o, true);
  for (let k = 0; k < N * N; k++) if (flat[k]) for (let e = 0; e < 3; e++) col[k * 3 + e] *= 0.72;
  for (const o of all) pass(o);
  for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) for (let e = 0; e < 3; e++) { let s = 0; for (let a = 0; a < S; a++) for (let f = 0; f < S; f++) s += col[((y * S + a) * N + x * S + f) * 3 + e]; img[((oy + y) * W + ox + x) * 3 + e] = Math.max(0, Math.min(255, (s / S / S) * 255 * (x === 0 || y === 0 ? 0.8 : 1))); }
  write(view === views[0] ? `${name} ${tris}` : view, ox + 6, oy + cell - 12);
}
// a small lettering, five dots by seven, for the names
const FONT = Object.fromEntries('A0e11111f1111 B1e11111e11111e C0e11101010110e D1e11111111111e E1f10101e10101f F1f10101e101010 G0e11101711110f H1111111f111111 I0e04040404040e J0702020202120c K11121418141211 L1010101010101f M111b1515111111 N11191513111111 O0e11111111110e P1e11111e101010 Q0e11111115120d R1e11111e141211 S0f10100e01011e T1f040404040404 U1111111111110e V11111111110a04 W1111111515150a X11110a040a1111 Y11110a04040404 Z1f01020408101f 00e11131519110e 1040c040404040e 20e11010204081f 31f02040201110e 402060a121f0202 51f101e0101110e 60608101e11110e 71f010204080808 80e11110e11110e 90e11110f01020c'.split(' ').map((s) => [s[0], s.slice(1).match(/../g).map((h) => parseInt(h, 16))]));
function write(s, x, y) { for (const ch of s.toUpperCase()) { const f = FONT[ch]; if (f) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if ((f[j] >> (4 - i)) & 1) for (let e = 0; e < 3; e++) { const k = ((y + j) * W + x + i) * 3 + e; if (k < img.length) img[k] = 30; } x += 6; } }
jobs.forEach(([n, v], i) => { try { draw(n, v, (i % per) * cell, Math.floor(i / per) * cell); } catch (e) { console.log(n, 'failed:', e.stack.split('\n').slice(0, 4).join(' ')); } });

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); const o = Buffer.alloc(8); o.writeUInt32BE(d.length); b.copy(o, 4); const e = Buffer.alloc(4); e.writeUInt32BE((c ^ 0xffffffff) >>> 0); return Buffer.concat([o.subarray(0, 4), b, e]); };
const raw = Buffer.alloc(H * (W * 3 + 1)); for (let y = 0; y < H; y++) img.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
const hd = Buffer.alloc(13); hd.writeUInt32BE(W, 0); hd.writeUInt32BE(H, 4); hd[8] = 8; hd[9] = 2;
const out = path.resolve(arg('out', 'animals-sheet.png'));
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(out, `${W}×${H}`);
