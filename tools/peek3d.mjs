#!/usr/bin/env node
// peek3d.mjs — a picture of a 3D scene drawn in node, with NO browser.
//
//   node tools/peek3d.mjs <demo> [--at 0.5|end|0..1 frac with %] [--size 960x600] [--out dir] [--wide] [--yaw d] [--pitch d]
//   node tools/peek3d.mjs all
//
// The real stage builds the scene and aims the camera (js/render/world3d.js make({ renderer }) with a
// stand-in renderer that only keeps what it was asked to draw); this rasterises that scene from that
// camera on the CPU — flat shaded, the material's own colour, the sun and the sky's fog, no textures and
// no shadows — and lays the stage's own overlay (js/render/lab.js overlay3: paths, arrows, labels,
// ruler) over it. It is for checking composition and framing: what is in the frame, how big, where.
// It is NOT what the page looks like: the page has textures, shadows and tone mapping.
//
// Made for the night-time browser curfew on this machine: nothing here opens a browser.
// Demos: js/scene/demos.js. Pictures go to --out (default: the system's temp folder) as <demo>-<t>.png.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { installDom, makeCanvas } from './stageshot/canvas2svg.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
installDom('light');
globalThis.requestAnimationFrame = (f) => setTimeout(() => f(Date.now()), 0);
globalThis.cancelAnimationFrame = () => {};

const THREE = await import(`${ROOT}/vendor/three/three.module.min.js`);
const { make } = await import(`${ROOT}/js/render/world3d.js`);
const { DEMOS } = await import(`${ROOT}/js/scene/demos.js`);
// (--file scenes.json: { name: { title, scene } } looked at in place of the demos)
if (arg('file')) { for (const k of Object.keys(DEMOS)) delete DEMOS[k]; Object.assign(DEMOS, JSON.parse(fs.readFileSync(arg('file'), 'utf8'))); }
const { solve } = await import(`${ROOT}/js/scene/ir.js`);
const { sceneLike } = await import(`${ROOT}/js/scene/like3d.js`);
const { solveSketch } = await import(`${ROOT}/js/scene/sketch.js`), { sketchLike } = await import(`${ROOT}/js/render/sketch3d.js`);
const A3 = await import(`${ROOT}/js/render/assets3d.js`);

/** A PNG read in node (8-bit RGB, RGBA or palette): { data: RGBA bytes, width, height }. */
function readPNG(buf) {
  let o = 8, w = 0, h = 0, ct = 0, plte = null, trns = null; const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } else if (type === 'PLTE') plte = d; else if (type === 'tRNS') trns = d; else if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), bpp = ct === 6 ? 4 : ct === 2 ? 3 : 1, stride = w * bpp, px = Buffer.alloc(h * stride), out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      px[y * stride + x] = (line[x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255;
    }
  }
  for (let i = 0; i < w * h; i++) {
    if (ct === 3) { const k = px[i]; out.set([plte[k * 3], plte[k * 3 + 1], plte[k * 3 + 2], trns && k < trns.length ? trns[k] : 255], i * 4); }
    else for (let j = 0; j < 4; j++) out[i * 4 + j] = j < bpp ? px[i * bpp + j] : 255;
  }
  return { data: out, width: w, height: h };
}
/** What a scene asks for, read from the disc the way the page fetches it. */
async function loadAssets(names) {
  const want = [...new Set(names || [])].filter((n) => A3.MODELS[n]), got = {}, atlases = {};
  for (const n of want) {
    try { const b = fs.readFileSync(path.join(ROOT, A3.pathOf(n))); got[n] = A3.readGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); got[n].kit = A3.kitOf(n); }
    catch (e) { console.warn('peek assets', n, e.message); }
  }
  for (const k of new Set(Object.values(got).map((m) => m.kit))) {
    const a = A3.atlasOf(k); if (!a) continue;
    try { const t = new THREE.Texture(); t.image = readPNG(fs.readFileSync(path.join(ROOT, a))); atlases[k] = t; } catch (e) { console.warn('peek atlas', k, e.message); }
  }
  for (const n of Object.keys(got)) got[n].atlas = atlases[got[n].kit] || null;
  return got;
}
// (a sketch the app hands to one of its kits is looked at in that kit, as the page shows it: js/ai/drawn.js, js/scene/tokit.js)
async function kitted(res, title) {
  const [{ kitFor }, { KITS }, { byId }, { kitLike }, { setCast }] = await Promise.all(['scene/tokit.js', 'kits/index.js', 'scenarios.js', 'render/kits3d.js', 'scene/cast.js'].map((f) => import(`${ROOT}/js/${f}`)));
  const run = (id, boxes) => { const K = KITS[byId(id)?.kit]; try { const r = K?.solve(K.read({ g: 9.8, ...boxes })); return r?.ok ? { K, r } : null; } catch { return null; } };
  const k = kitFor(res, { text: title, runs: (id, b) => !!run(id, b) }); if (!k) return null; const { K, r } = run(k.library, k.boxes); setCast(k.masses ? await (await import(`${ROOT}/js/render/castart.js`)).castArt(title, k.masses) : null);
  return kitLike(K, r.f);
}
const { filmOf } = await import(`${ROOT}/js/render/shots.js`);
const { overlay3 } = await import(`${ROOT}/js/render/lab.js`);
const { palette, labels } = await import(`${ROOT}/js/render/util.js`);

const [W0, H0] = String(arg('size', '960x600')).split('x').map(Number);
const OUT = arg('out', os.tmpdir());
const SS = 2;   // supersampling

/* ── the stand-in renderer: it keeps the last scene and camera it was asked to draw ── */
const seen = [];
const renderer = {
  headless: true, shadowMap: {}, domElement: { width: W0, height: H0 }, toneMappingExposure: 1,
  setPixelRatio() {}, setSize() {}, setScissorTest() {}, setViewport(x, y, w, h) { this.vp = [x, y, w, h]; }, setScissor() {},
  render(scene, cam) { seen.push({ scene, cam, vp: this.vp }); }, compile() {}, dispose() {}, getContext() { throw new Error('none'); },
};
const world = await make({ renderer });

/* ── a small rasteriser ── */
const nz = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const TINT = new THREE.Color();
const MASKS = {
  leaf: (u, v) => { const du = u - 0.5, dv = v - 0.5, r = Math.hypot(du, dv), a = Math.atan2(dv, du); return r < 0.33 + 0.08 * Math.sin(a * 7 + 1) + 0.05 * nz(Math.floor(u * 9), Math.floor(v * 9)) ? 1 : 0; },
  tuft: (u, v) => (v < 0.85 * (1 - Math.abs(u - 0.5) * 1.7) * (0.55 + 0.45 * Math.abs(Math.sin(u * 40))) ? 1 : 0),
  treeline: (u, v) => (v < 0.35 + 0.35 * nz(Math.floor(u * 3), 1) * (0.6 + 0.4 * Math.abs(Math.sin(u * 30))) ? 1 : 0),
  spray: (u, v) => (Math.abs(v - 0.5) < 0.46 * (1 - 0.6 * u) * (0.7 + 0.3 * Math.abs(Math.sin(u * 60))) ? 1 : 0),
  floor: (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2; return r < 1 ? Math.min(1, 1.8 * (1 - r)) : 0; },
  shadow: (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2; return r < 1 ? 0.62 * (1 - r) ** 1.3 : 0; },
};
let DARK = false;   // (an airless place: the black sky)
function raster(scene, cam, w, h) {
  const col = new Float32Array(w * h * 3), dep = new Float32Array(w * h).fill(Infinity);
  // the sky: the fog's colour at the horizon, deeper above
  const fogC = scene.fog?.color ? scene.fog.color.clone() : new THREE.Color(DARK ? 0x05070d : 0xbfd4e6);
  const top = DARK ? new THREE.Color(0x020308) : fogC.clone().lerp(new THREE.Color(0x4f86c6), 0.55);
  // where the horizon is: project a far point straight ahead
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const hz = cam.position.clone().addScaledVector(fwd, 5000); hz.y = 0; hz.project(cam);
  const hy = (-hz.y * 0.5 + 0.5) * h;
  for (let y = 0; y < h; y++) { const u = Math.max(0, Math.min(1, (hy - y) / (h * 0.7))); const c = fogC.clone().lerp(top, u); for (let x = 0; x < w; x++) { const i = (y * w + x) * 3; col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; } }

  // the lights
  let sun = null, amb = 0.35, sunI = 1, sunC = new THREE.Color(1, 1, 1), hemi = null;
  scene.traverse((o) => {
    if (o.isDirectionalLight && o.visible && (!sun || o.intensity > sunI)) { sun = new THREE.Vector3().subVectors(o.position, o.target.position).normalize(); sunI = o.intensity; sunC = o.color.clone(); }
    if (o.isAmbientLight) amb += o.intensity * 0.25;
    if (o.isHemisphereLight) hemi = o;
  });
  if (!sun) sun = new THREE.Vector3(0.4, 1, 0.5).normalize();
  const sunK = Math.min(1.1, 0.35 + sunI * 0.18);
  const fog = scene.fog, camP = cam.position;
  const VP = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const near = 0.05;   // (nearer, and a plane three kilometres wide is cut at a point so far off the picture that its edge is lost)

  const visible = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const meshes = [];
  scene.traverse((o) => { if ((o.isMesh || o.isInstancedMesh) && visible(o) && o.geometry?.attributes?.position) meshes.push(o); });
  const tmpM = new THREE.Matrix4(), v = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()], wp = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const nrm = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), base = new THREE.Color(), out = new THREE.Color();
  const passes = [meshes.filter((m) => !(m.material?.transparent && m.material.opacity < 0.99)), meshes.filter((m) => m.material?.transparent && m.material.opacity < 0.99)];
  for (const pass of passes) for (const m of pass) {
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!mat || mat.visible === false || mat.side === THREE.BackSide && mat.isMeshBasicMaterial) continue;   // (the sky's domes: the gradient stands in)
    if (mat.isShaderMaterial && !mat.isMeshStandardMaterial) continue;
    const alpha = mat.transparent ? mat.opacity : 1;
    if (alpha < 0.04) continue;
    const g = m.geometry, P = g.attributes.position, idx = g.index, C = mat.vertexColors ? g.attributes.color : null;
    // (an alpha-tested card: its painted shape, guessed from what it is for — leaves, a tuft, a treeline, a soft shadow)
    const kind = mat.userData?.peek, UV = kind ? g.attributes.uv : null, mask = UV ? MASKS[kind] : null;
    const emiss = mat.emissive && mat.emissiveIntensity ? mat.emissive.clone().multiplyScalar(Math.min(1, mat.emissiveIntensity)) : null;
    const basic = mat.isMeshBasicMaterial;
    const n = m.isInstancedMesh ? m.count : 1;
    for (let k = 0; k < n; k++) {
      const M = m.isInstancedMesh ? tmpM.multiplyMatrices(m.matrixWorld, new THREE.Matrix4().fromArray(m.instanceMatrix.array, k * 16)) : m.matrixWorld;
      const ic = m.isInstancedMesh && m.instanceColor ? new THREE.Color().fromArray(m.instanceColor.array, k * 3) : null;
      const tris = idx ? idx.count / 3 : P.count / 3;
      for (let t = 0; t < tris; t++) {
        const ia = [0, 1, 2].map((j) => (idx ? idx.getX(t * 3 + j) : t * 3 + j));
        for (let j = 0; j < 3; j++) { wp[j].fromBufferAttribute(P, ia[j]).applyMatrix4(M); v[j].set(wp[j].x, wp[j].y, wp[j].z, 1).applyMatrix4(VP); }
        // shading: flat, the face towards the camera
        e1.subVectors(wp[1], wp[0]); e2.subVectors(wp[2], wp[0]); nrm.crossVectors(e1, e2);
        const L = nrm.length(); if (L < 1e-12) continue; nrm.multiplyScalar(1 / L);
        const toCam = e1.subVectors(camP, wp[0]); if (nrm.dot(toCam) < 0) nrm.negate();
        base.copy(mat.color || out.set(0xffffff));
        if (kind === 'shadow') base.setRGB(0, 0, 0);
        if (mat.userData?.peekTint) base.multiply(TINT.fromArray(mat.userData.peekTint));
        if (ic) base.multiply(ic);
        if (mat.map?.image?.data && g.attributes.uv) {
          const U = g.attributes.uv, im = mat.map.image, uu = (U.getX(ia[0]) + U.getX(ia[1]) + U.getX(ia[2])) / 3, vv = (U.getY(ia[0]) + U.getY(ia[1]) + U.getY(ia[2])) / 3;
          const px = Math.min(im.width - 1, Math.max(0, Math.floor((uu - Math.floor(uu)) * im.width))), py = Math.min(im.height - 1, Math.max(0, Math.floor((vv - Math.floor(vv)) * im.height))), q = (py * im.width + px) * 4;
          base.r *= (im.data[q] / 255) ** 2.2; base.g *= (im.data[q + 1] / 255) ** 2.2; base.b *= (im.data[q + 2] / 255) ** 2.2;
        }
        if (C) { base.r *= (C.getX(ia[0]) + C.getX(ia[1]) + C.getX(ia[2])) / 3; base.g *= (C.getY(ia[0]) + C.getY(ia[1]) + C.getY(ia[2])) / 3; base.b *= (C.getZ(ia[0]) + C.getZ(ia[1]) + C.getZ(ia[2])) / 3; }
        if (basic) out.copy(base);
        else {
          const d = Math.max(0, nrm.dot(sun)), sky = hemi ? 0.5 + 0.5 * nrm.y : 0.6 + 0.4 * nrm.y;
          out.setRGB(base.r * (amb * sky + d * sunK * sunC.r), base.g * (amb * sky + d * sunK * sunC.g), base.b * (amb * sky + d * sunK * sunC.b));
          if (emiss) out.add(emiss);
        }
        // fog, by the middle of the face
        // clip against the near plane, then fill
        if (mask) for (let j = 0; j < 3; j++) { v[j].u = UV.getX(ia[j]); v[j].v = UV.getY(ia[j]); }
        const poly = clip(v, near);
        for (let j = 1; j + 1 < poly.length; j++) fill(poly[0], poly[j], poly[j + 1], out, alpha, mask, fog && mat.fog !== false ? fog : null);
      }
    }
  }
  return col;

  function clip(vs, eps) {
    const cp = (p) => { const q = p.clone(); q.u = p.u; q.v = p.v; return q; };
    const inside = vs.map((p) => p.w > eps);
    if (inside.every(Boolean)) return vs.map(cp);
    if (!inside.some(Boolean)) return [];
    const res = [];
    for (let i = 0; i < 3; i++) {
      const a = vs[i], b = vs[(i + 1) % 3], ai = a.w > eps, bi = b.w > eps;
      if (ai) res.push(cp(a));
      if (ai !== bi) { const u = (eps - a.w) / (b.w - a.w), q = a.clone().lerp(b, u); q.u = a.u + (b.u - a.u) * u; q.v = a.v + (b.v - a.v) * u; res.push(q); }
    }
    return res;
  }
  function fill(a, b, c, color, alpha0, mask, air) {
    const S = [a, b, c].map((p) => [(p.x / p.w * 0.5 + 0.5) * w, (-p.y / p.w * 0.5 + 0.5) * h, p.z / p.w]);
    const minX = Math.max(0, Math.floor(Math.min(S[0][0], S[1][0], S[2][0]))), maxX = Math.min(w - 1, Math.ceil(Math.max(S[0][0], S[1][0], S[2][0])));
    const minY = Math.max(0, Math.floor(Math.min(S[0][1], S[1][1], S[2][1]))), maxY = Math.min(h - 1, Math.ceil(Math.max(S[0][1], S[1][1], S[2][1])));
    if (minX > maxX || minY > maxY) return;
    const area = (S[1][0] - S[0][0]) * (S[2][1] - S[0][1]) - (S[2][0] - S[0][0]) * (S[1][1] - S[0][1]);
    if (Math.abs(area) < 1e-9) return;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = ((S[1][0] - px) * (S[2][1] - py) - (S[2][0] - px) * (S[1][1] - py)) / area;
      const w1 = ((S[2][0] - px) * (S[0][1] - py) - (S[0][0] - px) * (S[2][1] - py)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 < -1e-10 || w1 < -1e-10 || w2 < -1e-10) continue;
      const z = w0 * S[0][2] + w1 * S[1][2] + w2 * S[2][2];
      if (z < -1 || z > 1) continue;
      const i = y * w + x;
      if (z >= dep[i]) continue;
      let alpha = alpha0;
      if (mask) {
        // (texture coordinates are interpolated in screen space: near enough for a card)
        const u = w0 * a.u + w1 * b.u + w2 * c.u, vv = w0 * a.v + w1 * b.v + w2 * c.v, k = mask(u, vv);
        if (k <= 0) continue; alpha = alpha0 * k;
      }
      if (alpha >= 0.6) dep[i] = z;
      // (the air's haze, by each pixel's own distance: a triangle of the ground reaches from the camera to the horizon)
      let { r: cr, g: cg, b: cb } = color;
      if (air) { const d = 1 / (w0 / a.w + w1 / b.w + w2 / c.w), f = air.isFogExp2 ? 1 - Math.exp(-((air.density * d) ** 2)) : Math.max(0, Math.min(1, (d - air.near) / (air.far - air.near))); cr += (air.color.r - cr) * f; cg += (air.color.g - cg) * f; cb += (air.color.b - cb) * f; }
      const j = i * 3;
      col[j] = col[j] * (1 - alpha) + cr * alpha; col[j + 1] = col[j + 1] * (1 - alpha) + cg * alpha; col[j + 2] = col[j + 2] * (1 - alpha) + cb * alpha;
    }
  }
}

/** A PNG of linear colour (sRGB-encoded, a filmic-ish curve), box-filtered down by SS. */
function png(col, w, h) {
  const W = w / SS, H = h / SS, raw = Buffer.alloc((W * 3 + 1) * H);
  const enc = (x) => { x = x / (x + 0.12) * 1.12; return Math.round(255 * Math.min(1, Math.max(0, x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055))); };
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0;
    for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
      let s = 0; for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) s += col[((y * SS + dy) * w + x * SS + dx) * 3 + c];
      raw[y * (W * 3 + 1) + 1 + x * 3 + c] = enc(s / (SS * SS));
    }
  }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** One picture of a demo at time t (seconds; 'end'; or a fraction like 50%). */
export async function peek(key, at = '0', o = {}) {
  const d = DEMOS[key]; if (!d) throw new Error(`no demo ${key}`);
  const res = (d.sketch ? solveSketch(d.sketch) : solve(d.scene)); if (!res.ok) throw new Error(`${key}: ${JSON.stringify(res.errors)}`);
  const like = d.sketch ? (await kitted(res, d.title)) || sketchLike(res, { title: d.title, text: d.title }) : sceneLike(res, { title: d.title });
  DARK = like?.scene?.mood === 'moon';
  if (like.scene.assets && !o.bare) like.scene.plan.got = await loadAssets(like.scene.assets);
  like.film = filmOf({ tMax: like.tMax, moments: like.moments || [], still: like.still });
  // ('end+0.8': that long after it is over, for what still moves then: a cup's pieces)
  const after = /^end\+/.test(at) ? +at.slice(4) : 0; if (after) at = 'end';
  const t = at === 'end' ? like.tMax : String(at).endsWith('%') ? (like.tMax * parseFloat(at)) / 100 : Math.min(like.tMax, +at);
  const w = o.w || W0, h = o.h || H0, done = t >= like.tMax - 1e-9;
  seen.length = 0;
  const cam = { yaw: o.yaw || 0, pitch: o.pitch || 0, zoom: o.zoom || 1 };
if (after) { world.draw({ f: like, t, done, k: w / Math.max(like.scene.box.xHi - like.scene.box.xLo, 1), w, h, now: 1000 + t * 1000, cam, wide: null }); seen.length = 0; }
    const D = world.draw({ f: like, t, done, k: w / Math.max(like.scene.box.xHi - like.scene.box.xLo, 1), w, h, now: 1000 + (t + after) * 1000, cam, wide: o.wide ? true : null, side: o.flat ? { w, h } : null });
  // (--flat: the same stage side on, as the 2D panel beside a sketch has it)
  const shot = o.flat ? seen[0] : seen[seen.length - 1], DD = o.flat ? D.side : D; if (o.flat) { shot.scene.fog = null; shot.scene.traverse((q) => { if (q.userData.flatOnly) q.visible = true; }); }
  shot.cam.updateMatrixWorld(true); shot.scene.updateMatrixWorld(true);
  const col = raster(shot.scene, shot.cam, w * SS, h * SS);
  const bg = png(col, w * SS, h * SS);
  // the stage's own overlay, as the page lays it over the picture
  const cv = makeCanvas(w, h), g = cv.getContext('2d');
  const P = palette(), L = labels();
  try { overlay3(g, like, t, DD, P, L, { flown: t > 0, done }); L.draw(g, w, h); } catch (e) { console.error('overlay', e); }
  const svg = cv.svg().replace('</defs>', `</defs><image href="data:image/png;base64,${bg.toString('base64')}" x="0" y="0" width="${w}" height="${h}"/>`);
  const name = `${key}-${String(at).replace('%', 'pc')}${after ? '-after' : ''}`;
  const sp = path.join(OUT, `${name}.svg`), pp = path.join(OUT, `${name}.png`);
  fs.writeFileSync(sp, svg);
  execFileSync('python3', [path.join(ROOT, 'tools/stageshot/svg2png.py'), sp, pp]);
  fs.rmSync(sp);
  return { file: pp, like, D, cam: shot.cam, scene: shot.scene, t };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const which = process.argv[2] || 'all', keys = which === 'all' ? Object.keys(DEMOS) : which.split(',');
  const ats = String(arg('at', '0,50%,end')).split(',');
  for (const k of keys) for (const a of ats) {
    const r = await peek(k, a, { yaw: +arg('yaw', 0), pitch: +arg('pitch', 0), zoom: +arg('zoom', 1), wide: process.argv.includes('--wide'), flat: process.argv.includes('--flat') });
    console.log(r.file);
  }
  process.exit(0);
}
